"""Prueba del servidor Sprite Lab: conecta, lista las herramientas y dibuja."""
import asyncio
import sys
from pathlib import Path

from mcp import ClientSession, StdioServerParameters
from mcp.client.stdio import stdio_client

RAIZ = Path(__file__).resolve().parents[2]


async def main() -> int:
    parametros = StdioServerParameters(
        command=sys.executable,
        args=[str(RAIZ / "tools" / "sprite-lab" / "server.py")],
        cwd=str(RAIZ),
    )
    async with stdio_client(parametros) as (lectura, escritura):
        async with ClientSession(lectura, escritura) as sesion:
            await sesion.initialize()
            herramientas = await sesion.list_tools()
            print("HERRAMIENTAS: %s" % ", ".join(t.name for t in herramientas.tools))

            paleta = await sesion.call_tool("paleta_proyecto", {})
            print("PALETA: %s" % paleta.content[0].text[:120])

            mapa = [
                "....cccc....",
                "..cckhkcc..",
                ".ckhhhhhkc.",
                ".khhhhhhhk.",
                "kkhhhhhhkk",
                "k.hhhhhh.k",
                "...koo k...",
                "..k.oo.k..",
            ]
            dibujo = await sesion.call_tool("dibujar_mapa", {
                "nombre": "prueba_mcp.png",
                "filas": [f.replace(" ", "") for f in mapa],
                "leyenda": "c=#78d8c2 h=#e8e2d2 k=#111728 o=#d19a62",
            })
            print("DIBUJO: %s" % dibujo.content[0].text)
            if len(dibujo.content) > 1:
                print("IMAGEN: %d bloques, tipo=%s" % (
                    len(dibujo.content) - 1,
                    getattr(dibujo.content[1], "type", "?")))

            ver = await sesion.call_tool("ver_sprite", {"nombre": "prueba_mcp.png", "escala": 8})
            print("VER: %s" % ver.content[0].text)

            forma = await sesion.call_tool("dibujar_forma", {
                "nombre": "prueba_mcp.png", "forma": "rectangulo",
                "color": "cobre", "x": 0, "y": 0, "ancho": 16, "alto": 10, "relleno": False,
            })
            print("FORMA: %s" % forma.content[0].text)

            atlas = await sesion.call_tool("exportar_atlas", {
                "origen": "assets/sprites/source", "destino": "prueba_mcp_atlas.png",
                "celda": 32, "columnas": 4, "filas": 1, "nombres": ["prueba_mcp.png"],
            })
            print("ATLAS: %s" % atlas.content[0].text)

            listar = await sesion.call_tool("listar_sprites", {})
            print("LISTA: %s" % listar.content[0].text[:200])
    return 0


if __name__ == "__main__":
    raise SystemExit(asyncio.run(main()))
