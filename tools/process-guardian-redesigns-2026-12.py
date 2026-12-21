"""Reprocesa las 8 hojas 4x4 canonicas de guardianes (dic-2026) a atlas de 128 px.

Origen: scratch/arte-entrega/sprites_guardianes_canon_8/guardian-<clave>.jpg
(1024x1024, fondo negro puro). Reemplaza los 6 atlas antiguos y crea los dos
nuevos (crisol y antifona).

- Quita el fondo negro con relleno desde los bordes (no toca negros internos).
- Caja comun por hoja (union de los 16 cuadros).
- Conserva las 4 filas: latido / aviso / descarga / colapso.
- Escribe assets/sprites/atlases/guardian-<clave>.png y .webp (celda de 128 px,
  la misma convencion que los atlas de guardian existentes).
- Archiva los JPG originales en _archivo/arte-2026-12/sprites_guardianes_canon_8/.

Uso: python tools/process-guardian-redesigns-2026-12.py
"""
from __future__ import annotations

import sys
from pathlib import Path

from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parent))

from sprite_sheet_lib import archive, build_atlas, key_black, row_coverage, save_atlas  # noqa: E402

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "scratch" / "arte-entrega" / "sprites_guardianes_canon_8"
ARCHIVE = ROOT / "_archivo" / "arte-2026-12"
ATLASES = ROOT / "assets" / "sprites" / "atlases"

CELL = 128
GUARDIANS = ["alveolo", "reverso", "sincro", "bastion", "presagio", "vestigial", "crisol", "antifona"]
ROW_NAMES = ["latido", "aviso", "descarga", "colapso"]


def main() -> None:
    for key in GUARDIANS:
        source_path = SOURCE / f"guardian-{key}.jpg"
        atlas, box = build_atlas(key_black(Image.open(source_path)), CELL)
        save_atlas(atlas, ATLASES / f"guardian-{key}.png")
        for row, coverage in enumerate(row_coverage(atlas, CELL)):
            print(f"  {key} fila {row} ({ROW_NAMES[row]}): cobertura {coverage} %")
        print(f"{key}: caja {box} -> guardian-{key}.png {atlas.size}")
        archive(source_path, ARCHIVE, "sprites_guardianes_canon_8")


if __name__ == "__main__":
    main()
