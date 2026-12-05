# 03 - Hallazgos B-01 a B-28

Este documento contrasta la lista de hallazgos con el codigo real en el estado
capturado (`HEAD acd5440`, mas 7 archivos rastreados modificados sin commitear).
No corrige nada. Cada fila separa lo que dice el documento, lo que hace el
codigo y el veredicto.

Fuente unica de B-01 a B-19: `docs/PROJECT_WIDE_AUDIT.md:394-412`.
B-20 a B-28: **NO ENCONTRADO**.

## 0. Metodo y advertencia de estado

- Los numeros de linea del documento de auditoria no siempre coinciden con el
  codigo actual porque `js/bosses.js`, `js/config.js`, `js/director.js`,
  `js/entities.js`, `js/interface.js` y `tools/check-all.js` estan modificados
  sin commitear. Donde hay deriva se cita la linea actual y se anota.
- "Visto en codigo" = lectura directa del archivo en esta sesion.
- "Ejecutado" = comando corrido en esta sesion; la salida esta en
  `docs/expediente/`.
- "NO VERIFICADO" = no se pudo comprobar con evidencia pegada.

## 1. Tabla resumen

| ID | Prioridad (doc) | Estado en el documento | Estado segun evidencia | Evidencia principal |
|---|---|---|---|---|
| B-01 | P0 | CORREGIDO | **CORREGIDO** (confirmado) | `js/entities.js:2242` |
| B-02 | P1 | ABIERTO | **ABIERTO** | `js/config.js:1221-1279`; sin consumidores |
| B-03 | P1 | ABIERTO | **ABIERTO** | `tools/qa-sprite-atlases.js:207`; `js/interface.js:219` |
| B-04 | P1 | ABIERTO | **ABIERTO** | 6 de 7 arneses fallan (ver `02_qa.md`) |
| B-05 | P1 | ABIERTO | **PARCIAL / matiz**: `state` si es visible; `NK.core` no existe | `js/core.js:477-482`; `js/bosses.js:10` |
| B-06 | P1 | ABIERTO | **ABIERTO** (confirmado) | `js/interface.js:4578-4580,4851` |
| B-07 | P1 | ABIERTO | **ABIERTO** | `js/core.js:2160-2169` |
| B-08 | P1 | ABIERTO | **ABIERTO** | `js/bosses.js:679-714,2119-2129` |
| B-09 | P1 | RIESGO (no reproducido) | **NO REPRODUCIDO** | `js/director.js:323,330-335,1190` |
| B-10 | P1 | ABIERTO | **ABIERTO** | `js/director.js:1168`; `js/entities.js:953-956` |
| B-11 | P2 | ABIERTO | **ABIERTO** | `js/bosses.js:1540,1568` |
| B-12 | P2 | ABIERTO | **ABIERTO PARCIAL** | `js/bosses.js:40-42,975,989-1000` |
| B-13 | P2 | ABIERTO | **ABIERTO** | `js/bosses.js:136-163` |
| B-14 | P2 | ABIERTO | **APROBADO** (dato muerto aceptado; no es error) | `js/bosses.js:1254,1303` |
| B-15 | P2 | ABIERTO | **ABIERTO** | `docs/SESIONES.md` 43 vs 889 lineas |
| B-16 | P2 | ABIERTO | **ABIERTO** | `dist/...v3.0.0.html` 24/11 14:27 vs HEAD 14:28 |
| B-17 | P2 | ABIERTO | **ABIERTO** | `js/config.js:1358`; `js/core.js:1446` |
| B-18 | P3 | ABIERTO | **PARCIAL / NO VERIFICADO** | `qa-gamepad` 2/6 exit 0 |
| B-19 | P3 | ABIERTO | **ABIERTO** | `docs/ESTADO_ACTUAL.md:51`; `docs/REGLAS_OBSOLETAS.md:29,44` |
| B-20..B-28 | - | (no existen en el documento) | **NO ENCONTRADO** | busqueda sin coincidencias |

## 2. Detalle por hallazgo

