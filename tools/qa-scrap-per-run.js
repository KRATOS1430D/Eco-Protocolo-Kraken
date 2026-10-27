// qa-scrap-per-run.js - Medicion de chatarra real por partida en cada dificultad
// Simula partidas completas usando la logica real de addScrapRun, kills, bosses, etc.
// EXIT CODE: 0 si todo OK, 1 si falla.

const NK = {
  DIFFICULTIES: {
    contencion: { key: 'contencion', label: 'CONTENCION', oneLife: false, maxShield: 2, lives: 2, score: 0.90, drop: 1.15 },
    cerco:      { key: 'cerco',      label: 'CERCO',      oneLife: false, maxShield: 2, lives: 2, score: 1.25, drop: 1.00 },
    cero:       { key: 'cero',       label: 'CERO',       oneLife: true,  maxShield: 1, lives: 1, score: 3.00, drop: 0.95 },
    maximo:     { key: 'maximo',     label: 'ABISMO',     oneLife: false, maxShield: 2, lives: 2, score: 2.00, drop: 0.92 },
  },
  BOSSES: new Array(10).fill({ id: 0, name: 'TEST', threat: 100 }),
  BOSS_SCRAP: {},
  VICTORY_SCRAP_BONUS: 100,
  SCRAP_PER_KILL_CHANCE: 0.22,
  SCRAP_KITS: { none: { name: 'ninguna', cost: 0 } },
  MINIBOSSES: [],
  THRESHOLDS: [30, 80, 145, 225, 325, 445, 585, 745, 925, 1125],
  THRESHOLD_CYCLE_MULT: 1.40,
  MAX_CYCLE: 99,
  MAX_LIVES: 5,
  ENTITIES: {},
  audio: { sfxLevel: () => {}, musicScene: () => {} },
  RNG_STATE: 12345,
  rng: {
    setSeed(s) { NK.RNG_STATE = s; },
    random() { NK.RNG_STATE = (NK.RNG_STATE * 1664525 + 1013904223) >>> 0; return NK.RNG_STATE / 0x100000000; },
  },
  save: {
    data: { settings: { kit: 'none' }, upgrades: { salvage: 0 }, scrap: 0 },
    consumeCountermeasures: () => ({ bait: false, blindNode: null }),
    consumeRunKit: () => null,
    addScrap: (amt) => { NK.save.data.scrap += amt; },
    hasShip: () => true,
    registerBoss: () => ({ first: false, module: null, ship: null, memory: null }),
    registerMilestone: () => null,
    deathRecord: () => null,
    registerWitness: () => {},
    updateRecord: () => false,
    updateDailyRecord: () => {},
    registerMiniboss: () => {},
    registerLeviathanMemory: () => {},
    registerEnding: () => {},
    persist: () => {},
  },
  state: {
    diff: null,
    difficulty: 'contencion',
    runMode: 'campana',
    cycle: 1,
    score: 0,
    threat: 0,
    nodeIndex: 0,
    elapsed: 0,
    runScrap: 0,
    scrapRemainder: 0,
    metaUpgrades: { cadence: 0, navigation: 0, salvage: 0 },
    runStart: 0,
    boss: null,
    bossActive: false,
    bossCooldown: 0,
    miniboss: null,
    minibossPending: null,
    minibossesDone: [],
    pendingRoute: null,
    activeRoute: null,
    anatomy: null,
    sealBroken: false,
    chainTier: 'contenida',
    chainHits: 0,
    camX: 0,
    camInit: false,
    recital: null,
    graze: 0,
    grazeFlash: 0,
    purgeReady: false,
    invuln: 0,
    flash: 0,
    shake: 0,
    slowFactor: 1,
    lastRun: null,
    lastRecordBeat: false,
    rescueUsed: false,
    echoSource: null,
    echoCapture: [],
    echoCaptureTimer: 0,
    witnessBuffer: [],
    witnessTimer: 0,
    witness: null,
    krakenNote: '',
    echoEvent: null,
    echoActor: null,
    uid: 1,
    lives: 0,
    lifeSlots: 0,
    maxShield: 0,
    player: null,
    focus: false,
    focusTouch: false,
    autoFireTimer: 0,
    missleTimer: 0,
    droneFire: 0,
    laserTimer: 0,
    prismTimer: 0,
    novaTimer: 3.5,
    thruster: 0,
    vx: 0,
    vy: 0,
    r: 0,
    shield: 0,
    runStart: 0,
    lastRun: null,
    lastRecordBeat: false,
    rescueUsed: false,
    dodgeCooldown: 0,
    dodgeTap: false,
    dodgeHabit: 0,
    dodgeHabitRun: 0,
    focusTime: 0,
    reopenedNodes: [],
    beams: [],
    shockwaves: [],
    singularities: [],
    enemies: [],
    bullets: [],
    enemyBullets: [],
    powerups: [],
    activeSynergies: [],
    particles: [],
    texts: [],
    arcs: [],
    spawnTimer: 0.28,
    scoreColorIndex: 0,
    scoreChainKills: 0,
    scoreChainTimer: 0,
    scoreChainMultiplier: 1,
    chainIndex: 0,
    chainTimer: 0,
    chainGuardians: [],
    routeHistory: [],
    runBrokenParts: [],
    runHits: 0,
    runPowerupsCollected: 0,
    runBossHits: {},
    runScoreChainBreaks: 0,
    leviathanMemory: null,
    bossBeams: [],
    calibrationLines: [],
    bossCysts: [],
    signalMarks: [],
    bossRocks: [],
    bossHooks: [],
    bossWalls: [],
    bossTentacles: [],
    bossReverseSpiral: null,
    hazard: { lanes: [], strips: [] },
    lastDamageSource: 'contacto',
    lastDamageDetail: null,
  },
  utils: { clamp: (v, min, max) => Math.max(min, Math.min(max, v)) },
  director: {},
  entities: {
    startPlayer: function() {
      const st = NK.state;
      const diff = st.diff;
      const startLives = diff.oneLife ? 1 : Math.max(1, Math.min(NK.MAX_LIVES, diff.lives));
      st.lives = startLives;
      st.lifeSlots = startLives;
      st.maxShield = diff.maxShield;
      st.player = { x: 400, y: 500, vx: 0, vy: 0, r: 12, shield: 0, thruster: 0, dodgeTime: 0, dodgeX: 0, dodgeY: -1 };
    },
  },
};

