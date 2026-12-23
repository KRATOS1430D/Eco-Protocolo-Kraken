/* ============================================================
   Eco - Protocolo Kraken
   Arnes de verificacion: TALADRO (M1 cicatriz termica, M2 escoria)
   Ejecuta las funciones reales del motor con un DOM simulado.
   ============================================================ */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');
let passed = 0;
function test(name, fn) { fn(); passed += 1; console.log(`PASS: ${name}`); }

function drawCtx() {
  const noop = () => {};
  const c = {
    calls: [], states: [], flags: [], saveCount: 0, restoreCount: 0,
    save() { this.flags.push({}); this.saveCount++; },
    restore() { this.flags.pop(); this.restoreCount++; },
    drawImage() {
      this.calls.push(Array.from(arguments));
      const top = this.flags[this.flags.length - 1] || {};
      this.states.push({ smooth: top.smooth, alpha: top.alpha });
    },
    translate: noop, rotate: noop, scale: noop, beginPath: noop, closePath: noop,
    fill: noop, stroke: noop, fillRect: noop, clearRect: noop, fillText: noop,
    moveTo: noop, lineTo: noop, arc: noop, ellipse: noop, rect: noop, clip: noop,
    setTransform: noop, setLineDash: noop, strokeRect: noop,
    measureText: () => ({ width: 0 }),
    createLinearGradient: () => ({ addColorStop: noop }),
    createRadialGradient: () => ({ addColorStop: noop }),
  };
  Object.defineProperty(c, 'imageSmoothingEnabled', {
    get() { const t = this.flags[this.flags.length - 1]; return t && t.smooth !== undefined ? t.smooth : true; },
    set(v) { if (this.flags.length) this.flags[this.flags.length - 1].smooth = v; },
    configurable: true,
  });
  Object.defineProperty(c, 'globalAlpha', {
    get() { const t = this.flags[this.flags.length - 1]; return t && t.alpha !== undefined ? t.alpha : 1; },
    set(v) { if (this.flags.length) this.flags[this.flags.length - 1].alpha = v; },
    configurable: true,
  });
  return new Proxy(c, {
    get(t, k) { if (k in t) return t[k]; return typeof k === 'symbol' ? undefined : noop; },
    set(t, k, v) { t[k] = v; return true; },
  });
}

function createEngine(W, H) {
  const noop = () => {};
  const contexts = [];
  const makeStyle = () => new Proxy({}, {
    get(t, k) { return k in t ? t[k] : (typeof k === 'symbol' ? undefined : noop); },
    set(t, k, v) { t[k] = v; return true; },
  });
  function makeEl(tag) {
    const base = {
      tagName: tag || 'div', style: makeStyle(), dataset: {}, hidden: false,
      textContent: '', innerHTML: '', value: '', width: W, height: H,
      classList: { add: noop, remove: noop, toggle: noop, contains: () => false },
      children: [], addEventListener: noop, removeEventListener: noop,
      appendChild: noop, removeChild: noop, insertAdjacentHTML: noop,
      setAttribute: noop, getAttribute: () => null, focus: noop, select: noop,
      click: noop, remove: noop, cloneNode: () => makeEl(tag),
      querySelector: () => makeEl('div'), querySelectorAll: () => [],
      getBoundingClientRect: () => ({ left: 0, top: 0, width: W, height: H }),
      getContext: () => { const c = drawCtx(); contexts.push(c); return c; },
    };
    return new Proxy(base, {
      get(t, k) { return k in t ? t[k] : (typeof k === 'symbol' ? undefined : noop); },
      set(t, k, v) { t[k] = v; return true; },
    });
  }
  class FakeImage {
    constructor() {
      this.decoding = 'auto'; this.complete = false;
      this.naturalWidth = 0; this.naturalHeight = 0;
      this.decode = () => Promise.resolve();
      const self = this;
      Object.defineProperty(this, 'src', {
        get() { return self.__src; },
        set(v) { self.__src = v; self.complete = true; self.naturalWidth = 256; self.naturalHeight = 256; },
        configurable: true,
      });
    }
    addEventListener() {}
  }
  const sandbox = {
    console, Math, Number, Array, Object, Set, Map, String, Boolean, JSON, Promise,
    Infinity, NaN, isFinite, parseInt, parseFloat, Date, RegExp, Error, TypeError,
    URLSearchParams, Image: FakeImage,
    location: { search: '' },
    navigator: { userAgent: 'node', clipboard: { writeText: () => Promise.resolve() } },
    document: {
      createElement: (tag) => makeEl(tag), getElementById: () => makeEl('div'),
      querySelector: () => makeEl('div'), querySelectorAll: () => [],
      addEventListener: noop, execCommand: noop, body: makeEl('body'),
      documentElement: makeEl('html'),
    },
    window: null,
    localStorage: { getItem: () => null, setItem: noop, removeItem: noop },
    performance: { now: () => 0 }, requestAnimationFrame: noop,
    setTimeout: noop, clearTimeout: noop, addEventListener: noop,
    NK: {},
  };
  sandbox.window = sandbox; sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  for (const file of ['js/rng.js', 'js/config.js', 'js/core.js', 'js/danmaku-core.js', 'js/assets.js',
    'js/entities.js', 'js/bosses.js', 'js/director.js']) {
    vm.runInContext(fs.readFileSync(path.join(ROOT, file), 'utf8'), sandbox, { filename: file });
  }
  sandbox.NK.audio = new Proxy({ silenceInfo: () => null }, {
    get: (t, k) => (k in t ? t[k] : noop),
  });
  sandbox.NK.input = { movement: () => ({ x: 0, y: 0 }), isFocus: () => false, isFiring: () => false };
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'js/interface.js'), 'utf8'), sandbox,
    { filename: 'js/interface.js' });
  for (const key of sandbox.NK.ui.universalAtlases.keys) {
    const img = sandbox.NK.ui.spriteAtlasImage(key);
    if (img) img.__krakenDecoded = true;
  }
  return { sandbox, NK: sandbox.NK, contexts };
}

