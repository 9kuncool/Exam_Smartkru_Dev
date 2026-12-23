"""The X-mark answer sheets: where the cells are, and a drawing of them for fake photos.

All positions use one unit = the width of one answer cell. (0, 0) is the top-left corner of the table.
The sizes were measured from a photo of a real 60-question sheet.
"""
from dataclasses import dataclass, replace
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont

CHOICES = ["ก", "ข", "ค", "ง", "จ"]
HEAD_H = 2.19  # usual height of the ก ข ค / A B C / 1 2 3 rows, the scanner measures the real one


@dataclass(frozen=True)
class Layout:
    """Groups of questions side by side. All groups together are called the table."""

    blocks: int
    choices: int
    number_w: float  # width of the column with the question numbers
    gap: float  # empty space between two groups
    rows: tuple  # possible numbers of rows in one group

    @property
    def table_w(self):
        return self.blocks * (self.number_w + self.choices) + (self.blocks - 1) * self.gap

    def start(self, block):
        return block * (self.number_w + self.choices + self.gap)


SHOP = Layout(4, 5, 1.21, 0, (15, 20, 25, 30))  # green shop sheet: 60, 80, 100 or 120 questions
TWO_TABLES = Layout(2, 4, 1.0, 0.66, (15,))  # printed by teachers: 30 questions
LAYOUTS = [SHOP, TWO_TABLES]

FONTS = [
    "C:/Windows/Fonts/tahoma.ttf",
    "C:/Windows/Fonts/leelawad.ttf",
    "C:/Windows/Fonts/angsana.ttc",
    "C:/Windows/Fonts/cordia.ttc",
    "/usr/share/fonts/truetype/tlwg/Loma.ttf",
    "/usr/share/fonts/truetype/tlwg/Garuda.ttf",
    "/usr/share/fonts/truetype/tlwg/Norasi.ttf",
]


def cells(rows, layout=SHOP, head_h=HEAD_H, row_h=1.0):
    """List every answer cell as (question number, choice, x, y). x, y is the cell centre."""
    return [
        (block * rows + row + 1, choice, layout.start(block) + layout.number_w + i + 0.5, head_h + (row + 0.5) * row_h)
        for block in range(layout.blocks) for row in range(rows) for i, choice in enumerate(CHOICES[: layout.choices])
    ]


def find_fonts():
    fonts = [f for f in FONTS if Path(f).exists()]
    if not fonts:
        raise SystemExit("No Thai font found. On Colab run: apt-get install fonts-thai-tlwg")
    return fonts


def draw_sheet(rows, rng, scale=40, layout=SHOP):
    """Draw one sheet in gray. Shops sell slightly different designs, so sizes and shades change a little.

    Returns the image, the 4 table corners in pixels, the cells as {(number, choice): (x, y)} in pixels, and the
    header and row heights.
    """
    two = layout is TWO_TABLES
    row_h = rng.uniform(0.62, 1.08)
    head_h = row_h * (rng.uniform(1.85, 2.2) if two else rng.uniform(2.0, 3.1))
    layout = replace(layout, number_w=rng.uniform(0.9, 1.15) if two else rng.uniform(1.0, 1.32), gap=rng.uniform(0.5, 0.85) if two else 0)
    table_w = layout.table_w
    left, right, top, bottom = rng.uniform(0.4, 1), rng.uniform(0.4, 1), rng.uniform(4.2, 6), rng.uniform(0.6, 4)
    table_h = head_h + rows * row_h
    paper, band = int(rng.integers(215, 256)), int(rng.integers(150, 225) if two else rng.integers(95, 190))
    dark_numbers = not two and rng.random() < 0.12  # some shops print white numbers on dark green
    if dark_numbers:
        band = int(rng.integers(50, 95))
    line = int(rng.integers(25, max(band - 10, 61)))  # real grid lines are often much darker than the green
    font_path = str(rng.choice(find_fonts()))
    image = Image.new("L", (round((left + table_w + right) * scale), round((top + table_h + bottom) * scale)), paper)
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
        box(0, -top + 0.5, table_w * rng.uniform(0.4, 0.56), -top + 1.5, band)
    text(table_w * 0.28, -top + 1, "กระดาษคำตอบ", font(0.8))
    if rng.random() < 0.7:
        score_w = 2 if two else 3.6
        box(table_w - score_w, -top + 0.5, table_w, -1, band if title_band else None)
        text(table_w - score_w / 2, -top + 1, "คะแนนรวม", small)
    for i, words in enumerate([("โรงเรียน", "ปีการศึกษา"), ("ชื่อ", "ชั้น"), ("วิชา", "วันที่")]):
        y = -top + 2.1 + i * (top - 2.9) / 2.5
        for x, word in zip((0, table_w * 0.46), words):
            text(x, y, word, normal, anchor="lm")
            draw.line([(left + x + 2.6) * scale, (top + y + 0.3) * scale, (left + x + table_w * 0.36) * scale, (top + y + 0.3) * scale], line, 1)

    # The table
    number_w = layout.number_w
    labels_of_head = [CHOICES, "ABCDE", "12345"][: 2 if two else 3]
    part_h = head_h / len(labels_of_head)
    head_bands = rng.random(3) < ((0.8, 0.8, 0) if two else (0.9, 0.4, 0.9))
    # Many sheets have a pale second box inside each cell
    inner_box = rng.random() < (0.1 if two else 0.6)
    inner_gap = rng.uniform(0.1, 0.22)
    inner_ink = int(paper - (paper - band) * rng.uniform(0.1, 0.6))
    for block in range(layout.blocks):
        x = layout.start(block)
        box(x, 0, x + number_w, head_h, band if rng.random() < 0.3 else None)
        text(x + number_w / 2, head_h / 2, "ข้อ", small)
        for i, labels in enumerate(labels_of_head):
            for j, label in enumerate(labels[: layout.choices]):
                x0 = x + number_w + j
                box(x0, i * part_h, x0 + 1, (i + 1) * part_h, band if head_bands[i] else None)
                text(x0 + 0.5, (i + 0.5) * part_h, label, small)
        for row in range(rows):
            y = head_h + row * row_h
            box(x, y, x + number_w, y + row_h, band)
            text(x + number_w / 2, y + row_h / 2, str(block * rows + row + 1), small, paper if dark_numbers else line)
            for j in range(layout.choices):
                x0 = x + number_w + j
                box(x0, y, x0 + 1, y + row_h)
                if inner_box:
                    box(x0 + inner_gap, y + inner_gap, x0 + 1 - inner_gap, y + row_h - inner_gap, outline=inner_ink)
    if bottom > 1.8 and not two:
        # The boxes often touch the table and go down to the paper edge. Their corners must not be picked.
        foot_top, foot_end = rng.choice([0, 0.2]), bottom - rng.choice([0, 0.5])
        for i in range(8):
            box(i * table_w / 8, table_h + foot_top, (i + 1) * table_w / 8, table_h + foot_end)
            text((i + 0.5) * table_w / 8, table_h + 0.7, f"ตอนที่ {i + 1}", small)

    corners = np.array([(0, 0), (table_w, 0), (table_w, table_h), (0, table_h)]) + (left, top)
    centres = {(n, c): ((left + x) * scale, (top + y) * scale) for n, c, x, y in cells(rows, layout, head_h, row_h)}
    return np.array(image), corners * scale, centres, head_h, row_h
