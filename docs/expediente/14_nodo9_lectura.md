# Nodo 9 (ORACULO) - lectura de codigo

**Proyecto:** Eco - Protocolo Kraken
**Repo:** `C:\dev\Kraken`
**Rama:** `feature/colmena-redesign`
**HEAD:** `acd5440`
**Fecha:** 2026-12-04
**Tarea:** solo lectura. No se modifico ningun archivo, no hubo `git add` ni `git commit`.
**Uso:** documento unico con los hechos del Nodo 9 para escribir su spec.

Numeros de linea del arbol de trabajo actual. Codigo copiado literalmente.
Lo que no existe se marca NO ENCONTRADO.

---

## 0. Resumen ejecutivo

| Punto | Resultado |
|---|---|
| A. Jefe | `config.js:1411-1432`; hp 4260, 2 fases, modulo `slow`, movimiento `predict` |
| B. Predict | `firePredict` 98-104 programa `lectura_windup`; el disparo real esta en `firePredictVolley` 106-125; `pendingVolley` no tiene relacion con `predict` |
| C. Movimiento | rama `predict` en `bosses.js:2047-2051`; el nombre se comparte con el tipo de ataque, son sistemas distintos |
| D. Firma | `bosses.js:1799-1801`: `firePredict` + `fireRing` |
| E. Punto debil | `bosses.js:48` PUPILA PREDICTIVA; la unica rama `partBroken` con id 9 es `118` |
| F. `=== 9` | 3 apariciones exactas (`bosses.js:118,1799`, `interface.js:1739`) y 1 `!== 9` (`bosses.js:182`) |
| G. Guardian | **NO ENCONTRADO**: ningun miniboss tiene `targetBoss: 9` |
| H. Enemigos | suma 163; tope 20; elite 18 %; `recycler` aun no aparece |
| I. `qa-vigia` | valida VIGIA (Nodo 1), no ORACULO; **FALLA** en la 2a prueba (`pendingAimed`) |
| J. Baseline | ttK 34,5 s; denso F1 2,9 s; denso F2 5,3 s; `predict` pico 4 (F1) y 6 (F2) |

Hallazgo principal: el "rearme de muertes pasadas" es exclusivo de ORACULO.
`collectPastDeaths` (`bosses.js:181-206`) devuelve `[]` para cualquier otro jefe
(`bosses.js:182`). No hay guardian antes de este Nodo.

---

## A. El jefe del Nodo 9 completo (`js/config.js:1411-1432`)

```js
1411:      id: 9, name: 'ORACULO', sigil: 'IX', shape: 'oracle', size: 1.0,
1412:      title: 'El que ya sabe donde estaras',
1413:      lore: 'ORACULO calcula tu siguiente movimiento antes de que lo hagas. Sus disparos no apuntan a ti: apuntan a la persona en la que te vas a convertir. La unica forma de ganarle es ser impredecible.',
1414:      memory: 'Prediccion revisada: la intrusion volvera despues de cada perdida.',
1415:      intro: 'ORACULO ya ha visto el final de esta pelea.',
1416:      hp: 4260, phases: 2, module: 'slow',
1417:      palette: { hull: '#e8e2d2', hull2: '#78869a', hull3: '#303044', dark: '#111728', wing: '#302733', accent: '#78869a', core: '#ffffff', core2: '#78d8c2' },
1418:      move: { pattern: 'predict', reach: 1, speed: 0.5, vertical: 10, depth: 'fondo' },
1419:      attacks: [
1420:        [
1421:          { type: 'predict', delay: 1.2, interval: 2.0, count: 4, spread: 0.10, speed: 268, lead: 0.55, tone: 2, lectura: 0.5 },
1422:          { type: 'ring', delay: 2.4, interval: 3.4, count: 12, speed: 212, tone: 2 },
1423:          { type: 'beam_calibration', delay: 3.5, interval: 8.0, lines: 5, shots: 2, width: 12, charge: 0.85, active: 0.40, spread: 1.05, rotate: 0.4, predict: 1.2 },
1424:        ],
1425:        [
1426:          { type: 'spiral', delay: 1.4, interval: 0.22, rate: 0.46, speed: 205, arms: 2, step: 0.36, tone: 2 },
1427:          { type: 'predict', delay: 1.0, interval: 1.4, count: 6, spread: 0.08, speed: 277, lead: 0.75, tone: 1, lectura: 0.5 },
1428:          { type: 'minions', delay: 3.8, interval: 7.2, count: 2, kinds: ['lens', 'mimic', 'ootheca'] },
1429:          { type: 'beam_calibration', delay: 3.0, interval: 7.0, lines: 6, shots: 2, width: 11, charge: 0.80, active: 0.38, spread: 1.20, rotate: 0.55, predict: 1.2 },
1430:        ],
1431:      ],
1432:    },
```

