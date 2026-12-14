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
  ws.send(JSON.stringify({ v: 1, type, id: 'resume-' + Math.random(), room, playerId, clientTick: payload && payload.serverTick || 0, payload: payload || {} }));
}

(async () => {
  const address = await start(0);
  const url = 'ws://127.0.0.1:' + address.port;
  const host = new WebSocket(url); await waitOpen(host);
  send(host, 'room.create', '------', 'pending', { authority: 'host', buildId: 'resume-a', displayName: 'Host' });
  const created = await once(host, 'room.created');
  send(host, 'room.ready', created.room, created.playerId, { ready: true });

  const guest = new WebSocket(url); await waitOpen(guest);
  send(guest, 'room.join', created.room, 'pending', { authority: 'host', buildId: 'resume-a', displayName: 'Guest' });
  const joined = await once(guest, 'room.joined');
  const startHost = once(host, 'room.starting');
  const startGuest = once(guest, 'room.starting');
  send(guest, 'room.ready', created.room, joined.playerId, { ready: true });
  await Promise.all([startHost, startGuest]);

  const snapshot = { serverTick: 1, node: 1, phase: 1, boss: { defId: 1, hp: 900, maxHp: 960, phase: 1, x: 480, y: 132 }, players: [] };
  const firstSnapshot = once(guest, 'snapshot');
  send(host, 'host.snapshot', created.room, created.playerId, snapshot);
  assert.strictEqual((await firstSnapshot).payload.mode, 'full');

  const left = once(host, 'room.player-left');
  guest.close(); await waitClose(guest);
  const leftPacket = await left;
  assert.strictEqual(leftPacket.payload.players.length, 1);

  const resumed = new WebSocket(url); await waitOpen(resumed);
  const replayed = once(resumed, 'snapshot');
  send(resumed, 'room.resume', created.room, joined.playerId, { resumeToken: joined.payload.resumeToken, buildId: 'resume-a', lastServerTick: 1, lastEventId: 0 });
  const resumedPacket = await once(resumed, 'room.resumed');
  assert.strictEqual(resumedPacket.payload.accepted, true);
  assert.strictEqual(resumedPacket.payload.players.length, 2);
  assert.strictEqual((await replayed).payload.mode, 'full');

  const ended = once(resumed, 'room.ended');
  host.close(); await waitClose(host); await ended;
  await waitClose(resumed);
  server.close();
  console.log('F2.4 relay WS: token de invitado, snapshot full, abandono inmediato y host-left OK');
})().catch((error) => { console.error(error.stack || error); try { server.close(); } catch (e) {} process.exitCode = 1; });
