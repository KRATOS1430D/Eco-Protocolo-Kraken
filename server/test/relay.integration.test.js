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
  ws.send(JSON.stringify({ v: 1, type, id: 'relay-' + Math.random(), room, playerId, clientTick: payload && payload.serverTick || 0, payload: payload || {} }));
}

(async () => {
  const address = await start(0);
  const url = 'ws://127.0.0.1:' + address.port;
  const host = new WebSocket(url);
  await waitOpen(host);
  send(host, 'room.create', '------', 'pending', { authority: 'host', buildId: 'build-a', displayName: 'Host', ship: 'vega' });
  const created = await once(host, 'room.created');
  send(host, 'room.ready', created.room, created.playerId, { ready: true });

  const wrong = new WebSocket(url);
  await waitOpen(wrong);
  send(wrong, 'room.join', created.room, 'pending', { authority: 'host', buildId: 'build-b', displayName: 'Wrong' });
  const mismatch = await once(wrong, 'error');
  assert.strictEqual(mismatch.payload.code, 'VERSION_MISMATCH');
  wrong.close(); await waitClose(wrong);

  const guest = new WebSocket(url);
  await waitOpen(guest);
  const rosterHost = once(host, 'room.players');
  send(guest, 'room.join', created.room, 'pending', { authority: 'host', buildId: 'build-a', displayName: 'Guest', ship: 'vega' });
  const joined = await once(guest, 'room.joined');
  const roster = await rosterHost;
  assert.strictEqual(roster.payload.players.length, 2);
  const startingHost = once(host, 'room.starting');
  const startingGuest = once(guest, 'room.starting');
  send(guest, 'room.ready', created.room, joined.playerId, { ready: true });
  await Promise.all([startingHost, startingGuest]);

  const forwarded = once(host, 'host.input');
  send(guest, 'input', created.room, joined.playerId, { sequence: 1, moveX: 1, moveY: 0, fire: true });
  assert.strictEqual((await forwarded).payload.moveX, 1);

  const forwardedRoute = once(host, 'host.route');
  send(guest, 'route.choose', created.room, joined.playerId, { sequence: 2, choice: 'risk' });
  assert.strictEqual((await forwardedRoute).payload.choice, 'risk');

  const snapshot = { serverTick: 1, node: 1, phase: 1, boss: { defId: 1, hp: 900, maxHp: 960, phase: 1, x: 480, y: 132 }, enemyBullets: [{ id: 'b1', x: 1, y: 2 }], hazards: [] };
  const received = once(guest, 'snapshot');
  send(host, 'host.snapshot', created.room, created.playerId, snapshot);
  const receivedSnapshot = await received;
  assert.strictEqual(receivedSnapshot.payload.mode, 'full');
  assert.deepStrictEqual(receivedSnapshot.payload.snapshot.boss, snapshot.boss);

  const paused = once(guest, 'room.paused');
  send(host, 'room.pause', created.room, created.playerId, { paused: true, reason: 'host-hidden' });
  await paused;
  const resuming = once(guest, 'room.resuming');
  send(host, 'room.pause', created.room, created.playerId, { paused: false, reason: 'host-visible' });
  await resuming;
  assert.strictEqual((await once(guest, 'room.resumed', 5000)).payload.paused, false);
  host.close(); guest.close(); await Promise.all([waitClose(host), waitClose(guest)]);
  server.close();
  console.log('F2.2 relay WS: handshake, snapshot, pausa y reanudacion OK');
})().catch((error) => { console.error(error.stack || error); try { server.close(); } catch (e) {} process.exitCode = 1; });
