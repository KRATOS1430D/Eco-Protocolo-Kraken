'use strict';

const crypto = require('crypto');

const VERSION = 1;
const MAX_PLAYERS = 4;
const MIN_PLAYERS = 2;
const MAX_SNAPSHOT_BYTES = 128 * 1024;
const MAX_INPUTS_PER_SECOND = 40;
const SNAPSHOT_MIN_INTERVAL_MS = 35;
const RESUME_MS = 30000;
const PAUSE_COUNTDOWN_TICKS = 90;
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
// js/config.js no depende de DOM/window; reutiliza la lista canonica sin duplicarla.
const { DIFF_ORDER } = require('../js/config.js');
const EMOTE_IDS = ['water', 'trust', 'lag', 'skill', 'serious', 'carry'];

function quantizeSnapshot(value, key) {
  if (typeof value === 'number' && Number.isFinite(value) && /^(x|y|vx|vy)$/.test(key || '')) return Math.round(value);
  if (Array.isArray(value)) return value.map((entry) => quantizeSnapshot(entry, key));
  if (!value || typeof value !== 'object') return value;
  const output = {};
  for (const [entryKey, entry] of Object.entries(value)) output[entryKey] = quantizeSnapshot(entry, entryKey);
  return output;
}

function deltaSnapshot(previous, current) {
  if (!previous) return { mode: 'full', snapshot: current };
  const changes = {};
  const entityArrays = new Set(['players', 'enemies', 'enemyBullets', 'playerBullets', 'items', 'powerups', 'hazards', 'hazardStrips', 'bossBeams', 'calibrationLines', 'bossCysts', 'signalMarks', 'bossRocks', 'bossHooks', 'bossWalls', 'bossTentacles', 'bossScars']);
  const entityDelta = (before, after) => {
    const beforeMap = new Map((Array.isArray(before) ? before : []).map((entry, index) => [String(entry && (entry.id != null ? entry.id : index)), entry]));
    const afterMap = new Map((Array.isArray(after) ? after : []).map((entry, index) => [String(entry && (entry.id != null ? entry.id : index)), entry]));
    const upsert = [];
    const patch = [];
    for (const [id, entry] of afterMap) {
      const previousEntry = beforeMap.get(id);
      if (!previousEntry) { upsert.push(entry); continue; }
      const fields = {};
      for (const [key, value] of Object.entries(entry || {})) if (key !== 'id' && JSON.stringify(previousEntry[key]) !== JSON.stringify(value)) fields[key] = value;
      if (Object.keys(fields).length) patch.push({ id, fields });
    }
    const removed = [...beforeMap.keys()].filter((id) => !afterMap.has(id));
    return { entities: true, upsert, patch, removed };
  };
  for (const [key, value] of Object.entries(current)) {
    if (entityArrays.has(key) && Array.isArray(value)) {
      const entityChange = entityDelta(previous[key], value);
      if (entityChange.upsert.length || entityChange.patch.length || entityChange.removed.length) changes[key] = entityChange;
    } else if (JSON.stringify(previous[key]) !== JSON.stringify(value)) changes[key] = value;
  }
  return { mode: 'delta', baseTick: previous.serverTick, changes };
}

function id(prefix) { return prefix + '-' + crypto.randomBytes(3).toString('hex'); }
function makeCode() {
  let code = '';
  for (let i = 0; i < 6; i++) code += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
  return code;
}
function packet(type, room, playerId, clientTick, payload) {
  return { v: VERSION, type, id: id('s'), room, playerId, clientTick: Number(clientTick) || 0, payload: payload || {} };
}

