# Auditoria integral - Eco: Protocolo Kraken (proyecto real)

> **Auditoría histórica (2026-11-27), no diagnóstico vigente.** Los hallazgos y estados ABIERTO pertenecen al snapshot y al diff descritos más abajo; algunas correcciones posteriores pueden haberlos resuelto. Revalida cada hallazgo contra el código y los arneses actuales antes de actuar. Para el estado presente, consulta [`ESTADO_ACTUAL.md`](ESTADO_ACTUAL.md).

Fecha: 2026-11-27. Repositorio: `C:\dev\Kraken`. Rama: `feature/colmena-redesign`.
Alcance: ampliacion de la Etapa B a TODO el juego.
Metodo: lectura del codigo real **con los cambios sin commitear de Etapa B**,
`git diff` contra `HEAD acd5440`, ejecucion de arneses y reproduccion del
defecto de `updateEnemyBullets`. No se abrio `dist/*.html` ni `_archivo/`.

## Aviso de alcance

Esta auditoria se hizo primero en un worktree limpio de OpenCode
(`...\.local\share\opencode\worktree\...\quick-falcon`) que no contenia el trabajo
sin commitear de Etapa B. A peticion del usuario se rehizo **en este directorio**.
Todas las evidencias de este documento son de `C:\dev\Kraken`, no del worktree.

## Reglas de seguridad aplicadas

- VIGIA, COLMENA, TALADRO, ESPIRAL (12.5) y CARRONERO (13.1B) **no fueron
  modificados por esta auditoria**.
- No se toco SAVE_VERSION (sigue 14, `core.js:153,399`), economia, stats de
  naves ni datos persistentes.
- No se regenero `dist/`, no se hicieron commits ni push.
- Unico cambio de codigo propio: 6 lineas en `updateEnemyBullets`.
- Archivo propio nuevo: `tools/qa-purge-iteration.js` y este documento.
- Respaldos: `%TEMP%/opencode/audit-backups-dev/entities.js.bak` y
  `SESIONES.md.bak`.

## Resumen ejecutivo

| Conclusion | Evidencia |
|---|---|
| La Etapa B esta **configurada pero no implementada** en VIGIA, COLMENA, TALADRO y ESPIRAL; solo CARRONERO tiene motor real. | `git diff -- js/bosses.js` = +211/-3 solo capacitor; campos `followUp`, `spiralSeam`, `bossScars`, `channel`, `doublePulse`, `flank`, `scarDuration` sin consumidor |
| 6 de 7 arneses nuevos de Etapa B fallan; `check-all` esta en **3/4**. | salidas reales seccion 14 |
| El reporte que declara la integracion de atlas "COMPLETA Y VERIFICADA" no coincide con el codigo: `universalAtlases` no existe en `js/`. | `SPRITE_ATLAS_INTEGRATION_REPORT.md` vs `grep universalAtlases js/` = 0 |
| Hay un crash reproducible en `updateEnemyBullets` cuando el array de balas se vacia/reasigna durante la iteracion. | arnes 0/3 antes, 3/3 despues |
| `docs/SESIONES.md` perdio su historial sin commitear (varios cientos de lineas -> 31). | `git show HEAD:docs/SESIONES.md` vs archivo actual |
| El HTML autonomo existe pero es **anterior** a la Etapa B (24/11 vs 27/11). | `Get-Item dist/...` |

---

# 1. Inventario completo (codigo real actual)

## 1.1 Jefes — `NK.BOSSES`, 10 entradas (`config.js:1209-1450`)

| # | Nombre | Fases reales | HP | Estado Etapa B |
|---|---|---|---|---|
| 1 | VIGIA | 2 | 960 | config nueva; `followUp` sin consumidor |
| 2 | COLMENA | 2 | 1300 | config nueva; `hive_windows`, canales y capacidades sin consumidor |
| 3 | TALADRO | 2 | 1900 | config nueva; cicatrices/esquirlas sin consumidor |
| 4 | ESPIRAL | 2 | 2240 | config simplificada; `spiralSeam` sin consumidor |
| 5 | CARRONERO | 2 | 2580 | **implementado** (capacitor 13.1B) |
| 6 | GEMINIS | 2 | 3000 | sin cambios |
| 7 | FORJA | 2 | 3450 | sin cambios |
| 8 | CANCERBERO | 2 | 3800 | cambios globales (marca con dano real) |
| 9 | ORACULO | 2 | 4260 | sin cambios |
| 10 | KRAKEN - LEVIATAN | 3 | 5660 | sin cambios |

Extra: `NK.SEED_BOSS` = LA SEMILLA, id 0 (`config.js:764-783`).

