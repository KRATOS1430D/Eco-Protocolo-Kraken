/* ============================================================
   Eco - Protocolo Kraken
   Arnes de verificacion: kit modular de laseres, muros y cicatrices.
   - Los 5 atlas nuevos existen con las dimensiones declaradas.
   - El dibujo 3-slice nunca escala pixeles y apaga el suavizado.
   - El rail de aviso y el haz activo coinciden con beam.width.
   - La hitbox del haz, el barrido por segmento y el hueco de plate_wall.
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
    calls: [], states: [], flags: [], fillRects: [], saveCount: 0, restoreCount: 0,
    save() { this.flags.push({}); this.saveCount++; },
    restore() { this.flags.pop(); this.restoreCount++; },
    drawImage() {
      this.calls.push(Array.from(arguments));
      const top = this.flags[this.flags.length - 1] || {};
      this.states.push({ smooth: top.smooth, alpha: top.alpha });
    },
    fillRect(x, y, w, h) { this.fillRects.push([x, y, w, h]); },
    translate: noop, rotate: noop, scale: noop, beginPath: noop, closePath: noop,
    fill: noop, stroke: noop, clearRect: noop, fillText: noop,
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
  for (const file of ['js/rng.js', 'js/config.js', 'js/core.js', 'js/assets.js',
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
  for (const key of Object.values(sandbox.NK.ui.laserKit.atlases)) {
    const img = sandbox.NK.ui.spriteAtlasImage(key);
    if (img) img.__krakenDecoded = true;
  }
  return { sandbox, NK: sandbox.NK, contexts };
}

function setupBattle(engine, shipKey, W, H) {
  const { NK } = engine;
  const st = NK.state;
  st.W = W; st.H = H; st.viewW = W; st.viewH = H;
  st.mode = 'playing'; st.runMode = 'campaign'; st.nodeIndex = 6; st.cycle = 1;
  st.diff = NK.DIFFICULTIES.contencion;
  st.time = 0; st.hitstop = 0; st.invuln = 0; st.slowFactor = 1;
  st.focus = false; st.ship = NK.SHIPS[shipKey];
  st.buffs = { rapid: 0, triple: 0, pierce: 0, overdrive: 0, echo: 0, mirror: 0, aim: 0,
    drone: 0, chain: 0, nacre: 0, mucus: 0 };
  st.buffRanks = {};
  st.enemies = []; st.bullets = []; st.enemyBullets = []; st.bossBeams = [];
  st.bossCysts = []; st.bossRocks = []; st.bossScars = []; st.bossHooks = [];
  st.bossWalls = []; st.hazard = { lanes: [], strips: [] };
  st.particles = []; st.signalMarks = []; st.powerups = [];
  st.runHits = 0; st.shield = 2;
  NK.entities.startPlayer();
  st.player.x = Math.round(W * 0.5); st.player.y = H - 90;
  st.player.shield = 2; st.player.r = NK.SHIPS[shipKey].radius;
  st.lives = 3; st.maxShield = 2;
  const def = NK.BOSSES.find((b) => b.id === 7);
  NK.bosses.spawn(def);
  st.boss.entering = false; st.boss.transition = 0; st.boss.dying = 0;
  st.boss.x = Math.round(W / 2); st.boss.y = H * 0.25;
  st.bossScars = [];
  return { NK, st, def, boss: st.boss };
}

function pngSize(file) {
  const b = fs.readFileSync(file);
  assert.equal(b.toString('hex', 0, 8), '89504e470d0a1a0a', 'firma PNG invalida: ' + file);
  return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
}

/* ---------- pruebas ---------- */
test('1. los cinco atlas existen y miden lo declarado', () => {
  const expected = {
    'laser-thin-4f.png': [64, 64],
    'laser-beam-crimson-4f.png': [128, 64],
    'laser-wall-hazard-4f.png': [256, 64],
    'laser-telegraph-rail-4f.png': [64, 64],
    'laser-scar-thermal-4f.png': [128, 64],
  };
  for (const [name, [w, h]] of Object.entries(expected)) {
    const size = pngSize(path.join(ROOT, 'assets', 'sprites', 'atlases', name));
    assert.equal(size.w, w, name); assert.equal(size.h, h, name);
  }
});

test('2. 3-slice sin escalado y con suavizado apagado', () => {
  const e = createEngine(1280, 720);
  const c = e.contexts[e.contexts.length - 1];
  const atlas = { complete: true, naturalWidth: 128, naturalHeight: 64, __krakenDecoded: true };
  assert.equal(e.NK.ui.laserKit.drawTiledBeam3Slice(c, atlas, 0, 100, 0, 50, 300, 8), true);
  assert.ok(c.calls.length > 0);
  for (const call of c.calls) {
    assert.equal(call[7], call[3], 'ancho destino == ancho fuente');
    assert.equal(call[8], call[4], 'alto destino == alto fuente');
  }
  assert.ok(c.states.every((s) => s.smooth === false), 'imageSmoothingEnabled = false');
});

