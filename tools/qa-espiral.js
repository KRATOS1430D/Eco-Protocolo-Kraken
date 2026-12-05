/* ============================================================
   Eco - Protocolo Kraken
   Arnes de verificacion: ESPIRAL (M4 costura viva, dos corrientes)
   Ejecuta funciones reales del motor con DOM simulado.
   ============================================================ */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');
const TOTAL = 26;
let passed = 0;
function test(name, fn) { fn(); passed += 1; console.log(`PASS: ${name}`); }

function drawCtx() {
  const noop = () => {};
  const c = {
    calls: [], flags: [], saveCount: 0, restoreCount: 0,
    path: [], strokePaths: [], fillPaths: [], lastFillPath: null, lastStrokePath: null,
    save() { this.flags.push({}); this.saveCount++; },
    restore() { this.flags.pop(); this.restoreCount++; },
    drawImage() { this.calls.push(Array.from(arguments)); },
    beginPath() { this.path = []; },
    moveTo(x, y) { this.path.push(['M', x, y]); },
    lineTo(x, y) { this.path.push(['L', x, y]); },
    closePath() { this.path.push(['Z']); },
    fill() { this.lastFillPath = this.path.slice(); this.fillPaths.push(this.path.slice()); },
    stroke() { this.lastStrokePath = this.path.slice(); this.strokePaths.push(this.path.slice()); },
    translate: noop, rotate: noop, scale: noop,
    fillRect: noop, clearRect: noop, fillText: noop,
    arc: noop, ellipse: noop, rect: noop, clip: noop,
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
    'js/entities.js', 'js/bosses.js', 'js/director.js', 'js/interface.js']) {
    vm.runInContext(fs.readFileSync(path.join(ROOT, file), 'utf8'), sandbox, { filename: file });
  }
  sandbox.NK.audio = new Proxy({ silenceInfo: () => null }, {
    get: (t, k) => (k in t ? t[k] : noop),
  });
  sandbox.NK.input = { movement: () => ({ x: 0, y: 0 }), isFocus: () => false, isFiring: () => false };
  for (const key of sandbox.NK.ui.universalAtlases.keys) {
    const img = sandbox.NK.ui.spriteAtlasImage(key);
    if (img) img.__krakenDecoded = true;
  }
  return { sandbox, NK: sandbox.NK, contexts };
}

function setupBoss(engine, W, H, shipKey) {
  const { NK } = engine;
  const st = NK.state;
  st.W = W; st.H = H; st.viewW = W; st.viewH = H;
  st.mode = 'playing'; st.runMode = 'campaign'; st.nodeIndex = 3; st.cycle = 1;
  st.diff = NK.DIFFICULTIES.contencion;
  st.time = 0; st.invuln = 999; st.lives = 99; st.slowFactor = 1;
  st.ship = NK.SHIPS[shipKey || 'vega'];
  st.buffs = { rapid: 0, triple: 0, pierce: 0, overdrive: 0, echo: 0, mirror: 0, aim: 0,
    drone: 0, chain: 0, nacre: 0, mucus: 0 };
  st.buffRanks = {};
  st.enemies = []; st.bullets = []; st.enemyBullets = []; st.bossBeams = [];
  st.bossCysts = []; st.bossRocks = []; st.bossScars = []; st.bossHooks = [];
  st.bossWalls = []; st.hazard = { lanes: [], strips: [] };
  st.particles = []; st.signalMarks = []; st.powerups = [];
  NK.entities.startPlayer();
  st.player.x = W * 0.5; st.player.y = H - 90;
  st.player.shield = 2;
  NK.bosses.spawn(NK.BOSSES.find((b) => b.id === 4));
  st.boss.entering = false; st.boss.transition = 0; st.boss.dying = 0;
  st.boss.x = W * 0.5; st.boss.y = H * 0.25;
  return { NK, st, boss: st.boss, def: st.boss.def };
}

