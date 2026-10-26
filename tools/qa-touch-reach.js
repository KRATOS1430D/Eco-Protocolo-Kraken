/* qa-touch-reach.js - QA M2d: alcance del arrastre tactil relativo.
   Usa SOLO las funciones reales del juego para la fisica:
     NK.input.touchBegin / touchMove / touchEnd  (js/core.js)
     NK.entities.updatePlayer                   (js/entities.js)
   No reimplementa formulas: el objetivo es state.touch.targetX/targetY, la
   velocidad sale de NK.SHIPS[key].speed y el multiplicador de
   NK.TOUCH_SPEED_MULT. Solo se contrasta contra los limites que pide el paso:
     margen lateral del mundo 22 px (clamp real de updatePlayer)
     zona muerta 8 px (movement(): if d > 8)
     tolerancia de asentamiento 8.5 px
   Casos: 6 naves x 3 viewports x camX {0, W-viewW} x dt {1/60, 1/30}.
   (a) alcance derecho  (b) alcance izquierdo  (c) tope de velocidad
   (d) asentamiento    (e) dedo quieto lejos del centro no arrastra al borde
   (f) camX no cambia el resultado  (g) oscilacion con el dedo quieto
   (h) golpe de dedo: salto unico de un extremo al otro y tiempo de llegada
*/
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const root = path.resolve(__dirname, '..');
const noop = () => {};

const sandbox = {
  console, Math, Object, Array, Number, String, Date, JSON,
  window: {},
  document: { getElementById: () => ({ style: {} }), querySelector: () => null },
  setTimeout, clearTimeout, setInterval, clearInterval,
};
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
vm.createContext(sandbox);

function load(file) {
  vm.runInContext(fs.readFileSync(path.join(root, file), 'utf8'), sandbox, { filename: file });
}
load('js/rng.js');
load('js/config.js');
load('js/core.js');
const NK = sandbox.window.NK;
NK.audio = new Proxy({}, { get: () => noop });
NK.ui = {
  showToast: noop, showBanner: noop, updateHUD: noop, showBossBar: noop,
  showBossIntro: noop, hideBossIntro: noop, showKrakenNote: noop, showFarewell: noop,
};
load('js/entities.js');

/* Limites del paso. 22 es el margen lateral real del mundo y 8 la zona
   muerta real de NK.input.movement(); aqui solo se usan para comparar. */
const MARGIN = 22;
const DEADZONE = 8;
const SETTLE_TOL = 8.5;
const REACH_TOL = 10;
const HOLD_S = 1.5;
const OSC_S = 1.0;
/* (h) Tope de tiempo para un golpe de dedo. Provisional y FIJO: no se
   deriva de NK.TOUCH_SPEED_MULT para que una nave lenta haga fallar el test. */
const HIT_S = 0.5;

const MULT = NK.TOUCH_SPEED_MULT;
const SHIP_KEYS = Object.keys(NK.SHIPS);
const VIEWPORTS = [
  { name: '360x640', w: 360, h: 640 },
  { name: '390x844', w: 390, h: 844 },
  { name: '412x915', w: 412, h: 915 },
];
const DTS = [{ key: '1/60', dt: 1 / 60 }, { key: '1/30', dt: 1 / 30 }];

const results = [];
function check(name, ok, detail) {
  results.push({ name, ok, detail });
}

/* ---------------- escenario ---------------- */

function worldW(vp) { return Math.round(vp.w * NK.WORLD_SCALE); }

function makeScenario(shipKey, vp, camX, px, py) {
  const st = NK.state;
  st.mode = 'playing';
  st.runMode = 'normal';
  st.viewW = vp.w;
  st.viewH = vp.h;
  st.W = worldW(vp);
  st.H = vp.h;
  st.camX = camX;
  st.camInit = true;
  st.diff = NK.DIFFICULTIES.contencion;
  st.ship = NK.SHIPS[shipKey];
  st.boss = null;
  st.bossActive = false;
  st.bossCadenceTimer = 0;
  st.enemies = [];
  st.bullets = [];
  st.enemyBullets = [];
  st.particles = [];
  st.shockwaves = [];
  st.hazard = { lanes: [], strips: [] };
  st.keys = {};
  st.gamepad = { left: false, right: false, up: false, down: false, fire: false, focus: false };
  st.dodgeTap = false;
  st.focus = false;
  st.focusTouch = false;
  st.focusToggleLatch = false;
  st.player = null;
  NK.entities.startPlayer();
  const p = st.player;
  p.x = px;
  p.y = py;
  p.vx = 0;
  p.vy = 0;
  p.dodgeTime = 0;
  p.thruster = 0;
  st.touch.active = false;
  return st;
}

