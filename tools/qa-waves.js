#!/usr/bin/env node
/* qa-waves.js - Guarda de oleadas normales.
   Verifica dos promesas del director:
   1) CONTINUA (runMode 'descarga') no reparte enemigos normales: encadena
      organos y guardianes desde el primer segundo.
   2) CAMPANA vuelve a mezclar: tipos y posiciones sorteados, sin la fila fija
      en los tres carriles .18 / .5 / .82.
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

// core.js ya deja NK.save.data con la forma por defecto; solo fijamos lo que
// startRun consulta y que la prueba no necesita persistir.
NK.save.persist = noop;
NK.save.data.settings.difficulty = 'contencion';
NK.save.data.settings.ship = 'vega';
NK.save.data.settings.runMode = 'campana';
NK.save.data.settings.paint = 'standard';
NK.SCRAP_PAINTS = NK.SCRAP_PAINTS || { standard: { color: '#e8e2d2', color2: '#78d8c2' } };

const results = [];
const check = (name, ok, detail) => results.push({ name, ok, detail });

/* A. CONTINUA no genera enemigos normales durante 4 s.
   chainTimer alto mantiene el turno del organo fuera del muestreo. */
NK.director.startRun({ runMode: 'descarga' });
NK.state.chainTimer = 999;
let maxDescarga = 0;
for (let i = 0; i < 240; i++) {
  NK.director.update(1 / 60);
  maxDescarga = Math.max(maxDescarga, NK.state.enemies.length);
}
check('A: CONTINUA sin enemigos normales en 4 s', maxDescarga === 0, 'max=' + maxDescarga);

/* B. El guardia no depende del temporizador: con spawnTimer listo, un tick
   de director sigue sin crear enemigos. */
NK.director.startRun({ runMode: 'descarga' });
NK.state.chainTimer = 999;
NK.state.spawnTimer = 0;
NK.state.bossActive = false; NK.state.boss = null;
NK.state.minibossPending = null; NK.state.miniboss = null;
NK.state.bossCooldown = 0;
NK.director.update(1 / 60);
check('B: spawnWave con temporizador listo sigue sin enemigos', NK.state.enemies.length === 0,
  'enemigos=' + NK.state.enemies.length);

/* C. CAMPANA mezcla tipos y posiciones en Nodo 5.
   Muestra determinista: semilla fija y Amenaza a cero para que no salte
   jefe ni guardian a mitad de la muestra (eso cortaba las oleadas segun azar). */
NK.director.startRun({ runMode: 'campana' });
NK.state.nodeIndex = 5;
NK.rng.setSeed('qa-waves-c');
const seen = new Map();
for (let i = 0; i < 60 * 24; i++) {
  NK.state.threat = 0;
  NK.director.update(1 / 60);
  for (const e of NK.state.enemies) if (!seen.has(e.uid)) seen.set(e.uid, e);
}
const spawns = Array.from(seen.values());
const types = Array.from(new Set(spawns.map((e) => e.type)));
const lanes = [0.18, 0.5, 0.82];
const offLane = spawns.filter((e) => {
  const ratio = e.x / NK.state.W;
  return lanes.every((lane) => Math.abs(ratio - lane) > 0.02);
});
const xs = new Set(spawns.map((e) => Math.round(e.x)));
check('C: CAMPANA reparte enemigos (>= 8)', spawns.length >= 8, 'spawns=' + spawns.length);
check('D: CAMPANA mezcla tipos (>= 3)', types.length >= 3, 'tipos=' + types.join(','));
check('E: CAMPANA no usa la fila fija .18/.5/.82', offLane.length > 0 && xs.size >= 5,
  'fueraDeCarril=' + offLane.length + '/' + spawns.length + ' xUnicas=' + xs.size);

/* F. La fuente sigue llamando a spawnRandomEnemy y ya no existe la formacion. */
const directorSrc = fs.readFileSync(path.join(root, 'js/director.js'), 'utf8');
check('F: spawnWave usa spawnRandomEnemy', /spawnRandomEnemy\s*\(/.test(directorSrc), 'ok');
check('G: spawnIntentWave eliminado', !/spawnIntentWave/.test(directorSrc), 'ok');

let passed = 0, failed = 0;
for (const r of results) {
  console.log((r.ok ? 'OK  ' : 'FAIL') + ' ' + r.name + ' [' + r.detail + ']');
  if (r.ok) passed++; else failed++;
}
console.log('\nRESULTADO ' + passed + '/' + results.length);
process.exit(failed ? 1 : 0);
