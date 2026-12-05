# 01 - Inventario real del proyecto

Fuente principal: `js/config.js` y `js/core.js`, leidos en esta sesion. Los valores
se extrajeron ejecutando `js/config.js` en un contexto VM con `window.NK` y se
contrastaron contra las lineas citadas. Volcado reproducible en
`docs/expediente/_cfg_dump.txt` y `_cfg_counts.txt`.

## 1. Modulos y archivos

| ID | Archivo | Rol declarado | Evidencia |
|---|---|---|---|
| M01 | `js/rng.js` | RNG determinista | `index.html:80`; cabecera del archivo |
| M02 | `js/config.js` | constantes, naves, mejoras, jefes, lore | `index.html:81`; `js/config.js:1-6` |
| M03 | `js/core.js` | utilidades, guardado v14, audio, estado, genoma | `index.html:82` |
| M04 | `js/assets.js` | manifiesto y carga de sprites WebP | `index.html:83`; `js/assets.js:10-11` |
| M05 | `js/entities.js` | jugador, enemigos, proyectiles, poderes, guardianes | `index.html:84` |
| M06 | `js/bosses.js` | 10 Nodos, fases, patrones, transiciones | `index.html:85`; `js/bosses.js:1-4` |
| M07 | `js/director.js` | Amenaza, oleadas, Nodos, ciclos, muerte, rescate | `index.html:86`; `js/director.js:1-4` |
| M08 | `js/interface.js` | portada, Hangar, Archivo, HUD, dibujo | `index.html:87` |
| M09 | `index.html` | estructura, HUD, pantallas | `index.html:1-88` |
| M10 | `css/game.css` | estilos y responsive | `index.html` (hoja de estilos) |

No hay frameworks, dependencias externas ni backend. `index.html` carga solo los 8
modulos locales (`index.html:80-87`).

## 2. Catalogo de identificadores

| Categoria | Cantidad | Fuente | Claves / IDs |
|---|---:|---|---|
| Nodos (jefes) | 10 + Nodo 0 | `js/config.js:1209`, `js/config.js:768` | 1..10 y semilla id 0 |
| Guardianes (minibosses) | 6 | `js/config.js:1167` | alveolo, reverso, sincro, bastion, presagio, vestigial |
| Enemigos | 14 | `js/config.js:1118` | grunt, shooter, weaver, kamikaze, tank, cyst, needle, mantle, mimic, valve, lens, ootheca, recycler, parasite |
| Naves | 6 | `js/config.js:321`, `js/config.js:468` | vega, titan, specter, aurora, quasar, nova |
| Poderes | 30 | `js/config.js:519` | 10 base, 10 modulos de jefe, 10 dropOnly |
| Sinergias | 5 | `js/config.js:655` | containment, fracture, arc, spore-memory, brood-wing |
| Fusiones temporales | 5 | `js/config.js:666` | pulso-espejo, marea-muco, eco-espejo, nacar-hilo, dron-cadena |
| Mejoras de chatarra | 3 | `js/config.js:296` | cadence, navigation, salvage |
| Kits | 2 | `js/config.js:301` | volley, prism |
| Pinturas | 6 | `js/config.js:305` | standard, copper, spore, bone, echoTrace, leviathan |
| Dificultades | 4 | `js/config.js:172`, `js/config.js:291` | contencion, cerco, cero, maximo |
| Modos de incursion | 4 | `js/config.js:739` | campana, recitados, descarga, calibration |
| Contratos | 6 | `js/config.js:163` | none, shield, focus, powers, nodash, triple |
| Contra-medidas | 3 | `js/config.js:718` | purge, bait, blind |
| Logros | 16 | `js/core.js:70-87` | ver tabla 8 |
| Desenlaces | 4 | `js/config.js:757` | repair, breach, echo, discharge |
| Hitos | 3 | `js/config.js:676` | first-seam, pressure-memory, blind-sight |
| Registros de eco | 3 | `js/config.js:1201` | drift, volley, last-signal |
| Memorias del Leviatan | 3 | `js/config.js:710` | shelter, pressure, fracture |
| Recitados | 8 | `js/config.js:1001` | `NK.RECITADOS.length === 8` |
| Secuencias de carril seguro | 8 nodos | `js/config.js:845` | claves 3,4,5,6,7,8,9,10 |
| Ciclos de calibracion | 3 | `js/config.js:839` | 1, 6, 9 |
| Atlases runtime | 125 WebP | `assets/` | ver `07_assets.md` |
| Manifiesto de atlas | 10 sets | `assets/sprites/atlases/manifest-combat-effects-ui.json` | combat, effects-*, ui-* |
| Celdas universales documentadas | 56 | `docs/SPRITE_ATLAS_CELL_MANIFEST.md:1` | 5 atlas, 64x64 por celda |