### Campos especiales

- `size: 1.0`, `shape: 'oracle'`: solo arte.
- `module: 'slow'`: modulo de poder que suelta, no una bandera de ataque.
- `depth: 'fondo'`: no hay rama de profundidad, se queda en `boss.baseY`
  (`js/bosses.js:2056-2063`).
- El campo `predict: 1.2` de los dos `beam_calibration` es el numero de
  segundos de anticipacion que usa el haz; no es el ataque `predict`.
- **No hay** `twin`, `armor`, `anchors` ni ningun campo de rearme en la config.
  El rearme se activa por codigo en `collectPastDeaths` (ver B).

### Firma del Nodo (`js/bosses.js:61`)

```js
61:    9: { name: 'DISPARO AL FUTURO', color: '#78d8c2' },
```

---

## B. Prediccion, `firePredictVolley` y `pendingVolley`

### B.1 `firePredict`: el aviso (`js/bosses.js:97-104`)

```js
97:  /* LECTURA (ORACULO): el iris se cierra antes de cada salva predictiva. */
98:  function firePredict(spec) {
99:    const boss = state.boss;
100:    boss.lecturaSpec = spec;
101:    boss.tellTimer = spec.lectura || 0.5;
102:    boss.tellDuration = boss.tellTimer;
103:    boss.tellSpec = { type: 'lectura_windup' };
104:  }
```

`firePredict` NO dispara: fija un aviso de `spec.lectura` segundos (0,5 en
ambos `predict` de la config). El disparo ocurre cuando el aviso llega a cero:

```js
2130:    if (boss.tellTimer > 0) {
2131:      boss.tellTimer -= sdt;
2132:      if (boss.tellTimer <= 0 && boss.tellSpec) {
2133:        const spec = boss.tellSpec;
2134:        boss.tellSpec = null;
2135:        boss.tellTimer = 0;
2136:        if (spec.type === 'signature') boss.signatureTell = 0;
2137:        boss.spriteAttackTimer = .48;
2138:        boss.spriteAttackDuration = .48;
2139:        executeAttack(spec);
```

Y el despacho:

```js
1340:    else if (spec.type === 'predict') firePredict(spec);
1342:    else if (spec.type === 'lectura_windup') firePredictVolley(boss.lecturaSpec);
```

### B.2 `firePredictVolley` completa (`js/bosses.js:106-125`)

```js
106:  function firePredictVolley(spec) {
107:    const boss = state.boss;
108:    const speed = bulletSpeed(spec.speed || 268);
109:    const lead = spec.lead || 0.5;
110:    const target = aimedTarget();
111:    const tx = target.x + (target.vx || 0) * lead;
112:    const ty = target.y + (target.vy || 0) * lead;
113:    const origins = twinOffsets();
114:    for (const side of origins) {
115:      const ox = boss.x + side * 46 * boss.scale;
116:      const oy = boss.y + 30 * boss.scale;
117:      const base = Math.atan2(ty - oy, tx - ox);
118:      const count = boss.partBroken && boss.def.id === 9 ? Math.max(2, spec.count - 2) : spec.count;
119:      for (let i = 0; i < count; i++) {
120:        const a = base + (i - (count - 1) / 2) * (spec.spread || 0.1);
121:        addBullet(ox, oy, Math.cos(a) * speed, Math.sin(a) * speed, spec.tone || 2, 5.5);
122:      }
123:    }
124:    A.sfxEnemyShoot();
125:  }
```

Detalles:

- La prediccion es lineal: `target + velocidad * lead`. No usa `frozenX`.
- `lead` sale del ataque (`0.55` en Fase 1, `0.75` en Fase 2).
- `twinOffsets()` devuelve `[0]` para ORACULO (no tiene `twin`), asi que hay
  un solo origen. Con `partBroken`, `count` baja de 4 a 2 (F1) o de 6 a 4 (F2),
  con suelo 2.
- `firePredictVolley` no se exporta en `NK.bosses`; solo se alcanza por
  `lectura_windup`.

