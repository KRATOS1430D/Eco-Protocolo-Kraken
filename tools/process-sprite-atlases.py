from __future__ import annotations

import colorsys
import json
from pathlib import Path
from PIL import Image, ImageFilter, ImageChops


ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "assets" / "sprites" / "source"
FRAMES = ROOT / "assets" / "sprites" / "frames"
ATLASES = ROOT / "assets" / "sprites" / "atlases"
FRAMES.mkdir(parents=True, exist_ok=True)
ATLASES.mkdir(parents=True, exist_ok=True)


def transparent_magenta(image: Image.Image) -> Image.Image:
    rgba = image.convert("RGBA")
    pixels = rgba.load()
    for y in range(rgba.height):
        for x in range(rgba.width):
            r, g, b, a = pixels[x, y]
            # Tolerates JPEG color spill around the key without eating teal/copper art.
            vivid_key = r > 155 and b > 125 and g < 125 and r - g > 65 and b - g > 40
            compressed_key_fringe = r > 75 and b > 60 and g < min(r, b) * .62 and abs(r - b) < 80
            if vivid_key or compressed_key_fringe:
                pixels[x, y] = (r, g, b, 0)
    return rgba


def recolor_echo(cell: Image.Image, row: int) -> Image.Image:
    """Lleva el eco a menta (filas 1-2) o cobre (fila 3) sin perder el tramado."""
    pixels = cell.load()
    target_hue = .47 if row < 2 else .06
    for y in range(cell.height):
        for x in range(cell.width):
            r, g, b, a = pixels[x, y]
            if not a:
                continue
            h, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
            if s < .18:
                continue
            if .10 <= h <= .98:
                # Cian, azul, violeta y magenta: todos son senal, no decoracion.
                nr, ng, nb = colorsys.hsv_to_rgb(target_hue, min(s, .52), min(v, .90))
            else:
                # Coral del fogonazo: se conserva, solo se apaga.
                nr, ng, nb = colorsys.hsv_to_rgb(h, min(s, .62), min(v, .94))
            pixels[x, y] = (round(nr * 255), round(ng * 255), round(nb * 255), a)
    return cell


