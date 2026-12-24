"""Make fake phone photos of filled answer sheets, with the correct answers known."""
import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

from sheet import CHOICES, SHOP, TWO_TABLES, draw_sheet, find_fonts

SCALE = 40  # pixels per cell while drawing
PHOTO_W, PHOTO_H = 1080, 1440
EMPTY, MARKED, CANCELLED = 0, 1, 2


def paint_fluid(patch, middle, size, rng):
    """White correction fluid. A thin coat lets some ink through, and a thick edge has a small shadow."""
    turns = np.linspace(0, 2 * np.pi, 14, endpoint=False)
    edge = np.stack([np.cos(turns), np.sin(turns)], 1) * rng.uniform(0.33, 0.62, 2) * size * rng.uniform(0.88, 1.12, (14, 1))
    coat = np.zeros(patch.shape, np.uint8)
    cv2.fillPoly(coat, [np.int32(edge + middle)], 255, cv2.LINE_AA)
    coat = cv2.GaussianBlur(coat, (0, 0), 1).astype(np.float32) / 255 * rng.uniform(0.8, 1)
    patch[:] = patch * (1 - coat) + rng.uniform(240, 255) * coat
    rim = cv2.morphologyEx((coat > 0.5).astype(np.uint8), cv2.MORPH_GRADIENT, np.ones((2, 2), np.uint8)) > 0
    patch[rim] = patch[rim] * rng.uniform(0.86, 1)


def draw_mark(sheet, centre, rng, kind, row_h=1.0):
    """Draw an X (sometimes a tick) in pen or pencil. A cancelled answer is erased, struck out, scribbled over or painted over."""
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
    how = rng.choice(["erased", "lines", "scribble", "fluid"], p=[0.3, 0.35, 0.15, 0.2]) if kind == CANCELLED else ""
    pencil = how != "erased" and rng.random() < 0.4
    if pencil:
        darkness, power = rng.uniform(50, 115), rng.uniform(0.38, 0.9)
    if kind == MARKED and rng.random() < 0.05:  # a new answer on top of an old one that was painted over
        paint_fluid(patch, middle, SCALE * cell, rng)
    if kind == CANCELLED:
        if how == "erased":
            ink = cv2.GaussianBlur(ink, (0, 0), rng.uniform(0.8, 3))
            power = rng.uniform(0.16, 0.32)
        elif how == "lines" and rng.random() < 0.5:  # one or two lines through the X
            for y in ([0], [-0.25, 0.25])[int(rng.random() < 0.6)]:
                stroke(np.array([(-1.5, y), (1.5, y)]) + rng.normal(0, 0.1, (2, 2)))
        elif how == "lines":  # one slanted line, longer than the X
            lean, up = rng.uniform(-1, 1), rng.normal(0, 0.15)
            stroke([(-1.6, up - lean), (1.6, up + lean)])
        elif how == "scribble":
            xs = np.linspace(-1.2, 1.2, rng.integers(9, 16))
            stroke([(x, (1 if i % 2 else -1) * rng.uniform(0.6, 1.2)) for i, x in enumerate(xs)])
    strength = ink.astype(np.float32) / 255 * power
    if pencil:  # the paper shows through
        strength *= np.clip(rng.normal(1, 0.3, strength.shape), 0, 1)
    patch[:] = np.minimum(patch, patch * (1 - strength) + darkness * strength)
    if how == "fluid":
        paint_fluid(patch, middle, SCALE * cell, rng)


