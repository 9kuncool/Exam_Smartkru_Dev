"""Make fake phone photos of filled answer sheets, with the correct answers known."""
import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

from sheet import CHOICES, SHOP, TWO_TABLES, draw_sheet, find_fonts

SCALE = 40  # pixels per cell while drawing
PHOTO_W, PHOTO_H = 1080, 1440
EMPTY, MARKED, CANCELLED = 0, 1, 2


def draw_mark(sheet, centre, rng, kind, row_h=1.0):
    """Draw an X (sometimes a tick). A cancelled answer is erased, struck out or scribbled over."""
    cell = np.array([1, min(row_h, 1)])
    pad = SCALE
    # Students write quickly, so the X is often small, thin, flat and not in the middle
    middle = np.array(centre) + np.clip(rng.normal(0, 0.1, 2), -0.25, 0.25) * SCALE * cell
    x0, y0 = (middle - pad).astype(int)
    patch = sheet[max(y0, 0) : y0 + 2 * pad, max(x0, 0) : x0 + 2 * pad]
    middle = middle - (max(x0, 0), max(y0, 0))
    ink = np.zeros(patch.shape, np.uint8)
    size = SCALE * rng.uniform(0.22, 0.5) * np.array([1, rng.uniform(0.6, 1.1)]) * cell
    width = rng.uniform(1.5, 5)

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
            power = rng.uniform(0.16, 0.32)
        elif how == "lines":  # one or two lines through the X
            for y in ([0], [-0.25, 0.25])[int(rng.random() < 0.6)]:
                stroke(np.array([(-1.5, y), (1.5, y)]) + rng.normal(0, 0.1, (2, 2)))
        else:
            xs = np.linspace(-1.2, 1.2, rng.integers(9, 16))
            stroke([(x, (1 if i % 2 else -1) * rng.uniform(0.6, 1.2)) for i, x in enumerate(xs)])
    strength = ink.astype(np.float32) / 255 * power
    patch[:] = np.minimum(patch, patch * (1 - strength) + darkness * strength)


def fill_sheet(rng, layout=None):
    """Return a filled sheet, its table corners, and the truth."""
    if layout is None:
        layout = TWO_TABLES if rng.random() < 0.3 else SHOP
    rows = int(rng.choice(layout.rows))
    sheet, corners, centres, head_h, row_h = draw_sheet(rows, rng, SCALE, layout)
    count = int(rng.integers(rows, rows * layout.blocks + 1))  # an exam may use only part of the sheet
    choices = CHOICES[: min(int(rng.choice([4, 5], p=[0.7, 0.3])), layout.choices)]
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
            draw_mark(sheet, centres[spot], rng, kind, row_h)
    return sheet, corners, {
        "rows": rows, "count": count, "answers": answers, "kinds": kinds, "total": rows * layout.blocks,
        "layout": layout, "head_h": head_h / row_h,
    }


