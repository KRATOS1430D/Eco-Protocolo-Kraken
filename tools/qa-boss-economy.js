/* ============================================================
   Eco - Protocolo Kraken
   Arnes de verificacion: Economia de recompensas de jefes
   (tope estricto de 4 injertos por encuentro completo, todas las fuentes).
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
  for (const file of ['js/rng.js', 'js/config.js', 'js/core.js', 'js/entities.js', 'js/bosses.js', 'js/director.js']) {
    vm.runInContext(fs.readFileSync(path.join(ROOT, file), 'utf8'), ctx, { filename: file });
  }
  ctx.NK.ui = new Proxy({}, { get: () => noop });
  ctx.NK.audio = new Proxy({ silenceInfo: () => null }, { get: (t, k) => (k in t ? t[k] : noop) });
  ctx.NK.input = { movement: () => ({ x: 0, y: 0 }), isFocus: () => false, isFiring: () => false };
  return ctx;
}

function runBossEconomyCheck(bossDef, shipKey, withInitialOffensive) {
  const ctx = createHarness();
  const { NK } = ctx;
  const state = NK.state;
  state.W = 1280;
  state.H = 720;
  state.mode = 'playing';
  state.runMode = 'campaign';
  state.nodeIndex = Math.max(0, bossDef.id - 1);
  state.cycle = 1;
  state.diff = NK.DIFFICULTIES.contencion;
  state.time = 0;
  state.hitstop = 0;
  state.invuln = 0;
  state.dodgeCooldown = 1.5;
  state.dodgeTime = 0;
  state.focus = false;
  state.buffs = { rapid: withInitialOffensive ? 8 : 0, triple: 0, pierce: 0, overdrive: 0, echo: 0, mirror: 0, aim: 0, drone: 0 };
  state.buffRanks = {};
  state.enemies = [];
  state.bullets = [];
  state.enemyBullets = [];
  state.bossBeams = [];
  state.bossCysts = [];
  state.powerups = [];
  state.hazard = { lanes: [], strips: [] };
  state.ship = NK.SHIPS[shipKey];
  NK.entities.startPlayer();
  state.buffs.rapid = withInitialOffensive ? 8 : 0;
  state.player.x = 640;
  state.player.y = 590;

  NK.bosses.spawn(bossDef);
  const boss = state.boss;
  boss.entering = false;

  // Simular ruptura de punto vulnerable si aplica (breakHits > 0)
  if (boss.weakPoint && boss.weakPoint.breakHits > 0) {
    for (let k = 0; k < boss.weakPoint.breakHits; k++) {
      NK.bosses.damage(5, { weakHit: true });
    }
    assert.equal(boss.partBroken, true, `${bossDef.name}: partBroken debe activarse`);
    assert.equal(state.dodgeCooldown, 0, `${bossDef.name}: ruptura debe reiniciar dodgeCooldown`);
    assert.equal(state.bossCadenceTimer, 4, `${bossDef.name}: ruptura debe dar bossCadenceTimer=4`);
  }

  // Simular spawnMinions en COLMENA / CARRONERO / CANCERBERO
  if (bossDef.id === 2 || bossDef.id === 5 || bossDef.id === 8) {
    NK.bosses.executeAttack({ type: 'minions', count: 3, kinds: ['grunt', 'weaver'] });
  }

  // Reducir vida por tramos de 10 % hasta derrotar al jefe
  const stepDmg = boss.maxHp * 0.1;
  for (let i = 0; i < 11 && boss.hp > 0; i++) {
    NK.bosses.damage(stepDmg, { weakHit: false });
    NK.bosses.update(1 / 60);
  }

  const graftsMarked = state.powerups.filter((p) => p.graft).length;
  const unstableGrafts = state.powerups.filter((p) => p.unstableGraft).length;
  assert.ok(boss.graftsSpawned <= 4, `${bossDef.name} (${shipKey}): presupuesto=${boss.graftsSpawned} excede 4`);
  assert.ok(graftsMarked <= 4, `${bossDef.name} (${shipKey}): injertos en arena=${graftsMarked} excede 4`);
  assert.equal(graftsMarked, boss.graftsSpawned, `${bossDef.name} (${shipKey}): presupuesto no coincide con los injertos del campo`);
  assert.ok(unstableGrafts <= 1, `${bossDef.name} (${shipKey}): mas de un injerto inestable`);
  assert.ok(state.powerups.filter((p) => p.unstableGraft).every((p) => p.type === 'unstable'), `${bossDef.name} (${shipKey}): bandera inestable sin tipo correspondiente`);

  return {
    boss: bossDef.name,
    phases: bossDef.phases,
    ship: shipKey,
    withInitialOffensive,
    graftsSpawned: boss.graftsSpawned,
    graftsMarked,
  };
}

let tested = 0;
for (const bossDef of NK_LIST_BOSSES()) {
  const r1 = runBossEconomyCheck(bossDef, 'vega', true);
  const r2 = runBossEconomyCheck(bossDef, 'vega', false);
  tested += 2;
  console.log(`PASS: ${bossDef.name} (fases=${bossDef.phases}) -> conBuff=${r1.graftsSpawned}, sinBuff=${r2.graftsSpawned}`);
}

// Verificar las 6 naves contra COLMENA
const colmena = NK_LIST_BOSSES().find((b) => b.id === 2);
for (const shipKey of ['vega', 'titan', 'specter', 'aurora', 'quasar', 'nova']) {
  const r = runBossEconomyCheck(colmena, shipKey, false);
  tested += 1;
  assert.ok(r.graftsSpawned <= 4);
}
console.log(`PASS: 6 naves contra COLMENA respetan tope <= 4 injertos`);
console.log(`\nRESULTADO qa-boss-economy: ${tested} verificaciones superadas.`);

function NK_LIST_BOSSES() {
  const ctx = createHarness();
  return [ctx.NK.SEED_BOSS, ...ctx.NK.BOSSES];
}
