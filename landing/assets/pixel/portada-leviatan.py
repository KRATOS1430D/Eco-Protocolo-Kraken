import sys, math
sys.path.insert(0, r'C:/dev/Kraken/.agents/skills/pixel-art-studio/scripts')
from pixelstudio import Sprite

DARK = '#080d1a'
VOID = '#111728'
STEEL = '#2e3e5c'
MUTED = '#9ca9b4'
CORAL = '#a84e58'
PINK = '#c66c68'
BRONZE = '#d19a62'
BONE = '#e8e2d2'
MINT = '#78d8c2'
PAL = [DARK, VOID, STEEL, MUTED, CORAL, PINK, BRONZE, BONE, MINT]

W, H = 384, 216
s = Sprite(W, H, palette=PAL)
s.rect(0, 0, W - 1, H - 1, DARK, fill=True)

# --- Fondo: cámara de terraformación, arcos lejanos y niebla ---
s.dither(0, 120, W - 1, H - 1, "keep", VOID, mix=0.55, pattern="bayer4", only=DARK)
for cx, cy, r in [(40, 70, 52), (120, 44, 64), (210, 58, 48), (350, 40, 60), (268, 150, 70)]:
    s.circle(cx, cy, r, VOID, fill=False)
    s.circle(cx, cy, r - 4, VOID, fill=False)
for rx, rw in [(20, 10), (300, 18), (140, 6)]:
    s.rect(rx, 0, rx + rw, 150, VOID, fill=True)
# polvo / estrellas
for x, y in [(22, 18), (23, 17), (58, 34), (180, 16), (196, 22), (242, 32), (336, 12), (360, 26), (370, 66), (30, 60), (64, 88), (12, 100)]:
    s.px(x, y, MUTED)
for x, y in [(190, 20), (191, 20), (238, 34), (358, 14), (60, 32)]:
    s.px(x, y, BONE)
# --- Halo del núcleo ---
s.circle(146, 102, 38, MINT, fill=True)
s.dither(104, 60, 188, 144, "keep", DARK, mix=0.86, pattern="bayer4", only=MINT)
s.circle(146, 102, 28, MINT, fill=True)
s.dither(116, 72, 176, 132, "keep", DARK, mix=0.6, pattern="bayer4", only=MINT)

# --- Leviatán: cuerpo y tentáculos ---
def dark_blob(pts, r0, r1):
    n = 26
    for i in range(n + 1):
        t = i / n
        for j in range(len(pts) - 1):
            pass
    # interpolación por segmentos con radio decreciente
    segs = len(pts) - 1
    for i in range(n + 1):
        t = i / n
        seg = min(segs - 1, int(t * segs))
        lt = t * segs - seg
        x = pts[seg][0] + (pts[seg + 1][0] - pts[seg][0]) * lt
        y = pts[seg][1] + (pts[seg + 1][1] - pts[seg][1]) * lt
        r = r0 + (r1 - r0) * t
        s.circle(int(round(x)), int(round(y)), int(round(r)), DARK, fill=True)

def tentacle(pts, r0, r1, main=STEEL, hi=MUTED, suck=BRONZE, dark=DARK):
    dark_blob(pts, r0 + 2, r1 + 1)
    n = 30
    segs = len(pts) - 1
    samples = []
    for i in range(n + 1):
        t = i / n
        seg = min(segs - 1, int(t * segs))
        lt = t * segs - seg
        x = pts[seg][0] + (pts[seg + 1][0] - pts[seg][0]) * lt
        y = pts[seg][1] + (pts[seg + 1][1] - pts[seg][1]) * lt
        r = r0 + (r1 - r0) * t
        samples.append((x, y, r))
    for x, y, r in samples:
        s.circle(int(round(x)), int(round(y)), int(round(r)), main, fill=True)
    for x, y, r in samples:
        if r >= 4:
            s.circle(int(round(x - r * 0.35)), int(round(y - r * 0.4)), max(1, int(round(r * 0.3))), hi, fill=True)
    for i, (x, y, r) in enumerate(samples):
        if i % 2 == 1 and r >= 3:
            sx = int(round(x + r * 0.3))
            sy = int(round(y + r * 0.35))
            s.rect(sx, sy, sx + 1, sy + 1, suck, fill=True)

# tentáculos detrás del cuerpo
tentacle([(262, 58), (238, 46), (214, 50), (198, 66), (192, 86)], 13, 3)
tentacle([(256, 128), (242, 158), (212, 176), (172, 182), (140, 174), (120, 184)], 14, 3)
tentacle([(342, 130), (356, 158), (354, 190), (330, 208), (294, 212)], 15, 4)
tentacle([(310, 136), (300, 160), (280, 184), (252, 200), (236, 212)], 11, 3)

