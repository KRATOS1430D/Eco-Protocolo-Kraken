/* ============================================================
   Eco - Protocolo Kraken
   QA de Tanda 5:
   - Press Your Luck exclusivo de Boss Rush / Arquitecto (ausente en campana, sin auto-bank).
   - Eco Fantasma: grabacion/reproduccion ligera < 25 KB, try/catch y bloqueado en ?dev=1.
   - Anomalias de Registro: recompensa rara con 0 DPS permanente.
   - Sistemas que Colisionan: CARRONERO (desvio suave), COLMENA (Purga empuja capsulas),
     CANCERBERO/ORACULO (romper pieza interrumpe patron).
   ============================================================ */
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');
const results = [];

function check(name, ok, detail) {
  results.push({ name, ok: !!ok });
  console.log((ok ? 'OK   ' : 'FAIL ') + name + (detail ? ': ' + detail : ''));
}

function createHarness() {
  const store = {};
  const noop = () => {};
  const sandbox = {
    console, Math, Number, Array, Object, Set, Map, String, Boolean, JSON,
    Float32Array, Infinity, NaN, isFinite, parseInt, parseFloat, Date,
    URLSearchParams: function (q) {
      const m = new Map(String(q || '').replace(/^\?/, '').split('&').filter(Boolean).map((p) => p.split('=')));
      this.get = (k) => (m.has(k) ? m.get(k) : null);
    },
    location: { search: '' },
    navigator: { userAgent: 'node' },
    localStorage: {
      getItem: (k) => (Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null),
      setItem: (k, v) => { store[k] = String(v); },
      removeItem: (k) => { delete store[k]; },
    },
    performance: { now: () => 0 },
    requestAnimationFrame: noop, setTimeout: noop, clearTimeout: noop,
    MutationObserver: function () { this.observe = noop; },
    document: { head: { appendChild: noop }, body: { classList: { add: noop, remove: noop } }, createElement: () => ({ getContext: () => null, style: {} }), getElementById: () => null, querySelector: () => null, querySelectorAll: () => [] },
    NK: {},
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  for (const f of ['js/rng.js', 'js/config.js', 'js/core.js', 'js/save.js', 'js/run-mods.js', 'js/abyss-mods.js']) {
    vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), sandbox, { filename: f });
  }
  sandbox.NK.ui = new Proxy({}, { get: () => noop });
  sandbox.NK.audio = new Proxy({}, { get: () => noop });
  sandbox.NK.input = { movement: () => ({ x: 0, y: 0 }), isFocus: () => false, isFiring: () => false };
  for (const f of ['js/entities.js', 'js/bosses.js', 'js/director.js']) {
    vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), sandbox, { filename: f });
  }
  return { NK: sandbox.NK, sandbox, store };
}

const { NK, sandbox, store } = createHarness();

// 1. Press Your Luck ausente en campana, activo en Boss Rush / Arquitecto (sin auto-bank)
NK.director.startRun({ runMode: 'campana' });
const campaignFlag = NK.state.pressLuckActive;
NK.director.startRun({ runMode: 'descarga' });
const rushFlag = NK.state.pressLuckActive;
const scoreBefore = NK.state.score;
NK.director.onBossDefeated(NK.BOSSES[0]);
const potAfterRound1 = NK.state.pressLuckPot;
const noAutoBank = NK.state.pressLuckBanked === 0 && NK.state.score === scoreBefore;
// Forzar profundidad: +50% multiplicador, sin reparar casco
const pilot = NK.players.local();
pilot.lives = 1;
NK.director.resolvePressLuck('push');
const multAfterPush = NK.state.pressLuckMult;
const livesAfterPush = pilot.lives;
// Asegurar Registro: guarda bote y repara casco
NK.director.resolvePressLuck('bank');
check('Press Your Luck exclusivo Boss Rush/Arquitecto, sin auto-bank y push vs bank',
  campaignFlag === false && rushFlag === true && potAfterRound1 > 0 && noAutoBank
    && Math.abs(multAfterPush - 1.5) < 0.01 && livesAfterPush === 1
    && NK.state.pressLuckBanked === potAfterRound1 && NK.state.pressLuckPot === 0 && pilot.lives === 2,
  'pot=' + potAfterRound1 + ' mult=' + multAfterPush + ' banked=' + NK.state.pressLuckBanked);

