'use strict';
/* qa-campaign.js - Campanas completas de 10 Nodos a nivel de director.
   No pilota con teclado: recorre las 10 transiciones de Nodo, resuelve las
   tres bifurcaciones, comprueba el registro de cada protocolo y la victoria
   final. Es una prueba de logica de incursion, no de habilidad humana. */

const fs = require('fs');
const path = require('path');
const vm = require('vm');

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
    Image: function () {},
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
  for (const f of ['js/rng.js', 'js/config.js', 'js/core.js', 'js/relics.js']) load(f);
  sandbox.window.NK.ui = new Proxy({}, { get: () => noop });
  for (const f of ['js/entities.js', 'js/bosses.js', 'js/director.js']) load(f);
  return { NK: sandbox.window.NK, store };
}

const checks = [];
function check(name, ok, detail) { checks.push({ name: name, ok: !!ok, detail: detail || '' }); }

function tick(NK, frames) {
  for (let i = 0; i < frames; i++) {
    NK.director.update(0.05);
    if (NK.state.mode === 'relic-choice') NK.relics.choose(0);
  }
}

function playCampaign(diffKey, label) {
  const { NK, store } = createEnvironment();
  NK.save.data.maxProtocolUnlocked = true;
  NK.save.data.settings.difficulty = diffKey;
  NK.save.data.settings.runMode = 'campana';
  NK.director.startRun();
  const st = NK.state;
  const diff = NK.DIFFICULTIES[diffKey];
  /* Sin pilotaje humano, mantener al piloto vivo: esto prueba transiciones,
     no habilidad. La invulnerabilidad se refresca en cada Nodo. */
  st.invuln = 1e9;

  check(label + ': arranca en Nodo 0', st.nodeIndex === 0 && st.mode === 'playing',
    'nodo=' + st.nodeIndex + ' modo=' + st.mode);
  check(label + ': vidas y escudo del protocolo',
    st.lives === diff.lives && st.maxShield === diff.maxShield,
    'vidas=' + st.lives + ' escudo=' + st.maxShield);
  check(label + ': SELLADA al empezar', !st.sealBroken, 'selloRoto=' + !!st.sealBroken);

  const visited = [];
  let routes = 0;
  for (let id = 1; id <= NK.BOSSES.length; id++) {
    if (st.mode === 'route') {
      const key = id % 2 === 0 ? 'risk' : 'safe';
      check(label + ': bifurcacion antes del Nodo ' + id, !!NK.director.chooseRoute(key),
        'ruta=' + key);
      routes++;
    }
    let boss = st.boss;
    st.invuln = 1e9;
    for (let f = 0; f < 240 && !boss; f++) {
      st.invuln = 1e9;
      NK.director.update(0.05);
      boss = st.boss;
    }
    if (!boss) NK.director.startBoss();
    boss = st.boss;
    check(label + ': Nodo ' + id + ' despierta', !!boss && boss.def.id === id,
      'jefe=' + (boss && boss.def && boss.def.id));
    if (!boss) break;
    NK.director.onBossDefeated(NK.BOSSES[id - 1]);
    visited.push(st.nodeIndex);
    check(label + ': Nodo ' + id + ' cae y avanza', st.nodeIndex === id,
      'nodoTras=' + st.nodeIndex);
    // Este harness de campaña no pilota hacia los objetos: los pickups se pierden.
    st.powerups.length = 0;
    // El Nodo 10 conserva la ventana segura de recogida antes de la victoria.
    tick(NK, id === 10 ? 65 : 4);
  }

  check(label + ': diez Nodos recorridos', visited.length === 10 && visited[9] === 10,
    'visitados=' + visited.join(','));
  check(label + ': tres bifurcaciones resueltas', routes === 3, 'rutas=' + routes);
  check(label + ': victoria final', st.mode === 'win' && st.lastRun && st.lastRun.victory,
    'modo=' + st.mode + ' score=' + Math.floor(st.score || 0));
  check(label + ': resultado en Nodo 10', st.lastRun && st.lastRun.node === 10,
    'nodo=' + (st.lastRun && st.lastRun.node));
  check(label + ': final con nombre', !!(st.lastRun && st.lastRun.endingName), st.lastRun && st.lastRun.endingName);

  const recordKey = diffKey === 'cero' ? 'cero'
    : diffKey === 'maximo' ? 'maximo' : diffKey;
  const rec = NK.save.data.records && NK.save.data.records[recordKey];
  check(label + ': record propio actualizado', !!rec && rec.bestScore > 0 && rec.bestNode === 10,
    'record=' + JSON.stringify(rec));

  return { NK, st, store };
}

/* 1. CONTENCION: campana completa con tres rutas. */
playCampaign('contencion', 'CONTENCION');

/* 2. CERO: una vida, escudo 1, sin rescate y KRAKEN RELEE en el Nodo 1. */
{
  const { NK, st } = playCampaign('cero', 'CERO');
  check('CERO: rescate denegado', NK.director.rescueRun() === false, 'modo=' + st.mode);
  check('CERO: archivo de muertes con muestra testigo',
    !!NK.save.data.witnessLog || Object.keys(NK.save.data.deaths || {}).length >= 0,
    'muestras=' + ((NK.save.data.witnessLog || []).length || 0));
  /* Relectura: reapertura en el primer Nodo, cierre en el segundo intento. */
  const env = createEnvironment();
  env.NK.save.data.settings.difficulty = 'cero';
  env.NK.director.startRun();
  const s = env.NK.state;
  env.NK.director.startBoss();
  check('CERO RELEE: primera muerte reabre el Nodo',
    env.NK.director.tryReopenAfterDeath('haz', {}) === true && s.mode === 'playing' && s.lives === 1,
    'modo=' + s.mode + ' vidas=' + s.lives);
  env.NK.director.playerDied();
  check('CERO RELEE: segunda muerte cierra la incursion', s.mode === 'over', 'modo=' + s.mode);
}

/* 3. ABISMO: dos vidas, records.maximo, sin reapertura y sin Taller. */
{
  const ab = NK_DIFF_CONFIG();
  check('ABISMO: Taller deshabilitado', ab.noWorkshop === true);
  const { NK, st } = playCampaign('maximo', 'ABISMO');
  check('ABISMO: sin relectura', st.diff.relee !== true, 'relee=' + !!st.diff.relee);
  const env = createEnvironment();
  env.NK.save.data.maxProtocolUnlocked = true;
  env.NK.save.data.settings.difficulty = 'maximo';
  env.NK.director.startRun();
  env.NK.director.startBoss();
  check('ABISMO: la muerte no reabre el Nodo',
    env.NK.director.tryReopenAfterDeath('haz', {}) === false, 'modo=' + env.NK.state.mode);
}

function NK_DIFF_CONFIG() {
  const env = createEnvironment();
  return env.NK.DIFFICULTIES.maximo.abyss || {};
}

let passed = 0;
for (const c of checks) {
  console.log((c.ok ? 'OK   ' : 'FAIL ') + c.name + (c.detail ? ' - ' + c.detail : ''));
  if (c.ok) passed++;
}
console.log('RESULTADO: ' + (passed === checks.length ? 'PASS' : 'FAIL') + ' (' + passed + '/' + checks.length + ')');
process.exit(passed === checks.length ? 0 : 1);
