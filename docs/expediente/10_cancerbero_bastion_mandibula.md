# Handoff: CANCERBERO, BASTION y MANDIBULA

**Proyecto:** Eco - Protocolo Kraken
**Repo:** `C:\dev\Kraken`
**Rama:** `feature/colmena-redesign`
**HEAD:** `acd54404838df47bfbc5b302b3a928c7ca6eebfe`
**Arbol de trabajo:** HEAD + cambios sin commitear (incluye la extension de FORJA y CRISOL)
**Fecha:** 2026-12-03
**Uso:** respuesta literal a la consulta sobre CANCERBERO (Nodo 8), las ramas de movimiento `hunt`/`intercept`, el guardian BASTION y el punto debil MANDIBULA.

> Los numeros de linea corresponden al arbol de trabajo actual, no a `HEAD`.
> El arbol ya incluye los cambios de FORJA (armor, fan, missiles, CRISOL), por eso CANCERBERO empieza en `1384` y no en `1376`.
> El codigo citado se copio literalmente del arbol actual. No se modifico ningun archivo para producir este documento.

---

## 0. Resumen ejecutivo

| Punto | Resultado |
|---|---|
| CANCERBERO (`id: 8`) | `js/config.js:1384-1409`; dos fases; `move.pattern: 'intercept'`; sin `armor` |
| `hunt` vs `intercept` | Comparten la misma rama en `js/bosses.js:2045-2049`; solo cambian `lead` y `follow` |
| BASTION | `js/config.js:1183-1187`; variantes `left`/`right`/`center` traducidas a `tellX` en `js/entities.js:1184` |
| `=== 8` con jefe | `js/bosses.js:1014` y `js/bosses.js:1799`; en `js/entities.js`: NO ENCONTRADO |
| MANDIBULA | Un solo efecto de gameplay, `js/bosses.js:1014-1016`; hoy es un no-op numerico por `homingCount: 0.8` |

Hallazgo principal: **MANDIBULA esta implementada pero no reduce ningun misil** con los valores actuales de CANCERBERO. El detalle esta en la seccion 5.

---

## 1. CANCERBERO (`id: 8`) completo

`js/config.js:1384-1409`

```js
1384:    {
1385:      id: 8, name: 'CANCERBERO', sigil: 'VIII', shape: 'hound', size: 1.0,
1386:      title: 'El perro que caza senales',
1387:      lore: 'CANCERBERO no defiende un anillo: caza lo que intenta escapar. Sus misiles recuerdan el olor de un motor humano. No dispara para matar; dispara para que no puedas esconderte.',
1388:      memory: 'La senal intenta escapar. Interceptar antes de que alcance la superficie.',
1389:      intro: 'CANCERBERO ha detectado tu firma termica.',
1390:      hp: 3800, phases: 2, module: 'homing',
1391:      palette: { hull: '#e8e2d2', hull2: '#c66c68', hull3: '#382a3a', dark: '#111728', wing: '#302733', accent: '#d19a62', core: '#d19a62', core2: '#a84e58' },
1392:      move: { pattern: 'intercept', reach: 1, speed: 0.85, vertical: 12, depth: 'avance', depthAmount: 0.24, depthSpeed: 0.4 },
1393:      attacks: [
1394:        [
1395:          { type: 'homing', delay: 1.4, interval: 3.8, count: 4, speed: 190, homing: 3.2, tone: 3 },
1396:          { type: 'missiles', delay: 2.8, interval: 6.5, count: 3, speed: 240, spread: 0.24 },
1397:          { type: 'aimed', delay: 1.2, interval: 1.7, count: 3, spread: 0.14, speed: 258, tone: 1 },
1398:          { type: 'scent_mark', delay: 4.0, interval: 10.0 },
1399:          { type: 'signal', delay: 5.4, interval: 10.5, marks: 4, warn: 1.1, effect: 'missiles', radius: 46, banner: 'CANCERBERO - UN RASTRO TIENE OLOR' },
1400:        ],
1401:        [
1402:          { type: 'minions', delay: 1.8, interval: 4.0, count: 2, kinds: ['kamikaze', 'mimic', 'lens'] },
1403:          { type: 'missiles', delay: 2.6, interval: 6.0, count: 3, speed: 250, spread: 0.24 },
1404:          { type: 'ring', delay: 1.6, interval: 2.8, count: 16, speed: 212, tone: 2 },
1405:          { type: 'scent_mark', delay: 3.5, interval: 9.0 },
1406:          { type: 'signal', delay: 4.8, interval: 9.5, marks: 5, warn: 1.1, effect: 'missiles', radius: 44, banner: 'CANCERBERO - UN RASTRO TIENE OLOR' },
1407:        ],
1408:      ],
1409:    },
```

