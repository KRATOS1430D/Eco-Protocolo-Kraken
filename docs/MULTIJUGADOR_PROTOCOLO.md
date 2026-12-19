# ECO - Protocolo Kraken: contrato multijugador F0

> **Contrato histórico de propuesta, supersedido por la implementación F3.** Sus restricciones y mensajes son contexto de diseño, no el protocolo operativo actual. Consulta `server/protocol.js`, `server/relay.js` y las pruebas del servidor antes de cambiar o documentar la red.

Version del protocolo: `eco-kraken-mp/1`

Estado: propuesta cerrada para aprobacion de F1. Fecha: 2026-12-14.

Este documento convierte `docs/MULTIJUGADOR_ARQUITECTURA.md` en un contrato de mensajes. No implementa red ni cambia el modo de un jugador.

## 1. Decisiones fijas de F0

- El primer corte es co-op PvE para 2-4 pilotos contra KRAKEN.
- Versus queda reservado en el protocolo, sin mensajes ni simulacion especifica en F1.
- CERO y ABISMO quedan fuera de F1. En una fase posterior tendran contador de muertes compartido por Nodo y RELEE devolvera a todos los muertos.
- En modos normales hay una vida/escudo por piloto segun la dificultad. El rescate es uno por incursion y compartido; conserva el coste normal de 160 de chatarra.
- Un piloto muerto reaparece tras 2.5 s fuera de pantalla en una posicion segura si al menos otro piloto sigue vivo.
- El record co-op admite grupos de 2-4 y guarda `groupSize` como metadato.
- La invitacion usa un codigo de sala; no hay cuenta ni login en F1.
- El servidor elige una semilla fija por incursion y es autoritativo. El replay exacto queda fuera de F1.
- El desarrollo empieza con servidor local. Render solo se considera despues de una version estable.
- Si falla la red, se ofrece el flujo individual offline; una incursion online parcial no se convierte silenciosamente en partida local.

## 2. Transporte, reloj y sincronizacion

- Transporte: WebSocket (`ws`). En local se usa `ws://`; en un despliegue publico se usa `wss://` con TLS.
- Hay una conexion por piloto. WebRTC, polling y lockstep entre clientes no forman parte de F1.
- El servidor simula a 60 Hz. Cada cliente puede enviar como maximo una entrada aplicada por tick.
- El servidor emite snapshots a 20 Hz, uno cada tres ticks de simulacion.
- El cliente interpola entidades remotas con un buffer de 100 ms. El piloto local puede predecir movimiento, disparo y dash, pero la posicion, dano, score y estado de jefe se corrigen desde el servidor.
- No hay rollback en F1: si llega una correccion, se hace reconciliacion suave hacia el snapshot autoritativo.
- Objetivo de latencia: RTT p50 menor de 100 ms y p95 menor de 180 ms. Sobre 200 ms se conserva la ultima entrada valida como maximo 120 ms; despues se aplica entrada neutra.
- `serverTick` es entero monotono por sala. No se acepta que el cliente fabrique tiempo, `dt`, posicion, dano, score, semilla o resultado.

## 3. Envoltorio comun

Todos los mensajes son un objeto JSON UTF-8 con esta forma exacta:

```json
{
  "v": 1,
  "type": "input",
  "id": "m-000042",
  "room": "K7M4QZ",
  "playerId": "p-3f91",
  "clientTick": 1842,
  "payload": {}
}
```

Campos obligatorios:

- `v`: entero `1`.
- `type`: cadena de mensaje registrada en este documento.
- `id`: cadena unica del emisor, de 1 a 32 caracteres ASCII; permite deduplicar mutaciones.
- `room`: codigo de seis letras/numeros en mayuscula; se excluyen `O`, `0`, `I` y `1`.
- `playerId`: cadena asignada por el servidor, salvo `room.create`, que usa `"pending"`.
- `clientTick`: entero no negativo del cliente. En mensajes sin reloj se envia `0`.
- `payload`: objeto JSON del mensaje.

