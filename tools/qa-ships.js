#!/usr/bin/env node
/* qa-ships.js - Medicion de las seis naves (Punto 4 del ajuste de combate).
   No cambia stats: solo mide con el codigo real y deja la linea de base para
   comparar despues del balance.
   - Supervivencia: vidas, escudo, hitbox normal y en FOCO.
   - Dano real al jefe: DPS sostenido contra un organo quieto, y tiempo estimado
     de mata por Nodo 1 / 5 / 10 (CONTENCION).
   - Limpieza: segundos para abrirse paso entre 8 ZANGANOS en columna.
   - Movilidad: desplazamiento en 1 s normal y en FOCO.
*/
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
  location: { search: '' },
  URLSearchParams: function URLSearchParams() { return { get: () => null, has: () => false }; },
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
load('js/rng.js'); load('js/config.js'); load('js/core.js');
const NK = sandbox.window.NK;
NK.audio = new Proxy({}, { get: () => noop });
NK.ui = new Proxy({}, { get: () => noop });
load('js/entities.js'); load('js/bosses.js'); load('js/director.js');

NK.save.persist = noop;
NK.save.data.settings.difficulty = 'contencion';
NK.save.data.settings.runMode = 'campana';
NK.save.data.ships = NK.SHIP_ORDER.slice();

const W = 1400, H = 900;
const DT = 1 / 60;

function freshRun(shipKey, seed) {
  NK.rng.setSeed(seed || 20261113);
  NK.save.data.settings.ship = shipKey;
  NK.director.startRun({ runMode: 'campana', difficulty: 'contencion' });
  const st = NK.state;
  st.W = W; st.H = H; st.viewW = W; st.viewH = H;
  st.keys = { Space: true };
  st.touch = st.touch || { active: false };
  st.touch.active = false;
  st.gamepad = {};
  st.focus = false;
  st.invuln = 1e9;
  st.diff = NK.DIFFICULTIES.contencion;
  st.diffKey = 'contencion';
  return st;
}

/* Supervivencia e hitbox: real, leido del estado tras startPlayer. */
function measureSurvival(shipKey) {
  const st = freshRun(shipKey);
  const ship = st.ship;
  return {
    lives: st.lives,
    shield: st.maxShield,
    r: st.player.r,
    focusR: st.player.r * (ship.focusShrink || .75),
    graze: ship.grazeWindow,
  };
}

/* Movilidad: distancia recorrida en 1 s con y sin FOCO. */
function measureMobility(shipKey) {
  const st = freshRun(shipKey);
  const run = (keys) => {
    st.keys = keys;
    st.player.x = W / 2; st.player.y = H - 200;
    st.player.vx = 0; st.player.vy = 0;
    const x0 = st.player.x;
    for (let i = 0; i < 60; i++) NK.entities.updatePlayer(DT);
    return st.player.x - x0;
  };
  const normal = run({ ArrowRight: true });
  const focus = run({ ArrowRight: true, ShiftLeft: true });
  return { normal, focus, ratio: focus / normal };
}

/* Limpieza: 8 ZANGANOS en columna, el piloto quieto y disparando. */
function measureClear(shipKey) {
  const st = freshRun(shipKey);
  st.player.x = W / 2; st.player.y = H - 200;
  const grunts = [];
  for (let i = 0; i < 8; i++) {
    const e = NK.entities.spawnEnemy('grunt', { x: W / 2, y: 120 + i * 70 });
    if (e) grunts.push(e);
  }
  let t = 0;
  while (t < 20 && grunts.some((e) => st.enemies.indexOf(e) >= 0)) {
    st.player.x = W / 2;
    NK.entities.updatePlayer(DT);
    NK.entities.updateEnemies(DT);
    NK.entities.updateBullets(DT);
    t += DT;
  }
  return { seconds: t, left: grunts.filter((e) => st.enemies.indexOf(e) >= 0).length };
}

