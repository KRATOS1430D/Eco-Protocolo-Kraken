# FASE 11.1 - INFORME DE IMPLEMENTACION DE TALADRO (NODO 3)

Rama: `feature/colmena-redesign`. Fecha: 2026-11-25. Sin commits ni push.
Solo M1 (Cicatriz Termica) y M2 (Escoria Fracturable). No se implemento M3.
COLMENA, VIGIA, economia, cinco atlas, `drawUniversalAtlasCell`, visualizador y
manifiesto de 56 celdas se conservan.

---

## 1. CAMBIOS REALES Y ARCHIVOS MODIFICADOS

| Archivo | Funcion / zona | Cambio |
|---|---|---|
| `js/config.js` | TALADRO (`id:3`) | `move` con `anchorLeft:0.28`, `anchorRight:0.72`, `hold:2.6`; fase 1: `beam.scarDuration=2.4`, `slag` 6 rocas/HP3/6 s/4 esquirlas/170; fase 2: `beam.scarDuration=2.4`, `slag` 8/HP4/5 s/6 esquirlas/190. HP 1900 y 2 fases sin tocar. |
| `js/bosses.js` | `fireBeam` | Una sola formula de anchura `max(width/2, abs(sweep)*active/2)` para aviso, colision, cicatriz y `hazardClaimStrip`. Cap en pantallas estrechas reduciendo `width` y `sweep` (no dibujando una cicatriz mas estrecha). `hazardAllowsStrip` + `hazardAllowsStripAt`; `beam.scarSpawned` y `stripRef`. Si no hay salida para el jugador, el haz se dispara SIN cicatriz. |
| `js/bosses.js` | `fireSlag` | Rocas con `uid`, `hp`, `maxHp`, `timer`, `shards`, `shardSpeed`, `expireShards`, `expireSpeed`, `shardLife`, `phase`, `damaged`, `destroyed`, `expiring`, `shatterTimer`. Se omiten rocas a <90 px del jugador. |
| `js/bosses.js` | `replaySpecFor` | Caso explicit `'cicatriz'` -> beam con `scarDuration:2.4`, nunca cae en `default` (ring). |
| `js/bosses.js` | movimiento `lane` | Anclas opcionales `anchorLeft/anchorRight` solo si se declaran; otros jefes conservan bordes. |
| `js/bosses.js` | `spawnBoss`, `advancePhase`, `beginDeath` | `state.bossScars = []`. |
| `js/entities.js` | `hazardClaimStrip` | Devuelve la franja reservada para compartirla con la cicatriz. |
| `js/entities.js` | `hazardAllowsStripAt` | Comprobacion localizada: corredor >=110 px y jugador dentro de un hueco libre. |
| `js/entities.js` | `spawnBossBeam`, `updateBossBeams` | `scarDuration`, `scarSpawned`, `stripRef`; cicatriz unica al terminar la descarga; un solo `state.time` para dano/expiracion/reserva; un evento de dano por cicatriz; se libera la reserva si no se crea la cicatriz. |
| `js/entities.js` | `updateBullets`, `explodeBlast` | Colision con rocas ANTES del jefe; dano normalizado 1; `pierce`, `hitTargets`, `siege`, drones y `blast` de NOVA; `blastRocks` evita doble golpe en la roca ya impactada. |
| `js/entities.js` | `spawnShards`, `destroyRock`, `damageRock`, `blastRocks`, `updateBossRocks` | HP, temporizador, estado critico, destruccion con 0.2 s de sprite roto, esquirlas con gracia 0.18 s, cap 24, abanico ascendente al destruir y descendente al expirar, sin recursion. |
| `js/entities.js` | `updateEnemyBullets`, `hazardReset` | Vida y gracia de esquirlas; limpieza de `bossScars`. |
| `js/interface.js` | render | Cicatrices con `drawUniversalAtlasCell` (`terrain-hazards` 0..3,0) en mosaico 64x64 antes de las balas; rocas con `hazards-destructible` segun HP; esquirlas con `bullets-fx` fila 1 alineadas a su velocidad. |
| `js/director.js` | `clearRecitalHazards`, reinicio, rescate | `state.bossScars = []`. |
| `tools/qa-taladro.js` | nuevo | 19 verificaciones sobre funciones reales + medicion de tiempo de roca. |
| `tools/check-all.js` | lista QA | `qa-taladro` añadido a la bateria. |

