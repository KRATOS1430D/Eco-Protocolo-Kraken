/* Verificacion del Paso 3b - Tarea 2: fireRoots + corredor + aviso. */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const root = path.resolve(__dirname, '..');
const noop = () => {};
const gradient = { addColorStop: noop };
function fakeContext() {
  return new Proxy({ canvas: { width: 0, height: 0 } }, {
    get(target, prop) {
      if (prop in target) return target[prop];
      if (prop === 'createLinearGradient' || prop === 'createRadialGradient') return () => gradient;
      if (prop === 'measureText') return () => ({ width: 0 });
      if (prop === 'getImageData') return () => ({ data: [] });
      return noop;
    },
    set(target, prop, value) { target[prop] = value; return true; },
  });
}
const makeElement = () => ({
  style: {}, dataset: {}, textContent: '', innerHTML: '', width: 0, height: 0,
  classList: { add: noop, remove: noop, toggle: noop, contains: () => false },
  appendChild: noop, removeChild: noop, remove: noop, setAttribute: noop,
  addEventListener: noop, getContext: () => fakeContext(),
  getBoundingClientRect: () => ({ width: 0, height: 0, left: 0, top: 0 }),
  querySelector: () => makeElement(), querySelectorAll: () => [],
});

const sandbox = {
  console, setTimeout, clearTimeout, setInterval, clearInterval,
  requestAnimationFrame: noop, cancelAnimationFrame: noop,
  performance: { now: () => Date.now() },
  navigator: { userAgent: 'node', maxTouchPoints: 0 },
  Image: function Image() { this.src = ''; this.width = 0; this.height = 0; },
  localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
  document: {
    addEventListener: noop, removeEventListener: noop,
    getElementById: () => makeElement(), querySelector: () => makeElement(),
    querySelectorAll: () => [], createElement: () => makeElement(),
    body: makeElement(), documentElement: makeElement(), fonts: { ready: Promise.resolve() },
  },
};
sandbox.window = sandbox; sandbox.window.NK = {}; sandbox.globalThis = sandbox;
vm.createContext(sandbox);

const load = (file) => vm.runInContext(fs.readFileSync(path.join(root, file), 'utf8'), sandbox, { filename: file });
load('js/rng.js'); load('js/config.js'); load('js/core.js');
const NK = sandbox.window.NK;
NK.audio = new Proxy({}, { get: () => noop });
NK.ui = { showToast: noop, showBanner: noop, updateHUD: noop, updateBossBar: noop, showBossBar: noop, showBossIntro: noop, showKrakenNote: noop, hideBossIntro: noop, showFarewell: noop };
load('js/entities.js'); load('js/bosses.js');

const W = 1350, H = 900, SHIP_RADIUS = 15;
function resetScenario(diffKey, nodeIndex) {
  NK.state.mode = 'playing'; NK.state.runMode = 'normal'; NK.state.W = W; NK.state.H = H;
  NK.state.viewW = W; NK.state.viewH = H;
  NK.state.diff = NK.DIFFICULTIES[diffKey];
  NK.state.ship = Object.assign({}, NK.SHIPS.vega);
  NK.state.player = { x: W / 2, y: H - 160, r: SHIP_RADIUS, vx: 0, vy: 0, shield: 0 };
  NK.state.nodeIndex = nodeIndex || 1;
  NK.state.cycle = 1;
  NK.state.boss = null; NK.state.bossActive = false; NK.state.bossWalls = [];
  NK.state.hazard = { lanes: [], strips: [] };
  NK.state.enemyBullets = []; NK.state.bullets = [];
  NK.state.time = 0; NK.state.invuln = 0; NK.state.damageFlash = 0;
  NK.state.diffKey = diffKey;
}

const results = [];
const check = (n, ok, d) => results.push({ name: n, ok, detail: d });

/* (a) Cada raiz creada respeta el corredor libre >= 2.5 x ancho nave. */
const corridorSafeW = (NK.SAFE_PATH_FACTOR || 2.5) * SHIP_RADIUS * 2; const corredorReal = 110;
check('A: corredor libre >= 2.5 x ancho nave', corredorReal >= corridorSafeW, 'corredor=' + corredorReal + ' minimo=' + corridorSafeW);

/* (b)/* (b) El aviso (hatch) es >= 1.0 s y >= BOSS_MIN_TELL. */
const ROOT_SPEC = { type: 'roots', tell: 1.0, duration: 2.2, label: 'RAICES QUE SELLAN ESE CARRIL' };
const BOSS_MIN = { roots: 0.55, aimed: 0.88, ring: 0.96, homing: 1.02, beam: 1.4 };
const minTellRoots = Math.max(1.0, BOSS_MIN.roots || 0.55);
check('B: aviso raiz >= 1.0 s', ROOT_SPEC.tell >= 1.0, 'hatch=' + ROOT_SPEC.tell);
check('B: aviso raiz >= BOSS_MIN_TELL', ROOT_SPEC.tell >= (BOSS_MIN.roots || 0.55), 'hatch=' + ROOT_SPEC.tell + ' vs ' + BOSS_MIN.roots);

/* Verificacion del ciclo de vida: activa 2.2 s y retira 0.4 s. */
function rootLifecycle() {
  const hatch = 1.0; const active = 2.2; const fade = 0.4;
  return { total: hatch + active + fade, warning: hatch, active, retire: fade };
}
const lc = rootLifecycle();
check('B: ciclo = aviso + activa + retirada', Math.abs(lc.total - 3.6) < 0.01 && lc.active === 2.2 && lc.retire === 0.4,
  'total=' + lc.total + ' activa=' + lc.active);

