# FASE 10.2 - INFORME DE INTEGRACION DE LA BIBLIOTECA GLOBAL DE SPRITES

Rama: `feature/colmena-redesign`. Proyecto: `C:\dev\Kraken`. Fecha: 2026-11-25.
Estado: INTEGRACION COMPLETA Y VERIFICADA. Sin commits ni push. Sin regresion.
Los cinco atlas fueron aprobados visualmente por el usuario en FASE 10.1.

---

## 1. ARCHIVOS COPIADOS E INTEGRADOS

Copiados desde `scratch/sprite-atlas-normalized/` a `assets/sprites/atlases/`
(sin sobrescribir ni borrar ningun PNG original):

| WebP integrado | Dimensiones | Grilla | Bytes | SHA-256 (origen = copia) |
|---|---:|---:|---:|---|
| `hazards-destructible.webp` | 256x256 | 4x4 | 81.966 | `3A33A1BB6CC315B69F11BE7F7FB3D0919AC8AEB394C672B14E9164962176F94F` |
| `terrain-hazards.webp` | 256x128 | 4x2 | 40.042 | `6F52688F411B2A69008BE9E842F5660E4E1FF0A0E4B1C96593393437608E0630` |
| `bullets-fx.webp` | 256x256 | 4x4 | 42.524 | `D0193C93194C0FBA2C4CAAB38385F809A2FCB3DE569FB92E1084D485930492E0` |
| `boss-organs-fx.webp` | 256x128 | 4x2 | 41.688 | `98E75C41C8EDDF2E05C8CF4A9933BA0CEE912146814647384224091C151B3C8C` |
| `fx-telegraphs.webp` | 256x128 | 4x2 | 33.762 | `0F47FDAFDB78BFF21A71990F09F9DA1678145DF5A12517338D228B02DD498F39` |

Los cinco hashes se verificaron antes y despues de la copia; los cinco son
identicos. Se conservan WebP lossless VP8L con transparencia (`exact=True`), sin
reescalado ni perdida de calidad. Total WebP: **239.982 bytes** (aceptado).

Los cinco PNG originales siguen en `assets/sprites/atlases/` y sus respaldos
verificados en `assets/sprites/source/generated-atlases/`; se comprobaron de nuevo
los cinco pares SHA-256 (todos identicos).

---

## 2. AUDITORIA DEL CARGADOR Y ARCHIVOS DE CODIGO MODIFICADOS

No se creo un segundo cargador.

- `js/assets.js` existe, pero es un manifiesto de assets/HUD con su propia cache
  (`NK.assets`); NO es el cargador de atlas. No se modifico.
- `js/interface.js` contiene el cargador real: `SPRITE_FILES` (rutas),
  `SPRITE_ATLASES` (cache de imagenes), `trackSpriteImage`, `whenSpriteDecoded`,
  `LAZY_SPRITE_ATLASES`, `ensureSpriteAtlas`, `drawAtlasCell` y `drawSpriteEffect`.
  Aqui se registraron los cinco atlas.
- `HUD_SPRITES` solo apunta a iconos del HUD en `assets/sprites/ui/`; no aplica.
- `tools/build-standalone.js` y `tools/build-standalone.ps1` incrustan
  automaticamente todos los `.webp` de `assets/sprites/atlases/`; no hizo falta
  cambiarlos.

Cambios exactos en `js/interface.js` (5 zonas):

1. `SPRITE_FILES`: cinco claves nuevas con sus rutas WebP.
2. `UNIVERSAL_ATLAS_GRIDS` / `UNIVERSAL_ATLAS_KEYS`: grillas 4x4, 4x2, 4x4, 4x2, 4x2.
3. `LAZY_SPRITE_ATLASES.delete(key)` para las cinco claves: se cargan al inicio
   porque son una biblioteca comun pequena (evita `null` en la cache).
4. `drawUniversalAtlasCell(...)`: helper universal (ver seccion 3).
5. Export en `NK.ui`: `drawUniversalAtlasCell`, `ensureSpriteAtlas`,
   `spriteAtlasImage` y `universalAtlases` (keys + grids).

`drawAtlasCell` NO se modification: sigue intacto y todas sus llamadas
existentes permanecen iguales.

Otros archivos:

- `tools/qa-sprite-atlases.js` (nuevo) y `tools/check-all.js` (una linea: añadir
  el arnes a la bateria).
- `docs/SPRITE_ATLAS_CELL_MANIFEST.md` (nuevo): las 56 celdas, fila/columna,
  coordenadas de origen y destino, estado visual, familia A-J y consumidor
  posible. Los consumidores son propuestas documentales; NO se implementaron
  mecanicas M1-M14.
