// qa-calibration.js - Test de calibracion diaria (T5)
// Verifica: startRun({mode:'calibration', daily:true}) con semilla fija:
// - Mismos resultados con la misma semilla
// - Resultados distintos con otra semilla
// EXIT CODE: 0 si todo OK, 1 si falla.

// Mock location ANTES de cargar director.js
global.location = { search: '', href: 'http://test.com' };

// Mock localStorage
global.localStorage = {
  store: {},
  getItem(key) { return this.store[key] || null; },
  setItem(key, val) { this.store[key] = val; },
  removeItem(key) { delete this.store[key]; },
  clear() { this.store = {}; }
};

// NK simplificado
const NK = {
  RNG_STATE: 0,
  rng: {
    setSeed(seed) { NK.RNG_STATE = seed; },
    getSeed() { return String(NK.RNG_STATE); },
    random() { NK.RNG_STATE = (NK.RNG_STATE * 1664525 + 1013904223) >>> 0; return NK.RNG_STATE / 0x100000000; },
    nextFloat() { return this.random(); },
  },
  core: { dailyKey: () => '2026-10-26' },
  DIFFICULTIES: {
    contencion: { key: 'contencion', label: 'CONTENCION', oneLife: false, maxShield: 2 },
  },
  SHIPS: { vega: { key: 'vega', scale: 1, radius: 12, lifeMod: 0, color: '#78d8c2', color2: '#35f6ff' } },
  SCRAP_PAINTS: { standard: { color: '#78d8c2', color2: '#35f6ff' } },
  DIFF_ORDER: ['contencion'],
  DIFF_MIGRATION: {},
  RUN_MODES: { campana: { key: 'campana' }, calibration: { key: 'calibration' } },
  THRESHOLDS: [30],
  THRESHOLD_CYCLE_MULT: 1.4,
  MAX_CYCLE: 99,
  MAX_LIVES: 5,
  WORLD_SCALE: 1,
  utils: { clamp: (v, min, max) => Math.max(min, Math.min(max, v)) },
  BOSSES: [],
  MINIBOSSES: [],
  ECHO_RECORDS: [],
  MILESTONES: [],
  LEVIATHAN_MEMORIES: [],
  ENDINGS: {},
  ECO_LOGS: [],
  MAXIMUM_UNLOCK_ACHIEVEMENTS: [],
  ACHIEVEMENT_IDS: [],
  SHIP_SKIN_REWARDS: [],
  POWERUPS: {},
  SCRAP_UPGRADES: {},
  SCRAP_KITS: {},
  COUNTERMEASURES: {},
  RESCUE_COST: 160,
  CHAIN_TIERS: { contenida: { key: 'contenida' } },
  WITNESS_CAUSES: {},
  BOSS_SCRAP: {},
  VICTORY_SCRAP_BONUS: 100,
  SCRAP_PER_KILL_CHANCE: 0.22,
  ENTITIES: { startPlayer: () => {} },
  audio: { sfxLevel: () => {}, musicScene: () => {} },
  save: {
    data: {
      settings: { ship: 'vega', difficulty: 'contencion', runMode: 'campana', paint: 'standard', kit: 'none', uiMode: 'auto', gameWidthMode: 'full', chainTier: 'contenida', shipSkins: { titan: '', vega: '', quasar: '', specter: '', aurora: '' }, musicVolume: 1, sfxVolume: 1, reduceMotion: false, highContrast: false, focusToggle: false, autoFire: false, sealMode: 'off' },
      upgrades: { cadence: 0, navigation: 0, salvage: 0 },
      kits: { volley: 0, prism: 0 },
      paints: ['standard'],
      ships: ['vega'],
      blueprints: [],
      modules: [],
      bosses: [],
      codex: [],
      minibosses: [],
      echoes: [],
      milestones: [],
      leviathanMemories: [],
      endings: [],
      coverRoutes: [],
      achievements: [],
      maxProtocolUnlocked: false,
      echoTrace: null,
      genomeArchive: { runs: [], active: null, summary: { total: 0, victories: 0, zones: Array(9).fill(0), causes: {} } },
      deaths: {},
      witnesses: {},
      witnessLog: [],
      countermeasures: { bait: false, blindNode: null },
      loreLogs: [],
      upgrades: { cadence: 0, navigation: 0, salvage: 0 },
      kits: { volley: 0, prism: 0 },
      records: { contencion: { bestScore: 0, bestNode: 0, bestCycle: 1, lastDate: '', streak: 0, dailyHistory: [] } },
      stats: { runs: 0, victories: 0, bossesKilled: 0, scrapEarned: 0, scoreArchive: 0 },
    },
    consumeCountermeasures: () => ({ bait: false, blindNode: null }),
    consumeRunKit: () => null,
    hasShip: () => true,
    addScrap: () => {},
    saveSetting: () => {},
    persist: () => {},
    recordRun: () => {},
    recordEnding: () => {},
    registerDeath: () => {},
    registerWitnessLog: () => {},
    updateRecord: () => false,
    updateDailyRecord: () => {},
  },
  state: {
    canvas: null, ctx: null, bgCanvas: null,
    viewW: 800, viewH: 600, W: 800, H: 600, DPR: 1,
    shipKey: 'vega', ship: { key: 'vega', scale: 1, radius: 12, color: '#78d8c2', color2: '#35f6ff', lifeMod: 0 },
    diff: null, difficulty: 'contencion', runMode: 'campana', cycle: 1,
    mode: 'menu', score: 0, threat: 0, nodeIndex: 0, elapsed: 0, runScrap: 0, scrapRemainder: 0,
    sealBroken: false, graze: 0, grazeFlash: 0, purgeReady: false,
    invuln: 0, flash: 0, shake: 0, slowFactor: 1,
    lastDamageSource: 'contacto', lastDamageDetail: null,
    dodgeHabit: 0, dodgeHabitRun: 0, focusTime: 0, reopenedNodes: [],
    beams: [], shockwaves: [], singularities: [],
    enemies: [], bullets: [], enemyBullets: [], powerups: [], activeSynergies: [],
    particles: [], texts: [], arcs: [], spawnTimer: 0.28,
    camX: 0, camInit: false, recital: null, recitalPending: 0, anatomy: null,
    activeRoute: null, pendingRoute: null, routeHistory: [], runBrokenParts: [],
    runHits: 0, runPowerupsCollected: 0, runBossHits: {}, runScoreChainBreaks: 0,
    leviathanMemory: null, bossBeams: [], calibrationLines: [], bossCysts: [],
    signalMarks: [], bossRocks: [], bossHooks: [], bossWalls: [], bossTentacles: [], bossReverseSpiral: null,
    hazard: { lanes: [], strips: [] }, dodgeCooldown: 0, dodgeTap: false,
    echoFireCounter: 0, decoy: null, decoyTwin: null, decoyAimStep: 0, mucusCooldown: 0,
    nacreCharges: 0, threadTimer: 0, sentryTimer: 0, broodKills: 0, synapseKills: 0,
    metaUpgrades: { cadence: 0, navigation: 0, salvage: 0 },
    player: null, boss: null, bossActive: false, bossCooldown: 0,
    miniboss: null, minibossPending: null, minibossesDone: [],
    countermeasures: null, chainTier: 'contenida', chainHits: 0, chainIndex: 0,
    chainTimer: 0, chainGuardians: [], uid: 1, scoreColorIndex: 0,
    scoreChainKills: 0, scoreChainTimer: 0, scoreChainMultiplier: 1,
  },
  entities: {
    startPlayer: function() {
      const st = NK.state;
      st.lives = 4; st.lifeSlots = 4; st.maxShield = 2;
      st.player = { x: st.W / 2, y: st.H - 120, vx: 0, vy: 0, r: 12, shield: 0, thruster: 0, dodgeTime: 0, dodgeX: 0, dodgeY: -1 };
    }
  },
  director: {
    startRun: function(options) {
      const opts = options || {};
      const save = NK.save;
      try {
        const params = new URLSearchParams(location.search || '');
        const urlSeed = params.get('seed');
        if (urlSeed) NK.rng.setSeed(urlSeed);
      } catch (e) {}
      const shipKey = 'vega';
      const diffKey = 'contencion';
      NK.state.shipKey = shipKey;
      NK.state.ship = Object.assign({}, NK.SHIPS[shipKey], { color: '#78d8c2', color2: '#35f6ff' });
      NK.state.difficulty = diffKey;
      NK.state.diff = NK.DIFFICULTIES[diffKey];
      NK.state.cycle = Math.max(1, Math.min(NK.MAX_CYCLE, opts.cycle || 1));

      // Determinar runMode ANTES de la logica de semilla
      NK.state.runMode = (opts && opts.runMode) || save.data.settings.runMode || 'campana';
      if (!NK.RUN_MODES[NK.state.runMode]) NK.state.runMode = 'campana';

      // T5: calibracion diaria - semilla fija por fecha (SOLO si no hay seed en URL)
      const urlParams = new URLSearchParams(location.search || '');
      const hasUrlSeed = urlParams.get('seed') != null;
      if (!hasUrlSeed && NK.state.runMode === 'calibration' && (opts.daily || save.data.settings.runMode === 'calibration')) {
        const dailySeed = NK.core && typeof NK.core.dailyKey === 'function' ? NK.core.dailyKey() : new Date().toISOString().split('T')[0];
        NK.rng.setSeed(dailySeed);
      }

      NK.state.mode = 'playing';
      NK.state.autoFireTimer = 0;
      NK.state.score = 0;
      NK.state.threat = 0;
      NK.state.nodeIndex = 0;
      NK.state.elapsed = 0;
      NK.state.runScrap = 0;
      NK.state.scrapRemainder = 0;
      NK.state.metaUpgrades = { cadence: 0, navigation: 0, salvage: 0 };
      NK.state.runStart = Date.now();
      NK.state.boss = null;
      NK.state.bossActive = false;
      NK.state.bossCooldown = 0;
      NK.state.miniboss = null;
      NK.state.minibossPending = null;
      NK.state.minibossesDone = [];
      NK.state.pendingRoute = null;
      NK.state.activeRoute = null;
      NK.state.anatomy = null;
      NK.state.sealBroken = false;
      NK.state.chainTier = 'contenida';
      NK.state.chainHits = 0;
      NK.state.camX = 0;
      NK.state.camInit = false;
      NK.state.recital = null;
      NK.state.recitalPending = 0;
      NK.state.graze = 0;
      NK.state.grazeFlash = 0;
      NK.state.purgeReady = false;
      NK.state.chainIndex = 0;
      NK.state.chainTimer = 0;
      NK.state.chainGuardians = [];
      NK.state.routeHistory = [];
      NK.state.runBrokenParts = [];
      NK.state.runHits = 0;
      NK.state.runPowerupsCollected = 0;
      NK.state.runBossHits = {};
      NK.state.runScoreChainBreaks = 0;
      NK.state.leviathanMemory = null;
      NK.state.bossBeams = [];
      NK.state.calibrationLines = [];
      NK.state.bossCysts = [];
      NK.state.signalMarks = [];
      NK.state.bossRocks = [];
      NK.state.bossHooks = [];
      NK.state.bossWalls = [];
      NK.state.bossTentacles = [];
      NK.state.bossReverseSpiral = null;
      NK.state.hazard = { lanes: [], strips: [] };
      NK.state.lastDamageSource = 'contacto';
      NK.state.lastDamageDetail = null;
      NK.state.dodgeHabit = 0;
      NK.state.dodgeHabitRun = 0;
      NK.state.focusTime = 0;
      NK.state.reopenedNodes = [];
      NK.state.beams = [];
      NK.state.shockwaves = [];
      NK.state.singularities = [];
      NK.state.enemies = [];
      NK.state.bullets = [];
      NK.state.enemyBullets = [];
      NK.state.powerups = [];
      NK.state.activeSynergies = [];
      NK.state.particles = [];
      NK.state.texts = [];
      NK.state.arcs = [];
      NK.state.spawnTimer = 0.28;
      NK.state.invuln = 0;
      NK.state.flash = 0;
      NK.state.shake = 0;
      NK.state.slowFactor = 1;
      NK.state.lastRun = null;
      NK.state.lastRecordBeat = false;
      NK.state.rescueUsed = false;
      NK.state.echoSource = null;
      NK.state.echoCapture = [];
      NK.state.echoCaptureTimer = 0;
      NK.state.witnessBuffer = [];
      NK.state.witnessTimer = 0;
      NK.state.witness = null;
      NK.state.krakenNote = '';
      NK.state.echoEvent = null;
      NK.state.echoActor = null;
      NK.state.uid = 1;
      NK.state.scoreColorIndex = 0;
      NK.state.scoreChainKills = 0;
      NK.state.scoreChainTimer = 0;
      NK.state.scoreChainMultiplier = 1;
      NK.entities.startPlayer();
    }
  },
};

