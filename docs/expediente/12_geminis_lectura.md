# Lectura de GEMINIS (Nodo 6) - handoff consolidado

**Proyecto:** Eco - Protocolo Kraken
**Repo:** `C:\dev\Kraken`
**Rama:** `feature/colmena-redesign`
**HEAD:** `acd5440` (docs: vinetas de desenlace implementadas)
**Fecha:** 2026-12-03
**Tarea:** solo lectura. No se modifico ningun archivo, no hubo `git add` ni `git commit`.
**Uso:** documento unico con todo lo que hace falta para escribir la spec de GEMINIS.

> Numeros de linea del arbol de trabajo actual (que ya incluye FORJA, CRISOL y CANCERBERO).
> Codigo copiado literalmente. Lo que no existe se marca NO ENCONTRADO.

---

## 0. Resumen ejecutivo

| Punto | Resultado |
|---|---|
| A. Arbol | HEAD `acd5440`; 7 archivos rastreados modificados; 6 `js/`-adyacentes sin trackear |
| B. GEMINIS | `config.js:1337-1357`; `twin: true`; `module: 'mirror'`; `move.pattern: 'split'` |
| C. `fireFan` | `bosses.js:1082-1100`; **`stepKey` NO EXISTE**; `fanStep` solo en `1088` y `1097` |
| D. `twinOffsets` | `bosses.js:901-904`; `def.twin` se lee solo en `902`; `spec.mirror` en 3 lecturas |
| E. Movimiento `split` | `bosses.js:2018-2022`; **no hay patron "anclas" ni "cruce"**; `anchor` es de FORJA |
| F. SINCRO | `config.js:1178-1182`; patron `duet` con variantes `short`/`cross` |
| G. Punto debil | `bosses.js:45` (GEMELO IZQUIERDO, `breakHits: 4`); **no hay rama `partBroken` con id 6** |
| H. Enemigos | **no hay ningun peso condicionado a `node === 5`** |
| I. Baseline | ttK 24,3 s; `denso` Fase 1 = 3,4 s, Fase 2 = 3,8 s |

Hallazgo principal para la spec: el punto debil de GEMINIS **no tiene codigo propio**. Su efecto sale de `twinOffsets()`, que devuelve `[1]` cuando `partBroken` y `[-1, 1]` cuando no. Es generico para cualquier jefe con `def.twin`, y hoy el unico es GEMINIS.

---

## 1. A. Estado del arbol

### `git status --short`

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

### `git diff --stat` de los tres archivos

```text
 js/bosses.js   | 223 ++++++++++++++++++++++++++++++++++++++++++++++++++++++---
 js/config.js   |  80 ++++++++++++---------
 js/entities.js |  34 +++++++--
 3 files changed, 290 insertions(+), 47 deletions(-)
```

### `git log -5 --oneline`

```text
acd5440 docs: vinetas de desenlace implementadas
cf7d182 art: fuente JPG de las vinetas de desenlace
4707e43 feat(ui): vinetas de desenlace en la pantalla de victoria
e5a3a3d docs: audio validado por el usuario
13674be art: insignias de desenlace del arte historico aprobado
```

Nota: entre esta lectura y la sesion anterior aparecieron cambios ajenos en el arbol (`tools/check-all.js` modificado, cinco atlases nuevos sin trackear, `scratch/`, `config_diff.txt`). No los toque.

---

## 2. B. GEMINIS completo (`js/config.js:1337-1357`)

