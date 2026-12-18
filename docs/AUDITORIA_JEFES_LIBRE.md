# Auditoria libre de jefes - Eco - Protocolo Kraken

Fecha de medicion: 2026-12-14.

Esta auditoria se hizo contra el codigo actual y contra salidas nuevas de los
arneses. No se editaron `js/`, `css/`, `index.html`, `tools/` ni `dist/`.

## Resumen ejecutivo

- El motor de jefes tiene handlers para los ataques principales y `check-all`
  pasa 4/4, pero ese resultado no incluye los cinco arneses solicitados ni
  demuestra una campana completa.
- VIGIA, COLMENA y economia tienen arneses rojos reproducibles. El arnes de
  gamepad es falso verde: termina con codigo 0 y reporta 2/6.
- El riesgo tecnico mas claro es la limpieza de estado pendiente: `setupPhase`
  limpia temporizadores basicos y hazards visibles, pero no limpia
  `pendingMissiles` ni `pendingVolley` antes de cambiar de fase.
- La cobertura de hazards no es uniforme. `plate_wall`, `roots` y algunas
  coreografias reclaman carriles; `tentacle_close` y `slag` no registran una
  ocupacion equivalente, por lo que el coordinador no puede evitar todos los
  solapamientos.
- La especificacion aprobada de TALADRO, ESPIRAL y los sistemas de archivo,
  RELEE, ABISMO y SILENCIO existe en el motor en distintos grados. VIGIA,
  COLMENA y varias mejoras del plan de rebalanceo siguen siendo decisiones
  documentales o pruebas pendientes. LEVIATAN tiene una base aprobada para
  rediseno, pero ese rediseno aun no se implemento.

## Alcance y procedimiento

Se leyeron estos seis modulos completos sin modificarlos:

| Archivo | Lineas leidas |
|---|---:|
| `js/config.js` | 1526 |
| `js/bosses.js` | 2589 |
| `js/entities.js` | 3075 |
| `js/director.js` | 1267 |
| `js/core.js` | 2761 |
| `js/interface.js` | 5459 |

Tambien se contrastaron `docs/expediente/04_jefes.md`,
`docs/CORE_BOSSES_PATTERN_AUDIT.md` y
`docs/PLAN_REBALANCE_Y_DIFICULTADES.md`, siempre dando prioridad al codigo.

## Hallazgos A-xx

### A-01 - Alta - arnes de VIGIA prueba un motor que no existe

**Evidencia:** `tools/qa-vigia.js:134` falla con `Debe programar pendingAimed`.
La configuracion vigente de VIGIA usa `aimed`, `beam_calibration`, `fan` y
`blink` (`js/config.js:1230-1242`), mientras el arnes espera un estado
`pendingAimed` que no aparece en el motor de jefes.

**Impacto:** el arnes no valida el combate actual; mezcla una especificacion
planificada con una implementacion diferente.

**Propuesta:** decidir si `pendingAimed` es parte del diseño vigente. Si lo es,
implementar primero el estado y sus transiciones; si no, reescribir el arnes
para observar los timers reales de `boss.attacks` y marcar la vieja expectativa
como obsoleta.

### A-02 - Alta - arnes de COLMENA contradice el movimiento actual

**Evidencia:** `tools/qa-colmena.js:122` falla porque la nave no permanece en
el centro durante 2,5 s (`x=1123.6203760196738`). La definicion usa
`hive_windows` con anclas y marcha (`js/config.js:1251-1253`).

**Impacto:** el arnes no distingue entre una regresion y el movimiento que el
codigo declara. La confianza de la prueba queda rota.

**Propuesta:** congelar una unica especificacion de movimiento. El arnes debe
medir las anclas y los tiempos `hold/hold2`, no exigir centro permanente.

### A-03 - Alta - economia con resultado indefinido

**Evidencia:** `tools/qa-boss-economy.js:118` falla con
`LA SEMILLA (vega): graftsGiven=undefined excede 2`. El arnes espera un contador
que no existe en el resultado para LA SEMILLA.

**Impacto:** la prueba no demuestra una economia rota; demuestra una interfaz de
medicion incompleta. Puede ocultar tanto un exceso real como un campo omitido.

**Propuesta:** hacer que el arnes compute los injertos observando los eventos de
spawn, incluyendo LA SEMILLA, o que falle explicitamente por campo ausente antes
de comparar el limite de 2.

