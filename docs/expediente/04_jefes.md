# 04 - Jefes, guardianes y mecanicas de Nodo

Datos leidos de `js/config.js` (bloques `NK.BOSSES`, `NK.MINIBOSSES`,
`NK.FAREWELLS`, `NK.LEVIATHAN_MEMORIES`) y de `js/bosses.js`. No se corrige
ningun valor.

## 1. Los diez Nodos y la Semilla

`NK.BOSSES` empieza en `js/config.js:1209`; la Semilla es un bloque aparte en
`js/config.js:769-783`. Cada jefe declara `id`, nombre, `hp`, `phases`,
`module`, `move` y `attacks` por fase.

| Nodo | Jefe | hp (config) | Fases | Modulo | Movimiento | Bloque |
|---|---|---|---|---|---|---|
| 0 | LA SEMILLA | 620 | 1 | (prologo) | `sweep` | `config.js:769-783` |
| 1 | VIGIA | 960 | 2 | aim | `sweep` | `config.js:1210-1233` |
| 2 | COLMENA | 1300 | 2 | drone | `hive_windows` | `config.js:1234-1260` |
| 3 | TALADRO | 1900 | 2 | laser | `lane` | `config.js:1261-1282` |
| 4 | ESPIRAL | 2240 | 2 | chain | `drift` | `config.js:1283-1304` |
| 5 | CARRONERO | 2580 | 2 | magnet | `hunt` | `config.js:1305-1329` |
| 6 | GEMINIS | 3000 | 2 | mirror | `split` | `config.js:1330-1351` |
| 7 | FORJA | 3450 | 2 | overdrive | `anchor` | `config.js:1352-1375` |
| 8 | CANCERBERO | 3800 | 2 | homing | `intercept` | `config.js:1376-1401` |
| 9 | ORACULO | 4260 | 2 | slow | `predict` | `config.js:1402-1424` |
| 10 | KRAKEN - LEVIATAN | 5660 | 3 | singularity | `throb` | `config.js:1425-1451` |

`NK.BOSSES` cierra en `js/config.js:1452`. La paleta de todos los jefes se
sobrescribe con `KRAKEN_INK` en `js/config.js:1457`.

### Vida real al aparecer

Formula (`js/bosses.js:554`):

```text
554:    const hp = Math.max(30, Math.round(def.hp * 1.4 * state.diff.bossHp * (1 + (state.cycle - 1) * 0.18) * (tier ? tier.hp : 1)));
```

Es decir: `hp_config * 1.4 * bossHp_dificultad * (1 + (ciclo-1)*0.18) * tier`.
`tier` solo existe en DESCARGA CONTINUA (`js/config.js:726-736`; PURGADA da
`hp: 1.25`).

Calculo ejecutado en esta sesion con `node` (ciclo 1, sin tier):

```text
SEED base=868 contencion=825 abismo=1094 fases=1
VIGIA base=1344 contencion=1277 abismo=1693 fases=2
COLMENA base=1819.9999999999998 contencion=1729 abismo=2293 fases=2
TALADRO base=2660 contencion=2527 abismo=3352 fases=2
ESPIRAL base=3136 contencion=2979 abismo=3951 fases=2
CARRONERO base=3611.9999999999995 contencion=3431 abismo=4551 fases=2
GEMINIS base=4200 contencion=3990 abismo=5292 fases=2
FORJA base=4830 contencion=4589 abismo=6086 fases=2
CANCERBERO base=5320 contencion=5054 abismo=6703 fases=2
ORACULO base=5964 contencion=5666 abismo=7515 fases=2
LEVIATAN base=7923.999999999999 contencion=7528 abismo=9984 fases=3
```

## 2. Ataques declarados por fase

Resumen de los tipos presentes en cada bloque. Los parametros completos estan
en las lineas citadas; aqui solo se enumera que ataque existe.

| Jefe | Fase 1 | Fase 2 | Fase 3 |
|---|---|---|---|
| SEMILLA | aimed, ring, minions (parasite), blink | - | - |
| VIGIA | aimed+followUp, beam_calibration, fan, blink | predict, beam_calibration (rotate/predict), fan, blink | - |
| COLMENA | ring (secondary), aimed+followUp, cysts, signal (eruption), minions | ring doublePulse, aimed, fan, cysts, signal, minions flank | - |
| TALADRO | beam (sweep, scarDuration), aimed, slag | beam, ring, slag | - |
| ESPIRAL | spiral (canal continuo) | spiral, reverse_spiral, curva_cerrada | - |
| CARRONERO | drain, fan, ring, scent_mark | homing (echoSalvo), fan, missiles, aimed, scent_mark | - |
| GEMINIS | aimed, ring, beam_calibration | aimed, spiral, beam_calibration (rotate) | - |
| FORJA | ring, aimed, plate_wall, signal (wall) | beam (atPlayer), minions, plate_wall, signal | - |
| CANCERBERO | homing, missiles, aimed, scent_mark, signal (missiles) | minions, missiles, ring, scent_mark, signal | - |
| ORACULO | predict (lectura), ring, beam_calibration (predict) | spiral, predict, minions, beam_calibration | - |
| LEVIATAN | aimed, ring | spiral, homing | beam, ring, minions, tentacle_close, slag |