class RelayRoom {
  constructor(code, options = {}) {
    this.code = code;
    this.mode = 'coop';
    this.authority = 'host';
    this.maxPlayers = Math.max(MIN_PLAYERS, Math.min(MAX_PLAYERS, Number(options.maxPlayers) || MAX_PLAYERS));
    this.difficulty = DIFF_ORDER.includes(options.difficulty) ? options.difficulty : 'contencion';
    this.status = 'waiting';
    this.buildId = String(options.buildId || 'source-dev');
    this.players = new Map();
    this.connections = new Map();
    this.hostId = null;
    this.serverTick = 0;
    this.paused = false;
    this.pauseReason = null;
    this.resumeCountdown = 0;
    this.lastSnapshotAt = 0;
    this.lastSnapshotTick = -1;
    this.lastSnapshotPayload = null;
    // Pilotos que aun no tienen base para los snapshots delta (recien unidos
    // o reconectados): el siguiente snapshot debe ser completo para ellos.
    this.fullSnapshotPending = new Set();
    this.inputWindows = new Map();
    this.telemetryAt = new Map();
    this.createdAt = Date.now();
  }

  addPlayer(spec = {}, connection) {
    if (this.players.size >= this.maxPlayers) throw new Error('ROOM_FULL');
    const buildId = String(spec.buildId || 'source-dev');
    if (this.players.size > 0 && buildId !== this.buildId) throw new Error('VERSION_MISMATCH');
    if (this.players.size > 0 && spec.difficulty && String(spec.difficulty) !== this.difficulty) throw new Error('DIFFICULTY_MISMATCH');
    const playerId = id('p');
    const player = {
      id: playerId,
      displayName: String(spec.displayName || ('P' + (this.players.size + 1))).slice(0, 20),
      ship: String(spec.ship || 'vega'),
      role: this.players.size === 0 ? 'host' : 'guest',
      ready: false,
      buildId,
      resumeToken: id('rt'),
      disconnectedAt: 0,
    };
    this.players.set(playerId, player);
    this.fullSnapshotPending.add(playerId);
    if (!this.hostId) this.hostId = playerId;
    if (connection) this.connections.set(playerId, connection);
    return player;
  }

  setReady(playerId, ready) {
    const player = this.players.get(playerId);
    if (!player) throw new Error('PLAYER_NOT_FOUND');
    player.ready = !!ready;
    if (this.players.size >= MIN_PLAYERS && [...this.players.values()].every((entry) => entry.ready)) this.status = 'playing';
    return this.status;
  }

  removeConnection(playerId) {
    this.connections.delete(playerId);
    const player = this.players.get(playerId);
    if (player && !player.disconnectedAt) player.disconnectedAt = Date.now();
    return player || null;
  }

  pruneDisconnected(now = Date.now()) {
    let removed = 0;
    for (const [playerId, player] of this.players) {
      if (!player.disconnectedAt || now - player.disconnectedAt < RESUME_MS) continue;
      this.connections.delete(playerId);
      this.players.delete(playerId);
      this.fullSnapshotPending.delete(playerId);
      this.inputWindows.delete(playerId);
      this.telemetryAt.delete(playerId);
      removed += 1;
    }
    return removed;
  }

  resume(playerId, token, buildId) {
    const player = this.players.get(playerId);
    if (!player || player.resumeToken !== token || String(buildId || '') !== this.buildId || !player.disconnectedAt || Date.now() - player.disconnectedAt > RESUME_MS) return null;
    player.disconnectedAt = 0;
    this.inputWindows.delete(playerId);
    this.fullSnapshotPending.add(playerId);
    return player;
  }

  snapshotFor(playerId) {
    if (!this.lastSnapshotPayload) return null;
    return packet('snapshot', this.code, this.hostId || playerId, this.lastSnapshotTick, { mode: 'full', serverTick: this.lastSnapshotTick, snapshot: this.lastSnapshotPayload });
  }

  /* El invitado perdio la base de un delta: el proximo snapshot se emite
     completo (y se le sirve ya el ultimo si existe), sin forzar reconexion. */
  requestFullSnapshot(playerId) {
    const player = this.players.get(playerId);
    if (!player) throw new Error('PLAYER_NOT_FOUND');
    const now = Date.now();
    if (player.lastFullRequestAt && now - player.lastFullRequestAt < 1000) return false;
    player.lastFullRequestAt = now;
    this.fullSnapshotPending.add(playerId);
    return true;
  }

