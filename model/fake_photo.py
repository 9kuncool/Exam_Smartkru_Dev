"""Make fake phone photos of filled answer sheets, with the correct answers known."""
import cv2
import numpy as np

import layout as L
from sheet import draw_sheet, find_fonts

SCALE = 6  # pixels per mm while drawing
PHOTO_W, PHOTO_H = 1080, 1440
CHOICE_SETS = ["ก ข ค", "ก ข ค ง", "ก ข ค ง จ", "A B C D"]
EMPTY, MARKED, ERASED = 0, 1, 2


def mark_bubble(sheet, x, y, rng, kind):
    """Draw a pencil/pen mark, or what is left after erasing one."""
    r = L.BUBBLE_R * SCALE
    centre = np.array([x, y]) * SCALE + rng.normal(0, 0.12 * r, 2)
    pad = int(r * 2.2)
    x0, y0 = (centre - pad).astype(int)
    patch = sheet[y0 : y0 + 2 * pad, x0 : x0 + 2 * pad]
    middle = centre - (x0, y0)
    ink = np.zeros(patch.shape, np.uint8)

    def stroke(points, width):
        cv2.polylines(ink, [np.int32(points)], False, 255, max(1, round(width)), cv2.LINE_AA)

    style = rng.choice(["fill", "cross", "tick"], p=[0.7, 0.24, 0.06])
    if style == "fill":
        # Zigzag lines, like shading with a pencil
        size = r * rng.uniform(0.75, 1.1)
        rows = np.linspace(-size, size, rng.integers(7, 13))
        points = []
        for i, row in enumerate(rows):
            half = np.sqrt(max(size**2 - row**2, 0)) * rng.uniform(0.85, 1.1)
            points.append((half if i % 2 else -half, row))
        angle = rng.uniform(0, np.pi)
        turn = np.array([[np.cos(angle), -np.sin(angle)], [np.sin(angle), np.cos(angle)]])
        stroke(np.array(points) @ turn + middle, r * rng.uniform(0.22, 0.45))
    elif style == "cross":
        size = r * rng.uniform(0.75, 1.35)
        for a, b in [((-1, -1), (1, 1)), ((1, -1), (-1, 1))]:
            ends = np.array([a, b]) * size * rng.uniform(0.75, 1.1, (2, 2))
            stroke(ends + middle, rng.uniform(2.5, 5))
    else:
        points = np.array([(-0.8, 0), (-0.2, 0.7), (1.0, -1.0)]) * r + rng.normal(0, 0.1 * r, (3, 2))
        stroke(points + middle, rng.uniform(3, 5.5))

    strength = ink.astype(np.float32) / 255
    if kind == ERASED:
        strength = cv2.GaussianBlur(strength, (0, 0), rng.uniform(1, 3)) * rng.uniform(0.12, 0.3)
        darkness = 40
    else:
        strength *= rng.uniform(0.85, 1)
        darkness = rng.uniform(15, 115)
    patch[:] = np.minimum(patch, patch * (1 - strength) + darkness * strength)


def fill_sheet(rng):
    """Return a filled sheet and its labels: {(x, y): kind}, plus the correct reading."""
    choices = str(rng.choice(CHOICE_SETS)).split()
    count = int(rng.integers(5, L.MAX_QUESTIONS + 1))
    exam_id = f"exam-{rng.integers(1_000_000)}"
    sheet = draw_sheet(count, choices, exam_id, SCALE, str(rng.choice(find_fonts())), int(rng.integers(0, 120)))

    code = "".join(str(d) for d in rng.integers(0, 10, L.CODE_DIGITS))
    labels, answers = {}, {}
    for pos, digit, x, y in L.code_bubbles():
        labels[x, y] = MARKED if code[pos] == str(digit) else EMPTY

    spots = {}
    for number, choice, x, y in L.question_bubbles(count, choices):
        spots.setdefault(number, []).append((choice, x, y))
    for number, options in spots.items():
        order = rng.permutation(len(options))
        marked = rng.choice([0, 1, 2], p=[0.08, 0.84, 0.08])
        erased = rng.random() < 0.15
        for rank, i in enumerate(order):
            choice, x, y = options[i]
            labels[x, y] = MARKED if rank < marked else ERASED if erased and rank == marked else EMPTY
        answers[number] = sorted(options[i][0] for i in order[:marked])

    for (x, y), kind in labels.items():
        if kind != EMPTY:
            mark_bubble(sheet, x, y, rng, kind)
    return sheet, labels, {"count": count, "choices": choices, "exam_id": exam_id, "code": code, "answers": answers}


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


