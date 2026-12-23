"""The Thai green answer sheet: where the cells are, and a drawing of it for fake photos.

All positions use one unit = the width of one answer cell. (0, 0) is the top-left corner of the table.
The sizes were measured from a photo of a real 60-question sheet.
"""
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont

BLOCKS = 4  # the table has 4 groups of questions side by side
CHOICES = ["ก", "ข", "ค", "ง", "จ"]
ROWS = [15, 20, 25, 30]  # rows in one group: 60, 80, 100 or 120 questions
NUMBER_W = 1.21  # width of the green column with the question numbers
HEAD_H = 2.19  # height of the ก ข ค / A B C / 1 2 3 rows
BLOCK_W = NUMBER_W + len(CHOICES)
TABLE_W = BLOCKS * BLOCK_W

FONTS = [
    "C:/Windows/Fonts/tahoma.ttf",
    "C:/Windows/Fonts/leelawad.ttf",
    "C:/Windows/Fonts/angsana.ttc",
    "C:/Windows/Fonts/cordia.ttc",
    "/usr/share/fonts/truetype/tlwg/Loma.ttf",
    "/usr/share/fonts/truetype/tlwg/Garuda.ttf",
    "/usr/share/fonts/truetype/tlwg/Norasi.ttf",
]


def cells(rows, number_w=NUMBER_W, head_h=HEAD_H, row_h=1.0):
    """List every answer cell as (question number, choice, x, y). x, y is the cell centre."""
    choice_w = (BLOCK_W - number_w) / len(CHOICES)
    return [
        (block * rows + row + 1, choice, block * BLOCK_W + number_w + (i + 0.5) * choice_w, head_h + (row + 0.5) * row_h)
        for block in range(BLOCKS) for row in range(rows) for i, choice in enumerate(CHOICES)
    ]


def find_fonts():
    fonts = [f for f in FONTS if Path(f).exists()]
    if not fonts:
        raise SystemExit("No Thai font found. On Colab run: apt-get install fonts-thai-tlwg")
    return fonts


def draw_sheet(rows, rng, scale=40):
    """Draw one sheet in gray. Shops sell slightly different designs, so sizes and shades change a little.

    Returns the image, the 4 table corners in pixels, and the cells as {(number, choice): (x, y)} in pixels.
    """
    number_w, head_h, row_h = rng.uniform(1.1, 1.32), rng.uniform(2.05, 2.35), rng.uniform(0.92, 1.08)
    left, right, top, bottom = rng.uniform(0.4, 1), rng.uniform(0.4, 1), rng.uniform(4.2, 6), rng.uniform(0.6, 4)
    table_h = head_h + rows * row_h
    paper, band = int(rng.integers(205, 256)), int(rng.integers(95, 190))
    line = int(rng.integers(60, max(band - 10, 61)))
    font_path = str(rng.choice(find_fonts()))
    image = Image.new("L", (round((left + TABLE_W + right) * scale), round((top + table_h + bottom) * scale)), paper)
    draw = ImageDraw.Draw(image)
    thin = int(rng.integers(1, 4))
    font = lambda size: ImageFont.truetype(font_path, round(size * scale))
    small, normal = font(0.5), font(0.62)

    def box(x0, y0, x1, y1, fill=None, outline=line):
        draw.rectangle([(left + x0) * scale, (top + y0) * scale, (left + x1) * scale, (top + y1) * scale], fill, outline, thin)

    def text(x, y, value, f, ink=line, anchor="mm"):
        draw.text(((left + x) * scale, (top + y) * scale), value, ink, f, anchor)

    # Title, name lines and score box above the table
    title_band = rng.random() < 0.6
    if title_band:
        box(0, -top + 0.5, rng.uniform(10, 14), -top + 1.5, band)
    text(7, -top + 1, "กระดาษคำตอบ", font(0.8))
    if rng.random() < 0.7:
        box(TABLE_W - 3.6, -top + 0.5, TABLE_W, -1, band if title_band else None)
        text(TABLE_W - 1.8, -top + 1, "คะแนนรวม", small)
    for i, words in enumerate([("โรงเรียน", "ปีการศึกษา"), ("ชื่อ", "ชั้น"), ("วิชา", "วันที่")]):
        y = -top + 2.1 + i * (top - 2.9) / 2.5
        for x, word in zip((0, 11.5), words):
            text(x, y, word, normal, anchor="lm")
            draw.line([(left + x + 2.6) * scale, (top + y + 0.3) * scale, (left + x + 9) * scale, (top + y + 0.3) * scale], line, 1)

    # The table
    choice_w = (BLOCK_W - number_w) / len(CHOICES)
    head_bands = rng.random(3) < (0.9, 0.4, 0.9)
    inner_box = rng.random() < 0.5
    for block in range(BLOCKS):
        x = block * BLOCK_W
        box(x, 0, x + number_w, head_h, band if rng.random() < 0.3 else None)
        text(x + number_w / 2, head_h / 2, "ข้อ", small)
        for i, labels in enumerate([CHOICES, "ABCDE", "12345"]):
            for j, label in enumerate(labels):
                x0 = x + number_w + j * choice_w
                box(x0, i * head_h / 3, x0 + choice_w, (i + 1) * head_h / 3, band if head_bands[i] else None)
                text(x0 + choice_w / 2, (i + 0.5) * head_h / 3, label, small)
        for row in range(rows):
            y = head_h + row * row_h
            box(x, y, x + number_w, y + row_h, band)
            text(x + number_w / 2, y + row_h / 2, str(block * rows + row + 1), small)
            for j in range(len(CHOICES)):
                x0 = x + number_w + j * choice_w
                box(x0, y, x0 + choice_w, y + row_h)
                if inner_box:
                    box(x0 + 0.15, y + 0.15, x0 + choice_w - 0.15, y + row_h - 0.15, outline=(paper + band) // 2)
    if bottom > 2.5:
        for i in range(8):
            box(i * TABLE_W / 8, table_h + 0.2, (i + 1) * TABLE_W / 8, table_h + bottom - 0.5)
            text((i + 0.5) * TABLE_W / 8, table_h + 0.7, f"ตอนที่ {i + 1}", small)

    corners = np.array([(0, 0), (TABLE_W, 0), (TABLE_W, table_h), (0, table_h)]) + (left, top)
    centres = {(n, c): ((left + x) * scale, (top + y) * scale) for n, c, x, y in cells(rows, number_w, head_h, row_h)}
    return np.array(image), corners * scale, centres