Fuente: `js/config.js:777-782` (SEMILLA), `1219-1233` (VIGIA), `1243-1259`
(COLMENA), `1270-1282` (TALADRO), `1294-1304` (ESPIRAL), `1314-1329`
(CARRONERO), `1339-1351` (GEMINIS), `1361-1375` (FORJA), `1385-1401`
(CANCERBERO), `1411-1424` (ORACULO), `1434-1450` (LEVIATAN).

## 3. Puntos debiles

`BOSS_WEAKPOINTS` en `js/bosses.js:39-50`. `breakHits: 0` significa que el
punto existe visualmente pero no se puede romper.

| Nodo | Nombre | breakHits | Efecto declarado |
|---|---|---|---|
| 1 | PUPILA | 0 | (ninguno) |
| 2 | NUCLEO OOTECARIO | 0 | (ninguno) |
| 3 | CAMARA DE PRESION | 0 | (ninguno) |
| 4 | EJE CENTRAL | 4 | pierde un brazo de su espiral |
| 5 | ANILLO MAGNETICO | 4 | succion mas corta y un misil menos |
| 6 | GEMELO IZQUIERDO | 4 | el gemelo izquierdo deja de disparar |
| 7 | VENTILA DE FORJA | 5 | los anillos pierden tres proyectiles |
| 8 | MANDIBULA | 5 | la persecucion pierde un misil |
| 9 | PUPILA PREDICTIVA | 5 | los abanicos pierden dos proyectiles |
| 10 | NUCLEO DEL MANTO | 6 | espirales y anillos pierden una linea |

Observacion de codigo (no correccion): el rompimiento solo se aplica si
`breakHits > 0` (`js/bosses.js:822-824`). Para ESPIRAL, el disparo discreto
reduce brazos (`js/bosses.js:975`), pero el canal continuo `emitSpiral`
(`js/bosses.js:989-1000`) no consulta `partBroken`. Es el hallazgo B-12 de
`03_hallazgos_B01_B28.md`.

## 4. Firmas y despedidas

Cada jefe tiene una "firma" (`BOSS_SIGNATURES`, `js/bosses.js:51-63`):

```text
0 GERMINACION DE LA SEMILLA
1 JUICIO DEL OJO
2 ECLOSION DE LA OOTECA
3 EMBESTIDA DE PERFORACION
4 BRAZOS EN BARRIDO
5 SUCCION Y DESCARGA
6 FUEGO CRUZADO
7 MARTILLAZO DE FORJA
8 CARRERA DE CAZA
9 DISPARO AL FUTURO
10 CIERRE ABISAL
```

Las despedidas estan en `NK.FAREWELLS` (`js/config.js:860-992`), con dos
entradas por jefe (50 % y 25 % de vida). Claves y lineas:

```text
1: 861    2: 875    3: 888    4: 901    5: 914
6: 927    7: 940    8: 953    9: 966    10: 979
```

`setupPhase` arma las despedidas en `js/bosses.js:700-702`; `checkFarewell`
las dispara (`js/bosses.js:539-546`). El ultimo jefe recibe ademas una firma
propia por fase (`js/bosses.js:1762-1817`).

## 5. Mecanicas especiales por Nodo

### 5.1 CARRONERO (Nodo 5): capacitor de chatarra

- Capacidad por fase: `chargeMax = phase >= 2 ? 3 : 2` (`js/bosses.js:681-682`).
- El campo `drain` succiona mejoras durante `2.5 s` (`1.25 s` si el punto debil
  esta roto) y radio `500` (`350` roto: `spec.radius * .7`) porque el ataque
  declara `radius: 500` (`js/config.js:1316`; logica en
  `js/bosses.js:1266-1272`). `carroneroFieldRadius` usa `boss.drainRadius` y
  solo cae a `480` si no hay campo activo (`js/bosses.js:1185-1187`).
- `capacitorSegments` expone `count/lit/exposed` (`js/bosses.js:1190-1195`).
- La descarga calcula una geometria fija con pasillo seguro de `132 px`
  (`CAPACITOR_SAFE_GAP_PX`, `js/bosses.js:36`) y 7 proyectiles: 3 a la
  izquierda y 4 a la derecha (`js/bosses.js:1199-1218`).
- Al romper el anillo se devuelven las mejoras absorbidas
  (`restoreCapacitorPowerups`, `js/bosses.js:1222-1263`).
