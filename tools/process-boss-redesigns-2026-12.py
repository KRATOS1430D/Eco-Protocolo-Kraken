"""Reprocesa las 6 hojas 4x4 rediseñadas de jefes (dic-2026) a atlas de 160 px.

Origen: scratch/arte-entrega/sprites_jefes_canon_6/boss-<nombre>.jpg (1024x1024,
fondo negro puro). Las hojas antiguas de esos jefes quedan obsoletas.

- Quita el fondo negro con relleno desde los bordes (no toca negros internos).
- Usa una caja comun por hoja (union de los 16 cuadros) para que la criatura no
  salte entre frames.
- Escribe assets/sprites/atlases/boss-<nombre>.png y .webp.
- Imprime la cobertura por fila (latido, aviso/ataque, dano 50 %, colapso).

Uso: python tools/process-boss-redesigns-2026-12.py
"""
from __future__ import annotations

import sys
from pathlib import Path

from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parent))

from sprite_sheet_lib import build_atlas, key_black, row_coverage, save_atlas  # noqa: E402

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "scratch" / "arte-entrega" / "sprites_jefes_canon_6"
ATLASES = ROOT / "assets" / "sprites" / "atlases"

CELL = 160
BOSSES = ["colmena", "carronero", "geminis", "forja", "cancerbero", "oraculo"]
ROW_NAMES = ["latido", "aviso/ataque", "dano 50%", "colapso"]


def main() -> None:
    for key in BOSSES:
        source = key_black(Image.open(SOURCE / f"boss-{key}.jpg"))
        atlas, box = build_atlas(source, CELL)
        save_atlas(atlas, ATLASES / f"boss-{key}.png")
        for row, coverage in enumerate(row_coverage(atlas, CELL)):
            print(f"  {key} fila {row} ({ROW_NAMES[row]}): cobertura {coverage} %")
        print(f"{key}: caja {box} -> boss-{key}.png {atlas.size}")


if __name__ == "__main__":
    main()