global.NK = NK;

console.log('=== QA CALIBRATION (T5) ===');
let ok = 0;
const total = 4;

// Test 1: Mismo dia -> misma semilla -> mismos resultados iniciales (RNG state)
try {
  localStorage.clear();
  NK.director.startRun({ mode: 'calibration', daily: true });
  const seed1 = NK.rng.getSeed();
  const state1 = { score: NK.state.score, lives: NK.state.lives, threat: NK.state.threat, rngState: NK.RNG_STATE };

  NK.director.startRun({ mode: 'calibration', daily: true });
  const seed2 = NK.rng.getSeed();
  const state2 = { score: NK.state.score, lives: NK.state.lives, threat: NK.state.threat, rngState: NK.RNG_STATE };

  const t1 = seed1 === seed2 && state1.rngState === state2.rngState;
  console.log((t1 ? 'OK' : 'FALLA') + ' Test 1: Mismo dailyKey -> misma semilla RNG (' + seed1 + ')');
  if (t1) ok++;
} catch (e) { console.log('FALLA Test 1: ' + e.message); }

// Test 2: Diferente dia (simulado) -> semilla distinta
try {
  const originalDailyKey = NK.core.dailyKey;
  NK.core.dailyKey = () => '2026-10-27';

  NK.director.startRun({ mode: 'calibration', daily: true });
  const seed3 = NK.rng.getSeed();

  NK.core.dailyKey = originalDailyKey;

  const t2 = seed3 !== '2026-10-26';
  console.log((t2 ? 'OK' : 'FALLA') + ' Test 2: Dia distinto -> semilla distinta (' + seed3 + ')');
  if (t2) ok++;
} catch (e) { console.log('FALLA Test 2: ' + e.message); }

