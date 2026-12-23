"""Read a photo of an answer sheet with the two ONNX models.

python scan.py photo.jpg --questions 20 --choices "ก ข ค ง"
"""
import argparse
import json
from pathlib import Path

import cv2
import numpy as np

import layout as L

SCALE = 6  # pixels per mm after the sheet is straightened
CORNER_INPUT = (192, 256)  # width, height
CROP_MM = 3.4  # half size of the square cut around a bubble
CROP_PX = 32
CORNER_MIN_SCORE = 0.5
EMPTY, MARKED, ERASED = 0, 1, 2
MODEL_DIR = Path(__file__).parent / "models"


def read_gray(path):
    # np.fromfile also works when the path has Thai letters
    image = cv2.imdecode(np.fromfile(path, np.uint8), cv2.IMREAD_GRAYSCALE)
    if image is None:
        raise ValueError(f"cannot read image: {path}")
    return image


def straighten(photo, corners):
    """Turn the photo into a flat, upright page."""
    target = np.float32(L.CORNERS) * SCALE
    matrix = cv2.getPerspectiveTransform(np.float32(corners), target)
    size = (L.PAGE_W * SCALE, L.PAGE_H * SCALE)
    return cv2.warpPerspective(photo, matrix, size, borderMode=cv2.BORDER_REPLICATE)


def cut_bubble(page, x, y):
    half = CROP_MM * SCALE
    crop = cv2.getRectSubPix(page, (round(half * 2), round(half * 2)), (x * SCALE, y * SCALE))
    return cv2.resize(crop, (CROP_PX, CROP_PX), interpolation=cv2.INTER_AREA)


def heatmaps_to_corners(heatmaps):
    """Return corner positions from 0 to 1, and a score for each corner."""
    points, scores = [], []
    for heat in heatmaps:
        h, w = heat.shape
        y, x = np.unravel_index(heat.argmax(), heat.shape)
        scores.append(float(heat[y, x]))
        # Average around the peak gives a position between pixels
        ys, xs = np.mgrid[max(y - 1, 0) : min(y + 2, h), max(x - 1, 0) : min(x + 2, w)]
        weight = heat[ys, xs] + 1e-6
        points.append((((xs + 0.5) * weight).sum() / weight.sum() / w, ((ys + 0.5) * weight).sum() / weight.sum() / h))
    return np.array(points), scores


def refine_corner(photo, point, sheet_width):
    """The model sees a small image, so find the exact square centre in the full photo."""
    side = sheet_width * L.CORNER_SIZE / (L.CORNERS[1][0] - L.CORNERS[0][0])
    reach = int(side * 1.1)
    x0, y0 = max(int(point[0]) - reach, 0), max(int(point[1]) - reach, 0)
    window = photo[y0 : int(point[1]) + reach, x0 : int(point[0]) + reach]
    if min(window.shape) < 5:
        return point
    _, dark = cv2.threshold(window, 0, 255, cv2.THRESH_BINARY_INV + cv2.THRESH_OTSU)
    best, best_distance = point, side * 0.8
    for contour in cv2.findContours(dark, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)[0]:
        m = cv2.moments(contour)
        if not 0.45 * side**2 < m["m00"] < 1.8 * side**2:
            continue
        centre = np.array([m["m10"] / m["m00"] + x0, m["m01"] / m["m00"] + y0])
        distance = np.linalg.norm(centre - point)
        if distance < best_distance:
            best, best_distance = centre, distance
    return best


class Scanner:
    def __init__(self, model_dir=MODEL_DIR):
        import onnxruntime as ort

        self.corner_model = ort.InferenceSession(str(Path(model_dir) / "corners.onnx"))
        self.bubble_model = ort.InferenceSession(str(Path(model_dir) / "bubbles.onnx"))

    def find_corners(self, photo):
        """Return the 4 corners in pixels, or None if the whole sheet is not visible."""
        small = cv2.resize(photo, CORNER_INPUT, interpolation=cv2.INTER_AREA)
        heatmaps = self.corner_model.run(None, {"image": small[None, None].astype(np.float32)})[0][0]
        points, scores = heatmaps_to_corners(heatmaps)
        if min(scores) < CORNER_MIN_SCORE:
            return None
        h, w = photo.shape
        points = points * (w, h)
        if not cv2.isContourConvex(np.float32(points)):
            return None
        width = np.linalg.norm(points[1] - points[0])
        return np.array([refine_corner(photo, p, width) for p in points])

    def classify(self, page, positions):
        crops = np.stack([cut_bubble(page, x, y) for x, y in positions])
        return self.bubble_model.run(None, {"crops": crops[:, None].astype(np.float32)})[0].argmax(1)

    def scan(self, photo, count, choices):
        """Return the reading, or None when no full sheet is found."""
        corners = self.find_corners(photo)
        if corners is None:
            return None
        page = straighten(photo, corners)

        # The small extra mark must be at the top left. If not, the sheet is upside down.
        def darkness(img):
            x, y = np.array(L.TOP_MARK) * SCALE
            return img[y - 6 : y + 7, x - 6 : x + 7].mean()

        flipped = page[::-1, ::-1]
        if darkness(flipped) < darkness(page):
            page = flipped.copy()

        code_spots = L.code_bubbles()
        answer_spots = L.question_bubbles(count, choices)
        kinds = self.classify(page, [spot[2:] for spot in code_spots + answer_spots])

        digits = [""] * L.CODE_DIGITS
        for (pos, digit, _, _), kind in zip(code_spots, kinds):
            if kind == MARKED:
                digits[pos] += str(digit)
        # "?" means that digit is blank or has two marks
        code = "".join(d if len(d) == 1 else "?" for d in digits)

        questions = {n: {"marked": [], "erased": []} for n in range(1, count + 1)}
        for (number, choice, _, _), kind in zip(answer_spots, kinds[len(code_spots) :]):
            if kind == MARKED:
                questions[number]["marked"].append(choice)
            elif kind == ERASED:
                questions[number]["erased"].append(choice)

        # Same format as POST /exams/:id/scores. No answer or many answers count as "".
        answers = [q["marked"][0] if len(q["marked"]) == 1 else "" for q in questions.values()]
        return {
            "examId": cv2.QRCodeDetector().detectAndDecode(page)[0],
            "studentCode": code,
            "answers": answers,
            "blank": [n for n, q in questions.items() if not q["marked"]],
            "multiple": {n: q["marked"] for n, q in questions.items() if len(q["marked"]) > 1},
            "erased": {n: q["erased"] for n, q in questions.items() if q["erased"]},
        }


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("photo")
    parser.add_argument("--questions", type=int, default=20)
    parser.add_argument("--choices", default="ก ข ค ง")
    args = parser.parse_args()
    result = Scanner().scan(read_gray(args.photo), args.questions, args.choices.split())
    print("No full sheet found" if result is None else json.dumps(result, ensure_ascii=False, indent=2))