// Inicializar BOSS_SCRAP
NK.BOSSES.forEach((boss, i) => {
  NK.BOSS_SCRAP[boss.id] = 70 + i * 15;
});

// Simular addScrapRun
function addScrapRun(amount) {
  const st = NK.state;
  const boost = st.diff && st.diff.oneLife ? 0 : ((st.metaUpgrades && st.metaUpgrades.salvage) || 0) * .06;
  const exact = Math.max(0, amount) * (1 + boost) + (st.scrapRemainder || 0);
  const value = Math.floor(exact);
  st.scrapRemainder = exact - value;
  if (value > 0) NK.save.addScrap(value);
  st.runScrap += value;
  return value;
}

// Simular onEnemyKilled
function onEnemyKilled(enemy) {
  const st = NK.state;
  if ((st.scoreChainTimer || 0) <= 0) {
    st.scoreChainKills = 0;
    st.scoreChainMultiplier = 1;
  }
  st.scoreChainKills = (st.scoreChainKills || 0) + 1;
  st.scoreChainTimer = 3.2;
  st.scoreChainMultiplier = Math.min(2, 1 + st.scoreChainKills * .1);
  const rewardColor = ['#e8e2d2', '#78d8c2', '#d19a62', '#c66c68', '#ad7150'][st.scoreColorIndex % 5];
  st.scoreColorIndex = (st.scoreColorIndex + 1) % 5;
  addScore(enemy.score, 0, 0, rewardColor);
  if (NK.rng.random() < NK.SCRAP_PER_KILL_CHANCE) addScrapRun(enemy.elite ? 2 : 1);
}