def shade_cells(sheet, centres, kinds, rng, row_h):
    """Cells coloured in with a pencil, one cell or a whole row, dark or pale. They count as cancelled. Also smudges and notes, which count as empty."""
    half = np.array([0.5, row_h / 2]) * SCALE

    def add(ink, power, darkness, x0, y0):
        patch = sheet[y0 : y0 + ink.shape[0], x0 : x0 + ink.shape[1]]
        strength = ink[: patch.shape[0], : patch.shape[1]].astype(np.float32) / 255 * power
        patch[:] = np.minimum(patch, patch * (1 - strength) + darkness * strength)

    numbers, share = sorted({n for n, _ in centres}), rng.uniform(0, 0.4)
    for number in numbers:
        row = [spot for spot in centres if spot[0] == number]
        if rng.random() < share:
            first, long = int(rng.integers(len(row))), int(rng.choice([1, 2, 3, 5], p=[0.7, 0.14, 0.08, 0.08]))
            spots = row[first : first + long]
            if any(kinds[s] != EMPTY for s in spots):
                continue
            x0, y0 = (np.array(centres[spots[0]]) - half * rng.uniform(0.75, 1.1, 2)).astype(int).clip(0)
            x1, y1 = (np.array(centres[spots[-1]]) + half * rng.uniform(0.75, 1.1, 2)).astype(int)
            w, h = max(x1 - x0, 8), max(y1 - y0, 8)
            ink, lean, step = np.zeros((h, w), np.uint8), rng.uniform(-0.8, 0.8) * h, rng.uniform(2.5, 7)
            thick = int(rng.integers(2, 5))
            if rng.random() < 0.3:  # sideways strokes
                ends = [((rng.uniform(0, 4), y), (w - rng.uniform(0, 4), y + rng.normal(0, 2))) for y in np.arange(0, h, step)]
            else:
                ends = [((x, h - rng.uniform(0, 5)), (x + lean, rng.uniform(0, 5))) for x in np.arange(-abs(lean), w + abs(lean), step)]
            for a, b in ends:
                cv2.line(ink, tuple(int(v) for v in a), tuple(int(v) for v in b), 255, thick, cv2.LINE_AA)
            add(ink, rng.uniform(0.25, 0.95), rng.uniform(30, 110), x0, y0)
            for s in spots:
                kinds[s] = CANCELLED
        elif rng.random() < 0.06:
            spot = row[int(rng.integers(len(row)))]
            x0, y0 = (np.array(centres[spot]) - half).astype(int).clip(0)
            w, h = int(half[0] * rng.uniform(2, 5)), int(half[1] * 2)
            if rng.random() < 0.6:  # a rubbed-out place
                noise = cv2.GaussianBlur(rng.random((h, w)).astype(np.float32), (0, 0), rng.uniform(1.5, 4))
                ink = np.clip((noise - noise.mean()) / (noise.std() + 1e-6) * 90 + 60, 0, 255)
                add(cv2.GaussianBlur(ink, (0, 0), 1), rng.uniform(0.08, 0.3), rng.uniform(40, 120), x0, y0)
            elif kinds[spot] == EMPTY:
                note = Image.new("L", (w, h), 0)
                words = str(rng.choice(["2", "=5", "y=10", "+3", "คำ", "กข", "14", "Fs", "ok"]))
                ImageDraw.Draw(note).text((3, 2), words, 255, ImageFont.truetype(str(rng.choice(find_fonts())), max(int(h * rng.uniform(0.4, 0.7)), 8)))
                add(np.array(note), rng.uniform(0.4, 0.9), rng.uniform(30, 110), x0, y0)


def draw_doodles(sheet, rng):
    """Sloppy, often faint drawings by a child, anywhere on the sheet: rain in groups of 3 or 4 lines, birds, clouds, loops."""
    h, w = sheet.shape
    for _ in range(rng.integers(3, 16)):
        ink = np.zeros((h, w), np.uint8)
        middle, size = rng.uniform(0.03, 0.97, 2) * (w, h), SCALE * rng.uniform(0.35, 1.8)
        thick = max(1, round(rng.uniform(1, 4.5)))

        def line(points, closed=False):
            points = np.array(points) + rng.normal(0, 0.06, (len(points), 2))
            cv2.polylines(ink, [np.int32(points * size + middle)], closed, 255, thick, cv2.LINE_AA)

        kind = rng.choice(["rain", "bird", "cloud", "loops"], p=[0.45, 0.3, 0.12, 0.13])
        if kind == "rain":
            slant = rng.uniform(-0.6, 0.6)
            for i in range(rng.integers(3, 5)):
                x, y, long = i * rng.uniform(0.35, 0.6) - 0.8, rng.uniform(-0.3, 0.3), rng.uniform(0.4, 1)
                line([(x, y - long / 2), (x + slant * long, y + long / 2)])
        elif kind == "bird":
            line([(-1, -0.2), (-0.6, -0.55), (-0.2, -0.3), (0, 0), (0.2, -0.3), (0.6, -0.55), (1, -0.2)])
            if rng.random() < 0.5:  # a body, sometimes filled in
                cv2.ellipse(ink, tuple(int(v) for v in middle), (int(size * 0.35) + 1, int(size * 0.18) + 1), rng.uniform(-30, 30), 0, 360, 255, -1 if rng.random() < 0.5 else thick, cv2.LINE_AA)
        else:
            turns = np.linspace(0, 2 * np.pi * (1 if kind == "cloud" else rng.uniform(1.5, 4)), 40)
            wave = 1 + 0.18 * np.sin(turns * 7) if kind == "cloud" else np.linspace(0.2, 1, 40)
            line(np.stack([np.cos(turns) * wave * 1.2, np.sin(turns) * wave * 0.7], 1), kind == "cloud")
        strength = ink.astype(np.float32) / 255 * (rng.uniform(0.12, 0.45) if rng.random() < 0.65 else rng.uniform(0.45, 0.95))
        sheet[:] = np.minimum(sheet, sheet * (1 - strength) + rng.uniform(20, 120) * strength)