function setupBattle(engine, shipKey, W, H) {
  const { NK } = engine;
  const st = NK.state;
  st.W = W; st.H = H; st.viewW = W; st.viewH = H;
  st.mode = 'playing'; st.runMode = 'campaign'; st.nodeIndex = 2; st.cycle = 1;
  st.diff = NK.DIFFICULTIES.contencion;
  st.time = 0; st.hitstop = 0; st.invuln = 0; st.slowFactor = 1;
  st.focus = false; st.player && (st.player.r = NK.SHIPS[shipKey].radius);
  st.ship = NK.SHIPS[shipKey];
  st.buffs = { rapid: 0, triple: 0, pierce: 0, overdrive: 0, echo: 0, mirror: 0, aim: 0,
    drone: 0, chain: 0, nacre: 0, mucus: 0 };
  st.buffRanks = {};
  st.enemies = []; st.bullets = []; st.enemyBullets = []; st.bossBeams = [];
  st.bossCysts = []; st.bossRocks = []; st.bossScars = []; st.bossHooks = [];
  st.bossWalls = []; st.hazard = { lanes: [], strips: [] };
  st.particles = []; st.signalMarks = []; st.powerups = [];
  st.runHits = 0; st.shield = 2;
  NK.entities.startPlayer();
  st.player.x = Math.round(W * 0.15); st.player.y = H - 90;
  st.player.shield = 2; st.player.r = NK.SHIPS[shipKey].radius;
  st.lives = 3; st.maxShield = 2;
  const def = NK.BOSSES.find((b) => b.id === 3);
  NK.bosses.spawn(def);
  st.boss.entering = false; st.boss.transition = 0; st.boss.dying = 0;
  st.boss.x = Math.round(W * 0.75); st.boss.y = H * 0.25;
  st.bossScars = [];
  return { NK, st, def, boss: st.boss };
}

function beamSpec(extra) {
  return Object.assign({ type: 'beam', atX: 640, width: 46, sweep: 0,
    charge: 0.9, active: 0.55, scarDuration: 2.4 }, extra || {});
}
function slagSpec(extra) {
  return Object.assign({ type: 'slag', count: 6, hp: 3, timer: 6, shards: 4,
    shardSpeed: 170, expireShards: 4, expireSpeed: 140, shardLife: 2.6 }, extra || {});
}
function finishBeam(engine, dt) {
  const NK = engine.NK;
  const st = NK.state;
  for (const beam of st.bossBeams) beam.time = beam.charge + beam.active;
  st.time += 0.02;
  NK.entities.updateEffects(dt || 0.02);
  return st.bossBeams[st.bossBeams.length - 1];
}

/* ---------- pruebas ---------- */
test('1. configuracion de las dos fases TALADRO', () => {
  const e = createEngine(1280, 720);
  const def = e.NK.BOSSES.find((b) => b.id === 3);
  assert.equal(def.hp, 1900); assert.equal(def.phases, 2);
  assert.equal(def.move.pattern, 'lane');
  assert.equal(def.move.hold, 2.6);
  assert.ok(Math.abs(def.move.anchorLeft - 0.28) < 1e-9);
  assert.ok(Math.abs(def.move.anchorRight - 0.72) < 1e-9);
  for (const p of [0, 1]) {
    const beam = def.attacks[p].find((a) => a.type === 'beam');
    const slag = def.attacks[p].find((a) => a.type === 'slag');
    assert.equal(beam.scarDuration, 2.4);
    assert.equal(slag.count, p === 0 ? 6 : 8);
    assert.equal(slag.hp, p === 0 ? 3 : 4);
    assert.equal(slag.timer, p === 0 ? 6 : 5);
  }
});

test('2. ejecucion real de M1 desde executeAttack', () => {
  const e = createEngine(1280, 720);
  const { NK, st } = setupBattle(e, 'vega', 1280, 720);
  NK.bosses.executeAttack(beamSpec({ atX: 640 }));
  assert.equal(st.bossBeams.length, 1);
  const beam = st.bossBeams[0];
  assert.equal(beam.scarDuration, 2.4);
  assert.equal(beam.scarSpawned, false);
  assert.ok(beam.stripRef, 'el haz debe reservar una franja');
  assert.equal(beam.stripRef.halfWidth, Math.max(46 / 2, 0));
  assert.ok(beam.stripRef.until > st.time);
});

test('3. unicidad de nacimiento de la cicatriz', () => {
  const e = createEngine(1280, 720);
  const { NK, st } = setupBattle(e, 'vega', 1280, 720);
  NK.bosses.executeAttack(beamSpec({ atX: 640 }));
  finishBeam(e);
  assert.equal(st.bossScars.length, 1);
  assert.equal(st.bossBeams[0].scarSpawned, true);
  for (let i = 0; i < 5; i++) NK.entities.updateEffects(0.05);
  assert.equal(st.bossScars.length, 1, 'un haz no debe crear dos cicatrices');
});

test('4. sincronizacion de dibujo, dano y expiracion', () => {
  const e = createEngine(1280, 720);
  const { NK, st } = setupBattle(e, 'vega', 1280, 720);
  NK.bosses.executeAttack(beamSpec({ atX: 640, width: 120, sweep: 0 }));
  finishBeam(e);
  const scar = st.bossScars[0];
  assert.ok(scar, 'el jugador fuera de la franja permite la cicatriz');
  assert.ok(Math.abs(scar.until - (scar.born + 2.4)) < 1e-9);
  assert.equal(scar.stripRef.until, scar.until);
  assert.equal(scar.stripRef.center, scar.x);
  assert.equal(scar.stripRef.halfWidth, scar.halfWidth);
  st.player.x = scar.x;
  const before = st.runHits;
  st.invuln = 0;
  NK.players.local().invuln = 0;
  NK.entities.updateEffects(0.016);
  assert.equal(st.runHits, before + 1);
  assert.equal(scar.hit, true);
  NK.entities.updateEffects(0.016);
  assert.equal(st.runHits, before + 1, 'solo un evento de dano por cicatriz');
  st.time = scar.until + 0.01;
  NK.entities.updateEffects(0.016);
  assert.equal(st.bossScars.length, 0);
});

