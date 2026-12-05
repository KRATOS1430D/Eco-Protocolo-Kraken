# INFORME DE IMPLEMENTACION - CARRONERO / CAPACITOR DE CHATARRA

**Fase:** 13.1B (correccion funcional y QA) · **Fecha:** 2026-11-27
**Repositorio:** C:\dev\Kraken · **Rama:** feature/colmena-redesign
**Estado:** Correccion completada, QA 20/20, compilacion temporal observada en navegador.
**Pendiente:** prueba manual del usuario (NO realizada en esta fase).

---

## 1. Mecanica final

CARRONERO (Nodo 5) absorbe mejoras sueltas que caen en su campo tractor, las
convierte en carga de un capacitor visible y prepara una descarga dirigida. El
jugador decide si recoge la mejora antes de que entre al campo o si la deja
caer para provocar una ventana de interrupcion del ANILLO MAGNETICO.

Ciclo completo:

1. **Activacion periodica del campo** (`startDrain`): 2,5 s de atraccion,
   radio 500 px. NO borra la carga. Solo absorbe el tipo `drain` de CARRONERO.
2. **Absorcion** (`pullPowerups`, generico): si el capacitor tiene espacio,
   el pickup elegible se atrae, se cuenta una sola vez y se retira del mundo.
   Se guarda su tipo en `recoveryPowerups`. El jugador puede recogerlo antes
   por la colision normal de `updatePowerups`.
3. **Carga persistente**: `charge` se acumula entre activaciones del campo.
   Fase 1: maximo 2. Fase 2: maximo 3 (`chargeMax` se fija en `setupPhase`).
4. **Sobrecarga**: al llegar a `chargeMax`, se captura la posicion del jugador
   (`dischargeTargetX/Y`) y se calcula una unica geometria de descarga
   (`dischargeGeometry`). Aviso de 1,2 s con anillo expuesto.
5. **Interrupcion**: cuatro impactos en el punto debil durante la ventana
   restauran fisicamente las mejoras, cancelan la descarga y el eco, cierran
   el campo y vacian la carga. Solo se permite una restauracion por ciclo.
6. **Descarga**: si no se interrumpe, se emiten 7 proyectiles en dos grupos
   (3 + 4) con un pasillo central vacio. La carga se consume.
7. **Eco (fase 2)**: 1,1 s despues, segunda salva con la MISMA geometria
   congelada.

---

## 2. Parametros

| Parametro | Valor | Fuente |
|---|---|---|
| Capacidad fase 1 / fase 2 | 2 / 3 piezas | `setupPhase` (`js/bosses.js`) |
| Radio del campo | 500 px (350 si pieza rota) | `startDrain`, `carroneroFieldRadius` |
| Fuerza de atraccion | 190 px/s pickups; 72/34 px/s jugador | sin cambios |
| Aviso de sobrecarga | 1,2 s | bucle de `updateBoss` |
| Proyectiles por descarga | 7 (3 + 4) | `CAPACITOR_DISCHARGE_COUNT` via `geo.angles` |
| Pasillo seguro | 132 px a la distancia del objetivo | `CAPACITOR_SAFE_GAP_PX` |
| Separacion entre balas | 34 px a esa distancia | `CAPACITOR_BULLET_SPACING_PX` |
| Velocidad | `bulletSpeed(300)` (incluye nodePressure 1,55) | `dischargeGeometryFor` |
| Eco fase 2 | 1,1 s | `boss.echoTimer` |
| Rotura del anillo | 4 impactos (`weakPointHits`) | `BOSS_WEAKPOINTS[5]` |
| Misiles al romper | exactamente uno menos sobre la salva real | `fireHoming` |
| `scent_mark` | aviso 1,2 s, dano real, sin chatarra ni iframes extra | `fireScentMark`, `updateBossHooks` |

---

## 3. Correcciones aplicadas (13.1B)

