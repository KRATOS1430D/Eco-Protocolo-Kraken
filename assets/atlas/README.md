# Atlas interactivo por capas

Base de datos y láminas del Atlas que reemplaza el glosario de texto.

```
assets/atlas/
  atlas-manifest.json
  l1/   atlas-l1-deep-space.webp
        atlas-l1-kraken-macro.webp
        atlas-l1-atmosphere.webp
  l2/   atlas-l2-orbital-map.webp
  l3/   atlas-l3-01-vigia.webp ... atlas-l3-10-leviatan.webp
```

Reglas de las imágenes:

- Formato `.webp`, calidad 85, 1344x756 px (16:9).
- Sin texto ni UI quemados: las etiquetas y paneles se dibujan en HTML.
- Los hotspots del nivel 2 usan porcentajes `x`/`y` de 0 a 100 y están
  agrupados de dos en dos sobre las 5 zonas orbitales del mapa (descenso en S).
- La capa atmosférica de L1 se compone con `mix-blend-mode: screen` y una
  máscara radial que deja limpio el centro.
- La fuente de verdad de nodos, reliquias y biomas es el código del juego
  (`js/config.js`, `js/interface.js`).

El detalle de cada nivel, Nodo, zona y reliquia vive en `atlas-manifest.json`.
