/* qa-sessionlog.js - Registro de sesion en memoria para validacion humana */
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.resolve(__dirname, '..');
const noop = () => {};

function createEnvironment() {
  const store = {};
  const elements = {};
  const sandbox = {
    console, setTimeout, clearTimeout, setInterval, clearInterval,
    requestAnimationFrame: noop, cancelAnimationFrame: noop,
    performance: { now: () => Date.now() },
    URLSearchParams: function (s) {
      this.get = () => null; this.has = () => false; this.forEach = noop; this.toString = () => '';
    },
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
      getElementById: (id) => {
        if (!elements[id]) elements[id] = { style: {}, dataset: {}, classList: { add: noop, remove: noop, toggle: noop }, textContent: '' };
        return elements[id];
      },
      querySelector: () => null, querySelectorAll: () => [],
      createElement: () => ({ style: {}, dataset: {}, classList: { add: noop, remove: noop, toggle: noop }, setAttribute: noop, appendChild: noop, remove: noop, focus: noop, select: noop, addEventListener: noop }),
      body: { appendChild: noop, removeChild: noop },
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
  sandbox.window.NK.audio = new Proxy({}, { get: () => noop });
  sandbox.window.NK.ui = new Proxy({ showBanner: noop, updateHUD: noop, showToast: noop, showKrakenNote: noop }, { get: (t, p) => (p in t ? t[p] : noop) });
  load('js/entities.js');
  load('js/bosses.js');
  load('js/director.js');

  return { NK: sandbox.window.NK, store, elements };
}

const env = createEnvironment();
const NK = env.NK;

const results = [];
function check(name, ok, detail) {
  results.push({ name, ok, detail: detail || '' });
}
function lastEvent() {
  const lines = NK.sessionLog ? NK.sessionLog.toText().split('\n') : [];
  return lines.length > 1 ? lines[lines.length - 1].split('\t') : [];
}
function eventTypes() {
  const lines = NK.sessionLog ? NK.sessionLog.toText().split('\n').slice(1) : [];
  return lines.map((l) => l.split('\t')[1]);
}

function start(diff) {
  NK.save.data.maxProtocolUnlocked = true;
  NK.save.data.settings.difficulty = diff;
  NK.director.startRun();
  const W = NK.state.W || 360;
  const H = NK.state.H || 640;
  NK.state.W = W;
  NK.state.H = H;
  const lives = NK.state.diff.oneLife ? 1 : 2;
  NK.state.player = { x: Math.round(W / 2), y: Math.round(H * 3 / 4), r: 15, shield: 0, lives: lives };
  NK.state.lives = lives;
  NK.state.invuln = 0;
  NK.state.mode = 'playing';
  NK.state.nodeIndex = 1;
  NK.state.score = 100;
  NK.state.graze = 12;
  NK.state.boss = { def: { id: 2, name: 'OOTECA' }, phase: 2, attacks: [], timers: [] };
  NK.state.bossActive = true;
  NK.state.lastDamageSource = 'proyectil';
  const grade = env.elements['hud-grade'] || (env.elements['hud-grade'] = { style: {}, dataset: {}, classList: { add: noop, remove: noop, toggle: noop }, textContent: '' });
  grade.dataset.grade = 'S';
}
/* El dano vive en el piloto (player.lives); state.lives es su espejo local. */
function setLives(n) {
  NK.state.lives = n;
  if (NK.state.player) NK.state.player.lives = n;
}

/* Existe la API */
check('NK.sessionLog existe con push/clear/toText',
  !!NK.sessionLog && typeof NK.sessionLog.push === 'function' && typeof NK.sessionLog.clear === 'function' && typeof NK.sessionLog.toText === 'function');

if (!NK.sessionLog) {
  console.log('FALLA NK.sessionLog no existe (codigo actual)');
  console.log('\nRESULTADO SESSIONLOG: 0/1');
  process.exit(1);
}

/* Cabecera */
start('cero');
const header = NK.sessionLog.toText().split('\n')[0] || '';
check('cabecera #KRAKEN-LOG v1 con build/diff/seed/vista',
  /^#KRAKEN-LOG v1 build=.+ diff=cero seed=.+ vista=\d+x\d+$/.test(header), header);

/* 1. impacto absorbido por escudo */
start('contencion');
NK.state.player.shield = 1;
setLives(2);
NK.entities.damagePlayer('proyectil', { x: 10, y: 10 });
let e = lastEvent();
check('HIT absorbido por escudo registra escudo 0 y vidas 2',
  e[1] === 'HIT' && e[9] === '0' && e[8] === '2' && e[10] === '1', e.join('|'));
check('x% e y% son porcentajes 0-100 del area jugable',
  Number(e[5]) >= 0 && Number(e[5]) <= 100 && Number(e[6]) >= 0 && Number(e[6]) <= 100,
  'x=' + e[5] + ' y=' + e[6]);

/* 2. impacto que cuesta vida */
start('contencion');
NK.state.player.shield = 0;
setLives(2);
NK.entities.damagePlayer('haz', { x: 10, y: 10 });
e = lastEvent();
check('HIT que cuesta vida registra vidas 1 y ataque haz',
  e[1] === 'HIT' && e[8] === '1' && e[4] === 'haz', e.join('|'));

/* 3. muerte con reapertura en CERO */
start('cero');
setLives(1);
NK.state.player.shield = 0;
NK.entities.damagePlayer('proyectil', { x: 10, y: 10 });
const ceroTypes = eventTypes();
check('CERO: primera muerte reabre y NO emite NODEEND/RUNEND',
  NK.state.mode === 'playing' && ceroTypes.includes('HIT') && !ceroTypes.includes('NODEEND') && !ceroTypes.includes('RUNEND'),
  'mode=' + NK.state.mode + ' tipos=' + ceroTypes.join(','));

/* 4. muerte sin reapertura: NODEEND + RUNEND */
start('contencion');
setLives(1);
NK.state.player.shield = 0;
NK.entities.damagePlayer('proyectil', { x: 10, y: 10 });
const deathTypes = eventTypes();
e = lastEvent();
check('CONTENCION: muerte emite HIT, NODEEND y RUNEND',
  NK.state.mode === 'over' && deathTypes.includes('HIT') && deathTypes.includes('NODEEND') && deathTypes.includes('RUNEND'),
  'mode=' + NK.state.mode + ' tipos=' + deathTypes.join(','));
check('RUNEND trae grado y chatarra convertida',
  e[1] === 'RUNEND' && e[15] === 'S' && e[16] !== '-', e.join('|'));

/* 5. Nodo completado */
start('contencion');
NK.state.boss = { def: { id: 2, name: 'OOTECA' }, phase: 2, attacks: [], timers: [] };
NK.director.onBossDefeated({ id: 2, name: 'OOTECA' });
e = lastEvent();
check('Nodo completado emite NODEEND con nodo y tiempo de Nodo',
  e[1] === 'NODEEND' && e[2] === '2' && e[7] !== '-', e.join('|'));

/* 6. campos de cada linea */
const body = NK.sessionLog.toText().split('\n').slice(1);
check('todas las lineas tienen 17 campos',
  body.length > 0 && body.every((l) => l.split('\t').length === 17),
  'lineas=' + body.length + ' campos=' + (body[0] ? body[0].split('\t').length : 0));

/* 7. tope 300 */
NK.sessionLog.clear();
for (let i = 0; i < 305; i++) NK.sessionLog.push('HIT', { ataque: 'A' + i });
const capped = NK.sessionLog.toText().split('\n');
check('tope de 300 eventos descarta los mas viejos',
  capped.length === 301 && capped[1].split('\t')[4] === 'A5',
  'lineas=' + (capped.length - 1) + ' primera=' + capped[1].split('\t')[4]);

/* 8. ASCII puro */
const text = NK.sessionLog.toText();
check('toText solo contiene ASCII', /^[\x09\x0A\x20-\x7E]*$/.test(text), 'len=' + text.length);

/* 9. nada persistido */
start('contencion');
const before = JSON.stringify(env.store);
const keysBefore = Object.keys(env.store).length;
NK.sessionLog.push('HIT');
NK.sessionLog.push('NODEEND');
NK.sessionLog.push('RUNEND');
const after = JSON.stringify(env.store);
check('localStorage identico y sin claves nuevas',
  before === after && Object.keys(env.store).length === keysBefore,
  'claves=' + keysBefore + '->' + Object.keys(env.store).length);

/* 10. una excepcion del registro no rompe dano ni muerte */
start('contencion');
setLives(2);
NK.state.player.shield = 0;
const realPush = NK.sessionLog.push;
NK.sessionLog.push = () => { throw new Error('fallo inyectado'); };
let threw = false;
try { NK.entities.damagePlayer('proyectil', { x: 10, y: 10 }); } catch (err) { threw = true; }
const lived = NK.state.lives === 1 && NK.state.mode === 'playing';
setLives(1);
NK.state.invuln = 0;
NK.state.player.invuln = 0;
try { NK.entities.damagePlayer('proyectil', { x: 10, y: 10 }); } catch (err) { threw = true; }
const died = NK.state.mode === 'over';
NK.sessionLog.push = realPush;
check('excepcion del registro no rompe dano ni muerte', !threw && lived && died,
  'threw=' + threw + ' lived=' + lived + ' died=' + died);

let passed = 0;
for (const r of results) {
  console.log((r.ok ? 'OK   ' : 'FALLA') + ' ' + r.name + (r.detail ? ' [' + r.detail + ']' : ''));
  if (r.ok) passed++;
}
console.log('\nRESULTADO SESSIONLOG: ' + passed + '/' + results.length);
process.exit(passed === results.length ? 0 : 1);
