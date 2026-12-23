/* qa-seal.js - Verificacion de la integracion del Sello como estado de integridad */
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.resolve(__dirname, '..');
const targetDir = process.argv[2] ? path.resolve(process.argv[2]) : root;
const noop = () => {};

function createEnvironment(baseDir) {
  const dir = baseDir || root;
  const bannerCounts = {};
  const baseUI = {
    showBanner: (msg) => {
      bannerCounts[msg] = (bannerCounts[msg] || 0) + 1;
    },
  };
  const mockUI = new Proxy(baseUI, {
    get: (target, prop) => (prop in target ? target[prop] : noop),
  });

  const sandbox = {
    console, setTimeout, clearTimeout, setInterval, clearInterval,
    requestAnimationFrame: noop, cancelAnimationFrame: noop,
    performance: { now: () => Date.now() },
    URLSearchParams,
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

  const load = (f) => vm.runInContext(fs.readFileSync(path.join(dir, f), 'utf8'), sandbox, { filename: f });
  load('js/rng.js');
  load('js/config.js');
  load('js/core.js');
  sandbox.window.NK.audio = new Proxy({}, { get: () => noop });
  sandbox.window.NK.ui = mockUI;
  load('js/entities.js');
  load('js/bosses.js');
  load('js/director.js');

  return {
    NK: sandbox.window.NK,
    bannerCounts,
    dir,
  };
}

const env = createEnvironment(targetDir);
const { NK, bannerCounts } = env;

const results = [];
function check(name, ok, detail) {
  results.push({ name, ok, detail: detail !== undefined ? detail : '' });
}

function startTestRun(diffKey) {
  NK.save.data.maxProtocolUnlocked = true;
  NK.save.data.settings.difficulty = diffKey;
  NK.director.startRun();
}

/* a) inicio con sello intacto y reinicio tras rotura en CONTENCION, CERCO, CERO y ABISMO */
const diffs = ['contencion', 'cerco', 'cero', 'maximo'];
let allIntact = true;
let allResetOk = true;
const intactDetails = [];
for (const d of diffs) {
  startTestRun(d);
  const intact = (NK.state.sealBroken === false) && (NK.state.runHits === 0) && (NK.state.difficulty === d);
  if (!intact) allIntact = false;

  // Rompemos el sello
  NK.state.player = { x: 300, y: 300, r: 15, shield: 0, lives: 3 };
  NK.state.lives = 3;
  NK.state.invuln = 0;
  NK.entities.damagePlayer('test_break');
  const brokenBeforeReset = (NK.state.sealBroken === true) && (NK.state.runHits > 0);

  // Reiniciamos con startRun de nuevo
  startTestRun(d);
  const resetOk = (NK.state.sealBroken === false) && (NK.state.runHits === 0);
  if (!brokenBeforeReset || !resetOk) allResetOk = false;

  intactDetails.push(d + ': intact=' + intact + ' reset=' + resetOk);
}
check('a) inicio con sello intacto y reinicio en las 4 dificultades', allIntact && allResetOk, intactDetails.join(', '));

/* b) impacto absorbido por escudo: sello roto y sealBroken === (runHits > 0) */
startTestRun('contencion');
NK.state.player = { x: 300, y: 300, r: 15, shield: 1, lives: 3 };
NK.state.lives = 3;
NK.state.invuln = 0;
NK.state.sealBroken = false;
NK.state.runHits = 0;
NK.entities.damagePlayer('test_hit');
const bOk = (NK.state.player.shield === 0) &&
            (NK.state.sealBroken === true) &&
            (NK.state.sealBroken === (NK.state.runHits > 0)) &&
            (NK.state.lives === 3);
check('b) impacto absorbido por escudo rompe sello y sincroniza runHits', bOk,
  'shield=' + NK.state.player.shield + ' sealBroken=' + NK.state.sealBroken + ' runHits=' + NK.state.runHits + ' lives=' + NK.state.lives);

/* c) impacto sin escudo con mas de una vida: sello roto, el jugador NO muere, pierde 1 vida */
startTestRun('contencion');
NK.state.player = { x: 300, y: 300, r: 15, shield: 0, lives: 3 };
NK.state.lives = 3;
NK.state.invuln = 0;
NK.state.sealBroken = false;
NK.state.runHits = 0;
NK.entities.damagePlayer('test_hit_c');
const cOk = (NK.state.sealBroken === true) &&
            (NK.state.lives === 2) &&
            (NK.state.mode === 'playing');
check('c) impacto sin escudo pierde 1 vida y NO muere de golpe', cOk,
  'lives=' + NK.state.lives + ' mode=' + NK.state.mode + ' sealBroken=' + NK.state.sealBroken);

/* d) segundo impacto: showBanner no se llama de nuevo (cuenta las llamadas) */
startTestRun('contencion');
bannerCounts['EL SELLO SE ROMPE'] = 0;
NK.state.player = { x: 300, y: 300, r: 15, shield: 0, lives: 4 };
NK.state.lives = 4;
NK.state.invuln = 0;
NK.state.sealBroken = false;
NK.state.runHits = 0;

NK.entities.damagePlayer('first_hit');
const callsFirst = bannerCounts['EL SELLO SE ROMPE'] || 0;
NK.state.invuln = 0; // quitar invulnerabilidad para permitir segundo golpe
NK.state.player.invuln = 0;
NK.entities.damagePlayer('second_hit');
const callsSecond = bannerCounts['EL SELLO SE ROMPE'] || 0;
const dOk = (callsFirst === 1) && (callsSecond === 1);
check('d) segundo impacto: showBanner no se repite', dOk,
  'llamadas golpe1=' + callsFirst + ', llamadas golpe2=' + callsSecond);

/* e) impacto durante invulnerabilidad: sello intacto */
startTestRun('contencion');
NK.state.player = { x: 300, y: 300, r: 15, shield: 0, lives: 3 };
NK.state.lives = 3;
NK.state.invuln = 2.0;
NK.state.player.invuln = 2.0;
NK.state.sealBroken = false;
NK.state.runHits = 0;
NK.entities.damagePlayer('invuln_hit');
const eOk = (NK.state.sealBroken === false) && (NK.state.runHits === 0) && (NK.state.lives === 3);
check('e) impacto durante invulnerabilidad no rompe sello', eOk,
  'sealBroken=' + NK.state.sealBroken + ' runHits=' + NK.state.runHits + ' lives=' + NK.state.lives);

/* f) CERO: muerte -> reapertura -> el sello sigue roto */
startTestRun('cero');
NK.state.player = { x: 300, y: 300, r: 15, shield: 0, lives: 1 };
NK.state.lives = 1;
NK.state.invuln = 0;
NK.state.nodeIndex = 1;
// Para que KRAKEN RELEE reabra, necesita un jefe o minibefe activo y estar en playing
NK.state.boss = { def: { id: 1, name: 'VIGIA' }, attacks: [], timers: [] };
NK.state.bossActive = true;
NK.entities.damagePlayer('fatal_hit_cero');
// En CERO damagePlayer resta la vida -> llega a 0 -> playerDied llama tryReopenAfterDeath
const fOk = (NK.state.reopenedNodes && NK.state.reopenedNodes.length === 1) &&
            (NK.state.lives === 1) &&
            (NK.state.sealBroken === true);
check('f) CERO: reapertura mantiene el sello roto', fOk,
  'reopenedNodes=' + JSON.stringify(NK.state.reopenedNodes) + ' lives=' + NK.state.lives + ' sealBroken=' + NK.state.sealBroken);

/* g) addScore da el mismo valor con state.sealed (true/false) y state.sealBroken (true/false) */
startTestRun('contencion');
const scoreCases = [];
const configs = [
  { sealed: false, sealBroken: false },
  { sealed: false, sealBroken: true },
  { sealed: true, sealBroken: false },
  { sealed: true, sealBroken: true },
];
for (const cfg of configs) {
  NK.state.score = 0;
  NK.state.sealed = cfg.sealed;
  NK.state.sealBroken = cfg.sealBroken;
  NK.director.addScore(500);
  scoreCases.push(NK.state.score);
}
const allScoresEqual = scoreCases.every((s) => s === scoreCases[0] && s > 0);
check('g) addScore otorga el mismo valor en los 4 casos (sealed x sealBroken)', allScoresEqual,
  'puntuaciones=' + scoreCases.join(', '));

/* h) minTellFor y hazardCorridor: prueba de comportamiento con state.sealed true y false */
let hOk = false;
let hDetail = '';
if (typeof NK.bosses._minTellFor !== 'function' || typeof NK.entities._hazardCorridor !== 'function') {
  hOk = false;
  hDetail = '_minTellFor o _hazardCorridor no estan expuestos';
} else {
  NK.state.sealed = false;
  const tellFalse = NK.bosses._minTellFor('roots');
  const corridorFalse = NK.entities._hazardCorridor();

  NK.state.sealed = true;
  const tellTrue = NK.bosses._minTellFor('roots');
  const corridorTrue = NK.entities._hazardCorridor();

  hOk = (tellFalse === 0.55) && (tellTrue === 0.55) &&
        (corridorFalse === 110) && (corridorTrue === 110);
  hDetail = 'tell[false=' + tellFalse + ', true=' + tellTrue + '], corridor[false=' + corridorFalse + ', true=' + corridorTrue + ']';
}
check('h) minTellFor y hazardCorridor por comportamiento no varian con sealed', hOk, hDetail);

/* i) grep en js/ de "state.sealed", "SEAL_MODES", "seal-mode": debe estar vacia */
const jsFiles = ['config.js', 'core.js', 'entities.js', 'bosses.js', 'director.js', 'interface.js', 'rng.js'];
const matches = [];
for (const f of jsFiles) {
  const code = fs.readFileSync(path.join(targetDir, 'js', f), 'utf8');
  const lines = code.split('\n');
  lines.forEach((line, idx) => {
    if (line.includes('state.sealed') || line.includes('SEAL_MODES') || line.includes('seal-mode')) {
      matches.push(f + ':' + (idx + 1) + ' ' + line.trim());
    }
  });
}
const iOk = matches.length === 0;
check('i) grep en js/ de state.sealed, SEAL_MODES, seal-mode esta limpio', iOk,
  matches.length === 0 ? 'limpio' : matches.join('; '));

/* Resumen final */
let passed = 0;
for (const r of results) {
  const status = r.ok ? 'OK   ' : 'FALLA';
  console.log(status + ' ' + r.name + (r.detail ? ' [' + r.detail + ']' : ''));
  if (r.ok) passed++;
}
console.log('\nRESULTADO ' + passed + '/' + results.length);

if (passed !== results.length) {
  process.exit(1);
}
