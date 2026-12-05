# 00 - Estado del repositorio

Expediente de evidencia para auditoria externa. Captura de la bateria QA y de
`git status`: **2026-12-02**; redaccion final y lectura de codigo: **2026-12-03**.
Directorio de trabajo: `C:\dev\Kraken`. No se modifico ningun archivo existente; este
expediente solo agrega archivos nuevos bajo `docs/expediente/`.

## Leyenda de evidencia

- **CODIGO**: leido directamente en el archivo y linea citada.
- **EJECUTADO**: comando ejecutado en esta sesion; se pega salida real y codigo de salida.
- **NO VERIFICADO**: no fue posible comprobarlo con el codigo o un comando.
- **NO ENCONTRADO**: se busco y no existe en el repositorio.

## 1. Identidad del repositorio

| Dato | Valor | Evidencia |
|---|---|---|
| Ruta | `C:\dev\Kraken` | entorno de la sesion |
| Rama | `feature/colmena-redesign` | `git rev-parse --abbrev-ref HEAD` |
| HEAD | `acd54404838df47bfbc5b302b3a928c7ca6eebfe` | `git rev-parse HEAD` |
| Fecha HEAD | `2026-11-24 14:28:34 -0500` | `git log -1 --format="%H\|%ad\|%s" --date=iso` |
| Mensaje HEAD | `docs: vinetas de desenlace implementadas` | idem |
| `NK.VERSION` | `'3.0.0'` | `js/config.js:10` |
| Version de guardado | `14` | `js/core.js:153`, `js/core.js:399` |
| Scripts QA | 48 archivos `tools/qa-*.js` | `(Get-ChildItem tools\qa-*.js).Count` = 48 |

```text
$ git rev-parse --abbrev-ref HEAD
feature/colmena-redesign
$ git rev-parse HEAD
acd54404838df47bfbc5b302b3a928c7ca6eebfe
$ git log -1 --format="%H|%ad|%s" --date=iso
acd54404838df47bfbc5b302b3a928c7ca6eebfe|2026-11-24 14:28:34 -0500|docs: vinetas de desenlace implementadas
```

## 2. Orden de carga de modulos

`index.html:80-87` (CODIGO):

```html
80:<script src="js/rng.js"></script>
81:<script src="js/config.js"></script>
82:<script src="js/core.js"></script>
83:<script src="js/assets.js"></script>
84:<script src="js/entities.js"></script>
85:<script src="js/bosses.js"></script>
86:<script src="js/director.js"></script>
87:<script src="js/interface.js"></script>
```

El mismo orden usa `tools/check-all.js:11-20` para `node --check` y lo repiten los
arneses que cargan los modulos en un contexto VM.

## 3. Tamano de los archivos de codigo

| Archivo | Lineas | Bytes |
|---|---:|---:|
| `index.html` | 82 | 6.631 |
| `css/game.css` | 657 | 76.604 |
| `js/rng.js` | 106 | 3.510 |
| `js/config.js` | 1.469 | 89.721 |
| `js/core.js` | 2.632 | 124.678 |
| `js/assets.js` | 162 | 12.351 |
| `js/entities.js` | 2.788 | 120.798 |
| `js/bosses.js` | 2.191 | 102.430 |
| `js/director.js` | 1.210 | 55.532 |
| `js/interface.js` | 5.214 | 334.203 |

Conteos auxiliares (EJECUTADO): `tools/` 64 archivos, de los cuales 48 son
`qa-*.js`; `docs/` 57 archivos `.md`.

## 4. `git status --porcelain` (45 entradas)

Capturado inmediatamente antes de ejecutar `check-all` en esta sesion. Es identico
al capturado inmediatamente despues (ver seccion 5).