**Estado 2026-12-17:** resuelto junto con A-12. El codigo cuenta cada injerto
creado por el encuentro en `boss.graftsSpawned`; el arnes compara ese contador
con los objetos `graft` del campo y aplica el limite aprobado de cuatro. Las 28
verificaciones de `qa-boss-economy.js` pasan, incluida LA SEMILLA y las seis naves.

### A-04 - Alta - gamepad falso verde

**Evidencia:** `node tools/qa-gamepad.js` imprime:

```text
OK E: hay gamepad en indice 0
OK E: centro sin movimiento
FALLA E: derecha con eje +0.3
FALLA E: arriba con eje -0.3
FALLA E: diagonal derecha+abajo
FALLA E: eje derecho normalizado
RESULTADO GAMEPAD FALSO 2/6
```

El proceso termina con codigo 0.

**Impacto:** CI o un reporte humano puede interpretar el arnes como exitoso.

**Propuesta:** devolver codigo distinto de cero cuando el resultado sea menor
que 6/6 y separar disponibilidad del dispositivo de exactitud de la lectura.

### A-05 - Alta - estado pendiente puede cruzar una fase

**Evidencia:** `setupPhase` reinicia timers y varios subsistemas en
`js/bosses.js:920-953`, pero no limpia `boss.pendingMissiles` ni
`boss.pendingVolley`. Ambos estados se crean en `js/bosses.js:1292` y
`js/bosses.js:1945`, y se consumen en `js/bosses.js:2400-2410`. Tampoco
reinicia `blinkSpec`, `lecturaSpec`, `curveClosed`, `reverseWindow` ni el
conjunto de estado de CARRONERO: `charge`, `exposed`, `dischargeWindup`,
`dischargeTargetX` y `echoTimer`. Esos campos se inicializan en
`js/bosses.js:839-850`, pero no aparecen en la limpieza de
`js/bosses.js:920-953`.

**Impacto:** una salva armada en F1 puede salir durante la transicion o F2. Eso
rompe la identidad de fase, altera densidad y dificulta reproducir una muerte.

**Propuesta:** centralizar una funcion de limpieza de estado de fase y llamarla
en cambio de fase, muerte, rescate y reinicio. Debe limpiar todos los campos
enumerados arriba, no solo los arrays visuales. Añadir una prueba que arme cada
estado, avance de fase y compruebe que vuelve a su valor inicial.

### A-06 - Alta - cobertura de hazards incompleta

**Evidencia:** el sistema declara que `state.hazard` garantiza un corredor
(`js/entities.js:2700-2703`) y ofrece `hazardClaimLane/Strip`
(`js/entities.js:2718-2727`). `plate_wall` y `roots` reclaman carriles
(`js/bosses.js:1854-1863`, `js/bosses.js:1889-1904`), pero
`fireTentacleClose` solo inserta una entidad (`js/bosses.js:1989-1997`) y
`fireSlag` solo inserta rocas (`js/bosses.js:1782-1811`).

**Impacto:** el planificador no puede saber que tentaculos o escoria estan
ocupando espacio. Puede elegir un carril que parece libre en `state.hazard` y
queda cerrado por geometria real.

**Propuesta:** registrar la franja o carriles de cada hazard antes de emitirlo,
y hacer que el arnes compruebe cero frames con los tres carriles cerrados.

### A-07 - Media - presion global puede preparar solapamientos

**Evidencia:** el bucle reduce todos los timers y luego fuerza los demas a
`BOSS_REPRESSURE = 0.9` (`js/bosses.js:2443-2462`). Solo existe una brecha
minima global de 0,35 s.

**Impacto:** dos ataques visualmente distintos pueden quedar listos casi a la
vez aunque cada uno, aislado, tenga un aviso correcto.

**Propuesta:** reservar ocupacion por hazard, no solo por timer. El siguiente
ataque debe elegirse entre los que dejan un corredor medible y no solo entre los
que tienen el timer mas vencido.

### A-08 - Media - avisos no estan definidos por igual para todos los hazards

**Evidencia:** `minTellFor` usa 0,55 s como valor por defecto
(`js/bosses.js:21-31`). `tentacle_close` no declara tell en
`js/config.js:1460` y su handler no crea un estado de aviso antes de insertar el
tentaculo (`js/bosses.js:1989-1997`).

**Impacto:** un hazard puede tener una señal visual menor que la que exige su
geometria, especialmente en 390 px.

