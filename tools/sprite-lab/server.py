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


if __name__ == "__main__":
    server.run()
