# F1 Multijugador local Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Native execution in this session, task-by-task.

**Goal:** Entregar un corte vertical local de dos pilotos en Nodo 1, con protocolo `eco-kraken-mp/1`, servidor autoritativo minimo y modo individual intacto.

**Architecture:** `server/` contiene una sala WebSocket pequeña que valida mensajes, mantiene dos jugadores y emite snapshots. El cliente usa una capa `state.player` lista-compatible: el indice 0 conserva los accesos legacy y los jugadores remotos se dibujan/actualizan desde snapshots. El targeting dirigido consulta pilotos vivos sin tocar records, guardado ni economia.

**Tech Stack:** Node.js LTS, `ws` MIT, JavaScript ES2020, assert de Node para pruebas.

**Spec:** `docs/superpowers/specs/2026-12-14-multiplayer-f1-design.md`

## Global Constraints

- Solo CONTENCION, Nodo 1 (VIGIA), dos pilotos maximo.
- Servidor local por codigo; sin cuentas, records, CERO/ABISMO ni Taller.
- No tocar build del juego ni `dist/`; no tocar records, guardado ni economia.
- El modo de un jugador debe seguir funcionando exactamente igual.

## Review Focus

- Entrada duplicada o fuera de tick: debe rechazarse sin mutar estado.
- Quinta conexion: debe rechazarse sin desplazar a los dos pilotos.
- Reconexion dentro/fuera de 30 s: debe reanudar o fallar de forma explicita.
- Piloto muerto: no puede ser elegido como target.
- Carga del juego sin `mp`: debe conservar el flujo individual.

### Task 1: Server room and protocol tests

**Files:**
- Create: `server/package.json`, `server/index.js`, `server/protocol.js`
- Test: `server/test/protocol.test.js`

**Interfaces:** `createRoom()`, `joinRoom(code, player)`, `handleMessage(room, connection, message)`, `room.snapshot()`. Messages follow `eco-kraken-mp/1`; room capacity is 2; snapshots are 20 Hz from a 60 Hz tick loop.

- [ ] Test create/join/input/snapshot/reconnect and invalid fifth join.
- [ ] Implement validation, room code, sequence/tick checks, 30 s resume token and minimal snapshot.
- [ ] Run `node server/test/protocol.test.js`.

### Task 2: Player-list compatibility and targeting

**Files:**
- Modify: `js/core.js`, `js/entities.js`, `js/bosses.js`, `js/director.js`

**Interfaces:** `NK.players.local()`, `NK.players.alive()`, `NK.players.target(x, y)`, `NK.players.attachLegacyAliases(list)`.

- [ ] Add list state with index 0 local and compatibility accessors.
- [ ] Update player creation/update to preserve single-player behavior and accept per-player input objects.
- [ ] Route boss/enemy directed targeting through alive-player selection; fallback remains local player.
- [ ] Run `node --check` on every modified JS file.

### Task 3: Multiplayer client and rendering

**Files:**
- Create: `js/multiplayer.js`
- Modify: `index.html`, `js/interface.js`

**Interfaces:** `NK.multiplayer.startHost()`, `NK.multiplayer.join(code)`, `NK.multiplayer.stop()`, `NK.multiplayer.applySnapshot(snapshot)`.

- [ ] Add opt-in `?mp=host` / `?mp=CODE` UI with generated code and connection status.
- [ ] Send local input with sequence and client tick; apply snapshots to remote pilots.
- [ ] Draw remote pilots without changing HUD/records/save paths.
- [ ] Run two-browser manual smoke with local server.

### Task 4: Headless harness and final verification

**Files:**
- Create: `server/test/headless-two-pilots.test.js`
- Modify: `docs/SESIONES.md`

- [ ] Assert two independent inputs, alive-target selection, snapshot cadence and reconnection.
- [ ] Run `node server/test/protocol.test.js`, `node server/test/headless-two-pilots.test.js`, `node --check` for touched JS and `node tools/check-all.js`.
- [ ] Record exact outputs and remaining manual browser check.