### B-01 - Acceso a `b.homing` con `undefined`

Documento: `docs/PROJECT_WIDE_AUDIT.md:394` dice **CORREGIDO**.

Codigo actual (`js/entities.js:2236-2242`):

```text
2236:  function updateEnemyBullets(dt) {
2237:    const sdt = dt * state.slowFactor;
2238:    for (let i = state.enemyBullets.length - 1; i >= 0; i--) {
2239:      const b = state.enemyBullets[i];
2240:      // El array puede haberse vaciado o reasignado DENTRO del bucle (purga
2241:      // de 200 roces, muerte CERO con RELEE, onda de TITAN): protege el acceso.
2242:      if (!b) continue;
```

Veredicto: **CORREGIDO**. La guarda existe antes de leer `b.homing` en la linea
2244. No se reproduce el fallo original.

### B-02 - Configuracion de Etapa B sin motor

Documento: `docs/PROJECT_WIDE_AUDIT.md:395` lo declara ABIERTO.

Evidencia de que las claves existen solo en `js/config.js`:

```text
config.js:1221 followUp
config.js:1245 channel
config.js:1252 doublePulse
config.js:1257 flank
config.js:1272 scarDuration
config.js:1247 maxAlive
config.js:1274 shardSpeed
```

Busqueda de consumidores en `js/bosses.js`, `js/entities.js`, `js/interface.js`
y `js/core.js`:

```text
$ Select-String -Path js\bosses.js,js\entities.js,js\interface.js,js\core.js -Pattern "followUp|doublePulse|scarDuration|spiralSeam|bossScars"
(sin resultados)
```

`spiralSeam` y `bossScars` solo se asignan a `null` / `[]` en `js/director.js`:

```text
director.js:184 state.bossScars = [];
director.js:185 if (state.boss) state.boss.spiralSeam = null;
director.js:508 state.bossScars = [];
director.js:509 if (state.boss) state.boss.spiralSeam = null;
director.js:1072 state.bossScars = [];
director.js:1073 if (state.boss) state.boss.spiralSeam = null;
```

Veredicto: **ABIERTO**. Son datos de configuracion que no llegan a ningun
consumidor. No se corrige (jefes protegidos por decision del usuario).

### B-03 - Integracion de atlas ausente

Documento: `docs/PROJECT_WIDE_AUDIT.md:396`.

Fallo real (`docs/expediente/_qa_sprite.txt`):

```text
for (const key of ctx.NK.ui.universalAtlases.keys) {
TypeError: Cannot read properties of undefined (reading 'keys')
    at createEngine (C:\dev\Kraken\tools\qa-sprite-atlases.js:207:48)
```

`universalAtlases` no existe en `js/`:

```text
$ Select-String -Path js\*.js -Pattern "universalAtlases"
(sin resultados)
```

El cargador real es `ensureSpriteAtlas` (`js/interface.js:219`), y no se exporta
a `NK` (no hay `NK.ensureSpriteAtlas` en `js/interface.js`; solo
`js/assets.js:151-152` lo intenta leer).

Atlas WebP del manifiesto sin referencia en `js/`, `css/` ni `index.html`
(busqueda del nombre de archivo exacto, incluida la extension `.webp`):

```text
boss-organs-fx.webp refs=0
bullets-fx.webp refs=0
fx-telegraphs.webp refs=0
hazards-destructible.webp refs=0
terrain-hazards.webp refs=0
ui-buttons.webp refs=0   (solo un comentario con el texto 'ui-buttons' en css/game.css:293)
ui-frame.webp refs=0     (css/game.css:280 usa ui-frame-9.webp, no ui-frame.webp)
ui-frame-9.webp refs=1
```

Si se busca el token sin extension, `ui-buttons` aparece una vez (comentario) y
`ui-frame` aparece dentro de `ui-frame-9.webp`. Por eso el conteo exacto por
archivo es el de arriba.

Veredicto: **ABIERTO**. Tres arneses de `check-all` fallan por esta causa
(ver `02_qa.md`).