  forwardInput(playerId, message) {
    const player = this.players.get(playerId);
    if (!player) throw new Error('PLAYER_NOT_FOUND');
    if (player.role !== 'guest') throw new Error('HOST_INPUT_LOCAL_ONLY');
    const now = Date.now();
    let window = this.inputWindows.get(playerId);
    if (!window || now - window.startedAt >= 1000) window = { startedAt: now, count: 0 };
    window.count += 1;
    this.inputWindows.set(playerId, window);
    if (window.count > MAX_INPUTS_PER_SECOND) throw new Error('INPUT_RATE_LIMIT');
    return packet('host.input', this.code, playerId, message.clientTick, {
      sequence: message.payload && message.payload.sequence,
      moveX: message.payload && message.payload.moveX,
      moveY: message.payload && message.payload.moveY,
      fire: message.payload && message.payload.fire,
      focus: message.payload && message.payload.focus,
      dash: message.payload && message.payload.dash,
    });
  }

  /* Pulso de radar del co-op: evento ligero, no entra en snapshots. El relay
     valida tipo, coordenadas finitas y un cooldown de 1.5 s por piloto. */
  forwardTelemetry(playerId, message) {
    const player = this.players.get(playerId);
    if (!player) throw new Error('PLAYER_NOT_FOUND');
    const payload = (message && message.payload) || {};
    const kind = payload.kind === 'safe' ? 'safe'
      : payload.kind === 'alert' ? 'alert'
      : payload.kind === 'emote' ? 'emote' : null;
    if (!kind) throw new Error('BAD_TELEMETRY');
    const emote = kind === 'emote' ? String(payload.emote || '') : null;
    if (kind === 'emote' && !EMOTE_IDS.includes(emote)) throw new Error('BAD_TELEMETRY');
    const x = Number(payload.x);
    const y = Number(payload.y);
    if (!Number.isFinite(x) || !Number.isFinite(y)) throw new Error('BAD_TELEMETRY');
    const now = Date.now();
    const cooldown = kind === 'emote' ? 2000 : 1500;
    if (now - (this.telemetryAt.get(playerId) || 0) < cooldown) throw new Error('TELEMETRY_RATE_LIMIT');
    this.telemetryAt.set(playerId, now);
    const out = { kind, x: Math.round(x), y: Math.round(y) };
    if (emote) out.emote = emote;
    return packet('telemetry', this.code, playerId, message.clientTick, out);
  }

  /* Senales ligeras de Purga Sincronizada en co-op: eco_ready y eco_purge_trigger. */
  forwardEcoSignal(playerId, message) {
    const player = this.players.get(playerId);
    if (!player) throw new Error('PLAYER_NOT_FOUND');
    const type = message && message.type;
    if (type !== 'eco_ready' && type !== 'eco_purge_trigger') throw new Error('BAD_ECO_SIGNAL');
    const payload = (message && message.payload) || {};
    const out = type === 'eco_ready'
      ? { ready: !!payload.ready }
      : { at: Number.isFinite(Number(payload.at)) ? Number(payload.at) : Date.now() };
    return packet(type, this.code, playerId, message.clientTick, out);
  }

  /* Bifurcacion de ruta pedida por un invitado: el anfitrion es quien simula
     la campana y aplica la eleccion. El primero que elige gana en su director. */
  forwardRouteChoice(playerId, message) {
    const player = this.players.get(playerId);
    if (!player) throw new Error('PLAYER_NOT_FOUND');
    if (player.role !== 'guest') throw new Error('HOST_INPUT_LOCAL_ONLY');
    const choice = message && message.payload && message.payload.choice;
    if (choice !== 'safe' && choice !== 'risk') throw new Error('BAD_ROUTE_CHOICE');
    return packet('host.route', this.code, playerId, message.clientTick, {
      sequence: message.payload && message.payload.sequence,
      choice,
    });
  }

