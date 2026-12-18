#!/usr/bin/env python3
"""Genera los atlases pixel art de 4 frames para la portada de Eco - Protocolo Kraken.
Paleta alineada a assets/portada-fondo.webp a escala nativa 1:1 sobre 418x235.
"""
from __future__ import annotations

import math
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
ATLASES = ROOT / "assets" / "sprites" / "atlases"
ATLASES.mkdir(parents=True, exist_ok=True)

# Paleta oficial de portada-fondo.webp
INK = (8, 13, 26, 255)          # #080d1a
SHADOW = (18, 25, 42, 255)      # #12192a
STEEL = (48, 54, 74, 255)       # #30364a
STEEL_HI = (82, 92, 118, 255)   # #525c76
BONE = (232, 226, 210, 255)     # #e8e2d2
BONE_SH = (168, 156, 136, 255)  # #a89c88
COPPER = (209, 154, 98, 255)    # #d19a62
COPPER_DK = (142, 92, 56, 255)  # #8e5c38
FLESH = (198, 108, 104, 255)    # #c66c68
FLESH_DK = (128, 56, 62, 255)   # #80383e
CRIMSON = (217, 86, 73, 255)    # #d95649
TEAL = (120, 216, 194, 255)     # #78d8c2
TEAL_DK = (58, 128, 122, 255)   # #3a807a
GLOW = (255, 242, 196, 255)     # #fff2c4
VOID_A = (8, 13, 26, 160)       # oclusion semitransparente


def new_cell(w: int = 24, h: int = 24) -> Image.Image:
    return Image.new("RGBA", (w, h), (0, 0, 0, 0))


def add_outline(img: Image.Image, color=INK) -> Image.Image:
    """Contorno pixel art de 1 px (4-conectado) alrededor de pixeles opacos."""
    w, h = img.size
    src = img.load()
    out = img.copy()
    dst = out.load()
    for y in range(h):
        for x in range(w):
            if src[x, y][3] > 0:
                continue
            for dx, dy in ((-1, 0), (1, 0), (0, -1), (0, 1)):
                nx, ny = x + dx, y + dy
                if 0 <= nx < w and 0 <= ny < h and src[nx, ny][3] > 180:
                    dst[x, y] = color
                    break
    return out


def px(img: Image.Image, x: int, y: int, col) -> None:
    if 0 <= x < img.width and 0 <= y < img.height:
        img.putpixel((x, y), col)


def disk(d: ImageDraw.ImageDraw, cx: int, cy: int, r: int, col) -> None:
    d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=col)


# --- 1. VIGIA: ojo biomecanico parpadeante incrustado ---
def draw_vigia(f: int) -> Image.Image:
    im = new_cell()
    d = ImageDraw.Draw(im)
    # Cuenco oseo/metalico
    d.ellipse((3, 5, 20, 18), fill=STEEL)
    d.ellipse((5, 6, 18, 17), fill=FLESH_DK)
    # Parpado segun frame: 0 abierto, 1 medio, 2 cerrado, 3 abriendo con destello
    if f == 2:
        d.rectangle((5, 10, 18, 13), fill=COPPER_DK)
        d.line((5, 11, 18, 11), fill=INK)
        px(im, 11, 11, TEAL_DK)
    else:
        top = 7 if f in (0, 3) else 9
        bot = 16 if f in (0, 3) else 14
        d.ellipse((6, top, 17, bot), fill=BONE)
        # Iris cian/teales
        d.ellipse((9, 9, 14, 14), fill=TEAL_DK if f == 1 else TEAL)
        d.rectangle((11, 9, 12, 14), fill=INK)
        if f == 3:
            px(im, 10, 10, GLOW)
            px(im, 13, 10, TEAL)
        else:
            px(im, 10, 10, GLOW)
    # Remaches cobre
    for rx, ry in ((4, 8), (19, 8), (4, 15), (19, 15)):
        px(im, rx, ry, COPPER)
    return add_outline(im)


