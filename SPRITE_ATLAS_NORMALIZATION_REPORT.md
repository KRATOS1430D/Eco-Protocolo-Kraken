# FASE 10.1 - INFORME DE NORMALIZACION DE LOS CINCO ATLAS UNIVERSALES

Rama: `feature/colmena-redesign`. Proyecto: `C:\dev\Kraken`.
Fecha: 2026-11-25. Estado: NORMALIZACION COMPLETA, PENDIENTE DE APROBACION VISUAL.
No se modifico codigo del juego, no se registro nada en `js/assets.js` ni en
`js/interface.js`, no se hicieron commits ni push, no se elimino ningun PNG.

---

## 1. INSPECCION DE LOS CINCO ORIGINALES

Antes de recortar se genero una previsualizacion de cada PNG original con
cuadricola roja, numeros externos de columna (1-4), fila (1-4 o 1-2) y numero
de celda (1-16 o 1-8) sobre fondo de contraste. Archivos:

- `scratch/sprite-atlas-review/preview-grid-hazards-destructible.png`
- `scratch/sprite-atlas-review/preview-grid-terrain-hazards.png`
- `scratch/sprite-atlas-review/preview-grid-bullets-fx.png`
- `scratch/sprite-atlas-review/preview-grid-boss-organs-fx.png`
- `scratch/sprite-atlas-review/preview-grid-fx-telegraphs.png`

Resultado de la inspeccion visual:

| Original | Dimensiones | Grilla real observada | Celdas con contenido | Observacion |
|---|---:|---|---:|---|
| hazards-destructible.png | 1254x1254 | 4x4 | 16/16 | Una sprite por celda; estados intacto/craqueado/critico/roto en orden. |
| terrain-hazards.png | 1536x1024 | 4x2 (celdas 384x512) | 8/8 | Proporcion 3:2 confirmada; sprites verticales, una por celda. |
| bullets-fx.png | 1254x1254 | 4x4 | 16/16 | Orbes, fragmentos, agujas y misiles, uno por celda. |
| boss-organs-fx.png | 1536x1024 | 4x2 (celdas 384x512) | 8/8 | Nucleos de interrupcion y escudos hexagonales, uno por celda. |
| fx-telegraphs.png | 1536x1024 | 4x2 (celdas 384x512) | 8/8 | Retículas, erupciones, flechas y bloqueos, uno por celda. |

No se encontro manifiesto previo con los 56 nombres en el repositorio
(`manifest-combat-effects-ui.json` describe otros atlas). Se uso como manifiesto
el orden entregado en el encargo, preservado literalmente en
`scratch/sprite-atlas-normalized/manifest-56-cells.json`.

### Limites proportionales enteros utilizados

- 1254 px / 4 -> `round(i*1254/4)` = `[0, 314, 627, 940, 1254]`
  (anchos de celda 314, 313, 313, 314).
- 1536 px / 4 -> `[0, 384, 768, 1152, 1536]` (384 por columna).
- 1024 px / 2 -> `[0, 512, 1024]` (512 por fila).

Los limites se dibujaron sobre las previsualizaciones y se comprobo que cada
sprite cae dentro de su celda. Ninguna celda quedo vacia, ninguna contiene dos
disenos distintos, ninguna sprite cruza un limite de forma que invalide la
extraccion. Los fragmentos de los estados "roto/shattered" son parte de un mismo
diseno y estan dentro de una sola celda, no son sprites duplicadas.

---

## 2. METODO DE RECORTE Y ESCALADO

Script: `scratch/sprite-atlas-review/normalize_atlases.py` (Pillow 13.0.0,
Python 3.12.10). No se dibujo ni regenero ningun sprite.

1. Leer cada PNG original en RGBA.
2. Recortar la celda con los limites indicados arriba.
3. Detectar el cuadro delimitador del contenido visible con `alpha.getbbox()`
   del canal alpha (cualquier pixel con alpha > 0).
4. Recortar los margenes transparentes innecesarios con ese bbox.
5. Escalar el contenido a un area util de `64 - 2*2 = 60` px por lado usando
   exclusivamente `Image.Resampling.NEAREST`, con
   `scale = min(60/ancho_contenido, 60/alto_contenido)`.
6. Mantener la relacion de aspecto del contenido original; no se estira ni se
   fuerza a ocupar toda la celda. Desvio maximo por redondeo: 0.87 %.
7. Centrar geometricamente el resultado en una superficie RGBA transparente de
   64x64, con desplazamiento `((64-ancho)//2, (64-alto)//2)`.