test('5. corredor seguro a 1280 px y a 390 px', () => {
  for (const W of [1280, 390]) {
    const e = createEngine(W, 720);
    const { NK, st } = setupBattle(e, 'vega', W, 720);
    st.player.x = Math.round(W / 2);
    NK.bosses.executeAttack(beamSpec({ atX: W * 0.25, width: 200, sweep: 0 }));
    NK.bosses.executeAttack(beamSpec({ atX: W * 0.75, width: 200, sweep: 0 }));
    assert.ok(NK.entities.hazardFreeCorridor() >= 110, `corredor ${W}`);
    for (const strip of st.hazard.strips) {
      assert.ok(strip.halfWidth * 2 <= (W - 110 - 48) / 2 + 0.01, 'franja capada');
    }
    assert.equal(NK.entities.hazardAllowsStripAt(W / 2, 80, W / 2), false,
      'el jugador dentro de la franja no tiene salida');
  }
});

test('6. rechazo de una tercera cicatriz', () => {
  const e = createEngine(1280, 720);
  const { NK, st } = setupBattle(e, 'vega', 1280, 720);
  st.player.x = 640;
  NK.bosses.executeAttack(beamSpec({ atX: 160, width: 60 }));
  NK.bosses.executeAttack(beamSpec({ atX: 640, width: 60 }));
  NK.bosses.executeAttack(beamSpec({ atX: 1120, width: 60 }));
  finishBeam(e);
  assert.ok(st.bossScars.length <= 2);
  assert.ok(st.hazard.strips.length <= 2);
});

test('7. danho unico por contacto con cicatriz', () => {
  const e = createEngine(1280, 720);
  const { NK, st } = setupBattle(e, 'titan', 1280, 720);
  NK.bosses.executeAttack(beamSpec({ atX: 640, width: 140 }));
  finishBeam(e);
  st.player.x = st.bossScars[0] ? st.bossScars[0].x : 640;
  const hits = st.runHits;
  for (let i = 0; i < 10; i++) { st.invuln = 0; NK.players.local().invuln = 0; NK.entities.updateEffects(0.016); }
  assert.equal(st.runHits - hits, 1);
});

test('8. roca destruida por impactos del jugador', () => {
  const e = createEngine(1280, 720);
  const { NK, st } = setupBattle(e, 'vega', 1280, 720);
  NK.bosses.executeAttack(slagSpec({ count: 1 }));
  const rock = st.bossRocks[0];
  assert.ok(rock && rock.hp === 3 && rock.maxHp === 3);
  for (let n = 0; n < 3; n++) {
    st.bullets.push({ x: rock.x, y: rock.y, vx: 0, vy: 0, r: 3, damage: 30 });
    NK.entities.updateBullets(0.016);
  }
  assert.equal(rock.hp, 0);
  assert.equal(rock.destroyed, true);
  assert.equal(rock.shatterTimer > 0, true);
});

test('9. proyectil perforante y hitTargets', () => {
  const e = createEngine(1280, 720);
  const { NK, st } = setupBattle(e, 'quasar', 1280, 720);
  NK.bosses.executeAttack(slagSpec({ count: 1 }));
  const rock = st.bossRocks[0];
  const b = { x: rock.x, y: rock.y, vx: 0, vy: 0, r: 4, damage: 30,
    pierce: 2, siege: true, hitTargets: new Set() };
  st.bullets.push(b);
  NK.entities.updateBullets(0.016);
  assert.equal(rock.hp, 2, 'dano normalizado a 1');
  assert.equal(b.pierce, 1);
  assert.equal(b.hitTargets.has(rock.uid), true);
  assert.equal(st.bullets.includes(b), true, 'perforante sigue vivo');
  NK.entities.updateBullets(0.016);
  assert.equal(rock.hp, 2, 'sin impactos repetidos sobre la misma roca');
});

test('10. drones y NOVA no rompen la roca de un golpe', () => {
  const e = createEngine(1280, 720);
  const { NK, st } = setupBattle(e, 'aurora', 1280, 720);
  NK.bosses.executeAttack(slagSpec({ count: 1 }));
  const rock = st.bossRocks[0];
  st.bullets.push({ x: rock.x, y: rock.y, vx: 0, vy: 0, r: 3, damage: 10, ally: true });
  NK.entities.updateBullets(0.016);
  assert.equal(rock.hp, 2);
  st.bullets.push({ x: rock.x, y: rock.y, vx: 0, vy: 0, r: 4, damage: 30, blast: true });
  NK.entities.updateBullets(0.016);
  assert.equal(rock.hp, 1);
});

test('11. expiracion y fragmentacion descendente', () => {
  const e = createEngine(1280, 720);
  const { NK, st } = setupBattle(e, 'vega', 1280, 720);
  NK.bosses.executeAttack(slagSpec({ count: 1 }));
  const rock = st.bossRocks[0];
  rock.timer = 0.01;
  NK.entities.updateEffects(0.02);
  assert.equal(rock.expiring, true);
  assert.equal(rock.hp, 1, 'estado critico antes de fragmentar');
  assert.ok(Math.abs(rock.expireTimer - 0.4) < 1e-6, 'aviso de 0.4 s');
  NK.entities.updateEffects(0.41);
  assert.equal(rock.destroyed, true);
  assert.equal(rock.deathKind, 'expire');
  const shards = st.enemyBullets.filter((b) => b.tag === 'esquirla');
  assert.equal(shards.length, 4);
  assert.ok(shards.every((b) => b.vy > 0), 'esquirlas descendentes');
});

test('12. maximo de 24 esquirlas', () => {
  const e = createEngine(1280, 720);
  const { NK, st } = setupBattle(e, 'vega', 1280, 720);
  NK.bosses.executeAttack(slagSpec({ count: 8, shards: 6, hp: 1 }));
  for (const rock of st.bossRocks) {
    st.bullets.push({ x: rock.x, y: rock.y, vx: 0, vy: 0, r: 3, damage: 1 });
  }
  NK.entities.updateBullets(0.016);
  const shards = st.enemyBullets.filter((b) => b.tag === 'esquirla');
  assert.ok(shards.length > 0 && shards.length <= 24, `esquirlas=${shards.length}`);
});

