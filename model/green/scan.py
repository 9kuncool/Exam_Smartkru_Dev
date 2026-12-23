"""Read a photo of a Thai green answer sheet with the two ONNX models.

python scan.py photo.jpg --questions 60
"""
import argparse
import json
from pathlib import Path

import cv2
import numpy as np

from sheet import BLOCK_W, BLOCKS, CHOICES, HEAD_H, NUMBER_W, ROWS, TABLE_W, cells

SCALE = 32  # pixels per cell after the table is straightened
CORNER_INPUT = (288, 384)  # width, height
CROP_CELLS = 0.62  # half size of the square cut around a cell
CROP_PX = 32
CORNER_MIN_SCORE = 0.5
EMPTY, MARKED, CANCELLED = 0, 1, 2
MODEL_DIR = Path(__file__).parent / "models"


def read_gray(path):
    # np.fromfile also works when the path has Thai letters
    image = cv2.imdecode(np.fromfile(path, np.uint8), cv2.IMREAD_GRAYSCALE)
    if image is None:
        raise ValueError(f"cannot read image: {path}")
    return image


def straighten(photo, corners, rows):
    """Cut out the table as a flat image."""
    w, h = TABLE_W * SCALE, (HEAD_H + rows) * SCALE
    matrix = cv2.getPerspectiveTransform(np.float32(corners), np.float32([(0, 0), (w, 0), (w, h), (0, h)]))
    return cv2.warpPerspective(photo, matrix, (round(w), round(h)), borderMode=cv2.BORDER_REPLICATE)


def cut_cell(table, x, y):
    size = round(CROP_CELLS * SCALE * 2)
    crop = cv2.getRectSubPix(table, (size, size), (x * SCALE, y * SCALE))
    return cv2.resize(crop, (CROP_PX, CROP_PX), interpolation=cv2.INTER_AREA)


def count_rows(photo, corners):
    """Try 15, 20, 25 and 30 rows, and keep the one where lines are dark and the space between is light."""
    scores = {}
    for rows in ROWS:
        table = straighten(photo, corners, rows).astype(np.float32)
        # Look only at the answer cells, a few pixels wide on each side of the expected position
        columns = np.concatenate([
            np.arange(round((b * BLOCK_W + NUMBER_W) * SCALE), round((b + 1) * BLOCK_W * SCALE)) for b in range(BLOCKS)
        ])
        profile = np.median(table[:, columns[columns < table.shape[1]]], axis=1)
        at = lambda shift: np.mean([
            profile[round((HEAD_H + r + shift) * SCALE) - 3 : round((HEAD_H + r + shift) * SCALE) + 4].min() for r in range(1, rows)
        ])
        scores[rows] = at(0.5) - at(0)
    return max(scores, key=scores.get)


def is_upside_down(table):
    """The number columns are green. When the sheet is upside down they are on the wrong side."""
    middle = table[round(HEAD_H * SCALE) : -round(HEAD_H * SCALE)]

    def darkness(img):
        return np.mean([
            np.median(img[:, round((b * BLOCK_W + 0.2) * SCALE) : round((b * BLOCK_W + NUMBER_W - 0.2) * SCALE)]) for b in range(BLOCKS)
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


def read_table(photo, corners, classify, count, rows=None):
    """Read the answers when the 4 corners are known. classify turns crops into 0, 1 or 2."""
    if is_upside_down(straighten(photo, corners, 20)):
        corners = np.roll(corners, 2, axis=0)
    rows = rows or count_rows(photo, corners)
    table = straighten(photo, corners, rows)
    spots = [s for s in cells(rows) if s[0] <= count]
    kinds = classify(np.stack([cut_cell(table, x, y) for _, _, x, y in spots]))
    questions = {n: {"marked": [], "cancelled": []} for n in range(1, count + 1)}
    for (number, choice, _, _), kind in zip(spots, kinds):
        if number in questions and kind != EMPTY:
            questions[number]["marked" if kind == MARKED else "cancelled"].append(choice)
    return {
        "sheetQuestions": rows * BLOCKS,
        # Same format as POST /exams/:id/scores. No answer or many answers count as "".
        "answers": [q["marked"][0] if len(q["marked"]) == 1 else "" for q in questions.values()],
        "blank": [n for n, q in questions.items() if not q["marked"]],
        "multiple": {n: q["marked"] for n, q in questions.items() if len(q["marked"]) > 1},
        "cancelled": {n: q["cancelled"] for n, q in questions.items() if q["cancelled"]},
    }


class Scanner:
    def __init__(self, model_dir=MODEL_DIR):
        import onnxruntime as ort

        self.corner_model = ort.InferenceSession(str(Path(model_dir) / "corners.onnx"))
        self.cell_model = ort.InferenceSession(str(Path(model_dir) / "cells.onnx"))

    def find_corners(self, photo):
        """Return the 4 table corners in pixels, or None if the whole table is not visible."""
        small = cv2.resize(photo, CORNER_INPUT, interpolation=cv2.INTER_AREA)
        heatmaps = self.corner_model.run(None, {"image": small[None, None].astype(np.float32)})[0][0]
        points, scores = heatmaps_to_corners(heatmaps)
        points = points * (photo.shape[1], photo.shape[0])
        if min(scores) < CORNER_MIN_SCORE or not cv2.isContourConvex(np.float32(points)):
            return None
        return points

    def classify(self, crops):
        return self.cell_model.run(None, {"crops": crops[:, None].astype(np.float32)})[0].argmax(1)

    def scan(self, photo, count, rows=None):
        """Return the reading, or None when no full table is found."""
        corners = self.find_corners(photo)
        return None if corners is None else read_table(photo, corners, self.classify, count, rows)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("photo")
    parser.add_argument("--questions", type=int, default=60)
    parser.add_argument("--rows", type=int, choices=ROWS, help="rows in one group, found automatically if not given")
    args = parser.parse_args()
    result = Scanner().scan(read_gray(args.photo), args.questions, args.rows)
    print("No full sheet found" if result is None else json.dumps(result, ensure_ascii=False, indent=2))
