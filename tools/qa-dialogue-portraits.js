/* ============================================================
   Eco - Protocolo Kraken
   Retratos de hablante en la caja de dialogo: normalizacion de
   nombres con acentos, nombres compuestos y presencia real de
   los 19 WebP del manifiesto.
   ============================================================ */
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');
const noop = () => {};

function drawCtx() {
  const target = {
    canvas: { width: 0, height: 0 },
    measureText: () => ({ width: 0 }),
    createLinearGradient: () => ({ addColorStop: noop }),
    createRadialGradient: () => ({ addColorStop: noop }),
    getImageData: () => ({ data: [] }),
  };
  return new Proxy(target, {
    get(t, k) { if (k in t) return t[k]; return typeof k === 'symbol' ? undefined : noop; },
    set(t, k, v) { t[k] = v; return true; },
  });
}

function createEngine() {
  const makeStyle = () => new Proxy({}, {
    get(t, k) { return k in t ? t[k] : (typeof k === 'symbol' ? undefined : noop); },
    set(t, k, v) { t[k] = v; return true; },
  });
  function makeEl(tag) {
    const base = {
      tagName: tag || 'div', style: makeStyle(), dataset: {}, hidden: false,
      textContent: '', innerHTML: '', value: '', width: 0, height: 0,
      classList: { add: noop, remove: noop, toggle: noop, contains: () => false },
      children: [], addEventListener: noop, removeEventListener: noop,
      appendChild: noop, removeChild: noop, insertAdjacentHTML: noop,
      setAttribute: noop, getAttribute: () => null, focus: noop, select: noop,
      click: noop, remove: noop, cloneNode: () => makeEl(tag),
      querySelector: () => makeEl('div'), querySelectorAll: () => [],
      getBoundingClientRect: () => ({ left: 0, top: 0, width: 0, height: 0 }),
      getContext: () => drawCtx(),
    };
    return new Proxy(base, {
      get(t, k) { return k in t ? t[k] : (typeof k === 'symbol' ? undefined : noop); },
      set(t, k, v) { t[k] = v; return true; },
    });
  }
  class FakeImage {
    constructor() { this.complete = false; this.naturalWidth = 0; this.naturalHeight = 0; this.decode = () => Promise.resolve(); }
    addEventListener() {}
  }
  const sandbox = {
    console, Math, Number, Array, Object, Set, Map, String, Boolean, JSON, Promise,
    Infinity, NaN, isFinite, parseInt, parseFloat, Date, RegExp, Error, TypeError,
    URLSearchParams, Image: FakeImage,
    location: { search: '' },
    navigator: { userAgent: 'node', clipboard: { writeText: () => Promise.resolve() } },
    document: {
      createElement: (tag) => makeEl(tag), getElementById: () => makeEl('div'),
      querySelector: () => makeEl('div'), querySelectorAll: () => [],
      addEventListener: noop, execCommand: noop, body: makeEl('body'),
      documentElement: makeEl('html'),
    },
    window: null,
    localStorage: { getItem: () => null, setItem: noop, removeItem: noop },
    performance: { now: () => 0 }, requestAnimationFrame: noop,
    setTimeout: noop, clearTimeout: noop, addEventListener: noop,
    NK: {},
  };
  sandbox.window = sandbox; sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  for (const file of ['js/rng.js', 'js/config.js', 'js/core.js', 'js/assets.js',
    'js/entities.js', 'js/bosses.js', 'js/director.js', 'js/interface.js']) {
    vm.runInContext(fs.readFileSync(path.join(ROOT, file), 'utf8'), sandbox, { filename: file });
  }
  sandbox.NK.audio = new Proxy({ silenceInfo: () => null }, { get: (t, k) => (k in t ? t[k] : noop) });
  sandbox.NK.input = { movement: () => ({ x: 0, y: 0 }), isFocus: () => false, isFiring: () => false };
  return sandbox.NK;
}

const results = [];
function check(name, ok, detail) { results.push({ name, ok: !!ok, detail: detail || '' }); }

const NK = createEngine();
const map = NK.ui.speakerPortraits || {};
const furyMap = NK.ui.speakerFuryPortraits || {};
check('hay 20 retratos base (19 + IMPRESIÓN)', Object.keys(map).length === 20, 'claves=' + Object.keys(map).length);
check('hay 19 variantes de furia', Object.keys(furyMap).length === 19, 'claves=' + Object.keys(furyMap).length);

const cases = [
  ['VIGÍA', 'vigia'], ['CARROÑERO', 'carronero'], ['GÉMINIS', 'geminis'],
  ['ORÁCULO', 'oraculo'], ['LEVIATÁN', 'leviatan'], ['ALVÉOLO', 'alveolo'],
  ['BASTIÓN', 'bastion'], ['ANTÍFONA', 'antifona'], ['ECO', 'eco'],
  ['KRAKEN - LEVIATÁN', 'leviatan'], ['REVERSO', 'reverso'], ['PRESAGIO', 'presagio'],
  ['IMPRESIÓN', 'impresion'], ['HABLANTE DESCONOCIDO', ''],
];
const wrong = cases.filter(([name, expected]) => NK.ui.speakerPortraitKey(name) !== expected)
  .map(([name, expected]) => name + '->' + NK.ui.speakerPortraitKey(name) + ' (esperado ' + expected + ')');
check('normaliza acentos, mayusculas y nombres compuestos', wrong.length === 0, wrong.join(' | '));

check('furia usa la variante cuando existe', NK.ui.speakerPortraitFor('reverso', true).endsWith('reverso_furia.webp'),
  NK.ui.speakerPortraitFor('reverso', true));
check('furia cae al retrato normal si no hay variante', NK.ui.speakerPortraitFor('impresion', true).endsWith('impresion.webp'),
  NK.ui.speakerPortraitFor('impresion', true));

const allPortraits = Object.values(map).concat(Object.values(furyMap));
const missingFiles = allPortraits.filter((relative) => !fs.existsSync(path.join(ROOT, relative)));
check('los 39 WebP existen en disco', missingFiles.length === 0, missingFiles.join(',') || 'todos');
check('los retratos viven en assets/portraits/speakers',
  allPortraits.every((relative) => relative.startsWith('assets/portraits/speakers/')),
  Object.values(map).slice(0, 2).join(' '));

let passed = 0;
for (const item of results) {
  if (!item.ok) continue;
  passed += 1;
}
for (const item of results) {
  console.log((item.ok ? 'OK   ' : 'FALLA') + ' ' + item.name + (item.ok ? '' : ' | ' + item.detail));
}
console.log('');
console.log('RESULTADO ' + passed + '/' + results.length);
process.exit(passed === results.length ? 0 : 1);