def crumple(shape, rng):
    """Return how far a crumpled paper moves every pixel (x, y), and how bright each spot is."""
    h, w = shape
    ys, xs = np.mgrid[0 : h // 8 + 1, 0 : w // 8 + 1].astype(np.float32) * 8
    height = cv2.resize(rng.normal(0, 14, (7, 5)).astype(np.float32), (xs.shape[1], xs.shape[0]), interpolation=cv2.INTER_CUBIC)
    for _ in range(rng.integers(4, 18)):  # creases: straight folds where the slope changes at once
        angle = rng.uniform(0, np.pi)
        far = (xs - rng.uniform(0, w)) * np.cos(angle) + (ys - rng.uniform(0, h)) * np.sin(angle)
        along = -(xs - rng.uniform(0, w)) * np.sin(angle) + (ys - rng.uniform(0, h)) * np.cos(angle)
        height += rng.normal(0, 14) * np.exp(-np.abs(far) / rng.uniform(30, 200)) * np.exp(-((along / rng.uniform(200, 900)) ** 2))
    slope_y, slope_x = np.gradient(height, 8)
    big = lambda a: cv2.resize(a, (w, h), interpolation=cv2.INTER_LINEAR)
    move = rng.uniform(3, 10) / max(np.percentile(np.hypot(slope_x, slope_y), 98), 1e-3)
    sun, power = rng.uniform(0, 2 * np.pi), rng.uniform(0.1, 0.35)
    slope = (slope_x * np.cos(sun) + slope_y * np.sin(sun)) / max(np.percentile(np.hypot(slope_x, slope_y), 98), 1e-3)
    return big(slope_x) * move, big(slope_y) * move, big(np.clip(1 + slope * power, 0.45, 1.3))


def shake(photo, rng):
    """The camera moved while taking the photo."""
    long, angle = rng.uniform(4, 17), rng.uniform(0, np.pi)
    kernel = np.zeros((19, 19), np.float32)
    step = np.array([np.cos(angle), np.sin(angle)]) * long / 2
    cv2.line(kernel, tuple(int(v) for v in np.round((9 - step) * 16)), tuple(int(v) for v in np.round((9 + step) * 16)), 1, 1, cv2.LINE_AA, 4)
    return cv2.filter2D(photo, -1, kernel / kernel.sum())


def fill_sheet(rng, layout=None, messy=False):
    """Return a filled sheet, its table corners, and the truth. A messy sheet also has a child's drawings on it."""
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
    if messy:
        shade_cells(sheet, centres, kinds, rng, row_h)
        draw_doodles(sheet, rng)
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


def take_photo(sheet, corners, rng, partly_hidden=False, covered=False, messy=False):
    """Return a fake photo and the pixel position of the four table corners. A covered corner gets (-1, -1).

    messy: crumpled paper, and a bad camera that is tilted and shaken.
    """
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
    if messy:
        move_x, move_y, shade = crumple((h, w), rng)
        paper = cv2.remap(paper, xs + move_x, ys + move_y, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE) * shade
        corners = np.array([(x - move_x[int(y), int(x)], y - move_y[int(y), int(x)]) for x, y in corners], np.float32)
    paper *= rng.uniform(0.55, 0.9) if rng.random() < 0.15 else rng.uniform(0.9, 1)  # some paper is gray or green

    # Place it in the camera frame, with rotation and perspective
    size = rng.uniform(1.0, 1.35) if partly_hidden else rng.uniform(0.55, 0.97)
    half = np.array([w, h]) / 2 * min(PHOTO_W * size / w, PHOTO_H * size / h)
    angle = np.radians(rng.normal(0, 14 if messy else 6))
    turn = np.array([[np.cos(angle), np.sin(angle)], [-np.sin(angle), np.cos(angle)]])
    target = (np.array([(-1, -1), (1, -1), (1, 1), (-1, 1)]) * half) @ turn
    target += rng.uniform(*((-0.13, 0.13) if messy else (-0.05, 0.05)), (4, 2)) * half * 2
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
    if messy and rng.random() < 0.6:
        photo = shake(photo, rng)
    if rng.random() < 0.5:  # phones sharpen photos, which leaves a pale edge beside each line
        photo += (photo - cv2.GaussianBlur(photo, (0, 0), 2)) * rng.uniform(0.3, 1.5)
    photo = photo * rng.uniform(0.75, 1.2) + rng.normal(0, rng.uniform(1, 8), photo.shape)
    photo = np.clip(photo, 0, 255).astype(np.uint8)
    photo = cv2.imdecode(cv2.imencode(".jpg", photo, [cv2.IMWRITE_JPEG_QUALITY, int(rng.integers(60, 96))])[1], 0)
    return photo, corners