**Propuesta:** exigir `tell` explicito para todo ataque que ocupe espacio y
medirlo en el arnes a 30/60/120 Hz.

### A-09 - Media - puntos debiles 1-3 solo amplifican daño

**Evidencia:** VIGIA, COLMENA y TALADRO tienen `breakHits: 0` y no declaran
`effect` en `js/bosses.js:51-55`. El efecto comun de un impacto debil es dano
amplificado y toast (`js/bosses.js:1065-1104`); la ruptura persistente se usa
solo desde Nodos con `breakHits > 0`.

**Impacto:** el jugador ve un punto vulnerable pero no cambia la pelea al
acertarlo. En los tres primeros Nodos la decision de apuntar al nucleo es casi
solo economica/estadistica.

**Propuesta:** asignar un efecto unico a cada nucleo o cambiar el texto para
presentarlo como multiplicador de dano, sin prometer una pieza rompible.

### A-10 - Media - `module` es principalmente dato de identidad

**Evidencia:** los diez jefes declaran `module` en `js/config.js:1227-1444`,
pero la logica de armas usa el modulo de la nave o buffs; no hay una ruta de
combate equivalente que consuma `boss.def.module`.

**Impacto:** cambiar el modulo de un jefe no cambia su motor. El dato puede
inducir a pensar que existe una regla de combate que no existe.

**Propuesta:** documentarlo como metadato de archivo o conectar cada modulo a
una capacidad verificable. No añadir handlers genericos sin una necesidad de
diseño.

### A-11 - Media - handlers mas amplios que las specs actuales

**Evidencia:** el motor reconoce `archivo`, `edge`, `roots`, `volley` y
`signature` (`js/bosses.js:1596-1626`), pero la tabla de ataques declarados en
`NK.BOSSES` no usa esos tipos como ataques regulares del listado principal.
Llegan por archivo, anticuerpos, firmas o relectura. El unico tipo declarado que
la comparacion automatica no encuentra con handler es `tank`, que pertenece al
tipo de enemigo de minion, no a un ataque de jefe (`js/config.js:1383`,
`js/entities.js:899`).

**Impacto:** una busqueda superficial puede marcar falsamente `tank` como ataque
roto y, al contrario, olvidar que los handlers dinamicos necesitan pruebas
propias.

**Propuesta:** mantener tres inventarios separados: ataques data-driven,
ataques inyectados por sistemas y tipos de enemigos invocados por `minions`.

### A-12 - Media - economia de injertos tiene varias fuentes de spawn

**Evidencia:** hay injertos por hitos de vida (`js/bosses.js:1053-1058`), por
cambio de fase (`js/bosses.js:988-991`), por punto debil roto
(`js/bosses.js:1087-1088`) y por minions (`js/bosses.js:1430-1437`). El limite
`graftBudget = 4` existe en `js/bosses.js:41`, pero el arnes rojo no consigue
medir LA SEMILLA.

**Impacto:** el limite conceptual de dos por jefe puede confundirse con las
fuentes adicionales de minions, y el balance no queda demostrado por una sola
cifra.

**Propuesta:** separar `bossCoreGrafts`, `minionGrafts` y `phaseGrafts` en la
medicion. Mantener el limite de economia aprobado y probar seis naves.

**Estado 2026-12-17:** resuelto con un presupuesto compartido de cuatro injertos
por encuentro. La mejora inicial, hitos de vida, fases, piezas rotas y minions
usan el mismo contador y no crean injertos si el presupuesto esta agotado.

### A-13 - Media - rendimiento sin techo equivalente para proyectiles

**Evidencia:** existe un pool/limite explicito para efectos (`effects` se recorta
a 48 en `js/entities.js:103-105`), pero los proyectiles enemigos se agregan
directamente en varios puntos (`js/bosses.js:1137`, `js/bosses.js:1543`,
`js/bosses.js:1975`; `js/entities.js:1011`, `js/entities.js:2535`) sin un
presupuesto global visible.

**Impacto:** los Nodos tardios, minions y variantes adaptativas pueden aumentar
la cantidad viva en pantallas estrechas y degradar 30/60 fps.

**Propuesta:** medir maximo vivo de `enemyBullets`, rocas, paredes, minions y
efectos a 390 px. Solo despues decidir si hace falta un cap; no introducirlo sin
conservar la densidad jugable.