```text
 M docs/SESIONES.md
 M js/bosses.js
 M js/config.js
 M js/director.js
 M js/entities.js
 M js/interface.js
 M tools/check-all.js
?? SPRITE_ATLAS_INTEGRATION_REPORT.md
?? SPRITE_ATLAS_NORMALIZATION_REPORT.md
?? TALADRO_IMPLEMENTATION_REPORT.md
?? TALADRO_IMPLEMENTATION_SPEC.md
?? assets/sprites/atlases/boss-organs-fx.png
?? assets/sprites/atlases/boss-organs-fx.webp
?? assets/sprites/atlases/bullets-fx.png
?? assets/sprites/atlases/bullets-fx.webp
?? assets/sprites/atlases/fx-telegraphs.png
?? assets/sprites/atlases/fx-telegraphs.webp
?? assets/sprites/atlases/hazards-destructible.png
?? assets/sprites/atlases/hazards-destructible.webp
?? assets/sprites/atlases/terrain-hazards.png
?? assets/sprites/atlases/terrain-hazards.webp
?? assets/sprites/source/generated-atlases/
?? config_diff.txt
?? docs/CARRONERO_DESIGN_AUDIT.md
?? docs/CARRONERO_IMPLEMENTATION_REPORT.md
?? docs/CORE_BOSSES_PATTERN_AUDIT.md
?? docs/ESPIRAL_CORREDOR_12_5.md
?? docs/ESPIRAL_COSTURA_IMPLEMENTATION_REPORT.md
?? docs/ESPIRAL_DESIGN_AUDIT.md
?? docs/ESPIRAL_IMPLEMENTATION_REPORT.md
?? docs/ESPIRAL_PLAYTEST_REDESIGN.md
?? docs/PROJECT_WIDE_AUDIT.md
?? docs/REGLAS_OBSOLETAS.md
?? docs/SPRITE_ATLAS_CELL_MANIFEST.md
?? docs/expediente/
?? js/bosses.js.diff_orig
?? scratch/
?? tools/qa-boss-economy.js
?? tools/qa-carronero.js
?? tools/qa-colmena.js
?? tools/qa-espiral.js
?? tools/qa-purge-iteration.js
?? tools/qa-sprite-atlases.js
?? tools/qa-taladro.js
?? tools/qa-vigia.js
```

Observaciones verificables:

- Hay 7 archivos rastreados modificados y sin commit: `docs/SESIONES.md`,
  `js/bosses.js`, `js/config.js`, `js/director.js`, `js/entities.js`,
  `js/interface.js`, `tools/check-all.js`.
- `docs/expediente/` es nuevo y lo crea esta tarea. No habia sido commiteado.
- No hay cambios en `assets/` rastreados; los atlas nuevos estan sin rastrear.
- El HTML generado de `dist/` no aparece en `git status` (esta ignorado o
  rastreado sin cambios); ver `00` seccion 7.

## 5. Ejecucion de `check-all` y estado antes/despues

Comando ejecutado en esta sesion (EJECUTADO):

```text
$ node tools/check-all.js
EXIT=1
STATUS_BEFORE_LINES=45
STATUS_AFTER_LINES=45
SAME=True
```

Salida completa en `docs/expediente/checkall_run.txt`. Resumen literal:

```text
=== RESUMEN ===
PASS node-syntax
FAIL qa-scripts
PASS git-diff-check
PASS qa-refs

Total: 3/4 passed
```

- `node --check` de los 8 modulos: 8/8 OK.
- `git diff --check`: OK.
- `qa-refs`: OK.
- `qa-scripts`: FAIL por 3 scripts (`qa-sprite-atlases.js`, `qa-taladro.js`,
  `qa-espiral.js`). El detalle esta en `02_qa.md`.
- El estado de git no cambio por ejecutar la bateria.
- Re-ejecutado el **2026-12-03** para confirmar vigencia: mismo resultado
  `Total: 3/4 passed`, exit 1, mismos 3 FAIL. Salida en
  `docs/expediente/checkall_run_final.txt` (4.130 bytes).

## 6. `git log --oneline -n 30`

