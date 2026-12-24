"""Make training data: small photos for the corner model, cell crops for the cell model, flat tables for the direction model.

Half of the photos are messy: crumpled paper, a child's drawings, and a tilted and shaken camera.

python make_data.py --photos 3000
"""
import argparse
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import cv2
import numpy as np

import fake_photo
from scan import CORNER_INPUT, cut_cell, small_table, straighten
from sheet import cells

KEEP = {fake_photo.EMPTY: 24, fake_photo.MARKED: 24, fake_photo.CANCELLED: 12}  # crops kept from one photo


def make_one(seed):
    cv2.setNumThreads(1)
    rng = np.random.default_rng(seed)
    roll = rng.random()
    crops, kinds, tables = [], [], []

    if roll < 0.08:  # nothing to find
        photo = fake_photo.make_background(rng).astype(np.uint8)
        corners = np.full((4, 2), -1.0)
    else:
        messy = rng.random() < 0.5
        sheet, table_corners, truth = fake_photo.fill_sheet(rng, messy=messy)
        hidden, covered = roll < 0.2, 0.2 <= roll < 0.32
        photo, corners = fake_photo.take_photo(sheet, table_corners, rng, hidden, covered, messy)
        if not hidden and not covered:
            # Move the corners a little, because the real detector is not exact either
            moved = corners + rng.normal(0, rng.uniform(0.5, 5), (4, 2))
            table = straighten(photo, moved, truth["rows"], truth["head_h"], truth["layout"])
            tables.append(small_table(photo, moved))
            spots = {(n, c): (x, y) for n, c, x, y in cells(truth["rows"], truth["layout"], truth["head_h"])}
            for kind, limit in KEEP.items():
                found = [spot for spot, k in truth["kinds"].items() if k == kind]
                for i in rng.permutation(len(found))[:limit]:
                    crops.append(cut_cell(table, *spots[found[i]]))
                    kinds.append(kind)

    small = cv2.resize(photo, CORNER_INPUT, interpolation=cv2.INTER_AREA)
    return small, corners / (fake_photo.PHOTO_W, fake_photo.PHOTO_H), crops, kinds, tables


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--photos", type=int, default=3000)
    parser.add_argument("--workers", type=int, default=6)
    parser.add_argument("--out", default="data")
    args = parser.parse_args()

    Path(args.out).mkdir(exist_ok=True)
    # Different seeds, so validation photos are never used for training
    for name, first, count in [("train", 0, args.photos), ("val", 10_000_000, args.photos // 10)]:
        with ProcessPoolExecutor(args.workers) as pool:
            rows = list(pool.map(make_one, range(first, first + count), chunksize=10))
        np.savez_compressed(
            f"{args.out}/{name}.npz",
            photos=np.stack([r[0] for r in rows]),
            corners=np.stack([r[1] for r in rows]).astype(np.float32),
            crops=np.array([c for r in rows for c in r[2]], np.uint8),
            kinds=np.array([k for r in rows for k in r[3]], np.int64),
            tables=np.array([t for r in rows for t in r[4]], np.uint8),
        )
        print(name, count, "photos,", sum(len(r[3]) for r in rows), "cells", flush=True)
