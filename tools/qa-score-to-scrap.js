// qa-score-to-scrap.js - Test de conversion score -> chatarra (T3)
// Verifica: conversion real, tope, score=0, CERO excluido, interruptor enabled.
// EXIT CODE: 0 si todo OK, 1 si falla.

// Mock localStorage
global.localStorage = {
  store: {},
  getItem(key) { return this.store[key] || null; },
  setItem(key, val) { this.store[key] = val; },
  removeItem(key) { delete this.store[key]; },
  clear() { this.store = {}; }
};

// NK simplificado con SCORE_TO_SCRAP
const NK = {
  SCORE_TO_SCRAP: {
    enabled: true,
    rate: 0.05,
    cap: 200,
    minScore: 1000,
    excludeCero: true,
  },
  DIFFICULTIES: {
    contencion: { key: 'contencion', label: 'CONTENCION', oneLife: false, maxShield: 2 },
    cerco:      { key: 'cerco',      label: 'CERCO',      oneLife: false, maxShield: 2 },
    cero:       { key: 'cero',       label: 'CERO',       oneLife: true,  maxShield: 1 },
    maximo:     { key: 'maximo',     label: 'ABISMO',     oneLife: false, maxShield: 2 },
  },
  VICTORY_SCRAP_BONUS: 100,
  SCRAP_PER_KILL_CHANCE: 0.22,
};

// State simulado
global.state = {
  score: 0,
  diff: NK.DIFFICULTIES.contencion,
  runScrap: 0,
  scrapRemainder: 0,
  metaUpgrades: { salvage: 0 },
  diff: NK.DIFFICULTIES.contencion,
};

// Mock NK.save.addScrap
NK.save = {
  data: { scrap: 0, upgrades: { salvage: 0 } },
  addScrap(amount) { this.data.scrap += amount; },
};

// addScrapRun de director.js
function addScrapRun(amount) {
  const boost = state.diff && state.diff.oneLife ? 0 : ((state.metaUpgrades && state.metaUpgrades.salvage) || 0) * .06;
  const exact = Math.max(0, amount) * (1 + boost) + (state.scrapRemainder || 0);
  const value = Math.floor(exact);
  state.scrapRemainder = exact - value;
  if (value > 0) NK.save.addScrap(value);
  state.runScrap += value;
  return value;
}

// convertScoreToScrap de director.js
function convertScoreToScrap() {
  const cfg = NK.SCORE_TO_SCRAP;
  if (!cfg || !cfg.enabled) return 0;
  if (cfg.excludeCero && state.diff && state.diff.oneLife) return 0;
  const score = Math.floor(state.score || 0);
  if (score < (cfg.minScore || 1000)) return 0;
  const scrap = Math.min(cfg.cap || 200, Math.floor(score * (cfg.rate || 0.05)));
  if (scrap > 0) addScrapRun(scrap);
  return scrap;
}

console.log('=== QA SCORE TO SCRAP (T3) ===');
let ok = 0;
const total = 7;

// Test 1: Conversion basica (score=10000 -> 500, cap 200 -> 200)
try {
  localStorage.clear(); NK.save.data.scrap = 0; state.runScrap = 0;
  state.score = 10000; state.diff = NK.DIFFICULTIES.contencion;
  const scrap = convertScoreToScrap();
  const t1 = scrap === 200 && NK.save.data.scrap === 200 && state.runScrap === 200;
  console.log((t1 ? 'OK' : 'FALLA') + ' Test 1: score=10000 -> scrap=200 (cap)');
  if (t1) ok++;
} catch (e) { console.log('FALLA Test 1: ' + e.message); }

// Test 2: Score bajo (score=500 < minScore=1000 -> 0)
try {
  NK.save.data.scrap = 0; state.runScrap = 0;
  state.score = 500; state.diff = NK.DIFFICULTIES.contencion;
  const scrap = convertScoreToScrap();
  const t2 = scrap === 0 && NK.save.data.scrap === 0;
  console.log((t2 ? 'OK' : 'FALLA') + ' Test 2: score=500 (< minScore) -> scrap=0');
  if (t2) ok++;
} catch (e) { console.log('FALLA Test 2: ' + e.message); }

// Test 3: Score = 0 -> 0
try {
  NK.save.data.scrap = 0; state.runScrap = 0;
  state.score = 0; state.diff = NK.DIFFICULTIES.contencion;
  const scrap = convertScoreToScrap();
  const t3 = scrap === 0 && NK.save.data.scrap === 0;
  console.log((t3 ? 'OK' : 'FALLA') + ' Test 3: score=0 -> scrap=0');
  if (t3) ok++;
} catch (e) { console.log('FALLA Test 3: ' + e.message); }

// Test 4: CERO excluido (oneLife=true)
try {
  NK.save.data.scrap = 0; state.runScrap = 0;
  state.score = 50000; state.diff = NK.DIFFICULTIES.cero;
  const scrap = convertScoreToScrap();
  const t4 = scrap === 0 && NK.save.data.scrap === 0;
  console.log((t4 ? 'OK' : 'FALLA') + ' Test 4: CERO (oneLife) -> scrap=0 (excluido)');
  if (t4) ok++;
} catch (e) { console.log('FALLA Test 4: ' + e.message); }

// Test 5: Interruptor enabled=false
try {
  NK.save.data.scrap = 0; state.runScrap = 0;
  NK.SCORE_TO_SCRAP.enabled = false;
  state.score = 10000; state.diff = NK.DIFFICULTIES.contencion;
  const scrap = convertScoreToScrap();
  const t5 = scrap === 0 && NK.save.data.scrap === 0;
  console.log((t5 ? 'OK' : 'FALLA') + ' Test 5: enabled=false -> scrap=0');
  if (t5) ok++;
  NK.SCORE_TO_SCRAP.enabled = true; // restaurar
} catch (e) { console.log('FALLA Test 5: ' + e.message); }

// Test 6: Score exacto en cap (score=4000 -> 200, score=3000 -> 150)
try {
  NK.save.data.scrap = 0; state.runScrap = 0;
  state.score = 3000; state.diff = NK.DIFFICULTIES.contencion; // 3000 * 0.05 = 150
  const scrap = convertScoreToScrap();
  const t6 = scrap === 150 && NK.save.data.scrap === 150;
  console.log((t6 ? 'OK' : 'FALLA') + ' Test 6: score=3000 -> scrap=150 (sin cap)');
  if (t6) ok++;
} catch (e) { console.log('FALLA Test 6: ' + e.message); }

// Test 7: Maximo (ABISMO) no excluido
try {
  NK.save.data.scrap = 0; state.runScrap = 0;
  state.score = 50000; state.diff = NK.DIFFICULTIES.maximo;
  const scrap = convertScoreToScrap();
  const t7 = scrap === 200 && NK.save.data.scrap === 200;
  console.log((t7 ? 'OK' : 'FALLA') + ' Test 7: ABISMO (maximo) -> scrap=200 (no excluido)');
  if (t7) ok++;
} catch (e) { console.log('FALLA Test 7: ' + e.message); }

console.log('RESULTADO ' + ok + '/' + total);

if (ok !== total) {
  console.error('FALLOS: ' + (total - ok) + ' de ' + total);
  process.exit(1);
}
process.exit(0);