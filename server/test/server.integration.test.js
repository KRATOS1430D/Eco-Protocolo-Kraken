'use strict';

const assert = require('assert');
const WebSocket = require('ws');
const { start, server } = require('../index');

function once(ws, type, timeout = 3000) {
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

function send(ws, type, room, playerId, tick, payload) {
  ws.send(JSON.stringify({ v: 1, type, id: 'it-' + Math.random(), room, playerId, clientTick: tick, payload: payload || {} }));
}

(async () => {
  const address = await start(0);
  const url = 'ws://127.0.0.1:' + address.port;
  const a = new WebSocket(url);
  await new Promise((resolve, reject) => { a.once('open', resolve); a.once('error', reject); });
  send(a, 'room.create', '------', 'pending', 0, { mode: 'coop', difficulty: 'contencion', runMode: 'campana', ship: 'vega', displayName: 'A' });
  const created = await once(a, 'room.created');
  const hostId = created.playerId;
  const resumeToken = created.payload.resumeToken;
  send(a, 'room.ready', created.room, hostId, 0, { ready: true });

  const b = new WebSocket(url);
  await new Promise((resolve, reject) => { b.once('open', resolve); b.once('error', reject); });
  send(b, 'room.join', created.room, 'pending', 0, { ship: 'vega', displayName: 'B' });
  const joined = await once(b, 'room.joined');
  const guestId = joined.playerId;
  send(b, 'room.ready', created.room, guestId, 0, { ready: true });
  send(a, 'input', created.room, hostId, 0, { sequence: 1, moveX: -1, moveY: 0, fire: true, focus: false, dash: false });
  send(b, 'input', created.room, guestId, 0, { sequence: 1, moveX: 1, moveY: 0, fire: false, focus: true, dash: false });
  const snapshot = await once(a, 'snapshot', 4000);
  assert.strictEqual(snapshot.payload.players.length, 2);
  assert.strictEqual(snapshot.payload.node, 1);

  b.close();
  await new Promise((resolve) => b.once('close', resolve));
  const resumed = new WebSocket(url);
  await new Promise((resolve, reject) => { resumed.once('open', resolve); resumed.once('error', reject); });
  send(resumed, 'room.resume', created.room, guestId, snapshot.payload.serverTick, { resumeToken: joined.payload.resumeToken, lastServerTick: snapshot.payload.serverTick, lastEventId: 0 });
  const resumedPacket = await once(resumed, 'room.resumed');
  assert.strictEqual(resumedPacket.payload.accepted, true);
  a.close(); resumed.close();
  server.close();
  console.log('F1 servidor WS: crear/unir/input/snapshot/reconexion OK');
})().catch((error) => { console.error(error.stack || error); process.exitCode = 1; });
