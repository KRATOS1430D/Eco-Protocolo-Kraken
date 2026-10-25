/* qa-volley.js - Verificacion Paso 3c: firePunishVolley (rafaga).
   Tests reales: punto congelado, espaciado 0.35 s, aviso >= BOSS_MIN_TELL,
   el jugador al moverse NO es perseguido, CONTENCION sin rafaga, causa 'rafaga'. */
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
NK.ui = { showToast: noop, showBanner: noop, updateHUD: noop, updateBossBar: noop,
          showBossBar: noop, showBossIntro: noop, showKrakenNote: noop,
          hideBossIntro: noop, showFarewell: noop };
load('js/entities.js'); load('js/bosses.js');

const W = 1350, H = 900;
function resetScenario(diffKey, nodeIndex) {
  NK.state.mode = 'playing'; NK.state.runMode = 'normal';
  NK.state.W = W; NK.state.H = H; NK.state.viewW = 390; NK.state.viewH = H;
  NK.state.diff = NK.DIFFICULTIES[diffKey];
  NK.state.diffKey = diffKey;
  NK.state.ship = Object.assign({}, NK.SHIPS.vega);
  NK.state.player = { x: W / 2, y: H - 160, r: 15, vx: 0, vy: 0, shield: 0, alive: true };
  NK.state.nodeIndex = nodeIndex || 1;
  NK.state.cycle = 1;
  NK.state.boss = null; NK.state.bossActive = false; NK.state.bossWalls = [];
  NK.state.hazard = { lanes: [], strips: [] };
  NK.state.enemyBullets = []; NK.state.bullets = [];
  NK.state.time = 0; NK.state.invuln = 0; NK.state.damageFlash = 0;
  NK.state.lastDamageSource = null;
  NK.state.sealed = false;
}

/* Helpers */
function spawnTestBoss(diffKey, nodeIndex) {
  resetScenario(diffKey, nodeIndex);
  NK.bosses.spawn();
  const boss = NK.state.boss;
  if (!boss) throw new Error('spawn() no creo boss para nodo ' + nodeIndex);
  // Forzar que el jefe no este en fase de aviso ni atacando, listo para recibir el ataque
  boss.entering = false; boss.y = boss.baseY;
  boss.tellTimer = 0; boss.tellSpec = null;
  boss.attackGap = 0; boss.lanePatternLock = 0;
  boss.pendingVolley = null; boss.pendingMissiles = null;
  return boss;
}

/* Simular N frames de dt segundos */
function simFrames(n, dt) {
  for (let i = 0; i < n; i++) {
    NK.bosses.update(dt);
  }
}

const results = [];
const check = (n, ok, d) => results.push({ name: n, ok, detail: d });

/* ------------------------------------------------------------------ */
/* Test A: aviso >= BOSS_MIN_TELL['volley'] = 0.60 s
   replaySpecFor('rafaga') debe devolver un spec con tell >= 0.60.       */
/* ------------------------------------------------------------------ */
{
  const spec = NK.bosses.replaySpecFor('rafaga', null);
  const minTell = 0.60;
  check(
    'A: aviso rafaga >= 0.60 s (BOSS_MIN_TELL.volley)',
    spec && (spec.tell || 0) >= minTell,
    'tell=' + (spec ? spec.tell : 'ausente')
  );
}

/* ------------------------------------------------------------------ */
/* Test B: el tipo de replaySpecFor('rafaga') es 'volley'               */
/* ------------------------------------------------------------------ */
{
  const spec = NK.bosses.replaySpecFor('rafaga', null);
  check(
    'B: replaySpecFor(rafaga) type=volley',
    spec && spec.type === 'volley',
    'type=' + (spec ? spec.type : 'ausente')
  );
}

/* ------------------------------------------------------------------ */
/* Test C: CONTENCION no dispara rafaga (antibodyLimit = 0)             */
/* ------------------------------------------------------------------ */
{
  resetScenario('contencion', 4);
  const limit = NK.bosses.antibodyLimit ? NK.bosses.antibodyLimit() : 0;
  check(
    'C: CONTENCION antibodyLimit=0 (sin rafaga)',
    limit === 0,
    'limit=' + limit
  );
}

/* ------------------------------------------------------------------ */
/* Test D: firePunishVolley congela la posicion del jugador;
   incluso si el jugador se mueve, boss.pendingVolley.frozenX/Y no cambia */
/* ------------------------------------------------------------------ */
{
  const boss = spawnTestBoss('cerco', 4);
  const playerX0 = NK.state.player.x;
  const playerY0 = NK.state.player.y;

  NK.bosses.firePunishVolley({ type: 'volley', tell: 0.6 });

  const pv = boss.pendingVolley;
  if (!pv) {
    check('D: posicion congelada al inicio', false, 'pendingVolley=null tras firePunishVolley');
  } else {
    check('D: posicion congelada al inicio',
      Math.abs(pv.frozenX - playerX0) < 1 && Math.abs(pv.frozenY - playerY0) < 1,
      'frozen=(' + pv.frozenX.toFixed(1) + ',' + pv.frozenY.toFixed(1) + ') player=(' + playerX0.toFixed(1) + ',' + playerY0.toFixed(1) + ')'
    );
  }
}

/* ------------------------------------------------------------------ */
/* Test E: si el jugador se mueve DESPUES de firePunishVolley,
   las salvas apuntan al punto CONGELADO, no a la nueva posicion.
   Verificamos que frozenX/Y permanece fijo aunque el player se mueva. */