test('13. ausencia de recursividad', () => {
  const e = createEngine(1280, 720);
  const { NK, st } = setupBattle(e, 'vega', 1280, 720);
  NK.bosses.executeAttack(slagSpec({ count: 2 }));
  const before = st.bossRocks.length;
  for (const rock of st.bossRocks) rock.timer = 0.01;
  NK.entities.updateEffects(0.02);
  NK.entities.updateEffects(0.41);
  NK.entities.updateEffects(0.2);
  assert.equal(st.bossRocks.filter((r) => !r.destroyed).length, 0);
  assert.ok(st.bossRocks.length <= before, 'no se crean rocas nuevas');
  for (let i = 0; i < 20; i++) NK.entities.updateEnemyBullets(0.016);
  assert.equal(st.bossRocks.length, 0, 'las esquirlas no generan rocas');
});

test('14. estado visual de roca destruida', () => {
  const e = createEngine(1280, 720);
  const { NK, st } = setupBattle(e, 'vega', 1280, 720);
  NK.bosses.executeAttack(slagSpec({ count: 1, hp: 1 }));
  const rock = st.bossRocks[0];
  st.bullets.push({ x: rock.x, y: rock.y, vx: 0, vy: 0, r: 3, damage: 1 });
  NK.entities.updateBullets(0.016);
  assert.equal(rock.destroyed, true);
  const c = e.contexts[e.contexts.length - 1];
  NK.ui.drawUniversalAtlasCell(c, 'hazards-destructible', 3, 0, 0, 0, 64, 1, 0);
  assert.deepEqual(Array.from(c.calls[c.calls.length - 1].slice(1, 5)), [192, 0, 64, 64]);
  const src = fs.readFileSync(path.join(ROOT, 'js/interface.js'), 'utf8');
  assert.ok(src.includes('rock.destroyed ? 3'), 'render usa la celda destruida');
});

test('15. limpieza de entidades en todos los puntos', () => {
  const e = createEngine(1280, 720);
  const { NK, st } = setupBattle(e, 'vega', 1280, 720);
  NK.bosses.executeAttack(beamSpec({ atX: 640 }));
  NK.bosses.executeAttack(slagSpec({ count: 1 }));
  finishBeam(e);
  assert.ok(st.bossScars.length > 0 && st.bossRocks.length > 0);
  NK.entities.hazardReset();
  assert.equal(st.bossScars.length, 0);
  NK.bosses.spawn(NK.BOSSES.find((b) => b.id === 3));
  st.boss.entering = false; st.boss.transition = 0; st.boss.dying = 0;
  assert.equal(st.bossScars.length, 0);
  NK.bosses.executeAttack(beamSpec({ atX: 640 }));
  finishBeam(e);
  st.boss.hp = 1;
  NK.bosses.damage(20);
  assert.equal(st.bossScars.length, 0, 'beginDeath limpia cicatrices');
  const srcs = {
    bosses: fs.readFileSync(path.join(ROOT, 'js/bosses.js'), 'utf8'),
    director: fs.readFileSync(path.join(ROOT, 'js/director.js'), 'utf8'),
    entities: fs.readFileSync(path.join(ROOT, 'js/entities.js'), 'utf8'),
  };
  assert.ok(srcs.bosses.includes('state.bossScars = []'), 'advancePhase/beginDeath/spawnBoss');
  assert.equal((srcs.director.match(/state\.bossScars = \[\]/g) || []).length, 3,
    'resetRun, recital y rescate');
  assert.ok(srcs.entities.includes('state.bossScars = []'), 'hazardReset');
});

test('16. replay y recitados', () => {
  const e = createEngine(1280, 720);
  const { NK } = setupBattle(e, 'vega', 1280, 720);
  const spec = NK.bosses.replaySpecFor('cicatriz', { x: 500 });
  assert.equal(spec.type, 'beam');
  assert.equal(spec.scarDuration, 2.4);
  assert.notEqual(spec.type, 'ring');
  const m = NK.RECITADOS.find((r) => r.boss === 3);
  assert.ok(m && m.movements.length === 3);
  assert.ok(m.movements.some((movement) => movement.salvos.some((s) => s.type === 'slag')));
});

test('17. uso de los doce sprites del manifiesto', () => {
  const e = createEngine(1280, 720);
  const c = e.contexts[e.contexts.length - 1];
  const cells = [
    ['terrain-hazards', 0, 0], ['terrain-hazards', 1, 0],
    ['terrain-hazards', 2, 0], ['terrain-hazards', 3, 0],
    ['hazards-destructible', 0, 0], ['hazards-destructible', 1, 0],
    ['hazards-destructible', 2, 0], ['hazards-destructible', 3, 0],
    ['bullets-fx', 0, 1], ['bullets-fx', 1, 1], ['bullets-fx', 2, 1], ['bullets-fx', 3, 1],
  ];
  for (const [key, col, row] of cells) {
    c.calls.length = 0;
    e.NK.ui.drawUniversalAtlasCell(c, key, col, row, 0, 0, 64, 1, 0);
    assert.deepEqual(Array.from(c.calls[0].slice(1, 5)), [col * 64, row * 64, 64, 64]);
    assert.equal(c.states[0].smooth, false);
  }
  const doc = fs.readFileSync(path.join(ROOT, 'docs/SPRITE_ATLAS_CELL_MANIFEST.md'), 'utf8');
  for (const name of ['thermal_scar_hot', 'thermal_scar_peak', 'thermal_scar_cooling',
    'thermal_scar_fading', 'slag_block_intact', 'slag_block_cracked', 'slag_block_critical',
    'slag_block_shattered', 'shard_dark', 'shard_ember', 'shard_lance', 'shard_magma']) {
    assert.ok(doc.includes('`' + name + '`'), name);
  }
  const src = fs.readFileSync(path.join(ROOT, 'js/interface.js'), 'utf8');
  for (const key of ['terrain-hazards', 'hazards-destructible', 'bullets-fx']) {
    assert.ok(src.includes("'" + key + "'"), key);
  }
});

