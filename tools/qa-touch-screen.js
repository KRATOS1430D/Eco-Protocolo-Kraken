/* qa-touch-screen.js - QA del toque en COORDENADAS DE PANTALLA.
   El fallo del telefono (M2f): el dedo entra en la zona derecha y la nave no
   se mueve ahi. El QA anterior medía el objetivo en coordenadas de mundo, que
   la nave alcanzaba; nunca miraba donde queda la nave EN PANTALLA.

   Usa las funciones reales del juego para la fisica:
     NK.input.touchBegin / touchMove / touchEnd  (js/core.js)
     NK.entities.updatePlayer                   (js/entities.js)
     NK.camera.update                           (js/core.js)
   La camara es la MISMA que usa el juego (js/interface.js updateCamera solo
   delega en NK.camera.update). El guard I0 falla si esa delegacion desaparece,
   para no volver a medir una copia que se desincronice del juego.

   Casos: 6 naves x 3 viewports x dt {1/60,1/30} x {derecha, izquierda}.
   (i1) un arrastre de dedo mueve la nave EN PANTALLA casi lo mismo que el dedo
   (i2) la nave no rebota al soltar: conserva lo avanzado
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

/* Umbrales del paso: un arrastre debe mover la nave en pantalla al menos el
   80 % del recorrido del dedo, y al soltar no debe perder mas de 8.5 px. */
const SCREEN_RATIO = 0.8;
const SCREEN_TOL = 8.5;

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

/* La camara REAL del juego. NK.camera vive en js/core.js, que el test ya carga
   en el sandbox; updateCamera() de la interfaz solo delega en ella. */
const interfaceSource = fs.readFileSync(path.join(root, 'js/interface.js'), 'utf8');
check(
  'I0/camara-real',
  !!NK.camera && typeof NK.camera.update === 'function',
  'NK.camera.update debe existir en js/core.js'
);
check(
  'I0/interfaz-delega',
  /function updateCamera\(dt\)\s*\{\s*NK\.camera\.update\(dt\);/.test(interfaceSource),
  'js/interface.js updateCamera() debe delegar en NK.camera.update(dt)'
);

function cameraStep(dt) {
  NK.camera.update(dt);
}

function makeScenario(shipKey, vp) {
  const st = NK.state;
  st.mode = 'playing';
  st.runMode = 'normal';
  st.viewW = vp.w;
  st.viewH = vp.h;
  st.W = Math.round(vp.w * NK.WORLD_SCALE);
  st.H = vp.h;
  st.camInit = false;
  st.camX = 0;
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
  p.x = st.W / 2;
  p.y = Math.round(vp.h * 0.72);
  p.vx = 0;
  p.vy = 0;
  p.dodgeTime = 0;
  p.thruster = 0;
  st.touch.active = false;
  return st;
}

function step(st, dt) {
  NK.entities.updatePlayer(dt);
  cameraStep(dt);
}

function visible(st) { return st.player.x - st.camX; }

/* Arrastre: dedo cerca de un borde, salto unico al borde opuesto. La nave
   empieza centrada, como al inicio de una incursion. */
function runGesture(shipKey, vp, dt, dir) {
  const st = makeScenario(shipKey, vp);
  for (let i = 0; i < Math.round(0.4 / dt); i++) step(st, dt);
  const y = Math.round(vp.h * 0.6);
  const pressX = dir > 0 ? Math.round(vp.w * 0.75) : Math.round(vp.w * 0.25);
  const jumpX = dir > 0 ? vp.w - 20 : 20;
  const fingerDelta = (jumpX - pressX) * dir;
  NK.input.touchBegin(pressX, y);
  for (let i = 0; i < Math.round(0.2 / dt); i++) step(st, dt);
  const before = visible(st);
  NK.input.touchMove(jumpX, y);
  for (let i = 0; i < Math.round(1 / dt); i++) step(st, dt);
  const held = visible(st);
  NK.input.touchEnd();
  for (let i = 0; i < Math.round(1 / dt); i++) step(st, dt);
  const after = visible(st);
  return {
    fingerDelta,
    before,
    held,
    after,
    movedHeld: (held - before) * dir,
    movedAfter: (after - before) * dir,
    needed: SCREEN_RATIO * fingerDelta,
    rebound: Math.abs(after - held),
  };
}

console.log('TOUCH EN PANTALLA - ' + SHIP_KEYS.length + ' naves x ' + VIEWPORTS.length + ' viewports x 2 dt x 2 lados');
console.log('Regla: mover en pantalla >= ' + (SCREEN_RATIO * 100) + '% del dedo y conservarlo al soltar (rebote <= ' + SCREEN_TOL + ' px)');

for (const vp of VIEWPORTS) {
  for (const shipKey of SHIP_KEYS) {
    const row = [];
    for (const d of DTS) {
      for (const dir of [1, -1]) {
        const r = runGesture(shipKey, vp, d.dt, dir);
        const tag = vp.name + '/' + shipKey + '/dt=' + d.key + '/' + (dir > 0 ? 'der' : 'izq');
        const okMove = r.movedHeld >= r.needed - 1e-6;
        const okStay = r.rebound <= SCREEN_TOL && r.movedAfter >= r.needed - 1e-6;
        check('I1/' + tag, okMove, 'pantalla=' + r.movedHeld.toFixed(1) + 'px dedo=' + r.fingerDelta + 'px minimo=' + r.needed.toFixed(1) + 'px');
        check('I2/' + tag, okStay, 'tras soltar=' + r.movedAfter.toFixed(1) + 'px rebote=' + r.rebound.toFixed(1) + 'px');
        row.push((dir > 0 ? 'der' : 'izq') + ' [' + (okMove ? 'OK' : 'FALLA') + ' pantalla=' + r.movedHeld.toFixed(1) + '/' + r.fingerDelta + ' rebote=' + r.rebound.toFixed(1) + ']');
      }
    }
    console.log('== ' + shipKey + ' ' + vp.name + ' | ' + row.join(' | '));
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
console.log('RESULTADO TOUCH PANTALLA ' + (results.length - failed) + '/' + results.length);
process.exit(failed ? 1 : 0);
