/* Verificacion del Paso 3b - Tarea 1: una sola fuente de verdad.
   Carga rng, config, core, entities y bosses en un DOM minimo de Node. */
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

const store = {};
const sandbox = {
  console,
  setTimeout, clearTimeout, setInterval, clearInterval,
  requestAnimationFrame: noop, cancelAnimationFrame: noop,
  performance: { now: () => Date.now() },
  navigator: { userAgent: 'node', maxTouchPoints: 0 },
  Image: function Image() { this.src = ''; this.width = 0; this.height = 0; },
  localStorage: {
    getItem: (key) => (key in store ? store[key] : null),
    setItem: (key, value) => { store[key] = String(value); },
    removeItem: (key) => { delete store[key]; },
  },
  document: {
    addEventListener: noop, removeEventListener: noop,
    getElementById: () => makeElement(), querySelector: () => makeElement(),
    querySelectorAll: () => [], createElement: () => makeElement(),
    body: makeElement(), documentElement: makeElement(),
    fonts: { ready: Promise.resolve() },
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
const NK = sandbox.window.NK;
NK.audio = new Proxy({}, { get: () => noop });
NK.ui = { showToast: noop, showBanner: noop, updateHUD: noop, updateBossBar: noop, showBossBar: noop, showBossIntro: noop, showKrakenNote: noop, hideBossIntro: noop, showFarewell: noop };
load('js/entities.js');
load('js/bosses.js');

const results = [];
const check = (name, ok, detail) => results.push({ name, ok, detail });

const W = 1350;
const H = 900;
function setup(diffKey, shipKey, nodeIndex) {
  NK.state.mode = 'playing';
  NK.state.runMode = 'normal';
  NK.state.W = W;
  NK.state.H = H;
  NK.state.viewW = W;
  NK.state.viewH = H;
  NK.state.diff = NK.DIFFICULTIES[diffKey];
  NK.state.ship = Object.assign({}, NK.SHIPS[shipKey]);
  NK.state.player = { x: W / 2, y: H - 160, r: NK.state.ship.radius, vx: 0, vy: 0, shield: 0 };
  NK.state.nodeIndex = nodeIndex;
  NK.state.cycle = 1;
  NK.state.boss = null;
  NK.state.bossActive = false;
  NK.state.bossWalls = [];
  NK.state.hazard = { lanes: [], strips: [] };
  NK.state.enemyBullets = [];
  NK.state.bullets = [];
  NK.state.time = 0;
  NK.state.invuln = 0;
  NK.state.damageFlash = 0;
  NK.state.diffKey = diffKey;
}

/* --- 1. La nota y el jefe salen de la misma funcion --- */
const vectors = [
  { name: 'zona inferior', v: [1, 6, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { name: 'centro + foco', v: [1, 4, 0, 0, 255, 0, 0, 0, 0, 0, 0, 0] },
  { name: 'borde + disparo', v: [1, 4, 255, 255, 0, 0, 0, 0, 0, 0, 0, 0] },
  { name: 'un poder', v: [1, 4, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0] },
];
let sameSource = true;
const sameDetail = [];
for (const entry of vectors) {
  for (const limit of [1, 2, 3]) {
    const note = NK.reading.antibodies(entry.v, null, limit);
    const boss = NK.bosses.genomeAntibodiesFor(entry.v, 1, null, limit, null).map((spec) => spec.antibody);
    const ok = JSON.stringify(note) === JSON.stringify(boss);
    if (!ok) sameSource = false;
    sameDetail.push(entry.name + ' x' + limit + ': nota=' + note.join(',') + ' jefe=' + boss.join(','));
  }
}
check('A: nota y jefe usan los mismos anticuerpos', sameSource, sameDetail.join(' | '));

/* --- 2. El foco es alcanzable (el if viejo lo tapaba) --- */
const focusRank = NK.reading.rank([1, 4, 0, 0, 255, 0, 0, 0, 0, 0, 0, 0], null);
check('B: el foco llega al primer puesto', focusRank[0].id === 'focus' && focusRank[0].antibody === 'pulse', focusRank.map((t) => t.id + ':' + t.score.toFixed(2)).join(','));
const zoneRank = NK.reading.rank([1, 6, 255, 0, 0, 0, 0, 0, 0, 0, 0, 0], null);
check('B: el borde puede superar a la zona', zoneRank[0].id === 'edge', zoneRank.map((t) => t.id + ':' + t.score.toFixed(2)).join(','));

/* --- 3. La nota muestra el anticuerpo del primer rasgo --- */
const line = NK.reading.line([1, 6, 0, 255, 0, 0, 0, 0, 0, 0, 0, 0], null);
const firstLabel = NK.bosses.genomeAntibodiesFor([1, 6, 0, 255, 0, 0, 0, 0, 0, 0, 0, 0], 1, null, 1, null)[0].label;
check('C: la nota nombra el mismo anticuerpo que el jefe', line.indexOf(firstLabel) > 0, line + ' / ' + firstLabel);

/* --- 4. Intensidad por modo --- */
const modeExpect = { contencion: 0, cerco: 1, cero: 1, maximo: 3 };
let modesOk = true;
const modeDetail = [];
for (const key of ["contencion","cerco","cero","maximo"]) {
  setup(key, 'vega', 0);
  const limit = NK.bosses.antibodyLimit();
  const list = NK.bosses.genomeAntibodiesFor([1, 6, 255, 255, 255, 1, 0, 0, 0, 0, 0, 0], 1, NK.state.diff.abyss ? NK.state.diff.abyss.adaptation : null, limit, null);
  const ok = limit === modeExpect[key] && list.length === modeExpect[key];
  if (!ok) modesOk = false;
  modeDetail.push(key + ': limite=' + limit + ' ataques=' + list.length);
}
check('D: CONTENCION 0, CERCO 1, CERO 1, ABISMO 3', modesOk, modeDetail.join(' | '));

/* --- 3c. La nota respeta antibodyCount --- */
function notaConLimit(vector, limit) {
  return NK.reading && NK.reading.line ? NK.reading.line(vector, 0.55, limit) : '';
}
const notaCont = notaConLimit([1, 6, 255, 0, 0, 0, 0, 0, 0, 0, 0, 0], 0);
const notaCerco = notaConLimit([1, 6, 255, 0, 0, 0, 0, 0, 0, 0, 0, 0], 1);
const notaCero = notaConLimit([1, 6, 255, 0, 0, 0, 0, 0, 0, 0, 0, 0], 1);
check('C: CONTENCION nota sin anticuerpos', !notaCont.includes('ANTICUERPO'), notaCont);
check('C: CERCO nota con 1 anticuerpo', notaCerco.includes('ANTICUERPO') && notaCerco.split('ANTICUERPO').length === 2, notaCerco);
check('C: CERO nota con 1 anticuerpo', notaCero.includes('ANTICUERPO') && notaCero.split('ANTICUERPO').length === 2, notaCero);

/* --- 3d. Ids distintos de anticuerpos (roots, edge, volley, pulse) --- */
const antRoots = NK.reading.antibodies([1, 6, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], 0.55, 1)[0];
const antEdge = NK.reading.antibodies([1, 6, 255, 0, 0, 0, 0, 0, 0, 0, 0, 0], 0.55, 1)[0];
const antVolley = NK.reading.antibodies([1, 4, 0, 255, 0, 0, 0, 0, 0, 0, 0, 0], 0.55, 1)[0];
const antPulse = NK.reading.antibodies([1, 4, 0, 0, 255, 0, 0, 0, 0, 0, 0, 0], 0.55, 1)[0];
const distinctIds = new Set([antRoots, antEdge, antVolley, antPulse]);
const expectedIds = ['roots', 'edge', 'volley', 'pulse'];
const allDistinct = distinctIds.size === 4 && expectedIds.every(id => distinctIds.has(id));
check('G: anticuerpos con ids distintos (roots, edge, volley, pulse)', allDistinct, Array.from(distinctIds).join(', '));

/* --- 5. habitShot no depende de readsPlayer --- */
check('E: habitShot es bandera propia', NK.DIFFICULTIES.contencion.habitShot === false && NK.DIFFICULTIES.cerco.habitShot === true
  && NK.DIFFICULTIES.contencion.readsPlayer === true, 'contencion readsPlayer=' + NK.DIFFICULTIES.contencion.readsPlayer + ' habitShot=' + NK.DIFFICULTIES.contencion.habitShot);

/* --- 6. Desde el Nodo 4 manda la muestra viva --- */
NK.save.data.genomeArchive = {
  runs: [{ vector: [1, 6, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], victory: false, cause: 'contacto' }],
  active: null,
  summary: { total: 1, victories: 0, zones: Array(9).fill(0), causes: { contacto: 1 } },
};
function sampleRun(frames) {
  NK.genome.active = null;
  NK.state.runStart = (NK.state.runStart || 0) + 1;
  NK.state.player = { x: W / 2, y: H / 2, r: 15 };
  NK.state.buffs = {};
  NK.state.buffRanks = {};
  NK.input = { isFiring: () => false, isFocus: () => false };
  for (let i = 0; i < frames; i++) NK.genome.observe(1 / 60);
}
setup('cerco', 'vega', 0);
sampleRun(720);
NK.state.nodeIndex = 0;
NK.bosses.spawn();
const earlyVector = NK.state.boss.genomeVector ? NK.state.boss.genomeVector[1] : null;
NK.state.boss = null;
NK.state.nodeIndex = 3;
NK.bosses.spawn();
const lateVector = NK.state.boss.genomeVector ? NK.state.boss.genomeVector[1] : null;
check('F: Nodo 1-3 usa el archivo (zona 6)', earlyVector === 6, 'zona=' + earlyVector);
check('F: desde el Nodo 4 usa la muestra viva (zona 4)', lateVector === 4, 'zona=' + lateVector);

let failed = 0;
for (const item of results) {
  if (!item.ok) failed += 1;
  console.log((item.ok ? 'OK   ' : 'FALLA') + ' ' + item.name + (item.ok ? '' : '\n      ' + item.detail));
}
console.log('');
console.log('RESULTADO ' + (results.length - failed) + '/' + results.length);
process.exit(failed ? 1 : 0);