El servidor ignora campos desconocidos solo despues de validarlos como JSON; registra una advertencia. La ausencia de un campo obligatorio, un tipo incorrecto o JSON invalido produce `error` y puede cerrar la conexion.

## 4. Mensajes cliente -> servidor

### `room.create`

Crea una sala y asigna al creador como primer piloto.

```json
{
  "v": 1,
  "type": "room.create",
  "id": "m-create-01",
  "room": "------",
  "playerId": "pending",
  "clientTick": 0,
  "payload": {
    "mode": "coop",
    "difficulty": "contencion",
    "runMode": "campana",
    "ship": "aguijon",
    "displayName": "P1"
  }
}
```

`mode` solo puede ser `coop`; `difficulty` en F1 solo `contencion` o `cerco`; `runMode` solo `campana`; `ship` debe existir y estar desbloqueada para esa partida. El codigo `room` se ignora al crear y el servidor lo genera.

### `room.join`

```json
{
  "v": 1,
  "type": "room.join",
  "id": "m-join-02",
  "room": "K7M4QZ",
  "playerId": "pending",
  "clientTick": 0,
  "payload": { "ship": "lince", "displayName": "P2" }
}
```

Rechaza la quinta conexion, una sala ya iniciada o una nave no permitida.

### `room.ready`

```json
{
  "v": 1,
  "type": "room.ready",
  "id": "m-ready-03",
  "room": "K7M4QZ",
  "playerId": "p-3f91",
  "clientTick": 0,
  "payload": { "ready": true }
}
```

El servidor inicia cuando hay 2-4 pilotos conectados y todos estan listos.

### `input`

```json
{
  "v": 1,
  "type": "input",
  "id": "m-input-1842",
  "room": "K7M4QZ",
  "playerId": "p-3f91",
  "clientTick": 1842,
  "payload": {
    "sequence": 1842,
    "moveX": 0.75,
    "moveY": -1,
    "fire": true,
    "focus": false,
    "dash": false
  }
}
```

`sequence` es un entero monotono por conexion y no se reutiliza; `moveX` y `moveY` son numeros en `[-1,1]`; `fire`, `focus` y `dash` son booleanos. El cliente no envia posicion, velocidad, dano, cooldown, score ni semilla. El `clientTick` puede estar como maximo 6 ticks atras o 2 por delante del ultimo tick recibido; fuera de ese rango se rechaza. `sequence` repetido produce `INPUT_SEQUENCE_REPLAY` y nunca vuelve a aplicar la entrada.

### `room.ping`

```json
{
  "v": 1,
  "type": "room.ping",
  "id": "m-ping-77",
  "room": "K7M4QZ",
  "playerId": "p-3f91",
  "clientTick": 1900,
  "payload": { "clientTimeMs": 1734182400123 }
}
```

Se limita a un ping cada 10 segundos. La respuesta es `room.pong`.

### `room.resume`

```json
{
  "v": 1,
  "type": "room.resume",
  "id": "m-resume-09",
  "room": "K7M4QZ",
  "playerId": "p-3f91",
  "clientTick": 2010,
  "payload": {
    "resumeToken": "rt-2f8c...",
    "lastServerTick": 2002,
    "lastEventId": 118
  }
}
```

Solo es valido durante la ventana de reconexion de 30 s y para la misma sala y piloto.

### `room.leave`

```json
{
  "v": 1,
  "type": "room.leave",
  "id": "m-leave-10",
  "room": "K7M4QZ",
  "playerId": "p-3f91",
  "clientTick": 2110,
  "payload": { "reason": "menu" }
}
```

`reason` es `menu`, `network` o `closed`. Una desconexion abrupta se trata como `network` y conserva el puesto durante 30 s.

## 5. Mensajes servidor -> cliente

### `room.created`

