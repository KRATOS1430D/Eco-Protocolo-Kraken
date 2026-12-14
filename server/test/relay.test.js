'use strict';

const assert = require('assert');
const { createRelayRoom } = require('../relay');

const room = createRelayRoom({ code: 'RELAY1', buildId: 'build-a' });
const host = room.addPlayer({ buildId: 'build-a', displayName: 'Host' });
assert.throws(() => room.addPlayer({ buildId: 'build-b', displayName: 'Wrong' }), /VERSION_MISMATCH/);
const guest = room.addPlayer({ buildId: 'build-a', displayName: 'Guest' });
room.setReady(host.id, true);
room.setReady(guest.id, true);
assert.strictEqual(room.status, 'playing');

const payload = { serverTick: 1, node: 1, phase: 1, boss: { hp: 900, phase: 1 }, enemyBullets: [], hazards: [], players: [] };
const snapshot = room.receiveSnapshot(host.id, payload);
assert.strictEqual(snapshot.type, 'snapshot');
assert.deepStrictEqual(snapshot.payload.boss, payload.boss);
assert.strictEqual(JSON.parse(JSON.stringify(snapshot)).payload.serverTick, 1);
assert.throws(() => room.receiveSnapshot(host.id, Object.assign({}, payload, { serverTick: 2 })), /SNAPSHOT_RATE_LIMIT/);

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
console.log('F2.2 relay: serializacion, build mismatch, pausa/reanudacion y rate limit OK');