## 3. Jefes: definiciones base

`js/config.js:1208-1209` declara: `phases: 1, 2 o 3. attacks[phaseIndex] = patrones
de esa fase.` Tabla extraida con VM; la columna "linea" es el bloque de definicion.

| Nodo | Nombre | HP base | Fases | Modulo | Movimiento | Linea |
|---:|---|---:|---:|---|---|---:|
| 0 | LA SEMILLA | 620 | 1 | - | sweep | 768 |
| 1 | VIGIA | 960 | 2 | aim | sweep | 1210 |
| 2 | COLMENA | 1300 | 2 | drone | hive_windows | 1234 |
| 3 | TALADRO | 1900 | 2 | laser | lane | 1261 |
| 4 | ESPIRAL | 2240 | 2 | chain | drift | 1283 |
| 5 | CARRONERO | 2580 | 2 | magnet | hunt | 1305 |
| 6 | GEMINIS | 3000 | 2 | mirror | split | 1330 |
| 7 | FORJA | 3450 | 2 | overdrive | anchor | 1352 |
| 8 | CANCERBERO | 3800 | 2 | homing | intercept | 1376 |
| 9 | ORACULO | 4260 | 2 | slow | predict | 1402 |
| 10 | KRAKEN - LEVIATAN | 5660 | 3 | singularity | throb | 1425 |

Los HP reales de combate no son los de la tabla. `js/bosses.js:554`:

```js
const hp = Math.max(30, Math.round(def.hp * 1.4 * state.diff.bossHp * (1 + (state.cycle - 1) * 0.18) * (tier ? tier.hp : 1)));
```

Es decir: `hp_base * 1.4 * multiplicador de dificultad * escala de ciclo`.

## 4. Guardianes: definiciones base

`js/config.js:1167-1200`. Cada uno tiene `targetBoss`, `hp`, `radius`, `sprite`,
`pattern` y una `sequence` de 3 o 4 pasos con `tell` y `recovery`.

| Guardian | Nodo objetivo | HP base | Radio | Patron | Pasos | Linea |
|---|---:|---:|---:|---|---:|---:|
| ALVEOLO | 2 | 560 | 25 | hatch | 3 | 1168 |
| REVERSO | 4 | 640 | 26 | spiral | 3 | 1173 |
| SINCRO | 6 | 800 | 27 | duet | 3 | 1178 |
| BASTION | 8 | 800 | 30 | gate | 3 | 1183 |
| PRESAGIO | 10 | 920 | 29 | predict | 3 | 1188 |
| CAMARA VESTIGIAL | 5 | 1560 | 26 | vestigial | 4 | 1193 |

El HP de combate escala en `js/entities.js:980`:

```js
const scale = state.diff.hp * (1 + state.nodeIndex * .035) * (1 + (state.cycle - 1) * .12);
```

No hay guardian definido para los Nodos 1, 3, 7 y 9 (no existe ningun
`targetBoss` con esos valores en `NK.MINIBOSSES`).

## 5. Enemigos: tabla completa

`js/config.js:1118-1166`. Todos los campos de la tabla son literales del archivo.

| Clave | Nombre | HP | Score | Amenaza | Chatarra | Drop | Radio | `vy` | Desde Nodo |
|---|---|---:|---:|---:|---:|---:|---:|---|---:|
| grunt | ZANGANO | 10 | 100 | 1 | 0.18 | 0.10 | 15 | 82-120 | 0 |
| shooter | POLIPO | 20 | 250 | 2 | 0.24 | 0.22 | 17 | 85-115 | 0 |
| weaver | TEJEDOR | 10 | 150 | 2 | 0.20 | 0.12 | 13 | 110-150 | 1 |
| kamikaze | LINFOCITO | 10 | 200 | 2 | 0.22 | 0.12 | 14 | 70-100 | 2 |
| tank | BLINDADO | 50 | 400 | 4 | 0.35 | 0.48 | 22 | 40-62 | 3 |
| cyst | QUISTE | 30 | 360 | 3 | 0.30 | 0.34 | 19 | 46-68 | 4 |
| needle | AGUJA | 20 | 320 | 3 | 0.28 | 0.26 | 16 | 90-125 | 6 |
| mantle | MANTO NACARADO | 40 | 440 | 3 | 0.32 | 0.48 | 20 | 42-60 | 3 |
| mimic | MIMICA | 20 | 380 | 3 | 0.28 | 0.42 | 16 | 58-78 | 4 |
| valve | VALVULA BRANQUIAL | 30 | 420 | 3 | 0.30 | 0.46 | 18 | 48-66 | 5 |
| lens | LENTE VIGIA | 20 | 460 | 4 | 0.30 | 0.42 | 15 | 38-56 | 7 |
| ootheca | OOTECA | 40 | 500 | 4 | 0.36 | 0.48 | 21 | 36-52 | 3 |
| recycler | RECICLADOR | 50 | 560 | 4 | 0.50 | 0.50 | 22 | 34-48 | 9 |
| parasite | PARASITO DE ECO | 26 | 420 | 3 | 0.30 | 0 | 17 | 70-96 | 7 |