```json
{
  "v": 1,
  "type": "room.created",
  "id": "s-000001",
  "room": "K7M4QZ",
  "playerId": "p-3f91",
  "clientTick": 0,
  "payload": {
    "mode": "coop",
    "difficulty": "contencion",
    "seed": 4815162342,
    "resumeToken": "rt-2f8c...",
    "maxPlayers": 4,
    "status": "waiting"
  }
}
```

La semilla es informativa para identificar la incursion; el cliente no puede cambiarla.

### `room.joined`

```json
{
  "v": 1,
  "type": "room.joined",
  "id": "s-000002",
  "room": "K7M4QZ",
  "playerId": "p-82ab",
  "clientTick": 0,
  "payload": {
    "players": [
      { "id": "p-3f91", "displayName": "P1", "ship": "aguijon", "ready": true },
      { "id": "p-82ab", "displayName": "P2", "ship": "lince", "ready": false }
    ],
    "status": "waiting"
  }
}
```

### `room.starting`

```json
{
  "v": 1,
  "type": "room.starting",
  "id": "s-000003",
  "room": "K7M4QZ",
  "playerId": "p-3f91",
  "clientTick": 0,
  "payload": { "startAtServerTick": 420, "countdownMs": 1500 }
}
```

### `snapshot`

Se emite 20 veces por segundo, cada tres ticks. Es la autoridad completa de la simulacion relevante para el cliente.

```json
{
  "v": 1,
  "type": "snapshot",
  "id": "s-snap-1842",
  "room": "K7M4QZ",
  "playerId": "p-3f91",
  "clientTick": 1842,
  "payload": {
    "serverTick": 1842,
    "seed": 4815162342,
    "node": 1,
    "phase": 2,
    "threat": 37,
    "sealBroken": true,
    "players": [
      { "id": "p-3f91", "x": 312.5, "y": 610, "vx": 0, "vy": -2, "shield": 1, "lives": 2, "alive": true, "ship": "aguijon", "buffs": [] },
      { "id": "p-82ab", "x": 714, "y": 632, "vx": 1, "vy": 0, "shield": 0, "lives": 1, "alive": true, "ship": "lince", "buffs": ["focus"] }
    ],
    "boss": { "id": "n1", "hp": 420, "maxHp": 1000, "phase": 2, "weakPoint": "open" },
    "enemies": [{ "id": "e-44", "kind": "shooter", "x": 450, "y": 180, "hp": 12 }],
    "enemyBullets": [{ "id": "b-920", "x": 500, "y": 420, "vx": 0, "vy": 4, "kind": "aimed" }],
    "hazards": [{ "id": "h-8", "kind": "lane", "lane": 2, "state": "warning", "ttlTicks": 18 }],
    "powerups": [],
    "scoreShared": 12800,
    "rescueUsed": false,
    "runStatus": "playing"
  }
}
```

IDs de entidades son estables durante la incursion. El cliente elimina una entidad cuando deja de aparecer en un snapshot autoritativo.

### `event`

Los eventos son transiciones discretas que no deben perderse entre snapshots.

```json
{
  "v": 1,
  "type": "event",
  "id": "s-event-119",
  "room": "K7M4QZ",
  "playerId": "p-3f91",
  "clientTick": 1845,
  "payload": {
    "eventId": 119,
    "serverTick": 1845,
    "kind": "player.respawn",
    "data": { "playerId": "p-82ab", "x": 640, "y": 660, "safe": true }
  }
}
```

Los `kind` de F1 son `player.join`, `player.leave`, `player.hit`, `player.death`, `player.respawn`, `boss.phase`, `boss.weak_break`, `hazard.open`, `hazard.close`, `powerup.spawn`, `rescue.used`, `node.end`, `connection.degraded` y `run.interrupted`. `relee` queda reservado para la futura inclusion de CERO/ABISMO.

### `room.pong`

```json
{
  "v": 1,
  "type": "room.pong",
  "id": "s-pong-77",
  "room": "K7M4QZ",
  "playerId": "p-3f91",
  "clientTick": 1900,
  "payload": { "clientTimeMs": 1734182400123, "serverTimeMs": 1734182400144, "serverTick": 1900 }
}
```

