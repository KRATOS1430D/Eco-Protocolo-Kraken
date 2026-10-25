"""Recorta, normaliza y empaqueta las hojas de proyectiles, efectos e interfaz.

Uso normal:
    py tools/process-combat-effects-ui.py

Uso de prueba (carpeta alternativa):
    py tools/process-combat-effects-ui.py --source <carpeta> --out <carpeta>

Las hojas de origen deben estar sobre magenta plano #FF00FF, con rejilla 4x4.
Las hojas de animacion (effects-*) usan una caja comun por fila para que los
cuatro fotogramas no salten entre si.
"""
from __future__ import annotations

import argparse
import json
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
DEFAULT_SOURCE = ROOT / "assets" / "sprites" / "source"
DEFAULT_ATLASES = ROOT / "assets" / "sprites" / "atlases"


def transparent_magenta(image: Image.Image) -> Image.Image:
    """Convierte el magenta del fondo en alfa, con tolerancia para JPEG."""
    rgba = image.convert("RGBA")
    pixels = rgba.load()
    for y in range(rgba.height):
        for x in range(rgba.width):
            r, g, b, a = pixels[x, y]
            vivid_key = r > 155 and b > 125 and g < 125 and r - g > 65 and b - g > 40
            compressed_key_fringe = r > 75 and b > 60 and g < min(r, b) * .62 and abs(r - b) < 80
            if vivid_key or compressed_key_fringe:
                pixels[x, y] = (r, g, b, 0)
    return rgba