### B-04 - 6 de 7 arneses de Etapa B fallan

Documento: `docs/PROJECT_WIDE_AUDIT.md:397`.

Ejecutado en esta sesion: `qa-vigia`, `qa-colmena`, `qa-taladro`, `qa-espiral`,
`qa-boss-economy`, `qa-sprite-atlases` fallan; `qa-purge-iteration` pasa 3/3.
Salidas literales en `02_qa.md` seccion 4 y en `docs/expediente/_qa_*.txt`.

Veredicto: **ABIERTO**. Confirmado con ejecucion real.

### B-05 - `recordRun` y `NK.core.dailyKey`

Documento: `docs/PROJECT_WIDE_AUDIT.md:398` afirma que `recordRun` lee un
`state` inexistente y que `NK.core.dailyKey` no existe.

Codigo (`js/core.js:477-482`):

```text
477:      const score = (typeof state !== 'undefined' && state.score) ? ...
482:      const today = (typeof NK.core !== 'undefined' && NK.core && typeof NK.core.dailyKey === 'function') ? NK.core.dailyKey() : new Date().toISOString().split('T')[0];
```

Matiz verificado: `state` **si** es visible entre scripts clasicos porque cada
modulo declara en el nivel superior:

```text
bosses.js:10:const state = NK.state;
director.js:10:const state = NK.state;
entities.js:11:const state = NK.state;
interface.js:9:const state = NK.state;
```

Por tanto la primera mitad del hallazgo ("state inexistente") es **incorrecta
en el navegador**: `typeof state !== 'undefined'` es verdadero. La segunda mitad
si se sostiene: `NK.core` nunca se asigna en `js/`:

```text
$ Select-String -Path js\*.js -Pattern "NK\.core\s*="
(sin resultados)
```

Solo hay lecturas en `js/core.js:482` y `js/director.js:89`. El fallback ISO se
usa siempre. `NK.save.dailyKey` si existe (`js/core.js:558-561`).

Veredicto: **PARCIAL**. El hallazgo mezcla un falso positivo (`state`) con un
defecto real (nombre del objeto `NK.core`). Se registra la diferencia; no se
cambia nada.

### B-06 - Contrato desde CTA siempre `none`

Documento: `docs/PROJECT_WIDE_AUDIT.md:399`.

Codigo (`js/interface.js:4578-4580,4851`):

```text
4578:      const contractSel = document.getElementById('kraken-contract');
4579:      const chosenContract = contractSel ? contractSel.value : 'none';
4580:      if (NK.state) NK.state.contract = chosenContract;
...
4851:  byId('landing-play').addEventListener('click', () => { NK.audio.ensure(); NK.audio.sfxClick(); startRun(); });
```

`startRun()` se llama sin `options`; el selector existe pero su valor por
defecto es `none` (se limpia en 4581-4584). La evaluacion del contrato solo
ocurre al caer un jefe (`js/director.js:651-671`). Las banderas de uso se
marcan en `js/entities.js:194,221,794,2042`.

Veredicto: **ABIERTO**. Desde el CTA el contrato es `none` y no hay camino
visible que lo fije antes de `startRun`.

### B-07 - LECTURA con genoma archivado

Documento: `docs/PROJECT_WIDE_AUDIT.md:400`.

`NK.genome.current()` (`js/core.js:2160-2169`) devuelve
`archive.active.vector` o el ultimo run archivado, **no** el run vivo:

```text
2165:      if (archive.active && valid(archive.active.vector)) return archive.active.vector.slice();
2167:      for (let i = runs.length - 1; i >= 0; i--) if (runs[i] && valid(runs[i].vector)) return runs[i].vector.slice();
```

Consumidores en UI: `js/interface.js:1343,1351,1368,3269,3898`. El run vivo
existe como `NK.genome.snapshot()` (`js/core.js:2390`) y se usa en
`js/bosses.js:396-407`, pero no en el indicador.

Veredicto: **ABIERTO**. El indicador puede mostrar una lectura de archivo
mientras se juega.

