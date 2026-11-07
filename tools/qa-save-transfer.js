/* qa-save-transfer.js - Paso 5: exportar/importar el guardado completo */
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.resolve(__dirname, '..');
const noop = () => {};

function createEnvironment() {
  const store = {};
  const sandbox = {
    console, setTimeout, clearTimeout, setInterval, clearInterval,
    requestAnimationFrame: noop, cancelAnimationFrame: noop,
    performance: { now: () => Date.now() },
    URLSearchParams: function (s) { this.get = () => null; this.has = () => false; this.forEach = noop; },
    location: { search: '', href: '' },
    navigator: { userAgent: 'node', maxTouchPoints: 0 },
    Image: function Image() {},
    localStorage: {
      getItem: (k) => (Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null),
      setItem: (k, v) => { store[k] = String(v); },
      removeItem: (k) => { delete store[k]; },
    },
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
  return { NK: sandbox.window.NK, store, sandbox };
}

const env = createEnvironment();
const NK = env.NK;

const results = [];
function check(name, ok, detail) {
  results.push({ name, ok, detail: detail || '' });
}

const toasts = [];
NK.ui = { showToast: (message, tone) => toasts.push({ message, tone }) };

function resetSave() {
  try { env.store['navecitas.protocolo_kraken.save.v1'] = null; } catch (e) { /* noop */ }
  delete env.store['navecitas.protocolo_kraken.save.v1'];
  NK.save.load();
}

/* 1. Exportar produce un texto identificable y completo. */
resetSave();
NK.save.data.scrap = 4321;
NK.save.data.settings.difficulty = 'cero';
NK.save.data.settings.reduceMotion = true;
NK.save.data.records.contencion = { bestScore: 9876, bestNode: 4, bestCycle: 2 };
NK.save.data.achievements = ['cero_campana'];
NK.save.data.upgrades.cadence = 3;
NK.save.data.deaths = { 'nodo-1': 2, 'nodo-3': 1 };
NK.save.data.genomeArchive.summary.total = 4;
const text = NK.save.exportSave();
check('exportar devuelve texto', typeof text === 'string' && text.length > 20, 'len=' + String(text && text.length));
check('la copia identifica el formato', text.indexOf('ECO-SAVE') >= 0);

/* 2. Ida y vuelta: se restaura TODO. */
NK.save.importSave(text);
check('importar restaura chatarra', NK.save.data.scrap === 4321, 'scrap=' + NK.save.data.scrap);
check('importar restaura records', NK.save.data.records.contencion.bestScore === 9876, 'score=' + NK.save.data.records.contencion.bestScore);
check('importar restaura logros', NK.save.data.achievements.includes('cero_campana'));
check('importar restaura Taller', NK.save.data.upgrades.cadence === 3, 'cadence=' + NK.save.data.upgrades.cadence);
check('importar restaura registro de muertes', NK.save.data.deaths['nodo-1'] === 2, 'nodo-1=' + NK.save.data.deaths['nodo-1']);
check('importar restaura genoma', NK.save.data.genomeArchive.summary.total === 4, 'total=' + NK.save.data.genomeArchive.summary.total);
check('importar restaura ajustes', NK.save.data.settings.reduceMotion === true && NK.save.data.settings.difficulty === 'cero');
check('importar deja version 14', NK.save.data.version === 14, 'version=' + NK.save.data.version);

/* 3. Basura y copias corruptas se rechazan sin romper el guardado. */
const before = JSON.stringify(NK.save.data);
const bad = [
  '',
  'esto no es json',
  JSON.stringify({ magic: 'OTRO', version: 14, data: {} }),
  JSON.stringify({ magic: 'ECO-SAVE', version: 99, data: {} }),
  JSON.stringify({ magic: 'ECO-SAVE', version: 14, data: null }),
  JSON.stringify({ magic: 'ECO-SAVE', version: 14, data: { settings: [] } }),
  JSON.stringify({ magic: 'ECO-SAVE', version: 14, data: { records: [] } }),
  'x'.repeat(200001),
];
let rejected = 0;
for (const sample of bad) if (NK.save.importSave(sample) === false) rejected++;
check('rechaza las 8 copias invalidas', rejected === bad.length, rejected + '/' + bad.length);
check('un rechazo no modifica el guardado', JSON.stringify(NK.save.data) === before);

/* 4. Migracion v1: rellena defaults y conserva ajustes basicos. */
const v1 = JSON.stringify({ magic: 'ECO-SAVE', version: 1, data: { ships: ['titan'], settings: { ship: 'titan' }, stats: { runs: 5 }, history: [] } });
const okV1 = NK.save.importSave(v1);
check('acepta un guardado v1', okV1 === true);
check('v1 migra a version 14', NK.save.data.version === 14, 'version=' + NK.save.data.version);
check('v1 conserva la nave', NK.save.data.settings.ship === 'titan', 'ship=' + NK.save.data.settings.ship);
check('v1 conserva stats', NK.save.data.stats.runs === 5, 'runs=' + NK.save.data.stats.runs);

/* 5. Migracion v13: records antiguos siguen llegando. */
const v13 = JSON.stringify({ magic: 'ECO-SAVE', version: 13, data: { records: { contencion: { bestScore: 1234, bestNode: 3, bestCycle: 2 } }, settings: { difficulty: 'normal' } } });
const okV13 = NK.save.importSave(v13);
check('acepta un guardado v13', okV13 === true);
check('v13 migra records', NK.save.data.records.contencion.bestScore === 1234, 'score=' + NK.save.data.records.contencion.bestScore);
check('v13 migra dificultad antigua', NK.save.data.settings.difficulty === 'contencion', 'diff=' + NK.save.data.settings.difficulty);

let passed = 0;
for (const r of results) {
  console.log((r.ok ? 'OK   ' : 'FALLA') + ' ' + r.name + (r.detail ? ' [' + r.detail + ']' : ''));
  if (r.ok) passed++;
}
console.log('\nRESULTADO SAVETRANSFER: ' + passed + '/' + results.length);
process.exit(passed === results.length ? 0 : 1);