Datos verificables:

- `phases: 2` y exactamente dos subarrays de `attacks`.
- No declara `armor`.
- `module: 'homing'`.
- `move.pattern: 'intercept'`, `depth: 'avance'`.
- Ataques de fase 1: `homing`, `missiles`, `aimed`, `scent_mark`, `signal`.
- Ataques de fase 2: `minions`, `missiles`, `ring`, `scent_mark`, `signal`.

---

## 2. Ramas de movimiento `hunt` e `intercept`

**Comparten exactamente la misma rama.** `js/bosses.js:2045-2049`

```js
2045:    } else if (pattern === 'hunt' || pattern === 'intercept') {
2046:      // El carronero y el cancerbero persiguen al piloto por toda la camara.
2047:      const lead = pattern === 'intercept' ? .45 : .2;
2048:      targetX = U.clamp(state.player.x + state.player.vx * lead, left, right);
2049:      follow = pattern === 'hunt' ? 2.6 : 4.4;
2050:    } else if (pattern === 'predict') {
```

Diferencias entre ambos patrones:

| Patron | `lead` | `follow` | Lectura |
|---|---|---|---|
| `hunt` (CARRONERO) | `.2` | `2.6` | Anticipa menos y sigue mas lento |
| `intercept` (CANCERBERO) | `.45` | `4.4` | Anticipa mas y sigue mas rapido |

El desplazamiento comun se aplica en `js/bosses.js:2056`

```js
2056:    if (pattern !== 'lane' && pattern !== 'anchor') boss.x = U.lerp(boss.x, targetX, Math.min(1, dt * follow));
```

Variables que usa la rama, `js/bosses.js:1978-1994`

```js
1978:    const move = boss.def.move || {};
1979:    const pattern = move.pattern || 'sweep';
1980:    // Balanceo: los organos se desplazan un 20 % mas lento en todos los modos,
1981:    // para que el seguimiento del piloto y el Specter sigan siendo legibles.
1982:    const phase = boss.t * ((move.speed || 0.6) * 0.8);
1983:    // El margen es el ancho del organo: puede llegar casi al borde sin salirse.
1984:    const margin = 104 * boss.scale;
1985:    const left = margin;
1986:    const right = state.W - margin;
1987:    const span = Math.max(180, right - left);
1988:    const center = (left + right) / 2;
1989:    const reach = move.reach == null ? 1 : move.reach;
1990:    const amplitude = span * .5 * reach * (pattern === 'throb' ? 0.82 + boss.phase * 0.1 : 1);
1991:    let targetX = center + Math.sin(phase) * amplitude;
1992:    let bob = Math.sin(phase * 1.8) * (move.vertical || 9);
1993:    let depthY = 0;
1994:    let follow = 5.5;
```

Nota: CANCERBERO y CARRONERO tambien comparten `depth: 'avance'`, pero esa logica vive fuera de la rama `hunt`/`intercept` (`js/bosses.js:2058-2067`).

---

## 3. BASTION completo y sus variantes

`js/config.js:1183-1187`

```js
1183:    { key: 'bastion', name: 'BASTION', title: 'La compuerta movil', targetBoss: 8, sprite: 'tank', color: '#d19a62', hp: 800, sequence: [
1184:      { pattern: 'gate', variant: 'left', tell: 1.08, recovery: 1.4 },
1185:      { pattern: 'gate', variant: 'right', tell: .96, recovery: 1.24 },
1186:      { pattern: 'gate', variant: 'center', tell: 1.12, recovery: 1.5 },
1187:    ], radius: 30, pattern: 'gate', lore: 'Una placa blindada que KRAKEN desplaza por la camara para contener intrusos. BASTION abre una rendija segura en cada descarga; CANCERBERO heredo de el el habito de cerrar rutas antes de perseguir.', memory: 'Una defensa tambien puede ensenar donde no quedarse.', tell: 'La marca horizontal senala la descarga; el hueco cambia de lado en cada ciclo.' },
```

### 3.1 Como se traduce `left` / `right` / `center`

El variant no se lee dentro de `fireMiniBossPattern`. Se traduce a `mini.tellX` cuando se programa el aviso, en `js/entities.js:1183-1189`

