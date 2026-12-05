# 05 - Enemigos, oleadas, Amenaza y Director

Fuentes: `js/config.js` (`NK.ENEMY_TYPES` en 1118-1166), `js/entities.js`
(comportamientos en 1364-1620) y `js/director.js` (oleadas, Amenaza, muerte y
rescate). No se modifica nada.

## 1. Tipos de enemigo (14)

`NK.ENEMY_TYPES` empieza en `js/config.js:1118`. Valores literales del bloque:

| key | Nombre | hp | score | threat | scrap | drop | radio | vy | unlockNode | afinidad |
|---|---|---|---|---|---|---|---|---|---|---|
| grunt | ZANGANO | 10 | 100 | 1 | 0.18 | 0.10 | 15 | 82-120 | 0 | - |
| shooter | POLIPO | 20 | 250 | 2 | 0.24 | 0.22 | 17 | 85-115 | 0 | - |
| weaver | TEJEDOR | 10 | 150 | 2 | 0.20 | 0.12 | 13 | 110-150 | 1 | weaver |
| kamikaze | LINFOCITO | 10 | 200 | 2 | 0.22 | 0.12 | 14 | 70-100 | 2 | - |
| tank | BLINDADO | 50 | 400 | 4 | 0.35 | 0.48 | 22 | 40-62 | 3 | - |
| cyst | QUISTE | 30 | 360 | 3 | 0.30 | 0.34 | 19 | 46-68 | 4 | - |
| needle | AGUJA | 20 | 320 | 3 | 0.28 | 0.26 | 16 | 90-125 | 6 | - |
| mantle | MANTO NACARADO | 40 | 440 | 3 | 0.32 | 0.48 | 20 | 42-60 | 3 | mantle |
| mimic | MIMICA | 20 | 380 | 3 | 0.28 | 0.42 | 16 | 58-78 | 4 | mimic |
| valve | VALVULA BRANQUIAL | 30 | 420 | 3 | 0.30 | 0.46 | 18 | 48-66 | 5 | valve |
| lens | LENTE VIGIA | 20 | 460 | 4 | 0.30 | 0.42 | 15 | 38-56 | 7 | lens |
| ootheca | OOTECA | 40 | 500 | 4 | 0.36 | 0.48 | 21 | 36-52 | 3 | ootheca |
| recycler | RECICLADOR | 50 | 560 | 4 | 0.50 | 0.50 | 22 | 34-48 | 9 | recycler |
| parasite | PARASITO DE ECO | 26 | 420 | 3 | 0.30 | 0 | 17 | 70-96 | 7 | echo |

`unlockNode` es el Nodo desde el que el tipo entra en el sorteo de oleadas.
`parasite` solo aparece desde el Nodo 7 o en el prologo
(`js/entities.js:971-972`).

### Vida y velocidad al aparecer

`scaleEnemyHp` (`js/entities.js:837-841`):

```text
840:    return Math.max(1, Math.round(base * state.diff.hp * (1 + node * 0.07) * cycle));
```

Elite multiplica vida por 1.6, score por 1.6 y suma 1 de Amenaza
(`js/entities.js:855,867-868`). Velocidad vertical:
`state.diff.speed * 1.18 * (1 + (cycle-1)*0.05)` (`js/entities.js:856`).

## 2. Comportamiento por tipo

Ramas del actualizador en `js/entities.js`:

| Tipo | Linea | Comportamiento |
|---|---|---|
| grunt | 1364-1385 | avanza con vaiven; desde el Nodo 2 apunta y dispara tras `windup .34` |
| weaver | 1386-1405 | oscila en `baseX` con amplitud `amp` y frecuencia `freq` |
| kamikaze | 1406-1424 | baja; al llegar a `lockY` fija rumbo al jugador y se lanza |
| shooter | 1425-1450 | se detiene en `targetY`, dispara dirigido; 3 proyectiles desde el Nodo 5; se retira a los 9 s |
| cyst | 1451-1469 | se queda flotando; descarga radial de 8 (10 desde Nodo 7) |
| needle | 1470-1495 | se coloca, fija `lockX/lockY` y embiste a `390 + node*5` |
| mantle / valve / lens / ootheca / recycler | 1496-1547 | flotan; mantle radial 7/9, valve dirigido 5, lens dirigido 3/5, ootheca pare grunts, recycler radial 8/10 |
| mimic | 1548-1568 | flota y dispara dirigido |
| parasite | 1569-1579 | deriva al carril del jugador; si roba un injerto, huye |
| tank y resto | 1580-1600 | avanza y dispara dirigido de 3 proyectiles |