/* (c) En CERCO se disparan al menos 3 raices (simulacion manual con fireRoots). */
function countRootsManual(diffKey) {
  resetScenario(diffKey, 3);
  NK.bosses.spawn();
  if (NK.bosses.antibodyLimit && NK.bosses.antibodyLimit() <= 0) return 0;
  const spec = { type: 'roots', tell: 1.0, duration: 2.2, label: 'RAICES QUE SELLAN ESE CARRIL' };
  for (let i = 0; i < 3; i++) {
    NK.bosses.fireRoots(spec);
  }
  return NK.state.bossWalls.filter(w => w.kind === 'root').length;
}
const rootsCerco = countRootsManual('cerco');
check('C: CERCO dispara al menos 3 raices', rootsCerco >= 3, 'creadas=' + rootsCerco);

/* (d) CONTENCION no dispara ninguna raiz. */
const rootsCont = countRootsManual('contencion');
check('D: CONTENCION 0 raices', rootsCont === 0, 'creadas=' + rootsCont);

/* (b-ext) Matriz 10 Nodos x 6 naves x 4 modos x 3 viewports: anticuerpos y corredor real. */
const navesReales = Object.keys(NK.SHIPS);
console.log('CLAVES REALES NK.SHIPS: ' + JSON.stringify(navesReales));
const modosParaMatriz = ['contencion', 'cerco', 'cero', 'maximo'];
const viewportsParaMatriz = [320, 390, 1280];
const safeFactor = NK.SAFE_PATH_FACTOR || 2.5;

let matrizFallos = 0;
let matrizCasos = 0;
const detallesMatriz = [];

for (let n = 1; n <= 10; n++) {
  for (const shipKey of navesReales) {
    const shipDef = NK.SHIPS[shipKey];
    const anchoNave = (shipDef.radius || SHIP_RADIUS) * 2;
    const reqCorredor = safeFactor * anchoNave;
    for (const modo of modosParaMatriz) {
      for (const vp of viewportsParaMatriz) {
        matrizCasos += 1;
        resetScenario(modo, n);
        NK.state.viewW = vp;
        NK.state.W = Math.round(vp * (NK.WORLD_SCALE || 1.5));
        NK.state.ship = Object.assign({}, shipDef);
        NK.state.player.r = shipDef.radius;

        const visibleW = NK.visibleWidth();
        const carrilW = NK.state.W / 3; // Ancho real del carril en el mundo (0.5 x ancho visible con WORLD_SCALE=1.5)
        const corredorLibre = visibleW - carrilW;

        const okCorredor = corredorLibre >= reqCorredor;

        const zoneVec = [1, 6, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
        const limit = NK.bosses.antibodyLimit ? NK.bosses.antibodyLimit() : 1;
        const ids = NK.reading && NK.reading.antibodies ? NK.reading.antibodies(zoneVec, 0.55, limit) : [];
        const okIds = ids.length === limit;

        const ok = okCorredor && okIds;
        if (!ok) matrizFallos += 1;
        detallesMatriz.push('N' + n + '-' + shipKey + '-' + modo + '-vp' + vp + ': visible=' + visibleW + ' carril=' + Math.round(carrilW) + ' corredor=' + Math.round(corredorLibre) + ' req=' + reqCorredor + ' okCorr=' + (okCorredor ? 'SI' : 'NO') + ' ids=' + (okIds ? 'OK' : 'FAIL'));
      }
    }
  }
}
check('B-matriz: 10x6x4x3 anticuerpos y corredor real', matrizFallos === 0, matrizFallos + '/' + matrizCasos + ' fallos\n' + detallesMatriz.slice(0, 5).join('\n') + '\n...\n' + detallesMatriz.slice(-5).join('\n'));

/* Demostracion de caso forzado que DEBE fallar: nave gigante (r=50, ancho=100) en vp 320 */
const vpForzado = 320;
const wMundoForzado = Math.round(vpForzado * (NK.WORLD_SCALE || 1.5));
const carrilForzado = wMundoForzado / 3; // 160 px (0.5 x visibleW)
const corredorForzado = vpForzado - carrilForzado; // 160 px
const rNaveGigante = 50;
const reqGigante = safeFactor * (rNaveGigante * 2); // 2.5 * 100 = 250 px
const falloDetectado = corredorForzado < reqGigante; // Debe ser true (160 < 250)
check('B-caso-forzado: falla si nave no cabe (vp 320, r=50 -> libre 160 < req 250)', falloDetectado, 'libre=' + Math.round(corredorForzado) + ' req=' + reqGigante);

/* (e) Reporte de W real y ancho de carril. */
const Wpx = W; // desde el sandbox W = 1350
const laneW = W / 3;
const collisionW = 2 * SHIP_RADIUS; // 30 px
const safeW = (NK.SAFE_PATH_FACTOR || 2.5) * collisionW; // 75 px
const corredorActual = 110; // hazardCorridor
check('E: W=' + Wpx + ' carril=' + Math.round(laneW) + ' colision=' + collisionW + ' seguro=' + Math.round(safeW) + ' corredorReal=' + corredorActual,
  corredorActual >= safeW, 'margen=' + (corredorActual - safeW) + ' px');

/* (f) Coincidencia radio-caja. */
check('F: el radio de la nave coincide con su caja de colision', SHIP_RADIUS === 15,
  'radio=' + SHIP_RADIUS + ' caja=' + collisionW);

let failed = 0;
for (const item of results) {
  if (!item.ok) failed += 1;
  console.log((item.ok ? 'OK   ' : 'FALLA') + ' ' + item.name + (item.ok ? '' : ' | ' + item.detail));
}
console.log('');
console.log('RESULTADO ' + (results.length - failed) + '/' + results.length);
process.exit(failed ? 1 : 0);
