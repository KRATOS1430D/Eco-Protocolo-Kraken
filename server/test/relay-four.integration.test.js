'use strict';

const assert = require('assert');
const WebSocket = require('ws');
const { start, server } = require('../index');

function waitOpen(ws) { return new Promise((resolve, reject) => { ws.once('open', resolve); ws.once('error', reject); }); }
function waitClose(ws) { return new Promise((resolve) => ws.readyState === WebSocket.CLOSED ? resolve() : ws.once('close', resolve)); }
function delay(ms) { return new Promise((resolve) => setTimeout(resolve, ms)); }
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
  ws.send(JSON.stringify({ v: 1, type, id: 'relay4-' + Math.random(), room, playerId, clientTick: payload && payload.serverTick || 0, payload: payload || {} }));
}
function decode(packet, previous) {
  if (packet.payload.mode === 'full') return packet.payload.snapshot;
  return Object.assign({}, previous, packet.payload.changes, { serverTick: packet.payload.serverTick });
}

(async () => {
  const address = await start(0);
  const url = 'ws://127.0.0.1:' + address.port;
  const clients = [];
  const host = new WebSocket(url); clients.push(host); await waitOpen(host);
  send(host, 'room.create', '------', 'pending', { authority: 'host', buildId: 'build-4', displayName: 'Host', ship: 'vega' });
  const created = await once(host, 'room.created');
  send(host, 'room.ready', created.room, created.playerId, { ready: true });

  const guests = [];
  for (let i = 0; i < 3; i++) {
    const guest = new WebSocket(url); clients.push(guest); await waitOpen(guest);
    send(guest, 'room.join', created.room, 'pending', { authority: 'host', buildId: 'build-4', displayName: 'P' + (i + 2), ship: 'vega' });
    const joined = await once(guest, 'room.joined');
    guests.push({ ws: guest, id: joined.playerId });
  }

  const starts = [once(host, 'room.starting'), ...guests.map((entry) => once(entry.ws, 'room.starting'))];
  guests.forEach((entry) => send(entry.ws, 'room.ready', created.room, entry.id, { ready: true }));
  await Promise.all(starts);

  const base = {
    serverTick: 1,
    node: 1,
    phase: 2,
    boss: { defId: 1, hp: 800, maxHp: 960, phase: 2, x: 481.4, y: 132.2 },
    players: [
      { id: 'host', x: 640.4, y: 700.8, vx: 0, vy: 0, alive: true },
      { id: 'p2', x: 410.2, y: 700.1, vx: 2.6, vy: 0, alive: true },
      { id: 'p3', x: 640.1, y: 680.9, vx: -1.2, vy: 0, alive: true },
      { id: 'p4', x: 870.7, y: 700.3, vx: 0, vy: 1.1, alive: true },
    ],
    enemyBullets: Array.from({ length: 24 }, (_, i) => ({ id: 'b' + i, x: 30.4 + i * 17.3, y: 120.7 + i * 3.1, vx: i % 2 ? -1.4 : 1.2, vy: 2.8 })),
    hazards: [],
  };
  const firstPackets = guests.map((entry) => once(entry.ws, 'snapshot'));
  send(host, 'host.snapshot', created.room, created.playerId, base);
  const first = await Promise.all(firstPackets);
  const fullSnapshots = first.map((packet) => decode(packet));
  assert.ok(fullSnapshots.every((snapshot) => snapshot.boss.hp === 800));
  assert.strictEqual(new Set(fullSnapshots.map((snapshot) => JSON.stringify(snapshot.enemyBullets))).size, 1);
  assert.ok(first.every((packet) => packet.payload.mode === 'full'));

  await delay(45);
  const next = Object.assign({}, base, { serverTick: 2, boss: Object.assign({}, base.boss, { hp: 780, x: 482.2 }), enemyBullets: base.enemyBullets.map((bullet) => Object.assign({}, bullet, { y: bullet.y + 2 })) });
  const secondPackets = guests.map((entry) => once(entry.ws, 'snapshot'));
  send(host, 'host.snapshot', created.room, created.playerId, next);
  const second = await Promise.all(secondPackets);
  const merged = second.map((packet, i) => decode(packet, fullSnapshots[i]));
  assert.ok(second.every((packet) => packet.payload.mode === 'delta'));
  assert.strictEqual(new Set(merged.map((snapshot) => snapshot.boss.hp)).size, 1);
  assert.strictEqual(new Set(merged.map((snapshot) => JSON.stringify(snapshot.enemyBullets))).size, 1);

  const dropped = guests.pop();
  dropped.ws.close(); await waitClose(dropped.ws);
  await delay(45);
  const thirdPackets = guests.map((entry) => once(entry.ws, 'snapshot'));
  send(host, 'host.snapshot', created.room, created.playerId, Object.assign({}, next, { serverTick: 3, boss: Object.assign({}, next.boss, { hp: 760 }) }));
  const third = await Promise.all(thirdPackets);
  assert.strictEqual(third.length, 2);
  assert.ok(third.every((packet) => packet.type === 'snapshot'));

  for (const client of clients) if (client.readyState !== WebSocket.CLOSED) client.close();
  await Promise.all(clients.map(waitClose));
  server.close();
  console.log('F2.2 relay 4P: snapshots delta/cuanti, jefe/balas identicos y abandono no detiene OK');
})().catch((error) => { console.error(error.stack || error); try { server.close(); } catch (e) {} process.exitCode = 1; });
