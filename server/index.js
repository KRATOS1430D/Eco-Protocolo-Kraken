'use strict';

const http = require('http');
const WebSocket = require('ws');
const { createRoom, errorMessage, TICK_RATE } = require('./protocol');
const { createRelayRoom } = require('./relay');

const rooms = new Map();
const server = http.createServer((req, res) => {
  res.writeHead(200, { 'content-type': 'text/plain; charset=utf-8' });
  res.end('ECO KRAKEN F1 multiplayer server\n');
});
const wss = new WebSocket.Server({ server });

function send(ws, message) { if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(message)); }
function fail(ws, room, playerId, code, related) { send(ws, errorMessage(room || '------', playerId || 'pending', code, related)); }
function broadcast(room, message) { for (const socket of room.connections.values()) send(socket, message); }
function roster(room) { return [...room.players.values()].filter((p) => !p.disconnectedAt).map((p) => ({ id: p.id, displayName: p.displayName, ship: p.ship, role: p.role, ready: p.ready })); }

wss.on('connection', (ws) => {
  let room = null;
  let player = null;
  ws.on('message', (raw) => {
    let message;
    try { message = JSON.parse(raw.toString()); } catch (e) { return fail(ws, room ? room.code : '------', player ? player.id : 'pending', 'BAD_MESSAGE'); }
    if (!message || message.v !== 1 || typeof message.type !== 'string') return fail(ws, room ? room.code : '------', player ? player.id : 'pending', 'BAD_VERSION', message && message.id);
    try {
      if (message.type === 'room.create') {
        if (room) throw new Error('ROOM_STARTED');
        const spec = message.payload || {};
        room = spec.authority === 'host'
          ? createRelayRoom({ code: undefined, buildId: spec.buildId || 'source-dev', difficulty: spec.difficulty })
          : createRoom({ seed: Date.now() % 2147483647 });
        rooms.set(room.code, room);
        player = room.addPlayer(spec, ws);
        send(ws, { v: 1, type: 'room.created', id: 's-created', room: room.code, playerId: player.id, clientTick: 0, payload: { mode: 'coop', authority: room.authority || 'server', difficulty: room.difficulty || 'contencion', buildId: room.buildId, resumeToken: player.resumeToken, maxPlayers: room.maxPlayers || 2, status: room.status } });
        send(ws, { v: 1, type: 'room.joined', id: 's-joined', room: room.code, playerId: player.id, clientTick: 0, payload: { authority: room.authority || 'server', difficulty: room.difficulty || 'contencion', buildId: room.buildId, resumeToken: player.resumeToken, maxPlayers: room.maxPlayers || 2, players: roster(room), status: room.status } });
      } else if (message.type === 'room.join') {
        room = rooms.get(String(message.room || '').toUpperCase());
        if (!room) throw new Error('ROOM_NOT_FOUND');
        player = room.addPlayer(message.payload || {}, ws);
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
        send(ws, { v: 1, type: 'room.resumed', id: 's-resumed', room: room.code, playerId: player.id, clientTick: room.serverTick || 0, payload: { accepted: true, replayedEvents: 0, snapshotRequired: true, buildId: room.buildId, difficulty: room.difficulty || 'contencion', maxPlayers: room.maxPlayers || 2, players: roster(room) } });
        if (typeof room.snapshotFor === 'function') send(ws, room.snapshotFor(player.id));
        else if (typeof room.snapshot === 'function') send(ws, room.snapshot());
      } else if (!room || !player) {
        throw new Error('ROOM_NOT_FOUND');
      } else if (message.type === 'room.ready') {
        const status = room.setReady(player.id, message.payload && message.payload.ready);
        if (status === 'playing') {
          broadcast(room, { v: 1, type: 'room.starting', id: 's-starting', room: room.code, playerId: player.id, clientTick: room.serverTick || 0, payload: { authority: room.authority || 'server', startAtServerTick: (room.serverTick || 0) + 90, countdownMs: 1500 } });
        }
      } else if (message.type === 'input') {
        if (room.authority === 'host') {
          const forwarded = room.forwardInput(player.id, message);
          const hostSocket = room.connections.get(room.hostId);
          if (hostSocket) send(hostSocket, forwarded);
        } else room.applyInput(player.id, message.payload, message.clientTick);
      } else if (message.type === 'host.snapshot' && room.authority === 'host') {
        const snapshot = room.receiveSnapshot(player.id, message.payload);
        if (snapshot) broadcast(room, snapshot);
      } else if (message.type === 'room.pause' && room.authority === 'host') {
        const event = room.setPaused(player.id, !!(message.payload && message.payload.paused), message.payload && message.payload.reason);
        if (event) broadcast(room, event);
      } else if (message.type === 'route.choose') {
        if (room.authority !== 'host') room.chooseRoute(message.payload && message.payload.choice);
        else {
          const forwarded = room.forwardRouteChoice(player.id, message);
          const hostSocket = room.connections.get(room.hostId);
          if (hostSocket) send(hostSocket, forwarded);
        }
      } else if (message.type === 'room.ping') {
        send(ws, { v: 1, type: 'room.pong', id: 's-pong', room: room.code, playerId: player.id, clientTick: room.serverTick, payload: { clientTimeMs: message.payload && message.payload.clientTimeMs, serverTimeMs: Date.now(), serverTick: room.serverTick } });
      }
    } catch (e) { fail(ws, room ? room.code : (message.room || '------'), player ? player.id : 'pending', e.message || 'BAD_MESSAGE', message.id); }
  });
  ws.on('close', () => {
    if (!room || !player) return;
    const leaving = room.removeConnection(player.id);
    if (room.authority !== 'host' || !leaving) return;
    if (leaving.role === 'host') {
      room.status = 'ended';
      broadcast(room, { v: 1, type: 'room.ended', id: 's-ended', room: room.code, playerId: player.id, clientTick: room.serverTick || 0, payload: { reason: 'host-left' } });
      for (const socket of room.connections.values()) socket.close(1000, 'host-left');
      rooms.delete(room.code);
      return;
    }
    broadcast(room, { v: 1, type: 'room.player-left', id: 's-left', room: room.code, playerId: player.id, clientTick: room.serverTick || 0, payload: { playerId: player.id, reason: 'disconnect', players: roster(room) } });
    broadcast(room, { v: 1, type: 'room.players', id: 's-players', room: room.code, playerId: player.id, clientTick: room.serverTick || 0, payload: { buildId: room.buildId, players: roster(room) } });
  });
});

setInterval(() => {
  for (const room of rooms.values()) {
    if (room.authority === 'host') {
      for (const event of room.tick()) broadcast(room, event);
      continue;
    }
    const snapshot = room.tick();
    if (snapshot) for (const socket of room.connections.values()) send(socket, snapshot);
  }
}, 1000 / TICK_RATE).unref();

function start(port = Number(process.env.PORT || 8787), host = '127.0.0.1') {
  return new Promise((resolve, reject) => {
    const onError = (error) => { server.off('listening', onListening); reject(error); };
    const onListening = () => { server.off('error', onError); resolve(server.address()); };
    server.once('error', onError);
    server.once('listening', onListening);
    server.listen(port, host);
  });
}

if (require.main === module) start().then((address) => console.log('ECO KRAKEN F1 server ws://127.0.0.1:' + address.port));
module.exports = { server, wss, rooms, start };
