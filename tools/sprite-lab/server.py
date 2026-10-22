"""SPRITE LAB - servidor MCP para el pixel art de Eco - Protocolo Kraken.

Todo el pixel art del juego se puede hacer y rehacer desde aqui, sin pagar
nada: Pillow (MIT) dibuja y el propio pipeline del proyecto empaqueta los
atlases que el juego lee.

El bucle de trabajo es: dibujar -> ver la imagen -> corregir. Por eso todas las
herramientas de dibujo devuelven el PNG: el modelo ve lo que ha dibujado.

Herramientas:
    crear_sprite      lienzo nuevo y transparente
    dibujar_mapa      el mapa de caracteres: la forma de dibujar un sprite entera
    dibujar_forma     punto, linea, rectangulo, elipse o poligono
    operar_sprite     espejar, rotar, trasladar, duplicar, contorno
    ver_sprite        mira el sprite (devuelve la imagen)
    exportar_atlas    empaqueta los sprites en el atlas que el juego lee
    regenerar_atlases vuelve a construir los atlases del proyecto
    paleta_proyecto   los colores del juego
    listar_sprites    que hay dibujado
"""

from __future__ import annotations

import subprocess
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter
from mcp.server.mcpserver import MCPServer
from mcp.server.mcpserver.utilities.types import Image as MCPImage
from mcp.types import ImageContent, TextContent

ROOT = Path(__file__).resolve().parents[2]
SOURCE = ROOT / "assets" / "sprites" / "source"
ATLASES = ROOT / "assets" / "sprites" / "atlases"
FRAMES = ROOT / "assets" / "sprites" / "frames"
SOURCE.mkdir(parents=True, exist_ok=True)
ATLASES.mkdir(parents=True, exist_ok=True)
FRAMES.mkdir(parents=True, exist_ok=True)

# La paleta del juego (css/game.css). El pixel art vive aqui dentro.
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
}

server = MCPServer(
    name="sprite-lab",
    title="Sprite Lab",
    instructions=(
        "Pixel art de Eco - Protocolo Kraken. Dibuja con dibujar_mapa (mapa de "
        "caracteres) o dibujar_forma, y comprueba siempre con ver_sprite: la "
        "herramienta devuelve la imagen. Los sprites van a assets/sprites/source "
        "y los atlas se empaquetan con exportar_atlas."
    ),
)


# ---------------------------------------------------------------- utilidades

def _ruta_segura(nombre: str) -> Path:
    """Resuelve un nombre de sprite dentro de la carpeta source. Nada de rutas libres."""
    limpio = Path(str(nombre).strip().replace("\\", "/"))
    if limpio.is_absolute() or ".." in limpio.parts:
        raise ValueError("nombre de sprite no valido: %s" % nombre)
    if limpio.suffix.lower() not in (".png", ".jpg", ".jpeg"):
        limpio = limpio.with_suffix(".png")
    return SOURCE / limpio


def _abrir(nombre: str) -> Image.Image:
    ruta = _ruta_segura(nombre)
    if not ruta.exists():
        raise ValueError("no existe el sprite: %s" % ruta.name)
    return Image.open(ruta).convert("RGBA")


def _color(valor: str) -> tuple:
    """Convierte '#rrggbb', 'cian' o 'r,g,b' en una tupla RGBA."""
    texto = str(valor).strip()
    if texto in PALETA:
        texto = PALETA[texto]
    if texto.startswith("#"):
        texto = texto[1:]
    if len(texto) == 3:
        texto = "".join(c * 2 for c in texto)
    if "," in texto:
        partes = [int(p) for p in texto.split(",")[:3]]
        return (partes[0], partes[1], partes[2], 255)
    if len(texto) != 6:
        raise ValueError("color no valido: %s" % valor)
    return (int(texto[0:2], 16), int(texto[2:4], 16), int(texto[4:6], 16), 255)


def _png_bytes(imagen: Image.Image) -> bytes:
    import io
    buffer = io.BytesIO()
    imagen.save(buffer, format="PNG")
    return buffer.getvalue()


