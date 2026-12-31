'use strict';

const fs = require('fs');
const http = require('http');
const https = require('https');
const WebSocket = require('ws');
const { createRoom, errorMessage, TICK_RATE } = require('./protocol');
const { createRelayRoom } = require('./relay');

const MAX_PAYLOAD_BYTES = 256 * 1024;
const MAX_ROOMS = Number(process.env.MP_MAX_ROOMS || 200);
const HEARTBEAT_MS = 30000;
const DEFAULT_ALLOWED_ORIGINS = ['https://kratos1430d.github.io'];

/* Origen permitido para WebSocket y CORS. ALLOWED_ORIGINS admite una lista
   separada por comas; localhost/127.0.0.1 se aceptan siempre en desarrollo. */
function allowedOrigins() {
  const raw = process.env.ALLOWED_ORIGINS;
  return (raw ? raw.split(',') : DEFAULT_ALLOWED_ORIGINS).map((entry) => entry.trim()).filter(Boolean);
}
function isOriginAllowed(origin) {
  if (!origin) return true; // clientes no-navegador (tests, CLI)
  const list = allowedOrigins();
  if (list.includes('*') || list.includes(origin)) return true;
  try {
    const parsed = new URL(origin);
    const local = parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1' || parsed.hostname === '[::1]';
    if (local && (parsed.protocol === 'http:' || parsed.protocol === 'https:')) return true;
    const tauri = (parsed.hostname === 'tauri.localhost' && (parsed.protocol === 'http:' || parsed.protocol === 'https:'))
      || (parsed.protocol === 'tauri:' && parsed.hostname === 'localhost');
    if (tauri) return true;
  } catch (e) { /* origen opaco: se rechaza */ }
  return false;
}
const startedAt = Date.now();
const metrics = {
  connectionsTotal: 0,
  connectionsOpen: 0,
  messagesTotal: 0,
  messagesByType: {},
  errorsTotal: 0,
  errorsByCode: {},
  roomsCreated: 0,
  roomsEnded: 0,
  snapshotsBroadcast: 0,
  ticks: 0,
  lastTickDurationMs: 0,
  maxTickDurationMs: 0,
  heartbeatTerminations: 0,
  shutdowns: 0,
};
// En produccion (proceso principal) las salas dejan traza en stdout; en tests
// el modulo queda silencioso. MP_LOG=0 apaga las trazas en produccion.
let logging = false;
const rooms = new Map();

function log(event, data) {
  if (!logging) return;
  process.stdout.write(JSON.stringify(Object.assign({ t: new Date().toISOString(), event }, data || {})) + '\n');
}

function count(map, key) { map[key] = (map[key] || 0) + 1; }

function reapRooms(now = Date.now()) {
  let ended = 0;
  for (const [code, room] of rooms) {
    if (typeof room.pruneDisconnected === 'function') room.pruneDisconnected(now);
    if (room.players.size !== 0) continue;
    rooms.delete(code);
    metrics.roomsEnded += 1;
    ended += 1;
    log('room.end', { room: code, reason: 'empty-after-resume-window' });
  }
  return ended;
}

