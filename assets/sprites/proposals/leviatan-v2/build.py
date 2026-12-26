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

s = Sprite(160, 160, palette=PAL)
EX, EY = 80, 62


def tentacle(pts, r0, r1, main=STEEL, hi=MUTED, suck=BRONZE, outline=True):
    n = 26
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
    if outline:
        for x, y, r in samples:
            s.circle(int(round(x)), int(round(y)), int(round(r)) + 2, DARK, fill=True)
    for x, y, r in samples:
        s.circle(int(round(x)), int(round(y)), int(round(r)), main, fill=True)
    for x, y, r in samples:
        if r >= 4:
            s.circle(int(round(x - r * 0.35)), int(round(y - r * 0.4)), max(1, int(round(r * 0.28))), hi, fill=True)
    for i, (x, y, r) in enumerate(samples):
        if i % 2 == 1 and r >= 3:
            sx = int(round(x + r * 0.3))
            sy = int(round(y + r * 0.35))
            s.rect(sx, sy, sx + 1, sy + 1, suck, fill=True)


def draw_leviatan(row, p):
    furia = row == 2
    derrota = row == 3
    sway = [0, 1, 2, 1][p] if row == 0 else ([-1, 1, 0, 1][p] if furia else 0)
    look = [0, 2, 0, -2][p] if row == 0 else 0
    bob = [0, -1, 0, 1][p] if row == 0 else 0

    # --- tentáculos ---
    amp = [0, 2, 4, 2][p] if row == 0 else ([-2, 2, 0, 2][p] if furia else 0)
    l_pts = [(46, 100 + bob), (30, 116), (16 + amp, 134), (12 + amp, 148), (22 + amp, 152)]
    r_pts = [(114, 100 + bob), (130, 116), (144 - amp, 134), (148 - amp, 148), (138 - amp, 152)]
    li_pts = [(62, 114 + bob), (52 - amp // 2, 130), (42 - amp // 2, 146), (50 - amp // 2, 153)]
    ri_pts = [(98, 114 + bob), (108 + amp // 2, 130), (118 + amp // 2, 146), (110 + amp // 2, 153)]
    if not (derrota and p >= 2):
        tentacle(l_pts, 11, 4)
        tentacle(r_pts, 11, 4)
        tentacle(li_pts, 8, 3)
        tentacle(ri_pts, 8, 3)

    if derrota and p == 3:
        # --- escombros ---
        pieces = [
            ([(26, 118), (44, 112), (50, 124), (32, 132)], CORAL),
            ([(116, 112), (134, 118), (128, 132), (110, 124)], BRONZE),
            ([(44, 136), (64, 132), (68, 144), (50, 148)], BRONZE),
            ([(96, 132), (116, 136), (110, 148), (92, 144)], CORAL),
            ([(68, 142), (80, 138), (84, 150), (72, 152)], PINK),
            ([(30, 104), (40, 100), (44, 110), (34, 112)], BRONZE),
            ([(120, 100), (130, 104), (126, 112), (116, 110)], CORAL),
        ]
        for pts, col in pieces:
            s.polygon(pts, DARK, fill=True)
        for pts, col in pieces:
            cx = sum(x for x, y in pts) // 4
            cy = sum(y for x, y in pts) // 4
            inner = [(int(cx + (x - cx) * 0.78), int(cy + (y - cy) * 0.78)) for x, y in pts]
            s.polygon(inner, col, fill=True)
            top = sorted(inner, key=lambda q: q[1])[0]
            s.px(top[0], min(157, top[1] + 1), BONE)
        s.circle(80, 112, 26, DARK, fill=True)
        s.circle(80, 112, 20, VOID, fill=True)
        s.circle(80, 114, 12, STEEL, fill=True)
        s.circle(80, 114, 5, DARK, fill=True)
        s.rect(77, 108, 80, 110, MINT, fill=True)
        s.px(82, 112, MUTED)
        s.line(58, 102, 66, 106, CORAL); s.line(98, 102, 110, 96, CORAL)
        return

    # --- cuerpo / cúpula ---
    eye_open = True
    if derrota and p == 2:
        eye_open = False
    s.polygon([(38, 58 + bob), (50, 22 + bob), (80, 10 + bob), (110, 22 + bob), (122, 58 + bob), (112, 96 + bob), (96, 114 + bob), (64, 114 + bob), (48, 96 + bob)], DARK, fill=True)
    s.polygon([(46, 52 + bob), (56, 26 + bob), (80, 16 + bob), (104, 26 + bob), (114, 52 + bob), (104, 68 + bob), (56, 68 + bob)], VOID, fill=True)
    s.polygon([(56, 26 + bob), (80, 16 + bob), (104, 26 + bob), (96, 34 + bob), (80, 28 + bob), (64, 34 + bob)], STEEL, fill=True)

    # --- placas de bronce ---
    top_shift = 2 if (derrota and p == 1) else 0
    s.polygon([(26, 44 + bob), (42, 22 + bob + top_shift), (62, 11 + bob + top_shift), (98, 11 + bob + top_shift), (118, 22 + bob + top_shift), (134, 44 + bob), (124, 50 + bob), (110, 33 + bob + top_shift), (96, 26 + bob + top_shift), (80, 23 + bob + top_shift), (64, 26 + bob + top_shift), (50, 33 + bob + top_shift), (36, 50 + bob)], BRONZE, fill=True)
    s.polygon([(26, 44 + bob), (36, 50 + bob), (50, 33 + bob + top_shift), (64, 26 + bob + top_shift), (80, 23 + bob + top_shift), (96, 26 + bob + top_shift), (110, 33 + bob + top_shift), (124, 50 + bob), (134, 44 + bob), (126, 56 + bob), (110, 42 + bob), (96, 34 + bob), (80, 31 + bob), (64, 34 + bob), (50, 42 + bob), (34, 56 + bob)], CORAL, fill=True)
    s.line(44, 26 + bob + top_shift, 62, 15 + bob + top_shift, BONE)
    s.line(62, 15 + bob + top_shift, 80, 13 + bob + top_shift, BONE)
    s.line(80, 13 + bob + top_shift, 98, 15 + bob + top_shift, BONE)
    s.rect(62, 20 + bob + top_shift, 64, 22 + bob + top_shift, DARK, fill=True)
    s.rect(96, 20 + bob + top_shift, 98, 22 + bob + top_shift, DARK, fill=True)

    s.polygon([(24, 66 + bob), (14, 84 + bob), (22, 104 + bob), (40, 114 + bob), (46, 96 + bob), (36, 82 + bob), (36, 62 + bob)], BRONZE, fill=True)
    s.polygon([(24, 66 + bob), (36, 62 + bob), (36, 82 + bob), (46, 96 + bob), (40, 114 + bob), (28, 106 + bob), (22, 90 + bob)], CORAL, fill=True)
    s.polygon([(136, 66 + bob), (146, 84 + bob), (138, 104 + bob), (120, 114 + bob), (114, 96 + bob), (124, 82 + bob), (124, 62 + bob)], CORAL, fill=True)
    s.polygon([(136, 66 + bob), (146, 84 + bob), (138, 104 + bob), (128, 110 + bob), (132, 90 + bob), (126, 76 + bob)], BRONZE, fill=True)

    if derrota and p >= 1:
        # placas agrietadas y desplazadas
        s.polygon([(104, 98 + bob), (126, 96 + bob), (132, 108 + bob), (112, 116 + bob)], DARK, fill=True)
        s.polygon([(108, 100), (122, 99), (126, 106), (114, 112)], CORAL, fill=True)

    s.polygon([(42, 106 + bob), (64, 114 + bob), (96, 114 + bob), (118, 106 + bob), (110, 126 + bob), (80, 132 + bob), (50, 126 + bob)], BRONZE, fill=True)
    if not (derrota and p >= 1):
        s.polygon([(42, 106 + bob), (50, 126 + bob), (80, 132 + bob), (110, 126 + bob), (118, 106 + bob), (108, 118 + bob), (80, 122 + bob), (52, 118 + bob)], CORAL, fill=True)
    s.rect(58, 116 + bob, 60, 118 + bob, DARK, fill=True)
    s.rect(100, 116 + bob, 102, 118 + bob, DARK, fill=True)
    # luz menta del núcleo en el borde izquierdo
    for x, y in [(25, 68), (19, 84), (22, 98), (34, 110), (46, 120), (60, 128)]:
        s.px(x, y + bob, MINT)

    # --- ojo ---
    if not eye_open:
        s.circle(EX, EY + bob, 38, DARK, fill=True)
        s.circle(EX, EY + bob, 30, VOID, fill=True)
        s.circle(EX, EY + bob, 16, STEEL, fill=True)
        s.circle(EX, EY + bob, 7, DARK, fill=True)
        s.px(78, EY + bob - 1, MINT); s.px(80, EY + bob + 1, MUTED)
        # grietas
        s.line(50, 70, 62, 80, CORAL); s.line(110, 68, 100, 78, CORAL)
        s.line(66, 100, 76, 94, CORAL); s.line(94, 102, 86, 96, CORAL)
        return

    s.circle(EX, EY + bob, 40, DARK, fill=True)
    if furia:
        base, light, vein = PINK, CORAL, CORAL
        iris_c, iris_s = PINK, CORAL
    else:
        base, light, vein = PINK, BONE, PINK
        iris_c, iris_s = MINT, STEEL
    s.circle(EX, EY + bob, 31, base, fill=True)
    s.circle(EX - 2, EY - 2 + bob, 30, light, fill=True, only=base)
    if derrota:
        s.circle(EX - 2, EY - 2 + bob, 26, MUTED, fill=True)
    for (x0, y0, x1, y1) in [(52, 52, 61, 58), (52, 74, 62, 70), (108, 70, 100, 74), (106, 50, 98, 58), (64, 86, 72, 80)]:
        if not derrota:
            s.line(x0, y0 + bob, x1, y1 + bob, vein)
    # iris
    s.circle(EX, EY + bob, 20, DARK, fill=True)
    s.circle(EX, EY + bob, 18, iris_c, fill=True)
    if furia:
        s.circle(EX, EY + bob, 13, iris_s, fill=True)
        s.circle(EX, EY + bob, 10, iris_c, fill=True)
    else:
        s.circle(EX - 1, EY - 1 + bob, 14, iris_c, fill=True)
        s.circle(EX, EY + bob, 9, iris_s, fill=True)
        s.circle(EX, EY + bob, 6, iris_c, fill=True)
        for a in range(25, 80, 7):
            rad = math.radians(a)
            s.px(int(round(EX + math.cos(rad) * 15)), int(round(EY + bob + math.sin(rad) * 15)), STEEL)
    if derrota:
        s.circle(EX, EY + bob, 18, MUTED, fill=True)
        s.circle(EX, EY + bob, 12, STEEL, fill=True)
    # pupila
    pw = 6
    ph = 11
    if row == 1:
        ph = [11, 9, 7, 5][p]
        pw = [6, 5, 4, 3][p]
    if derrota:
        ph = [10, 6, 0, 0][p]
        pw = 5
    if ph > 0:
        s.ellipse(EX + look - pw, EY + bob - ph, EX + look + pw, EY + bob + ph, DARK, fill=True)
    # brillo
    if not derrota:
        s.rect(EX - 12 + look, EY - 12 + bob, EX - 8 + look, EY - 8 + bob, BONE, fill=True)
        s.rect(EX - 7 + look, EY - 6 + bob, EX - 5 + look, EY - 4 + bob, BONE, fill=True)

    # --- carga / ataque ---
    if row == 1:
        ring_r = [21, 24, 27, 30][p]
        s.circle(EX, EY + bob, ring_r, MINT, fill=False)
        if p >= 1:
            s.circle(EX, EY + bob, ring_r - 3, MUTED, fill=False)
        if p >= 2:
            s.circle(EX, EY + bob, 6, BONE, fill=True)
        if p == 3:
            # rayo vertical
            s.polygon([(73, 76), (87, 76), (104, 159), (56, 159)], MINT, fill=True)
            s.polygon([(77, 76), (83, 76), (92, 159), (68, 159)], BONE, fill=True)
            s.rect(72, 72, 88, 78, BONE, fill=True)

    # --- furia: grietas en placas ---
    if furia:
        for (x0, y0, x1, y1) in [(44, 30, 52, 40), (112, 28, 104, 40), (30, 84, 38, 92), (130, 86, 122, 94)]:
            s.line(x0, y0, x1, y1, DARK)


for i in range(16):
    if i > 0:
        s.add_frame(copy=False)
    row, p = divmod(i, 4)
    draw_leviatan(row, p)
    dur = [160, 160, 160, 160, 110, 110, 110, 120, 90, 90, 90, 90, 180, 180, 180, 220][i]
    s.frames[-1].duration = dur

s.tag('idle', 1, 4)
s.tag('attack', 5, 8)
s.tag('fury', 9, 12)
s.tag('defeat', 13, 16)
s.save_spritesheet('leviatan-pixel_4x4.png', layout='grid')
s.preview('preview.png', scale=1, bg='#0d1322', grid=True, cols=4)
s.save_png('frame_idle_0.png', frame=1, scale=4, bg=DARK)
print('colores usados:', len(s.used_colors()))
s.stats()
