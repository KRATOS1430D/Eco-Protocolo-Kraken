#!/usr/bin/env python3
"""Convierte una imagen en textura repetible y comprueba sus bordes.

- Reduce al tamano pedido.
- Desplaza la imagen la mitad de ancho y alto.
- Mezcla una banda estrecha en la junta central con una version desenfocada.
- Compara los bordes opuestos y reporta la diferencia maxima/media.

Uso:
  python tools/make-seamless-texture.py entrada.png salida.png --size 256 256
"""
from __future__ import annotations

import argparse
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageFilter


def edge_difference(img: Image.Image) -> tuple[float, float, float]:
    """Diferencia en el borde opuesto y referencia entre filas/columnas vecinas."""
    img = img.convert('RGBA')
    width, height = img.size
    px = img.load()

    def diff(a, b) -> float:
        return sum(abs(a[i] - b[i]) for i in range(4)) / 4

    boundary_v = sum(diff(px[x, 0], px[x, height - 1]) for x in range(width)) / width
    boundary_h = sum(diff(px[0, y], px[width - 1, y]) for y in range(height)) / height
    ref_v = sum(diff(px[x, y], px[x, y - 1]) for y in range(1, height) for x in range(width)) / (width * (height - 1))
    ref_h = sum(diff(px[x, y], px[x - 1, y]) for x in range(1, width) for y in range(height)) / (height * (width - 1))
    boundary = (boundary_v + boundary_h) / 2
    reference = (ref_v + ref_h) / 2
    return boundary, reference, max(boundary_v, boundary_h)


def main() -> int:
    parser = argparse.ArgumentParser(description='Textura repetible sin costuras visibles.')
    parser.add_argument('input', type=Path)
    parser.add_argument('output', type=Path)
    parser.add_argument('--size', nargs=2, type=int, default=(256, 256), metavar=('W', 'H'))
    parser.add_argument('--band', type=int, default=16, help='Ancho de la banda de mezcla en px')
    args = parser.parse_args()

    img = Image.open(args.input).convert('RGBA').resize(tuple(args.size), Image.Resampling.NEAREST)
    width, height = img.size
    rolled = ImageChops.offset(img, width // 2, height // 2)

    mask = Image.new('L', (width, height), 0)
    draw = ImageDraw.Draw(mask)
    band = max(1, min(args.band, width // 4, height // 4))
    draw.rectangle([width // 2 - band, 0, width // 2 + band, height], fill=255)
    draw.rectangle([0, height // 2 - band, width, height // 2 + band], fill=255)
    mask = mask.filter(ImageFilter.GaussianBlur(radius=band / 2))

    blurred = rolled.filter(ImageFilter.GaussianBlur(radius=band / 2))
    out = Image.composite(blurred, rolled, mask)

    boundary, reference, worst = edge_difference(out)
    verdict = 'continuo' if boundary <= max(1.0, reference * 2) else 'revisar: el borde difiere del interior'
    args.output.parent.mkdir(parents=True, exist_ok=True)
    out.save(args.output)
    print(f'Salida: {args.output} ({width}x{height})')
    print(f'Borde opuesto: media {boundary:.2f} (peor eje {worst:.2f})')
    print(f'Referencia interior: media {reference:.2f}')
    print(f'Veredicto: {verdict}')
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
