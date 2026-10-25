"""Genera guias visuales (rejillas rotuladas) para las hojas de sprites nuevas.

No dibuja el arte: dibuja el ORDEN y la POSICION de cada celda para poder
comparar de un vistazo lo que devuelve ChatGPT.
"""
from __future__ import annotations

import textwrap
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "docs" / "guias_sprites"
OUT.mkdir(parents=True, exist_ok=True)

CELL_W, CELL_H = 300, 250
GAP = 10
MARGIN = 30
HEADER = 118
FOOTER = 92

FONT_DIR = Path("C:/Windows/Fonts")
def font(name: str, size: int):
    for candidate in (FONT_DIR / name, FONT_DIR / "consola.ttf", FONT_DIR / "arial.ttf"):
        try:
            return ImageFont.truetype(str(candidate), size)
        except Exception:
            continue
    return ImageFont.load_default()

F_TITLE = font("consolab.ttf", 26)
F_SUB = font("consola.ttf", 15)
F_ROW = font("consolab.ttf", 14)
F_CELL = font("consolab.ttf", 14)
F_DETAIL = font("consola.ttf", 12)
F_FOOT = font("consola.ttf", 13)

PALETTE = [
    ("hueso", "#e8e2d2"), ("cian", "#78d8c2"), ("cian claro", "#b9e5d3"),
    ("azul", "#78869a"), ("cobre", "#d19a62"), ("cobre oscuro", "#ad7150"),
    ("coral", "#c66c68"), ("coral oscuro", "#a84e58"), ("tinta", "#111728"),
    ("panel", "#171e30"), ("verde", "#a7c8ae"), ("oliva", "#a9b887"),
]

BG = (8, 13, 26, 255)
CARD = (17, 23, 40, 255)
BORDER = (42, 53, 80, 255)
CYAN = (120, 216, 194, 255)
BONE = (232, 226, 210, 255)
MUTED = (156, 169, 180, 255)
COPPER = (209, 154, 98, 255)
CORAL = (198, 108, 104, 255)


def wrap(text: str, width: int) -> list[str]:
    return textwrap.wrap(text, width=width) or [""]


def make_guide(filename: str, title: str, subtitle: str, row_labels: list[str],
               rows: list[list[tuple[str, str]]], column_labels: list[str] | None = None,
               accent=CYAN) -> Path:
    cols = 4
    width = MARGIN * 2 + cols * CELL_W + (cols - 1) * GAP
    height = HEADER + len(rows) * (CELL_H + GAP) + FOOTER
    im = Image.new("RGBA", (width, height), BG)
    d = ImageDraw.Draw(im)

    d.text((MARGIN, 18), title, font=F_TITLE, fill=accent)
    d.text((MARGIN, 54), subtitle, font=F_SUB, fill=MUTED)

    for r, row in enumerate(rows):
        top = HEADER + r * (CELL_H + GAP)
        d.text((MARGIN, top - 20), row_labels[r], font=F_ROW, fill=COPPER)
        for c, (label, detail) in enumerate(row):
            left = MARGIN + c * (CELL_W + GAP)
            box = (left, top, left + CELL_W, top + CELL_H)
            d.rounded_rectangle(box, radius=6, fill=CARD, outline=BORDER, width=2)
            # Numero de celda
            badge = f"{r + 1}.{c + 1}"
            d.rectangle((left + 8, top + 8, left + 52, top + 30), fill=(28, 38, 62, 255))
            d.text((left + 14, top + 11), badge, font=F_CELL, fill=accent)
            # Etiqueta
            d.text((left + 60, top + 10), label, font=F_CELL, fill=BONE)
            # Detalle
            y = top + 42
            for line in wrap(detail, 38):
                d.text((left + 12, y), line, font=F_DETAIL, fill=MUTED)
                y += 17
            # Marca de columna de animacion
            if column_labels:
                d.text((left + CELL_W - 42, top + CELL_H - 24), column_labels[c],
                       font=F_DETAIL, fill=(106, 96, 108, 255))

    # Pie de paleta
    fy = height - FOOTER + 18
    d.text((MARGIN, fy - 4), "PALETA:", font=F_ROW, fill=CYAN)
    x = MARGIN + 78
    for name, hexv in PALETTE:
        d.rectangle((x, fy - 2, x + 18, fy + 16), fill=hexv, outline=(60, 70, 96, 255))
        d.text((x + 24, fy), f"{name} {hexv}", font=F_FOOT, fill=MUTED)
        x += 24 + d.textlength(f"{name} {hexv}", font=F_FOOT) + 22
        if x > width - 240:
            x = MARGIN + 78
            fy += 26

    path = OUT / filename
    im.save(path, optimize=True)
    return path