| Defecto de la auditoria | Correccion |
|---|---|
| `recoveryPowerups` se vaciaba sin devolver nada | `restoreCapacitorPowerups()` regenera pickups con `spawnPowerup(x,y,type)`, verifica la firma real del objeto devuelto, situa cada pieza separada del jefe/jugador/otros pickups, y solo vacia lo confirmado |
| La carga se reiniciaba en cada `startDrain` | `startDrain` ya no toca `charge` ni `recoveryPowerups` |
| Sin indicador visual | Anillo de segmentos en `interface.js` leyendo `NK.bosses.capacitorSegments(boss)` |
| Radio dibujado distinto del real (200 px vs 500 px) | El dibujo usa `NK.bosses.carroneroFieldRadius(boss)` = `boss.drainRadius`; sin recorte artificial |
| `gap` no creaba hueco | Geometria de dos grupos con pasillo central angular calculado en pixeles; 3 balas a un lado, 4 al otro |
| Disparo a posicion actual | Se usa `dischargeTargetX/Y` capturado al abrir la ventana; la geometria se conserva para el eco |
| Bucle sin filtro de jefe | Todo el ciclo esta dentro de `if (boss.def.id === 5)`; `pullPowerups` sigue generico pero solo conta para id 5 |
| Eco no se cancelaba al interrumpir | `restoreCapacitorPowerups` pone `echoTimer = 0` y la interrupcion cierra la ventana |
| `chargeMax` no cambiaba de fase | `setupPhase` fija 2 o 3 segun fase |
| Misiles: redondeo anulaba el efecto | Se resta 1 DESPUES del redondeo de la salva real; Nodo 8 conserva su comportamiento previo |
| `scent_mark` daba invulnerabilidad y 10 chatarra | Ahora llama a `damagePlayer('scent_mark', …)`; sin chatarra, sin `h.hit` duplicado |
| Mejoras devueltas se reabsorbian | `restoreCapacitorPowerups` cierra el campo (`drainTimer = 0`) al restaurar |

### Limpieza y estados

- Al morir: se cancelan `exposed`, `dischargeWindup`, `dischargeGeometry`,
  `echoTimer`, `charge` y `recoveryPowerups` (tipos, sin referencias colgantes).
- Al cambiar de fase: `setupPhase` recalcula `chargeMax`; la carga existente
  se conserva y el array sigue siendo de cadenas.
- Replay: `replaySpecFor` no se modifica; los ganchos de capacitor devuelven
  0 segmentos para otros jefes.

---

## 4. Restauracion de pickups

`restoreCapacitorPowerups(boss)`:

1. Verifica `id === 5` y `!capacitorRestored`.
2. Copia `recoveryPowerups` y marca `capacitorRestored = true` (impide segunda
   restauracion).
3. Para cada tipo, prueba hasta 16 posiciones en anillos alrededor del jefe.
   Descarta posiciones demasiado cerca del jefe, del jugador o de otros pickups.
4. Llama a `NK.entities.spawnPowerup(px, py, type)` y confirma que el objeto
   devuelto existe y conserva el tipo. Marca `p.fromCapacitor = true`.
5. Vacia solo las entradas confirmadas; las que no cupieron se conservan.
6. Cierra el campo, cancela descarga/eco y limpia carga.

NO se llama a `applyPowerup`: no se tocan buffs, sinergias, inventario ni
chatarra.

---

## 5. Geometria de descarga

Unica funcion `dischargeGeometryFor(boss, targetX, targetY)` alimenta aviso,
emision, eco, dibujo y QA. A la distancia del objetivo congelado:

- `safeAngle = atan((132/2) / dist)`
- `stepAngle = atan(34 / dist)`
- 3 angulos: `base - (safeAngle + step*(i+0.5))`, i=0..2
- 4 angulos: `base + (safeAngle + step*(i+0.5))`, i=0..3
- Ningun angulo cae dentro de `±safeAngle`: el pasillo esta realmente vacio.
- Velocidad `bulletSpeed(300)`, escalada por dificultad/ciclo/Nodo.

El aviso dibuja las 7 lineas, los bordes del pasillo en cian y el objetivo
congelado. Se verifica en navegador que el hueco coincide con la trayectoria.

---

## 6. Cambios en misiles y scent_mark

- `fireHoming`: `baseCount = round(rawCount * homingCount)`; si el ANILLO
  MAGNETICO esta roto en id 5, `count = baseCount - 1`. Antes ambos daban 5.
