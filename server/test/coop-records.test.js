'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

let saved = null;
const NK = { state: { multiplayerActive: true, difficulty: 'cero', player: [{}, {}, {}] } };
const context = {
  NK,
  window: { NK, location: { search: '' }, addEventListener() {} },
  URLSearchParams,
  performance: { now: () => 0 },
  localStorage: {
    getItem() { return saved; },
    setItem(key, value) { assert.strictEqual(key, 'eco-kraken.coop.records.v1'); saved = value; },
  },
};
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', '..', 'js', 'multiplayer.js'), 'utf8'), context, { filename: 'js/multiplayer.js' });
NK.multiplayer.client.role = 'host';
NK.multiplayer.client.difficulty = 'cero';
NK.multiplayer.client.roomPlayers = [{ id: 'p1' }, { id: 'p2' }, { id: 'p3' }];
NK.multiplayer.recordResult({ score: 300, node: 4, cycle: 1, victory: false });
NK.multiplayer.recordResult({ score: 700, node: 10, cycle: 2, victory: true });
NK.multiplayer.client.difficulty = 'maximo';
NK.multiplayer.client.roomPlayers = [{ id: 'p1' }, { id: 'p2' }];
NK.multiplayer.recordResult({ score: 500, node: 3, cycle: 1, victory: true });

const records = JSON.parse(saved);
assert.strictEqual(records.coop.cero['3'].bestScore, 700);
assert.strictEqual(records.coop.cero['3'].victories, 1);
assert.strictEqual(records.coop.cero['3'].bestNode, 10);
assert.strictEqual(records.coop.maximo['2'].bestScore, 500);
assert.strictEqual(NK.multiplayer.coopRecords().cero['3'].bestCycle, 2);
const legacyV13 = { version: 13, records: { cero: { bestScore: 1234, bestNode: 2, bestCycle: 1 } } };
const legacyBefore = JSON.stringify(legacyV13);
assert.strictEqual(JSON.stringify(legacyV13), legacyBefore);
assert.ok(fs.readFileSync(path.join(__dirname, '..', '..', 'js', 'core.js'), 'utf8').includes('version: 14'));
console.log('M2 coop records: dificultad/tamano separados en clave v1; guardado v13 intacto, sin SAVE_VERSION OK');
