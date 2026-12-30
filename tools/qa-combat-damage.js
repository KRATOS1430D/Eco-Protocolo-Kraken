/* ============================================================
   qa-combat-damage.js - La nave no es inmortal al iniciar partida.

   1. Al empezar una run, la invulnerabilidad inicial es acotada y
      baja hasta 0 con la simulacion real (updatePlayer + updateEffects).
   2. Con invulnerabilidad activa, damagePilot NO resta vida/escudo.
   3. Sin invulnerabilidad, un impacto real SI resta vida/escudo.
   ============================================================ */
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const noop = () => {};

function createEnvironment() {
  const store = {};
  const sandbox = {
    console, setTimeout, clearTimeout, setInterval, clearInterval,
    requestAnimationFrame: noop, cancelAnimationFrame: noop,
    performance: { now: () => Date.now() },
    URLSearchParams: function () { this.get = () => null; this.has = () => false; this.forEach = noop; },
    location: { search: '', href: '' },
    navigator: { userAgent: 'node', maxTouchPoints: 0 },
    Image: function Image() {},
    localStorage: {
      getItem: (k) => (Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null),
      setItem: (k, v) => { store[k] = String(v); },
      removeItem: (k) => { delete store[k]; },
    },
    document: {
      addEventListener: noop, removeEventListener: noop,
      getElementById: () => ({ style: {}, classList: { add: noop, remove: noop, toggle: noop }, textContent: '' }),
      querySelector: () => null, querySelectorAll: () => [],
    },
  };
  sandbox.window = sandbox;
  sandbox.window.NK = {};
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  const load = (f) => vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), sandbox, { filename: f });
  load('js/rng.js');
  load('js/config.js');
  load('js/core.js');
  sandbox.window.NK.ui = new Proxy(
    { showBanner: noop, updateHUD: noop, showToast: noop, showKrakenNote: noop, updateBossBar: noop, showBossBar: noop, showBossIntro: noop, hideFarewell: noop, showFarewell: noop },
    { get: (t, p) => (p in t ? t[p] : noop) },
  );
  load('js/entities.js');
  load('js/bosses.js');
  load('js/director.js');
  return { NK: sandbox.window.NK, sandbox };
}

const { NK } = createEnvironment();
const results = [];
function check(name, ok, detail) {
  results.push({ name, ok: !!ok });
  console.log((ok ? 'OK   ' : 'FAIL ') + name + (detail ? ': ' + detail : ''));
}

NK.director.startRun({});
const player = NK.players.local();
check('jugador creado al iniciar la run', !!player);

const initialInv = Number(player.invuln) || 0;
check('invulnerabilidad inicial acotada (<= 3 s)', initialInv <= 3, 'invuln=' + initialInv.toFixed(2));

let simError = '';
try {
  for (let i = 0; i < 300; i++) {
    NK.entities.updatePlayer(1 / 60);
    NK.entities.updateEffects(1 / 60);
  }
} catch (error) {
  simError = String(error && error.message || error);
}
check('la simulacion corre sin excepciones', !simError, simError);
const afterInv = Number(player.invuln) || 0;
check('la invulnerabilidad baja a 0 (deja de parpadear)', afterInv === 0, 'invuln=' + afterInv.toFixed(2));

// Impacto con invulnerabilidad: no debe restar nada.
player.invuln = 1;
NK.state.invuln = 1;
player.shield = 1;
player.lives = 3;
const beforeBlocked = player.lives + player.shield;
const blocked = NK.entities.damagePilot(player, 'qa', { x: player.x, y: player.y });
check('con invulnerabilidad el impacto no hace dano', blocked === false && player.lives + player.shield === beforeBlocked,
  'retorno=' + String(blocked));

// Impacto real: debe restar escudo o vida.
player.invuln = 0;
NK.state.invuln = 0;
const beforeHit = player.lives + player.shield;
const hit = NK.entities.damagePilot(player, 'qa', { x: player.x, y: player.y });
check('sin invulnerabilidad el impacto resta vida/escudo', hit !== false && player.lives + player.shield < beforeHit,
  'antes=' + beforeHit + ' despues=' + (player.lives + player.shield));

// Regresion: muerte -> reimpresion CERO -> dialogo en pausa -> reloj de juego.
NK.save.data.settings.difficulty = 'cero';
NK.save.data.settings.ship = 'titan';
NK.director.startRun({});
const revived = NK.players.local();
NK.state.nodeIndex = 1;
NK.state.boss = { def: { id: 2, name: 'COLMENA', shape: 'hive' }, attacks: [], timers: [], phase: 1 };
NK.state.bossActive = true;
revived.shield = 0;
revived.lives = 1;
revived.invuln = 0;
NK.state.invuln = 0;
const lethalReturn = NK.entities.damagePlayer('qa-dialog-revive');
check('CERO vuelve tras la primera muerte con invulnerabilidad acotada', lethalReturn !== false
  && NK.state.mode === 'playing' && revived.alive && revived.invuln > 1.5 && revived.invuln <= 2.5,
  'invuln=' + Number(revived.invuln).toFixed(2));
NK.state.mode = 'paused'; // diálogo modal: el tiempo de juego queda detenido.
for (let i = 0; i < 60; i++) NK.director.update(1 / 60);
check('el diálogo no consume ni altera la protección', Math.abs(revived.invuln - 2.2) < .001,
  'invuln=' + Number(revived.invuln).toFixed(2));
