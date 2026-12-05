# AUDITORIA TECNICA Y DE DISENO DE ESPIRAL (NODO 4)

Fecha: 2026-11-26. Rama: `feature/colmena-redesign`.
Fase exclusivamente de investigacion: NO se modifico codigo, configuracion,
sprites, atlas, economia ni compilaciones. Sin commits ni push.

---

## 1. RESUMEN EJECUTIVO

ESPIRAL hoy es un jefe de **densidad de proyectiles con un canal continuo de
espiral**, no un jefe de decisiones geometricas. Su recurso central (`spiral`
continuo) emite cada 0,5 s en fase 1 y cada 0,42 s en fase 2 desde
`boss.spiralAngle` (`js/bosses.js:2070-2088`); los demas ataques son un `aimed`
de 2 balas, un `ring` de 14 con hueco automatico hacia el jugador
(`js/bosses.js:966-975`) y dos modificadores de temporizador: `reverse_spiral`
(`js/bosses.js:1482-1490`) y `curva_cerrada` (`js/bosses.js:85-89`).

La identidad del personaje ("la geometria que no termina",
`js/config.js:1284-1288`) esta escrita en el lore, pero **no esta implementada
como un objeto espacial legible**: el corredor que se cierra y se invierte solo
existe como `boss.curveClosed` y `boss.reverseWindow` dentro del bucle de
emision (`js/bosses.js:2080-2090`), sin aviso geometrico propio ni reserva de
carril (`state.hazard` no se usa en ESPIRAL).

Recomendacion: convertir esa idea en una **mecanica principal M11
`moving_corridor`** (corredor seguro rotatorio y telegrafiado), con **M3
`core_interrupt` como secundaria opcional** ligada al debilismo existente
`EJE CENTRAL`. No recomendamos M1/M2 (identidad de TALADRO), M5 (CARRONERO),
M6 (GEMINIS), M7 (FORJA), M9 (COLMENA) ni M12 (escudos).

Todo lo que no pueda comprobarse sin jugar se marca aqui como
**pendiente de validacion manual**.

---

## 2. DOCUMENTOS CONSULTADOS Y FALTANTES

### Encontrados

- `docs/SPRITE_ATLAS_CELL_MANIFEST.md` (56 celdas, coordenadas y familias A-J).
- `docs/SESIONES.md` (historial de diseno e implementacion de VIGIA, COLMENA y TALADRO).
- `docs/ESTADO_ACTUAL.md`, `docs/ROADMAP_V3_1.md`, `docs/PLAN_ACCION.md`,
  `docs/PLAN_RUTA.md`, `docs/PLAN_REBALANCE_Y_DIFICULTADES.md`,
  `docs/DIRECCION_VISUAL_Y_BESTIARIO.md`, `docs/INVENTARIO_RECURSOS.md`,
  `docs/ESPECIFICACION_RECURSOS.md` (contexto general; ninguno contiene el
  mapa M1-M14 ni un informe de diseno de ESPIRAL).
- `TALADRO_IMPLEMENTATION_REPORT.md` y `TALADRO_IMPLEMENTATION_SPEC.md` (raiz).
- `SPRITE_ATLAS_NORMALIZATION_REPORT.md`, `SPRITE_ATLAS_INTEGRATION_REPORT.md`.
- Codigo real: `js/config.js`, `js/bosses.js`, `js/entities.js`,
  `js/interface.js`, `js/director.js`, `js/core.js`.

### Solicitados y NO encontrados

- `docs/COMBAT_MECHANICS_CATALOG.md` — **falta**.
- `docs/COMBAT_MECHANICS_ROSTER_MAP.md` — **falta** (por tanto no existe la
  "asignacion prevista" M1-M14 que el encargo pide consultar; la matriz de la
  seccion 5 se construye solo con evidencia de codigo y sprites).