No se modifico `js/assets.js`, `SPRITE_FILES`, los cinco atlas, ni el roster.

### Codigo de la correccion geometrica

Antes: aviso/render usaban `width/2` y la reserva usaba `max(width/2, |sweep|*active/2)`.
Ahora `fireBeam` calcula `half` una sola vez y, si excede el toque de pantalla,
escala `width` y `sweep` por el mismo factor `k`. Por tanto el rectangulo
dibujado por el haz, la franja reservada, la cicatriz y la colision son
exactamente la misma region.

---

## 2. M1 Y M2 IMPLEMENTADAS

- **M1**: `state.bossScars` con `{x, halfWidth, born, until, hit, stripRef}`.
  Duracion 2.4 s, maximo 2. `scarSpawned` evita duplicados. Un solo impacto por
  cicatriz via `damagePlayer('cicatriz', ...)`. Se usa `type:'beam'` con
  `scarDuration`, sin tipo nuevo.
- **M2**: `state.bossRocks` con rocas destructibles y esquirlas en
  `state.enemyBullets` con `tag:'esquirla'`. Se usa `type:'slag'` ampliado, sin
  tipo nuevo. Sin `shardBursts` (no era necesario). Sin recursion.

**Sin salida = sin cicatriz**: si `hazardAllowsStripAt` detecta que el jugador
no tiene un hueco libre >=110 px, el haz se dispara igual pero con
`scarDuration=0`; aviso y dano siguen siendo solo el haz, por lo que no hay
discrepancia. Si se alcanza el tope de dos cicatrices, se libera la reserva
larga de la tercera franja para no cerrar un carril sin peligro.

---

## 3. CORREDOR SEGURO Y PANTALLAS ESTRECHAS

Tope: `maxHalf = max(32, (W - 110 - 48)/4)` (48 px = 2.5 anchos de TITAN).
Dos franjas ocupan `4*maxHalf`, asi que el corredor minimo es `110+48 = 158 px`.

| Escenario | half deseado | half aplicado | Corredor con 2 franjas |
|---|---:|---:|---:|
| Fase 1, W=1280 (sweep 210, active 0.55) | 57.75 | 57.75 | 1049.0 px |
| Fase 2, W=1280 (sweep -240, active 0.6) | 72.00 | 72.00 | 992.0 px |
| Fase 2, W=390 | 72.00 | 58.00 (width/sweep escalados x0.806) | 158.0 px |

En W=390 un segundo intento con franjas anchas es rechazado por
`hazardAllowsStrip` porque dejaria 102 px (<110). QA verifica ambos anchos.

---

## 4. EQUILIBRIO: SEIS NAVES, TTK Y TIEMPO DE ROCA

DPS y TTK sobre 1900 HP con cadencia real del motor (`interval*0.88/(1.2*0.90)`):

| Nave | Daño | Cadencia | DPS | TTK base | TTK punto débil | TTK fase 2 (haz 2.61 s) |
|---|---:|---:|---:|---:|---:|---:|
| VEGA | 10 | 0.15 | 66.7 | 28.5 s | 16.3 s | 16.3 s |
| TITAN | 20 | 0.23 | 87.0 | 21.8 s | 12.5 s | 12.5 s |
| ESPECTRO | 10 | 0.12 | 83.3 | 22.8 s | 13.0 s | 13.0 s |
| AURORA | 11 | 0.15 | 73.3 | 25.9 s | 14.8 s | 14.8 s |
| QUASAR | 30 | 0.27 | 111.1 | 17.1 s | 9.8 s | 6.5 s (FOCO) |
| NOVA | 10 | 0.14 | 71.4 | 26.6 s | 15.2 s | 15.2 s |