### B-08 - `setupPhase` no limpia salvas pendientes

Documento: `docs/PROJECT_WIDE_AUDIT.md:401`.

`setupPhase` (`js/bosses.js:679-714`) reinicia `continuous`, `attacks`,
`timers`, `spiral*`, `reverse*`, `farewells`, `signature*`, `lanePattern*`,
`silence*`, pero **no** toca `pendingMissiles`, `pendingVolley`, `exposed`,
`dischargeWindup`, `dischargeGeometry` ni `echoTimer`. `advancePhase`
(`js/bosses.js:716-745`) limpia arrays de estado en 734-742, tampoco esos
campos. El consumo de `pendingMissiles` esta en `js/bosses.js:2119-2129` y el
de `pendingVolley` en 2129.

Veredicto: **ABIERTO**. Una salva pendiente de la fase anterior puede dispararse
en la fase nueva.

### B-09 - Guardas jefe/guardian

Documento: `docs/PROJECT_WIDE_AUDIT.md:402` lo marca RIESGO no reproducido.

Guardas actuales (`js/director.js:323,330-335,1190`):

```text
323:    if (state.bossActive || state.boss || state.miniboss) return;
330:    if (sentinel && state.threat >= need * guardianAt) {
331:      state.minibossPending = sentinel;
332:      if (!state.enemies.length) startMiniBoss(sentinel);
333:      return;
334:    }
335:    if (state.threat >= need) startBoss();
...
1190:    if (state.minibossPending && !state.enemies.length) startMiniBoss(state.minibossPending);
```

`startMiniBoss` vuelve a guardar (`js/director.js:338-340`). No se encontro
camino que cree jefe y guardian a la vez; no se reprodujo.

Veredicto: **NO REPRODUCIDO**. Se mantiene como riesgo teorico.

### B-10 - Zona negada burla el tope de densidad

Documento: `docs/PROJECT_WIDE_AUDIT.md:403`.

`js/director.js:1163-1169` crea un `grunt` directo por temporizador:

```text
1168:      NK.entities.spawnEnemy('grunt', { x: (lane + 0.5) * state.W / 3, y: -30 });
```

`spawnEnemy` (`js/entities.js:843-951`) no comprueba `maxEnemies`; el tope
`14 + Math.min(6, node)` solo existe en `spawnRandomEnemy`
(`js/entities.js:953-956`).

Veredicto: **ABIERTO**. La zona negada puede superar el tope de diseno.

### B-11 - Banners con nombre equivocado

Documento: `docs/PROJECT_WIDE_AUDIT.md:404`.

```text
bosses.js:1540:    if (NK.ui) NK.ui.showBanner('TALADRO - ESCORIA');
bosses.js:1568:    if (NK.ui) NK.ui.showBanner('CARRONERO - MARCA DE OLOR');
```

`slag` tambien lo usan SEED y minibosses (`js/config.js:891,898,990,1046,1088,
1274,1279,1448`), y `scent_mark` lo usan CARRONERO y CANCERBERO
(`js/config.js:1319,1326,1390,1397`). El banner es fijo por tipo de ataque, no
por jefe.

Veredicto: **ABIERTO**. El texto puede nombrar al jefe equivocado.

### B-12 - Punto debil sin efecto en Nodos 1-3 y canal de ESPIRAL

Documento: `docs/PROJECT_WIDE_AUDIT.md:405`.

```text
bosses.js:40:    1: { ..., breakHits: 0 },
bosses.js:41:    2: { ..., breakHits: 0 },
bosses.js:42:    3: { ..., breakHits: 0 },
bosses.js:43:    4: { ..., effect: 'Pierde un brazo de su patron espiral.', breakHits: 4 },
```

El golpe debil solo rompe si `part.breakHits > 0` (`js/bosses.js:822-824`).
Para ESPIRAL, el disparo discreto reduce brazos (`js/bosses.js:975`), pero el
canal continuo `emitSpiral` (`js/bosses.js:989-1000`) no consulta
`partBroken`; usa `spec.arms` fijo.

