#!/usr/bin/env python3
"""Monta los atlas de UI desde assets/generated-imagery/ de forma reproducible.

Orden de celdas = orden real del codigo:
- final badges / ending cards: NK.FINAL_SKINS = repair, breach, echo, discharge, cero
- pilot imprints: Object.values(NK.PILOT_IMPRINTS) = base, vigia, carronera, fractura

No toca ui-node-relics.webp ni los atlas de jefes.
"""
from __future__ import annotations

from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
GEN = ROOT / "assets" / "generated-imagery"
OUT = ROOT / "assets" / "sprites" / "atlases"

JOBS = [
    {
        "name": "ui-skin-final-badges",
        "out": OUT / "ui-skin-final-badges.webp",
        "cell": (32, 32),
        "files": [GEN / "final-badges" / f"badge-{key}.png" for key in ["repair", "breach", "echo", "discharge", "cero"]],
    },
    {
        "name": "ui-ending-cards",
        "out": OUT / "ui-ending-cards.webp",
        "cell": (192, 192),
        "files": [GEN / "final-cards" / f"{key}.png" for key in ["repair", "breach", "echo", "discharge", "cero"]],
    },
    {
        "name": "ui-pilot-imprints",
        "out": OUT / "ui-pilot-imprints.webp",
        "cell": (48, 48),
        "files": [GEN / "pilot-imprints" / f"imprint-{key}.png" for key in ["base", "vigia", "carronera", "fractura"]],
    },
]


def build(job):
    cell_w, cell_h = job["cell"]
    sheet = Image.new("RGBA", (cell_w * len(job["files"]), cell_h), (0, 0, 0, 0))
    for index, path in enumerate(job["files"]):
        if not path.exists():
            raise FileNotFoundError(path)
        with Image.open(path) as src:
            cell = src.convert("RGBA").resize((cell_w, cell_h), Image.Resampling.NEAREST)
        sheet.alpha_composite(cell, (index * cell_w, 0))
    job["out"].parent.mkdir(parents=True, exist_ok=True)
    sheet.save(job["out"], format="WEBP", lossless=True, quality=100, method=6)
    size = job["out"].stat().st_size
    print(f'{job["name"]}: {sheet.width}x{sheet.height} -> {job["out"].name} {size/1024:.1f} KB')
    if job["name"] == "ui-ending-cards" and size > 450 * 1024:
        near = job["out"].with_name(job["out"].stem + ".near.webp")
        try:
            sheet.save(near, format="WEBP", near_lossless=True, quality=60, method=6)
            print(f'  comparacion near-lossless: {near.name} {near.stat().st_size/1024:.1f} KB (no se elige automaticamente)')
        except Exception as exc:
            fallback = job["out"].with_name(job["out"].stem + ".lossy.webp")
            sheet.save(fallback, format="WEBP", lossless=False, quality=90, method=6)
            print(f'  near-lossless no disponible ({exc}); comparacion con perdida: {fallback.name} {fallback.stat().st_size/1024:.1f} KB')


if __name__ == "__main__":
    for job in JOBS:
        build(job)