- `docs/COMBAT_MECHANICS_ROADMAP.md` — **falta**.
- `docs/SPRITE_ASSET_INVENTORY.md` — **falta** (existe `docs/INVENTARIO_RECURSOS.md`).
- `docs/SPRITE_LIBRARY_ARCHITECTURE.md` — **falta**.
- `docs/SPRITE_ROSTER_MAPPING.md` — **falta**.
- `docs/SPRITE_GENERATION_ROADMAP.md` — **falta**.
- **No hay informes de implementacion de VIGIA ni COLMENA**; solo constan en
  `docs/SESIONES.md` y en los arneses `tools/qa-vigia.js`, `tools/qa-colmena.js`.

No se invento contenido para esos documentos.

---

## 3. ESTADO TECNICO ACTUAL

### 3.1 Configuracion y vida

`js/config.js:1284-1305`:

- `id:4`, `name:'ESPIRAL'`, `hp:2240`, `phases:2`, `module:'chain'`.
- Paleta: hueso `#e8e2d2`, acento `#78d8c2` (`js/config.js:1290`).
- Movimiento: `pattern:'orbit'`, `speed:0.62`, `reach:1`, `vertical:15`,
  `depth:'avance'`, `depthAmount:0.12`, `depthSpeed:0.26` (`js/config.js:1291`).
  En `js/bosses.js:1890-1894` la orbita describe una elipse, cruza la camara y
  sale del fondo al borde; `follow=3.4`.

Vida real aplicada: `def.hp * 1.4 * diff.bossHp * (1 + 0.18*(cycle-1))`
(`js/bosses.js:552`), redondeado. Valores ciclo 1 medidos desde config:

| Dificultad | `bossHp` | HP de ESPIRAL | multiplicador bala | velocidad de espiral base (195) |
|---|---:|---:|---:|---:|
| CONTENCION | 0,95 | 2979 | 0,92 | 278 px/s |
| CERCO | 1,12 | 3512 | 1,06 | 320 px/s |
| CERO | 1,10 | 3450 | 1,05 | 317 px/s |
| ABISMO | 1,26 | 3951 | 1,14 | 345 px/s |

`bulletSpeed` ademas aplica el factor fijo `nodePressure=1.55`
(`js/bosses.js:890-895`).

### 3.2 Fases y transicion

- `setupPhase` (`js/bosses.js:669-710`) reparte `boss.attacks` segun
  `def.attacks[phase-1]`, extrae el `spiral` como `boss.continuous` (canal
  continuo) y sincroniza `timers`.
- `advancePhase` se dispara al cruzar `boss.maxHp*(1 - phase/phases)`
  (`js/bosses.js:1844-1849`): con 2 fases, el cambio ocurre al 50 % de vida.
- Transicion: `boss.transition=1.25` y limpieza de entidades
  (`js/bosses.js:727-745`).
- Relectura de KRAKEN: en la ultima fase y `hp<=34%` se anade el patron letal
  (`js/bosses.js:1852-1863`).

### 3.3 Inventario completo de ataques

| Fase | Tipo y parametros | Codigo | Observacion |
|---|---|---|---|
| 1 | `spiral` continuo: `rate:0.5`, `speed:195`, `arms:2`, `step:0.32`, `tone:2`, `delay:1.4` | `js/config.js:1294`; emision `js/bosses.js:2072-2088` | `interval:0.24` del spec **no se usa** en el canal continuo; manda `rate`. |
| 1 | `aimed`: `count:2`, `spread:0.14`, `speed:240`, intervalo 1,8 s | `js/config.js:1295`; `js/bosses.js:922-956` | Disparo desde `twinOffsets()`, con posible desvio de habito. |
| 1 | `reverse_spiral`: `arms:2`, `duration:3.5`, intervalo 11 s | `js/config.js:1296`; `js/bosses.js:1482-1490` | Invierte `boss.spiralAngle` durante 3,5 s; aviso solo por banner. |
| 2 | `spiral` continuo: `rate:0.42`, `speed:210`, `step:0.38` | `js/config.js:1299` | Emision ~2,38/s por brazo; 2 brazos. |
| 2 | `ring`: `count:14`, `speed:205`, intervalo 3 s | `js/config.js:1300`; `js/bosses.js:959-981` | **`fireRing` deja un hueco de 0,34 rad hacia el jugador** (`js/bosses.js:975`), salvo `noGap`. |
| 2 | `reverse_spiral`: duracion 3,5 s, intervalo 10 s | `js/config.js:1301` | Igual que fase 1, mas frecuente. |
| 2 | `curva_cerrada`: `duration:1.8`, intervalo 14 s | `js/config.js:1302`; `js/bosses.js:85-89`, `2081-2085` | Multiplica el giro x2,4 y la velocidad de balas x1,6. |
| Firma | `boss-past-death`: `reverseWindow=3.5`, `spiral arms:3`, `ring count:10` | `js/bosses.js:1721-1726` | Se dispara como firma del Nodo. |
| Recital | `EL NUDO`, 3 movimientos con `spiral`, `ring`, `fan`, `beam` | `js/config.js:1030-1043` | Sistema de partitura compartido; no es propio de ESPIRAL. |

