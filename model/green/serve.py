"""Let the app use the scanner. Only this computer can reach it; the app goes through src/app/api/scan+api.ts.

python serve.py
"""
import argparse
import base64
import json
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

import cv2
import numpy as np

from bubble import alike, mark_pictures, read_bubbles
from scan import EMPTY, MARKED, SCALE, Scanner, cut_cell, list_bubbles, read_table, small_table, straighten
from sheet import cells

MAX_BYTES = 30_000_000
MAX_KEPT = 300  # photos in the --keep folder, the oldest are removed
OTHER_ANSWERS = 1  # a pale mark can be read differently in the next photo of the same bubble sheet
MAX_MARKS = 12  # enough to tell two sheets apart, and still quick to send
MARK_PX = 24  # size of the picture of one mark, a bit less than a cell
MARK_AWAY = 10  # the same mark can be this many pixels away in the next photo, about 0.4 cell
SAME_MARKS = 0.76  # above this the X marks were drawn by the same hand. Measured: 34 of 35 pairs of the same sheet, and 0 of 71 other pairs, are above it

INK_MARKS = 30  # marks of a bubble sheet to compare by shape
INK_PX = 12  # size of the picture of one such mark
INK_LEAST = 8  # with fewer marks the shapes say nothing
INK_SAME, INK_OTHER = 1.5, 0.9  # limits for alike() times the square root of the number of marks. Between them it is not clear.
# Measured with test sheets that have the same answers: the same sheet 1.97 or more, another sheet 1.06 or less


def bubble_corners(bubbles):
    """Return the 4 outer bubbles in pixels."""
    points = np.array([value[1:] for value in bubbles.values()])
    across, down = points.sum(1), points[:, 0] - points[:, 1]
    return points[[across.argmin(), down.argmax(), across.argmax(), down.argmin()]]


def compare_marks(photo, fit, previous):
    """Return small pictures of the X marks, and if they are the marks from before.

    The shape of each X is compared, not only its place, so two students with the same answers are still two sheets.
    """
    table = straighten(photo, fit.corners, fit.rows, fit.head_h, fit.layout)
    spots = [(x, y) for _, _, x, y in cells(fit.rows, fit.layout, fit.head_h)]
    zoom = 0.8  # 26 pixels per cell
    small = cv2.resize(table, None, fx=zoom, fy=zoom, interpolation=cv2.INTER_AREA)

    def cut(i, size):
        return cv2.getRectSubPix(small, (size, size), (spots[i][0] * SCALE * zoom, spots[i][1] * SCALE * zoom))

    crops = np.stack([cut_cell(table, x, y) for x, y in spots])
    marked = np.flatnonzero(scanner.classify(crops) != EMPTY)
    marks = {"rows": fit.rows, "cells": {int(i): cut(i, MARK_PX).ravel().tolist() for i in marked[:MAX_MARKS]}}
    if not isinstance(previous, dict) or previous.get("rows") != fit.rows:
        return marks, False
    if not previous["cells"]:
        return marks, len(marked) == 0
    alike = [cv2.matchTemplate(cut(int(i), MARK_PX + 2 * MARK_AWAY), np.array(old, np.uint8).reshape(MARK_PX, MARK_PX), cv2.TM_CCOEFF_NORMED).max() for i, old in previous["cells"].items()]
    return marks, np.mean(alike) > SAME_MARKS


def compare_answers(photo, bubbles, previous):
    """The same for a bubble sheet, by its answers. Return also "ink": if the marks were drawn by the same hand.

    Two students can have the same answers. Then only the shape of the marks is different: "same", "other", or None when it is not clear.
    """
    answers = {}
    for (number, choice), (kind, _, _) in bubbles.items():
        answers[number] = answers.get(number, "") + (str(choice) if kind == MARKED else "")
    answers = list(answers.values())
    pictures = mark_pictures(photo, bubbles, INK_MARKS, INK_PX)
    marks = {"answers": answers, "ink": {key: picture.ravel().tolist() for key, picture in pictures.items()}}
    before = previous.get("answers") if isinstance(previous, dict) else None
    if before is None or len(before) != len(answers):
        return marks, False, None
    both = [key for key in pictures if key in previous["ink"]]
    ink = None
    if len(both) >= INK_LEAST:
        score = alike([pictures[key] for key in both], [previous["ink"][key] for key in both]) * len(both) ** 0.5
        ink = "same" if score > INK_SAME else "other" if score < INK_OTHER else None
    # A blurred photo can read more answers differently, but the marks still have the same shape
    same = ink == "same" or sum(a != b for a, b in zip(answers, before)) <= OTHER_ANSWERS
    return marks, same, ink