function tick(e, dt) { e.NK.state.time += dt; e.NK.bosses.updateSeam(dt); }
function advance(e, seconds, dt) {
  const step = dt || 1 / 60;
  const n = Math.ceil(seconds / step);
  for (let i = 0; i < n; i++) tick(e, step);
}
function geom(e) { return e.NK.bosses.seamGeometry('real'); }
function near(a, b, eps) { return Math.abs(a - b) <= (eps == null ? 1e-6 : eps); }
function wallX(g, d, side) { return g.centerAt(d) + side * g.hwAt(d); }
function moveBullets(st, dt) {
  for (const b of st.enemyBullets) { b.x += b.vx * dt; b.y += b.vy * dt; }
}
function setPhase(boss, ph) {
  const s = boss.spiralSeam.real;
  s.phaseU = ph;
  s.phase = ph;
  s.phaseHistory = [{ t: s.t, ph: ph }];
  s.hwHistory = [{ t: s.t, hw: s.hw }];
}

/* ---------- pruebas M4: dos corrientes y un canal ---------- */
test('1. inicializacion: dos corrientes, sin senuelo', () => {
  const e = createEngine(1280, 720);
  const { boss } = setupBoss(e, 1280, 720);
  assert.ok(boss.spiralSeam, 'costura creada al invocar a ESPIRAL');
  assert.ok(boss.spiralSeam.real);
  assert.equal(boss.spiralSeam.decoy, undefined, 'sin senuelo');
  const g = geom(e);
  assert.ok(g);
  assert.equal(g.real, true);
  assert.ok(near(g.centerAt(0), boss.x, 1e-9), 'las corrientes nacen en la boca');
  assert.ok(g.hw >= 45 && g.hw <= 66, `mitad ${g.hw}`);
});

test('2. una sola fuente de geometria', () => {
  const e = createEngine(1280, 720);
  const { NK, boss } = setupBoss(e, 1280, 720);
  boss.spiralSeam.real.phase = 0.7;
  tick(e, 1 / 60);
  const g = geom(e);
  assert.equal(NK.bosses.seamGeometry('decoy'), null);
  for (const d of [0, g.dRef, g.dBottom]) {
    assert.ok(near(g.leftAt(d), g.centerAt(d) - g.hwAt(d), 1e-9));
    assert.ok(near(g.rightAt(d), g.centerAt(d) + g.hwAt(d), 1e-9));
  }
  assert.ok(near(g.centerAt(0), boss.x, 1e-9));
});

test('3. geometria independiente de la posicion del jugador', () => {
  const e = createEngine(1280, 720);
  const { st, boss } = setupBoss(e, 1280, 720);
  boss.spiralSeam.real.phase = 0.55;
  tick(e, 1 / 60);
  const base = geom(e);
  const c0 = base.centerAt(base.dRef);
  const h0 = base.hwAt(base.dRef);
  const w0 = base.hw;
  for (const y of [720 * 0.35, 720 * 0.55, 720 * 0.75, 720 * 0.92]) {
    st.player.y = y;
    const g = geom(e);
    assert.ok(near(g.centerAt(g.dRef), c0, 1e-9));
    assert.ok(near(g.hwAt(g.dRef), h0, 1e-9));
    assert.ok(near(g.hw, w0, 1e-9));
  }
});

test('4. movimiento continuo sin saltos (10 s)', () => {
  const e = createEngine(1280, 720);
  setupBoss(e, 1280, 720);
  let prev = null, maxJump = 0, minC = Infinity, maxC = -Infinity;
  for (let i = 0; i < 600; i++) {
    tick(e, 1 / 60);
    const g = geom(e);
    const c = g.cRef;
    if (prev != null) maxJump = Math.max(maxJump, Math.abs(c - prev));
    prev = c;
    minC = Math.min(minC, c); maxC = Math.max(maxC, c);
  }
  assert.ok(maxC - minC > 100, `recorrido ${(maxC - minC).toFixed(1)}`);
  assert.ok(maxJump < 8, `salto maximo ${maxJump.toFixed(2)}`);
});