```js
1183:          if (step.pattern === 'gate') {
1184:            const laneX = { left: .18, center: .5, right: .82 }[step.variant] || .5;
1185:            mini.tellX = state.W * laneX;
1186:          } else {
1187:            mini.tellX = U.clamp(state.player.x + (state.player.vx || 0) * lead, 26, state.W - 26);
1188:          }
1189:          mini.tellY = U.clamp(state.player.y + (state.player.vy || 0) * lead, 90, state.H - 30);
```

### 3.2 Como dispara `gate`

`js/entities.js:1063-1070`

```js
1063:    } else if (pattern === 'gate') {
1064:      const count = Math.ceil((state.W - 48) / 42);
1065:      for (let i = 0; i <= count; i++) {
1066:        const x = 24 + (i / count) * (state.W - 48);
1067:        if (Math.abs(x - mini.tellX) < 52) continue;
1068:        make(x, mini.y + mini.r * .45, Math.PI / 2, speed * .92);
1069:      }
1070:    } else if (pattern === 'predict') {
```

Resumen verificable: BASTION dispara una linea horizontal de proyectiles con un hueco de 104 px (`< 52` a cada lado de `tellX`), centrado en el 18 %, 50 % o 82 % del ancho segun el variant.

---

## 4. Apariciones de `=== 8` cerca de jefe

Busqueda en `js/bosses.js` y `js/entities.js`:

```text
bosses.js:1014:    } else if (boss.partBroken && boss.def.id === 8) {
bosses.js:1799:    } else if (id === 8) {
```

### 4.1 `js/bosses.js:1014` - dentro de `fireHoming`

`js/bosses.js:1003-1017`

```js
1003:  function fireHoming(spec) {
1004:    const boss = state.boss;
1005:    const speed = bulletSpeed(spec.speed || 210);
1006:    const homingCount = NK.DANMAKU && NK.DANMAKU.homingCount ? NK.DANMAKU.homingCount : 1;
1007:    const rawCount = spec.count || 4;
1008:    // Salva REAL ya escalada: restar uno despues del redondeo garantiza que
1009:    // romper la pieza quite exactamente un misil emitido.
1010:    const baseCount = Math.max(1, Math.round(rawCount * homingCount));
1011:    let count = baseCount;
1012:    if (boss.partBroken && boss.def.id === 5) {
1013:      count = Math.max(1, baseCount - 1);
1014:    } else if (boss.partBroken && boss.def.id === 8) {
1015:      // Comportamiento previo del Nodo 8 intacto: no se modifica otro jefe.
1016:      count = Math.max(1, rawCount - 1);
1017:    }
```

### 4.2 `js/bosses.js:1799` - dentro de `fireSignature`

`js/bosses.js:1799-1802`

```js
1799:    } else if (id === 8) {
1800:      fireHoming({ count: 3, speed: 165, homing: 2.2, tone: 3 });
1801:      fireAimed({ count: 2, spread: .1, speed: 215, tone: 1 });
1802:    } else if (id === 9) {
```

### 4.3 `js/entities.js`

**NO ENCONTRADO.** No hay ninguna comparacion `=== 8` ni `def.id === 8` en `js/entities.js`.

---

## 5. MANDIBULA: definicion, efecto y hallazgo

### 5.1 Definicion

`js/bosses.js:47`

```js
47:    8: { x: 0, y: .34, radius: .18, name: 'MANDIBULA', desc: 'La mandibula se abre antes del lanzamiento de misiles.', effect: 'La descarga de persecucion pierde un misil.', breakHits: 5 },
```

### 5.2 Unico efecto de gameplay ligado a `id === 8`

Es exactamente el documentado: `js/bosses.js:1012-1017` (mostrado arriba).

Busqueda de `partBroken` en `js/bosses.js` y `js/entities.js`: las demas ramas son para ids 4, 5, 7, 9 y 10. Para el 8 solo existe `1014`.

**Mas alla de lo documentado: NO ENCONTRADO.** No hay reduccion de `missiles`, ni cambio de movimiento `intercept`, ni cambio de la firma `fireSignature`, condicionados a MANDIBULA rota.

### 5.3 Hallazgo: el efecto hoy no cambia nada

El comentario de `1008-1009` dice que restar despues del redondeo "garantiza que romper la pieza quite exactamente un misil emitido". Pero la rama del Nodo 8 resta `rawCount - 1`, es decir, **antes** de aplicar `homingCount`. Y `homingCount` vale `0.8` en `js/config.js:502`

```js
502:    homingCount: 0.8, // y sale con menos armas: la presion se sostiene menos
```

Con los valores reales de CANCERBERO:

