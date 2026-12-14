'use strict';

const crypto = require('crypto');

const VERSION = 1;
const MAX_PLAYERS = 2;
const TICK_RATE = 60;
const SNAPSHOT_EVERY = 3;
const RESUME_MS = 30000;
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const WORLD_W = 960;
const WORLD_H = 720;

function makeCode(random = Math.random) {
  let code = '';
  for (let i = 0; i < 6; i++) code += CODE_ALPHABET[Math.floor(random() * CODE_ALPHABET.length)];
  return code;
}

function id(prefix) {
  return prefix + '-' + crypto.randomBytes(3).toString('hex');
}

function envelope(type, room, playerId, clientTick, payload, messageId) {
  return { v: VERSION, type, id: messageId || id('s'), room, playerId, clientTick: clientTick || 0, payload: payload || {} };
}

class Room {
  constructor(code, options = {}) {
    this.code = code;
    this.mode = 'coop';
    this.difficulty = 'contencion';
    this.status = 'waiting';
    this.serverTick = 0;
    this.seed = options.seed == null ? 1 : Number(options.seed);
    this.players = new Map();
    this.connections = new Map();
    this.lastSnapshotTick = -1;
    this.nextEventId = 1;
    this.createdAt = Date.now();
    this.elapsed = 0;
    this.rngState = (this.seed >>> 0) || 1;
    this.boss = { id: 'n1-vigia', hp: 1000, maxHp: 1000, phase: 1, x: WORLD_W / 2, y: 132 };
    this.enemyBullets = [];
    this.hazards = [];
    this.items = [];
  }

  random() {
    this.rngState = (1664525 * this.rngState + 1013904223) >>> 0;
    return this.rngState / 0x100000000;
  }

  addPlayer(spec, connection) {
    if (this.players.size >= MAX_PLAYERS) throw new Error('ROOM_FULL');
    const playerId = id('p');
    const resumeToken = id('rt');
    const slot = this.players.size;
    const player = {
      id: playerId,
      displayName: String(spec.displayName || ('P' + (slot + 1))).slice(0, 20),
      ship: String(spec.ship || 'vega'),
      ready: false,
      x: 320 + slot * 160,
      y: 600,
      vx: 0,
      vy: 0,
      shield: 1,
      lives: 3,
      alive: true,
      input: { moveX: 0, moveY: 0, fire: false, focus: false, dash: false },
      lastSequence: -1,
      lastClientTick: 0,
      resumeToken,
      disconnectedAt: 0,
    };
    this.players.set(playerId, player);
    if (connection) this.connections.set(playerId, connection);
    return player;
  }

  removeConnection(playerId) {
    if (this.connections.has(playerId)) this.connections.delete(playerId);
    const player = this.players.get(playerId);
    if (player && !player.disconnectedAt) player.disconnectedAt = Date.now();
  }

  resume(playerId, token, lastServerTick = 0) {
    const player = this.players.get(playerId);
    if (!player || player.resumeToken !== token || !player.disconnectedAt || Date.now() - player.disconnectedAt > RESUME_MS) return null;
    player.disconnectedAt = 0;
    player.lastClientTick = Math.max(player.lastClientTick, Number(lastServerTick) || 0);
    return player;
  }

  setReady(playerId, ready) {
    const player = this.players.get(playerId);
    if (!player) throw new Error('PLAYER_NOT_FOUND');
    player.ready = !!ready;
    if (this.players.size >= 2 && [...this.players.values()].every((p) => p.ready)) this.status = 'playing';
    return this.status;
  }

  applyInput(playerId, payload, clientTick) {
    const player = this.players.get(playerId);
    if (!player) throw new Error('PLAYER_NOT_FOUND');
    if (!payload || !Number.isInteger(payload.sequence) || payload.sequence <= player.lastSequence) throw new Error('INPUT_SEQUENCE_REPLAY');
    // clientTick es telemetria de reloj, no el guardia de orden: con input a
    // 30 Hz, snapshots a 20 Hz y jitter de red puede llegar atrasado. La
    // secuencia monotona es la validacion autoritativa contra replay.
    if (!Number.isInteger(clientTick) || clientTick < 0) throw new Error('BAD_MESSAGE');
    const moveX = Number(payload.moveX);
    const moveY = Number(payload.moveY);
    if (!Number.isFinite(moveX) || !Number.isFinite(moveY) || Math.abs(moveX) > 1 || Math.abs(moveY) > 1) throw new Error('BAD_MESSAGE');
    for (const key of ['fire', 'focus', 'dash']) if (typeof payload[key] !== 'boolean') throw new Error('BAD_MESSAGE');
    player.lastSequence = payload.sequence;
    player.lastClientTick = clientTick;
    player.input = { moveX, moveY, fire: payload.fire, focus: payload.focus, dash: payload.dash };
    return true;
  }