```js
1337:      id: 6, name: 'GEMINIS', sigil: 'VI', shape: 'twin', size: 1.0, twin: true,
1338:      title: 'Dos nucleos, una sola voluntad',
1339:      lore: 'GEMINIS fue disenado para no tener un punto debil. Dos nucleos, dos campos de tiro, una sola voluntad. La unica forma de vencerlo es aceptar que nunca estaras a salvo en el centro.',
1340:      memory: 'Dos nucleos activos. Una sola respuesta: contener.',
1341:      intro: 'GEMINIS ha sincronizado sus dos nucleos.',
1342:      hp: 3000, phases: 2, module: 'mirror',
1343:      palette: { hull: '#e8e2d2', hull2: '#a84e58', hull3: '#705a4d', dark: '#111728', wing: '#352c38', accent: '#e8e2d2', core: '#ffffff', core2: '#a84e58' },
1344:      move: { pattern: 'split', reach: 1, speed: 0.55, vertical: 12, depth: 'medio' },
1345:      attacks: [
1346:        [
1347:          { type: 'aimed', delay: 1.0, interval: 1.5, count: 2, spread: 0.10, speed: 258, tone: 1 },
1348:          { type: 'ring', delay: 2.4, interval: 3.3, count: 10, speed: 200, tone: 2 },
1349:          { type: 'beam_calibration', delay: 3.5, interval: 8.0, lines: 5, shots: 2, width: 13, charge: 0.90, active: 0.40, spread: 0.95 },
1350:        ],
1351:        [
1352:          { type: 'aimed', delay: 0.9, interval: 1.2, count: 2, spread: 0.08, speed: 270, tone: 1 },
1353:          { type: 'spiral', delay: 1.8, interval: 0.26, rate: 0.52, speed: 200, arms: 2, step: 0.34, tone: 2 },
1354:          { type: 'beam_calibration', delay: 3.0, interval: 7.0, lines: 5, shots: 2, width: 12, charge: 0.85, active: 0.40, spread: 1.05, rotate: 0.5 },
1355:        ],
1356:      ],
1357:    },
```

Datos verificables:

- `twin: true` es el unico campo `twin` del objeto. **No hay campo `mirror` en la config de GEMINIS**; `module: 'mirror'` es el modulo de poder que suelta, no una bandera de ataque.
- Dos fases; fase 1: `aimed`, `ring`, `beam_calibration`. Fase 2: `aimed`, `spiral`, `beam_calibration`.
- `depth: 'medio'` (no `avance`): ver `js/bosses.js:2057`, `depthY += state.H * .14`.
- `hp: 3000`.

---

## 3. C. `fireFan` y `stepKey`/`fanStep`

### Funcion completa (`js/bosses.js:1082-1100`)

```js
1082:  function fireFan(spec) {
1083:    const boss = state.boss;
1084:    const count = spec.count || 11;
1085:    const speed = bulletSpeed(spec.speed || 240);
1086:    const gap = spec.gap === undefined ? 2 : spec.gap;
1087:    const shift = spec.shift === undefined ? 2 : spec.shift;
1088:    const offset = (boss.fanStep || 0) % count;
1089:    for (let i = 0; i < count; i++) {
1090:      const slot = (i + offset) % count;
1091:      if (slot < gap || slot >= count - gap) continue;
1092:      const t = slot / (count - 1);
1093:      const x = 20 + t * (state.W - 40);
1094:      const a = Math.atan2(state.player.y - boss.y, state.player.x - x) * (NK.DANMAKU && NK.DANMAKU.fanAim != null ? NK.DANMAKU.fanAim : .35) + Math.PI / 2;
1095:      addBullet(x, boss.y + 10 * boss.scale, Math.cos(a) * speed, Math.sin(a) * speed, spec.tone || 1, 5);
1096:    }
1097:    boss.fanStep = (boss.fanStep || 0) + shift;
1098:    NK.entities.burst(boss.x, boss.y + 10, 6, boss.def.palette.accent, 120, 2, 0.3);
1099:    A.sfxEnemyShoot();
1100:  }
```

### `stepKey`: NO ENCONTRADO

Busqueda `stepKey` sobre todo `js/*.js`: cero resultados. El estado del abanico es **un solo contador por jefe**, `boss.fanStep`, compartido por todos los `fan` que ese jefe tenga.

### `fanStep`: dos apariciones, ambas en `fireFan`

```text
bosses.js:1088:    const offset = (boss.fanStep || 0) % count;
bosses.js:1097:    boss.fanStep = (boss.fanStep || 0) + shift;
```