### B.3 `pendingVolley`: sistema aparte, no lo usa ORACULO

Se crea en `firePunishVolley` (`js/bosses.js:1649-1684`), que es la "rafaga que
castiga la quietud" de KRAKEN RELEE / recitados:

```js
1649:  function firePunishVolley(spec) {
1650:    const boss = state.boss;
1651:    if (!boss || !spec) return;
...
1667:    const frozenX = (spec && spec.frozenX != null) ? spec.frozenX : (state.player ? state.player.x : state.W / 2);
1668:    const frozenY = (spec && spec.frozenY != null) ? spec.frozenY : (state.player ? state.player.y : state.H / 2);
1669:    if (spec) { spec.frozenX = null; spec.frozenY = null; }
1671:    // Guardar rafaga pendiente: 3 salvas separadas 0.35 s
1672:    boss.pendingVolley = {
1673:      frozenX, frozenY,
1674:      count: aimCount,
1675:      spread: aimSpread,
1676:      speed: aimSpeed,
1677:      tone: aimTone,
1678:      salvosLeft: 3,
1679:      timer: 0.0,  // primera salva sale inmediatamente
1680:      interval: 0.35,
1681:    };
```

`updatePendingVolley` completa (`js/bosses.js:1686-1714`):

```js
1686:  function updatePendingVolley(boss, sdt) {
1687:    if (!boss.pendingVolley) return;
1688:    const pv = boss.pendingVolley;
1689:    pv.timer -= sdt;
1690:    if (pv.timer > 0) return;
1691:
1692:    // Disparar una salva al punto congelado
1693:    const origins = twinOffsets();
1694:    const speed = bulletSpeed(pv.speed);
1695:    for (const side of origins) {
1696:      const ox = boss.x + side * 46 * boss.scale;
1697:      const oy = boss.y + 30 * boss.scale;
1698:      const base = Math.atan2(pv.frozenY - oy, pv.frozenX - ox);
1699:      for (let i = 0; i < pv.count; i++) {
1700:        const a = base + (i - (pv.count - 1) / 2) * pv.spread;
1701:        const bullet = { x: ox, y: oy, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, tone: pv.tone, r: 5.5, tag: 'rafaga' };
1702:        state.enemyBullets.push(bullet);
1703:      }
1704:      NK.entities.burst(ox, oy, 2, boss.def.palette.accent, 80, 1.5, 0.25);
1705:    }
1706:    A.sfxEnemyShoot();
1707:
1708:    pv.salvosLeft -= 1;
1709:    if (pv.salvosLeft <= 0) {
1710:      boss.pendingVolley = null;
1711:    } else {
1712:      pv.timer = pv.interval;  // esperar 0.35 s hasta la siguiente
1713:    }
1714:  }
```

### B.4 Todos los usos de `boss.pendingVolley`

```text
bosses.js:604:   pendingVolley: null,                 (estado inicial del jefe)
bosses.js:1672:  boss.pendingVolley = { ... };        (firePunishVolley lo crea)
bosses.js:1688:  const pv = boss.pendingVolley;       (updatePendingVolley lo lee)
bosses.js:1710:  boss.pendingVolley = null;           (al terminar la 3a salva)
bosses.js:2128:  if (boss.pendingVolley) updatePendingVolley(boss, sdt);
```

No aparece en `js/entities.js`, `js/interface.js` ni `js/director.js`.

`pendingVolley` lo dispara `type: 'volley'` (`bosses.js:1341`), que solo usan
KRAKEN RELEE (`bosses.js:160`) y los recitados (`bosses.js:449`). **ORACULO no
tiene ningun ataque `volley` en su config**, asi que `pendingVolley` queda en
`null` durante toda la pelea.

Deuda relacionada, ya registrada en `docs/PROJECT_WIDE_AUDIT.md:209-210`:
`setupPhase` (`bosses.js:679-713`) no resetea `pendingVolley` (ni
`pendingMissiles`). Si un jefe muere a mitad de rafaga, la rafaga viaja al
siguiente Nodo. Confirmado: `pendingVolley` no se asigna en `setupPhase`.

---

## C. Movimiento `pattern === 'predict'`

### C.1 Rama completa (`js/bosses.js:2047-2051`)

