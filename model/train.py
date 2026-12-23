"""Train a model and save it as ONNX.

python train.py corners
python train.py bubbles
"""
import argparse
from pathlib import Path

import numpy as np
import onnxruntime as ort
import torch
import torch.nn.functional as F
from torch import nn

from scan import CORNER_MIN_SCORE, heatmaps_to_corners, read_gray

KINDS = ["empty", "marked", "erased"]


def block(inputs, outputs, stride=1):
    return nn.Sequential(
        nn.Conv2d(inputs, outputs, 3, stride, 1, bias=False), nn.BatchNorm2d(outputs), nn.ReLU()
    )


class BubbleModel(nn.Module):
    """32x32 crop -> empty, marked or erased."""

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
    """Small photo -> one heatmap for each corner of the sheet."""

    def __init__(self):
        super().__init__()
        self.down1 = nn.Sequential(block(1, 16, 2), block(16, 24, 2), block(24, 24))
        self.down2 = nn.Sequential(block(24, 48, 2), block(48, 48))
        self.down3 = nn.Sequential(block(48, 64, 2), block(64, 64), block(64, 64, 2), block(64, 64))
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


def corner_targets(corners, h=64, w=48, sigma=1.2):
    """A soft dot at each corner. Corners outside the photo get an empty heatmap."""
    ys, xs = torch.meshgrid(torch.arange(h) + 0.5, torch.arange(w) + 0.5, indexing="ij")
    x, y = (corners * torch.tensor([w, h])).unbind(-1)
    dots = torch.exp(-((xs - x[..., None, None]) ** 2 + (ys - y[..., None, None]) ** 2) / (2 * sigma**2))
    return dots * inside(corners)[..., None, None]


def inside(corners):
    return ((corners > 0) & (corners < 1)).all(-1)


def add_upside_down(images, corners):
    """Turn every second photo by 180 degrees. "Top-left" always means top-left in the photo."""
    images, corners = images.clone(), corners.clone()
    images[::2] = images[::2].flip(2, 3)
    corners[::2] = (1 - corners[::2]).roll(2, dims=1)
    return images, corners


def corner_loss(model, image, corners):
    logits, target = model.logits(image), corner_targets(corners)
    # Dots are tiny, so give those pixels more weight
    return F.binary_cross_entropy_with_logits(logits, target, weight=1 + 20 * target)


def bubble_loss(model, crops, kinds):
    return F.cross_entropy(model(crops), kinds, weight=torch.tensor([1.0, 1.0, 2.0]))


def check_corners(model, images, corners):
    heat = torch.cat([model(b.float()) for b in images.split(64)]).numpy()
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


def check_bubbles(model, crops, kinds):
    guess = torch.cat([model(b.float()) for b in crops.split(1024)]).argmax(1)
    print(f"  accuracy {(guess == kinds).float().mean():.2%}")
    for k, name in enumerate(KINDS):
        counts = [int(((kinds == k) & (guess == g)).sum()) for g in range(3)]
        print(f"  {name:>6} read as " + ", ".join(f"{n} {c}" for n, c in zip(KINDS, counts)))


def load_real_bubbles():
    """Crops from real photos, sorted into data/real/empty, marked and erased."""
    files = [(f, k) for k, name in enumerate(KINDS) for f in sorted(Path("data/real", name).glob("*.png"))]
    if not files:
        return None
    crops = torch.from_numpy(np.stack([read_gray(f) for f, _ in files]))[:, None]
    return crops, torch.tensor([k for _, k in files])


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("model", choices=["corners", "bubbles"])
    parser.add_argument("--epochs", type=int)
    args = parser.parse_args()
    torch.manual_seed(0)

    corners_mode = args.model == "corners"
    names = ("photos", "corners") if corners_mode else ("crops", "kinds")
    model = CornerModel() if corners_mode else BubbleModel()
    loss_of, check = (corner_loss, check_corners) if corners_mode else (bubble_loss, check_bubbles)
    epochs = args.epochs or (30 if corners_mode else 6)
    batch = 32 if corners_mode else 256

    def load(split):
        data = np.load(f"data/{split}.npz")
        return torch.from_numpy(data[names[0]])[:, None], torch.from_numpy(data[names[1]])

    x, y = load("train")
    val = load("val")
    if corners_mode:
        x, y = add_upside_down(x, y)
        val = add_upside_down(*val)
    real_val = None
    if not corners_mode and (real := load_real_bubbles()):
        # Every fifth real crop is kept for checking, the others are repeated in training
        test = torch.arange(len(real[1])) % 5 == 0
        real_val = real[0][test], real[1][test]
        x = torch.cat([x] + [real[0][~test]] * 10)
        y = torch.cat([y] + [real[1][~test]] * 10)
    print(len(x), "training images,", sum(p.numel() for p in model.parameters()), "parameters", flush=True)

    steps = len(x) // batch
    optimizer = torch.optim.AdamW(model.parameters(), 3e-3, weight_decay=1e-3)
    schedule = torch.optim.lr_scheduler.OneCycleLR(optimizer, 3e-3, total_steps=steps * epochs)
    for epoch in range(epochs):
        model.train()
        order, total = torch.randperm(len(x)), 0.0
        for i in range(steps):
            pick = order[i * batch : (i + 1) * batch]
            loss = loss_of(model, x[pick].float(), y[pick])
            optimizer.zero_grad()
            loss.backward()
            optimizer.step()
            schedule.step()
            total += loss.item()
        print(f"epoch {epoch + 1}/{epochs} loss {total / steps:.4f}", flush=True)

    model.eval()
    Path("models").mkdir(exist_ok=True)
    path = f"models/{args.model}.onnx"
    example = val[0][:2].float()
    input_name = "image" if corners_mode else "crops"
    with torch.no_grad():
        print("validation (fake photos)")
        check(model, *val)
        if real_val:
            print("validation (real photos)")
            check(model, *real_val)
        torch.onnx.export(
            model, (example,), path, input_names=[input_name], output_names=["output"],
            dynamic_shapes=({0: torch.export.Dim("batch")},), external_data=False,
        )
        same = ort.InferenceSession(path).run(None, {input_name: example.numpy()})[0]
        assert np.allclose(same, model(example).numpy(), atol=1e-3), "ONNX gives a different result"
    print("saved", path, Path(path).stat().st_size // 1024, "KB")
