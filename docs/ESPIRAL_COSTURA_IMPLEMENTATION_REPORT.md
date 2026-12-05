# FASE 12.3 - INFORME DE IMPLEMENTACION DE ESPIRAL: M4 COSTURA VIVA

Fecha: 2026-11-26. Rama: `feature/colmena-redesign`. Sin commits ni push.
No se implemento M3, M10 ni ninguna otra mecanica adicional. M11 `moving_corridor`
fue retirada por completo de ESPIRAL. No se generaron sprites ni se modificaron
atlas, economia, naves, otros jefes, vida base ni multiplicadores de dificultad.

---

## 1. MECANICA M4 IMPLEMENTADA

ESPIRAL emite **dos cortinas de proyectiles** a cada lado de una **costura
angular real**. El hueco no es una franja decorativa: sus bordes son los angulos
de emision de las cortinas, y la misma geometria se usa para dibujar, colisionar
y abrir la ventana del `EJE CENTRAL`.

Fuente unica de estado: `boss.spiralSeam` (`js/bosses.js:33-178`), con una
costura real y, en fase 2, un señuelo. Se expone
`NK.bosses.seamGeometry(which)` y `NK.bosses.updateSeam(dt)`
(`js/bosses.js:~2480`).

`seamGeometry` (`js/bosses.js:67-99`) calcula:

- `d = player.y - boss.y - 8*scale` (profundidad real de emision).
- `spread` limitado por `atan2(55, d)` para garantizar 110 px utiles.
- `left`/`right` en X, `leftAngle`/`rightAngle` derivados de esos bordes ya
  limitados, `align` contra el eje del jefe y `weakOpen`.

La emision (`emitSeamCurtains`, `js/bosses.js:~170`) sale exactamente en
`leftAngle - k*step` y `rightAngle + k*step`, con `vx=sin(a)*speed`,
`vy=cos(a)*speed`. Por tanto **no hay filtro posterior de proyectiles**: el
hueco existe porque no se emite dentro de el. Se elimino
`corridorWouldContain`, `addSpiralBullet` y el filtro del ataque `aimed`.

## 2. PARAMETROS POR FASE

| Parametro | Fase 1 | Fase 2 |
|---|---:|---:|
| Costuras | 1 real | 1 real + 1 señuelo |
| Velocidad de deriva del eje | 0,30 rad/s | 0,30 rad/s |
| Velocidad de cierre/apertura | 0,52 rad/s | 0,52 rad/s |
| `spread` inicial | 0,24 rad | 0,20 rad |
| `spread` min / max | 0,095 / 0,34 | 0,095 / 0,30 |
| Brazos por costura | 2 (4 balas por salva) | 1 real + 1 señuelo (4 balas por salva) |
| `rate` / `speed` | 0,50 / 195 | 0,42 / 210 |
| Ancho util minimo | 110 px | 110 px |
| Aviso de inversion/estrechamiento | 0,80 s | 0,80 s |
| Vida del señuelo | - | 4,4 s (aviso de colapso en el ultimo 0,8 s) |

Las dos cortinas giran en sentidos opuestos: con `centerSpeed=0,30` y
`spreadSpeed=0,52`, el borde izquierdo deriva ~+0,82 rad/s y el derecho
~-0,22 rad/s mientras la costura se cierra; al abrirse se intercambian.
QA verifica los signos opuestos (`qa-espiral` prueba 3).

## 3. ATAQUES CONSERVADOS, SUSTITUIDOS Y RETIRADOS

- **Conservados**: `spiral` continuo (ahora emite las cortinas de la costura),
  `reverse_spiral` (invierte la deriva del eje tras 0,8 s de aviso),
  `curva_cerrada` (estrecha la costura tras 0,8 s de aviso, sin bajar de 110 px).
- **Ajustados**: `aimed` ya no filtra proyectiles; el valor `arms` de fase 2
  bajo de 2 a 1 para no aumentar la densidad al aparecer el señuelo.
- **Retirados**: la franja pasiva M11, `spiralCorridor()`,
  `corridorWouldContain()`, `initCorridor/updateCorridor`, las flechas
  desconectadas y el caso de replay `'corredor'`.
