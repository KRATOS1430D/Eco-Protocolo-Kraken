/* qa-weekly.js - Invasión semanal: semana ISO local, semilla fija, Nodo y mejor marca local */
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.resolve(__dirname, '..');
const noop = () => {};

function createSandbox() {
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
  sandbox.__load = (f) => vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), sandbox, { filename: f });
  return sandbox;
}

const results = [];
function check(name, ok, detail) {
  results.push({ name, ok, detail: detail || '' });
}

const game = createSandbox();
game.__load('js/rng.js');
game.__load('js/weekly.js');
const W = game.window.NK.weekly;
const RNG = game.window.NK.rng;

function makeDate(sb, y, m, d) {
  return vm.runInContext('new Date(' + y + ',' + (m - 1) + ',' + d + ', 12, 0, 0)', sb);
}
function localDate(y, m, d) { return makeDate(game, y, m, d); }

const keys = [
  [[2024, 12, 30], '2025-W01'],
  [[2025, 1, 5], '2025-W01'],
  [[2025, 12, 28], '2025-W52'],
  [[2025, 12, 29], '2026-W01'],
  [[2026, 1, 4], '2026-W01'],
  [[2026, 1, 5], '2026-W02'],
  [[2026, 12, 26], '2026-W52'],
  [[2026, 12, 28], '2026-W53'],
  [[2027, 1, 3], '2026-W53'],
  [[2027, 1, 4], '2027-W01'],
];
keys.forEach(([ymd, expected]) => {
  const got = W.weekKey(localDate(ymd[0], ymd[1], ymd[2]));
  check('weekKey ' + ymd.join('-') + ' = ' + expected, got === expected, got);
});

const sat = W.info(localDate(2026, 12, 26));
const sun = W.info(localDate(2026, 12, 27));
const mon = W.info(localDate(2026, 12, 28));
check('misma semana de lunes a domingo', sat.key === sun.key && sat.seedLabel === sun.seedLabel && sat.node === sun.node, sat.key + ' / ' + sun.key);
check('semana siguiente cambia clave y semilla', mon.key !== sat.key && mon.seedLabel !== sat.seedLabel, sat.key + ' -> ' + mon.key);
check('semilla visible ECO-2026-W52', sat.seedLabel === 'ECO-2026-W52', sat.seedLabel);
const seedNumber = RNG.hashSeed('ECO-2026-W52');
RNG.setSeed(sat.seedLabel);
const s1 = RNG.getSeed();
RNG.setSeed(seedNumber);
check('?seed=ECO-2026-W52 da la misma partida', s1 === RNG.getSeed() && s1 === seedNumber, s1 + ' / ' + RNG.getSeed());
check('Nodo de 2026-W52 = 02', sat.node === 2, String(sat.node));
check('lunes 21 y domingo 27 de diciembre', sat.monday === '2026-12-21' && sat.sunday === '2026-12-27', sat.monday + ' / ' + sat.sunday);
const satByKey = W.info('2026-W52');
check('info(clave) coincide con info(fecha)', JSON.stringify(satByKey) === JSON.stringify(sat), JSON.stringify(satByKey));
const pastInfo = W.info('2025-W01');
check('clave pasada 2025-W01: lunes 2024-12-30 y Nodo 01', pastInfo.key === '2025-W01' && pastInfo.monday === '2024-12-30' && pastInfo.node === 1 && pastInfo.seedLabel === 'ECO-2025-W01', JSON.stringify(pastInfo));
check('clave invalida cae a la semana actual', W.info('2026-W99').key === W.info().key && W.info('nada').key === W.info().key, W.info('2026-W99').key);
const code = W.codeFor('2026-W52', 12450);
check('codeFor: ECO-2026-W52-12450', code === 'ECO-2026-W52-12450' && W.codeFor('2026-W99', 10) === '' && W.codeFor('2026-W52', -5) === 'ECO-2026-W52-0', code + ' / ' + W.codeFor('2026-W52', -5));
const parsedCode = W.parseCode('  eco-2026-w52-12450 ');
check('parseCode lee el codigo pegado', parsedCode && parsedCode.weekKey === '2026-W52' && parsedCode.score === 12450 && parsedCode.node === 2 && parsedCode.seedLabel === 'ECO-2026-W52', JSON.stringify(parsedCode));
check('parseCode rechaza codigos invalidos', ['', 'ECO-2026-W99-10', 'ECO-2026-W52-abc', 'ECO-2026-W52--5', 'ECO-2025-W01', 'ECO-2026-W52-1-2'].every((t) => W.parseCode(t) === null));

