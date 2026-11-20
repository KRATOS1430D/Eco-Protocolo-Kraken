#!/usr/bin/env python3
"""Genera las tres capas del parallax de la portada a partir de assets/portada.jpg.

Salidas (WebP con alpha cuando aplica):
  assets/portada-fondo.webp  cueva + Kraken sin la nave
  assets/portada-nave.webp   nave de perfil con fondo transparente
  assets/portada-polvo.webp  motas de polvo cercanas a camara

El proceso es determinista: OpenCV usa semilla fija y el polvo usa random.Random(7).
Requiere Pillow y OpenCV (opencv-python).
"""
from pathlib import Path
import random

import cv2
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / 'assets' / 'portada.jpg'
OUT_DIR = ROOT / 'assets'

cv2.setRNGSeed(7)

# Zona de la nave (incluye la estela) dentro de la imagen de 1672x941.
ROI = (615, 465, 905, 565)
PATCH = (620, 470, 905, 558)


def build_ship(img):
    """Recorta la nave con alpha real (no un rectangulo) usando GrabCut."""
    x0, y0, x1, y1 = ROI
    roi = img[y0:y1, x0:x1].copy()
    mask = np.zeros(roi.shape[:2], np.uint8)
    bgd = np.zeros((1, 65), np.float64)
    fgd = np.zeros((1, 65), np.float64)
    cv2.grabCut(roi, mask, (115, 5, 270, 90), bgd, fgd, 8, cv2.GC_INIT_WITH_RECT)
    alpha = np.where((mask == cv2.GC_FGD) | (mask == cv2.GC_PR_FGD), 255, 0).astype(np.uint8)
    count, labels, stats, _ = cv2.connectedComponentsWithStats((alpha > 0).astype(np.uint8), 8)
    if count > 1:
        biggest = 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
        alpha = np.where(labels == biggest, 255, 0).astype(np.uint8)
    alpha = cv2.GaussianBlur(alpha, (3, 3), 0)
    ys, xs = np.where(alpha > 8)
    pad = 2
    lx, rx = max(0, int(xs.min()) - pad), min(roi.shape[1], int(xs.max()) + pad + 1)
    ty, by = max(0, int(ys.min()) - pad), min(roi.shape[0], int(ys.max()) + pad + 1)
    rgba = cv2.cvtColor(roi[ty:by, lx:rx], cv2.COLOR_BGR2RGBA)
    rgba[:, :, 3] = alpha[ty:by, lx:rx]
    return Image.fromarray(rgba)


def build_background(img):
    """Reconstruye la zona de la nave con un parche espejo del area inferior."""
    x0, y0, x1, y1 = PATCH
    height = y1 - y0
    patch = img[y1:y1 + height, x0:x1][::-1].copy()
    feather = np.ones((height, x1 - x0), np.float32)
    edge = 12
    for i in range(edge):
        fade = i / edge
        feather[i, :] *= fade
        feather[-1 - i, :] *= fade
        feather[:, i] *= fade
        feather[:, -1 - i] *= fade
    alpha = feather[:, :, None]
    result = img.copy()
    result[y0:y1, x0:x1] = (patch * alpha + result[y0:y1, x0:x1] * (1 - alpha)).astype(np.uint8)
    return Image.fromarray(cv2.cvtColor(result, cv2.COLOR_BGR2RGB))


def build_dust(size):
    """Motas cian sobre fondo transparente, con semilla fija."""
    width, height = size
    rng = random.Random(7)
    layer = Image.new('RGBA', (width, height), (0, 0, 0, 0))
    pixels = layer.load()
    for _ in range(170):
        x = rng.randrange(width)
        y = rng.randrange(height)
        radius = rng.choice((1, 1, 1, 2, 2, 3))
        tone = rng.choice(((120, 216, 194), (150, 230, 214), (200, 232, 226)))
        opacity = rng.randint(45, 150)
        for dx in range(-radius, radius + 1):
            for dy in range(-radius, radius + 1):
                px, py = x + dx, y + dy
                if 0 <= px < width and 0 <= py < height:
                    fade = max(0, 1 - (dx * dx + dy * dy) / ((radius + 1) ** 2))
                    r, g, b, a = pixels[px, py]
                    add = int(opacity * fade)
                    pixels[px, py] = (
                        min(255, r + tone[0] * add // 255),
                        min(255, g + tone[1] * add // 255),
                        min(255, b + tone[2] * add // 255),
                        min(255, a + add),
                    )
    return layer


def main():
    if not SOURCE.exists():
        raise SystemExit('No se encontro ' + str(SOURCE))
    img = cv2.imread(str(SOURCE), cv2.IMREAD_COLOR)
    if img is None:
        raise SystemExit('No se pudo leer ' + str(SOURCE))

    ship = build_ship(img)
    ship.save(OUT_DIR / 'portada-nave.webp', 'WEBP', quality=92, method=6)

    bg = build_background(img)
    bg.save(OUT_DIR / 'portada-fondo.webp', 'WEBP', quality=88, method=6)

    dust = build_dust(bg.size)
    dust.save(OUT_DIR / 'portada-polvo.webp', 'WEBP', quality=90, method=6)

    print('nave:', ship.size)
    print('fondo:', bg.size)
    print('polvo:', dust.size)


if __name__ == '__main__':
    main()