function requestHandler(req, res) {
  const url = String(req.url || '/');
  const origin = req.headers && req.headers.origin;
  if (origin && isOriginAllowed(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  }
  if (req.method === 'OPTIONS') {
    res.writeHead(204, { 'Access-Control-Allow-Methods': 'GET,OPTIONS', 'Access-Control-Allow-Headers': 'content-type' });
    res.end();
    return;
  }
  if (url === '/health' || url.startsWith('/health?') || url === '/healthz' || url.startsWith('/healthz?')) {
    res.writeHead(200, { 'content-type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ ok: true, uptimeSec: Math.round((Date.now() - startedAt) / 1000), rooms: rooms.size, connections: wss.clients.size, tick: metrics.ticks }));
    return;
  }
  if (url === '/metrics' || url.startsWith('/metrics?')) {
    res.writeHead(200, { 'content-type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify(Object.assign({ uptimeSec: Math.round((Date.now() - startedAt) / 1000), rooms: rooms.size, connections: wss.clients.size, tickRate: TICK_RATE }, metrics)));
    return;
  }
  res.writeHead(200, { 'content-type': 'text/plain; charset=utf-8' });
  res.end('ECO KRAKEN F1 multiplayer server\n');
}

function createHttpServer() {
  const certPath = process.env.TLS_CERT;
  const keyPath = process.env.TLS_KEY;
  if (certPath && keyPath) return https.createServer({ cert: fs.readFileSync(certPath), key: fs.readFileSync(keyPath) }, requestHandler);
  return http.createServer(requestHandler);
}

const server = createHttpServer();
const wss = new WebSocket.Server({ server, maxPayload: MAX_PAYLOAD_BYTES });

function send(ws, message) { if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(message)); }
function fail(ws, room, playerId, code, related) {
  metrics.errorsTotal += 1;
  count(metrics.errorsByCode, String(code || 'BAD_MESSAGE'));
  send(ws, errorMessage(room || '------', playerId || 'pending', code, related));
}
function broadcast(room, message) { for (const socket of room.connections.values()) send(socket, message); }
function roster(room) { return [...room.players.values()].filter((p) => !p.disconnectedAt).map((p) => ({ id: p.id, displayName: p.displayName, ship: p.ship, role: p.role, ready: p.ready })); }

wss.on('connection', (ws, req) => {
  const origin = req && req.headers ? req.headers.origin : null;
  if (!isOriginAllowed(origin)) {
    metrics.errorsTotal += 1;
    count(metrics.errorsByCode, 'ORIGIN_NOT_ALLOWED');
    try { ws.close(1008, 'origin-not-allowed'); } catch (e) { /* ya cerrado */ }
    return;
  }
  let room = null;
  let player = null;
  ws.isAlive = true;
  metrics.connectionsTotal += 1;
  metrics.connectionsOpen += 1;
  ws.on('pong', () => { ws.isAlive = true; });
  ws.on('message', (raw) => {
    let message;
    try { message = JSON.parse(raw.toString()); } catch (e) { return fail(ws, room ? room.code : '------', player ? player.id : 'pending', 'BAD_MESSAGE'); }
    if (!message || message.v !== 1 || typeof message.type !== 'string') return fail(ws, room ? room.code : '------', player ? player.id : 'pending', 'BAD_VERSION', message && message.id);
    metrics.messagesTotal += 1;
    count(metrics.messagesByType, message.type);
    try {
      if (message.type === 'room.create') {
        if (room) throw new Error('ROOM_STARTED');
        if (rooms.size >= MAX_ROOMS) throw new Error('SERVER_FULL');
        const spec = message.payload || {};
        room = spec.authority === 'host'
          ? createRelayRoom({ code: undefined, buildId: spec.buildId || 'source-dev', difficulty: spec.difficulty, maxPlayers: spec.maxPlayers })
          : createRoom({ seed: Date.now() % 2147483647 });
        rooms.set(room.code, room);
        metrics.roomsCreated += 1;
        log('room.create', { room: room.code, difficulty: room.difficulty || 'contencion', buildId: room.buildId });
        player = room.addPlayer(spec, ws);
        send(ws, { v: 1, type: 'room.created', id: 's-created', room: room.code, playerId: player.id, clientTick: 0, payload: { mode: 'coop', authority: room.authority || 'server', difficulty: room.difficulty || 'contencion', buildId: room.buildId, resumeToken: player.resumeToken, maxPlayers: room.maxPlayers || 2, status: room.status } });
        send(ws, { v: 1, type: 'room.joined', id: 's-joined', room: room.code, playerId: player.id, clientTick: 0, payload: { authority: room.authority || 'server', difficulty: room.difficulty || 'contencion', buildId: room.buildId, resumeToken: player.resumeToken, maxPlayers: room.maxPlayers || 2, players: roster(room), status: room.status } });
      } else if (message.type === 'room.join') {
        room = rooms.get(String(message.room || '').toUpperCase());
        if (!room) throw new Error('ROOM_NOT_FOUND');
        player = room.addPlayer(message.payload || {}, ws);
        log('room.join', { room: room.code, playerId: player.id });
        send(ws, { v: 1, type: 'room.joined', id: 's-joined', room: room.code, playerId: player.id, clientTick: 0, payload: { authority: room.authority || 'server', difficulty: room.difficulty || 'contencion', buildId: room.buildId, resumeToken: player.resumeToken, maxPlayers: room.maxPlayers || 2, players: roster(room), status: room.status } });
        broadcast(room, { v: 1, type: 'room.players', id: 's-players', room: room.code, playerId: player.id, clientTick: room.serverTick || 0, payload: { buildId: room.buildId, players: roster(room) } });
      } else if (message.type === 'room.resume') {
        room = rooms.get(String(message.room || '').toUpperCase());
        if (!room) throw new Error('ROOM_NOT_FOUND');
        const resumePayload = message.payload || {};
        const resumed = room.authority === 'host'
          ? room.resume(message.playerId, resumePayload.resumeToken, resumePayload.buildId)
          : room.resume(message.playerId, resumePayload.resumeToken, resumePayload.lastServerTick);
        if (!resumed) throw new Error('RESUME_EXPIRED');
        player = resumed;
        room.connections.set(player.id, ws);
        log('room.resume', { room: room.code, playerId: player.id });
        send(ws, { v: 1, type: 'room.resumed', id: 's-resumed', room: room.code, playerId: player.id, clientTick: room.serverTick || 0, payload: { accepted: true, replayedEvents: 0, snapshotRequired: true, buildId: room.buildId, difficulty: room.difficulty || 'contencion', maxPlayers: room.maxPlayers || 2, players: roster(room) } });
        if (typeof room.snapshotFor === 'function') send(ws, room.snapshotFor(player.id));
        else if (typeof room.snapshot === 'function') send(ws, room.snapshot());
      } else if (!room || !player) {
        throw new Error('ROOM_NOT_FOUND');
      } else if (message.type === 'room.ready') {
        const status = room.setReady(player.id, message.payload && message.payload.ready);
        // El roster lleva el estado LISTO / EN ESPERA de cada piloto.
        broadcast(room, { v: 1, type: 'room.players', id: 's-players', room: room.code, playerId: player.id, clientTick: room.serverTick || 0, payload: { buildId: room.buildId, players: roster(room) } });
        if (status === 'playing') {
          broadcast(room, { v: 1, type: 'room.starting', id: 's-starting', room: room.code, playerId: player.id, clientTick: room.serverTick || 0, payload: { authority: room.authority || 'server', startAtServerTick: (room.serverTick || 0) + 90, countdownMs: 1500 } });
        }
      } else if (message.type === 'input') {
        if (room.authority === 'host') {
          const forwarded = room.forwardInput(player.id, message);
          const hostSocket = room.connections.get(room.hostId);
          if (hostSocket) send(hostSocket, forwarded);
        } else room.applyInput(player.id, message.payload, message.clientTick);
      } else if (message.type === 'telemetry') {
        // Evento ligero de radar: el relay valida y lo difunde a toda la sala.
        if (typeof room.forwardTelemetry === 'function') {
          const forwarded = room.forwardTelemetry(player.id, message);
          broadcast(room, forwarded);
        }
      } else if (message.type === 'eco_ready' || message.type === 'eco_purge_trigger') {
        // Senales ligeras de Purga Sincronizada entre pilotos de la sala.
        if (typeof room.forwardEcoSignal === 'function') {
          const forwarded = room.forwardEcoSignal(player.id, message);
          broadcast(room, forwarded);
        }
      } else if (message.type === 'host.snapshot' && room.authority === 'host') {
        const snapshot = room.receiveSnapshot(player.id, message.payload);
        if (snapshot) { metrics.snapshotsBroadcast += 1; broadcast(room, snapshot); }
      } else if (message.type === 'room.pause' && room.authority === 'host') {
        const event = room.setPaused(player.id, !!(message.payload && message.payload.paused), message.payload && message.payload.reason);
        if (event) broadcast(room, event);
      } else if (message.type === 'snapshot.request') {
        const accepted = typeof room.requestFullSnapshot === 'function'
          ? room.requestFullSnapshot(player.id) : false;
        if (accepted && typeof room.snapshotFor === 'function') {
          const full = room.snapshotFor(player.id);
          if (full) send(ws, full);
        }
      } else if (message.type === 'route.choose') {
        if (room.authority !== 'host') room.chooseRoute(message.payload && message.payload.choice);
        else {
          const forwarded = room.forwardRouteChoice(player.id, message);
          const hostSocket = room.connections.get(room.hostId);
          if (hostSocket) send(hostSocket, forwarded);
        }
      } else if (message.type === 'relic.choose') {
        if (room.authority !== 'host') throw new Error('UNSUPPORTED_RELIC_CHOICE');
        const forwarded = room.forwardRelicChoice(player.id, message);
        const hostSocket = room.connections.get(room.hostId);
        if (hostSocket) send(hostSocket, forwarded);
      } else if (message.type === 'room.ping') {
        send(ws, { v: 1, type: 'room.pong', id: 's-pong', room: room.code, playerId: player.id, clientTick: room.serverTick, payload: { clientTimeMs: message.payload && message.payload.clientTimeMs, serverTimeMs: Date.now(), serverTick: room.serverTick } });
      }
    } catch (e) { fail(ws, room ? room.code : (message.room || '------'), player ? player.id : 'pending', e.message || 'BAD_MESSAGE', message.id); }
  });
  ws.on('close', () => {
    metrics.connectionsOpen = Math.max(0, metrics.connectionsOpen - 1);
    if (!room || !player) return;
    const leaving = room.removeConnection(player.id);
    if (!leaving) return;
    log('room.leave', { room: room.code, playerId: player.id, role: leaving.role });
    if (room.authority !== 'host') return;
    if (leaving.role === 'host') {
      room.status = 'ended';
      metrics.roomsEnded += 1;
      broadcast(room, { v: 1, type: 'room.ended', id: 's-ended', room: room.code, playerId: player.id, clientTick: room.serverTick || 0, payload: { reason: 'host-left' } });
      for (const socket of room.connections.values()) socket.close(1000, 'host-left');
      rooms.delete(room.code);
      log('room.end', { room: room.code, reason: 'host-left' });
      return;
    }
    broadcast(room, { v: 1, type: 'room.player-left', id: 's-left', room: room.code, playerId: player.id, clientTick: room.serverTick || 0, payload: { playerId: player.id, reason: 'disconnect', players: roster(room) } });
    broadcast(room, { v: 1, type: 'room.players', id: 's-players', room: room.code, playerId: player.id, clientTick: room.serverTick || 0, payload: { buildId: room.buildId, players: roster(room) } });
  });
});

const tickTimer = setInterval(() => {
  const began = process.hrtime.bigint();
  metrics.ticks += 1;
  for (const room of rooms.values()) {
    if (room.authority === 'host') {
      for (const event of room.tick()) broadcast(room, event);
      continue;
    }
    const snapshot = room.tick();
    if (snapshot) for (const socket of room.connections.values()) send(socket, snapshot);
  }
  const durationMs = Number(process.hrtime.bigint() - began) / 1e6;
  metrics.lastTickDurationMs = Math.round(durationMs * 100) / 100;
  if (durationMs > metrics.maxTickDurationMs) metrics.maxTickDurationMs = Math.round(durationMs * 100) / 100;
}, 1000 / TICK_RATE);
tickTimer.unref();

// Las plazas desconectadas se conservan solo durante la ventana de reconexion.
const roomReaperTimer = setInterval(() => reapRooms(), 5000);
roomReaperTimer.unref();

// Un socket que no responde al ping en 30 s se considera muerto y se corta:
// evita salas fantasma si el cliente desaparece sin cerrar.
function heartbeat() {
  for (const ws of wss.clients) {
    if (ws.isAlive === false) { metrics.heartbeatTerminations += 1; ws.terminate(); continue; }
    ws.isAlive = false;
    try { ws.ping(); } catch (e) { /* el close lo recoge */ }
  }
}
const heartbeatTimer = setInterval(heartbeat, HEARTBEAT_MS);
heartbeatTimer.unref();

let shuttingDown = false;
function shutdown(reason = 'server-shutdown') {
  if (shuttingDown) return Promise.resolve();
  shuttingDown = true;
  metrics.shutdowns += 1;
  log('server.shutdown', { reason });
  clearInterval(tickTimer);
  clearInterval(roomReaperTimer);
  clearInterval(heartbeatTimer);
  for (const room of rooms.values()) {
    try { broadcast(room, { v: 1, type: 'room.ended', id: 's-ended', room: room.code, playerId: room.hostId || 'server', clientTick: room.serverTick || 0, payload: { reason } }); } catch (e) { /* mejor esfuerzo */ }
    for (const socket of room.connections.values()) { try { socket.close(1001, reason); } catch (e) { /* ya cerrado */ } }
  }
  for (const ws of wss.clients) { try { ws.close(1001, reason); } catch (e) { /* ya cerrado */ } }
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      for (const ws of wss.clients) { try { ws.terminate(); } catch (e) { /* ya cerrado */ } }
      resolve();
    }, 2000);
    timer.unref();
    server.close(() => { clearTimeout(timer); resolve(); });
  });
}

function start(port = Number(process.env.PORT || 8787), host = process.env.HOST || '0.0.0.0') {
  return new Promise((resolve, reject) => {
    const onError = (error) => { server.off('listening', onListening); reject(error); };
    const onListening = () => { server.off('error', onError); resolve(server.address()); };
    server.once('error', onError);
    server.once('listening', onListening);
    server.listen(port, host);
  });
}

if (require.main === module) {
  logging = process.env.MP_LOG !== '0';
  const protocol = process.env.TLS_CERT && process.env.TLS_KEY ? 'wss' : 'ws';
  start().then((address) => console.log('ECO KRAKEN server ' + protocol + '://' + (address.address || '0.0.0.0') + ':' + address.port));
  process.on('SIGINT', () => shutdown('sigint').then(() => process.exit(0)));
  process.on('SIGTERM', () => shutdown('sigterm').then(() => process.exit(0)));
}
module.exports = { server, wss, rooms, start, shutdown, heartbeat, reapRooms, metrics, allowedOrigins, isOriginAllowed };