// Rotación de Nodo en un año completo: siempre 1..10 y determinista.
let nodesOk = true;
for (let i = 0; i < 366; i++) {
  const d = makeDate(game, 2026, 1, 1 + i);
  const info = W.info(d);
  if (info.node < 1 || info.node > 10 || info.node !== W.info(d).node) nodesOk = false;
}
check('rotacion de Nodo 1..10 estable en 366 dias', nodesOk);

// Paridad con la copia de la landing.
const gameSrc = fs.readFileSync(path.join(root, 'js/weekly.js'), 'utf8').replace(/\r\n/g, '\n');
const landSrc = fs.readFileSync(path.join(root, 'landing/weekly.js'), 'utf8').replace(/\r\n/g, '\n');
check('landing/weekly.js es copia literal de js/weekly.js', gameSrc === landSrc);

const landing = createSandbox();
landing.__load('landing/weekly.js');
const WL = landing.window.NK.weekly;
let parityOk = true;
let parityDiff = '';
for (let i = 0; i < 400; i++) {
  const gd = makeDate(game, 2025, 12, 1 + i);
  const ld = makeDate(landing, 2025, 12, 1 + i);
  const pick = (info) => JSON.stringify([info.key, info.seedLabel, info.node, info.monday, info.sunday]);
  const a = pick(W.info(gd));
  const b = pick(WL.info(ld));
  if (a !== b) { parityOk = false; parityDiff = a + ' != ' + b; break; }
}
check('juego y landing calculan lo mismo (400 dias)', parityOk, parityDiff);
check('juego y landing calculan lo mismo por clave', JSON.stringify(W.info('2026-W51')) === JSON.stringify(WL.info('2026-W51')), JSON.stringify(WL.info('2026-W51')));

// Guardado local: mejor marca semanal sin cuentas.
game.__load('js/config.js');
game.__load('js/core.js');
const NK = game.window.NK;
check('el guardado trae weekly vacio', NK.save.data.weekly && typeof NK.save.data.weekly === 'object', JSON.stringify(NK.save.data.weekly));

const firstRun = { score: 1200, node: 8, weeklyNode: 2, ship: 'VEGA', seed: 'ECO-2026-W52', weekKey: '2026-W52', victory: false };
const lowRun = { score: 900, node: 6, weeklyNode: 2, ship: 'VEGA', seed: 'ECO-2026-W52', weekKey: '2026-W52', victory: false };
const highRun = { score: 2500, node: 10, weeklyNode: 2, ship: 'VEGA', seed: 'ECO-2026-W52', weekKey: '2026-W52', victory: true };
const otherRun = { score: 100, node: 4, weeklyNode: 3, ship: 'VEGA', seed: 'ECO-2026-W53', weekKey: '2026-W53', victory: false };
const r1 = NK.save.updateWeeklyRecord(firstRun);
const afterFirst = NK.save.data.weekly['2026-W52'];
check('guarda la primera marca semanal', r1 === true && afterFirst && afterFirst.score === 1200, JSON.stringify(afterFirst));
const r2 = NK.save.updateWeeklyRecord(lowRun);
const afterLow = NK.save.data.weekly['2026-W52'];
check('una marca menor no pisa la mejor', r2 === false && afterLow.score === 1200, String(afterLow.score));
const r3 = NK.save.updateWeeklyRecord(highRun);
const afterHigh = NK.save.data.weekly['2026-W52'];
check('una marca mayor actualiza la mejor', r3 === true && afterHigh.score === 2500 && afterHigh.victory === true, JSON.stringify(afterHigh));
const r4 = NK.save.updateWeeklyRecord(otherRun);
check('cada semana guarda su propia marca', r4 === true && NK.save.data.weekly['2026-W53'].score === 100, JSON.stringify(NK.save.data.weekly['2026-W53']));

