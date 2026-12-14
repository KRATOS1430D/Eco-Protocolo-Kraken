/* ============================================================
   Eco - Protocolo Kraken
   Arnes de verificacion: ESPIRAL (orbita perseguida)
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
    arc(x, y, r, a0, a1) { this.path.push(['A', x, y, r, a0, a1]); },
    ellipse: noop, rect: noop, clip: noop,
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
function wrap(a) { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; }
function placeAt(st, boss, angle, radius) {
  st.player.x = boss.x + Math.sin(angle) * radius;
  st.player.y = boss.y + Math.cos(angle) * radius;
}

/* ---------- geometria ---------- */
test('1. inicializacion: costura angular viva, sin senuelo', () => {
  const e = createEngine(1280, 720);
  const { boss } = setupBoss(e, 1280, 720);
  assert.ok(boss.spiralSeam && boss.spiralSeam.real, 'costura creada al invocar a ESPIRAL');
  assert.equal(boss.spiralSeam.decoy, undefined, 'sin senuelo');
  const s = boss.spiralSeam.real;
  assert.equal(s.theta, 0);
  assert.ok(near(s.delta, 0.30), `semi-anchura inicial ${s.delta}`);
  assert.equal(geom(e).real, true);
});

test('2. jugador debajo del jefe: phi 0 y dentro del sector', () => {
  const e = createEngine(1280, 720);
  const { st, boss } = setupBoss(e, 1280, 720);
  placeAt(st, boss, 0, 300);
  const g = geom(e);
  assert.ok(near(g.phi, 0, 1e-9), `phi ${g.phi}`);
  assert.equal(g.playerInSeam, true);
});

test('3. jugador a un lado: fuera del sector', () => {
  const e = createEngine(1280, 720);
  const { st, boss } = setupBoss(e, 1280, 720);
  placeAt(st, boss, Math.PI / 2, 300);
  const g = geom(e);
  assert.ok(near(g.phi, Math.PI / 2, 1e-6));
  assert.equal(g.playerInSeam, false);
});

test('4. jugador por encima del jefe: sin NaN y fuera', () => {
  const e = createEngine(1280, 720);
  const { st, boss } = setupBoss(e, 1280, 720);
  st.player.x = boss.x + 5; st.player.y = boss.y - 300;
  advance(e, 0.5);
  const g = geom(e);
  assert.ok(Number.isFinite(g.phi) && Number.isFinite(g.theta) && Number.isFinite(g.delta));
  assert.equal(g.playerInSeam, false);
});

/* ---------- persecucion y justicia ---------- */
test('5. giro: el hueco pasa por el angulo del jugador', () => {
  const e = createEngine(1280, 720);
  const { st, boss } = setupBoss(e, 1280, 720);
  placeAt(st, boss, 0.8, 300);
  const s = boss.spiralSeam.real;
  let minD = 9;
  for (let i = 0; i < 360; i++) { tick(e, 1 / 60); minD = Math.min(minD, Math.abs(wrap(s.theta - 0.8))); }
  assert.ok(minD < 0.15, `distancia minima ${minD}`);
});

test('6. techo de velocidad: nunca supera el maximo', () => {
  const e = createEngine(1280, 720);
  const { st, boss } = setupBoss(e, 1280, 720);
  placeAt(st, boss, 1.1, 300);
  const s = boss.spiralSeam.real;
  let maxOmega = 0;
  for (let i = 0; i < 180; i++) {
    const before = s.theta;
    tick(e, 1 / 60);
    maxOmega = Math.max(maxOmega, Math.abs(s.theta - before) * 60);
  }
  assert.ok(maxOmega <= 0.70 + 1e-6, `max omega ${maxOmega}`);
});

