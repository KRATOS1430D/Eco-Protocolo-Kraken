/* qa-eco-memory.js - Paso 4: ECO recuerda (fantasma y cicatrices) */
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
  sandbox.window.NK.audio = new Proxy({}, { get: () => noop });
  sandbox.window.NK.ui = new Proxy({ showBanner: noop, updateHUD: noop, showToast: noop, showKrakenNote: noop }, { get: (t, p) => (p in t ? t[p] : noop) });
  load('js/entities.js');
  load('js/bosses.js');
  load('js/director.js');

  return { NK: sandbox.window.NK, store };
}

const env = createEnvironment();
const NK = env.NK;

const results = [];
function check(name, ok, detail) {
  results.push({ name, ok, detail: detail || '' });
}

function start(diff) {
  NK.save.data.maxProtocolUnlocked = true;
  NK.save.data.settings.difficulty = diff;
  NK.director.startRun();
  NK.state.player = { x: 300, y: 300, r: 15, shield: 0 };
  NK.state.lives = 1;
  NK.state.invuln = 0;
  NK.state.nodeIndex = 1;
  NK.state.boss = { def: { id: 2, name: 'COLMENA' }, attacks: [], timers: [], phase: 1 };
  NK.state.bossActive = true;
  NK.state.mode = 'playing';
}

function die(source, detail) {
  NK.state.mode = 'playing';
  NK.state.lives = 1;
  NK.state.invuln = 0;
  NK.state.player.shield = 0;
  NK.entities.damagePlayer(source, detail || null);
}

/* 1. La memoria nace vacia en cada incursion. */
start('cerco');
check('CERCO: la incursion empieza sin patron recordado',
  NK.state.deathPattern === null && NK.state.deathDetail === null,
  'pattern=' + String(NK.state.deathPattern));
check('CERCO: la incursion empieza sin muertes contadas', NK.state.incursionDeaths === 0,
  'muertes=' + NK.state.incursionDeaths);

/* 2. Morir guarda el patron SOLO en memoria de la incursion. */
die('haz', { x: 240, y: 300 });
check('muerte por haz: el patron queda en state.deathPattern', NK.state.deathPattern === 'haz',
  'pattern=' + String(NK.state.deathPattern));
check('muerte por haz: NO se escribe en el guardado',
  NK.save.data.lastDeathPattern === undefined && NK.save.data.settings.lastDeathPattern === undefined,
  'save=' + String(NK.save.data.lastDeathPattern) + ' settings=' + String(NK.save.data.settings.lastDeathPattern));
check('muerte: sube el contador de cicatrices de la incursion', NK.state.incursionDeaths === 1,
  'muertes=' + NK.state.incursionDeaths);

/* 3. El fantasma solo aparece con el patron correcto, al final del aviso. */
const base = { diffKey: 'cerco', pattern: 'haz', patternDetail: null, tellType: 'beam', tellTimer: 0.2, mode: 'playing' };
check('fantasma: aparece con el patron que mato, 0.35 s antes',
  NK.ecoMemory.ghostActive(base) === true);
check('fantasma: no aparece demasiado pronto', NK.ecoMemory.ghostActive(Object.assign({}, base, { tellTimer: 0.5 })) === false);
check('fantasma: no aparece con otro patron', NK.ecoMemory.ghostActive(Object.assign({}, base, { tellType: 'ring' })) === false);
check('fantasma: apagado en ABISMO',
  NK.ecoMemory.ghostActive(Object.assign({}, base, { diffKey: 'maximo' })) === false);
check('fantasma: apagado fuera de partida',
  NK.ecoMemory.ghostActive(Object.assign({}, base, { mode: 'menu' })) === false);
check('fantasma: sin patron registrado no aparece',
  NK.ecoMemory.ghostActive(Object.assign({}, base, { pattern: null })) === false);

/* 4. ABISMO registra la muerte pero nunca enciende el fantasma. */
start('maximo');
die('proyectil', { x: 10, y: 20 });
check('ABISMO: la muerte se registra en memoria', NK.state.deathPattern === 'proyectil',
  'pattern=' + String(NK.state.deathPattern));
check('ABISMO: el fantasma sigue apagado',
  NK.ecoMemory.ghostActive({ diffKey: 'maximo', pattern: 'proyectil', tellType: 'aimed', tellTimer: 0.2, mode: 'playing' }) === false);

/* 4b. CERO: la primera muerte reabre el Nodo y aun asi ECO aprende el patron. */
start('cero');
die('raiz', { x: 100, y: 200 });
check('CERO: la reapertura no impide recordar el patron',
  NK.state.deathPattern === 'raiz' && NK.state.mode === 'playing',
  'pattern=' + String(NK.state.deathPattern) + ' mode=' + NK.state.mode);

/* 5. El contador se reinicia con la incursion y tope de 5. */
start('cerco');
NK.state.incursionDeaths = 4;
die('contacto');
check('cicatrices: tope de 5 marcas', NK.state.incursionDeaths === 5,
  'muertes=' + NK.state.incursionDeaths);
start('cerco');
check('cicatrices: una nueva incursion vuelve a 0', NK.state.incursionDeaths === 0,
  'muertes=' + NK.state.incursionDeaths);
check('cicatrices: una nueva incursion olvida el patron', NK.state.deathPattern === null,
  'pattern=' + String(NK.state.deathPattern));

/* 6. El mapeo de fuente de dano a patron cubre las fuentes del juego. */
const mapping = {
  haz: 'beam', calibracion: 'beam_calibration', misil: 'homing', proyectil: 'aimed',
  esquirla: 'slag', muro: 'plate_wall', tentaculo: 'tentacle_close', quiste: 'cysts',
  raiz: 'roots', borde: 'edge', rafaga: 'volley', contacto: 'ring',
};
const bad = Object.keys(mapping).filter((source) => NK.ecoMemory.patternType(source, null) !== mapping[source]);
check('mapeo de dano a patron completo', bad.length === 0, bad.join(',') || 'ok');

let passed = 0;
for (const r of results) {
  console.log((r.ok ? 'OK   ' : 'FALLA') + ' ' + r.name + (r.detail ? ' [' + r.detail + ']' : ''));
  if (r.ok) passed++;
}
console.log('\nRESULTADO ECOMEMORY: ' + passed + '/' + results.length);
process.exit(passed === results.length ? 0 : 1);
