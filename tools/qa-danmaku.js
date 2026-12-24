/* ============================================================
   qa-danmaku.js - danmaku-core.js y coreografias de VIGIA y GEMINIS.
   Verifica primitivas puras, telegrafia, paleta ABISMO, integracion
   exclusiva en 01-vigia y 06-geminis y actualizacion ligera de proyectiles.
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
  for (const file of ['js/rng.js', 'js/config.js', 'js/core.js', 'js/danmaku-core.js', 'js/entities.js', 'js/bosses.js', 'js/director.js']) {
    vm.runInContext(fs.readFileSync(path.join(ROOT, file), 'utf8'), ctx, { filename: file });
  }
  ctx.NK.ui = new Proxy({}, { get: (t, k) => (k in t ? t[k] : noop) });
  ctx.NK.audio = new Proxy({ silenceInfo: () => null }, { get: (t, k) => (k in t ? t[k] : noop) });
  ctx.NK.input = { movement: () => ({ x: 0, y: 0 }), isFocus: () => false, isFiring: () => false };
  return ctx;
}

function setupBoss(ctx, bossId, diffKey) {
  const { NK } = ctx;
  const state = NK.state;
  state.W = 1280;
  state.H = 720;
  state.mode = 'playing';
  state.runMode = 'campaign';
  state.nodeIndex = Math.max(0, bossId - 1);
  state.cycle = 1;
  state.diff = NK.DIFFICULTIES[diffKey || 'contencion'];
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
  const def = NK.BOSSES.find((b) => b.id === bossId);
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

test('primitivas puras: fan, ring, spiral, curtain y aimedBurst', () => {
  const { NK } = createHarness();
  const DM = NK.DanmakuCore;
  assert.ok(DM && DM.VERSION, 'DanmakuCore expuesto');
  const origin = { x: 100, y: 200 };

  const f = DM.fan({ count: 5, spread: 1, speed: 200, speedStep: 10, aim: true }, origin, 0);
  assert.equal(f.length, 5);
  assert.ok(Math.abs(f[2].angle) < 1e-9, 'fan centrado en el objetivo');
  assert.equal(f[0].speed, 180);
  assert.equal(f[4].speed, 220, 'velocidad escalonada');

  const r = DM.ring({ count: 16, speed: 150, radius: 40, rotation: 0.2, gapAngle: 0, gapWidth: 0.8 }, origin);
  assert.ok(r.length < 16 && r.length > 10, 'ring recorta el hueco seguro');
  for (const s of r) {
    const d = Math.abs(DM.wrapAngle(s.angle - 0));
    assert.ok(d >= 0.4 - 1e-9, 'ningun proyectil dentro del hueco');
    assert.ok(Math.abs(Math.hypot(s.x - origin.x, s.y - origin.y) - 40) < 1e-6, 'radio de nacimiento');
  }
  const r2 = DM.ring({ count: 6, speed: 150, rotation: 0.5 }, origin);
  assert.ok(Math.abs(DM.wrapAngle(r2[0].angle - 0.5)) < 1e-9, 'rotacion progresiva');

  const sp = DM.spiral({ arms: 3, angle: 0.3, speed: 180, speedScale: 0.9, accel: -12 }, origin);
  assert.equal(sp.length, 3);
  assert.ok(Math.abs(DM.wrapAngle(sp[1].angle - sp[0].angle - Math.PI * 2 / 3)) < 1e-9);
  assert.equal(sp[0].accel, -12);

  const cu = DM.curtain({ count: 7, width: 420, y: 20, speed: 160, waveAmp: 22, waveFreq: 3 }, origin);
  assert.equal(cu.length, 7);
  assert.equal(cu[0].waveAmp, 22);
  assert.ok(cu[0].x < cu[6].x, 'cortina repartida en anchura');

  const ab = DM.aimedBurst({ count: 8, spread: 0.3, maxSpread: 0.4, speed: 220 }, origin, 1.0);
  assert.equal(ab.length, 8);
  const totalSpread = Math.abs(DM.wrapAngle(ab[7].angle - ab[0].angle));
  assert.ok(totalSpread <= 0.4 + 1e-9, 'dispersion acotada para no encajonar');
});

test('telegrafia reutilizable y microJuice compatibles', () => {
  const { NK } = createHarness();
  const DM = NK.DanmakuCore;
  const pool = DM.createTelegraphPool(2);
  const a = pool.emit({ kind: 'line', x: 1, y: 2, targetX: 100, targetY: 50, duration: 0.2 });
  const b = pool.emit({ kind: 'ring', x: 5, y: 6, radius: 30, duration: 0.4 });
  assert.ok(a.active && b.active);
  const c = pool.emit({ kind: 'pulse', x: 9, y: 9, duration: 0.1 });
  assert.ok(c === a || c === b, 'reutiliza slots sin crear objetos');
  pool.update(0.25);
  assert.equal(pool.slots.filter((s) => s.active).length, 1);
  pool.update(0.25);
  assert.equal(pool.slots.filter((s) => s.active).length, 0);
  const fakeState = { hitstop: 0, shake: 0 };
  DM.microJuice(fakeState, 2, { hitstop: 0.02 });
  assert.ok(fakeState.hitstop > 0 && fakeState.shake > 0);
  assert.ok(fakeState.hitstop <= 0.025, 'hit-stop acotado para no romper el loop');
});

test('paleta canon y variante ABISMO con nucleo legible', () => {
  const { NK } = createHarness();
  const DM = NK.DanmakuCore;
  assert.equal(DM.PALETTE.bg, '#080d1a');
  assert.equal(DM.PALETTE.safe, '#78d8c2');
  assert.equal(DM.PALETTE.danger, '#a84e58');
  assert.equal(DM.PALETTE.accent, '#d19a62');
  assert.equal(DM.PALETTE.core, '#e8e2d2');
  const normal = DM.tint(false);
  const abyss = DM.tint(true);
  assert.notEqual(abyss.danger, normal.danger);
  assert.notEqual(abyss.accent, normal.accent);
  assert.equal(abyss.core, '#f5efe1');
});

test('integracion solo en 01-vigia: fase 1 telegrafia y dispara ring/fan', () => {
  const ctx = createHarness();
  const { NK, state, boss } = setupBoss(ctx, 1, 'contencion');
  assert.ok(boss.danmaku, 'VIGIA tiene coreografia danmaku');
  const dt = 1 / 60;
  let sawTelegraph = false;
  let sawRing = false;
  let sawFan = false;
  for (let i = 0; i < Math.round(6 / dt); i++) {
    NK.bosses.update(dt);
    if (boss.danmaku.telegraphs.slots.some((s) => s.active)) sawTelegraph = true;
    if (boss.danmaku.step === 1) sawRing = true;
    if (boss.danmaku.step === 0) sawFan = true;
  }
  assert.ok(sawTelegraph, 'telegrafia visible antes de atacar');
  assert.ok(sawRing && sawFan, 'alterna ring y fan');
  const dmBullets = state.enemyBullets.filter((b) => b.dm === 1);
  assert.ok(dmBullets.length > 0, 'proyectiles danmaku emitidos');
  for (const b of dmBullets) {
    assert.ok(b.r <= 4.5, 'hitbox conservadora');
    assert.ok(b.color && b.core, 'color de peligro y nucleo legible');
    assert.ok(Number.isFinite(b.x) && Number.isFinite(b.vx), 'proyectil valido');
  }
});

test('fase 2 de VIGIA: espiral + rafaga dirigida sin excepciones', () => {
  const ctx = createHarness();
  const { NK, state, boss } = setupBoss(ctx, 1, 'contencion');
  const dt = 1 / 60;
  NK.bosses.damage(boss.maxHp * 0.55);
  for (let i = 0; i < 4; i++) NK.bosses.update(dt);
  assert.equal(boss.phase, 2);
  boss.transition = 0;
  boss.farewells.forEach((f) => { f.done = true; });
  boss.farewell = null;
  state.enemyBullets = [];
  let sawSpiral = false;
  let sawAimed = false;
  for (let i = 0; i < Math.round(8 / dt); i++) {
    NK.bosses.update(dt);
    if (boss.danmaku.spiralOn) sawSpiral = true;
    if (boss.danmaku.aimedLeft > 0 || (boss.danmaku.step === 0 && boss.danmaku.cool > 1)) sawAimed = true;
  }
  assert.ok(sawSpiral, 'espiral activa en fase 2');
  assert.ok(sawAimed, 'rafaga dirigida en fase 2');
  assert.ok(state.enemyBullets.some((b) => b.dm === 1), 'proyectiles de fase 2');
});

test('ABISMO: tint carmesi/obsidiana y cadencia mas agresiva', () => {
  const ctx = createHarness();
  const { NK, state, boss } = setupBoss(ctx, 1, 'maximo');
  assert.equal(boss.danmaku.abyss, true);
  const dt = 1 / 60;
  for (let i = 0; i < Math.round(4 / dt); i++) NK.bosses.update(dt);
  const dmBullets = state.enemyBullets.filter((b) => b.dm === 1);
  assert.ok(dmBullets.length > 0);
  const abyss = NK.DanmakuCore.tint(true);
  assert.ok(dmBullets.every((b) => b.color === abyss.danger || b.color === abyss.accent), 'acentos ABISMO');
  assert.ok(dmBullets.every((b) => b.core === abyss.core), 'nucleo claro en ABISMO');
});

test('COLMENA recibe celdas core; entities soporta wave/accel y VIGIA sigue aislado', () => {
  const ctx = createHarness();
  const { NK, state } = setupBoss(ctx, 2, 'contencion');
  assert.ok(state.boss.danmaku, 'COLMENA usa coreografia dedicada');
  assert.ok(state.boss.def.attacks[0].filter((s) => s.type === 'ring').every((s) => s.noGap !== true), 'Fase 1 no declara noGap');
  const dt = 1 / 60;
  for (let i = 0; i < Math.round(2.6 / dt); i++) NK.bosses.update(dt);
  assert.ok(state.enemyBullets.some((b) => b.dm === 1), 'ring de Fase 1 emitido por danmaku-core');
  NK.bosses.executeAttack(state.boss.def.attacks[0].find((s) => s.type === 'cysts'));
  assert.ok(state.boss.danmaku.telegraphs.slots.some((slot) => slot.active && slot.kind === 'ring'), 'quistes tienen aviso ring');
  NK.bosses.executeAttack(state.boss.def.attacks[0].find((s) => s.type === 'signal'));
  assert.ok(state.boss.danmaku.telegraphs.slots.some((slot) => slot.active && slot.kind === 'pulse'), 'señal tiene aviso pulse');
  const abyssCtx = createHarness();
  const { NK: abyssNK, state: abyssState } = setupBoss(abyssCtx, 2, 'maximo');
  assert.equal(abyssState.boss.danmaku.abyss, true);
  for (let i = 0; i < Math.round(2.6 / dt); i++) abyssNK.bosses.update(dt);
  const abyssBullets = abyssState.enemyBullets.filter((b) => b.dm === 1);
  assert.ok(abyssBullets.length > 0 && abyssBullets.every((b) => b.color === abyssNK.DanmakuCore.tint(true).accent && b.core === '#e8e2d2'), 'ABISMO carmesí/obsidiana con núcleo exacto');
  const vigiaCtx = createHarness();
  const { boss: vigia } = setupBoss(vigiaCtx, 1, 'contencion');
  assert.ok(vigia.danmaku, 'VIGIA conserva su coreografía');
  state.enemyBullets = [{
    x: 100, y: 100, vx: 0, vy: 100, r: 4, tone: 1,
    waveAmp: 20, waveFreq: 3, wavePhase: 0, waveT: 0, waveDisp: 0, accel: -10,
  }];
  const before = state.enemyBullets[0].vy;
  NK.entities.updateEnemyBullets(1 / 60);
  const b = state.enemyBullets[0];
  assert.ok(b && Number.isFinite(b.x) && Number.isFinite(b.y));
  assert.ok(b.vy < before, 'aceleracion negativa suave aplicada');
  assert.ok(Math.abs(b.x - 100) > 0.01, 'desplazamiento lateral sinusoidal');
});

test('GEMINIS fase 1: telegrafia line/pulse, fan alternado con tilt opuesto y ring con 2 huecos', () => {
  const ctx = createHarness();
  const { NK, state, boss } = setupBoss(ctx, 6, 'contencion');
  const DM = NK.DanmakuCore;
  assert.equal(boss.def.shape, 'twin');
  assert.ok(boss.danmaku, 'GEMINIS tiene coreografia danmaku');
  const dm = boss.danmaku;
  const dt = 1 / 60;

  let sawLine = false;
  let sawPulse = false;
  let sawFan = false;
  let sawRing = false;
  let sawStagger = false;
  let firstFan = null;
  let secondFan = null;
  let firstRing = null;
  let waitingFollow = false;

  for (let i = 0; i < Math.round(7 / dt); i++) {
    if (dm.action === 1) sawFan = true;
    if (dm.action === 2) sawRing = true;
    const followArmed = dm.followTimer > 0;
    if (followArmed) sawStagger = true;
    const before = state.enemyBullets.length;
    const actionBefore = dm.action;
    const sideBefore = dm.firstSide;
    const aimBefore = dm.fireAim;
    const willFireFirst = dm.warn > 0 && dm.warn <= dt;
    const willFireFollow = dm.followTimer > 0 && dm.followTimer <= dt;
    NK.bosses.update(dt);
    if (dm.telegraphs.slots.some((s) => s.active && s.kind === 'line')) sawLine = true;
    if (dm.telegraphs.slots.some((s) => s.active && s.kind === 'pulse')) sawPulse = true;
    const fresh = state.enemyBullets.slice(before).filter((b) => b.dm === 1);
    if (willFireFirst && actionBefore === 1 && fresh.length && !firstFan) {
      firstFan = { side: sideBefore, aim: aimBefore, bullets: fresh.slice() };
    }
    if (willFireFollow && actionBefore === 1 && fresh.length && !secondFan) {
      secondFan = { side: -sideBefore, bullets: fresh.slice() };
    }
    if (willFireFirst && actionBefore === 2 && fresh.length && !firstRing) {
      firstRing = { side: sideBefore, aim: aimBefore, bullets: fresh.slice() };
    }
    if (waitingFollow && dm.followTimer <= 0) waitingFollow = false;
    if (followArmed) waitingFollow = true;
  }

  assert.ok(sawLine && sawPulse, 'telegrafia line/pulse visible');
  assert.ok(sawFan && sawRing, 'alterna fan y ring en fase 1');
  assert.ok(sawStagger, 'los gemelos disparan con desfase A -> B');
  assert.ok(firstFan && firstFan.bullets.length >= 5, 'fan del primer gemelo emitido');
  assert.ok(secondFan && secondFan.bullets.length >= 5, 'fan del segundo gemelo emitido');
  const tiltOf = (fan, side, aim) => {
    let sum = 0;
    for (const b of fan.bullets) {
      sum += DM.wrapAngle(Math.atan2(b.vy, b.vx) - aim);
    }
    const tilt = sum / fan.bullets.length;
    assert.equal(Math.sign(tilt), Math.sign(side), 'tilt del lado ' + side);
    return Math.abs(tilt);
  };
  const tiltA = tiltOf(firstFan, firstFan.side, firstFan.aim);
  const tiltB = tiltOf(secondFan, secondFan.side, firstFan.aim);
  assert.ok(tiltA > 0.15 && tiltB > 0.15, 'tilt opuesto abre corredores diagonales');

  assert.ok(firstRing && firstRing.bullets.length >= 6, 'ring emitido');
  assert.ok(firstRing.bullets.length <= 8, 'ring recorta 2 huecos seguros');
  const ringGaps = [firstRing.aim - 0.86 + firstRing.side * 0.14, firstRing.aim + 0.86 + firstRing.side * 0.14];
  for (const b of firstRing.bullets) {
    const a = Math.atan2(b.vy, b.vx);
    for (const gap of ringGaps) {
      assert.ok(Math.abs(DM.wrapAngle(a - gap)) >= 0.36 - 1e-6, 'proyectil fuera de hueco seguro');
    }
  }
  const dmBullets = state.enemyBullets.filter((b) => b.dm === 1);
  assert.ok(dmBullets.length > 0);
  assert.ok(new Set(dmBullets.map((b) => b.color)).size === 2, 'dos polos con acentos diferenciados');
  for (const b of dmBullets) {
    assert.ok(b.r <= 4.5);
    assert.ok(b.core === DM.tint(false).core, 'nucleo claro');
  }
});

test('GEMINIS fase 2: espiral doble contrarrotante y aimedBurst alternado con respiro', () => {
  const ctx = createHarness();
  const { NK, state, boss } = setupBoss(ctx, 6, 'contencion');
  const dt = 1 / 60;
  NK.bosses.damage(boss.maxHp * 0.55);
  for (let i = 0; i < 6; i++) NK.bosses.update(dt);
  assert.equal(boss.phase, 2, 'GEMINIS entra en fase 2');
  boss.transition = 0;
  boss.farewells.forEach((f) => { f.done = true; });
  boss.farewell = null;
  state.enemyBullets = [];
  const dm = boss.danmaku;
  let sawSpiral = false;
  let sawAimed = false;
  let maxWaves = 0;
  let sawBreath = false;
  let leftTurn = 0;
  let rightTurn = 0;
  let prevL = null;
  let prevR = null;
  for (let i = 0; i < Math.round(8 / dt); i++) {
    const before = state.enemyBullets.length;
    NK.bosses.update(dt);
    if (dm.spiralOn) {
      sawSpiral = true;
      if (prevL != null) {
        leftTurn += DMwrap(NK, dm.spiralAngleL - prevL);
        rightTurn += DMwrap(NK, dm.spiralAngleR - prevR);
      }
      prevL = dm.spiralAngleL;
      prevR = dm.spiralAngleR;
    } else {
      prevL = null;
      prevR = null;
    }
    if (dm.aimedLeft > 0 || dm.aimedWarn > 0) sawAimed = true;
    if (dm.aimedGap > 0) sawBreath = true;
    if (dm.aimedWave > maxWaves) maxWaves = dm.aimedWave;
    const fresh = state.enemyBullets.slice(before).filter((b) => b.dm === 1);
    for (const b of fresh) {
      assert.ok(Number.isFinite(b.x) && Number.isFinite(b.vx) && Number.isFinite(b.vy));
      assert.ok(b.r <= 4.5);
    }
  }
  assert.ok(sawSpiral, 'espiral dual activa en fase 2');
  assert.ok(leftTurn > 0.5 && rightTurn < -0.5, 'un lado gira horario y el otro antihorario');
  assert.ok(sawAimed, 'aimedBurst alternado activo');
  assert.ok(maxWaves >= 2, 'varias oleadas dirigidas');
  assert.ok(sawBreath, 'respiro entre oleadas');
  assert.ok(state.enemyBullets.some((b) => b.dm === 1), 'proyectiles de fase 2');
});

test('GEMINIS ABISMO: asimetria, huecos mas estrechos, giro mayor y tint carmesi/obsidiana', () => {
  const normalCtx = createHarness();
  const normalSetup = setupBoss(normalCtx, 6, 'contencion');
  const abyssCtx = createHarness();
  const { NK, state, boss } = setupBoss(abyssCtx, 6, 'maximo');
  const DM = NK.DanmakuCore;
  const abyssTint = DM.tint(true);
  const dt = 1 / 60;
  assert.equal(boss.danmaku.abyss, true);

  for (let i = 0; i < 60; i++) {
    NK.bosses.update(dt);
    normalSetup.NK.bosses.update(dt);
  }
  assert.ok(boss.danmaku.ringRotation > normalSetup.boss.danmaku.ringRotation, 'mayor giro angular en ABISMO');

  const dm = boss.danmaku;
  state.enemyBullets = [];
  const staggerValues = new Set();
  let sawRing = false;
  for (let i = 0; i < Math.round(7 / dt); i++) {
    const before = state.enemyBullets.length;
    const actionBefore = dm.action;
    const sideBefore = dm.firstSide;
    const aimBefore = dm.fireAim;
    const warnBefore = dm.warn;
    NK.bosses.update(dt);
    if (dm.followTimer > 0) staggerValues.add(Math.round(dm.followTimer * 1000));
    if (warnBefore > 0 && warnBefore <= dt && actionBefore === 2) {
      const fresh = state.enemyBullets.slice(before).filter((b) => b.dm === 1);
      if (fresh.length) {
        sawRing = true;
        assert.ok(fresh.length <= 10 && fresh.length >= 6, 'ring ABISMO conserva 2 huecos');
        const gaps = [aimBefore - 0.78 + (sideBefore < 0 ? -0.07 : 0.12), aimBefore + 0.78 + (sideBefore < 0 ? -0.07 : 0.12)];
        for (const b of fresh) {
          const a = Math.atan2(b.vy, b.vx);
          for (const gap of gaps) {
            assert.ok(Math.abs(DM.wrapAngle(a - gap)) >= 0.27 - 1e-6, 'hueco mas estrecho respetado');
          }
        }
      }
    }
  }
  assert.ok(sawRing, 'ring ABISMO emitido');
  assert.ok(staggerValues.size >= 2, 'desfase asimetrico entre disparos ABISMO');
  const dmBullets = state.enemyBullets.filter((b) => b.dm === 1);
  assert.ok(dmBullets.length > 0);
  assert.ok(dmBullets.every((b) => b.color === abyssTint.danger || b.color === abyssTint.accent), 'acentos ABISMO');
  assert.ok(dmBullets.every((b) => b.core === abyssTint.core), 'nucleo claro en ABISMO');
});

test('GEMINIS conserva dano, HP y transicion de fase; otros jefes quedan fuera', () => {
  const ctx = createHarness();
  const { NK, boss } = setupBoss(ctx, 6, 'contencion');
  const hpBefore = boss.hp;
  assert.equal(NK.bosses.damage(120), true, 'dano aplicado');
  assert.ok(boss.hp < hpBefore, 'HP desciende');
  const hpMid = boss.hp;
  NK.bosses.damage(boss.maxHp * 0.6);
  for (let i = 0; i < 4; i++) NK.bosses.update(1 / 60);
  assert.equal(boss.phase, 2, 'transicion de fase intacta');
  assert.ok(boss.hp < hpMid);
  const other = createHarness();
  const otherSetup = setupBoss(other, 2, 'contencion');
  assert.ok(otherSetup.boss.danmaku, 'COLMENA conserva su coreografia dedicada');
});

test('FORJA fase 1: carriles SEGURO menta, peligro coral y senuelos grises; curtain y fan en pausa', () => {
  const ctx = createHarness();
  const { NK, state, boss } = setupBoss(ctx, 7, 'contencion');
  const DM = NK.DanmakuCore;
  assert.equal(boss.def.shape, 'forge');
  assert.ok(boss.danmaku, 'FORJA tiene coreografia danmaku');
  const dm = boss.danmaku;
  const dt = 1 / 60;
  let sawSafe = false;
  let sawDanger = false;
  let sawDecoy = false;
  let decoyCountsValid = true;
  let sawCurtain = false;
  let curtainRespectsSafe = true;
  let sawFan = false;
  let fanOnlyPause = true;
  let fanWideLowDensity = false;
  let sawLaneBeam = false;
  const seenSafeLanes = new Set();
  const laneWidth = state.W / 3;

  for (let i = 0; i < Math.round(8.2 / dt); i++) {
    const curtainBefore = dm.curtainWaves;
    const fanBefore = dm.fanWaves;
    const stateBefore = dm.laneState;
    const beforeLen = state.enemyBullets.length;
    const safeLaneBefore = dm.safeLane;
    NK.bosses.update(dt);
    const active = dm.telegraphs.slots.filter((s) => s.active && s.kind === 'lane');
    if (active.some((s) => s.mode === 'safe' && s.color === '#78d8c2' && s.core === '#e8e2d2' && s.label === 'SEGURO' && s.arrows >= 1)) sawSafe = true;
    if (active.some((s) => s.mode === 'danger' && s.color === '#a84e58' && s.core === '#e8e2d2')) sawDanger = true;
    const decoys = active.filter((s) => s.mode === 'decoy');
    if (decoys.length) {
      sawDecoy = true;
      if (!decoys.every((s) => s.decoy && s.dashed && s.color !== '#78d8c2' && s.color !== '#a84e58')) decoyCountsValid = false;
    }
    if (dm.laneState !== 'idle') {
      if (dm.decoyCount < 1 || dm.decoyCount > 2) decoyCountsValid = false;
    }
    seenSafeLanes.add(safeLaneBefore);
    if (state.bossBeams.some((b) => Math.abs(b.width - (laneWidth + 2)) < 1e-6)) sawLaneBeam = true;

    const fresh = state.enemyBullets.slice(beforeLen).filter((b) => b.dm === 1);
    if (dm.curtainWaves > curtainBefore) {
      sawCurtain = true;
      const safeLeft = dm.safeLane * laneWidth;
      const safeRight = safeLeft + laneWidth;
      for (const b of fresh) {
        if (!(b.waveAmp > 0) || !(b.waveFreq > 0) || !Number.isFinite(b.wavePhase)) curtainRespectsSafe = false;
        if (b.color !== '#a84e58' || b.core !== '#e8e2d2') curtainRespectsSafe = false;
        if (b.x > safeLeft - 15 && b.x < safeRight + 15) curtainRespectsSafe = false;
      }
    }
    if (dm.fanWaves > fanBefore) {
      sawFan = true;
      if (stateBefore !== 'recover') fanOnlyPause = false;
      const fanBullets = fresh.filter((b) => b.dm === 1);
      if (fanBullets.length >= 3 && fanBullets.length <= 5 && dm.fanSpread > 1.0) {
        const angles = fanBullets.map((b) => Math.atan2(b.vy, b.vx));
        const spread = Math.max(...angles) - Math.min(...angles);
        if (spread > 0.9) fanWideLowDensity = true;
      }
    }
  }
  assert.ok(sawSafe && sawDanger && sawDecoy, 'telegrafia de carriles y senuelos visible');
  assert.ok(decoyCountsValid, '1-2 senuelos grises discontinuos, distintos de menta/coral');
  assert.ok(sawLaneBeam, 'haces de carril activos en carriles peligrosos');
  assert.ok(sawCurtain, 'curtain emitido durante el rayo');
  assert.ok(curtainRespectsSafe, 'curtain ondulante respeta el carril SEGURO y usa coral/nucleo');
  assert.ok(sawFan && fanOnlyPause, 'fan emitido solo en la pausa entre barridos');
  assert.ok(fanWideLowDensity, 'fan ancho de baja densidad fuerza movimiento lateral');
  assert.ok(seenSafeLanes.size >= 2, 'el carril seguro rota entre barridos');
  assert.ok(state.enemyBullets.filter((b) => b.dm === 1).every((b) => b.r <= 4.5));
});

test('FORJA dibuja SEGURO con flechas >, coral con nucleo y senuelo gris discontinuo', () => {
  const ctx = createHarness();
  const { NK, state, boss } = setupBoss(ctx, 7, 'contencion');
  const DM = NK.DanmakuCore;
  const dt = 1 / 60;
  let ready = false;
  for (let i = 0; i < Math.round(3 / dt) && !ready; i++) {
    NK.bosses.update(dt);
    const slots = boss.danmaku.telegraphs.slots.filter((s) => s.active && s.kind === 'lane');
    if (slots.some((s) => s.mode === 'safe') && slots.some((s) => s.mode === 'danger') && slots.some((s) => s.mode === 'decoy')) ready = true;
  }
  assert.ok(ready, 'telegrafia FORJA activa');
  const texts = [];
  const fills = [];
  const strokes = [];
  const dashCalls = [];
  const rec = {
    globalAlpha: 1, lineWidth: 1, font: '', textAlign: '', textBaseline: '', lineCap: '',
    fillStyle: '', strokeStyle: '',
    save() {}, restore() {}, beginPath() {}, moveTo() {}, lineTo() {}, arc() {},
    fill() {}, stroke() {}, fillRect() {}, strokeRect() {}, translate() {}, rotate() {},
    setLineDash(a) { dashCalls.push(a.slice()); },
    fillText(t) { texts.push(t); if (this.fillStyle) fills.push(this.fillStyle); },
  };
  DM.drawTelegraphs(rec, boss.danmaku.telegraphs);
  assert.ok(texts.includes('SEGURO'), 'rotulo SEGURO dibujado');
  assert.ok(texts.filter((t) => t === '>').length >= 3, 'flechas > dibujadas en el carril seguro');
  assert.ok(fills.includes('#78d8c2') || rec.fillStyle === '#78d8c2', 'menta segura usada');
  assert.ok(dashCalls.some((a) => a.length === 2 && a[0] === 8 && a[1] === 9), 'senuelo usa trazo discontinuo');
});

test('FORJA fase 2: rotacion rapida, ring con hueco seguro y aimedBurst acotado solo en pausas con respiro', () => {
  const ctx = createHarness();
  const { NK, state, boss } = setupBoss(ctx, 7, 'contencion');
  const DM = NK.DanmakuCore;
  const dt = 1 / 60;
  NK.bosses.damage(boss.maxHp * 0.65);
  for (let i = 0; i < 6; i++) NK.bosses.update(dt);
  assert.equal(boss.phase, 2, 'FORJA entra en fase 2');
  boss.transition = 0;
  boss.farewells.forEach((f) => { f.done = true; });
  boss.farewell = null;
  state.enemyBullets = [];
  const dm = boss.danmaku;
  assert.equal(dm.phase, 2);
  let sawRing = false;
  let ringGapValid = true;
  let sawAimed = false;
  let aimedOnlyPause = true;
  let aimedBounded = true;
  let firedInWarnOrActive = false;
  let breathSeen = false;
  let ringWavesSeen = 0;
  let aimedWavesSeen = 0;

  for (let i = 0; i < Math.round(10 / dt); i++) {
    const ringBefore = dm.ringWaves;
    const aimedBefore = dm.aimedWaves;
    const stateBefore = dm.laneState;
    const beforeLen = state.enemyBullets.length;
    NK.bosses.update(dt);
    if (dm.laneState === 'warn' || dm.laneState === 'active') {
      if (dm.aimedWarn > 0 || dm.aimedPending > 0) aimedOnlyPause = false;
    }
    const fresh = state.enemyBullets.slice(beforeLen).filter((b) => b.dm === 1);
    if (stateBefore === 'warn' || stateBefore === 'active') {
      if (fresh.some((b) => b.tone === 2)) firedInWarnOrActive = true;
    }
    if (dm.ringWaves > ringBefore) {
      sawRing = true;
      ringWavesSeen = Math.max(ringWavesSeen, dm.ringWaves);
      const gap = dm.gapAngle;
      const half = dm.gapWidth * 0.5;
      const ringBullets = fresh.filter((b) => b.dm === 1);
      if (ringBullets.length < 6) ringGapValid = false;
      for (const b of ringBullets) {
        const a = Math.atan2(b.vy, b.vx);
        if (Math.abs(DMwrap(NK, a - gap)) < half - 1e-6) ringGapValid = false;
        if (b.color !== '#a84e58' || b.core !== '#e8e2d2') ringGapValid = false;
      }
    }
    if (dm.aimedWaves > aimedBefore) {
      sawAimed = true;
      aimedWavesSeen = Math.max(aimedWavesSeen, dm.aimedWaves);
      if (stateBefore !== 'recover' || dm.laneState !== 'recover') aimedOnlyPause = false;
      if (dm.breathTimer >= 0.5) breathSeen = true;
      const maxSpread = dm.aimedMaxSpread;
      if (maxSpread > 0.34 + 1e-9 || maxSpread <= 0) aimedBounded = false;
      const shots = fresh.filter((b) => b.dm === 1);
      if (shots.length < 2) aimedBounded = false;
      if (shots.length) {
        const angles = shots.map((b) => Math.atan2(b.vy, b.vx));
        const maxA = Math.max(...angles);
        const minA = Math.min(...angles);
        if (maxA - minA > maxSpread + 1e-6) aimedBounded = false;
      }
      for (const b of shots) {
        if (b.core !== '#e8e2d2') aimedBounded = false;
      }
    }
  }
  assert.ok(sawRing, 'ring de fase 2 emitido');
  assert.ok(ringWavesSeen >= 1 && ringGapValid, 'ring con hueco alineado a la zona segura');
  assert.ok(sawAimed, 'aimedBurst emitido en pausa');
  assert.ok(aimedOnlyPause && !firedInWarnOrActive, 'aimedBurst solo ocurre en pausa, nunca durante rayos');
  assert.ok(aimedBounded, 'rafaga dirigida acotada por maxSpread y nucleo legible');
  assert.ok(breathSeen, 'ventana real de respiro tras la rafaga');
  assert.ok(dm.safeLaneChanges >= 2, 'fase 2 rota carriles mas rapido');
  assert.ok(dm.laneWarn < 1.16, 'aviso de carril de fase 2 mas corto que fase 1');
});

test('FORJA ABISMO: mas senuelos, avisos cortos, mayor cadencia y tint carmesi/obsidiana', () => {
  const normal = setupBoss(createHarness(), 7, 'contencion');
  const abyss = setupBoss(createHarness(), 7, 'maximo');
  const dt = 1 / 60;
  let normalWarn = 0;
  let abyssWarn = 0;
  let normalDecoys = 0;
  let abyssDecoys = 0;
  let normalCurtain = 0;
  let abyssCurtain = 0;
  for (let i = 0; i < Math.round(3 / dt); i++) {
    normal.NK.bosses.update(dt);
    abyss.NK.bosses.update(dt);
    if (!normalWarn && normal.boss.danmaku.laneWarn) normalWarn = normal.boss.danmaku.laneWarn;
    if (!abyssWarn && abyss.boss.danmaku.laneWarn) abyssWarn = abyss.boss.danmaku.laneWarn;
    if (!normalDecoys && normal.boss.danmaku.decoyCount) normalDecoys = normal.boss.danmaku.decoyCount;
    if (!abyssDecoys && abyss.boss.danmaku.decoyCount) abyssDecoys = abyss.boss.danmaku.decoyCount;
    if (!normalCurtain && normal.boss.danmaku.curtainInterval) normalCurtain = normal.boss.danmaku.curtainInterval;
    if (!abyssCurtain && abyss.boss.danmaku.curtainInterval) abyssCurtain = abyss.boss.danmaku.curtainInterval;
  }
  assert.equal(abyss.boss.danmaku.abyss, true);
  assert.ok(abyssWarn < normalWarn, 'aviso ABISMO mas corto');
  assert.ok(abyssDecoys > normalDecoys, 'mas senuelos grises en ABISMO');
  assert.ok(abyssCurtain < normalCurtain, 'curtain ABISMO con mayor cadencia');
  const DM = abyss.NK.DanmakuCore;
  const tint = DM.tint(true);
  const bullets = abyss.state.enemyBullets.filter((b) => b.dm === 1);
  assert.ok(bullets.length > 0);
  assert.ok(bullets.every((b) => (b.color === tint.danger || b.color === tint.accent) && b.core === tint.core), 'tint carmesi/obsidiana con nucleo claro');
  assert.notEqual(tint.danger, '#a84e58');
  // Fase 2 ABISMO: el ring tambien sube cadencia y mantiene tint.
  const n2 = setupBoss(createHarness(), 7, 'contencion');
  const a2 = setupBoss(createHarness(), 7, 'maximo');
  for (const env of [n2, a2]) {
    env.NK.bosses.damage(env.boss.maxHp * 0.65);
    for (let i = 0; i < 6; i++) env.NK.bosses.update(dt);
    env.boss.transition = 0;
    env.boss.farewells.forEach((f) => { f.done = true; });
    env.boss.farewell = null;
    env.state.enemyBullets = [];
  }
  let nRing = 0;
  let aRing = 0;
  for (let i = 0; i < Math.round(5 / dt); i++) {
    n2.NK.bosses.update(dt);
    a2.NK.bosses.update(dt);
    if (n2.boss.danmaku.ringInterval) nRing = n2.boss.danmaku.ringInterval;
    if (a2.boss.danmaku.ringInterval) aRing = a2.boss.danmaku.ringInterval;
  }
  assert.ok(aRing > 0 && aRing < nRing, 'ring ABISMO con mayor cadencia');
});

test('FORJA conserva HP, dano y transicion de fase; ABISMO no altera el resto', () => {
  const ctx = createHarness();
  const { NK, state, boss } = setupBoss(ctx, 7, 'contencion');
  const hpBefore = boss.hp;
  assert.equal(NK.bosses.damage(120), true, 'dano aplicado');
  assert.ok(boss.hp < hpBefore, 'HP desciende');
  const hpMid = boss.hp;
  NK.bosses.damage(boss.maxHp * 0.6);
  for (let i = 0; i < 4; i++) NK.bosses.update(1 / 60);
  assert.equal(boss.phase, 2, 'transicion de fase intacta');
  assert.equal(boss.danmaku.phase, 2, 'coreografia se reinicia en fase 2');
  assert.ok(boss.hp < hpMid);
  assert.ok(Array.isArray(state.enemyBullets));
});

test('ESPIRAL fase 1: espiral de 3 brazos con petalos smoothstep, ring con hueco alineado y telegraph', () => {
  const ctx = createHarness();
  const { NK, state, boss } = setupBoss(ctx, 4, 'contencion');
  const DM = NK.DanmakuCore;
  assert.equal(boss.def.shape, 'spiral');
  assert.ok(boss.danmaku, 'ESPIRAL tiene coreografia danmaku');
  const dm = boss.danmaku;
  const dt = 1 / 60;
  const tint = DM.tint(false);
  let sawSpiral = false;
  let sawRing = false;
  let sawRingTelegraph = false;
  let ringTelegraphBeforePulse = true;
  let armsValid = true;
  let ringGapValid = true;
  let ringGapAligned = true;
  let petalMin = Infinity;
  let petalMax = -Infinity;
  let ringWavesSeen = 0;
  let spiralWavesSeen = 0;
  let firstGap = null;
  let gapChanged = false;
  for (let i = 0; i < Math.round(8 / dt); i++) {
    const ringBefore = dm.ringWaves;
    const spiralBefore = dm.spiralWaves;
    const beforeLen = state.enemyBullets.length;
    const prevWarn = dm.ringWarn;
    const prevRingSlot = dm.telegraphs.slots.some((s) => s.active && s.kind === 'ring');
    NK.bosses.update(dt);
    petalMin = Math.min(petalMin, dm.petalScale);
    petalMax = Math.max(petalMax, dm.petalScale);
    if (dm.telegraphs.slots.some((s) => s.active && s.kind === 'ring')) sawRingTelegraph = true;
    const fresh = state.enemyBullets.slice(beforeLen).filter((b) => b.dm === 1);
    if (dm.spiralWaves > spiralBefore) {
      sawSpiral = true;
      spiralWavesSeen += 1;
      const spiralShots = fresh.filter((b) => b.color === tint.danger);
      if (spiralShots.length < 3 || spiralShots.length > 4) armsValid = false;
    }
    if (dm.ringWaves > ringBefore) {
      sawRing = true;
      ringWavesSeen += 1;
      if (!(prevWarn > 0 || prevRingSlot)) ringTelegraphBeforePulse = false;
      const gap = dm.ringGapAngle;
      const half = dm.ringWidth * 0.5;
      if (Math.abs(DM.wrapAngle(gap - dm.vortexAngle)) > 0.05) ringGapAligned = false;
      if (firstGap === null) firstGap = gap;
      else if (Math.abs(DM.wrapAngle(gap - firstGap)) > 0.05) gapChanged = true;
      const ringShots = fresh.filter((b) => b.color === tint.accent);
      if (ringShots.length < 8) ringGapValid = false;
      for (const b of ringShots) {
        const a = Math.atan2(b.vy, b.vx);
        if (Math.abs(DM.wrapAngle(a - gap)) < half - 1e-6) ringGapValid = false;
      }
    }
  }
  assert.ok(sawSpiral && spiralWavesSeen > 10, 'espiral emite de forma continua');
  assert.ok(armsValid, '3 brazos suaves en fase 1');
  assert.ok(petalMax - petalMin > 0.18, 'petalos smoothstep comprimen y expanden');
  assert.ok(sawRingTelegraph, 'telegraph ring visible antes del pulso');
  assert.ok(ringTelegraphBeforePulse, 'cada pulso radial tiene aviso previo');
  assert.ok(sawRing && ringWavesSeen >= 2, 'ring ocasional emitido');
  assert.ok(ringGapAligned, 'hueco alineado al giro del vortice');
  assert.ok(gapChanged, 'el hueco rota con el vortice entre pulsos');
  assert.ok(ringGapValid, 'proyectiles fuera del hueco seguro');
  const dmBullets = state.enemyBullets.filter((b) => b.dm === 1);
  assert.ok(dmBullets.length > 0);
  assert.ok(dmBullets.every((b) => b.r <= 4.5 && Number.isFinite(b.x) && Number.isFinite(b.vx)));
  assert.ok(dmBullets.every((b) => (b.color === tint.danger || b.color === tint.accent) && b.core === tint.core));
});

test('ESPIRAL fase 2: inversion de vortice telegrafiada 0.5-0.7s, curtain y fan', () => {
  const ctx = createHarness();
  const { NK, state, boss } = setupBoss(ctx, 4, 'contencion');
  const DM = NK.DanmakuCore;
  const dt = 1 / 60;
  NK.bosses.damage(boss.maxHp * 0.6);
  for (let i = 0; i < 6; i++) NK.bosses.update(dt);
  assert.equal(boss.phase, 2, 'ESPIRAL entra en fase 2');
  boss.transition = 0;
  boss.farewells.forEach((f) => { f.done = true; });
  boss.farewell = null;
  state.enemyBullets = [];
  const dm = boss.danmaku;
  assert.equal(dm.phase, 2);
  const tint = DM.tint(false);
  let sawPulse = false;
  let sawCurtain = false;
  let sawFan = false;
  let flips = 0;
  let pendingWarnFrame = -1;
  let warnFramesValid = true;
  let spiralArms = 0;
  let curtainValid = true;
  let fanValid = true;
  for (let i = 0; i < Math.round(10 / dt); i++) {
    const beforeLen = state.enemyBullets.length;
    const dirBefore = dm.spinDir;
    const warnBefore = dm.invertWarn;
    const curtainBefore = dm.curtainWaves;
    const fanBefore = dm.fanWaves;
    const spiralBefore = dm.spiralWaves;
    NK.bosses.update(dt);
    if (dm.telegraphs.slots.some((s) => s.active && s.kind === 'pulse')) sawPulse = true;
    if (warnBefore === 0 && dm.invertWarn > 0) pendingWarnFrame = i;
    if (dirBefore !== dm.spinDir) {
      flips += 1;
      assert.ok(pendingWarnFrame >= 0, 'la inversion tuvo aviso previo');
      const elapsed = (i - pendingWarnFrame) * dt;
      if (elapsed < 0.5 - 1e-6 || elapsed > 0.72) warnFramesValid = false;
      pendingWarnFrame = -1;
    }
    const fresh = state.enemyBullets.slice(beforeLen).filter((b) => b.dm === 1);
    if (dm.curtainWaves > curtainBefore) {
      sawCurtain = true;
      if (!fresh.some((b) => b.waveAmp > 0 && b.waveFreq > 0 && Number.isFinite(b.wavePhase))) curtainValid = false;
    }
    if (dm.fanWaves > fanBefore) {
      sawFan = true;
      const fanShots = fresh.filter((b) => b.color === tint.accent);
      if (fanShots.length < 5) fanValid = false;
    }
    if (dm.spiralWaves > spiralBefore) {
      const spiralShots = fresh.filter((b) => b.color === tint.danger);
      if (spiralShots.length) spiralArms = spiralShots.length;
    }
  }
  assert.ok(sawPulse, 'telegraph pulse visible antes de invertir');
  assert.ok(flips >= 1, 'el vortice invierte sentido en fase 2');
  assert.ok(warnFramesValid, 'aviso de inversion entre 0.5 y 0.7 s');
  assert.ok(sawCurtain && curtainValid, 'curtain ligera con wave*');
  assert.ok(sawFan && fanValid, 'fan de apertura');
  assert.equal(spiralArms, 4, 'fase 2 abre 4 brazos');
});

test('ESPIRAL ABISMO: un brazo extra, inversion mas frecuente, huecos mas estrechos y tint carmesi/obsidiana', () => {
  const normal = setupBoss(createHarness(), 4, 'contencion');
  const abyss = setupBoss(createHarness(), 4, 'maximo');
  const DM = abyss.NK.DanmakuCore;
  const dt = 1 / 60;
  assert.equal(abyss.boss.danmaku.abyss, true);
  function firstArms(env) {
    const dm = env.boss.danmaku;
    for (let i = 0; i < Math.round(3 / dt); i++) {
      const beforeLen = env.state.enemyBullets.length;
      const waves = dm.spiralWaves;
      const color = env.NK.DanmakuCore.tint(dm.abyss).danger;
      env.NK.bosses.update(dt);
      if (dm.spiralWaves > waves) {
        const fresh = env.state.enemyBullets.slice(beforeLen).filter((b) => b.dm === 1 && b.color === color);
        if (fresh.length) return fresh.length;
      }
    }
    return 0;
  }
  const normalArms = firstArms(normal);
  const abyssArms = firstArms(abyss);
  assert.ok(normalArms >= 3 && normalArms <= 4, 'fase 1 normal con 3-4 brazos');
  assert.equal(abyssArms, normalArms + 1, 'un brazo extra en ABISMO');
  assert.ok(abyss.boss.danmaku.ringWidth < normal.boss.danmaku.ringWidth, 'huecos mas estrechos en ABISMO');
  for (const env of [normal, abyss]) {
    env.NK.bosses.damage(env.boss.maxHp * 0.6);
    for (let i = 0; i < 6; i++) env.NK.bosses.update(dt);
    assert.equal(env.boss.phase, 2);
    env.boss.transition = 0;
    env.boss.farewells.forEach((f) => { f.done = true; });
    env.boss.farewell = null;
    env.state.enemyBullets = [];
  }
  for (let i = 0; i < Math.round(7 / dt); i++) {
    normal.NK.bosses.update(dt);
    abyss.NK.bosses.update(dt);
  }
  assert.ok(abyss.boss.danmaku.inversions > normal.boss.danmaku.inversions, 'inversion mas frecuente en ABISMO');
  const tint = DM.tint(true);
  const bullets = abyss.state.enemyBullets.filter((b) => b.dm === 1);
  assert.ok(bullets.length > 0);
  assert.ok(bullets.every((b) => (b.color === tint.danger || b.color === tint.accent) && b.core === tint.core), 'acentos ABISMO con nucleo claro');
  assert.notEqual(tint.danger, '#a84e58');
});

test('ESPIRAL conserva HP, dano, partBroken y transicion de fase; solo su shape recibe coreografia', () => {
  const ctx = createHarness();
  const { NK, state, boss } = setupBoss(ctx, 4, 'contencion');
  const dt = 1 / 60;
  const hpBefore = boss.hp;
  assert.equal(NK.bosses.damage(120), true, 'dano aplicado');
  assert.ok(boss.hp < hpBefore, 'HP desciende');
  for (let i = 0; i < 4; i++) NK.bosses.damage(10, { weakHit: true });
  assert.equal(boss.partBroken, true, 'partBroken intacto');
  NK.bosses.update(dt);
  assert.equal(boss.danmaku.arms, 2, 'partBroken quita un brazo');
  const hpMid = boss.hp;
  NK.bosses.damage(boss.maxHp * 0.6);
  for (let i = 0; i < 6; i++) NK.bosses.update(dt);
  assert.equal(boss.phase, 2, 'transicion de fase intacta');
  assert.equal(boss.danmaku.phase, 2, 'coreografia se reinicia en fase 2');
  assert.ok(boss.hp < hpMid);
  assert.ok(Array.isArray(state.enemyBullets));
  const other = setupBoss(createHarness(), 99, 'contencion');
  assert.ok(!other.boss.danmaku || !other.boss.danmaku.espiral, 'otro jefe queda fuera');
});

test('hitbox: el punto dibujado coincide con el radio real de colision (normal y FOCO)', () => {
  const ctx = createHarness();
  const { NK } = ctx;
  const state = NK.state;
  state.W = 1280;
  state.H = 720;
  state.mode = 'playing';
  state.diff = NK.DIFFICULTIES.contencion;
  state.ship = NK.SHIPS.vega;
  NK.entities.startPlayer();
  const player = NK.players.local();
  player.r = 15;
  player.invuln = 0;
  state.invuln = 0;
  state.focus = false;
  assert.equal(NK.entities.playerCoreHitRadius(player), 13, 'normal: r - 2');
  state.focus = true;
  assert.ok(Math.abs(NK.entities.playerCoreHitRadius(player) - 10.75) < 1e-9, 'FOCO: r * focusShrink - 2');
  state.ship = NK.SHIPS.titan;
  player.r = 19;
  assert.ok(Math.abs(NK.entities.playerCoreHitRadius(player) - 8.45) < 1e-9, 'FOCO de ROMPEOLAS: 19 * .55 - 2');
  state.ship = NK.SHIPS.vega;
  player.r = 15;

  // La interfaz usa la misma fuente y ya no dibuja el punto reducido.
  const ui = fs.readFileSync(path.join(ROOT, 'js/interface.js'), 'utf8');
  assert.match(ui, /playerCoreHitRadius\(st\.player\)/, 'el dibujo llama a la fuente unica');
  assert.doesNotMatch(ui, /hr \* \.28/, 'sin el punto de 28 %');

  const fire = (offset) => {
    state.enemyBullets = [{ x: player.x, y: player.y + offset, vx: 0, vy: 0, r: 5 }];
    player.shield = 3;
    player.invuln = 0;
    state.invuln = 0;
    state.graze = 1;
    NK.entities.updateEnemyBullets(1 / 60);
    return { shield: player.shield, left: state.enemyBullets.length };
  };
  const core = NK.entities.playerCoreHitRadius(player);
  const inside = fire(core + 5 - 0.5);
  const outside = fire(core + 5 + 0.5);
  assert.equal(inside.shield, 2, 'dentro del radio dibujado: impacto');
  assert.equal(inside.left, 0, 'la bala que impacta se retira');
  assert.equal(outside.shield, 3, 'fuera del radio dibujado: solo graze');
  assert.equal(outside.left, 1, 'la bala rozada sigue viva');
});

test('rendimiento: tope duro de enemyBullets, descarte de la cola y gate de addBullet', () => {
  const ctx = createHarness();
  const { NK, state } = setupBoss(ctx, 1, 'contencion');
  const cap = NK.entities.maxEnemyBullets();
  assert.ok(cap >= 420 && cap <= 480, 'tope razonable: ' + cap);

  state.enemyBullets = [];
  for (let i = 0; i < cap + 40; i++) {
    state.enemyBullets.push({ x: 60, y: 60, vx: 0, vy: 0, r: 4, tag: 'b' + i });
  }
  NK.entities.updateEnemyBullets(1 / 60);
  assert.equal(state.enemyBullets.length, cap, 'recortado exacto al tope');
  assert.equal(state.enemyBullets[0].tag, 'b0', 'conserva los mas antiguos');
  assert.equal(state.enemyBullets[cap - 1].tag, 'b' + (cap - 1), 'descarta los mas recientes');

  const before = state.enemyBullets.length;
  NK.bosses.executeAttack({ type: 'ring', count: 12, speed: 100 });
  assert.equal(state.enemyBullets.length, before, 'addBullet no pasa del tope');
});

test('ABISMO: la telegrafia del jefe usa el mismo tint carmesi que la del guardian', () => {
  const src = fs.readFileSync(path.join(ROOT, 'js/interface.js'), 'utf8');
  const calls = src.match(/NK\.DanmakuCore\.drawTelegraphs\([^;]*\);/g) || [];
  assert.equal(calls.length, 2, 'dos llamadas: guardian y jefe');
  const expected = /NK\.DanmakuCore\.tint\(!!\(st\.diff && st\.diff\.key === 'maximo'\)\)/;
  for (const call of calls) assert.match(call, expected);
  const { NK } = createHarness();
  assert.notEqual(NK.DanmakuCore.tint(false).danger, NK.DanmakuCore.tint(true).danger);
  assert.equal(NK.DanmakuCore.tint(true).core, '#f5efe1');
});

function DMwrap(NK, a) {
  const TAU = Math.PI * 2;
  while (a > Math.PI) a -= TAU;
  while (a < -Math.PI) a += TAU;
  return a;
}

test('S4 CANCERBERO: F1/F2 ritmo 0.78s, aviso 0.45s, ring cada 3 turnos, edge solo, firma secuencial y ABISMO', () => {
  const ctx = createHarness();
  const { NK, state, boss } = setupBoss(ctx, 8, 'contencion');
  boss.signatureTimer = 9999;
  const dm = NK.bosses.cancerberoDanmakuFor(boss);
  assert.ok(dm && dm.cancerbero, 'danmaku cancerbero activo');
  assert.equal(boss.attacks.length, 0, 'legacy attacks filtrados');
  assert.equal(dm.homingAliveMax, 4);
  // Medir ritmo real entre disparos en F1 (0.78 s, aviso incluido)
  const fireTimes = [];
  let t = 0;
  for (let i = 0; i < 300 && fireTimes.length < 3; i++) {
    const prev = dm.lastAction;
    NK.bosses.update(0.01);
    t += 0.01;
    if (dm.lastAction !== prev && dm.lastAction.startsWith('f1_fire_')) fireTimes.push(t);
  }
  assert.equal(fireTimes.length, 3);
  assert.ok(Math.abs((fireTimes[1] - fireTimes[0]) - 0.78) < 0.05, `dt F1=${(fireTimes[1] - fireTimes[0]).toFixed(2)}`);
  assert.ok(Math.abs((fireTimes[2] - fireTimes[1]) - 0.78) < 0.05, `dt F1=${(fireTimes[2] - fireTimes[1]).toFixed(2)}`);
  assert.ok(state.enemyBullets.every((b) => b.core === '#e8e2d2'));
  // F2: 2 activas, ring cada 3 turnos sin homing nuevo, edge nunca con 2 torretas, ritmo 0.78 s
  NK.bosses.setPhaseForQA(boss, 2);
  const f2Times = [];
  let t2 = 0;
  const homingBefore = state.enemyBullets.filter((b) => b.homing > 0).length;
  for (let i = 0; i < 400 && dm.ringTurns < 1; i++) {
    const prev = dm.lastAction;
    NK.bosses.update(0.01);
    t2 += 0.01;
    if (dm.lastAction !== prev && (dm.lastAction === 'f2_fire' || dm.lastAction === 'f2_ring' || dm.lastAction === 'f2_edge_fire')) {
      f2Times.push(t2);
    }
  }
  assert.ok(dm.ringTurns >= 1, 'F2 emite ring con 2 huecos cada 3 turnos');
  assert.ok(f2Times.length >= 2 && Math.abs((f2Times[1] - f2Times[0]) - 0.78) < 0.05, 'ritmo F2 ~0.78 s');
  assert.equal(dm.edgeWithDualViolations, 0, 'edge nunca con dos torretas activas');
  assert.ok(state.enemyBullets.filter((b) => b.homing > 0).length <= homingBefore + 4, 'homingAliveMax <= 4');
  // Firma secuencial: primera torreta a la izquierda (normal) y a la derecha (ABISMO con nave a la izquierda)
  for (const cfg of [{ diff: 'contencion', px: 640, first: 0 }, { diff: 'maximo', px: 200, first: 2 }]) {
    const h = setupBoss(createHarness(), 8, cfg.diff);
    h.state.player.x = cfg.px;
    h.state.player.y = 590;
    h.state.enemyBullets = [];
    const hdm = h.NK.bosses.cancerberoDanmakuFor(h.state.boss);
    h.NK.bosses.executeAttack({ type: 'signature' });
    assert.equal(hdm.sigOrder[0], cfg.first);
    const exitX = hdm.sigExitX;
    const exitY = hdm.sigExitY;
    for (let i = 0; i < 200 && hdm.lastAction !== 'sig_fire'; i++) h.NK.bosses.update(0.01);
    const bullets = h.state.enemyBullets.filter((b) => b.dm);
    assert.equal(bullets.length, 9, `${cfg.diff}: 3 torretas x 3 balas`);
    for (const b of bullets) {
      assert.ok(b.vy > 0, 'bala desciende hacia exitY');
      const dtToExit = (exitY - b.y) / b.vy;
      const crossX = b.x + b.vx * dtToExit;
      assert.ok(Math.abs(crossX - exitX) >= 55, `${cfg.diff}: crossX=${crossX.toFixed(1)} exitX=${exitX.toFixed(1)}`);
    }
  }
  // ABISMO F2 centro + lateral: centro apunta 110 px al lado contrario con linea fina
  const ab = setupBoss(createHarness(), 8, 'maximo');
  ab.NK.bosses.setPhaseForQA(ab.state.boss, 2);
  ab.state.player.x = 640;
  ab.state.player.y = 590;
  const abDm = ab.NK.bosses.cancerberoDanmakuFor(ab.state.boss);
  for (let i = 0; i < 60 && abDm.state !== 'warn'; i++) ab.NK.bosses.update(0.01);
  assert.ok(abDm.telegraphs.slots.some((s) => s.active && s.kind === 'line' && s.width === 1.2 && Math.abs(s.targetX - 640) === 110),
    'ABISMO F2 centro apunta 110 px al lado contrario con linea fina');
  // Fallback cuando cupo lleno
  abDm.state = 'idle';
  abDm.cool = 0.01;
  abDm.fallbackCount = 0;
  const cap = ab.NK.entities.maxEnemyBullets();
  ab.state.enemyBullets = [];
  for (let i = 0; i < cap; i++) ab.state.enemyBullets.push({ x: 50, y: 50, vx: 0, vy: 50, r: 4, tone: 1 });
  for (let i = 0; i < 60 && abDm.fallbackCount === 0; i++) ab.NK.bosses.update(0.01);
  assert.ok(abDm.fallbackCount >= 1, 'fallback aimedBurst 3 con cupo lleno');
  // Torretas siguen a boss.x cada frame
  const prevTurretX = abDm.turrets[1].x;
  ab.state.boss.x = 777;
  ab.NK.bosses.update(0.01);
  assert.notEqual(abDm.turrets[1].x, prevTurretX);
  assert.equal(abDm.turrets[0].x, ab.state.boss.x - 56 * ab.state.boss.scale);
  assert.equal(abDm.turrets[1].x, ab.state.boss.x);
  assert.equal(abDm.turrets[2].x, ab.state.boss.x + 56 * ab.state.boss.scale);
});

test('S5 ORACULO: lectura 0.5s, ring 45° bloqueado en calibracion, pieza rota, firma recta/frenado y ABISMO determinista', () => {
  // F1: reemplaza predict/ring/spiral/capsule, conserva beam_calibration
  const h = setupBoss(createHarness(), 9, 'contencion');
  h.state.boss.signatureTimer = 9999;
  const dm = h.NK.bosses.oraculoDanmakuFor(h.state.boss);
  assert.ok(dm && dm.oraculo, 'danmaku oraculo activo');
  assert.ok(h.state.boss.attacks.some((a) => a.type === 'beam_calibration'), 'conserva beam_calibration');
  assert.ok(!h.state.boss.attacks.some((a) => ['predict', 'ring', 'spiral', 'capsule'].includes(a.type)));
  // Ring no sale durante calibracion
  h.state.calibrationLines = [{ x: 100, y: 100 }];
  dm.ringCool = 0.01;
  dm.cool = 999;
  h.state.enemyBullets = [];
  h.NK.bosses.update(0.02);
  assert.equal(h.state.enemyBullets.length, 0, 'ring no sale en calibracion');
  h.state.calibrationLines = [];
  dm.ringCool = 0.01;
  h.NK.bosses.update(0.02);
  assert.ok(h.state.enemyBullets.filter((b) => b.dm).length >= 8 && h.state.enemyBullets.every((b) => b.core === '#e8e2d2'));
  // Pieza rota: lectura +0.2 s y 2 proyectiles menos
  h.state.boss.partBroken = true;
  dm.cool = 0.01;
  dm.state = 'idle';
  h.state.enemyBullets = [];
  h.NK.bosses.update(0.02);
  assert.equal(dm.state, 'read');
  assert.ok(Math.abs(dm.timer - 0.7) < 0.01, 'lectura +0.2 s con pieza rota');
  for (let i = 0; i < 80 && dm.state === 'read'; i++) h.NK.bosses.update(0.01);
  assert.equal(h.state.enemyBullets.filter((b) => b.dm).length, 2, 'pieza rota quita 2 balas (4 -> 2)');
  // Firma: nave recta recibe >= 1 impacto; nave que frena en seco sale ilesa
  const simSig = (stopImmediately) => {
    const sh = setupBoss(createHarness(), 9, 'contencion');
    const sdm = sh.NK.bosses.oraculoDanmakuFor(sh.state.boss);
    sh.state.boss.signatureTimer = 9999;
    sh.state.player.x = 500;
    sh.state.player.y = 580;
    sh.state.player.vx = 180;
    sh.state.player.vy = 0;
    sh.state.enemyBullets = [];
    sh.NK.bosses.executeAttack({ type: 'signature' });
    assert.ok(sdm.sigPoints.every((p) => p.active), 'P1-P3 activos a la vez');
    if (stopImmediately) sh.state.player.vx = 0;
    let hits = 0;
    const hitR = 16;
    for (let i = 0; i < 360; i++) {
      const dt = 0.01;
      if (!stopImmediately) sh.state.player.x += sh.state.player.vx * dt;
      sh.NK.bosses.update(dt);
      for (let j = sh.state.enemyBullets.length - 1; j >= 0; j--) {
        const b = sh.state.enemyBullets[j];
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        if (Math.hypot(b.x - sh.state.player.x, b.y - sh.state.player.y) <= hitR) {
          hits += 1;
          sh.state.enemyBullets.splice(j, 1);
        }
      }
    }
    return hits;
  };
  assert.ok(simSig(false) >= 1, 'nave recta recibe al menos un impacto en la firma');
  assert.equal(simSig(true), 0, 'nave que frena en seco sale ilesa en la firma');
  // ABISMO: mismo historial = misma prediccion; INVERTIR vs SEGUIR
  const makeAb = (hist) => {
    const ah = setupBoss(createHarness(), 9, 'maximo');
    ah.state.player.x = 500; ah.state.player.y = 580; ah.state.player.vx = 180;
    const adm = ah.NK.bosses.oraculoDanmakuFor(ah.state.boss);
    for (let i = 0; i < hist.length; i++) { adm.history[i] = hist[i]; }
    adm.historyCount = hist.length;
    return ah.NK.bosses.oraculoPredictForQA(ah.state.boss, 0);
  };
  const pFollow1 = makeAb([1, -1, 1, -1]); // empate -> SEGUIR
  const pFollow2 = makeAb([1, -1, 1, -1]);
  assert.equal(pFollow1.mode, 1, 'empate -> SEGUIR');
  assert.equal(pFollow1.x, pFollow2.x, 'mismo historial = misma prediccion');
  const pInvert = makeAb([-1, -1, -1, 1]);
  assert.equal(pInvert.mode, -1, 'mayoria invertir -> -v*T');
  assert.ok(pInvert.x < 500 && pFollow1.x > 500, 'INVERTIR predice lado opuesto a SEGUIR');
});

test('S6-S7 LEVIATAN: F1 hueco 40° alcanzable + aimedBurst sin taparlo; F2 smoothstep e inversion 0.6s sin balas nuevas', () => {
  const h = setupBoss(createHarness(), 10, 'contencion');
  h.state.boss.signatureTimer = 9999;
  const dm = h.NK.bosses.leviathanDanmakuFor(h.state.boss);
  assert.ok(dm && dm.leviathan, 'danmaku leviatan activo');
  assert.equal(h.state.boss.attacks.length, 0, 'sin ataques legacy que tapen coreografia');
  const gap40 = (40 * Math.PI) / 180;
  let sawRing = false;
  let sawAimed = false;
  let aimedClearOfGap = true;
  let lastGap = dm.f1LastGap;
  let maxGapStep = 0;
  for (let i = 0; i < 400; i++) {
    const beforeRings = dm.f1GapWaves;
    const beforeAimed = dm.f1AimedWaves;
    const beforeLen = h.state.enemyBullets.length;
    h.NK.bosses.update(1 / 60);
    if (dm.f1GapWaves > beforeRings) {
      sawRing = true;
      const step = Math.abs(DMwrap(h.NK, dm.f1LastGap - lastGap));
      if (step > maxGapStep) maxGapStep = step;
      lastGap = dm.f1LastGap;
      const fresh = h.state.enemyBullets.slice(beforeLen).filter((b) => b.dm === 1);
      assert.ok(fresh.length >= 10 && fresh.every((b) => b.core === '#e8e2d2'));
      for (const b of fresh) {
        const a = Math.atan2(b.vy, b.vx);
        assert.ok(Math.abs(DMwrap(h.NK, a - dm.f1LastGap)) >= gap40 * 0.5 - 1e-4, 'bala fuera de hueco 40 deg');
      }
    }
    if (dm.f1AimedWaves > beforeAimed) {
      sawAimed = true;
      const fresh = h.state.enemyBullets.slice(beforeLen).filter((b) => b.dm === 1);
      assert.equal(fresh.length, 4, 'aimedBurst de 4');
      for (const b of fresh) {
        const a = Math.atan2(b.vy, b.vx);
        if (Math.abs(DMwrap(h.NK, a - dm.f1LastGap)) < gap40 * 0.5) aimedClearOfGap = false;
      }
    }
  }
  assert.ok(sawRing && sawAimed, 'F1 emite ring y aimedBurst');
  assert.ok(maxGapStep <= 0.40, 'hueco en secuencia fija alcanzable');
  assert.ok(aimedClearOfGap, 'aimedBurst no tapa el hueco de 40 deg');

  // F2: spiral 2 brazos con smoothstep; inversion con aviso 0.6 s sin balas nuevas; homing fuera de inversiones
  h.NK.bosses.setPhaseForQA(h.state.boss, 2);
  h.state.boss.signatureTimer = 9999;
  h.state.boss.transition = 0;
  h.state.enemyBullets = [];
  let sawInvertWarn = false;
  let emittedDuringWarn = 0;
  let sawHoming = false;
  for (let i = 0; i < 420; i++) {
    const beforeLen = h.state.enemyBullets.length;
    const wasWarn = dm.invertWarn > 0;
    const prevHoming = dm.homingWaves;
    h.NK.bosses.update(1 / 60);
    if (dm.invertWarn > 0) sawInvertWarn = true;
    if (wasWarn && dm.invertWarn > 0) {
      emittedDuringWarn += Math.max(0, h.state.enemyBullets.length - beforeLen);
    }
    if (dm.homingWaves > prevHoming) {
      assert.equal(dm.invertWarn, 0, 'homing solo fuera de inversiones');
      sawHoming = true;
    }
  }
  assert.ok(dm.spiralScaleMax - dm.spiralScaleMin > 0.15, 'spiral modula con smoothstep');
  assert.ok(sawInvertWarn && dm.inversions >= 1, 'inversion telegrafiada 0.6 s');
  assert.equal(emittedDuringWarn, 0, 'sin balas nuevas durante aviso de inversion');
  assert.ok(sawHoming, 'homing emitido fuera de inversiones');
});

console.log(`\nRESULTADO DANMAKU: ${passed}/${passed}`);
