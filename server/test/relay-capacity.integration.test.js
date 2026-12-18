'use strict';

const assert = require('assert');
const WebSocket = require('ws');
const { start, server } = require('../index');

function waitOpen(ws) { return new Promise((resolve, reject) => { ws.once('open', resolve); ws.once('error', reject); }); }
function waitClose(ws) { return new Promise((resolve) => ws.readyState === WebSocket.CLOSED ? resolve() : ws.once('close', resolve)); }
function once(ws, type, timeout = 4000) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('timeout ' + type)), timeout);
    const onMessage = (raw) => {
      let packet; try { packet = JSON.parse(raw.toString()); } catch (e) { return; }
      if (packet.type !== type) return;
      clearTimeout(timer); ws.off('message', onMessage); resolve(packet);
    };
    ws.on('message', onMessage);
  });
}
function send(ws, type, room, playerId, payload) {
  ws.send(JSON.stringify({ v: 1, type, id: 'cap-' + Math.random(), room, playerId, clientTick: 0, payload: payload || {} }));
}

async function verifyCapacity(url, maxPlayers) {
  const clients = [];
  try {
    const host = new WebSocket(url); clients.push(host); await waitOpen(host);
    send(host, 'room.create', '------', 'pending', { authority: 'host', buildId: 'build-cap', maxPlayers, ship: 'vega', displayName: 'P1' });
    const created = await once(host, 'room.created');
    assert.strictEqual(created.payload.maxPlayers, maxPlayers, 'host created maxPlayers=' + maxPlayers);

    for (let i = 1; i < maxPlayers; i++) {
      const guest = new WebSocket(url); clients.push(guest); await waitOpen(guest);
      send(guest, 'room.join', created.room, 'pending', { authority: 'host', buildId: 'build-cap', ship: 'vega', displayName: 'P' + (i + 1) });
      const joined = await once(guest, 'room.joined');
      assert.strictEqual(joined.payload.maxPlayers, maxPlayers, 'guest maxPlayers=' + maxPlayers);
      assert.strictEqual(joined.payload.players.length, i + 1);
    }

    const extra = new WebSocket(url); clients.push(extra); await waitOpen(extra);
    send(extra, 'room.join', created.room, 'pending', { authority: 'host', buildId: 'build-cap', ship: 'vega', displayName: 'Extra' });
    const err = await once(extra, 'error');
    assert.strictEqual(err.payload.code, 'ROOM_FULL', 'extra player rejected at maxPlayers=' + maxPlayers);
  } finally {
    clients.forEach((ws) => { try { ws.close(); } catch (e) {} });
    await Promise.all(clients.map(waitClose));
  }
}

(async () => {
  const address = await start(0);
  const url = 'ws://127.0.0.1:' + address.port;
  try {
    await verifyCapacity(url, 2);
    await verifyCapacity(url, 3);
    await verifyCapacity(url, 4);
    console.log('OK relay-capacity 2/3/4');
  } finally {
    server.close();
  }
})();