test('5. independencia del FPS', () => {
  const a = createEngine(1280, 720);
  const b = createEngine(1280, 720);
  setupBoss(a, 1280, 720);
  setupBoss(b, 1280, 720);
  advance(a, 6, 1 / 30);
  advance(b, 6, 1 / 120);
  assert.ok(Math.abs(geom(a).cRef - geom(b).cRef) < 8,
    `centro ${geom(a).cRef.toFixed(2)} vs ${geom(b).cRef.toFixed(2)}`);
  assert.ok(Math.abs(geom(a).hw - geom(b).hw) < 0.01);
});

test('6. anchura util en 390 y 1280 px', () => {
  for (const [W, lo, hi] of [[390, 90, 110], [1280, 110, 150]]) {
    const e = createEngine(W, 720);
    setupBoss(e, W, 720);
    advance(e, 5);
    const g = geom(e);
    const width = 2 * g.hw;
    assert.ok(width >= lo - 1e-6 && width <= hi + 1e-6, `W=${W} ancho ${width}`);
  }
});

test('7. la anchura no crece con la profundidad', () => {
  for (const W of [390, 1280]) {
    const e = createEngine(W, 720);
    setupBoss(e, W, 720);
    advance(e, 3);
    const g = geom(e);
    const widths = [0, g.dRef, g.dBottom].map((d) => 2 * g.hwAt(d));
    assert.ok(Math.max(...widths) - Math.min(...widths) < 0.5,
      `W=${W} anchos ${widths.map((w) => w.toFixed(2)).join('/')}`);
  }
});

test('8. el canal permanece en la zona jugable', () => {
  for (const W of [390, 1280]) {
    const e = createEngine(W, 720);
    setupBoss(e, W, 720);
    for (let i = 0; i < 600; i++) {
      tick(e, 1 / 60);
      const g = geom(e);
      for (const d of [0, g.dRef, g.dBottom]) {
        assert.ok(g.leftAt(d) >= -0.5, `W=${W} borde izq ${g.leftAt(d)}`);
        assert.ok(g.rightAt(d) <= W + 0.5, `W=${W} borde der ${g.rightAt(d)}`);
      }
    }
  }
});

test('9. emision: dos paredes con la misma velocidad horizontal', () => {
  const e = createEngine(1280, 720);
  const { NK, st, boss } = setupBoss(e, 1280, 720);
  st.enemyBullets = [];
  NK.bosses.executeAttack({ type: 'spiral', speed: 220, tone: 2 });
  const g = geom(e);
  assert.equal(st.enemyBullets.length, 2, 'una pareja por emision');
  const [b1, b2] = st.enemyBullets;
  assert.ok(near(b1.vx, b2.vx, 1e-9), 'misma vx');
  assert.ok(near(b1.vy, b2.vy, 1e-9), 'misma vy');
  assert.ok(near(b1.x, boss.x - g.hw, 1e-9), 'borde izquierdo');
  assert.ok(near(b2.x, boss.x + g.hw, 1e-9), 'borde derecho');
  assert.ok(near(b1.y, g.y0, 1e-9));
  assert.equal(b1.tag, 'costura');
  assert.equal(b1.seamSign, -1);
  assert.equal(b2.seamSign, 1);
});

test('10. los proyectiles siguen exactamente las paredes', () => {
  const e = createEngine(1280, 720);
  const { NK, st, boss } = setupBoss(e, 1280, 720);
  st.enemyBullets = [];
  NK.bosses.executeAttack({ type: 'spiral', speed: 220, tone: 2 });
  for (let i = 0; i < 90; i++) {
    tick(e, 1 / 60);
    moveBullets(st, 1 / 60);
    const g = geom(e);
    for (const b of st.enemyBullets) {
      const d = b.y - g.y0;
      if (d < 0 || d > g.dBottom) continue;
      const expected = g.centerAt(d) + b.seamSign * g.hwAt(d);
      assert.ok(Math.abs(b.x - expected) < 0.6,
        `frame ${i}: bala ${b.x.toFixed(2)} vs pared ${expected.toFixed(2)}`);
    }
  }
});

