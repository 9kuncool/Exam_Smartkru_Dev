"""Read a photo of an answer sheet: a sheet with X marks, or a sheet with round bubbles.

python scan.py photo.jpg --questions 60 --choices "ก ข ค ง"
python scan.py photo.jpg --questions 60 --choices "A B C D E"
"""
import argparse
import json
from dataclasses import dataclass, replace
from functools import lru_cache
from pathlib import Path

import cv2
import numpy as np

from bubble import read_bubbles
from sheet import CHOICES, HEAD_H, LAYOUTS, SHOP, Layout, cells

SCALE = 32  # pixels per cell after the table is straightened
CORNER_INPUT = (288, 384)  # width, height
YOLO_INPUT = 640
CROP_CELLS = 0.62  # half size of the square cut around a cell
CROP_PX = 32
TABLE_INPUT = (96, 128)  # width, height of the flat table for the direction model
CORNER_MIN_SCORE = 0.5
FIT_SCALE = 16  # pixels per cell when the corners are moved to fit the printed lines
FIT_STEPS = (0.5, 0.25, 0.12, 0.06)  # how far the corners move at first and at the end, in cells
NUMBER_WEIGHT = 0.3  # how much the dark number columns count, next to the lines
MOVE_COST = 0.15  # taken off the fit when a corner has moved by one cell
SURE_FIT = 0.6  # the direction is right when the lines fit this well
MIN_TURN_FIT = 0.3  # the lines must fit this well to overrule the direction model
MIN_FIT = 0.3  # below this the printed lines are not where they should be, so the corners must be wrong
MIN_FIT_UNSURE = 0.5  # the same, when the corner model is not sure about a corner
ROW_BELOW = 0.1  # the table may be one row too high when the row below it looks this much more like a row than its first row
MIN_ROW_GAIN = 0.16  # how much better it must be with all rows one lower, see move_down
WASHED_OUT = 0.9  # glare makes a cell pale: its contrast is below this share of the usual contrast in the table,
GLARE_LIGHT = 1.04  # and its paper is this much brighter than usual
MUCH_GLARE = 0.15  # with glare on this share of the table, all cells are treated as pale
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


def even_out(image):
    """Bring back the contrast where light is mirrored in the paper or the screen."""
    return cv2.createCLAHE(3.0, (8, 8)).apply(image)


