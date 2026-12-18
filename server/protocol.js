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
const NODE_DEFS = [
  { id: 1, name: 'VIGIA', hp: 960, phases: 2, guardian: null },
  { id: 2, name: 'COLMENA', hp: 1300, phases: 2, guardian: 'ALVEOLO' },
  { id: 3, name: 'TALADRO', hp: 1900, phases: 2, guardian: null },
  { id: 4, name: 'ESPIRAL', hp: 2240, phases: 2, guardian: 'PRESAGIO' },
  { id: 5, name: 'CARRONERO', hp: 2580, phases: 2, guardian: null },
  { id: 6, name: 'GEMINIS', hp: 3000, phases: 2, guardian: 'ARCHIVO' },
  { id: 7, name: 'FORJA', hp: 3450, phases: 2, guardian: null },
  { id: 8, name: 'CANCERBERO', hp: 3800, phases: 2, guardian: 'PRESAGIO' },
  { id: 9, name: 'ORACULO', hp: 4260, phases: 2, guardian: null },
  { id: 10, name: 'KRAKEN - LEVIATAN', hp: 5660, phases: 3, guardian: 'ARCHIVO' },
];
const ROUTE_GATES = {
  2: { title: 'Bifurcacion de cultivo', safe: 'maintenance', risk: 'incubator' },
  5: { title: 'Cruce del anillo magnetico', safe: 'cold-drain', risk: 'magnetic-field' },
  8: { title: 'Sifon de observacion', safe: 'decompression', risk: 'optic-tunnel' },
};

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
    this.campaign = {
      node: 1,
      phase: 'waves',
      wave: 0,
      wavesTotal: 3,
      guardian: null,
      route: null,
      routeTimer: 0,
      sealBroken: false,
      rescueUsed: false,
      rescueTimer: 0,
      finished: false,
    };
    this.boss = null;
    this.scoreShared = 0;
    this.threat = 0;
    this.enemies = [];
    this.enemyBullets = [];
    this.hazards = [];
    this.items = [];
    this.beginNode(1);
  }

  nodeDef() {
    return NODE_DEFS[this.campaign.node - 1] || NODE_DEFS[NODE_DEFS.length - 1];
  }

  beginNode(node) {
    const def = NODE_DEFS[node - 1];
    if (!def) {
      this.campaign.phase = 'complete';
      this.campaign.finished = true;
      this.status = 'complete';
      return;
    }
    this.campaign.node = node;
    this.campaign.phase = 'waves';
    this.campaign.wave = 0;
    this.campaign.wavesTotal = 3;
    this.campaign.guardian = null;
    this.campaign.route = null;
    this.campaign.routeTimer = 0;
    this.boss = null;
    this.enemies = [];
    this.enemyBullets = [];
    this.hazards = [];
    this.items = [];
    this.spawnWave();
  }

  spawnWave() {
    this.campaign.wave += 1;
    const count = 3 + Math.min(4, this.campaign.node - 1) + this.campaign.wave;
    this.enemies = [];
    for (let i = 0; i < count; i++) {
      const lane = i % 3;
      const kind = this.campaign.node >= 7 && i % 3 === 0 ? 'tank' : (i % 2 ? 'shooter' : 'grunt');
      const hp = kind === 'tank' ? 55 + this.campaign.node * 6 : kind === 'shooter' ? 30 + this.campaign.node * 4 : 24 + this.campaign.node * 3;
      this.enemies.push({
        id: 'e-' + this.campaign.node + '-' + this.campaign.wave + '-' + i,
        kind,
        x: 150 + lane * 330 + ((i * 37) % 70) - 35,
        y: 130 + Math.floor(i / 3) * 54,
        vx: (lane - 1) * 18,
        vy: 22 + this.campaign.node * 1.5,
        r: kind === 'tank' ? 22 : 16,
        hp,
        maxHp: hp,
        score: 80 + this.campaign.node * 12,
      });
    }
  }

  beginGuardian() {
    const def = this.nodeDef();
    if (!def.guardian) return this.beginBoss();
    const hp = 180 + this.campaign.node * 45;
    this.campaign.phase = 'guardian';
    this.campaign.guardian = { id: 'guardian-' + this.campaign.node, name: def.guardian, hp, maxHp: hp, x: WORLD_W / 2, y: 180, phase: 1 };
    this.enemies = [];
  }

  beginBoss() {
    const def = this.nodeDef();
    this.campaign.phase = 'boss';
    this.campaign.guardian = null;
    this.boss = { id: 'n' + def.id + '-' + def.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'), name: def.name, hp: def.hp, maxHp: def.hp, phase: 1, phases: def.phases, x: WORLD_W / 2, y: 132 };
    this.enemyBullets = [];
    this.hazards = [];
  }

  chooseRoute(key) {
    const gate = ROUTE_GATES[this.campaign.node];
    if (this.campaign.phase !== 'route' || !gate) return false;
    if (key !== 'safe' && key !== 'risk') throw new Error('BAD_ROUTE');
    this.campaign.route = key === 'safe' ? gate.safe : gate.risk;
    this.campaign.phase = 'intermission';
    this.campaign.routeTimer = 1.2;
    return true;
  }

  breakSeal() {
    this.campaign.sealBroken = true;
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
      invulnerable: 0,
      hitCooldown: 0,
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

  pruneDisconnected(now = Date.now()) {
    let removed = 0;
    for (const [playerId, player] of this.players) {
      if (!player.disconnectedAt || now - player.disconnectedAt < RESUME_MS) continue;
      this.connections.delete(playerId);
      this.players.delete(playerId);
      removed += 1;
    }
    return removed;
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
    this.updatePlayers();
    this.updateProjectiles();
    this.updateItems();
    this.updateCampaign();
    if (this.serverTick % SNAPSHOT_EVERY === 0) return this.snapshot();
    return null;
  }

  updatePlayers() {
    for (const player of this.players.values()) {
      player.hitCooldown = Math.max(0, player.hitCooldown - 1 / TICK_RATE);
      player.invulnerable = Math.max(0, player.invulnerable - 1 / TICK_RATE);
      if (!player.alive || player.disconnectedAt) continue;
      player.vx = player.input.moveX * 260;
      player.vy = player.input.moveY * 260;
      player.x = Math.max(22, Math.min(WORLD_W - 22, player.x + player.vx / TICK_RATE));
      player.y = Math.max(68, Math.min(WORLD_H - 26, player.y + player.vy / TICK_RATE));
    }
  }

  updateCampaign() {
    if (this.campaign.phase === 'rescue') {
      this.campaign.rescueTimer -= 1 / TICK_RATE;
      if (this.campaign.rescueTimer <= 0) {
        for (const player of this.players.values()) {
          player.alive = true;
          player.lives = Math.max(1, player.lives);
          player.shield = 1;
          player.invulnerable = 2;
        }
        this.campaign.phase = this.boss ? 'boss' : 'waves';
      }
      return;
    }
    if (this.campaign.phase === 'waves') {
      this.updateWaveEnemies();
      if (!this.enemies.length) {
        if (this.campaign.wave < this.campaign.wavesTotal) this.spawnWave();
        else this.beginGuardian();
      }
      return;
    }
    if (this.campaign.phase === 'guardian') {
      this.updateGuardian();
      return;
    }
    if (this.campaign.phase === 'boss') {
      this.updateBoss();
      return;
    }
    if (this.campaign.phase === 'route') {
      this.campaign.routeTimer -= 1 / TICK_RATE;
      if (this.campaign.routeTimer <= 0) this.chooseRoute('safe');
      return;
    }
    if (this.campaign.phase === 'intermission') {
      this.campaign.routeTimer -= 1 / TICK_RATE;
      if (this.campaign.routeTimer <= 0) this.beginNode(this.campaign.node + 1);
    }
  }

  updateWaveEnemies() {
    for (const enemy of this.enemies) {
      enemy.y += enemy.vy / TICK_RATE;
      enemy.x += enemy.vx / TICK_RATE;
      if (enemy.x < 40 || enemy.x > WORLD_W - 40) enemy.vx *= -1;
      if (enemy.kind === 'shooter' && this.serverTick % 90 === 0) this.spawnEnemyBullet(enemy);
    }
    this.applyPlayerFire(this.enemies);
    this.enemies = this.enemies.filter((enemy) => enemy.hp > 0);
  }

  updateGuardian() {
    const guardian = this.campaign.guardian;
    if (!guardian) return this.beginBoss();
    guardian.x = WORLD_W / 2 + Math.sin(this.elapsed * .8) * 210;
    guardian.phase = guardian.hp <= guardian.maxHp * .4 ? 2 : 1;
    if (this.serverTick % (guardian.phase === 2 ? 36 : 48) === 0) this.spawnBulletFrom(guardian, guardian.phase === 2 ? 2 : 1);
    this.applyPlayerFire([guardian]);
    if (guardian.hp <= 0) {
      this.scoreShared += 700 + this.campaign.node * 90;
      this.threat += 10;
      this.beginBoss();
    }
  }

  updateBoss() {
    if (!this.boss) return this.beginBoss();
    const boss = this.boss;
    boss.phase = boss.phases >= 3 && boss.hp <= boss.maxHp * .34 ? 3 : boss.hp <= boss.maxHp * .62 ? 2 : 1;
    boss.x = WORLD_W / 2 + Math.sin(this.elapsed * (.55 + this.campaign.node * .03)) * (150 + this.campaign.node * 8);
    boss.y = 132 + Math.sin(this.elapsed * .45) * 18;
    const cadence = Math.max(24, 78 - this.campaign.node * 3 - boss.phase * 8);
    if (this.serverTick % cadence === 0) this.spawnBulletFrom(boss, boss.phase === 3 ? 3 : boss.phase === 2 ? 2 : 1);
    if (this.serverTick % Math.max(120, 240 - this.campaign.node * 8) === 0) this.spawnHazard();
    if (this.serverTick % 300 === 0) this.spawnItem();
    this.applyPlayerFire([boss]);
    if (boss.hp <= 0) {
      this.scoreShared += 3000 + this.campaign.node * 450;
      this.threat += 25;
      const gate = ROUTE_GATES[this.campaign.node];
      if (gate) {
        this.campaign.phase = 'route';
        this.campaign.routeTimer = 8;
        this.campaign.route = { title: gate.title, safe: gate.safe, risk: gate.risk, pending: true };
      } else if (this.campaign.node >= NODE_DEFS.length) {
        this.campaign.phase = 'complete';
        this.campaign.finished = true;
        this.status = 'complete';
      } else {
        this.beginNode(this.campaign.node + 1);
      }
    }
  }

  applyPlayerFire(targets) {
    if (this.serverTick % 6 !== 0) return;
    for (const player of this.livingPlayers()) {
      if (!player.input.fire) continue;
      const target = targets.filter((entry) => entry && entry.hp > 0).sort((a, b) => this.distance2(player.x, player.y, a.x, a.y) - this.distance2(player.x, player.y, b.x, b.y))[0];
      if (!target) continue;
      const damage = player.input.focus ? 18 : 12;
      target.hp = Math.max(0, target.hp - damage);
      if (target.hp === 0 && target.score) this.scoreShared += target.score;
    }
  }

  distance2(x1, y1, x2, y2) {
    return (x1 - x2) ** 2 + (y1 - y2) ** 2;
  }

  updateProjectiles() {
    for (const bullet of this.enemyBullets) {
      bullet.x += bullet.vx / TICK_RATE;
      bullet.y += bullet.vy / TICK_RATE;
      bullet.ttl -= 1 / TICK_RATE;
      for (const player of this.livingPlayers()) {
        if (player.invulnerable > 0 || player.hitCooldown > 0) continue;
        if (this.distance2(bullet.x, bullet.y, player.x, player.y) <= (bullet.r + 14) ** 2) {
          this.damagePlayer(player, 'proyectil');
          bullet.ttl = 0;
          break;
        }
      }
    }
    this.enemyBullets = this.enemyBullets.filter((bullet) => bullet.ttl > 0 && bullet.y < WORLD_H + 40 && bullet.x > -40 && bullet.x < WORLD_W + 40);
    for (const hazard of this.hazards) {
      hazard.ttl -= 1 / TICK_RATE;
      hazard.warning = Math.max(0, hazard.warning - 1 / TICK_RATE);
      if (hazard.warning <= 0) hazard.state = 'active';
      if (hazard.state !== 'active') continue;
      for (const player of this.livingPlayers()) {
        const lane = Math.max(0, Math.min(2, hazard.lane));
        const laneW = WORLD_W / 3;
        if (player.x >= lane * laneW && player.x < (lane + 1) * laneW && player.hitCooldown <= 0) this.damagePlayer(player, 'hazard');
      }
    }
    this.hazards = this.hazards.filter((hazard) => hazard.ttl > 0);
    if (!this.livingPlayers().length) this.beginRescueOrDefeat();
  }

  damagePlayer(player, cause) {
    if (player.invulnerable > 0 || player.hitCooldown > 0 || !player.alive) return;
    this.breakSeal();
    player.hitCooldown = .45;
    player.invulnerable = .7;
    if (player.shield > 0) player.shield -= 1;
    else player.lives -= 1;
    if (player.lives <= 0) player.alive = false;
    player.lastHit = cause;
  }

  beginRescueOrDefeat() {
    if (this.campaign.phase === 'rescue' || this.status !== 'playing') return;
    if (!this.campaign.rescueUsed) {
      this.campaign.rescueUsed = true;
      this.campaign.phase = 'rescue';
      this.campaign.rescueTimer = 2.5;
      return;
    }
    this.status = 'defeat';
  }

  livingPlayers() {
    return [...this.players.values()].filter((player) => player.alive && !player.disconnectedAt);
  }

  spawnBulletFrom(source, count = 1) {
    const targets = this.livingPlayers();
    if (!targets.length) return;
    const target = targets[Math.floor(this.serverTick / 30) % targets.length];
    const base = Math.atan2(target.y - source.y, target.x - source.x);
    for (let i = 0; i < count; i++) {
      const angle = base + (i - (count - 1) / 2) * .12;
      const speed = 190 + this.campaign.node * 5;
      this.enemyBullets.push({ id: 'b-' + this.serverTick + '-' + i, x: source.x, y: source.y + 22, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, r: 5, tone: source.id && source.id.indexOf('guardian') === 0 ? 2 : 1, ttl: 5.5 });
    }
  }

  spawnEnemyBullet(source) {
    this.spawnBulletFrom(source, 1);
  }

  spawnHazard() {
    this.hazards.push({ id: 'h-' + this.serverTick, kind: 'lane', lane: Math.floor(this.random() * 3), state: 'warning', warning: .9, ttl: 2.5 });
  }

  spawnItem() {
    this.items.push({ id: 'i-' + this.serverTick, kind: 'repair', x: 120 + this.random() * (WORLD_W - 240), y: 160, vy: 34, ttl: 8 });
  }

  updateItems() {
    for (const item of this.items) {
      item.y += item.vy / TICK_RATE;
      item.ttl -= 1 / TICK_RATE;
      for (const player of this.livingPlayers()) {
        if (this.distance2(item.x, item.y, player.x, player.y) > 22 * 22) continue;
        player.shield = Math.min(1, player.shield + 1);
        this.scoreShared += 120;
        item.ttl = 0;
        break;
      }
    }
    this.items = this.items.filter((item) => item.ttl > 0 && item.y < WORLD_H + 30);
  }

  snapshot() {
    this.lastSnapshotTick = this.serverTick;
    const campaign = this.campaign;
    const boss = this.boss ? Object.assign({}, this.boss, { weakPoint: this.boss.phase >= 2 ? 'open' : 'closed' }) : null;
    const guardian = campaign.guardian ? Object.assign({}, campaign.guardian) : null;
    return envelope('snapshot', this.code, 'broadcast', this.serverTick, {
      serverTick: this.serverTick,
      seed: this.seed,
      node: campaign.node,
      nodeName: this.nodeDef().name,
      phase: campaign.phase,
      wave: campaign.wave,
      wavesTotal: campaign.wavesTotal,
      threat: this.threat,
      sealBroken: campaign.sealBroken,
      rescueUsed: campaign.rescueUsed,
      rescueTimer: campaign.rescueTimer,
      route: campaign.route,
      players: [...this.players.values()].map((p) => ({ id: p.id, displayName: p.displayName, x: p.x, y: p.y, vx: p.vx, vy: p.vy, shield: p.shield, lives: p.lives, alive: p.alive, disconnected: !!p.disconnectedAt, ship: p.ship, buffs: [] })),
      boss,
      guardian,
      enemies: this.enemies.filter((enemy) => enemy.hp > 0).map((enemy) => Object.assign({}, enemy)),
      enemyBullets: this.enemyBullets.map((bullet) => Object.assign({}, bullet)),
      hazards: this.hazards.map((hazard) => Object.assign({}, hazard)),
      items: this.items.map((item) => Object.assign({}, item)),
      powerups: this.items.map((item) => Object.assign({}, item)),
      scoreShared: this.scoreShared, runStatus: this.status,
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