`parasite` es el unico con `drop: 0`; su funcion es robar un injerto
(`js/entities.js:1610`).

## 6. Naves: tabla completa

`js/config.js:321-467`; orden en `js/config.js:468`. Campos: velocidad, cadencia de
disparo, dano, radio, modificador de vida, poder, ala, escala y ventana de roce.

| Nave | Rol | Desbloqueo | Vel. | Cadencia | Dano | Radio | Vida | Poder | Escala | Roce |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| VEGA | Equilibrada | Nodo 0 | 500 | 0.15 | 10 | 15 | 0 | 1.25 | 1.00 | 32 |
| TITAN | Fortaleza | Nodo 2 | 405 | 0.23 | 20 | 19 | +1 | 0.90 | 1.18 | - |
| ESPECTRO | Cazador | Nodo 4 | 580 | 0.12 | 10 | 13 | -1 | 1.00 | 0.88 | - |
| AURORA | Soporte | Nodo 3 | 475 | 0.15 | 11 | 15 | 0 | 1.40 | 1.02 | - |
| QUASAR | Artilleria | Nodo 6 | 385 | 0.27 | 30 | 18 | 0 | 1.00 | 1.12 | - |
| NOVA | Asalto | Nodo 9 | 530 | 0.14 | 10 | 13 | -1 | 1.10 | 0.92 | - |

`js/entities.js:143` calcula las vidas iniciales:

```js
const startLives = diff.oneLife ? 1 : U.clamp(diff.lives + ship.lifeMod, 1, NK.MAX_LIVES);
```

## 7. Poderes: 30 claves y reparto

`js/config.js:519-644`. Reparto calculado por el propio config:

- **Base (10)**: `rapid, triple, shield, life, emp, repair, prism, pierce, echo, mycelium`
  (`js/config.js:645`).
- **Modulos de jefe (10)**: `aim, drone, laser, chain, magnet, mirror, overdrive,
  homing, slow, singularity` (`js/config.js:646`).
- **DropOnly (10)**: `knot, mucus, decoy, branchia, thread, nacre, sentry, brood,
  oracleStep, synapse` (`js/config.js:623-632`).

Mapa modulo -> Nodo (`js/config.js:647-650`):

```text
1 aim | 2 drone | 3 laser | 4 chain | 5 magnet
6 mirror | 7 overdrive | 8 homing | 9 slow | 10 singularity
```

## 8. Logros (16)

`js/core.js:70-87`. IDs y condicion literal resumida:

| ID | Nombre | Condicion |
|---|---|---|
| cero_campana | UNA SOLA IMPRESION | Ganar campana en CERO |
| tres_rutas_presion | PRESION HASTA EL FINAL | Tres rutas de presion y ganar |
| cerco_sin_rescate | SIN REIMPRESION | Ganar CERCO sin rescate |
| manto_intacto | MANTO INTACTO | Ganar CERCO sin impactos |
| anatomia_completa | ANATOMIA ABIERTA | Romper pieza debil de los 10 jefes y ganar |
| descarga_limpia | DESCARGA LIMPIA | SOLO ORGANOS sin romper cadena |
| sin_injertos | SIN INJERTOS | Ganar CERCO sin poderes temporales |
| protocolo_maximo | PROTOCOLO ABISMO | Ganar ABISMO |
| cero_presion_total | CERO BAJO PRESION | CERO + tres rutas de presion |
| cero_anatomia | CERO: ANATOMIA ABIERTA | 10 piezas debiles en CERO |
| descarga_sin_dano | DESCARGA SIN RASGUNOS | SOLO ORGANOS sin impactos |
| descarga_purgada | PURGA PERFECTA | SOLO ORGANOS en PURGADA sin romper cadena |
| maximo_sin_dano | ABISMO: INTACTO | ABISMO sin impactos |
| maximo_presion_total | ABISMO BAJO PRESION | ABISMO + tres rutas |
| maximo_anatomia | ABISMO: ANATOMIA ABIERTA | 10 piezas debiles en ABISMO |
| leviatan_sin_margen | LEVIATAN SIN MARGEN | LEVIATAN en ABISMO sin impactos |

