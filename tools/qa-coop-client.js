/* qa-coop-client.js - Verificacion del cliente co-op (js/multiplayer.js)
   sin navegador: vidas iniciales de pilotos remotos, etiquetas del panel y
   fase de campana en el snapshot del anfitrion. */
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.resolve(__dirname, '..');
const noop = () => {};

const sandbox = {
  console, setTimeout, clearTimeout, setInterval, clearInterval,
  requestAnimationFrame: noop, cancelAnimationFrame: noop,
  performance: { now: () => Date.now() },
  URLSearchParams,
  WebSocket: { OPEN: 1 },
  location: { search: '', href: '' },
  navigator: { userAgent: 'node', maxTouchPoints: 0 },
  Image: function Image() {},
  localStorage: { getItem: () => null, setItem: noop, removeItem: noop },
  addEventListener: noop, removeEventListener: noop,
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

const load = (file) => vm.runInContext(fs.readFileSync(path.join(root, file), 'utf8'), sandbox, { filename: file });
load('js/rng.js');
load('js/config.js');
load('js/core.js');
const NK = sandbox.window.NK;
NK.audio = new Proxy({}, { get: () => noop });
NK.ui = new Proxy({}, { get: () => noop });

function localPlayer(id, diff, shipKey) {
  return {
    id, x: 500, y: 500, vx: 0, vy: 0, r: 15, shield: 0,
    lives: diff.oneLife ? 1 : diff.lives, invuln: 0.85, alive: true,
    shipKey: shipKey || 'vega', input: {},
  };
}

let lastStartRun = null;
NK.director = {
  startRun(opts) {
    lastStartRun = opts;
    const diff = NK.DIFFICULTIES[opts.multiplayerDifficulty] || NK.DIFFICULTIES.contencion;
    NK.state.diff = diff;
    NK.state.difficulty = diff.key;
    NK.state.mode = 'playing';
    NK.state.player = [localPlayer('p1', diff, NK.state.shipKey || 'vega')];
  },
};
NK.entities = {
  startPlayer() {
    const diff = NK.state.diff || NK.DIFFICULTIES.contencion;
    NK.state.mode = 'playing';
    NK.state.player = [localPlayer('p2', diff, NK.state.shipKey || 'vega')];
  },
};

load('js/multiplayer.js');
const mp = NK.multiplayer;

function fakeOverlay() {
  const els = {
    campaign: { textContent: '' },
    group: { textContent: '' },
    route: { style: { display: '' } },
  };
  const overlay = {
    querySelector(sel) {
      if (sel === '[data-mp-campaign]') return els.campaign;
      if (sel === '[data-mp-group]') return els.group;
      if (sel === '[data-mp-route]') return els.route;
      return null;
    },
  };
  return { overlay, els };
}

function runSnapshot(opts) {
  const c = mp.client;
  c.active = true;
  c.role = opts.role || 'host';
  c.playerId = opts.selfId;
  c.difficulty = opts.difficulty;
  c.roomPlayers = opts.roomPlayers || [];
  NK.state.multiplayerActive = false;
  NK.state.player = undefined;
  NK.state.shipKey = opts.shipKey || 'vega';
  NK.state.W = 1000;
  NK.state.H = 700;
  const ui = fakeOverlay();
  c.overlay = ui.overlay;
  const snapshot = Object.assign({
    serverTick: 1, node: 1, nodeName: 'VIGIA', campaignPhase: 'waves',
    wave: 0, wavesTotal: 0, scoreShared: 0, sealBroken: false,
    mode: 'playing', difficulty: opts.difficulty, players: [],
  }, opts.snapshot || {});
  mp.applySnapshot({ mode: 'full', snapshot });
  return ui.els;
}

const results = [];
function check(name, ok, detail) {
  results.push({ name, ok: !!ok, detail: detail || '' });
}

/* 1. CERO: el piloto remoto nace con 1 vida aunque su nave sume vida */
runSnapshot({
  role: 'host', selfId: 'p1', difficulty: 'cero',
  roomPlayers: [{ id: 'p1', ship: 'vega' }, { id: 'p2', ship: 'titan' }],
});
const ceroRemote = (NK.state.player || []).find((p) => p && p.id === 'p2');
check('CERO: piloto remoto con 1 vida (nave titan no suma)',
  !!ceroRemote && ceroRemote.lives === 1, 'lives=' + (ceroRemote && ceroRemote.lives));

/* 2. CONTENCION: vidas de la dificultad + modificador de la nave */
runSnapshot({
  role: 'host', selfId: 'p1', difficulty: 'contencion',
  roomPlayers: [{ id: 'p1', ship: 'vega' }, { id: 'p2', ship: 'vega' }],
});
const vegaRemote = (NK.state.player || []).find((p) => p && p.id === 'p2');
check('CONTENCION: piloto remoto vega con 4 vidas',
  !!vegaRemote && vegaRemote.lives === 4, 'lives=' + (vegaRemote && vegaRemote.lives));

runSnapshot({
  role: 'host', selfId: 'p1', difficulty: 'contencion',
  roomPlayers: [{ id: 'p1', ship: 'vega' }, { id: 'p2', ship: 'titan' }],
});
const titanRemote = (NK.state.player || []).find((p) => p && p.id === 'p2');
check('CONTENCION: piloto remoto titan con 5 vidas (tope MAX_LIVES)',
  !!titanRemote && titanRemote.lives === 5, 'lives=' + (titanRemote && titanRemote.lives));

/* 3. Anfitrion: linea de campana propia al arrancar */
const hostUi = runSnapshot({
  role: 'host', selfId: 'p1', difficulty: 'contencion',
  roomPlayers: [{ id: 'p1', ship: 'vega' }, { id: 'p2', ship: 'vega' }],
});
check('host: linea de campana indica anfitrion en curso',
  hostUi.campaign.textContent === 'ANFITRION - CAMPANA EN CURSO',
  hostUi.campaign.textContent);
mp.update(0.016);
check('host: panel de grupo sale del estado vivo de ambos pilotos',
  hostUi.group.textContent === 'P1 VIVO / V4 E0 · P2 VIVO / V4 E0',
  hostUi.group.textContent);
check('host: el snapshot usa la dificultad pedida', lastStartRun && lastStartRun.multiplayerDifficulty === 'contencion',
  JSON.stringify(lastStartRun));

/* 4. Invitado: fase waves sin oleadas discretas no muestra 0/0 */
const guestPlayers = [
  { id: 'p1', x: 500, y: 500, vx: 0, vy: 0, shield: 0, lives: 4, invuln: 0, alive: true, ship: 'vega' },
  { id: 'p2', x: 520, y: 560, vx: 0, vy: 0, shield: 0, lives: 4, invuln: 0, alive: true, ship: 'vega' },
];
const guestUi = runSnapshot({
  role: 'guest', selfId: 'p2', difficulty: 'contencion',
  roomPlayers: [{ id: 'p1', ship: 'vega' }, { id: 'p2', ship: 'vega' }],
  snapshot: { players: guestPlayers },
});
check('guest: fase waves sin total muestra OLEADA (sin 0/0)',
  guestUi.campaign.textContent === 'NODO 1 VIGIA / OLEADA / SCORE 0 / SELLADA',
  guestUi.campaign.textContent);
check('guest: HUD de grupo refleja vidas de ambos pilotos',
  guestUi.group.textContent === 'P1 VIVO / V4 E0 · P2 VIVO / V4 E0',
  guestUi.group.textContent);

/* 5. Compatibilidad: si el snapshot trae oleadas totales, se muestran */
const legacyUi = runSnapshot({
  role: 'guest', selfId: 'p2', difficulty: 'contencion',
  roomPlayers: [{ id: 'p1', ship: 'vega' }, { id: 'p2', ship: 'vega' }],
  snapshot: { players: guestPlayers, wave: 1, wavesTotal: 3 },
});
check('guest: oleadas con total siguen mostrando OLEADA 1/3',
  legacyUi.campaign.textContent.indexOf('OLEADA 1/3') >= 0, legacyUi.campaign.textContent);

/* 6. Anfitrion: fuera de 'playing' sigue enviando snapshot con modo, ruta y resultado. */
{
  const sent = [];
  runSnapshot({
    role: 'host', selfId: 'p1', difficulty: 'contencion',
    roomPlayers: [{ id: 'p1', ship: 'vega' }, { id: 'p2', ship: 'vega' }],
  });
  const c = mp.client;
  c.socket = { readyState: 1, send(raw) { sent.push(JSON.parse(raw)); } };
  c.lastSnapshotSentAt = 0;
  NK.state.mode = 'over';
  NK.state.lastRun = { score: 1234, node: 2, cycle: 1, scrap: 40, victory: false, ship: 'vega', difficulty: 'Contencion' };
  NK.state.pendingRoute = null;
  mp.afterSimulation(0.02);
  const overMsg = sent[sent.length - 1];
  check('host: snapshot en over viaja con modo y lastRun',
    !!overMsg && overMsg.type === 'host.snapshot' && overMsg.payload.mode === 'over'
      && !!overMsg.payload.lastRun && overMsg.payload.lastRun.score === 1234,
    JSON.stringify(overMsg && { mode: overMsg.payload.mode, lastRun: overMsg.payload.lastRun }));
  sent.length = 0;
  NK.state.mode = 'route';
  NK.state.pendingRoute = { nodeId: 2, nextNode: 3, title: 'Bifurcacion', safe: {}, risk: {} };
  c.lastSnapshotSentAt = 0;
  mp.afterSimulation(0.02);
  const routeMsg = sent[sent.length - 1];
  check('host: snapshot en route viaja con la bifurcacion',
    !!routeMsg && routeMsg.payload.mode === 'route' && !!routeMsg.payload.route && routeMsg.payload.route.nextNode === 3,
    JSON.stringify(routeMsg && { mode: routeMsg.payload.mode, route: routeMsg.payload.route && routeMsg.payload.route.title }));
  c.socket = null;
  NK.state.mode = 'playing';
  NK.state.lastRun = null;
  NK.state.pendingRoute = null;
}

/* 7. Invitado: over, vuelta a playing y route se reflejan en su interfaz. */
{
  const calls = [];
  const guestPlayers = [
    { id: 'p1', x: 500, y: 500, vx: 0, vy: 0, shield: 0, lives: 4, invuln: 0, alive: true, ship: 'vega' },
    { id: 'p2', x: 520, y: 560, vx: 0, vy: 0, shield: 0, lives: 4, invuln: 0, alive: true, ship: 'vega' },
  ];
  const roomPlayers = [{ id: 'p1', ship: 'vega' }, { id: 'p2', ship: 'vega' }];
  runSnapshot({ role: 'guest', selfId: 'p2', difficulty: 'contencion', roomPlayers, snapshot: { players: guestPlayers } });
  NK.ui = {
    showGameOver: (run) => calls.push(['over', run]),
    showWin: (run) => calls.push(['win', run]),
    showRouteChoice: (gate) => calls.push(['route', gate]),
    setOverlay: (v) => calls.push(['overlay', v]),
    showHUD: (v) => calls.push(['hud', v]),
  };
  const lastRun = { score: 999, node: 1, cycle: 1, victory: false };
  const snap = (tick, mode, extra) => ({ mode: 'full', snapshot: Object.assign({ serverTick: tick, node: 1, mode, difficulty: 'contencion', players: guestPlayers }, extra || {}) });
  mp.applySnapshot(snap(2, 'over', { lastRun }));
  mp.applySnapshot(snap(3, 'over', { lastRun }));
  const overs = calls.filter((entry) => entry[0] === 'over');
  check('guest: mode over muestra la derrota una sola vez con lastRun',
    overs.length === 1 && overs[0][1] === lastRun, 'llamadas=' + overs.length);
  calls.length = 0;
  mp.applySnapshot(snap(4, 'playing'));
  check('guest: al volver a playing cierra el overlay y muestra el HUD',
    calls.some((entry) => entry[0] === 'overlay' && entry[1] === null) && calls.some((entry) => entry[0] === 'hud' && entry[1] === true),
    JSON.stringify(calls));
  calls.length = 0;
  const route = { nodeId: 2, nextNode: 3, title: 'Bifurcacion', safe: {}, risk: {} };
  mp.applySnapshot(snap(5, 'route', { route, node: 2 }));
  mp.applySnapshot(snap(6, 'route', { route, node: 2 }));
  const routes = calls.filter((entry) => entry[0] === 'route');
  check('guest: mode route muestra la bifurcacion una sola vez',
    routes.length === 1 && routes[0][1] === route, 'llamadas=' + routes.length);
  check('guest: pendingRoute queda cargado desde el snapshot',
    NK.state.pendingRoute === route, !!NK.state.pendingRoute);
  calls.length = 0;
  mp.applySnapshot(snap(7, 'win', { lastRun: { score: 5000, node: 10, cycle: 1, victory: true } }));
  check('guest: mode win muestra la pantalla de victoria',
    calls.some((entry) => entry[0] === 'win' && entry[1].victory === true), JSON.stringify(calls.map((entry) => entry[0])));
}

/* 8. Ruta: el invitado pide y el anfitrion aplica con su director. */
{
  const sent = [];
  const c = mp.client;
  c.role = 'guest';
  c.active = true;
  c.socket = { readyState: 1, send: (raw) => sent.push(JSON.parse(raw)) };
  check('guest: chooseRoute envia route.choose al anfitrion',
    mp.chooseRoute('safe') === true && sent.length === 1 && sent[0].type === 'route.choose' && sent[0].payload.choice === 'safe',
    JSON.stringify(sent[0] && { type: sent[0].type, choice: sent[0].payload && sent[0].payload.choice }));
  const trips = [];
  NK.director.chooseRoute = (choice) => { trips.push(choice); return true; };
  c.role = 'host';
  NK.state.mode = 'route';
  NK.state.pendingRoute = { nodeId: 2, nextNode: 3 };
  const applied = mp.applyRemoteRoute({ payload: { choice: 'risk' } });
  check('host: applyRemoteRoute ejecuta chooseRoute con la eleccion recibida',
    applied === true && trips.length === 1 && trips[0] === 'risk', JSON.stringify(trips));
  c.socket = null;
  c.role = 'guest';
}

/* 9. Entrar al co-op quita el Hangar: el overlay se oculta al presentar la partida. */
{
  const calls = [];
  NK.ui = {
    setOverlay: (v) => calls.push(['overlay', v]),
    showHUD: (v) => calls.push(['hud', v]),
  };
  runSnapshot({ role: 'guest', selfId: 'p2', difficulty: 'contencion', roomPlayers: [{ id: 'p1', ship: 'vega' }, { id: 'p2', ship: 'vega' }] });
  check('co-op: al entrar se oculta el overlay del Hangar',
    calls.some((entry) => entry[0] === 'overlay' && entry[1] === null) && calls.some((entry) => entry[0] === 'hud' && entry[1] === true),
    JSON.stringify(calls));
}

let passed = 0;
for (const r of results) {
  console.log((r.ok ? 'OK   ' : 'FALLA') + ' ' + r.name + (r.detail ? ' [' + r.detail + ']' : ''));
  if (r.ok) passed++;
}
console.log('\nRESULTADO COOP-CLIENT: ' + passed + '/' + results.length);
process.exit(passed === results.length ? 0 : 1);
