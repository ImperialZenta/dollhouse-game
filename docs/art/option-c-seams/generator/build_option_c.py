#!/usr/bin/env python3
"""Rebuild the Option C room backgrounds from the original room PNGs.

Usage:
  python3 build_option_c.py --src /path/to/original/public/assets/rooms --out /path/to/out/rooms

The source directory must contain the unmodified c7f3126 room PNGs.
Doorways are baked into those opaque backgrounds, so Option C is delivered as
replacement room backgrounds of the same size, origin and resolution.
"""
from __future__ import annotations

import argparse
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

# Left-doorway removal on the room that sits to the RIGHT of a seam.
# dx is a horizontal, non-mirrored shift: destination x takes source x+dx.
LEFT_FILLS = {
    "upper-hall": {"dx": 374, "base_right": 326},
    "foyer": {"dx": 640, "base_right": 300},  # stop before the stair notch at x 302
    "kitchen": {"dx": 786, "base_right": 326},
    "reading-nook": {"dx": 815, "base_right": 326},
}
WALL_RIGHT = 248
SPLIT_Y = 796

# Kept doorway on the RIGHT edge of the room to the LEFT of a seam.
# Value is the neighbouring room whose wallpaper shows through, darkened.
HINTS = {
    "bedroom": "upper-hall",
    "living-room": "foyer",
    "foyer": "kitchen",
    "upper-hall": "reading-nook",
}
HINT_DARKEN = 0.622
HINT_SRC0 = 70

# Locked reading-nook appearance, fitted from the rendered locked room:
# picture alpha 0.45 plus the 0x5c5853 overlay at alpha 0.4.
LOCK_K = np.array([0.4341712309230279, 0.4576929863584285, 0.4573477739900163])
LOCK_B = np.array([56.97014914853037, 43.903235058018346, 37.144162329941686])


def load(path: Path) -> np.ndarray:
    return np.asarray(Image.open(path).convert("RGBA")).astype(np.float32)


def blur_rgb(rgb: np.ndarray, radius: float) -> np.ndarray:
    im = Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8))
    return np.asarray(im.filter(ImageFilter.GaussianBlur(radius))).astype(np.float32)


def fill_left(im: np.ndarray, dx: int, base_right: int) -> np.ndarray:
    h, w = im.shape[:2]
    out = im.copy()
    out[0:SPLIT_Y, 0:WALL_RIGHT, :3] = im[0:SPLIT_Y, dx : dx + WALL_RIGHT, :3]
    out[SPLIT_Y:h, 0:base_right, :3] = im[SPLIT_Y:h, dx : dx + base_right, :3]
    low = blur_rgb(out[:, :, :3], 14)
    for y0, y1, right in ((0, SPLIT_Y, WALL_RIGHT), (SPLIT_Y, h, base_right)):
        ref = np.median(low[y0:y1, right + 8 : min(w - 2, right + 48)], axis=1)
        gain = np.clip(ref[:, None, :] / np.maximum(low[y0:y1, 0:right], 1), 0.75, 1.3)
        out[y0:y1, 0:right, :3] *= gain
    return out


def locked_look(img: np.ndarray) -> np.ndarray:
    out = img.copy()
    out[:, :, :3] = img[:, :, :3] * LOCK_K + LOCK_B
    return out


def apply_hint(room: np.ndarray, neighbour: np.ndarray, mask_bed: np.ndarray) -> np.ndarray:
    out = room.copy()
    h, w = out.shape[:2]
    shift = 2560 - w
    mask = mask_bed[:, shift : shift + w]
    xs = np.arange(w)
    src_x = np.clip(HINT_SRC0 + (xs - (w - 158)), 0, neighbour.shape[1] - 1).astype(int)
    tint = neighbour[:, src_x, :3] * HINT_DARKEN
    out[:, :, :3][mask] = tint[mask]
    return out


def save(img: np.ndarray, path: Path) -> None:
    Image.fromarray(np.clip(img, 0, 255).astype(np.uint8)).save(path)


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--src", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--mask", default=str(Path(__file__).with_name("hint-mask-bedroom-right.png")))
    args = ap.parse_args()
    src = Path(args.src)
    out_dir = Path(args.out)
    out_dir.mkdir(parents=True, exist_ok=True)
    mask = np.asarray(Image.open(args.mask).convert("L")) > 128

    rooms = {n: load(src / f"{n}.png") for n in [
        "bedroom", "living-room", "foyer", "upper-hall", "kitchen", "reading-nook"
    ]}
    filled = dict(rooms)
    for name, spec in LEFT_FILLS.items():
        filled[name] = fill_left(rooms[name], spec["dx"], spec["base_right"])

    result = dict(filled)
    for room, neighbour in HINTS.items():
        source = filled[neighbour]
        if room == "upper-hall":
            result["upper-hall"] = apply_hint(filled[room], locked_look(source), mask)
            result["upper-hall-nook-open"] = apply_hint(filled[room], source, mask)
        else:
            result[room] = apply_hint(filled[room], source, mask)

    for name, img in result.items():
        save(img, out_dir / f"{name}.png")
        print(name, img.shape[1], img.shape[0])


if __name__ == "__main__":
    main()