  forwardRelicChoice(playerId, message) {
    const player = this.players.get(playerId);
    if (!player) throw new Error('PLAYER_NOT_FOUND');
    if (player.role !== 'guest') throw new Error('HOST_INPUT_LOCAL_ONLY');
    const replaceIndex = message && message.payload && message.payload.replaceIndex;
    if (replaceIndex !== 'discard' && replaceIndex !== 0 && replaceIndex !== 1) throw new Error('BAD_RELIC_CHOICE');
    return packet('host.relic', this.code, playerId, message.clientTick, { replaceIndex });
  }

  receiveSnapshot(playerId, payload) {
    const player = this.players.get(playerId);
    if (!player || player.role !== 'host') throw new Error('HOST_REQUIRED');
    if (this.paused) return null;
    const now = Date.now();
    if (now - this.lastSnapshotAt < SNAPSHOT_MIN_INTERVAL_MS) throw new Error('SNAPSHOT_RATE_LIMIT');
    const size = Buffer.byteLength(JSON.stringify(payload || {}), 'utf8');
    if (size > MAX_SNAPSHOT_BYTES) throw new Error('SNAPSHOT_TOO_LARGE');
    const serverTick = Number(payload && payload.serverTick);
    if (!Number.isInteger(serverTick) || serverTick <= this.lastSnapshotTick) throw new Error('SNAPSHOT_SEQUENCE_REPLAY');
    this.lastSnapshotAt = now;
    this.lastSnapshotTick = serverTick;
    const quantized = quantizeSnapshot(Object.assign({}, payload, { serverTick }), '');
    // Si hay un piloto sin base, este snapshot viaja completo: un delta no le
    // serviria y su pantalla quedaria congelada para siempre.
    const pending = [...this.fullSnapshotPending].filter((id) => this.connections.has(id));
    for (const id of pending) this.fullSnapshotPending.delete(id);
    const encoded = pending.length ? deltaSnapshot(null, quantized) : deltaSnapshot(this.lastSnapshotPayload, quantized);
    this.lastSnapshotPayload = quantized;
    return packet('snapshot', this.code, playerId, serverTick, Object.assign(encoded, { serverTick }));
  }

  setPaused(playerId, paused, reason) {
    const player = this.players.get(playerId);
    if (!player || player.role !== 'host') throw new Error('HOST_REQUIRED');
    if (paused) {
      this.paused = true;
      this.pauseReason = String(reason || 'host-hidden');
      this.resumeCountdown = 0;
      return packet('room.paused', this.code, playerId, this.serverTick, { paused: true, reason: this.pauseReason });
    }
    if (!this.paused) return null;
    this.resumeCountdown = PAUSE_COUNTDOWN_TICKS;
    return packet('room.resuming', this.code, playerId, this.serverTick, { countdownMs: 1500, countdownTicks: PAUSE_COUNTDOWN_TICKS });
  }

  tick() {
    this.serverTick += 1;
    const events = [];
    if (this.resumeCountdown > 0) {
      this.resumeCountdown -= 1;
      if (this.resumeCountdown === 0) {
        this.paused = false;
        this.pauseReason = null;
        events.push(packet('room.resumed', this.code, this.hostId, this.serverTick, { paused: false }));
      }
    }
    if (this.serverTick % 120 === 0) events.push(packet('room.heartbeat', this.code, this.hostId, this.serverTick, { serverTick: this.serverTick, paused: this.paused }));
    return events;
  }
}

function createRelayRoom(options = {}) {
  return new RelayRoom(String(options.code || makeCode()).toUpperCase(), options);
}

module.exports = { RelayRoom, createRelayRoom, MAX_PLAYERS, MIN_PLAYERS, MAX_SNAPSHOT_BYTES, SNAPSHOT_MIN_INTERVAL_MS, PAUSE_COUNTDOWN_TICKS, quantizeSnapshot, deltaSnapshot };