def normalize_cell(source: Image.Image, box: tuple[int, int, int, int], *,
                   inset: int = 0, crop_top: float = 0, crop_bottom: float = 0,
                   output_size: int = 128, dark_scene: str | None = None,
                   fixed: bool = False, echo_row: int | None = None) -> Image.Image:
    x0, y0, x1, y1 = box
    cell = source.crop((x0 + inset, y0 + inset, x1 - inset, y1 - inset))
    w, h = cell.size
    top = round(h * crop_top)
    bottom = round(h * crop_bottom)
    if top or bottom:
        cell = cell.crop((0, top, w, max(top + 1, h - bottom)))
    if dark_scene == "neutral-scene":
        # La pose de colapso está apoyada en el suelo; descarta el cielo de
        # escena de la celda antes de extraer el cuerpo abatido.
        cell = cell.crop((0, round(cell.height * .34), cell.width, cell.height))
    cell = transparent_magenta(cell)
    if echo_row is not None:
        cell = recolor_echo(cell, echo_row)
    if fixed:
        # Los ecos conservan su posicion y su escala entre poses; el cuadro de
        # disolucion debe quedar pequeno, no estirarse hasta el borde.
        return cell.resize((output_size, output_size), Image.Resampling.NEAREST)
    if dark_scene:
        # The last two LEVIATÁN poses were rendered on dark scenery instead of magenta.
        # Keep the blue, teal, copper and bone palette, then grow it by one pixel to retain
        # its ink outline while dropping neutral scenery connected around the body.
        rgb = cell.convert("RGB")
        mask = Image.new("L", cell.size, 0)
        src, dst = rgb.load(), mask.load()
        for y in range(cell.height):
            for x in range(cell.width):
                r, g, b = src[x, y]
                purple_scene = (dark_scene == "purple-scene" and r > g * 1.25 and b > g * 1.2 and abs(r - b) < 55)
                colored = (max(r, g, b) - min(r, g, b) >= 13 and
                           ((b > r * 1.16 and b > g * .92) or
                            (g > r * 1.18 and b > r * 1.15) or
                            (r > g * 1.18 and r > b * .90))) and not purple_scene
                if dark_scene == "neutral-scene":
                    # El fondo del tercer cuadro es gris carbón: conserva tonos
                    # propios de placas y tentáculos, no la textura neutra.
                    colored = ((b - r > 18 and b - g > 8) or
                               (g - r > 12 and b - r > 12) or
                               (r - g > 15 and r - b > 8) or
                               min(r, g, b) > 155)
                bone = r > 105 and g > 95 and b > 70
                keep_material = colored or (bone and dark_scene == "purple-scene")
                if cell.getpixel((x, y))[3] > 0 and keep_material:
                    dst[x, y] = 255
        # El generador puso escenario en las dos poses finales. Para la tercera
        # celda retenemos materiales del Kraken y expandimos sus sombras; para
        # la cuarta retiramos el fondo violeta sin usar la escena como silueta.
        if dark_scene == "purple-scene":
            for y in range(cell.height):
                for x in range(cell.width):
                    r, g, b = src[x, y]
                    if r < 125 and b < 120 and r > g * 1.28 and b > g * 1.22 and abs(r - b) < 34:
                        dst[x, y] = 0
            mask = mask.filter(ImageFilter.MaxFilter(5))
        else:
            mask = mask.filter(ImageFilter.MaxFilter(5))
        cell.putalpha(ImageChops.multiply(cell.getchannel("A"), mask))
        if dark_scene == "neutral-scene":
            # Elimina los negros/grises del set que la máscara de materiales
            # todavía toca cerca del cuerpo; el azul y cobre del Kraken quedan.
            alpha = cell.getchannel("A")
            ap = alpha.load()
            for y in range(cell.height):
                for x in range(cell.width):
                    r, g, b = src[x, y]
                    if max(r, g, b) < 64 and max(r, g, b) - min(r, g, b) < 16:
                        ap[x, y] = 0
            cell.putalpha(alpha)
    alpha = cell.getchannel("A")
    bbox = alpha.getbbox()
    if not bbox:
        return Image.new("RGBA", (output_size, output_size), (0, 0, 0, 0))
    art = cell.crop(bbox)
    # Keep a consistent margin so sprite poses do not jump in size between cells.
    inner = output_size - 12
    scale = min(inner / art.width, inner / art.height)
    art = art.resize((max(1, round(art.width * scale)), max(1, round(art.height * scale))), Image.Resampling.NEAREST)
    frame = Image.new("RGBA", (output_size, output_size), (0, 0, 0, 0))
    frame.alpha_composite(art, ((output_size - art.width) // 2, (output_size - art.height) // 2))
    return frame


def save_grid(source_name: str, output_name: str, cols: int, rows: int,
              inset: int = 0, crop_top: float = 0, crop_bottom: float = 0,
              output_size: int = 128, dark_cells: set[tuple[int, int]] | None = None,
              fixed: bool = False, echo_rows: bool = False,
              rotate_rows: dict[int, int] | None = None) -> list[str]:
    # Conserva el alfa de las hojas PNG ya recortadas. Convertir a RGB aquí
    # rellena sus píxeles transparentes con negro y convierte a los modelos,
    # especialmente VIGÍA, en cuadrados opacos dentro del atlas final.
    source = Image.open(SOURCE / source_name).convert("RGBA")
    names: list[str] = []
    for row in range(rows):
        for col in range(cols):
            x0 = round(source.width * col / cols)
            x1 = round(source.width * (col + 1) / cols)
            y0 = round(source.height * row / rows)
            y1 = round(source.height * (row + 1) / rows)
            frame = normalize_cell(source, (x0, y0, x1, y1), inset=inset,
                                   crop_top=crop_top, crop_bottom=crop_bottom,
                                   output_size=output_size,
                                   fixed=fixed, echo_row=(row if echo_rows else None),
                                   dark_scene=("neutral-scene" if (row, col) == (3, 2) else "purple-scene" if (row, col) == (3, 3) else None) if dark_cells else None)
            if rotate_rows and row in rotate_rows:
                frame = frame.rotate(rotate_rows[row], expand=False)
            name = f"{output_name}-r{row + 1}c{col + 1}.png"
            frame.save(FRAMES / name, optimize=True)
            names.append(name)
    return names


manifest: dict[str, object] = {"frameSize": 128, "sets": {}}
set_specs: dict[str, tuple[list[str], int, int, int]] = {}

# The common and resistant atlases are four rows of four animation poses.
set_specs["common"] = (save_grid("enemigos_comunes_atlas.png", "common", 4, 4, output_size=128), 4, 4, 128)
set_specs["resistant"] = (save_grid("resistant_atlas_v2.png", "resistant", 4, 4,
                                      output_size=128, rotate_rows={2: 180}), 4, 4, 128)
# Ecos: 4 poses por fila (deriva, salva, ruido, disolucion) y una fila por eco.
set_specs["echoes"] = (save_grid("ecos_atlas.png", "echoes", 4, 3,
                                  output_size=160, fixed=True, echo_rows=True), 4, 3, 160)
# Five rows in the special-enemy sheet; headings/captions occupy the top and bottom edges.
set_specs["special"] = (save_grid("enemigos_especiales_desbloqueables_atlas.png", "special", 4, 5,
                                   inset=5, crop_top=.105, crop_bottom=.18, output_size=128), 4, 5, 128)
# Combat atlas is a four-by-four inventory of independent projectiles, impacts, and drops.
set_specs["combat"] = (save_grid("disparos_impactos_objetos_atlas.png", "combat", 4, 4,
                                  inset=7, output_size=64), 4, 4, 64)

boss_sources = {
    "colmena": ("colmena_atlas.png", .0, .205, 3),
    "taladro": ("taladro_atlas_v3.png", .0, .0, 3),
    "espiral": ("espiral_atlas.png", .0, .205, 3),
    "carronero": ("carronero_atlas.png", .0, .205, 3),
    "geminis": ("geminis_atlas_v2.png", .0, .0, 3),
    "forja": ("forja_atlas_v2.png", .0, .0, 3),
    "cancerbero": ("cancerbero_atlas.png", .0, .0, 3),
    # ORACULO: la hoja trae una rejilla oscura de 2 px en los bordes de celda.
    "oraculo": ("oraculo_atlas_v2.png", .0, .0, 4),
    # LEVIATÁN v2: hoja limpia sobre magenta uniforme, sin rótulos ni rejilla.
    # Ya no necesita el parche de celdas con escenario oscuro que usaba la v1.
    "leviatan": ("leviatan_atlas_v2.png", .0, .0, 3),
}
for name, (source_name, crop_top, crop_bottom, inset) in boss_sources.items():
    set_specs[f"boss-{name}"] = (save_grid(source_name, f"boss-{name}", 4, 4,
                                             inset=inset, crop_top=crop_top,
                                             crop_bottom=crop_bottom, output_size=160), 4, 4, 160)

# Existing VIGÍA atlas has no captions: preserve all sixteen source frames and its larger detail.
set_specs["boss-vigia"] = (save_grid("vigia_atlas.png", "boss-vigia", 4, 4,
                                      output_size=160), 4, 4, 160)

# Guardian CÁMARA VESTIGIAL: hoja de 4 x 1 (una fila, cuatro poses: latido, aviso, descarga, colapso).
set_specs["guardian-vestigial"] = (save_grid("guardian_vestigial_atlas.png", "guardian-vestigial", 4, 1,
                                              inset=3, output_size=128), 4, 1, 128)

def normalize_ship(source_name: str, rotate, output_size: int = 160) -> Image.Image:
    im = Image.open(SOURCE / source_name).convert("RGBA")
    im = transparent_magenta(im)
    # La marca de agua de las hojas generadas queda aislada en la esquina inferior derecha.
    w, h = im.size
    px = im.load()
    for y in range(max(0, h - 96), h):
        for x in range(max(0, w - 96), w):
            r, g, b, a = px[x, y]
            px[x, y] = (r, g, b, 0)
    if rotate is not None:
        im = im.transpose(rotate)
    bbox = im.getchannel("A").getbbox()
    if not bbox:
        return Image.new("RGBA", (output_size, output_size), (0, 0, 0, 0))
    art = im.crop(bbox)
    inner = output_size - 12
    scale = min(inner / art.width, inner / art.height)
    art = art.resize((max(1, round(art.width * scale)), max(1, round(art.height * scale))), Image.Resampling.NEAREST)
    frame = Image.new("RGBA", (output_size, output_size), (0, 0, 0, 0))
    frame.alpha_composite(art, ((output_size - art.width) // 2, (output_size - art.height) // 2))
    return frame


# Naves del jugador: las hojas llegan de perfil y se orientan hacia arriba.
# vega/titan/espectro miran a la izquierda (giro horario); aurora/quasar a la derecha (antihorario).
ship_jobs = [
    ("vega", "nave-vega.jpg", Image.Transpose.ROTATE_270),
    ("titan", "nave-titan.jpg", Image.Transpose.ROTATE_270),
    ("specter", "nave-espectro.jpg", Image.Transpose.ROTATE_270),
    ("aurora", "nave-aurora.jpg", Image.Transpose.ROTATE_90),
    ("quasar", "nave-quasar.jpg", Image.Transpose.ROTATE_90),
    ("nova", "nave-nova.png", None),
]
ship_frames: list[str] = []
for name, source_name, rotation in ship_jobs:
    frame = normalize_ship(source_name, rotation)
    filename = f"ship-{name}.png"
    frame.save(FRAMES / filename, optimize=True)
    ship_frames.append(filename)
set_specs["ships"] = (ship_frames, 3, 2, 160)

for set_name, (frames, cols, rows, size) in set_specs.items():
    atlas = Image.new("RGBA", (cols * size, rows * size), (0, 0, 0, 0))
    for index, filename in enumerate(frames):
        frame = Image.open(FRAMES / filename).convert("RGBA")
        atlas.alpha_composite(frame, ((index % cols) * size, (index // cols) * size))
    atlas_path = ATLASES / f"{set_name}.png"
    atlas.save(atlas_path, optimize=True)
    manifest["sets"][set_name] = {"file": f"assets/sprites/atlases/{set_name}.png",
                                  "columns": cols, "rows": rows,
                                  "frameSize": size, "frames": len(frames)}

(FRAMES / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")
print(f"Prepared {sum(spec[0].__len__() for spec in set_specs.values())} transparent frames and {len(set_specs)} atlases")