8. Separacion transparente garantizada: minimo 2 px en el eje limitante y mayor
   en el otro. Verificado: los 56 bboxes alpha finales estan dentro de
   `[2, 2, 62, 62]`.
9. Colocar las 56 celdas en las coordenadas del manifiesto, sin reordenar.
10. Exportar PNG optimizado y WebP lossless (`method=6`, `exact=True`) con
    transparencia. Verificacion independiente: `verify_outputs.py`: los pixeles
    RGBA decodificados del WebP son identicos a los del PNG en los cinco atlas
    (0 fallos).

No se convirtio ningun original completo directamente a WebP.

---

## 3. COORDENADAS REALES DE EXTRACCION (56 CELDAS)

Formato: `# | nombre | fila,columna | caja fuente [x0,y0,x1,y1] | bbox alfa dentro de la celda | tamano colocado`.
El bbox alfa es relativo a la caja fuente. La caja final es
`[(col-1)*64, (fila-1)*64, col*64, fila*64]`.

### hazards-destructible (4x4)

| # | nombre | f,c | caja fuente | bbox alfa | colocado |
|---:|---|---|---|---|---|
| 1 | slag_block_intact | 1,1 | [0, 0, 314, 314] | [0, 21, 314, 314] | [60, 56] |
| 2 | slag_block_cracked | 1,2 | [314, 0, 627, 314] | [0, 21, 313, 314] | [60, 56] |
| 3 | slag_block_critical | 1,3 | [627, 0, 940, 314] | [1, 9, 313, 314] | [60, 59] |
| 4 | slag_block_shattered | 1,4 | [940, 0, 1254, 314] | [1, 19, 296, 314] | [60, 60] |
| 5 | cyst_sac_closed | 2,1 | [0, 314, 314, 627] | [0, 0, 314, 313] | [60, 60] |
| 6 | cyst_sac_cracking | 2,2 | [314, 314, 627, 627] | [0, 0, 313, 313] | [60, 60] |
| 7 | cyst_sac_bloom | 2,3 | [627, 314, 940, 627] | [0, 0, 313, 313] | [60, 60] |
| 8 | cyst_sac_ruptured | 2,4 | [940, 314, 1254, 627] | [0, 0, 314, 313] | [60, 60] |
| 9 | forge_plate_intact | 3,1 | [0, 627, 314, 940] | [0, 0, 314, 313] | [60, 60] |
| 10 | forge_plate_dented | 3,2 | [314, 627, 627, 940] | [0, 0, 313, 313] | [60, 60] |
| 11 | forge_plate_overheated | 3,3 | [627, 627, 940, 940] | [1, 0, 313, 313] | [60, 60] |
| 12 | forge_plate_split | 3,4 | [940, 627, 1254, 940] | [0, 0, 300, 313] | [58, 60] |
| 13 | swarm_relay_idle | 4,1 | [0, 940, 314, 1254] | [0, 0, 314, 314] | [60, 60] |
| 14 | swarm_relay_active | 4,2 | [314, 940, 627, 1254] | [0, 0, 313, 314] | [60, 60] |
| 15 | swarm_relay_overload | 4,3 | [627, 940, 940, 1254] | [0, 0, 313, 314] | [60, 60] |
| 16 | swarm_relay_broken | 4,4 | [940, 940, 1254, 1254] | [0, 0, 314, 314] | [60, 60] |

### terrain-hazards (4x2)

| # | nombre | f,c | caja fuente | bbox alfa | colocado |
|---:|---|---|---|---|---|
| 1 | thermal_scar_hot | 1,1 | [0, 0, 384, 512] | [0, 0, 384, 512] | [45, 60] |
| 2 | thermal_scar_peak | 1,2 | [384, 0, 768, 512] | [1, 0, 384, 512] | [45, 60] |
| 3 | thermal_scar_cooling | 1,3 | [768, 0, 1152, 512] | [0, 0, 384, 512] | [45, 60] |
| 4 | thermal_scar_fading | 1,4 | [1152, 0, 1536, 512] | [0, 0, 366, 512] | [43, 60] |
| 5 | containment_wall_off | 2,1 | [0, 512, 384, 1024] | [0, 0, 384, 498] | [46, 60] |
| 6 | containment_wall_on | 2,2 | [384, 512, 768, 1024] | [5, 0, 364, 500] | [43, 60] |
| 7 | root_wall_solid | 2,3 | [768, 512, 1152, 1024] | [1, 0, 382, 500] | [46, 60] |
| 8 | root_wall_hatch | 2,4 | [1152, 512, 1536, 1024] | [7, 0, 323, 500] | [38, 60] |

### bullets-fx (4x4)

