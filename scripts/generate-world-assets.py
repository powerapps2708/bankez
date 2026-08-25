#!/usr/bin/env python3
"""Generate tile + building PNG assets for My World (web + mobile)."""
from __future__ import annotations

import math
import os
import random
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "apps" / "mobile" / "assets" / "world"
TILE_SIZE = 128


def noise(x: float, y: float, seed: int = 0) -> float:
    n = math.sin(x * 12.9898 + y * 78.233 + seed * 43.12) * 43758.5453
    return n - math.floor(n)


def make_grass_tile() -> Image.Image:
    img = Image.new("RGB", (TILE_SIZE, TILE_SIZE))
    px = img.load()
    for y in range(TILE_SIZE):
        for x in range(TILE_SIZE):
            n = noise(x * 0.15, y * 0.15, 1)
            n2 = noise(x * 0.4, y * 0.4, 2)
            base = 0.22 + n * 0.12 + n2 * 0.06
            r = int(34 + base * 80 + n2 * 20)
            g = int(90 + base * 110 + n * 30)
            b = int(28 + base * 40)
            if noise(x, y, 3) > 0.92:
                g = min(255, g + 35)
            px[x, y] = (r, g, b)
    img = img.filter(ImageFilter.GaussianBlur(radius=0.6))
    return img


def make_stone_tile() -> Image.Image:
    img = Image.new("RGB", (TILE_SIZE, TILE_SIZE))
    px = img.load()
    for y in range(TILE_SIZE):
        for x in range(TILE_SIZE):
            n = noise(x * 0.12, y * 0.12, 4)
            n2 = noise(x * 0.35, y * 0.35, 5)
            v = int(105 + n * 45 + n2 * 25)
            px[x, y] = (v, v - 8, v - 14)
    draw = ImageDraw.Draw(img)
    for _ in range(18):
        sx = random.randint(0, TILE_SIZE - 20)
        sy = random.randint(0, TILE_SIZE - 12)
        draw.rectangle([sx, sy, sx + random.randint(8, 22), sy + random.randint(6, 14)], outline=(80, 78, 72), width=1)
    return img


def make_marble_tile() -> Image.Image:
    img = Image.new("RGB", (TILE_SIZE, TILE_SIZE), (235, 232, 228))
    draw = ImageDraw.Draw(img)
    for i in range(6):
        y = random.randint(0, TILE_SIZE)
        draw.line([(0, y), (TILE_SIZE, y + random.randint(-20, 20))], fill=(200, 198, 195), width=random.randint(1, 3))
    for y in range(TILE_SIZE):
        for x in range(TILE_SIZE):
            n = noise(x * 0.08, y * 0.08, 6)
            if n > 0.85:
                img.putpixel((x, y), (210, 208, 205))
    return img


def make_wood_tile() -> Image.Image:
    img = Image.new("RGB", (TILE_SIZE, TILE_SIZE))
    px = img.load()
    for y in range(TILE_SIZE):
        for x in range(TILE_SIZE):
            grain = math.sin(y * 0.25 + noise(x, y, 7) * 2) * 0.5 + 0.5
            r = int(120 + grain * 45)
            g = int(78 + grain * 30)
            b = int(42 + grain * 20)
            px[x, y] = (r, g, b)
    return img


def make_dirt_tile() -> Image.Image:
    img = Image.new("RGB", (TILE_SIZE, TILE_SIZE))
    px = img.load()
    for y in range(TILE_SIZE):
        for x in range(TILE_SIZE):
            n = noise(x * 0.2, y * 0.2, 8)
            r = int(110 + n * 40)
            g = int(75 + n * 25)
            b = int(45 + n * 15)
            px[x, y] = (r, g, b)
    return img


def shade(c: tuple[int, int, int], factor: float) -> tuple[int, int, int]:
    return tuple(max(0, min(255, int(ch * factor))) for ch in c)