/* Dano real al jefe: 15 s de fuego continuo contra el organo quieto. */
function measureBossDps(shipKey, node) {
  const st = freshRun(shipKey);
  st.nodeIndex = node - 1;
  NK.bosses.spawn();
  const boss = st.boss;
  if (!boss) throw new Error('No se pudo invocar el organo ' + node);
  const realMaxHp = boss.maxHp;
  boss.entering = false; boss.transition = 0; boss.dying = 0;
  boss.hp = 1e9; boss.maxHp = 1e9; // que no muera: solo medimos DPS
  let damage = 0;
  for (let i = 0; i < 60 * 15; i++) {
    st.player.x = W / 2;
    boss.x = st.player.x; boss.y = H * 0.24;
    NK.entities.updatePlayer(DT);
    const before = boss.hp;
    NK.entities.updateBullets(DT);
    damage += before - boss.hp;
  }
  const dps = damage / 15;
  return { dps, realMaxHp, eta: realMaxHp / dps };
}

const ships = NK.SHIP_ORDER.slice();
const rows = [];
for (const key of ships) {
  const ship = NK.SHIPS[key];
  const sv = measureSurvival(key);
  const mob = measureMobility(key);
  const clear = measureClear(key);
  const boss1 = measureBossDps(key, 1);
  const boss5 = measureBossDps(key, 5);
  const boss10 = measureBossDps(key, 10);
  rows.push({
    key, name: ship.name, sv, mob, clear,
    dps: boss5.dps, eta1: boss1.eta, eta5: boss5.eta, eta10: boss10.eta,
  });
}

console.log('NAVE      VID ESC  R    RFOCO  MOV   MOVFO  LIMPIA  DPS    ETA1   ETA5   ETA10');
for (const r of rows) {
  console.log(
    r.name.padEnd(9) + ' ' +
    String(r.sv.lives).padStart(2) + '  ' +
    String(r.sv.shield).padStart(2) + '  ' +
    r.sv.r.toFixed(0).padStart(3) + '  ' +
    r.sv.focusR.toFixed(1).padStart(5) + '  ' +
    r.mob.normal.toFixed(0).padStart(4) + '  ' +
    r.mob.focus.toFixed(0).padStart(5) + '  ' +
    r.clear.seconds.toFixed(2).padStart(6) + '  ' +
    r.dps.toFixed(0).padStart(5) + '  ' +
    r.eta1.toFixed(1).padStart(5) + '  ' +
    r.eta5.toFixed(1).padStart(5) + '  ' +
    r.eta10.toFixed(1).padStart(5)
  );
}

const results = [];
const check = (name, ok, detail) => results.push({ name, ok, detail });
check('A: las seis naves se midieron', rows.length === 6, 'n=' + rows.length);
check('B: todas hacen dano al organo', rows.every((r) => r.dps > 0), 'minDps=' + Math.min(...rows.map((r) => r.dps)).toFixed(1));
check('C: todas limpian la columna', rows.every((r) => r.clear.left === 0), 'peor=' + Math.max(...rows.map((r) => r.clear.seconds)).toFixed(2) + 's');
check('D: todas se mueven normal y en FOCO', rows.every((r) => r.mob.normal > 0 && r.mob.focus > 0), 'ok');
const top = rows.reduce((a, b) => (b.dps > a.dps ? b : a));
console.log('TOP DPS: ' + top.name + ' (' + top.dps.toFixed(1) + ') | TOP LIMPIA: '
  + rows.reduce((a, b) => (b.clear.seconds < a.clear.seconds ? b : a)).name);

let passed = 0, failed = 0;
for (const r of results) {
  console.log((r.ok ? 'OK  ' : 'FAIL') + ' ' + r.name + ' [' + r.detail + ']');
  if (r.ok) passed++; else failed++;
}
console.log('\nRESULTADO ' + passed + '/' + results.length);
process.exit(failed ? 1 : 0);
