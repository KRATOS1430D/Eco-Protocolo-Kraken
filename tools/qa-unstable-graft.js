/* QA del Injerto inestable: activacion, duracion y ajustes de movimiento/disparo. */
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const noop = () => {};
const ctx = {
  console, Math, Number, Array, Object, Set, Map, String, Boolean, JSON,
  Infinity, NaN, isFinite, parseInt, parseFloat, Date, URLSearchParams,
  location: { search: '' }, navigator: { userAgent: 'node' },
  document: {
    createElement: () => ({ getContext: () => null, style: {} }),
    getElementById: () => null, querySelector: () => null, querySelectorAll: () => [],
    body: { classList: { add: noop, remove: noop } },
  },
  window: null, localStorage: { getItem: () => null, setItem: noop, removeItem: noop },
  performance: { now: () => 0 }, requestAnimationFrame: noop, setTimeout: noop, clearTimeout: noop, NK: {},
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
const state = NK.state;
state.W = 1280;
state.H = 720;
state.ship = NK.SHIPS.vega;
state.diff = NK.DIFFICULTIES.contencion;
state.mode = 'playing';
state.metaUpgrades = { cadence: 0, navigation: 0, salvage: 0 };
state.touch = { active: false };
state.buffs.unstable = 0;
NK.save.data.settings.pilotImprint = 'base';
NK.entities.startPlayer();

assert.ok(!NK.save.modulePool().includes('unstable'), 'no aparece en el pool de mejoras comprables');
assert.equal(NK.POWERUPS.unstable.duration, 8, 'la ficha declara 8 segundos');
NK.entities.applyPowerup('unstable');
assert.equal(state.buffs.unstable, 8, 'recogerlo activa el temporizador de 8 segundos');
NK.entities.updateBuffs(3);
assert.equal(state.buffs.unstable, 5, 'el temporizador baja en tiempo real');
NK.entities.applyPowerup('unstable');
assert.equal(state.buffs.unstable, 8, 'recoger otro reinicia el tiempo sin acumular fuerza');
NK.entities.updateBuffs(8);
assert.equal(state.buffs.unstable, 0, 'el efecto termina al cumplir 8 segundos');

function movementVelocity(active) {
  NK.entities.startPlayer();
  state.mode = 'playing';
  state.buffs.unstable = active ? 8 : 0;
  NK.input.movement = () => ({ x: 1, y: 0 });
  NK.input.isFiring = () => false;
  NK.entities.updatePlayer(0.05);
  return state.player.vx;
}
const normalMove = movementVelocity(false);
const unstableMove = movementVelocity(true);
assert.ok(Math.abs(unstableMove / normalMove - 0.85) < 0.001, 'reduce 15 % la velocidad de movimiento');

function fireInterval(active) {
  NK.entities.startPlayer();
  state.mode = 'playing';
  state.buffs.unstable = active ? 8 : 0;
  state.fireTimer = 0;
  NK.input.movement = () => ({ x: 0, y: 0 });
  NK.input.isFiring = () => true;
  NK.entities.updatePlayer(0.001);
  return state.fireTimer;
}
const normalInterval = fireInterval(false);
const unstableInterval = fireInterval(true);
assert.ok(Math.abs(unstableInterval / normalInterval - 0.8) < 0.001, 'reduce 20 % el intervalo, equivalente a 25 % mas cadencia');

console.log('RESULTADO qa-unstable-graft: 8 comprobaciones superadas.');