```text
acd5440 docs: vinetas de desenlace implementadas
cf7d182 art: fuente JPG de las vinetas de desenlace
4707e43 feat(ui): vinetas de desenlace en la pantalla de victoria
e5a3a3d docs: audio validado por el usuario
13674be art: insignias de desenlace del arte historico aprobado
4d084ff feat(fx): haz hostil con sprite de energia carmesi para los jefes
668aa58 docs: estado vigente tras cierre de canon, QA, limpieza y audio
1d3e180 tune: suavizar agudos y efectos punzantes; regenerar audicion
1c3d944 fix(fx): activar el dibujo del haz laser con sus 4 frames
9433d82 chore: archivar arte sin uso y limpiar logs de QA
90fb242 test: arnes de 24 pruebas para las nuevas funciones y replay
e520bc8 feat: Nodo 0, modo espejo, fusiones, parasito y libreas de desenlace
36e891e docs: registro de las fuentes PNG movidas a source
98ab39a docs: registro del reemplazo de 4 atlas
1474648 docs: registro del build de prueba con WIP
7dd4813 docs: fix de rueda del raton y estado
9489ea0 fix(ui): la rueda del raton desplaza los paneles con scroll
6896450 docs: Paso 8 cerrado y estado actualizado
4f1d16e fix(audio): Paso 8 - mute persistente, duck en avisos y tono segun genoma
65580f6 docs: nombre estable del HTML y estado al 2026-11-24
f535a61 build: nombre de HTML estable con la version del juego
58256ce docs: build final y cierre de sesion
d0329f8 feat: favicon local y gotas de injerto en encuentros de jefe
60e5d31 docs: estado actualizado tras cierre de QA y campanas
96ae670 test: WAV de audicion con los 46 efectos del sfxr
baca47c test: campana completa de 10 Nodos para los tres protocolos
da181ba test: versionar qa-sfxr y anadirlo a check-all
8c33ca7 feat: FX con sprites para fases, laser, sello, sinergias y contratos
aa2ac65 Recomponer el encuadre de la portada en vertical
6df53f9 Hacer mas visible el parallax de la portada
```

## 7. Build generado

`dist/` contiene un solo HTML (CODIGO/ficheros):

| Archivo | Bytes | Ultima escritura |
|---|---:|---|
| `dist/Eco_Protocolo_Kraken_v3.0.0.html` | 9.354.153 | 24/11/2026 02:27 p.m. |

El HEAD es de `2026-11-24 14:28:34 -0500`, un minuto despues de la escritura del
build. Ademas hay cambios sin commit en 7 archivos rastreados, por lo que el HTML
de `dist/` no puede representar el estado actual del codigo. No se abrio ni se
audito el contenido del HTML generado (regla de AGENTS.md).

## 8. Archivos de evidencia de esta sesion

Todos dentro de `docs/expediente/`:

| Archivo | Contenido |
|---|---|
| `_status_now_before.txt` | `git status --porcelain` antes de `check-all` (45 lineas) |
| `checkall_run.txt` | salida completa de `node tools/check-all.js` |
| `_qa_table.md` | tabla de los 48 scripts QA: membresia, modo, lecturas, asserts |
| `_qa_all/` | salida individual de cada `tools/qa-*.js` |
| `_cfg_dump.txt` | volcado estructurado de las tablas de `js/config.js` |
| `_boss_index.txt` | indices de jefes, funciones y despacho de patrones |
| `_spawn_index.txt` | todas las rutas de spawn y topes de densidad |
| `_consumers.txt` | consumidores de mejoras, naves, economia y poderes |
| `_webp_dims.txt` | 125 WebP con dimensiones leidas del header |
| `_git_log_status.txt` | log de 30 y estado al momento de la captura |

## 9. Conflicto de instrucciones (declarado, no resuelto)

`AGENTS.md` exige agregar una entrada a `docs/SESIONES.md` en cada reporte. El
encargo de este expediente prohibe modificar archivos existentes. **NO HECHO**:
no se edito `docs/SESIONES.md`; se deja constancia del conflicto en este archivo y
en `08_pendientes.md`.

## 10. Diferencias con documentos previos

- `docs/PROJECT_WIDE_AUDIT.md:380` afirma "48 arneses `qa-*.js`; 42 en el array de
  `check-all.js:22-65` mas `qa-refs`". Verificado: 48 scripts, 42 en el array
  (`tools/check-all.js:22-65`) y `qa-refs` ejecutado aparte
  (`tools/check-all.js:128-140`). Coincide.
- El mismo documento describe el estado en un HEAD anterior al actual. Varios
  hallazgos B-01..B-19 ya no coinciden con el codigo; se detallan en `03`.