| # | nombre | f,c | caja fuente | bbox alfa | colocado |
|---:|---|---|---|---|---|
| 1 | split_orb_base | 1,1 | [0, 0, 314, 314] | [0, 19, 314, 314] | [60, 56] |
| 2 | split_orb_charge | 1,2 | [314, 0, 627, 314] | [0, 25, 313, 314] | [60, 55] |
| 3 | split_orb_plus | 1,3 | [627, 0, 940, 314] | [0, 18, 313, 314] | [60, 57] |
| 4 | split_orb_cross | 1,4 | [940, 0, 1254, 314] | [0, 25, 296, 314] | [60, 59] |
| 5 | shard_dark | 2,1 | [0, 314, 314, 627] | [0, 0, 313, 313] | [60, 60] |
| 6 | shard_ember | 2,2 | [314, 314, 627, 627] | [0, 0, 313, 313] | [60, 60] |
| 7 | shard_lance | 2,3 | [627, 314, 940, 627] | [0, 0, 313, 313] | [60, 60] |
| 8 | shard_magma | 2,4 | [940, 314, 1254, 627] | [0, 0, 313, 313] | [60, 60] |
| 9 | needle_bolt_1 | 3,1 | [0, 627, 314, 940] | [0, 0, 308, 313] | [59, 60] |
| 10 | needle_bolt_2 | 3,2 | [314, 627, 627, 940] | [0, 0, 313, 313] | [60, 60] |
| 11 | needle_bolt_trail | 3,3 | [627, 627, 940, 940] | [0, 0, 313, 313] | [60, 60] |
| 12 | needle_spark_split | 3,4 | [940, 627, 1254, 940] | [0, 0, 314, 313] | [60, 60] |
| 13 | scent_ember_shot | 4,1 | [0, 940, 314, 1254] | [0, 0, 314, 314] | [60, 60] |
| 14 | scent_orb_cyan | 4,2 | [314, 940, 627, 1254] | [0, 0, 313, 314] | [60, 60] |
| 15 | hunter_missile_1 | 4,3 | [627, 940, 940, 1254] | [1, 0, 313, 314] | [60, 60] |
| 16 | hunter_missile_trail | 4,4 | [940, 940, 1254, 1254] | [0, 0, 314, 314] | [60, 60] |

### boss-organs-fx (4x2)

| # | nombre | f,c | caja fuente | bbox alfa | colocado |
|---:|---|---|---|---|---|
| 1 | core_interrupt_closed | 1,1 | [0, 0, 384, 512] | [0, 4, 384, 512] | [45, 60] |
| 2 | core_interrupt_opening | 1,2 | [384, 0, 768, 512] | [1, 37, 372, 512] | [47, 60] |
| 3 | core_interrupt_exposed | 1,3 | [768, 0, 1152, 512] | [9, 53, 384, 512] | [49, 60] |
| 4 | core_interrupt_broken | 1,4 | [1152, 0, 1536, 512] | [1, 20, 372, 506] | [46, 60] |
| 5 | hex_shield_dormant | 2,1 | [0, 512, 384, 1024] | [0, 0, 384, 512] | [45, 60] |
| 6 | hex_shield_active | 2,2 | [384, 512, 768, 1024] | [0, 0, 384, 512] | [45, 60] |
| 7 | hex_shield_impact | 2,3 | [768, 512, 1152, 1024] | [0, 4, 384, 512] | [45, 60] |
| 8 | hex_shield_shattered | 2,4 | [1152, 512, 1536, 1024] | [0, 0, 368, 512] | [43, 60] |

### fx-telegraphs (4x2)

| # | nombre | f,c | caja fuente | bbox alfa | colocado |
|---:|---|---|---|---|---|
| 1 | target_reticle_warn | 1,1 | [0, 0, 384, 512] | [0, 19, 384, 512] | [47, 60] |
| 2 | eruption_warning | 1,2 | [384, 0, 768, 512] | [0, 0, 384, 512] | [45, 60] |
| 3 | lane_arrow_right | 1,3 | [768, 0, 1152, 512] | [0, 0, 384, 512] | [45, 60] |
| 4 | habit_lock_warn | 1,4 | [1152, 0, 1536, 512] | [1, 19, 374, 512] | [45, 60] |
| 5 | target_reticle_lock | 2,1 | [0, 512, 384, 1024] | [0, 0, 384, 512] | [45, 60] |
| 6 | eruption_imminent | 2,2 | [384, 512, 768, 1024] | [0, 0, 384, 512] | [45, 60] |
| 7 | lane_arrow_left | 2,3 | [768, 512, 1152, 1024] | [0, 0, 384, 512] | [45, 60] |
| 8 | habit_lock_active | 2,4 | [1152, 512, 1536, 1024] | [0, 0, 370, 512] | [43, 60] |

