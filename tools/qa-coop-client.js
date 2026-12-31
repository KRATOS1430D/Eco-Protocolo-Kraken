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
  URL,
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
  hostUi.campaign.textContent === 'ANFITRIÓN - CAMPAÑA EN CURSO',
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

/* 10. Jefe: telegrafia compacta, capacitor, silencio y franjas de peligro. */
{
  const players = [
    { id: 'p1', x: 500, y: 500, vx: 0, vy: 0, shield: 0, lives: 4, invuln: 0, alive: true, ship: 'vega' },
    { id: 'p2', x: 520, y: 560, vx: 0, vy: 0, shield: 0, lives: 4, invuln: 0, alive: true, ship: 'vega' },
  ];
  const bossSnap = (extra) => Object.assign({
    id: 'n5', defId: 5, name: 'CARROÑERO', hp: 100, maxHp: 200, phase: 1, phases: 2,
    x: 500, y: 200, r: 70, scale: 1, t: 3, dying: 0, flash: 0,
    tellTimer: .42, tellDuration: .9, tellType: 'beam',
    tellSpec: { type: 'beam', plannedX: 480, plannedWidth: 46 },
    capacitorCharge: 2, capacitorMax: 3, capacitorExposed: true,
  }, extra || {});
  const roomPlayers = [{ id: 'p1', ship: 'vega' }, { id: 'p2', ship: 'vega' }];
  runSnapshot({
    role: 'guest', selfId: 'p2', difficulty: 'contencion', roomPlayers,
    snapshot: { players, node: 5, boss: bossSnap(), hazardStrips: [{ id: 'hazard-strip:1', center: 300, halfWidth: 40, until: 9 }] },
  });
  const b = NK.state.boss;
  check('guest: hidrata tellTimer/tellSpec/tellDuration/capacitor',
    !!b && b.tellTimer === .42 && b.tellSpec && b.tellSpec.plannedX === 480 && b.tellDuration === .9 && b.capacitorCharge === 2,
    JSON.stringify(b && { tellTimer: b.tellTimer, tellSpec: b.tellSpec, charge: b.capacitorCharge }));
  check('guest: recibe hazard.strips',
    NK.state.hazard.strips.length === 1 && NK.state.hazard.strips[0].center === 300,
    JSON.stringify(NK.state.hazard.strips));
  runSnapshot({
    role: 'guest', selfId: 'p2', difficulty: 'contencion', roomPlayers,
    snapshot: { players, node: 5, boss: bossSnap({ silence: { active: true, safe: 1, timer: .4, audioRemaining: 8, audioTotal: 12 } }) },
  });
  check('guest: recibe silence del jefe',
    !!(NK.state.boss && NK.state.boss.silence) && NK.state.boss.silence.safe === 1,
    JSON.stringify(NK.state.boss && NK.state.boss.silence));
}

/* 11. El archivo de reliquias del anfitrion no contamina el guardado del invitado. */
{
  const registered = [];
  const original = NK.save.registerRelic;
  NK.save.registerRelic = (key) => { registered.push(key); };
  runSnapshot({
    role: 'guest', selfId: 'p2', difficulty: 'contencion',
    roomPlayers: [{ id: 'p1', ship: 'vega' }, { id: 'p2', ship: 'vega' }],
    snapshot: { players: [], relicArchive: ['eco-espejo', 'nudo'] },
  });
  check('guest: relicArchive del host queda solo en memoria',
    registered.length === 0 && Array.isArray(NK.state.mpRelicArchive) && NK.state.mpRelicArchive.length === 2,
    'guardado=' + JSON.stringify(registered) + ' memoria=' + JSON.stringify(NK.state.mpRelicArchive));
  NK.save.registerRelic = original;
}