test('11. ningun proyectil dentro del pasillo', () => {
  const e = createEngine(1280, 720);
  const { NK, st } = setupBoss(e, 1280, 720);
  st.enemyBullets = [];
  NK.bosses.executeAttack({ type: 'spiral', speed: 220, tone: 2 });
  for (let i = 0; i < 60; i++) {
    tick(e, 1 / 60);
    moveBullets(st, 1 / 60);
    const g = geom(e);
    for (const b of st.enemyBullets) {
      const d = b.y - g.y0;
      if (d < 0 || d > g.dBottom) continue;
      const off = Math.abs(b.x - g.centerAt(d));
      assert.ok(Math.abs(off - g.hwAt(d)) < 0.6, `bala a ${off} del centro`);
    }
  }
});

test('12. pared continua: la nave no puede cruzar entre proyectiles', () => {
  const e = createEngine(1280, 720);
  const { NK, st, boss } = setupBoss(e, 1280, 720);
  const g = geom(e);
  const spacing = g.vy * 0.05;
  assert.ok(spacing <= 22, `separacion vertical ${spacing.toFixed(1)} px`);
  assert.ok(2 * g.hw > spacing, 'el hueco es mayor que la separacion de la pared');
});

test('13. ventana del EJE CENTRAL ligada a la alineacion real', () => {
  const e = createEngine(1280, 720);
  const { boss } = setupBoss(e, 1280, 720);
  let windows = 0, wasOpen = false;
  for (let i = 0; i < 720; i++) {
    tick(e, 1 / 60);
    const g = geom(e);
    if (g.weakOpen && !wasOpen) windows += 1;
    wasOpen = g.weakOpen;
    if (g.weakOpen) {
      assert.ok(g.aligned, 'la senal no puede abrirse sin alineacion');
      assert.ok(Math.abs(g.cRef - boss.x) <= 26.001, `cRef ${g.cRef}`);
    }
  }
  assert.ok(windows >= 1, 'la ventana ocurre al menos una vez en 12 s');
});

test('14. el piloto debe estar dentro del canal', () => {
  const e = createEngine(1280, 720);
  const { st, boss } = setupBoss(e, 1280, 720);
  boss.spiralSeam.real.phase = 0.4;
  tick(e, 1 / 60);
  const g = geom(e);
  const d = g.dRef;
  st.player.y = g.y0 + d;
  st.player.x = g.centerAt(d);
  assert.equal(geom(e).playerInSeam, true);
  st.player.x = g.centerAt(d) + g.hwAt(d) + 5;
  assert.equal(geom(e).playerInSeam, false);
  st.player.x = g.centerAt(d) + g.hwAt(d) - (st.ship.radius + 2);
  assert.equal(geom(e).playerInSeam, true, 'la nave cabe junto al borde');
});

test('15. dano debil solo en la ventana y dentro del canal', () => {
  const e = createEngine(1280, 720);
  const { NK, st, boss } = setupBoss(e, 1280, 720);
  const s = boss.spiralSeam.real;
  // Alineado: fase 0 -> sin(0)=0.
  setPhase(boss, 0);
  tick(e, 1 / 60);
  let g = geom(e);
  assert.equal(g.aligned, true);
  st.player.y = g.y0 + g.dRef;
  st.player.x = g.centerAt(g.dRef);
  let b = { x: boss.x, y: boss.y, vx: 0, vy: -600, r: 3 };
  assert.equal(NK.bosses.hitTest(b), true);
  assert.equal(b.weakHit, true, 'bonus concedido con alineacion y dentro');
  // Fuera del canal, misma ventana.
  st.player.x = g.centerAt(g.dRef) + g.hwAt(g.dRef) + 10;
  b = { x: boss.x, y: boss.y, vx: 0, vy: -600, r: 3 };
  NK.bosses.hitTest(b);
  assert.equal(b.weakHit, false, 'fuera del canal no hay bonus');
  // Desalineado, dentro del canal.
  setPhase(boss, Math.PI / 2);
  tick(e, 1 / 60);
  g = geom(e);
  assert.equal(g.aligned, false);
  st.player.y = g.y0 + g.dRef;
  st.player.x = g.centerAt(g.dRef);
  b = { x: boss.x, y: boss.y, vx: 0, vy: -600, r: 3 };
  NK.bosses.hitTest(b);
  assert.equal(b.weakHit, false, 'sin alineacion no hay bonus');
});