/* ---------------- pasos de tiempo reales ---------------- */

let maxStep = 0;

function frame(st, dt) {
  const p = st.player;
  const x0 = p.x;
  const y0 = p.y;
  NK.entities.updatePlayer(dt);
  const d = Math.hypot(p.x - x0, p.y - y0);
  if (d > maxStep) maxStep = d;
}

function fingerX(st, x) { return Math.max(0, Math.min(st.viewW - 1, x)); }
function fingerY(st, y) { return Math.max(0, Math.min(st.viewH - 1, y)); }

function press(st, x, y) { NK.input.touchBegin(fingerX(st, x), fingerY(st, y)); }
function put(st, x, y) { NK.input.touchMove(fingerX(st, x), fingerY(st, y)); }
function release(st) { NK.input.touchEnd(); }

/* Dedo apoyado que recorre x0,y0 -> x1,y1 en `seconds` de tiempo real. */
function glide(st, x0, y0, x1, y1, seconds, dt) {
  press(st, x0, y0);
  const n = Math.max(1, Math.round(seconds / dt));
  for (let i = 1; i <= n; i++) {
    const t = i / n;
    put(st, x0 + (x1 - x0) * t, y0 + (y1 - y0) * t);
    frame(st, dt);
  }
}

/* Dedo quieto durante `seconds` de tiempo real. */
function hold(st, x, y, seconds, dt, onFrame) {
  const n = Math.max(1, Math.round(seconds / dt));
  for (let i = 0; i < n; i++) {
    put(st, x, y);
    frame(st, dt);
    if (onFrame) onFrame(i);
  }
}

/* ---------------- casos ---------------- */

/* (a) y (b): de borde a borde, una o varias pasadas. */
function runReach(shipKey, vp, camX, dt, dir) {
  maxStep = 0;
  const W = worldW(vp);
  const startX = dir > 0 ? MARGIN : W - MARGIN;
  const y = Math.round(vp.h * 0.55);
  const st = makeScenario(shipKey, vp, camX, startX, y);
  let best = st.player.x;
  let dist = Infinity;
  let passes = 0;
  for (let pass = 1; pass <= 4; pass++) {
    passes = pass;
    if (dir > 0) glide(st, 0, y, vp.w - 1, y, 0.5, dt);
    else glide(st, vp.w - 1, y, 0, y, 0.5, dt);
    hold(st, dir > 0 ? vp.w - 1 : 0, y, 0.8, dt, () => {
      if (dir > 0) best = Math.max(best, st.player.x);
      else best = Math.min(best, st.player.x);
    });
    release(st);
    dist = dir > 0 ? (W - MARGIN) - best : best - MARGIN;
    if (dist <= REACH_TOL) break;
  }
  return { ok: dist <= REACH_TOL, dist, passes, best, x: st.player.x, maxStep };
}

/* (d) y (g): arrastre corto, dedo quieto y medida del asentamiento/limite. */
function measureOsc(xs, ys) {
  const amp = (arr) => Math.max(...arr) - Math.min(...arr);
  const flips = (arr) => {
    let count = 0;
    let last = 0;
    for (let i = 1; i < arr.length; i++) {
      const d = arr[i] - arr[i - 1];
      if (Math.abs(d) < 1e-9) continue;
      const s = d > 0 ? 1 : -1;
      if (last !== 0 && s !== last) count++;
      last = s;
    }
    return count;
  };
  const ampX = amp(xs);
  const ampY = amp(ys);
  const flipX = flips(xs);
  const flipY = flips(ys);
  return { ampX, ampY, amp: Math.max(ampX, ampY), flipX, flipY, flips: Math.max(flipX, flipY) };
}