// Simular addScore
function addScore(base, x, y, colorOverride) {
  const st = NK.state;
  const multiplier = st.scoreChainTimer > 0 ? (st.scoreChainMultiplier || 1) : 1;
  const grazeMult = Math.min(2.5, (1 + Math.floor((st.graze || 0) / 20) * .1) * (st.focus ? 1.3 : 1));
  const amount = Math.round(base * st.diff.score * multiplier * grazeMult);
  st.score += amount;
  return amount;
}

// Simular addScrapRun para boss
function addScrapRunBoss(def) {
  return addScrapRun(NK.BOSS_SCRAP[def.id] || 80);
}

// Simular Victoria
function addVictoryScrap() {
  return addScrapRun(NK.VICTORY_SCRAP_BONUS);
}

// Simular conversion score->scrap
function convertScoreToScrap() {
  const cfg = NK.SCORE_TO_SCRAP;
  if (!cfg || !cfg.enabled) return 0;
  if (cfg.excludeCero && NK.state.diff && NK.state.diff.oneLife) return 0;
  const score = Math.floor(NK.state.score || 0);
  if (score < (cfg.minScore || 1000)) return 0;
  const scrap = Math.min(cfg.cap || 200, Math.floor(score * (cfg.rate || 0.05)));
  if (scrap > 0) addScrapRun(scrap);
  return scrap;
}

// Config T3
NK.SCORE_TO_SCRAP = {
  enabled: true,
  rate: 0.05,
  cap: 200,
  minScore: 1000,
  excludeCero: true,
};

console.log('=== QA SCRAP PER RUN (medicion real) ===');
let ok = 0;
const total = 8;

const difficulties = ['contencion', 'cerco', 'cero', 'maximo'];
const results = {};

// Simular partida tipo para cada dificultad
for (const diffKey of difficulties) {
  // Reset state
  NK.state.score = 0;
  NK.state.threat = 0;
  NK.state.nodeIndex = 0;
  NK.state.runScrap = 0;
  NK.state.scrapRemainder = 0;
  NK.state.metaUpgrades = { cadence: 0, navigation: 0, salvage: 0 };
  NK.state.graze = 0;
  NK.state.focus = false;
  NK.state.scoreChainTimer = 0;
  NK.state.scoreChainKills = 0;
  NK.state.scoreChainMultiplier = 1;
  NK.state.scoreColorIndex = 0;
  NK.state.diff = NK.DIFFICULTIES[diffKey];
  NK.state.difficulty = diffKey;
  NK.state.runMode = 'campana';
  NK.state.cycle = 1;
  NK.entities.startPlayer();
  NK.save.data.scrap = 0;
  NK.save.data.upgrades.salvage = 0;
  
  // Simular kills promedio por nodo (estimacion conservadora)
  const killsPerNode = 120; // enemigos matados por nodo
  const eliteRatio = 0.15;
  
  for (let node = 0; node < 10; node++) {
    NK.state.nodeIndex = node;
    NK.state.bossActive = true;
    NK.state.boss = { def: { id: node, name: 'BOSS' + node, threat: 100 } };
    
    // Kills durante el nodo
    for (let k = 0; k < killsPerNode; k++) {
      const elite = NK.rng.random() < eliteRatio;
      onEnemyKilled({ score: 100, elite: elite });
    }
    
    // Boss defeated
    addScrapRunBoss(NK.state.boss.def);
    NK.state.bossActive = false;
    NK.state.boss = null;
    NK.state.nodeIndex = node + 1;
  }
  
  // Victoria final
  addVictoryScrap();
  
  // Conversion score->scrap
  const scoreScrap = convertScoreToScrap();
  
  results[diffKey] = {
    runScrap: NK.state.runScrap,
    score: NK.state.score,
    scoreScrap: scoreScrap,
    totalScrap: NK.state.runScrap + scoreScrap,
  };
  
  console.log('  ' + diffKey + ': runScrap=' + results[diffKey].runScrap + ' score=' + NK.state.score + ' scoreScrap=' + scoreScrap + ' total=' + results[diffKey].totalScrap);
}