- Los tags `fromCapacitor` (`:1254`) y `capacitor: true` (`:1303`) no tienen
  lector. Es B-14, decision aprobada.

### 5.2 ORACULO (Nodo 9): rearme de muertes pasadas

- `collectPastDeaths` lee hasta 3 registros de muerte distintos
  (`js/bosses.js:181-206`), ordenados por repeticiones.
- `armPastDeathPattern` inserta **un** patron por fase usando
  `pastDeaths[phase - 1]` (`js/bosses.js:276-290`).
- ORACULO tiene 2 fases (`js/config.js:1408`), por lo que en la practica usa
  como maximo 2 de los 3 registros recolectados. El tercero queda sin armar.
  Se registra como observacion, no como error de canon.
- El banner es `KRAKEN RECUERDA - NODO NN - <ataque>` (`js/bosses.js:288`).

### 5.3 LEVIATAN (Nodo 10): SILENCIO y memorias

- `advancePhase` arma una memoria al entrar a la fase 3
  (`js/bosses.js:719-730`). La memoria se elige por rutas riesgosas y piezas
  rotas: `fracture`, `pressure` o `shelter`
  (`js/config.js:710-714`).
- Al entrar a fase 3 se llama `NK.audio.musicSilence(...)`. La duracion sale de
  `state.diff.abyss.silence.duration` si existe; si no, usa `12`
  (`js/bosses.js:726-729`). Por tanto el SILENCIO se arma en **cualquier**
  dificultad; el bloque `abyss.silence` solo ajusta duracion y latido.
- `updateSilenceLanes` (`js/bosses.js:1143-1166`) cierra dos carriles y deja
  uno abierto por latido (`beat`, por defecto `0.9`). La secuencia sale de
  `memoryPattern.lanes` o de `NK.SAFE_LANE_SEQUENCES[10]`.
- Solo corre cuando `NK.audio.silenceInfo().active` es verdadero
  (`js/bosses.js:2071-2077`). Si no, limpia `silenceSafeLane` (2078-2080).
- La banda de carril seguro se anuncia con
  `SILENCIO - KRAKEN ABRE UN CARRIL` (`js/bosses.js:1164`).

## 6. Guardianes (minibosses)

`NK.MINIBOSSES` (`js/config.js:1167-1199`) declara 6 guardianes. Cada uno
apunta a un jefe y se dispara antes de ese Nodo.

| Guardian | targetBoss | hp | Patron | Linea |
|---|---|---|---|---|
| ALVEOLO | 2 (COLMENA) | 560 | hatch | `config.js:1168` |
| REVERSO | 4 (ESPIRAL) | 640 | spiral | `config.js:1173` |
| SINCRO | 6 (GEMINIS) | 800 | duet | `config.js:1178` |
| BASTION | 8 (CANCERBERO) | 800 | gate | `config.js:1183` |
| PRESAGIO | 10 (LEVIATAN) | 920 | predict | `config.js:1188` |
| CAMARA VESTIGIAL | 5 (CARRONERO) | 1560 | vestigial | `config.js:1193` |

No hay guardian para los Nodos 1, 3, 7 ni 9: la busqueda
`targetBoss === nodeIndex + 1` no encuentra entrada para esos valores
(`js/director.js:329`).

Escalado de vida del guardian (`js/entities.js:980`):

```text
980:    const scale = state.diff.hp * (1 + state.nodeIndex * .035) * (1 + (state.cycle - 1) * .12);
```

Disparo: `fireMiniBossPattern` (`js/entities.js:1004-1100+`) usa
`pattern = mini.activePattern || def.pattern`, velocidad base
`195 + node*6` para `vestigial` y `165 + node*6` para el resto, multiplicada
por `state.diff.bullet` (`js/entities.js:1008-1010`). Cada patron tiene
variantes (`hatch` tight/wide/shift, `spiral` clockwise/reverse/reverse-fast,
`duet` short/cross, `gate` left/right/center, `predict` near/far,
`vestigial` spiral/lens).

## 7. Hallazgos que tocan jefes

Ya detallados en `03_hallazgos_B01_B28.md`:

- **B-08**: `setupPhase` no limpia `pendingMissiles`, `pendingVolley`,
  `exposed`, `dischargeWindup`, `dischargeGeometry` ni `echoTimer`.
- **B-11**: banners fijos `TALADRO - ESCORIA` y `CARRONERO - MARCA DE OLOR`
  para ataques compartidos.
- **B-12**: puntos debiles 1-3 sin efecto; canal continuo de ESPIRAL ignora
  `partBroken`.
- **B-13**: `replaySpecFor` no tiene `scent_mark`; cae en `ring`.
- **B-14**: tags del capacitor sin lector (decision aprobada).
- **B-17**: `armor: 0.12` de FORJA (`js/config.js:1358`) no lo lee ningun
  modulo; es dato muerto.