/* 12. Delta sin base comun: se pide un snapshot completo. */
{
  const c = mp.client;
  const sent = [];
  c.socket = { readyState: 1, send: (raw) => sent.push(JSON.parse(raw)) };
  c.snapshot = { serverTick: 5 };
  c.lastFullRequestAt = 0;
  mp.applySnapshot({ mode: 'delta', baseTick: 4, serverTick: 6, changes: {} });
  check('guest: delta sin base pide snapshot completo',
    sent.length === 1 && sent[0].type === 'snapshot.request',
    JSON.stringify(sent));
  c.socket = null;
  c.snapshot = null;
}

/* 13. Cuenta atras visual de 1.5 s: congela y libera. */
{
  NK.state.multiplayerActive = true;
  NK.state.multiplayerPaused = false;
  const total = mp.beginCountdown(1500);
  const pausedAtStart = NK.state.multiplayerPaused;
  mp.tickCountdown(0.6);
  const mid = mp.client.countdownRemaining;
  mp.tickCountdown(1.0);
  check('co-op: cuenta atras 1.5 s congela y libera',
    total === 1.5 && pausedAtStart === true && mid > 0 && mp.client.countdownRemaining === 0 && NK.state.multiplayerPaused === false,
    JSON.stringify({ total, pausedAtStart, mid, end: mp.client.countdownRemaining, paused: NK.state.multiplayerPaused }));
}

/* 14. Pausa manual del anfitrion y aviso de estado en el invitado. */
{
  const c = mp.client;
  const sent = [];
  c.role = 'host';
  c.socket = { readyState: 1, send: (raw) => sent.push(JSON.parse(raw)) };
  const ok = mp.hostPause(true, 'host-menu');
  check('host: pausa manual viaja como room.pause',
    ok === true && sent.length === 1 && sent[0].type === 'room.pause' && sent[0].payload.paused === true,
    JSON.stringify(sent[0] || null));
  c.socket = null;
  c.role = 'guest';
  mp.setPaused(true, 'host-menu');
  const paused = NK.state.multiplayerPaused;
  mp.setPaused(false);
  check('guest: pausa del anfitrion marca y limpia el estado',
    paused === true && NK.state.multiplayerPaused === false,
    'paused=' + paused + ' final=' + NK.state.multiplayerPaused);
}

/* 15. Audio del invitado: tema, fase, cambio de fase, SILENCIO y guardian. */
{
  const calls = [];
  const realAudio = NK.audio;
  NK.audio = {
    music: { scene: 'jefe-5' },
    musicScene: (s) => calls.push(['scene', s]),
    musicPhase: (p) => calls.push(['phase', p]),
    sfxPhaseShift: () => calls.push(['shift']),
    musicSilence: (d) => calls.push(['silence', d]),
    cancelSilence: () => calls.push(['cancel']),
    sfxGuardianTell: () => calls.push(['tell']),
    sfxGuardianDown: () => calls.push(['down']),
  };
  const c = mp.client;
  c.audioScene = null; c.audioPhase = 0; c.audioSilence = false;
  c.lastBossPhase = null; c.guardianTell = false; c.guardianId = null;
  const players = [
    { id: 'p1', x: 500, y: 500, vx: 0, vy: 0, shield: 0, lives: 4, invuln: 0, alive: true, ship: 'vega' },
    { id: 'p2', x: 520, y: 560, vx: 0, vy: 0, shield: 0, lives: 4, invuln: 0, alive: true, ship: 'vega' },
  ];
  const boss = (phase, extra) => Object.assign({ id: 'n5', defId: 5, phase, phases: 2, x: 500, y: 200, r: 70, hp: 100, maxHp: 200 }, extra || {});
  const send = (extra) => runSnapshot(Object.assign({
    role: 'guest', selfId: 'p2', difficulty: 'contencion',
    roomPlayers: [{ id: 'p1', ship: 'vega' }, { id: 'p2', ship: 'vega' }],
    snapshot: Object.assign({ players, node: 5, mode: 'playing', difficulty: 'contencion' }, extra),
  }));
  send({ boss: boss(1) });
  send({ boss: boss(2) });
  send({ boss: boss(2, { silence: { active: true, safe: 1, audioRemaining: 8, audioTotal: 12 } }), guardian: { id: 'crisol', tell: false } });
  send({ boss: boss(2, { silence: { active: true, safe: 1, audioRemaining: 7, audioTotal: 12 } }), guardian: { id: 'crisol', tell: true } });
  send({ boss: boss(2, { silence: { active: true, safe: 1, audioRemaining: 6, audioTotal: 12 } }), guardian: { id: 'crisol', tell: true } });
  send({ boss: boss(2), guardian: null });
  check('guest: audio sigue tema/fase/faseShift/SILENCIO/guardian',
    calls.some((x) => x[0] === 'scene' && x[1] === 'jefe-5')
      && calls.filter((x) => x[0] === 'phase').map((x) => x[1]).join(',') === '1,2'
      && calls.filter((x) => x[0] === 'shift').length === 1
      && calls.filter((x) => x[0] === 'silence').length === 1
      && calls.filter((x) => x[0] === 'tell').length === 1
      && calls.filter((x) => x[0] === 'down').length === 1,
    JSON.stringify(calls));
  NK.audio = realAudio;
}

