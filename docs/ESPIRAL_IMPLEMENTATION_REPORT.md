# FASE 12.1 - INFORME DE IMPLEMENTACION DE ESPIRAL (M11 MOVING CORRIDOR)

Fecha: 2026-11-26. Rama: `feature/colmena-redesign`. Sin commits ni push.
No se implemento M3, M4 ni ninguna otra mecanica. No se generaron sprites.
No se toco la economia, la vida de TALADRO ni las estadisticas de las naves.

---

## 1. RESUMEN DE IMPLEMENTACION

ESPIRAL tiene ahora un **corredor seguro real y unico origen de geometria**.
`boss.corridor` alimenta el aviso, la emision de proyectiles y el dibujo mediante
`NK.bosses.spiralCorridor()`. Los proyectiles de la espiral y del `aimed` que
caerian dentro del corredor **no se emiten** (`corridorWouldContain`), por lo que
el hueco es transitable de verdad y no una inmunidad artificial.

- M11 implementada: rotacion progresiva, inversion con aviso de 0,8 s y
  estrechamiento progresivo con minimo de 110 px.
- `reverse_spiral` y `curva_cerrada` ahora actuan sobre el corredor, no sobre
  timers aislados.
- El `ring` de fase 2 fue **sustituido** por el comportamiento espacial M11; no
  se anadio densidad de proyectiles.
- El `EJE CENTRAL` se conserva sin M3, segun lo aprobado.

## 2. ARCHIVOS MODIFICADOS Y CAMBIOS REALES

| Archivo | Zona | Cambio |
|---|---|---|
| `js/bosses.js` | Constantes M11 y funciones `corridorParams`, `initCorridor`, `corridorGeometry`, `startCorridorWarning`, `updateCorridor`, `corridorWouldContain`, `addSpiralBullet` | Estado unico del corredor (angulo, direccion, velocidad, ancho, aviso, pendiente) y geometria compartida. |
| `js/bosses.js` | `addBullet` | Devuelve la bala creada para poder etiquetarla como `tag:'corredor'`. |
| `js/bosses.js` | `fireSpiral`, `emitSpiral`, `fireAimed` | Usan `addSpiralBullet` / filtran balas que caerian en el corredor. |
| `js/bosses.js` | `fireReverseSpiral`, `fireCurvaCerrada` | Inician aviso M11 de 0,8 s; endTime y direction/narrow se aplican al terminar. |
| `js/bosses.js` | `updateBoss` (canal continuo) | `boss.spiralAngle` integra `boss.corridor.speed` de forma continua; se elimino el step discreto invertido/acelerado de ESPIRAL. |
| `js/bosses.js` | `setupPhase`, `spawnBoss`, `advancePhase`, `beginDeath`, `armPastDeathPattern` | Creacion, reinicio y limpieza del corredor; la firma usa `fireReverseSpiral`. |
| `js/bosses.js` | `replaySpecFor` | Caso explicito `'corredor'` -> `spiral` con `corridorReplay:true`, nunca `ring`. |
| `js/bosses.js` | `NK.bosses` | Exporta `spiralCorridor()` y `updateCorridor(dt)` para render y QA. |
| `js/config.js` | ESPIRAL fase 2 | Se retiro `{type:'ring'}`; quedan `spiral`, `reverse_spiral` y `curva_cerrada`. |
| `js/interface.js` | `drawSpiralCorridor` | Dibuja franja y flechas/reticles con `drawUniversalAtlasCell` usando la geometria del motor, antes de las balas enemigas. Exportado como `NK.ui.drawSpiralCorridor`. |
| `js/entities.js` | `hazardReset` | Limpia `boss.corridor`. No se reutilizo `hazardClaimStrip`: registra peligro, no seguridad. |
| `js/director.js` | reset, recitales, rescate | Limpia `boss.corridor`. |
| `tools/qa-espiral.js` | nuevo | 15 pruebas sobre funciones reales. |
| `tools/check-all.js` | lista QA | Se añadio `qa-espiral`. |

No se toco `js/assets.js`, `SPRITE_FILES`, los cinco atlas ni otros jefes.

## 3. PARAMETROS FINALES DE M11

