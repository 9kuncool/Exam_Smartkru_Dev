"""Cut bubbles out of real photos, so they can be used for training.

python cut_bubbles.py photos_folder --questions 20 --choices "ก ข ค ง"

The model sorts the crops into data/real/empty, marked and erased.
Then look through the folders, move the wrong ones, and run train.py bubbles again.
"""
import argparse
from pathlib import Path

import cv2

import layout as L
from scan import Scanner, cut_bubble, read_gray, straighten

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("folder")
    parser.add_argument("--questions", type=int, default=20)
    parser.add_argument("--choices", default="ก ข ค ง")
    args = parser.parse_args()

    folders = [Path("data/real") / name for name in ("empty", "marked", "erased")]
    for folder in folders:
        folder.mkdir(parents=True, exist_ok=True)

    scanner = Scanner()
    spots = [s[2:] for s in L.code_bubbles() + L.question_bubbles(args.questions, args.choices.split())]
    for path in sorted(Path(args.folder).iterdir()):
        if path.suffix.lower() not in (".jpg", ".jpeg", ".png"):
            continue
        photo = read_gray(path)
        corners = scanner.find_corners(photo)
        if corners is None:
            print(path.name, "- no full sheet found, skipped")
            continue
        page = straighten(photo, corners)
        for i, ((x, y), kind) in enumerate(zip(spots, scanner.classify(page, spots))):
            png = cv2.imencode(".png", cut_bubble(page, x, y))[1]
            png.tofile(folders[kind] / f"{path.stem}_{i:03}.png")
        print(path.name, "- done")
