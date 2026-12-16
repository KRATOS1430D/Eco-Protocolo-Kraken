'use strict';

/* F3 - Soak test configurable (QA: 2 min por defecto; produccion: SOAK_SECONDS / --hours=N):
   - Corre salas host+invitados (2P y 4P) con jitter y perdida simulada de paquetes;
   - Ejecuta reinicio ordenado del servidor a mitad via shutdown() y verifica recuperacion;
   - Consulta /healthz y /metrics;
   - Comprueba que ninguna sala interrumpida dispara record falso;
   - Emite resumen JSON y sale con codigo != 0 ante cualquier fallo. */

const assert = require('assert');
const WebSocket = require('ws');
const { start, shutdown, metrics } = require('../index');

function parseDurationSeconds() {
  const args = process.argv.slice(2);
  for (const a of args) {
    if (a.startsWith('--seconds=')) return Math.max(1, Number(a.slice(10)) || 120);
    if (a.startsWith('--hours=')) return Math.max(1, Math.round((Number(a.slice(8)) || 1) * 3600));
  }
  if (process.env.SOAK_SECONDS) return Math.max(1, Number(process.env.SOAK_SECONDS) || 120);
  if (process.env.SOAK_HOURS) return Math.max(1, Math.round((Number(process.env.SOAK_HOURS) || 1) * 3600));
  return 120;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const waitOpen = (ws) => new Promise((resolve, reject) => { ws.once('open', resolve); ws.once('error', reject); });
const waitClose = (ws) => new Promise((resolve) => ws.readyState === WebSocket.CLOSED ? resolve() : ws.once('close', resolve));

function once(ws, type, timeout = 5000) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => { ws.off('message', onMsg); reject(new Error('timeout ' + type)); }, timeout);
    const onMsg = (raw) => {
      let pkt; try { pkt = JSON.parse(raw.toString()); } catch { return; }
      if (pkt.type !== type) return;
      clearTimeout(timer); ws.off('message', onMsg); resolve(pkt);
    };
    ws.on('message', onMsg);
  });
}

function send(ws, type, room, playerId, payload) {
  if (ws.readyState !== WebSocket.OPEN) return;
  ws.send(JSON.stringify({ v: 1, type, id: 'soak-' + Math.random().toString(36).slice(2, 8), room, playerId, clientTick: (payload && payload.serverTick) || 0, payload: payload || {} }));
}

async function getJson(port, route) {
  const res = await fetch('http://127.0.0.1:' + port + route);
  assert.strictEqual(res.status, 200, route + ' status 200');
  return res.json();
}

function pseudoRand(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 0x100000000; };
}

async function runRoomCycle(port, pilotCount, rng, interruptMidway) {
  const url = 'ws://127.0.0.1:' + port;
  const host = new WebSocket(url);
  const guests = [];
  let snapshotsSent = 0;
  let snapshotsReceived = 0;
  let inputsDropped = 0;
  let falseRecords = 0;
  const completedPhases = new Set();

  try {
    await waitOpen(host);
    send(host, 'room.create', '------', 'pending', { authority: 'host', buildId: 'soak-f3', displayName: 'P1', ship: 'vega', difficulty: pilotCount === 4 ? 'maximo' : 'contencion' });
    const created = await once(host, 'room.created');
    const room = created.room;
    send(host, 'room.ready', room, created.playerId, { ready: true });

    const guestInfos = [];
    for (let i = 2; i <= pilotCount; i++) {
      const g = new WebSocket(url);
      guests.push(g);
      await waitOpen(g);
      g.on('message', (raw) => {
        let pkt; try { pkt = JSON.parse(raw.toString()); } catch { return; }
        if (pkt.type === 'snapshot') {
          snapshotsReceived += 1;
          const phase = pkt.payload && pkt.payload.phase;
          if (phase === 'over' || phase === 'win') {
            completedPhases.add(phase);
            falseRecords += 1;
          }
        }
      });
      send(g, 'room.join', room, 'pending', { authority: 'host', buildId: 'soak-f3', displayName: 'P' + i, ship: 'vega' });
      const joined = await once(g, 'room.joined');
      guestInfos.push({ ws: g, id: joined.playerId });
      const startingPromise = i === pilotCount ? once(host, 'room.starting') : null;
      send(g, 'room.ready', room, joined.playerId, { ready: true });
      if (startingPromise) await startingPromise;
    }

    // Simular ticks con jitter (10-45ms) y perdida de ~10% en inputs
    const ticks = interruptMidway ? 6 : 10;
    for (let tick = 1; tick <= ticks; tick++) {
      for (const g of guestInfos) {
        if (rng() < 0.10) { inputsDropped += 1; continue; }
        const jitter = 10 + Math.floor(rng() * 35);
        await sleep(jitter);
        send(g.ws, 'input', room, g.id, { seq: tick, mx: tick % 2 ? 1 : -1, my: 0, fire: true });
      }
      send(host, 'host.snapshot', room, created.playerId, {
        mode: tick === 1 ? 'full' : 'delta',
        serverTick: tick,
        phase: 'playing',
        node: 0,
        boss: { defId: 1, hp: 900 - tick * 5, maxHp: 960, phase: 1, x: 240, y: 120, r: 60 },
        players: [{ id: created.playerId, x: 200, y: 600, lives: 4, shield: 1, alive: true }].concat(
          guestInfos.map((gi, idx) => ({ id: gi.id, x: 240 + idx * 30, y: 600, lives: 4, shield: 1, alive: true }))
        ),
        enemyBullets: [],
        items: [],
      });
      snapshotsSent += 1;
      await sleep(30);
    }

    if (interruptMidway) {
      const closedPromises = [waitClose(host), ...guests.map(waitClose)];
      await shutdown('soak-restart');
      await Promise.all(closedPromises);
      assert.strictEqual(falseRecords, 0, 'sala interrumpida no debe disparar record ni fase final');
      assert.strictEqual(completedPhases.size, 0, 'sala interrumpida no debe entrar a over/win');
    } else {
      for (const g of guests) { g.close(); await waitClose(g); }
      host.close(); await waitClose(host);
    }

    return { snapshotsSent, snapshotsReceived, inputsDropped, falseRecords };
  } finally {
    try { host.close(); } catch {}
    for (const g of guests) { try { g.close(); } catch {} }
  }
}

