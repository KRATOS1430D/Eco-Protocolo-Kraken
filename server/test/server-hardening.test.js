'use strict';

/* F3 - Online estable (parte local):
   - /healthz y /metrics responden con el estado del proceso;
   - el heartbeat corta un socket que deja de responder;
   - shutdown cierra ordenadamente las salas y las conexiones. */

const assert = require('assert');
const WebSocket = require('ws');
const { start, shutdown, heartbeat, reapRooms, rooms, metrics, wss, isOriginAllowed, allowedOrigins } = require('../index');
const { createRoom, RESUME_MS } = require('../protocol');

function waitOpen(ws) { return new Promise((resolve, reject) => { ws.once('open', resolve); ws.once('error', reject); }); }
function waitClose(ws) { return new Promise((resolve) => ws.readyState === WebSocket.CLOSED ? resolve() : ws.once('close', resolve)); }
async function getJson(address, path) {
  const response = await fetch('http://127.0.0.1:' + address.port + path);
  assert.strictEqual(response.status, 200);
  return response.json();
}

(async () => {
  const address = await start(0);
  const health = await getJson(address, '/healthz');
  assert.strictEqual(health.ok, true);
  assert.ok(health.rooms >= 0 && health.connections >= 0 && health.tick >= 0);
  // Alias usado por el health check de Render.
  const healthAlias = await getJson(address, '/health');
  assert.strictEqual(healthAlias.ok, true);
  // Origen: GitHub Pages y localhost permitidos; el resto se rechaza.
  assert.ok(allowedOrigins().includes('https://kratos1430d.github.io'));
  assert.strictEqual(isOriginAllowed('https://kratos1430d.github.io'), true);
  assert.strictEqual(isOriginAllowed('http://localhost:8790'), true);
  assert.strictEqual(isOriginAllowed('http://127.0.0.1:9090'), true);
  assert.strictEqual(isOriginAllowed('https://evil.example'), false);

  const ws = new WebSocket('ws://127.0.0.1:' + address.port);
  await waitOpen(ws);
  const opened = await getJson(address, '/metrics');
  assert.ok(opened.connectionsTotal >= 1, 'cuenta conexiones');
  assert.ok(opened.messagesByType && typeof opened.messagesByType === 'object');
  assert.ok(typeof opened.lastTickDurationMs === 'number');

  // La limpieza periodica tambien elimina salas legacy vacias tras vencer
  // su ventana de reconexion.
  const expiredRoom = createRoom({ code: 'REAP01', seed: 9 });
  const expiredPlayer = expiredRoom.addPlayer({ displayName: 'Expired' });
  expiredRoom.removeConnection(expiredPlayer.id);
  expiredPlayer.disconnectedAt = Date.now() - RESUME_MS - 1;
  rooms.set(expiredRoom.code, expiredRoom);
  assert.strictEqual(reapRooms(), 1);
  assert.strictEqual(rooms.has(expiredRoom.code), false);

  // Un socket que no responde al ping se termina en el siguiente heartbeat.
  await new Promise((resolve) => setTimeout(resolve, 50));
  const serverSocket = [...wss.clients].find((socket) => socket !== undefined);
  assert.ok(serverSocket, 'el servidor registra el socket del cliente');
  serverSocket.isAlive = false;
  const closed = waitClose(ws);
  const before = metrics.heartbeatTerminations;
  heartbeat();
  await closed;
  assert.strictEqual(metrics.heartbeatTerminations, before + 1, 'el socket mudo se termina');

  const leaving = new WebSocket('ws://127.0.0.1:' + address.port);
  await waitOpen(leaving);
  const leavingClosed = waitClose(leaving);
  await shutdown('test-shutdown');
  await leavingClosed;
  assert.ok(metrics.shutdowns >= 1, 'shutdown contado');
  console.log('F3 hardening: healthz/metrics, heartbeat y cierre ordenado OK');
})().catch((error) => { console.error(error); process.exit(1); });