function runSettle(shipKey, vp, camX, dt) {
  maxStep = 0;
  const W = worldW(vp);
  const st = makeScenario(shipKey, vp, camX, W / 2, vp.h - 160);
  const y = Math.round(vp.h * 0.62);
  const x0 = Math.round(vp.w * 0.5);
  const dx = 100;
  glide(st, x0, y, x0 + dx, y, 0.4, dt);
  const tx = st.touch.targetX;
  const ty = st.touch.targetY;
  let settledAt = -1;
  let breach = false;
  let finalDist = 0;
  const n = Math.round(HOLD_S / dt);
  for (let i = 0; i < n; i++) {
    put(st, x0 + dx, y);
    frame(st, dt);
    const d = Math.hypot(st.player.x - tx, st.player.y - ty);
    finalDist = d;
    if (d <= SETTLE_TOL) {
      if (settledAt < 0) settledAt = (i + 1) * dt;
    } else if (settledAt >= 0) {
      breach = true;
    }
  }
  /* (g) una segunda de dedo quieto tras 1.5 s de asentamiento. */
  const xs = [];
  const ys = [];
  const n2 = Math.round(OSC_S / dt);
  for (let i = 0; i < n2; i++) {
    put(st, x0 + dx, y);
    frame(st, dt);
    xs.push(st.player.x);
    ys.push(st.player.y);
  }
  const osc = measureOsc(xs, ys);
  return {
    ok: settledAt > 0 && !breach,
    settledAt,
    breach,
    finalDist,
    targetX: tx,
    targetY: ty,
    osc,
    maxStep,
  };
}

/* (e): toque quieto lejos del centro; la nave no debe correr al borde. */
function runHoldFar(shipKey, vp, camX, dt) {
  maxStep = 0;
  const W = worldW(vp);
  const st = makeScenario(shipKey, vp, camX, W / 2, vp.h - 160);
  const x0 = st.player.x;
  const y0 = st.player.y;
  press(st, 30, 120);
  hold(st, 30, 120, HOLD_S, dt);
  const driftX = Math.abs(st.player.x - x0);
  const driftY = Math.abs(st.player.y - y0);
  const leftGap = st.player.x - MARGIN;
  const rightGap = (st.W - MARGIN) - st.player.x;
  const ok = driftX <= SETTLE_TOL && driftY <= SETTLE_TOL && leftGap > SETTLE_TOL && rightGap > SETTLE_TOL;
  release(st);
  return { ok, driftX, driftY, x: st.player.x, y: st.player.y, leftGap, rightGap, maxStep };
}

/* (c) diagonal: comprueba que la normalizacion del vector no pasa el tope. */
function runDiagonal(shipKey, vp, camX, dt) {
  maxStep = 0;
  const W = worldW(vp);
  const st = makeScenario(shipKey, vp, camX, W / 2, vp.h - 160);
  const x0 = Math.round(vp.w * 0.5);
  const y0 = Math.round(vp.h * 0.85);
  const x1 = Math.round(vp.w * 0.9);
  const y1 = Math.round(vp.h * 0.35);
  glide(st, x0, y0, x1, y1, 0.6, dt);
  hold(st, x1, y1, 0.5, dt);
  release(st);
  return { maxStep };
}

/* (h) golpe de dedo: la nave espera en un borde, el dedo apoyado en el mismo
   lado salta al opuesto con UN solo touchMove y se queda quieto. Se mide el
   tiempo hasta quedar a SETTLE_TOL del objetivo. */
function runFingerHit(shipKey, vp, camX, dt, dir) {
  const y = Math.round(vp.h * 0.55);
  const startX = dir > 0 ? 40 : vp.w - 40;
  const restX = dir > 0 ? 20 : vp.w - 20;
  const jumpX = dir > 0 ? vp.w - 20 : 20;
  const st = makeScenario(shipKey, vp, camX, startX, y);
  press(st, restX, y);
  hold(st, restX, y, 0.3, dt);
  put(st, jumpX, y);
  const tx = st.touch.targetX;
  const ty = st.touch.targetY;
  let hitAt = -1;
  let finalDist = Infinity;
  const n = Math.round(HIT_S / dt);
  for (let i = 0; i < n; i++) {
    put(st, jumpX, y);
    frame(st, dt);
    finalDist = Math.hypot(st.player.x - tx, st.player.y - ty);
    if (finalDist <= SETTLE_TOL) { hitAt = (i + 1) * dt; break; }
  }
  release(st);
  return { ok: hitAt > 0, hitAt, finalDist, tx, ty };
}