- `homing` de fase 1, `count: 4` (`js/config.js:1395`):
  - Sano: `baseCount = round(4 * 0.8) = 3`.
  - Con MANDIBULA rota: `max(1, 4 - 1) = 3`.
  - **3 antes, 3 despues.**
- Firma `fireHoming({ count: 3 ... })` (`js/bosses.js:1800`):
  - Sano: `baseCount = round(3 * 0.8) = 2`.
  - Con MANDIBULA rota: `max(1, 3 - 1) = 2`.
  - **2 antes, 2 despues.**

Conclusion verificable: MANDIBULA esta implementada, pero con `homingCount: 0.8` y los `count` actuales (3 y 4) **no reduce ningun misil**. La rama del Nodo 8 es un no-op numerico hoy.

Si `homingCount` fuese `1`, la rama si restaria un proyectil (4 -> 3 y 3 -> 2). No se propone cambiarlo aqui; solo se deja constancia de la aritmetica.

### 5.4 Efecto colateral visible: banner de otra nave

CANCERBERO usa `scent_mark` en ambas fases (`js/config.js:1398,1405`), pero `fireScentMark` muestra siempre el banner de CARRONERO, `js/bosses.js:1570`

```js
1570:    if (NK.ui) NK.ui.showBanner('CARRONERO - MARCA DE OLOR');
```

No depende de `boss.def.id`. Es el mismo tipo de bug B-11 ya detectado con `slag`/`scent_mark`: el texto visible no corresponde al jefe que dispara.

---

## 6. Implicaciones para diseno (sin proponer cambios)

1. CANCERBERO es el unico jefe que usa `move.pattern: 'intercept'`; cualquier ajuste a esa rama afecta solo a el.
2. `hunt` e `intercept` no se pueden ajustar por separado sin dividir la rama o anadir condicionales por `boss.def.id`.
3. BASTION es el unico consumidor real de `gate` con variants; CRISOL (Nodo 7, agregado en el arbol actual) reutiliza el mismo patron.
4. MANDIBULA no cumple hoy su promesa mecanica. Si se quiere que "pierda un misil" de verdad, hay que decidir entre:
   - restar sobre `baseCount` (como el id 5), o
   - subir `homingCount` a 1, o
   - cambiar la condicion para que reste tras el redondeo.
5. `scent_mark` en CANCERBERO muestra el banner de CARRONERO. Es deuda de copy, no de mecanica.

---

## 7. Verificacion usada para este documento

Comandos de solo lectura ejecutados sobre el arbol actual:

```powershell
Select-String -Path js\config.js -Pattern "id: 8, name: 'CANCERBERO'"
Select-String -Path js\bosses.js -Pattern "pattern === 'hunt'|pattern === 'intercept'"
Select-String -Path js\bosses.js,js\entities.js -Pattern "def\.id\s*===\s*8|===\s*8\b"
Select-String -Path js\bosses.js,js\entities.js -Pattern "MANDIBULA|partBroken"
Select-String -Path js\config.js -Pattern "homingCount"
```

Resultados clave:

```text
bosses.js:2045:    } else if (pattern === 'hunt' || pattern === 'intercept') {
bosses.js:1014:    } else if (boss.partBroken && boss.def.id === 8) {
bosses.js:1799:    } else if (id === 8) {
config.js:502:    homingCount: 0.8,
```

No se ejecuto `check-all` para este documento porque la tarea fue de lectura y no hubo cambios de codigo.

---

## 8. Que pasarle a la otra IA

Documentos recomendados:

| Archivo | Para que |
|---|---|
| `docs/expediente/10_cancerbero_bastion_mandibula.md` | Este documento: CANCERBERO, `hunt`/`intercept`, BASTION, `=== 8`, MANDIBULA |
| `docs/expediente/09_brief_ataques_jefes.md` | Contexto general del dispatcher, catalogo de primitivas y trampas |
| `docs/expediente/04_jefes.md` | Catalogo de los 10 Nodos |
| `docs/expediente/03_hallazgos_B01_B28.md` | Deudas y claves de config sin lector |
| `docs/CALIBRACION_DANMAKU.md` | Regla de ocupacion y legibilidad |

No pasar:

- `docs/ESPIRAL_IMPLEMENTATION_REPORT.md`, `ESPIRAL_COSTURA_IMPLEMENTATION_REPORT.md`, `ESPIRAL_CORREDOR_12_5.md`: describen simbolos que no existen en `js/`.
- Los HTML de `dist/`: son generados y pesados.
- `js/*.js` como archivo suelto: este documento ya lleva los cortes literales.