## 1.2 Guardianes — `NK.MINIBOSSES`, 6 (`config.js:1167-1199`)

ALVEOLO (N2), CAMARA VESTIGIAL (N5), REVERSO (N4), SINCRO (N6), BASTION (N8),
PRESAGIO (N10). Sin guardian: Nodos 1, 3, 7 y 9.

## 1.3 Enemigos — `NK.ENEMY_TYPES`, 14 (`config.js:1118-1163`)

Los 12 arquetipos de diseno (grunt, shooter, weaver, kamikaze, tank, cyst,
needle, mantle, mimic, valve, lens, ootheca, recycler) mas `parasite`.

## 1.4 Naves — `NK.SHIPS`, 6 (`config.js:321-467`)

VEGA, TITAN, ESPECTRO, AURORA, QUASAR y NOVA. Sin cambios en esta rama.

## 1.5 Poderes y sistemas

- 30 poderes (`config.js:519-633`), todos con `case` en `applyPowerup`.
- 5 sinergias (`config.js:655-661`) y 5 fusiones temporales (`666-672`).
- 4 dificultades (`config.js:173-289`), 6 contratos (`163-170`), 8 recitados
  (`1001-1115`), 4 desenlaces (`757-762`).
- 16 logros en `core.js:70-95`. Guardado v14 (`core.js:153,399`).

## 1.6 Estado por sistema

| Sistema | Estado | Prueba real |
|---|---|---|
| CARRONERO 13.1B | completo, pendiente de prueba manual | `qa-carronero` 20/20 |
| VIGIA / COLMENA / TALADRO / ESPIRAL (Etapa B) | **parcial**: config sin motor | 4 arneses fallan |
| GEMINIS / FORJA / CANCERBERO / ORACULO / LEVIATAN | completos (base) | `qa-campaign` 103/103 |
| Guardianes/enemigos/director | completos (base) | `qa-pressure` 53/53, `qa-waves` 7/7 |
| Naves, poderes, economia, guardado | completos (base) | `qa-ships` 4/4, `qa-expansion` 24/24 |
| Atlas universales (5 WebP) | **parcial**: archivos presentes, registro ausente | `qa-sprite-atlases` falla |
| Standalone | desactualizado (24/11) | `qa-refs` lo mide: 8,92 MB |

---

# 2. Arquitectura y dependencias

Orden de carga: `rng → config → core → assets → entities → bosses → director →
interface`. Namespace unico `NK`, sin imports ni ciclos de modulo; dependencia
implicita al orden de carga.

| Modulo | Consume |
|---|---|
| `rng.js` | nada |
| `config.js` | `NK.BOSSES`, `NK.save` |
| `core.js` | `NK.audio`, `NK.BOSSES`, `NK.genome`, `NK.rng`, `NK.save`, `NK.state`, `NK.ui`, `NK.utils` |
| `assets.js` | nada (`NK.assets` sin consumidor) |
| `entities.js` | `NK.audio`, `NK.bosses`, `NK.director`, `NK.rng`, `NK.save`, `NK.state`, `NK.ui`, `NK.utils` |
| `bosses.js` | `NK.audio`, `NK.BOSSES`, `NK.director`, `NK.entities`, `NK.genome`, `NK.rng`, `NK.save`, `NK.state`, `NK.ui`, `NK.utils` |
| `director.js` | idem, mas `NK.director` |
| `interface.js` | idem |

Observaciones:

- `NK.state` se comparte por referencia en cuatro modulos; es el canal de
  acoplamiento principal.
- `NK.genome.current()` lee el archivo (`core.js:2160-2168`) mientras
  `snapshot()` lee la incursion viva (`core.js:2258-2262`): dos fuentes de verdad.
- `state.bossScars` y `boss.spiralSeam` se inicializan en tres resets del
  director (`director.js:184-185,508-509,1072-1073`) pero **nunca se leen ni se
  escriben** en otro sitio: son no-ops.
- Constantes sin consumidor: `NK.VERSION`, `NK.MODULE_BY_NODE`,
  `NK.MODULE_COST`, `NK.COLORS`, `NK.defaultRecord` (config.js:10,647,1452,
  1487,1497).
- Campos de Etapa B sin consumidor (ver seccion 3): `followUp`, `spiralSeam`,
  `bossScars`, `channel`, `doublePulse`, `pulseGap`, `alternateOffset`, `noGap`,
  `flank`, `scarDuration`, `hold2`, `anchorLeft/Right`, `maxAlive`,
  `shardSpeed`, `marchSpeed2`, `depthAmount2`, `capacitor` (tag), `fromCapacitor`.

---

# 3. Auditoria de los 10 jefes (codigo real)