def _compose_fit(art: Image.Image, size: int, margin: int) -> Image.Image:
    """Escala una pieza y la centra en una celda cuadrada."""
    inner = max(1, size - margin * 2)
    scale = min(inner / art.width, inner / art.height)
    art = art.resize(
        (max(1, round(art.width * scale)), max(1, round(art.height * scale))),
        Image.Resampling.NEAREST,
    )
    frame = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    frame.alpha_composite(art, ((size - art.width) // 2, (size - art.height) // 2))
    return frame


def _fit_cell(cell: Image.Image, size: int, margin: int) -> Image.Image:
    bbox = cell.getchannel("A").getbbox()
    if not bbox:
        return Image.new("RGBA", (size, size), (0, 0, 0, 0))
    return _compose_fit(cell.crop(bbox), size, margin)


def _fit_row(cells: list[Image.Image], size: int, margin: int) -> list[Image.Image]:
    """Escala una fila completa con una sola caja y una sola escala.

    Asi los fotogramas de una animacion conservan el mismo centro y el mismo
    tamano relativo: la animacion no salta.
    """
    boxes = [cell.getchannel("A").getbbox() for cell in cells]
    boxes = [box for box in boxes if box]
    if not boxes:
        return [Image.new("RGBA", (size, size), (0, 0, 0, 0)) for _ in cells]
    x0 = min(box[0] for box in boxes)
    y0 = min(box[1] for box in boxes)
    x1 = max(box[2] for box in boxes)
    y1 = max(box[3] for box in boxes)
    common = (x0, y0, x1, y1)
    cropped = [cell.crop(common) for cell in cells]
    inner = max(1, size - margin * 2)
    scale = min(inner / cropped[0].width, inner / cropped[0].height)
    out_w = max(1, round(cropped[0].width * scale))
    out_h = max(1, round(cropped[0].height * scale))
    ox = (size - out_w) // 2
    oy = (size - out_h) // 2
    frames = []
    for cell in cropped:
        art = cell.resize((out_w, out_h), Image.Resampling.NEAREST)
        frame = Image.new("RGBA", (size, size), (0, 0, 0, 0))
        frame.alpha_composite(art, (ox, oy))
        frames.append(frame)
    return frames


def _empty_gaps(alpha: Image.Image, axis: str, min_gap: int = 6) -> list[tuple[int, int]]:
    """Devuelve las franjas totalmente transparentes de una hoja."""
    width, height = alpha.size
    if axis == "rows":
        empty = [alpha.crop((0, y, width, y + 1)).getbbox() is None for y in range(height)]
        total = height
    else:
        empty = [alpha.crop((x, 0, x + 1, height)).getbbox() is None for x in range(width)]
        total = width
    gaps: list[tuple[int, int]] = []
    start = None
    for index, is_empty in enumerate(empty):
        if is_empty:
            if start is None:
                start = index
        elif start is not None:
            if index - start >= min_gap:
                gaps.append((start, index))
            start = None
    if start is not None and total - start >= min_gap:
        gaps.append((start, total))
    return gaps


def _grid_bounds(alpha: Image.Image, axis: str, expected: int, min_gap: int = 6) -> list[int]:
    """Busca los cortes reales de la rejilla en los huecos magenta.

    Si la hoja no tiene huecos limpios, cae en la division uniforme. Asi una
    imagen de ChatGPT con celdas irregulares no corta sprites por la mitad.
    """
    gaps = _empty_gaps(alpha, axis, min_gap)
    if len(gaps) == expected + 1:
        return [round((start + end) / 2) for start, end in gaps]
    total = alpha.height if axis == "rows" else alpha.width
    return [round(total * index / expected) for index in range(expected + 1)]


def slice_sheet(source: Path, cols: int, rows: int, size: int,
                margin: int, align_rows: bool) -> list[Image.Image]:
    sheet = transparent_magenta(Image.open(source).convert("RGBA"))
    alpha = sheet.getchannel("A")
    x_bounds = _grid_bounds(alpha, "cols", cols)
    y_bounds = _grid_bounds(alpha, "rows", rows)
    frames: list[Image.Image] = []
    for row in range(rows):
        y0, y1 = y_bounds[row], y_bounds[row + 1]
        row_cells = []
        for col in range(cols):
            x0, x1 = x_bounds[col], x_bounds[col + 1]
            row_cells.append(sheet.crop((x0, y0, x1, y1)))
        if align_rows:
            frames.extend(_fit_row(row_cells, size, margin))
        else:
            frames.extend(_fit_cell(cell, size, margin) for cell in row_cells)
    return frames


def pack(frames: list[Image.Image], cols: int, rows: int, size: int,
         name: str, out_dir: Path) -> dict:
    atlas = Image.new("RGBA", (cols * size, rows * size), (0, 0, 0, 0))
    for index, frame in enumerate(frames):
        atlas.alpha_composite(frame, ((index % cols) * size, (index // cols) * size))
    path = out_dir / f"{name}.png"
    atlas.save(path, optimize=True)
    return {"file": str(path.relative_to(ROOT)) if path.is_relative_to(ROOT) else str(path),
            "columns": cols, "rows": rows, "frameSize": size, "frames": len(frames)}


# (archivo fuente, nombre del atlas, columnas, filas, celda, alinear filas)
GRID_JOBS = [
    ("combat_nuevo.png", "combat", 4, 4, 64, False),
    ("effects_explosions.png", "effects-explosions", 4, 4, 64, True),
    ("effects_energy.png", "effects-energy", 4, 4, 64, True),
    ("ui_icons.png", "ui-icons", 4, 4, 64, False),
    ("ui_powers_1.png", "ui-powers-1", 4, 4, 64, False),
    ("ui_powers_2.png", "ui-powers-2", 4, 4, 64, False),
    ("ui_buttons.png", "ui-buttons", 4, 4, 256, False),
    ("ui_cursor.png", "ui-cursor", 4, 4, 64, False),
]

# Marco nine-slice: una sola imagen, sin rejilla.
FRAME_JOB = ("ui_frame.png", "ui-frame", 512)


def make_frame_nine(frame: Image.Image, out_path: Path, cell: int = 32) -> Image.Image | None:
    """Deriva el nine-slice 3x3 (96x96) que usa el CSS border-image."""
    w, h = frame.size
    alpha = frame.getchannel("A")
    bbox = alpha.getbbox()
    if not bbox:
        return None
    fx0, fy0, fx1, fy1 = bbox

    def region_bbox(x0: int, y0: int, x1: int, y1: int):
        bb = alpha.crop((x0, y0, x1, y1)).getbbox()
        if not bb:
            return None
        return (x0 + bb[0], y0 + bb[1], x0 + bb[2], y0 + bb[3])

    cx0, cx1 = w // 2 - 60, w // 2 + 60
    cy0, cy1 = h // 2 - 60, h // 2 + 60
    top = region_bbox(cx0, 0, cx1, int(h * 0.28))
    bottom = region_bbox(cx0, int(h * 0.72), cx1, h)
    left = region_bbox(0, cy0, int(w * 0.28), cy1)
    right = region_bbox(int(w * 0.72), cy0, w, cy1)
    if not all((top, bottom, left, right)):
        return None

    corner = int(w * 0.1875)  # 96 px sobre el marco de 512

    def fit(im: Image.Image) -> Image.Image:
        return im.resize((cell, cell), Image.Resampling.LANCZOS)

    tl = fit(frame.crop((fx0, fy0, fx0 + corner, fy0 + corner)))
    tr = fit(frame.crop((fx1 - corner, fy0, fx1, fy0 + corner)))
    bl = fit(frame.crop((fx0, fy1 - corner, fx0 + corner, fy1)))
    br = fit(frame.crop((fx1 - corner, fy1 - corner, fx1, fy1)))
    te = fit(frame.crop(top))
    be = fit(frame.crop(bottom))
    le = fit(frame.crop(left))
    re = fit(frame.crop(right))

    atlas = Image.new("RGBA", (cell * 3, cell * 3), (0, 0, 0, 0))
    atlas.alpha_composite(tl, (0, 0))
    atlas.alpha_composite(te, (cell, 0))
    atlas.alpha_composite(tr, (cell * 2, 0))
    atlas.alpha_composite(le, (0, cell))
    atlas.alpha_composite(re, (cell * 2, cell))
    atlas.alpha_composite(bl, (0, cell * 2))
    atlas.alpha_composite(be, (cell, cell * 2))
    atlas.alpha_composite(br, (cell * 2, cell * 2))
    atlas.save(out_path, optimize=True)
    return atlas


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--source", type=Path, default=DEFAULT_SOURCE)
    parser.add_argument("--out", type=Path, default=DEFAULT_ATLASES)
    args = parser.parse_args()
    args.out.mkdir(parents=True, exist_ok=True)

    manifest: dict[str, object] = {"sets": {}}
    done = 0
    for source_name, atlas_name, cols, rows, size, align_rows in GRID_JOBS:
        source = args.source / source_name
        if not source.exists():
            print(f"[omitida] {source_name} (no existe)")
            continue
        frames = slice_sheet(source, cols, rows, size, margin=4, align_rows=align_rows)
        manifest["sets"][atlas_name] = pack(frames, cols, rows, size, atlas_name, args.out)
        print(f"[ok] {source_name} -> {atlas_name}.png ({cols * size}x{rows * size})")
        done += 1

    frame_source = args.source / FRAME_JOB[0]
    if frame_source.exists():
        frame = transparent_magenta(Image.open(frame_source).convert("RGBA"))
        frame = frame.resize((FRAME_JOB[2], FRAME_JOB[2]), Image.Resampling.NEAREST)
        frame.save(args.out / f"{FRAME_JOB[1]}.png", optimize=True)
        manifest["sets"][FRAME_JOB[1]] = {"file": f"assets/sprites/atlases/{FRAME_JOB[1]}.png",
                                          "columns": 1, "rows": 1,
                                          "frameSize": FRAME_JOB[2], "frames": 1}
        print(f"[ok] {FRAME_JOB[0]} -> {FRAME_JOB[1]}.png ({FRAME_JOB[2]}x{FRAME_JOB[2]})")
        nine = make_frame_nine(frame, args.out / "ui-frame-9.png")
        if nine:
            manifest["sets"]["ui-frame-9"] = {"file": "assets/sprites/atlases/ui-frame-9.png",
                                              "columns": 3, "rows": 3,
                                              "frameSize": 32, "frames": 1}
            print("[ok] ui_frame.png -> ui-frame-9.png (96x96)")
        done += 1
    else:
        print(f"[omitida] {FRAME_JOB[0]} (no existe)")

    if done:
        manifest_path = args.out / "manifest-combat-effects-ui.json"
        manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")
        print(f"Listo: {done} atlas en {args.out}")
    else:
        print("No se encontro ninguna hoja. Guarda los PNG en assets/sprites/source/.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
