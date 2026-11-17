"""Compose a desktop concept for a fixed corner tray of 16 achievements."""
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont


ROOT = Path(__file__).resolve().parents[4]
BASE = Image.open(ROOT / "assets" / "portada.jpg").convert("RGBA")
BADGES = Image.open(Path(__file__).with_name("insignias-logros-4x4-v2.png")).convert("RGBA")
OUT = Path(__file__).with_name("portada-maqueta-logros-esquina.png")

INK = (8, 13, 26)
PANEL = (8, 13, 26, 235)
EDGE = (48, 54, 74, 255)
COPPER = (209, 154, 98, 220)
MINT = (120, 216, 194, 255)
LOCKED = (120, 134, 154, 230)

CELL = 32
GAP = 4
PAD = 10
HEADER_H = 15
GRID = CELL * 4 + GAP * 3
PANEL_W = GRID + PAD * 2
PANEL_H = HEADER_H + 8 + GRID + PAD
X, Y = 20, 18


def load_font(size):
    for path in (r"C:\Windows\Fonts\consola.ttf", r"C:\Windows\Fonts\lucon.ttf"):
        try:
            return ImageFont.truetype(path, size)
        except OSError:
            pass
    return ImageFont.load_default()


def make_locked(tile):
    alpha = tile.getchannel("A")
    silhouette = Image.new("RGBA", tile.size, (*LOCKED[:3], 0))
    silhouette.putalpha(alpha.point(lambda a: round(a * 0.78)))
    return silhouette


def render(unlocked, output):
    out = BASE.copy()
    panel = Image.new("RGBA", (PANEL_W, PANEL_H), PANEL)
    d = ImageDraw.Draw(panel)
    d.rectangle((0, 0, PANEL_W-1, PANEL_H-1), outline=EDGE, width=2)
    d.line((2, 2, PANEL_W-3, 2), fill=COPPER, width=2)
    d.rectangle((6, 7, 10, 11), fill=MINT)
    d.text((16, 5), f"LOGROS {len(unlocked):02d}/16", font=load_font(10), fill=(232, 226, 210, 255))

    for n in range(1, 17):
        col, row = (n - 1) % 4, (n - 1) // 4
        crop = BADGES.crop((col*256, row*256, (col+1)*256, (row+1)*256))
        icon = crop.resize((CELL, CELL), Image.Resampling.NEAREST)
        ix, iy = PAD + col*(CELL+GAP), HEADER_H + 8 + row*(CELL+GAP)
        active = n in unlocked
        if active:
            d.rectangle((ix-2, iy-2, ix+CELL+1, iy+CELL+1), outline=(120,216,194,190), width=1)
        else:
            d.rectangle((ix-2, iy-2, ix+CELL+1, iy+CELL+1), outline=(48,54,74,210), width=1)
            icon = make_locked(icon)
        panel.alpha_composite(icon, (ix, iy))

    out.alpha_composite(panel, (X, Y))
    out.save(output, optimize=True)
    print(output)


def main():
    render(set(), Path(__file__).with_name("portada-maqueta-logros-esquina.png"))
    render({1, 6, 13}, Path(__file__).with_name("portada-maqueta-logros-esquina-muestra-3de16.png"))


if __name__ == "__main__":
    main()