- `updateBossHooks`: el impacto de `scent_mark` llama a `damagePlayer` con
  fuente `scent_mark`, conserva el empuje y el retardo de evasion, y elimina
  la invulnerabilidad de recompensa y los +10 de chatarra.

---

## 7. Recursos reutilizados

Sin sprites nuevos ni cambios de atlas. Se usan el dibujo procedural del
`shape: 'scavenger'`, la paleta del jefe, `ui-weakpoint-reticle` y los efectos
de explosion ya existentes. El anillo de segmentos y el telegrafo son lineas
procedurales en `interface.js`.

---

## 8. QA

`tools/qa-carronero.js`: **20/20 verificaciones**, codigo de salida 0.
Cubre: capacidad 0-2/0-3, persistencia, absorcion unica, exclusion de buffs,
devolucion fisica, sin duplicados/perdidas, radio compartido, objetivo
congelado, 7 proyectiles, pasillo >=100 px, escalado de velocidad, 4 impactos,
cancelacion del eco, misil real, dano de scent_mark, sin chatarra, limpieza,
replay, exclusividad id 5, seis naves y no interferencia con otros jefes.

Añadido a `tools/check-all.js` con una linea localizada.

### Arneses del proyecto (salidas reales)

| Arnés | Resultado | Código | Clasificacion |
|---|---|---|---|
| qa-carronero | 20/20 PASS | 0 | Nuevo, CARRONERO |
| check-all | 3/4 (node-syntax PASS, git-diff PASS, qa-refs PASS, qa-scripts FAIL) | 1 | Fallo por 3 arneses preexistentes |
| qa-vigia | FAIL (`pendingAimed`) | 1 | Preexistente (WIP 12.x) |
| qa-colmena | FAIL (`Debe permanecer en centro 2,5s`) | 1 | Preexistente (WIP 12.x) |
| qa-boss-economy | FAIL (`graftsGiven=undefined`) | 1 | Preexistente |
| qa-taladro | FAIL (`universalAtlases.keys`) | 1 | Preexistente / entorno |
| qa-espiral | FAIL (`universalAtlases.keys`) | 1 | Preexistente / entorno |
| qa-sprite-atlases | 6 PASS, luego FAIL (`universalAtlases.keys`) | 1 | Preexistente / entorno |

Los cambios de `config.js`, `director.js` y parte de `check-all.js` son WIP
anterior de VIGIA/COLMENA/TALADRO/ESPIRAL y NO fueron tocados en esta fase.

---

## 9. Compilacion y observacion visual

- Compilacion temporal: `scratch/CARRONERO_13.1b_temp.html`
  (3,0.0, hash acd5440+dirty, 121 sprites incrustados). Script:
  `scratch/build-carronero-temp.js`. NO se modifico `dist/`.
- Se sirvio por `http://localhost:8765` y se observo con Playwright:
  1. Absorcion de una mejora (carga 1, pickup original eliminado).
  2. Capacitor con 1 y 2 segmentos encendidos, y 3 en fase 2.
  3. Preparacion con aviso, 7 lineas, pasillo cian y objetivo congelado.
  4. Descarga real: 7 proyectiles, velocidad 428, hueco visible.
  5. Interrupcion por 4 impactos: mejoras devueltas fisicamente, sin disparo.
  6. Descarga no interrumpida: 7 proyectiles, carga consumida.
  7. Fase 2: primera salva 7 + eco 7 (total 14), geometria congelada.
  8. Ciclos completos con movimiento de la nave.
- Capturas: `carronero_01_inicial.png` ... `carronero_08_fase2_tres.png`
  (raiz del workspace de OpenCode).
- Consola del navegador: **0 errores, 0 advertencias**.

---

## 10. Riesgos pendientes de prueba manual

- Que la decision de coger/dejar mejoras resulte divertida en partida real.
- Que el pasillo de 132 px sea comodo con las seis naves en pantallas pequeñas.
- Que la ventana de 1,2 s permita realmente cuatro impactos con cada nave.
- Que el aviso no se confunda con el `ring` y el `fan` simultaneos.
- No se han modificado economia, SAVE_VERSION, buffs, inventario, estadisticas
  de naves ni otros jefes.