### A-14 - Media - guardado robusto, pero con compatibilidad deliberadamente
limitada

**Evidencia:** el guardado actual es version 14 (`js/core.js:152-154`), carga y
normaliza campos conocidos (`js/core.js:225-267`), y la importacion rechaza
versiones mayores que 14 (`js/core.js:414-420`). La exportacion/importacion
valida tipos y restaura el backup en caso de error (`js/core.js:423-454`).

**Impacto:** el sistema es seguro para el formato conocido, pero un guardado de
una version futura se rechaza por diseño. No es un bug mientras `SAVE_VERSION`
no cambie sin migracion.

**Propuesta:** conservar claves `maximo` y `records.*`; añadir una prueba de
rechazo de version futura y una migracion explicita cuando se cambie el formato.

### A-15 - Baja - registro humano y guardado tienen limites distintos

**Evidencia:** `NK.sessionLog` conserva hasta 300 eventos solo en memoria
(`js/core.js:2671-2755`), mientras `witnessLog` persistido se recorta a 12
entradas (`js/core.js:245-248`).

**Impacto:** copiar el registro de sesion y abrir el Archivo muestran historias
de distinta profundidad. Puede parecer perdida de datos aunque sea una decision
de alcance.

**Propuesta:** mostrar el limite de cada registro en la interfaz o documentar
que uno es diagnostico de la sesion y el otro es archivo persistente.

### A-16 - Media - RELEE no puede repetir `scent_mark`

**Evidencia:** `replaySpecFor` cubre `haz`, `cicatriz`, `costura`,
`calibracion`, `misil`, `proyectil`, `esquirla`, `muro`, `tentaculo`, `quiste`,
`raiz`, `borde` y `rafaga` (`js/bosses.js:366-398`), pero no tiene un caso
`scent_mark`. El ataque existe en CARRONERO y CANCERBERO
(`js/config.js:1330`, `js/config.js:1410`).

**Impacto:** si una muerte se archiva con causa `scent_mark`, RELEE cae en el
patron por defecto `ring` y la camara no repite la causa que mato al piloto.

**Propuesta:** definir una traduccion especifica que conserve posicion objetivo,
aviso y duracion de la marca. Añadir un caso de QA que registre una muerte por
marca y compruebe que el replay devuelve `type: 'scent_mark'`.

### A-17 - Media - `fireFan` es estatico en su geometria de cortina

**Evidencia:** `fireFan` calcula cada origen en posiciones fijas de borde a
borde (`js/bosses.js:1343-1356`). `fanStep` solo desplaza el indice de los
slots (`js/bosses.js:1349-1358`); no existe una trayectoria continua de la
cortina, una reserva de carril ni una memoria de la salida. El angulo solo usa
una fraccion fija de apuntado (`DANMAKU.fanAim`).

**Impacto:** el jugador recibe una rejilla de salvas discretas que cambia de
slot, pero el abanico no se comporta como una amenaza espacial que evoluciona
con el movimiento del jefe o el corredor libre. Puede repetirse entre Nodos con
una lectura visual casi identica.

**Propuesta:** decidir por Nodo si el abanico debe ser estatico como firma o
dinamico como barrido. Si es dinamico, declarar velocidad/rotacion y reservar su
franja en `state.hazard`; si es estatico, marcarlo como ataque de salva y no
como control de espacio.

### A-18 - Media - kinds `shooter` y `tank` no tienen QA propio de minion

**Evidencia:** `shooter` y `tank` tienen definiciones en
`js/config.js:1124-1144` y logica de spawn/actualizacion en
`js/entities.js:876-899`, `js/entities.js:1425-1426`. FORJA los invoca juntos
(`js/config.js:1383`). Los arneses de jefes prueban `grunt`, `weaver` y
`kamikaze`, mientras `qa-pressure.js` los incluye en una matriz general, no en
un arnes de comportamiento de `shooter`/`tank`.

**Impacto:** no hay prueba dedicada de cadencia, dano, colision, limite de
supervivientes ni coste de los dos tipos que pueden introducirse en FORJA y en
adds de guardianes. Un cambio en ellos puede alterar el balance sin fallar un
QA especifico.

**Propuesta:** crear un arnes aislado para cada kind o una matriz parametrizada
que valide spawn, movimiento, disparo, dano, muerte, drops y `maxAlive`.

## Estado por Nodo