# cúpula / cuerpo del Leviatán
s.polygon([(250, 14), (288, 2), (342, 0), (384, 18), (384, 150), (322, 150), (270, 138), (252, 96)], DARK, fill=True)
s.polygon([(262, 16), (292, 6), (340, 4), (384, 22), (384, 74), (344, 60), (300, 58), (268, 74)], VOID, fill=True)
s.polygon([(282, 12), (316, 6), (350, 12), (374, 28), (356, 34), (326, 24), (296, 26)], STEEL, fill=True)
s.polygon([(368, 40), (384, 40), (384, 128), (360, 120), (350, 92)], STEEL, fill=True)

# --- Cabeza: placas de bronce y ojo gigante ---
EX, EY = 303, 88
s.circle(EX, EY, 50, DARK, fill=True)
# placas de la frente
s.polygon([(246, 42), (266, 20), (300, 10), (338, 16), (362, 38), (350, 46), (330, 30), (300, 24), (272, 32), (260, 48)], BRONZE, fill=True)
s.polygon([(246, 42), (260, 48), (272, 32), (300, 24), (330, 30), (350, 46), (362, 38), (356, 50), (330, 38), (300, 32), (274, 40), (262, 56)], CORAL, fill=True)
s.line(266, 22, 300, 13, BONE)
s.line(300, 13, 336, 19, BONE)
s.line(272, 34, 298, 27, BONE)
s.px(288, 20, DARK); s.px(290, 20, DARK); s.px(320, 20, DARK); s.px(322, 20, DARK)
# placas laterales
s.polygon([(242, 86), (232, 106), (244, 130), (262, 134), (266, 112), (256, 98), (252, 84)], BRONZE, fill=True)
s.polygon([(242, 86), (252, 84), (256, 98), (266, 112), (262, 134), (252, 128), (246, 106)], CORAL, fill=True)
s.polygon([(364, 84), (374, 104), (364, 130), (344, 134), (340, 114), (350, 98), (354, 82)], CORAL, fill=True)
s.polygon([(364, 84), (374, 104), (364, 130), (354, 124), (358, 104), (354, 92)], BRONZE, fill=True)
# mandíbula
s.polygon([(260, 130), (332, 136), (350, 130), (332, 150), (286, 154), (256, 142)], BRONZE, fill=True)
s.polygon([(260, 130), (286, 154), (332, 150), (350, 130), (340, 144), (296, 146), (272, 138)], CORAL, fill=True)
s.px(270, 136, DARK); s.px(272, 136, DARK); s.px(316, 142, DARK); s.px(318, 142, DARK)
# ojo: esclerótica
s.circle(EX, EY, 40, PINK, fill=True)
s.circle(EX - 2, EY - 2, 39, BONE, fill=True, only=PINK)
s.circle(EX - 2, EY - 2, 31, BONE, fill=True)
# venas
for (x0, y0, x1, y1) in [(272, 78, 282, 84), (274, 100, 286, 94), (332, 96, 322, 100), (330, 74, 320, 82), (286, 110, 292, 102)]:
    s.line(x0, y0, x1, y1, PINK)
# iris
s.circle(EX, EY, 21, DARK, fill=True)
s.circle(EX, EY, 19, MINT, fill=True)
s.circle(EX - 1, EY - 1, 15, MINT, fill=True)
# sombra inferior del iris
for a in range(20, 75, 6):
    rad = math.radians(a)
    x = int(round(EX + math.cos(rad) * 16))
    y = int(round(EY + math.sin(rad) * 16))
    s.px(x, y, STEEL)
# pupila vertical
s.ellipse(EX - 4, EY - 12, EX + 4, EY + 12, DARK, fill=True)
s.ellipse(EX - 2, EY - 9, EX + 2, EY + 9, DARK, fill=True)
# brillo
s.rect(EX - 12, EY - 12, EX - 8, EY - 8, BONE, fill=True)
s.rect(EX - 7, EY - 6, EX - 5, EY - 4, BONE, fill=True)

# luz menta del núcleo en el borde izquierdo de las placas
for x, y in [(247, 84), (243, 92), (237, 104), (243, 122), (250, 132), (262, 144), (276, 150)]:
    s.px(x, y, MINT)