Manifiesto completo en JSON (incluye bboxes, offsets, hashes y colores por
celda): `scratch/sprite-atlas-normalized/manifest-56-cells.json`.

---

## 4. VERIFICACION DE TRANSPARENCIA Y SALIDAS

| Atlas | Dimension final | Grilla | PNG (bytes) | WebP (bytes) | Colores visibles | Transparencia | Directorio |
|---|---:|---:|---:|---:|---:|---:|---|
| hazards-destructible.webp | 256x256 | 4x4 | 98.085 | 81.966 | 12.566 | 48.5 % | `scratch/sprite-atlas-normalized/` |
| terrain-hazards.webp | 256x128 | 4x2 | 50.056 | 40.042 | 7.456 | 65.3 % | `scratch/sprite-atlas-normalized/` |
| bullets-fx.webp | 256x256 | 4x4 | 50.185 | 42.524 | 7.500 | 71.1 % | `scratch/sprite-atlas-normalized/` |
| boss-organs-fx.webp | 256x128 | 4x2 | 53.473 | 41.688 | 8.626 | 64.9 % | `scratch/sprite-atlas-normalized/` |
| fx-telegraphs.webp | 256x128 | 4x2 | 43.245 | 33.762 | 5.180 | 69.2 % | `scratch/sprite-atlas-normalized/` |
| **TOTAL** | - | **56 celdas** | **295.044** | **239.982** | - | - | - |

- Cada celda final mide exactamente 64x64.
- Los 56 bboxes alpha estan dentro de `[2,2,62,62]`; # celdas vacias: 0.
- WebP lossless con transparencia (`exact=True`): roundtrip RGBA identico al PNG
  en los cinco atlas (verificado con `verify_outputs.py`, 0 fallos).
- Colores visibles = cantidad de tuplas RGB unicas con alpha > 0.
- Las 56 celdas conservan el orden del manifiesto.

### Presupuesto de tamano

El total WebP es **239.982 bytes (234,4 KiB)**, por encima del objetivo de
100 KB. No se sacrifico calidad visual para forzar el presupuesto. Sondeos
realizados sobre las mismas salidas (NO aplicados):

| Opcion | Total estimado | Coste visual |
|---|---:|---|
| WebP lossless `exact=True` (entregado) | 239.982 bytes | Ninguno; RGBA byte-exacto. |
| WebP lossless `exact=False` | 214.078 bytes | Invisible; descarta solo RGB de pixeles con alpha=0, conserva alpha. |
| WebP lossy q95 | 121.030 bytes | Perdida en bordes y degradados. |
| WebP lossy q90 | 107.440 bytes | Perdida visible probable en contornos finos. |
| WebP lossy q85 | 97.008 bytes | Cumple 100 KB pero con perdida perceptible. |

Recomendacion: si el presupuesto es obligatorio, evaluar primero `exact=False`
(-10,8 % sin cambio visible) y despues decidir con el usuario entre aceptar
234 KiB o aplicar compresion con perdida. La causa del peso es que los
originales son arte generado con 116.000-220.000 colores unicos por atlas, no
una paleta pixel-art cerrada; cualquier reduccion fuerte es necesariamente
con perdida o cuantizacion de paleta.

---

## 5. HASHES SHA-256 (ORIGINAL = RESPALDO)

| Archivo | SHA-256 original | SHA-256 respaldo | Iguales |
|---|---|---|---|
| hazards-destructible.png | `1752CC46667A96FDABC732EC2A06FABAF3B3811B9373E439023A7229F8192576` | `1752CC46667A96FDABC732EC2A06FABAF3B3811B9373E439023A7229F8192576` | SI |
| terrain-hazards.png | `D024B1B247D45CA157BDC8446827C295E57CD5D3BDA541B634E01678E97D562F` | `D024B1B247D45CA157BDC8446827C295E57CD5D3BDA541B634E01678E97D562F` | SI |
| bullets-fx.png | `9AFF8D99695AFAA30D20EB79FFCEB2E10804A9DF93F7AB8403C64982CC859EEA` | `9AFF8D99695AFAA30D20EB79FFCEB2E10804A9DF93F7AB8403C64982CC859EEA` | SI |
| boss-organs-fx.png | `EC8550D641167B99834883D8168CF8FBDBAAD13FDC5F3BA3D0C78721D93F5D86` | `EC8550D641167B99834883D8168CF8FBDBAAD13FDC5F3BA3D0C78721D93F5D86` | SI |
| fx-telegraphs.png | `8247FC1586C04E55137367B74B6EDA3BC8750DDF5AB9C56E7254A7530E9ED5F0` | `8247FC1586C04E55137367B74B6EDA3BC8750DDF5AB9C56E7254A7530E9ED5F0` | SI |