| Nodo | Diseño | Motor | Arnes | Prueba manual |
|---|---|---|---|---|
| 1 VIGIA | Parcial; calibracion aprobada en plan, conflicto con arnes | Existe: aimed, calibracion, fan, blink, predict | Rojo: `qa-vigia` falla en `pendingAimed` | NO HECHA |
| 2 COLMENA | Parcial; eclosion 3,0 s vs arnes 1,8 s | Existe: ring, aimed, cysts, signal, minions | Rojo: `qa-colmena` falla en posicion | NO HECHA |
| 3 TALADRO | Spec de cicatriz y escoria aprobada | Implementado en beam, scars, rocks y shards | `check-all`: `qa-taladro` OK | NO HECHA |
| 4 ESPIRAL | Rediseno de costura, nudo y curva aprobado | Implementado: seam, reverse spiral, curva cerrada | `check-all`: `qa-espiral` OK | NO HECHA |
| 5 CARRONERO | Capacitor, succion y devolucion definidos | Implementado: drain, capacitor, scent, missiles | `check-all`: `qa-carronero` OK | NO HECHA |
| 6 GEMINIS | Fuego cruzado y gemelo apagado descritos | Existe aimed, spiral y calibracion; falta prueba dedicada | No aparece arnes dedicado en `check-all` | NO HECHA |
| 7 FORJA | Vertido de placas de dos carriles aprobado | `plate_wall` ya crea dos paredes y reclama carriles | Sin arnes dedicado visible en `check-all` | NO HECHA |
| 8 CANCERBERO | Rastreo y misil rapido definidos | Existe homing, missiles, scent, signal y minions | Sin arnes dedicado visible en `check-all` | NO HECHA |
| 9 ORACULO | Lectura predictiva descrita | Existe predict, spiral, minions y calibracion | Sin arnes dedicado visible en `check-all` | NO HECHA |
| 10 LEVIATAN | R-10 base aprobada; rediseno aun no implementado | Motor actual: aimed/ring, spiral/homing, beam/minions/tentacle/slag | Arnes de rediseno pendiente en `scratch/`; sin prueba manual | NO HECHA |

La fuente de los ataques actuales de cada Nodo es `js/config.js:1230-1462`.
El inventario de handlers se encuentra en `js/bosses.js:1596-1626`.

## Specs aprobadas que no estan en el motor

- VIGIA: firma de 5 lineas, 2 disparos, aviso 0,95 s cada 7,5 s y
  `PARPADEO` de 0,8 s; la configuracion vigente conserva 4 lineas y el arnes
  rojo exige `pendingAimed`.
- COLMENA: el plan pide eclosion de 3,0 s y dos quistes extra, mientras el
  codigo/arens vigente usa 1,8 s y 4/5 quistes. Es una contradiccion de
  especificaciones, no un cambio silencioso.
- FORJA: el antiguo plan describia un muro unico, pero la implementacion actual
  ya crea dos carriles con escotillas (`js/bosses.js:1843-1865`). Lo que sigue
  pendiente es demostrar el bloqueo de su firma frente a otros hazards.
- CARRONERO/CANCERBERO: la variante de misil rapido heredada se describe en el
  plan, pero no existe como tipo separado; ambos usan `missiles` con parametros
  distintos.
- ORACULO: la prediccion con una linea calculada a partir de la velocidad del
  jugador esta parcialmente representada por `lead`, pero no hay un indicador
  de que una linea sea explicitamente el punto futuro elegido.
- LEVIATAN: el rediseño R-10 aprobado no esta en `js/config.js`; la base actual
  permanece en `js/config.js:1447-1462`.

## Verificacion ejecutada

### `node tools/check-all.js`