## 3.1 VIGIA (protegido, no modificado)

- Config real: `config.js:1210-1233`, 2 fases, `hp 960`, `sweep reach .52`.
- F1: aimed/beam_calibration/fan/blink; F2: predict/beam_calibration/fan/blink.
- **Consumidos**: `beam_calibration` y `rotate`/`predict`
  (`bosses.js:1449-1500,1467-1473,1496`), `fan`/`gap`/`shift` (`:1084-1102`),
  `blink` (`:66-87`), `lectura` (`:97-125`).
- **Sin consumidor**: `followUp` (`config.js:1221`). `fireAimed`
  (`bosses.js:915-943`) nunca lee `spec.followUp` y no existe `boss.pendingAimed`.
  Efecto real: 6 balas (2 bocas x 3), no 3 + 2. Es la causa del fallo de
  `qa-vigia.js:134` ("Debe programar pendingAimed").

## 3.2 COLMENA (protegido, no modificado)

- Config real: `config.js:1234-1260`, 2 fases, `size 1.08`, movimiento declarado
  `hive_windows` (`:1242`).
- **No hay rama `hive_windows`** en `moveBoss` (`bosses.js:1975-1993,2054`): cae
  en el barrido por defecto. `qa-colmena.js:122` mide `x=1123.62` en vez de 640.
- **Sin consumidor**: `channel:'secondary'` (`:1245,1252`), `doublePulse`,
  `pulseGap`, `noGap`, `alternateOffset` (`fireRing` `:946-970` siempre abre
  hueco de 0.34 rad), `followUp` (`:1246,1253`), `hatch:1.8`/`burstCount`/
  `burstSpeed`/`maxAlive` (`fireCysts` `:1501-1520` fija `hatch:3.0`;
  `updateBossCysts` `entities.js:2437-2442` solo pare grunt+weaver),
  `maxAlive`/`flank` en minions (`spawnMinions` `bosses.js:1168-1182`).

## 3.3 TALADRO (protegido, no modificado)

- Config real: `config.js:1261-1282`, `lane hold 2.6 run 430`.
- Consumido: la rama `lane` (`bosses.js:1999-2012`) usa `hold`/`run`.
- **Sin consumidor**: `anchorLeft:.28`/`anchorRight:.72` (`:1269`; la rama usa
  `margin=104*scale`), `scarDuration:2.4` (`:1272,1277`; `fireBeam`
  `:1042-1059` no crea cicatrices), `hp/timer/shards/shardSpeed/
  expireShards/expireSpeed/shardLife` (`:1274,1279`; `fireSlag` `:1522-1541`
  solo escribe `splitTimer:1.1`; `updateBossRocks` `entities.js:2446-2466`
  emite 4 esquirlas fijas sin HP ni gracia).

## 3.4 ESPIRAL (protegido, no modificado)

- Config real: `config.js:1283-1304`, movimiento `drift reach 0 speed .35`
  (`:1293`): organismo casi quieto; el comentario de "dos corrientes" no tiene
  implementacion.
- Ataques reales: `spiral` continuo via `emitSpiral` (`bosses.js:686,989-1000,
  2097-2113`), `reverse_spiral`/`curva_cerrada` como timers (`:1543-1551,89-95`).
- **Sin consumidor**: `spiralSeam` (solo resets en director), `rate`/`arms`/
  `step` en los specs (el canal usa defaults 0.5/2/0.32) y
  `seamGeometry`/`updateSeam`/`drawSpiralSeam` (0 coincidencias en `js/`).
- Punto debil `EJE CENTRAL` (`bosses.js:43`, breakHits 4) reduce brazos en
  `fireSpiral` (`:975`), pero la espiral dominante usa `emitSpiral`, que no
  consulta `partBroken`: romperlo no cambia el canal.

## 3.5 CARRONERO (protegido, unico con motor real de Etapa B)

- Estado capacitor en `bosses.js:609-618`; `chargeMax` 2→3 por fase (`:682`).
- Absorcion en `pullPowerups` (`entities.js:2049-2076`), solo para id 5.
- Sobrecarga de 1,2 s con objetivo congelado, geometria unica de 7 balas con
  pasillo seguro y eco en F2 (`bosses.js:1197-1219,1295-1334,2204-2240`).
- Interruptor al romper el anillo con restauracion fisica de pickups
  (`bosses.js:826-829,1221-1264`); limpieza al morir (`:776-784`).
- `scent_mark` usa `damagePlayer` real (`entities.js:2488-2497`), sin chatarra
  regalada ni iframes; `updateBossHooks` exportado (`:2910`).