def draw_iso_building(
    draw: ImageDraw.ImageDraw,
    ox: int,
    oy: int,
    w: int,
    h: int,
    wall: tuple[int, int, int],
    roof: tuple[int, int, int],
    accent: tuple[int, int, int] | None = None,
) -> None:
    """Simple isometric building block."""
    tw, th = 28, 16
    cx = ox + w // 2
    base_y = oy + h - 20

    # left face
    left = [
        (cx - tw, base_y),
        (cx, base_y + th),
        (cx, base_y + th + 40),
        (cx - tw, base_y + 40),
    ]
    draw.polygon(left, fill=shade(wall, 0.75))

    # right face
    right = [
        (cx, base_y + th),
        (cx + tw, base_y),
        (cx + tw, base_y + 40),
        (cx, base_y + th + 40),
    ]
    draw.polygon(right, fill=shade(wall, 0.95))

    # roof
    roof_pts = [
        (cx, base_y - 30),
        (cx - tw - 4, base_y + th - 18),
        (cx, base_y + th - 4),
        (cx + tw + 4, base_y + th - 18),
    ]
    draw.polygon(roof_pts, fill=roof)

    if accent:
        draw.rectangle([cx - 8, base_y + 8, cx + 8, base_y + 28], fill=accent)


def make_building_sprite(
    key: str,
    wall: tuple[int, int, int],
    roof: tuple[int, int, int],
    accent: tuple[int, int, int] | None = None,
    extra: str | None = None,
) -> Image.Image:
    size = 192
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)

    # soft ground shadow
    draw.ellipse([40, size - 36, size - 40, size - 12], fill=(0, 0, 0, 50))

    draw_iso_building(draw, 20, 20, size - 40, size - 40, wall, roof, accent)

    if extra == "tree":
        img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
        draw = ImageDraw.Draw(img)
        draw.ellipse([40, size - 36, size - 40, size - 12], fill=(0, 0, 0, 45))
        draw.rectangle([size // 2 - 8, size // 2, size // 2 + 8, size - 30], fill=(90, 55, 30))
        draw.ellipse([size // 2 - 50, size // 2 - 60, size // 2 + 50, size // 2 + 20], fill=(34, 120, 45))
        draw.ellipse([size // 2 - 38, size // 2 - 78, size // 2 + 38, size // 2 - 10], fill=(48, 145, 58))
    elif extra == "fountain":
        draw.ellipse([size // 2 - 30, size - 50, size // 2 + 30, size - 20], fill=(160, 160, 170))
        draw.ellipse([size // 2 - 18, size // 2 - 10, size // 2 + 18, size // 2 + 30], fill=(100, 180, 220, 180))
    elif extra == "trophy":
        draw.polygon([(size // 2, 40), (size // 2 - 30, 90), (size // 2 + 30, 90)], fill=(220, 180, 40))
        draw.rectangle([size // 2 - 20, 90, size // 2 + 20, 110], fill=(180, 140, 30))
    elif extra == "banner":
        draw.rectangle([size // 2 - 4, 50, size // 2 + 4, size - 40], fill=(100, 70, 40))
        draw.polygon([(size // 2 + 4, 55), (size // 2 + 44, 70), (size // 2 + 4, 100)], fill=(200, 40, 40))
    elif extra == "torch":
        draw.rectangle([size // 2 - 6, size // 2, size // 2 + 6, size - 35], fill=(80, 60, 40))
        draw.ellipse([size // 2 - 16, size // 2 - 40, size // 2 + 16, size // 2], fill=(255, 160, 40))
    elif extra == "ring":
        draw.ellipse([30, size - 55, size - 30, size - 25], outline=(200, 200, 210), width=6)
        draw.arc([20, size // 2, size - 20, size - 20], 200, 340, fill=(180, 180, 190), width=4)

    return img


BUILDINGS = {
    "bld-tent": ((180, 140, 90), (220, 80, 60), (240, 220, 180)),
    "bld-house": ((200, 190, 175), (160, 70, 50), (120, 160, 220)),
    "bld-cottage": ((210, 180, 150), (130, 90, 60), (180, 220, 255)),
    "bld-shop": ((230, 210, 190), (200, 60, 60), (255, 220, 80)),
    "bld-pethouse": ((190, 160, 130), (150, 100, 70), None),
    "bld-tree": ((0, 0, 0), (0, 0, 0), None, "tree"),
    "bld-bench": ((120, 80, 50), (100, 70, 45), None),
    "bld-path": ((130, 125, 118), (120, 115, 108), None),
    "bld-stone": ((140, 135, 128), (130, 125, 118), None),
    "bld-marble": ((230, 228, 225), (220, 218, 215), None),
    "bld-flowers": ((60, 130, 60), (220, 80, 140), None),
    "bld-lamp": ((90, 90, 95), (255, 230, 150), None),
    "bld-fountain": ((160, 160, 170), (100, 180, 220), None, "fountain"),
    "bld-library": ((170, 150, 130), (100, 60, 40), (255, 200, 80)),
    "bld-lab": ((200, 210, 220), (80, 140, 200), (180, 255, 180)),
    "bld-tower": ((180, 180, 190), (140, 140, 155), None),
    "bld-hall": ((200, 185, 160), (160, 130, 90), (255, 215, 100)),
    "bld-trophy": ((200, 170, 40), (220, 190, 60), None, "trophy"),
    "arena-ring": ((140, 130, 120), (180, 170, 160), None, "ring"),
    "arena-banner": ((0, 0, 0), (0, 0, 0), None, "banner"),
    "arena-seats": ((100, 90, 85), (80, 70, 65), None),
    "arena-torch": ((0, 0, 0), (0, 0, 0), None, "torch"),
    "arena-podium": ((200, 190, 180), (220, 180, 60), None),
    "arena-gate": ((130, 100, 70), (110, 85, 55), None),
    "int-welcome": ((60, 120, 60), (50, 100, 50), None),
    "int-bed": ((160, 120, 90), (200, 180, 160), None),
    "int-desk": ((120, 80, 50), (100, 70, 40), None),
    "int-chair": ((130, 90, 60), (110, 75, 50), None),
    "int-rug": ((160, 80, 60), (140, 70, 50), None),
    "int-lamp": ((90, 90, 95), (255, 220, 140), None),
    "int-painting": ((180, 160, 120), (80, 120, 200), None),
    "int-paint": ((220, 220, 220), (200, 60, 60), None),
    "int-marble": ((235, 232, 228), (220, 218, 215), None),
    "int-shelf": ((120, 80, 50), (100, 65, 40), None),
    "int-plant": ((60, 120, 50), (80, 140, 60), None),
    "int-cat": ((200, 160, 100), (180, 140, 80), None),
    "int-dog": ((160, 110, 70), (140, 95, 55), None),
    "int-counter": ((180, 150, 120), (160, 130, 100), None),
    "int-npc": ((100, 140, 200), (80, 120, 180), None),
}


def main() -> None:
    tiles_dir = OUT / "tiles"
    buildings_dir = OUT / "buildings"
    tiles_dir.mkdir(parents=True, exist_ok=True)
    buildings_dir.mkdir(parents=True, exist_ok=True)

    make_grass_tile().save(tiles_dir / "grass.png")
    make_stone_tile().save(tiles_dir / "stone.png")
    make_marble_tile().save(tiles_dir / "marble.png")
    make_wood_tile().save(tiles_dir / "wood.png")
    make_dirt_tile().save(tiles_dir / "dirt.png")

    for key, spec in BUILDINGS.items():
        wall, roof, accent = spec[0], spec[1], spec[2] if len(spec) > 2 else None
        extra = spec[3] if len(spec) > 3 else None
        sprite = make_building_sprite(key, wall, roof, accent, extra)
        sprite.save(buildings_dir / f"{key}.png")

    print(f"Generated assets in {OUT}")


if __name__ == "__main__":
    main()
