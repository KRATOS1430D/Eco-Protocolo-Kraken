/* QA replaySpecFor + executeAttack para 'raiz' y 'borde' */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const root = path.resolve(__dirname, '..');
const noop = () => {};

const sandbox = {
  console, setTimeout, clearTimeout, setInterval, clearInterval,
  Math, Object, Array, Number, String, Date,
  window: {},
  document: {
    addEventListener: noop, removeEventListener: noop,
    getElementById: () => ({ style: {}, dataset: {}, getContext: () => ({}) }),
    querySelector: () => null, querySelectorAll: () => [],
    createElement: () => ({ style: {}, dataset: {}, getContext: () => ({}) }),
    body: { appendChild: noop },
  },
};
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
vm.createContext(sandbox);

function load(file) {
  const code = fs.readFileSync(path.join(root, file), 'utf8');
  vm.runInContext(code, sandbox, { filename: file });
}

load('js/rng.js');
load('js/config.js');
load('js/core.js');
const NK = sandbox.window.NK;
NK.audio = new Proxy({}, { get: () => noop });
NK.ui = { showToast: noop, showBanner: noop, updateHUD: noop, updateBossBar: noop, showBossBar: noop, showBossIntro: noop, hideBossIntro: noop, showKrakenNote: noop, showFarewell: noop };
load('js/entities.js');
load('js/bosses.js');

let passed = 0;
let total = 0;
function check(label, cond, detail) {
  total += 1;
  if (cond) {
    passed += 1;
    console.log('OK    ' + label);
  } else {
    console.error('FAIL  ' + label + (detail ? ' :: ' + detail : ''));
  }
}

// 1. replaySpecFor('raiz')
const specRoots = NK.bosses.replaySpecFor('raiz');
check('replaySpecFor raiz devuelve type roots', specRoots && specRoots.type === 'roots', JSON.stringify(specRoots));
check('replaySpecFor raiz tiene tell y duration', specRoots && specRoots.tell === 1.0 && specRoots.duration === 2.2, JSON.stringify(specRoots));

// 2. replaySpecFor('borde')
const specEdge = NK.bosses.replaySpecFor('borde');
check('replaySpecFor borde devuelve type edge', specEdge && specEdge.type === 'edge', JSON.stringify(specEdge));
check('replaySpecFor borde tiene tell y duration', specEdge && specEdge.tell === 0.6 && specEdge.duration === 1.4, JSON.stringify(specEdge));

// Setup boss scenario for dispatch tests
NK.state.mode = 'playing';
NK.state.runMode = 'normal';
NK.state.W = 1350;
NK.state.H = 900;
NK.state.viewW = 900;
NK.state.diff = NK.DIFFICULTIES.cero;
NK.state.ship = Object.assign({}, NK.SHIPS.vega);
NK.state.player = { x: 450, y: 700, r: 15, vx: 0, vy: 0, shield: 0 };
NK.state.nodeIndex = 1;
NK.state.cycle = 1;
NK.state.hazard = { lanes: [], strips: [] };
NK.state.bossWalls = [];
NK.state.enemyBullets = [];
NK.bosses.spawn();
const boss = NK.state.boss;

// 3. replayLethalPattern con raiz
NK.bosses.replayLethalPattern('raiz');
check('replayLethalPattern(raiz) carga tellType roots', boss.tellType === 'roots' && boss.tellSpec.type === 'roots', 'tellType=' + boss.tellType);

// 4. replayLethalPattern con borde
NK.bosses.replayLethalPattern('borde');
check('replayLethalPattern(borde) carga tellType edge', boss.tellType === 'edge' && boss.tellSpec.type === 'edge', 'tellType=' + boss.tellType);

// 5. executeAttack({ type: 'roots' }) despacha a fireRoots
NK.state.bossWalls = [];
NK.bosses.executeAttack({ type: 'roots', tell: 1.0, duration: 2.2 });
const hasRootWall = NK.state.bossWalls.some(w => w.kind === 'root');
check('executeAttack roots genera muro kind root', hasRootWall, 'walls=' + NK.state.bossWalls.length);

// 6. executeAttack({ type: 'edge' }) despacha a fireEdgeSweep
NK.state.bossWalls = [];
NK.bosses.executeAttack({ type: 'edge' });
const hasEdgeWall = NK.state.bossWalls.some(w => w.kind === 'edge');
check('executeAttack edge genera muro kind edge', hasEdgeWall, 'walls=' + NK.state.bossWalls.length);

// 7. Causa de dano de la rafaga: revisa si las balas disparadas por firePredict / firePredictVolley tienen causa proyectil
NK.state.enemyBullets = [];
NK.bosses.executeAttack({ type: 'volley', count: 3, speed: 250 });
// El volley inicia un tell de lectura que despacha lectura_windup
if (boss.tellSpec && boss.tellSpec.type === 'lectura_windup') {
  NK.bosses.executeAttack({ type: 'lectura_windup' });
}
const bulletsSpawned = NK.state.enemyBullets.length;
const bulletTag = bulletsSpawned > 0 ? (NK.state.enemyBullets[0].tag || 'proyectil') : 'ninguno';
check('Causa dano rafaga revisada: balas sin tag caen en proyectil (por entities:1999)', bulletTag === 'proyectil' && bulletsSpawned > 0, 'balas=' + bulletsSpawned + ' tag=' + bulletTag);

console.log(`\nRESULTADO ${passed}/${total}`);
if (passed !== total) process.exit(1);