- Efectos sin consumidor: tag `capacitor` en balas (`bosses.js:1303`) y
  `fromCapacitor` en pickups (`:1254`).

## 3.6 Otros cinco jefes

| Jefe | Cambio vs base | Implementacion real |
|---|---|---|
| GEMINIS 6 | no | `split` (`bosses.js:2019-2023`), `twinPulse` (`:931-934`) |
| FORJA 7 | no | `anchor` (`:2024-2042`), plate_wall/signal/minions; `armor 0.12` sin consumidor |
| CANCERBERO 8 | global | `scent_mark` con dano real; `fireHoming` descuenta 1 misil (`:1013-1015`) |
| ORACULO 9 | no | `predict` (`:2048-2051`), `lectura_windup` (`:97-104`) |
| LEVIATAN 10 | no | 3 fases, `throb` (`:1988`), SILENCIO (`:1160-1165,2072-2081`) |

## 3.7 Defectos transversales de jefes

- **Limpieza**: `setupPhase` (`bosses.js:679-713`) no resetea `pendingMissiles`,
  `pendingVolley`, `exposed`, `dischargeWindup`, `echoTimer` ni
  `dischargeGeometry`: salvas y ventanas pueden cruzar de fase. `beginDeath`
  (`:770-793`) no limpia `bossHooks`/`bossRocks` (vida finita).
- **Banners fijos**: `fireSlag` siempre dice `TALADRO - ESCORIA` (`:1540`) y
  LEVIATAN tambien usa slag (`config.js:1448`); `fireScentMark` siempre dice
  `CARRONERO` (`:1568`) y CANCERBERO tambien lo usa (`config.js:1390,1397`).
- **Puntos debiles**: Nodos 1-3 con `breakHits: 0` (`bosses.js:40-42`): solo
  amplifican x1,75 (`:805`); Nodo 4 sin efecto en el canal dominante.
- **Replay**: `replaySpecFor` (`:136-163`) no tiene caso `scent_mark`: una
  muerte por marca cae en `ring` generico.
- **Sin azar**: solo vale para Nodos 1/6/9 (`config.js:839-843`); en replay de
  otros nodos cae a `NK.rng.random()` (`bosses.js:1323-1327`).

---

# 4. Guardianes y minibosses

Los seis (`config.js:1167-1199`) tienen `pattern` y sprite propios. No se
modificaron. Aparicion condicionada a `!state.enemies.length`
(`director.js:330,1184`): un enemigo flotante (`entities.js:1425-1450`) puede
retrasar el guardian. Nodos 1/3/7/9 sin guardian. Recompensa de
`onMiniBossDefeated` (`director.js:344-366`): cooldown 1,35 s, +12% Amenaza y
reevaluacion de umbral; sin duplicacion.

Matriz: ALVEOLO (N2, hatch, 560), CAMARA VESTIGIAL (N5, vestigial, 1560),
REVERSO (N4, spiral, 640), SINCRO (N6, duet, 800), BASTION (N8, gate, 800),
PRESAGIO (N10, predict, 920). REVERSO y PRESAGIO comprimen mecanicas de los
jefes que preceden; no son redundantes.

---

# 5. Enemigos normales

Los 14 tipos reales y sus roles se mantienen (`config.js:1118-1163`,
`entities.js:843-951,957-975,1364-1577`). Hallazgos vigentes:

- RECICLADOR no recicla nada en codigo; parasito con afinidad `echo` sin
  ningun injerte dropOnly (`config.js:1160-1163`).
- LENTE y MIMICA ignoran el senuelo (`entities.js:1526,1564`): el poder `decoy`
  es parcial.
- Tope de densidad `14+min(6,node)` solo dentro de `spawnRandomEnemy`
  (`entities.js:955-956`); la zona negada de ABISMO lo burla
  (`director.js:1157-1163`).
- Colision de contacto mata al enemigo **sin recompensa**
  (`entities.js:1607-1617`).

---

# 6. Wave director

`spawnWave(dt)` (`director.js:1093-1116`) es un temporizador: 1 enemigo fijo,
2º con 25% desde Nodo 4, 3º con 16% desde Nodo 7, extra ABISMO 18%; tipo por
pesos deterministas (`entities.js:957-975`); posicion X uniforme; sin pausa
entre oleadas. No hay identificador de oleada, formacion ni condicion de
limpieza de grupo: **no genera encuentros organizados**.

Secuencias reales (sin cambios en esta rama):

- Nodo 1/CONTENCION: timer 0,56-0,93 s, ~87% zangano; VIGIA directo al llegar
  a 30 Amenaza.