Los intervalos efectivos de los ataques discretos se acortan porque los timers
avanzan `sdt*1.2*0.90` para nodos <6 y se reinician con
`interval*0.88` (`js/bosses.js:2106`, `2117`): factor real ~0,815.
Asi, `reverse_spiral` cada ~9 s en fase 1 y ~8,2 s en fase 2; `curva_cerrada`
cada ~11,4 s.

`BOSS_MIN_TELL` (`js/bosses.js:21-31`) no contiene `spiral`, `reverse_spiral`
ni `curva_cerrada`: el aviso minimo por defecto es 0,55 s
(`js/bosses.js:31`) y para el canal continuo no existe `tell` como tal.

### 3.4 Proyectiles, peligros e invocaciones

- Todas las balas se crean con `addBullet` desde `boss.x, boss.y+8*scale`
  (`js/bosses.js:882-888`) y se mueven en `updateEnemyBullets`
  (`js/entities.js:2224+`).
- **No** usa `bossCysts`, `bossRocks`, `bossBeams`, `bossWalls`, `bossHooks`
  ni `bossTentacles`: esos arreglos son de otros jefes.
- **No** invoca enemigos (`minions`) ni hay `hazard` (franjas/carriles) propio.
- `fireSpiral` aumenta brazos con `floor(nodeIndex/4)` y los reduce en 1 si
  `boss.partBroken` (`js/bosses.js:985-988`). `emitSpiral` fija brazos por fase
  (`js/bosses.js:1002-1009`).

### 3.5 Vulnerabilidad y recompensas

- Debilidad: `EJE CENTRAL`, `(x:0,y:0)`, `radius .19`, `breakHits:4`,
  efecto "Pierde un brazo de su patron espiral" (`js/bosses.js:37`).
- `hitTest` marca `weakHit` si la bala entra en ese radio (`js/bosses.js:859-879`);
  `damage` aplica x1,75 y contabiliza 4 impactos debitiles para romper la pieza
  (`js/bosses.js:793-804`, `825-850`). Con `boss.r=70*scale` (`js/bosses.js:557`)
  el radio efectivo es ~13,3 px.
- Recompensa: la logica comun de jefe derrotado limpia estado, avanza
  `nodeIndex` y evalua contratos (`js/director.js:617-664`); los recitados
  tienen recompensa propia `4000` (`js/config.js:1030`). No hay recompensa
  especifica de ESPIRAL.

### 3.6 Sprites y limpieza

- `SPRITE_FILES` registra `boss-espiral` y `boss-espiral-max`
  (`js/interface.js:33`, `43`); ambos WebP existen en `assets/sprites/atlases/`
  (147.730 y 57.234 bytes).
- `drawBossAtlasFrame` usa la hoja 4x4 y le da a ESPIRAL un ancho especial
  `radius*2.85` (`js/interface.js:1027-1057`); ABISMO usa la variante `-max`
  (`js/interface.js:1020-1025`).
- Limpieza: `spawnBoss` (`js/bosses.js:643-645`), `advancePhase`
  (`737-744`) y `beginDeath` (`778-781`) vacian `enemyBullets`, `bossBeams`,
  `bossScars` y `bossRocks`; `clearRecitalHazards` (`js/director.js:496-507`),
  reinicio (`175-184`) y rescate (`1060-1066`) hacen lo propio. ESPIRAL no
  deja entidades persistentes propias: su peligro son solo balas.