def take_photo(sheet, rng, partly_hidden=False):
    """Return a fake photo and the pixel position of the four corner marks."""
    h, w = sheet.shape
    # Bend the paper a little
    ys, xs = np.mgrid[0:h, 0:w].astype(np.float32)
    bend = rng.uniform(0, 5)
    wave = np.sin(ys / h * np.pi * rng.uniform(0.7, 2) + rng.uniform(0, 6)).astype(np.float32)
    paper = cv2.remap(sheet, xs + bend * wave, ys, cv2.INTER_LINEAR, borderValue=255).astype(np.float32)
    corners = np.array(L.CORNERS, np.float32) * SCALE
    for i, (cx, cy) in enumerate(corners.copy()):
        corners[i, 0] = cx - bend * wave[int(cy), 0]
    paper *= rng.uniform(0.8, 1)

    # Place it in the camera frame, with rotation and perspective
    size = rng.uniform(1.0, 1.35) if partly_hidden else rng.uniform(0.6, 0.94)
    half = np.array([PHOTO_H * size * w / h, PHOTO_H * size]) / 2
    if half[0] * 2 > PHOTO_W * size:
        half *= PHOTO_W * size / (half[0] * 2)
    angle = np.radians(rng.normal(0, 7))
    turn = np.array([[np.cos(angle), np.sin(angle)], [-np.sin(angle), np.cos(angle)]])
    target = (np.array([(-1, -1), (1, -1), (1, 1), (-1, 1)]) * half) @ turn
    target += rng.uniform(-0.05, 0.05, (4, 2)) * half * 2
    shift = 0.35 if partly_hidden else 0.03
    target += np.array([PHOTO_W, PHOTO_H]) * (0.5 + rng.uniform(-shift, shift, 2))
    source = np.float32([(0, 0), (w, 0), (w, h), (0, h)])
    matrix = cv2.getPerspectiveTransform(source, np.float32(target))

    photo = make_background(rng)
    warped = cv2.warpPerspective(paper, matrix, (PHOTO_W, PHOTO_H), flags=cv2.INTER_AREA)
    mask = cv2.warpPerspective(np.ones((h, w), np.float32), matrix, (PHOTO_W, PHOTO_H))
    photo = photo * (1 - mask) + warped * mask

    # Uneven light and a soft shadow edge
    light = cv2.resize(rng.uniform(0.6, 1.1, (3, 3)).astype(np.float32), (PHOTO_W, PHOTO_H), interpolation=cv2.INTER_CUBIC)
    if rng.random() < 0.5:
        direction = rng.uniform(0, 2 * np.pi)
        py, px = np.mgrid[0:PHOTO_H, 0:PHOTO_W].astype(np.float32)
        distance = (px - rng.uniform(0, PHOTO_W)) * np.cos(direction) + (py - rng.uniform(0, PHOTO_H)) * np.sin(direction)
        light *= 1 - rng.uniform(0.15, 0.5) / (1 + np.exp(-distance / rng.uniform(5, 80)))
    photo *= light

    # Camera blur, noise and JPEG
    photo = cv2.GaussianBlur(photo, (0, 0), rng.uniform(0.3, 1.8))
    if rng.random() < 0.3:
        length = int(rng.integers(3, 8))
        kernel = np.eye(length) if rng.random() < 0.5 else np.ones((1, length))
        photo = cv2.filter2D(photo, -1, kernel / kernel.sum())
    photo = photo * rng.uniform(0.7, 1.15) + rng.normal(0, rng.uniform(1, 9), photo.shape)
    photo = np.clip(photo, 0, 255).astype(np.uint8)
    photo = cv2.imdecode(cv2.imencode(".jpg", photo, [cv2.IMWRITE_JPEG_QUALITY, int(rng.integers(55, 96))])[1], 0)
    points = cv2.perspectiveTransform(corners[None], matrix)[0]
    return photo, points