Veredicto: **ABIERTO PARCIAL**. Nodos 1-3 no tienen recompensa; en ESPIRAL la
reduccion no aplica al canal continuo, que es el ataque principal.

### B-13 - `replaySpecFor` sin caso `scent_mark`

Documento: `docs/PROJECT_WIDE_AUDIT.md:406`.

`replaySpecFor` (`js/bosses.js:136-163`) cubre `haz`, `calibracion`, `misil`,
`proyectil`, `esquirla`, `muro`, `tentaculo`, `quiste`, `raiz`, `borde`,
`rafaga`. No hay `scent_mark`; cae en `default`:

```text
161:      default:
162:        return { type: 'ring', delay: 1.2, interval: 4.5, count: 12, speed: 205, tone: 2 };
```

Veredicto: **ABIERTO**. Una muerte por marca de olor se reproduce como anillo.

### B-14 - Tags `capacitor` / `fromCapacitor` sin consumidor

Documento: `docs/PROJECT_WIDE_AUDIT.md:407`. Decision del usuario: aprobado, no
es error a corregir.

```text
bosses.js:1254: if (p && p.type === type) { p.fromCapacitor = true; placed = p; restored += 1; }
bosses.js:1303: r: 4, tone: 3, color: '#d19a62', capacitor: true,
```

Busqueda de lectores:

```text
$ Select-String -Path js\*.js -Pattern "fromCapacitor|\.capacitor\b|capacitor:"
bosses.js:1254 ...
bosses.js:1303 ...
```

No hay lectura fuera de las dos asignaciones.

Veredicto: **APROBADO**. Se registra como dato muerto aceptado; no se corrige
por decision del usuario y no debe contarse como error.

### B-15 - `docs/SESIONES.md` sin historial

Documento: `docs/PROJECT_WIDE_AUDIT.md:408` dice HEAD 889 vs 31 lineas.

Medido en esta sesion:

```text
$ (Get-Content docs\SESIONES.md).Count
43
$ git show HEAD:docs/SESIONES.md | Measure-Object -Line
889
$ git diff --stat docs/SESIONES.md
(dentro del diff global: 43 inserciones, 1224 eliminaciones en el arbol de trabajo)
```

Veredicto: **ABIERTO**. El archivo de trabajo tiene 43 lineas y HEAD 889. Por
instruccion del usuario **no se edita** `docs/SESIONES.md` en esta sesion.

### B-16 - Standalone anterior al codigo actual

Documento: `docs/PROJECT_WIDE_AUDIT.md:409` dice 24/11 vs 27/11.

Medido:

```text
dist/Eco_Protocolo_Kraken_v3.0.0.html  9.354.153 B  24/11/2026 14:27:07
git log -1 --format="%H %ci"  ->  acd5440... 2026-11-24 14:28:34 -0500
```

Ademas hay 7 archivos rastreados modificados sin commitear:

```text
 M docs/SESIONES.md
 M js/bosses.js
 M js/config.js
 M js/director.js
 M js/entities.js
 M js/interface.js
 M tools/check-all.js
```

Veredicto: **ABIERTO**. El build es anterior al HEAD por 87 segundos y no
incluye los cambios sin commitear.

### B-17 - `armor`, `sfxHit` y `NK.assets` muertos

Documento: `docs/PROJECT_WIDE_AUDIT.md:410`.

```text
config.js:1358: hp: 3450, phases: 2, module: 'overdrive', armor: 0.12,
core.js:1446: sfxHit() { this.sfxr('hit'); },
```

Busqueda de `armor` en todo `js/` devuelve solo `config.js:1358`; ningun modulo
lo lee. Busqueda de `sfxHit` devuelve solo la definicion. `_patchSpriteLoader`
se invoca en `js/assets.js:171,177`, pero en ese momento
`NK.ensureSpriteAtlas` no existe porque `interface.js` carga despues
(`index.html:80-87`) y nunca lo publica en `NK`. `NK.assets` se define en
`js/assets.js:10` y solo se usa dentro de ese archivo; busqueda en los otros 7
modulos: sin coincidencias.

