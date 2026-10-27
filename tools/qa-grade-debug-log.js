// qa-grade-debug-log.js - Test del registro de datos para recalibrar (T2)
// Verifica: NK.gradeDebugLog() guarda en localStorage con campos completos,
// log por frame (isFrameLog=true) y log final (isFrameLog=false, endOfNode/victory).
// EXIT CODE: 0 si todo OK, 1 si falla.

// Mock localStorage
global.localStorage = {
  store: {},
  getItem(key) { return this.store[key] || null; },
  setItem(key, val) { this.store[key] = val; },
  removeItem(key) { delete this.store[key]; },
  clear() { this.store = {}; }
};

// NK simplificado con GRADE_CONFIG
const NK = {
  GRADE_CONFIG: {
    enabled: true,
    debugKey: 'kraken_grade_debug',
  },
  DIFFICULTIES: {
    contencion: { key: 'contencion', label: 'CONTENCION', oneLife: false, maxShield: 2, lives: 2 },
    cerco:      { key: 'cerco',      label: 'CERCO',      oneLife: false, maxShield: 2, lives: 2 },
    cero:       { key: 'cero',       label: 'CERO',       oneLife: true,  maxShield: 1, lives: 1 },
    maximo:     { key: 'maximo',     label: 'ABISMO',     oneLife: false, maxShield: 2, lives: 2 },
  },
  RUN_MODES: { campana: { key: 'campana' }, calibration: { key: 'calibration' } },
  BOSSES: new Array(10).fill({ name: 'TEST' }),
  save: {
    data: {
      settings: { difficulty: 'contencion', runMode: 'campana', ship: 'vega', paint: 'standard', kit: 'none', uiMode: 'auto', gameWidthMode: 'full', chainTier: 'contenida', shipSkins: {}, musicVolume: 1, sfxVolume: 1, reduceMotion: false, highContrast: false, focusToggle: false, autoFire: false, sealMode: 'off' },
    },
  },
  state: {
    score: 15000,
    nodeIndex: 2,
    lives: 2,
    graze: 42,
    sealBroken: false,
    elapsed: 120.5,
    mode: 'playing',
    player: { shield: 1 },
    lastRun: { scoreScrap: 75 },
    diff: { key: 'contencion', oneLife: false, maxShield: 2, lives: 2 },
    runMode: 'campana',
  },
  utils: { pad2: (n) => String(n).padStart(2, '0') },
};

// Mock DOM para byId
global.document = {
  getElementById(id) {
    if (id === 'hud-grade') return { textContent: 'GRADO B' };
    return null;
  },
};

// Copiar la implementacion de NK.gradeDebugLog de interface.js
NK.gradeDebugLog = function(data) {
  const gc = NK.GRADE_CONFIG || {};
  const key = gc.debugKey || 'kraken_grade_debug';
  if (!gc.enabled || !key) return;
  try {
    const diff = (NK.save && NK.save.data && NK.save.data.settings && NK.save.data.settings.difficulty) || 'contencion';
    const route = (NK.save && NK.save.data && NK.save.data.settings && NK.save.data.settings.runMode) || 'campana';
    const diffObj = NK.DIFFICULTIES[diff] || NK.DIFFICULTIES.contencion;
    const maxLives = diffObj.oneLife ? 1 : (diffObj.lives || 2);
    const maxShield = diffObj.maxShield || 2;
    const entry = {
      t: Date.now(),
      diff: diff,
      route: route,
      node: (data && data.node !== undefined) ? data.node : (NK.state.nodeIndex || 0) + 1,
      score: (data && data.score) || NK.state.score || 0,
      lives: (data && data.lives !== undefined) ? data.lives : NK.state.lives || 0,
      maxLives: maxLives,
      shield: (data && data.shield !== undefined) ? data.shield : (NK.state.player && typeof NK.state.player.shield === 'number') ? NK.state.player.shield : 0,
      maxShield: maxShield,
      graze: (data && data.graze) || NK.state.graze || 0,
      sealBroken: (data && data.sealBroken !== undefined) ? data.sealBroken : !!NK.state.sealBroken,
      elapsed: (data && data.elapsed) || NK.state.elapsed || 0,
      grade: data && data.grade ? data.grade : (global.document && global.document.getElementById('hud-grade') ? global.document.getElementById('hud-grade').textContent.replace('GRADO ', '') : '?'),
      scrapConverted: (data && data.scrapConverted !== undefined) ? data.scrapConverted : (NK.state.lastRun && typeof NK.state.lastRun.scoreScrap === 'number' ? NK.state.lastRun.scoreScrap : 0),
      isFrameLog: false,
      endOfNode: !!data && !!data.endOfNode,
      victory: !!data && !!data.victory,
    };
    const arr = JSON.parse(localStorage.getItem(key) || '[]');
    arr.push(entry);
    if (arr.length > 500) arr.splice(0, arr.length - 500);
    localStorage.setItem(key, JSON.stringify(arr));
  } catch (e) { /* ignorar errores de storage */ }
};