def find_glare(table):
    """True where light is mirrored: brighter than usual, and less contrast. A shadow or a crease is not both. 4 times smaller than the table."""
    small = cv2.resize(table, None, fx=0.25, fy=0.25, interpolation=cv2.INTER_AREA)
    small = cv2.GaussianBlur(small, (0, 0), 0.8).astype(np.float32)
    around = np.ones((SCALE * 7 // 4 | 1,) * 2, np.uint8)
    light, dark = cv2.dilate(small, around), cv2.erode(small, around)
    contrast, light = (cv2.GaussianBlur(x, (0, 0), SCALE / 4) for x in ((light - dark) / np.maximum(light, 1), light))
    glare = (contrast < WASHED_OUT * np.percentile(contrast, 75)) & (light > GLARE_LIGHT * np.median(light))
    return glare | (glare.mean() > MUCH_GLARE)


def cut_cells(table, spots):
    """Cut out all cells. Cells in glare come from the evened out table, because a pale mark looks like an erased one."""
    glare, even = find_glare(table), even_out(table)
    h, w = glare.shape
    washed_out = [glare[min(int(y * SCALE / 4), h - 1), min(int(x * SCALE / 4), w - 1)] for _, _, x, y in spots]
    return np.stack([cut_cell(even if pale else table, x, y) for pale, (_, _, x, y) in zip(washed_out, spots)])


def find_thin_lines(photo, corners):
    """From 0 to 1, high where there is a thin dark line. One cell is FIT_SCALE pixels wide in the photo."""
    lines = cv2.morphologyEx(photo, cv2.MORPH_BLACKHAT, np.ones((7, 7), np.uint8))
    table = cv2.fillConvexPoly(np.zeros_like(lines), corners.astype(np.int32), 1) == 1
    # Pen marks are darker than printed lines. The limit is about as dark as a printed line, so the marks do not win.
    limit = max(np.percentile(lines[table], 85), 1) if table.any() else 1
    return np.minimum(lines / limit, 1).astype(np.float32)


@lru_cache(4096)
def line_points(layout, rows, head_h):
    """Points on the horizontal lines, on the vertical lines, halfway between them, and in the number columns. From 0 to 1 in the table.

    Returned as x, y, 1 in one array, and where each of the 5 groups starts.
    """
    beside = np.array([0.3])  # not in the middle, where the pen marks are
    first = np.array([layout.start(b) + layout.number_w for b in range(layout.blocks)])[:, None]
    x_lines, x_spaces = (first + np.arange(layout.choices + 1)).ravel(), (first + np.arange(layout.choices) + 0.5).ravel()
    y_lines, y_spaces = head_h + np.arange(rows + 1), head_h + np.arange(rows) + 0.5
    x_beside = (first[..., None] + np.arange(layout.choices)[:, None] + beside).ravel()
    y_beside = (head_h + np.arange(rows)[:, None] + beside).ravel()
    groups = [(x_beside, y_lines), (x_lines, y_beside), (x_beside, y_spaces), (x_spaces, y_beside), (first.ravel() - layout.number_w / 2, y_spaces)]
    grids = [np.stack(np.meshgrid(x, y)).reshape(2, -1) for x, y in groups]
    points = np.concatenate(grids, axis=1) / [[layout.table_w], [head_h + rows]]
    return np.vstack([points, np.ones(points.shape[1])]).astype(np.float32), np.cumsum([0] + [g.shape[1] for g in grids[:-1]])


def line_fit(lines, shades, corners, points):
    """How well the printed lines and the dark number columns are where they should be."""
    matrix = cv2.getPerspectiveTransform(np.float32([(0, 0), (1, 0), (1, 1), (0, 1)]), np.float32(corners))
    points, starts = points
    x, y, z = matrix.astype(np.float32) @ points
    x, y = (x / z).clip(0, lines.shape[1] - 1).astype(np.intp), (y / z).clip(0, lines.shape[0] - 1).astype(np.intp)
    sizes = np.diff(starts, append=len(x))
    on_rows, on_columns, off_rows, off_columns, _ = np.add.reduceat(lines[y, x], starts) / sizes
    shade = np.add.reduceat(shades[y, x], starts) / sizes
    # A shaken photo can lose the lines in one direction, so each part counts on its own
    return (on_rows - off_rows + on_columns - off_columns) / 2 + NUMBER_WEIGHT * np.clip((shade[2] - shade[4]) / 50, -1, 1)


@dataclass
class Fit:
    corners: np.ndarray
    layout: Layout
    start: np.ndarray  # corners before they were moved
    rows: int
    head_h: float  # shops print headers from 2 to 3 rows high
    score: float = 0


def improve_fit(lines, shades, fit, step, rounds=3):
    """Move the corners up to a few steps, and change the header and the number column, while the lines fit better. A step is in cells."""
    top, right, bottom, left = (np.roll(fit.corners, -1, axis=0) - fit.corners)
    across = (top - bottom) / 2 / fit.layout.table_w * step
    down = (right - left) / 2 / (fit.head_h + fit.rows) * step
    blurred = cv2.GaussianBlur(lines, (0, 0), max(step * FIT_SCALE / 2, 0.8))

    def attempt(**change):
        new = replace(fit, **change)
        new.score = score(new)
        return new if new.score > fit.score else fit

    def score(fit):
        moved = np.linalg.norm(fit.corners - fit.start, axis=1).max() / FIT_SCALE
        return line_fit(blurred, shades, fit.corners, line_points(fit.layout, fit.rows, fit.head_h)) - MOVE_COST * moved**2

    fit.score = score(fit)
    for _ in range(rounds):
        before = fit.score
        for head_h in np.arange(1.7, 3.4, 0.15) if step == FIT_STEPS[0] else (fit.head_h - step / 2, fit.head_h + step / 2):
            fit = attempt(head_h=head_h)
        for number_w in (fit.layout.number_w - step / 5, fit.layout.number_w + step / 5):
            if 0.85 < number_w < 1.45:
                fit = attempt(layout=replace(fit.layout, number_w=number_w))
        for group in ([0], [1], [2], [3], [0, 1], [2, 3], [0, 3], [1, 2]):
            for x, y in ((0, -1), (0, 1), (-1, 0), (1, 0), (-1, -1), (1, 1), (-1, 1), (1, -1), (0, -2), (0, 2)):
                corners = fit.corners.copy()
                corners[group] += x * across + y * down
                fit = attempt(corners=corners)
        if fit.score < before * 1.01:
            break
    return fit


def flat_to_photo(fit, x, y):
    """Move all points with these x and y from the flat table, in cells, to the photo."""
    w, h = fit.layout.table_w, fit.head_h + fit.rows
    matrix = cv2.getPerspectiveTransform(np.float32([(0, 0), (w, 0), (w, h), (0, h)]), np.float32(fit.corners))
    return cv2.perspectiveTransform(np.stack(np.meshgrid(x, y), axis=-1).reshape(-1, 1, 2).astype(np.float64), matrix)[:, 0]


def move_down(lines, shades, fit):
    """Move all rows down by one when the last header row was taken as the first row.

    The rows look alike, so the lines fit almost as well then, but every answer would be wrong.
    """
    blurred = cv2.GaussianBlur(lines, (0, 0), 0.8)
    numbers = np.array([fit.layout.start(b) for b in range(fit.layout.blocks)])[:, None]
    choices = numbers + fit.layout.number_w + np.arange(fit.layout.choices + 1)

    def darkness(x, y):
        x, y = flat_to_photo(fit, x, y).T
        inside = (x >= 0) & (y >= 0) & (x < lines.shape[1]) & (y < lines.shape[0])
        return blurred[y[inside].astype(int), x[inside].astype(int)].sum() / len(x)

    def row_fit(row):  # low in the header, because of its letters, and below the table
        y = fit.head_h + row + np.array([0.2, 0.35, 0.65, 0.8])
        return darkness(choices, y) - darkness(choices[:, :-1] + 0.5, y)

    def number_line(row):  # the line above a row in the number column. The header has no lines there
        x, y = numbers + fit.layout.number_w * np.array([0.1, 0.2, 0.8, 0.9]), fit.head_h + row
        return darkness(x, y) - darkness(x, y + np.array([-0.3, 0.3]))

    if row_fit(fit.rows) < row_fit(0) + ROW_BELOW:
        return fit
    lower = np.vstack([fit.corners[:2], flat_to_photo(fit, [0, fit.layout.table_w], fit.head_h + fit.rows + 1)[::-1]])
    # Either the bottom was too high, or the header is higher than usual
    fits = [replace(fit, corners=corners, start=corners, head_h=fit.head_h + 1) for corners in (lower, fit.corners)]
    for step in FIT_STEPS[1:]:
        fits = [improve_fit(lines, shades, new, step) for new in fits]
    best = max(fits, key=lambda new: new.score)
    gain = best.score - fit.score + 0.2 * (number_line(1) - number_line(0))
    return best if gain > MIN_ROW_GAIN else fit


def fit_table(photo, corners, turned, rows=None):
    """Find the layout, the rows and the header height, and move the corners to where the printed lines fit best.

    turned is what the direction model says. The lines decide when they fit much better the other way.
    """
    scale = min(FIT_SCALE * SHOP.table_w / np.linalg.norm(corners[1] - corners[0]), 1)
    small = cv2.resize(photo, None, fx=scale, fy=scale, interpolation=cv2.INTER_AREA)
    lines = find_thin_lines(small, corners * scale)
    shades = cv2.GaussianBlur(small, (0, 0), FIT_SCALE / 5).astype(np.float32)

    def best_fit(turned):
        start = np.roll(corners, 2, axis=0) * scale if turned else corners * scale
        fits = [Fit(start, layout, start, n, 2.5) for layout in LAYOUTS for n in ([rows] if rows else layout.rows)]
        for step, rounds, keep in zip(FIT_STEPS, (1, 3, 3, 3), (3, 1, 1, 1)):
            fits = sorted((improve_fit(lines, shades, fit, step, rounds) for fit in fits), key=lambda fit: -fit.score)[:keep]
        return fits[0]

    best = best_fit(turned)
    if best.score < SURE_FIT:
        other = best_fit(not turned)
        if other.score > max(1.4 * best.score, MIN_TURN_FIT):
            best = other
    best = move_down(lines, shades, best)
    return replace(best, corners=best.corners / scale)


def small_table(photo, corners):
    """The whole table as a small flat image, for the direction model."""
    return cv2.resize(straighten(photo, corners, 20), TABLE_INPUT, interpolation=cv2.INTER_AREA)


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


def list_bubbles(bubbles, count, choices=CHOICES):
    """The same result for a bubble sheet, from what read_bubbles found."""
    return list_answers({k: v[0] for k, v in bubbles.items()}, count, choices, max(n for n, _ in bubbles), "bubble")


def read_table(photo, fit, classify, count, choices=CHOICES):
    """Read the answers when the table is known. classify turns crops into 0, 1 or 2."""
    table = straighten(photo, fit.corners, fit.rows, fit.head_h, fit.layout)
    spots = [s for s in cells(fit.rows, fit.layout, fit.head_h) if s[0] <= count]
    kinds = classify(cut_cells(table, spots))
    places = {(number, CHOICES.index(choice)): int(kind) for (number, choice, _, _), kind in zip(spots, kinds)}
    return list_answers(places, count, choices, fit.rows * fit.layout.blocks, "green")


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
        self.direction_model = ort.InferenceSession(str(Path(model_dir) / "direction.onnx"))

    def find_corners(self, photo, sure=4):
        """Return the 4 table corners in pixels, or None if fewer than this many of them are clearly visible."""
        if self.yolo:
            return self.find_corners_yolo(photo)
        small = cv2.resize(photo, CORNER_INPUT, interpolation=cv2.INTER_AREA)
        heatmaps = self.corner_model.run(None, {"image": small[None, None].astype(np.float32)})[0][0]
        points, scores = heatmaps_to_corners(heatmaps)
        points = points * (photo.shape[1], photo.shape[0])
        if sum(score >= CORNER_MIN_SCORE for score in scores) < sure or not cv2.isContourConvex(np.float32(points)):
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

    def turned(self, table):
        return self.direction_model.run(None, {"table": table[None, None].astype(np.float32)})[0][0].argmax() == 1

    def find_table(self, photo, corners, min_fit, rows=None):
        """Return the Fit, or None when the lines do not fit, because then every answer would be wrong."""
        turned = self.turned(small_table(photo, corners))
        fit = fit_table(photo, corners, turned, rows)
        if fit.score >= min_fit:
            return fit
        if fit.score < MIN_FIT:  # never better with more contrast, measured on 36 photos with glare
            return None
        fit = fit_table(even_out(photo), corners, turned, rows)  # glare can hide the lines
        return fit if fit.score >= MIN_FIT_UNSURE else None

    def find_sheet(self, photo, rows=None):
        """Return the Fit of a table, or what read_bubbles found. The other one is None, or both when there is no whole sheet."""
        corners = self.find_corners(photo)
        # A clear table goes first, because the bubble reader can mistake a messy table for bubbles
        fit = self.find_table(photo, corners, MIN_FIT, rows) if corners is not None else None
        bubbles = None if fit else read_bubbles(photo)
        if fit or bubbles or corners is not None:
            return fit, bubbles
        corners = self.find_corners(photo, sure=3)  # one corner can be hidden by glare
        return (self.find_table(photo, corners, MIN_FIT_UNSURE, rows) if corners is not None else None), None

    def scan(self, photo, count, rows=None, choices=CHOICES):
        """Return the reading, or None when no full sheet is found. The kind of sheet is found automatically."""
        fit, bubbles = self.find_sheet(photo, rows)
        if fit:
            return read_table(photo, fit, self.classify, count, choices)
        return None if bubbles is None else list_bubbles(bubbles, count, choices)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("photo")
    parser.add_argument("--questions", type=int, default=60)
    parser.add_argument("--rows", type=int, help="rows in one group, found automatically if not given")
    parser.add_argument("--choices", default=" ".join(CHOICES), help="labels from left to right, for example \"A B C D\"")
    args = parser.parse_args()
    result = Scanner().scan(read_gray(args.photo), args.questions, args.rows, args.choices.split())
    print("No full sheet found" if result is None else json.dumps(result, ensure_ascii=False, indent=2))
