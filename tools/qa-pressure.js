#!/usr/bin/env node
/* qa-pressure.js - Verificacion de presion de enemigos normales y guardianes.
   Mide disparos por tipo, hueco maximo sin amenaza, velocidad de las amenazas
   de contacto y el disparo auxiliar de los guardianes entre avisos. */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const root = path.resolve(__dirname, '..');
const noop = () => {};
const gradient = { addColorStop: noop };
function fakeContext() {
  return new Proxy({ canvas: { width: 0, height: 0 } }, {
    get(target, prop) {
      if (prop in target) return target[prop];
      if (prop === 'createLinearGradient' || prop === 'createRadialGradient') return () => gradient;
      if (prop === 'measureText') return () => ({ width: 0 });
      if (prop === 'getImageData') return () => ({ data: [] });
      return noop;
    },
    set(target, prop, value) { target[prop] = value; return true; },
  });
}
const makeElement = () => ({
  style: {}, dataset: {}, textContent: '', innerHTML: '', width: 0, height: 0,
  classList: { add: noop, remove: noop, toggle: noop, contains: () => false },
  appendChild: noop, removeChild: noop, remove: noop, setAttribute: noop,
  addEventListener: noop, getContext: () => fakeContext(),
  getBoundingClientRect: () => ({ width: 0, height: 0, left: 0, top: 0 }),
  querySelector: () => makeElement(), querySelectorAll: () => [],
});
const sandbox = {
  console, setTimeout, clearTimeout, setInterval, clearInterval,
  requestAnimationFrame: noop, cancelAnimationFrame: noop,
  performance: { now: () => Date.now() },
  navigator: { userAgent: 'node', maxTouchPoints: 0 },
  Image: function Image() { this.src = ''; this.width = 0; this.height = 0; },
  localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
  document: {
    addEventListener: noop, removeEventListener: noop,
    getElementById: () => makeElement(), querySelector: () => makeElement(),
    querySelectorAll: () => [], createElement: () => makeElement(),
    body: makeElement(), documentElement: makeElement(), fonts: { ready: Promise.resolve() },
  },
};
sandbox.window = sandbox; sandbox.window.NK = {}; sandbox.globalThis = sandbox;
vm.createContext(sandbox);
const load = (file) => vm.runInContext(fs.readFileSync(path.join(root, file), 'utf8'), sandbox, { filename: file });
load('js/rng.js'); load('js/config.js'); load('js/core.js'); load('js/danmaku-core.js');
const NK = sandbox.window.NK;
NK.audio = new Proxy({}, { get: () => noop });
NK.ui = {
  showToast: noop, showBanner: noop, updateHUD: noop, updateBossBar: noop,
  showBossBar: noop, showMiniBossBar: noop, updateMiniBossBar: noop,
  showBossIntro: noop, hideBossIntro: noop, hideThreat: noop,
  showKrakenNote: noop, showFarewell: noop,
};
load('js/entities.js');

const W = 390, H = 900;
function resetScenario(nodeIndex, diffKey) {
  const st = NK.state;
  st.mode = 'playing'; st.runMode = 'normal';
  st.W = W; st.H = H; st.viewW = W; st.viewH = H; st.camX = 0; st.camY = 0;
  st.diff = NK.DIFFICULTIES[diffKey || 'cerco']; st.diffKey = diffKey || 'cerco';
  st.ship = Object.assign({}, NK.SHIPS.vega);
  st.player = { x: W / 2, y: H - 60, r: 12, vx: 0, vy: 0, shield: 0, alive: true };
  st.nodeIndex = nodeIndex; st.cycle = 1;
  st.enemies = []; st.enemyBullets = []; st.bullets = []; st.particles = [];
  st.boss = null; st.bossActive = false; st.miniboss = null;
  st.invuln = 999; st.damageFlash = 0; st.shake = 0;
  st.time = 0; st.uid = 1; st.slowFactor = 1;
  st.decoy = null; st.decoyTwin = null; st.decoyAimStep = 0;
  st.buffs = {}; st.buffRanks = {}; st.broodKills = 0; st.markedTargetUid = -1;
  st.hazard = { lanes: [], strips: [] }; st.anatomy = null;
  NK.rng.setSeed(4242);
}

function simEnemy(type, node, seconds) {
  resetScenario(node);
  const e = NK.entities.spawnEnemy(type, { x: W / 2 });
  const dt = 1 / 60;
  let shots = 0, maxGap = 0, last = 0, first = -1;
  let peakSpeed = 0, everLocked = false, everDashing = false;
  const times = [];
  for (let t = 0; t < seconds; t += dt) {
    const before = NK.state.enemyBullets.length;
    NK.entities.updateEnemies(dt);
    const added = NK.state.enemyBullets.length - before;
    if (added > 0) {
      shots += added;
      times.push(+t.toFixed(1));
      if (first < 0) first = t;
      else maxGap = Math.max(maxGap, t - last);
      last = t;
    }
    if (e) {
      if (e.locked) everLocked = true;
      if (e.dashing) everDashing = true;
      const sp = Math.hypot(e.vx || 0, e.vy || 0);
      if (sp > peakSpeed) peakSpeed = sp;
    }
  }
  return { shots, maxGap, first, times, peakSpeed, everLocked, everDashing, alive: NK.state.enemies.indexOf(e) >= 0 };
}