### `run.end`

```json
{
  "v": 1,
  "type": "run.end",
  "id": "s-end-01",
  "room": "K7M4QZ",
  "playerId": "p-3f91",
  "clientTick": 36000,
  "payload": {
    "outcome": "victory",
    "reason": "node_complete",
    "node": 1,
    "scoreShared": 94200,
    "players": [
      { "id": "p-3f91", "scorePersonal": 47100, "alive": true },
      { "id": "p-82ab", "scorePersonal": 47100, "alive": true }
    ],
    "sealBroken": false,
    "groupSize": 2,
    "recordEligible": true,
    "recordKey": "records.coop.contencion"
  }
}
```

El servidor es el unico que decide `recordEligible`. Una interrupcion, violacion, desconexion definitiva o incursion sin terminar no escribe record co-op.

### `room.resumed`

```json
{
  "v": 1,
  "type": "room.resumed",
  "id": "s-resume-12",
  "room": "K7M4QZ",
  "playerId": "p-3f91",
  "clientTick": 2011,
  "payload": { "accepted": true, "replayedEvents": 3, "snapshotRequired": true }
}
```

Tras este mensaje se envia un snapshot completo, aunque el cliente haya pedido solo eventos.

### `error`

```json
{
  "v": 1,
  "type": "error",
  "id": "s-error-04",
  "room": "K7M4QZ",
  "playerId": "p-3f91",
  "clientTick": 1842,
  "payload": {
    "code": "INPUT_TICK_OUT_OF_RANGE",
    "message": "clientTick fuera de la ventana permitida",
    "retryable": false,
    "relatedMessageId": "m-input-1842"
  }
}
```

Codigos minimos: `BAD_VERSION`, `BAD_MESSAGE`, `ROOM_NOT_FOUND`, `ROOM_FULL`, `ROOM_STARTED`, `SHIP_NOT_ALLOWED`, `NOT_READY`, `INPUT_RATE_LIMIT`, `INPUT_TICK_OUT_OF_RANGE`, `INPUT_SEQUENCE_REPLAY`, `RESUME_EXPIRED`, `SERVER_BUSY` y `RUN_INTERRUPTED`.

## 6. Limites de tamano y frecuencia

| Elemento | Limite F1 |
|---|---:|
| Mensaje normal de cliente | 2 KiB |
| Mensaje absoluto aceptado | 8 KiB |
| `input` | 30 mensajes/s como maximo; 1 aplicado por tick |
| `room.ping` | 1 cada 10 s |
| Crear/unirse | 3 intentos/min por IP |
| Snapshot | 256 KiB sin comprimir; objetivo F1 menor de 32 KiB |
| Eventos | 128 por tick y 4096 pendientes por reconexion |
| Jugadores por sala | 2 a 4 |
| Codigo de sala | 6 caracteres |
| Reconexion | 30 s desde la perdida |
| Sala esperando | 10 min sin actividad |
| Sala jugando | 30 s despues de perder todos los sockets |

Un mensaje sobre 8 KiB se cierra con codigo WebSocket 1009. JSON invalido genera `BAD_MESSAGE`. Las mutaciones con el mismo `id` no se ejecutan dos veces: se devuelve el resultado cacheado o `INPUT_SEQUENCE_REPLAY` segun el tipo.

## 7. Validacion autoritativa del servidor

En cada mensaje el servidor valida, en este orden:

