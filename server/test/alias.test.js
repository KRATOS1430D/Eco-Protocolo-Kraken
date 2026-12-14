'use strict';

const assert = require('assert');
const fs = require('fs');
const vm = require('vm');

const source = fs.readFileSync(require.resolve('../../js/core.js'), 'utf8');
const start = source.indexOf('NK.players = {');
assert(start >= 0, 'NK.players no encontrado');
const open = source.indexOf('{', start);
let depth = 0;
let end = -1;
for (let i = open; i < source.length; i++) {
  if (source[i] === '{') depth += 1;
  if (source[i] === '}') {
    depth -= 1;
    if (depth === 0) { end = i + 1; break; }
  }
}
assert(end > open, 'objeto NK.players incompleto');
const players = vm.runInNewContext('(' + source.slice(open, end) + ')', {
  NK: {
    state: { player: null, playerInputs: [] },
    utils: { dist2: (x1, y1, x2, y2) => (x1 - x2) ** 2 + (y1 - y2) ** 2 },
  },
});

const local = { id: 'p-local', x: 10, y: 20, shipKey: 'vega', input: { moveX: 1 }, cooldowns: { dash: 1 }, alive: true };
const remote = { id: 'p-remote', x: 80, y: 20, shipKey: 'lince', input: { moveX: -1 }, cooldowns: { dash: 2 }, alive: true };
const list = players.attachLegacyAliases([local, remote]);
assert.strictEqual(list[0].id, 'p-local');
list.x = 44;
assert.strictEqual(local.x, 44);
assert.deepStrictEqual(local.input, { moveX: 1 });
assert.deepStrictEqual(local.cooldowns, { dash: 1 });
assert.strictEqual(remote.id, 'p-remote');
assert.strictEqual(remote.shipKey, 'lince');
assert.deepStrictEqual(remote.input, { moveX: -1 });
console.log('F1 alias: state.player indice 0 conserva campos nuevos y remoto OK');