function simMini(def, seconds) {
  resetScenario(def.targetBoss);
  NK.rng.setSeed(9000 + def.targetBoss);
  if (!NK.entities.spawnMiniBoss(def)) return null;
  const mini = NK.state.miniboss;
  const dt = 1 / 60;
  let aux = 0, tellViolations = 0, auxTop = 0, recoveryOk = false, sawFire = false;
  let prevTell = 0;
  for (let t = 0; t < seconds; t += dt) {
    const tellBefore = mini.tellTimer;
    const before = NK.state.enemyBullets.length;
    NK.entities.updateMiniBoss(dt);
    const fresh = NK.state.enemyBullets.slice(before);
    for (const b of fresh) {
      if (!b.aux) continue;
      aux += 1;
      if (tellBefore > 0) tellViolations += 1;
      auxTop = Math.max(auxTop, Math.hypot(b.vx, b.vy));
    }
    if (!sawFire && prevTell > 0 && mini.tellTimer <= 0 && !mini.entering) {
      sawFire = true;
      const expected = (def.sequence[0].recovery || 1.3) * .74;
      recoveryOk = Math.abs(mini.attackTimer - expected) < .05;
    }
    prevTell = mini.tellTimer;
  }
  return { aux, tellViolations, auxTop, recoveryOk, sawFire };
}

const results = [];
const check = (name, ok, detail) => results.push({ name, ok: !!ok, detail: detail || '' });

/* A. Cada enemigo que dispara mantiene presion: minimo de disparos y hueco. */
const shooters = [
  ['grunt', 3, 2], ['shooter', 3, 3], ['weaver', 3, 2], ['tank', 3, 2],
  ['cyst', 5, 2], ['mantle', 5, 2], ['valve', 6, 3], ['lens', 8, 2],
  ['mimic', 5, 3], ['ootheca', 5, 1], ['recycler', 9, 2],
];
for (const [type, node, minShots] of shooters) {
  const r = simEnemy(type, node, 10);
  check('A ' + type + ': dispara (' + r.shots + ' >= ' + minShots + ')', r.shots >= minShots, 'gap=' + r.maxGap.toFixed(2));
  check('A ' + type + ': hueco <= 4.0 s', r.maxGap <= 4.0, 'gap=' + r.maxGap.toFixed(2));
}

/* B. El grunt no dispara en los primeros Nodos: la entrada sigue siendo suave. */
{
  const r = simEnemy('grunt', 1, 8);
  check('B grunt nodo 1: sin disparo', r.shots === 0, 'shots=' + r.shots);
}

/* C. Amenazas de contacto: el LINFOCITO se lanza y la AGUJA acelera. */
{
  const kam = simEnemy('kamikaze', 5, 10);
  check('C kamikaze: se lanza', kam.everLocked, 'locked=' + kam.everLocked);
  check('C kamikaze: velocidad >= 380', kam.peakSpeed >= 380, 'peak=' + kam.peakSpeed.toFixed(0));
  const need = simEnemy('needle', 8, 14);
  check('C aguja: se lanza', need.everDashing, 'dashing=' + need.everDashing);
  check('C aguja: velocidad >= 380', need.peakSpeed >= 380, 'peak=' + need.peakSpeed.toFixed(0));
}

/* D. Guardianes: disparo auxiliar entre avisos, lento y sin tapar el tell. */
for (const def of NK.MINIBOSSES) {
  const r = simMini(def, 24);
  check('D ' + def.key + ': disparo auxiliar', r && r.aux >= 3, r ? 'aux=' + r.aux : 'sin guardian');
  check('D ' + def.key + ': sin auxiliar durante el aviso', r && r.tellViolations === 0, r ? 'viol=' + r.tellViolations : 'sin guardian');
  check('D ' + def.key + ': auxiliar legible (<= 223)', r && r.auxTop <= 223, r ? 'speed=' + r.auxTop.toFixed(0) : 'sin guardian');
  check('D ' + def.key + ': recuperacion -26%', r && r.sawFire && r.recoveryOk, r ? 'fire=' + r.sawFire + ' ok=' + r.recoveryOk : 'sin guardian');
}

/* E. Guardian herido: se acelera y mantiene el auxiliar. */
{
  resetScenario(4);
  NK.entities.spawnMiniBoss(NK.MINIBOSSES[1]);
  const mini = NK.state.miniboss;
  for (let i = 0; i < 150; i++) NK.entities.updateMiniBoss(1 / 60);
  mini.hp = mini.maxHp * .3;
  NK.entities.updateMiniBoss(1 / 60);
  const before = NK.state.enemyBullets.length;
  for (let i = 0; i < 240; i++) NK.entities.updateMiniBoss(1 / 60);
  const aux = NK.state.enemyBullets.slice(before).filter(b => b.aux).length;
  check('E guardian herido: enraged', mini.enraged === true, 'enraged=' + mini.enraged);
  check('E guardian herido: auxiliar sigue', aux >= 1, 'aux=' + aux);
}

const passed = results.filter(r => r.ok).length;
console.log('QA PRESSURE - Enemigos y guardianes');
for (const r of results) {
  console.log((r.ok ? 'OK   ' : 'FAIL ') + r.name + (r.detail ? ' [' + r.detail + ']' : ''));
}
console.log('RESULTADO ' + passed + '/' + results.length);
process.exit(passed === results.length ? 0 : 1);