---

## 4. ANALISIS DE FASES Y EXPERIENCIA DE COMBATE

### Hechos comprobados en codigo

1. **Fase 2 no cambia la idea, cambia la cantidad**: mantienen `spiral`,
   `reverse_spiral`, reducen `rate` de 0,5 a 0,42 y `step` de 0,32 a 0,38,
   suben velocidad de 195 a 210, y anaden `ring` y `curva_cerrada`
   (`js/config.js:1292-1304`). No aparece un objetivo espacial nuevo.
2. **El hueco del anillo se abre hacia el jugador** (`js/bosses.js:966-975`).
   Es una decision del motor: el `ring` de fase 2 es comparativamente benigno.
3. **`reverse_spiral` y `curva_cerrada` no son objetos, son timers**
   (`boss.reverseWindow`, `boss.curveClosed`, `js/bosses.js:2080-2090`). Su
   unico aviso es un banner de texto (`js/bosses.js:87`, `1489`).
4. **No hay reserva de corredor**: ESPIRAL nunca llama a
   `hazardAllowsStrip`/`hazardAllowsLane` (solo lo hacen otros jefes,
   `js/bosses.js:1075`, `1144`, `1553`, `1707`). El jugador no tiene una
   garantia de 110 px como en TALADRO.
5. **Senalizacion debil**: `BOSS_MIN_TELL` no tiene entradas para los ataques
   de ESPIRAL (`js/bosses.js:21-31`), y el canal continuo no usa `tellTimer`.
6. **La pieza rota reduce brazos** (`js/bosses.js:988`), por lo que el punto
   vulnerable ya tiene una recompensa mecanica coherente con la identidad.

### Hipotesis que requieren prueba manual

- Es posible esquivar gran parte del combate girando en circulo alrededor del
  centro sin leer el patron, porque la espiral es uniforme y el anillo se abre
  hacia el jugador. **Pendiente de validacion manual** (no se puede deducir
  solo del codigo la trayectoria optima del jugador).
- El triple modificador (`reverse` + `curva_cerrada` + `ring`) podria leerse
  como ruido en pantalla pequeña. **Pendiente de validacion manual**.
- La ventana del punto debil (radio ~13 px sobre un jefe en movimiento) podria
  ser demasiado exige para romper 4 impactos. **Pendiente de validacion manual**.

### Diferencias frente a los jefes ya rediseñados

| Jefe | Identidad verificada | Fuente |
|---|---|---|
| VIGIA | Dos fases, parpadeo y calibration con 5 lineas/2 disparos | `js/bosses.js:1712-1714`; `js/interface.js:1012-1013` |
| COLMENA | Anclas `hive_windows`, quistes y limpieza de fases | `js/config.js` (move `hive_windows`); `js/bosses.js:1900-1929` |
| TALADRO | Cicatriz estatica M1 + escoria M2 con altura de fragmentacion | `js/bosses.js:1048-1090`, `1430-1475`; `js/entities.js:2564-2600` |
| ESPIRAL | Curvatura continua sin objeto espacial legible | `js/config.js:1291-1304`; `js/bosses.js:2070-2090` |

ESPIRAL no debe copiar la cicatriz estatica de TALADRO ni los anclas de COLMENA:
su propuesta debe ser **dynamicamente geometrica**.

---

## 5. MATRIZ DE COMPATIBILIDAD M1-M14

No existe `COMBAT_MECHANICS_ROSTER_MAP.md`, asi que no se puede citar la
asignacion prevista. Esta matriz usa solo codigo real y celdas del manifiesto.