def _devolver(imagen: Image.Image, escala: int = 4, nota: str = "") -> list[TextContent | ImageContent]:
    """Devuelve el texto y la imagen ampliada (nearest neighbour) para poder verla."""
    if escala < 1:
        escala = 1
    grande = imagen.resize((imagen.width * escala, imagen.height * escala), Image.NEAREST)
    texto = nota or ("%dx%d" % (imagen.width, imagen.height))
    return [texto, MCPImage(data=_png_bytes(grande), format="png")]


def _guardar(imagen: Image.Image, nombre: str) -> Path:
    ruta = _ruta_segura(nombre)
    imagen.save(ruta)
    return ruta


# ------------------------------------------------------------------ outils

@server.tool()
def crear_sprite(nombre: str, ancho: int = 64, alto: int = 64) -> list[TextContent | ImageContent]:
    """Crea un lienzo nuevo, transparente, en assets/sprites/source.

    nombre: el nombre del archivo (sin ruta). Ej: 'nave_quasar'.
    """
    if ancho < 1 or alto < 1 or ancho > 1024 or alto > 1024:
        raise ValueError("tamano fuera de rango")
    imagen = Image.new("RGBA", (int(ancho), int(alto)), (0, 0, 0, 0))
    ruta = _guardar(imagen, nombre)
    return [str(ruta.relative_to(ROOT))] + _devolver(imagen, 4, "creado %dx%d" % (ancho, alto))


@server.tool()
def dibujar_mapa(nombre: str, filas: list[str], leyenda: str = "") -> list[TextContent | ImageContent]:
    """Dibuja un sprite entero con un mapa de caracteres.

    filas: una lista de cadenas, una por fila de pixeles. Cada caracter es un
        pixel: '.' o ' ' es transparente.
    leyenda: pares 'letra=color' separados por espacios, por ejemplo
        "k=#111728 c=#78d8c2 o=#d19a62 .=". El color puede ser un nombre de la
        paleta del juego (hueso, cian, azul, cobre, coral, oscuro...).

    Devuelve la imagen dibujada.
    """
    if not filas:
        raise ValueError("no hay filas")
    alto = len(filas)
    ancho = max(len(f) for f in filas)
    colores: dict[str, tuple] = {}
    for parte in leyenda.split():
        if "=" not in parte:
            continue
        letra, valor = parte.split("=", 1)
        colores[letra] = _color(valor)
    lienzo = Image.new("RGBA", (ancho, alto), (0, 0, 0, 0))
    pixeles = lienzo.load()
    for y, fila in enumerate(filas):
        for x, letra in enumerate(fila):
            if letra in (".", " "):
                continue
            if letra in colores:
                pixeles[x, y] = colores[letra]
    ruta = _guardar(lienzo, nombre)
    return [str(ruta.relative_to(ROOT))] + _devolver(lienzo, 4, "mapa %dx%d" % (ancho, alto))


@server.tool()
def dibujar_forma(nombre: str, forma: str, color: str = "cian", puntos: list = None,
                  x: int = 0, y: int = 0, ancho: int = 0, alto: int = 0, radio: int = 0,
                  relleno: bool = True) -> list[TextContent | ImageContent]:
    """Dibuja una forma sobre un sprite existente.

    forma: 'punto', 'linea', 'rectangulo', 'elipse' o 'poligono'.
    puntos: para 'linea' son [x1,y1,x2,y2]; para 'poligono', la lista de [x,y].
    x, y, ancho, alto: la caja de la forma. radio: el grosor del borde o el
    radio de la elipse.
    """
    imagen = _abrir(nombre)
    tinta = _color(color)
    dibujo = ImageDraw.Draw(imagen)
    if forma == "punto":
        dibujo.point((x, y), fill=tinta)
    elif forma == "linea":
        if not puntos or len(puntos) < 4:
            raise ValueError("la linea necesita [x1,y1,x2,y2]")
        dibujo.line([tuple(puntos[:2]), tuple(puntos[2:4])], fill=tinta, width=max(1, radio))
    elif forma == "rectangulo":
        caja = [x, y, x + ancho - 1, y + alto - 1]
        if radio > 0:
            dibujo.rounded_rectangle(caja, radius=radio, fill=tinta if relleno else None,
                                     outline=None if relleno else tinta, width=1)
        else:
            dibujo.rectangle(caja, fill=tinta if relleno else None,
                             outline=None if relleno else tinta, width=1)
    elif forma == "elipse":
        caja = [x, y, x + ancho - 1, y + alto - 1]
        if radio > 0:
            dibujo.ellipse(caja, fill=tinta if relleno else None,
                           outline=None if relleno else tinta, width=1)
        else:
            dibujo.ellipse(caja, fill=tinta if relleno else None,
                           outline=None if relleno else tinta, width=1)
    elif forma == "poligono":
        if not puntos:
            raise ValueError("el poligono necesita la lista de puntos")
        dibujo.polygon([tuple(p) for p in puntos], fill=tinta if relleno else None,
                       outline=None if relleno else tinta)
    else:
        raise ValueError("forma desconocida: %s" % forma)
    ruta = _guardar(imagen, nombre)
    return [str(ruta.relative_to(ROOT))] + _devolver(imagen, 4, forma)


