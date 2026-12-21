"""Utilidades compartidas para normalizar hojas de sprites 4x4 generadas.

Las hojas llegan a 1024x1024 con fondo negro puro. Se quita el fondo por
relleno desde los bordes (nunca un negro interno), se recorta con una caja
comun por hoja para que la criatura no salte entre frames y se empaqueta el
atlas 4x4 final.

Lo usan tools/process-boss-redesigns-2026-12.py y
tools/process-guardian-redesigns-2026-12.py.
"""
from __future__ import annotations

from collections import deque
from pathlib import Path

from PIL import Image

KEY_BRIGHTNESS = 22


def key_black(image: Image.Image) -> Image.Image:
    """Hace transparente el fondo negro conectado al borde de la hoja."""
    rgba = image.convert("RGBA")
    w, h = rgba.size
    px = rgba.load()
    background = bytearray(w * h)
    queue: deque[tuple[int, int]] = deque()

    def backgroundish(x: int, y: int) -> bool:
        r, g, b, _ = px[x, y]
        return max(r, g, b) <= KEY_BRIGHTNESS

    def seed(x: int, y: int) -> None:
        if not background[y * w + x] and backgroundish(x, y):
            background[y * w + x] = 1
            queue.append((x, y))

    for x in range(w):
        seed(x, 0)
        seed(x, h - 1)
    for y in range(h):
        seed(0, y)
        seed(w - 1, y)
    while queue:
        x, y = queue.popleft()
        for nx, ny in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)):
            if 0 <= nx < w and 0 <= ny < h:
                seed(nx, ny)
    for index in range(w * h):
        if background[index]:
            x, y = index % w, index // w
            px[x, y] = (0, 0, 0, 0)
    return rgba


def union_box(cells: list[Image.Image], pad: int = 8) -> tuple[int, int, int, int]:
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
        return (0, 0, cells[0].width, cells[0].height)
    w, h = cells[0].size
    return (max(0, x0 - pad), max(0, y0 - pad), min(w, x1 + pad), min(h, y1 + pad))


def build_atlas(source: Image.Image, cell: int) -> tuple[Image.Image, tuple[int, int, int, int]]:
    """Hoja 4x4 ya con fondo limpio -> atlas 4x4 de `cell` px por cuadro."""
    cell_w, cell_h = source.width // 4, source.height // 4
    cells: list[Image.Image] = []
    for row in range(4):
        for col in range(4):
            cells.append(source.crop((col * cell_w, row * cell_h, (col + 1) * cell_w, (row + 1) * cell_h)))
    box = union_box(cells)
    atlas = Image.new("RGBA", (4 * cell, 4 * cell), (0, 0, 0, 0))
    for index, frame_cell in enumerate(cells):
        frame = frame_cell.crop(box).resize((cell, cell), Image.Resampling.LANCZOS)
        atlas.alpha_composite(frame, ((index % 4) * cell, (index // 4) * cell))
    return atlas, box


def row_coverage(atlas: Image.Image, cell: int) -> list[list[int]]:
    alpha = atlas.getchannel("A")
    rows = []
    for row in range(4):
        coverage = []
        for col in range(4):
            hist = alpha.crop((col * cell, row * cell, (col + 1) * cell, (row + 1) * cell)).histogram()
            coverage.append(round(sum(hist[8:]) / (cell * cell) * 100))
        rows.append(coverage)
    return rows


def save_atlas(atlas: Image.Image, destination: Path) -> None:
    destination.parent.mkdir(parents=True, exist_ok=True)
    atlas.save(destination, optimize=True)
    atlas.save(destination.with_suffix(".webp"), "WEBP", quality=90, method=6)


def archive(source: Path, archive_root: Path, block: str) -> None:
    import shutil
    target = archive_root / block
    target.mkdir(parents=True, exist_ok=True)
    shutil.copy2(source, target / source.name)