Consecuencia para la spec: si GEMINIS recibe mas de un ataque `fan`, los dos comparten `fanStep` y se desincronizan entre si. Hoy GEMINIS no usa `fan`; FORJA si (uno solo).

---

## 4. D. `twinOffsets`, `def.twin` y `spec.mirror`

### `twinOffsets` completa (`js/bosses.js:901-904`)

```js
901:  function twinOffsets() {
902:    if (!state.boss || !state.boss.def.twin) return [0];
903:    return state.boss.partBroken ? [1] : [-1, 1];
904:  }
```

Lectura: sin pieza rota, GEMINIS dispara desde dos origenes (izquierdo `-1` y derecho `+1`). Con la pieza rota, solo desde `[1]`. Ese `1` es tambien el que dibuja? No: es solo el origen de los disparos (ver consumidores).

### Todos los sitios donde se lee `def.twin`

```text
bosses.js:902:    if (!state.boss || !state.boss.def.twin) return [0];
config.js:1337:      id: 6, name: 'GEMINIS', sigil: 'VI', shape: 'twin', size: 1.0, twin: true,
```

Es decir: **una sola lectura en codigo** (`902`) y una sola definicion (`1337`). `shape: 'twin'` es solo arte (`js/interface.js`), no gameplay.

### Consumidores de `twinOffsets()`

```text
bosses.js:113:    const origins = twinOffsets();     -> firePredictVolley
bosses.js:918:    const origins = twinOffsets();     -> fireAimed
bosses.js:1693:    const origins = twinOffsets();     -> updatePendingVolley
```

Fragmentos:

```js
106:  function firePredictVolley(spec) {
107:    const boss = state.boss;
108:    const speed = bulletSpeed(spec.speed || 268);
109:    const lead = spec.lead || 0.5;
110:    const target = aimedTarget();
111:    const tx = target.x + (target.vx || 0) * lead;
112:    const ty = target.y + (target.vy || 0) * lead;
113:    const origins = twinOffsets();
```

```js
916:  function fireAimed(spec) {
917:    const boss = state.boss;
918:    const origins = twinOffsets();
919:    const speed = bulletSpeed(spec.speed || 220);
920:    for (const side of origins) {
921:      const ox = boss.x + side * 46 * boss.scale;
922:      const oy = boss.y + 30 * boss.scale;
923:      const target = aimedTarget();
924:      const targetX = spec.mirror ? state.W - target.x : target.x;
```

```js
1686:  function updatePendingVolley(boss, sdt) {
1687:    if (!boss.pendingVolley) return;
1688:    const pv = boss.pendingVolley;
1689:    pv.timer -= sdt;
1690:    if (pv.timer > 0) return;
1691:
1692:    // Disparar una salva al punto congelado
1693:    const origins = twinOffsets();
```

Nota: `fireRing`, `fireSpiral`, `fireBeam`, `fireBeamCalibration` y `fireMissiles` **no** usan `twinOffsets`. GEMINIS solo dispara doble en `aimed` y en la firma por `fireAimed`.

### `spec.mirror`: escrituras y lecturas

Escrituras (solo en `applyBait`, el patron de relectura de KRAKEN):

```js
173:    if (spec.type === 'aimed') { spec.mirror = true; return true; }
174:    if (spec.type === 'homing') { spec.mirror = true; return true; }
```

Lecturas en `js/bosses.js`:

```js
924:      const targetX = spec.mirror ? state.W - target.x : target.x;        // fireAimed
1027:      if (spec.mirror) b.mirror = true;                                  // fireHoming
1043:    const atX = spec.mirror && Number.isFinite(spec.atX) ? state.W - spec.atX : spec.atX;  // fireBeam
```

Cadena del `b.mirror` (homing espejado):

```js
1025:      const b = state.enemyBullets[state.enemyBullets.length - 1];
1026:      b.homing = (spec.homing || 3.2) * (NK.DANMAKU && NK.DANMAKU.homingTime ? NK.DANMAKU.homingTime : 1);
1027:      if (spec.mirror) b.mirror = true;
```

