# Landing de Eco: Protocolo Kraken

Landing promocional estática en HTML/CSS/JS puro. No usa el runtime del juego: solo copia arte real de `assets/` a `landing/assets/`.

## Archivos

- `index.html`: estructura, Hero, secciones, modales (ficha de Nodo y lightbox) y metadatos.
- `landing.css`: estilos, capas del Hero, animaciones y responsive (incluye `prefers-reduced-motion`).
- `landing.js`: toggle BASE/ABISMO, danmaku del Hero, galería, lightbox, ficha, pestañas, teaser, audio y compartir.
- `teaser-game.js`: mini-juego aislado de 20 s (nave FARO contra KRAKEN).
- `verify-landing-full.js`: comprueba que todas las rutas referenciadas existan (`node landing/verify-landing-full.js`).
- `assets/`: copias del arte real del repo (`bosses/`, `scenes/`, `showcase/`, `ui/`, `ships/`, `guardians/`, `brand/`).

## Toggle BASE / PROTOCOLO ABISMO

El estado vive en `<html data-protocol="base|abismo">`. `applyProtocol(mode, animate, persist)` en `landing.js` lo aplica y actualiza:

- **Hero**: capas de arte LEVIATÁN (`art-base-boss`, `art-abyss-boss`), ECO (`eco-base`, `eco-abyss`), terminal, tagline y CTA. El cambio de arte usa crossfade y micro-glitch de 260 ms. El canvas danmaku muestra espirales menta/hueso en BASE y cruces carmesí/bronce con pulso en ABISMO.
- **10 Nodos**: `bossArt(id, abyss)` devuelve `assets/bosses/arrival-boss-N@half.webp` o `arrival-boss-N-abismo@half.webp`; la ficha abierta también cambia.
- **Tira del Hero y galería**: `SHOTS.base` / `SHOTS.abismo` y `PEEK.base` / `PEEK.abismo` definen imagen y rótulo por modo. La tira abre el lightbox.
- **Mini-juego**: `teaser-game.js` lee `data-protocol` con `MutationObserver`; en ABISMO cambia paleta, HUD, textos y sube densidad/velocidad (24 balas por anillo, abanico de 10, triple espiral).
- **Navegación**: un `?proto=abismo` en la URL aplica ABISMO al cargar, cambia `title`, `og:*` y `twitter:*` (texto e imagen absoluta) y **no** guarda el modo en `localStorage`; el toggle manual sí lo guarda. El enlace de COMPARTIR incluye `?proto=abismo` si el modo activo es ABISMO.

## Comportamiento y accesibilidad

- Tema inicial: `?proto=` de la URL; si no hay, `localStorage`; si no, BASE.
- Al cerrar lightbox o ficha con Escape o botón, el foco vuelve al botón que los abrió. Enter activa botones enfocados; en el canvas del teaser reanuda la partida.
- El canvas del Hero y el teaser se pausan con la pestaña oculta o fuera de vista.
- Con `prefers-reduced-motion` no hay animaciones del Hero ni glitch; el contenido con `data-reveal` se muestra directo.
- El arte ABISMO del Hero y la galería se precarga al enfocar el toggle o en tiempo libre.

## Verificación

```bash
node --check landing/landing.js
node --check landing/teaser-game.js
node landing/verify-landing-full.js
python -m http.server 8080 --directory landing
```

`verify-landing-full.js` lee `SHOTS`, `PEEK`, `BOSSES` y `bossArt()` desde `landing.js`, además de las referencias de `index.html`, `landing.css` y los literales `assets/...` de `landing.js`. `assets/hero-loop.mp4` es opcional: si no existe, el canvas sigue como fondo.

## Capturas ABISMO

`assets/showcase/abismo-hud.jpg`, `abismo-hangar.jpg` y `abismo-movil-390.jpg` se tomaron del juego real en ABISMO (`index.html?dev=1&difficulty=maximo`, perfil con `difficulty: 'maximo'` para el Hangar). El Hangar no cambia entre BASE y ABISMO; su captura solo refleja el perfil ABISMO.

## Publicación

- `landing/` está versionada en Git y el workflow de Pages la copia en `/landing/` (sin `README.md` ni `verify-landing-full.js`).
- Revisar en teléfono real (sobre todo iOS Safari, foco táctil).
- Si cambia el dominio de publicación, actualizar `og:url`, `og:image`, `twitter:image` y `SHARE_ABISMO.image` en `landing/index.html` y `landing/landing.js`.
