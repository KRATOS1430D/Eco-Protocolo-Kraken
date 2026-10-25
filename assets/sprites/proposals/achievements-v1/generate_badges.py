"""Generate the first local pixel-art proposal for the 16 achievement badges.

The art is authored on a 64 px logical grid per badge and enlarged with nearest
neighbor filtering. No network service or paid image-generation credits used.
"""
from pathlib import Path

from PIL import Image, ImageDraw


OUT = Path(__file__).with_name("insignias-logros-4x4.png")
INK = "#080d1a"
DEEP = "#171e30"
EDGE = "#30364a"
BONE = "#e8e2d2"
MINT = "#78d8c2"
COPPER = "#d19a62"
CORAL = "#c66c68"
BLUE = "#78869a"
PALE = "#9ca9b4"


def poly(d, points, fill, outline=INK, width=2):
    d.polygon(points, fill=fill, outline=outline)
    if width > 1:
        d.line(points + [points[0]], fill=outline, width=width, joint="curve")


def rect(d, box, fill, outline=INK, width=1):
    d.rectangle(box, fill=fill, outline=outline, width=width)


def line(d, points, fill, width=2):
    d.line(points, fill=fill, width=width, joint="curve")
    r = max(1, width // 2)
    for x, y in (points[0], points[-1]):
        d.rectangle((x-r, y-r, x+r, y+r), fill=fill)


def shield(d, inner=COPPER):
    poly(d, [(23, 4), (41, 4), (56, 15), (53, 40), (32, 59), (11, 40), (8, 15)], COPPER)
    poly(d, [(24, 9), (40, 9), (51, 17), (48, 37), (32, 53), (16, 37), (13, 17)], DEEP, EDGE)
    poly(d, [(25, 13), (39, 13), (46, 19), (44, 34), (32, 45), (20, 34), (18, 19)], inner, INK)
    rect(d, (14, 17, 16, 19), BONE)
    rect(d, (48, 17, 50, 19), BONE)


def draw_badge(index):
    im = Image.new("RGBA", (64, 64), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)

    if index == 1:  # singularity seal
        shield(d, BLUE)
        d.ellipse((22, 17, 42, 37), fill=INK, outline=BONE, width=2)
        d.ellipse((26, 21, 38, 33), fill=DEEP, outline=COPPER, width=2)
        d.rectangle((30, 25, 34, 29), fill=MINT)
        rect(d, (31, 20, 33, 21), BONE)
        rect(d, (31, 33, 33, 34), BONE)
        rect(d, (21, 26, 23, 28), BONE)
        rect(d, (41, 26, 43, 28), BONE)

    elif index == 2:  # three pressure routes converge
        shield(d, BLUE)
        for x in (21, 32, 43):
            poly(d, [(x-4, 15), (x+4, 15), (x+4, 21), (x+2, 23), (x-2, 23), (x-4, 21)], BONE)
        line(d, [(21, 24), (21, 30), (32, 38)], MINT, 2)
        line(d, [(32, 24), (32, 38)], COPPER, 2)
        line(d, [(43, 24), (43, 30), (32, 38)], CORAL, 2)
        d.ellipse((27, 33, 37, 43), fill=BONE, outline=INK, width=2)
        rect(d, (30, 36, 34, 40), MINT)

    elif index == 3:  # reprint seal with fracture
        poly(d, [(20, 6), (44, 6), (53, 17), (50, 39), (32, 57), (14, 39), (11, 17)], BONE)
        poly(d, [(23, 12), (41, 12), (47, 19), (44, 36), (32, 48), (20, 36), (17, 19)], DEEP, EDGE)
        d.ellipse((23, 18, 41, 36), fill=BLUE, outline=COPPER, width=2)
        poly(d, [(33, 13), (29, 23), (35, 27), (28, 38), (32, 40), (26, 47), (37, 35), (32, 29), (37, 20)], CORAL, INK)
        rect(d, (17, 19, 20, 21), MINT)
        rect(d, (44, 34, 47, 36), MINT)

    elif index == 4:  # intact mantle around a ship
        poly(d, [(32, 4), (48, 10), (55, 25), (49, 43), (32, 58), (15, 43), (9, 25), (16, 10)], BLUE)
        poly(d, [(32, 10), (44, 15), (50, 26), (45, 39), (32, 51), (19, 39), (14, 26), (20, 15)], DEEP, BONE)
        poly(d, [(32, 17), (39, 29), (36, 37), (32, 40), (28, 37), (25, 29)], BONE, INK)
        rect(d, (30, 25, 34, 31), MINT)
        for x, y in ((18, 24), (44, 24), (24, 41), (40, 41)):
            rect(d, (x, y, x+3, y+3), COPPER)

    elif index == 5:  # exposed anatomy, weak point fractured
        poly(d, [(32, 5), (42, 10), (47, 19), (44, 29), (51, 36), (46, 47), (36, 53), (31, 59), (27, 52), (17, 48), (12, 38), (18, 29), (16, 19), (23, 10)], CORAL)
        poly(d, [(32, 13), (38, 17), (40, 24), (36, 29), (42, 36), (39, 43), (32, 49), (25, 43), (22, 36), (28, 29), (24, 23), (26, 17)], DEEP, INK)
        d.ellipse((27, 25, 37, 35), fill=COPPER, outline=BONE, width=2)
        rect(d, (30, 28, 34, 32), MINT)
        poly(d, [(40, 19), (36, 27), (40, 31), (34, 38), (39, 39), (32, 47), (35, 36), (31, 32), (36, 26)], BONE, INK)

    elif index == 6:  # continuous echo chain
        d.ellipse((10, 10, 54, 54), outline=EDGE, width=6)
        for box, color in [((27, 6, 37, 17), MINT), ((45, 17, 56, 28), CORAL), ((43, 39, 54, 50), COPPER), ((22, 46, 33, 57), MINT), ((7, 28, 18, 39), CORAL)]:
            d.ellipse(box, fill=color, outline=INK, width=2)
        line(d, [(17, 19), (24, 15), (28, 19)], BONE, 2)
        line(d, [(37, 15), (43, 20)], BONE, 2)

    elif index == 7:  # empty graft socket, removed tendrils
        poly(d, [(20, 7), (44, 7), (54, 18), (51, 42), (32, 57), (13, 42), (10, 18)], BLUE)
        d.ellipse((20, 17, 44, 41), fill=CORAL, outline=INK, width=2)
        d.ellipse((25, 22, 39, 36), fill=INK, outline=COPPER, width=2)
        d.ellipse((29, 26, 35, 32), fill=DEEP)
        for x, y, dx, dy in [(18, 24, -6, -7), (46, 24, 6, -7), (18, 36, -7, 7), (46, 36, 7, 7)]:
            line(d, [(x, y), (x+dx, y+dy)], CORAL, 3)
            rect(d, (x+dx-2, y+dy-2, x+dx+2, y+dy+2), BONE)

    elif index == 8:  # terminal protocol crest
        poly(d, [(32, 4), (48, 10), (56, 24), (51, 43), (32, 59), (13, 43), (8, 24), (16, 10)], INK, BONE)
        poly(d, [(32, 11), (43, 16), (49, 26), (44, 39), (32, 50), (20, 39), (15, 26), (21, 16)], EDGE, COPPER)
        poly(d, [(32, 16), (39, 22), (43, 31), (37, 39), (32, 43), (27, 39), (21, 31), (25, 22)], CORAL)
        rect(d, (29, 25, 35, 31), BONE)
        rect(d, (30, 27, 34, 29), MINT)
        for x in (17, 45):
            rect(d, (x, 25, x+2, 34), COPPER)

    elif index == 9:  # singularity under pressure
        shield(d, BLUE)
        d.ellipse((23, 23, 41, 41), fill=INK, outline=BONE, width=2)
        d.ellipse((28, 28, 36, 36), fill=DEEP, outline=MINT, width=2)
        rect(d, (30, 30, 34, 34), BONE)
        for x in (21, 32, 43):
            poly(d, [(x-3, 9), (x+3, 9), (x+2, 15), (x, 18), (x-2, 15)], CORAL if x == 32 else COPPER)
            line(d, [(x, 19), (32, 24)], CORAL if x == 32 else COPPER, 2)

    elif index == 10:  # cero anatomy
        poly(d, [(32, 4), (42, 10), (47, 18), (44, 29), (52, 37), (46, 48), (36, 53), (32, 60), (28, 53), (18, 48), (12, 37), (20, 29), (17, 18), (23, 10)], CORAL)
        d.ellipse((22, 19, 42, 39), fill=DEEP, outline=BONE, width=2)
        d.ellipse((27, 24, 37, 34), fill=INK, outline=COPPER, width=2)
        rect(d, (30, 27, 34, 31), MINT)
        poly(d, [(48, 9), (53, 15), (49, 20), (46, 15)], BONE, INK)

    elif index == 11:  # flawless chain with shield
        d.ellipse((11, 16, 51, 56), outline=EDGE, width=5)
        for box, color in [((26, 7, 37, 18), MINT), ((46, 25, 57, 36), CORAL), ((25, 46, 36, 57), COPPER), ((7, 26, 18, 37), MINT)]:
            d.ellipse(box, fill=color, outline=INK, width=2)
        poly(d, [(32, 16), (41, 20), (40, 31), (32, 40), (24, 31), (23, 20)], BONE)
        poly(d, [(32, 21), (37, 23), (36, 30), (32, 34), (28, 30), (27, 23)], DEEP, EDGE)
        line(d, [(29, 27), (31, 29), (35, 25)], MINT, 2)

    elif index == 12:  # clean purge
        d.ellipse((10, 15, 44, 50), fill=CORAL, outline=INK, width=2)
        for x, y in ((16, 19), (35, 22), (15, 39), (37, 40)):
            rect(d, (x, y, x+5, y+5), COPPER)
        poly(d, [(45, 8), (51, 8), (47, 26), (54, 26), (35, 54), (39, 34), (32, 34)], MINT, BONE)
        rect(d, (25, 30, 33, 32), BONE)
        rect(d, (18, 28, 23, 30), DEEP)

    elif index == 13:  # maximum protocol, intact ivory shield
        poly(d, [(22, 4), (42, 4), (57, 17), (53, 41), (32, 59), (11, 41), (7, 17)], BONE)
        poly(d, [(25, 10), (39, 10), (50, 18), (47, 38), (32, 51), (17, 38), (14, 18)], DEEP, COPPER)
        poly(d, [(32, 16), (41, 21), (40, 34), (32, 43), (24, 34), (23, 21)], BONE, INK)
        line(d, [(28, 29), (31, 32), (37, 25)], MINT, 3)
        rect(d, (30, 17, 34, 19), COPPER)

    elif index == 14:  # closing pressure nerves
        d.ellipse((24, 23, 40, 39), fill=COPPER, outline=BONE, width=2)
        d.ellipse((29, 28, 35, 34), fill=DEEP, outline=INK, width=2)
        for pts in [
            [(9, 12), (18, 16), (23, 23), (25, 27)],
            [(55, 12), (46, 16), (41, 23), (39, 27)],
            [(9, 51), (18, 46), (23, 39), (25, 35)],
            [(55, 51), (46, 46), (41, 39), (39, 35)],
        ]:
            line(d, pts, MINT, 2)
        for x, y in ((8, 10), (53, 10), (8, 49), (53, 49)):
            rect(d, (x, y, x+4, y+4), CORAL)

    elif index == 15:  # fractured maximum organ
        poly(d, [(32, 5), (43, 11), (48, 21), (43, 30), (50, 38), (43, 49), (34, 54), (30, 59), (26, 52), (16, 48), (12, 38), (20, 29), (16, 20), (22, 11)], CORAL)
        poly(d, [(32, 13), (39, 19), (39, 25), (34, 30), (40, 35), (35, 44), (31, 49), (27, 42), (25, 36), (30, 31), (25, 25), (26, 19)], DEEP, INK)
        poly(d, [(36, 10), (31, 22), (36, 27), (29, 34), (35, 38), (28, 50), (30, 37), (25, 33), (32, 26), (28, 22)], MINT, BONE)
        rect(d, (18, 21, 21, 24), COPPER)
        rect(d, (43, 39, 46, 42), COPPER)

    else:  # defeated Leviathan terminal eye
        poly(d, [(32, 4), (43, 10), (53, 18), (58, 31), (53, 44), (43, 52), (32, 60), (21, 52), (11, 44), (6, 31), (11, 18), (21, 10)], BLUE)
        poly(d, [(32, 10), (42, 16), (50, 23), (53, 31), (50, 39), (42, 46), (32, 54), (22, 46), (14, 39), (11, 31), (14, 23), (22, 16)], DEEP, BONE)
        poly(d, [(15, 31), (23, 23), (32, 20), (41, 23), (49, 31), (41, 39), (32, 42), (23, 39)], CORAL, INK)
        d.ellipse((26, 23, 38, 39), fill=INK, outline=COPPER, width=2)
        d.ellipse((30, 27, 34, 35), fill=BONE)
        poly(d, [(37, 12), (34, 24), (40, 29), (34, 34), (40, 38), (32, 50), (35, 37), (30, 34), (36, 29), (31, 24)], MINT, INK)
        rect(d, (17, 17, 20, 20), COPPER)
        rect(d, (45, 42, 48, 45), COPPER)

    return im


sheet = Image.new("RGBA", (256, 256), (0, 0, 0, 0))
for n in range(1, 17):
    tile = draw_badge(n)
    x = ((n - 1) % 4) * 64
    y = ((n - 1) // 4) * 64
    sheet.alpha_composite(tile, (x, y))

sheet = sheet.resize((1024, 1024), Image.Resampling.NEAREST)
sheet.save(OUT, optimize=True)
print(OUT)