// 2. Eco Fantasma: grabacion/reproduccion < 25 KB, bloqueado en ?dev=1 y try/catch seguro
sandbox.location.search = '?dev=1';
NK.ghost.startFight(1, true);
for (let i = 0; i < 10; i++) NK.ghost.sample(0.06, 400 + i * 5, 500, 0);
const devGhostSaved = NK.ghost.finishFight(true);
sandbox.location.search = '';
NK.ghost.startFight(1, true);
for (let i = 0; i < 20; i++) NK.ghost.sample(0.06, 300 + i * 4, 480, 1);
NK.ghost.onPhaseChange(2);
const realGhostSaved = NK.ghost.finishFight(true);
const rawGhost = store['navecitas.protocolo_kraken.ghost.v1.1'] || '';
NK.ghost.startFight(1, true);
NK.ghost.sample(0.12, 310, 480, 0);
const pb = NK.ghost.getPlayback();
check('Eco Fantasma: bloqueado en ?dev=1, serializa < 25 KB y reproduce posicion',
  devGhostSaved === false && realGhostSaved === true && rawGhost.length > 0 && rawGhost.length < 25 * 1024
    && pb.active === true && pb.x >= 300,
  'bytes=' + rawGhost.length + ' pbX=' + pb.x);

// 3. Anomalias de Registro: 0 DPS permanente y desbloqueo con maestria
const baseDmg = NK.state.ship.damage;
NK.state.graze = 30;
const anomRes = NK.anomalies.rollReward(NK.state, 0.05);
check('Anomalias de Registro desbloquean entrada secreta sin bono de DPS permanente',
  anomRes.triggered === true && anomRes.unlocked === true && anomRes.dpsBonus === 0
    && NK.anomalies.unlockedList().includes(anomRes.entry.id) && NK.state.ship.damage === baseDmg,
  'id=' + (anomRes.entry && anomRes.entry.id) + ' dmg=' + NK.state.ship.damage);

// 4. Sistemas que Colisionan:
// 4a. COLMENA: Purga empuja capsulas antes de fragmentarse
NK.state.W = 1280; NK.state.H = 720; NK.state.mode = 'playing';
const lp = NK.players.local();
lp.x = 640; lp.y = 400;
NK.state.ecoPurgeTimer = 2.0;
NK.state.ecoPurgeRadius = 118;
NK.state.enemyBullets = [{ x: 700, y: 400, vx: 0, vy: 50, r: 6, capsule: true, splitAt: 1.0 }];
NK.entities.updateEnemyBullets(0.05);
const capPushed = NK.state.enemyBullets.length === 1 && NK.state.enemyBullets[0].purgePushed === true && NK.state.enemyBullets[0].vx > 0;

// 4b. CARRONERO: succion desvia levemente balas enemigas cercanas
NK.state.ecoPurgeTimer = 0;
NK.state.nodeIndex = 4;
NK.bosses.spawn();
NK.state.boss.entering = false;
NK.state.boss.x = 640; NK.state.boss.y = 200;
NK.state.boss.drainTimer = 1.5;
NK.state.enemyBullets = [{ x: 500, y: 200, vx: 0, vy: 60, r: 4 }];
NK.bosses.update(0.1);
const carroneroPulled = NK.state.enemyBullets[0].vx > 0;

// 4c. CANCERBERO: romper pieza secundaria interrumpe patron activo
NK.state.nodeIndex = 7;
NK.bosses.spawn();
const canc = NK.state.boss;
canc.entering = false;
canc.danmaku = { state: 'action', warn: 0.3, action: 0.5, cool: 0, telegraphs: { clear() {} } };
for (let k = 0; k < (canc.weakPoint ? canc.weakPoint.breakHits : 4); k++) {
  NK.bosses.damage(5, { weakHit: true });
}
const cancInterrupted = canc.partBroken === true && canc.danmaku.state === 'idle' && canc.danmaku.action === 0;

check('Sistemas que Colisionan: COLMENA (Purga empuja capsula), CARRONERO (desvio suave) y CANCERBERO (ruptura interrumpe)',
  capPushed && carroneroPulled && cancInterrupted,
  'colmena=' + capPushed + ' carronero=' + carroneroPulled + ' cancerbero=' + cancInterrupted);

const passed = results.filter((r) => r.ok).length;
console.log('\nRESULTADO TANDA5: ' + passed + '/' + results.length);
process.exit(passed === results.length ? 0 : 1);
