"""Train a model and save it as ONNX. Uses the GPU when there is one.

python train.py corners
python train.py cells
python train.py direction
"""
import argparse
from pathlib import Path

import numpy as np
import onnxruntime as ort
import torch
import torch.nn.functional as F
from torch import nn

from scan import CORNER_MIN_SCORE, heatmaps_to_corners

KINDS = ["empty", "marked", "cancelled"]
DEVICE = "cuda" if torch.cuda.is_available() else "cpu"


def block(inputs, outputs, stride=1):
    return nn.Sequential(
        nn.Conv2d(inputs, outputs, 3, stride, 1, bias=False), nn.BatchNorm2d(outputs), nn.ReLU()
    )


class CellModel(nn.Module):
    """32x32 crop -> empty, marked or cancelled."""

    def __init__(self):
        super().__init__()
        self.layers = nn.Sequential(
            block(1, 16), block(16, 24, 2), block(24, 32), block(32, 48, 2), block(48, 64, 2),
            nn.AdaptiveAvgPool2d(1), nn.Flatten(), nn.Linear(64, 3),
        )

    def forward(self, crops):
        # Compare with the paper colour, so dark and bright photos look the same
        paper = F.avg_pool2d(crops, 4).amax((2, 3), keepdim=True).clamp(min=1)
        return self.layers(crops / paper * 2 - 1)


class CornerModel(nn.Module):
    """Small photo -> one heatmap for each corner of the table."""

    def __init__(self):
        super().__init__()
        self.down1 = nn.Sequential(block(1, 16, 2), block(16, 24, 2), block(24, 24))
        self.down2 = nn.Sequential(block(24, 48, 2), block(48, 48))
        self.down3 = nn.Sequential(block(48, 64, 2), block(64, 64), block(64, 64, 2), block(64, 64), block(64, 64))
        self.up2 = block(64 + 48, 48)
        self.up1 = block(48 + 24, 32)
        self.out = nn.Conv2d(32, 4, 1)
        nn.init.constant_(self.out.bias, -4)  # almost every pixel is "not a corner"

    def logits(self, image):
        mean = image.mean((2, 3), keepdim=True)
        spread = ((image - mean) ** 2).mean((2, 3), keepdim=True).sqrt() + 5
        a = self.down1((image - mean) / spread)
        b = self.down2(a)
        c = self.down3(b)
        x = self.up2(torch.cat([F.interpolate(c, scale_factor=4.0), b], 1))
        x = self.up1(torch.cat([F.interpolate(x, scale_factor=2.0), a], 1))
        return self.out(x)

    def forward(self, image):
        return self.logits(image).sigmoid()


class DirectionModel(CellModel):
    """Flat table -> upright or upside down. The same layers as the cell model, on a bigger picture."""

    def __init__(self):
        super().__init__()
        self.layers[-3] = nn.AdaptiveAvgPool2d((4, 4))  # keep where things are
        self.layers[-1] = nn.Linear(64 * 16, 2)


def inside(corners):
    return ((corners > 0) & (corners < 1)).all(-1)


def corner_targets(corners, h, w, sigma=1.2):
    """A soft dot at each corner. Corners outside the photo get an empty heatmap."""
    ys, xs = torch.meshgrid(
        torch.arange(h, device=corners.device) + 0.5, torch.arange(w, device=corners.device) + 0.5, indexing="ij"
    )
    x, y = corners[..., 0] * w, corners[..., 1] * h
    dots = torch.exp(-((xs - x[..., None, None]) ** 2 + (ys - y[..., None, None]) ** 2) / (2 * sigma**2))
    return dots * inside(corners)[..., None, None]


def turn_some(images, corners):
    """Turn about half of the photos by 180 degrees. "Top-left" always means top-left in the photo."""
    turn = torch.rand(len(images), device=images.device) < 0.5
    images = torch.where(turn[:, None, None, None], images.flip(2, 3), images)
    corners = torch.where(turn[:, None, None], (1 - corners).roll(2, dims=1), corners)
    return images, corners


def corner_loss(model, images, corners):
    images, corners = turn_some(images, corners)
    logits = model.logits(images)
    target = corner_targets(corners, *logits.shape[2:])
    # Dots are tiny, so give those pixels more weight
    return F.binary_cross_entropy_with_logits(logits, target, weight=1 + 20 * target)


def cell_loss(model, crops, kinds):
    return F.cross_entropy(model(crops), kinds)


def direction_loss(model, tables, _):
    turn = torch.rand(len(tables), device=tables.device) < 0.5
    tables = torch.where(turn[:, None, None, None], tables.flip(2, 3), tables)
    return F.cross_entropy(model(tables), turn.long())


