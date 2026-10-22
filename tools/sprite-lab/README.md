# SPRITE LAB

Servidor MCP propio para el pixel art de *Eco - Protocolo Kraken*. **Libre,
sin licencias y sin cuentas**: solo Pillow (MIT) y el SDK de MCP (MIT), que ya
estaban instalados en el proyecto.

El MCP vive en `tools/sprite-lab/server.py` y esta registrado en
`opencode.json` con el nombre `sprite-lab`.

## Por que no Aseprite

Aseprite es de pago. Las alternativas libres son:

| Opcion | Licencia | Sirve para |
|---|---|---|
| **Sprite Lab (este)** | MIT | Dibujar y exportar atlas desde el chat |
| **LibreSprite** | GPL | Editor de pixel art libre (el ancestro de Aseprite) |
| **Pixelorama** | MIT | Editor de pixel art libre, en Godot |
| **GIMP** | GPL | Retoque general; tiene modo batch por script |

La combinacion que funciona: **yo dibujo, tu retocas**. Los PNG que genera
Sprite Lab son PNG normales: los abres en LibreSprite o Pixelorama, los
retocas a mano y los vuelves a meter. Y al revés: si me pasas un PNG editado,
lo empaqueto en el atlas que el juego lee.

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
