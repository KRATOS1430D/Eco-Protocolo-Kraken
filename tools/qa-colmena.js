/* ============================================================
   Eco - Protocolo Kraken
   Arnes de verificacion: COLMENA (Modelo Hibrido C+, 3 capas,
   punto vulnerable, limpieza de fases y Recitados).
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

  const files = ['js/rng.js', 'js/config.js', 'js/core.js', 'js/danmaku-core.js', 'js/entities.js', 'js/bosses.js', 'js/director.js'];
  for (const file of files) {
    const code = fs.readFileSync(path.join(ROOT, file), 'utf8');
    vm.runInContext(code, ctx, { filename: file });
  }
  ctx.NK.ui = new Proxy({}, { get: () => noop });
  ctx.NK.audio = new Proxy({ silenceInfo: () => null }, { get: (t, k) => (k in t ? t[k] : noop) });
  ctx.NK.input = { movement: () => ({ x: 0, y: 0 }), isFocus: () => false, isFiring: () => false };
  return ctx;
}

function setupBattle(ctx, bossId = 2) {
  const NK = ctx.NK;
  const state = NK.state;
  state.W = 1280;
  state.H = 720;
  state.mode = 'playing';
  state.runMode = 'campaign';
  state.nodeIndex = bossId - 1;
  state.cycle = 1;
  state.diff = NK.DIFFICULTIES.contencion;
  state.time = 0;
  state.hitstop = 0;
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
  state.signalMarks = [];
  state.beams = [];
  state.calibrationLines = [];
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
  state.boss.y = state.boss.baseY;
  return { NK, state, boss: state.boss };
}

let passed = 0;
function test(name, fn) {
  fn();
  passed += 1;
  console.log(`PASS: ${name}`);
}

// 1. Configuracion C+ y movimiento entre las 3 anclas con permanencias y velocidades
test('Movimiento hive_windows: anclas 0.50->0.35->0.50->0.65, velocidades 155/185 y permanencias 2.6/2.0', () => {
  const ctx = createHarness();
  const { NK, state, boss } = setupBattle(ctx, 2);
  assert.equal(boss.def.size, 1.08);
  assert.equal(boss.def.move.pattern, 'hive_windows');
  assert.deepEqual(Array.from(boss.def.move.anchors), [0.50, 0.35, 0.50, 0.65]);
  assert.equal(boss.def.move.depthAmount, 0.12);
  assert.equal(boss.def.move.depthAmount2, 0.14);

  // Fase 1: hold 2.6 s en 0.50*W (640), luego viaje a 0.35*W (448) a 155 px/s (~1.24 s)
  const dt = 1 / 60;
  for (let i = 0; i < Math.round(2.5 / dt); i++) NK.bosses.update(dt);
  assert.ok(Math.abs(boss.x - 640) < 1, `Debe permanecer en centro durante 2.5s, x=${boss.x}`);
  for (let i = 0; i < Math.round(1.6 / dt); i++) NK.bosses.update(dt);
  assert.ok(Math.abs(boss.x - 448) < 2, `Debe llegar a ancla izq 448, x=${boss.x}`);

  // Avanzar a 0.50*W y luego 0.65*W (832)
  for (let i = 0; i < Math.round(8.2 / dt); i++) NK.bosses.update(dt);
  assert.ok(boss.x >= 447 && boss.x <= 833, `Nunca debe abandonar rango [448..832], x=${boss.x}`);
});

// 2. Capa A: celdas de anillo con corredores seguros en ambas fases
test('Capa A: core ring con 3 huecos y doble pulso hexagonal en F2', () => {
  const ctx = createHarness();
  const { NK, state, boss } = setupBattle(ctx, 2);
  assert.ok(boss.danmaku, 'COLMENA debe usar danmaku-core');
  assert.ok(boss.def.attacks[0].filter((s) => s.type === 'ring').every((s) => s.noGap !== true), 'F1 no cierra los huecos');
  assert.equal(boss.attacks.some((s) => s.type === 'ring'), false, 'rings legacy no compiten con el scheduler core');
  const dt = 1 / 60;
  for (let i = 0; i < Math.round(2.5 / dt); i++) NK.bosses.update(dt);
  const ringBullets = state.enemyBullets.filter((b) => b.dm === 1);
  assert.ok(ringBullets.length >= 9, 'F1 debe emitir ring dejando huecos geométricos');
  assert.ok(ringBullets.every((b) => b.color === '#7f8d9a' && b.core === '#e8e2d2'), 'acero frío y núcleo legible');
  assert.ok(boss.danmaku.ringTurn >= 1, 'rotación hexagonal registrada');

  // Transicion a Fase 2 (con amortiguacion de DPS activa, bajar por debajo de 50%)
  boss.hp = boss.maxHp * 0.48;
  for (let i = 0; i < 5; i++) NK.bosses.update(dt);
  assert.equal(boss.phase, 2);
  assert.equal(state.enemyBullets.length, 0, 'Transicion debe limpiar balas');
  assert.ok(boss.def.attacks[1].find((s) => s.type === 'ring').doublePulse, 'F2 conserva doble pulso configurado');
  assert.equal(boss.secondary, null, 'ring secundario legacy desactivado');

  boss.transition = 0;
  state.enemyBullets = [];
  for (let i = 0; i < Math.round(7 / dt); i++) NK.bosses.update(dt);
  assert.ok(state.enemyBullets.filter((b) => b.dm === 1).length >= 18, 'F2 debe emitir dos pulsos core');
  assert.ok(boss.danmaku.ringTurn >= 2, 'pulsos rotan en múltiplos hexagonales');
});

// 3. Capa B: followUp en fireAimed (3+2 en F1, 3+4 en F2) y fan en F2
test('Capa B: aimed con followUp 3+2 y fan en Fase 2', () => {
  const ctx = createHarness();
  const { NK, state, boss } = setupBattle(ctx, 2);
  state.enemyBullets = [];
  NK.bosses.executeAttack(boss.def.attacks[0][1]); // aimed F1
  assert.equal(state.enemyBullets.length, 3, 'Salva 1 F1 debe disparar 3 balas');
  assert.ok(boss.pendingAimed, 'Debe programar pendingAimed');
  const dt = 1 / 60;
  for (let i = 0; i < Math.round(0.35 / dt); i++) NK.bosses.update(dt);
  assert.equal(state.enemyBullets.length, 5, 'Salva 2 F1 (+0.30s) debe sumar 2 balas = 5');

  // Fan de F2
  state.enemyBullets = [];
  NK.bosses.executeAttack(boss.def.attacks[1].find((s) => s.type === 'fan')); // fan F2 (count 13, gap 2 -> 9 balas)
  assert.equal(state.enemyBullets.length, 11, 'Fan F2 debe emitir 11 balas dejando franja segura');
});

// 4. Capa C: cysts hatch 1.8s + burstCount 5 + maxAlive en cysts y minions + kamikaze flanco
test('Capa C: cysts eclosionan a 1.8s con abanico, maxAlive y kamikaze en flancos', () => {
  const ctx = createHarness();
  const { NK, state, boss } = setupBattle(ctx, 2);
  const dt = 1 / 60;
  NK.bosses.executeAttack(boss.def.attacks[0][2]); // cysts F1
  assert.equal(state.bossCysts.length, 4);
  assert.ok(Math.abs(state.bossCysts[0].hatch - 1.8) < 0.01, 'Quistes deben tener hatch 1.8s');
  assert.ok(boss.danmaku.telegraphs.slots.filter((slot) => slot.active && slot.kind === 'ring').length >= 4, 'Eclipse de cada quiste tiene telegraph ring');

  // Llamar de nuevo con maxAlive 4: no debe agregar mas
  NK.bosses.executeAttack(boss.def.attacks[0][2]);
  assert.equal(state.bossCysts.length, 4, 'maxAlive 4 debe impedir acumular quistes');

  // Dejar eclosionar los quistes
  state.enemyBullets = [];
  for (let i = 0; i < Math.round(1.9 / dt); i++) NK.entities.updateEffects(dt);
  assert.equal(state.bossCysts.length, 0, 'Quistes deben eclosionar');
  assert.equal(state.enemyBullets.length, 20, '4 quistes x 5 balas = 20 proyectiles de abanico');

  NK.bosses.executeAttack(boss.def.attacks[0].find((s) => s.type === 'signal'));
  assert.ok(boss.danmaku.telegraphs.slots.some((slot) => slot.active && slot.kind === 'pulse'), 'señal tiene telegraph pulse');

  // Limite maxAlive en minions
  state.enemies = [];
  NK.bosses.executeAttack({ type: 'minions', count: 2, kinds: ['grunt', 'weaver'], maxAlive: 3 });
  NK.bosses.executeAttack({ type: 'minions', count: 2, kinds: ['grunt', 'weaver'], maxAlive: 3 });
  assert.equal(state.enemies.length, 3, 'spawnMinions debe respetar maxAlive=3');

  // Kamikaze de flanco en F2
  state.enemies = [];
  NK.bosses.executeAttack({ type: 'minions', count: 2, kinds: ['kamikaze', 'weaver'], flank: true, maxAlive: 4 });
  const kamikaze = state.enemies.find((e) => e.type === 'kamikaze');
  assert.ok(kamikaze, 'Debe aparecer kamikaze');
  assert.ok(kamikaze.x === 70 || kamikaze.x === state.W - 70, `Kamikaze debe aparecer en flanco, x=${kamikaze.x}`);
});

// 5. Punto vulnerable NUCLEO OOTECARIO vs dano normal y preservacion de otros jefes
test('Punto vulnerable: disparo al nucleo produce weakHit x1.75; disparo al cuerpo da dano normal', () => {
  const ctx = createHarness();
  const { NK, state, boss } = setupBattle(ctx, 2);
  const bx = boss.x;
  const by = boss.y;

  // Disparo alineado al nucleo entrando por abajo: primero pasa el borde inferior, luego impacta en el centro
  const coreBullet = { x: bx, y: by + boss.r - 2, vx: 0, vy: -880, r: 3.2, damage: 10 };
  assert.equal(NK.bosses.hitTest(coreBullet), false, 'En borde inferior del canal central debe seguir hacia el nucleo');
  coreBullet.y = by + 4;
  assert.equal(NK.bosses.hitTest(coreBullet), true, 'Al llegar al nucleo debe impactar');
  assert.equal(coreBullet.weakHit, true, 'Impacto en el nucleo debe marcar weakHit=true');

  const hpBeforeWeak = boss.hp;
  NK.bosses.damage(10, coreBullet);
  assert.ok(Math.abs((hpBeforeWeak - boss.hp) - 17.5) < 0.01, 'Multiplicador x1.75 debe aplicarse');

  // Disparo al cuerpo lateral: impacto normal sin weakHit
  const bodyBullet = { x: bx + 42, y: by + 20, vx: 0, vy: -880, r: 3.2, damage: 10 };
  assert.equal(NK.bosses.hitTest(bodyBullet), true, 'Disparo lateral debe impactar el cuerpo');
  assert.equal(bodyBullet.weakHit, false, 'Impacto lateral no debe marcar weakHit');

  const hpBeforeBody = boss.hp;
  NK.bosses.damage(10, bodyBullet);
  assert.equal(hpBeforeBody - boss.hp, 10, 'Dano al cuerpo debe ser 10');

  // Otro jefe (VIGIA id=1) conserva comportamiento normal
  const ctxVigia = createHarness();
  const { NK: NKv, boss: vigia } = setupBattle(ctxVigia, 1);
  assert.equal(vigia.secondary, null, 'VIGIA no debe tener canal secundario');
  const vigiaBullet = { x: vigia.x, y: vigia.y + vigia.r - 2, vx: 0, vy: -880, r: 3.2, damage: 10 };
  assert.equal(NKv.bosses.hitTest(vigiaBullet), true, 'VIGIA conserva colision estandar');
});

// 6. Limpieza al morir y compatibilidad con Recitados (VOZ DE LA COLMENA)
test('Limpieza al morir y compatibilidad con modo Recitados', () => {
  const ctx = createHarness();
  const { NK, state, boss } = setupBattle(ctx, 2);
  boss.pendingAimed = { timer: 0.2, spec: { type: 'aimed', count: 2 } };
  state.bossCysts.push({ x: 640, y: 200, r: 14, hatch: 1, alive: true });
  boss.hp = 1;
  NK.bosses.damage(20);
  assert.equal(boss.secondary, null, 'secondary debe limpiarse al morir');
  assert.equal(boss.pendingAimed, null, 'pendingAimed debe limpiarse al morir');
  assert.equal(state.bossCysts.length, 0, 'bossCysts debe limpiarse al morir');

  // Recitados
  const ctxRec = createHarness();
  const { NK: NKr, state: stRec, boss: bRec } = setupBattle(ctxRec, 2);
  stRec.runMode = 'recitados';
  bRec.recital = true;
  const recitalDef = ctxRec.NK.RECITADOS.find((r) => r.boss === 2);
  assert.ok(recitalDef, 'Debe existir VOZ DE LA COLMENA en RECITADOS');
  const ok = NKr.bosses.beginRecitalMovement(recitalDef.movements[0]);
  assert.equal(ok, true);
  assert.equal(bRec.secondary, null, 'Recitados debe silenciar boss.secondary');
  assert.equal(bRec.pendingAimed, null, 'Recitados debe silenciar boss.pendingAimed');
});

console.log(`\nRESULTADO qa-colmena: ${passed} pruebas superadas.`);