```js
2047:    } else if (pattern === 'predict') {
2048:      // El oraculo lee tu recorrido anterior y barre la camara con el.
2049:      targetX = center + Math.sin(phase) * amplitude + Math.sin(phase * .47) * amplitude * .12;
2050:      follow = 4.2;
2051:    }
```

Variables de contexto (`js/bosses.js:1975-1991`):

```js
1975:    const move = boss.def.move || {};
1976:    const pattern = move.pattern || 'sweep';
1979:    const phase = boss.t * ((move.speed || 0.6) * 0.8);
1981:    const margin = 104 * boss.scale;
1982:    const left = margin;
1983:    const right = state.W - margin;
1984:    const span = Math.max(180, right - left);
1985:    const center = (left + right) / 2;
1986:    const reach = move.reach == null ? 1 : move.reach;
1987:    const amplitude = span * .5 * reach * (pattern === 'throb' ? 0.82 + boss.phase * 0.1 : 1);
1988:    let targetX = center + Math.sin(phase) * amplitude;
1989:    let bob = Math.sin(phase * 1.8) * (move.vertical || 9);
1990:    let depthY = 0;
1991:    let follow = 5.5;
```

Con `speed: 0.5`, `phase = boss.t * 0.4`. El barrido es lento, con una
modulacion secundaria (`.47`) al 12 % de la amplitud. **El comentario dice "lee
tu recorrido anterior", pero la formula no lee nada del jugador**: es una
sinusoide fija. El "oraculo" del movimiento es narrativo, no adaptativo.

### C.2 Otros usos del nombre `predict` en config

```text
config.js:1418:  move: { pattern: 'predict', ... }                    (movimiento de ORACULO)
config.js:1421:  { type: 'predict', ... lectura: 0.5 }                (ataque F1)
config.js:1427:  { type: 'predict', ... lectura: 0.5 }                (ataque F2)
config.js:1189:  { pattern: 'predict', variant: 'near', lead: .48, ... }  (PRESAGIO, guardian)
config.js:1190:  { pattern: 'predict', variant: 'far', lead: .78, ... }
config.js:1191:  { pattern: 'predict', variant: 'near', lead: .92, ... }
config.js:1233:  { type: 'predict', ... }                             (VIGIA F2)
```

Son tres sistemas distintos que comparten la palabra:

1. `move.pattern === 'predict'`: rama de movimiento del jefe (`bosses.js:2047`).
2. `type: 'predict'`: ataque del jefe (`firePredict` + `firePredictVolley`).
3. `pattern: 'predict'` de guardian: patron de miniboss
   (`entities.js:1070-1072`, ver G).

La variante `near`/`far` del guardian **no la lee nadie**: en `entities.js` el
patron `predict` no consulta `mini.activeVariant`; solo usa `lead`.

---

## D. Firma de ORACULO (`js/bosses.js:1799-1801`)

```js
1799:    } else if (id === 9) {
1800:      firePredict({ count: 6, spread: .08, speed: 240, lead: .82, tone: 2 });
1801:      fireRing({ count: 9, speed: 165, tone: 2 });
```

Contexto (firmas vecinas):

```js
1796:    } else if (id === 8) {
1797:      fireHoming({ count: 3, speed: 165, homing: 2.2, tone: 3 });
1798:      fireAimed({ count: 2, spread: .1, speed: 215, tone: 1 });
1799:    } else if (id === 9) {
1800:      firePredict({ count: 6, spread: .08, speed: 240, lead: .82, tone: 2 });
1801:      fireRing({ count: 9, speed: 165, tone: 2 });
1802:    } else {
```

La firma no dispara de inmediato: `firePredict` deja `lectura` sin definir, asi
que usa el valor por defecto `0.5` (`bosses.js:101`). Despues salen 6 balas
predichas con `lead: .82` y un anillo de 9.

---

## E. Punto debil

### E.1 Definicion (`js/bosses.js:48`)

```js
48:    9: { x: 0, y: 0, radius: .17, name: 'PUPILA PREDICTIVA', desc: 'La pupila queda expuesta en el centro de los aros.', effect: 'Sus abanicos predictivos pierden dos proyectiles.', breakHits: 5 },
```

### E.2 Ramas `partBroken`

Todas las apariciones de `partBroken` en `js/bosses.js`:

```text
587:   inicializacion (false)
805:   multiplicador de armadura
823:   logica de ruptura
826:   marca de rota
831:   audio
854:   barra de vida / progreso
856:   texto "PIEZA ROTA"
876:   reticle del punto debil
903:   twinOffsets (GEMINIS)
950:   ring     -> ids 7 y 10
976:   spiral   -> ids 4 y 10
1012:  homing   -> ids 5 y 8
118:   predict  -> id 9        <-- ORACULO
1265:  drenaje  -> id 5
1276:  missiles -> ids 7 y 8
1324:  eco de CARRONERO
2030:  espera de anclaje (FORJA)
```

La unica rama con id 9 es la 118, dentro de `firePredictVolley`:

```js
118:      const count = boss.partBroken && boss.def.id === 9 ? Math.max(2, spec.count - 2) : spec.count;
```

Consecuencia: romper la PUPILA PREDICTIVA reduce **solo** las salvas
predictivas (4->2 en F1, 6->4 en F2). El anillo, el haz de calibracion, la
espiral, los minions y la firma no cambian. La firma usa `firePredict`, que
pasa por la misma funcion, asi que tambien baja de 6 a 4.

---

## F. Todas las apariciones de `=== 9`, `id === 9` y `def.id === 9` en `js/`

### F.1 Busqueda exacta `=== 9` (sin digito siguiente)

```text
bosses.js:118:      const count = boss.partBroken && boss.def.id === 9 ? Math.max(2, spec.count - 2) : spec.count;
bosses.js:1799:    } else if (id === 9) {
interface.js:1739:        } else if (id === 3 || id === 8 || id === 9) {
```

Contexto de `interface.js:1739` (dibujo del aviso de haz):

```js
1731:        const id = boss.def.id;
1732:        if (id === 1 || id === 7) {
...
1739:        } else if (id === 3 || id === 8 || id === 9) {
1740:          c.beginPath(); c.moveTo(0, r * .55); c.lineTo(lane, Math.max(r * 1.8, aimPlayer.y - boss.y)); c.stroke();
1741:          c.beginPath(); c.arc(lane, aimPlayer.y - boss.y, Math.max(11, r * .16), 0, Math.PI * 2); c.stroke();
```

### F.2 Comparacion negada (`!== 9`), relevante

```text
bosses.js:182:    if (!boss || boss.def.id !== 9 || state.runMode === 'recitados') return [];
```

Es la puerta del rearme: solo ORACULO recolecta muertes pasadas.

### F.3 Sin otras apariciones

No hay `id === 9` en `js/entities.js`, `js/director.js`, `js/core.js` ni
`js/assets.js`. No existe ningun `=== 9` con otra variable en `js/`
(por ejemplo `nodeIndex === 9`): NO ENCONTRADO.

---

## G. Guardian previo (`targetBoss: 9`)

**NO ENCONTRADO.** Ningun `NK.MINIBOSSES` tiene `targetBoss: 9`.

Lista completa de guardianes (`js/config.js`):

```text
1168: alveolo   targetBoss: 2
1173: reverso   targetBoss: 4
1178: sincro    targetBoss: 6
1183: bastion   targetBoss: 8
1188: presagio  targetBoss: 10
1193: vestigial targetBoss: 5
1199: crisol    targetBoss: 7
```

Faltan los Nodos 1, 3 y 9. **El tramo de ORACULO (nodeIndex 8) no tiene
guardian.**

El disparo del guardian depende de ese campo:

```js
329:    const sentinel = NK.MINIBOSSES.find((entry) => entry.targetBoss === state.nodeIndex + 1 && !state.minibossesDone.includes(entry.key));
330:    if (sentinel && state.threat >= need * guardianAt) {
```

Tambien se encadenan en ABISMO:

```js
682:      state.chainGuardians = NK.MINIBOSSES
683:        .filter((entry) => entry.targetBoss === def.id + 1 && !state.minibossesDone.includes(entry.key))
```

### G.1 El guardian que SI usa `predict`: PRESAGIO (targetBoss 10)

```js
1188:    { key: 'presagio', name: 'PRESAGIO', title: 'La pupila anterior', targetBoss: 10, sprite: 'lens', color: '#d1b878', hp: 920, sequence: [
1189:      { pattern: 'predict', variant: 'near', lead: .48, tell: 1.02, recovery: 1.48 },
1190:      { pattern: 'predict', variant: 'far', lead: .78, tell: .94, recovery: 1.3 },
1191:      { pattern: 'predict', variant: 'near', lead: .92, tell: .88, recovery: 1.56 },
1192:    ], radius: 29, pattern: 'predict', lore: 'PRESAGIO es una lente anterior al ORACULO. No alcanza a corregir sus lecturas: fija un punto y dispara una salva corta hacia ese recuerdo. El LEVIATAN conserva el mismo metodo a escala de camara.', memory: 'La prediccion solo alcanza el lugar donde estuviste.', tell: 'La pupila queda clavada en el punto marcado; cambiar de carril rompe la lectura.' },
```