- Nodo 5/ABISMO/ruta de presion: 0,27-0,44 s, ~1,43 enemigos por tick + grunt
  cada 2,4 s en carril negado; guardian al 46% de 325.
- Nodo 9/CONTENCION/ciclo 2: 0,35-0,57 s, ~1,41 enemigos, tope 20; sin guardian.

Riesgo estatico: `checkThreshold` no comprueba `minibossPending`
(`director.js:321`) y `startMiniBoss` no comprueba `state.boss` (`:336-337`):
no reproducido, pero son guardas incompletas. Propuesta (no implementada):
escuadrones con microoleadas y pausa tactica, preservando RNG, pesos y Amenaza.

---

# 7. Seis naves

Sin cambios en esta rama. VEGA (500/.15/10/15), TITAN (405/.23/20/19),
ESPECTRO (580/.12/10/13), AURORA (475/.15/11/15), QUASAR (385/.27/30/18),
NOVA (530/.14/10/13). `qa-ships.js` 4/4 mide supervivencia, DPS, limpieza y
movilidad. No se modifico ninguna estadistica.

---

# 8. Armas, poderes y sinergias

Los 30 poderes tienen implementacion; desajustes vigentes: `pierce` dice 3
enemigos y da 2/4; `sentry` dice "mas peligroso" y usa `nearestTarget`;
`decoy` es parcial (seccion 5). Fusiones y sinergias intactas (una por
incursion). Sin consumidor: `NK.hazardFreeCorridor`, `sfxHit`,
`musicSilenceUpdate` y el tag `capacitor`/`fromCapacitor` de CARRONERO.

---

# 9. Economia y progresion

- SAVE_VERSION 14 (`core.js:153,399`); export/import y backup (`core.js:394-458`).
- Ingreso: 22% por baja, guardia +55, Nodo `70+id*15`, victoria +100,
  score→chatarra 5%/tope 200, rutas +120/+60, rescate 160 y contratos.
- **El limite de dos injertos por jefe se preservo** (`qa-boss-economy.js` lo
  comprueba, aunque el arnes falla por un campo `graftsGiven=undefined`).
- **Defecto**: `recordRun()` (`core.js:469-491`) lee `state` inexistente con
  `typeof state !== 'undefined'` (`:477-480`): no lanza, pero registra score 0,
  nodo 1, graze 0 y sello falso. Prueba runtime con `NK.state.score=12345`,
  `nodeIndex=7` y `graze=99`: `bestScore=0`, `bestNode=1`, `dailyHistory` con
  score 0. Lo llaman `showGameOver`/`showWin` (`interface.js:3321`).
  `bestScore`/`bestNode` los escribe bien `updateRecord`; se pierden rachas,
  historial diario y semilla.
- **Defecto**: `recordRun` busca `NK.core.dailyKey()` (`core.js:482`), pero
  `NK.core` no existe: `dailyKey()` es un metodo de `NK.save` (`:558-561`).
  Siempre se usa la fecha ISO por fallback, que puede diferir de la clave local
  de `updateDailyRecord` (`YYYY-M-D` sin ceros, `:565`).
- `data.daily` se crea de forma perezosa en `updateDailyRecord`
  (`core.js:564-568`); no aparece en el guardado por defecto ni se sanea en
  `load()`, pero su uso no falla.
- **Contrato mal conectado**: `kraken-contract` solo existe en el Hangar
  (`interface.js:3683`), se lee en `startRun` (`:4578`) y `landing-play` lo
  llama directo (`:4851`): desde portada siempre es `none`. Ademas solo se
  mide para sello/recompensa, no se prohibe nada.
- No se encontro duplicacion de recompensas ni premios imposibles.

# 10. HUD y experiencia

Pantallas e HUD en `interface.js:2834-3270,3575-3683,4185-4472`. Defectos
vigentes (verificados en este archivo, con numeros actuales):

1. `LECTURA` de la barra del jefe (`:3269`) usa `NK.genome.current()`, que
   prioriza `archive.active` y luego la ultima muestra archivada
   (`core.js:2160-2168`), no la lectura en vivo (`snapshot()`, `:2258-2262`)
   ni el agregado de ABISMO (`aggregate()`, `:2173`). Durante el combate se
   muestra una zona pasada como si fuera la lectura actual. Indice
   `zoneLabels[vector[1]]` sin acotar: un byte importado >8 da
   `LECTURA: undefined`.
2. Pantalla final (`resultMarkup`, `:4426`) no muestra SELLO ni GRADO, aunque
   ambos se calculan en el HUD y el boton COPIAR si incluye el SELLO.
3. Sello de contrato fijado en `top:17%` con 96 px: solapa con el boss HUD en
   390x844 (`css/game.css:465`).