| ID | Mecanica | Compatibilidad | Justificacion (evidencia) | Beneficio | Dificultad | Riesgos |
|---|---|---|---|---|---|---|
| M1 | `beam_scar` | **Baja** | Implementada en TALADRO como `scarDuration` (`js/bosses.js:1048-1090`). Duplicaria su identidad. | Ninguno nuevo | Nula | Confusion entre jefes |
| M2 | `slag_core` | **Baja** | Implementada en TALADRO (`js/bosses.js:1430-1475`). Espiral no usa `bossRocks`. | Ninguno nuevo | Nula | Duplicidad |
| M3 | `core_interrupt` | **Media-alta** | Ya existe `EJE CENTRAL` con `breakHits:4` y reduccion de brazos (`js/bosses.js:37`, `988`); celdas G en `docs/SPRITE_ATLAS_CELL_MANIFEST.md:88-91`. | Hace legible el punto debil y recompensa leer el corredor | Media | Puede convertirse en otro "weakpoint generico" |
| M4 | `spiral_shear` | **Alta** | `reverseWindow` y `curveClosed` ya son proto-cizalla (`js/bosses.js:1482-1490`, `2080-2090`). Pero se solapa con M11 si se implementan ambas. | Da forma a la identidad geometrica | Media | Doble mecanica redundante con M11 |
| M5 | `magnet_overcharge` | **Baja** | Identidad de CARRONERO (`startDrain`, `js/bosses.js:1727-1729`). | Escaso | Alta | Roba identidad ajena |
| M6 | `twin_link` | **Baja** | Identidad de GEMINIS (`twinOffsets`, `js/bosses.js:898`). | Escaso | Alta | Duplicidad |
| M7 | `forge_plates` | **Baja** | Identidad de FORJA (`firePlateWall`, `js/bosses.js:1530+`). | Ninguno | Alta | Duplicidad |
| M8 | `mirror_echo_shot` | **Baja** | Pertenece al modo espejo / relectura (`js/bosses.js:468-484`). | Poco | Media | Confunde la lectura de ESPIRAL |
| M9 | `pack_flank` | **Baja** | `spawnMinions` es de COLMENA (`js/bosses.js:1715-1717`). | Ninguno | Media | Duplicidad |
| M10 | `split_orb` | **Media** | Celdas E (`split_orb_*`) en `docs/SPRITE_ATLAS_CELL_MANIFEST.md:65-68` podrian enriquecer el `ring`. | Variedad dentro de una misma familia visual | Media | Puede parecerse a los `shard_*` y sobrecargar |
| M11 | `moving_corridor` | **Alta** | Corredor ya se cierra y se invierte por timers (`js/bosses.js:2080-2090`), sin objeto ni aviso. Es la idea natural del jefe. | Decision espacial real, distinta de TALADRO | Media-alta | Requiere compartir timer con daño y render; ver seccion 8 |
| M12 | `shield_relay` | **Baja** | Celdas `hex_shield_*` (familia H) no tienen consumidor en ESPIRAL; encajan mejor con jefes de placas. | Escaso | Media | Estetica incorrecta |
| M13 | `habit_counter` | **Media-baja** | El sistema global ya existe (`boss.habitShot`, `state.dodgeHabit`, `js/bosses.js:934-945`). Darle forma propia a ESPIRAL seria redundante. | Lee al jugador | Baja | Duplica la presion de ABISMO |
| M14 | `overheat_vent` | **Baja** | Termica ya es TALADRO/FORJA (`thermal_scar_*`, `forge_plate_*`). | Ninguno | Media | Duplicidad |

---

## 6. PROPUESTA DE IDENTIDAD MECANICA

### Identidad recomendada

**"La geometria que se mueve"**: ESPIRAL debe obligar al jugador a *seguir un
corredor que rota*, no a esquivar una pared de balas. La curva no es decoracion:
es el espacio seguro.

- **Mecanica principal recomendada: M11 `moving_corridor`.** El corredor
  nace de `boss.spiralAngle`, gira con `step` y cambia de lado durante
  `reverseWindow`; `curva_cerrada` estrecha su ancho. Todo con un unico
  temporizador compartido por aviso, colision y dibujo (patron ya probado en
  M1/M2 de TALADRO).
- **Mecanica secundaria opcional: M3 `core_interrupt`.** El `EJE CENTRAL` ya
  existe y su rotura ya quita un brazo; solo haria falta hacer visible el
  momento de exposicion con `core_interrupt_closed/opening/exposed/broken`.
  Solo si la prueba manual muestra que el punto debil es ilegible.