test('18. compatibilidad con las seis naves', () => {
  for (const key of ['vega', 'titan', 'specter', 'aurora', 'quasar', 'nova']) {
    const e = createEngine(1280, 720);
    const { NK, st } = setupBattle(e, key, 1280, 720);
    NK.bosses.executeAttack(slagSpec({ count: 1 }));
    const rock = st.bossRocks[0];
    const ship = NK.SHIPS[key];
    const needed = rock.hp;
    for (let i = 0; i < needed; i++) {
      st.bullets.push({ x: rock.x, y: rock.y, vx: 0, vy: 0, r: 3, damage: ship.damage });
      NK.entities.updateBullets(0.016);
    }
    assert.equal(rock.destroyed, true, `${key} hp=${rock && rock.hp} balas=${st.bullets.length} rocas=${st.bossRocks.length}`);
    assert.ok(ship.speed > 0 && ship.fire > 0, key);
    // TTK y tiempo de roca quedan documentados en el informe; no se alteran stats.
  }
});

test('19. regresiones basicas de COLMENA, VIGIA y economia', () => {
  const e = createEngine(1280, 720);
  const { NK, st } = setupBattle(e, 'vega', 1280, 720);
  for (const id of [1, 2]) {
    const def = NK.BOSSES.find((b) => b.id === id);
    assert.ok(def && def.attacks.length >= 2, `jefe ${id}`);
    NK.bosses.spawn(def);
    st.boss.entering = false; st.boss.transition = 0;
    assert.ok(NK.bosses.isHittable());
    for (const spec of def.attacks[0]) NK.bosses.executeAttack(spec);
  }
  assert.ok(NK.GRAFT_LIMIT != null || NK.BOSS_GRAFT_LIMIT != null ||
    fs.readFileSync(path.join(ROOT, 'js/bosses.js'), 'utf8').includes('graftBudget'),
    'limite de injertos preservado');
});

/* ---------- FASE 11.2: altura y relevancia de la escoria ---------- */
test('20. aparicion superior y distribucion en grupos', () => {
  for (const W of [1280, 390]) {
    const e = createEngine(W, 720);
    const { NK, st } = setupBattle(e, 'vega', W, 720);
    NK.bosses.executeAttack(slagSpec({ count: 6 }));
    assert.ok(st.bossRocks.length >= 5, `rocas ${W}`);
    for (const rock of st.bossRocks) {
      assert.ok(rock.y <= 0 && rock.y >= -40, 'aparicion en zona superior');
      assert.ok(rock.fractureFrac >= 0.58 && rock.fractureFrac <= 0.62);
      assert.ok(rock.fractureY > 0 && rock.fractureY < st.H);
      assert.ok(rock.x > 20 && rock.x < W - 20);
    }
    if (W === 1280) {
      const xs = st.bossRocks.map((r) => r.x).sort((a, b) => a - b);
      for (let i = 1; i < xs.length; i++) assert.ok(xs[i] - xs[i - 1] >= 110, 'paso entre grupos');
    }
  }
});

test('21. trayectoria continua sin teletransporte', () => {
  const e = createEngine(1280, 720);
  const { NK, st } = setupBattle(e, 'vega', 1280, 720);
  NK.bosses.executeAttack(slagSpec({ count: 1 }));
  const rock = st.bossRocks[0];
  rock.vx = 0; // sin rebotes laterales para medir el paso de caida pura
  st.invuln = 999;
  const dt = 1 / 60;
  for (let i = 0; i < 90 && !rock.destroyed; i++) {
    const px = rock.x, py = rock.y;
    NK.entities.updateEffects(dt);
    assert.ok(Math.abs(rock.y - py - rock.vy * dt) < 1e-6, 'salto vertical');
    assert.ok(Math.abs(rock.x - px) < 1e-6, 'sin deriva lateral en esta prueba');
  }
});

test('22. aviso critico de 0.4 s antes de fragmentar', () => {
  const e = createEngine(1280, 720);
  const { NK, st } = setupBattle(e, 'vega', 1280, 720);
  NK.bosses.executeAttack(slagSpec({ count: 1 }));
  const rock = st.bossRocks[0];
  st.invuln = 999;
  while (!rock.expiring) NK.entities.updateEffects(1 / 120);
  assert.equal(rock.hp, 1);
  assert.equal(rock.destroyed, false);
  assert.ok(Math.abs(rock.expireTimer - 0.4) < 0.01);
  const c = e.contexts[e.contexts.length - 1]; c.calls.length = 0;
  NK.ui.drawUniversalAtlasCell(c, 'hazards-destructible', 2, 0, 0, 0, 64, 1, 0);
  assert.deepEqual(Array.from(c.calls[0].slice(1, 5)), [128, 0, 64, 64]);
});

test('23. fragmentacion natural entre 58 % y 62 % de H', () => {
  const e = createEngine(1280, 720);
  const { NK, st } = setupBattle(e, 'vega', 1280, 720);
  NK.bosses.executeAttack(slagSpec({ count: 1 }));
  const rock = st.bossRocks[0];
  st.invuln = 999;
  let t = 0;
  while (!rock.destroyed && t < 8) { NK.entities.updateEffects(1 / 120); t += 1 / 120; }
  assert.equal(rock.destroyed, true);
  assert.equal(rock.deathKind, 'expire');
  const ratio = rock.y / st.H;
  assert.ok(ratio >= 0.58 && ratio <= 0.62, `fragmentacion a ${ratio.toFixed(3)}H`);
});

