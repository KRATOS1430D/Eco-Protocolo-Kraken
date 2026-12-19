# Arquitectura multijugador online - O6a

> **Propuesta histórica de 2026-12-14; supersedida por la implementación F3.** Las decisiones de autoridad, número de pilotos y protocolos que siguen no describen el servidor actual. Para el estado vigente, consulta [`ESTADO_ACTUAL.md`](ESTADO_ACTUAL.md), `js/multiplayer.js`, `server/` y sus pruebas.

Fecha: 2026-12-14.

Este documento es solo de diseño. No se editaron `js/`, `css/`, `index.html`,
`tools/` ni `dist/`. El modo de un jugador debe seguir funcionando intacto.

## Decision recomendada

Recomiendo **co-op PvE para 2 pilotos en el corte vertical y hasta 4 en la
version completa**. El objetivo es que varios invasores atraviesen la misma
camara contra KRAKEN, con una simulacion compartida y records separados.

No recomiendo empezar por versus. Versus exige reglas nuevas para dano entre
pilotos, respawn, matchmaking, anti-cheat y balance simetrico; ademas desplaza
la identidad principal del juego, que es leer al jugador y hacer que KRAKEN lo
recuerde. Se puede dejar una interfaz de transporte reutilizable para un
versus futuro, pero no se incluye en O6a.

### Opciones

| Opcion | Ventaja | Coste tecnico | Coste operativo inicial | Decision |
|---|---|---|---|---|
| Co-op 2-4 | Conserva KRAKEN y reutiliza jefes, hazards y lore | Refactor de jugador singular a lista; autoridad compartida | Bajo | Recomendada |
| Versus 2-4 | Rejugabilidad competitiva | Reglas de dano, respawn, ranking y anti-cheat mucho mayores | Medio/alto | Posterior |
| Ambos | Cobertura maxima | Duplica superficies de prueba y balance | Alto | No para O6a |

## Autoridad de simulacion

### Eleccion: servidor autoritativo

El servidor mantiene el estado de la partida, ejecuta la simulacion fija,
decide colisiones, dano, drops, score, vidas, rescate y resultado. El cliente
envia intenciones de input y dibuja snapshots.

El cliente puede predecir solo el movimiento local para que el control no se
sienta pesado. El servidor corrige posicion, dash y escudo con snapshots. El
cliente nunca decide que una bala impacto, cuanto dano hizo o cuantos puntos
obtuvo.

### Alternativas descartadas para la primera version

- **Host autoritativo:** barato, pero el piloto anfitrion controla dano, score y
  RNG. Un host lento o malicioso afecta a todos y migrar host es complejo.
- **Lockstep determinista:** encaja con `js/rng.js`, pero exige que todos los
  navegadores ejecuten el mismo orden de operaciones, incluidos cientos de
  balas, y que ninguna llamada visual consuma RNG. El propio RNG advierte que
  los efectos visuales y `Math.random` no estan completamente separados
  (`js/rng.js:13-18`).
- **Rollback completo:** seria util para versus, pero para co-op PvE añade
  snapshots de arrays grandes, re-simulacion y depuracion antes de demostrar
  que el modelo actual es determinista.

## Tick, transporte y sincronizacion

### Protocolo inicial

- WebSocket sobre TLS (`wss`) para una sala persistente mientras dura la
  incursion.
- Tick de simulacion del servidor: **60 Hz fijo**.
- Envio de snapshots: **20 Hz** como punto de partida; subir a 30 Hz si la
  prueba de 390 px muestra correcciones visibles.
- Inputs: mensajes con `clientTick`, `sequence`, botones, eje normalizado y
  `dt` logico no enviado por el cliente. El servidor aplica un maximo de 1
  comando por tick y descarta secuencias repetidas.
- Buffer de interpolacion remoto: **100 ms**. El jugador local se predice y se
  reconcilia; los otros pilotos y enemigos se interpolan.
- Sin rollback en la primera version.

### Latencia objetivo

- Objetivo de diseño: p50 menor de 100 ms RTT.
- Tolerancia jugable: p95 menor de 180 ms RTT.
- Por encima de 200 ms, conservar el ultimo input valido durante un maximo de
  120 ms y mostrar una senal de conexion; despues frenar la nave local de forma
  segura.