### Ataques

| Accion | Ataque | Motivo |
|---|---|---|
| Conservar | `spiral` continuo | Es el pulso base; debe quedar subordinado al corredor. |
| Conservar | `reverse_spiral` | Es el giro del corredor; merece aviso geometrico propio. |
| Conservar | `curva_cerrada` | Es el estrechamiento del corredor. |
| Ajustar | `aimed` | Reducir a 1 bala o convertir en marca del corredor; hoy es ruido. |
| Sustituir | `ring` de fase 2 | Sustituir por anillo alineado con el corredor, sin hueco automatico hacia el jugador (o con hueco opuesto, para exigir lectura). |
| Retirar | `interval:0.24/0.18` del spec de `spiral` | Ya se ignora; documentarlo o quitarlo evita confusion. |
| No anadir | minions, haces, rocas, escudos | Evita duplicar VIGIA/COLMENA/TALADRO/FORJA. |

### Fases

- **Fase 1 - APRENDER LA CURVA**: corredor ancho, giro lento, sin `curva_cerrada`.
  Objetivo: que el jugador descubra que la salida se mueve con la espiral.
- **Fase 2 - CIZALLA / NUDO**: el corredor se estrecha y se invierte; el anillo
  se alinea con el giro en vez de abrirse hacia el jugador. El punto debil se
  expone solo cuando el corredor cruza el eje.

### Habilidades exigidas al jugador

Leer una direccion de giro, anticipar el lado de salida, mantener el FOCO para
alinear el disparo con el eje durante la ventana, y decidir entre seguir el
corredor o romper el nucleo. No se premia quedarse quieto.

---

## 7. PLAN DE SPRITES Y RECURSOS

No hace falta generar sprites nuevos. Recursos existentes:

| Uso propuesto | Atlas | Celdas (col,row) | Referencia |
|---|---|---|---|
| Aviso / bloqueo del corredor | `fx-telegraphs` | `target_reticle_warn` (0,0), `target_reticle_lock` (0,1), `lane_arrow_right` (2,0), `lane_arrow_left` (2,1), `habit_lock_warn` (3,0), `habit_lock_active` (3,1) | `docs/SPRITE_ATLAS_CELL_MANIFEST.md:92-99` |
| Nucleo interrumpible (opcional) | `boss-organs-fx` | `core_interrupt_closed/opening/exposed/broken` (0-3,0) | `docs/SPRITE_ATLAS_CELL_MANIFEST.md:88-91` |
| Proyectiles de la cizalla | `bullets-fx` | `needle_bolt_1/2` (0-1,2), `needle_bolt_trail` (2,2), `split_orb_base/plus/cross` (0,2,3 fila 0) | `docs/SPRITE_ATLAS_CELL_MANIFEST.md:65-80` |
| Estela termica del giro | `terrain-hazards` | `thermal_scar_hot/peak/cooling/fading` (0-3,0) | `docs/SPRITE_ATLAS_CELL_MANIFEST.md:50-53` |
| Cuerpo del jefe | propios | `boss-espiral.webp`, `boss-espiral-max.webp` | `js/interface.js:33`, `43` |

Todo se dibujaria con `NK.ui.drawUniversalAtlasCell` (`js/interface.js:718`),
sin registrar imagenes nuevas. Escala prevista: 64 px para celdas de telegrafo,
28 px para proyectiles; rotacion alineada con `boss.spiralAngle`.

---

## 8. RIESGOS TECNICOS Y COMPATIBILIDAD

1. **Timers compartidos**: `spiralTimer`, `reverseWindow`, `curveClosed` y
   `tellTimer` conviven en `updateBoss` (`js/bosses.js:2070-2090`, `2123-2131`).
   Un corredor con aviso propio debe usar `state.time` como M1/M2, o se
   desincronizara el aviso del dano.
2. **Geometria visual vs colision**: la espiral actual no reserva carril; un
   corredor dibujado debe usar el mismo angulo y ancho que la colision. El
   patron de `fireBeam` (`js/bosses.js:1071-1090`) es la referencia correcta.