4. Buffs sin icono para drone/laser/mirror/nacre/sentry/brood; campos touch
   ocultos (`css/game.css:425-427`).
5. Onboarding marcado como visto al empezar y reloj global no reiniciado por
   incursion.

# 11. Sprites y recursos

- `qa-refs.js`: 114 recursos referenciados, todos existen; 63 huerfanos (fuentes
  PNG y duplicados). HTML autonomo detectado: 8,92 MB (`qa-refs` 7 OK / 0 FAIL).
- **Los cinco atlas nuevos de Etapa B existen** (`hazards-destructible`,
  `terrain-hazards`, `bullets-fx`, `boss-organs-fx`, `fx-telegraphs`, PNG y
  WebP) y pasan las verificaciones 1-6 de `qa-sprite-atlases.js`.
- **Pero el registro en el cargador no existe**: `universalAtlases`,
  `spriteAtlasImage`, `drawUniversalAtlasCell` y `UNIVERSAL_ATLAS_GRIDS`
  tienen 0 coincidencias en `js/`. `SPRITE_ATLAS_INTEGRATION_REPORT.md` afirma
  "INTEGRACION COMPLETA Y VERIFICADA" y cinco zonas modificadas en
  `interface.js`, pero el `git diff` de ese archivo solo contiene trabajo visual
  de CARRONERO. `git log --all -S'universalAtlases'` no devuelve nada: el codigo
  nunca existio en ninguna rama.
- `NK.assets` sigue sin consumidor, `getStats` es erroneo y el auto-patch es
  inactivo.
- El standalone es del 24/11, anterior a los cambios de Etapa B (27/11): no
  incluye CARRONERO 13.1B ni este fix. No se regenero.

# 12. Audio y presentacion

WebAudio sin archivos, 46 funciones audio y 34 `sfx*`; perfil validado por el
usuario. Eventos con senal: disparos, impactos, graze, poderes, avisos de
jefe, victoria/derrota, rescate y toasts loot/memory/error. Sin senal:
`sfxHit` nunca se llama; toasts `ship` y `showBanner` no suenan.
`music.silenceTimer/silenceTimeout` nunca se asignan. Riesgo de reanudacion
tras `pagehide` si no llega `visibilitychange`/`focus`.

# 13. Rendimiento y estabilidad

- `node --check` en 8 modulos: OK en todos (salida real seccion 15).
- `node tools/check-all.js`: **3/4 FAIL** (qa-scripts cae; ver seccion 14).
- 48 arneses `qa-*.js`; 42 en el array de `check-all.js:22-65` mas `qa-refs`
  por separado (`:130`). Fuera: `qa-vigia`, `qa-colmena`, `qa-boss-economy`,
  `qa-gamepad`, `qa-purge-iteration` y `qa-refs`.
- Arrays: los `splice` van en orden inverso; el unico punto inseguro era
  `updateEnemyBullets`, ya corregido. Sin timers sueltos en `director.js`.
- `Math.random` en FX/audio rompe el replay exacto (documentado en `rng.js`).
- **NO HECHO**: medicion de FPS en 390x844 y 1280x720 con `?debug=1`; prueba en
  celular; campana completa jugada en CERO/ABISMO; prueba manual de
  CARRONERO 13.1B.

# 14. Bugs clasificados

