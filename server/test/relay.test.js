'use strict';

const assert = require('assert');
const { createRelayRoom, quantizeSnapshot, deltaSnapshot, MAX_PLAYERS } = require('../relay');

const room = createRelayRoom({ code: 'RELAY1', buildId: 'build-a' });
const host = room.addPlayer({ buildId: 'build-a', displayName: 'Host' });
assert.throws(() => room.addPlayer({ buildId: 'build-b', displayName: 'Wrong' }), /VERSION_MISMATCH/);
const guest = room.addPlayer({ buildId: 'build-a', displayName: 'Guest' });
const guest3 = room.addPlayer({ buildId: 'build-a', displayName: 'Guest 3' });
const guest4 = room.addPlayer({ buildId: 'build-a', displayName: 'Guest 4' });
assert.strictEqual(MAX_PLAYERS, 4);
room.setReady(host.id, true);
room.setReady(guest.id, true);
room.setReady(guest3.id, true);
room.setReady(guest4.id, true);
assert.strictEqual(room.status, 'playing');

const ceroRoom = createRelayRoom({ code: 'CERO01', buildId: 'build-cero', difficulty: 'cero' });
const ceroHost = ceroRoom.addPlayer({ buildId: 'build-cero', difficulty: 'cero' });
assert.strictEqual(ceroRoom.difficulty, 'cero');
assert.throws(() => ceroRoom.addPlayer({ buildId: 'build-cero', difficulty: 'maximo' }), /DIFFICULTY_MISMATCH/);

const payload = { serverTick: 1, node: 1, phase: 1, boss: { hp: 900, phase: 1 }, enemyBullets: [], hazards: [], players: [] };
const snapshot = room.receiveSnapshot(host.id, payload);
assert.strictEqual(snapshot.type, 'snapshot');
assert.strictEqual(snapshot.payload.mode, 'full');
assert.deepStrictEqual(snapshot.payload.snapshot.boss, payload.boss);
assert.strictEqual(JSON.parse(JSON.stringify(snapshot)).payload.serverTick, 1);
assert.throws(() => room.receiveSnapshot(host.id, Object.assign({}, payload, { serverTick: 2 })), /SNAPSHOT_RATE_LIMIT/);

// Un invitado que entra o reconecta con la partida en curso no tiene base para
// los deltas: el siguiente snapshot debe viajar completo o su pantalla se
// quedaria congelada para siempre.
const lateRoom = createRelayRoom({ code: 'LATE01', buildId: 'build-a' });
const lateHost = lateRoom.addPlayer({ buildId: 'build-a', displayName: 'Host' }, { fake: 'host-socket' });
const lateGuest = lateRoom.addPlayer({ buildId: 'build-a', displayName: 'G1' }, { fake: 'g1-socket' });
const realNow = Date.now;
let fakeNow = realNow() + 1000;
Date.now = () => fakeNow;
try {
  assert.strictEqual(lateRoom.receiveSnapshot(lateHost.id, { serverTick: 1, players: [] }).payload.mode, 'full');
  fakeNow += 40;
  assert.strictEqual(lateRoom.receiveSnapshot(lateHost.id, { serverTick: 2, players: [] }).payload.mode, 'delta');
  lateRoom.addPlayer({ buildId: 'build-a', displayName: 'G2' }, { fake: 'g2-socket' });
  fakeNow += 40;
  const lateSnapshot = lateRoom.receiveSnapshot(lateHost.id, { serverTick: 3, players: [] });
  assert.strictEqual(lateSnapshot.payload.mode, 'full', 'el invitado tardio recibe un snapshot completo');
  assert.deepStrictEqual(lateSnapshot.payload.snapshot.players, []);
  fakeNow += 40;
  assert.strictEqual(lateRoom.receiveSnapshot(lateHost.id, { serverTick: 4, players: [] }).payload.mode, 'delta');
  // La reconexion del mismo piloto tambien exige un snapshot completo.
  lateGuest.disconnectedAt = fakeNow;
  assert.ok(lateRoom.resume(lateGuest.id, lateGuest.resumeToken, 'build-a'));
  fakeNow += 40;
  assert.strictEqual(lateRoom.receiveSnapshot(lateHost.id, { serverTick: 5, players: [] }).payload.mode, 'full');
  // Recuperacion de un delta perdido: el invitado pide completo y el relay le
  // sirve el ultimo payload sin esperar reconexion.
  fakeNow += 40;
  assert.strictEqual(lateRoom.receiveSnapshot(lateHost.id, { serverTick: 6, players: [] }).payload.mode, 'delta');
  assert.strictEqual(lateRoom.requestFullSnapshot(lateGuest.id), true);
  assert.strictEqual(lateRoom.requestFullSnapshot(lateGuest.id), false, 'rate limit de 1 s');
  const recovered = lateRoom.snapshotFor(lateGuest.id);
  assert.strictEqual(recovered.payload.mode, 'full');
  assert.strictEqual(recovered.payload.snapshot.serverTick, 6);
  fakeNow += 40;
  assert.strictEqual(lateRoom.receiveSnapshot(lateHost.id, { serverTick: 7, players: [] }).payload.mode, 'full');
} finally {
  Date.now = realNow;
}

