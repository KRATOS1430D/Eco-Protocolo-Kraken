/* ============================================================
   Eco - Protocolo Kraken
   Identidad de patrones: 8 guardianes sin repeticion, puntos
   debiles rompibles en los 10 jefes y utilidades nuevas
   (splitAt, edge alterno, roots, haz que se estrecha, doble
   parpadeo) ejecutando el motor real con DOM simulado.
   ============================================================ */
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');

function createHarness() {
  const noop = () => {};
  const ctx = {
    console,
    Math, Number, Array, Object, Set, Map, String, Boolean, JSON,
    Infinity, NaN, isFinite, parseInt, parseFloat, Date,
    URLSearchParams,
    location: { search: '' },
    navigator: { userAgent: 'node' },
    document: {
      createElement: () => ({ getContext: () => null, style: {} }),
      getElementById: () => null,
      querySelector: () => null,
      querySelectorAll: () => [],
      body: { classList: { add: noop, remove: noop } },
    },
    window: null,
    localStorage: { getItem: () => null, setItem: noop, removeItem: noop },
    performance: { now: () => 0 },
    requestAnimationFrame: noop,
    setTimeout: noop,
    clearTimeout: noop,
    NK: {},
  };
  ctx.window = ctx;
  ctx.globalThis = ctx;
  vm.createContext(ctx);
  const files = ['js/rng.js', 'js/config.js', 'js/core.js', 'js/entities.js', 'js/bosses.js', 'js/director.js'];
  for (const file of files) {
    vm.runInContext(fs.readFileSync(path.join(ROOT, file), 'utf8'), ctx, { filename: file });
  }
  ctx.NK.ui = new Proxy({}, { get: () => noop });
  ctx.NK.audio = new Proxy({ silenceInfo: () => null }, { get: (t, k) => (k in t ? t[k] : noop) });
  ctx.NK.input = { movement: () => ({ x: 0, y: 0 }), isFocus: () => false, isFiring: () => false };
  return ctx;
}

function setupBattle(ctx, bossId) {
  const NK = ctx.NK;
  const state = NK.state;
  state.W = 1280;
  state.H = 720;
  state.viewW = 1280;
  state.viewH = 720;
  state.mode = 'playing';
  state.runMode = 'campana';
  state.nodeIndex = bossId - 1;
  state.cycle = 1;
  state.diff = NK.DIFFICULTIES.contencion;
  state.time = 0;
  state.hitstop = 0;
  state.slowFactor = 1;
  state.invuln = 0;
  state.dodgeCooldown = 0;
  state.dodgeTime = 0;
  state.focus = false;
  state.buffs = { rapid: 0, triple: 0, pierce: 0, overdrive: 0, echo: 0, mirror: 0, aim: 0, drone: 0 };
  state.buffRanks = {};
  state.enemies = [];
  state.bullets = [];
  state.enemyBullets = [];
  state.bossBeams = [];
  state.bossCysts = [];
  state.bossRocks = [];
  state.bossHooks = [];
  state.bossWalls = [];
  state.bossTentacles = [];
  state.bossScars = [];
  state.calibrationLines = [];
  state.signalMarks = [];
  state.beams = [];
  state.particles = [];
  state.powerups = [];
  state.hazard = { lanes: [], strips: [] };
  state.ship = NK.SHIPS.vega;
  NK.entities.startPlayer();
  state.player.x = 640;
  state.player.y = 590;
  state.player.shield = 999;
  state.lives = 3;

  const def = NK.BOSSES.find((b) => b.id === bossId);
  assert.ok(def, `Jefe ${bossId} debe existir`);
  NK.bosses.spawn(def);
  state.boss.entering = false;
  state.boss.transition = 0;
  state.boss.dying = 0;
  state.boss.y = state.boss.baseY;
  return { NK, state, boss: state.boss };
}

const results = [];
function check(name, ok, detail) {
  results.push({ name, ok: !!ok, detail: detail || '' });
}

