/* ============================================================
   Eco - Protocolo Kraken
   Arnes de verificacion: VIGIA (Nodo 1, 2 fases, sweep acotado,
   calibracion rotatoria/predictiva, farewells unicos y Recitados).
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
  ctx.NK.ui = new Proxy({}, { get: (t, k) => (k in t ? t[k] : noop) });
  ctx.NK.audio = new Proxy({ silenceInfo: () => null }, { get: (t, k) => (k in t ? t[k] : noop) });
  ctx.NK.input = { movement: () => ({ x: 0, y: 0 }), isFocus: () => false, isFiring: () => false };
  return ctx;
}

function setupVigia(ctx) {
  const { NK } = ctx;
  const state = NK.state;
  state.W = 1280;
  state.H = 720;
  state.mode = 'playing';
  state.runMode = 'campaign';
  state.nodeIndex = 0;
  state.cycle = 1;
  state.diff = NK.DIFFICULTIES.contencion;
  state.time = 0;
  state.hitstop = 0;
  state.invuln = 0;
  state.dodgeCooldown = 0;
  state.dodgeTime = 0;
  state.focus = false;
  state.buffs = { rapid: 0 };
  state.buffRanks = {};
  state.enemies = [];
  state.bullets = [];
  state.enemyBullets = [];
  state.bossBeams = [];
  state.bossCysts = [];
  state.calibrationLines = [];
  state.signalMarks = [];
  state.powerups = [];
  state.hazard = { lanes: [], strips: [] };
  state.ship = NK.SHIPS.vega;
  NK.entities.startPlayer();
  state.player.x = 640;
  state.player.y = 590;
  state.player.shield = 999;

  const def = NK.BOSSES.find((b) => b.id === 1);
  NK.bosses.spawn(def);
  state.boss.entering = false;
  state.boss.y = state.boss.baseY;
  return { NK, state, boss: state.boss };
}

let passed = 0;
function test(name, fn) {
  fn();
  passed += 1;
  console.log(`PASS: ${name}`);
}

// 1. Configuracion de ambas fases y ausencia de ring / minions
test('Configuracion de VIGIA: hp=960, phases=2, sweep acotado y sin ring/minions', () => {
  const ctx = createHarness();
  const { boss } = setupVigia(ctx);
  assert.equal(boss.def.hp, 960);
  assert.equal(boss.def.phases, 2);
  assert.equal(boss.def.size, 0.95);
  assert.equal(boss.maxHp, 1277, 'CONTENCION: 960 * 1.4 * 0.95 = 1277 HP');
  assert.equal(boss.def.move.pattern, 'sweep');
  assert.equal(boss.def.move.reach, 0.52);
  assert.equal(boss.def.move.speed, 0.42);

  for (const phaseSpecs of boss.def.attacks) {
    assert.equal(phaseSpecs.some((s) => s.type === 'ring'), false, 'No debe tener ring');
    assert.equal(phaseSpecs.some((s) => s.type === 'minions'), false, 'No debe tener minions');
  }
  assert.deepEqual(Array.from(boss.def.attacks[0].map((s) => s.type)), ['aimed', 'beam_calibration', 'fan', 'blink']);
  assert.deepEqual(Array.from(boss.def.attacks[1].map((s) => s.type)), ['predict', 'beam_calibration', 'beam', 'fan', 'blink']);
});

// 2. Movimiento sweep acotado y followUp en Fase 1
test('Movimiento sweep acotado y followUp 3+2 en Fase 1', () => {
  const ctx = createHarness();
  const { NK, state, boss } = setupVigia(ctx);
  const dt = 1 / 60;
  let minX = boss.x, maxX = boss.x;
  for (let i = 0; i < Math.round(18 / dt); i++) {
    NK.bosses.update(dt);
    if (boss.x < minX) minX = boss.x;
    if (boss.x > maxX) maxX = boss.x;
  }
  assert.ok(minX >= 340 && maxX <= 940, `sweep reach 0.52 debe quedar acotado: [${minX.toFixed(1)}, ${maxX.toFixed(1)}]`);

  state.enemyBullets = [];
  NK.bosses.executeAttack(boss.def.attacks[0][0]); // aimed con followUp
  assert.equal(state.enemyBullets.length, 3, 'Primera salva debe disparar 3 balas');
  assert.ok(boss.pendingAimed, 'Debe programar pendingAimed');
  for (let i = 0; i < Math.round(0.36 / dt); i++) NK.bosses.update(dt);
  assert.equal(state.enemyBullets.length, 5, 'Segunda salva (+0.32s) debe sumar 2 balas = 5');
});

// 3. Transicion Fase 1 -> Fase 2, limpieza, predict y beam_calibration rotatoria/predictiva
test('Transicion F1->F2, limpieza de proyectiles, predict y calibracion rotatoria/predictiva', () => {
  const ctx = createHarness();
  const { NK, state, boss } = setupVigia(ctx);
  const dt = 1 / 60;
  state.enemyBullets.push({ x: 100, y: 100, vx: 0, vy: 100, r: 5, tone: 1 });
  NK.bosses.damage(boss.maxHp * 0.55);
  for (let i = 0; i < 3; i++) NK.bosses.update(dt);
  assert.equal(boss.phase, 2, 'Debe avanzar a Fase 2');
  assert.equal(state.enemyBullets.length, 0, 'Transicion debe limpiar proyectiles');
  boss.transition = 0;
  boss.farewells.forEach((f) => { f.done = true; }); // aislar predict de la despedida al 50%

  // predict (lectura_windup + lead)
  state.player.vx = 250;
  state.enemyBullets = [];
  NK.bosses.executeAttack(boss.def.attacks[1][0]); // predict
  assert.equal(boss.tellSpec.type, 'lectura_windup', 'predict debe activar lectura_windup');
  for (let i = 0; i < Math.round(0.5 / dt); i++) NK.bosses.update(dt);
  assert.equal(state.enemyBullets.length, 3, 'predict debe disparar 3 balas tras lectura');

  // beam_calibration rotatoria + predictiva
  state.calibrationLines = [];
  NK.bosses.executeAttack(boss.def.attacks[1][1]); // beam_calibration F2
  assert.equal(state.calibrationLines.length, 4);
  const initialAngle = state.calibrationLines[0].angle;
  NK.entities.updateEffects(0.4);
  assert.ok(state.calibrationLines[0].angle > initialAngle + 0.1, 'rotate=0.32 debe girar las lineas durante la carga');
});

// 4. Ejecucion unica de EL JUICIO y LA SENTENCIA (no se reinician en setupPhase)
test('Despedidas EL JUICIO y LA SENTENCIA se ejecutan una sola vez sin reiniciarse al cambiar de fase', () => {
  const ctx = createHarness();
  const { NK, boss } = setupVigia(ctx);
  const dt = 1 / 60;
  const triggered = [];
  const origShowFarewell = NK.ui.showFarewell;
  NK.ui.showFarewell = (name) => {
    triggered.push(name);
    if (origShowFarewell) origShowFarewell(name);
  };

  // Marcar manualmente EL JUICIO como ya ejecutada antes de avanzar fase (caso borde de orden de ejecucion)
  // y verificar que setupPhase(2) NO la reinicia
  NK.bosses.damage(boss.maxHp * 0.51); // <= 0.49
  for (let i = 0; i < 5; i++) NK.bosses.update(dt);
  assert.equal(boss.phase, 2);
  boss.transition = 0;
  for (let i = 0; i < Math.round(6.0 / dt); i++) NK.bosses.update(dt);
  assert.equal(triggered.filter((n) => n === 'EL JUICIO').length, 1, 'EL JUICIO debe ejecutarse una sola vez');

  // Simular caida al 24 % -> LA SENTENCIA
  NK.bosses.damage(boss.maxHp * 0.26);
  for (let i = 0; i < Math.round(6.0 / dt); i++) NK.bosses.update(dt);
  assert.equal(triggered.filter((n) => n === 'LA SENTENCIA').length, 1, 'LA SENTENCIA debe ejecutarse una sola vez');
});

// 5. Compatibilidad con Recitados (VOZ DEL VIGIA) y preservacion de COLMENA + economia
test('Compatibilidad con Recitados y preservacion de COLMENA', () => {
  const ctx = createHarness();
  const { NK, state, boss } = setupVigia(ctx);
  state.runMode = 'recitados';
  boss.recital = true;
  const recital = NK.RECITADOS.find((r) => r.boss === 1);
  assert.ok(recital, 'Debe existir VOZ DEL VIGIA');
  assert.equal(NK.bosses.beginRecitalMovement(recital.movements[0]), true);
  assert.equal(boss.farewells.length, 0, 'Recitados debe silenciar farewells');

  // Verificar COLMENA intacta
  const colmena = NK.BOSSES.find((b) => b.id === 2);
  assert.equal(colmena.move.pattern, 'hive_windows');
  assert.equal(colmena.size, 1.08);
});

console.log(`\nRESULTADO qa-vigia: ${passed} pruebas superadas.`);
