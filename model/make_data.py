"""Make training data: small photos for the corner model, bubble crops for the bubble model.

python make_data.py --photos 3000
"""
import argparse
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import cv2
import numpy as np

import fake_photo
from scan import CORNER_INPUT, cut_bubble, straighten


def make_one(seed):
    cv2.setNumThreads(1)
    rng = np.random.default_rng(seed)
    roll = rng.random()
    crops, kinds = [], []

    if roll < 0.08:  # nothing to find
        photo = fake_photo.make_background(rng).astype(np.uint8)
        corners = np.full((4, 2), -1.0)
    else:
        sheet, labels, _ = fake_photo.fill_sheet(rng)
        hidden = roll < 0.25
        photo, corners = fake_photo.take_photo(sheet, rng, hidden)
        if not hidden:
            # Move the corners a little, because the real detector is not exact either
            page = straighten(photo, corners + rng.normal(0, 1.2, (4, 2)))
            by_kind = [[spot for spot, kind in labels.items() if kind == k] for k in range(3)]
            keep = rng.permutation(len(by_kind[0]))[: len(by_kind[1])]  # most bubbles are empty, keep fewer
            by_kind[0] = [by_kind[0][i] for i in keep]
            for kind, spots in enumerate(by_kind):
                for x, y in spots:
                    crops.append(cut_bubble(page, x, y))
                    kinds.append(kind)

    small = cv2.resize(photo, CORNER_INPUT, interpolation=cv2.INTER_AREA)
    return small, corners / (fake_photo.PHOTO_W, fake_photo.PHOTO_H), crops, kinds


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--photos", type=int, default=3000)
    parser.add_argument("--workers", type=int, default=6)
    args = parser.parse_args()

    Path("data").mkdir(exist_ok=True)
    # Different seeds, so validation photos are never used for training
    for name, first, count in [("train", 0, args.photos), ("val", 10_000_000, args.photos // 10)]:
        with ProcessPoolExecutor(args.workers) as pool:
            rows = list(pool.map(make_one, range(first, first + count), chunksize=10))
        np.savez(
            f"data/{name}.npz",
            photos=np.stack([r[0] for r in rows]),
            corners=np.stack([r[1] for r in rows]).astype(np.float32),
            crops=np.array([c for r in rows for c in r[2]], np.uint8),
            kinds=np.array([k for r in rows for k in r[3]], np.int64),
        )
        print(name, count, "photos,", sum(len(r[3]) for r in rows), "bubbles", flush=True)
