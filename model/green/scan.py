"""Read a photo of an answer sheet: a sheet with X marks, or a sheet with round bubbles.

python scan.py photo.jpg --questions 60 --choices "ก ข ค ง"
python scan.py photo.jpg --questions 60 --choices "A B C D E"
"""
import argparse
import json
from pathlib import Path

import cv2
import numpy as np

from bubble import read_bubbles
from sheet import CHOICES, HEAD_H, LAYOUTS, SHOP, cells

SCALE = 32  # pixels per cell after the table is straightened
CORNER_INPUT = (288, 384)  # width, height
YOLO_INPUT = 640
CROP_CELLS = 0.62  # half size of the square cut around a cell
CROP_PX = 32
CORNER_MIN_SCORE = 0.5
MIN_FIT = 0.04  # below this the printed lines are not where they should be, so the corners must be wrong
EMPTY, MARKED, CANCELLED = 0, 1, 2
MODEL_DIR = Path(__file__).parent / "models"


def read_gray(path):
    # np.fromfile also works when the path has Thai letters
    image = cv2.imdecode(np.fromfile(path, np.uint8), cv2.IMREAD_GRAYSCALE)
    if image is None:
        raise ValueError(f"cannot read image: {path}")
    return image


def straighten(photo, corners, rows, head_h=HEAD_H, layout=SHOP):
    """Cut out the table as a flat image."""
    w, h = layout.table_w * SCALE, (head_h + rows) * SCALE
    matrix = cv2.getPerspectiveTransform(np.float32(corners), np.float32([(0, 0), (w, 0), (w, h), (0, h)]))
    return cv2.warpPerspective(photo, matrix, (round(w), round(h)), borderMode=cv2.BORDER_REPLICATE)


def cut_cell(table, x, y):
    size = round(CROP_CELLS * SCALE * 2)
    crop = cv2.getRectSubPix(table, (size, size), (x * SCALE, y * SCALE))
    return cv2.resize(crop, (CROP_PX, CROP_PX), interpolation=cv2.INTER_AREA)


def line_contrast(profiles, lines, spaces, near):
    """How much darker the expected lines are than the middle of the spaces, from 0 to 1. A line may be a few pixels away."""
    darkest = cv2.erode(profiles, np.ones((1, 2 * near + 1), np.uint8))
    at = lambda places: darkest[:, np.round(places).astype(int).clip(0, profiles.shape[1] - 1)].mean()
    return (at(spaces) - at(lines)) / max(np.median(profiles), 1)