1. JSON, version, `type`, tamano, `room`, pertenencia y formato de `playerId`.
2. Tipos y rangos del `payload`; los booleanos no aceptan numeros ni cadenas.
3. Secuencia de `id` y ventana de `clientTick`; no se re-aplican entradas antiguas.
4. Estado de la sala: esperando, iniciando, jugando, finalizada o interrumpida.
5. Movimiento: velocidad, aceleracion, limites del campo, dash y cooldown; la posicion recibida del cliente no es una entrada valida.
6. Fuego, focus, poderes y cooldowns contra el estado autoritativo.
7. Colisiones de jugador, jefe, enemigos, balas y hazards en el tick del servidor.
8. Dano, escudo, invulnerabilidad, vidas, muerte, reaparicion y el unico rescate compartido.
9. Drops, score personal y `scoreShared`; el cliente no puede concederlos.
10. Nodo, fase, sello, cierre de incursion y elegibilidad del record.

La semilla se genera en el servidor y se usa para la simulacion. El cliente solo renderiza y predice su input. Toda correccion se entrega mediante `snapshot` y, para transiciones, `event`.

## 8. Reconexion y caida a offline

### Reconexion

- En espera, una perdida de conexion conserva la sala 30 s. El creador no tiene autoridad especial: es solo un piloto con una interfaz de anfitrion.
- Durante la partida se conserva el estado del piloto desconectado durante 30 s. Al volver con `room.resume`, se reenvian eventos pendientes y un snapshot completo.
- Al agotarse la ventana, el piloto se marca abandonado, deja de tener hitbox y no puede causar victoria ni derrota. Los demas pueden continuar si queda al menos un piloto vivo.
- Si todos los sockets desaparecen, la simulacion se congela 30 s. Si nadie vuelve, se emite `run.interrupted` y no se guarda record.

### Caida a modo offline

La interfaz puede detectar que el servidor local no esta disponible y ofrecer iniciar una nueva partida individual con el flujo actual (`NK.state`, `NK.input`, guardado y HUD de un jugador). No se reutiliza una incursion online parcial, no se copia su score y no se crea `records.coop`. El usuario debe aceptar explicitamente el cambio.

## 9. Dependencias, coste, hosting y licencia

| Pieza | Uso | Coste F1 | Hosting | Licencia / caida |
|---|---|---:|---|---|
| Node.js LTS | proceso del servidor local | 0 USD | equipo del desarrollador | MIT; si no esta disponible, no se inicia online y se ofrece offline |
| `ws` | WebSocket servidor/cliente | 0 USD de licencia | junto al proceso Node | MIT; si falla, no se sustituye por polling en F1: offline |
| Render (posterior) | publicar el servidor estable | plan pequeno publicado desde 6 USD/mes; no se usa en F1 | Render Web Service | usar solo tras estabilidad; si cae, servidor local/offline |

F1 no introduce Redis, Postgres, cuentas, dominio ni servicio de matchmaking. El servidor local no requiere TLS. Un despliegue publico requerira `wss`, dominio y certificado, que se presupuestan en la fase de hosting. Referencias de coste/licencia: [precios de Render](https://render.com/pricing) y [repositorio MIT de `ws`](https://github.com/websockets/ws).

## 10. Pruebas de contrato F0

Antes de implementar F1, el arnes del servidor debe demostrar:

- Crear sala, unir dos a cuatro pilotos, rechazar al quinto y comenzar solo con todos listos.
- Rechazar version, JSON, tipos, rangos, nave, codigo y sala invalidos.
- Aceptar entradas dentro de la ventana de ticks, deduplicar `id` y aplicar el limite de frecuencia.
- Producir 20 snapshots por segundo a partir de 60 ticks por segundo.
- Mantener la misma semilla y el mismo resultado autoritativo para todos los clientes de una sala.
- Entregar `eventId` monotono sin duplicados al reanudar y rechazar token expirado.
- Ejecutar muerte, reaparicion segura a 2.5 s, rescate unico y fin sin guardar record en una interrupcion.
- Mantener intacto el flujo offline y no crear `records.coop` en modo individual.

## Cierre de F0

El contrato `eco-kraken-mp/1` queda documentado para revision. No se han tocado `js/`, `css/`, `index.html`, `tools/` ni `dist/`. F1 (servidor local y dos pilotos en un Nodo) empieza solo despues de la aprobacion explicita de este documento.
