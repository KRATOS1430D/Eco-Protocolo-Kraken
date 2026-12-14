'use strict';

const http = require('http');
const WebSocket = require('ws');
const { createRoom, errorMessage, TICK_RATE } = require('./protocol');

const rooms = new Map();
const server = http.createServer((req, res) => {
  res.writeHead(200, { 'content-type': 'text/plain; charset=utf-8' });
  res.end('ECO KRAKEN F1 multiplayer server\n');
});
const wss = new WebSocket.Server({ server });

function send(ws, message) { if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(message)); }
function fail(ws, room, playerId, code, related) { send(ws, errorMessage(room || '------', playerId || 'pending', code, related)); }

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
        room = createRoom({ seed: Date.now() % 2147483647 });
        rooms.set(room.code, room);
        player = room.addPlayer(message.payload || {}, ws);
        send(ws, { v: 1, type: 'room.created', id: 's-created', room: room.code, playerId: player.id, clientTick: 0, payload: { mode: 'coop', difficulty: 'contencion', seed: room.seed, resumeToken: player.resumeToken, maxPlayers: 2, status: room.status } });
        send(ws, { v: 1, type: 'room.joined', id: 's-joined', room: room.code, playerId: player.id, clientTick: 0, payload: { resumeToken: player.resumeToken, players: [...room.players.values()].map((p) => ({ id: p.id, displayName: p.displayName, ship: p.ship, ready: p.ready })), status: room.status } });
      } else if (message.type === 'room.join') {
        room = rooms.get(String(message.room || '').toUpperCase());
        if (!room) throw new Error('ROOM_NOT_FOUND');
        player = room.addPlayer(message.payload || {}, ws);
        send(ws, { v: 1, type: 'room.joined', id: 's-joined', room: room.code, playerId: player.id, clientTick: 0, payload: { resumeToken: player.resumeToken, players: [...room.players.values()].map((p) => ({ id: p.id, displayName: p.displayName, ship: p.ship, ready: p.ready })), status: room.status } });
      } else if (message.type === 'room.resume') {
        room = rooms.get(String(message.room || '').toUpperCase());
        if (!room) throw new Error('ROOM_NOT_FOUND');
        const resumed = room.resume(message.playerId, message.payload && message.payload.resumeToken, message.payload && message.payload.lastServerTick);
        if (!resumed) throw new Error('RESUME_EXPIRED');
        player = resumed;
        room.connections.set(player.id, ws);
        send(ws, { v: 1, type: 'room.resumed', id: 's-resumed', room: room.code, playerId: player.id, clientTick: room.serverTick, payload: { accepted: true, replayedEvents: 0, snapshotRequired: true } });
        send(ws, room.snapshot());
      } else if (!room || !player) {
        throw new Error('ROOM_NOT_FOUND');
      } else if (message.type === 'room.ready') {
        const status = room.setReady(player.id, message.payload && message.payload.ready);
        if (status === 'playing') {
          for (const socket of room.connections.values()) send(socket, { v: 1, type: 'room.starting', id: 's-starting', room: room.code, playerId: player.id, clientTick: room.serverTick, payload: { startAtServerTick: room.serverTick + 90, countdownMs: 1500 } });
        }
      } else if (message.type === 'input') {
        room.applyInput(player.id, message.payload, message.clientTick);
      } else if (message.type === 'route.choose') {
        room.chooseRoute(message.payload && message.payload.choice);
      } else if (message.type === 'room.ping') {
        send(ws, { v: 1, type: 'room.pong', id: 's-pong', room: room.code, playerId: player.id, clientTick: room.serverTick, payload: { clientTimeMs: message.payload && message.payload.clientTimeMs, serverTimeMs: Date.now(), serverTick: room.serverTick } });
      }
    } catch (e) { fail(ws, room ? room.code : (message.room || '------'), player ? player.id : 'pending', e.message || 'BAD_MESSAGE', message.id); }
  });
  ws.on('close', () => { if (room && player) room.removeConnection(player.id); });
});

setInterval(() => {
  for (const room of rooms.values()) {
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
