/* Verificacion de mutacion de state.enemyBullets DENTRO de updateEnemyBullets.
   Cubre tres rutas reales que vacian/reasignan el array durante la iteracion:
   1) purga de GRAZE (200 roces), 2) onda de TITAN al recibir dano,
   3) reasignacion de KRAKEN RELEE (primera muerte en CERO).
   Ejecutar: node tools/qa-purge-iteration.js */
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
const load = (file) => vm.runInContext(fs.readFileSync(path.resolve(root, file), 'utf8'), sandbox, { filename: file });
load('js/rng.js'); load('js/config.js'); load('js/core.js');
const NK = sandbox.window.NK;
NK.audio = new Proxy({}, { get: () => noop });
NK.ui = { showToast: noop, showBanner: noop, updateHUD: noop, hideBossBar: noop, hideBossIntro: noop, hideThreat: noop };
load(process.env.ENTITIES_FILE || 'js/entities.js');

const st = NK.state;
function base(key) {
  st.mode = 'playing'; st.runMode = 'campana';
  st.W = 900; st.H = 900; st.slowFactor = 1;
  st.ship = NK.SHIPS[key];
  st.player = { x: 450, y: 700, r: 15, shield: key === 'titan' ? 0 : 0 };
  st.focus = false; st.invuln = 0; st.graze = 0;
  st.nacreCharges = 0; st.buffs.nacre = 0; st.buffs.mucus = 0; st.mucusCooldown = 0;
  st.titanWave = 0; st.lives = key === 'cero' ? 1 : 2;
  st.bullets = []; st.effects = []; st.texts = []; st.arcs = []; st.shockwaves = [];
  st.particles = st.particles || [];
  st.sealBroken = false; st.safeTime = 0;
  NK.director = { breakScoreChain: noop };
}
const lejos = () => ({ x: -1000, y: -1000, vx: 0, vy: 0, r: 5, homing: 0, grazed: true });
const cerca = (dx) => ({ x: 450 + dx, y: 700, vx: 0, vy: 0, r: 5, homing: 0, grazed: false });

const results = [];
function run(name, setup, expectEmpty) {
  setup();
  let error = null;
  try { NK.entities.updateEnemyBullets(0.016); } catch (e) { error = e; }
  const emptied = st.enemyBullets.length === 0;
  const ok = !error && (!expectEmpty || emptied);
  results.push({ name, ok });
  console.log((ok ? 'OK  ' : 'FALLA ') + name + ' | balas=' + st.enemyBullets.length + (error ? ' | ' + error.name + ': ' + error.message : ''));
}

/* 1. Purga de 200 roces con balas en vuelo. */
run('purga-200-roces', () => {
  base('vega');
  st.graze = 199;
  st.invuln = 1; // evita la rama de dano; el fallo ocurre antes de ella
  st.enemyBullets = [lejos(), lejos(), { x: 480, y: 700, vx: 0, vy: 0, r: 5, homing: 0, grazed: false }];
}, true);

/* 2. Onda de TITAN: la colision hace splice dentro del bucle. */
run('onda-titan', () => {
  base('titan');
  st.enemyBullets = [cerca(0), cerca(8)];
}, false);

/* 3. KRAKEN RELEE: tryReopenAfterDeath reasigna el array a [] . */
run('relee-cero-reasigna', () => {
  base('vega');
  st.lives = 1;
  NK.director.tryReopenAfterDeath = () => { st.enemyBullets = []; return true; };
  st.enemyBullets = [cerca(0), cerca(8)];
}, true);

const passed = results.filter(r => r.ok).length;
console.log('RESULTADO PURGE-ITERATION: ' + passed + '/' + results.length);
process.exitCode = passed === results.length ? 0 : 1;