def check_direction(model, tables, _):
    for name, t, want in (("upright", tables, 0), ("upside down", tables.flip(2, 3), 1)):
        guess = torch.cat([model(b.to(DEVICE).float()).cpu() for b in t.split(256)]).argmax(1)
        print(f"  {name} tables wrong: {int((guess != want).sum())} of {len(t)}")


def check_corners(model, images, corners):
    heat = torch.cat([model(b.to(DEVICE).float()).cpu() for b in images.split(64)]).numpy()
    found = [heatmaps_to_corners(h) for h in heat]
    points = np.stack([f[0] for f in found])
    seen = np.array([f[1] for f in found]) >= CORNER_MIN_SCORE
    real = inside(corners).numpy()
    error = np.linalg.norm((points - corners.numpy()) * (1080, 1440), axis=-1)[real & seen]
    if not len(error):
        print("  no corners found, train longer")
        return
    print(f"  visible corners found {seen[real].mean():.2%}, false corners {seen[~real].mean():.2%}, "
          f"error in a 1080x1440 photo: median {np.median(error):.1f}px, 99% under {np.percentile(error, 99):.1f}px")


def check_cells(model, crops, kinds):
    guess = torch.cat([model(b.to(DEVICE).float()).cpu() for b in crops.split(1024)]).argmax(1)
    print(f"  accuracy {(guess == kinds).float().mean():.2%}")
    for k, name in enumerate(KINDS):
        counts = [int(((kinds == k) & (guess == g)).sum()) for g in range(3)]
        print(f"  {name:>9} read as " + ", ".join(f"{n} {c}" for n, c in zip(KINDS, counts)))


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("model", choices=["corners", "cells", "direction"])
    parser.add_argument("--epochs", type=int)
    parser.add_argument("--data", default="data")
    parser.add_argument("--out", default="models")
    parser.add_argument("--start", help="continue from this .pt file, for example after adding a new kind of sheet")
    parser.add_argument("--export-only", action="store_true", help="make the ONNX file from the last saved round")
    args = parser.parse_args()
    torch.manual_seed(0)

    names, make, loss_of, check, input_name, epochs, batch = {
        "corners": (("photos", "corners"), CornerModel, corner_loss, check_corners, "image", 20, 32),
        "cells": (("crops", "kinds"), CellModel, cell_loss, check_cells, "crops", 6, 256),
        "direction": (("tables", "tables"), DirectionModel, direction_loss, check_direction, "table", 12, 64),
    }[args.model]
    model, epochs = make().to(DEVICE), args.epochs or epochs
    Path(args.out).mkdir(exist_ok=True)
    saved = Path(args.out, f"{args.model}.pt")

    def load(split):
        data = np.load(f"{args.data}/{split}.npz")
        return torch.from_numpy(data[names[0]])[:, None], torch.from_numpy(data[names[1]])

    val = load("val")
    if args.export_only:
        model.load_state_dict(torch.load(saved, map_location=DEVICE))
    else:
        x, y = (t.to(DEVICE) for t in load("train"))
        print(len(x), "training images,", sum(p.numel() for p in model.parameters()), "parameters, on", DEVICE, flush=True)
        if args.start:
            model.load_state_dict(torch.load(args.start, map_location=DEVICE))
        steps = max(len(x) // batch, 1)
        optimizer = torch.optim.AdamW(model.parameters(), 3e-3, weight_decay=1e-3)
        schedule = torch.optim.lr_scheduler.OneCycleLR(optimizer, 3e-3, total_steps=steps * epochs)
        for epoch in range(epochs):
            model.train()
            order, total = torch.randperm(len(x), device=DEVICE), 0.0
            for i in range(steps):
                pick = order[i * batch : (i + 1) * batch]
                loss = loss_of(model, x[pick].float(), y[pick])
                optimizer.zero_grad()
                loss.backward()
                optimizer.step()
                schedule.step()
                total += loss.item()
            torch.save(model.state_dict(), saved)  # a stopped run keeps its last round
            print(f"epoch {epoch + 1}/{epochs} loss {total / steps:.4f}", flush=True)

    model.eval()
    with torch.no_grad():
        print("validation (fake photos)")
        check(model, *val)
        model.cpu()
        path = str(Path(args.out, f"{args.model}.onnx"))
        example = val[0][:2].float()
        torch.onnx.export(
            model, (example,), path, input_names=[input_name], output_names=["output"],
            dynamic_shapes=({0: torch.export.Dim("batch")},), external_data=False,
        )
        same = ort.InferenceSession(path).run(None, {input_name: example.numpy()})[0]
        assert np.allclose(same, model(example).numpy(), atol=1e-3), "ONNX gives a different result"
    print("saved", path, Path(path).stat().st_size // 1024, "KB")