| ID | Prio | Bug y evidencia | Impacto | Estado |
|---|---|---|---|---|
| B-01 | **P0** | `b.homing` sobre `undefined` al vaciar/reasignar `enemyBullets` durante la iteracion (`entities.js:2238-2242,2297,2310`; `director.js:585`; `entities.js:768-770`) | Excepcion que corta el frame | **CORREGIDO** (0/3 -> 3/3) |
| B-02 | P1 | Etapa B configurada sin motor: `followUp`, `spiralSeam`, `bossScars`, `channel`, `doublePulse`, `flank`, `scarDuration`, `maxAlive`, `shardSpeed`, etc. sin consumidor (seccion 3) | Mecanicas anunciadas que no suceden | ABIERTO (jefes protegidos) |
| B-03 | P1 | Integracion de atlas declarada completa pero ausente en `js/` (`SPRITE_ATLAS_INTEGRATION_REPORT.md`; `qa-sprite-atlases.js:207`) | `check-all` roto; 5 atlas sin consumidor | ABIERTO |
| B-04 | P1 | 6 de 7 arneses de Etapa B fallan (salidas seccion 15) | Falso verde documental; QA no cubre el codigo | ABIERTO |
| B-05 | P1 | `recordRun` lee `state` inexistente (`core.js:477-480`); `NK.core.dailyKey` inexistente aunque `NK.save.dailyKey` si existe (`:482,558-561`) | Records/rachas/diario falsos (probado: score 12345 -> bestScore 0) | ABIERTO (datos persistentes) |
| B-06 | P1 | Contrato desde CTA siempre `none` (`interface.js:4578,4851`) y solo se mide | Sistema economico desconectado | ABIERTO |
| B-07 | P1 | LECTURA con genoma archivado (`interface.js:3270`) | Indicador que miente | ABIERTO |
| B-08 | P1 | `setupPhase` no limpia salvas pendientes ni estado de descarga (`bosses.js:679-713,2119-2129,2204-2240`) | Ataques/ventanas cruzan de fase | ABIERTO |
| B-09 | P1 | Guardas incompletas jefe/guardian (`director.js:321,336-337,1184,1217`) | Posible jefe+guardian simultaneos | RIESGO (no reproducido) |
| B-10 | P1 | Zona negada ABISMO burla el tope de densidad (`director.js:1157-1163`) | Densidad superior al diseno | ABIERTO |
| B-11 | P2 | Banners fijos con nombre equivocado (`bosses.js:1540,1568`) | Aviso incorrecto | ABIERTO |
| B-12 | P2 | Punto debil sin efecto en Nodos 1-3 y en el canal de ESPIRAL (`bosses.js:40-43,989-1000`) | Recompensa de habilidad muerta | ABIERTO (jefes protegidos) |
| B-13 | P2 | `replaySpecFor` sin caso `scent_mark` (`bosses.js:136-163`) | Muerte por marca se graba como ring | ABIERTO |
| B-14 | P2 | Tag `capacitor`/`fromCapacitor` sin consumidor (`bosses.js:1303,1254`) | Datos muertos | ABIERTO |
| B-15 | P2 | `docs/SESIONES.md` perdio su historial sin commitear (HEAD 889 lineas vs 31 actuales) | Riesgo de perder registro al commitear | ABIERTO (trabajo del usuario) |
| B-16 | P2 | Standalone anterior a Etapa B (24/11 vs 27/11) | Build no representa el codigo actual | ABIERTO |
| B-17 | P2 | `armor 0.12` sin consumidor (`config.js:1350`), `sfxHit` sin llamar, `NK.assets` muerto | Deuda funcional | ABIERTO |
| B-18 | P3 | 9 arneses reimplementan logica; `qa-gamepad` obsoleto 2/6 | Falsos verdes | ABIERTO |
| B-19 | P3 | Docs desactualizados (CERO x2,50 en `PLAN_REBALANCE...:96`, "RUTA 2 no empezo", "Etapa B no comenzada", `check-all 4/4` vs 3/4 real) | Informacion falsa | ABIERTO |

# 15. Correcciones implementadas

Unico cambio de codigo propio: `js/entities.js`, `updateEnemyBullets`.
Backup: `%TEMP%/opencode/audit-backups-dev/entities.js.bak`.

```diff
@@ -2237,6 +2237,9 @@
     for (let i = state.enemyBullets.length - 1; i >= 0; i--) {
       const b = state.enemyBullets[i];
+      // El array puede haberse vaciado o reasignado DENTRO del bucle ...
+      if (!b) continue;
@@ -2300,6 +2303,9 @@
             if (NK.ui) NK.ui.showToast('PURGA - ' + cleared + ...);
+            break;   // el array se vacio: no seguir iterando
```

Verificacion real en `C:\dev\Kraken`:

```
$ node --check js\entities.js
(sin salida, exit 0)

$ node tools/qa-purge-iteration.js            [antes del fix]
FALLA purga-200-roces | TypeError: Cannot read properties of undefined (reading 'homing')
FALLA onda-titan | TypeError: ...
FALLA relee-cero-reasigna | TypeError: ...
RESULTADO PURGE-ITERATION: 0/3

$ node tools/qa-purge-iteration.js            [despues del fix]
OK  purga-200-roces | balas=0
OK  onda-titan | balas=0
OK  relee-cero-reasigna | balas=0
RESULTADO PURGE-ITERATION: 3/3

$ node tools/check-all.js
FAIL tools/qa-sprite-atlases.js ...
FAIL tools/qa-taladro.js ...
FAIL tools/qa-espiral.js ...
Total: 3/4 passed

$ node tools/qa-carronero.js
RESULTADO qa-carronero: 20 verificaciones superadas.
```

Los tres fallos de `check-all` son **preexistentes** (ya registrados en
`docs/SESIONES.md:36`) y no los causa este fix: ocurren en `createEngine()`,
antes de cualquier actualizacion de balas.

# 16. Funcionalidades incompletas

