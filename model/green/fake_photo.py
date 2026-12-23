"""Make fake phone photos of filled green answer sheets, with the correct answers known."""
import cv2
import numpy as np

from sheet import CHOICES, ROWS, draw_sheet

SCALE = 40  # pixels per cell while drawing
PHOTO_W, PHOTO_H = 1080, 1440
EMPTY, MARKED, CANCELLED = 0, 1, 2


def draw_mark(sheet, centre, rng, kind):
    """Draw an X (sometimes a tick). A cancelled answer is erased, struck out or scribbled over."""
    pad = SCALE
    middle = np.array(centre) + rng.normal(0, 0.06 * SCALE, 2)
    x0, y0 = (middle - pad).astype(int)
    patch = sheet[max(y0, 0) : y0 + 2 * pad, max(x0, 0) : x0 + 2 * pad]
    middle = middle - (max(x0, 0), max(y0, 0))
    ink = np.zeros(patch.shape, np.uint8)
    size = SCALE * rng.uniform(0.27, 0.52)
    width = rng.uniform(2, 5.5)

    def stroke(points, thick=width):
        cv2.polylines(ink, [np.int32(np.array(points) * size + middle)], False, 255, max(1, round(thick)), cv2.LINE_AA)

    if rng.random() < 0.93:
        for a, b in [((-1, -1), (1, 1)), ((1, -1), (-1, 1))]:
            ends = np.array([a, b]) * rng.uniform(0.7, 1.1, (2, 2))
            bend = ends.mean(0) + rng.normal(0, 0.12, 2)
            stroke([ends[0], bend, ends[1]])
    else:
        stroke(np.array([(-0.8, 0), (-0.2, 0.8), (1, -1)]) + rng.normal(0, 0.1, (3, 2)))

    darkness, power = rng.uniform(10, 110), rng.uniform(0.8, 1)
    if kind == CANCELLED:
        how = rng.choice(["erased", "lines", "scribble"], p=[0.4, 0.35, 0.25])
        if how == "erased":
            ink = cv2.GaussianBlur(ink, (0, 0), rng.uniform(0.8, 3))
            power = rng.uniform(0.1, 0.28)
        elif how == "lines":  # one or two lines through the X
            for y in ([0], [-0.25, 0.25])[int(rng.random() < 0.6)]:
                stroke(np.array([(-1.5, y), (1.5, y)]) + rng.normal(0, 0.1, (2, 2)))
        else:
            xs = np.linspace(-1.2, 1.2, rng.integers(9, 16))
            stroke([(x, (1 if i % 2 else -1) * rng.uniform(0.6, 1.2)) for i, x in enumerate(xs)])
    strength = ink.astype(np.float32) / 255 * power
    patch[:] = np.minimum(patch, patch * (1 - strength) + darkness * strength)


def fill_sheet(rng):
    """Return a filled sheet, its table corners, and the truth."""
    rows = int(rng.choice(ROWS))
    sheet, corners, centres = draw_sheet(rows, rng, SCALE)
    count = int(rng.integers(rows, rows * 4 + 1))  # an exam may use only part of the sheet
    choices = CHOICES[: int(rng.choice([4, 5], p=[0.7, 0.3]))]
    kinds, answers = {spot: EMPTY for spot in centres}, {}
    for number in range(1, count + 1):
        order = [str(c) for c in rng.permutation(choices)]
        marked = int(rng.choice([0, 1, 2], p=[0.06, 0.88, 0.06]))
        for choice in order[:marked]:
            kinds[number, choice] = MARKED
        if rng.random() < 0.12:
            kinds[number, order[marked]] = CANCELLED
        answers[number] = sorted(order[:marked])
    for spot, kind in kinds.items():
        if kind != EMPTY:
            draw_mark(sheet, centres[spot], rng, kind)
    return sheet, corners, {"rows": rows, "count": count, "answers": answers, "kinds": kinds}


