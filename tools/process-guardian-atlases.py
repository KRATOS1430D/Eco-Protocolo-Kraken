from __future__ import annotations

"""Empaqueta las hojas 4x4 de los guardianes en atlas de 128 px por celda.

Cada hoja de origen tiene 4 filas (estado) x 4 columnas (frame de animacion):
  fila 0 = latido / reposo
  fila 1 = aviso
  fila 2 = descarga / ataque
  fila 3 = colapso / dano

El recorte usa una caja comun por guardian (union de los 16 cuadros) para que
la criatura no salte de tamano ni de posicion entre frames.
"""

from pathlib import Path

from PIL import Image, ImageChops

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "assets" / "sprites" / "source"
ATLASES = ROOT / "assets" / "sprites" / "atlases"

CELL = 128
ALPHA_THRESHOLD = 40

GUARDIANS = {
    "alveolo": "nuevo  enemigo ALVEOLO.png",
    "reverso": "nuevo enemigo reverso.png",
    "sincro": "nuevo enemigo sincro.png",
    "bastion": "nuevo enemigo bastion.png",
    "presagio": "nuevo enemigo presagio la pupila anterior.png",
    "vestigial": "nuevo enemigo camara vestigial.png",
}


def clean_alpha(cell: Image.Image) -> Image.Image:
    alpha = cell.getchannel("A").point(lambda v: 255 if v >= ALPHA_THRESHOLD else 0)
    cell.putalpha(alpha)
    return cell


def union_box(cells: list[Image.Image], cell_w: int, cell_h: int, pad: int = 10) -> tuple[int, int, int, int]:
    x0 = y0 = 10 ** 9
    x1 = y1 = -1
    for cell in cells:
        box = cell.getchannel("A").getbbox()
        if not box:
            continue
        bx0, by0, bx1, by1 = box
        x0, y0 = min(x0, bx0), min(y0, by0)
        x1, y1 = max(x1, bx1), max(y1, by1)
    if x1 < 0:
        return (0, 0, cell_w, cell_h)
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    side = min(max(cell_w, cell_h), max(x1 - x0, y1 - y0) + pad * 2)
    left = min(max(cx - side / 2, 0), cell_w - side)
    top = min(max(cy - side / 2, 0), cell_h - side)
    return (round(left), round(top), round(left + side), round(top + side))


def process(key: str, filename: str) -> Path:
    source = Image.open(SOURCE / filename).convert("RGBA")
    cell_w, cell_h = source.width // 4, source.height // 4
    cells = []
    for row in range(4):
        for col in range(4):
            cell = source.crop((col * cell_w, row * cell_h, (col + 1) * cell_w, (row + 1) * cell_h))
            cells.append(clean_alpha(cell))

    box = union_box(cells, cell_w, cell_h)
    atlas = Image.new("RGBA", (4 * CELL, 4 * CELL), (0, 0, 0, 0))
    for index, cell in enumerate(cells):
        frame = cell.crop(box).resize((CELL, CELL), Image.Resampling.NEAREST)
        col, row = index % 4, index // 4
        atlas.alpha_composite(frame, (col * CELL, row * CELL))

    ATLASES.mkdir(parents=True, exist_ok=True)
    destination = ATLASES / f"guardian-{key}.png"
    atlas.save(destination, optimize=True)
    print(f"{key}: {source.size} -> caja {box} -> {destination.name} {atlas.size}")
    return destination


def main() -> None:
    # Los atlas de guardian ahora salen de las hojas canon de dic-2026.
    # Este pipeline antiguo se conserva solo como respaldo manual.
    import os
    if not os.environ.get("FORCE_LEGACY_GUARDIAN_ATLAS"):
        raise SystemExit(
            "Los atlas de guardian se generan con tools/process-guardian-redesigns-2026-12.py.\n"
            "Para volver al pipeline antiguo: set FORCE_LEGACY_GUARDIAN_ATLAS=1"
        )
    for key, filename in GUARDIANS.items():
        process(key, filename)


if __name__ == "__main__":
    main()
