"""Generate badge art v2 with one direct visual clue per achievement."""
from pathlib import Path

from PIL import Image, ImageDraw


OUT = Path(__file__).with_name("insignias-logros-4x4-v2.png")
INK = "#080d1a"
DEEP = "#171e30"
EDGE = "#30364a"
BONE = "#e8e2d2"
MINT = "#78d8c2"
COPPER = "#d19a62"
CORAL = "#c66c68"
BLUE = "#78869a"
PALE = "#9ca9b4"


def poly(d, pts, fill, outline=INK, width=2):
    d.polygon(pts, fill=fill, outline=outline)
    if width > 1:
        d.line(pts + [pts[0]], fill=outline, width=width, joint="curve")


def rect(d, box, fill, outline=INK, width=1):
    d.rectangle(box, fill=fill, outline=outline, width=width)


def line(d, pts, fill, width=2):
    d.line(pts, fill=fill, width=width, joint="curve")
    radius = max(1, width // 2)
    for x, y in (pts[0], pts[-1]):
        d.rectangle((x-radius, y-radius, x+radius, y+radius), fill=fill)


def dot(d, x, y, color, radius=2):
    d.rectangle((x-radius, y-radius, x+radius, y+radius), fill=color, outline=INK)


def small_ship(d, color=BONE, y=24):
    poly(d, [(32, y), (40, y+12), (38, y+23), (32, y+28), (26, y+23), (24, y+12)], color)
    rect(d, (30, y+10, 34, y+18), MINT)
    rect(d, (27, y+23, 37, y+25), COPPER)


def organ(d, fill=CORAL):
    poly(d, [(32, 7), (41, 12), (46, 21), (43, 29), (50, 36), (45, 47), (37, 52), (32, 59), (27, 52), (19, 48), (14, 38), (20, 29), (17, 20), (23, 12)], fill)
    poly(d, [(32, 15), (38, 19), (40, 25), (36, 30), (42, 36), (38, 44), (32, 50), (26, 44), (23, 36), (28, 30), (24, 25), (26, 19)], DEEP, EDGE)


def ten_points(d, color=MINT):
    for x in (21, 27, 33, 39, 45):
        dot(d, x, 24, color, 1)
        dot(d, x, 39, color, 1)


def draw_badge(n):
    im = Image.new("RGBA", (64, 64), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)

    if n == 1:  # win in Zero: one life and one singularity
        d.ellipse((9, 10, 55, 56), fill=DEEP, outline=EDGE, width=3)
        d.ellipse((16, 17, 48, 49), fill=INK, outline=COPPER, width=2)
        d.ellipse((24, 25, 40, 41), fill=DEEP, outline=BONE, width=2)
        rect(d, (29, 30, 35, 36), MINT)
        rect(d, (28, 4, 36, 8), BONE, INK, 2)  # one life pip
        rect(d, (19, 53, 45, 57), COPPER, INK, 2)

    elif n == 2:  # complete all pressure routes
        for x, c in ((17, MINT), (32, COPPER), (47, CORAL)):
            poly(d, [(x-5, 8), (x+5, 8), (x+5, 16), (x, 20), (x-5, 16)], c)
            line(d, [(x, 21), (x, 31), (32, 43)], c, 3)
        d.ellipse((24, 35, 40, 51), fill=BONE, outline=INK, width=3)
        d.ellipse((29, 40, 35, 46), fill=MINT, outline=DEEP, width=1)

    elif n == 3:  # no rescue / no reprint
        d.ellipse((12, 12, 52, 52), fill=BLUE, outline=INK, width=3)
        d.ellipse((19, 19, 45, 45), fill=DEEP, outline=BONE, width=2)
        rect(d, (28, 23, 36, 41), CORAL, INK, 2)
        rect(d, (23, 28, 41, 36), CORAL, INK, 2)
        line(d, [(13, 49), (51, 13)], BONE, 5)
        rect(d, (27, 27, 37, 37), DEEP, INK, 1)

    elif n == 4:  # clean run: no hits on the ship
        d.ellipse((7, 7, 57, 57), outline=BLUE, width=4)
        d.ellipse((13, 13, 51, 51), outline=MINT, width=2)
        small_ship(d, BONE, 17)
        for x, y in ((12, 23), (49, 23), (17, 47), (44, 47)):
            rect(d, (x, y, x+3, y+3), DEEP)

    elif n == 5:  # all ten boss weak points
        organ(d, CORAL)
        ten_points(d, MINT)
        d.ellipse((28, 29, 36, 37), fill=COPPER, outline=BONE, width=2)

    elif n == 6:  # continuous discharge chain
        line(d, [(9, 32), (20, 22), (31, 32), (42, 22), (55, 32)], MINT, 3)
        for x, y, c in ((9, 32, CORAL), (20, 22, BONE), (31, 32, COPPER), (42, 22, BONE), (55, 32, CORAL)):
            d.ellipse((x-5, y-5, x+5, y+5), fill=c, outline=INK, width=2)
            d.ellipse((x-2, y-2, x+2, y+2), fill=MINT)

    elif n == 7:  # no temporary power pickups
        poly(d, [(15, 26), (20, 18), (44, 18), (49, 26), (47, 49), (17, 49)], BLUE)
        poly(d, [(21, 29), (25, 25), (39, 25), (43, 29), (42, 43), (22, 43)], DEEP, EDGE)
        poly(d, [(32, 7), (39, 15), (32, 23), (25, 15)], MINT)
        rect(d, (28, 32, 36, 36), INK, BONE, 1)  # empty socket
        line(d, [(12, 12), (52, 52)], CORAL, 5)

    elif n == 8:  # Maximum protocol victory
        poly(d, [(32, 4), (43, 10), (55, 23), (50, 43), (32, 59), (14, 43), (9, 23), (21, 10)], INK, BONE)
        poly(d, [(32, 12), (42, 18), (47, 27), (42, 38), (32, 48), (22, 38), (17, 27), (22, 18)], EDGE, COPPER)
        organ(d, CORAL)
        d.ellipse((25, 27, 39, 41), fill=INK, outline=BONE, width=2)
        rect(d, (29, 31, 35, 37), MINT)
        for x in (18, 46):
            rect(d, (x-2, 22, x+2, 36), COPPER)

    elif n == 9:  # Zero under all three pressure routes
        d.ellipse((12, 22, 52, 58), fill=DEEP, outline=CORAL, width=3)
        d.ellipse((20, 29, 44, 53), fill=INK, outline=COPPER, width=2)
        d.ellipse((27, 36, 37, 46), fill=MINT, outline=BONE, width=2)
        for x in (18, 32, 46):
            poly(d, [(x-4, 5), (x+4, 5), (x+3, 13), (x, 18), (x-3, 13)], CORAL if x == 32 else COPPER)
            line(d, [(x, 18), (32, 24)], CORAL if x == 32 else COPPER, 3)

    elif n == 10:  # Zero with every weak point broken
        organ(d, CORAL)
        ten_points(d, BONE)
        d.ellipse((27, 29, 37, 39), fill=INK, outline=MINT, width=2)
        rect(d, (30, 32, 34, 36), COPPER)
        rect(d, (28, 4, 36, 8), BONE, INK, 2)

    elif n == 11:  # undamaged continuous chain
        d.ellipse((8, 12, 56, 56), outline=BLUE, width=4)
        line(d, [(12, 34), (23, 24), (33, 34), (43, 24), (52, 34)], MINT, 3)
        for x, y in ((12, 34), (23, 24), (33, 34), (43, 24), (52, 34)):
            d.ellipse((x-4, y-4, x+4, y+4), fill=BONE, outline=INK, width=2)
        poly(d, [(32, 10), (38, 14), (37, 23), (32, 29), (27, 23), (26, 14)], COPPER)
        rect(d, (30, 16, 34, 21), MINT)

    elif n == 12:  # perfect purge
        d.ellipse((8, 16, 43, 50), fill=CORAL, outline=INK, width=3)
        d.ellipse((17, 24, 35, 42), fill=DEEP, outline=COPPER, width=2)
        poly(d, [(44, 6), (52, 6), (46, 27), (55, 27), (35, 57), (39, 36), (31, 36)], MINT, BONE)
        for x, y in ((12, 13), (35, 12), (12, 48), (39, 48)):
            rect(d, (x, y, x+4, y+4), COPPER)

    elif n == 13:  # maximum protocol, pristine shield / no hits
        d.ellipse((7, 7, 57, 57), outline=CORAL, width=4)
        poly(d, [(32, 13), (47, 19), (45, 37), (32, 51), (19, 37), (17, 19)], BONE)
        poly(d, [(32, 20), (40, 24), (39, 35), (32, 43), (25, 35), (24, 24)], DEEP, EDGE)
        line(d, [(28, 31), (31, 34), (37, 27)], MINT, 3)
        poly(d, [(8, 24), (18, 27), (22, 32), (16, 36), (8, 35)], CORAL)
        rect(d, (15, 29, 21, 32), BONE)

    elif n == 14:  # all routes in the hardest protocol
        poly(d, [(32, 7), (43, 12), (50, 22), (46, 33), (53, 41), (43, 52), (32, 58), (21, 52), (11, 41), (18, 33), (14, 22), (21, 12)], DEEP, EDGE)
        for x, c in ((14, MINT), (32, COPPER), (50, CORAL)):
            rect(d, (x-4, 7, x+4, 14), c, INK, 1)
            line(d, [(x, 15), (x, 24), (32, 34)], c, 3)
        d.ellipse((25, 28, 39, 42), fill=BONE, outline=INK, width=2)
        d.ellipse((29, 32, 35, 38), fill=CORAL)
        line(d, [(14, 50), (22, 45), (26, 42)], MINT, 2)
        line(d, [(50, 50), (42, 45), (38, 42)], MINT, 2)

    elif n == 15:  # maximum protocol, ten anatomy points
        organ(d, CORAL)
        ten_points(d, MINT)
        poly(d, [(36, 12), (31, 24), (36, 29), (29, 36), (35, 41), (28, 51), (30, 38), (25, 34), (32, 27), (28, 23)], BONE, INK)
        d.ellipse((28, 29, 36, 37), fill=COPPER, outline=INK, width=2)

    else:  # Leviathan defeated without taking a hit
        poly(d, [(32, 5), (44, 11), (54, 20), (58, 32), (54, 44), (44, 53), (32, 59), (20, 53), (10, 44), (6, 32), (10, 20), (20, 11)], BLUE)
        d.ellipse((12, 19, 52, 47), fill=CORAL, outline=INK, width=3)
        d.ellipse((19, 21, 45, 45), fill=DEEP, outline=BONE, width=2)
        d.ellipse((26, 24, 38, 42), fill=INK, outline=COPPER, width=2)
        d.ellipse((30, 28, 34, 38), fill=MINT)
        d.ellipse((8, 8, 56, 56), outline=MINT, width=3)  # unbroken no-hit field
        rect(d, (17, 10, 22, 14), BONE)
        rect(d, (42, 50, 47, 54), BONE)
        line(d, [(13, 31), (21, 31)], BONE, 2)  # deflected attack, no crack

    return im


sheet = Image.new("RGBA", (256, 256), (0, 0, 0, 0))
for n in range(1, 17):
    tile = draw_badge(n)
    x = ((n - 1) % 4) * 64
    y = ((n - 1) // 4) * 64
    sheet.alpha_composite(tile, (x, y))

sheet.resize((1024, 1024), Image.Resampling.NEAREST).save(OUT, optimize=True)
print(OUT)