def fill_bubble_sheet(rng):
    """Return a filled sheet with round bubbles, its corners, and the truth. Every sheet gets its own sizes."""
    groups, rows, choices = int(rng.integers(2, 6)), int(rng.choice([10, 15, 20, 25, 30])), int(rng.choice([4, 5]))
    pitch_x, pitch_y = SCALE * rng.uniform(0.9, 1.1), SCALE * rng.uniform(0.85, 1.25)
    size, space = SCALE * rng.uniform(0.6, 0.75), SCALE * rng.uniform(1.0, 1.8)
    wide = choices * pitch_x + space
    left, top = SCALE * rng.uniform(1.5, 2.5), SCALE * rng.uniform(4, 6)
    five_gap = SCALE * rng.uniform(0.3, 0.7) if rng.random() < 0.25 else 0  # some sheets leave a space after 5 rows
    w, h = round(left + groups * wide + SCALE), round(top + rows * pitch_y + rows // 5 * five_gap + SCALE * rng.uniform(1, 3))
    paper, line = int(rng.integers(215, 256)), int(rng.integers(20, 150))
    image = Image.new("L", (w, h), paper)
    draw = ImageDraw.Draw(image)
    small = ImageFont.truetype(str(rng.choice(find_fonts())), round(size * 0.65))
    text = lambda x, y, value: draw.text((x, y), value, line, small, "mm")
    labels = [CHOICES, "ABCDE", "12345"][int(rng.integers(3))]
    printed, thick = rng.random() < 0.5, int(rng.integers(1, 4))
    text(w / 2, SCALE, "กระดาษคำตอบ")
    centres = {}
    for g in range(groups):
        for r in range(rows):
            y = top + r * pitch_y + r // 5 * five_gap
            text(left + g * wide - 0.9 * pitch_x, y, str(g * rows + r + 1))
            for c in range(choices):
                x = left + g * wide + c * pitch_x
                draw.ellipse([x - size / 2, y - size / 2, x + size / 2, y + size / 2], None, line, thick)
                if printed:
                    text(x, y, labels[c])
                if r == 0:
                    text(x, y - pitch_y, labels[c])
                centres[g * rows + r + 1, c] = (x, y)
    sheet = np.array(image)
    count = int(rng.integers(max(rows, 10), rows * groups + 1))
    answers = {}
    for number in range(1, count + 1):
        marked = sorted(rng.permutation(choices)[: int(rng.choice([0, 1, 2], p=[0.05, 0.9, 0.05]))].tolist())
        answers[number] = [CHOICES[c] for c in marked]
        for c in marked:
            x, y = np.array(centres[number, c]) + rng.normal(0, 0.05 * size, 2)
            blob = np.zeros_like(sheet)
            turns = np.linspace(0, 2 * np.pi, 14, endpoint=False)
            edge = np.stack([np.cos(turns), np.sin(turns)], 1) * (size / 2 * rng.uniform(0.8, 1.1, (14, 1))) + (x, y)
            cv2.fillPoly(blob, [np.int32(edge)], 255, cv2.LINE_AA)
            power = blob / 255 * rng.uniform(0.75, 1)
            sheet = np.minimum(sheet, sheet * (1 - power) + rng.uniform(20, 110) * power).astype(np.uint8)
    corners = np.array([(left - pitch_x, top - pitch_y), (w - SCALE, top - pitch_y), (w - SCALE, h - SCALE), (left - pitch_x, h - SCALE)])
    return sheet, corners, {"rows": rows, "count": count, "answers": answers, "total": rows * groups}


def add_paper_texture(sheet, rng):
    """Real paper is never one flat colour, and thin paper shows what is behind it."""
    h, w = sheet.shape
    for step, strength in [(3, 5), (25, 5), (200, 6)]:
        grain = rng.normal(0, rng.uniform(0, strength), (h // step + 2, w // step + 2)).astype(np.float32)
        sheet = sheet + cv2.resize(grain, (w, h), interpolation=cv2.INTER_LINEAR)
    return np.clip(sheet, 0, 255).astype(np.float32)


def add_papers(photo, rng):
    """Other sheets lying under the one to scan. Their corners must not be picked."""
    for _ in range(rng.integers(1, 3)):
        other = fill_sheet(rng)[0] if rng.random() < 0.6 else np.full((1400, 1000), rng.uniform(170, 255), np.uint8)
        h, w = other.shape
        half = np.array([w, h]) / 2 * PHOTO_W / w * rng.uniform(0.6, 1.1)
        angle = np.radians(rng.normal(0, 25))
        turn = np.array([[np.cos(angle), np.sin(angle)], [-np.sin(angle), np.cos(angle)]])
        target = (np.array([(-1, -1), (1, -1), (1, 1), (-1, 1)]) * half) @ turn + rng.uniform(0, 1, 2) * (PHOTO_W, PHOTO_H)
        matrix = cv2.getPerspectiveTransform(np.float32([(0, 0), (w, 0), (w, h), (0, h)]), np.float32(target))
        mask = cv2.warpPerspective(np.ones((h, w), np.float32), matrix, (PHOTO_W, PHOTO_H))
        photo = photo * (1 - mask) + cv2.warpPerspective(other.astype(np.float32), matrix, (PHOTO_W, PHOTO_H), flags=cv2.INTER_AREA) * mask
    return photo


def cover_corner(photo, corner, rng):
    """A hand or another paper on top of one table corner."""
    if rng.random() < 0.5:
        size = rng.uniform(150, 600, 2)
        shape = cv2.boxPoints((tuple(map(float, corner + rng.uniform(-0.3, 0.3, 2) * size)), tuple(size), rng.uniform(0, 90)))
        cv2.fillPoly(photo, [np.int32(shape)], float(rng.uniform(150, 250)), cv2.LINE_AA)
    else:
        axes = (int(rng.uniform(45, 90)), int(rng.uniform(150, 400)))
        cv2.ellipse(photo, tuple(int(v) for v in corner), axes, rng.uniform(0, 180), 0, 360, float(rng.uniform(70, 200)), -1, cv2.LINE_AA)


def make_background(rng):
    """Something like a desk: smooth colour, some texture, and other objects. Or a plain light table."""
    if rng.random() < 0.3:
        plain = rng.uniform(190, 255) + rng.normal(0, rng.uniform(0, 5), (4, 3))
        return np.clip(cv2.resize(plain.astype(np.float32), (PHOTO_W, PHOTO_H), interpolation=cv2.INTER_CUBIC), 0, 255)
    small = rng.uniform(20, 235) + rng.normal(0, rng.uniform(5, 40), (12, 9))
    image = cv2.resize(small.astype(np.float32), (PHOTO_W, PHOTO_H), interpolation=cv2.INTER_CUBIC)
    grain = rng.normal(0, rng.uniform(2, 14), (PHOTO_H // 4, PHOTO_W // int(rng.choice([4, 40]))))
    image += cv2.resize(grain.astype(np.float32), (PHOTO_W, PHOTO_H))
    for _ in range(rng.integers(0, 6)):
        box = cv2.boxPoints(((rng.uniform(0, PHOTO_W), rng.uniform(0, PHOTO_H)), tuple(rng.uniform(15, 450, 2)), rng.uniform(0, 90)))
        cv2.fillPoly(image, [np.int32(box)], float(rng.uniform(0, 255)), cv2.LINE_AA)
    return np.clip(image, 0, 255)


def take_photo(sheet, corners, rng, partly_hidden=False, covered=False):
    """Return a fake photo and the pixel position of the four table corners. A covered corner gets (-1, -1)."""
    h, w = sheet.shape
    # Bend the paper a little
    ys, xs = np.mgrid[0:h, 0:w].astype(np.float32)
    bend_x, bend_y = rng.uniform(0, 9, 2).astype(np.float32)
    wave_x = np.sin(ys[:, 0] / h * np.pi * rng.uniform(0.7, 2) + rng.uniform(0, 6)).astype(np.float32) * bend_x
    wave_y = np.sin(xs[0] / w * np.pi * rng.uniform(0.7, 2) + rng.uniform(0, 6)).astype(np.float32) * bend_y
    paper = cv2.remap(
        add_paper_texture(sheet, rng), xs + wave_x[:, None], ys + wave_y[None], cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE
    )
    corners = np.array([(x - wave_x[int(y)], y - wave_y[int(x)]) for x, y in corners], np.float32)
    paper *= rng.uniform(0.55, 0.9) if rng.random() < 0.15 else rng.uniform(0.9, 1)  # some paper is gray or green

    # Place it in the camera frame, with rotation and perspective
    size = rng.uniform(1.0, 1.35) if partly_hidden else rng.uniform(0.55, 0.97)
    half = np.array([w, h]) / 2 * min(PHOTO_W * size / w, PHOTO_H * size / h)
    angle = np.radians(rng.normal(0, 6))
    turn = np.array([[np.cos(angle), np.sin(angle)], [-np.sin(angle), np.cos(angle)]])
    target = (np.array([(-1, -1), (1, -1), (1, 1), (-1, 1)]) * half) @ turn
    target += rng.uniform(-0.05, 0.05, (4, 2)) * half * 2
    shift = 0.35 if partly_hidden else 0.03
    target += np.array([PHOTO_W, PHOTO_H]) * (0.5 + rng.uniform(-shift, shift, 2))
    matrix = cv2.getPerspectiveTransform(np.float32([(0, 0), (w, 0), (w, h), (0, h)]), np.float32(target))

    photo = make_background(rng)
    if rng.random() < 0.3:
        photo = add_papers(photo, rng)
    warped = cv2.warpPerspective(paper, matrix, (PHOTO_W, PHOTO_H), flags=cv2.INTER_AREA)
    mask = cv2.warpPerspective(np.ones((h, w), np.float32), matrix, (PHOTO_W, PHOTO_H))
    photo = photo * (1 - mask) + warped * mask
    corners = cv2.perspectiveTransform(corners[None], matrix)[0]
    if covered:
        pick = rng.integers(4)
        cover_corner(photo, corners[pick], rng)
        corners[pick] = -1

    # Uneven light and a soft shadow edge
    light = cv2.resize(rng.uniform(rng.uniform(0.6, 0.95), 1.1, (3, 3)).astype(np.float32), (PHOTO_W, PHOTO_H), interpolation=cv2.INTER_CUBIC)
    if rng.random() < 0.5:
        direction = rng.uniform(0, 2 * np.pi)
        py, px = np.mgrid[0:PHOTO_H, 0:PHOTO_W].astype(np.float32)
        distance = (px - rng.uniform(0, PHOTO_W)) * np.cos(direction) + (py - rng.uniform(0, PHOTO_H)) * np.sin(direction)
        light *= 1 - rng.uniform(0.15, 0.5) / (1 + np.exp(-distance / rng.uniform(5, 80)))
    photo *= light

    # Far away or badly focused photos have few real pixels in each cell
    if rng.random() < 0.5:
        k = rng.uniform(0.4, 1)
        photo = cv2.resize(cv2.resize(photo, None, fx=k, fy=k, interpolation=cv2.INTER_AREA), (PHOTO_W, PHOTO_H), interpolation=cv2.INTER_CUBIC)

    # Camera blur, noise and JPEG
    photo = cv2.GaussianBlur(photo, (0, 0), rng.uniform(0.3, 1.5))
    if rng.random() < 0.5:  # phones sharpen photos, which leaves a pale edge beside each line
        photo += (photo - cv2.GaussianBlur(photo, (0, 0), 2)) * rng.uniform(0.3, 1.5)
    photo = photo * rng.uniform(0.75, 1.2) + rng.normal(0, rng.uniform(1, 8), photo.shape)
    photo = np.clip(photo, 0, 255).astype(np.uint8)
    photo = cv2.imdecode(cv2.imencode(".jpg", photo, [cv2.IMWRITE_JPEG_QUALITY, int(rng.integers(60, 96))])[1], 0)
    return photo, corners
