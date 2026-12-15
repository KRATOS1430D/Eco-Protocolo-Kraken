'use strict';

const assert = require('assert');
const { quantizeSnapshot, deltaSnapshot } = require('../relay');

function bytes(value) { return Buffer.byteLength(JSON.stringify(value), 'utf8'); }
function makeSnapshot(width, tick) {
  const players = Array.from({ length: 4 }, (_, i) => ({ id: 'p' + i, x: width * (i + 1) / 5 + tick * (i % 2 ? -0.7 : 0.8), y: 620 + i * 19 + tick * .4, vx: i - 1.5, vy: i % 2 ? -.8 : .6, shield: 1, lives: 3, alive: true }));
  const enemyBullets = Array.from({ length: 48 }, (_, i) => ({ id: 'b' + i, x: (i * 47 + tick * 2.1) % width, y: 80 + ((i * 31 + tick * 3.2) % 520), vx: i % 2 ? -1.2 : 1.4, vy: 2.8, r: 4 }));
  return quantizeSnapshot({ serverTick: tick, node: 1, phase: 2, boss: { defId: 1, hp: 800 - tick, maxHp: 960, phase: 2, x: width / 2 + tick * .2, y: 132, r: 70 }, players, enemyBullets, hazards: [{ lane: 1, x: width / 2, y: 400, width: width / 3, life: 1 }], items: [] });
}

const results = {};
for (const width of [1280, 390]) {
  let previous = null;
  let total = 0;
  let full = 0;
  let deltaCount = 0;
  for (let tick = 1; tick <= 20; tick++) {
    const current = makeSnapshot(width, tick);
    const encoded = deltaSnapshot(previous, current);
    const packet = { v: 1, type: 'snapshot', room: 'ABC123', playerId: 'p-host', clientTick: tick, payload: Object.assign(encoded, { serverTick: tick }) };
    const size = bytes(packet);
    total += size;
    if (encoded.mode === 'full') full = size;
    else deltaCount += 1;
    previous = current;
  }
  const deltaAverageBytes = Math.round((total - full) / deltaCount);
  const result = { width, fullBytes: full, deltaAverageBytes, savingsPct: Number(((1 - deltaAverageBytes / full) * 100).toFixed(2)), bytesPerSecond20Hz: total, kbps: Number((total * 8 / 1000).toFixed(2)) };
  results[width] = result;
  assert.strictEqual(deltaCount, 19);
  assert.ok(result.deltaAverageBytes < result.fullBytes);
  assert.ok(result.savingsPct > 15);
}
console.log('F2.2 bandwidth 4P:', JSON.stringify(results));