  tick() {
    this.serverTick += 1;
    if (this.status !== 'playing') return null;
    this.elapsed += 1 / TICK_RATE;
    for (const player of this.players.values()) {
      if (!player.alive || player.disconnectedAt) continue;
      player.vx = player.input.moveX * 260;
      player.vy = player.input.moveY * 260;
      player.x = Math.max(22, Math.min(WORLD_W - 22, player.x + player.vx / TICK_RATE));
      player.y = Math.max(68, Math.min(WORLD_H - 26, player.y + player.vy / TICK_RATE));
      if (player.input.fire && this.serverTick % 6 === 0) this.boss.hp = Math.max(0, this.boss.hp - 2);
    }
    this.boss.phase = this.boss.hp <= this.boss.maxHp * .35 ? 3 : this.boss.hp <= this.boss.maxHp * .68 ? 2 : 1;
    this.boss.x = WORLD_W / 2 + Math.sin(this.elapsed * .72) * 190;
    this.boss.y = 132 + Math.sin(this.elapsed * .45) * 16;
    if (this.serverTick % 30 === 0) this.spawnBullet();
    if (this.serverTick % 180 === 0) this.spawnHazard();
    if (this.serverTick % 300 === 0) this.spawnItem();
    for (const bullet of this.enemyBullets) {
      bullet.x += bullet.vx / TICK_RATE;
      bullet.y += bullet.vy / TICK_RATE;
      bullet.ttl -= 1 / TICK_RATE;
    }
    this.enemyBullets = this.enemyBullets.filter((bullet) => bullet.ttl > 0 && bullet.y < WORLD_H + 40 && bullet.x > -40 && bullet.x < WORLD_W + 40);
    for (const hazard of this.hazards) hazard.ttl -= 1 / TICK_RATE;
    this.hazards = this.hazards.filter((hazard) => hazard.ttl > 0);
    for (const item of this.items) { item.y += item.vy / TICK_RATE; item.ttl -= 1 / TICK_RATE; }
    this.items = this.items.filter((item) => item.ttl > 0 && item.y < WORLD_H + 30);
    if (this.serverTick % SNAPSHOT_EVERY === 0) return this.snapshot();
    return null;
  }

  livingPlayers() {
    return [...this.players.values()].filter((player) => player.alive && !player.disconnectedAt);
  }

  spawnBullet() {
    const targets = this.livingPlayers();
    if (!targets.length) return;
    const target = targets[this.serverTick / 30 % targets.length | 0];
    const dx = target.x - this.boss.x;
    const dy = target.y - this.boss.y;
    const length = Math.hypot(dx, dy) || 1;
    this.enemyBullets.push({ id: 'b-' + this.serverTick, x: this.boss.x, y: this.boss.y + 22, vx: dx / length * 190, vy: dy / length * 190, r: 5, tone: 1, ttl: 5 });
  }

  spawnHazard() {
    this.hazards.push({ id: 'h-' + this.serverTick, kind: 'lane', lane: Math.floor(this.random() * 3), state: 'warning', ttl: 2.5 });
  }

  spawnItem() {
    this.items.push({ id: 'i-' + this.serverTick, kind: 'repair', x: 120 + this.random() * (WORLD_W - 240), y: 160, vy: 34, ttl: 8 });
  }

  snapshot() {
    this.lastSnapshotTick = this.serverTick;
    return envelope('snapshot', this.code, 'broadcast', this.serverTick, {
      serverTick: this.serverTick,
      seed: this.seed,
      node: 1,
      phase: 1,
      threat: 0,
      sealBroken: false,
      players: [...this.players.values()].map((p) => ({ id: p.id, x: p.x, y: p.y, vx: p.vx, vy: p.vy, shield: p.shield, lives: p.lives, alive: p.alive, ship: p.ship, buffs: [] })),
      boss: Object.assign({}, this.boss, { weakPoint: this.boss.phase >= 2 ? 'open' : 'closed' }),
      enemies: [], enemyBullets: this.enemyBullets.map((bullet) => Object.assign({}, bullet)),
      hazards: this.hazards.map((hazard) => Object.assign({}, hazard)),
      items: this.items.map((item) => Object.assign({}, item)),
      powerups: this.items.map((item) => Object.assign({}, item)),
      scoreShared: 0, rescueUsed: false, runStatus: this.status,
    });
  }
}

function createRoom(options = {}) {
  const code = (options.code || makeCode()).toUpperCase();
  return new Room(code, options);
}

function errorMessage(room, playerId, code, relatedMessageId, retryable = false) {
  return envelope('error', room, playerId || 'pending', 0, { code, message: code, retryable, relatedMessageId });
}

module.exports = { VERSION, MAX_PLAYERS, TICK_RATE, SNAPSHOT_EVERY, RESUME_MS, Room, createRoom, makeCode, envelope, errorMessage };
