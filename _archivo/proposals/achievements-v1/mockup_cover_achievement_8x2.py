"""Review mockups for an enlarged fixed 8x2 achievement strip."""
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont


ROOT = Path(__file__).resolve().parents[4]
BASE = Image.open(ROOT / "assets" / "portada.jpg").convert("RGBA")
BADGES = Image.open(Path(__file__).with_name("insignias-logros-4x4-v2.png")).convert("RGBA")
OUT_DIR = Path(__file__).resolve().parent
PANEL = (8, 13, 26, 238)
EDGE = (48, 54, 74, 255)
COPPER = (209, 154, 98, 230)
MINT = (120, 216, 194, 255)
LOCKED = (120, 134, 154, 230)

CELL, GAP, PAD = 64, 8, 14
HEADER_H = 16
GRID_W, GRID_H = CELL*8 + GAP*7, CELL*2 + GAP
PANEL_W, PANEL_H = GRID_W + PAD*2, HEADER_H + 8 + GRID_H + PAD
X, Y = 20, 18


def font(size):
    for name in (r"C:\Windows\Fonts\consola.ttf", r"C:\Windows\Fonts\lucon.ttf"):
        try:
            return ImageFont.truetype(name, size)
        except OSError:
            pass
    return ImageFont.load_default()


def locked_silhouette(tile):
    alpha = tile.getchannel("A")
    result = Image.new("RGBA", tile.size, (*LOCKED[:3], 0))
    result.putalpha(alpha.point(lambda a: round(a * 0.82)))
    return result


def render(unlocked, path):
    out = BASE.copy()
    panel = Image.new("RGBA", (PANEL_W, PANEL_H), PANEL)
    d = ImageDraw.Draw(panel)
    d.rectangle((0, 0, PANEL_W-1, PANEL_H-1), outline=EDGE, width=2)
    d.line((2, 2, PANEL_W-3, 2), fill=COPPER, width=2)
    d.rectangle((7, 7, 11, 11), fill=MINT)
    d.text((18, 5), f"LOGROS {len(unlocked):02d}/16", font=font(11), fill=(232,226,210,255))

    for n in range(1, 17):
        col, row = (n-1) % 8, (n-1) // 8
        src_col, src_row = (n-1) % 4, (n-1) // 4
        icon = BADGES.crop((src_col*256,src_row*256,(src_col+1)*256,(src_row+1)*256)).resize((CELL,CELL),Image.Resampling.NEAREST)
        ix, iy = PAD + col*(CELL+GAP), HEADER_H + 8 + row*(CELL+GAP)
        active = n in unlocked
        d.rectangle((ix-2,iy-2,ix+CELL+1,iy+CELL+1),outline=(120,216,194,220) if active else EDGE,width=1)
        if not active:
            icon = locked_silhouette(icon)
        panel.alpha_composite(icon,(ix,iy))

    out.alpha_composite(panel,(X,Y))
    out.save(path,optimize=True)
    print(path)


def main():
    render(set(),OUT_DIR/"portada-maqueta-logros-8x2-00de16.png")
    render({1,6,13},OUT_DIR/"portada-maqueta-logros-8x2-muestra-03de16.png")
    render(set(range(1,17)),OUT_DIR/"portada-maqueta-logros-8x2-completa-16de16.png")


if __name__ == "__main__":
    main()