3. **Colisiones**: `addBullet` usa radio fijo 5 (`js/bosses.js:993`); un
   corredor angosto podria parecer seguro y no serlo. Requiere QA geometrico.
4. **Limpieza**: `advancePhase`/`beginDeath` ya vacian balas; cualquier objeto
   nuevo del corredor debe anadirse a esos puntos y a
   `clearRecitalHazards`/reset/rescate.
5. **Seis naves**: TITAN (radio 19) y QUASAR (velocidad 385) son los casos
   limite de un corredor rotatorio; VEGA/ESPECTRO/NOVA/AURORA tienen ventanas
   de grado diferentes (`js/config.js:321-467`). No cambiar sus stats.
6. **Economia y dificultad**: no tocar `bossHp`, `score`, `drop`, contratos ni
   `SAVE_VERSION`; la recompensa de recital `4000` se mantiene.
7. **Replay/Recitados**: `replaySpecFor` (`js/bosses.js:130-157`) no tiene
   caso para una muerte por corredor; habria que anadirlo explicitamente para
   que no caiga en `default` (ring), igual que se hizo con `'cicatriz'`.
8. **Rendimiento**: el corredor no debe crear una imagen por celda; reutilizar
   el mosaico de 64 px del helper (maximo ~2x12 teselas por corredor).

---

## 9. PROPUESTA DE IMPLEMENTACION POR ETAPAS (sin ejecutar)

1. **Contrato de corredor**: objeto `boss.corridor` con `angle`, `halfWidth`,
   `born`, `until`, `inverse`, y un solo `state.time` de referencia. Sin cambios
   visuales todavia; QA geometrico primero.
2. **Aviso y render**: mosaico con `fx-telegraphs` y flechas de carril, antes de
   las balas enemigas, sin estirar sprites.
3. **Integracion de ataques**: `spiral` emite dentro del corredor;
   `reverse_spiral` invierte su giro; `curva_cerrada` reduce su ancho; `ring`
   se alinea con el corredor.
4. **Opcional M3**: exponer `EJE CENTRAL` solo durante el cruce del corredor;
   conservar `breakHits:4` y la reduccion de brazos.
5. **QA y balance**: arnes nuevo, regression y prueba manual con las seis
   naves antes de aprobar.

---

## 10. PRUEBAS DE ACEPTACION NECESARIAS (futuro `tools/qa-espiral.js`)

- Corredor con ancho y angulo identicos en aviso, colision y dibujo.
- Un solo `born` por ciclo; expiracion sincronizada con `state.time`.
- Inversion y estrechamiento terminan exactamente en `duration`.
- Corredor siempre dejando paso >=110 px en 1280x720 y 390 px de ancho.
- `ring` con hueco controlado (no automatico hacia el jugador) en fase 2.
- Pieza rota reduce un brazo y no rompe el corredor.
- Limpieza en `advancePhase`, `beginDeath`, `clearRecitalHazards`, reset y rescate.
- Replay de muerte por corredor no cae en `default` (ring).
- Celdas exactas del manifiesto; `imageSmoothingEnabled=false`; save/restore
  balanceados.
- Seis naves pueden seguir el corredor y romper el nucleo; sin cambios de stats.
- Regresion: `qa-colmena`, `qa-vigia`, `qa-taladro`, `qa-boss-economy`,
  `qa-sprite-atlases` y `check-all`.

---

## 11. DECISIONES QUE REQUIEREN APROBACION ANTES DE PROGRAMAR

1. Confirmar **M11 `moving_corridor`** como mecanica principal (y descartar M4
   como mecanica independiente).
2. Decir si se activa **M3 `core_interrupt`** como secundaria o se mantiene solo
   el punto debil actual.
3. Aprobar sustituir el `ring` de fase 2 y reducir `aimed`.
4. Confirmar que no se generan sprites nuevos.
5. Aprobar el nombre y contrato del corredor antes de tocar `js/bosses.js`.
6. Aceptar que la phase 1 no tenga `curva_cerrada`.

**DETENCION:** esta auditoria no implementa nada. Se espera aprobacion explicita
para comenzar el rediseño de ESPIRAL.
