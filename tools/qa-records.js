// qa-records.js - Test real de NK.save.recordRun y NK.dateKey cargando js/rng.js, js/config.js y js/core.js.
// EXIT CODE: 0 si todo OK, 1 si falla.
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const rootDir = path.join(__dirname, '..');

function makeLocalStorage() {
  const store = new Map();
  return {
    getItem(key) { return store.has(key) ? store.get(key) : null; },
    setItem(key, val) { store.set(key, String(val)); },
    removeItem(key) { store.delete(key); },
    clear() { store.clear(); }
  };
}

const sandbox = {
  console,
  Math,
  Date,
  JSON,
  Array,
  Object,
  String,
  Number,
  Boolean,
  RegExp,
  Set,
  Map,
  Error,
  isNaN,
  isFinite,
  parseInt,
  parseFloat,
  encodeURIComponent,
  decodeURIComponent,
  setTimeout: () => 0,
  clearTimeout: () => {},
  setInterval: () => 0,
  clearInterval: () => {},
  localStorage: makeLocalStorage(),
  location: { search: '' },
  document: { body: { dataset: {} }, getElementById: () => null, createElement: () => ({ getContext: () => null }) },
  navigator: { userAgent: 'node-qa' },
  state: { score: 0, nodeIndex: 0, graze: 0, sealBroken: false, lives: 2, diff: null }
};
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
vm.createContext(sandbox);

for (const rel of ['js/rng.js', 'js/config.js', 'js/core.js']) {
  const fullPath = path.join(rootDir, rel);
  vm.runInContext(fs.readFileSync(fullPath, 'utf8'), sandbox, { filename: rel });
}

const NK = sandbox.NK;
const SaveManager = NK.save;
const state = sandbox.state;
state.diff = NK.DIFFICULTIES.contencion;

console.log('=== QA RECORDS (codigo real: rng.js + config.js + core.js) ===');
let ok = 0;
const total = 8;

const realDateKey = NK.dateKey;
function runWithDate(dateKeyStr, score, nodeIndex, graze, sealBroken) {
  NK.dateKey = () => dateKeyStr;
  state.score = score;
  state.nodeIndex = nodeIndex;
  state.graze = graze;
  state.sealBroken = sealBroken;
  SaveManager.recordRun();
  return SaveManager.data.records.contencion;
}

// Test 1: Primera vez sin fecha previa -> streak 1
try {
  sandbox.localStorage.clear();
  SaveManager.load();
  const rec = runWithDate('2026-10-26', 10000, 5, 30, false);
  const t1 = rec.bestScore === 10000 && rec.bestNode === 5 && rec.bestCycle === 1 && rec.lastDate === '2026-10-26' && rec.streak === 1 && rec.dailyHistory.length === 1;
  console.log((t1 ? 'OK' : 'FALLA') + ' Test 1: Primera vez -> streak=1, bestScore/bestNode/lastDate/dailyHistory');
  if (t1) ok++;
} catch (e) { console.log('FALLA Test 1: ' + e.message); }

// Test 2: Mismo dia con record nuevo -> actualiza bestScore/bestNode, NO incrementa streak
try {
  const rec = runWithDate('2026-10-26', 15000, 7, 40, true);
  const t2 = rec.bestScore === 15000 && rec.bestNode === 7 && rec.streak === 1 && rec.dailyHistory.length === 2;
  console.log((t2 ? 'OK' : 'FALLA') + ' Test 2: Mismo dia con record nuevo -> streak sigue en 1, bestScore=15000');
  if (t2) ok++;
} catch (e) { console.log('FALLA Test 2: ' + e.message); }

// Test 3: Mismo dia con score menor -> NO incrementa streak, NO baja bestScore
try {
  const rec = runWithDate('2026-10-26', 12000, 6, 25, false);
  const t3 = rec.bestScore === 15000 && rec.streak === 1 && rec.dailyHistory.length === 3 && rec.lastDate === '2026-10-26';
  console.log((t3 ? 'OK' : 'FALLA') + ' Test 3: Mismo dia (3ra partida) -> streak sigue en 1, bestScore=15000');
  if (t3) ok++;
} catch (e) { console.log('FALLA Test 3: ' + e.message); }