function runCombo(shipKey, vp, camX, dt) {
  const rR = runReach(shipKey, vp, camX, dt, 1);
  const rL = runReach(shipKey, vp, camX, dt, -1);
  const rs = runSettle(shipKey, vp, camX, dt);
  const rf = runHoldFar(shipKey, vp, camX, dt);
  const rd = runDiagonal(shipKey, vp, camX, dt);
  const bound = MULT * NK.SHIPS[shipKey].speed * dt;
  const step = Math.max(rR.maxStep, rL.maxStep, rs.maxStep, rf.maxStep, rd.maxStep);
  const ratio = step / bound;
  const okC = step <= bound * (1 + 1e-6) + 1e-9;
  return { rR, rL, rs, rf, rd, bound, step, ratio, okC };
}

/* ---------------- ejecucion ---------------- */

console.log('Naves: ' + SHIP_KEYS.length + ' (' + SHIP_KEYS.join(', ') + ')');
console.log('TOUCH_SPEED_MULT=' + MULT + ' zona muerta=' + DEADZONE + 'px margen mundo=' + MARGIN + 'px');
console.log('Viewports: ' + VIEWPORTS.map((v) => v.name).join(', ') + ' | dt: 1/60 y 1/30');

const CAM_KEYS = ['0', 'max'];
const cellKeys = [];
for (const cam of CAM_KEYS) for (const d of DTS) cellKeys.push({ cam, dk: d.key, key: cam + '/' + d.key });

function cells(combo, fn) {
  return cellKeys.map((c) => c.cam + ' dt=' + c.dk + ' ' + fn(combo[c.key])).join(' | ');
}