- Perdida de paquetes: secuencias y snapshots redundantes; no confiar en que
  cada input llegue una sola vez.

### Snapshot minimo

El snapshot de servidor no necesita enviar el canvas ni cada particula. Debe
incluir:

```text
matchTick, seed, phase, node, threat, sealBroken
players[id]: x, y, vx, vy, shield, lives, invuln, alive, ship, buffs
boss: id, hp, phase, timers visibles, weakPoint, hazards reclamados
enemies, enemyBullets, bossBeams, bossWalls, rocks, tentacles, powerups
scoreShared, scorePersonal, rescueUsed, runStatus
```

Las particulas, audio, banners y efectos cosmeticos se generan localmente a
partir de eventos numerados. No forman parte de la autoridad del combate.

## Refactor conceptual del estado

La forma objetivo es:

```text
state.match
  id, serverTick, seed, status, mode, difficulty
  players: Map<PlayerId, PlayerState>
  shared: boss, enemies, bullets, hazards, score, seal, rescue
```

Durante la migracion, el modo de un jugador puede conservar un adaptador:
`activePlayer()` devuelve el unico miembro de `players` y mantiene una vista
compatible para el codigo no migrado. Es una capa temporal; el objetivo final
es que jefes y entidades reciban un jugador objetivo explicito.

## Reglas de juego compartido

### Vidas, escudo y muerte

- Cada piloto conserva su propia nave, hitbox, escudo, vidas, buffs y cooldown
  de dash.
- `CONTENCION` y `CERCO`: se usan las vidas y el escudo de cada jugador. Una
  muerte deja al piloto fuera durante 2,5 s y permite reaparicion segura si al
  menos otro piloto sigue vivo.
- El jefe, oleadas, hazards, amenaza y fase son compartidos.
- El sello es compartido: el primer impacto de cualquier piloto rompe el sello.

### CERO

- Cada piloto empieza con 1 vida y escudo maximo 1.
- No hay rescate.
- RELEE se cuenta por Nodo para la incursion compartida: la primera muerte de
  cualquier piloto abre una reapertura; una segunda muerte en el mismo Nodo
  cierra la incursion. Esta regla conserva el canon, pero debe confirmarse en
  la pregunta Q-01 porque cambia el riesgo de un grupo de 4.
- El patron letal se etiqueta con `playerId` y causa; KRAKEN puede repetir el
  patron que mato al piloto, sin convertir la muerte de un compañero en una
  perdida automatica para todos.

### ABISMO

- Cada piloto tiene 2 vidas y escudo maximo 2.
- No hay RELEE ni reapertura.
- El Taller sigue sellado, el genoma acumulado es compartido por la partida y
  la zona negada empieza en Nodo 1 y se expande desde Nodo 8, igual que hoy.
- SILENCIO y otros hazards son compartidos; cada jugador recibe el mismo
  snapshot y puede ocupar un corredor diferente si existe.

### Rescate

Propuesta para co-op: un solo rescate por incursion, coste normal de 160 de
chatarra, que devuelve a todos los pilotos muertos con 1 vida, 1 escudo y 3,2 s
de invulnerabilidad. Solo se puede activar cuando aun hay un piloto vivo. Esto
evita multiplicar la economia por jugador y conserva el coste actual
`NK.RESCUE_COST` (`js/config.js:716`). Requiere confirmacion Q-02.

### Puntuacion y records

- `scoreShared`: mata, nodos, oleadas y bonus de incursion. Sirve para el
  resultado comun.
- `scorePersonal`: graze, dano confirmado, rescates asistidos y acciones
  individuales. Sirve para estadistica, no para decidir la victoria.
- Records nuevos: `records.coop.contencion`, `records.coop.cerco`,
  `records.coop.cero`, `records.coop.maximo`. Los records existentes
  `records.*` no se modifican.
- Un record co-op debe guardar tamano del grupo, seed, version de protocolo,
  naves, sello y latencia maxima. No debe mezclarse con el record de un jugador.

### Anti-cheat minimo

- El cliente no envia posicion final ni dano; envia input con secuencia.
- El servidor valida velocidad maxima, limites de arena, cooldown de fuego,
  dash, foco, colisiones, drops y score.