```text
CHECK-ALL - Verificacion completa pre-build
============================================
=== node --check (8 modulos) ===
OK   js/rng.js
OK   js/config.js
OK   js/core.js
OK   js/assets.js
OK   js/entities.js
OK   js/bosses.js
OK   js/director.js
OK   js/interface.js
=== QA Scripts ===
OK   tools/qa-layout.js (?/?)
OK   tools/qa-touch-screen.js (?/?)
OK   tools/qa-touch-reach.js (?/?)
OK   tools/qa-visible-width.js (4/4)
OK   tools/qa-volley.js (19/19)
OK   tools/qa-pressure.js (61/61)
OK   tools/qa-records.js (6/6)
OK   tools/qa-grade.js (23/23)
OK   tools/qa-copy-score.js (7/7)
OK   tools/qa-copy-fallback.js (6/6)
OK   tools/qa-record-migration.js (6/6)
OK   tools/qa-grade-combos.js (19/19)
OK   tools/qa-score-to-scrap.js (7/7)
OK   tools/qa-scrap-per-run.js (8/8)
OK   tools/qa-centered-mode.js (17/17)
OK   tools/qa-calibration.js (4/4)
OK   tools/qa-grade-debug-log.js (6/6)
OK   tools/qa-replay.js (?/?)
OK   tools/qa-loop.js (?/?)
OK   tools/qa-archive.js (?/?)
OK   tools/qa-smoke.js (?/?)
OK   tools/qa-reading.js (14/14)
OK   tools/qa-antibodies.js (12/12)
OK   tools/qa-edge.js (10/10)
OK   tools/qa-roots.js (11/11)
OK   tools/qa-relee.js (5/5)
OK   tools/qa-seal.js (9/9)
OK   tools/qa-sessionlog.js (14/14)
OK   tools/qa-eco-memory.js (18/18)
OK   tools/qa-save-transfer.js (19/19)
OK   tools/qa-abyss.js (30/30)
OK   tools/qa-waves.js (7/7)
OK   tools/qa-ships.js (4/4)
OK   tools/qa-sfxr.js (?/?)
OK   tools/qa-campaign.js (?/?)
OK   tools/qa-audio-review.js (?/?)
OK   tools/qa-expansion.js (?/?)
OK   tools/qa-replay-patterns.js (9/9)
OK   tools/qa-carronero.js (?/?)
OK   tools/qa-sprite-atlases.js (?/?)
OK   tools/qa-taladro.js (?/?)
OK   tools/qa-espiral.js (?/?)
=== git diff --check ===
OK
=== Auditoria referencias (T4) ===
OK   qa-refs (?/?)
=== RESUMEN ===
PASS node-syntax
PASS qa-scripts
PASS git-diff-check
PASS qa-refs
Total: 4/4 passed
```

### `node tools/qa-vigia.js`

```text
PASS: Configuracion de VIGIA: hp=960, phases=2, sweep acotado y sin ring/minions
AssertionError [ERR_ASSERTION]: Debe programar pendingAimed
    at C:\dev\Kraken\tools\qa-vigia.js:134:10
Node.js v24.19.0
```

Exit code: 1.

### `node tools/qa-colmena.js`

```text
AssertionError [ERR_ASSERTION]: Debe permanecer en centro durante 2.5s, x=1123.6203760196738
    at C:\dev\Kraken\tools\qa-colmena.js:122:10
Node.js v24.19.0
```

Exit code: 1.

### `node tools/qa-boss-economy.js`

```text
AssertionError [ERR_ASSERTION]: LA SEMILLA (vega): graftsGiven=undefined excede 2
    at C:\dev\Kraken\tools\qa-boss-economy.js:118:10
Node.js v24.19.0
```

Exit code: 1.

### `node tools/qa-gamepad.js`

```text
OK E: hay gamepad en indice 0
OK E: centro sin movimiento
FALLA E: derecha con eje +0.3
FALLA E: arriba con eje -0.3
FALLA E: diagonal derecha+abajo
FALLA E: eje derecho normalizado
RESULTADO GAMEPAD FALSO 2/6
```

Exit code: 0.

## Plan de verificacion posterior

1. Esperar aprobacion por ID. El orden aprobado es A-05, luego A-06, luego
   A-01/A-02.
2. Corregir primero la interfaz de los cuatro arneses rojos, sin cambiar el
   combate por hacer que un arnes futuro pase.
3. Añadir una prueba de limpieza de todos los estados enumerados en A-05 y una
   matriz de hazards por fase.
4. Medir los diez Nodos a 1280 y 390 px a 30/60/120 fps.
5. Crear el arnes de R-10 solamente en `scratch/` hasta que su implementacion
   tenga aprobacion por ID.
6. Hacer una campaña manual completa de CERO y ABISMO. Esa evidencia no existe
   en esta auditoria.

## NO TOCADO

No se editaron `js/`, `css/`, `index.html`, `tools/` ni `dist/`. Este archivo es
un diagnostico; no implementa ninguno de los hallazgos. La aprobacion pendiente
es por ID y el orden de trabajo queda fijado en A-05, A-06, A-01/A-02.