Tiempo real medido con `updatePlayer + updateBullets` para romper una roca de
HP3 (salida real de `qa-taladro.js`; incluye el vuelo de la bala):

```
  vega     -> 0.88 s (cadencia 0.15 s, balas=10, roca=40,-20, hp=0)
  titan    -> 0.95 s (cadencia 0.23 s, balas=7, roca=40,-20, hp=0)
  specter  -> 0.85 s (cadencia 0.12 s, balas=12, roca=40,-20, hp=0)
  aurora   -> 0.88 s (cadencia 0.15 s, balas=10, roca=40,-20, hp=0)
  quasar   -> 1.00 s (cadencia 0.27 s, balas=6, roca=40,-20, hp=0)
  nova     -> 0.87 s (cadencia 0.14 s, balas=10, roca=40,-20, hp=0)
```

El dano a roca se normalizo a 1 por impacto. El tiempo esta dominado por el
recorrido de la bala (~0.68 s), no por la cadencia: TITAN y QUASAR no parecen
penalizados de forma appreciable en esta medicion. Si la prueba manual los
siente lentos, la alternativa documentada es HP 5/6 con dano `ceil(damage/10)`.

---

## 5. OBJETOS SIMULTANEOS Y RENDIMIENTO

- Cicatrices: maximo 2; mosaico de `ceil(2*half/64) * ceil(H/64)` teselas por
  cicatriz (tipicamente 2x12 = 24; total ~48 `drawImage` por frame).
- Rocas: 6 en fase 1, 8 en fase 2 (menos si se omiten cerca del jugador).
- Esquirlas: maximo 24; si no hay capacidad se mantiene el `burst` visual.
- No se crean `Image` por celda, no hay `shadowBlur`, `imageSmoothingEnabled=false`.
- Presupuesto tipico: <80 sprites/frame adicionales.

---

## 6. PRUEBAS EJECUTADAS (comandos, exit y resultado)

```
node --check js/config.js            exit=0
node --check js/bosses.js            exit=0
node --check js/entities.js          exit=0
node --check js/interface.js         exit=0
node --check js/director.js          exit=0
node --check tools/qa-taladro.js     exit=0
node --check tools/check-all.js      exit=0
node tools/qa-taladro.js             exit=0 | RESULTADO: 19/19
node tools/qa-sprite-atlases.js      exit=0 | RESULTADO: 11/11
node tools/qa-colmena.js             exit=0 | 6 pruebas superadas
node tools/qa-vigia.js               exit=0 | 5 pruebas superadas
node tools/qa-boss-economy.js        exit=0 | 28 verificaciones superadas
node tools/check-all.js              exit=0 | Total: 4/4 passed
node scratch/build-standalone-temp.js exit=0 | check-all PASS; 121 sprites
```

Las 19 verificaciones de `qa-taladro` incluyen: configuracion, ejecucion real
de M1, unicidad de nacimiento, sincronizacion franja/dano/expiracion, corredor
a 1280 y 390, rechazo de tercera cicatriz, dano unico, destruccion por impactos,
perforantes, drones/NOVA, expiracion, cap 24, no recursion, sprite destruido,
limpieza, replay/recitados, 12 sprites, seis naves y regresiones basicas.

---

## 7. RESULTADO EN NAVEGADOR

Compilacion temporal servida por HTTP local y cargada en Playwright:

- `NK.BUILD.id = acd5440+dirty`, M1 y M2 ejecutadas desde consola con
  `NK.bosses.executeAttack` + avance del bucle real.
- Estado observado: `mode=playing`, `scars=1`,
  `until - born = 2.4`, `rocks=10`, `shards=19`,
  `hazardFreeCorridor=921.6 px` en 1280 px.
- 0 errores y 0 advertencias en consola.
- Captura visual: `scratch/sprite-atlas-review/taladro-combat.png`: se ven el
  mosaico de cicatriz sin estirar, las rocas con sprite y las esquirlas sobre
  el fondo, sin borrosidad. La interfaz de portada se oculto solo en la sesion
  del navegador para tomar la captura; no se modifico el juego.

---

## 8. LIMITACIONES QUE REQUIEREN PRUEBA HUMANA