## 9. Dificultades

`js/config.js:172-290`. La clave interna de ABISMO es `maximo`.

| Clave | Etiqueta | Vidas | Escudo max | Spawn | Vel. | HP | Bala | HP jefe | Drop | Score | RELEE | Anticuerpos |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---:|
| contencion | CONTENCION | 4 | 2 | 1.12 | 0.95 | 0.92 | 0.92 | 0.95 | 1.15 | 0.90 | no | 0 |
| cerco | CERCO | 2 | 2 | 0.88 | 1.10 | 1.12 | 1.06 | 1.12 | 1.00 | 1.25 | no | 1 |
| cero | PROTOCOLO CERO | 1 | 1 | 0.95 | 1.08 | 1.10 | 1.05 | 1.10 | 0.95 | 3.00 | si | 1 |
| maximo | PROTOCOLO ABISMO | 2 | 2 | 0.80 | 1.18 | 1.20 | 1.14 | 1.26 | 0.92 | 2.00 | no | 3 |

Bloque ABISMO (`js/config.js:256-290`): `guardianAt: 0.46`, `waveExtraFrom: 2`,
`waveExtra: 0.18`, `shieldRegen: 38`, `bossShield: false`,
`reopenAfterDeath: false`, `bossPressure: 1.14`, `noWorkshop: true`,
`fullGenome: true`, `deniedZone {fromNode:1, expandNode:8, spawnEvery:2.4,
expandEvery:4.5, pulseOn:2.2, pulseOff:1.6}`, `silence {duration:12, beat:0.9}`,
`adaptation {count:3, delayScale:0.78, intervalScale:0.84, speedScale:1.06,
secondAt:0.18}`.

## 10. Economia (resumen; detalle en `06`)

| Concepto | Valor | Evidencia |
|---|---|---|
| Rescate normal | 160 | `js/config.js:716`; `js/director.js:1053` |
| Chatarra por baja | 22% de probabilidad | `js/config.js:1467`; `js/director.js:311` |
| Conversion score -> chatarra | 5%, tope 200, minimo 1000 | `js/config.js:1474-1479` |
| Mejoras | 3 niveles cada una | `js/config.js:296-299` |
| Costes cadence | 160 / 320 / 560 | `js/config.js:297` |
| Costes navigation | 140 / 300 / 520 | `js/config.js:298` |
| Costes salvage | 180 / 360 / 600 | `js/config.js:299` |
| Kits | 110 / 130 | `js/config.js:302-303` |
| Pinturas | 0 / 220 / 260 / 300 / 0 / 0 | `js/config.js:306-311` |
| Contra-medidas | 100 / 150 / 80 | `js/config.js:719-721` |

## 11. Guardado

`js/core.js:147-205` define `defaultSave()`; `js/core.js:153` fija `version: 14`.
Claves principales (CODIGO):

```text
settings, stats, records, upgrades, kits, genomeArchive, countermeasures,
deaths, witnesses, achievements, ships, modules, paints, loreLogs, endings,
coverRoutes, minibosses, maxProtocolUnlocked, leviathanMemories, ...
```

Exportacion/importacion: `js/core.js:394` (`exportSave`) y `js/core.js:405`
(`importSave`), con lista de objetos permitidos en `js/core.js:424` y validacion de
version 1..14 en `js/core.js:419-420`.

## 12. Lo que NO existe en el inventario

- No existe un catalogo de "B-20" a "B-28" en ningun archivo del repositorio. La
  busqueda `B-(2[0-8])` sobre `*.md,*.js,*.json,*.txt` (excluyendo `dist/`,
  `_archivo/`, `.git/`) devolvio `NO_MATCHES`. Ver `03_hallazgos_B01_B28.md`.
- No hay dependencias externas ni `package.json` de runtime; los scripts QA usan
  solo modulos nativos de Node (`fs`, `path`, `vm`, `assert`).
- No se encontro un documento que enumere los 28 hallazgos B-01..B-28. El unico
  documento con B-01..B-19 es `docs/PROJECT_WIDE_AUDIT.md:394-412`.

## 13. Contradicciones detectadas en el inventario

- `docs/PROJECT_WIDE_AUDIT.md` habla de "56 celdas de atlas universales", pero
  `js/interface.js:26-95` solo declara 70 claves de atlas runtime y 7 archivos
  WebP de atlases no aparecen referenciados en `js/`, `css/` ni `index.html`.
  Ver `07_assets.md`.
- El `README`/docs no se usaron como fuente: la verdad de este inventario es el
  codigo citado.