# ---------------------------------------------------------------- Hoja 1
make_guide(
    "01_proyectiles.png",
    "HOJA 1 - PROYECTILES, IMPACTOS Y RECOGIBLES",
    "Rejilla 4x4 - celda final 64 px - atlas combat.png (256x256) - fondo magenta #FF00FF",
    [
        "FILA 1 - BALAS DEL JUGADOR (APUNTAN A LA DERECHA)",
        "FILA 2 - BALAS ENEMIGAS (SIMETRIA RADIAL)",
        "FILA 3 - IMPACTOS (UN CUADRO)",
        "FILA 4 - RECOGIBLES (UN CUADRO)",
    ],
    [
        [("PULSO", "Bala normal. Horizontal, cian + hueso, aletas azules. 80% x 45%."),
         ("ABANICO", "Disparo ancho. Media luna horizontal, cobre + hueso. 75% x 50%."),
         ("LANZA", "Perforante. Aguja horizontal larga, cian/azul, punta hueso. 85% x 25%."),
         ("BUSCADOR", "Dirigido. Misil horizontal, ojo cian, aletas cobre. 70% x 45%.")],
        [("ESPORA", "Tono 1. Orbe hueso/oliva con poros oscuros. 60% x 60%."),
         ("CISTE", "Tono 2. Orbe radial con puas, cian/azul. 65% x 65%."),
         ("DARDO", "Dirigido. Horizontal, punta a la derecha, azul/cobre. 75% x 28%."),
         ("CORAZA", "Tono 3. Orbe blindado coral/cobre. 65% x 65%.")],
        [("CHISPA", "Estrella de 4 puntas cian/hueso. 50% x 50%."),
         ("ESCOMBROS", "Trozos de cobre y hueso saliendo del centro. 65% x 65%."),
         ("ONDA", "Tres anillos cian concentricos. 65% x 65%."),
         ("SALPICADURA", "Coagulos coral/azul/hueso. 65% x 65%.")],
        [("CHATARRA", "Placa de cobre doblada con remaches. 55% x 55%."),
         ("REPARACION", "Capsula hueso con cruz cian. 45% x 65%."),
         ("PODER", "Cristal cian en garra de cobre. 50% x 65%."),
         ("ENJAMBRE", "Capsula oscura con ventana verde. 55% x 65%.")],
    ],
)

# ---------------------------------------------------------------- Hoja 2
make_guide(
    "02_explosiones.png",
    "HOJA 2 - EXPLOSIONES ANIMADAS",
    "Rejilla 4x4 - cada FILA es una animacion de 4 fotogramas - atlas effects-explosions.png",
    [
        "FILA 1 - EXPLOSION PEQUENA (ENEMIGO COMUN)",
        "FILA 2 - EXPLOSION GRANDE (JEFE / GUARDIAN)",
        "FILA 3 - IMPACTO EN ARMADURA ENEMIGA",
        "FILA 4 - FOGONAZO DE CANON / CARGA",
    ],
    [
        [("F1 NUCLEO", "Hueso + destello cian, 6 puas cortas."),
         ("F2 BOLA", "Coral + cobre, compacta."),
         ("F3 ANILLO", "Anillo cian + escombros cobre/hueso."),
         ("F4 BRASAS", "Chispas y humo oscuro. Casi vacio.")],
        [("F1 NUCLEO", "Nucleo enorme hueso, cruz cian, borde coral."),
         ("F2 BOLA", "Fuego estratificado coral/cobre/oscuro."),
         ("F3 ONDAS", "Doble onda cian/azul + escombros."),
         ("F4 COLAPSO", "Humo oscuro + brasas + ultima chispa.")],
        [("F1 CONTACTO", "Destello hueso sobre cobre."),
         ("F2 CHISPAS", "Chispas radiales cobre/cian."),
         ("F3 GRIETA", "Placa agrietada, lineas oscuras."),
         ("F4 ESQUIRLAS", "Esquirlas separandose y apagandose.")],
        [("F1 CHISPA", "Punto de hueso en el centro."),
         ("F2 FLOR", "Flor de 4 petalos cian."),
         ("F3 ESTRELLA", "Estrella grande cian claro + hueso."),
         ("F4 BRASAS", "Brasas cobre/cian que se apagan.")],
    ],
    column_labels=["F1", "F2", "F3", "F4"],
    accent=CORAL,
)

