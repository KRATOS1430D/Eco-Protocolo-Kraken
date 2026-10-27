// qa-record-migration.js - Test de migracion de records antiguos
// Verifica: (1) migracion solo guarda bestScore/bestNode/bestCycle, (2) recordRun los reconstruye,
// (3) no hay caso real donde clave vieja los tenga (fusion facil/normal/dificil).
// EXIT CODE: 0 si todo OK, 1 si hay fallos.

// Simula la logica de migracion de core.js:253-262
// El defaultSave() (core.js:148-150) SOLO tiene bestScore/bestNode/bestCycle
function migrateOldRecords(oldRecords) {
  const baseRecords = {
    contencion: { bestScore: 0, bestNode: 0, bestCycle: 1 },
    cerco:      { bestScore: 0, bestNode: 0, bestCycle: 1 },
    cero:       { bestScore: 0, bestNode: 0, bestCycle: 1 },
    maximo:     { bestScore: 0, bestNode: 0, bestCycle: 1 },
  };

  for (const key of ['contencion', 'cerco', 'cero', 'maximo']) {
    const rec = oldRecords && oldRecords[key];
    if (rec && typeof rec === 'object') {
      baseRecords[key] = {
        bestScore: Math.max(0, Number(rec.bestScore) || 0),
        bestNode:  Math.max(0, Number(rec.bestNode) || 0),
        bestCycle: Math.max(1, Number(rec.bestCycle) || 1),
        // lastDate, streak, dailyHistory NO existen en defaultSave ni en migracion
      };
    }
  }
  return baseRecords;
}

// Simula recordRun() de core.js:387-410 - ESTE es el que añade los campos nuevos
function simulateRecordRun(migratedRecord, state) {
  const difficulty = state.difficulty || 'contencion';
  const runMode = state.runMode || 'campana';
  const key = String(difficulty).toLowerCase();
  const rec = migratedRecord[key];
  const score = Math.max(0, Math.floor(Number(state.score) || 0));
  const nodeIndex = Math.max(1, Math.floor(Number(state.nodeIndex) || 0));
  const graze = Math.max(0, Math.floor(Number(state.graze) || 0));
  const sealBroken = !!state.sealBroken;
  const seed = 'test-seed';
  const today = '2026-10-26';

  if (score > rec.bestScore) rec.bestScore = score;
  if (nodeIndex > rec.bestNode) rec.bestNode = nodeIndex;
  if (today === rec.lastDate) { rec.streak = (rec.streak || 0) + 1; }
  else if (rec.lastDate && rec.streak && rec.streak > 0) { rec.streak = 1; }
  else { rec.streak = 1; }
  rec.lastDate = today;
  if (!Array.isArray(rec.dailyHistory)) rec.dailyHistory = [];
  rec.dailyHistory.push({ date: today, mode: String(runMode), difficulty: String(difficulty), node: nodeIndex, score, graze, sealBroken: sealBroken, seed: String(seed) });
  if (rec.dailyHistory.length > 30) rec.dailyHistory = rec.dailyHistory.slice(-30);
  return migratedRecord;
}

// Fusion de dificultades antiguas (core.js:278-282)
function mergeOldDifficulties(oldRecords) {
  const merged = { ...oldRecords };
  const mergeRecord = (target, sources) => {
    for (const source of sources) {
      const rec = oldRecords[source];
      if (!rec || typeof rec !== 'object') continue;
      if (!merged[target]) merged[target] = { bestScore: 0, bestNode: 0, bestCycle: 1 };
      const current = merged[target];
      if (Math.max(0, Number(rec.bestScore) || 0) > current.bestScore) {
        current.bestScore = Math.max(0, Number(rec.bestScore) || 0);
        current.bestNode = Math.max(0, Number(rec.bestNode) || 0);
        current.bestCycle = Math.max(1, Number(rec.bestCycle) || 1);
      }
    }
  };
  if (oldRecords.facil || oldRecords.normal) mergeRecord('contencion', ['facil', 'normal']);
  if (oldRecords.dificil) mergeRecord('cerco', ['dificil']);
  if (oldRecords.cero) mergeRecord('cero', ['cero']);
  return merged;
}

console.log('=== QA RECORD MIGRATION ===');
let ok = 0;
const total = 6;

// CASO 1: Guardado antiguo solo con bestScore/bestNode/bestCycle
// Despues de migracion, NO tiene lastDate/streak/dailyHistory (undefined)
const oldSave1 = {
  records: {
    contencion: { bestScore: 15000, bestNode: 5, bestCycle: 2 },
    cerco:      { bestScore: 8000,  bestNode: 3, bestCycle: 1 },
    cero:       { bestScore: 25000, bestNode: 10, bestCycle: 3 },
  }
};
const migrated1 = migrateOldRecords(oldSave1.records);
const c1a = migrated1.contencion.bestScore === 15000 && migrated1.contencion.bestNode === 5 && migrated1.contencion.bestCycle === 2;
const c1b = migrated1.contencion.lastDate === undefined && migrated1.contencion.streak === undefined && migrated1.contencion.dailyHistory === undefined;
const c1c = migrated1.cerco.bestScore === 8000 && migrated1.cero.bestScore === 25000;
const c1d = migrated1.maximo.bestScore === 0;
console.log((c1a && c1b && c1c && c1d ? 'OK' : 'FALLA') + ' Caso 1: migracion basica SOLO guarda bestScore/bestNode/bestCycle (lastDate/streak/dailyHistory son undefined)');
if (c1a && c1b && c1c && c1d) ok++;