- **No anadidos**: M3, M10, ring, minions ni haces.

`BOSS_MIN_TELL` registra `spiral_shear: 0.80` (`js/bosses.js:30`).

## 4. VENTANAS DEL NUCLEO

`EJE CENTRAL` se mantiene con `radius .19`, `breakHits:4` y la reduccion de un
brazo al romperse (`js/bosses.js:~275`). `hitTest` (`js/bosses.js:~1030`)
solo concede `weakHit` cuando simultaneamente:

1. la costura real esta alineada con el eje (`|center - boss.x| < 34`),
2. `weakOpen` esta activo (0,7 s tras la alineacion),
3. el jugador esta dentro de la costura real (`|player.x - center| <= halfWidth`).

El dano normal al casco sigue posible; se bloquea el bonus x1,75 y la
contabilizacion de rotura de pieza fuera de la ventana. No se introdujo M3.

## 5. COSTURA REAL vs SEÑUELO

| | Real | Señuelo |
|---|---|---|
| Abre el nucleo | Si, al alinearse | Nunca (`weakOpen` se calcula solo para `which==='real'`) |
| Visual | Mint `#78d8c2`, reticle `target_reticle_warn/lock` | Indigo `#78869a`, `habit_lock_warn` |
| Brazos | `arms` del spec | `arms-1` |
| Ciclo de vida | Toda la pelea | 4,4 s, aviso de colapso 0,8 s y desaparicion |
| Emision tras colapso | Si | No |

El señuelo no es una trampa inevitable: se anuncia con aviso y deja de emitir.

## 6. SPRITES UTILIZADOS (celdas verificadas)

Fuente: `docs/SPRITE_ATLAS_CELL_MANIFEST.md`. No se generaron sprites.

| Uso | Atlas | Celda | col,row |
|---|---|---|---|
| Bordes de costura real | `fx-telegraphs` | `target_reticle_warn` / `target_reticle_lock` | 0,0 / 0,1 |
| Bordes del señuelo | `fx-telegraphs` | `habit_lock_warn` | 3,0 |
| Aviso de cierre/inversion | `fx-telegraphs` | `eruption_imminent` | 1,1 |
| Cuerpo del jefe | propios | `boss-espiral.webp`, `boss-espiral-max.webp` | - |

`drawSpiralSeam` (`js/interface.js:~745`) usa `drawUniversalAtlasCell` con
celdas de 32/48/64 px, sin estirar, y se dibuja antes de las balas enemigas.

## 7. REPLAY Y LIMPIEZA

- `replaySpecFor('costura')` devuelve `spiral` con `seamReplay:true`; nunca
  cae en `default` (ring).
- Las balas de la costura llevan `tag:'costura'`, por lo que una muerte se
  registra con esa causa.
- `boss.spiralSeam = null` en `spawnBoss`, `advancePhase` (antes de recrear),
  `beginDeath`, `hazardReset`, resetRun, recitales y rescate. No quedan
  colisiones ni ventanas activas.

## 8. COMPATIBILIDAD CON LAS SEIS NAVES

TITAN (radio 19) cabe en 110 px; QUASAR no puede obtener el bonus de punto
debil con `piercing` fuera de la costura porque la condicion se evalua en
`hitTest` segun la posicion del jugador, no segun el proyectil. No se modifico
ninguna nave. QA prueba las seis estructuralmente (prueba 19).

## 9. QA EJECUTADO

```
node --check js/bosses.js            exit=0
node --check js/config.js            exit=0
node --check js/entities.js          exit=0
node --check js/interface.js         exit=0
node --check js/director.js          exit=0
node --check tools/qa-espiral.js     exit=0
node --check tools/check-all.js      exit=0
node tools/qa-espiral.js             exit=0 | RESULTADO: 20/20
node tools/qa-sprite-atlases.js      exit=0 | RESULTADO: 11/11
node tools/qa-colmena.js             exit=0 | 6 pruebas superadas
node tools/qa-vigia.js               exit=0 | 5 pruebas superadas
node tools/qa-taladro.js             exit=0 | RESULTADO: 29/29
node tools/qa-boss-economy.js        exit=0 | 28 verificaciones superadas
node tools/check-all.js              exit=0 | Total: 4/4 passed
node scratch/build-standalone-temp.js exit=0 | 121 sprites
```