- Limite de frecuencia de mensajes y tamano de paquete por socket.
- El seed y el `matchId` son del servidor; el cliente solo los recibe.
- Sin ranking publico en el corte vertical. El record co-op se guarda despues
  de una partida completa validada.

## Bloqueos actuales con evidencia

### Estado global

La partida vive en un objeto global `NK.state`; el director reinicia arrays,
vidas, sello, rutas, jefe y proyectiles en un solo flujo
(`js/director.js:95-226`). No existe un contenedor de partida por sala ni un
identificador de jugador.

### `state.player`

La nave se crea como un unico objeto (`js/entities.js:140-158`) y casi todos
los sistemas leen esa referencia: movimiento (`js/entities.js:183-220`), dano y
vidas (`js/entities.js:738-834`) y render (`js/interface.js:2800`). El contexto
actual contabiliza 233 referencias distribuidas entre jefe, entidades,
director e interfaz; el refactor debe convertirlas en `players[id]` o en una
funcion de objetivo explicita.

### Targeting de enemigos y jefes

`nearestTarget` solo busca boss, miniboss y enemigos, y devuelve una unica
referencia (`js/entities.js:13-29`). Los ataques de jefe caen en
`aimedTarget()` y retornan `state.player` cuando no hay señuelos
(`js/bosses.js:1157-1164`). En multiplayer hay que definir target por amenaza,
distancia, rol y memoria de cada piloto.

### Input

`NK.input` lee un solo conjunto global de teclas, tactil y gamepad
(`js/core.js:2453-2528`). Los listeners escriben `state.keys`, `state.touch` y
`state.dodgeTap` directamente (`js/interface.js:4992-5038`). El servidor
necesita recibir comandos por jugador; el input local debe seguir funcionando
mediante el adaptador de un solo jugador.

### HUD e interfaz

`updateHUD` lee score, foco, vidas, sello y `state.player.shield` directamente
(`js/interface.js:2979-3210`). El render dibuja una sola nave
(`js/interface.js:2800`) y la pantalla de resultado ofrece un solo rescate
(`js/interface.js:4522-4530`). Se necesita HUD de grupo, foco de piloto local,
estado de compañeros, reconexion y mensajes de autoridad del servidor.

### Guardado

El guardado actual es local y contiene records, upgrades, naves, muertes y
genoma (`js/core.js:152-178`). La victoria actual escribe un unico
`state.lastRun` y actualiza el record de dificultad (`js/director.js:931-952`).
El online no debe escribir progreso persistente desde el cliente. Primero se
guardan solo resultados de sala validados; la cuenta y sincronizacion de
progreso son un proyecto posterior.

### Determinismo y RNG

`js/rng.js` tiene semilla y flujo reproducible (`js/rng.js:40-82`), y permite
`?seed=` (`js/rng.js:95-104`). Pero el mismo archivo reconoce que hay efectos y
ruido que usan `Math.random` fuera del flujo jugable (`js/rng.js:13-18`). Para
servidor autoritativo no hace falta resolver todo el replay determinista en O6a,
pero si separar:

1. RNG de simulacion, solo servidor y consumido por eventos de juego.
2. RNG cosmetico local, nunca usado para decidir colision, score o drops.

## Stack y despliegue minimo

### Corte vertical