test('7. arco jugable: theta queda en [-1.2, 1.2]', () => {
  const e = createEngine(1280, 720);
  const { st, boss } = setupBoss(e, 1280, 720);
  placeAt(st, boss, Math.PI / 2, 400);
  advance(e, 6);
  const s = boss.spiralSeam.real;
  assert.ok(s.theta <= 1.2 + 1e-9 && s.theta >= -1.2 - 1e-9, `theta ${s.theta}`);
});

test('8. justicia: la nave mas lenta puede seguir el hueco', () => {
  const e = createEngine(1280, 720);
  const { NK, boss } = setupBoss(e, 1280, 720);
  const slowest = Math.min(...Object.values(NK.SHIPS).map((s) => s.speed));
  const rRef = 720 * 0.42;
  const omega = Math.abs(boss.spiralSeam.real.omega) || 0.70;
  assert.ok(omega * rRef <= 0.8 * slowest,
    `omega*r=${(omega * rRef).toFixed(1)} vs 0.8*v=${(0.8 * slowest).toFixed(1)}`);
});

/* ---------- cerco ---------- */
test('9. cerco: quedarse en el centro dispara el cierre', () => {
  const e = createEngine(1280, 720);
  const { st, boss } = setupBoss(e, 1280, 720);
  const s = boss.spiralSeam.real;
  for (let i = 0; i < 60; i++) { placeAt(st, boss, s.theta, 300); tick(e, 1 / 60); }
  assert.equal(s.closing, true);
});

test('10. cerco: nunca baja del minimo y termina', () => {
  const e = createEngine(1280, 720);
  const { st, boss } = setupBoss(e, 1280, 720);
  const s = boss.spiralSeam.real;
  let minDelta = 9;
  for (let i = 0; i < 160; i++) {
    placeAt(st, boss, s.theta, 300);
    tick(e, 1 / 60);
    minDelta = Math.min(minDelta, s.delta);
  }
  assert.ok(minDelta >= 0.12 - 1e-9, `minimo ${minDelta}`);
  assert.equal(s.closing, false);
});

test('11. reapertura: el sector vuelve a su anchura base', () => {
  const e = createEngine(1280, 720);
  const { st, boss } = setupBoss(e, 1280, 720);
  const s = boss.spiralSeam.real;
  for (let i = 0; i < 60; i++) { placeAt(st, boss, s.theta, 300); tick(e, 1 / 60); }
  placeAt(st, boss, Math.PI / 2, 300);
  advance(e, 2.5);
  assert.ok(near(s.delta, 0.30, 1e-6), `delta ${s.delta}`);
});

test('12. descarga: el cierre libera cinco balas dirigidas', () => {
  const e = createEngine(1280, 720);
  const { st, boss } = setupBoss(e, 1280, 720);
  const s = boss.spiralSeam.real;
  for (let i = 0; i < 160; i++) { placeAt(st, boss, s.theta, 300); tick(e, 1 / 60); }
  assert.equal(st.enemyBullets.length, 5, `balas ${st.enemyBullets.length}`);
});

/* ---------- ventana del nucleo ---------- */
test('13. ventana: solo en el eje y con el piloto dentro', () => {
  const e = createEngine(1280, 720);
  const { st, boss } = setupBoss(e, 1280, 720);
  placeAt(st, boss, 0, 300);
  tick(e, 1 / 60);
  assert.equal(geom(e).aligned, true);
  assert.equal(geom(e).weakOpen, true);
  placeAt(st, boss, 1.5, 10);
  tick(e, 1 / 60);
  const g = geom(e);
  assert.equal(g.playerInSeam, false);
  assert.equal(g.weakOpen, false);
});

test('14. fase 2: el sector base se estrecha', () => {
  const e = createEngine(1280, 720);
  const { st, boss } = setupBoss(e, 1280, 720);
  placeAt(st, boss, Math.PI / 2, 300);
  boss.phase = 2;
  advance(e, 1);
  assert.ok(geom(e).delta < 0.30, `delta ${geom(e).delta}`);
});

