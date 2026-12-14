'use strict';

const assert = require('assert');
const { createRoom } = require('../protocol');

const room = createRoom({ code: 'HEAD02', seed: 99 });
const a = room.addPlayer({ displayName: 'A' });
const b = room.addPlayer({ displayName: 'B' });
room.setReady(a.id, true); room.setReady(b.id, true);
room.applyInput(a.id, { sequence: 1, moveX: -1, moveY: 0, fire: true, focus: false, dash: false }, 0);
room.applyInput(b.id, { sequence: 1, moveX: 1, moveY: 0, fire: false, focus: true, dash: false }, 0);
for (let i = 0; i < 60; i++) room.tick();
const snap = room.snapshot();
assert.notStrictEqual(snap.payload.players[0].x, snap.payload.players[1].x);
assert.strictEqual(snap.payload.players.filter((p) => p.alive).length, 2);
assert.strictEqual(snap.payload.nodeName, 'VIGIA');
assert.ok(['waves', 'guardian', 'boss'].includes(snap.payload.phase));
const authority = snap.payload.boss || snap.payload.guardian;
if (authority) assert.ok(Number.isFinite(authority.x) && Number.isFinite(authority.y));
assert.ok(Array.isArray(snap.payload.enemyBullets));
assert.ok(Array.isArray(snap.payload.hazards));
assert.ok(Array.isArray(snap.payload.items));
room.removeConnection(a.id);
assert(room.resume(a.id, a.resumeToken, room.serverTick));
console.log('F1 headless: dos pilotos/input independiente/snapshot/reconexion OK');