- Motor de VIGIA/COLMENA/TALADRO/ESPIRAL para los campos nuevos de config.
- Registro en el cargador de los cinco atlas universales.
- Cuatro arneses de Etapa B alineados con el codigo real (vigia, colmena,
  taladro, espiral) y `qa-boss-economy`.
- Contratos como restriccion real y seleccion desde CTA.
- Records/rachas/diario con datos reales; LECTURA en vivo; SELLO/GRADO al final.
- Limpieza de salvas pendientes al cambiar de fase.
- Prueba manual de CARRONERO, campana CERO/ABISMO y celular (congeladas).

# 17. Funcionalidades obsoletas

- `qa-gamepad.js` (2/6, fuera de `check-all`), 9 arneses que reimplementan
  logica, `qa-copy-*` que solo inspeccionan texto.
- `NK.assets` completo, `NK.MODULE_COST`, `NK.COLORS`, `NK.defaultRecord`,
  `sfxHit`, `musicSilenceUpdate`, `NK.hazardFreeCorridor`.
- Docs: `CONTEXTO_CLAUDE_2026-11-05.md` ("RUTA 2 no empezo"),
  `CORE_BOSSES_PATTERN_AUDIT.md:10-11,616` ("Etapa B no comenzada"),
  `PLAN_REBALANCE_Y_DIFICULTADES.md:96` (CERO x2,50),
  `GUIA_SPRITES_FASE6.md`, `INVENTARIO_RECURSOS.md`, `ESTADO_ACTUAL.md:51`
  (check-all 4/4). `SPRITE_ATLAS_INTEGRATION_REPORT.md` describe codigo
  inexistente.

# 18. Deuda tecnica

- Config y motor divergieron: los docs y arneses de Etapa B describen un estado
  que el codigo no tiene. Es la deuda mas grave del proyecto hoy.
- `docs/SESIONES.md` con historial reemplazado sin commitear.
- Standalone desactualizado; `dist/` no regenerado desde el 24/11.
- `state.bossScars`/`boss.spiralSeam` son resets no-op.
- Unico namespace `NK` sin modularidad; orden de carga como dependencia implicita.
- `Math.random` en FX/audio rompe el replay exacto.

# 19. Propuestas futuras (no implementadas)

1. Alinear config y motor para VIGIA/COLMENA/TALADRO/ESPIRAL, o revertir los
   campos de config que no se implementaron. **Requiere decision del usuario**:
   son jefes protegidos.
2. Registrar los cinco atlas en `interface.js` segun el manifiesto de 56
   celdas, o retirar los arneses/reportes que lo dan por hecho.
3. Reescribir los cuatro arneses de Etapa B contra el codigo real.
4. Restaurar el historial de `docs/SESIONES.md` desde HEAD antes de commitear.
5. Corregir records/rachas, contratos, LECTURA, limpieza de fase y densidad ABISMO.
6. Regenerar el standalone despues de cerrar Etapa B.

# 20. Roadmap priorizado

| Orden | Accion | Prio |
|---|---|---|
| 1 | Mantener B-01 y su arnes | P0 |
| 2 | Decidir config-vs-motor de los cuatro jefes protegidos (B-02) | P1 |
| 3 | Integrar o retirar los atlas universales (B-03) | P1 |
| 4 | Reparar los 6 arneses de Etapa B y volver a 4/4 (B-04) | P1 |
| 5 | Records, contratos, HUD y limpieza de fase (B-05 a B-08) | P1 |
| 6 | Guardas y densidad ABISMO (B-09, B-10) | P1 |
| 7 | Banners, punto debil, replay y datos muertos (B-11 a B-14) | P2 |
| 8 | Recuperar historial de SESIONES y regenerar build (B-15, B-16) | P2 |
| 9 | Deuda y documentacion (B-17 a B-19) | P3 |
| 10 | Prueba manual de CARRONERO y campanas CERO/ABISMO | — |

## Nota sobre la Etapa B

No se sobrescribio ninguno de los nueve documentos de Etapa B. Los archivos
`CORE_BOSSES_PATTERN_AUDIT.md`, `ESPIRAL_*`, `CARRONERO_*`,
`SPRITE_ATLAS_CELL_MANIFEST.md` y los reportes de implementacion siguen
intactos. Este documento es el mapa del estado **real** del codigo y senala
donde esos documentos ya no coinciden con el motor.

## Cierre

Se detiene aqui. No se iniciaron rediseños, no se modificaron los cinco jefes
protegidos, no se cambio SAVE_VERSION ni la economia, no se regenero `dist/`,
no se hicieron commits ni push y no se toco el trabajo sin commitear del usuario
salvo las 6 lineas del fix autorizado.
