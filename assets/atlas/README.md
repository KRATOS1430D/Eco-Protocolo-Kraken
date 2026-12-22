# Atlas interactivo por capas

Base de datos, láminas y dossier de sprites del Atlas que reemplaza el
glosario de texto.

```
assets/atlas/
  atlas-manifest.json
  l1/   atlas-l1-deep-space.webp
        atlas-l1-kraken-macro.webp
        atlas-l1-atmosphere.webp
  l2/   atlas-l2-orbital-map.webp
  l3/   atlas-l3-01-vigia.webp ... atlas-l3-10-leviatan.webp
assets/effects/
  ship_fx_sheet.png
```

Reglas:

- Láminas `.webp` a 1344x756 px (16:9), sin texto ni UI quemados.
- L2 usa un marco 16:9 y los 10 hotspots en porcentaje sobre el planeta
  destrozado: cada pin cae sobre su bioma y no se solapa con otro.
- La capa atmosférica de L1 se compone con `mix-blend-mode: screen` y una
  máscara radial que deja limpio el centro.
- L3 muestra la lámina completa con `object-fit: contain`; el panel lateral
  reutiliza los sprites reales del juego (jefe normal/MAX, guardián previo,
  enemigos que debutan y proyectiles) sin duplicar arte.
- `ship_fx_sheet.png` conserva 384x128 px RGBA con rejilla 12x4 de 32x32 px.

La fuente de verdad de nodos, reliquias, biomas y sprites es el código del
juego (`js/config.js`, `js/interface.js`). El detalle de cada nivel, Nodo,
hotspot y dossier vive en `atlas-manifest.json`.
