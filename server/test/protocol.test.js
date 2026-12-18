'use strict';

const assert = require('assert');
const { createRoom, SNAPSHOT_EVERY, RESUME_MS } = require('../protocol');

const room = createRoom({ code: 'K7M4QZ', seed: 42 });
const p1 = room.addPlayer({ displayName: 'P1', ship: 'vega' });
assert.strictEqual(room.players.size, 1);
const p2 = room.addPlayer({ displayName: 'P2', ship: 'lince' });
assert.strictEqual(room.players.size, 2);
assert.throws(() => room.addPlayer({}), /ROOM_FULL/);
room.setReady(p1.id, true);
room.setReady(p2.id, true);
assert.strictEqual(room.status, 'playing');
room.applyInput(p1.id, { sequence: 1, moveX: 1, moveY: 0, fire: true, focus: false, dash: false }, 0);
assert.throws(() => room.applyInput(p1.id, { sequence: 1, moveX: 0, moveY: 0, fire: false, focus: false, dash: false }, 0), /INPUT_SEQUENCE_REPLAY/);
for (let i = 0; i < SNAPSHOT_EVERY; i++) room.tick();
const snapshot = room.snapshot();
assert.strictEqual(snapshot.type, 'snapshot');
assert.strictEqual(snapshot.payload.players.length, 2);
let snapshotsAtSixtyHz = 0;
for (let i = 0; i < 60; i++) {
  if (room.tick()) snapshotsAtSixtyHz += 1;
}
assert.strictEqual(snapshotsAtSixtyHz, 20);
room.removeConnection(p2.id);
assert(room.resume(p2.id, p2.resumeToken, room.serverTick));
const expiredRoom = createRoom({ code: 'EXPIRE', seed: 7 });
const expiredPlayer = expiredRoom.addPlayer({ displayName: 'Expired' });
expiredRoom.removeConnection(expiredPlayer.id);
expiredPlayer.disconnectedAt = Date.now() - RESUME_MS - 1;
assert.strictEqual(expiredRoom.pruneDisconnected(), 1);
assert.strictEqual(expiredRoom.players.size, 0);
console.log('F1 protocolo: crear/unir/input/snapshot/reconexion OK');