// CASO 2: Guardado con nuevos campos - la migracion LOS DESCARTA (no los copia)
const oldSave2 = {
  records: {
    contencion: { bestScore: 15000, bestNode: 5, bestCycle: 2, lastDate: '2026-10-20', streak: 3, dailyHistory: [{date: '2026-10-20', score: 15000}] },
  }
};
const migrated2 = migrateOldRecords(oldSave2.records);
const c2 = migrated2.contencion.lastDate === undefined && migrated2.contencion.streak === undefined && migrated2.contencion.dailyHistory === undefined;
console.log((c2 ? 'OK' : 'FALLA') + ' Caso 2: migracion DESCARTA lastDate/streak/dailyHistory aunque existan en guardado viejo');
if (c2) ok++;

// CASO 3: recordRun() tras migracion antigua - reconstruye campos (primera vez)
const afterRecordRun = simulateRecordRun(migrated1, { difficulty: 'contencion', runMode: 'campana', score: 18000, nodeIndex: 6, graze: 55, sealBroken: false });
const c3a = afterRecordRun.contencion.lastDate === '2026-10-26';
const c3b = afterRecordRun.contencion.streak === 1;
const c3c = afterRecordRun.contencion.dailyHistory.length === 1;
const c3d = afterRecordRun.contencion.dailyHistory[0].score === 18000 && afterRecordRun.contencion.dailyHistory[0].node === 6;
console.log((c3a && c3b && c3c && c3d ? 'OK' : 'FALLA') + ' Caso 3: recordRun() reconstruye lastDate/streak/dailyHistory (primera ejecucion)');
if (c3a && c3b && c3c && c3d) ok++;

// CASO 4: Fusion de dificultades antiguas (facil/normal -> contencion, dificil -> cerco)
const oldSave3 = {
  records: {
    facil:   { bestScore: 10000, bestNode: 4, bestCycle: 1 },
    normal:  { bestScore: 12000, bestNode: 5, bestCycle: 2 },
    dificil: { bestScore: 9000,  bestNode: 3, bestCycle: 1 },
  }
};
const merged3 = mergeOldDifficulties(oldSave3.records);
const migrated3 = migrateOldRecords(merged3);
const c4a = migrated3.contencion.bestScore === 12000 && migrated3.contencion.bestNode === 5; // normal gana a facil
const c4b = migrated3.cerco.bestScore === 9000 && migrated3.cerco.bestNode === 3;
const c4c = migrated3.contencion.lastDate === undefined && migrated3.cerco.lastDate === undefined;
console.log((c4a && c4b && c4c ? 'OK' : 'FALLA') + ' Caso 4: fusion facil/normal/dificil -> contencion/cerco (solo 3 campos basicos)');
if (c4a && c4b && c4c) ok++;

// CASO 5: Verificar que NO hay clave vieja con lastDate/streak/dailyHistory en el codigo real de migracion
const fs = require('fs');
const coreJs = fs.readFileSync('js/core.js', 'utf8');
const migrationSection = coreJs.substring(coreJs.indexOf('for (const key of new Set(NK.DIFF_ORDER'), coreJs.indexOf('this.data.stats.scoreArchive'));
const hasLastDateMigration = migrationSection.includes('lastDate');
const hasStreakMigration = migrationSection.includes('streak');
const hasDailyHistoryMigration = migrationSection.includes('dailyHistory');
const c5 = !hasLastDateMigration && !hasStreakMigration && !hasDailyHistoryMigration;
console.log((c5 ? 'OK' : 'FALLA') + ' Caso 5: codigo real (core.js:253-262) NO migra lastDate/streak/dailyHistory');
if (c5) ok++;

// CASO 6: dailyHistory limite 30 entradas (FIFO)
let testRec = { bestScore: 0, bestNode: 0, bestCycle: 1 };
for (let i = 0; i < 35; i++) {
  const result = simulateRecordRun({ contencion: testRec }, { difficulty: 'contencion', runMode: 'campana', score: 1000+i, nodeIndex: 1, graze: 10, sealBroken: false });
  testRec = result.contencion;
}
const c6 = testRec.dailyHistory.length === 30 && testRec.dailyHistory[0].score === 1005; // primeras 5 descartadas (1000-1004)
console.log((c6 ? 'OK' : 'FALLA') + ' Caso 6: dailyHistory limitado a 30 entradas (FIFO), score inicial=' + testRec.dailyHistory[0].score);
if (c6) ok++;

console.log('RESULTADO ' + ok + '/' + total);

if (ok !== total) {
  console.error('FALLOS: ' + (total - ok) + ' de ' + total);
  process.exit(1);
}
process.exit(0);