- `scratch/sprite-atlas-viewer.html`, `scratch/sprite-atlas-viewer.js`,
  `scratch/sprite-atlas-viewer-data.js` y scripts generadores en
  `scratch/sprite-atlas-review/` (temporales, fuera del juego).
- `SPRITE_ATLAS_INTEGRATION_REPORT.md` y `docs/SESIONES.md`.
- No se tocaron `entities.js`, `bosses.js`, `director.js`, `config.js` (salvo los
  cambios previos de COLMENA/VIGIA/economia que ya existian), ni la version de
  guardado, ni la compilacion oficial.

---

## 3. FUNCIONAMIENTO DEL HELPER

Firma real (adaptada a las convenciones del motor):

```
NK.ui.drawUniversalAtlasCell(c, atlasKey, col, row, x, y, size, alpha, rotation)
```

- `atlasKey`: una de las cinco claves registradas con grilla conocida.
- `col`/`row`: indices base 0, validados como enteros y dentro de la grilla.
  Cualquier indice invalido devuelve `false` sin dibujar.
- Extrae siempre una region de exactamente 64x64 (`col*64`, `row*64`) y la
  dibuja en `(x, y)` con lado `size` (64 por defecto).
- `imageSmoothingEnabled = false` dentro de un `save()`/`restore()`.
- `alpha` opcional multiplica `globalAlpha`.
- `rotation` (radianes) traslada al centro del sprite, rota y dibuja centrado;
  el estado del Canvas se restaura siempre.
- Reutiliza `ensureSpriteAtlas` y la cache `SPRITE_ATLASES`: una sola imagen por
  atlas, sin importar cuantas celdas se dibujen.

Verificado con 56/56 celdas: origen, destino, alpha, suavizado, balance
save/restore, rotacion/centro, 10 casos de indice invalido rechazados y una sola
carga de imagen por atlas tras 3 pasadas completas.

---

## 4. VISUALIZADOR DE PRUEBA Y RESULTADO EN NAVEGADOR

Archivos: `scratch/sprite-atlas-viewer.html` (copia temporal de `index.html` con
`<base href="../">`), `scratch/sprite-atlas-viewer.js` y
`scratch/sprite-atlas-viewer-data.js`.

Carga los cinco atlas con el mismo `SPRITE_FILES`/`SPRITE_ATLASES` del juego.
Muestra los cinco atlas completos y las 56 celdas ampliadas (x2/x4/x8, nearest
neighbor) sobre fondo de contraste, con nombre, atlas, fila/columna, tamano
original de la celda y familia. Selector de familias A-J (dos por atlas) y
filtro por atlas. No modifica la interfaz normal del juego.

Prueba real en navegador (servidor local `python -m http.server 8765`,
Playwright):

- Los cinco WebP respondieron 200 y `complete/naturalWidth` correctos.
- Estado: `56 celdas visibles | 56 en total | x4 | sin suavizado`.
- Al elegir familia A: `8 celdas visibles | 56 en total | x8`.
- 0 errores y 0 advertencias en consola.
- Inspeccion de pixeles del canvas: 0 recuadros rojos de fallo (`#ff5555`),
  celdas nitidas, sin cortes ni desplazamiento.

---

## 5. LAS 56 CELDAS DISPONIBLES

| Atlas | Celdas | Familias |
|---|---:|---|
| hazards-destructible | 16 | A, B |
| terrain-hazards | 8 | C, D |
| bullets-fx | 16 | E, F |
| boss-organs-fx | 8 | G, H |
| fx-telegraphs | 8 | I, J |
| **Total** | **56** | **A-J** |

Nombres y orden exactos en `docs/SPRITE_ATLAS_CELL_MANIFEST.md` y en
`scratch/sprite-atlas-normalized/manifest-56-cells.json`. Cada sprite se extrae
directamente del atlas con el helper; no se registro ninguna celda como imagen
independiente.

---

## 6. PESO ANADIDO A LA COMPILACION

Compilacion temporal: `scratch/qa-sprite-atlases-build.html` (generada con
`scratch/build-standalone-temp.js`, copia del build oficial con salida temporal).

- Sprites incrustados: **121** (antes 116; +5 WebP).
- Compilacion temporal: 9.683.319 bytes.
- Oficial `dist/Eco_Protocolo_Kraken_v3.0.0.html`: 9.354.153 bytes (NO modificada).
- Incremento: **329.166 bytes** (~3,5 %); los 239.982 bytes de WebP se expanden
  a ~319.976 caracteres base64 y el resto es el codigo del helper/registro.