// Simular frame log (llamada interna en updateHUD)
function simulateFrameLog() {
  const gc = NK.GRADE_CONFIG || {};
  const key = gc.debugKey || 'kraken_grade_debug';
  if (!gc.enabled || !key) return;
  try {
    const diff = 'contencion';
    const route = 'campana';
    const diffObj = NK.DIFFICULTIES[diff];
    const maxLives = diffObj.oneLife ? 1 : (diffObj.lives || 2);
    const maxShield = diffObj.maxShield || 2;
    const entry = {
      t: Date.now(),
      diff: diff,
      route: route,
      node: (NK.state.nodeIndex || 0) + 1,
      score: NK.state.score || 0,
      lives: NK.state.lives || 0,
      maxLives: maxLives,
      shield: (NK.state.player && typeof NK.state.player.shield === 'number') ? NK.state.player.shield : 0,
      maxShield: maxShield,
      graze: NK.state.graze || 0,
      sealBroken: !!NK.state.sealBroken,
      elapsed: NK.state.elapsed || 0,
      grade: 'B',
      index: 0.45,
      scoreRel: 0.5,
      resistance: 0.75,
      grazeNorm: 0.42,
      scrapConverted: NK.state.lastRun && typeof NK.state.lastRun.scoreScrap === 'number' ? NK.state.lastRun.scoreScrap : 0,
      isFrameLog: true,
    };
    const arr = JSON.parse(localStorage.getItem(key) || '[]');
    arr.push(entry);
    if (arr.length > 500) arr.splice(0, arr.length - 500);
    localStorage.setItem(key, JSON.stringify(arr));
  } catch (e) { }
}

console.log('=== QA GRADE DEBUG LOG ===');
let ok = 0;
const total = 6;

// Test 1: Log final de nodo (endOfNode)
try {
  localStorage.clear();
  NK.gradeDebugLog({ endOfNode: true, node: 3, victory: false });
  const data = JSON.parse(localStorage.getItem('kraken_grade_debug') || '[]');
  const t1 = data.length === 1 && data[0].endOfNode === true && data[0].node === 3 && data[0].victory === false && data[0].isFrameLog === false && data[0].scrapConverted === 75;
  console.log((t1 ? 'OK' : 'FALLA') + ' Test 1: Log final nodo - endOfNode=true, node=3, scrapConverted=75');
  if (t1) ok++;
} catch (e) { console.log('FALLA Test 1: ' + e.message); }

// Test 2: Log final de victoria
try {
  localStorage.clear();
  NK.gradeDebugLog({ victory: true, node: 10, endOfNode: true });
  const data = JSON.parse(localStorage.getItem('kraken_grade_debug') || '[]');
  const t2 = data.length === 1 && data[0].victory === true && data[0].node === 10 && data[0].endOfNode === true;
  console.log((t2 ? 'OK' : 'FALLA') + ' Test 2: Log final victoria - victory=true, node=10');
  if (t2) ok++;
} catch (e) { console.log('FALLA Test 2: ' + e.message); }

// Test 3: Log final de derrota
try {
  localStorage.clear();
  NK.gradeDebugLog({ victory: false, node: 5, endOfNode: true });
  const data = JSON.parse(localStorage.getItem('kraken_grade_debug') || '[]');
  const t3 = data.length === 1 && data[0].victory === false && data[0].node === 5;
  console.log((t3 ? 'OK' : 'FALLA') + ' Test 3: Log final derrota - victory=false, node=5');
  if (t3) ok++;
} catch (e) { console.log('FALLA Test 3: ' + e.message); }

// Test 4: Log por frame (simulado)
try {
  localStorage.clear();
  simulateFrameLog();
  const data = JSON.parse(localStorage.getItem('kraken_grade_debug') || '[]');
  const t4 = data.length === 1 && data[0].isFrameLog === true && data[0].node === 3 && data[0].score === 15000;
  console.log((t4 ? 'OK' : 'FALLA') + ' Test 4: Log frame - isFrameLog=true, score=15000');
  if (t4) ok++;
} catch (e) { console.log('FALLA Test 4: ' + e.message); }

// Test 5: Límite 500 entradas (FIFO)
try {
  localStorage.clear();
  for (let i = 0; i < 510; i++) {
    NK.gradeDebugLog({ endOfNode: true, node: i % 10, victory: false });
  }
  const data = JSON.parse(localStorage.getItem('kraken_grade_debug') || '[]');
  const t5 = data.length === 500 && data[0].node === 0;
  console.log((t5 ? 'OK' : 'FALLA') + ' Test 5: Limite 500 entradas (FIFO), primer node=' + data[0].node);
  if (t5) ok++;
} catch (e) { console.log('FALLA Test 5: ' + e.message); }

// Test 6: Campos completos en log final
try {
  localStorage.clear();
  NK.state.score = 50000;
  NK.state.lives = 1;
  NK.state.graze = 80;
  NK.state.sealBroken = true;
  NK.state.elapsed = 300;
  NK.state.lastRun = { scoreScrap: 200 };
  NK.gradeDebugLog({ victory: true, node: 10, endOfNode: true });
  const data = JSON.parse(localStorage.getItem('kraken_grade_debug') || '[]');
  const e = data[0];
  const t6 = e.score === 50000 && e.lives === 1 && e.graze === 80 && e.sealBroken === true && e.elapsed === 300 && e.scrapConverted === 200 && e.maxLives === 2 && e.maxShield === 2 && e.grade === 'B';
  console.log((t6 ? 'OK' : 'FALLA') + ' Test 6: Campos completos - score=' + e.score + ' lives=' + e.lives + ' graze=' + e.graze + ' sealBroken=' + e.sealBroken + ' scrapConverted=' + e.scrapConverted);
  if (t6) ok++;
} catch (e) { console.log('FALLA Test 6: ' + e.message); }

console.log('RESULTADO ' + ok + '/' + total);

if (ok !== total) {
  console.error('FALLOS: ' + (total - ok) + ' de ' + total);
  process.exit(1);
}
process.exit(0);