Veredicto: **ABIERTO**. Tres piezas declaradas sin efecto real.

### B-18 - Arneses que reimplementan logica y `qa-gamepad`

Documento: `docs/PROJECT_WIDE_AUDIT.md:411`.

Ejecutado:

```text
$ node tools/qa-gamepad.js
FALLA E: diagonal derecha+abajo
FALLA E: eje derecho normalizado
RESULTADO GAMEPAD FALSO 2/6
EXIT=0
```

El "9 arneses reimplementan logica" no se conto de forma independiente en esta
sesion.

Veredicto: **PARCIAL**. El falso verde de `qa-gamepad` esta confirmado; el
conteo de 9 queda **NO VERIFICADO**.

### B-19 - Documentacion desactualizada

Documento: `docs/PROJECT_WIDE_AUDIT.md:412`.

Evidencia:

```text
docs/PLAN_REBALANCE_Y_DIFICULTADES.md:96  | CERO | ... | x2,50 |
docs/ESTADO_ACTUAL.md:51  node --check ... check-all.js: 4/4 PASS
docs/CONTEXTO_CLAUDE_2026-11-05.md:43  Fase 7 ... cerrada
docs/CORE_BOSSES_PATTERN_AUDIT.md:472  check-all 4/4
docs/VISION_RETOMA.md:107,110  check-all.js (4/4)
```

`docs/REGLAS_OBSOLETAS.md:29,44` ya clasifica esos textos como obsoletos. El
`check-all` real de esta sesion es **3/4** (`02_qa.md`). El multiplicador CERO
real en `js/config.js:226` es `score: 3.00` (x3,00), no x2,50.

Veredicto: **ABIERTO**. Los documentos citados contradicen el codigo.

## 3. B-20 a B-28

Busqueda ejecutada sobre `*.md`, `*.js`, `*.json`, `*.txt`, excluyendo `dist/`,
`_archivo/`, `.git/`, `node_modules/` y el propio `docs/expediente/`:

```text
$ ... Select-String -Pattern "B-(2[0-8])\b"
NO_MATCHES_OUTSIDE_EXPEDIENTE
```

Los unicos resultados en todo el repositorio son las menciones de este mismo
expediente (`docs/expediente/01_inventario.md:242,247`), que documentan su
ausencia.

`docs/PROJECT_WIDE_AUDIT.md` solo enumera B-01 a B-19 (lineas 394-412). No hay
tabla, lista, issue ni nota que defina B-20 a B-28.

Veredicto: **NO ENCONTRADO**. No se puede auditar un hallazgo que no tiene
enunciado, archivo ni linea. Queda como **NO VERIFICADO** por ausencia de
fuente.

## 4. Contradicciones con documentos previos

1. `docs/PROJECT_WIDE_AUDIT.md:398` (B-05) afirma que `state` no existe en
   `recordRun`. El codigo muestra que `state` es una constante de nivel superior
   visible entre scripts (`js/bosses.js:10`, `js/director.js:10`,
   `js/entities.js:11`, `js/interface.js:9`). La parte de `NK.core` si es real.
2. `docs/PROJECT_WIDE_AUDIT.md:402` (B-09) habla de lineas 321, 336-337, 1184 y
   1217; el codigo actual tiene las guardas en 323, 330-335 y 1190 por los
   cambios sin commitear.
3. `docs/ESTADO_ACTUAL.md:51` y `docs/VISION_RETOMA.md:107,110` dicen
   `check-all 4/4`; la ejecucion real de esta sesion da **3/4** con exit 1.
4. `docs/PLAN_REBALANCE_Y_DIFICULTADES.md:96` dice CERO x2,50; `js/config.js:226`
   define `score: 3.00`.
5. `docs/PROJECT_WIDE_AUDIT.md:408` (B-15) dice 31 lineas actuales; la medicion
   de esta sesion da 43.