test('24. destruccion voluntaria en la posicion actual', () => {
  const e = createEngine(1280, 720);
  const { NK, st } = setupBattle(e, 'vega', 1280, 720);
  NK.bosses.executeAttack(slagSpec({ count: 1 }));
  const rock = st.bossRocks[0];
  st.invuln = 999;
  while (rock.y < st.H * 0.38) NK.entities.updateEffects(1 / 120);
  const y = rock.y;
  st.boss = null; st.bossActive = false;
  const needed = rock.hp;
  for (let i = 0; i < needed; i++) {
    st.bullets.push({ x: rock.x, y: rock.y, vx: 0, vy: 0, r: 3, damage: 10 });
    NK.entities.updateBullets(1 / 120);
  }
  assert.equal(rock.destroyed, true, `hp=${rock.hp} expiring=${rock.expiring} balas=${st.bullets.length} y=${rock.y.toFixed(1)}`);
  assert.equal(rock.deathKind, 'destroy');
  assert.ok(Math.abs(rock.y - y) < 3, 'sin retraso artificial');
  assert.ok(rock.y < st.H * 0.5, 'no se espera a 0.60H');
  const shards = st.enemyBullets.filter((b) => b.tag === 'esquirla');
  assert.ok(shards.some((b) => b.vy < 0), 'esquirlas laterales/ascedentes');
});

test('25. ninguna roca llega a la zona de la nave', () => {
  const e = createEngine(1280, 720);
  const { NK, st } = setupBattle(e, 'vega', 1280, 720);
  NK.bosses.executeAttack(slagSpec({ count: 6 }));
  st.invuln = 999;
  let t = 0, maxY = 0;
  while (st.bossRocks.some((r) => !r.destroyed) && t < 8) {
    NK.entities.updateEffects(1 / 120); t += 1 / 120;
    for (const r of st.bossRocks) if (!r.destroyed) maxY = Math.max(maxY, r.y);
  }
  assert.ok(maxY < st.H * 0.68, `maxY=${maxY.toFixed(1)}`);
  assert.ok(maxY < st.player.y - 100, 'no alcanza la nave');
});

test('26. comportamiento en ambas fases', () => {
  const def = createEngine(1280, 720).NK.BOSSES.find((b) => b.id === 3);
  for (const phase of [1, 2]) {
    const e = createEngine(1280, 720);
    const { NK, st } = setupBattle(e, 'vega', 1280, 720);
    st.boss.phase = phase;
    st.player.x = 122; // hueco entre rocas para conservar la tanda completa
    NK.bosses.executeAttack(def.attacks[phase - 1].find((a) => a.type === 'slag'));
    const rocks = st.bossRocks;
    assert.equal(rocks.length, phase === 1 ? 6 : 8);
    assert.equal(rocks[0].hp, phase === 1 ? 3 : 4);
    assert.equal(rocks[0].timer, phase === 1 ? 6 : 5);
    st.invuln = 999;
    let t = 0;
    while (rocks.some((r) => !r.destroyed) && t < 8) {
      NK.entities.updateEffects(1 / 120); t += 1 / 120;
    }
    for (const r of rocks) assert.ok(r.y / st.H >= 0.58 && r.y / st.H <= 0.62,
      `fase ${phase} y=${r.y.toFixed(1)} frac=${r.fractureFrac.toFixed(3)} kind=${r.deathKind} timer=${r.timer.toFixed(2)}`);
  }
});

test('27. 1280x720 y pantalla estrecha de 390 px', () => {
  for (const W of [1280, 390]) {
    const e = createEngine(W, 720);
    const { NK, st } = setupBattle(e, 'vega', W, 720);
    NK.bosses.executeAttack(slagSpec({ count: 6 }));
    st.invuln = 999;
    let t = 0;
    while (st.bossRocks.some((r) => !r.destroyed) && t < 8) {
      NK.entities.updateEffects(1 / 120); t += 1 / 120;
    }
    for (const r of st.bossRocks) {
      assert.ok(r.y / st.H >= 0.58 && r.y / st.H <= 0.62, `W=${W}`);
      assert.ok(r.x >= -40 && r.x <= W + 40, `W=${W} trayectoria dentro de camara`);
    }
  }
});

test('28. seis naves siguen pudiendo destruir en la zona central', () => {
  for (const key of ['vega', 'titan', 'specter', 'aurora', 'quasar', 'nova']) {
    const e = createEngine(1280, 720);
    const { NK, st } = setupBattle(e, key, 1280, 720);
    NK.bosses.executeAttack(slagSpec({ count: 1 }));
    const rock = st.bossRocks[0];
    st.invuln = 999;
    while (rock.y < st.H * 0.35) NK.entities.updateEffects(1 / 120);
    st.boss = null; st.bossActive = false;
    const needed = rock.hp;
    const trace = [];
    for (let i = 0; i < needed; i++) {
      st.bullets.push({ x: rock.x, y: rock.y, vx: 0, vy: 0, r: 3, damage: NK.SHIPS[key].damage });
      NK.entities.updateBullets(1 / 120);
      trace.push(`${rock.hp}/${st.bullets.length}`);
    }
    assert.equal(rock.destroyed, true, `${key} hp=${rock.hp} expiring=${rock.expiring} balas=${st.bullets.length} y=${rock.y.toFixed(1)} rocas=${st.bossRocks.length} x=${rock.x.toFixed(1)} trace=${trace.join(',')}`);
    assert.ok(rock.y < st.H * 0.5, `${key} destruida en zona central`);
  }
});

test('29. tope de esquirlas y limpieza tras el ajuste', () => {
  const e = createEngine(1280, 720);
  const { NK, st } = setupBattle(e, 'vega', 1280, 720);
  NK.bosses.executeAttack(slagSpec({ count: 8, hp: 1, shards: 6 }));
  for (const rock of st.bossRocks) {
    st.bullets.push({ x: rock.x, y: rock.y, vx: 0, vy: 0, r: 3, damage: 1 });
  }
  NK.entities.updateBullets(0.016);
  const shards = st.enemyBullets.filter((b) => b.tag === 'esquirla');
  assert.ok(shards.length > 0 && shards.length <= 24);
  NK.entities.hazardReset();
  assert.equal(st.bossRocks.length, 0);
  NK.bosses.executeAttack(slagSpec({ count: 2 }));
  assert.ok(st.bossRocks.length > 0);
  NK.bosses.spawn(NK.BOSSES.find((b) => b.id === 3));
  assert.equal(st.bossRocks.length, 0);
  NK.bosses.executeAttack(slagSpec({ count: 2 }));
  st.boss.entering = false; st.boss.transition = 0; st.boss.dying = 0;
  st.boss.hp = 1; NK.bosses.damage(20);
  assert.equal(st.bossRocks.length, 0, 'beginDeath limpia rocas');
});