// Una incursion semanal no ensucia el diario normal.
const rec = NK.save.data.records[NK.save.data.settings.difficulty];
const before = (rec.dailyHistory || []).length;
NK.state.weekly = { key: '2026-W52', node: 2, seed: 'ECO-2026-W52' };
NK.save.recordRun();
const withWeekly = (NK.save.data.records[NK.save.data.settings.difficulty].dailyHistory || []).length;
NK.state.weekly = null;
NK.save.recordRun();
const afterNormal = (NK.save.data.records[NK.save.data.settings.difficulty].dailyHistory || []).length;
check('recordRun ignora la incursion semanal y archiva la normal', withWeekly === before && afterNormal === before + 1, before + ' -> ' + withWeekly + ' -> ' + afterNormal);

// Arranque real: startRun({ weekly: true }) en CONTENCIÓN, directo en el Nodo de la semana.
NK.audio = new Proxy({}, { get: () => noop });
NK.ui = new Proxy({ showBanner: noop, showToast: noop, updateHUD: noop, updateThreat: noop, hideThreat: noop }, { get: (target, prop) => (prop in target ? target[prop] : noop) });
game.__load('js/entities.js');
game.__load('js/bosses.js');
game.__load('js/director.js');
const nowInfo = NK.weekly.info();
NK.save.data.settings.difficulty = 'cero';
NK.save.data.settings.runMode = 'calibracion';
let weeklyStartOk = false;
let weeklyStartDetail = '';
try {
  NK.director.startRun({ weekly: true });
  const st = NK.state;
  weeklyStartOk = st.difficulty === 'contencion' && st.diff && st.diff.key === 'contencion'
    && st.runMode === 'campana' && st.nodeIndex === nowInfo.node - 1
    && !!(st.boss && st.boss.def && st.boss.def.id === nowInfo.node)
    && NK.rng.getSeed() === NK.rng.hashSeed(nowInfo.seedLabel)
    && st.weekly && st.weekly.key === nowInfo.key && st.weekly.seed === nowInfo.seedLabel
    && NK.save.data.settings.difficulty === 'cero' && NK.save.data.settings.runMode === 'calibracion';
  weeklyStartDetail = 'diff=' + st.difficulty + ' runMode=' + st.runMode + ' nodo=' + (st.nodeIndex + 1) + ' jefe=' + (st.boss && st.boss.def && st.boss.def.id) + ' seed=' + NK.rng.getSeed();
} catch (e) {
  weeklyStartDetail = String(e && e.message || e);
}
check('startRun semanal: CONTENCIÓN, Nodo de la semana, semilla fija y sin pisar ajustes', weeklyStartOk, weeklyStartDetail);

// Repetición de una semana pasada desde el historial.
const past = NK.weekly.info('2026-W51');
let replayOk = false;
let replayDetail = '';
try {
  NK.director.startRun({ weekly: '2026-W51' });
  const st = NK.state;
  replayOk = st.difficulty === 'contencion' && st.runMode === 'campana' && st.nodeIndex === past.node - 1
    && !!(st.boss && st.boss.def && st.boss.def.id === past.node)
    && NK.rng.getSeed() === NK.rng.hashSeed('ECO-2026-W51')
    && st.weekly && st.weekly.key === '2026-W51' && st.weekly.seed === 'ECO-2026-W51'
    && NK.save.data.settings.difficulty === 'cero';
  replayDetail = 'semana=' + (st.weekly && st.weekly.key) + ' nodo=' + (st.nodeIndex + 1) + ' jefe=' + (st.boss && st.boss.def && st.boss.def.id) + ' seed=' + NK.rng.getSeed() + ' diff=' + st.difficulty;
} catch (e) {
  replayDetail = String(e && e.message || e);
}
check('repetir semana pasada (2026-W51): Nodo 01, semilla propia y CONTENCIÓN', replayOk, replayDetail);

console.log('Semana actual de prueba: ' + sat.key + ' | Nodo ' + String(sat.node).padStart(2, '0') + ' | ' + sat.seedLabel);
let passed = 0;
for (const r of results) {
  console.log((r.ok ? 'OK   ' : 'FALLA') + ' ' + r.name + (r.detail ? ' [' + r.detail + ']' : ''));
  if (r.ok) passed++;
}
console.log('\nRESULTADO WEEKLY: ' + passed + '/' + results.length);
process.exit(passed === results.length ? 0 : 1);