test('16. fase 2: mismo canal, sin senuelo y sin ataques que ensucien el hueco', () => {
  const e = createEngine(1280, 720);
  const { NK, st, boss, def } = setupBoss(e, 1280, 720);
  const w1 = 2 * geom(e).hw;
  st.boss.hp = st.boss.maxHp * 0.49;
  NK.bosses.update(1 / 60);
  assert.equal(boss.phase, 2);
  boss.transition = 0;
  assert.equal(boss.spiralSeam.decoy, undefined);
  assert.ok(near(2 * geom(e).hw, w1, 1e-6), 'misma anchura base');
  assert.ok(!def.attacks[0].some((a) => a.type === 'aimed'), 'fase 1 sin aimed');
  assert.ok(def.attacks[1].some((a) => a.type === 'reverse_spiral'), 'fase 2 invierte');
  assert.ok(def.attacks[1].some((a) => a.type === 'curva_cerrada'), 'fase 2 puede cerrar');
});

test('17. nudo inverso: aviso previo y giro continuo', () => {
  const e = createEngine(1280, 720);
  const { NK, st, boss } = setupBoss(e, 1280, 720);
  st.boss.hp = st.boss.maxHp * 0.49;
  NK.bosses.update(1 / 60);
  boss.transition = 0;
  const s = boss.spiralSeam.real;
  const dir0 = s.dirTarget;
  NK.bosses.executeAttack({ type: 'reverse_spiral', duration: 3.5 });
  assert.ok(s.reverseWarn > 0, 'aviso activo');
  let prev = geom(e).cRef;
  for (let i = 0; i < 40; i++) {
    tick(e, 1 / 60);
    const now = geom(e).cRef;
    assert.ok(Math.abs(now - prev) < 8, 'sin salto durante el aviso');
    prev = now;
  }
  assert.equal(s.dirTarget, dir0, 'aun no invierte');
  advance(e, 0.8);
  assert.equal(s.dirTarget, -dir0, 'invierte tras el aviso');
  assert.ok(s.dir < 0.99, 'la direccion se aproxima sin teletransporte');
});

test('18. curva cerrada: estrecha y restaura sin bajar del minimo', () => {
  const e = createEngine(1280, 720);
  const { NK, st, boss } = setupBoss(e, 1280, 720);
  st.boss.hp = st.boss.maxHp * 0.49;
  NK.bosses.update(1 / 60);
  boss.transition = 0;
  const s = boss.spiralSeam.real;
  const w0 = 2 * geom(e).hw;
  NK.bosses.executeAttack({ type: 'curva_cerrada', duration: 1.8 });
  assert.ok(s.narrowWarn > 0, 'aviso de cierre');
  advance(e, 0.95);
  assert.ok(s.narrowTimer > 0, 'cierre activo');
  const wNarrow = 2 * geom(e).hw;
  assert.ok(wNarrow < w0, `cierra ${wNarrow} < ${w0}`);
  assert.ok(wNarrow >= 90 - 1e-6, `minimo ${wNarrow}`);
  advance(e, 0.5);
  const wFull = 2 * geom(e).hw;
  assert.ok(wFull <= 116.2 + 1e-6 && wFull >= 116.1 - 1e-6, `cierre pleno ${wFull}`);
  advance(e, 1.8);
  assert.equal(s.narrowTimer, 0);
  assert.equal(s.narrowAmt, 0);
  assert.ok(near(2 * geom(e).hw, w0, 1e-6), 'restaura');
});

