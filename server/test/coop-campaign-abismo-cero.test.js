'use strict';

/* Campana completa de 10 Nodos en ABISMO (maximo) y PROTOCOLO CERO (cero)
   para salas co-op de 2 y 4 pilotos sobre el motor real del cliente. */

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.resolve(__dirname, '../..');

function createEngine() {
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
  load('js/relics.js');
  sandbox.window.NK.audio = new Proxy({}, { get: () => noop });
  sandbox.window.NK.ui = new Proxy({}, { get: () => noop });
  load('js/entities.js');
  load('js/bosses.js');
  load('js/director.js');
  return sandbox.window.NK;
}

function runCampaign(difficulty, pilotCount) {
  const NK = createEngine();
  const state = NK.state;
  state.keys = Object.create(null);
  state.dodgeTap = false;
  state.focus = false;
  NK.save.data.maxProtocolUnlocked = true;
  NK.save.data.genome = {
    totalRuns: 5,
    dominantLane: 1,
    lastDeaths: [
      { node: 1, pattern: 'proyectil' },
      { node: 2, pattern: 'haz' },
      { node: 3, pattern: 'proyectil' },
    ],
  };

  NK.director.startRun({
    confirmed: true,
    runMode: 'campana',
    multiplayerHost: true,
    multiplayerDifficulty: difficulty,
  });
  state.multiplayerActive = true;
  state.multiplayerRole = 'host';
  state.W = 960;
  state.H = 720;

  const local = NK.players.local();
  local.id = 'p1';
  const ships = ['vega', 'titan', 'specter', 'aurora'];
  local.shipKey = state.shipKey || 'vega';
  const roster = [local];
  for (let i = 1; i < pilotCount; i++) {
    const shipKey = ships[i % ships.length];
    roster.push({
      id: 'p' + (i + 1),
      x: state.W * (i + 1) / (pilotCount + 1),
      y: state.H - 130,
      vx: 0, vy: 0, r: 15,
      shield: NK.entities.initialShieldFor(shipKey, difficulty),
      lives: local.lives,
      invuln: 0,
      alive: true,
      shipKey,
      input: { moveX: 0, moveY: 0, fire: true, focus: false, dash: false },
    });
  }
  state.player = NK.players.attachLegacyAliases(roster);

  if (difficulty === 'cero') {
    assert.strictEqual(state.diff.oneLife, true, 'CERO debe tener oneLife=true');
    assert.strictEqual(state.diff.relee, true, 'CERO debe tener relee=true');
    for (const p of roster) {
      assert.strictEqual(p.lives, 1, 'CERO empieza con 1 vida por piloto');
      assert.strictEqual(p.shield, p.shipKey === 'titan' ? 0 : 1, 'CERO aplica el escudo inicial segun la nave');
    }
  } else {
    assert.ok(state.diff.abyss && state.diff.abyss.silence, 'ABISMO debe tener configuracion abyss.silence');
    for (const p of roster) {
      assert.strictEqual(p.lives, 2, 'ABISMO empieza con 2 vidas por piloto');
    }
  }

  const visitedNodes = new Set();
  let sawAbyssSilence = false;
  let sawRelee = false;
  let routesChosen = 0;

  for (let nodeIdx = 0; nodeIdx < 10; nodeIdx++) {
    state.nodeIndex = nodeIdx;
    visitedNodes.add(nodeIdx);

    // En CERO verificamos KRAKEN RELEE una vez en el Nodo 1
    if (difficulty === 'cero' && nodeIdx === 1 && !sawRelee) {
      NK.bosses.spawn(nodeIdx);
      local.invuln = 0;
      local.shield = 0;
      NK.entities.damagePilot(local, 'proyectil');
      assert.strictEqual(state.mode, 'playing', 'CERO reabre Nodo tras primera muerte');
      sawRelee = true;
    }

    if (!state.boss || state.boss.def.id !== nodeIdx + 1) {
      NK.bosses.spawn(nodeIdx);
    }
    assert.ok(state.boss, 'Jefe debe existir en Nodo ' + (nodeIdx + 1));

    // Mantener pilotos protegidos y verificar mecanicas por tick
    for (const p of roster) { p.alive = true; p.invuln = 10; }
    state.invuln = 10;

    // Simular ticks de combate del Nodo, transicion de fase y animacion de muerte del jefe
    for (let t = 0; t < 240 && state.boss && state.mode === 'playing'; t++) {
      NK.entities.updateRemotePlayers(1 / 20);
      NK.bosses.update(1 / 20);
      if (difficulty === 'maximo' && nodeIdx === 9 && state.boss && (state.boss.phase >= 2 || state.boss.silence)) {
        sawAbyssSilence = true;
      }
      if (t >= 50 && t < 110 && state.boss && !state.boss.dying && state.boss.phase < state.boss.phases) {
        NK.bosses.damage(Math.max(10, Math.floor(state.boss.maxHp * 0.25)));
      }
      if (t >= 120 && state.boss && !state.boss.dying && state.boss.hp > 0) {
        NK.bosses.damage(state.boss.hp + 500);
      }
    }

    if (state.mode === 'route') {
      routesChosen += 1;
      assert.strictEqual(NK.director.chooseRoute(nodeIdx % 2 === 0 ? 'safe' : 'risk'), true, 'ruta co-op debe avanzar');
    }
  }

  // El Nodo 10 deja tres segundos seguros para recoger su reliquia antes de ganar.
  for (let t = 0; t < 70 && state.mode === 'playing'; t++) NK.director.update(0.05);

  assert.strictEqual(state.mode, 'win', difficulty + ' ' + pilotCount + 'P debe terminar en win');
  assert.strictEqual(visitedNodes.size, 10, 'debe recorrer los 10 Nodos');
  assert.ok(routesChosen >= 2, 'debe elegir bifurcaciones de ruta durante la campana');
  if (difficulty === 'cero') assert.strictEqual(sawRelee, true, 'CERO debe haber verificado RELEE');
  if (difficulty === 'maximo') assert.strictEqual(sawAbyssSilence, true, 'ABISMO Nodo 10 debe activar fase SILENCIO');
  return { difficulty, pilotCount, score: state.score, routesChosen, mode: state.mode };
}

const results = [
  runCampaign('maximo', 2),
  runCampaign('maximo', 4),
  runCampaign('cero', 2),
  runCampaign('cero', 4),
];
console.log('OK coop campaigns ABISMO/CERO 2P & 4P:', JSON.stringify(results));
