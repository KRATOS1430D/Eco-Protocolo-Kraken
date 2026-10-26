/* Verificacion del Paso 2 (Ruta 2): lectura de KRAKEN.
   Carga js/rng.js, js/config.js y js/core.js en un DOM minimo de Node y fuerza
   incursiones con habitos distintos para comparar la linea KRAKEN ANOTO.
   Cubre tambien el minimo de muestras (600): por debajo no hay nota. */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.resolve(__dirname, '..');
const MIN_SECONDS = 10; // espejo de GENOME_MIN_SECONDS en js/core.js
const noop = () => {};
const makeElement = () => ({
  style: {}, dataset: {}, textContent: '', innerHTML: '',
  classList: { add: noop, remove: noop, toggle: noop, contains: () => false },
  appendChild: noop, removeChild: noop, remove: noop, setAttribute: noop,
  addEventListener: noop, getContext: () => null, getBoundingClientRect: () => ({ width: 0, height: 0, left: 0, top: 0 }),
  querySelector: () => makeElement(), querySelectorAll: () => [],
});

const store = {};
const sandbox = {
  console,
  setTimeout, clearTimeout, setInterval, clearInterval,
  requestAnimationFrame: noop, cancelAnimationFrame: noop,
  performance: { now: () => Date.now() },
  navigator: { userAgent: 'node', maxTouchPoints: 0 },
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

for (const file of ['js/rng.js', 'js/config.js', 'js/core.js']) {
  vm.runInContext(fs.readFileSync(path.join(root, file), 'utf8'), sandbox, { filename: file });
}
const NK = sandbox.window.NK;

let serial = 0;
/* Fuerza una incursion: zona fija u oscilante, disparo, poderes y Nodo. */
function forceRun(opts) {
  const o = Object.assign({ node: 0, frames: 720, firing: true, focus: false, powers: [], x: 450, y: 350, sweep: null, diff: NK.DIFFICULTIES.maximo }, opts);
  NK.state.diff = o.diff;
  NK.state.mode = 'playing';
  NK.state.W = 900;
  NK.state.H = 700;
  NK.state.runStart = ++serial;
  NK.state.nodeIndex = o.node;
  NK.state.buffs = {};
  NK.state.buffRanks = {};
  o.powers.forEach((key) => { NK.state.buffRanks[key] = 1; });
  NK.state.routeHistory = [];
  NK.state.player = { x: o.x, y: o.y };
  NK.input = { isFiring: () => o.firing, isFocus: () => o.focus };
  NK.genome.active = null;
  for (let i = 0; i < o.frames; i++) {
    if (o.sweep) {
      NK.state.player.x = o.sweep.from + (o.sweep.to - o.sweep.from) * (i / o.frames);
      NK.state.player.y = o.sweep.y;
    }
    NK.genome.observe();
  }
  return NK.genome.snapshot();
}

const results = [];
const check = (name, ok, detail) => results.push({ name, ok, detail });

/* Escenario A: acampar abajo a la izquierda, disparando sin parar. */
const vectorCamp = forceRun({ node: 0, x: 90, y: 660, firing: true });
const lineCamp = NK.reading.lineNow();
check('A: zona inferior izquierda', lineCamp.indexOf('VIVES EN EL TERCIO INFERIOR IZQUIERDO') > 0, lineCamp);
check('A: anota el disparo constante', lineCamp.indexOf('DISPARAS SIN PARAR') > 0, lineCamp);
check('A: nombra los dos anticuerpos', lineCamp.indexOf('RAICES QUE CIERRAN ESE CARRIL') > 0 && lineCamp.indexOf('RAFAGA QUE CASTIGA LA QUIETUD') > 0, lineCamp);
check('A: solo ASCII', /^[\x20-\x7E]+$/.test(lineCamp), lineCamp);

/* Escenario B: moverse por el centro con un unico poder y sin disparar. */
const vectorCenter = forceRun({ node: 0, sweep: { from: 400, to: 500, y: 350 }, firing: false, powers: ['triple'] });
const lineCenter = NK.reading.lineNow();
check('B: zona centro', lineCenter.indexOf('VIVES EN EL CENTRO') > 0, lineCenter);
check('B: anota el poder repetido', lineCenter.indexOf('USAS SIEMPRE EL MISMO PODER') > 0, lineCenter);
check('B: texto distinto al de A', lineCenter !== lineCamp, lineCenter);
check('B: solo ASCII', /^[\x20-\x7E]+$/.test(lineCenter), lineCenter);

/* Escenario C: pegado al borde derecho, con dos poderes. */
const lineEdge = (forceRun({ node: 0, x: 860, y: 350, firing: false, powers: ['triple', 'laser'] }), NK.reading.lineNow());
check('C: anota el borde', lineEdge.indexOf('TE PEGAS A LOS BORDES') > 0, lineEdge);

/* Minimo de muestras: por debajo no hay nota, justo en el minimo si. */
const shortVector = forceRun({ node: 0, x: 90, y: 660, frames: MIN_SECONDS * 60 - 1 });
const shortLine = NK.reading.lineNow();
check('D: bajo el minimo no hay muestra', shortVector === null, String(shortVector));
check('D: bajo el minimo no hay nota', shortLine === '', '[' + shortLine + ']');

forceRun({ node: 0, x: 90, y: 660, frames: MIN_SECONDS * 60 });
const minLine = NK.reading.lineNow();
check('E: en el minimo si hay nota', minLine.indexOf('KRAKEN ANOTO:') === 0, minLine);

/* Acumulado para el Codice. */
NK.save.data.genomeArchive = {
  runs: [{ vector: vectorCamp, victory: false, cause: 'contacto' }, { vector: vectorCenter, victory: false, cause: 'contacto' }],
  active: null,
  summary: { total: 2, victories: 0, zones: Array(9).fill(0), causes: { contacto: 2 } },
};
const acc = NK.reading.accumulated();
check('F: acumulado cuenta las muestras', acc.samples === 2 && acc.traits.length >= 1, JSON.stringify(acc));

/* El cierre de la incursion archiva exactamente el mismo vector que la muestra. */
forceRun({ node: 0, x: 90, y: 660 });
const beforeFinish = NK.genome.snapshot();
NK.state.lastDamageSource = 'en curso';
NK.genome.finish({ score: 100, node: 0, cycle: 1, scrap: 0, victory: false, ship: 'VEGA', difficulty: 'CONTENCION' });
const archivedRun = NK.save.data.genomeArchive.runs.slice(-1)[0];
check('G: finish archiva el vector de la muestra', JSON.stringify(archivedRun.vector) === JSON.stringify(beforeFinish), JSON.stringify(archivedRun.vector));

let failed = 0;
for (const item of results) {
  if (!item.ok) failed += 1;
  console.log((item.ok ? 'OK   ' : 'FALLA') + ' ' + item.name);
}
console.log('');
console.log('A (acampar abajo): ' + lineCamp);
console.log('B (centro):        ' + lineCenter);
console.log('C (borde derecho): ' + lineEdge);
console.log('D (' + (MIN_SECONDS * 60 - 1) + ' fotogramas): [' + shortLine + ']');
console.log('E (' + (MIN_SECONDS * 60) + ' fotogramas): ' + minLine);
console.log('');
console.log('RESULTADO ' + (results.length - failed) + '/' + results.length);
process.exit(failed ? 1 : 0);