for (const vp of VIEWPORTS) {
  for (const shipKey of SHIP_KEYS) {
    const ship = NK.SHIPS[shipKey];
    const v = MULT * ship.speed;
    const step60 = v / 60;
    const step30 = v / 30;
    const combo = {};
    const hit = {};
    for (const cam of CAM_KEYS) {
      for (const d of DTS) {
        const camX = cam === '0' ? 0 : (worldW(vp) - vp.w);
        combo[cam + '/' + d.key] = runCombo(shipKey, vp, camX, d.dt);
        const right = runFingerHit(shipKey, vp, camX, d.dt, 1);
        const left = runFingerHit(shipKey, vp, camX, d.dt, -1);
        hit[cam + '/' + d.key] = { right, left, ok: right.ok && left.ok };
      }
    }

    console.log('');
    console.log('== ' + shipKey + ' ' + vp.name + ' | speed=' + ship.speed + ' mult=' + MULT +
      ' V=' + v.toFixed(1) + ' px/s | paso@1/60=' + step60.toFixed(2) +
      'px paso@1/30=' + step30.toFixed(2) + 'px zona muerta=' + DEADZONE + 'px' +
      (step60 > DEADZONE ? ' RIESGO OSCILACION' : ''));

    console.log('  (a) ' + cells(combo, (r) => (r.rR.ok ? 'OK' : 'FALLA') +
      ' dist=' + r.rR.dist.toFixed(2) + ' pass=' + r.rR.passes));
    console.log('  (b) ' + cells(combo, (r) => (r.rL.ok ? 'OK' : 'FALLA') +
      ' dist=' + r.rL.dist.toFixed(2) + ' pass=' + r.rL.passes));
    console.log('  (c) ' + cells(combo, (r) => (r.okC ? 'OK' : 'FALLA') +
      ' paso=' + r.step.toFixed(2) + ' limite=' + r.bound.toFixed(2) +
      ' ratio=' + r.ratio.toFixed(3)));
    console.log('  (d) ' + cells(combo, (r) => (r.rs.ok ? 'OK' : 'FALLA') +
      ' t=' + r.rs.settledAt.toFixed(2) + 's final=' + r.rs.finalDist.toFixed(2) +
      (r.rs.breach ? ' reincide' : '')));
    console.log('  (e) ' + cells(combo, (r) => (r.rf.ok ? 'OK' : 'FALLA') +
      ' drift=' + r.rf.driftX.toFixed(2) + '/' + r.rf.driftY.toFixed(2) +
      ' gaps=' + r.rf.leftGap.toFixed(2) + '/' + r.rf.rightGap.toFixed(2)));
    console.log('  (g) ' + cells(combo, (r) => {
      const o = r.rs.osc;
      const ok = o.amp <= 1 && o.flips <= 2;
      return (ok ? 'OK' : 'FALLA') + ' amp=' + o.amp.toFixed(2) + 'px' +
        ' (x=' + o.ampX.toFixed(2) + ' y=' + o.ampY.toFixed(2) + ')' +
        ' signos=' + o.flips;
    }));
    const fmtHit = (r) => (r.hitAt > 0 ? r.hitAt.toFixed(2) : '>' + HIT_S.toFixed(2));
    console.log('  (h) ' + cells(hit, (r) => (r.ok ? 'OK' : 'FALLA') +
      ' der=' + fmtHit(r.right) + 's izq=' + fmtHit(r.left) + 's' +
      ' tope=' + HIT_S.toFixed(2) + 's'));

    const sig = (r) => [
      r.rR.dist, r.rR.passes, r.rL.dist, r.rL.passes,
      r.rs.settledAt, r.rs.finalDist, r.rs.osc.ampX, r.rs.osc.ampY, r.rs.osc.flips,
      r.rf.driftX, r.rf.driftY, r.rd.maxStep, r.step, r.bound,
    ].map((n) => Number(n).toFixed(9)).join(',');
    const camRows = [];
    for (const d of DTS) {
      const a = sig(combo['0/' + d.key]);
      const b = sig(combo['max/' + d.key]);
      const ok = a === b;
      camRows.push('dt=' + d.key + ' ' + (ok ? 'OK' : 'FALLA'));
      check('F/' + vp.name + '/' + shipKey + '/' + d.key, ok, ok ? '' : 'camX=0 [' + a + '] camX=max [' + b + ']');
    }
    console.log('  (f) ' + camRows.join(' | '));

    for (const c of cellKeys) {
      const r = combo[c.key];
      const tag = vp.name + '/' + shipKey + '/camX=' + c.cam + '/dt=' + c.dk;
      check('A/' + tag, r.rR.ok, 'dist=' + r.rR.dist.toFixed(2) + ' pass=' + r.rR.passes);
      check('B/' + tag, r.rL.ok, 'dist=' + r.rL.dist.toFixed(2) + ' pass=' + r.rL.passes);
      check('C/' + tag, r.okC, 'paso=' + r.step.toFixed(2) + ' limite=' + r.bound.toFixed(2));
      check('D/' + tag, r.rs.ok, 't=' + r.rs.settledAt.toFixed(2) + 's final=' + r.rs.finalDist.toFixed(2) + (r.rs.breach ? ' reincide' : ''));
      check('E/' + tag, r.rf.ok, 'drift=' + r.rf.driftX.toFixed(2) + '/' + r.rf.driftY.toFixed(2));
      check('G/' + tag, r.rs.osc.amp <= 1 && r.rs.osc.flips <= 2,
        'amp=' + r.rs.osc.amp.toFixed(2) + 'px signos=' + r.rs.osc.flips);
      const h = hit[c.key];
      check('H/' + tag, h.ok,
        'der=' + fmtHit(h.right) + 's izq=' + fmtHit(h.left) + 's tope=' + HIT_S.toFixed(2) + 's');
    }
  }
}

console.log('');
let failed = 0;
for (const item of results) {
  if (!item.ok) {
    failed++;
    console.log('FALLA ' + item.name + (item.detail ? ' | ' + item.detail : ''));
  }
}
console.log('');
console.log('RESULTADO TOUCH REACH ' + (results.length - failed) + '/' + results.length);
process.exit(failed ? 1 : 0);