@server.tool()
def operar_sprite(nombre: str, accion: str, cantidad: int = 1, eje: str = "horizontal",
                  destino: str = "") -> list[TextContent | ImageContent]:
    """Opera un sprite: 'espejar', 'rotar', 'trasladar', 'duplicar' o 'contorno'.

    espejar: eje 'horizontal' o 'vertical'.
    rotar: grados (90, 180, 270).
    trasladar: cantidad de pixeles en x e y (usa dos llamadas o 'x,y' en cantidad).
    duplicar: crea 'destino' con una copia desplazada.
    contorno: añade un borde de un pixel alrededor de lo dibujado.
    """
    imagen = _abrir(nombre)
    if accion == "espejar":
        if eje == "vertical":
            imagen = imagen.transpose(Image.FLIP_TOP_BOTTOM)
        else:
            imagen = imagen.transpose(Image.FLIP_LEFT_RIGHT)
    elif accion == "rotar":
        imagen = imagen.rotate(-float(cantidad), expand=True, resample=Image.NEAREST)
    elif accion == "trasladar":
        dx = 0
        dy = 0
        if "," in str(cantidad):
            dx, dy = [int(v) for v in str(cantidad).split(",")[:2]]
        else:
            dx = int(cantidad)
        desplazada = Image.new("RGBA", imagen.size, (0, 0, 0, 0))
        desplazada.paste(imagen, (dx, dy))
        imagen = desplazada
    elif accion == "duplicar":
        if not destino:
            raise ValueError("duplicar necesita un destino")
        copia = imagen.copy()
        _guardar(copia, destino)
        return [str(_ruta_segura(destino).relative_to(ROOT))] + _devolver(copia, 4, "duplicado")
    elif accion == "contorno":
        alfa = imagen.getchannel("A")
        sombra = alfa.filter(ImageFilter.MaxFilter(3))
        borde = Image.new("RGBA", imagen.size, (0, 0, 0, 0))
        borde.putalpha(sombra)
        imagen = Image.alpha_composite(borde, imagen)
    else:
        raise ValueError("accion desconocida: %s" % accion)
    ruta = _guardar(imagen, nombre)
    return [str(ruta.relative_to(ROOT))] + _devolver(imagen, 4, accion)


@server.tool()
def ver_sprite(nombre: str, escala: int = 6) -> list[TextContent | ImageContent]:
    """Mira un sprite. Devuelve la imagen ampliada para inspeccionarla."""
    imagen = _abrir(nombre)
    return _devolver(imagen, max(1, min(16, escala)), "%s %dx%d" % (nombre, imagen.width, imagen.height))


