# 08 - Pendientes, decisiones aprobadas y contradicciones

Este archivo cierra el expediente. No propone correcciones ni redisenos; solo
separa lo que falta, lo que ya fue decidido y lo que se contradice.

## 1. Alcance y limites de este expediente

- Repositorio auditado: `C:/dev/Kraken`, rama `feature/colmena-redesign`,
  HEAD `acd54404838df47bfbc5b302b3a928c7ca6eebfe`
  (`2026-11-24 14:28:34 -0500`).
- Solo se crearon archivos nuevos bajo `docs/expediente/`. No se modifico
  ningun archivo existente.
- `docs/SESIONES.md` **no se edito**. La regla de `AGENTS.md` pide agregar una
  entrada a `docs/SESIONES.md` en cada sesion; el encargo de este expediente
  prohibe tocar archivos existentes. **Conflicto registrado**, no resuelto:
  se priorizo el encargo explicito de solo crear archivos en
  `docs/expediente/`.
- No se abrio ningun HTML de `dist/` (pesan varios MB en base64). Toda
  afirmacion sobre el build sale de metadatos (`Length`, `LastWriteTime`) y de
  `tools/build-standalone.ps1`, no del HTML generado.

## 2. B-20 a B-28: NO ENCONTRADOS

`docs/PROJECT_WIDE_AUDIT.md` solo define **B-01 a B-19**:

```text
PROJECT_WIDE_AUDIT.md:394  B-01 ... B-19
PROJECT_WIDE_AUDIT.md:412  B-19
```

Busqueda ejecutada:

```text
Select-String -Pattern 'B-(2[0-8])' sobre el repo,
excluyendo dist/, _archivo/, .git/, node_modules/, docs/expediente/
=> NO_MATCHES_OUTSIDE_EXPEDIENTE
```

Resultado: **B-20 a B-28 no existen en el repositorio**. No hay enunciado,
linea base ni codigo asociado. Se registran como **NO ENCONTRADO / NO
VERIFICADO**. Cualquier auditoria de esos IDs requiere que el auditor externo
aporte el enunciado.

## 3. Decisiones del desarrollador que NO son errores

Estas decisiones fueron aprobadas y se registran como contexto, no como
hallazgos:

| Decision | Evidencia en codigo | Estado |
|---|---|---|
| El SELLO es estado de integridad, no un modo | `js/core.js` (save v14), `qa-seal.js` 9/9 | Aprobado |
| VIGIA / COLMENA / TALADRO / ESPIRAL con ajuste 12.5 | `js/config.js` y `js/bosses.js` | Aprobado manualmente |
| B-14: tags `capacitor`/`fromCapacitor` sin lector | `js/bosses.js:1254,1303` | Aprobado (dato muerto aceptado) |
| CARRONERO 13.1B sin prueba manual | `docs/CARRONERO_IMPLEMENTATION_REPORT.md:6,191` | **PENDIENTE** de prueba manual del usuario |
| `NK.GRADE_CONFIG` sin calibrar | `js/config.js:689-708` | Provisional aprobado |
| `NK.SCORE_TO_SCRAP` 5 % / tope 200 | `js/config.js:1474-1480` | Provisional aprobado |
| Multiplicador ABISMO, recorte de velocidad de jefes, zona negada, SILENCIO N10 | `js/config.js:256-287` | Provisional aprobado |
| Godot fuera de alcance | no hay codigo Godot en el repo | Fuera de alcance |

No se reportan como defectos. En `03_hallazgos_B01_B28.md` se explica el
estado real de cada uno.

## 4. Contradicciones documentales (B-19)

El codigo y la ejecucion contradicen varios documentos. Se listan sin
corregirlos:

| Documento | Dice | Realidad verificada |
|---|---|---|
| `docs/PLAN_REBALANCE_Y_DIFICULTADES.md:96` | CERO x2,50 | `js/config.js:226` `score: 3.00` |
| `docs/ESTADO_ACTUAL.md:51` | check-all 4/4 | ejecucion real `Total: 3/4 passed` |
| `docs/CONTEXTO_CLAUDE_2026-11-05.md:43` | check-all 4/4 | idem |
| `docs/CORE_BOSSES_PATTERN_AUDIT.md:472` | check-all 4/4 | idem |
| `docs/VISION_RETOMA.md:107,110` | check-all 4/4 | idem |
| `docs/REGLAS_OBSOLETAS.md:29,44` | marca esos documentos como obsoletos | consistente con la realidad |

