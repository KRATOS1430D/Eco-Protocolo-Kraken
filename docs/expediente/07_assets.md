# 07 - Assets, atlas y build autonomo

Conteos ejecutados sobre el arbol de trabajo el 2026-12-03 con PowerShell.
No se abre ningun HTML de `dist/`.

## 1. Inventario de imagenes

```text
PNG_COUNT=146 PNG_BYTES=115919430
WEBP_COUNT=125 WEBP_BYTES=5447774
PNG_WITHOUT_WEBP=56 BYTES=95018933
```

Fuente: `docs/expediente/_assets_table.txt`, generado con
`Get-ChildItem -Recurse` sobre `assets/sprites` y sumando `Length`.

- 146 PNG suman **115.919.430 bytes** (~110,5 MiB).
- 125 WebP suman **5.447.774 bytes** (~5,2 MiB).
- 56 PNG **no tienen WebP hermano** y suman **95.018.933 bytes** (~90,6 MiB).
  Son en su mayoria fuentes de `assets/sprites/source/` (por ejemplo
  `enemigos_especiales_desbloqueables_atlas.png` 5.097.101 B,
  `enemigos_resistentes_variados_atlas.png` 4.415.327 B,
  `disparos_impactos_objetos_atlas.png` 3.829.828 B).
  El listado completo esta en `_assets_table.txt` lineas 4-59.

## 2. Manifest de atlas (10 sets)

`assets/sprites/atlases/manifest-combat-effects-ui.json` declara 10 sets.
Cada set tiene `file`, `columns`, `rows`, `frameSize` y `frames`:

| Set | frameSize | frames | Linea del manifest |
|---|---|---|---|
| combat | 64 | 16 | 3-9 |
| effects-explosions | 64 | 16 | 10-16 |
| effects-energy | 64 | 16 | 17-23 |
| ui-icons | 64 | 16 | 24-30 |
| ui-powers-1 | 64 | 16 | 31-37 |
| ui-powers-2 | 64 | 16 | 38-44 |
| ui-buttons | 256 | 16 | 45-51 |
| ui-cursor | 64 | 16 | 52-58 |
| ui-frame | 512 | 1 | 59-65 |
| ui-frame-9 | 32 | 1 | 66-72 |

Los 10 sets tienen PNG y WebP presentes en
`assets/sprites/atlases/` (verificado con `Get-ChildItem` y con
`_webp_dims.txt`). Ejemplos de dimensiones WebP: `boss-leviatan.webp` 640x640,
`boss-semilla.webp` 512x512, `ui-frame-9.webp` 1024x1024.

## 3. Carga en runtime: WebP primero

### Manifest de `js/assets.js`

`NK.ASSETS` (o el objeto equivalente) declara cada recurso con `path` apuntando
a `.webp`. Ejemplos literales:

```text
13:      'ui/life.png':        { path: 'assets/sprites/ui/life.webp', ...
42:      'effects/purge.png':  { path: 'assets/sprites/effects/purge.webp', ...
61:      'boss-vigia-max.png': { path: 'assets/sprites/atlases/boss-vigia-max.webp', ...
```

El bloque empieza antes de la linea 13 y sigue hasta `js/assets.js:70`. La
clave conserva extension `.png` por compatibilidad, pero la ruta real es
`.webp`.

### `SPRITE_FILES` de `js/interface.js`

`SPRITE_FILES` (`js/interface.js:25-56+`) mapea claves a `.webp`:

```text
26:    common: 'assets/sprites/atlases/common.webp',
27:    resistant: 'assets/sprites/atlases/resistant.webp',
28:    special: 'assets/sprites/atlases/special.webp',
29:    combat: 'assets/sprites/atlases/combat.webp',
30:    'boss-vigia': 'assets/sprites/atlases/boss-vigia.webp',
...
55:    'guardian-presagio': 'assets/sprites/atlases/guardian-presagio.webp',
56:    'guardian-vestigial': 'assets/sprites/atlases/guardian-vestigial.webp',
```

`ensureSpriteAtlas` (`js/interface.js:219-228`) crea un `Image`, marca
`decoding = 'async'` y registra la ruta. El precargado recorre `SPRITE_FILES`
en `js/interface.js:229-235`.

### Parche de `js/assets.js`

`_patchSpriteLoader` esta en `js/assets.js:150-177`. El parche intenta usar
`NK.ensureSpriteAtlas`, pero ese simbolo **no esta exportado a `NK`**; la
funcion existe solo en el cierre de `interface.js`. Es B-03.

## 4. Build autonomo

`tools/build-standalone.ps1`:

- Recorre `assets/sprites` y toma `.png` y `.webp`
  (`build-standalone.ps1:52`).
- Si existe el WebP hermano, incrusta el WebP e ignora el PNG
  (`build-standalone.ps1:55-59`).
- MIME `image/webp` o `image/png` segun extension
  (`build-standalone.ps1:60`).
- Incrusta las capas de portada WebP
  (`build-standalone.ps1:77-83`).
- Falla si el HTML generado conserva rutas locales de sprites
  (`build-standalone.ps1:122-123`).
- Imprime `Sprites incrustados: N (WebP/PNG)`
  (`build-standalone.ps1:151`).

## 5. Atlas sin referencia en el codigo

Busqueda de cada nombre de archivo en `js/*.js`, `css/*.css` e `index.html`
(no se busco en `dist/`):

```text
combat.webp refs=1
effects-explosions.webp refs=1
effects-energy.webp refs=1
ui-icons.webp refs=3
ui-powers-1.webp refs=1
ui-powers-2.webp refs=1
ui-buttons.webp refs=0
ui-cursor.webp refs=1
ui-frame.webp refs=0
ui-frame-9.webp refs=1
```

Cinco WebP generados no tienen ninguna referencia:

```text
boss-organs-fx refs=0
bullets-fx refs=0
fx-telegraphs refs=0
hazards-destructible refs=0
terrain-hazards refs=0
```

`ui-buttons` solo aparece como comentario en `css/game.css:293`; `ui-frame`
solo como `ui-frame-9.webp` en `css/game.css:280`. Es B-03.

## 6. Estado del build en `dist/`

```text
Name                              Length    LastWriteTime
Eco_Protocolo_Kraken_v3.0.0.html  9354153   24/11/2026 2:27:07 p.m.
```

- Tamano: **9.354.153 bytes**.
- Fecha del HTML: **2026-11-24 14:27:07**.
- HEAD del repositorio: `acd54404838df47bfbc5b302b3a928c7ca6eebfe`
  (`2026-11-24 14:28:34 -0500`).
- `git status --porcelain` devuelve **45** entradas; 7 archivos rastreados
  estan modificados (`docs/SESIONES.md`, `js/bosses.js`, `js/config.js`,
  `js/director.js`, `js/entities.js`, `js/interface.js`,
  `tools/check-all.js`).

El HTML se genero **un minuto antes** del commit HEAD y con archivos fuente
modificados sin commitear, asi que no se puede afirmar que corresponda al
codigo actual. Es B-16. No se abre ni se audita el HTML.

## 7. Observaciones

- El par `PNG fuente + WebP optimizado` es el patron del proyecto. Los 56 PNG
  sin WebP son fuentes pesadas que el build incrustaria como PNG si no existe
  el WebP; el build real decide caso por caso en
  `build-standalone.ps1:55-59`.
- No se encontro un script que regenere todos los WebP desde los PNG en
  `tools/` (busqueda `webp` en `tools/*.js` sin coincidencia de generador).
  Se registra como NO VERIFICADO si existe fuera de `tools/`.