@server.tool()
def exportar_atlas(origen: str, destino: str, celda: int = 128, columnas: int = 4,
                   filas: int = 1, nombres: list = None) -> str:
    """Empaqueta sprites en el atlas que el juego lee.

    origen: la carpeta con los PNG (por defecto assets/sprites/source).
    destino: el PNG del atlas (por defecto assets/sprites/atlases/<nombre>.png).
    celda: el tamano de cada celda en pixeles. Los atlases de jefes usan 128.
    columnas, filas: la rejilla del atlas.
    nombres: los archivos a empaquetar, en orden. Si no, se cogen todos los PNG.

    El fondo del atlas es transparente: el juego pinta encima.
    """
    carpeta = SOURCE if not origen else (ROOT / origen)
    if not carpeta.exists():
        raise ValueError("no existe la carpeta: %s" % carpeta)
    if nombres:
        archivos = [carpeta / n for n in nombres]
    else:
        archivos = sorted(p for p in carpeta.glob("*.png") if p.name != destino)
    archivos = [p for p in archivos if p.exists()]
    if not archivos:
        raise ValueError("no hay sprites que empaquetar")
    if not nombres:
        filas = max(filas, (len(archivos) + columnas - 1) // columnas)
    atlas = Image.new("RGBA", (columnas * celda, filas * celda), (0, 0, 0, 0))
    for indice, archivo in enumerate(archivos):
        imagen = Image.open(archivo).convert("RGBA")
        if imagen.width > celda or imagen.height > celda:
            escala = min(celda / imagen.width, celda / imagen.height)
            imagen = imagen.resize((max(1, int(imagen.width * escala)),
                                    max(1, int(imagen.height * escala))), Image.LANCZOS)
        x = (indice % columnas) * celda + (celda - imagen.width) // 2
        y = (indice // columnas) * celda + (celda - imagen.height) // 2
        atlas.paste(imagen, (x, y), imagen)
    ruta = ATLASES / (destino if destino.endswith(".png") else destino + ".png")
    atlas.save(ruta)
    return "atlas escrito: %s (%dx%d, %d sprites)" % (
        ruta.relative_to(ROOT), atlas.width, atlas.height, len(archivos))


@server.tool()
def regenerar_atlases() -> str:
    """Vuelve a construir los atlases del proyecto con el pipeline existente."""
    script = ROOT / "tools" / "process-sprite-atlases.py"
    if not script.exists():
        raise ValueError("no se encuentra el pipeline")
    proceso = subprocess.run([sys.executable, str(script)], cwd=str(ROOT),
                              capture_output=True, text=True)
    return (proceso.stdout or "")[-1500:] + (proceso.stderr or "")[-800:]


@server.tool()
def paleta_proyecto() -> dict:
    """Los colores con los que hay que dibujar: la paleta del juego y las naves."""
    import json
    import re as _re
    colores = dict(PALETA)
    config = (ROOT / "js" / "config.js")
    if config.exists():
        texto = config.read_text(encoding="utf-8", errors="ignore")
        for coincidencia in _re.finditer(r"color: '(#[0-9a-fA-F]{6})'", texto):
            colores.setdefault(coincidencia.group(1), coincidencia.group(1))
    return {"paleta": colores, "nota": "usa un color hexadecimal o el nombre de la paleta"}


@server.tool()
def listar_sprites() -> dict:
    """Los sprites que hay dibujados ahora mismo."""
    fuentes = sorted(p.name for p in SOURCE.glob("*.png"))
    atlas = sorted(p.name for p in ATLASES.glob("*.png"))
    return {"fuente": fuentes, "atlases": atlas, "carpeta_fuente": str(SOURCE.relative_to(ROOT))}


# ------------------------------------------------------- las naves del juego

def _siluetas() -> dict:
    """Las siluetas que el juego ya define en js/interface.js. Se leen del
    propio codigo para que el sprite y la nave nunca se separen."""
    import re
    archivo = ROOT / "js" / "interface.js"
    if not archivo.exists():
        raise ValueError("no se encuentra js/interface.js")
    texto = archivo.read_text(encoding="utf-8", errors="ignore")
    bloque = re.search(r"const silhouettes = \{(.*?)\n\s*\};", texto, re.S)
    if not bloque:
        raise ValueError("no se encuentra la tabla de siluetas")
    salida = {}
    for nombre, puntos in re.findall(r"(\w+):\s*(\[\[.*?\]\])", bloque.group(1)):
        salida[nombre] = [(float(x), float(y)) for x, y in
                           re.findall(r"\[(-?[\d.]+),\s*(-?[\d.]+)\]", puntos)]
    if not salida:
        raise ValueError("la tabla de siluetas esta vacia")
    return salida


def _naves() -> dict:
    """Los datos de las naves: color, color2, radio y escala (js/config.js)."""
    import re
    archivo = ROOT / "js" / "config.js"
    if not archivo.exists():
        raise ValueError("no se encuentra js/config.js")
    texto = archivo.read_text(encoding="utf-8", errors="ignore")
    bloque = re.search(r"NK\.SHIPS = \{(.*?)\n  \};", texto, re.S)
    if not bloque:
        raise ValueError("no se encuentra NK.SHIPS")
    cuerpo = bloque.group(1)
    salida = {}
    for clave in re.findall(r"key: '(\w+)'", cuerpo):
        inicio = cuerpo.find("key: '%s'" % clave)
        if inicio < 0:
            continue
        trozo = cuerpo[inicio:inicio + 900]
        def buscar(campo, defecto):
            encontrado = re.search(campo + r":\s*'?([#][0-9a-fA-F]{6}|[-\d.]+)'?", trozo)
            return encontrado.group(1) if encontrado else defecto
        salida[clave] = {
            "color": buscar("color", "#78869a"),
            "color2": buscar("color2", "#394355"),
            "radio": float(buscar("radius", "15") or 15),
            "escala": float(buscar("scale", "1") or 1),
        }
    return salida


def _mezclar(uno, otro, factor: float) -> tuple:
    return tuple(int(uno[i] + (otro[i] - uno[i]) * factor) for i in range(3))


# La receta de cada nave: donde va el nucleo, donde los motores y cuantos
# nervios de cobre lleva. Las medidas van en unidades de radio del casco.
RECETAS = {
    "vega":    {"nucleo": (0.00, -0.30, 0.26), "motores": [(-0.20, 0.58), (0.20, 0.58)], "nervios": 2},
    "titan":   {"nucleo": (0.00, -0.36, 0.19), "motores": [(-0.44, 0.50), (0.44, 0.50)], "nervios": 3},
    "specter": {"nucleo": (0.00, -0.42, 0.15), "motores": [(-0.13, 0.52), (0.13, 0.52)], "nervios": 1},
    "aurora":  {"nucleo": (0.00, -0.26, 0.30), "motores": [(-0.20, 0.30), (0.20, 0.30)], "nervios": 2},
    "quasar":  {"nucleo": (0.00, -0.44, 0.17), "motores": [(-0.26, 0.46), (0.26, 0.46)], "nervios": 3},
    "nova":    {"nucleo": (0.00, -0.40, 0.16), "motores": [(-0.16, 0.56), (0.16, 0.56)], "nervios": 2},
}


def _dibujar_nave(clave: str, color_luz: str = "#e8e2d2", color_estructura: str = "#d19a62",
                  color_nucleo: str = "#78d8c2", tamano: int = 32) -> Image.Image:
    """Construye la nave: silueta, volumen, nucleo, motores y nervios."""
    siluetas = _siluetas()
    naves = _naves()
    if clave not in siluetas or clave not in naves:
        raise ValueError("nave desconocida: %s" % clave)
    receta = RECETAS.get(clave, RECETAS["vega"])
    puntos = siluetas[clave]
    datos = naves[clave]
    lienzo = Image.new("RGBA", (tamano, tamano), (0, 0, 0, 0))
    centro = (tamano / 2 - 0.5, tamano / 2)
    radio = tamano * 0.30
    color_sombra = _color(datos["color2"])[:3]
    color_luz = _color(color_luz)[:3]
    color_estructura = _color(color_estructura)[:3]
    color_nucleo = _color(color_nucleo)[:3]

    def proyectar(puntos, factor=1.0):
        return [(centro[0] + p[0] * radio * factor, centro[1] + p[1] * radio * factor)
                for p in puntos]

    # El contorno: la silueta un poco mayor, en negro de casco.
    ImageDraw.Draw(lienzo).polygon(proyectar(puntos, 1.16), fill=(7, 11, 20, 255))
    mascara = Image.new("L", (tamano, tamano), 0)
    ImageDraw.Draw(mascara).polygon(proyectar(puntos), fill=255)
    pixeles_mascara = mascara.load()

    # El casco con volumen: luz desde arriba a la izquierda, sombra abajo a la derecha.
    pixeles = lienzo.load()
    for y in range(tamano):
        for x in range(tamano):
            if not pixeles_mascara[x, y]:
                continue
            vertical = y / max(1, tamano - 1)
            horizontal = x / max(1, tamano - 1)
            tinte = min(1.0, vertical * 0.75 + horizontal * 0.35)
            base = _mezclar(color_luz, color_sombra, min(1.0, 0.10 + tinte * 0.85))
            pixeles[x, y] = (base[0], base[1], base[2], 255)

    dibujo = ImageDraw.Draw(lienzo)

    def dentro(x, y):
        return 0 <= int(y) < tamano and 0 <= int(x) < tamano and pixeles_mascara[int(x), int(y)]

    # La espina de cobre: una linea central, recortada al casco.
    for y in range(int(centro[1] - radio * 1.05), int(centro[1] + radio * 0.85)):
        if dentro(centro[0], y):
            dibujo.point((centro[0], y), fill=color_estructura + (255,))

    # La cabina: el cristal, arriba, en hueso.
    cabina_y = centro[1] - radio * 0.62
    dibujo.polygon([(centro[0], cabina_y - radio * 0.30),
                    (centro[0] + radio * 0.22, cabina_y + radio * 0.16),
                    (centro[0], cabina_y + radio * 0.30),
                    (centro[0] - radio * 0.22, cabina_y + radio * 0.16)],
                   fill=color_luz + (255,))

    # El nucleo: una ranura, no un ojo. AURORA si lo lleva redondo: es su dron.
    nx, ny, nr = receta["nucleo"]
    cx = centro[0] + nx * radio
    cy = centro[1] + ny * radio
    cr = radio * nr
    if clave == "aurora":
        dibujo.ellipse([cx - cr, cy - cr, cx + cr, cy + cr], fill=color_nucleo + (255,))
        dibujo.ellipse([cx - cr * 0.45, cy - cr * 0.55, cx + cr * 0.1, cy + cr * 0.05],
                       fill=color_luz + (255,))
    else:
        dibujo.rectangle([cx - cr, cy - cr * 0.55, cx + cr, cy + cr * 0.55],
                         fill=color_nucleo + (255,))
        dibujo.rectangle([cx - cr * 0.6, cy - cr * 0.2, cx + cr * 0.2, cy + cr * 0.2],
                         fill=color_luz + (255,))

    # Los motores: toberas estrechas en la cola, nunca sueltas.
    for mx, my in receta["motores"]:
        ex = centro[0] + mx * radio
        ey = centro[1] + my * radio
        while not dentro(ex, ey) and my < 0.9:
            my += 0.05
            ey = centro[1] + my * radio
        dibujo.rectangle([ex - 1.1, ey - 1.3, ex + 1.1, ey + 1.3], fill=color_nucleo + (255,))
        dibujo.rectangle([ex - 0.5, ey - 0.8, ex + 0.5, ey + 0.8], fill=color_luz + (255,))
    return lienzo


@server.tool()
def dibujar_nave(clave: str, carpeta: str = "nuevos_sprites/naves_revisar",
                 tamano: int = 40) -> list[TextContent | ImageContent]:
    """Dibuja la nave completa tal y como la define el juego.

    clave: vega, titan, specter, aurora, quasar o nova.
    La silueta y la librea se leen del propio juego (js/interface.js y
    js/config.js), asi que el sprite y la nave no pueden separarse.
    carpeta: donde se guarda (por defecto, la carpeta de revision).
    """
    imagen = _dibujar_nave(clave, tamano=tamano)
    destino = ROOT / carpeta
    destino.mkdir(parents=True, exist_ok=True)
    ruta = destino / ("nave_%s.png" % clave)
    imagen.save(ruta)
    return [str(ruta.relative_to(ROOT))] + _devolver(imagen, 8, clave)


if __name__ == "__main__":
    server.run()