/* 1. Guardianes: 8 patrones, 8 identidades. */
{
  const ctx = createHarness();
  const NK = ctx.NK;
  const guardians = NK.MINIBOSSES;
  const patterns = guardians.map((g) => g.pattern);
  check('A: 8 guardianes con 8 patrones distintos',
    guardians.length === 8 && new Set(patterns).size === 8,
    guardians.map((g) => g.key + '=' + g.pattern).join(' '));
  const sequencesMatch = guardians.every((g) => g.sequence.every((step) => step.pattern === g.pattern));
  check('B: la secuencia de cada guardian usa su patron declarado', sequencesMatch,
    guardians.filter((g) => !g.sequence.every((step) => step.pattern === g.pattern)).map((g) => g.key).join(',') || 'todos');
  const crisol = guardians.find((g) => g.key === 'crisol');
  const antifona = guardians.find((g) => g.key === 'antifona');
  check('C: CRISOL deja de repetir gate y ANTÍFONA deja de repetir duet',
    crisol.pattern === 'pulse' && antifona.pattern === 'net',
    'crisol=' + crisol.pattern + ' antifona=' + antifona.pattern);
}

/* 2. Puntos debiles: 10/10 rompibles y reaccion real en los 3 primeros. */
{
  const ctx = createHarness();
  const NK = ctx.NK;
  const missing = NK.BOSS_WEAKPOINTS ? Object.keys(NK.BOSS_WEAKPOINTS).filter((id) => !(NK.BOSS_WEAKPOINTS[id].breakHits > 0)) : ['sin BOSS_WEAKPOINTS'];
  check('D: los 10 puntos debiles declaran breakHits > 0', missing.length === 0, 'sin romper: ' + (missing.join(',') || 'ninguno'));

  const broken = [];
  for (const bossId of [1, 2, 3]) {
    const { boss } = setupBattle(ctx, bossId);
    const part = boss.weakPoint;
    assert.ok(part, `Jefe ${bossId} debe tener punto debil`);
    for (let i = 0; i < part.breakHits; i++) {
      const bullet = {
        x: boss.x + part.x * boss.r,
        y: boss.y + part.y * boss.r,
        vx: 0, vy: -880, r: 3.2, damage: 1,
      };
      assert.equal(NK.bosses.hitTest(bullet), true, `impacto debil ${bossId}/${i + 1}`);
      NK.bosses.damage(1, bullet);
    }
    if (boss.partBroken) broken.push(bossId);
  }
  check('E: VIGIA, COLMENA y TALADRO rompen su punto debil', broken.length === 3, 'rotos=' + broken.join(','));
}

/* 3. splitAt: la capsula se abre y desaparece. */
{
  const ctx = createHarness();
  const { NK, state } = setupBattle(ctx, 2);
  state.enemyBullets = [];
  NK.bosses.fireCapsule({ count: 2, splitAt: 1.0, splitCount: 7, splitArc: 1.5, splitSpeed: 150 });
  const capsules = state.enemyBullets.filter((b) => b.capsule).length;
  for (let i = 0; i < 70; i++) NK.entities.updateEnemyBullets(1 / 60);
  const left = state.enemyBullets.filter((b) => b.capsule).length;
  const children = state.enemyBullets.filter((b) => b.tag === 'division').length;
  check('F: 2 capsulas se abren en 14 proyectiles tras splitAt',
    capsules === 2 && left === 0 && children === 14,
    'capsulas=' + capsules + ' restantes=' + left + ' hijos=' + children);
}

/* 4. edge alterno + esquirlas y roots con carril seguro. */
{
  const ctx = createHarness();
  const { NK, state, boss } = setupBattle(ctx, 3);
  state.bossWalls = [];
  NK.bosses.fireEdgeSweep({ type: 'edge', alternate: true, tell: 0.6, duration: 1.4, shards: 4 });
  NK.bosses.fireEdgeSweep({ type: 'edge', alternate: true, tell: 0.6, duration: 1.4 });
  const sides = state.bossWalls.map((w) => w.side);
  check('G: edge alterna izquierda/derecha y agenda esquirlas',
    sides[0] === 'left' && sides[1] === 'right' && boss.pendingEdgeSlag && boss.pendingEdgeSlag.count === 4,
    'lados=' + sides.join(',') + ' pending=' + (boss.pendingEdgeSlag ? boss.pendingEdgeSlag.count : 'null'));

  state.bossWalls = [];
  state.hazard = { lanes: [], strips: [] };
  NK.bosses.fireRoots({ type: 'roots', tell: 1.0, duration: 2.2 });
  const root = state.bossWalls.find((w) => w.kind === 'root');
  const free = [0, 1, 2].filter((lane) => NK.entities.hazardAllowsLane(lane));
  check('H: roots cierra un carril y deja paso seguro',
    !!root && free.length >= 2,
    'root=' + (root ? root.lane : 'null') + ' libres=' + free.join(','));
}