Consumo real (`js/entities.js:1070-1072`):

```js
1070:    } else if (pattern === 'predict') {
1071:      const angle = Math.atan2(mini.tellY - mini.y, mini.tellX - mini.x);
1072:      for (let i = -2; i <= 2; i++) make(mini.x, mini.y + mini.r * .35, angle + i * .075, speed * (1.24 - Math.abs(i) * .035));
```

Dispara 5 balas (i de -2 a 2) hacia el punto marcado, sin leer `lead` ni
`variant`. El aviso (`tell`) lo gestiona `updateMiniboss` antes del disparo.

---

## H. Enemigos del tramo previo (`nodeIndex === 8`)

El tramo se juega con `state.nodeIndex === 8` (al caer el jefe 8,
`js/director.js:645` fija `state.nodeIndex = def.id`).

`js/entities.js:953-976` (literal):

```js
953:  function spawnRandomEnemy() {
954:    const node = state.nodeIndex;
955:    const maxEnemies = 14 + Math.min(6, node);
956:    if (state.enemies.length >= maxEnemies) return;
957:    const weights = [
958:      ['grunt', Math.max(25, 66 - node * 3)],
959:      ['shooter', 10 + node * 2],
960:    ];
961:    if (node >= 1) weights.push(['weaver', (node === 5 ? 2 : 1) * (6 + node * 2)]);
962:    if (node >= 2) weights.push(['kamikaze', 5 + node * 2]);
963:    if (node >= 3) weights.push(['tank', (node === 6 ? 3 : 1) * (3 + node)]);
964:    if (node >= 4) weights.push(['cyst', 4 + Math.floor((node - 4) * 0.8)]);
965:    if (node >= 6) weights.push(['needle', 4 + Math.floor((node - 6) * 0.9)]);
966:    if (node >= 3) weights.push(['mantle', 4 + Math.floor((node - 3) * 0.4)], ['ootheca', 3 + Math.floor((node - 3) * 0.35)]);
967:    if (node >= 4) weights.push(['mimic', 4 + Math.floor((node - 4) * 0.35)]);
968:    if (node >= 5) weights.push(['valve', 4 + Math.floor((node - 5) * 0.4)]);
969:    if (node >= 7) weights.push(['lens', (node === 7 ? 3 : 1) * (4 + Math.floor((node - 7) * 0.45))]);
970:    if (node >= 9) weights.push(['recycler', 4]);
971:    // ECO-PARASITO: solo en Nodos avanzados (7 en adelante) o en el prologo.
972:    if (node >= 7 || state.seedEncounter) weights.push(['parasite', state.seedEncounter ? 9 : 4 + (node - 7)]);
973:    const type = U.pick(weights);
974:    const eliteChance = node >= 3 ? 0.06 + node * 0.015 : 0;
975:    spawnEnemy(type, { elite: NK.rng.random() < eliteChance });
976:  }
```

### H.1 Pesos reales en `nodeIndex === 8`

Calculados con la formula exacta (suma 163):

| Tipo | Nombre | Peso | % |
|---|---|---:|---:|
| grunt | ZANGANO | 42 | 25,8 % |
| shooter | POLIPO | 26 | 16,0 % |
| weaver | TEJEDOR | 22 | 13,5 % |
| kamikaze | LINFOCITO | 21 | 12,9 % |
| tank | BLINDADO | 11 | 6,7 % |
| cyst | QUISTE | 7 | 4,3 % |
| needle | AGUJA | 5 | 3,1 % |
| mantle | MANTO NACARADO | 6 | 3,7 % |
| ootheca | OOTECA | 4 | 2,5 % |
| mimic | MIMICA | 5 | 3,1 % |
| valve | VALVULA BRANQUIAL | 5 | 3,1 % |
| lens | LENTE | 4 | 2,5 % |
| parasite | ECO-PARASITO | 5 | 3,1 % |