# ---------------------------------------------------------------- Hoja 3
make_guide(
    "03_energia.png",
    "HOJA 3 - ENERGIA, ESCUDOS Y EVASION",
    "Rejilla 4x4 - cada FILA es una animacion de 4 fotogramas - atlas effects-energy.png",
    [
        "FILA 1 - ESCUDO DEL JUGADOR IMPACTADO",
        "FILA 2 - PULSO EMP / CONTENCION",
        "FILA 3 - ESTELA DE EVASION (DASH)",
        "FILA 4 - SINGULARIDAD / POZO",
    ],
    [
        [("F1 CONTACTO", "Destello hueso en el borde del escudo."),
         ("F2 ARCO", "Arco cian sobre anillo azul."),
         ("F3 GRIETAS", "Anillo completo con grietas cian claro."),
         ("F4 DISOLUCION", "El anillo se disuelve en particulas.")],
        [("F1 PUNTO", "Punto blanco hueso."),
         ("F2 ANILLO", "Anillo cian fino + 4 arcos electricos."),
         ("F3 DESCARGA", "Anillo grueso cian/azul con descargas."),
         ("F4 APAGADO", "Anillo tenue que se abre y se apaga.")],
        [("F1 CONTORNO", "Silueta de nave solo con contorno hueso."),
         ("F2 RELLENO", "Silueta cian con lineas de velocidad."),
         ("F3 ESTELA", "Estela alargada cian/azul, 3 lineas."),
         ("F4 RESTOS", "Restos de estela en cian apagado.")],
        [("F1 PUNTO", "Punto oscuro + aro coral."),
         ("F2 ESPIRAL", "Espiral de 2 brazos coral/cobre."),
         ("F3 POZO", "Espiral completa + aro cian + centro negro."),
         ("F4 DISOLUCION", "Aro exterior deshaciendose.")],
    ],
    column_labels=["F1", "F2", "F3", "F4"],
    accent=(185, 229, 211, 255),
)

# ---------------------------------------------------------------- Hoja 4
make_guide(
    "04_ui_iconos.png",
    "HOJA 4 - ICONOS DE HUD",
    "Rejilla 4x4 - celda final 64 px - atlas ui-icons.png - legibles a 24 px",
    [
        "FILA 1 - ESTADO DEL PILOTO",
        "FILA 2 - CONTROLES",
        "FILA 3 - INFORMACION",
        "FILA 4 - RUTAS DE SALIDA",
    ],
    [
        [("VIDA", "Corazon organico o capsula, coral + hueso."),
         ("ESCUDO", "Placa hexagonal hueso con nucleo cian."),
         ("CHATARRA", "Tuerca/placa de cobre con remaches."),
         ("GRAZE", "Tres esquirlas cian rozando un arco hueso.")],
        [("FOCO", "Reticula de 4 esquinas cian + punto hueso."),
         ("EVASION", "Doble chevron cian + estela azul."),
         ("AUDIO ON", "Altavoz hueso con ondas cian."),
         ("AUDIO OFF", "Mismo altavoz + barra coral diagonal.")],
        [("PAUSA", "Dos barras hueso en marco cobre."),
         ("PUNTOS", "Estrella/insignia cobre con centro cian."),
         ("AMENAZA", "Ojo de KRAKEN hueso con iris coral."),
         ("NODO", "Hexagono azul con nucleo cian y 3 puntos.")],
        [("REPARACION", "Cruz cian dentro de circulo hueso."),
         ("RUPTURA", "Rayo coral partiendo placa azul."),
         ("MEMORIA", "Tres arcos concentricos cian."),
         ("DESCARGA", "Espiral descendente cobre/coral.")],
    ],
)