1. No se jugo una campana completa: la navegacion y el combate reales con
   TALADRO siguen pendientes de prueba manual.
2. La simulacion no modela precision al point vulnerable (radio ~11.9 px),
   mejoras del Taller, sinergias ni reaccion humana.
3. La normalizacion del dano a roca puede sentirse poco satisfactoria con
   TITAN o QUASAR; hay alternativa documentada si la prueba manual lo confirma.
4. En pantallas estrechas el haz se acorta de verdad (width y sweep), por lo
   que su lectura visual cambia respecto a escritorio; conviene probarlo en
   telefono.
5. El estado critico por temporizador se muestra 0.12 s antes de fragmentar;
   puede ser demasiado breve para leerse sin practica.
6. No se inicio ESPIRAL ni se toco otro jefe.

---

## 9. COMPILACION, GIT Y ESTADO FINAL

- Compilacion temporal: `C:\dev\Kraken\scratch\qa-sprite-atlases-build.html`
  (9.695.085 bytes, 121 sprites, check-all PASS).
- Oficial `dist\Eco_Protocolo_Kraken_v3.0.0.html` NO regenerada
  (ultima escritura 2026-11-24 14:27:07).

`git diff --stat` (salida real):

```
warning: in the working copy of 'docs/SESIONES.md', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'js/config.js', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'js/director.js', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'js/entities.js', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'tools/check-all.js', LF will be replaced by CRLF the next time Git touches it
 docs/SESIONES.md   |  14 +++
 js/bosses.js       | 243 +++++++++++++++++++++++++++++++++++++++++++++++----------
 js/config.js       |  51 ++++++-----
 js/director.js     |   3 +
 js/entities.js     | 204 ++++++++++++++++++++++++++++++++++++++++++++----
 js/interface.js    |  95 ++++++++++++++++++---
 tools/check-all.js |   4 +-
 7 files changed, 521 insertions(+), 93 deletions(-)
```

Estado final de Git (rama `feature/colmena-redesign`): modificados los siete
archivos anteriores; sin seguimiento: `tools/qa-taladro.js`,
`TALADRO_IMPLEMENTATION_REPORT.md`, los informes de fases 10.x, la spec 11, los
cinco WebP y PNG de atlas, `assets/sprites/source/generated-atlases/`,
`docs/SPRITE_ATLAS_CELL_MANIFEST.md`, `scratch/` y los arneses `qa-*` previos.
Sin commits ni push.

---

# ACTUALIZACION FASE 11.2 - ALTURA Y RELEVANCIA DE LA ESCORIA

## Causa original

`fireSlag` hacia aparecer las rocas en `y=-20` con `vy` de 90-130 px/s y un
`temporizador` de 6 s (fase 1) o 5 s (fase 2). La fragmentacion ocurria por
tiempo, sin referencia de altura:

- Fase 1: `-20 + ~110*6 = ~640 px` -> **~89 % de H** (zona de la nave).
- Fase 2: `-20 + ~110*5 = ~530 px` -> **~74 % de H**.

Ademas el aviso critico duraba solo 0,12 s, casi ilegible, y las rocas no
rebotes laterales: podian salirse del cuadro.

## Cambios realizados (solo M2)

- `fireSlag`: nueva referencia por roca `fractureFrac = 0.60 + (rng-0.5)*0.03`
  (0,585-0,615 H), `fractureY = H*fractureFrac` y `warnLead=0.4`.
  Velocidad de caida aumentada: fase 1 `125-160 px/s`, fase 2 `140-180 px/s`;
  variacion lateral pequena (mas en fase 2).
- `updateBossRocks`: aviso critico cuando `y >= fractureY - warnLead*vy` (o como
  proteccion secundaria si `timer<=0`); `hp=1` y `slag_block_critical` durante
  0,4 s; despues `destroyRock('expire')`. Movimiento continuo, sin teletransporte.
  Rebote lateral en `x=30` y `x=W-30` para no salir del cuadro.
- Margen para no caer sobre el jugador reducido a `min(70, W*0.055)` para no
  perder rocas de la tanda en pantallas estrechas.