test('19. limpieza al morir el jefe', () => {
  const e = createEngine(1280, 720);
  const { NK, st, boss } = setupBoss(e, 1280, 720);
  st.boss.entering = false; st.boss.transition = 0; st.boss.dying = 0;
  st.boss.hp = 1;
  NK.bosses.damage(20);
  assert.equal(boss.spiralSeam, null);
  assert.equal(NK.bosses.seamGeometry('real'), null);
});

test('20. limpieza al reiniciar, director y replay', () => {
  const e = createEngine(1280, 720);
  const { NK, st, boss } = setupBoss(e, 1280, 720);
  NK.entities.hazardReset();
  assert.equal(boss.spiralSeam, null);
  NK.bosses.spawn(NK.BOSSES.find((b) => b.id === 4));
  assert.ok(st.boss.spiralSeam);
  const director = fs.readFileSync(path.join(ROOT, 'js/director.js'), 'utf8');
  assert.equal((director.match(/state\.boss\.spiralSeam = null/g) || []).length, 3);
  const spec = NK.bosses.replaySpecFor('costura', { x: 500 });
  assert.equal(spec.type, 'spiral');
  assert.equal(spec.seamReplay, true);
  assert.notEqual(spec.type, 'ring');
});

test('21. seis naves caben en el canal (390 y 1280 px)', () => {
  for (const W of [390, 1280]) {
    for (const key of ['vega', 'titan', 'specter', 'aurora', 'quasar', 'nova']) {
      const e = createEngine(W, 720);
      const { NK, st, boss } = setupBoss(e, W, 720, key);
      advance(e, 1);
      const g = geom(e);
      const width = 2 * g.hw;
      assert.ok(width >= st.ship.radius * 2 + 8,
        `${key}@${W}: ${width.toFixed(1)} px para radio ${st.ship.radius}`);
      st.player.y = g.y0 + g.dRef;
      st.player.x = g.centerAt(g.dRef);
      const b = { x: boss.x, y: boss.y, vx: 0, vy: -600, r: 3 };
      NK.bosses.hitTest(b);
      assert.equal(typeof b.weakHit, 'boolean', `${key} sin excepciones`);
    }
  }
});

test('22. sin efectos sobre VIGIA, COLMENA ni TALADRO', () => {
  const e = createEngine(1280, 720);
  const { NK, st } = setupBoss(e, 1280, 720);
  for (const id of [1, 2, 3]) {
    const def = NK.BOSSES.find((b) => b.id === id);
    st.nodeIndex = id - 1;
    NK.bosses.spawn(def);
    st.boss.entering = false; st.boss.transition = 0; st.boss.dying = 0;
    assert.equal(st.boss.spiralSeam, null, `jefe ${id} sin costura`);
    for (const spec of def.attacks[0]) NK.bosses.executeAttack(spec);
    assert.equal(st.boss.spiralSeam, null, `jefe ${id} no crea M4`);
    assert.equal(NK.bosses.seamGeometry('real'), null);
  }
});

test('23. dibujo: sin triangulo, dos bordes curvas y brillo solo alineado', () => {
  const e = createEngine(1280, 720);
  const { NK, st, boss } = setupBoss(e, 1280, 720);
  boss.spiralSeam.real.phase = 0.9;
  setPhase(boss, 0.9);
  tick(e, 1 / 60);
  const g = geom(e);
  const c = e.contexts[0];
  c.calls.length = 0; c.strokePaths.length = 0; c.fillPaths.length = 0;
  c.saveCount = 0; c.restoreCount = 0;
  NK.ui.drawSpiralSeam(c, st);
  assert.equal(c.fillPaths.length, 0, 'no se rellena el pasillo');
  assert.equal(c.saveCount, c.restoreCount, 'save/restore balanceados');
  assert.equal(c.strokePaths.length, 2, 'dos bordes');
  for (const side of [-1, 1]) {
    const sp = c.strokePaths[side < 0 ? 0 : 1];
    assert.equal(sp[0][0], 'M');
    assert.ok(near(sp[0][1], g.centerAt(0) + side * g.hwAt(0), 0.001));
    assert.ok(near(sp[0][2], g.y0, 0.001));
    const last = sp[sp.length - 1];
    assert.ok(near(last[1], g.centerAt(g.dBottom) + side * g.hwAt(g.dBottom), 0.001));
    assert.ok(near(last[2], g.y0 + g.dBottom, 0.001));
  }
  const glow = c.calls.filter((call) => call[7] === 64 && near(call[5], boss.x - 32, 0.001));
  if (g.weakOpen) assert.ok(glow.length >= 1, 'brillo del nucleo alineado');
  else assert.equal(glow.length, 0, 'sin brillo cuando el nucleo esta cerrado');
});