# ---------------------------------------------------------------- Hoja 5
make_guide(
    "05_ui_poderes_1.png",
    "HOJA 5 - ICONOS DE PODERES (1/2)",
    "Rejilla 4x4 - 16 poderes en el orden de NK.POWERUP_ORDER - atlas ui-powers-1.png",
    ["FILA 1 - PODERES 01-04", "FILA 2 - PODERES 05-08",
     "FILA 3 - PODERES 09-12", "FILA 4 - PODERES 13-16"],
    [
        [("RAPIDA", "Tres chevrones o rayos apilados, cian."),
         ("TRIPLE", "Tres proyectiles divergiendo, cobre/cian."),
         ("ESCUDO", "Placa hexagonal hueso + nucleo cian."),
         ("VIDA", "Corazon organico o capsula coral/hueso.")],
        [("EMP", "Anillo con 4 arcos electricos cian."),
         ("REPARACION", "Cruz cian dentro de circulo hueso."),
         ("PRISMA", "Triangulo que divide un haz en tres."),
         ("PERFORANTE", "Flecha atravesando una placa.")],
        [("PUNTERIA", "Reticula con punto central cian."),
         ("DRON", "Capsula companera con un ojo."),
         ("LASER", "Barra de haz enfocado con emisor."),
         ("CADENA", "Anillos enlazados con un arco.")],
        [("IMAN", "Imam en U con polos cobre/coral."),
         ("ESPEJO", "Dos esquirlas simetricas enfrentadas."),
         ("SOBRECARGA", "Turbina/engranaje con un rayo."),
         ("DIRIGIDO", "Flecha curva con un ojo.")],
    ],
)

# ---------------------------------------------------------------- Hoja 6
make_guide(
    "06_ui_poderes_2.png",
    "HOJA 6 - ICONOS DE PODERES (2/2)",
    "Rejilla 4x4 - 14 poderes + 2 celdas VACIAS (fila 4, columnas 3 y 4)",
    ["FILA 1 - PODERES 17-20", "FILA 2 - PODERES 21-24",
     "FILA 3 - PODERES 25-28", "FILA 4 - PODERES 29-30 + VACIAS"],
    [
        [("CAMARA LENTA", "Reloj de arena con gota viscosa."),
         ("SINGULARIDAD", "Espiral negra con aro coral."),
         ("ECO", "Tres arcos concentricos cian."),
         ("MICELIO", "Filamentos ramificados con esporas.")],
        [("NUDO", "Nudo de tejido hueso/cobre."),
         ("VELO MUCOSO", "Membrana que gotea, verde/cian."),
         ("SENUELO", "Silueta duplicada translucida."),
         ("BRANQUIA", "Aletas branquiales cian/verde.")],
        [("HILO", "Aguja con hilo cobre/hueso."),
         ("NACAR", "Placas de concha superpuestas."),
         ("SONDA", "Ojo sobre un tripode cobre/cian."),
         ("ECLOSION", "Racimo de huevos con larvas.")],
        [("PASO ORACULO", "Huella con un ojo azul/cian."),
         ("SINAPSIS", "Nodo nervioso con chispas."),
         ("VACIA", "Solo magenta #FF00FF. Ningun dibujo."),
         ("VACIA", "Solo magenta #FF00FF. Ningun dibujo.")],
    ],
    accent=(167, 200, 174, 255),
)

print("Guias generadas en", OUT)
for p in sorted(OUT.glob("*.png")):
    print(" -", p.name)
