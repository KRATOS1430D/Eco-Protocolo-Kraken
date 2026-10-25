"""Build Protocolo Maximo boss-sheet proposals from the active 4x4 atlases."""
from colorsys import rgb_to_hsv
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw


ROOT = Path(__file__).resolve().parents[4]
SOURCE = ROOT / "assets" / "sprites" / "atlases"
OUT = Path(__file__).resolve().parent
INK = "#080d1a"
DEEP = "#171e30"
EDGE = "#30364a"
BONE = "#e8e2d2"
MINT = "#78d8c2"
COPPER = "#d19a62"
CORAL = "#c66c68"
BLUE = "#78869a"
PALE = "#9ca9b4"

BOSSES = [
    ("carronero", -0.78, COPPER),
    ("cancerbero", 0.44, CORAL),
    ("colmena", -0.18, MINT),
    ("espiral", 1.02, COPPER),
    ("forja", -1.12, CORAL),
    ("geminis", 0.12, COPPER),
    ("leviatan", -0.52, MINT),
    ("oraculo", 0.91, MINT),
    ("taladro", -0.32, COPPER),
    ("vigia", 0.63, CORAL),
]


def parse(hex_color):
    return tuple(int(hex_color[i:i + 2], 16) for i in (1, 3, 5))


def shade(base, lum):
    rgb = parse(base)
    factor = max(0.30, min(1.15, 0.35 + lum / 230))
    return tuple(max(0, min(255, round(c * factor))) for c in rgb)


def grade_pixel(rgb):
    r, g, b = rgb
    lum = round(0.2126 * r + 0.7152 * g + 0.0722 * b)
    if lum < 24:
        return parse(INK)
    h, sat, _ = rgb_to_hsv(r / 255, g / 255, b / 255)
    value = min(255, round(lum * 1.12 + 6))
    if sat < 0.20:
        if value < 68:
            return shade(DEEP, value)
        if value < 125:
            return shade(BLUE, value)
        if value < 205:
            return shade(BONE, value)
        return parse(BONE)
    if h < 0.035 or h > 0.965:
        return shade(CORAL, value)
    if h < 0.16:
        return shade(COPPER, value)
    if 0.37 <= h <= 0.56:
        return shade(MINT, value)
    if 0.56 < h <= 0.83:
        if value < 95:
            return shade(DEEP, value)
        if value < 165:
            return shade(EDGE, value)
        return shade(BLUE, value)
    return shade(CORAL, value)


def recolor(image):
    out = image.convert("RGBA")
    pixels = out.load()
    for y in range(out.height):
        for x in range(out.width):
            r, g, b, a = pixels[x, y]
            if a:
                pixels[x, y] = (*grade_pixel((r, g, b)), a)
    return out


def fracture_points(cx, cy, rx, ry, angle, offset=0):
    points = [(-0.54, -0.64), (-0.19, -0.32), (0.02, -0.06), (0.24, 0.17), (0.53, 0.53)]
    result = []
    ca, sa = __import__("math").cos(angle), __import__("math").sin(angle)
    for px, py in points:
        px += offset * 0.1
        x = px * rx * ca - py * ry * sa + cx
        y = px * rx * sa + py * ry * ca + cy
        result.append((round(x), round(y)))
    return result


def add_max_marks(frame, source_frame, angle, accent, state_row):
    if state_row == 0:
        return frame
    w, h = frame.size
    alpha_source = source_frame.getchannel("A")
    bbox = alpha_source.getbbox()
    if not bbox:
        return frame
    left, top, right, bottom = bbox
    cx, cy = (left + right) * 0.5, (top + bottom) * 0.5
    rx, ry = max(18, (right - left) * 0.28), max(18, (bottom - top) * 0.29)
    layer = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    if state_row == 1:  # Max protocol warning: distinct paired clamps around the core.
        for sign in (-1, 1):
            x = round(cx + sign * rx * 0.56)
            d.line([(x, round(cy-ry*0.18)), (x, round(cy)), (round(cx+sign*rx*0.28), round(cy+ry*0.14))], fill=accent, width=4, joint="curve")
            d.rectangle((x-3, round(cy-ry*0.18)-3, x+3, round(cy-ry*0.18)+3), fill=MINT)
    else:
        pts = fracture_points(cx, cy, rx, ry, angle, offset=state_row)
        d.line(pts, fill=INK, width=8, joint="curve")
        d.line(pts, fill=accent, width=4 if state_row == 2 else 6, joint="curve")
        d.line(pts[1:4], fill=BONE, width=1, joint="curve")
        if state_row == 3:  # collapse: broken side branches and detached plate chips.
            p = pts[2]
            d.line([p, (p[0] + round(rx*0.34), p[1] - round(ry*0.22)), (p[0] + round(rx*0.53), p[1] - round(ry*0.3))], fill=INK, width=7, joint="curve")
            d.line([p, (p[0] + round(rx*0.34), p[1] - round(ry*0.22)), (p[0] + round(rx*0.53), p[1] - round(ry*0.3))], fill=accent, width=3, joint="curve")
            d.polygon([(right-18, top+16), (right-8, top+13), (right-11, top+26)], fill=COPPER)
            d.polygon([(left+9, bottom-25), (left+19, bottom-18), (left+8, bottom-12)], fill=CORAL)
    mask = Image.eval(layer.getchannel("A"), lambda a: 0 if a == 0 else 255)
    if state_row >= 2:
        # Restrict cracks to the original light shell plates; never slash across
        # the organic core or empty space between separated boss parts.
        plate_mask = Image.new("L", source_frame.size, 0)
        src = source_frame.convert("RGB").load()
        dst = plate_mask.load()
        for y in range(h):
            for x in range(w):
                r, g, b = src[x, y]
                lum = 0.2126*r + 0.7152*g + 0.0722*b
                _h, sat, _v = rgb_to_hsv(r/255, g/255, b/255)
                if lum >= 122 and sat <= 0.58:
                    dst[x, y] = 255
        mask = ImageChops.multiply(mask, plate_mask)
    else:
        mask = ImageChops.multiply(mask, alpha_source)
    layer.putalpha(mask)
    result = Image.alpha_composite(frame, layer)
    result.putalpha(alpha_source)
    return result


def build_boss(name, angle, accent):
    source = Image.open(SOURCE / f"boss-{name}.png").convert("RGBA")
    if source.size != (640, 640):
        raise ValueError(f"Unexpected 4x4 sheet size for {name}: {source.size}")
    out = Image.new("RGBA", source.size, (0, 0, 0, 0))
    for row in range(4):
        for col in range(4):
            box = (col*160, row*160, (col+1)*160, (row+1)*160)
            original = source.crop(box)
            alpha = original.getchannel("A")
            frame = recolor(original)
            frame = add_max_marks(frame, original, angle + col*0.08, accent, row)
            frame.putalpha(alpha)
            out.alpha_composite(frame, (col*160, row*160))
    dest = OUT / f"boss-{name}-max-v1-sheet.png"
    out.save(dest, optimize=True)
    return out


contact = Image.new("RGBA", (800, 320), (8, 13, 26, 255))
for i, (name, angle, accent) in enumerate(BOSSES):
    atlas = build_boss(name, angle, accent)
    # Show the damage row's first frame as a comparison board for quick review.
    thumb = atlas.crop((0, 320, 160, 480)).resize((160, 160), Image.Resampling.NEAREST)
    contact.alpha_composite(thumb, ((i % 5) * 160, (i // 5) * 160))
contact.convert("RGB").save(OUT / "bosses-max-v1-contact.png", optimize=True)
print(OUT / "bosses-max-v1-contact.png")