/* 16. Relay configurable: constante por defecto y distincion local/remoto. */
{
  check('relay: valor por defecto de produccion', mp.defaultRelayUrl === 'wss://eco-protocolo-kraken.onrender.com', mp.defaultRelayUrl);
  const local = mp.isLocalRelay('ws://127.0.0.1:8787');
  const remote = mp.isLocalRelay(mp.defaultRelayUrl);
  check('relay: distingue local de remoto', local === true && remote === false, 'local=' + local + ' remoto=' + remote);
}

/* 17. Red co-op: health derivado, ?room=, clasificacion de ping y enlace. */
{
  const healthRemote = mp.healthUrlFor('wss://eco-protocolo-kraken.onrender.com');
  const healthLocal = mp.healthUrlFor('ws://127.0.0.1:8787');
  check('health: wss produce https y /health',
    healthRemote === 'https://eco-protocolo-kraken.onrender.com/health' && healthLocal === 'http://127.0.0.1:8787/health',
    healthRemote + ' | ' + healthLocal);
  check('room: lectura y saneado de ?room=',
    mp.roomCodeFromQuery('?room=ab12cd') === 'AB12CD'
      && mp.roomCodeFromQuery('?room=a-b!c') === 'ABC'
      && mp.roomCodeFromQuery('') === '',
    [mp.roomCodeFromQuery('?room=ab12cd'), mp.roomCodeFromQuery('?room=a-b!c'), mp.roomCodeFromQuery('')].join(','));
  check('ping: umbrales <90 / 90-180 / >180',
    mp.pingTone(89) === 'mint' && mp.pingTone(90) === 'bronze'
      && mp.pingTone(180) === 'bronze' && mp.pingTone(181) === 'coral'
      && mp.pingTone(0) === 'unknown',
    [89, 90, 180, 181, 0].map((n) => n + ':' + mp.pingTone(n)).join(' '));
  const previousHref = sandbox.location.href;
  sandbox.location.href = 'https://kratos1430d.github.io/Eco-Protocolo-Kraken/?foo=bar';
  const defaultLink = mp.inviteUrl('abc123', mp.defaultRelayUrl);
  const customLink = mp.inviteUrl('abc123', 'wss://mi-relay.example.com');
  sandbox.location.href = previousHref;
  check('invite: ?room y relay solo si no es el default',
    defaultLink === 'https://kratos1430d.github.io/Eco-Protocolo-Kraken/?room=ABC123'
      && customLink.indexOf('room=ABC123') >= 0
      && customLink.indexOf('relay=wss%3A%2F%2Fmi-relay.example.com') >= 0,
    defaultLink + ' | ' + customLink);
  const localWarm = mp.warmRelay('ws://127.0.0.1:8787');
  const firstWarm = mp.warmRelay('wss://ejemplo.onrender.com');
  const secondWarm = mp.warmRelay('wss://ejemplo.onrender.com');
  check('warm-up: salta en local y no repite en 30 s',
    localWarm === false && firstWarm === true && secondWarm === false,
    'local=' + localWarm + ' primero=' + firstWarm + ' segundo=' + secondWarm);
}

