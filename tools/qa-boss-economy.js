/* ============================================================
   Eco - Protocolo Kraken
   Arnes de verificacion: Economia de drops comunes, recompensas de jefes
   (0 poderes ofensivos apilables; max 1 capsula de escudo al 50% si falta)
   y amortiguacion de DPS en Nodos 01-04.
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

function runBossEconomyCheck(bossDef, shipKey, lowShield) {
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
  state.buffs = { rapid: 0, triple: 0, pierce: 0, overdrive: 0, echo: 0, mirror: 0, aim: 0, drone: 0 };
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
  state.player.x = 640;
  state.player.y = 590;

  NK.bosses.spawn(bossDef);
  const boss = state.boss;
  boss.entering = false;
  state.player.shield = lowShield ? Math.max(0, state.maxShield - 1) : state.maxShield;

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

  // Reducir vida avanzando tiempo entre tramos para atravesar 50% y derrotar al jefe
  const stepDmg = boss.maxHp * 0.12;
  for (let i = 0; i < 40 && boss.hp > 0; i++) {
    NK.bosses.damage(stepDmg, { weakHit: false });
    NK.bosses.update(0.5);
    NK.bosses.update(0.5);
  }

  const totalDrops = state.powerups.length;
  const offensiveDrops = state.powerups.filter((p) => p.type !== 'shield').length;
  assert.equal(boss.graftsSpawned, 0, `${bossDef.name} (${shipKey}): graftsSpawned debe ser 0`);
  assert.equal(offensiveDrops, 0, `${bossDef.name} (${shipKey}): ningun jefe debe soltar poderes ofensivos`);
  assert.ok(totalDrops <= 1, `${bossDef.name} (${shipKey}): drops=${totalDrops} excede 1 (nunca 3)`);
  if (lowShield && state.maxShield > 0) {
    assert.equal(totalDrops, 1, `${bossDef.name} (${shipKey}): con escudo bajo debe soltar 1 capsula shield`);
    assert.equal(state.powerups[0].type, 'shield', `${bossDef.name} (${shipKey}): la capsula controlada debe ser shield`);
  } else {
    assert.equal(totalDrops, 0, `${bossDef.name} (${shipKey}): con escudo lleno debe soltar 0 capsulas`);
  }

  return {
    boss: bossDef.name,
    phases: bossDef.phases,
    ship: shipKey,
    totalDrops,
  };
}

function runCommonDropsCheck() {
  const ctx = createHarness();
  const { NK } = ctx;
  const state = NK.state;
  state.W = 1280;
  state.H = 720;
  state.mode = 'playing';
  state.runMode = 'campana';
  state.diff = NK.DIFFICULTIES.contencion;
  state.ship = NK.SHIPS.vega;
  NK.entities.startPlayer();
  state.bossActive = false;
  state.boss = null;
  state.powerups = [];
  state.nodeIndex = 0;
  state.nodePowerupDrops = 0;
  state.nodePowerupDropNode = 0;
  state.lastPowerupDropAt = -Infinity;
  state.lastPowerupDropWave = -1;

  // Forzar RNG favorable (siempre < chance) para aislar cooldown, oleada y tope por nodo.
  const origRandom = NK.rng.random;
  NK.rng.random = () => 0;
  try {
    state.elapsed = 10;
    NK.entities.maybeDropPowerup({ type: 'tank', elite: false, x: 400, y: 200, waveId: 1 });
    assert.equal(state.powerups.length, 1, 'primer drop del nodo debe permitirse');

    // Misma oleada, incluso tras cooldown: bloqueado (anti-cadena).
    state.elapsed = 30;
    NK.entities.maybeDropPowerup({ type: 'tank', elite: false, x: 420, y: 200, waveId: 1 });
    assert.equal(state.powerups.length, 1, 'no debe encadenar drop en la misma oleada');

    // Oleada distinta, pero antes de 16 s (normal) y 14 s (elite): bloqueado.
    state.elapsed = 23;
    NK.entities.maybeDropPowerup({ type: 'tank', elite: false, x: 420, y: 200, waveId: 2 });
    NK.entities.maybeDropPowerup({ type: 'tank', elite: true, x: 420, y: 200, waveId: 2 });
    assert.equal(state.powerups.length, 1, 'debe respetar cooldown global (14s elite / 16s normal)');

    // Tras 16 s en oleada distinta: segundo drop permitido.
    state.elapsed = 26.1;
    NK.entities.maybeDropPowerup({ type: 'tank', elite: false, x: 420, y: 200, waveId: 2 });
    assert.equal(state.powerups.length, 2, 'segundo drop tras cooldown en otra oleada debe permitirse');

    // Tercer drop en el mismo nodo: bloqueado por tope de 2 por nodo.
    state.elapsed = 60;
    NK.entities.maybeDropPowerup({ type: 'tank', elite: true, x: 420, y: 200, waveId: 3 });
    assert.equal(state.powerups.length, 2, 'tope maximo de 2 drops por nodo antes del jefe');

    // Al avanzar al siguiente nodo, el tope por nodo se reinicia (respetando cooldown).
    state.nodeIndex = 1;
    state.elapsed = 77;
    NK.entities.maybeDropPowerup({ type: 'tank', elite: false, x: 420, y: 200, waveId: 4 });
    assert.equal(state.powerups.length, 3, 'al cambiar de nodo se reinicia el tope de drops');
  } finally {
    NK.rng.random = origRandom;
  }
}

function runDpsSoftCapCheck() {
  const ctx = createHarness();
  const { NK } = ctx;
  const state = NK.state;
  state.W = 1280;
  state.H = 720;
  state.mode = 'playing';
  state.runMode = 'campana';
  state.diff = NK.DIFFICULTIES.contencion;
  state.ship = NK.SHIPS.vega;
  NK.entities.startPlayer();

  for (const id of [1, 2, 3, 4]) {
    const def = NK.BOSSES.find((b) => b.id === id);
    state.nodeIndex = id - 1;
    NK.bosses.spawn(def);
    const boss = state.boss;
    boss.entering = false;
    const cap = boss.maxHp / (id === 1 ? 35 : 42);
    const before = boss.hp;
    // Rafaga de 2x cap en el mismo segundo: exceso amortiguado al 35% -> ~1.35x cap.
    NK.bosses.damage(cap * 2, { weakHit: false });
    const dealt = before - boss.hp;
    assert.ok(Math.abs(dealt - cap * 1.35) < 1, `${def.name}: amortiguacion DPS esperada ~${(cap * 1.35).toFixed(1)}, real=${dealt.toFixed(1)}`);
    // Al pasar 1 s la ventana se reinicia.
    NK.bosses.update(0.5);
    NK.bosses.update(0.55);
    assert.equal(boss.dpsWindowDamage, 0, `${def.name}: ventana de DPS debe reiniciarse tras 1 s`);
  }
}

let tested = 0;
runCommonDropsCheck();
tested += 1;
console.log('PASS: drops comunes respetan cooldown (14s/16s), anti-cadena por oleada y tope <= 2 por nodo');

runDpsSoftCapCheck();
tested += 1;
console.log('PASS: Nodos 01-04 amortiguan picos de DPS (> maxHp/35 en VIGIA, > maxHp/42 en 02-04 al 35%)');

for (const bossDef of NK_LIST_BOSSES()) {
  const r1 = runBossEconomyCheck(bossDef, 'vega', false);
  const r2 = runBossEconomyCheck(bossDef, 'vega', true);
  tested += 2;
  console.log(`PASS: ${bossDef.name} (fases=${bossDef.phases}) -> escudoLleno=${r1.totalDrops}, escudoBajo=${r2.totalDrops}`);
}

// Verificar las 6 naves contra COLMENA
const colmena = NK_LIST_BOSSES().find((b) => b.id === 2);
for (const shipKey of ['vega', 'titan', 'specter', 'aurora', 'quasar', 'nova']) {
  const r = runBossEconomyCheck(colmena, shipKey, true);
  tested += 1;
  assert.ok(r.totalDrops <= 1);
}
console.log('PASS: 6 naves contra COLMENA respetan 0 poderes ofensivos y <= 1 capsula controlada');
console.log(`\nRESULTADO qa-boss-economy: ${tested} verificaciones superadas.`);

function NK_LIST_BOSSES() {
  const ctx = createHarness();
  return [ctx.NK.SEED_BOSS, ...ctx.NK.BOSSES];
}