def make_background(rng):
    """Something like a desk: smooth colour, some texture, and other objects."""
    small = rng.uniform(20, 235) + rng.normal(0, rng.uniform(5, 40), (12, 9))
    image = cv2.resize(small.astype(np.float32), (PHOTO_W, PHOTO_H), interpolation=cv2.INTER_CUBIC)
    grain = rng.normal(0, rng.uniform(2, 14), (PHOTO_H // 4, PHOTO_W // int(rng.choice([4, 40]))))
    image += cv2.resize(grain.astype(np.float32), (PHOTO_W, PHOTO_H))
    for _ in range(rng.integers(0, 6)):
        box = cv2.boxPoints(((rng.uniform(0, PHOTO_W), rng.uniform(0, PHOTO_H)), tuple(rng.uniform(15, 450, 2)), rng.uniform(0, 90)))
        cv2.fillPoly(image, [np.int32(box)], float(rng.uniform(0, 255)), cv2.LINE_AA)
    return np.clip(image, 0, 255)


def take_photo(sheet, corners, rng, partly_hidden=False):
    """Return a fake photo and the pixel position of the four table corners."""
    h, w = sheet.shape
    # Bend the paper a little
    ys, xs = np.mgrid[0:h, 0:w].astype(np.float32)
    bend = rng.uniform(0, 5)
    wave = np.sin(ys / h * np.pi * rng.uniform(0.7, 2) + rng.uniform(0, 6)).astype(np.float32)
    paper = cv2.remap(sheet, xs + bend * wave, ys, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE).astype(np.float32)
    corners = np.array([(x - bend * wave[int(y), 0], y) for x, y in corners], np.float32)
    paper *= rng.uniform(0.85, 1)

    # Place it in the camera frame, with rotation and perspective
    size = rng.uniform(1.0, 1.35) if partly_hidden else rng.uniform(0.68, 0.97)
    half = np.array([w, h]) / 2 * min(PHOTO_W * size / w, PHOTO_H * size / h)
    angle = np.radians(rng.normal(0, 6))
    turn = np.array([[np.cos(angle), np.sin(angle)], [-np.sin(angle), np.cos(angle)]])
    target = (np.array([(-1, -1), (1, -1), (1, 1), (-1, 1)]) * half) @ turn
    target += rng.uniform(-0.05, 0.05, (4, 2)) * half * 2
    shift = 0.35 if partly_hidden else 0.03
    target += np.array([PHOTO_W, PHOTO_H]) * (0.5 + rng.uniform(-shift, shift, 2))
    matrix = cv2.getPerspectiveTransform(np.float32([(0, 0), (w, 0), (w, h), (0, h)]), np.float32(target))

    photo = make_background(rng)
    warped = cv2.warpPerspective(paper, matrix, (PHOTO_W, PHOTO_H), flags=cv2.INTER_AREA)
    mask = cv2.warpPerspective(np.ones((h, w), np.float32), matrix, (PHOTO_W, PHOTO_H))
    photo = photo * (1 - mask) + warped * mask

    # Uneven light and a soft shadow edge
    light = cv2.resize(rng.uniform(0.65, 1.1, (3, 3)).astype(np.float32), (PHOTO_W, PHOTO_H), interpolation=cv2.INTER_CUBIC)
    if rng.random() < 0.5:
        direction = rng.uniform(0, 2 * np.pi)
        py, px = np.mgrid[0:PHOTO_H, 0:PHOTO_W].astype(np.float32)
        distance = (px - rng.uniform(0, PHOTO_W)) * np.cos(direction) + (py - rng.uniform(0, PHOTO_H)) * np.sin(direction)
        light *= 1 - rng.uniform(0.15, 0.5) / (1 + np.exp(-distance / rng.uniform(5, 80)))
    photo *= light

    # Camera blur, noise and JPEG
    photo = cv2.GaussianBlur(photo, (0, 0), rng.uniform(0.3, 1.5))
    photo = photo * rng.uniform(0.75, 1.15) + rng.normal(0, rng.uniform(1, 8), photo.shape)
    photo = np.clip(photo, 0, 255).astype(np.uint8)
    photo = cv2.imdecode(cv2.imencode(".jpg", photo, [cv2.IMWRITE_JPEG_QUALITY, int(rng.integers(60, 96))])[1], 0)
    return photo, cv2.perspectiveTransform(corners[None], matrix)[0]