Originales: `assets/sprites/atlases/`. Respaldos verificados:
`assets/sprites/source/generated-atlases/`. Los originales no se borraron,
sobrescribieron, redimensionaron ni movieron.

---

## 6. ESTADO DE LAS 56 CELDAS Y PROBLEMAS DETECTADOS

- 16/16 hazards-destructible: OK.
- 8/8 terrain-hazards: OK.
- 16/16 bullets-fx: OK.
- 8/8 boss-organs-fx: OK.
- 8/8 fx-telegraphs: OK.
- Celdas vacias: 0. Celdas con dos sprites: 0. Desorden respecto al manifiesto: 0.
- Problemas bloqueantes: NINGUNO.
- Observaciones no bloqueantes: las cajas de 1254 px no son divisibles en 4
  enteros (314/313/313/314); se usaron limites proportionales redondeados y la
  inspeccion visual confirmo que ningun sprite queda partido. Los originales de
  1536x1024 son 3:2 con celdas 384x512 y se adaptaron a atlas 2:1 de celdas
  64x64 conservando la proporcion (45x60 o similar), no estirando.

---

## 7. LIMITACIONES VISUALES QUE REQUIEREN INTERVENCION HUMANA

1. El escalado es Nearest Neighbor con factor no entero (314 -> ~60,
   384x512 -> ~45x60). Los pixeles pueden quedar de ancho desigual; conviene
   revisar en pantalla las formas finas: `needle_bolt_1/2/trail`,
   `hunter_missile_trail` y `scent_orb_cyan` (bullets-fx) y las flechas de
   `fx-telegraphs`.
2. Los atlas 3:2 se convierten en 2:1: las sprites altas ocupan ~60 px de alto
   y solo ~45 px de ancho dentro de la celda 64x64, con ~19 px libres a cada
   lado. Confirmar que ese tamano visible es el deseado dentro del juego.
3. Los originales tienen entre 116.000 y 220.000 colores unicos (degradados y
   antialiasing, no paleta pixel-art). El muestreo NN puede generar un ligero
   moteado de color frente a un pixel-art dibujado a mano. Revisar en movimiento.
4. El padding minimo es 2 px. Si el motor aplica escalado adicional o recorta
   bordes al dibujar, verificar que no se produzca clipping en los estados
   "shattered/broken".
5. Presupuesto: 234,4 KiB vs 100 KB. Requiere decision humana sobre calidad
   frente a peso antes de integrar.

---

## 8. PREVISUALIZACIONES DE CONTROL Y RUTAS FINALES

Previsualizacion maestra (cinco atlas completos sobre fondo de contraste):
`scratch/sprite-atlas-review/review-sheet-all.png`.

Cinco previsualizaciones por atlas (atlas ampliado 4x con cuadricula y numeros
externos + las 16 u 8 celdas ampliadas 4x con nombre y fondo de contraste):

- `scratch/sprite-atlas-review/review-hazards-destructible.png`
- `scratch/sprite-atlas-review/review-terrain-hazards.png`
- `scratch/sprite-atlas-review/review-bullets-fx.png`
- `scratch/sprite-atlas-review/review-boss-organs-fx.png`
- `scratch/sprite-atlas-review/review-fx-telegraphs.png`

Cinco salidas normalizadas (PNG de inspeccion + WebP lossless para runtime):

- `scratch/sprite-atlas-normalized/hazards-destructible.png` / `.webp`
- `scratch/sprite-atlas-normalized/terrain-hazards.png` / `.webp`
- `scratch/sprite-atlas-normalized/bullets-fx.png` / `.webp`
- `scratch/sprite-atlas-normalized/boss-organs-fx.png` / `.webp`
- `scratch/sprite-atlas-normalized/fx-telegraphs.png` / `.webp`

Manifiesto: `scratch/sprite-atlas-normalized/manifest-56-cells.json`.
Scripts de inspeccion, normalizacion y verificacion (solo `scratch/`):
`scratch/sprite-atlas-review/inspect_sources.py`, `normalize_atlases.py`,
`verify_outputs.py`.

**DETENCION:** la normalizacion termina aqui. Se espera la aprobacion visual del
usuario antes de integrar los atlas en `js/assets.js` o `js/interface.js`.
