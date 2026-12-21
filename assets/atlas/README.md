# Atlas interactivo por capas

Base de datos del Atlas que reemplaza el glosario de texto. En esta fase no se
dibujan fondos por codigo ni se generan imagenes: solo se reservan las rutas y
los datos extraidos del juego.

```
assets/atlas/
  atlas-manifest.json
  l1/   atlas-l1-deep-space.webp
        atlas-l1-kraken-macro.webp
        atlas-l1-atmosphere.webp (opcional)
  l2/   atlas-l2-orbital-map.webp
  l3/   atlas-l3-01-vigia.webp ... atlas-l3-10-leviatan.webp
```

Reglas de las imagenes:

- Formato `.webp`, calidad 82-88 (el manifiesto fija 85).
- Sin texto ni UI quemados: las etiquetas y paneles se dibujan en HTML.
- Los hotspots del nivel 2 usan porcentajes `x`/`y` de 0 a 100.
- La fuente de verdad de nodos, reliquias y biomas es el codigo del juego
  (`js/config.js`, `js/interface.js`).

El detalle de cada nivel, Nodo y reliquia vive en `atlas-manifest.json`.