/* ---------- ataques ---------- */
test('15. nudo inverso: aviso y cambio de sentido', () => {
  const e = createEngine(1280, 720);
  const { st, boss, NK } = setupBoss(e, 1280, 720);
  placeAt(st, boss, 0.5, 300);
  NK.bosses.executeAttack({ type: 'reverse_spiral', duration: 1 });
  const s = boss.spiralSeam.real;
  assert.ok(s.reverseWarn > 0, 'aviso activo');
  advance(e, 1.6);
  assert.ok(s.dir < 0, `dir invertido: ${s.dir}`);
});

test('16. curva cerrada: estrecha y restaura', () => {
  const e = createEngine(1280, 720);
  const { st, boss, NK } = setupBoss(e, 1280, 720);
  placeAt(st, boss, Math.PI / 2, 300);
  const base = geom(e).delta;
  NK.bosses.executeAttack({ type: 'curva_cerrada', duration: 1.8 });
  advance(e, 1);
  assert.ok(geom(e).delta < base - 0.01, `estrecha ${geom(e).delta} < ${base}`);
  advance(e, 2);
  assert.ok(near(geom(e).delta, base, 1e-6), `restaura ${geom(e).delta}`);
});

test('17. emision: tres balas por borde a lo largo del rayo', () => {
  const e = createEngine(1280, 720);
  const { st, boss, NK } = setupBoss(e, 1280, 720);
  st.enemyBullets.length = 0;
  NK.bosses.executeAttack({ type: 'spiral', speed: 220 });
  const s = boss.spiralSeam.real;
  const seamBullets = st.enemyBullets.filter((b) => b.tag === 'costura');
  assert.equal(seamBullets.length, 6, `balas ${seamBullets.length}`);
  const edges = [-1, 1].map((side) => s.theta + side * s.delta);
  for (const b of seamBullets) {
    const a = Math.atan2(b.vx, b.vy);
    assert.ok(edges.some((edge) => Math.abs(wrap(a - edge)) < 0.1), `bala fuera del borde: ${a}`);
  }
});

/* ---------- limpieza y regresion ---------- */
test('18. limpieza al morir el jefe', () => {
  const e = createEngine(1280, 720);
  const { NK, boss } = setupBoss(e, 1280, 720);
  boss.hp = 1;
  NK.bosses.damage(20);
  assert.equal(boss.spiralSeam, null);
  assert.equal(NK.bosses.seamGeometry('real'), null);
});

test('19. limpieza al reiniciar y replay de la costura', () => {
  const e = createEngine(1280, 720);
  const { NK, st, boss } = setupBoss(e, 1280, 720);
  NK.entities.hazardReset();
  assert.equal(boss.spiralSeam, null);
  NK.bosses.spawn(NK.BOSSES.find((b) => b.id === 4));
  assert.ok(st.boss.spiralSeam);
  const spec = NK.bosses.replaySpecFor('costura', { x: 500 });
  assert.equal(spec.type, 'spiral');
  assert.equal(spec.seamReplay, true);
});

test('20. seis naves caben en el hueco (390 y 1280 px)', () => {
  for (const W of [390, 1280]) {
    for (const key of ['vega', 'titan', 'specter', 'aurora', 'quasar', 'nova']) {
      const e = createEngine(W, 720);
      const { NK, st, boss } = setupBoss(e, W, 720, key);
      advance(e, 1);
      const s = boss.spiralSeam.real;
      placeAt(st, boss, s.theta, 300);
      assert.equal(geom(e).playerInSeam, true, `${key}@${W} dentro`);
      const b = { x: boss.x, y: boss.y, vx: 0, vy: -600, r: 3 };
      NK.bosses.hitTest(b);
      assert.equal(typeof b.weakHit, 'boolean', `${key} sin excepciones`);
    }
  }
});