- Tope de enemigos vivos: `14 + min(6, 8)` = **20**.
- Probabilidad de elite: `0.06 + 8*0.015` = **0.18 (18 %)**.
- `recycler` aun no aparece (entra en `node >= 9`).
- No hay ningun peso condicionado a `node === 8`: NO ENCONTRADO.

---

## I. `qa-vigia` y documentos de diseno

### I.1 Que valida `tools/qa-vigia.js`

Valida **VIGIA (Nodo 1)**, no ORACULO:

```js
3:   Arnes de verificacion: VIGIA (Nodo 1, 2 fases, sweep acotado,
4:   calibracion rotatoria/predictiva, farewells unicos y Recitados).
```

Pruebas que contiene (5):

```text
99:  Configuracion de VIGIA: hp=960, phases=2, sweep acotado y sin ring/minions
119: Movimiento sweep acotado y followUp 3+2 en Fase 1
140: Transicion F1->F2, limpieza de proyectiles, predict y calibracion rotatoria/predictiva
170: Despedidas EL JUICIO y LA SENTENCIA se ejecutan una sola vez sin reiniciarse al cambiar de fase
197: Compatibilidad con Recitados y preservacion de COLMENA
```

Lo unico que toca `predict` es la prueba 3, y lo hace con VIGIA:

```js
156:assert.equal(boss.tellSpec.type, 'lectura_windup', 'predict debe activar lectura_windup');
158:assert.equal(state.enemyBullets.length, 3, 'predict debe disparar 3 balas tras lectura');
```

### I.2 Resultado real de `node tools/qa-vigia.js`

```text
PASS: Configuracion de VIGIA: hp=960, phases=2, sweep acotado y sin ring/minions
AssertionError [ERR_ASSERTION]: Debe programar pendingAimed
    at C:\dev\Kraken\tools\qa-vigia.js:134:10
...
exit=1
```

**FALLA** en la segunda prueba (`tools/qa-vigia.js:134`). La prueba 1 pasa.
El fallo es de VIGIA (espera `boss.pendingAimed`, que el codigo actual ya no
produce con ese nombre), no de ORACULO. `qa-vigia.js` no esta en
`tools/check-all.js`. Ejecutado en esta sesion, `node tools/check-all.js` da
`Total: 3/4 passed`, con los tres fallos de siempre dentro de `qa-scripts`
(`qa-sprite-atlases`, `qa-taladro`, `qa-espiral`).

### I.3 Documentos que mencionan ORACULO y comparacion con el codigo

| Documento | Dice | Codigo actual | Coincide |
|---|---|---|---|
| `docs/CALIBRACION_DANMAKU.md:57` | ORACULO: pico 6, cobertura 3 %, denso 2,4 s, ttK 34,7 s | ttK 34,5 s; pico maximo 6; cobertura por ataque 0-4 % | ttK y pico si; `denso` no es comparable (ver J) |
| `docs/expediente/04_jefes.md:74` | F1: predict (lectura), ring, beam_calibration (predict); F2: spiral, predict, minions, beam_calibration | igual, en ese orden | si |
| `docs/expediente/04_jefes.md:155-164` | rearme: hasta 3 registros, uno por fase, 2 fases usan 2 | `collectPastDeaths` max 3 (`:203`), `armPastDeathPattern` usa `pastDeaths[phase-1]` (`:277`) | si |
| `docs/PROJECT_WIDE_AUDIT.md:204` | `predict` en `:2048-2051`, `lectura_windup` en `:97-104` | rama en `2047-2051`, `firePredict` en `98-104` | casi: numeros corridos por las ediciones de GEMINIS |
| `docs/PROJECT_WIDE_AUDIT.md:209-210` | `setupPhase` no resetea `pendingVolley` | confirmado en `679-713` | si |
| `docs/PLAN_REBALANCE_Y_DIFICULTADES.md:235` | RAMAS DEL FUTURO: 7 lineas, dispara 3, una predice a 1,2 s; LECTURA 0,5 s | haz de ORACULO: 5 lineas / 2 disparos en F1 y 6 / 2 en F2; `predict: 1.2` existe; `lectura: 0.5` existe | **NO**: lineas y disparos no son 7/3 |
| `docs/PLAN_REBALANCE_Y_DIFICULTADES.md:346-347` | ORACULO F1: 6 lineas, 2 disparos; F2: 7 lineas, 3 disparos | F1: 5 lineas, 2 disparos; F2: 6 lineas, 2 disparos | **NO** |
| `docs/expediente/09_brief_ataques_jefes.md:587,693` | `firePredict` 98-104; `lectura_windup` llama `firePredictVolley` | igual | si |
| `docs/expediente/09_brief_ataques_jefes.md:759` | punto debil: predict pierde 2 proyectiles | `bosses.js:118` | si |
| `docs/PLAN_SELLO_GUARDIANES_MUSICA.md:26` | ORACULO: `[0, 3, 6]`, `[1, 4]`, `[2, 5]`, `[0, 4, 6]` | no verificable aqui (es pauta musical; no se leyo audio) | NO VERIFICADO |
| `docs/HANDOFF_RECOMPENSAS_ABISMO.md:67` | asset `boss-oraculo-max.png` | es arte, no gameplay | fuera de alcance |