test('30. TALADRO congela la X al abrir el aviso', () => {
  const e = createEngine(1280, 720); const { NK, st } = setupBattle(e, 'vega', 1280, 720);
  st.boss.phase = 1;
  for (let i = 0; i < 60 && !st.boss.danmaku; i++) NK.bosses.update(1 / 60);
  for (let i = 0; i < 60 && !(st.boss.danmaku && st.boss.danmaku.warning > 0); i++) NK.bosses.update(1 / 60);
  const dm = st.boss.danmaku;
  assert.equal(dm.warning, 0.9); const locked = dm.targetX;
  st.player.x = 1130;
  for (let i = 0; i < 60; i++) NK.bosses.update(1 / 60);
  assert.equal(st.bossBeams[0].x, locked);
});

test('31. cicatriz enfriada deja de dañar y el limite es dos cicatrices activas', () => {
  const e = createEngine(1280, 720); const { NK, st } = setupBattle(e, 'vega', 1280, 720);
  const scar = { x: st.player.x, halfWidth: 60, born: st.time, until: st.time + 2.4,
    cooling: true, coolingUntil: st.time + .2, hitPlayers: new Set() };
  st.bossScars.push(scar); NK.entities.updateEffects(1 / 60);
  assert.equal(st.bossScars.length, 1); assert.equal(scar.hit, undefined);
  st.time += .21; NK.entities.updateEffects(1 / 60); assert.equal(st.bossScars.length, 0);
  assert.equal(NK.BOSSES.find((b) => b.id === 3).scarLife, 2.4);
});

test('32. Fase 2 ring convierte 45 grados a radianes en el core', () => {
  const core = createEngine(390, 720).NK.DanmakuCore;
  const shots = core.ring({ count: 10, gapAngle: 0, gapWidth: Math.PI / 4, speed: 180 }, { x: 195, y: 100 }, 0);
  assert.ok(shots.length < 10 && shots.length >= 8);
  assert.equal(core.wrapAngle(Math.PI / 4), Math.PI / 4);
});

test('33. Fase 2 mueve la línea y conserva la nave al abrir ruta de 110 px', () => {
  const e = createEngine(390, 720); const { NK, st } = setupBattle(e, 'vega', 390, 720);
  st.boss.phase = 2;
  for (let i = 0; i < 60 && !st.boss.danmaku; i++) NK.bosses.update(1 / 60);
  const dm = st.boss.danmaku; dm.phase = 2; dm.shot = 1; dm.next = 0;
  st.player.x = 55; st.bossScars.push({ x: 180, halfWidth: 30, born: 0, until: 3 });
  const playerX = st.player.x;
  NK.bosses.update(1 / 60);
  assert.equal(st.player.x, playerX);
  assert.equal(dm.warning, 0.9);
  assert.notEqual(dm.targetX, playerX, 'la línea se desplaza antes del aviso');
  assert.ok(dm.targetX - 29 >= 110, `corredor=${dm.targetX - 29} targetX=${dm.targetX}`);
});

test('34. hazards llenos disparan aimedBurst de tres como fallback', () => {
  const e = createEngine(1280, 720); const { NK, st } = setupBattle(e, 'vega', 1280, 720);
  for (let i = 0; i < 60 && !st.boss.danmaku; i++) NK.bosses.update(1 / 60);
  const dm = st.boss.danmaku; dm.warning = .01; dm.targetX = 640;
  st.hazard.strips.push({ center: 250, halfWidth: 80, until: 10 }, { center: 950, halfWidth: 80, until: 10 });
  NK.bosses.update(1 / 60);
  assert.equal(st.enemyBullets.length, 3);
  assert.ok(st.enemyBullets.every((b) => b.core === '#e8e2d2'));
});

test('35. ABISMO predice solo el segundo barreno en cada uno de dos ciclos', () => {
  const e = createEngine(390, 720); const { NK, st } = setupBattle(e, 'vega', 390, 720);
  st.diff = Object.assign({}, NK.DIFFICULTIES.contencion, { key: 'maximo' });
  st.boss.phase = 2;
  for (let i = 0; i < 60 && !st.boss.danmaku; i++) NK.bosses.update(1 / 60);
  const dm = st.boss.danmaku; dm.phase = 2; st.player.vx = 40;
  for (let cycle = 0; cycle < 2; cycle++) {
    const firstX = 100 + cycle * 80;
    st.player.x = firstX; dm.shot = cycle * 2; dm.next = 0; dm.warning = 0;
    NK.bosses.update(1 / 60);
    assert.equal(dm.targetX, firstX, `ciclo ${cycle + 1}: primer barreno sin predicción`);
    st.player.x = firstX + 10; dm.shot = cycle * 2 + 1; dm.next = 0; dm.warning = 0;
    NK.bosses.update(1 / 60);
    assert.equal(dm.targetX, firstX + 10 + 14, `ciclo ${cycle + 1}: segundo barreno predicho`);
    st.player.x += 50;
    assert.equal(dm.targetX, firstX + 24, `ciclo ${cycle + 1}: objetivo fijado`);
  }
});