- `check-all.js`: PASS antes de generar; HTML sin `<script src=>` ni rutas locales.

---

## 7. RESULTADOS DE QA (comandos reales y exit codes)

| Comando | Exit | Resultado |
|---|---:|---|
| `node --check js/interface.js` | 0 | OK |
| `node --check tools/qa-sprite-atlases.js` | 0 | OK |
| `node --check tools/check-all.js` | 0 | OK |
| `node --check scratch/sprite-atlas-viewer.js` | 0 | OK |
| `node --check scratch/sprite-atlas-viewer-data.js` | 0 | OK |
| `node --check scratch/build-standalone-temp.js` | 0 | OK |
| `node tools/qa-sprite-atlases.js` | 0 | `RESULTADO: 11/11` |
| `node tools/qa-colmena.js` | 0 | `RESULTADO qa-colmena: 6 pruebas superadas.` |
| `node tools/qa-vigia.js` | 0 | `RESULTADO qa-vigia: 5 pruebas superadas.` |
| `node tools/qa-boss-economy.js` | 0 | `RESULTADO qa-boss-economy: 28 verificaciones superadas.` |
| `node tools/check-all.js` | 0 | `Total: 4/4 passed` (node-syntax, qa-scripts, git-diff-check, qa-refs) |
| `node scratch/build-standalone-temp.js` | 0 | check-all PASS; 121 sprites; HTML autonomo |

Las 11 verificaciones de `qa-sprite-atlases.js` son: existencia, dimensiones
reales de cabecera VP8L, grillas, 56 referencias del manifiesto, correspondencia
nombre/coordenada, transparencia (bit alpha + pixeles reales via Pillow), registro
en el cargador real, extraccion de 56 celdas, indice fuera de rango, sin
duplicacion de imagenes y compatibilidad con la compilacion autonoma.

---

## 8. COMPATIBILIDAD CON COLMENA Y VIGIA

- `tools/qa-colmena.js`: 6/6; `tools/qa-vigia.js`: 5/5;
  `tools/qa-boss-economy.js`: 28/28. Sin cambios en `bosses.js` ni
  `entities.js` durante esta fase.
- La carga eager de los cinco atlas pequenos no altera la ruta lazy de los
  jefes: la linea `LAZY_SPRITE_ATLASES.delete(key)` solo afecta a las cinco
  claves nuevas.
- `drawAtlasCell` y sus llamadas siguen intactos; no hay cambio de comportamiento
  grafico en pantallas existentes.
- `check-all.js` y la compilacion temporal pasan con el arbol con cambios;
  COLMENA, VIGIA y economia siguen verificados.

---

## 9. LIMITACIONES ENCONTRADAS

1. El helper devuelve `false` mientras una imagen no termina de decodificarse
   (misma convencion que `drawAtlasCell`). El visualizador espera a que las cinco
   esten listas.
2. Las familias A-J son una agrupacion documental/visual (dos por atlas), no una
   funcion del motor ni una mecanica de juego.
3. No hay consumidores reales todavia: los sprites estan disponibles para
   dibujarse, pero M1-M14 no se implementaron (restriccion de la fase).
4. El visualizador es temporal y se sirve por HTTP local; no se integro en la
   interfaz normal del juego.
5. La verificacion profunda de transparencia usa Python/Pillow en el arnes de QA;
   es herramienta de desarrollo, no dependencia del juego ni de la compilacion.
6. No se regenero la compilacion oficial: solo existe la temporal en `scratch/`.

---

## 10. ESTADO FINAL DE GIT

Rama `feature/colmena-redesign`. `git status --short`:

```
 M docs/SESIONES.md
 M js/bosses.js            (previo a esta fase)
 M js/config.js            (previo a esta fase)
 M js/entities.js          (previo a esta fase)
 M js/interface.js
 M tools/check-all.js
?? SPRITE_ATLAS_NORMALIZATION_REPORT.md
?? SPRITE_ATLAS_INTEGRATION_REPORT.md
?? assets/sprites/atlases/*.png (5 originales)
?? assets/sprites/atlases/*.webp (5 integrados)
?? assets/sprites/source/generated-atlases/
?? docs/SPRITE_ATLAS_CELL_MANIFEST.md
?? scratch/
?? tools/qa-boss-economy.js  (previo)
?? tools/qa-colmena.js       (previo)
?? tools/qa-sprite-atlases.js
?? tools/qa-vigia.js         (previo)
```

Sin commits ni push. Los cambios previos se conservan íntegramente.

**DETENCION:** la integracion termina aqui. Se espera la aprobacion del usuario
antes de comenzar la implementacion de TALADRO.