/* 5. Integracion en la configuracion de los jefes. */
{
  const ctx = createHarness();
  const NK = ctx.NK;
  const byId = (id) => NK.BOSSES.find((b) => b.id === id);
  const has = (id, type, phase) => byId(id).attacks[phase - 1].some((a) => a.type === type);
  check('I: COLMENA F2 integra capsula + roots', has(2, 'capsule', 2) && has(2, 'roots', 2));
  check('J: TALADRO F2 integra edge', has(3, 'edge', 2));
  check('K: ORACULO F2 integra capsula', has(9, 'capsule', 2));
  check('L: CANCERBERO F2 integra edge + perseguidores escalonados',
    has(8, 'edge', 2) && byId(8).attacks[1].some((a) => a.type === 'homing' && a.stagger > 0));
  const vigia = byId(1).attacks[1];
  const beam = vigia.find((a) => a.type === 'beam');
  const blink = vigia.find((a) => a.type === 'blink');
  check('M: VIGIA F2 tiene haz que se estrecha y parpadeo de 2 pulsos',
    beam && beam.widthEnd < beam.width && blink && blink.pulses === 2,
    beam ? `ancho ${beam.width}->${beam.widthEnd}, pulsos=${blink ? blink.pulses : '?'}` : 'sin haz');
}

/* 6. Ejecucion real del haz que se estrecha y del doble parpadeo. */
{
  const ctx = createHarness();
  const { NK, state, boss } = setupBattle(ctx, 1);
  state.bossBeams = [];
  NK.bosses.executeAttack({ type: 'beam', width: 44, widthEnd: 18, charge: 0.1, active: 0.5, atX: 640 });
  const beam = state.bossBeams[0];
  NK.entities.updateEffects(1.0);
  check('N: el haz se estrecha durante la descarga',
    beam && beam.width0 === 44 && beam.width1 === 18 && beam.width < 44 && beam.width >= 18,
    beam ? `width=${beam.width.toFixed(1)} (${beam.width0}->${beam.width1}) time=${beam.time.toFixed(2)} charge=${beam.charge} active=${beam.active}` : 'sin haz');

  boss.attacks = [];
  boss.timers = [];
  boss.continuous = null;
  boss.secondary = null;
  boss.farewells = [];
  boss.farewell = null;
  boss.pendingAimed = null;
  boss.pendingMissiles = null;
  boss.signatureTimer = Infinity;
  state.enemyBullets = [];
  NK.bosses.executeAttack({ type: 'blink', charge: 0.05, count: 5, spread: 0.2, speed: 200, pulses: 2, pulseGap: 0.2 });
  for (let i = 0; i < 4; i++) NK.bosses.update(1 / 60);
  const firstPulse = state.enemyBullets.length;
  for (let i = 0; i < 20; i++) NK.bosses.update(1 / 60);
  const secondPulse = state.enemyBullets.length;
  check('O: el parpadeo de VIGIA emite 5 + 5', firstPulse === 5 && secondPulse === 10, `pulso1=${firstPulse} total=${secondPulse}`);
}