test('24. el borde es curvo, no un rayo recto', () => {
  const e = createEngine(1280, 720);
  const { boss } = setupBoss(e, 1280, 720);
  // Avanzar hasta que el canal tenga deriva clara y el historial cubra la
  // profundidad de referencia (al inicio aun no han nacido esas balas).
  let g = geom(e);
  for (let i = 0; i < 600 && Math.abs(g.cRef - boss.x) < 40; i++) {
    tick(e, 1 / 60);
    g = geom(e);
  }
  const top = g.leftAt(0);
  const mid = g.leftAt(g.dRef);
  const bottom = g.leftAt(g.dBottom);
  const linear = top + (bottom - top) * (g.dRef / g.dBottom);
  assert.ok(Math.abs(mid - linear) > 4,
    `curvatura ${Math.abs(mid - linear).toFixed(1)} px`);
});

test('25. estabilidad en 390 y 1280 px durante 10 s', () => {
  for (const W of [390, 1280]) {
    const e = createEngine(W, 720);
    setupBoss(e, W, 720);
    let prev = null, maxJump = 0, minW = Infinity, maxW = 0;
    let minC = Infinity, maxC = -Infinity;
    for (let i = 0; i < 600; i++) {
      tick(e, 1 / 60);
      const g = geom(e);
      const w = 2 * g.hw;
      minW = Math.min(minW, w); maxW = Math.max(maxW, w);
      minC = Math.min(minC, g.cRef); maxC = Math.max(maxC, g.cRef);
      if (prev != null) maxJump = Math.max(maxJump, Math.abs(g.cRef - prev));
      prev = g.cRef;
      assert.ok(g.leftAt(g.dBottom) >= -0.5 && g.rightAt(g.dBottom) <= W + 0.5);
    }
    assert.ok(maxW - minW < 0.5, `W=${W} ancho ${minW}..${maxW}`);
    assert.ok(maxJump < 8, `W=${W} salto ${maxJump}`);
    assert.ok(minC - maxW / 2 >= -0.5, `W=${W} borde izq ${minC - maxW / 2}`);
    assert.ok(maxC + maxW / 2 <= W + 0.5, `W=${W} borde der ${maxC + maxW / 2}`);
  }
});

test('26. ESPIRAL no arma Archivo; el resto de Nodos lo conserva', () => {
  const e = createEngine(1280, 720);
  const { NK, st } = setupBoss(e, 1280, 720);
  const save = NK.save.data;
  const prevLog = save.witnessLog;
  save.witnessLog = [{
    frames: [[0, 100, 100], [0, 400, 300], [0, 700, 500], [0, 900, 600],
      [0, 1000, 700], [0, 500, 400], [0, 600, 450], [0, 700, 500]],
  }];
  st.nodeIndex = 3;
  NK.bosses.spawn(NK.BOSSES.find((b) => b.id === 4));
  assert.ok(!st.boss.attacks.some((a) => a.type === 'archivo'), 'ESPIRAL sin Archivo');
  st.nodeIndex = 4;
  NK.bosses.spawn(NK.BOSSES.find((b) => b.id === 5));
  assert.ok(st.boss.attacks.some((a) => a.type === 'archivo'), 'CARRONERO conserva Archivo');
  save.witnessLog = prevLog;
});

console.log(`\nRESULTADO: ${passed}/${TOTAL}`);
if (passed !== TOTAL) process.exitCode = 1;
