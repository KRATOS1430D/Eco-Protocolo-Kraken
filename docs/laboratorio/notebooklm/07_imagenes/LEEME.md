# Imágenes para el cuaderno

Las imágenes ayudan a que el cuaderno hable de identidad visual, pero valen menos
que un texto que las explique. Súbelas después de los documentos y acompáñalas
de este archivo.

## Qué hay

| Archivo | Qué es | Tamaño | Cómo leerlo | Qué NO es |
|---|---|---|---|---|
| `portada.png` | Portada actual del juego (convertida de WebP) | 1672x941 | Identidad de la portada | No es una captura en juego |
| `flota/vega.png` ... `nova.png` | Sprites de las 6 naves de la flota invasora | 64 px | Una nave por archivo, de frente | No son órganos de KRAKEN |
| `protocolos/proto-*.png` | Iconos de CONTENCIÓN, CERCO, CERO y ABISMO | 32 px | Un icono por protocolo | No comunican reglas por sí solos |
| `archivo/ui-ending-cards.png` | Tira de tarjetas de desenlace | 960x192 | Varias piezas de 192x192 | No son capturas de pantalla |
| `archivo/ui-node-relics.png` | Atlas de las 10 reliquias | 480x48 | 10 celdas de 48x48 | No muestra los efectos |
| `archivo/ui-pilot-imprints.png` | Atlas de improntas de piloto | 128x32 | 4 celdas de 32x32 | No son retratos de personajes |
| `archivo/ui-skin-final-badges.png` | Insignias de skins de final | 160x32 | Celdas de 32x32 | No son logros por sí mismas |
| `jefes/boss-vigia.png` | Atlas de VIGÍA (combate) | 640x640, 4x4 | Hoja de 16 poses | No es una ilustración |
| `jefes/boss-vigia-max.png` | Variante ABISMO de VIGÍA | 256x256 | Hoja de poses | No es un jefe distinto |

## Capturas que faltan (las más valiosas)

No existen capturas del juego en marcha. Si puedes tomarlas, guárdalas en
`capturas/` con estos nombres y añádelas:

```
capturas/2026-12-18_portada.png
capturas/2026-12-18_hangar.png
capturas/2026-12-18_archivo.png
capturas/2026-12-18_pausa.png
capturas/2026-12-18_ruta.png
capturas/2026-12-18_reliquia.png
capturas/2026-12-18_resultado-derrota.png
capturas/2026-12-18_resultado-victoria.png
capturas/2026-12-18_hud-combate.png
capturas/2026-12-18_ficha-jefe.png
```

Esas capturas sí permiten preguntar por jerarquía, legibilidad y sensación de
interfaz; los sprite sheets solo se pueden describir.

## Cómo preguntar por ellas

- Bien: "Describe qué comunica la portada y qué elementos compiten por la atención".
- Bien: "Con estos iconos de protocolo, ¿qué asociación visual sugiere cada uno?"
- Mal: "¿Está bien dibujado el jefe?" (el cuaderno no juzga calidad de píxel).

## Formatos

NotebookLM acepta habitualmente imágenes en formatos comunes; si un archivo no se
sube, exporta ese mismo contenido a PNG o JPG. Verifica los límites de tu plan.