```js
2244:      if (b.homing > 0) {
2245:        const speed = Math.hypot(b.vx, b.vy);
2246:        const targetX = b.mirror ? state.W - state.player.x : state.player.x;
```

Aclaracion importante: `spec.mirror` **no tiene nada que ver con GEMINIS**. Es la relectura de KRAKEN en MODO ESPEJO (`state.mirrorMode`, `js/director.js:77`), que espeja el ataque que te mato. GEMINIS se llama "espejo" por el modulo de poder (`module: 'mirror'`) y por el `twin`.

### Rama especial de GEMINIS en `fireAimed` (`js/bosses.js:930-935`)

```js
930:      // GEMINIS fase 2: el gemelo izquierdo se apaga en salvas alternas. Cuando
931:      // uno calla, el otro tiene que hacer mas trabajo.
932:      if (boss.def.id === 6 && boss.phase >= 2 && side < 0) {
933:        boss.twinPulse = (boss.twinPulse || 0) + 1;
934:        if (boss.twinPulse % 2 === 0) continue;
935:      }
```

Es el unico sitio donde GEMINIS cambia de comportamiento por fase, y esta **dentro de `fireAimed`**. Detalle: `twinPulse` se incrementa una vez por origen izquierdo, y la condicion usa `% 2 === 0`; como el origen izquierdo se evalua una vez por salva, el gemelo izquierdo dispara en salvas alternas.

---

## 5. E. Movimiento

### Rama `split` (`js/bosses.js:2018-2022`)

```js
2018:    } else if (pattern === 'split') {
2019:      // El gemelo cruza la camara de lado a lado sin apartarse de su mitad.
2020:      targetX = center + Math.sin(phase * .72) * amplitude;
2021:      bob = Math.cos(phase * .72) * (move.vertical || 9) * .65;
2022:      follow = 4.2;
```

Variables (`js/bosses.js:1975-1991`):

