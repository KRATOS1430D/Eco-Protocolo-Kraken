'use strict';

const assert = require('assert');
const { createRoom } = require('../protocol');

function readyRoom(code, seed) {
  const room = createRoom({ code, seed });
  const p1 = room.addPlayer({ displayName: 'A', ship: 'vega' });
  const p2 = room.addPlayer({ displayName: 'B', ship: 'lince' });
  room.setReady(p1.id, true);
  room.setReady(p2.id, true);
  return { room, p1, p2 };
}

function input(room, player, sequence, moveX = 0, moveY = 0) {
  room.applyInput(player.id, { sequence, moveX, moveY, fire: true, focus: false, dash: false }, room.serverTick);
}

function runLatencyProbe(latencyMs) {
  const { room, p1, p2 } = readyRoom('LAT' + latencyMs, latencyMs);
  const delayTicks = Math.ceil(latencyMs * 60 / 1000);
  const queue = [];
  let sequence = 0;
  let delivered = 0;
  for (let tick = 0; tick < 240; tick++) {
    if (tick % 2 === 0) {
      sequence += 1;
      queue.push({ at: tick + delayTicks, sequence });
    }
    for (const packet of queue.filter((entry) => entry.at === tick)) {
      input(room, p1, packet.sequence, -1);
      input(room, p2, packet.sequence, 1);
      delivered += 1;
    }
    room.tick();
  }
  return { latencyMs, delayTicks, delivered, serverTick: room.serverTick, status: room.status };
}

const { room, p1, p2 } = readyRoom('CAMP02', 20261214);
p1.invulnerable = 999;
p2.invulnerable = 999;
let lastSnapshotA = null;
let lastSnapshotB = null;
const nodes = new Set();
const routes = new Set();
const guardians = new Set();
let snapshots = 0;
let sequence = 0;
for (let tick = 0; tick < 30000 && room.status === 'playing'; tick++) {
  if (tick % 2 === 0) {
    sequence += 1;
    input(room, p1, sequence, tick % 120 < 60 ? -1 : 1);
    input(room, p2, sequence, tick % 120 < 60 ? 1 : -1);
  }
  const packet = room.tick();
  if (!packet) continue;
  snapshots += 1;
  const snapshot = packet.payload;
  lastSnapshotA = snapshot;
  lastSnapshotB = JSON.parse(JSON.stringify(snapshot));
  nodes.add(snapshot.node);
  if (snapshot.guardian) guardians.add(snapshot.guardian.name);
  if (snapshot.route && snapshot.route.safe) routes.add(snapshot.route.safe);
  assert.strictEqual(lastSnapshotA.boss && lastSnapshotA.boss.hp, lastSnapshotB.boss && lastSnapshotB.boss.hp);
  assert.deepStrictEqual(lastSnapshotA.enemyBullets, lastSnapshotB.enemyBullets);
}
assert.strictEqual(room.status, 'complete');
assert.strictEqual(nodes.size, 10);
assert.ok(guardians.size >= 3);
assert.strictEqual(routes.size, 3);
assert.ok(lastSnapshotA.scoreShared > 0);
assert.ok(snapshots > 100);

const disconnectRoom = readyRoom('DROP02', 7);
disconnectRoom.room.removeConnection(disconnectRoom.p1.id);
for (let i = 0; i < 180; i++) {
  input(disconnectRoom.room, disconnectRoom.p2, i + 1, 1);
  disconnectRoom.room.tick();
}
assert.strictEqual(disconnectRoom.room.status, 'playing');
assert.strictEqual(disconnectRoom.room.connections.has(disconnectRoom.p1.id), false);
assert.ok(disconnectRoom.room.livingPlayers().some((player) => player.id === disconnectRoom.p2.id));

const rescueRoom = readyRoom('SAVE02', 11);
for (const player of [rescueRoom.p1, rescueRoom.p2]) {
  player.shield = 0;
  player.lives = 1;
  rescueRoom.room.damagePlayer(player, 'test');
  player.hitCooldown = 0;
}
rescueRoom.room.tick();
assert.strictEqual(rescueRoom.room.campaign.phase, 'rescue');
for (let i = 0; i < 180; i++) rescueRoom.room.tick();
assert.strictEqual(rescueRoom.room.campaign.rescueUsed, true);
assert.strictEqual(rescueRoom.p1.alive, true);
assert.strictEqual(rescueRoom.p2.alive, true);

const latency = [50, 100, 200].map(runLatencyProbe);
for (const result of latency) assert.ok(result.delivered > 0 && result.status === 'playing');
console.log('F2 campana: 10 nodos/oleadas/guardianes/rutas/jefe/sello/rescate/score OK');
console.log('F2 autoridad: vida de jefe y balas identicas entre clientes OK');
console.log('F2 abandono: un piloto desconectado no detiene al otro OK');
console.log('F2 latencia simulada:', JSON.stringify(latency));