test('36. firma: las tres líneas no barren y la tercera enfría al iniciar su aviso', () => {
  const e = createEngine(1280, 720); const { NK, st } = setupBattle(e, 'vega', 1280, 720);
  for (let i = 0; i < 60 && !st.boss.danmaku; i++) NK.bosses.update(1 / 60);
  const dm = st.boss.danmaku; dm.phase = 2; dm.signature = true; dm.signatureLeft = 3;
  const strip1 = { center: 250, halfWidth: 30, until: 8 }, strip2 = { center: 950, halfWidth: 30, until: 8 };
  st.hazard.strips.push(strip1, strip2);
  st.bossScars.push({ x: 250, halfWidth: 30, born: 0, until: 4, stripRef: strip1 },
    { x: 950, halfWidth: 30, born: 0, until: 4, stripRef: strip2 });
  dm.shot = 6; dm.next = 0; NK.bosses.update(1 / 60);
  assert.equal(dm.sweep, 0, 'primera línea sin barrido');
  dm.warning = 0; dm.shot = 7; dm.signatureLeft = 2; dm.next = 0; NK.bosses.update(1 / 60);
  assert.equal(dm.sweep, 0, 'segunda línea sin barrido');
  dm.warning = 0; dm.shot = 8; dm.signatureLeft = 1; dm.next = 0;
  NK.bosses.update(1 / 60);
  assert.equal(dm.warning, 0.9, 'tercera línea abrió su aviso');
  assert.equal(dm.sweep, 0, 'tercera línea sin barrido');
  assert.equal(st.bossScars[0].cooling, true);
  assert.equal(st.bossScars[0].coolingUntil, st.time + 0.9);
  assert.equal(st.hazard.strips.includes(strip1), false);
  st.player.x = 250; st.player.shield = 2;
  NK.entities.updateEffects(1 / 60);
  assert.equal(st.player.shield, 2, 'cicatriz enfriada deja de dañar durante el aviso');
  assert.equal(st.bossScars.length, 2);
});

test('37. barrido de borde espera a que termine el haz en Fase 2', () => {
  const e = createEngine(1280, 720); const { NK, st } = setupBattle(e, 'vega', 1280, 720);
  st.boss.phase = 2;
  for (let i = 0; i < 60 && !st.boss.danmaku; i++) NK.bosses.update(1 / 60);
  const dm = st.boss.danmaku; dm.phase = 2; dm.shot = 1; dm.next = 0;
  NK.bosses.update(1 / 60);
  let dt = 1 / 60;
  for (let i = 0; i < 100 && !st.bossWalls.length; i++) {
    st.time += dt; NK.bosses.update(dt); NK.entities.updateEffects(dt);
  }
  assert.ok(st.bossWalls.some((w) => w.kind === 'edge'), 'barrido de borde emitido');
  assert.ok(!st.bossBeams.some((b) => b.time <= b.charge + b.active),
    `haz ya terminado: ${st.bossBeams.map((b) => `${b.time.toFixed(2)}/${b.active}`).join(',')}`);
});

test('38. si no existe ruta válida, segunda línea cae al aimedBurst de tres', () => {
  const e = createEngine(390, 720); const { NK, st } = setupBattle(e, 'vega', 390, 720);
  st.boss.phase = 2;
  for (let i = 0; i < 60 && !st.boss.danmaku; i++) NK.bosses.update(1 / 60);
  const dm = st.boss.danmaku; dm.phase = 2; dm.shot = 1; dm.next = 0;
  st.player.x = 22; st.bossScars.push({ x: 70, halfWidth: 30, born: 0, until: 3 });
  const playerX = st.player.x;
  NK.bosses.update(1 / 60);
  assert.equal(st.player.x, playerX);
  assert.equal(st.enemyBullets.length, 3);
  assert.equal(dm.warning, 0, 'no se emite un aviso de haz imposible');
});

// Medicion informativa: tiempo real hasta romper una roca disparando con el
// ciclo real de updatePlayer + updateBullets (sin tocar las stats de las naves).
console.log('\nTIEMPO REAL DE DESTRUCCION DE ROCA (hp=3, sin mejoras):');
for (const key of ['vega', 'titan', 'specter', 'aurora', 'quasar', 'nova']) {
  const e = createEngine(1280, 720);
  const { NK, st } = setupBattle(e, key, 1280, 720);
  NK.bosses.executeAttack(slagSpec({ count: 1 }));
  const rock = st.bossRocks[0];
  st.player.x = rock.x;
  // Se aparta el jefe para medir solo el tiempo contra la roca (sin que el
  // disparo se consuma antes en el cuerpo de TALADRO).
  st.boss = null; st.bossActive = false;
  e.sandbox.NK.input.isFiring = () => true;
  let t = 0, maxBullets = 0;
  const dt = 1 / 60;
  while (!rock.destroyed && t < 5) {
    NK.entities.updatePlayer(dt);
    NK.entities.updateBullets(dt);
    maxBullets = Math.max(maxBullets, st.bullets.length);
    t += dt;
  }
  console.log(`  ${key.padEnd(8)} -> ${t.toFixed(2)} s (cadencia ${NK.SHIPS[key].fire} s, balas=${maxBullets}, roca=${rock.x.toFixed(0)},${rock.y.toFixed(0)}, hp=${rock.hp})`);
}

console.log('\nFRAGMENTACION NATURAL (sin disparos, 1280x720):');
const cfgDef = createEngine(1280, 720).NK.BOSSES.find((b) => b.id === 3);
for (const phase of [1, 2]) {
  const e = createEngine(1280, 720);
  const { NK, st } = setupBattle(e, 'vega', 1280, 720);
  st.boss.phase = phase; st.player.x = 122; st.invuln = 999;
  NK.bosses.executeAttack(cfgDef.attacks[phase - 1].find((a) => a.type === 'slag'));
  const rocks = st.bossRocks.slice();
  let t = 0;
  while (rocks.some((r) => !r.destroyed) && t < 8) { NK.entities.updateEffects(1 / 120); t += 1 / 120; }
  const avg = rocks.reduce((s, r) => s + r.y / st.H, 0) / rocks.length;
  console.log(`  fase ${phase} -> ${(avg * 100).toFixed(1)} % de H en promedio, ${t.toFixed(2)} s, ${rocks.length} rocas`);
}

console.log(`\nRESULTADO: ${passed}/38`);
if (passed !== 38) process.exitCode = 1;
