"""Draw a blank answer sheet.

python sheet.py --questions 20 --choices "ก ข ค ง" --exam-id 1234 --out out/sheet.pdf
"""
import argparse
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

import layout as L

# First font found is used. Add a path here if you use Mac or Linux.
FONTS = [
    "C:/Windows/Fonts/tahoma.ttf",
    "C:/Windows/Fonts/leelawad.ttf",
    "C:/Windows/Fonts/LeelawUI.ttf",
    "C:/Windows/Fonts/angsana.ttc",
    "/System/Library/Fonts/Supplemental/Tahoma.ttf",
    "/usr/share/fonts/truetype/tlwg/Loma.ttf",
]


def find_fonts():
    fonts = [f for f in FONTS if Path(f).exists()]
    if not fonts:
        raise SystemExit("No Thai font found. Add one to FONTS in sheet.py")
    return fonts


def draw_sheet(count, choices, exam_id, scale=6, font_path=None, ink=0, title="กระดาษคำตอบ"):
    """Return the sheet as a grayscale image. scale = pixels per millimetre."""
    font_path = font_path or find_fonts()[0]
    image = Image.new("L", (round(L.PAGE_W * scale), round(L.PAGE_H * scale)), 255)
    draw = ImageDraw.Draw(image)
    font = lambda mm: ImageFont.truetype(font_path, round(mm * scale))
    big, normal, small = font(6), font(4), font(3)
    line = max(1, round(0.25 * scale))

    def square(x, y, size):
        half = size / 2
        draw.rectangle([(x - half) * scale, (y - half) * scale, (x + half) * scale, (y + half) * scale], fill=0)

    def text(x, y, value, f, anchor="mm"):
        draw.text((x * scale, y * scale), value, font=f, fill=ink, anchor=anchor)

    def label_text(x, y, value, f):
        """Pillow puts a Thai tone mark on top of an upper vowel, so draw that mark higher."""
        plain = ""
        for char in value:
            if char in "่้๊๋" and plain[-1:] in tuple("ิีึืั"):
                left = x * scale + f.getlength(plain)
                draw.text((left, y * scale - 0.24 * f.size), char, font=f, fill=ink, anchor="ls")
            else:
                plain += char
        text(x, y, plain, f, "ls")

    def bubble(x, y, label):
        r = L.BUBBLE_R
        draw.ellipse([(x - r) * scale, (y - r) * scale, (x + r) * scale, (y + r) * scale], outline=ink, width=line)
        text(x, y, label, small)

    for x, y in L.CORNERS:
        square(x, y, L.CORNER_SIZE)
    square(*L.TOP_MARK, L.TOP_MARK_SIZE)

    text(105, 14, title, big)
    for y, label in [(28, "ชื่อ"), (36, "ชั้น/ห้อง"), (44, "วิชา")]:
        label_text(24, y, label, normal)
        draw.line([44 * scale, y * scale, 145 * scale, y * scale], fill=ink, width=line)

    qr = cv2.QRCodeEncoder.create().encode(exam_id)
    size = round(L.QR_SIZE * scale)
    qr = cv2.resize(qr, (size, size), interpolation=cv2.INTER_NEAREST)
    image.paste(Image.fromarray(qr), (round(L.QR_X * scale), round(L.QR_Y * scale)))

    label_text(24, 53, "รหัสนักเรียน", normal)
    for _, digit, x, y in L.code_bubbles():
        bubble(x, y, str(digit))

    for number, choice, x, y in L.question_bubbles(count, choices):
        if choice == choices[0]:
            text(x - 5, y, f"{number}.", normal, "rm")
        bubble(x, y, choice)
    return np.array(image)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--questions", type=int, default=20)
    parser.add_argument("--choices", default="ก ข ค ง")
    parser.add_argument("--exam-id", default="demo-exam")
    parser.add_argument("--out", default="out/sheet.pdf")
    args = parser.parse_args()

    Path(args.out).parent.mkdir(parents=True, exist_ok=True)
    dpi = 300
    sheet = draw_sheet(args.questions, args.choices.split(), args.exam_id, scale=dpi / 25.4)
    Image.fromarray(sheet).save(args.out, resolution=dpi)
    print("saved", args.out)
