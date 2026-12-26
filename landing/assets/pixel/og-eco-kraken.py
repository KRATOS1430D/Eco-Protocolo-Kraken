"""Genera la imagen social 1200x630 de la landing a partir de la lamina pixel."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
W, H = 1200, 630
BG = "#080d1a"
SCENE = HERE / "portada-leviatan.png"

def font(names, size):
    for name in names:
        p = Path("C:/Windows/Fonts") / name
        if p.exists():
            try:
                return ImageFont.truetype(str(p), size)
            except OSError:
                pass
    return ImageFont.load_default()

mono_b = font(["consolab.ttf", "consola.ttf"], 22)
mono_s = font(["consola.ttf"], 20)
title = font(["segoeuib.ttf", "arialbd.ttf"], 122)
sub = font(["consolab.ttf", "consola.ttf"], 30)
lead = font(["segoeuib.ttf", "arialbd.ttf"], 30)
small = font(["consola.ttf"], 18)

img = Image.new("RGB", (W, H), BG)
d = ImageDraw.Draw(img)

# Cuadricula tenue de fondo
for x in range(0, W, 60):
    d.line([(x, 0), (x, H)], fill="#101a2e", width=1)
for y in range(0, H, 60):
    d.line([(0, y), (W, y)], fill="#101a2e", width=1)

# Lamina pixel a 3x (pixelado nitido) ocupando el lado derecho
if SCENE.exists():
    scene = Image.open(SCENE).convert("RGB")
    sw, sh = scene.size
    factor = max(W // sw + 1, H // sh + 1)
    scene = scene.resize((sw * factor, sh * factor), Image.NEAREST)
    img.paste(scene, (460, (H - scene.height) // 2))

# Degradado izquierdo para leer el texto
overlay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
od = ImageDraw.Draw(overlay)
for x in range(0, 760):
    a = int(255 * max(0.0, min(1.0, (760 - x) / 340.0)))
    od.line([(x, 0), (x, H)], fill=(8, 13, 26, a))
img = Image.alpha_composite(img.convert("RGBA"), overlay).convert("RGB")
d = ImageDraw.Draw(img)

# Marco y textos
d.rectangle([34, 34, W - 34, H - 34], outline="#2e3e5c", width=2)
d.rectangle([34, 34, 40, H - 34], fill="#78d8c2")
d.text((70, 78), "TRANSMISIÓN INTERCEPTADA // SECTOR 5", font=mono_b, fill="#78d8c2")
d.text((62, 112), "ECO", font=title, fill="#e8e2d2")
d.text((70, 246), "PROTOCOLO KRAKEN", font=sub, fill="#78d8c2")
d.text((70, 318), "Una señal no debería", font=lead, fill="#e8e2d2")
d.text((70, 356), "volver. Tú sí.", font=lead, fill="#e8e2d2")
d.text((70, 430), "Bullet hell semanal · Gratis en el navegador", font=mono_s, fill="#9ca9b4")
d.text((70, 470), "10 Nodos · 8 Guardianes · 6 Naves · 4 Finales", font=mono_s, fill="#d19a62")
d.text((70, 562), "kratos1430d.github.io/Eco-Protocolo-Kraken", font=small, fill="#9ca9b4")

out = HERE / "og-eco-kraken.png"
img.save(out, "PNG", optimize=True)
copy_to = ROOT / "assets" / "showcase" / "og-eco-kraken.png"
copy_to.parent.mkdir(parents=True, exist_ok=True)
img.save(copy_to, "PNG", optimize=True)
print("ok", out, out.stat().st_size, "bytes")