Salida real de `node tools/check-all.js` (captura del 2026-12-02 en
`docs/expediente/checkall_run.txt`; re-ejecucion del 2026-12-03 con resultado
identico en `docs/expediente/checkall_run_final.txt`):

```text
FAIL tools/qa-sprite-atlases.js: PASS: 1. existencia de los cinco WebP integrados
FAIL tools/qa-taladro.js: C:\dev\Kraken\tools\qa-taladro.js:120
FAIL tools/qa-espiral.js: C:\dev\Kraken\tools\qa-espiral.js:122
...
Total: 3/4 passed
```

Exit code: **1**. `node --check` de los 8 modulos: **OK**. `git diff --check`:
**OK**. `qa-refs`: **OK**.

## 5. QA que falla o queda fuera de `check-all`

`check-all` corre 42 scripts (`tools/check-all.js:22-65`) mas `qa-refs`
(`tools/check-all.js:130`). Hay **48** scripts `qa-*.js`; 5 quedan fuera:

- `qa-boss-economy.js`: `graftsGiven=undefined excede 2` (falla).
- `qa-colmena.js`: `x=1123.6203760196738` (falla).
- `qa-gamepad.js`: `RESULTADO GAMEPAD FALSO 2/6` con **exit 0** (falso verde).
- `qa-purge-iteration.js`: 3/3 (pasa).
- `qa-vigia.js`: `Debe programar pendingAimed` (falla).

Dentro de `check-all` fallan:

- `qa-sprite-atlases.js`: `Cannot read properties of undefined (reading 'keys')`.
- `qa-taladro.js`: mismo error en `tools/qa-taladro.js:120`.
- `qa-espiral.js`: mismo error en `tools/qa-espiral.js:122`.

Causa comun de los tres: `NK.ui.universalAtlases` no existe. Es B-03.

## 6. Pendiente de prueba manual

- **CARRONERO 13.1B**: el informe lo deja explicitamente pendiente
  (`docs/CARRONERO_IMPLEMENTATION_REPORT.md:6` "Pendiente: prueba manual del
  usuario (NO realizada en esta fase)"; seccion 10 en linea 191). El arnes
  `qa-carronero.js` pasa 20/20, pero eso no sustituye la prueba manual.
- **Campana completa CERO / ABISMO**: nunca se ha jugado una campana completa
  con el codigo actual (estado declarado en `AGENTS.md`).
- **Revision visual en ventana visible**: el navegador integrado no permite
  captura; queda pendiente para el usuario.

## 7. Puntos NO VERIFICADOS

Se marcan como NO VERIFICADO, no como hechos:

- **"9 arneses reimplementan logica"** (B-18): el numero 9 aparece en
  `docs/PROJECT_WIDE_AUDIT.md:411,475`, pero este expediente no identifico
  cuales 9. **NO VERIFICADO**.
- **Generador de WebP**: no se encontro en `tools/` un script que regenere
  todos los WebP desde los PNG. **NO VERIFICADO** si existe fuera de `tools/`.
- **Correspondencia exacta del HTML de `dist/` con el codigo actual**: el HTML
  es anterior al HEAD y hay 7 archivos modificados sin commit. **NO
  VERIFICADO**; solo se afirma que no se puede garantizar.
- **Valores calibrados de grade / score->chatarra / ABISMO**: son
  provisionales por decision. **NO VERIFICADO** en partida real.
- **B-20 a B-28**: **NO ENCONTRADO** (ver seccion 2).

## 8. Resumen de archivos del expediente

| Archivo | Contenido |
|---|---|
| `00_estado.md` | Estado del repo, HEAD, archivos modificados, resumen ejecutivo |
| `01_inventario.md` | Inventario de modulos, lineas y responsabilidades |
| `02_qa.md` | Los 48 arneses, matriz y resultados |
| `03_hallazgos_B01_B28.md` | B-01 a B-19 verificados; B-20 a B-28 no encontrados |
| `04_jefes.md` | 10 Nodos, Semilla, guardianes, mecanicas especiales |
| `05_enemigos_director.md` | 14 enemigos, oleadas, Amenaza, muerte, rescate |
| `06_mejoras_naves_economia.md` | 6 naves, mejoras, poderes, economia, dificultades |
| `07_assets.md` | PNG/WebP, manifest de atlas, build autonomo |
| `08_pendientes.md` | Este archivo |

## 9. Cierre

El expediente es **solo evidencia**. No se corrigio ningun hallazgo, no se
regenero `dist/`, no se edito `docs/SESIONES.md` y no se toco `proyecto/`.
Los fallos de `check-all` se registran como hechos, no se arreglaron.