# --- Núcleo ECO ---
def eco_orb(cx, cy, r):
    s.circle(cx, cy, r + 2, DARK, fill=True)
    s.circle(cx, cy, r, CORAL, fill=True)
    s.circle(cx - r * 0.08, cy - r * 0.08, r - 1, BRONZE, fill=True, only=CORAL)
    s.circle(cx, cy, int(r * 0.68), DARK, fill=True)
    s.circle(cx, cy, int(r * 0.6), STEEL, fill=True)
    s.circle(cx, cy, int(r * 0.5), DARK, fill=True)
    k = int(r * 0.62)
    s.polygon([(cx, cy - k), (cx + k * 0.8, cy), (cx, cy + k), (cx - k * 0.8, cy)], MINT, fill=True)
    s.polygon([(cx, cy), (cx + k * 0.8, cy), (cx, cy + k)], STEEL, fill=True)
    gx, gy = int(cx - k * 0.28), int(cy - k * 0.35)
    s.px(gx, gy, BONE); s.px(gx + 1, gy - 1, BONE); s.px(gx + 1, gy, BONE)
    s.px(int(cx - r * 0.6), int(cy - r * 0.6), BONE)
    s.px(int(cx - r * 0.7), int(cy - r * 0.5), BONE)

eco_orb(146, 102, 23)

# --- Nave Brújula ---
SX, SY = 84, 170
# estela
for i, (dx, y0, y1) in enumerate([(-4, 196, 210), (0, 196, 216), (4, 196, 208)]):
    for y in range(y0, y1, 2):
        s.px(SX + dx + (i - 1) * ((y - y0) // 8), y, MINT if y < y1 - 3 else STEEL)
# llama del motor
s.polygon([(SX - 5, SY + 14), (SX + 5, SY + 14), (SX + 2, SY + 22), (SX, SY + 27), (SX - 2, SY + 22)], MINT, fill=True)
s.polygon([(SX - 2, SY + 15), (SX + 2, SY + 15), (SX, SY + 21)], BONE, fill=True)
# alas y casco con contorno oscuro
s.polygon([(SX - 22, SY + 6), (SX - 8, SY + 2), (SX - 6, SY + 12), (SX - 16, SY + 16)], DARK, fill=True)
s.polygon([(SX + 22, SY + 6), (SX + 8, SY + 2), (SX + 6, SY + 12), (SX + 16, SY + 16)], DARK, fill=True)
s.polygon([(SX, SY - 26), (SX + 8, SY - 8), (SX + 10, SY + 8), (SX, SY + 14), (SX - 10, SY + 8), (SX - 8, SY - 8)], DARK, fill=True)
s.polygon([(SX, SY - 23), (SX + 7, SY - 8), (SX + 8, SY + 7), (SX, SY + 12), (SX - 8, SY + 7), (SX - 7, SY - 8)], BONE, fill=True)
s.polygon([(SX, SY - 23), (SX + 7, SY - 8), (SX + 8, SY + 7), (SX, SY + 12)], PINK, fill=True)
s.polygon([(SX, SY - 23), (SX + 7, SY - 8), (SX + 8, SY + 7), (SX, SY + 12)], BONE, fill=True, only=PINK)
s.polygon([(SX, SY - 22), (SX + 6, SY - 7), (SX, SY - 2), (SX - 6, SY - 7)], BONE, fill=True)
s.polygon([(SX, SY - 20), (SX + 4, SY - 7), (SX, SY - 4), (SX - 4, SY - 7)], MINT, fill=True)
s.polygon([(SX, SY - 18), (SX - 3, SY - 7), (SX, SY - 5)], STEEL, fill=True)
# alas
s.polygon([(SX - 8, SY + 2), (SX - 21, SY + 7), (SX - 7, SY + 12)], BRONZE, fill=True)
s.polygon([(SX + 8, SY + 2), (SX + 21, SY + 7), (SX + 7, SY + 12)], CORAL, fill=True)
s.line(SX - 19, SY + 8, SX - 9, SY + 4, BONE)
# motor
s.rect(SX - 4, SY + 13, SX + 4, SY + 15, CORAL, fill=True)

# --- Primer plano: viñeta inferior y chispas ---
s.dither(0, 190, W - 1, H - 1, "keep", DARK, mix=0.55, pattern="bayer4", only=VOID)
for x, y in [(122, 136), (176, 80), (168, 128), (96, 126), (114, 76), (196, 110), (160, 148)]:
    s.px(x, y, MINT)
for x, y in [(70, 122), (208, 96), (236, 182), (52, 150)]:
    s.px(x, y, MUTED)

s.save_png('portada-leviatan_1x.png', scale=1)
s.save_png('portada-leviatan_2x.png', scale=2)
print('colores usados:', len(s.used_colors()))
s.stats()
