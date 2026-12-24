"""Let the app use the scanner. Only this computer can reach it; the app goes through src/app/api/scan+api.ts.

python serve.py
"""
import argparse
import base64
import json
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

import cv2
import numpy as np

from bubble import read_bubbles
from scan import Scanner

MAX_BYTES = 30_000_000
MARKS_SIZE = (75, 69)  # width, height of the small picture of the marks, about 3 pixels per answer cell
SAME_SHEET = 0.7  # above this the marks are from the same sheet. Measured: same sheet 0.87 to 1, other sheets up to 0.46


def bubble_corners(photo):
    """Return the 4 outer bubbles in pixels, or None. Takes about a second."""
    bubbles = read_bubbles(photo)
    if not bubbles:
        return None
    points = np.array([value[1:] for value in bubbles.values()])
    across, down = points.sum(1), points[:, 0] - points[:, 1]
    return points[[across.argmin(), down.argmax(), across.argmax(), down.argmin()]]


def picture_marks(photo, corners):
    """A small picture of the pen marks only. Rows and columns that are dark everywhere are printed, so they are taken away."""
    w, h = MARKS_SIZE[0] * 4, MARKS_SIZE[1] * 4
    matrix = cv2.getPerspectiveTransform(np.float32(corners), np.float32([(0, 0), (w, 0), (w, h), (0, h)]))
    flat = cv2.GaussianBlur(cv2.warpPerspective(photo, matrix, (w, h)), (0, 0), 4)
    marks = cv2.resize(flat, MARKS_SIZE, interpolation=cv2.INTER_AREA).astype(np.float32)
    marks -= np.median(marks, axis=0)
    marks -= np.median(marks, axis=1)[:, None]
    return marks.round().astype(int)


def check(photo, previous, try_bubbles):
    """Is a whole sheet in the photo, and is it the sheet that was taken before? previous is "marks" from that photo, or None."""
    corners, sheet = scanner.find_corners(photo), "green"
    if corners is None and try_bubbles:
        corners, sheet = bubble_corners(photo), "bubble"
    if corners is None:
        return {"found": False}
    marks = picture_marks(photo, corners).ravel()
    same = previous is not None and len(previous) == len(marks) and np.nan_to_num(np.corrcoef(marks, previous)[0, 1]) > SAME_SHEET
    return {"found": True, "sheet": sheet, "corners": (corners / photo.shape[::-1]).round(4).tolist(), "marks": marks.tolist(), "same": bool(same)}


class Handler(BaseHTTPRequestHandler):
    def do_POST(self):
        """Body: {"image": base64 photo, "questions": 60, "choices": ["ก", "ข", "ค", "ง"]}

        Or, to only check if a sheet is in the photo: {"image": base64 photo, "check": true, "previous": marks or null, "bubbles": true}
        """
        try:
            size = int(self.headers.get("Content-Length", 0))
            if not 0 < size <= MAX_BYTES:
                return self.reply(413, {"error": "photo is missing or too big"})
            body = json.loads(self.rfile.read(size))
            data = base64.b64decode(body["image"].split(",")[-1])  # browsers send "data:image/jpeg;base64,..."
            photo = cv2.imdecode(np.frombuffer(data, np.uint8), cv2.IMREAD_GRAYSCALE)
            if photo is None:
                raise ValueError("bad photo")
            if body.get("check"):
                return self.reply(200, check(photo, body.get("previous"), body.get("bubbles", False)))
            count, choices = int(body["questions"]), [str(c) for c in body["choices"]]
            if not 1 <= count <= 200:
                raise ValueError("bad question count")
        except (KeyError, TypeError, ValueError, AttributeError, cv2.error) as error:
            return self.reply(400, {"error": str(error)})
        result = scanner.scan(photo, count, choices=choices)
        self.reply(200, {"found": result is not None, **(result or {})})

    def reply(self, status, value):
        data = json.dumps(value, ensure_ascii=False).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--port", type=int, default=8765)
    args = parser.parse_args()
    scanner = Scanner()
    print(f"scanner ready on http://127.0.0.1:{args.port}", flush=True)
    ThreadingHTTPServer(("127.0.0.1", args.port), Handler).serve_forever()
