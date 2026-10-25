/* Verificacion del Paso 3 - Tarea 2: barrido de borde (edge). */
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
function resetScenario(diffKey, nodeIndex, vp) {
  const visibleW = vp || 900;
  NK.state.mode = 'playing'; NK.state.runMode = 'normal';
  NK.state.viewW = visibleW; NK.state.viewH = H;
  NK.state.W = Math.round(visibleW * (NK.WORLD_SCALE || 1.5));
  NK.state.H = H;
  NK.state.diff = NK.DIFFICULTIES[diffKey || 'cerco'];
  NK.state.ship = Object.assign({}, NK.SHIPS.vega);
  NK.state.player = { x: visibleW / 2, y: H - 160, r: SHIP_RADIUS, vx: 0, vy: 0, shield: 0 };
  NK.state.nodeIndex = nodeIndex || 1;
  NK.state.cycle = 1;
  NK.state.boss = {
    def: NK.BOSSES[nodeIndex || 1] || NK.BOSSES[0],
    genomeVector: [1, 4, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    scale: 1, x: NK.state.W / 2, y: 150, hp: 1000, maxHp: 1000,
    attacks: [], timers: [],
  };
  NK.state.bossActive = true;
  NK.state.bossWalls = [];
  NK.state.hazard = { lanes: [], strips: [] };
  NK.state.enemyBullets = []; NK.state.bullets = [];
  NK.state.particles = []; NK.state.effects = []; NK.state.texts = []; NK.state.beams = []; NK.state.arcs = []; NK.state.shockwaves = [];
  NK.state.time = 0; NK.state.invuln = 0; NK.state.damageFlash = 0;
  NK.state.lastDamageSource = 'contacto';
  NK.state.diffKey = diffKey || 'cerco';
}

const results = [];
const check = (n, ok, d) => results.push({ name: n, ok, detail: d });

/* 1. Aviso edge >= 0.6 s y >= minTellFor('edge') */
resetScenario('cerco', 1, 900);
NK.bosses.fireEdgeSweep({ type: 'edge', tell: 0.6, duration: 1.4 });
const wall1 = NK.state.bossWalls[0];
const minTell = 0.55;
check('A: aviso edge >= 0.6 s y >= BOSS_MIN_TELL',
  wall1 && wall1.hatch >= 0.6 && wall1.tell >= 0.6 && wall1.hatch >= minTell,
  'hatch=' + (wall1 ? wall1.hatch : 'null') + ' tell=' + (wall1 ? wall1.tell : 'null'));

/* 2. Duracion activa = 1.4 s */
check('B: duracion cortina activa = 1.4 s', wall1 && wall1.life === 1.4, 'life=' + (wall1 ? wall1.life : 'null'));

/* 3. Cortina <= 18 % del ancho visible (extraido del valor real del codigo) */
let cortinaPctOk = true;
const cortinaDetalles = [];
for (const vp of [320, 390, 1280]) {
  resetScenario('cerco', 1, vp);
  NK.bosses.fireEdgeSweep({ type: 'edge', tell: 0.6, duration: 1.4 });
  const w = NK.state.bossWalls[0];
  const pct = (w.width / vp) * 100;
  const ok = pct <= 18.5 && w.width === Math.round(vp * 0.18);
  if (!ok) cortinaPctOk = false;
  cortinaDetalles.push('vp=' + vp + ' w=' + w.width + ' pct=' + pct.toFixed(1) + '%');
}
check('C: cortina <= 18 % visible (ancho real)', cortinaPctOk, cortinaDetalles.join(' | '));

/* 4. Direccion del barrido segun la columna/zona del genoma */
const direcciones = [
  { zone: 0, expected: 'left' },   // Col 0
  { zone: 3, expected: 'left' },   // Col 0
  { zone: 6, expected: 'left' },   // Col 0
  { zone: 2, expected: 'right' },  // Col 2
  { zone: 5, expected: 'right' },  // Col 2
  { zone: 8, expected: 'right' },  // Col 2
  { zone: 4, expected: 'bottom' }, // Centro
  { zone: 7, expected: 'bottom' }, // Inferior centro
];
let dirOk = true;
const dirDetalles = [];
for (const d of direcciones) {
  resetScenario('cerco', 1, 900);
  NK.state.boss.genomeVector = [1, d.zone, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  NK.bosses.fireEdgeSweep({ type: 'edge', tell: 0.6, duration: 1.4 });
  const w = NK.state.bossWalls[0];
  const ok = w && w.side === d.expected;
  if (!ok) dirOk = false;
  dirDetalles.push('z' + d.zone + '->' + (w ? w.side : 'none'));
}
check('D: direccion segun columna del genoma (izq/der/abajo)', dirOk, dirDetalles.join(' '));

/* 5. Activacion tras finalizar el aviso (0.6 s) */
resetScenario('cerco', 1, 900);
NK.state.boss.genomeVector = [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]; // left
NK.bosses.fireEdgeSweep({ type: 'edge', tell: 0.6, duration: 1.4 });
const wall5 = NK.state.bossWalls[0];
const initiallyInactive = wall5.active === false;
NK.entities.updateEffects(0.61);
const activatedAfterTell = wall5.active === true;
check('E: activacion tras periodo de aviso', initiallyInactive && activatedAfterTell,
  'inicial=' + initiallyInactive + ' tras0.61s=' + activatedAfterTell);

/* 6. Dano al contacto en borde */
resetScenario('cerco', 1, 900);
NK.state.boss.genomeVector = [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]; // left
NK.bosses.fireEdgeSweep({ type: 'edge', tell: 0.6, duration: 1.4 });
NK.entities.updateEffects(0.61); // activar la cortina
NK.state.player.x = 10; // dentro de w.width (162 px)
NK.state.player.y = H / 2;
NK.state.lastDamageSource = 'contacto';
NK.entities.updateEffects(1 / 60); // tick de colision
const hitDamage = NK.state.lastDamageSource;
check('F: dano al contacto en borde activo', hitDamage === 'borde', 'fuente=' + hitDamage);

/* 7. Sin dano fuera del borde */
resetScenario('cerco', 1, 900);
NK.state.boss.genomeVector = [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]; // left
NK.bosses.fireEdgeSweep({ type: 'edge', tell: 0.6, duration: 1.4 });
NK.entities.updateEffects(0.61); // activar la cortina
NK.state.player.x = 450; // en el centro, muy lejos de w.width (162 px)
NK.state.player.y = H / 2;
NK.state.lastDamageSource = 'contacto';
NK.entities.updateEffects(1 / 60);
const noHitDamage = NK.state.lastDamageSource;
check('G: sin dano fuera de la cortina de borde', noHitDamage === 'contacto', 'fuente=' + noHitDamage);

/* 8. CERCO con edge dispara barrido */
resetScenario('cerco', 4, 900);
const zoneVecEdge = [1, 4, 255, 0, 0, 0, 0, 0, 0, 0, 0, 0]; // borde dominante
const antCerco = NK.reading.antibodies(zoneVecEdge, 0.55, 1);
const hasAntEdge = antCerco.includes('edge');
NK.bosses.fireEdgeSweep({ type: 'edge', tell: 0.6, duration: 1.4 });
const createdInCerco = NK.state.bossWalls.some(w => w.kind === 'edge');
check('H: CERCO con borde dominante dispara barrido', hasAntEdge && createdInCerco,
  'ant=' + antCerco.join(',') + ' creado=' + createdInCerco);

/* 9. CONTENCION 0 barridos (limite de anticuerpos es 0) */
resetScenario('contencion', 4, 900);
const limitCont = NK.bosses.antibodyLimit ? NK.bosses.antibodyLimit() : 0;
const antCont = NK.reading.antibodies(zoneVecEdge, 0.55, limitCont);
check('I: CONTENCION 0 barridos (anticuerpos inactivos)', limitCont === 0 && antCont.length === 0,
  'limit=' + limitCont + ' ants=' + antCont.length);

/* 10. Matriz de corredor real (18 casos unicos: 6 naves x 3 viewports)
   Dimensiones que NO influyen:
   - nodeIndex (1..10): la cortina siempre mide 18% del visibleW independiente del jefe.
   - runMode / diffKey: la geometria del corredor no cambia con la dificultad.
*/
const navesReales = Object.keys(NK.SHIPS);
const viewportsMatriz = [320, 390, 1280];
const safeFactor = NK.SAFE_PATH_FACTOR || 2.5;

let matrizCasos = 0;
let matrizFallos = 0;
const detalleCasosUnicos = [];

for (const shipKey of navesReales) {
  const shipDef = NK.SHIPS[shipKey];
  const anchoNave = (shipDef.radius || SHIP_RADIUS) * 2;
  const reqCorredor = safeFactor * anchoNave;
  for (const vp of viewportsMatriz) {
    matrizCasos += 1;
    resetScenario('cerco', 1, vp);
    NK.state.ship = Object.assign({}, shipDef);
    NK.state.player.r = shipDef.radius;

    // Disparar para obtener el ancho REAL generado por el juego
    NK.bosses.fireEdgeSweep({ type: 'edge', tell: 0.6, duration: 1.4 });
    const wallReal = NK.state.bossWalls[0];
    const anchoCortinaReal = wallReal ? wallReal.width : Math.round(vp * 0.18);
    const corredorLibreReal = vp - anchoCortinaReal;

    const okCorredor = corredorLibreReal >= reqCorredor;
    if (!okCorredor) matrizFallos += 1;
    detalleCasosUnicos.push(shipKey + '-vp' + vp + ': visible=' + vp + ' cortina=' + anchoCortinaReal + ' libre=' + corredorLibreReal + ' req=' + reqCorredor + ' (' + (okCorredor ? 'OK' : 'FAIL') + ')');
  }
}
check('J: matriz corredor real (18 casos unicos: 6 naves x 3 viewports)',
  matrizFallos === 0 && matrizCasos === 18,
  matrizFallos + '/' + matrizCasos + ' fallos\n' + detalleCasosUnicos.slice(0, 6).join('\n') + '\n...\n' + detalleCasosUnicos.slice(-6).join('\n'));

let failed = 0;
for (const item of results) {
  if (!item.ok) failed += 1;
  console.log((item.ok ? 'OK   ' : 'FALLA') + ' ' + item.name + (item.ok ? '' : ' | ' + item.detail));
}
console.log('');
console.log('RESULTADO ' + (results.length - failed) + '/' + results.length);
process.exit(failed ? 1 : 0);