Resumen de discrepancia util para la spec: el plan de rebalance describe un haz
de 7 lineas y 3 disparos que **no esta en el codigo** (hoy 5/2 y 6/2). El
`predict: 1.2` ya existe, pero no hay ninguna "linea que apunta al futuro".

---

## J. Baseline de calibracion

Servidor local (`python -m http.server 8127 --bind 127.0.0.1`), navegador
integrado, `tools/calibracion.js` inyectado a mano (no viene en `index.html`):

```js
NK.calibrar({ segundos: 5, jefes: [9] })
```

Contexto: `dpsPiloto` 164, `vida` 5666 (`hp 4260 * 1.4 * 0.95` de dificultad).

Tabla cruda (la columna `fase` es el indice de fila del harness, **no** la fase
del jefe: filas 1-3 = Fase 1; filas 4-7 = Fase 2):

| fase | ataque | pico | cobertura % | denso s | balas | ttK s |
|---|---|---:|---:|---:|---:|---:|
| 1 | predict | 4 | 1 | 2,0 | 1134 | 34,5 |
| 2 | ring | 3 | 4 | 0,9 | 5341 | 34,5 |
| 3 | beam_calibration | 0 | 0 | 0,0 | 0 | 34,5 |
| 4 | spiral | 4 | 1 | 0,4 | 1775 | 34,5 |
| 5 | predict | 6 | 1 | 2,7 | 1634 | 34,5 |
| 6 | minions | 3 | 2 | 2,2 | 1298 | 34,5 |
| 7 | beam_calibration | 0 | 0 | 0,0 | 0 | 34,5 |

Sumas de `denso` por fase del jefe:

- Fase 1: 2,0 + 0,9 + 0,0 = **2,9 s**
- Fase 2: 0,4 + 2,7 + 2,2 + 0,0 = **5,3 s**

Lecturas:

1. `ttK` 34,5 s encaja con la curva (CANCERBERO 30,8 -> ORACULO 34,5 ->
   LEVIATAN pendiente) y con el baseline viejo del doc (34,7).
2. `predict` es el ataque mas denso y el de mayor pico (6 en F2). La firma
   tambien usa `predict` con 6 balas y `lead: .82`.
3. Fase 2 suma casi el doble que Fase 1, sobre todo por `minions` (2,2 s) y
   por el segundo `predict` (2,7 s). `spiral` aporta poco `denso` (0,4) pero
   pico 4.
4. `beam_calibration` mide 0 porque sus haces no son `enemyBullets`. Su
   dificultad no esta en esta tabla.
5. `hueco` no se reporta: en sesiones previas devolvio el ancho completo
   (inservible).
6. El `denso` del doc viejo (2,4 s) no es comparable con estas sumas: el
   documento no explica si agregaba todas las filas o tomaba un maximo. El
   valor util es la tabla cruda de arriba.

Pestana y servidor cerrados (`8127` sin escuchar).

---

## K. Verificacion de esta lectura

Comandos de solo lectura ejecutados:

```powershell
git status --short
Select-String -Path js\*.js -Pattern "=== 9(?![0-9])"
Select-String -Path js\*.js -Pattern "pendingVolley|firePredictVolley|updatePendingVolley|'predict'"
Select-String -Path js\config.js -Pattern "targetBoss:"
Select-String -Path docs\*.md,docs\expediente\*.md -Pattern "ORACULO|Oraculo|oraculo"
node tools/qa-vigia.js
```

Y en el navegador integrado: `NK.calibrar({ segundos: 5, jefes: [9] })`.

No se modifico ningun archivo. Sin `git add`, sin `git commit`, sin build de
`dist/`.