const quantized = quantizeSnapshot({ players: [{ x: 12.7, y: 4.2, vx: -2.8, vy: 0.1 }] });
assert.deepStrictEqual(quantized.players[0], { x: 13, y: 4, vx: -3, vy: 0 });
const delta = deltaSnapshot({ serverTick: 1, players: [{ x: 12, y: 4 }] }, { serverTick: 2, players: [{ x: 13, y: 4 }] });
assert.strictEqual(delta.changes.players.entities, true);
assert.deepStrictEqual(delta.changes.players.patch[0], { id: '0', fields: { x: 13 } });

const pause = room.setPaused(host.id, true, 'host-hidden');
assert.strictEqual(pause.type, 'room.paused');
assert.strictEqual(room.paused, true);
const resuming = room.setPaused(host.id, false, 'host-visible');
assert.strictEqual(resuming.type, 'room.resuming');
let resumed = false;
for (let i = 0; i < 90; i++) for (const event of room.tick()) if (event.type === 'room.resumed') resumed = true;
assert.strictEqual(resumed, true);
assert.strictEqual(room.paused, false);

for (let i = 0; i < 40; i++) room.forwardInput(guest.id, { clientTick: i, payload: { sequence: i + 1, moveX: 0, moveY: 0, fire: false, focus: false, dash: false } });
assert.throws(() => room.forwardInput(guest.id, { clientTick: 41, payload: { sequence: 41, moveX: 0, moveY: 0, fire: false, focus: false, dash: false } }), /INPUT_RATE_LIMIT/);

// El rate limit es por invitado: tres pilotos pueden enviar a 30 Hz sin
// consumir la cuota de los demas.
const fairRoom = createRelayRoom({ code: 'FAIR01', buildId: 'build-fair' });
fairRoom.addPlayer({ buildId: 'build-fair' });
const fairGuests = [0, 1, 2].map((index) => fairRoom.addPlayer({ buildId: 'build-fair', displayName: 'G' + index }));
const inputMessage = (sequence) => ({ clientTick: sequence, payload: { sequence, moveX: 0, moveY: 0, fire: false, focus: false, dash: false } });
for (const fairGuest of fairGuests) {
  for (let i = 0; i < 40; i++) fairRoom.forwardInput(fairGuest.id, inputMessage(i));
}
assert.throws(() => fairRoom.forwardInput(fairGuests[0].id, inputMessage(41)), /INPUT_RATE_LIMIT/);

const departing = fairGuests[2];
fairRoom.removeConnection(departing.id);
departing.disconnectedAt = Date.now() - 30001;
assert.strictEqual(fairRoom.pruneDisconnected(), 1);
assert.strictEqual(fairRoom.players.has(departing.id), false);
assert.strictEqual(fairRoom.addPlayer({ buildId: 'build-fair' }).role, 'guest');
const routeChoice = room.forwardRouteChoice(guest.id, { clientTick: 50, payload: { sequence: 2, choice: 'safe' } });
assert.strictEqual(routeChoice.type, 'host.route');
assert.strictEqual(routeChoice.playerId, guest.id);
assert.strictEqual(routeChoice.payload.choice, 'safe');
assert.throws(() => room.forwardRouteChoice(guest.id, { clientTick: 51, payload: { choice: 'nope' } }), /BAD_ROUTE_CHOICE/);
assert.throws(() => room.forwardRouteChoice(host.id, { clientTick: 51, payload: { choice: 'safe' } }), /HOST_INPUT_LOCAL_ONLY/);
const telemetry = room.forwardTelemetry(guest.id, { clientTick: 60, payload: { kind: 'safe', x: 10.4, y: 20.6 } });
assert.strictEqual(telemetry.type, 'telemetry');
assert.deepStrictEqual(telemetry.payload, { kind: 'safe', x: 10, y: 21 });
assert.throws(() => room.forwardTelemetry(guest.id, { payload: { kind: 'alert', x: 1, y: 2 } }), /TELEMETRY_RATE_LIMIT/);
assert.throws(() => room.forwardTelemetry(guest.id, { payload: { kind: 'nope', x: 1, y: 2 } }), /BAD_TELEMETRY/);
assert.throws(() => room.forwardTelemetry(guest.id, { payload: { kind: 'safe', x: 'a', y: 2 } }), /BAD_TELEMETRY/);
const emote = room.forwardTelemetry(guest4.id, { clientTick: 70, payload: { kind: 'emote', emote: 'water', x: 1, y: 2 } });
assert.strictEqual(emote.payload.kind, 'emote');
assert.strictEqual(emote.payload.emote, 'water');
assert.throws(() => room.forwardTelemetry(guest4.id, { payload: { kind: 'emote', emote: 'carry', x: 1, y: 2 } }), /TELEMETRY_RATE_LIMIT/);
assert.throws(() => room.forwardTelemetry(guest4.id, { payload: { kind: 'emote', emote: 'nope', x: 1, y: 2 } }), /BAD_TELEMETRY/);
console.log('F2.2 relay: serializacion, build mismatch, pausa/reanudacion, ruta, telemetria y rate limit OK');