# --- 2. COLMENA: alveolo/saco de esporas palpitante ---
def draw_colmena(f: int) -> Image.Image:
    im = new_cell()
    d = ImageDraw.Draw(im)
    sway = (0, 1, 0, -1)[f]
    # Base carnosa + alveolos hexagonales
    d.ellipse((4, 5 - max(0, sway), 19, 19), fill=FLESH_DK)
    d.ellipse((5, 6 - max(0, sway), 18, 18), fill=FLESH)
    # Celdas de esporas
    cells = [(8, 9), (14, 9), (11, 13), (7, 14), (15, 14)]
    for i, (cx, cy) in enumerate(cells):
        glowing = (i + f) % 2 == 0
        disk(d, cx, cy, 2, GLOW if glowing and f in (1, 2) else (COPPER if glowing else FLESH_DK))
        if glowing:
            px(im, cx, cy, GLOW if f == 2 else TEAL)
    # Esporas flotando arriba
    if f in (1, 2, 3):
        px(im, 9 + (f % 2), 4 - (f // 2), TEAL)
        px(im, 15 - (f % 2), 5 - (f // 2), GLOW)
    return add_outline(im)


# --- 3. TALADRO: punta/mandibula perforadora vibrando ---
def draw_taladro(f: int) -> Image.Image:
    im = new_cell()
    d = ImageDraw.Draw(im)
    vx = (-1, 0, 1, 0)[f]
    vy = (0, 1, 0, -1)[f]
    # Collar de cobre en la base superior
    d.rectangle((5, 2, 18, 6), fill=COPPER_DK)
    d.rectangle((6, 3, 17, 5), fill=COPPER)
    # Cuerpo conico estriado apuntando abajo
    d.polygon([(6 + vx, 7), (17 + vx, 7), (12 + vx, 20 + vy)], fill=STEEL)
    d.polygon([(8 + vx, 7), (15 + vx, 7), (12 + vx, 19 + vy)], fill=STEEL_HI)
    # Estrias helicoidales animadas
    shift = f % 2
    for row in (9, 12, 15):
        y = row + shift
        d.line((8 + vx, y, 15 + vx, y - 1), fill=COPPER if row == 12 else BONE_SH)
    px(im, 12 + vx, 20 + vy, GLOW if f % 2 else CRIMSON)
    return add_outline(im)


# --- 4. ESPIRAL: caracola/helice organica bioluminiscente ---
def draw_espiral(f: int) -> Image.Image:
    im = new_cell()
    d = ImageDraw.Draw(im)
    cx, cy = 12, 12
    disk(d, cx, cy, 8, STEEL)
    disk(d, cx, cy, 6, TEAL_DK)
    # Brazos espirales rotando 90 deg por frame
    base_ang = f * (math.pi / 2)
    for arm in range(2):
        ang0 = base_ang + arm * math.pi
        for step in range(1, 10):
            r = step * 0.65
            a = ang0 + step * 0.48
            x = round(cx + math.cos(a) * r)
            y = round(cy + math.sin(a) * r)
            px(im, x, y, GLOW if step < 4 else TEAL)
    disk(d, cx, cy, 2, BONE)
    px(im, cx, cy, TEAL)
    return add_outline(im)


# --- 5. CARRONERO: garra metalica oxidada con chispas ---
def draw_carronero(f: int) -> Image.Image:
    im = new_cell()
    d = ImageDraw.Draw(im)
    # Base articulada
    d.rectangle((14, 7, 20, 16), fill=COPPER_DK)
    d.rectangle((15, 8, 19, 15), fill=COPPER)
    # Tres dedos/garras aferrandose hacia la izquierda
    pinch = (0, 1, 1, 0)[f]
    d.polygon([(14, 8), (6, 4 + pinch), (5, 7 + pinch), (13, 10)], fill=STEEL_HI)
    d.polygon([(14, 11), (4, 11), (4, 13), (14, 13)], fill=BONE_SH)
    d.polygon([(14, 15), (6, 19 - pinch), (5, 16 - pinch), (13, 13)], fill=STEEL_HI)
    # Oxido
    px(im, 16, 10, CRIMSON)
    px(im, 10, 12, COPPER)
    # Chispas segun frame
    if f == 1:
        px(im, 4, 6, GLOW)
        px(im, 3, 9, CRIMSON)
    elif f == 2:
        px(im, 3, 14, GLOW)
        px(im, 5, 18, COPPER)
    elif f == 3:
        px(im, 5, 5, TEAL)
        px(im, 4, 17, GLOW)
    return add_outline(im)


# --- 6. GEMINIS: par de nucleos gemelos (cian y carmesi) ---
def draw_geminis(f: int) -> Image.Image:
    im = new_cell()
    d = ImageDraw.Draw(im)
    # Puente de enlace
    d.line((7, 15, 16, 8), fill=STEEL_HI, width=2)
    px(im, 11, 11, GLOW if f % 2 == 0 else BONE_SH)
    px(im, 12, 12, TEAL if f == 0 else CRIMSON)
    # Nucleo cian (arriba-izq)
    r1 = 4 if f in (0, 1) else 3
    disk(d, 7, 8, r1, TEAL_DK)
    disk(d, 7, 8, max(1, r1 - 1), TEAL)
    if f == 0:
        px(im, 7, 8, GLOW)
    # Nucleo carmesi (abajo-der)
    r2 = 4 if f in (2, 3) else 3
    disk(d, 16, 15, r2, FLESH_DK)
    disk(d, 16, 15, max(1, r2 - 1), CRIMSON)
    if f == 2:
        px(im, 16, 15, GLOW)
    return add_outline(im)


# --- 7. FORJA: crisol/nucleo ardiente goteando brasas ---
def draw_forja(f: int) -> Image.Image:
    im = new_cell()
    d = ImageDraw.Draw(im)
    # Crisol de hierro y cobre
    d.polygon([(5, 6), (18, 6), (16, 14), (7, 14)], fill=STEEL)
    d.rectangle((6, 5, 17, 7), fill=COPPER)
    # Lava interna palpitante
    d.rectangle((8, 7, 15, 11), fill=CRIMSON)
    d.rectangle((9 + (f % 2), 8, 14 - (f % 2), 10), fill=GLOW if f in (0, 2) else COPPER)
    # Brasas cayendo (4 fases)
    drop_y = 15 + f * 2
    px(im, 10, drop_y, GLOW if f < 2 else CRIMSON)
    px(im, 13, 14 + ((f + 2) % 4) * 2, COPPER if f % 2 else CRIMSON)
    return add_outline(im)


# --- 8. CANCERBERO: craneo/fauces biomecanicas humeando ---
def draw_cancerbero(f: int) -> Image.Image:
    im = new_cell()
    d = ImageDraw.Draw(im)
    # Craneo oseo
    d.ellipse((5, 5, 18, 15), fill=BONE_SH)
    d.ellipse((6, 6, 17, 13), fill=BONE)
    # Cuencas oculares
    d.rectangle((8, 9, 10, 11), fill=INK)
    d.rectangle((13, 9, 15, 11), fill=INK)
    px(im, 9, 10, CRIMSON if f % 2 == 0 else GLOW)
    px(im, 14, 10, CRIMSON if f % 2 == 0 else GLOW)
    # Mandibula / colmillos
    jaw = 1 if f in (1, 2) else 0
    d.rectangle((7, 14 + jaw, 16, 18 + jaw), fill=STEEL)
    for tx in (8, 11, 14):
        px(im, tx, 14 + jaw, BONE)
    # Humo gris/teal ascendiendo
    smoke_pts = [((8, 4), (15, 3)), ((9, 3), (14, 2)), ((7, 2), (16, 1)), ((8, 3), (15, 2))][f]
    for sx, sy in smoke_pts:
        px(im, sx, sy, STEEL_HI)
        px(im, sx + 1, sy, TEAL_DK)
    return add_outline(im)


# --- 9. ORACULO: prisma ocular flotante con aro ---
def draw_oraculo(f: int) -> Image.Image:
    im = new_cell()
    d = ImageDraw.Draw(im)
    bob = (0, -1, 0, 1)[f]
    # Aro exterior que se abre y cierra
    gap = (0, 2, 3, 2)[f]
    d.arc((3, 4 + bob, 20, 20 + bob), start=20 + gap * 10, end=160 - gap * 10, fill=COPPER, width=1)
    d.arc((3, 4 + bob, 20, 20 + bob), start=200 + gap * 10, end=340 - gap * 10, fill=COPPER, width=1)
    # Prisma romboidal central
    d.polygon([(12, 5 + bob), (17, 12 + bob), (12, 19 + bob), (7, 12 + bob)], fill=TEAL_DK)
    d.polygon([(12, 7 + bob), (15, 12 + bob), (12, 17 + bob), (9, 12 + bob)], fill=TEAL)
    # Pupila prismatica
    d.rectangle((11, 10 + bob, 12, 14 + bob), fill=GLOW if f in (0, 2) else INK)
    px(im, 12, 12 + bob, GLOW)
    return add_outline(im)


# --- 10. KRAKEN - LEVIATAN: tentaculos abisales (44x32) ---
def draw_leviatan(f: int) -> Image.Image:
    im = new_cell(44, 32)
    d = ImageDraw.Draw(im)
    # 4 tentaculos ondulando desde el borde inferior (y=31)
    tentacles = [
        (10, 8, -3, TEAL_DK, FLESH_DK),
        (19, 4, -1, STEEL_HI, FLESH),
        (27, 6, 2, TEAL_DK, FLESH),
        (35, 11, 4, STEEL_HI, FLESH_DK),
    ]
    for idx, (bx, top_y, lean, skin, sucker) in enumerate(tentacles):
        phase = (f + idx) % 4
        dx = (-2, 0, 2, 0)[phase]
        pts = []
        steps = 8
        for s in range(steps + 1):
            t = s / steps
            y = round(31 - t * (31 - top_y))
            wave = math.sin(t * math.pi * 1.3 + phase * 1.57) * 2.4
            x = round(bx + lean * t + wave + dx * (t * 0.6))
            w = max(1, round(3.4 * (1 - t * 0.72)))
            pts.append((x, y, w))
        for x, y, w in pts:
            d.ellipse((x - w, y - 1, x + w, y + 1), fill=skin)
        # Ventosas y brillo abisal
        for s in range(1, steps, 2):
            x, y, _ = pts[s]
            px(im, x, y, sucker)
            if s == steps - 2 and phase in (0, 2):
                px(im, x + 1, y, TEAL)
    return add_outline(im)


# --- Rutas de presion (3 filas x 4 frames, 20x20) ---
def draw_route(route_idx: int, f: int) -> Image.Image:
    im = new_cell(20, 20)
    d = ImageDraw.Draw(im)
    if route_idx == 0:
        # incubator: grieta organica con esporas palpitantes
        d.line((4, 3, 9, 9, 7, 15, 13, 18), fill=FLESH_DK, width=2)
        d.line((9, 9, 15, 6), fill=FLESH, width=1)
        for sx, sy, c in ((6, 6, CRIMSON), (12, 8, COPPER), (9, 14, TEAL)):
            r = 2 if (f % 2 == 0) else 1
            disk(d, sx, sy, r, c if f != 2 else GLOW)
    elif route_idx == 1:
        # magnetic-field: conducto con arcos electricos cian
        d.rectangle((2, 7, 17, 12), fill=STEEL)
        d.line((3, 9, 16, 9), fill=TEAL_DK, width=1)
        pts = [(4, 8), (8, 5 + (f % 3)), (12, 13 - (f % 3)), (16, 9)]
        d.line(pts, fill=TEAL if f % 2 else GLOW, width=1)
    else:
        # optic-tunnel: fisura optica escaneando
        d.ellipse((3, 5, 16, 14), fill=COPPER_DK)
        d.ellipse((5, 7, 14, 12), fill=INK)
        beam_x = 6 + f * 2
        px(im, beam_x, 9, GLOW)
        px(im, beam_x, 10, CRIMSON)
        d.line((beam_x, 10, beam_x + 3, 16), fill=CRIMSON)
    return add_outline(im)


def main() -> None:
    node_drawers = [
        draw_vigia, draw_colmena, draw_taladro,
        draw_espiral, draw_carronero, draw_geminis,
        draw_forja, draw_cancerbero, draw_oraculo,
    ]
    nodes_sheet = Image.new("RGBA", (24 * 4, 24 * 9), (0, 0, 0, 0))
    for row, fn in enumerate(node_drawers):
        for col in range(4):
            cell = fn(col)
            nodes_sheet.alpha_composite(cell, (col * 24, row * 24))
    nodes_sheet.save(ATLASES / "cover-nodes.webp", "WEBP", lossless=True)

    lev_sheet = Image.new("RGBA", (44 * 4, 32), (0, 0, 0, 0))
    for col in range(4):
        lev_sheet.alpha_composite(draw_leviatan(col), (col * 44, 0))
    lev_sheet.save(ATLASES / "cover-leviathan.webp", "WEBP", lossless=True)

    routes_sheet = Image.new("RGBA", (20 * 4, 20 * 3), (0, 0, 0, 0))
    for row in range(3):
        for col in range(4):
            routes_sheet.alpha_composite(draw_route(row, col), (col * 20, row * 20))
    routes_sheet.save(ATLASES / "cover-routes-anim.webp", "WEBP", lossless=True)
    print("Generated cover-nodes.webp, cover-leviathan.webp, cover-routes-anim.webp")


if __name__ == "__main__":
    main()