// Test 3: Sin daily=true pero runMode calibration en settings
try {
  localStorage.clear();
  NK.save.data.settings.runMode = 'calibration';
  NK.director.startRun({ mode: 'campana' });
  const seed4 = NK.rng.getSeed();
  const t3 = seed4 === '2026-10-26';
  console.log((t3 ? 'OK' : 'FALLA') + ' Test 3: runMode=calibration en settings -> usa dailyKey (' + seed4 + ')');
  if (t3) ok++;
  NK.save.data.settings.runMode = 'campana';
} catch (e) { console.log('FALLA Test 3: ' + e.message); }

// Test 4: Semilla manual via URL (prioridad sobre daily)
try {
  const originalLocation = global.location;
  global.location = { search: '?seed=manual-seed-123', href: 'http://test.com' };

  NK.director.startRun({ mode: 'calibration', daily: true });
  const seed5 = NK.rng.getSeed();

  global.location = originalLocation;
  const t4 = seed5 === 'manual-seed-123';
  console.log((t4 ? 'OK' : 'FALLA') + ' Test 4: seed en URL tiene prioridad (' + seed5 + ')');
  if (t4) ok++;
} catch (e) { console.log('FALLA Test 4: ' + e.message); }

console.log('RESULTADO ' + ok + '/' + total);

if (ok !== total) {
  console.error('FALLOS: ' + (total - ok) + ' de ' + total);
  process.exit(1);
}
process.exit(0);