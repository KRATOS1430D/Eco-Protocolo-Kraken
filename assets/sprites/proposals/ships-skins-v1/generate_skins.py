"""Build five cosmetic ship skins from the existing source sprites.

Only pixel colors and a few in-silhouette accent seams change. Source alpha,
canvas size, and every silhouette are preserved. The script is deterministic.
"""
from colorsys import rgb_to_hsv
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw


ROOT = Path(__file__).resolve().parents[4]
SOURCE = ROOT / "assets" / "sprites" / "source"
OUT = Path(__file__).resolve().parent
INK = "#080d1a"
MINT = "#78d8c2"
COPPER = "#d19a62"
CORAL = "#c66c68"

SKINS = [
    {
        "source": "nave-titan.png",
        "output": "titan_manto-de-contencion.png",
        "ramp": [(0, "#080d1a"), (35, "#111728"), (78, "#242f43"), (125, "#39485e"), (185, "#9ca9b4"), (245, "#e8e2d2"), (255, "#f4ecdc")],
        "warm": COPPER,
        "cool": MINT,
        "seams": [[(80, 35), (80, 59), (78, 68), (80, 83)], [(18, 106), (31, 110), (42, 108)], [(118, 108), (129, 110), (142, 106)]],
        "seam_color": COPPER,
        "nodes": [(80, 35, MINT), (80, 84, COPPER)],
    },
    {
        "source": "nave-vega.png",
        "output": "vega_casco-sin-fisuras.png",
        "ramp": [(0, "#080d1a"), (35, "#202b3f"), (78, "#485667"), (125, "#8997a4"), (185, "#c6c9c4"), (245, "#e8e2d2"), (255, "#f7f0df")],
        "warm": COPPER,
        "cool": MINT,
        "seams": [[(54, 98), (65, 105), (80, 107), (95, 105), (106, 98)]],
        "seam_color": COPPER,
        "nodes": [(80, 107, MINT)],
    },
    {
        "source": "nave-quasar.png",
        "output": "quasar_traza-de-eco.png",
        "ramp": [(0, "#080d1a"), (35, "#111728"), (78, "#242f43"), (125, "#39485e"), (185, "#78869a"), (245, "#c4cdc8"), (255, "#e8e2d2")],
        "warm": COPPER,
        "cool": MINT,
        "seams": [[(80, 23), (80, 42), (78, 51), (80, 67), (80, 86), (82, 96), (80, 117), (80, 137)]],
        "seam_color": MINT,
        "nodes": [(80, 51, COPPER), (80, 97, MINT), (80, 137, MINT)],
    },
    {
        "source": "nave-specter.png",
        "output": "specter_silencio-de-eco.png",
        "ramp": [(0, "#080d1a"), (35, "#111728"), (78, "#222d41"), (125, "#344257"), (185, "#526176"), (245, "#78869a"), (255, "#9ca9b4")],
        "warm": CORAL,
        "cool": "#526176",
        "seams": [[(80, 20), (80, 45), (79, 70), (80, 95), (80, 121), (80, 143)]],
        "seam_color": "#9ca9b4",
        "nodes": [(80, 75, CORAL)],
    },
    {
        "source": "nave-aurora.png",
        "output": "aurora_nervio-de-cierre.png",
        "ramp": [(0, "#080d1a"), (35, "#111728"), (78, "#263449"), (125, "#536176"), (185, "#aab9b6"), (245, "#e8e2d2"), (255, "#f5efdf")],
        "warm": COPPER,
        "cool": MINT,
        "seams": [
            [(18, 80), (39, 80), (57, 76), (69, 80), (80, 80), (91, 80), (103, 76), (121, 80), (142, 80)],
            [(80, 80), (77, 68), (80, 57)],
            [(80, 80), (83, 92), (80, 104)],
        ],
        "seam_color": MINT,
        "nodes": [(80, 80, COPPER), (80, 57, MINT), (80, 104, MINT)],
    },
]


def parse(hex_color):
    return tuple(int(hex_color[i:i + 2], 16) for i in (1, 3, 5))


def hex_color(rgb):
    return "#%02x%02x%02x" % rgb


def ramp_color(value, ramp):
    if value <= ramp[0][0]:
        return parse(ramp[0][1])
    if value >= ramp[-1][0]:
        return parse(ramp[-1][1])
    for (lo, c0), (hi, c1) in zip(ramp, ramp[1:]):
        if lo <= value <= hi:
            t = (value - lo) / (hi - lo)
            a, b = parse(c0), parse(c1)
            return tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(3))


def tint(src, cfg):
    im = src.convert("RGBA")
    pix = im.load()
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, a = pix[x, y]
            if a == 0:
                continue
            lum = round(0.2126 * r + 0.7152 * g + 0.0722 * b)
            if lum < 22:
                pix[x, y] = (*parse(INK), a)
                continue
            h, sat, _ = rgb_to_hsv(r / 255, g / 255, b / 255)
            color = ramp_color(lum, cfg["ramp"])
            warm_hue = h < 0.13 or h > 0.96
            cyan_hue = 0.39 <= h <= 0.55
            # Keep warm/cyan source signals only as restrained bright accents.
            if sat > 0.46 and lum > 178 and warm_hue:
                color = parse(cfg["warm"])
            elif sat > 0.40 and lum > 204 and cyan_hue:
                color = parse(cfg["cool"])
            pix[x, y] = (*color, a)
    return im


def add_inset_details(im, cfg):
    # Draw details only on already opaque source pixels; the silhouette cannot grow.
    src_alpha = im.getchannel("A")
    layer = Image.new("RGBA", im.size, (0, 0, 0, 0))
    draw = ImageDraw.Draw(layer)
    for pts in cfg["seams"]:
        draw.line(pts, fill=cfg["seam_color"], width=2, joint="curve")
    for x, y, color in cfg["nodes"]:
        draw.rectangle((x - 1, y - 1, x + 1, y + 1), fill=color)
    # Mask every new mark to the original opaque shape.
    alpha = layer.getchannel("A")
    alpha = Image.eval(alpha, lambda value: 0 if value == 0 else 255)
    alpha = ImageChops.multiply(alpha, src_alpha)
    layer.putalpha(alpha)
    result = Image.alpha_composite(im, layer)
    result.putalpha(src_alpha)
    return result


atlas = Image.new("RGBA", (160 * len(SKINS), 160), (0, 0, 0, 0))
for idx, cfg in enumerate(SKINS):
    original = Image.open(SOURCE / cfg["source"]).convert("RGBA")
    if original.size != (160, 160):
        raise ValueError(f"Unexpected source size for {cfg['source']}: {original.size}")
    if cfg["source"] == "nave-specter.png":
        # Specter is a 36 px-wide craft; center accent coordinates to its silhouette.
        cfg["seams"] = [[(80, 20), (80, 45), (79, 70), (80, 95), (80, 121), (80, 143)]]
    skin = add_inset_details(tint(original, cfg), cfg)
    skin.save(OUT / cfg["output"], optimize=True)
    atlas.alpha_composite(skin, (idx * 160, 0))

atlas.save(OUT / "skins-naves-5x1.png", optimize=True)
print(OUT / "skins-naves-5x1.png")
