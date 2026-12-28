#!/usr/bin/env python3
"""Remove card backgrounds, trim sprites, and pack a compact transparent atlas."""
from pathlib import Path
from PIL import Image
from rembg import remove, new_session
import json

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "assets/last-circle-atlas.png"
OUTPUT = ROOT / "assets/last-circle-sprites-transparent.png"
MANIFEST = ROOT / "assets/last-circle-sprites-transparent.json"

# Artwork-only crops from the 1536x1024 source sheet. These exclude card labels
# and most card borders; rembg removes the remaining colored card background.
SPRITES = [
    ("pistol", (48, 55, 154, 127)),
    ("shotgun", (259, 50, 194, 139)),
    ("auto", (508, 47, 187, 138)),
    ("smg", (757, 51, 175, 126)),
    ("rifle", (989, 47, 227, 128)),
    ("sniper", (1275, 46, 220, 136)),
    ("revolver", (46, 281, 156, 147)),
    ("lmg", (262, 300, 190, 116)),
    ("pulse", (512, 300, 185, 117)),
    ("rocket", (750, 309, 197, 103)),
    ("rifle_legendary", (1000, 286, 220, 145)),
    ("arc_exotic", (1283, 293, 218, 130)),
    ("commonChest", (61, 547, 175, 143)),
    ("rareChest", (336, 529, 199, 163)),
    ("med", (638, 547, 161, 137)),
    ("armor", (942, 537, 114, 146)),
    ("grenade", (1222, 543, 116, 141)),
    ("crate", (58, 793, 172, 147)),
    ("bush", (318, 798, 171, 144)),
]
CELL = 128
COLS = 5
ROWS = 4
MAX_INNER = 112

def main():
    if not SOURCE.exists():
        raise SystemExit(f"Missing source atlas: {SOURCE}")
    source = Image.open(SOURCE).convert("RGBA")
    if source.size != (1536, 1024):
        raise SystemExit(f"Unexpected source dimensions {source.size}; expected 1536x1024")
    session = new_session("u2net")
    atlas = Image.new("RGBA", (COLS * CELL, ROWS * CELL), (0, 0, 0, 0))
    entries = {}
    for index, (name, (x, y, w, h)) in enumerate(SPRITES):
        crop = source.crop((x, y, x + w, y + h))
        cutout = remove(crop, session=session).convert("RGBA")
        alpha = cutout.getchannel("A")
        # Discard tiny segmentation specks while retaining fine weapon details.
        alpha = alpha.point(lambda value: 0 if value < 18 else value)
        cutout.putalpha(alpha)
        bounds = cutout.getbbox()
        if not bounds:
            raise SystemExit(f"Background removal produced an empty sprite: {name}")
        cutout = cutout.crop(bounds)
        cutout.thumbnail((MAX_INNER, MAX_INNER), Image.Resampling.LANCZOS)
        col, row = index % COLS, index // COLS
        cell_x, cell_y = col * CELL, row * CELL
        px = cell_x + (CELL - cutout.width) // 2
        py = cell_y + (CELL - cutout.height) // 2
        atlas.alpha_composite(cutout, (px, py))
        entries[name] = {
            "x": cell_x, "y": cell_y, "w": CELL, "h": CELL,
            "contentX": px, "contentY": py,
            "contentW": cutout.width, "contentH": cutout.height
        }
    atlas.save(OUTPUT, format="PNG", optimize=True)
    MANIFEST.write_text(json.dumps({
        "source": "assets/last-circle-atlas.png",
        "width": atlas.width, "height": atlas.height,
        "cellSize": CELL, "columns": COLS, "rows": ROWS,
        "sprites": entries
    }, indent=2) + "\n")
    print(f"Created {OUTPUT} ({atlas.width}x{atlas.height})")
    print(f"Created {MANIFEST} with {len(entries)} transparent sprites")
    print(f"Output size: {OUTPUT.stat().st_size:,} bytes")

if __name__ == "__main__":
    main()