- Limpieza de `bossRocks` añadida a `spawnBoss`, `beginDeath` y `hazardReset`.
- M1, economia, naves, otros jefes y `SAVE_VERSION` intactos.

## Comparacion antes / despues (H=720)

| | Antes | Despues |
|---|---:|---:|
| Fragmentacion fase 1 | ~640 px (89 % H) | **~435 px (60,4 % H)** |
| Fragmentacion fase 2 | ~530 px (74 % H) | **~431 px (59,8 % H)** |
| Aviso critico | 0,12 s | **0,40 s** (`slag_block_critical`) |
| Tiempo hasta fragmentar | 6,0 / 5,0 s | **3,60 / 3,17 s** |
| Rebote lateral | no | si (30 .. W-30) |

Salida real de `qa-taladro.js`:

```
FRAGMENTACION NATURAL (sin disparos, 1280x720):
  fase 1 -> 60.4 % de H en promedio, 3.60 s, 6 rocas
  fase 2 -> 59.8 % de H en promedio, 3.17 s, 8 rocas
RESULTADO: 29/29
```

Tiempos de interaccion: las rocas entran en pantalla en ~0,15 s, llegan a la
zona central (~0,35H) en ~2,0 s (fase 1) / ~1,7 s (fase 2), el aviso critico
empieza ~0,4 s antes de la fragmentacion. El jugador tiene unos 3 s para
dispararlas. Tiempo real de destruccion voluntaria sin mejoras: 0,85-1,00 s
según nave (dominado por el vuelo de la bala).

## Pruebas de la FASE 11.2

`tools/qa-taladro.js` pasa de 19 a **29 verificaciones**. Las diez nuevas
comprueban con funciones reales del motor: aparicion superior y grupos,
trayectoria continua sin teletransporte, aviso critico de 0,4 s con celda
`slag_block_critical`, fragmentacion natural entre 58 % y 62 % de H,
destruccion voluntaria en la posicion actual, ninguna roca en la zona de la
nave, ambas fases, 1280x720 y 390 px de ancho, las seis naves y tope de 24
esquirlas con limpieza.

```
node --check js/bosses.js / js/entities.js / tools/qa-taladro.js -> exit 0
node tools/qa-taladro.js        exit=0 | RESULTADO: 29/29 (11 ejecuciones consecutivas)
node tools/qa-sprite-atlases.js exit=0 | RESULTADO: 11/11
node tools/qa-colmena.js        exit=0 | 6 pruebas superadas
node tools/qa-vigia.js          exit=0 | 5 pruebas superadas
node tools/qa-boss-economy.js   exit=0 | 28 verificaciones superadas
node tools/check-all.js         exit=0 | Total: 4/4 passed
node scratch/build-standalone-temp.js exit=0 | 121 sprites, oficial intacta
```

Captura de la nueva batalla:
`scratch/sprite-atlas-review/taladro-altura-central.png` (rocas en la zona
central, dos en estado critico, ninguna cerca de la nave; 0 errores de consola).

Compilacion temporal regenerada: `scratch/qa-sprite-atlases-build.html`
(9.696.466 bytes). Oficial sin regenerar.

`git diff --stat` actualizado (salida real):

```
warning: in the working copy of 'docs/SESIONES.md', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'js/config.js', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'js/director.js', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'js/entities.js', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'tools/check-all.js', LF will be replaced by CRLF the next time Git touches it
 docs/SESIONES.md   |  21 +++++
 js/bosses.js       | 262 ++++++++++++++++++++++++++++++++++++++++++++----------
 js/config.js       |  51 ++++++-----
 js/director.js     |   3 +
 js/entities.js     | 213 +++++++++++++++++++++++++++++++++++++++----
 js/interface.js    |  95 ++++++++++++++++++---
 tools/check-all.js |   4 +-
 7 files changed, 554 insertions(+), 95 deletions(-)
```

**DETENCION:** se espera una nueva prueba manual del usuario. No se continua con
ESPIRAL ni con ningun otro jefe.