- Node.js LTS, servidor HTTP y WebSocket.
- Dependencia unica: [`ws`](https://github.com/websockets/ws), licencia MIT,
  para aceptar WebSocket en Node. Sus dependencias opcionales de aceleracion no
  son necesarias.
- Sin Redis, Postgres, cuentas, matchmaking global ni CDN.
- Salas efimeras en memoria; un proceso puede alojar varias partidas pequenas.
- Protocolo y servidor bajo la licencia del proyecto; la decision de licencia
  del repositorio sigue pendiente.

### Hosting recomendado

Render es el camino inicial por despliegue sencillo de un servicio Node con
WebSocket. Su pagina de precios publica un servicio pequeno de 256 MB por
**6 USD/mes** y hasta 100 conexiones en ese plan
([precios de Render](https://render.com/pricing)). El plan gratuito sirve para
prototipo, pero no se considera objetivo de latencia estable.

Coste estimado de O6a: 0 USD localmente; 0 USD en una demo de baja prioridad si
el plan gratuito permanece disponible; **6 USD/mes** para una sala estable
pequena, mas trafico si el proveedor lo factura.

### Caida

1. Si Render no esta disponible, ejecutar el mismo proceso Node en Docker sobre
   un VPS o servidor propio con WebSocket TLS. El coste queda ligado al VPS y
   no introduce una dependencia de API nueva.
2. Si no hay red, el cliente vuelve al modo de un jugador sin cambiar reglas,
   guardado ni input locales.
3. Si el servidor pierde una sala, no se convierte en victoria: la partida se
   marca interrumpida y no escribe record. El cliente puede ofrecer reintentar o
   volver al menu.

## Fases de trabajo

### F0 - Documento y contrato de protocolo

Define mensajes, ticks, version de protocolo, reglas de desconexion, IDs y
adaptador de un jugador. Prueba: validacion de esquema sin navegador y rechazo
de inputs fuera de rango.

### F1 - Corte vertical: dos pilotos en un Nodo

Una sala de 2 jugadores, Nodo fijo, servidor autoritativo, movimiento, fuego,
colisiones, un jefe, hazards y resultado sin guardado persistente online.

Prueba: dos clientes con seeds iguales reciben el mismo estado compartido;
desconectar un cliente no detiene al otro; `check-all` del modo offline sigue
pasando; latencia simulada de 50/100/200 ms queda registrada.

### F2 - Co-op completo 2-4

Todos los Nodos, oleadas, guardianes, rutas, sello, puntuacion, rescate,
RELEE, CERO y ABISMO. HUD de grupo y reconexion de sala.

Prueba: campaña completa con 2 y 4 pilotos; cada regla de dificultad tiene
record separado; ninguna muerte o rescate modifica la partida local de un solo
jugador.

### F3 - Online estable

TLS, limites de socket, heartbeat, rate limit, logs de sala, metricas de tick,
reconexion, cierre ordenado y despliegue reproducible.

Prueba: soak test de varias horas, perdida de paquetes, jitter, dos regiones,
reinicio de proceso y ausencia de records falsos cuando la sala se interrumpe.

## Riesgos

- Convertir cada lectura de `state.player` puede romper targeting, dibujado,
  replay y rescate a la vez.
- Cientos de balas por snapshot pueden saturar ancho de banda; se necesitara
  cuantizacion, delta snapshots y eventos compactos antes de 4 jugadores.
- El RNG actual no es un replay de red completo porque mezcla flujo jugable y
  efectos.
- Un piloto ausente puede dejar un corredor bloqueado; la regla de abandono
  debe retirar su hitbox y sus proyectiles inmediatamente.
- CERO en grupo puede ser demasiado severo si la segunda muerte global cierra la
  incursion; requiere prueba de jugadores.
- El rescate compartido puede crear conflictos de chatarra y consentimiento.
- Render gratuito o un VPS barato no garantiza latencia ni disponibilidad.
- Sin autenticacion, los codigos de sala son adecuados para pruebas privadas,
  no para ranking publico.

## Preguntas para el usuario

1. En CERO co-op, la segunda muerte que cierra el Nodo debe contar entre todos
   los pilotos o por piloto?
2. El rescate de 160 debe ser un uso compartido por incursion o uno por piloto?
3. Se permite que un piloto muerto reaparezca mientras otro sigue vivo, o queda
   fuera hasta rescate?
4. El record co-op debe exigir exactamente 2-4 pilotos o aceptar cualquier
   tamano y guardarlo como metadato?
5. Para la primera demo, prefieres Render o un servidor local/VPS propio?
6. Debe existir invitacion por codigo sin cuenta, o login desde el primer corte?
7. Quieres que el co-op comparta una semilla fija para replay o solo autoridad
   del servidor sin replay exacto?
8. El versus queda fuera de O6a de forma definitiva o se reserva el protocolo
   para una fase posterior?

## Resumen y puerta de aprobacion

La ruta minima es co-op PvE, servidor autoritativo a 60 Hz, WebSocket con
`ws`, snapshots a 20 Hz, prediccion solo del piloto local, salas efimeras y
records separados. El modo offline permanece como camino de caida y no requiere
backend.

No se implemento nada. Esta arquitectura espera aprobacion antes de crear el
contrato de protocolo o el corte vertical.