test('3. rail de aviso en los dos bordes exactos de la hitbox', () => {
  const e = createEngine(1280, 720);
  const c = e.contexts[e.contexts.length - 1];
  const beam = { x: 500, width: 40, charge: 1, active: .4, time: .5, sweep: 0 };
  e.NK.ui.laserKit.drawBossBeamSprite(c, beam, { H: 720 }, 1);
  let min = Infinity, max = -Infinity;
  for (const call of c.calls) { min = Math.min(min, call[5]); max = Math.max(max, call[5] + call[7]); }
  assert.equal(min, 480);
  assert.equal(max, 520);
});

test('4. haz activo: ancho visual == beam.width y nucleo de 2 px', () => {
  const e = createEngine(1280, 720);
  const c = e.contexts[e.contexts.length - 1];
  const beam = { x: 500, width: 40, charge: 1, active: .4, time: 1.1, sweep: 0 };
  e.NK.ui.laserKit.drawBossBeamSprite(c, beam, { H: 720 }, 1);
  let min = Infinity, max = -Infinity;
  for (const call of c.calls) { min = Math.min(min, call[5]); max = Math.max(max, call[5] + call[7]); }
  assert.equal(min, 480);
  assert.equal(max, 520);
  assert.ok(c.fillRects.some((r) => r[0] === 499 && r[2] === 2), 'nucleo #fff8ea de 2 px');
});

test('5. hitbox del haz en el borde exacto', () => {
  const e = createEngine(1280, 720);
  const { NK, st } = setupBattle(e, 'vega', 1280, 720);
  NK.entities.spawnBossBeam(640, 64, 0.1, 0.5);
  const beam = st.bossBeams[0];
  const half = 64 / 2 + st.player.r * 0.6;
  beam.time = 0.101;
  NK.players.local().invuln = 0; st.invuln = 0;
  st.player.x = 640 + half - 0.5;
  const before = st.runHits;
  NK.entities.updateEffects(0.001);
  assert.equal(st.runHits, before + 1, 'dentro de la hitbox');
  NK.players.local().invuln = 0; st.invuln = 0;
  st.player.x = 640 + half + 0.5;
  NK.entities.updateEffects(0.001);
  assert.equal(st.runHits, before + 1, 'fuera de la hitbox');
});

test('6. barrido evaluado como segmento, no como punto', () => {
  const e = createEngine(1280, 720);
  const { NK, st } = setupBattle(e, 'vega', 1280, 720);
  NK.entities.spawnBossBeam(640, 2, 0.1, 0.5, 300);
  const beam = st.bossBeams[0];
  beam.time = 0.101;
  st.player.x = 641; // el haz salta de 640 a 652: antes quedaba fuera
  NK.players.local().invuln = 0; st.invuln = 0;
  const before = st.runHits;
  NK.entities.updateEffects(0.04);
  assert.ok(beam.x > 650, 'el haz se movio');
  assert.equal(st.runHits, before + 1);
});

test('7. plate_wall: el hueco dibujado coincide con la colision (±width/4)', () => {
  const e = createEngine(1280, 720);
  const { NK, st } = setupBattle(e, 'vega', 1280, 720);
  NK.bosses.executeAttack({ type: 'plate_wall', lanes: [0, 1] });
  const wall = st.bossWalls.find((w) => !w.kind);
  assert.ok(wall);
  wall.hatch = 0; wall.active = true; wall.life = 5;
  const gap = wall.gapX, safeHalf = wall.width / 4;
  NK.players.local().invuln = 0; st.invuln = 0;
  st.player.x = gap + safeHalf - 1;
  const before = st.runHits;
  NK.entities.updateEffects(0.016);
  assert.equal(st.runHits, before, 'dentro del hueco seguro');
  NK.players.local().invuln = 0; st.invuln = 0;
  st.player.x = gap + safeHalf + 1;
  NK.entities.updateEffects(0.016);
  assert.equal(st.runHits, before + 1, 'fuera del hueco seguro');
});

test('8. contratos de fuente: cicatriz visible, sin estiramiento, hueco y aviso planificado', () => {
  const src = fs.readFileSync(path.join(ROOT, 'js/interface.js'), 'utf8');
  assert.ok(src.includes('for (const scar of st.bossScars)'), 'drawWorld pinta bossScars');
  assert.ok(src.includes("laserAtlas('scar')"), 'usa laser-scar-thermal');
  assert.ok(!src.includes('max(beam.width * .5, 18)'), 'sin el ancho visual antiguo');
  assert.ok(src.includes('w.gapX - w.width / 4'), 'hueco dibujado = colision');
  const bosses = fs.readFileSync(path.join(ROOT, 'js/bosses.js'), 'utf8');
  assert.ok(bosses.includes('plannedX'), 'fireBeam usa la columna planificada');
  assert.ok(bosses.includes('planBossBeam(spec)'), 'el scheduler valida antes del aviso');
  const css = fs.readFileSync(path.join(ROOT, 'css/game.css'), 'utf8');
  assert.ok(css.includes('.boss-hud{position:fixed;z-index:3;top:70px;'), 'barra de jefe despejada del sprite');
});

console.log(`\nRESULTADO: ${passed}/8`);
