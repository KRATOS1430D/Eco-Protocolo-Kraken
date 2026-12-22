/* qa-miniboss-stall.js - regresion: enemigo fuera del encuadre no debe       */
/* bloquear el spawn del guardia ni nacer fuera del campo.                     */
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.resolve(__dirname, '..');
const noop = () => {};

function createEnvironment() {
  const sandbox = {
    console, setTimeout, clearTimeout, setInterval, clearInterval,
    requestAnimationFrame: noop, cancelAnimationFrame: noop,
    performance: { now: () => Date.now() },
    URLSearchParams: function () { this.get = () => null; this.has = () => false; this.forEach = noop; },
    location: { search: '', href: '' },
    navigator: { userAgent: 'node', maxTouchPoints: 0 },
    Image: function () {},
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
  const load = (f) => vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), sandbox, { filename: f });
  load('js/rng.js');
  load('js/config.js');
  load('js/core.js');
  sandbox.window.NK.audio = new Proxy({}, { get: () => noop });
  sandbox.window.NK.ui = new Proxy({}, { get: () => noop });
  load('js/entities.js');
  load('js/bosses.js');
  load('js/director.js');
  return sandbox.window.NK;
}

const NK = createEnvironment();
const st = NK.state;
const results = [];
function check(name, ok, detail) {
  results.push({ name, ok: !!ok, detail: detail || '' });
}

// 1) Con un enemigo fuera del campo y miniboss pendiente, debe spawnear igual.
st.mode = 'playing';
st.diff = NK.DIFFICULTIES.maximo;
st.nodeIndex = 1; // Nodo 2: tiene guardia (targetBoss 2), el Nodo 1 no.
st.cycle = 1;
st.W = 1536;
st.H = 730;
st.viewW = 1536;
st.viewH = 730;
st.camX = 0;
st.boss = null;
st.miniboss = null;
st.bossActive = false;
st.bossCooldown = 0;
st.minibossesDone = [];
st.enemies = [{ x: 1600, y: 120, hp: 5, r: 10, type: 'shooter' }];
st.player = { x: 768, y: 500, r: 15, shield: 1, vx: 0, vy: 0, invuln: 0 };
st.threat = NK.director.thresholdFor(st.nodeIndex) * 0.5;
NK.director.checkThreshold();
check('miniboss-spawna-con-enemigo-fuera', !!st.miniboss || !!st.minibossPending,
  'pending=' + !!st.minibossPending + ' miniboss=' + !!st.miniboss);

// 2) Ningun enemigo debe nacer fuera del encuadre visible.
let out = 0;
let minX = Infinity;
let maxX = -Infinity;
for (let i = 0; i < 200; i++) {
  const e = NK.entities.spawnEnemy('grunt');
  if (!e) continue;
  minX = Math.min(minX, e.x);
  maxX = Math.max(maxX, e.x);
  if (e.x < 24 || e.x > st.W - 24) out += 1;
}
check('spawn-dentro-del-campo', out === 0, 'fuera=' + out + ' rango=' + Math.round(minX) + '..' + Math.round(maxX));

let ok = true;
for (const r of results) {
  console.log((r.ok ? 'OK   ' : 'FAIL ') + r.name + (r.detail ? ' (' + r.detail + ')' : ''));
  if (!r.ok) ok = false;
}
process.exit(ok ? 0 : 1);