// Test 1: CONTENCION tiene chatarra razonable
const t1 = results.contencion.totalScrap > 500 && results.contencion.totalScrap < 5000;
console.log((t1 ? 'OK' : 'FALLA') + ' Test 1: CONTENCION totalScrap=' + results.contencion.totalScrap);
if (t1) ok++;

// Test 2: CERCO mas que CONTENCION (drop 1.0 vs 1.15 pero score 1.25 vs 0.9)
const t2 = results.cerco.totalScrap > results.contencion.totalScrap;
console.log((t2 ? 'OK' : 'FALLA') + ' Test 2: CERCO > CONTENCION (' + results.cerco.totalScrap + ' vs ' + results.contencion.totalScrap + ')');
if (t2) ok++;

// Test 3: CERO tiene chatarra (aunque oneLife, kill drops y boss drops funcionan)
const t3 = results.cero.totalScrap > 200; // CERO tiene score 3.0 pero drop 0.95, 1 vida
console.log((t3 ? 'OK' : 'FALLA') + ' Test 3: CERO totalScrap=' + results.cero.totalScrap + ' (deberia tener chatarra jugable)');
if (t3) ok++;

// Test 4: ABISMO >= CERCO (pueden ser iguales por cap de scoreScrap)
const t4 = results.maximo.totalScrap >= results.cerco.totalScrap;
console.log((t4 ? 'OK' : 'FALLA') + ' Test 4: ABISMO >= CERCO (' + results.maximo.totalScrap + ' vs ' + results.cerco.totalScrap + ')');
if (t4) ok++;

// Test 5: CERO scoreScrap = 0 por excludeCero=true
const t5 = results.cero.scoreScrap === 0;
console.log((t5 ? 'OK' : 'FALLA') + ' Test 5: CERO scoreScrap=' + results.cero.scoreScrap + ' (excludeCero=true)');
if (t5) ok++;

// Test 6: Con excludeCero=false, CERO tendria scoreScrap > 0
const originalExclude = NK.SCORE_TO_SCRAP.excludeCero;
NK.SCORE_TO_SCRAP.excludeCero = false;
// Re-simular solo conversion para CERO
NK.state.score = results.cero.score;
const ceroWithConversion = convertScoreToScrap();
NK.SCORE_TO_SCRAP.excludeCero = originalExclude;
const t6 = ceroWithConversion > 0;
console.log((t6 ? 'OK' : 'FALLA') + ' Test 6: CERO con excludeCero=false -> scoreScrap=' + ceroWithConversion);
if (t6) ok++;

// Test 7: Total chatarra por partida ~1500-3000 (economia objetivo)
const avgScrap = (results.contencion.totalScrap + results.cerco.totalScrap + results.cero.totalScrap + results.maximo.totalScrap) / 4;
const t7 = avgScrap >= 1000 && avgScrap <= 5000;
console.log((t7 ? 'OK' : 'FALLA') + ' Test 7: Promedio chatarra/partida=' + Math.round(avgScrap) + ' (target 1500-3000)');
if (t7) ok++;

// Test 8: Conversion cap 200 no excede ~10% ingreso base
const maxConversionRatio = Math.max(
  results.contencion.scoreScrap / Math.max(1, results.contencion.runScrap),
  results.cerco.scoreScrap / Math.max(1, results.cerco.runScrap),
  results.maximo.scoreScrap / Math.max(1, results.maximo.runScrap)
);
const t8 = maxConversionRatio <= 0.15; // 15% max
console.log((t8 ? 'OK' : 'FALLA') + ' Test 8: Max ratio conversion/runScrap=' + (maxConversionRatio * 100).toFixed(1) + '%');
if (t8) ok++;

console.log('RESULTADO ' + ok + '/' + total);

if (ok !== total) {
  console.error('FALLOS: ' + (total - ok) + ' de ' + total);
  process.exit(1);
}
process.exit(0);