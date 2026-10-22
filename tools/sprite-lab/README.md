# SPRITE LAB

Servidor MCP propio para el pixel art de *Eco - Protocolo Kraken*. **Libre,
sin licencias y sin cuentas**: solo Pillow (MIT) y el SDK de MCP (MIT), que ya
estaban instalados en el proyecto.

El MCP vive en `tools/sprite-lab/server.py` y esta registrado en
`opencode.json` con el nombre `sprite-lab`.

## Por que no Aseprite

Aseprite **no es de codigo abierto**. Su codigo esta en GitHub, pero en agosto
de 2016 la licencia paso de GPLv2 a una EULA propietaria: es *source-available*,
no open source. Compilarlo desde el codigo es gratis para uso propio (y sus
assets pueden ser comerciales), pero exige Visual Studio, CMake, vcpkg y
**Skia** (el motor de render): son horas de compilacion y puntos de fallo, para
un resultado que aqui no aporta nada (los atlas del juego son imagenes fijas, sin
animacion).

Lo que hay en esta maquina, todo libre:

| Herramienta | Licencia | Estado | Para que |
|---|---|---|---|
| **Sprite Lab** (este MCP) | MIT | instalado, en el repo | que el agente dibuje y exporte atlas |
| **GIMP 3.2** | GPL | ya estaba instalado | retoque general; trae consola de scripting |
| **Pixelorama 1.2.3** | MIT | instalado con winget | editor de pixel art libre, el mas parecido a Aseprite |
| Aseprite | EULA propietaria | no instalado | innecesario |

Rutas:

- GIMP: `%LOCALAPPDATA%\Programs\GIMP 3\bin\gimp-3.2.exe`
- Pixelorama: `%LOCALAPPDATA%\Microsoft\WinGet\Packages\OramaInteractive.Pixelorama_...`

La combinacion que funciona: **yo dibujo, tu retocas**. Los PNG que genera
Sprite Lab son PNG normales: los abres en Pixelorama o GIMP, los retocas a mano
y los vuelves a meter. Y al revés: si me pasas un PNG editado, lo empaqueto en
el atlas que el juego lee.

## Herramientas

| Herramienta | Que hace |
|---|---|
| `crear_sprite` | lienzo nuevo y transparente |
| `dibujar_mapa` | **la importante**: dibuja un sprite entero con un mapa de caracteres |
| `dibujar_forma` | punto, linea, rectangulo, elipse o poligono |
| `operar_sprite` | espejar, rotar, trasladar, duplicar o contornear |
| `ver_sprite` | devuelve la imagen ampliada para inspeccionarla |
| `exportar_atlas` | empaqueta los sprites en el atlas que el juego lee |
| `regenerar_atlases` | reconstruye los atlases con el pipeline del proyecto |
| `paleta_proyecto` | los colores con los que hay que dibujar |
| `listar_sprites` | que hay dibujado |

Todas las de dibujo **devuelven la imagen**: el bucle es dibujar, mirar,
corregir.

## Como se dibuja

El mapa de caracteres: cada caracter es un pixel, `.` es transparente.

```
dibujar_mapa(
  nombre = "nave_quasar.png",
  filas = [
    "....cc....",
    "..cchhcc..",
    ".chhhhhhc.",
    "chhhhhhhhc",
  ],
  leyenda = "c=#78d8c2 h=#e8e2d2",
)
```

La leyenda acepta hexadecimal o el nombre de la paleta del juego: `hueso`,
`cian`, `azul`, `cobre`, `coral`, `oscuro`, `panel`, `muta`, `violeta`, `verde`.

## Formato de los atlas

Los atlases del juego son rejillas de celdas iguales con fondo transparente:

| Atlas | Formato |
|---|---|
| `boss-*.png` | celdas de 128 px, 4 columnas |
| `guardian-vestigial.png` | 4 celdas de 128 px (512x128) |
| `combat.png`, `common.png`, `special.png` | celdas de 64 px, 4 columnas |
| `ships.png` | celdas de 80 px |

`exportar_atlas` acepta el tamano de celda, las columnas y las filas, y coloca
cada sprite centrado en su celda (igual que hace `drawAtlasCell` al leerlos).

## Prueba

```sh
py tools/sprite-lab/probar_servidor.py
```

Conecta con el servidor, lista las herramientas, dibuja un sprite, lo mira,
exporta un atlas y comprueba que todo responde.
