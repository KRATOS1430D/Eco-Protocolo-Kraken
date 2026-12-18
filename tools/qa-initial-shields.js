/* Verifica el escudo inicial por nave y protocolo. */
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const noop = () => {};
const ctx = {
  console, Math, Number, Array, Object, Set, Map, String, Boolean, JSON,
  Infinity, NaN, isFinite, parseInt, parseFloat, Date,
  URLSearchParams,
  location: { search: '' },
  navigator: { userAgent: 'node' },
  document: {
    createElement: () => ({ getContext: () => null, style: {} }),
    getElementById: () => null,
    querySelector: () => null,
    querySelectorAll: () => [],
    body: { classList: { add: noop, remove: noop } },
  },
  window: null,
  localStorage: { getItem: () => null, setItem: noop, removeItem: noop },
  performance: { now: () => 0 },
  requestAnimationFrame: noop,
  setTimeout: noop,
  clearTimeout: noop,
  NK: {},
};
ctx.window = ctx;
ctx.globalThis = ctx;
vm.createContext(ctx);
for (const file of ['js/rng.js', 'js/config.js', 'js/core.js']) {
  vm.runInContext(fs.readFileSync(path.join(root, file), 'utf8'), ctx, { filename: file });
}
ctx.NK.audio = new Proxy({}, { get: () => noop });
ctx.NK.ui = new Proxy({}, { get: () => noop });
ctx.NK.input = { movement: () => ({ x: 0, y: 0 }), isFocus: () => false, isFiring: () => false };
vm.runInContext(fs.readFileSync(path.join(root, 'js/entities.js'), 'utf8'), ctx, { filename: 'js/entities.js' });

const { NK } = ctx;
let passed = 0;
for (const shipKey of NK.SHIP_ORDER) {
  const ship = NK.SHIPS[shipKey];
  assert.equal(NK.entities.initialShieldFor(shipKey, 'contencion'), 0, `${ship.name}: CONTENCION conserva inicio 0`);
  assert.equal(NK.entities.initialShieldFor(shipKey, 'cero'), shipKey === 'titan' ? 0 : 1, `${ship.name}: escudo inicial de CERO`);

  NK.state.W = 1280;
  NK.state.H = 720;
  NK.state.ship = ship;
  NK.state.diff = NK.DIFFICULTIES.cero;
  NK.save.data.settings.pilotImprint = 'base';
  NK.entities.startPlayer();
  assert.equal(NK.state.player.shield, shipKey === 'titan' ? 0 : 1, `${ship.name}: estado local de CERO`);
  passed += 3;
}

console.log(`RESULTADO qa-initial-shields: ${passed}/${passed} comprobaciones superadas.`);
