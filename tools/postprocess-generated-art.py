#!/usr/bin/env python3
"""Postproceso de arte generado por IA para Eco - Protocolo Kraken.

- Quita un fondo plano (por defecto #FF00FF) con relleno desde los bordes.
- Reduce con vecino mas cercano al tamano de celda.
- Cuantiza los pixeles opacos a la paleta del juego.

Uso:
  python tools/postprocess-generated-art.py entrada.png salida.png --cell 32 32

La paleta por defecto es la del juego:
  #080d1a #111728 #171e30 #78d8c2 #d19a62 #c66c68 #a84e58 #e8e2d2
"""
from __future__ import annotations

import argparse
from collections import deque
from pathlib import Path

from PIL import Image

DEFAULT_PALETTE = [
    '#080d1a', '#111728', '#171e30', '#78d8c2',
    '#d19a62', '#c66c68', '#a84e58', '#e8e2d2',
]


def hex_to_rgb(value: str) -> tuple[int, int, int]:
    value = value.strip().lstrip('#')
    if len(value) != 6:
        raise ValueError(f'Color hex invalido: {value!r}')
    return tuple(int(value[i:i + 2], 16) for i in (0, 2, 4))


def close_to(pixel: tuple[int, int, int, int], key: tuple[int, int, int], tolerance: int) -> bool:
    return (
        abs(pixel[0] - key[0]) <= tolerance
        and abs(pixel[1] - key[1]) <= tolerance
        and abs(pixel[2] - key[2]) <= tolerance
    )


def remove_flat_background(img: Image.Image, key: tuple[int, int, int], tolerance: int) -> Image.Image:
    """Quita el color de fondo solo si esta conectado con el borde."""
    img = img.convert('RGBA')
    width, height = img.size
    pixels = img.load()
    visited = bytearray(width * height)
    queue: deque[tuple[int, int]] = deque()

    def push(x: int, y: int) -> None:
        if not (0 <= x < width and 0 <= y < height):
            return
        index = y * width + x
        if visited[index]:
            return
        if not close_to(pixels[x, y], key, tolerance):
            return
        visited[index] = 1
        queue.append((x, y))

    for x in range(width):
        push(x, 0)
        push(x, height - 1)
    for y in range(height):
        push(0, y)
        push(width - 1, y)

    while queue:
        x, y = queue.popleft()
        r, g, b, _ = pixels[x, y]
        pixels[x, y] = (r, g, b, 0)
        push(x + 1, y)
        push(x - 1, y)
        push(x, y + 1)
        push(x, y - 1)

    return img


def quantize(img: Image.Image, palette: list[tuple[int, int, int]]) -> Image.Image:
    img = img.convert('RGBA')
    pixels = img.load()
    width, height = img.size
    cache: dict[tuple[int, int, int], tuple[int, int, int]] = {}
    for y in range(height):
        for x in range(width):
            r, g, b, a = pixels[x, y]
            if a == 0:
                continue
            rgb = (r, g, b)
            nearest = cache.get(rgb)
            if nearest is None:
                nearest = min(palette, key=lambda p: (p[0] - r) ** 2 + (p[1] - g) ** 2 + (p[2] - b) ** 2)
                cache[rgb] = nearest
            pixels[x, y] = (nearest[0], nearest[1], nearest[2], a)
    return img


def main() -> int:
    parser = argparse.ArgumentParser(description='Postprocesa arte generado por IA para Eco - Protocolo Kraken.')
    parser.add_argument('input', type=Path)
    parser.add_argument('output', type=Path)
    parser.add_argument('--cell', nargs=2, type=int, metavar=('W', 'H'), required=True)
    parser.add_argument('--key', default='#FF00FF', help='Color de fondo plano (default #FF00FF)')
    parser.add_argument('--tolerance', type=int, default=30)
    parser.add_argument('--palette', nargs='+', default=DEFAULT_PALETTE)
    parser.add_argument('--keep-background', action='store_true', help='No quita ningun fondo; solo reduce y cuantiza.')
    args = parser.parse_args()

    img = Image.open(args.input)
    original_size = img.size
    if not args.keep_background:
        img = remove_flat_background(img, hex_to_rgb(args.key), args.tolerance)
    img = img.resize(tuple(args.cell), Image.Resampling.NEAREST)
    img = quantize(img, [hex_to_rgb(color) for color in args.palette])

    args.output.parent.mkdir(parents=True, exist_ok=True)
    img.save(args.output)
    colors = {img.getpixel((x, y)) for y in range(img.height) for x in range(img.width) if img.getpixel((x, y))[3] > 0}
    print(f'Entrada: {args.input} ({original_size[0]}x{original_size[1]})')
    print(f'Salida:  {args.output} ({img.width}x{img.height})')
    print(f'Colores opacos: {len(colors)}')
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