| Parametro | Fase 1 | Fase 2 |
|---|---:|---:|
| Velocidad angular base | 0,50 rad/s | 0,78 rad/s |
| Ancho base | 210 px | 168 px |
| Ancho al estrecharse | 168 px | 122 px |
| Minimo absoluto | 110 px | 110 px |
| Aviso de inversion/estrechamiento | 0,80 s | 0,80 s |
| Duracion de curva cerrada | 1,8 s | 1,8 s |
| Radio de pivote | `max(120, H*0.42)` = 302 px a H=720 | igual |
| Restriccion de centro | `clamp(center, half+16, W-half-16)` | igual |

Velocidad y ancho se acercan a su objetivo con rampas (`±1,6 rad/s²`,
`±90 px/s`), por lo que la inversion y el estrechamiento nunca son instantaneos.
El centro se limita para que el corredor siempre sea alcanzable en 390 px y en
1280 px.

## 4. ATAQUES CONSERVADOS, AJUSTADOS Y SUSTITUIDOS

- **Conservados**: `spiral` continuo (ahora gira con el corredor), `reverse_spiral`
  (aviso + inversion progresiva), `curva_cerrada` (aviso + estrechamiento).
- **Ajustados**: `aimed` filtra las balas que caerian dentro del corredor.
  Firma del Nodo: llama a `fireReverseSpiral` en vez de fijar `reverseWindow`.
- **Sustituido**: el `ring` de fase 2 desaparece de `js/config.js`; M11 ocupa ese
  espacio en la secuencia sin aumentar el numero de balas.
- **No anadidos**: M3, M4, minions, haces, rocas ni escudos.

## 5. SPRITES REUTILIZADOS (indices exactos)

Todos se dibujan con `NK.ui.drawUniversalAtlasCell` y 64x64 sin estirar.
Fuente: `docs/SPRITE_ATLAS_CELL_MANIFEST.md`.

| Uso | Atlas | Celda | col,row |
|---|---|---|---|
| Flecha de giro (derecha / izquierda) | `fx-telegraphs` | `lane_arrow_right` / `lane_arrow_left` | 2,0 / 2,1 |
| Aviso de inversion | `fx-telegraphs` | `target_reticle_warn` | 0,0 |
| Aviso de estrechamiento | `fx-telegraphs` | `habit_lock_warn` | 3,0 |
| Cuerpo del jefe | propios | `boss-espiral.webp`, `boss-espiral-max.webp` | - |

No se generaron sprites nuevos.

## 6. TEMPORIZADORES Y LIMPIEZA

- Unico reloj: `state.time` para `born`, avisos y expiracion del estrechamiento.
- El corredor se reinicia en `setupPhase`, se crea en `spawnBoss`, se limpia en
  `advancePhase` (antes de recrearlo), `beginDeath`, `hazardReset`, resetRun,
  recitales y rescate.
- Replay: un contacto con bala de la espiral se registra como `'corredor'`
  (`tag` en la bala) y `replaySpecFor` devuelve un `spiral` explicito.

## 7. RESULTADOS REALES DE QA

```
node --check js/bosses.js            exit=0
node --check js/config.js            exit=0
node --check js/entities.js          exit=0
node --check js/interface.js         exit=0
node --check js/director.js          exit=0
node --check tools/qa-espiral.js     exit=0
node --check tools/check-all.js      exit=0
node tools/qa-espiral.js             exit=0 | RESULTADO: 15/15
node tools/qa-sprite-atlases.js      exit=0 | RESULTADO: 11/11
node tools/qa-colmena.js             exit=0 | 6 pruebas superadas
node tools/qa-vigia.js               exit=0 | 5 pruebas superadas
node tools/qa-taladro.js             exit=0 | RESULTADO: 29/29
node tools/qa-boss-economy.js        exit=0 | 28 verificaciones superadas
node tools/check-all.js              exit=0 | Total: 4/4 passed
node scratch/build-standalone-temp.js exit=0 | check-all PASS; 121 sprites
```