test('21. dibujo: sin relleno, save/restore balanceados', () => {
  const e = createEngine(1280, 720);
  const { NK, st } = setupBoss(e, 1280, 720);
  tick(e, 1 / 60);
  const c = drawCtx();
  NK.ui.drawSpiralSeam(c, st);
  assert.equal(c.fillPaths.length, 0, 'no se rellena el sector');
  assert.equal(c.saveCount, c.restoreCount, 'save/restore balanceados');
  assert.ok(c.strokePaths.length >= 2, 'bordes dibujados');
});

test('22. determinismo: mismos angulos con las mismas entradas', () => {
  function run() {
    const e = createEngine(1280, 720);
    const { st, boss } = setupBoss(e, 1280, 720);
    st.player.x = boss.x + 120; st.player.y = boss.y + 300;
    advance(e, 3);
    const s = boss.spiralSeam.real;
    return { theta: s.theta, delta: s.delta, bullets: st.enemyBullets.length };
  }
  assert.deepEqual(run(), run());
});

test('23. canal continuo: la cortina sale del bucle real del jefe', () => {
  const e = createEngine(1280, 720);
  const { NK, st, boss } = setupBoss(e, 1280, 720);
  st.enemyBullets.length = 0;
  boss.continuous = { speed: 220, tone: 2 };
  boss.spiralTell = 0; boss.spiralTimer = 0; boss.transition = 0;
  NK.bosses.update(1 / 60);
  const seamBullets = st.enemyBullets.filter((b) => b.tag === 'costura');
  assert.equal(seamBullets.length, 6, `balas ${seamBullets.length}`);
});

test('24. fase 2: caza invertida, el cerco llega antes', () => {
  const e1 = createEngine(1280, 720);
  const a = setupBoss(e1, 1280, 720);
  for (let i = 0; i < 30; i++) { placeAt(a.st, a.boss, a.boss.spiralSeam.real.theta, 300); tick(e1, 1 / 60); }
  assert.equal(a.boss.spiralSeam.real.closing, false, 'fase 1 no cierra a 0.5 s');
  const e2 = createEngine(1280, 720);
  const b = setupBoss(e2, 1280, 720);
  b.boss.phase = 2;
  for (let i = 0; i < 30; i++) { placeAt(b.st, b.boss, b.boss.spiralSeam.real.theta, 300); tick(e2, 1 / 60); }
  assert.equal(b.boss.spiralSeam.real.closing, true, 'fase 2 cierra a 0.5 s');
});

test('25. barrido: el hueco corre el arco al maximo', () => {
  const e = createEngine(1280, 720);
  const { boss, NK } = setupBoss(e, 1280, 720);
  NK.bosses.executeAttack({ type: 'seam_sweep', duration: 1.5 });
  const s = boss.spiralSeam.real;
  const dir0 = s.sweepDir;
  const before = s.theta;
  advance(e, 0.5);
  assert.ok((s.theta - before) * dir0 > 0.2, `avance ${(s.theta - before) * dir0}`);
  assert.ok(Math.abs(s.omega) <= 0.70 + 1e-9);
});

test('26. anillo partido: el hueco de la costura es la salida', () => {
  const e = createEngine(1280, 720);
  const { st, boss, NK } = setupBoss(e, 1280, 720);
  const s = boss.spiralSeam.real;
  s.theta = 0.4;
  st.enemyBullets.length = 0;
  NK.bosses.executeAttack({ type: 'split_ring', count: 24, speed: 190 });
  const bullets = st.enemyBullets.slice();
  assert.ok(bullets.length > 0 && bullets.length < 24, `balas ${bullets.length}`);
  const gapCenter = Math.PI / 2 - 0.4;
  for (const b of bullets) {
    const a = Math.atan2(b.vy, b.vx);
    assert.ok(Math.abs(wrap(a - gapCenter)) >= s.delta * 1.15 - 1e-9, `bala dentro del hueco ${a}`);
  }
});

console.log(`\nRESULTADO: ${passed}/${TOTAL}`);
if (passed !== TOTAL) process.exit(1);
