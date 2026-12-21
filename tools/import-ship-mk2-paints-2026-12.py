"""Importa las naves MK-II y las Pinturas de Casco completas (dic-2026).

- naves_mk2_hitos_6.zip: ships-mk2-6.png|.webp (216x144, misma rejilla 3x2 que
  ships.png) y ship-skins.png|.webp (360x72, orden legacy titan/vega/quasar/
  specter/aurora) -> assets/ships/.
- pinturas_casco_completas_base_y_mk2.zip: base/ships-<pintura> y
  mk2/ships-mk2-<pintura> (216x144) -> assets/ships/paints/, y
  pinturas_casco_paletas.json -> assets/ships/ (referencia).
- Los masters de 1024 px y las celdas sueltas de 72 px se archivan en
  _archivo/arte-2026-12/ (ignorado por git), no en el runtime.

Uso: python tools/import-ship-mk2-paints-2026-12.py
"""
from __future__ import annotations

import json
import shutil
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "scratch" / "arte-entrega"
MK2 = SOURCE / "naves_mk2_hitos_6"
PAINTS = SOURCE / "pinturas_casco_completas_base_y_mk2"
SHIPS = ROOT / "assets" / "ships"
PAINTS_OUT = SHIPS / "paints"
ARCHIVE = ROOT / "_archivo" / "arte-2026-12"

GRID = (216, 144)
STRIP = (360, 72)
PAINT_KEYS = ["cobre_salvamento", "espora_eco", "marfil_ooteca", "traza_eco", "manto_terminal"]


def check(path: Path, size: tuple[int, int]) -> None:
    with Image.open(path) as image:
        if image.size != size:
            raise SystemExit(f"{path.name} mide {image.size}; se esperaba {size}")


def copy_pair(folder: Path, name: str, destination: Path, size: tuple[int, int]) -> None:
    for ext in (".png", ".webp"):
        source = folder / (name + ext)
        if not source.exists():
            raise SystemExit(f"Falta {source}")
        check(source, size)
        destination.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(source, destination.parent / (destination.name + ext))


def main() -> None:
    copy_pair(MK2, "ships-mk2-6", SHIPS / "ships-mk2-6", GRID)
    copy_pair(MK2, "ship-skins", SHIPS / "ship-skins", STRIP)
    for key in PAINT_KEYS:
        copy_pair(PAINTS / "base", f"ships-{key}", PAINTS_OUT / f"ships-{key}", GRID)
        copy_pair(PAINTS / "mk2", f"ships-mk2-{key}", PAINTS_OUT / f"ships-mk2-{key}", GRID)
    shutil.copy2(PAINTS / "pinturas_casco_paletas.json", SHIPS / "pinturas_casco_paletas.json")
    # Validacion de referencia: las 5 claves de pintura coinciden con el JSON.
    palettes = json.loads((PAINTS / "pinturas_casco_paletas.json").read_text(encoding="utf-8"))
    keys = list((palettes.get("paints") or {}).keys())
    if sorted(keys) != sorted(PAINT_KEYS):
        raise SystemExit(f"Claves de pintura inesperadas: {keys}")
    if palettes.get("ships") and list(palettes["ships"]) != ["vega", "titan", "specter", "aurora", "quasar", "nova"]:
        raise SystemExit(f"Orden de naves inesperado: {palettes['ships']}")

    # Archivo de referencia (masters 1024 y celdas 72), fuera del runtime.
    for sub in ("masters_1024", "72px"):
        target = ARCHIVE / "naves_mk2_hitos_6" / sub
        if target.exists():
            shutil.rmtree(target)
        shutil.copytree(MK2 / sub, target)
    for sub in ("base", "mk2"):
        target = ARCHIVE / "pinturas_casco_completas_base_y_mk2" / sub
        if target.exists():
            shutil.rmtree(target)
        shutil.copytree(PAINTS / sub, target)
    print(f"MK-II y pinturas importadas: 6 naves MK-II + {len(PAINT_KEYS)} pinturas x (base, mk2) + tira de 5 libreas")


if __name__ == "__main__":
    main()