`qa-espiral` cubre: inicializacion, aviso, rotacion progresiva, inversion
gradual, estrechamiento, minimo 110 px en 390 y 1280, geometria visual=colision,
proyectiles que respetan el corredor, transicion de fase, sustitucion del ring,
limpieza por muerte y reinicio, seis naves, replay y ausencia de efectos en los
otros jefes.

**El arnes detecta fallos**: se saboteo una asercion en una copia temporal en
`scratch/` y el proceso termino con `exit=1` y `AssertionError`; la copia se borro.

## 8. EVIDENCIA VISUAL Y COMPILACION TEMPORAL

- Compilacion temporal: `C:\dev\Kraken\scratch\qa-sprite-atlases-build.html`
  (9.702.443 bytes, 121 sprites, check-all PASS).
- Se confirmo que contiene `spiralCorridor`, `corredor` y `fx-telegraphs`, y que
  la compilacion oficial `dist/Eco_Protocolo_Kraken_v3.0.0.html` conserva su
  fecha del 2026-11-24 (no regenerada).
- Verificacion visual realizada despues de la implementacion: se abrio la
  compilacion temporal en el navegador integrado con servidor local en
  `http://localhost:8000`, se invoco `NK.director.startRun()` y
  `NK.director.startBoss()` con `nodeIndex=3`, y se confirmo estado
  `mode=playing`, `boss=ESPIRAL`, `corridor=true`, `width=210`, `lives=4`,
  `ship=VEGA` y **0 errores de consola**. La captura muestra el HUD, la franja
  del corredor con flechas y al jefe en pantalla. La partida quedo abierta y
  enfocada para la prueba manual del usuario.

## 9. DOCUMENTOS DE MECANICAS REBUSCADOS

Se volvio a buscar en todo el arbol: **no estan presentes**
`COMBAT_MECHANICS_CATALOG.md`, `COMBAT_MECHANICS_ROSTER_MAP.md`,
`COMBAT_MECHANICS_ROADMAP.md` ni los documentos de inventario/arquitectura/roster/
roadmap de sprites. Solo existen `docs/SPRITE_ATLAS_CELL_MANIFEST.md` y los
recursos de sprites/arneses. No se reconstruyo ningun documento.

## 10. PROBLEMAS PENDIENTES Y RIESGOS PARA PRUEBA MANUAL

1. El corredor es una franja vertical cuyo centro oscila con `sin(angle)`; su
   lectura como "giro alrededor del eje" debe confirmarse jugando.
2. El ancho util minimo garantizado es 110 px, pero TITAN (radio 19) puede
   sentirse justo durante `curva_cerrada` en fase 2 (122 px).
3. Al no emitir balas dentro del corredor, la espiral puede parecer mas ligera
   de lo esperado; puede ser necesario ajustar `rate` o `arms` tras la prueba.
4. Los avisos usan flechas y reticles de 48-64 px; en pantalla movil podria
   hacer falta aumentar su contraste.
5. No se implemento M3: si el `EJE CENTRAL` resulta ilegible, se evaluara en una
   fase posterior.
6. Replay y recitales fueron verificados estructuralmente, no jugados.

## 11. CONFIRMACION DE INTEGRIDAD

- VIGIA, COLMENA y TALADRO siguen con sus cambios aprobados; `qa-vigia`,
  `qa-colmena` y `qa-taladro` pasan.
- No se modifico la economia, `SAVE_VERSION`, las naves ni los atlas.
- No se hicieron commits ni push; compilacion oficial intacta.

`git diff --stat` (salida real):

```
warning: in the working copy of 'docs/SESIONES.md', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'js/config.js', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'js/director.js', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'js/entities.js', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'tools/check-all.js', LF will be replaced by CRLF the next time Git touches it
 docs/SESIONES.md   |  35 +++++
 js/bosses.js       | 430 ++++++++++++++++++++++++++++++++++++++++++++---------
 js/config.js       |  52 ++++---
 js/director.js     |   6 +
 js/entities.js     | 214 ++++++++++++++++++++++++++++--
 js/interface.js    | 120 +++++++++++++--
 tools/check-all.js |   5 +-
 7 files changed, 744 insertions(+), 118 deletions(-)
```

**DETENCION:** se espera la prueba manual del usuario. No se inicio el siguiente
jefe ni se agregaron mecanicas adicionales.