// Test 4: Dia consecutivo (ayer -> hoy) -> streak +1
try {
  const rec = runWithDate('2026-10-27', 8000, 4, 15, true);
  const t4 = rec.streak === 2 && rec.lastDate === '2026-10-27' && rec.dailyHistory.length === 4;
  console.log((t4 ? 'OK' : 'FALLA') + ' Test 4: Ayer -> hoy (2026-10-26 -> 2026-10-27) -> streak=2');
  if (t4) ok++;
} catch (e) { console.log('FALLA Test 4: ' + e.message); }

// Test 5: Salto de 2 dias -> reinicia a 1
try {
  const rec = runWithDate('2026-10-29', 9000, 3, 10, false);
  const t5 = rec.streak === 1 && rec.lastDate === '2026-10-29' && rec.dailyHistory.length === 5;
  console.log((t5 ? 'OK' : 'FALLA') + ' Test 5: Salto de 2 dias (2026-10-27 -> 2026-10-29) -> streak=1');
  if (t5) ok++;
} catch (e) { console.log('FALLA Test 5: ' + e.message); }

// Test 6: dailyHistory limite 30 (FIFO)
try {
  for (let i = 0; i < 35; i++) {
    const d = new Date(2026, 9, 30 + i);
    runWithDate(realDateKey(d), 1000 + i, 1, 5, false);
  }
  const rec = SaveManager.data.records.contencion;
  const t6 = rec.dailyHistory.length === 30 && rec.dailyHistory[0].score === 1005 && rec.streak === 36;
  console.log((t6 ? 'OK' : 'FALLA') + ' Test 6: dailyHistory limite 30 (FIFO), primer score=' + rec.dailyHistory[0].score + ', streak=' + rec.streak);
  if (t6) ok++;
} catch (e) { console.log('FALLA Test 6: ' + e.message); }

// Test 7: Mismo dia con streak corrupta/0 mantiene minimo 1
try {
  SaveManager.data.records.contencion.lastDate = '2026-12-20';
  SaveManager.data.records.contencion.streak = 0;
  const rec = runWithDate('2026-12-20', 500, 1, 0, false);
  const t7 = rec.streak === 1;
  console.log((t7 ? 'OK' : 'FALLA') + ' Test 7: Mismo dia con streak=0 -> minimo 1');
  if (t7) ok++;
} catch (e) { console.log('FALLA Test 7: ' + e.message); }

// Test 8: Fecha local vs UTC real (ej. 22:00 en UTC-5 -> UTC ya es el dia siguiente)
try {
  NK.dateKey = realDateKey;
  const localNight = new Date(2026, 11, 23, 22, 0, 0);
  const keyLocal = NK.dateKey(localNight);
  const expectedLocal = localNight.getFullYear() + '-' + (localNight.getMonth() + 1) + '-' + localNight.getDate();

  // Simula un Date cuyo instante UTC es 2026-12-24T03:00:00Z pero en local (UTC-5) es 2026-12-23 22:00.
  const utcNextDay = new Date(Date.UTC(2026, 11, 24, 3, 0, 0));
  const tzOffsetMin = 300; // UTC-5
  const fakeUtcMinus5 = Object.assign(Object.create(Date.prototype), {
    getFullYear: () => 2026,
    getMonth: () => 11,
    getDate: () => 23,
    toISOString: () => utcNextDay.toISOString(),
    getTimezoneOffset: () => tzOffsetMin
  });
  Object.setPrototypeOf(fakeUtcMinus5, Date.prototype);
  const keyUtcMinus5 = NK.dateKey(fakeUtcMinus5);
  const utcKeyStr = utcNextDay.toISOString().slice(0, 10);

  const t8 = keyLocal === expectedLocal && keyUtcMinus5 === '2026-12-23' && utcKeyStr === '2026-12-24';
  console.log((t8 ? 'OK' : 'FALLA') + ' Test 8: Local vs UTC real -> local=' + keyUtcMinus5 + ' vs UTC=' + utcKeyStr + ' (hoy local=' + keyLocal + ')');
  if (t8) ok++;
} catch (e) { console.log('FALLA Test 8: ' + e.message); }

console.log('RESULTADO ' + ok + '/' + total);
if (ok !== total) {
  console.error('FALLOS: ' + (total - ok) + ' de ' + total);
  process.exit(1);
}
process.exit(0);