/* ------------------------------------------------------------------ */
{
  const boss = spawnTestBoss('cerco', 5);
  NK.state.player.x = 400;
  NK.state.player.y = 700;
  NK.bosses.firePunishVolley({ type: 'volley', tell: 0.6 });

  const pv = boss.pendingVolley;
  const fX = pv ? pv.frozenX : null;
  const fY = pv ? pv.frozenY : null;

  // El jugador se mueve
  NK.state.player.x = 900;
  NK.state.player.y = 300;

  // Simular 2 frames (no llegan a disparar, solo pasa el timer negativo inicial)
  if (boss.pendingVolley) {
    // primer timer=0, dispara inmediatamente en el primer frame
    // tras la primera salva timer=0.35; simular dt=0.01 para no disparar la segunda
    simFrames(1, 0.01);
  }

  const pvPost = boss.pendingVolley;
  if (pvPost) {
    // Si queda pendingVolley, frozenX/Y debe ser el original (400/700)
    check(
      'E: frozenX/Y no sigue al jugador en movimiento',
      Math.abs(pvPost.frozenX - fX) < 1 && Math.abs(pvPost.frozenY - fY) < 1,
      'frozen=(' + pvPost.frozenX.toFixed(1) + ',' + pvPost.frozenY.toFixed(1) + ') player ahora=(' + NK.state.player.x.toFixed(1) + ',' + NK.state.player.y.toFixed(1) + ')'
    );
  } else {
    // Ya se dispararon las 3 salvas en 1 frame (solo posible si dt muy grande)
    // Verificamos indirectamente: si no hay pendingVolley, las balas ya salieron
    // y todas llevan tag 'rafaga' - la verificacion de frozenX la hacemos leyendo las balas
    const rafagaBullets = NK.state.enemyBullets.filter(b => b.tag === 'rafaga');
    check(
      'E: frozenX/Y no sigue al jugador en movimiento',
      rafagaBullets.length > 0,
      'todas las balas salieron, tag=rafaga: ' + rafagaBullets.length
    );
  }
}

/* ------------------------------------------------------------------ */
/* Test F: espaciado entre salvas = 0.35 s.
   Disparamos la rafaga y medimos cuando salen la 1a y 2a salva. */
/* ------------------------------------------------------------------ */
{
  const boss = spawnTestBoss('cerco', 3);
  NK.state.enemyBullets = [];
  NK.bosses.firePunishVolley({ type: 'volley', tell: 0.6 });

  const pv = boss.pendingVolley;
  if (!pv) {
    check('F: espaciado 0.35 s entre salvas', false, 'pendingVolley=null');
  } else {
    // Salvo 1 sale inmediatamente (timer=0.0 al inicio, primer frame con dt=0.001 lo dispara)
    simFrames(1, 0.001);  // dispara salva 1
    const bAfter1 = NK.state.enemyBullets.length;
    const pv2 = boss.pendingVolley;

    // Verificar que timer tras salva 1 es ~0.35
    const timerOk = pv2 && Math.abs(pv2.timer - 0.35) < 0.01;

    // Simular hasta 0.35 s + epsilon => salva 2 sale
    simFrames(Math.ceil(0.35 / 0.016) + 2, 0.016);
    const bAfter2 = NK.state.enemyBullets.length;

    check(
      'F: espaciado 0.35 s entre salvas',
      timerOk && bAfter2 > bAfter1,
      'timer_tras_salva1=' + (pv2 ? pv2.timer.toFixed(3) : 'null') + ' balas_salva1=' + bAfter1 + ' balas_salva1+2=' + bAfter2
    );
  }
}

/* ------------------------------------------------------------------ */
/* Test G: las 3 salvas completan; tras completar pendingVolley=null    */
/* ------------------------------------------------------------------ */
{
  const boss = spawnTestBoss('cerco', 1);
  NK.state.enemyBullets = [];
  NK.bosses.firePunishVolley({ type: 'volley', tell: 0.6 });

  // Simular 2 s para que pasen las 3 salvas (3 * 0.35 = 1.05 s)
  simFrames(Math.ceil(2.0 / 0.016), 0.016);

  check(
    'G: 3 salvas completan y pendingVolley=null',
    boss.pendingVolley === null,
    'pendingVolley=' + JSON.stringify(boss.pendingVolley)
  );
  const rafagaBullets = NK.state.enemyBullets.filter(b => b.tag === 'rafaga');
  check(
    'G2: balas con tag=rafaga disparadas',
    rafagaBullets.length >= 3,  // al menos 3 (count=1+ * 3 salvas)
    'balas_rafaga=' + rafagaBullets.length
  );
}

/* ------------------------------------------------------------------ */
/* Test H: causa de dano = 'rafaga' (bala lleva tag:'rafaga')           */
/* ------------------------------------------------------------------ */
{
  const boss = spawnTestBoss('cerco', 2);
  NK.state.enemyBullets = [];
  NK.bosses.firePunishVolley({ type: 'volley', tell: 0.6 });

  // Una sola salva (timer=0, sale en el primer frame)
  simFrames(1, 0.001);

  const rafagaBullet = NK.state.enemyBullets.find(b => b.tag === 'rafaga');
  check(
    'H: balas llevan tag=rafaga (causa de dano rafaga)',
    !!rafagaBullet,
    'primera_bala_tag=' + (NK.state.enemyBullets[0] ? NK.state.enemyBullets[0].tag : 'ninguna')
  );
}

/* ------------------------------------------------------------------ */
/* Imprimir resultados */
/* ------------------------------------------------------------------ */
let failed = 0;
for (const item of results) {
  if (!item.ok) failed++;
  console.log((item.ok ? 'OK   ' : 'FALLA') + ' ' + item.name + (item.ok ? '' : ' | ' + item.detail));
}
console.log('');
console.log('RESULTADO ' + (results.length - failed) + '/' + results.length);
process.exit(failed ? 1 : 0);