NK.state.mode = 'playing'; // cierre del diálogo y reanudación real.
for (let i = 0; i < 150; i++) {
  NK.entities.updatePlayer(1 / 60);
  NK.entities.updateEffects(1 / 60);
}
check('después de reanudar el reloj, la invulnerabilidad llega a cero', revived.invuln <= 0 && NK.state.invuln <= 0,
  'player=' + Number(revived.invuln).toFixed(2) + ' state=' + Number(NK.state.invuln).toFixed(2));
const beforeReviveHit = revived.lives + revived.shield;
const reviveHit = NK.entities.damagePilot(revived, 'qa-post-revive', { x: revived.x, y: revived.y });
check('el piloto reimpreso vuelve a recibir daño', reviveHit !== false && revived.lives + revived.shield < beforeReviveHit,
  'antes=' + beforeReviveHit + ' despues=' + (revived.lives + revived.shield));

// Tanda 1: Evasion Perfecta (ventana 100 ms, bala <= player.r, 40% cooldown, hitstop <= 0.020 s).
NK.save.data.settings.difficulty = 'contencion';
NK.save.data.settings.ship = 'vega';
NK.director.startRun({});
const pdPilot = NK.players.local();
NK.state.dodgeCooldown = 0;
NK.state.perfectDodges = 0;
NK.state.hitstop = 0;
NK.state.enemyBullets = [{ x: pdPilot.x + 2, y: pdPilot.y, vx: 0, vy: 120, r: 4 }];
NK.state.dodgeTap = true;
NK.entities.updatePlayer(1 / 60);
check('Evasion Perfecta activa en ventana 100 ms, devuelve 40% cooldown y hitstop <= 0.020 s',
  NK.state.perfectDodges === 1
  && Math.abs(NK.state.dodgeCooldown - 1.9 * 0.60) < 0.05
  && NK.state.hitstop > 0 && NK.state.hitstop <= 0.020,
  'count=' + NK.state.perfectDodges + ' cd=' + NK.state.dodgeCooldown.toFixed(2) + ' hitstop=' + NK.state.hitstop.toFixed(3));

// Tanda 1: Casco Critico (lives === 1) -> +25% recarga dash, +20% radio graze, 0 bono DPS.
pdPilot.lives = 2;
NK.state.dodgeCooldown = 1.0;
NK.entities.updatePlayer(0.2);
const cdNormal = NK.state.dodgeCooldown;
pdPilot.lives = 1;
NK.state.dodgeCooldown = 1.0;
NK.entities.updatePlayer(0.2);
const cdCritical = NK.state.dodgeCooldown;
check('Casco Critico (lives===1) acelera recarga de dash +25%',
  Math.abs((1 - cdCritical) / (1 - cdNormal) - 1.25) < 0.01,
  'normalDelta=' + (1 - cdNormal).toFixed(3) + ' critDelta=' + (1 - cdCritical).toFixed(3));

// Graze +20% en lives === 1: bala justo fuera del radio normal pero dentro del +20%.
const shipGrazeW = (NK.state.ship && NK.state.ship.grazeWindow) || 22;
const baseGrazeR = (pdPilot.r + 4) + shipGrazeW;
const testDist = baseGrazeR * 1.10;
NK.state.focus = false;
NK.state.graze = 0;
pdPilot.lives = 2;
NK.state.enemyBullets = [{ x: pdPilot.x + testDist, y: pdPilot.y, vx: 0, vy: 0, r: 4, grazed: false }];
NK.entities.updateEnemyBullets(0);
const grazeNormal = NK.state.graze;
pdPilot.lives = 1;
NK.state.enemyBullets = [{ x: pdPilot.x + testDist, y: pdPilot.y, vx: 0, vy: 0, r: 4, grazed: false }];
NK.entities.updateEnemyBullets(0);
const grazeCritical = NK.state.graze;
check('Casco Critico (lives===1) amplia radio de graze +20% sin bono de DPS',
  grazeNormal === 0 && grazeCritical > 0 && NK.state.ship.damage === NK.SHIPS.vega.damage,
  'normal=' + grazeNormal + ' crit=' + grazeCritical + ' dmg=' + NK.state.ship.damage);

// Tanda 1: retryInstant + skipSeenIntro salta intro ya vista y conserva nave/nodo.
let introCount = 0;
NK.ui.showBossIntro = () => { introCount++; };
NK.director.clearSeenBossIntros();
NK.director.startRun({});
NK.state.nodeIndex = 0;
NK.director.startBoss();
const introFirst = introCount;
NK.state.boss.hp = Math.round(NK.state.boss.maxHp * 0.25);
NK.director.playerDied();
NK.director.retryInstant();
check('retryInstant salta intro ya vista (skipSeenIntro) y mantiene nodo/jefe en <1s',
  introFirst >= 1 && introCount === introFirst && NK.state.skipSeenIntro === true
  && NK.state.boss && NK.state.boss.entryDuration <= 0.5 && NK.state.nodeIndex === 0,
  'antes=' + introFirst + ' despues=' + introCount + ' entry=' + (NK.state.boss ? NK.state.boss.entryDuration : -1));

const passed = results.filter((r) => r.ok).length;
console.log('\nRESULTADO COMBAT-DAMAGE: ' + passed + '/' + results.length);
process.exit(passed === results.length ? 0 : 1);
