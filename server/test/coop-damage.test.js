'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.resolve(__dirname, '../..');
const noop = () => {};
const sandbox = {
  console, setTimeout, clearTimeout, setInterval, clearInterval,
  requestAnimationFrame: noop, cancelAnimationFrame: noop,
  performance: { now: () => Date.now() },
  URLSearchParams: function () { this.get = () => null; this.has = () => false; this.forEach = noop; },
  location: { search: '', href: '' },
  navigator: { userAgent: 'node', maxTouchPoints: 0 },
  Image: function Image() {},
  localStorage: { getItem: () => null, setItem: noop, removeItem: noop },
  document: {
    addEventListener: noop, removeEventListener: noop,
    getElementById: () => ({ style: {}, classList: { add: noop, remove: noop, toggle: noop }, textContent: '' }),
    querySelector: () => null, querySelectorAll: () => [],
  },
};
sandbox.window = sandbox;
sandbox.window.NK = {};
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
const load = (file) => vm.runInContext(fs.readFileSync(path.join(root, file), 'utf8'), sandbox, { filename: file });
load('js/rng.js');
load('js/config.js');
load('js/core.js');
sandbox.window.NK.audio = new Proxy({}, { get: () => noop });
sandbox.window.NK.ui = new Proxy({}, { get: () => noop });
load('js/entities.js');
load('js/bosses.js');
load('js/director.js');

const NK = sandbox.window.NK;
NK.save.data.maxProtocolUnlocked = true;
NK.director.startRun({ confirmed: true, runMode: 'campana', multiplayerHost: true, multiplayerDifficulty: 'contencion' });
NK.state.multiplayerSession = true;
NK.state.multiplayerActive = true;
NK.state.multiplayerRole = 'host';
const local = NK.players.local();
local.id = 'local';
local.invuln = 0;
local.shield = 0;
local.lives = 2;
const remote = {
  id: 'remote', x: local.x + 90, y: local.y, vx: 0, vy: 0, r: local.r,
  shield: 0, lives: 1, invuln: 0, alive: true,
  input: { moveX: 0, moveY: 0, fire: false, focus: false, dash: false },
};
NK.state.player = NK.players.attachLegacyAliases([local, remote]);
NK.state.mode = 'playing';
NK.state.diff = NK.DIFFICULTIES.contencion;
NK.entities.damagePilot(remote, 'proyectil');
assert.strictEqual(remote.alive, false, 'el piloto remoto debe morir');
assert.strictEqual(local.alive, true, 'el piloto local sigue vivo');
assert.strictEqual(NK.state.mode, 'playing', 'la partida no termina mientras quede un piloto vivo');

NK.state.mode = 'over';
NK.state.rescueUsed = false;
NK.save.data.scrap = 200;
assert.strictEqual(NK.director.rescueRun(), true, 'el rescate compartido debe activarse');
assert.strictEqual(NK.save.data.scrap, 40, 'el rescate co-op cobra 160 de chatarra');
assert.strictEqual(local.alive, true, 'el rescate devuelve al piloto local');
assert.strictEqual(remote.alive, true, 'el rescate devuelve al piloto remoto');
assert.strictEqual(local.lives, 1, 'el rescate fija una vida local');
assert.strictEqual(remote.lives, 1, 'el rescate fija una vida remota');

console.log('OK coop damage: remoto muere, local sigue y rescate devuelve a ambos');