/* 7. Furia del guardian al 40 % y ejecucion de los patrones net/pulse. */
{
  const ctx = createHarness();
  const { NK, state } = setupBattle(ctx, 7);
  const def = NK.MINIBOSSES.find((g) => g.key === 'crisol');
  assert.equal(NK.entities.spawnMiniBoss(def), true);
  const mini = state.miniboss;
  mini.entering = false;
  mini.tellTimer = 0;
  mini.attackTimer = 99;
  mini.auxTimer = 99;
  mini.hp = mini.maxHp * .41;
  NK.entities.updateMiniBoss(1 / 60);
  const calm = mini.enraged;
  mini.hp = mini.maxHp * .39;
  NK.entities.updateMiniBoss(1 / 60);
  check('P: el guardian entra en furia al 40 % de vida', calm === false && mini.enraged === true,
    '41%=' + calm + ' 39%=' + mini.enraged);

  const fire = (pattern, variant) => {
    state.enemyBullets = [];
    mini.currentStep = { pattern, variant, recovery: 1 };
    mini.tellPattern = pattern;
    mini.tellTimer = .01;
    NK.entities.updateMiniBoss(.02);
    return state.enemyBullets.length;
  };
  const netCount = fire('net', 'close');
  const pulseCount = fire('pulse', 'tight');
  check('Q: net y pulse emiten proyectiles sin error', netCount > 0 && pulseCount > 0,
    'net=' + netCount + ' pulse=' + pulseCount);
}

/* 8. Familias de proyectiles: GEMINIS alterna y SINCRO/VESTIGIAL tienen familia. */
{
  const ctx = createHarness();
  const { NK, state } = setupBattle(ctx, 6); // GEMINIS
  const families = [];
  for (let i = 0; i < 2; i++) {
    state.enemyBullets = [];
    NK.bosses.executeAttack({ type: 'ring', count: 8, speed: 150, tone: 1 });
    families.push(state.enemyBullets[0] && state.enemyBullets[0].family);
  }
  check('R: GEMINIS alterna capsula coral/cian',
    families[0] !== families[1] && families.includes('capsula_geminis_coral') && families.includes('capsula_geminis_cyan'),
    families.join(','));
}
{
  const ctx = createHarness();
  const { NK, state } = setupBattle(ctx, 6);
  NK.entities.spawnMiniBoss(NK.MINIBOSSES.find((g) => g.key === 'sincro'));
  const mini = state.miniboss;
  mini.entering = false; mini.tellTimer = 0; mini.attackTimer = 0; mini.auxTimer = 99;
  state.enemyBullets = [];
  mini.currentStep = { pattern: 'duet', variant: 'cross', recovery: 1 };
  mini.tellPattern = 'duet'; mini.tellTimer = .01;
  NK.entities.updateMiniBoss(.02);
  const sincroFamily = state.enemyBullets[0] && state.enemyBullets[0].family;
  check('S: SINCRO usa familia canon', sincroFamily === 'pulso_crisol', sincroFamily || 'sin familia');
}
{
  const ctx = createHarness();
  const { NK, state } = setupBattle(ctx, 5);
  NK.entities.spawnMiniBoss(NK.MINIBOSSES.find((g) => g.key === 'vestigial'));
  const mini = state.miniboss;
  mini.entering = false; mini.tellTimer = 0; mini.attackTimer = 0; mini.auxTimer = 99;
  const fireVestigial = (variant) => {
    state.enemyBullets = [];
    mini.currentStep = { pattern: 'vestigial', variant, recovery: 1 };
    mini.tellPattern = 'vestigial'; mini.tellTimer = .01;
    NK.entities.updateMiniBoss(.02);
    return state.enemyBullets[0] && state.enemyBullets[0].family;
  };
  const spiralFamily = fireVestigial('spiral');
  const lensFamily = fireVestigial('lens');
  check('T: VESTIGIAL alterna anillo/orbe', spiralFamily === 'anillo_reverso' && lensFamily === 'orbe_oraculo',
    spiralFamily + ',' + lensFamily);
}

let failed = 0;
for (const item of results) {
  if (!item.ok) failed += 1;
  console.log((item.ok ? 'OK   ' : 'FALLA') + ' ' + item.name + (item.ok ? '' : ' | ' + item.detail));
}
console.log('');
console.log('RESULTADO ' + (results.length - failed) + '/' + results.length);
process.exit(failed ? 1 : 0);
