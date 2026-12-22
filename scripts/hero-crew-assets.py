"""Build the 3D homepage hero's crew textures (needs Pillow and numpy).

    python3 scripts/hero-crew-assets.py <folder with the 1024px white-background stills>

For each character it writes to public/hero/:
  <id>.webp        the still with the white background cut out
  <id>-depth.webp  a small depth map (white = closest) that gives the flat still volume

Depth is the silhouette inflated like a balloon, plus a bump for the snout or beak.
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

# id: (file, [(x, y, radius, height)]) with bump positions as a fraction of the image.
CREW = {
    "fox": ("fox-google.jpg", [(0.52, 0.262, 0.07, 0.34), (0.52, 0.215, 0.13, 0.12)]),
    "owl": ("owl-meta.jpg", [(0.548, 0.27, 0.05, 0.30), (0.53, 0.21, 0.13, 0.12)]),
    "otter": ("otter-web.jpg", [(0.5, 0.2, 0.075, 0.28), (0.5, 0.15, 0.13, 0.12)]),
    "panda": ("panda-hubspot.jpg", [(0.5, 0.255, 0.07, 0.30), (0.5, 0.21, 0.13, 0.12)]),
}
OUT = Path(__file__).resolve().parent.parent / "public" / "hero"
DEPTH = 256


def matte(im):
    rgb = np.asarray(im.convert("RGB")).astype(np.float32)
    low = rgb.min(axis=2)
    flood = Image.fromarray(np.where(low >= 250, 255, 0).astype(np.uint8)).copy()
    for corner in [(0, 0), (im.width - 1, 0), (0, im.height - 1), (im.width - 1, im.height - 1), (im.width // 2, im.height - 1)]:
        if flood.getpixel(corner) == 255:
            ImageDraw.floodfill(flood, corner, 128)
    bg = Image.fromarray(np.where(np.asarray(flood) == 128, 255, 0).astype(np.uint8))
    near = np.asarray(bg.filter(ImageFilter.MaxFilter(7))) > 0
    alpha = np.ones_like(low)
    soft = np.clip((252 - low) / 60, 0, 1)
    alpha[near] = soft[near]
    alpha[np.asarray(bg) > 0] = 0
    # Take the white page back out of the half-transparent edge pixels.
    a = np.maximum(alpha, 0.12)[..., None]
    colour = np.clip((rgb - 255 * (1 - a)) / a, 0, 255)
    return np.dstack([colour, alpha * 255]).astype(np.uint8)


def inflate(alpha, bumps):
    mask = np.asarray(Image.fromarray(alpha).resize((DEPTH, DEPTH), Image.LANCZOS)) > 128
    h = np.zeros((DEPTH, DEPTH), np.float32)
    for _ in range(2500):  # relax towards a membrane pushed out by constant pressure
        h[1:-1, 1:-1] = (h[:-2, 1:-1] + h[2:, 1:-1] + h[1:-1, :-2] + h[1:-1, 2:] + 1) / 4
        h[~mask] = 0
    h = np.sqrt(h)
    h = h / h.max() * 0.7
    yy, xx = np.mgrid[0:DEPTH, 0:DEPTH] / DEPTH
    for x, y, r, height in bumps:
        h += height * np.exp(-((xx - x) ** 2 + (yy - y) ** 2) / (r * r)) * mask
    img = Image.fromarray((np.clip(h, 0, 1) * 255).astype(np.uint8))
    return img.filter(ImageFilter.GaussianBlur(2.2))


def main(folder):
    OUT.mkdir(parents=True, exist_ok=True)
    for name, (file, bumps) in CREW.items():
        cut = matte(Image.open(Path(folder) / file))
        Image.fromarray(cut, "RGBA").save(OUT / f"{name}.webp", quality=84, method=6)
        inflate(cut[..., 3], bumps).save(OUT / f"{name}-depth.webp", quality=92, method=6)


main(sys.argv[1])