/* 18. Robustez de red: backoff, interpolacion y recuperacion de full snapshot. */
{
  check('reconexion: backoff 1/2/4 s y maximo 3 intentos',
    mp.reconnectDelay(0) === 1000 && mp.reconnectDelay(1) === 2000
      && mp.reconnectDelay(2) === 4000 && mp.reconnectDelay(3) === null
      && mp.reconnectDelay(9) === null,
    [0, 1, 2, 3].map((n) => mp.reconnectDelay(n)).join(','));
  const mid = mp.interpolateRemotePoint({ x: 0, y: 0 }, { x: 100, y: 0 }, 1 / 60);
  const snap = mp.interpolateRemotePoint({ x: 0, y: 0 }, { x: 300, y: 0 }, 1 / 60);
  const full = mp.interpolateRemotePoint({ x: 0, y: 0 }, { x: 100, y: 0 }, 1);
  check('interpolacion remota: lerp acotado y snap >160 px',
    mid.x > 0 && mid.x < 100 && snap.x === 300 && snap.y === 0 && full.x === 100,
    'mid=' + mid.x.toFixed(2) + ' snap=' + snap.x + ' dt1=' + full.x);
}
{
  const players = [
    { id: 'p1', x: 500, y: 500, vx: 0, vy: 0, shield: 0, lives: 4, invuln: 0, alive: true, ship: 'vega' },
    { id: 'p2', x: 520, y: 560, vx: 0, vy: 0, shield: 0, lives: 4, invuln: 0, alive: true, ship: 'vega' },
  ];
  const roomPlayers = [{ id: 'p1', ship: 'vega' }, { id: 'p2', ship: 'vega' }];
  const boss = (extra) => Object.assign({ id: 'n2', defId: 2, name: 'COLMENA', hp: 100, maxHp: 200, phase: 2, phases: 2, x: 500, y: 200, r: 70 }, extra || {});
  runSnapshot({
    role: 'guest', selfId: 'p2', difficulty: 'contencion', roomPlayers,
    snapshot: {
      players, node: 2, mode: 'playing', difficulty: 'contencion',
      boss: boss({ phase: 3, tellTimer: .5, tellDuration: .9, tellType: 'aimed', tellSpec: { type: 'aimed' } }),
      guardian: { id: 'reverso', enraged: true, tell: true },
      hazardStrips: [{ id: 's1', center: 100, halfWidth: 20, until: 9 }],
    },
  });
  const loaded = NK.state.boss.tellTimer === .5 && NK.state.boss.phase === 3
    && NK.state.hazard.strips.length === 1 && !!NK.state.mpGuardian && NK.state.mpGuardian.enraged === true;
  runSnapshot({
    role: 'guest', selfId: 'p2', difficulty: 'contencion', roomPlayers,
    snapshot: {
      players, node: 2, mode: 'playing', difficulty: 'contencion',
      boss: boss({ phase: 1, tellTimer: 0, tellDuration: 0, tellType: null, tellSpec: null }),
      guardian: null, hazardStrips: [],
    },
  });
  const cleared = NK.state.boss.tellTimer === 0 && NK.state.boss.tellSpec === null
    && NK.state.boss.phase === 1 && NK.state.hazard.strips.length === 0 && NK.state.mpGuardian === null;
  check('full snapshot restaura y limpia telegrafia, peligro, fase y guardian',
    loaded && cleared, 'loaded=' + loaded + ' cleared=' + cleared);
}

