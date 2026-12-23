"""Make training photos for yolo11n-pose: one box around the answer table, and its 4 corners as key points.

python make_yolo.py --photos 5000

The corners go clockwise from the top-left of the printed table, also when the photo is turned.
"""
import argparse
from concurrent.futures import ProcessPoolExecutor
from functools import partial
from pathlib import Path

import cv2
import numpy as np

import fake_photo

SIZE = (480, 640)  # width, height. YOLO trains on 640 pixels
W, H = fake_photo.PHOTO_W, fake_photo.PHOTO_H


def label_line(corners):
    """corners go from 0 to 1. A corner that is covered (-1) or outside the photo is marked as not visible."""
    seen = ((corners > 0) & (corners < 1)).all(1)
    whole = corners.copy()
    for i in np.where((corners == -1).all(1))[0]:  # guess a covered corner from the other three, only for the box
        whole[i] = whole[i - 1] + whole[(i + 1) % 4] - whole[i - 2]
    low, high = whole.min(0).clip(0, 1), whole.max(0).clip(0, 1)
    points = [v for (x, y), s in zip(corners, seen) for v in ((x, y, 2) if s else (0, 0, 0))]
    return " ".join(f"{v:.6g}" for v in [0, *(low + high) / 2, *(high - low), *points])


def make_one(folder, name, seed):
    cv2.setNumThreads(1)
    rng = np.random.default_rng(seed)
    roll, corners = rng.random(), None
    if roll < 0.06:  # nothing to find
        photo = fake_photo.make_background(rng).astype(np.uint8)
    elif roll < 0.12:  # bubble sheets are read without a model, so they must not be picked
        photo = fake_photo.take_photo(*fake_photo.fill_bubble_sheet(rng)[:2], rng)[0]
    else:
        sheet, table, _ = fake_photo.fill_sheet(rng)
        photo, corners = fake_photo.take_photo(sheet, table, rng, partly_hidden=roll < 0.22, covered=0.22 <= roll < 0.32)
        corners = np.where((corners == -1).all(1, keepdims=True), -1, corners / (W, H))
    small = cv2.resize(photo, SIZE, interpolation=cv2.INTER_AREA)
    for _ in range(rng.choice([0, 1, 2, 3], p=[0.6, 0.1, 0.2, 0.1])):  # phones held sideways, sheets upside down
        small = cv2.rotate(small, cv2.ROTATE_90_CLOCKWISE)
        if corners is not None:
            corners = np.where((corners == -1).all(1, keepdims=True), -1, np.stack([1 - corners[:, 1], corners[:, 0]], 1))
    cv2.imencode(".jpg", small, [cv2.IMWRITE_JPEG_QUALITY, 88])[1].tofile(f"{folder}/images/{name}/{seed}.jpg")
    Path(folder, "labels", name, f"{seed}.txt").write_text("" if corners is None else label_line(corners) + "\n")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--photos", type=int, default=5000)
    parser.add_argument("--workers", type=int, default=6)
    parser.add_argument("--out", default="data/yolo")
    args = parser.parse_args()
    # Different seeds, so validation photos are never used for training
    for name, first, count in [("train", 0, args.photos), ("val", 10_000_000, max(args.photos // 10, 1))]:
        for kind in ("images", "labels"):
            Path(args.out, kind, name).mkdir(parents=True, exist_ok=True)
        with ProcessPoolExecutor(args.workers) as pool:
            list(pool.map(partial(make_one, args.out, name), range(first, first + count), chunksize=10))
        print(name, count, "photos", flush=True)
    # There is no flip_idx, so YOLO makes no mirrored photos. A mirrored sheet does not exist.
    Path(args.out, "sheet.yaml").write_text("train: images/train\nval: images/val\nkpt_shape: [4, 3]\nnames:\n  0: table\n")