`qa-espiral.js` tiene 20 pruebas: inicializacion, dos brazos, giros opuestos,
hueco real, geometria=emision=dibujo, minimo 110 px en 390/1280, movimiento
continuo, alineacion, ventana del nucleo, dano dentro/fuera, dos costuras,
real vs señuelo, señuelo que no abre el nucleo, transicion, limpieza, replay,
seis naves y ausencia de efectos en otros jefes.

**El arnes detecta fallos**: al sabotear una asercion en una copia temporal en
`scratch/`, termino con `exit=1` y `AssertionError`; la copia se borro.

## 10. VALIDACION VISUAL

Compilacion temporal: `C:\dev\Kraken\scratch\qa-sprite-atlases-build.html`
(9.705.363 bytes, 121 sprites, check-all PASS). Se abrio en el navegador
integrado con servidor local en `http://localhost:8000`, se inicio la partida y
se invoco a ESPIRAL con `nodeIndex=3`.

Capturas mostradas en la sesion (0 errores de consola):

1. **Fase 1**: dos cortinas y costura visible entre ellas.
2. **Costura alineada**: `aligned=true`, `weakOpen=true`, centro 929 px,
   ancho 154 px, nucleo iluminado.
3. **Fase 2**: `phase=2`, dos costuras (real 1093 px, señuelo 1223 px),
   ambas de 137 px.
4. **Señuelo colapsado**: `dead=true`, `warnType='collapse'`, solo queda la
   costura real.

La compilacion oficial no se regenero (`dist/Eco_Protocolo_Kraken_v3.0.0.html`
sigue con fecha 2026-11-24).

## 11. LIMITACIONES Y RIESGOS PARA PRUEBA MANUAL

1. La legibilidad y diversion **no se pueden afirmar por QA**; requieren la
   prueba manual del usuario.
2. La costura se lee por contraste entre balas; en pantallas muy claras puede
   necesitar mas contraste en los bordes.
3. En fase 2 las dos costuras pueden quedar cerca del borde de la pantalla; el
   clamp garantiza que ambas siguen siendo alcanzables.
4. La ventana de 0,7 s puede sentirse corta para TITAN o QUASAR.
5. El `aimed` sigue existiendo y podria distraer de la costura; se evaluara
   tras la prueba.
6. `COMBAT_MECHANICS_ROSTER_MAP.md` y la documentacion de mecanicas siguen
   ausentes tras buscar en todo el arbol; no se pudo confirmar la asignacion
   prevista de M4 a otros jefes. No se invento su contenido.

## 12. INSTRUCCIONES PARA LA PRUEBA MANUAL

Abre `scratch/qa-sprite-atlases-build.html`, pulsa *DESCENDER YA* y, si quieres
saltar directo al jefe, en consola:

```js
NK.state.nodeIndex = 3; NK.state.boss = null; NK.state.bossActive = false; NK.director.startBoss();
```

Observa si puedes explicar en 10-15 s que "ESPIRAL deja una costura entre sus
brazos y solo puedes herirlo desde ahi", si en fase 2 reconoces el señuelo y si
la pelea deja de sentirse como la espiral anterior mas rapida.

**DETENCION:** se espera la prueba manual. No se inicio otro jefe ni se agregaron
mecanicas.

## 13. ESTADO DE GIT

`git diff --stat` (salida real):

```
warning: in the working copy of 'docs/SESIONES.md', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'js/config.js', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'js/director.js', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'js/entities.js', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'tools/check-all.js', LF will be replaced by CRLF the next time Git touches it
 docs/SESIONES.md   |  49 ++++++
 js/bosses.js       | 504 ++++++++++++++++++++++++++++++++++++++++++++--------
 js/config.js       |  54 +++---
 js/director.js     |   6 +
 js/entities.js     | 214 ++++++++++++++++++++++++++++--
 js/interface.js    | 129 ++++++++++++--
 tools/check-all.js |   5 +-
 7 files changed, 834 insertions(+), 127 deletions(-)
```

Sin commits ni push; compilacion oficial intacta.