/* 19. Telemetria: payload ligero, cooldown 1.5 s y pulso/estela locales. */
{
  const c = mp.client;
  const sent = [];
  c.socket = { readyState: 1, send: (raw) => sent.push(JSON.parse(raw)) };
  c.playerId = 'p2';
  c.lastTelemetryAt = 0;
  c.telemetryPulses = [];
  c.wakeTrails.clear();
  NK.state.time = 100;
  const first = mp.sendTelemetry('safe', 12.4, 30.6);
  const second = mp.sendTelemetry('alert', 50, 60);
  c.lastTelemetryAt = Date.now() - 1501;
  const third = mp.sendTelemetry('alert', 70, 80);
  check('telemetria: payload y cooldown de 1.5 s',
    first === true && second === false && third === true
      && sent.length === 2
      && sent[0].type === 'telemetry' && sent[0].payload.kind === 'safe'
      && sent[0].payload.x === 12 && sent[0].payload.y === 31
      && sent[1].payload.kind === 'alert',
    JSON.stringify(sent.map((m) => m.payload)));
  check('telemetria: pulso y estela locales',
    c.telemetryPulses.length === 2 && c.wakeTrails.has('p2'),
    'pulsos=' + c.telemetryPulses.length + ' estela=' + c.wakeTrails.has('p2'));
  c.socket = null;
}

/* 20. Micro-transmisiones: cooldown global de 12 s. */
{
  NK.state.multiplayerActive = true;
  mp.client.lastCabinAt = 0;
  const first = mp.cabinTransmission('revive');
  const second = mp.cabinTransmission('fury');
  mp.client.lastCabinAt = Date.now() - 12001;
  const third = mp.cabinTransmission('lowHull');
  check('micro-transmisiones: cooldown global de 12 s',
    first === true && second === false && third === true,
    'first=' + first + ' second=' + second + ' third=' + third);
}

/* 21. Sala de espera: ready por piloto, catalogo de 6 emotes y cooldown de 2 s. */
{
  const players = [{ id: 'p1', ready: true }, { id: 'p2', ready: false }];
  check('sala: LISTO / EN ESPERA por piloto',
    mp.readyLabel(players, 'p1') === 'LISTO'
      && mp.readyLabel(players, 'p2') === 'EN ESPERA'
      && mp.readyLabel(players, 'p3') === 'EN ESPERA',
    mp.readyLabel(players, 'p1') + ',' + mp.readyLabel(players, 'p2'));
  const catalog = mp.emoteCatalog();
  const ids = catalog.map((entry) => entry.id).join(',');
  check('sala: 6 emotes con IDs canonicos',
    catalog.length === 6 && ids === 'water,trust,lag,skill,serious,carry' && mp.emoteCooldownMs === 2000,
    ids + ' cooldown=' + mp.emoteCooldownMs);
  const c = mp.client;
  const sent = [];
  c.socket = { readyState: 1, send: (raw) => sent.push(JSON.parse(raw)) };
  c.playerId = 'p2';
  c.lastEmoteAt = 0;
  const first = mp.sendTelemetry('emote', 10, 20, { emote: 'water' });
  const second = mp.sendTelemetry('emote', 10, 20, { emote: 'carry' });
  c.lastEmoteAt = Date.now() - 2001;
  const third = mp.sendTelemetry('emote', 10, 20, { emote: 'lag' });
  check('sala: cooldown de emotes de 2 s',
    first === true && second === false && third === true
      && sent.length === 2 && sent[0].payload.kind === 'emote' && sent[0].payload.emote === 'water',
    JSON.stringify(sent.map((m) => m.payload)));
  c.socket = null;
}

