/* qa-relee.js - KRAKEN RELEE (reapertura) solo en PROTOCOLO CERO */
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.resolve(__dirname, '..');
const noop = () => {};

function createEnvironment() {
  const banners = [];
  const sandbox = {
    console, setTimeout, clearTimeout, setInterval, clearInterval,
    requestAnimationFrame: noop, cancelAnimationFrame: noop,
    performance: { now: () => Date.now() },
    URLSearchParams: function (s) { this.get = () => null; this.has = () => false; this.forEach = noop; },
    location: { search: '', href: '' },
    navigator: { userAgent: 'node', maxTouchPoints: 0 },
    Image: function Image() {},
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
  sandbox.window.NK.ui = new Proxy({
    showBanner: (msg) => banners.push(msg),
  }, { get: (target, prop) => (prop in target ? target[prop] : noop) });
  load('js/entities.js');
  load('js/bosses.js');
  load('js/director.js');

  return { NK: sandbox.window.NK, banners };
}

const env = createEnvironment();
const NK = env.NK;

const results = [];
function check(name, ok, detail) {
  results.push({ name, ok, detail: detail || '' });
}

const originalRegisterDeath = NK.save.registerDeath.bind(NK.save);
let deathCalls = 0;
NK.save.registerDeath = (key, data) => { deathCalls++; return originalRegisterDeath(key, data); };

const originalLineNow = NK.reading.lineNow.bind(NK.reading);
let noteCalls = 0;
NK.reading.lineNow = () => { noteCalls++; return originalLineNow(); };

function start(diff) {
  NK.save.data.maxProtocolUnlocked = true;
  NK.save.data.settings.difficulty = diff;
  NK.director.startRun();
  NK.state.player = { x: 300, y: 300, r: 15, shield: 0 };
  NK.state.lives = 1;
  NK.state.invuln = 0;
  NK.state.nodeIndex = 1;
  NK.state.boss = { def: { id: 2, name: 'OOTECA' }, attacks: [], timers: [], phase: 1 };
  NK.state.bossActive = true;
  NK.state.mode = 'playing';
  deathCalls = 0;
  noteCalls = 0;
}

const diffs = [
  { key: 'contencion', label: 'CONTENCION', reopens: false },
  { key: 'cerco', label: 'CERCO', reopens: false },
  { key: 'cero', label: 'CERO', reopens: true },
  { key: 'maximo', label: 'ABISMO', reopens: false },
];

const summary = [];
for (const d of diffs) {
  start(d.key);
  NK.entities.damagePlayer('test_relee');
  const reopened = (NK.state.reopenedNodes || []).length;
  const playing = NK.state.mode === 'playing';
  const ok = d.reopens
    ? (reopened === 1 && playing && NK.state.lives === 1 && deathCalls === 0 && noteCalls === 1)
    : (reopened === 0 && NK.state.mode === 'over' && deathCalls === 1 && noteCalls === 1);
  summary.push(d.label + ': reopened=' + reopened + ' mode=' + NK.state.mode + ' deaths=' + deathCalls + ' notas=' + noteCalls);
  check(d.label + (d.reopens ? ' reabre' : ' NO reabre y archiva la muerte'), ok,
    'reopened=' + reopened + ' mode=' + NK.state.mode + ' lives=' + NK.state.lives + ' deaths=' + deathCalls + ' notas=' + noteCalls);
}

/* CERO: la segunda muerte en el mismo Nodo no reabre */
start('cero');
NK.entities.damagePlayer('primera_muerte');
const firstReopened = (NK.state.reopenedNodes || []).length;
NK.state.invuln = 0;
if (NK.players.local()) NK.players.local().invuln = 0;
NK.state.lives = 1;
NK.state.mode = 'playing';
NK.entities.damagePlayer('segunda_muerte');
const secondReopened = (NK.state.reopenedNodes || []).length;
check('CERO: la segunda muerte en el mismo Nodo cierra la incursion', firstReopened === 1 && secondReopened === 1 && NK.state.mode === 'over' && deathCalls === 1,
  'primera=' + firstReopened + ' segunda=' + secondReopened + ' mode=' + NK.state.mode + ' deaths=' + deathCalls);

/* CERO: el banner de relectura nombra el patron que mato al piloto */
start('cero');
NK.entities.damagePlayer('haz');
const releeBanner = env.banners[env.banners.length - 1] || '';
check('CERO: la relectura muestra el patron que mato', releeBanner === 'KRAKEN RELEE - HAZ DE PERFORACIÓN', releeBanner);

console.log(summary.join('\n'));
let passed = 0;
for (const r of results) {
  console.log((r.ok ? 'OK   ' : 'FALLA') + ' ' + r.name + (r.detail ? ' [' + r.detail + ']' : ''));
  if (r.ok) passed++;
}
console.log('\nRESULTADO RELEE: ' + passed + '/' + results.length);
process.exit(passed === results.length ? 0 : 1);