Detalles verificables:

- La ooteca solo pare si `state.enemies.length < 14 + Math.min(6, node)`
  (`js/entities.js:1531-1534`).
- El parasito roba un poder sin quitar vida (`js/entities.js:1610-1614`).
- El contacto mata al enemigo y llama `damagePlayer('contacto', ...)`
  (`js/entities.js:1616-1617`).

## 3. Sorteo de oleadas

`spawnWave` (`js/director.js:1099-1122`):

```text
1102:    if (state.runMode !== 'campana') return;
1103:    if (state.bossActive || state.boss || state.minibossPending || state.miniboss || state.bossCooldown > 0) return;
...
1108:    const routePressure = state.activeRoute && state.activeRoute.targetNode === state.nodeIndex + 1 ? state.activeRoute.spawnMultiplier : 1;
1109:    const base = Math.max(0.35, 0.70 - state.nodeIndex * 0.035) * state.diff.spawn * routePressure;
1110:    state.spawnTimer = base * U.rand(0.72, 1.18) / (1 + (state.cycle - 1) * 0.08);
1113:    NK.entities.spawnRandomEnemy();
1114:    if (state.nodeIndex >= 4 && NK.rng.random() < 0.25) NK.entities.spawnRandomEnemy();
1115:    if (state.nodeIndex >= 7 && NK.rng.random() < 0.16) NK.entities.spawnRandomEnemy();
```

Ademas, en ABISMO, desde el Nodo 2 hay un 18 % de tirada extra
(`js/director.js:1119-1121`; valores `waveExtraFrom: 2` y `waveExtra: 0.18`
en `js/config.js:258-259`).

Solo la campana reparte enemigos normales: CONTINUA/DESCARGA no llaman a
`spawnWave` (`js/director.js:1102`).

### Pesos y desbloqueo

`spawnRandomEnemy` (`js/entities.js:953-976`) construye pesos por Nodo:

```text
958:      ['grunt', Math.max(25, 66 - node * 3)],
959:      ['shooter', 10 + node * 2],
961:    if (node >= 1) weights.push(['weaver', 6 + node * 2]);
962:    if (node >= 2) weights.push(['kamikaze', 5 + node * 2]);
963:    if (node >= 3) weights.push(['tank', 3 + node]);
964:    if (node >= 4) weights.push(['cyst', 4 + Math.floor((node - 4) * 0.8)]);
965:    if (node >= 6) weights.push(['needle', 4 + Math.floor((node - 6) * 0.9)]);
966:    if (node >= 3) weights.push(['mantle', ...], ['ootheca', ...]);
967:    if (node >= 4) weights.push(['mimic', ...]);
968:    if (node >= 5) weights.push(['valve', ...]);
969:    if (node >= 7) weights.push(['lens', ...]);
970:    if (node >= 9) weights.push(['recycler', 4]);
```

Elite: `0.06 + node * 0.015` desde el Nodo 3 (`js/entities.js:974`).

### Tope de densidad

Solo `spawnRandomEnemy` aplica el tope:

```text
955:    const maxEnemies = 14 + Math.min(6, node);
956:    if (state.enemies.length >= maxEnemies) return;
```

Las apariciones directas no lo consultan:

- Zona negada de ABISMO: `spawnEnemy('grunt', ...)` cada `2.4 s`
  (`js/director.js:1163-1169`).
- Minions de jefe: `spawnEnemy(kind, ...)` sin tope
  (`js/bosses.js:1168-1180`).
- La ooteca si tiene su propia comprobacion (`js/entities.js:1531`).

Es el hallazgo B-10 de `03_hallazgos_B01_B28.md`.

