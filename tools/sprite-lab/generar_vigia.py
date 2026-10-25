"""Genera los 16 sprites de VIGIA (4 estados x 4 frames) en el nuevo estilo pixel art.
Estilos:
  idle    (fila 0): ojo quieto, parpadeo sutil, pupila normal
  warning (fila 1): ojo abierto, pupilas contraidas, luz cobre alrededor
  attack  (fila 2): ojo cerrado en grieta, pupilas dilatadas, energia
  damaged (fila 3): ojo magullado, grietas, color oscuro
"""
import math
from pathlib import Path
from PIL import Image, ImageDraw

RAIZ = Path(__file__).resolve().parents[1]
DESTINO = RAIZ / "nuevos_sprites" / "jefes_revisar" / "vigia"
DESTINO.mkdir(parents=True, exist_ok=True)

PALETA = {
    "hueso": "#e8e2d2",
    "cian": "#78d8c2",
    "azul": "#78869a",
    "cobre": "#d19a62",
    "coral": "#c66c68",
    "oscuro": "#111728",
    "panel": "#171e30",
    "muta": "#9ca9b4",
    "violeta": "#6a606c",
    "verde": "#a7c8ae",
    "negro_casco": "#080d1a",
}

def C(nombre):
    return PALETA[nombre]

def dilatar(color_hex, factor=0.5):
    """Aclara un color hacia blanco segun factor (0..1)."""
    r = int(color_hex[1:3], 16); g = int(color_hex[3:5], 16); b = int(color_hex[5:7], 16)
    r = int(r + (255 - r) * factor); g = int(g + (255 - g) * factor); b = int(b + (255 - b) * factor)
    return (r, g, b, 255)

def oscurecer(color_hex, factor=0.5):
    r = int(color_hex[1:3], 16); g = int(color_hex[3:5], 16); b = int(color_hex[5:7], 16)
    r = int(r * (1 - factor)); g = int(g * (1 - factor)); b = int(b * (1 - factor))
    return (r, g, b, 255)

def draw_ojo(d, cx, cy, rx, ry, estado, frame, t):
    """Dibuja el ojo completo en una posicion."""
    # Cuerpo del ojo (manto)
    manto = oscurecer(C("hueso"), 0.12)
    d.ellipse([cx - rx, cy - ry, cx + rx, cy + ry], fill=manto)
    # Sombra inferior para volumen
    sombra_ellipse = oscurecer(C("hueso"), 0.35)
    d.ellipse([cx - rx * 0.75, cy + ry * 0.1, cx + rx * 0.75, cy + ry * 1.05], fill=sombra_ellipse)

    # Pupila / nucleo
    if estado == "idle":
        # Parpadeo sutil en frame 3
        cerrado = frame == 3
        if cerrado:
            d.rectangle([cx - rx * 0.5, cy - ry * 0.18, cx + rx * 0.5, cy + ry * 0.18], fill=C("oscuro"))
        else:
            pr = rx * (0.30 + 0.04 * math.sin(t * 4))
            d.ellipse([cx - pr, cy - pr, cx + pr, cy + pr], fill=C("oscuro"))
            # Reflejo
            d.ellipse([cx - pr * 0.35, cy - pr * 0.35, cx - pr * 0.15, cy - pr * 0.15], fill=C("hueso"))

    elif estado == "warning":
        # Pupilas contraidas, ojo abierto
        pr = rx * 0.18
        d.ellipse([cx - pr, cy - pr, cx + pr, cy + pr], fill=C("oscuro"))
        # Anillo cobre alrededor
        d.ellipse([cx - rx * 0.85, cy - ry * 0.85, cx + rx * 0.85, cy + ry * 0.85], outline=C("cobre"), width=2)
        # Brillo cobre
        d.arc([cx - rx * 0.6, cy - ry * 0.6, cx + rx * 0.6, cy + ry * 0.6], start=200, end=340, fill=dilatar(C("cobre"), 0.6), width=2)

    elif estado == "attack":
        # Ojo cerrado en grieta (pupila grande, ojo casi cerrado)
        grieta_altura = ry * 0.12 + ry * 0.06 * math.sin(t * 6)
        d.rectangle([cx - rx * 0.65, cy - grieta_altura / 2, cx + rx * 0.65, cy + grieta_altura / 2], fill=C("oscuro"))
        # Energia autour
        brillo = 3 + 2 * math.sin(t * 8)
        d.ellipse([cx - rx * 1.05 - brillo, cy - ry * 1.05 - brillo, cx + rx * 1.05 + brillo, cy + ry * 1.05 + brillo],
                  outline=dilatar(C("cobre"), 0.5), width=2)

    elif estado == "damaged":
        # Pupila irregular, magullado
        pr = rx * 0.25
        d.ellipse([cx - pr, cy - pr, cx + pr, cy + pr], fill=C("oscuro"))
        # Grieta en el ojo
        d.line([cx - rx * 0.5, cy - ry * 0.2, cx + rx * 0.5, cy + ry * 0.2], fill=C("coral"), width=2)
        d.line([cx - rx * 0.4, cy + ry * 0.1, cx + rx * 0.4, cy - ry * 0.1], fill=C("coral"), width=1)
        # Magullon inferior
        d.ellipse([cx + rx * 0.35, cy + ry * 0.2, cx + rx * 0.65, cy + ry * 0.5], fill=oscurecer(C("coral"), 0.3))

def generar_estado(estado, frame, tamano=64):
    """Genera un sprite individual."""
    img = Image.new("RGBA", (tamano, tamano), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    cx = tamano / 2
    cy = tamano / 2 - 2  # ligeramente arriba del centro
    rx = tamano * 0.28
    ry = tamano * 0.34

    # Brillo ambiental segun estado
    if estado in ("warning", "attack"):
        brillo = 4 + 2 * math.sin(frame * 1.5)
        d.ellipse([cx - rx * 1.15 - brillo, cy - ry * 1.15 - brillo,
                   cx + rx * 1.15 + brillo, cy + ry * 1.15 + brillo],
                  outline=dilatar(C("cobre"), 0.4), width=1)

    draw_ojo(d, cx, cy, rx, ry, estado, frame, frame * 0.5)

    # Linea central de cobre (espina)
    if estado == "warning":
        d.line([cx, cy - ry * 0.9, cx, cy + ry * 0.9], fill=C("cobre"), width=1)

    # Marca de identificacion en esquina (estado)
    d.rectangle([2, 2, 10, 6], fill=C("oscuro"))

    return img

def generar_todos():
    estados = ["idle", "warning", "attack", "damaged"]
    for fila, estado in enumerate(estados):
        for col in range(4):
            img = generar_estado(estado, col, tamano=64)
            nombre = f"vigia_{estado}_{col:02d}.png"
            img.save(DESTINO / nombre)

    # Hoja de contacto 4x4 ampliada
    hoja = Image.new("RGBA", (64 * 4 + 5 * 3, 64 * 4 + 5 * 3), (10, 14, 26, 255))
    for fila, estado in enumerate(estados):
        for col in range(4):
            img = Image.open(DESTINO / f"vigia_{estado}_{col:02d}.png")
            hoja.paste(img, (col * 67 + 3, fila * 67 + 3), img)
    hoja = hoja.resize((hoja.width * 4, hoja.height * 4), Image.NEAREST)
    hoja.save(DESTINO / "_contacto_vigia.png")
    print("OK ->", DESTINO)

if __name__ == "__main__":
    generar_todos()