def check(photo, previous, exam=None):
    """Is a whole sheet in the photo, and is it the sheet that was taken before? previous is "marks" from that photo, or None.

    With exam, the number of questions and the choices, the answers are read too, so the photo is not sent a second time.
    """
    fit, bubbles = scanner.find_sheet(photo)
    if not fit and not bubbles:
        return {"found": False}
    corners = fit.corners if fit else bubble_corners(bubbles)
    marks, same, ink = (*compare_marks(photo, fit, previous), None) if fit else compare_answers(photo, bubbles, previous)
    result = {"found": True, "sheet": "green" if fit else "bubble", "corners": (corners / photo.shape[::-1]).round(4).tolist(), "marks": marks, "same": bool(same), "ink": ink}
    if exam:
        result["reading"] = read_table(photo, fit, scanner.classify, *exam) if fit else list_bubbles(bubbles, *exam)
    return result


def turn_upright(photo, turn):
    """Turn the photo clockwise by turn degrees, so it looks like the phone screen. A phone held flat can send a sideways photo.

    When a wide photo shows no table, it is still sideways. Then the sheet itself shows which side is up.
    """
    if turn % 360:
        photo = cv2.rotate(photo, {90: cv2.ROTATE_90_CLOCKWISE, 180: cv2.ROTATE_180, 270: cv2.ROTATE_90_COUNTERCLOCKWISE}[turn % 360])
    if photo.shape[1] > photo.shape[0] and scanner.find_corners(photo) is None:
        side = cv2.rotate(photo, cv2.ROTATE_90_CLOCKWISE)
        corners = scanner.find_corners(side)
        if corners is not None:
            return cv2.rotate(side, cv2.ROTATE_180) if scanner.turned(small_table(side, corners)) else side
        if read_bubbles(side, sure=True):  # it also finds out if side is upside down, when the sheet is read
            return side
    return photo


def keep_photo(folder, data, turn, result):
    """Save the photo as it came from the phone, to find out later why no sheet was found."""
    folder.mkdir(parents=True, exist_ok=True)
    name = f"{time.strftime('%Y%m%d-%H%M%S')}-{time.time_ns() // 1_000_000 % 1000:03}-turn{turn}-{result.get('sheet', 'none')}.jpg"
    (folder / name).write_bytes(data)
    for old in sorted(folder.glob("*-turn*.jpg"))[:-MAX_KEPT]:
        old.unlink(missing_ok=True)


class Server(ThreadingHTTPServer):
    request_queue_size = 32  # the normal 5 refuses photos when several phones send at the same moment


class Handler(BaseHTTPRequestHandler):
    quiet = False
    keep = None

    def log_request(self, code="-", size="-"):
        if not self.quiet or code != 200:
            super().log_request(code, size)

    def do_POST(self):
        """Body: {"image": base64 photo, "questions": 60, "choices": ["ก", "ข", "ค", "ง"]}

        Or, to check if a sheet is in the photo: {"image": base64 photo, "check": true, "previous": marks or null}
        With "questions" and "choices" the check also has the answers, in "reading".
        Both can have "turn": how many degrees clockwise to turn the photo, 0, 90, 180 or 270.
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
            start = time.perf_counter()
            photo = turn_upright(photo, int(body.get("turn", 0)))
            exam = None
            if not body.get("check") or "questions" in body:
                exam = int(body["questions"]), [str(c) for c in body["choices"]]
                if not 1 <= exam[0] <= 200:
                    raise ValueError("bad question count")
            if body.get("check"):
                result = check(photo, body.get("previous"), exam)
                if self.keep:
                    keep_photo(self.keep, data, int(body.get("turn", 0)), result)
                return self.reply(200, {**result, "ms": round((time.perf_counter() - start) * 1000)})
        except (KeyError, TypeError, ValueError, AttributeError, cv2.error) as error:
            return self.reply(400, {"error": str(error)})
        result = scanner.scan(photo, exam[0], choices=exam[1])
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
    parser.add_argument("--quiet", action="store_true", help="print only the requests that fail")
    parser.add_argument("--keep", type=Path, metavar="FOLDER", help="save the checked photos there, to see what the phones send")
    args = parser.parse_args()
    Handler.quiet, Handler.keep = args.quiet, args.keep
    scanner = Scanner()
    print(f"scanner ready on http://127.0.0.1:{args.port}", flush=True)
    try:
        Server(("127.0.0.1", args.port), Handler).serve_forever()
    except KeyboardInterrupt:  # Ctrl+C
        pass