## 4. Amenaza separada del score

Son dos contadores distintos:

- `state.score` se suma al matar con `addScore` (`js/director.js:262-270`).
- `state.threat` se suma solo al matar: `enemy.threat * diff.threatMult`
  (`js/director.js:312-315`).

Umbrales (`js/config.js:23-24`):

```text
23:NK.THRESHOLDS = [30, 80, 145, 225, 325, 445, 585, 745, 925, 1125];
24:NK.THRESHOLD_CYCLE_MULT = 1.40;
```

`thresholdFor` (`js/director.js:18-21`) toma el umbral por `nodeIndex` y lo
multiplica por el ciclo:

```text
19:    const base = NK.THRESHOLDS[Math.min(nodeIndex, NK.THRESHOLDS.length - 1)] || 999999;
20:    return Math.round(base * (1 + (state.cycle - 1) * (NK.THRESHOLD_CYCLE_MULT - 1)));
```

Guardian y jefe (`js/director.js:326-335`):

```text
326:    const need = thresholdFor(state.nodeIndex);
327:    const guardianAt = state.diff && state.diff.abyss && Number.isFinite(state.diff.abyss.guardianAt)
328:      ? state.diff.abyss.guardianAt : .58;
329:    const sentinel = NK.MINIBOSSES.find((entry) => entry.targetBoss === state.nodeIndex + 1 && !state.minibossesDone.includes(entry.key));
330:    if (sentinel && state.threat >= need * guardianAt) {
331:      state.minibossPending = sentinel;
332:      if (!state.enemies.length) startMiniBoss(sentinel);
333:      return;
334:    }
335:    if (state.threat >= need) startBoss();
```

En ABISMO el guardian entra al 46 % del umbral (`guardianAt: 0.46`,
`js/config.js:264`); en el resto, al 58 %.

La Amenaza **no** se reinicia al cerrar un Nodo normal: es acumulativa durante
la incursion. Solo vuelve a `0` al iniciar (`js/director.js:100`) y al cerrar
el prologo de LA SEMILLA (`js/director.js:627`). Al caer un guardian se empuja
un 12 % del umbral actual (`js/director.js:359`), y el umbral sube con cada
Nodo (`js/config.js:23`), por lo que la Amenaza heredada sigue por debajo del
siguiente umbral.

## 5. Muerte, KRAKEN RELEE y rescate

### KRAKEN RELEE (solo CERO)

`tryReopenAfterDeath` (`js/director.js:573-601`):

```text
577:    if (!state.diff || !state.diff.relee) return false;
578:    if (state.diff.abyss && state.diff.abyss.reopenAfterDeath === false) return false;
...
582:    if (state.reopenedNodes && state.reopenedNodes.includes(key)) return false;
```

- Solo CERO tiene `relee: true` (`js/config.js:232`).
- La primera muerte en un jefe o guardian reabre ese Nodo una vez; la segunda
  cierra la incursion.
- ABISMO tiene `reopenAfterDeath: false` (`js/config.js:267`), aunque no
  necesitaria la bandera porque no tiene `relee`.

### Rescate normal

`rescueRun` (`js/director.js:1051-1090`):

```text
1052:    if (state.mode !== 'over' || state.diff.oneLife || state.rescueUsed) return false;
1053:    if (!NK.save.spendScrap(NK.RESCUE_COST)) return false;
```

- Cuesta `160` (`js/config.js:716`).
- No existe en CERO (`oneLife: true`, `js/config.js:228`).
- Devuelve 1 vida, 1 escudo minimo e invulnerabilidad de 3.2 s.
- Solo una vez por incursion (`state.rescueUsed`).

## 6. Hallazgos que tocan al Director

- **B-09**: guardas de jefe/guardian. No reproducido; ver `03`.
- **B-10**: zona negada y minions de jefe no respetan el tope de densidad.
- **B-06**: el contrato se evalua al caer cada organo
  (`js/director.js:651-671`), pero desde el CTA entra como `none`.
- **B-05**: `director.js:89` usa `NK.core.dailyKey`, que no existe; cae al
  fallback ISO.