def find_layout(photo, corners):
    """Return the layout whose lines between the choices are where they should be, and how well they fit."""
    scores = []
    for layout in LAYOUTS:
        table = straighten(photo, corners, 30, layout=layout).astype(np.float32)
        bands = np.array_split(table[len(table) // 5 : -len(table) // 40], 4)  # lines lean a little on curved paper
        profiles = np.stack([np.median(band, axis=0) for band in bands])
        first = np.array([layout.start(b) + layout.number_w for b in range(layout.blocks)])[:, None]
        lines = (first + np.arange(1, layout.choices)).ravel() * SCALE
        spaces = (first + np.arange(layout.choices) + 0.5).ravel() * SCALE
        # The sheet can still be upside down here
        scores.append(max(line_contrast(np.ascontiguousarray(p), lines, spaces, 3) for p in (profiles, profiles[:, ::-1])))
    return LAYOUTS[int(np.argmax(scores))], max(scores)


def find_rows(photo, corners, layout=SHOP, choices=None):
    """Return the number of rows, the header height measured in rows, and how well they fit.

    Shops print headers from 2 to 3 rows high.
    """
    table = straighten(photo, corners, 30, layout=layout).astype(np.float32)
    # One profile for each group, from the answer cells only. Groups differ a little when the paper is curved.
    profiles = np.stack([
        np.median(table[:, round((x + layout.number_w) * SCALE) : round((x + layout.number_w + layout.choices) * SCALE)], axis=1)
        for x in map(layout.start, range(layout.blocks))
    ])
    scores = {}
    for rows in choices or layout.rows:
        for head_h in np.arange(1.7, 3.4, 0.05):
            row = len(table) / (head_h + rows)
            lines = (head_h + np.arange(1, rows)) * row
            scores[rows, float(head_h)] = line_contrast(profiles, lines, lines + row / 2, max(round(0.1 * row), 1))
    best = max(scores, key=scores.get)
    return *best, scores[best]


def is_upside_down(table, layout=SHOP):
    """The number columns are green. When the sheet is upside down they are on the wrong side."""
    middle = table[round(HEAD_H * SCALE) : -round(HEAD_H * SCALE)]

    def darkness(img):
        return np.mean([
            np.median(img[:, round((x + 0.2) * SCALE) : round((x + layout.number_w - 0.2) * SCALE)])
            for x in map(layout.start, range(layout.blocks))
        ])

    return darkness(middle[:, ::-1]) < darkness(middle)


def heatmaps_to_corners(heatmaps):
    """Return corner positions from 0 to 1, and a score for each corner."""
    points, scores = [], []
    for heat in heatmaps:
        h, w = heat.shape
        y, x = np.unravel_index(heat.argmax(), heat.shape)
        scores.append(float(heat[y, x]))
        # Average around the peak gives a position between pixels
        ys, xs = np.mgrid[max(y - 2, 0) : min(y + 3, h), max(x - 2, 0) : min(x + 3, w)]
        weight = heat[ys, xs] + 1e-6
        points.append((((xs + 0.5) * weight).sum() / weight.sum() / w, ((ys + 0.5) * weight).sum() / weight.sum() / h))
    return np.array(points), scores


def list_answers(kinds, count, choices, sheet_questions, sheet):
    """Turn {(question, choice index): kind} into the result. The labels in choices go from left to right on the sheet."""
    questions = {n: {"marked": [], "cancelled": []} for n in range(1, count + 1)}
    for (number, index), kind in sorted(kinds.items()):
        if number in questions and index < len(choices) and kind != EMPTY:
            questions[number]["marked" if kind == MARKED else "cancelled"].append(choices[index])
    return {
        "sheet": sheet,
        "sheetQuestions": sheet_questions,
        # Same format as POST /exams/:id/scores. No answer or many answers count as "".
        "answers": [q["marked"][0] if len(q["marked"]) == 1 else "" for q in questions.values()],
        "blank": [n for n, q in questions.items() if not q["marked"]],
        "multiple": {n: q["marked"] for n, q in questions.items() if len(q["marked"]) > 1},
        "cancelled": {n: q["cancelled"] for n, q in questions.items() if q["cancelled"]},
    }


def read_table(photo, corners, classify, count, rows=None, choices=CHOICES):
    """Read the answers when the 4 corners are known. classify turns crops into 0, 1 or 2.

    Return None when the lines do not fit, because then every answer would be wrong.
    """
    layout, columns_fit = find_layout(photo, corners)
    if is_upside_down(straighten(photo, corners, 20, layout=layout), layout):
        corners = np.roll(corners, 2, axis=0)
    rows, head_h, rows_fit = find_rows(photo, corners, layout, [rows] if rows else None)
    if min(columns_fit, rows_fit) < MIN_FIT:
        return None
    table = straighten(photo, corners, rows, head_h, layout)
    spots = [s for s in cells(rows, layout, head_h) if s[0] <= count]
    kinds = classify(np.stack([cut_cell(table, x, y) for _, _, x, y in spots]))
    places = {(number, CHOICES.index(choice)): int(kind) for (number, choice, _, _), kind in zip(spots, kinds)}
    return list_answers(places, count, choices, rows * layout.blocks, "green")


class Scanner:
    yolo = None

    def __init__(self, model_dir=MODEL_DIR):
        import onnxruntime as ort

        yolo = Path(model_dir) / "table_yolo.onnx"  # used instead of corners.onnx when it is there
        if yolo.exists():
            self.yolo = ort.InferenceSession(str(yolo))
        else:
            self.corner_model = ort.InferenceSession(str(Path(model_dir) / "corners.onnx"))
        self.cell_model = ort.InferenceSession(str(Path(model_dir) / "cells.onnx"))

    def find_corners(self, photo):
        """Return the 4 table corners in pixels, or None if the whole table is not visible."""
        if self.yolo:
            return self.find_corners_yolo(photo)
        small = cv2.resize(photo, CORNER_INPUT, interpolation=cv2.INTER_AREA)
        heatmaps = self.corner_model.run(None, {"image": small[None, None].astype(np.float32)})[0][0]
        points, scores = heatmaps_to_corners(heatmaps)
        points = points * (photo.shape[1], photo.shape[0])
        if min(scores) < CORNER_MIN_SCORE or not cv2.isContourConvex(np.float32(points)):
            return None
        return points

    def find_corners_yolo(self, photo):
        scale = YOLO_INPUT / max(photo.shape)
        small = cv2.resize(photo, None, fx=scale, fy=scale, interpolation=cv2.INTER_AREA)
        h, w = small.shape
        top, left = (YOLO_INPUT - h) // 2, (YOLO_INPUT - w) // 2
        image = np.full((YOLO_INPUT, YOLO_INPUT), 114, np.uint8)  # YOLO is trained with this gray around the photo
        image[top : top + h, left : left + w] = small
        image = np.repeat(image[None, None].astype(np.float32) / 255, 3, axis=1)
        tables = self.yolo.run(None, {"images": image})[0][0].T  # box (4), score, then x, y, visible for each corner
        best = tables[tables[:, 4].argmax()]
        corners = best[5:].reshape(4, 3)
        if min(best[4], *corners[:, 2]) < CORNER_MIN_SCORE or not cv2.isContourConvex(corners[:, :2].copy()):
            return None
        return (corners[:, :2] - (left, top)) / scale

    def classify(self, crops):
        return self.cell_model.run(None, {"crops": crops[:, None].astype(np.float32)})[0].argmax(1)

    def scan(self, photo, count, rows=None, choices=CHOICES):
        """Return the reading, or None when no full sheet is found. The kind of sheet is found automatically."""
        bubbles = read_bubbles(photo)
        if bubbles is not None:
            return list_answers({k: v[0] for k, v in bubbles.items()}, count, choices, max(n for n, _ in bubbles), "bubble")
        corners = self.find_corners(photo)
        return None if corners is None else read_table(photo, corners, self.classify, count, rows, choices)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("photo")
    parser.add_argument("--questions", type=int, default=60)
    parser.add_argument("--rows", type=int, help="rows in one group, found automatically if not given")
    parser.add_argument("--choices", default=" ".join(CHOICES), help="labels from left to right, for example \"A B C D\"")
    args = parser.parse_args()
    result = Scanner().scan(read_gray(args.photo), args.questions, args.rows, args.choices.split())
    print("No full sheet found" if result is None else json.dumps(result, ensure_ascii=False, indent=2))