(async () => {
  const durationSeconds = parseDurationSeconds();
  const startedAt = Date.now();
  const deadline = startedAt + durationSeconds * 1000;
  const rng = pseudoRand(0xF350A4);

  let address = await start(0);
  let cycles = 0;
  let restarts = 0;
  let totalSnapshotsSent = 0;
  let totalSnapshotsReceived = 0;
  let totalInputsDropped = 0;
  let totalFalseRecords = 0;
  let maxTickMs = 0;
  let restartedMidway = false;

  while (Date.now() < deadline || cycles < 2) {
    cycles += 1;
    const elapsed = (Date.now() - startedAt) / 1000;
    const shouldRestart = !restartedMidway && (elapsed >= durationSeconds * 0.45 || cycles === 2);
    const pilotCount = cycles % 2 === 0 ? 4 : 2;

    const cycleStats = await runRoomCycle(address.port, pilotCount, rng, shouldRestart);
    totalSnapshotsSent += cycleStats.snapshotsSent;
    totalSnapshotsReceived += cycleStats.snapshotsReceived;
    totalInputsDropped += cycleStats.inputsDropped;
    totalFalseRecords += cycleStats.falseRecords;

    if (shouldRestart) {
      restartedMidway = true;
      restarts += 1;
      assert.ok(metrics.shutdowns >= 1, 'shutdown incrementado tras reinicio');
      address = await start(0);
    }

    const health = await getJson(address.port, '/healthz');
    assert.strictEqual(health.ok, true, '/healthz ok');
    const m = await getJson(address.port, '/metrics');
    assert.ok(m.connectionsTotal >= 1, 'connectionsTotal > 0');
    assert.ok(m.lastTickDurationMs < 250, 'lastTickDurationMs bajo limite');
    if (m.lastTickDurationMs > maxTickMs) maxTickMs = m.lastTickDurationMs;
  }

  assert.ok(restarts >= 1, 'al menos un reinicio en mitad del soak');
  assert.strictEqual(totalFalseRecords, 0, 'cero records falsos al interrumpirse salas');
  assert.ok(totalSnapshotsSent > 0 && totalSnapshotsReceived > 0, 'snapshots retransmitidos');

  await shutdown('soak-complete');
  const summary = {
    ok: true,
    durationSeconds: Number(((Date.now() - startedAt) / 1000).toFixed(2)),
    targetSeconds: durationSeconds,
    cycles,
    restarts,
    totalSnapshotsSent,
    totalSnapshotsReceived,
    totalInputsDropped,
    totalFalseRecords,
    maxTickMs,
  };
  console.log('F3 soak:', JSON.stringify(summary));
  process.exit(0);
})().catch(async (err) => {
  console.error('F3 soak FAILED:', err);
  try { await shutdown('soak-error'); } catch {}
  process.exit(1);
});
