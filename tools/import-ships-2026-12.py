"""Importa las 6 naves en pixel art 1:1 (dic-2026).

- Copia ships.png (216x144, celdas 72x72) tal cual al atlas del juego y genera
  ships.webp SIN reescalar (WebP sin perdida: el pixel art no se toca y los
  colores siguen coincidiendo exactos con palettes.json).
- Regenera assets/ships/<id>.webp a 72 px desde nave-<id>.png.
- Copia palettes.json a assets/ships/palettes.json (fuente unica de paletas).
- Valida que todo pixel opaco pertenezca a la paleta de su nave: falla si no.

Uso: python tools/import-ships-2026-12.py
"""
from __future__ import annotations

import json
import shutil
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "scratch" / "arte-entrega" / "naves_pixel_art_v2" / "ships_pixel_art_v2"
ATLASES = ROOT / "assets" / "sprites" / "atlases"
SHIPS = ROOT / "assets" / "ships"

ORDER = ["vega", "titan", "specter", "aurora", "quasar", "nova"]
CELL = 72


def hex_color(rgb: tuple[int, int, int]) -> str:
    return "#%02x%02x%02x" % rgb


def main() -> None:
    palettes = json.loads((SOURCE / "palettes.json").read_text(encoding="utf-8"))
    atlas = Image.open(SOURCE / "ships.png").convert("RGBA")
    if atlas.size != (CELL * 3, CELL * 2):
        raise SystemExit(f"ships.png mide {atlas.size}; se esperaba {CELL * 3}x{CELL * 2}")

    errors = []
    for index, key in enumerate(ORDER):
        cell = atlas.crop(((index % 3) * CELL, (index // 3) * CELL, (index % 3) * CELL + CELL, (index // 3) * CELL + CELL))
        known = {color.lower() for color in palettes.get(key, {})}
        unknown = set()
        for y in range(CELL):
            for x in range(CELL):
                r, g, b, a = cell.getpixel((x, y))
                if a and hex_color((r, g, b)) not in known:
                    unknown.add(hex_color((r, g, b)))
        if unknown:
            errors.append(f"{key}: {len(unknown)} colores fuera de paleta -> {sorted(unknown)[:6]}")
    if errors:
        raise SystemExit("QA DE PALETA FALLIDA:\n" + "\n".join(errors))

    ATLASES.mkdir(parents=True, exist_ok=True)
    atlas.save(ATLASES / "ships.png")
    atlas.save(ATLASES / "ships.webp", "WEBP", lossless=True, method=6)

    SHIPS.mkdir(parents=True, exist_ok=True)
    for key in ORDER:
        source = SOURCE / f"nave-{key}.png"
        image = Image.open(source).convert("RGBA")
        if image.size != (CELL, CELL):
            raise SystemExit(f"nave-{key}.png mide {image.size}; se esperaba {CELL}x{CELL}")
        image.save(SHIPS / f"{key}.png")
        image.save(SHIPS / f"{key}.webp", "WEBP", lossless=True, method=6)

    (SHIPS / "palettes.json").write_text(json.dumps(palettes, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Naves importadas: {len(ORDER)} | atlas {atlas.size} | paletas validadas")


if __name__ == "__main__":
    main()