```js
1975:    const move = boss.def.move || {};
1976:    const pattern = move.pattern || 'sweep';
1977:    // Balanceo: los organos se desplazan un 20 % mas lento en todos los modos,
1978:    // para que el seguimiento del piloto y el Specter sigan siendo legibles.
1979:    const phase = boss.t * ((move.speed || 0.6) * 0.8);
1980:    // El margen es el ancho del organo: puede llegar casi al borde sin salirse.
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

Con `move.speed: 0.55`, `phase = boss.t * 0.44`; `Math.sin(phase * .72)` barrera la camara lento. El comentario dice "sin apartarse de su mitad", pero la formula usa `amplitude` completa con `reach: 1`: **el comentario no coincide con el codigo**; el gemelo recorre toda la amplitud, no media.

### Otros patrones con `=== 6` junto a `boss`

```text
bosses.js:932:      if (boss.def.id === 6 && boss.phase >= 2 && side < 0) {
bosses.js:1790:    } else if (id === 6) {          // fireSignature
```

```js
1790:    } else if (id === 6) {
1791:      fireAimed({ count: 3, spread: .08, speed: 235, tone: 1 });
1792:      fireRing({ count: 12, speed: 175, tone: 2 });
```

### Patrones de movimiento existentes

```text
drift (1993), lane (1998), orbit (2012), split (2018), anchor (2023),
hunt/intercept (2042), predict (2047), sweep (por defecto, 1988)
```

`throb` no tiene rama propia: solo modifica `amplitude` en `js/bosses.js:1987` (`0.82 + boss.phase * 0.1`) y cae en el movimiento por defecto.

### "anclas" / "cruce": NO ENCONTRADO

- No existe un patron de movimiento llamado `anclas`, `ancla`, `cross`, `cruce` ni `sync`.
- `anchor` (`js/bosses.js:2023-2041`) es de FORJA: marcha por `[left, center, right, center]` y se detiene. No tiene nada de dos cuerpos.
- La palabra "cruza" solo aparece en comentarios: `2019` (split) y `1794` (FORJA, "cross between impacts").
- `SINCRO` usa el patron de guardian `duet` (`js/entities.js:1037`), no un patron de movimiento de jefe.

Conclusion: **GEMINIS hoy no tiene ningun comportamiento de dos cuerpos en el movimiento**. El "twin" solo afecta los origenes de disparo (`twinOffsets`), no la posicion: hay un solo `boss.x`.

---

## 6. F. Guardian SINCRO (`js/config.js:1178-1182`)

```js
1178:    { key: 'sincro', name: 'SINCRO', title: 'El pulso doble', targetBoss: 6, sprite: 'valve', color: '#78c8bb', hp: 800, sequence: [
1179:      { pattern: 'duet', variant: 'short', tell: .94, recovery: 1.38 },
1180:      { pattern: 'duet', variant: 'cross', tell: .86, recovery: 1.2 },
1181:      { pattern: 'duet', variant: 'short', tell: 1.0, recovery: 1.48 },
1182:    ], radius: 27, pattern: 'duet', lore: 'SINCRO es una valvula partida en dos lobulos que descargan alternados. Su ritmo anticipa la respuesta de GEMINIS: seguir el primer pulso deja al piloto frente al segundo.', memory: 'Dos impulsos. Una sola respiracion para cruzarlos.', tell: 'El primer pulso abre el hueco; el segundo lo desplaza. Quedarte en el primero te deja en el segundo.' },
```

### Consumo real de `duet` y de sus variantes (`js/entities.js:1037-1062`)

```js
1037:    } else if (pattern === 'duet') {
1038:      // Pulso partido: una linea horizontal de once proyectiles con un hueco de
1039:      // dos posiciones. La segunda descarga desplaza el hueco, de modo que
1040:      // seguir el primer pulso lleva al piloto justo donde llega el segundo.
1041:      const count = 11;
1042:      if (mini.duetStep === undefined) mini.duetStep = 0;
1043:      // Hueco de una sola posicion: 170 px, alcanzable en el tiempo disponible.
1044:      // Avanza una posicion por pulso y nunca cae en el borde.
1045:      const gapStep = mini.activeVariant === 'cross' ? 3 : 1;
1046:      const gap = 1 + ((mini.duetStep * gapStep) % (count - 3));
1047:      mini.duetGap = gap;
1048:      for (let i = 0; i < count; i++) {
1049:        if (i === gap || i === gap + 1) continue;
1050:        const x = 20 + (i / (count - 1)) * (state.W - 40);
1051:        make(x, mini.y, Math.PI / 2, speed);
1052:      }
1053:      mini.duetStep += 1;
1054:      // El primer pulso de cada ciclo anuncia el segundo: 0,55 s de aviso con
1055:      // el hueco ya desplazado.
1056:      if (mini.duetPhase === 0) {
1057:        mini.duetPhase = 1;
1058:        mini.duetPending = 0.55;
1059:        mini.duetGap = 2 + ((mini.duetStep * 3) % 8);
1060:      } else {
1061:        mini.duetPhase = 0;
1062:      }
```

Variantes: `short` y `cross` solo cambian `gapStep` (1 vs 3). El segundo pulso usa `duetPending = 0.55` y `duetGap = 2 + ((step*3) % 8)`.

Maquinaria en `js/entities.js`:

```text
989:      duetStep: 0, duetPending: 0, duetGap: 5, duetPhase: 0,
1195:      if (mini.duetPending > 0) {
1196:        mini.duetPending -= dt;
1197:        if (mini.duetPending <= 0) {
1198:          mini.duetPending = 0;
1199:          mini.activePattern = 'duet';
```

`activeVariant` se asigna en `js/entities.js:1181` (`mini.activeVariant = step.variant || null;`). A diferencia de `gate`, `duet` si lee su variante.

---

## 7. G. Punto debil de GEMINIS

### Definicion (`js/bosses.js:45`)

```js
45:    6: { x: -.62, y: 0, radius: .2, name: 'GEMELO IZQUIERDO', desc: 'El nucleo izquierdo alterna su brillo antes del fuego cruzado.', effect: 'El gemelo izquierdo deja de disparar.', breakHits: 4 },
```

### `partBroken` con `boss.def.id === 6`: NO ENCONTRADO

Busqueda de `def.id === 6`, `id === 6` y `=== 6` junto a `boss` en `js/bosses.js`, `js/entities.js` y `js/director.js`:

```text
bosses.js:932:      if (boss.def.id === 6 && boss.phase >= 2 && side < 0) {
bosses.js:1790:    } else if (id === 6) {
```

Ninguna de las dos lee `partBroken`. La 932 es la alternancia de fase 2 y la 1790 es la firma.

Las ramas `partBroken` existentes son estas, y ninguna es del id 6:

```text
bosses.js:118:   id 9            (predict volley)
bosses.js:950:   ids 7 y 10      (ring)
bosses.js:976:   ids 4 y 10      (spiral, brazos)
bosses.js:1012:  ids 5 y 8       (homing)
bosses.js:1265:  id 5            (drenaje)
bosses.js:1276:  ids 7 y 8       (missiles)
bosses.js:2030:  cualquiera con anchor (espera de FORJA)
```

**Para el id 6 no hay rama explicita.**

### Como se cumple hoy el efecto prometido

Por `twinOffsets` (`js/bosses.js:901-904`): con `partBroken`, `origins` pasa de `[-1, 1]` a `[1]`, asi que todo ataque que use `twinOffsets` ( `aimed` y la firma) pierde el origen izquierdo. Eso implementa "el gemelo izquierdo deja de disparar" sin una linea con `id === 6`.

Consecuencia para la spec: si se quiere que la pieza rota afecte mas cosas (por ejemplo `ring` o `beam_calibration`, que no usan `twinOffsets`), hay que anadir codigo; hoy no lo hacen.

---

## 8. H. Enemigos del tramo previo a GEMINIS

El tramo se juega con `state.nodeIndex === 5` (al caer el jefe 5, `js/director.js:645` hace `state.nodeIndex = def.id`; el guardian aparece con `targetBoss === nodeIndex + 1`, `js/director.js:329`).

`js/entities.js:953-976`:

```js
953:  function spawnRandomEnemy() {
954:    const node = state.nodeIndex;
955:    const maxEnemies = 14 + Math.min(6, node);
956:    if (state.enemies.length >= maxEnemies) return;
957:    const weights = [
958:      ['grunt', Math.max(25, 66 - node * 3)],
959:      ['shooter', 10 + node * 2],
960:    ];
961:    if (node >= 1) weights.push(['weaver', 6 + node * 2]);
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

Busqueda de pesos condicionados a `node === 5`:

```text
NO ENCONTRADO
```

Solo existen dos casos `node === N` en los pesos:

```text
entities.js:963:    if (node >= 3) weights.push(['tank', (node === 6 ? 3 : 1) * (3 + node)]);      // boost de FORJA
entities.js:969:    if (node >= 7) weights.push(['lens', (node === 7 ? 3 : 1) * (4 + Math.floor((node - 7) * 0.45))]);  // boost de CANCERBERO
```

### Pesos reales en `nodeIndex === 5` (calculados con la formula exacta)

| Tipo | Nombre | Peso | % |
|---|---|---:|---:|
| grunt | ZANGANO | 51 | 39,5 % |
| shooter | POLIPO | 20 | 15,5 % |
| weaver | TEJEDOR | 16 | 12,4 % |
| kamikaze | LINFOCITO | 15 | 11,6 % |
| tank | BLINDADO | 8 | 6,2 % |
| cyst | QUISTE | 4 | 3,1 % |
| mantle | MANTO NACARADO | 4 | 3,1 % |
| ootheca | OOTECA | 3 | 2,3 % |
| mimic | MIMICA | 4 | 3,1 % |
| valve | VALVULA BRANQUIAL | 4 | 3,1 % |

Suma: 129. Tope de enemigos vivos: `14 + min(6, 5) = 19`. Probabilidad de elite: `0.06 + 5*0.015 = 0.135` (13,5 %).

Dato para la spec: **`valve` se estrena en el tramo de GEMINIS** (`node >= 5`, `unlockNode: 5`) y el guardian SINCRO usa `sprite: 'valve'`. Es el paralelo exacto de `lens` en CANCERBERO y de `tank` en FORJA, y hoy no tiene boost.

---

## 9. I. Baseline de GEMINIS

Servidor local (`python -m http.server 8125 --bind 127.0.0.1`), navegador integrado, `tools/calibracion.js` inyectado a mano (no viene en `index.html`):

```js
NK.calibrar({ segundos: 5, jefes: [6] })
```

Contexto: `dpsPiloto` 164, `vida` 3990 (`hp 3000 * 1.4 * bossHp contencion`).

| fase | ataque | pico | cobertura % | denso s | balas |
|---|---|---:|---:|---:|---:|
| 1 | aimed | 3 | 1 | 3,1 | 1498 |
| 2 | ring | 2 | 3 | 0,3 | 5563 |
| 3 | beam_calibration | 0 | 0 | 0,0 | 0 |
| 4 | aimed | 3 | 1 | 3,5 | 1494 |
| 5 | spiral | 3 | 1 | 0,3 | 1722 |
| 6 | beam_calibration | 0 | 0 | 0,0 | 0 |

Sums por fase (`denso`):

- Fase 1: 3,1 + 0,3 + 0,0 = **3,4 s**
- Fase 2: 3,5 + 0,3 + 0,0 = **3,8 s**

`ttK` = **24,3 s** en las seis filas.

Lecturas:

1. GEMINIS es el jefe mas rapido de matar medido hasta ahora (24,3 s contra 27,9 de FORJA y 30,8 de CANCERBERO), por `hp: 3000`.
2. La presion es casi toda de `aimed` (3,1 y 3,5 s). `ring` y `spiral` apenas sostienen densidad (0,3 s cada uno) aunque `ring` tenga volumen alto (5563 balas-frame).
3. `beam_calibration` marca 0 porque sus haces no son `enemyBullets`; el harness no lo mide. Su dificultad real queda fuera de la tabla.
4. `hueco` volvio a dar 1312 (ancho completo) en todas las filas: no usar.

Pestana y servidor cerrados al terminar.

---

## 10. Notas para la spec de GEMINIS (hechos, sin decidir)

1. **`twinOffsets` es el unico "segundo cuerpo"** del juego, y solo mueve el origen de los disparos. No hay segundo sprite ni segunda posicion.
2. **El punto debil ya funciona** pero de forma generica: `partBroken -> [1]`. Cambiar su alcance exige ramas nuevas.
3. **`fireAimed` es el corazon de GEMINIS**: es el unico ataque que usa `twinOffsets` y ademas tiene la alternancia de fase 2 (`932-935`).
4. **`fanStep` es compartido**; `stepKey` no existe. Si la spec pide dos abanicos independientes, hay que crear el contador.
5. **`spec.mirror` no es GEMINIS**: es MODO ESPEJO de KRAKEN. No mezclarlo en la spec.
6. **`valve` es el enemigo tema del tramo** y se estrena en `nodeIndex 5`; el boost seria el paralelo de `lens` en el 7.
7. **El comentario de `split` dice "sin apartarse de su mitad"** pero el codigo recorre toda la amplitud. Si la spec quiere media camara, hay que cambiar la formula.

---

## 11. Verificacion de esta lectura

Comandos de solo lectura ejecutados:

```powershell
git status --short
git diff --stat -- js/config.js js/bosses.js js/entities.js
git log -5 --oneline
Select-String -Path js\*.js -Pattern "stepKey|fanStep"
Select-String -Path js\*.js -Pattern "twinOffsets|def\.twin|twin:"
Select-String -Path js\*.js -Pattern "spec\.mirror|mirror"
Select-String -Path js\bosses.js -Pattern "'split'"
Select-String -Path js\bosses.js,js\entities.js,js\director.js -Pattern "def\.id === 6|id === 6\b|=== 6\)"
Select-String -Path js\entities.js -Pattern "node === 5|node === 6|node === 7"
```

No se modifico ningun archivo. Sin `git add`, sin `git commit`, sin build de `dist/`.

---

## 12. Implementacion (2026-12-04)

Se implemento la spec v2 de GEMINIS en el arbol de trabajo. Sin commit ni build.

### 12.1 Cambios aplicados

```text
bosses.js:924   targetX con (spec.mirror || (spec.crossfire && side < 0))
bosses.js:1791  firma id 6 con crossfire: true
bosses.js:45    effect de GEMELO IZQUIERDO: "...y se acaba el fuego cruzado."
bosses.js:2019  solo el comentario de split
config.js:1347  aimed de Fase 1 con crossfire: true
config.js:1352  aimed de Fase 2 con crossfire: true
entities.js:961 weaver x2 en node === 5
```

### 12.2 Prueba de runtime del fuego cruzado

GEMINIS, `W = 1000`, `boss.x = 500`, `player.x = 200`, fase 1, `aimed` con `count: 2`, `spread: 0.10`, `speed: 258`.

| Caso | Balas | x | vx |
|---|---:|---|---|
| `crossfire` sano | 4 | 460, 460, 540, 540 | **+184, +151**, **-151, -184** |
| control sano (sin crossfire) | 4 | 460, 460, 540, 540 | -117, -151, -151, -184 |
| `crossfire` con `partBroken` | 2 | 540, 540 | -151, -184 |
| control con `partBroken` | 2 | 540, 540 | -151, -184 |

Lectura: con el cruce, el origen izquierdo (x 460) dispara hacia la derecha (`vx > 0`, hacia 0.8 W) y el derecho (x 540) hacia la izquierda (`vx < 0`, hacia 0.2 W). Roto el gemelo, quedan 2 balas del origen derecho con `vx < 0`. El control sin `crossfire` se comporta igual que antes (todo `vx < 0`).

### 12.3 `fireFan` es estatico (deuda confirmada)

Dos llamadas seguidas con los mismos parametros (`count: 11`, `gap: 2`, `shift: 2`), midiendo las `x`:

```text
GEMINIS  a = [212,308,404,500,596,692,788]
         b = [212,308,404,500,596,692,788]   identicas: true   fanStep 0 -> 4
FORJA    a = [212,308,404,500,596,692,788]
         b = [212,308,404,500,596,692,788]   identicas: true   fanStep 0 -> 4
```

`fanStep` avanza pero no cambia ni una x: el conjunto de `slot` que sobrevive al filtro es siempre el mismo bloque contiguo. Deuda anotada, no corregida.

### 12.4 Calibracion posterior

`NK.calibrar({ segundos: 5, jefes: [6] })`, `dpsPiloto` 164, `vida` 3990:

| fase | ataque | pico | cobertura % | denso s | balas |
|---|---|---:|---:|---:|---:|
| 1 | aimed | 3 | 1 | 3,2 | 1839 |
| 2 | ring | 2 | 4 | 0,5 | 4827 |
| 3 | beam_calibration | 0 | 0 | 0,0 | 0 |
| 4 | aimed | 3 | 1 | 3,5 | 1781 |
| 5 | spiral | 3 | 1 | 0,2 | 1522 |
| 6 | beam_calibration | 0 | 0 | 0,0 | 0 |

| Metrica | Baseline | Despues | Objetivo | Estado |
|---|---|---|---|---|
| ttK | 24,3 s | **24,3 s** | 22-27 s | cumple |
| denso Fase 1 | 3,4 s | **3,7 s** | 3,0-4,5 | cumple |
| denso Fase 2 | 3,8 s | **3,7 s** | 3,5-5,0 | cumple |
| denso aimed F1 | 3,1 s | **3,2 s** | no bajar de ~2,5 | cumple |
| denso aimed F2 | 3,5 s | **3,5 s** | no bajar de ~2,5 | cumple |

`aimed` no pierde presion medible: la calibracion deja al piloto en el centro, donde el cruce suma en vez de restar. La validacion real (centro vs costados) queda para jugar.