/* 22. Purga Sincronizada Co-op: 1P intacto (1.0), Co-op solo (0.5),
   Co-op al unisono <= 1.2s (1.0 + haz + borrado segmento + 0 DPS extra),
   fuera de ventana > 1.2s (0.5), eco_ready solo por cambio de estado y relay. */
{
  const repoRoot = path.resolve(__dirname, '..');
  const RelayRoom = require(path.join(repoRoot, 'server/relay.js')).RelayRoom;
  const room = new RelayRoom('SYNC01', { maxPlayers: 2 });
  const hostJoin = room.addPlayer({ role: 'host', name: 'A', ship: 'vega' });
  const guestJoin = room.addPlayer({ role: 'guest', name: 'B', ship: 'aurora' });
  const hostId = (hostJoin && hostJoin.id) || (hostJoin && hostJoin.player && hostJoin.player.id);
  const guestId = (guestJoin && guestJoin.id) || (guestJoin && guestJoin.player && guestJoin.player.id);
  const rReady = room.forwardEcoSignal(hostId, { type: 'eco_ready', clientTick: 10, payload: { ready: true } });
  const rTrig = room.forwardEcoSignal(guestId, { type: 'eco_purge_trigger', clientTick: 12, payload: { at: 1234 } });
  check('relay: reenvia eco_ready y eco_purge_trigger sin romper protocolo',
    rReady.type === 'eco_ready' && rReady.payload.ready === true
      && rTrig.type === 'eco_purge_trigger' && rTrig.payload.at === 1234,
    rReady.type + '/' + rTrig.type);

  // Cliente: eco_ready solo por cambio de estado
  const c = mp.client;
  const sentEco = [];
  c.socket = { readyState: 1, send: (raw) => sentEco.push(JSON.parse(raw)) };
  c.playerId = 'p1';
  c.lastEcoReadySent = false;
  const e1 = mp.sendEcoReady(true);
  const e2 = mp.sendEcoReady(true);
  const e3 = mp.sendEcoReady(false);
  check('coop: eco_ready solo se envia por cambio de estado',
    e1 === true && e2 === false && e3 === true && sentEco.length === 2,
    'sent=' + sentEco.length);
  c.socket = null;

  // Simulacion completa de entities.js para 1P vs Co-op
  const eNoop = () => {};
  const eCtx = {
    console, Math, Number, Array, Object, Set, Map, String, Boolean, JSON,
    Infinity, NaN, isFinite, parseInt, parseFloat, Date,
    URLSearchParams: function () { this.get = () => null; },
    location: { search: '' }, navigator: { userAgent: 'node' },
    document: { createElement: () => ({ getContext: () => null, style: {} }), getElementById: () => null, querySelector: () => null, querySelectorAll: () => [] },
    localStorage: { getItem: () => null, setItem: eNoop, removeItem: eNoop },
    performance: { now: () => 0 }, requestAnimationFrame: eNoop, setTimeout: eNoop, clearTimeout: eNoop,
    NK: {},
  };
  eCtx.window = eCtx; eCtx.globalThis = eCtx;
  vm.createContext(eCtx);
  for (const f of ['js/rng.js', 'js/config.js', 'js/core.js']) {
    vm.runInContext(fs.readFileSync(path.join(repoRoot, f), 'utf8'), eCtx, { filename: f });
  }
  eCtx.NK.ui = new Proxy({}, { get: () => eNoop });
  eCtx.NK.audio = new Proxy({}, { get: () => eNoop });
  eCtx.NK.input = { movement: () => ({ x: 0, y: 0 }), isFocus: () => false, isFiring: () => false };
  vm.runInContext(fs.readFileSync(path.join(repoRoot, 'js/entities.js'), 'utf8'), eCtx, { filename: 'js/entities.js' });
  const eNK = eCtx.NK;
  const st = eNK.state;
  st.W = 1280; st.H = 720; st.mode = 'playing'; st.diff = eNK.DIFFICULTIES.contencion;
  st.ship = Object.assign({}, eNK.SHIPS.vega);
  const baseDmg = st.ship.damage;
  eNK.entities.startPlayer();

  // Caso A: 1P intacto -> 1.0 (3.8 s, radio 118)
  st.multiplayerActive = false;
  st.multiplayerSession = false;
  st.ecoCharge = 100;
  const res1p = eNK.entities.triggerEcoPulse(1.0);
  check('coop purga: 1P sigue funcionando al 100% (3.8 s, 118 px)',
    res1p === 'purge' && Math.abs(st.ecoPurgeTimer - 3.8) < 0.01 && st.ecoPurgeRadius === 118 && !st.coopPurgeLinked,
    'res=' + res1p + ' t=' + st.ecoPurgeTimer + ' r=' + st.ecoPurgeRadius);

  // Configurar 2 pilotos vivos en Co-op
  const p1 = eNK.players.local();
  p1.x = 300; p1.y = 400; p1.alive = true; p1.lives = 2;
  const p2 = { id: 'p2', x: 700, y: 400, vx: 0, vy: 0, r: 14, alive: true, lives: 2, shield: 1, invuln: 0 };
  st.player = [p1, p2];
  eNK.players.list = () => [p1, p2];
  eNK.players.local = () => p1;
  st.multiplayerActive = true;

  // Caso B: Co-op solo (fuera de ventana > 1.2 s) -> Media Purga (0.5: 1.9 s, 88 px)
  st.ecoPurgeTimer = 0; st.coopPurgeLinked = false; st.coopPartnerPurgeWindow = 0;
  st.ecoCharge = 100;
  const resHalf = eNK.entities.triggerEcoPulse(1.0);
  check('coop purga: piloto solo arranca en Media Purga (0.5: 1.9 s, 88 px) con ventana 1.2 s',
    resHalf === 'purge-half' && Math.abs(st.ecoPurgeTimer - 1.9) < 0.01 && st.ecoPurgeRadius === 88
      && Math.abs(st.coopPurgeSyncWindow - 1.2) < 0.01 && !st.coopPurgeLinked,
    'res=' + resHalf + ' t=' + st.ecoPurgeTimer + ' win=' + st.coopPurgeSyncWindow);
  // Dejar pasar > 1.2 s: ya no asciende aunque el companero dispare despues
  eNK.entities.updatePlayer(0.7);
  eNK.entities.updatePlayer(0.6);
  const late = eNK.entities.onPartnerEcoPurgeTrigger();
  check('coop purga: fuera de ventana (> 1.2 s) se queda en Media Purga',
    late === 'window' && !st.coopPurgeLinked && st.ecoPurgeScale === 0.5,
    'late=' + late + ' linked=' + st.coopPurgeLinked);

  // Caso C: Co-op al unisono <= 1.2 s -> Purga Sincronizada (1.0: 3.8 s, 118 px + haz + borrado segmento + 0 DPS extra)
  st.ecoPurgeTimer = 0; st.coopPurgeLinked = false; st.coopPartnerPurgeWindow = 0; st.coopPurgeSyncWindow = 0;
  st.ecoCharge = 100;
  eNK.entities.triggerEcoPulse(1.0);
  eNK.entities.updatePlayer(0.5); // 0.5 s <= 1.2 s
  const syncRes = eNK.entities.onPartnerEcoPurgeTrigger();
  // Bala en el punto medio del segmento (500, 400): fuera del halo de p1 (dist 200 > 118), pero en el haz!
  st.enemyBullets = [{ x: 500, y: 400, vx: 0, vy: 80, r: 4 }];
  eNK.entities.updateEnemyBullets(0);
  check('coop purga: al unisono (<= 1.2 s) asciende a Purga Sincronizada (3.8 s, 118 px, haz borra segmento, 0 DPS extra)',
    syncRes === 'purge-sync' && st.coopPurgeLinked === true && Math.abs(st.ecoPurgeTimer - 3.8) < 0.01
      && st.ecoPurgeRadius === 118 && st.enemyBullets.length === 0 && st.ship.damage === baseDmg,
    'sync=' + syncRes + ' bullets=' + st.enemyBullets.length + ' dmg=' + st.ship.damage);

  // Limpieza sin fugas al morir el companero
  p2.alive = false; p2.lives = 0;
  eNK.entities.updatePlayer(0.05);
  check('coop purga: al morir el companero limpia coopPurgeLinked y 1P vuelve a 1.0',
    st.coopPurgeLinked === false, 'linked=' + st.coopPurgeLinked);
}

let passed = 0;
for (const r of results) {
  console.log((r.ok ? 'OK   ' : 'FALLA') + ' ' + r.name + (r.detail ? ' [' + r.detail + ']' : ''));
  if (r.ok) passed++;
}
console.log('\nRESULTADO COOP-CLIENT: ' + passed + '/' + results.length);
process.exit(passed === results.length ? 0 : 1);
