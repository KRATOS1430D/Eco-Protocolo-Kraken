/* ============================================================
   Navegitas - Protocolo Kraken
   Nucleo: utilidades, guardado/meta-progresion, audio, estado.
   ============================================================ */
(function (NK) {
  'use strict';

  /* ---------------- utilidades ---------------- */
  NK.utils = {
    rand(a, b) { return a + Math.random() * (b - a); },
    clamp(v, a, b) { return v < a ? a : v > b ? b : v; },
    lerp(a, b, t) { return a + (b - a) * t; },
    dist2(x1, y1, x2, y2) {
      const dx = x1 - x2;
      const dy = y1 - y2;
      return dx * dx + dy * dy;
    },
    pick(entries) {
      let total = 0;
      for (const entry of entries) total += entry[1];
      let roll = Math.random() * total;
      for (const entry of entries) {
        roll -= entry[1];
        if (roll <= 0) return entry[0];
      }
      return entries[entries.length - 1][0];
    },
    formatScore(n) {
      return String(Math.max(0, Math.floor(n))).padStart(6, '0');
    },
    formatNumber(n) {
      return Math.max(0, Math.floor(n)).toLocaleString('es-CO');
    },
    pad2(n) {
      return String(n).padStart(2, '0');
    },
    chance(p) {
      return Math.random() < p;
    },
    now() {
      return (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
    },
  };

  /* ---------------- guardado / meta ---------------- */
  const SAVE_KEY = 'navecitas.protocolo_kraken.save.v1';
  const LEGACY_VOLUME = 'navecitas.volume.v1';
  const LEGACY_DIFF = 'navecitas.difficulty.v1';
  const LEGACY_RECORDS = 'navecitas.records.v2';
  const LEGACY_OLD_RECORD = 'navecitas.record.v1';
  const LEGACY_SHIP = 'navecitas.ship.v1';

  function defaultSave() {
    const records = {};
    for (const key of NK.DIFF_ORDER) {
      records[key] = { bestScore: 0, bestNode: 0, bestCycle: 1 };
    }
    return {
      version: 8,
      scrap: 0,
      ships: ['vega'],
      blueprints: [],
      modules: [],
      bosses: [],
      codex: [],
      minibosses: [],
      echoes: [],
      milestones: [],
      leviathanMemories: [],
      endings: [],
      echoTrace: null,
      deaths: {},
      witnesses: {},
      witnessLog: [],
      loreLogs: [],
      upgrades: { cadence: 0, navigation: 0, salvage: 0 },
      kits: { volley: 0, prism: 0 },
      paints: ['standard'],
      records,
      settings: {
        volume: 0.7,
        ship: 'vega',
        difficulty: 'contencion',
        tutorialSeen: false,
        kit: 'none',
        paint: 'standard',
      },
      stats: {
        runs: 0,
        victories: 0,
        bossesKilled: 0,
        scrapEarned: 0,
        scoreArchive: 0,
      },
    };
  }

  NK.save = {
    key: SAVE_KEY,
    data: defaultSave(),

    load() {
      let loaded = null;
      try {
        const raw = localStorage.getItem(SAVE_KEY);
        if (raw) loaded = JSON.parse(raw);
      } catch (e) { loaded = null; }

      const base = defaultSave();
      if (loaded && typeof loaded === 'object') {
        this.data = {
          ...base,
          ...loaded,
          ships: Array.isArray(loaded.ships) ? [...new Set(loaded.ships)] : base.ships,
          blueprints: Array.isArray(loaded.blueprints) ? [...new Set(loaded.blueprints)] : [],
          modules: Array.isArray(loaded.modules) ? [...new Set(loaded.modules)] : [],
          bosses: Array.isArray(loaded.bosses) ? [...new Set(loaded.bosses)] : [],
          codex: Array.isArray(loaded.codex) ? [...new Set(loaded.codex)] : [],
          minibosses: Array.isArray(loaded.minibosses) ? [...new Set(loaded.minibosses)] : [],
          echoes: Array.isArray(loaded.echoes) ? [...new Set(loaded.echoes)] : [],
          milestones: Array.isArray(loaded.milestones) ? [...new Set(loaded.milestones)] : [],
          leviathanMemories: Array.isArray(loaded.leviathanMemories) ? [...new Set(loaded.leviathanMemories)] : [],
          endings: Array.isArray(loaded.endings) ? [...new Set(loaded.endings)] : [],
          echoTrace: loaded.echoTrace && Array.isArray(loaded.echoTrace.frames) ? loaded.echoTrace : null,
          deaths: loaded.deaths && typeof loaded.deaths === 'object' ? { ...loaded.deaths } : {},
          witnesses: loaded.witnesses && typeof loaded.witnesses === 'object' ? { ...loaded.witnesses } : {},
          witnessLog: Array.isArray(loaded.witnessLog) ? loaded.witnessLog.slice(-12) : [],
          loreLogs: Array.isArray(loaded.loreLogs) ? [...new Set(loaded.loreLogs)] : [],
          upgrades: { ...base.upgrades, ...(loaded.upgrades || {}) },
          kits: { ...base.kits, ...(loaded.kits || {}) },
          paints: Array.isArray(loaded.paints) ? [...new Set(['standard', ...loaded.paints])] : ['standard'],
          records: { ...base.records },
          settings: { ...base.settings, ...(loaded.settings || {}) },
          stats: { ...base.stats, ...(loaded.stats || {}) },
        };
        for (const key of NK.DIFF_ORDER) {
          const rec = loaded.records && loaded.records[key];
          if (rec && typeof rec === 'object') {
            this.data.records[key] = {
              bestScore: Math.max(0, Number(rec.bestScore) || 0),
              bestNode: Math.max(0, Number(rec.bestNode) || 0),
              bestCycle: Math.max(1, Number(rec.bestCycle) || 1),
            };
          }
        }
        // Fusion de dificultades: FACIL y NORMAL pasan a CONTENCION, DIFICIL a CERCO.
        // El record migrado conserva la mejor marca de los modos fusionados.
        const oldRecords = (loaded.records && typeof loaded.records === 'object') ? loaded.records : {};
        const mergeRecord = (target, sources) => {
          for (const source of sources) {
            const rec = oldRecords[source];
            if (!rec || typeof rec !== 'object') continue;
            const current = this.data.records[target];
            if (Math.max(0, Number(rec.bestScore) || 0) > current.bestScore) {
              current.bestScore = Math.max(0, Number(rec.bestScore) || 0);
              current.bestNode = Math.max(0, Number(rec.bestNode) || 0);
              current.bestCycle = Math.max(1, Number(rec.bestCycle) || 1);
            }
          }
        };
        if (oldRecords.facil || oldRecords.normal) {
          mergeRecord('contencion', ['facil', 'normal']);
        }
        if (oldRecords.dificil) mergeRecord('cerco', ['dificil']);
        if (oldRecords.cero) mergeRecord('cero', ['cero']);
        const oldDifficulty = loaded.settings && loaded.settings.difficulty;
        if (oldDifficulty && NK.DIFF_MIGRATION[oldDifficulty]) {
          this.data.settings.difficulty = NK.DIFF_MIGRATION[oldDifficulty];
        }
      } else {
        this.migrateLegacy();
      }

      this.data.stats.scoreArchive = Object.values(this.data.records).reduce((total, record) => total + Math.max(0, Math.floor(record.bestScore || 0)), 0);
      for (const key of Object.keys(NK.SCRAP_PAINTS)) {
        const paint = NK.SCRAP_PAINTS[key];
        if (paint.scoreGate && this.data.stats.scoreArchive >= paint.scoreGate && (!paint.requiresBoss || this.data.bosses.includes(paint.requiresBoss)) && !this.data.paints.includes(key)) this.data.paints.push(key);
      }
      if (!this.data.ships.includes('vega')) this.data.ships.push('vega');
      this.data.minibosses = this.data.minibosses.filter((key) => NK.MINIBOSSES.some((entry) => entry.key === key));
      this.data.echoes = this.data.echoes.filter((key) => NK.ECHO_RECORDS.some((entry) => entry.key === key));
      this.data.milestones = this.data.milestones.filter((key) => NK.MILESTONES.some((entry) => entry.key === key));
      this.data.leviathanMemories = this.data.leviathanMemories.filter((key) => NK.LEVIATHAN_MEMORIES.some((entry) => entry.key === key));
      this.data.endings = this.data.endings.filter((key) => NK.ENDINGS[key]);
      if (this.data.echoTrace) {
        this.data.echoTrace.frames = this.data.echoTrace.frames.filter((frame) => Array.isArray(frame) && frame.length >= 4 && frame.every(Number.isFinite)).slice(-240);
        if (this.data.echoTrace.frames.length < 4) this.data.echoTrace = null;
      }
      this.data.version = 8;
      for (const key of Object.keys(base.upgrades)) this.data.upgrades[key] = NK.utils.clamp(Math.floor(Number(this.data.upgrades[key]) || 0), 0, NK.SCRAP_UPGRADES[key].costs.length);
      for (const key of Object.keys(base.kits)) this.data.kits[key] = Math.max(0, Math.floor(Number(this.data.kits[key]) || 0));
      this.data.loreLogs = this.data.loreLogs.filter((key) => NK.ECO_LOGS.some((log) => log.key === key));
      this.data.paints = this.data.paints.filter((key) => NK.SCRAP_PAINTS[key]);
      if (!this.data.paints.includes('standard')) this.data.paints.push('standard');
      if (!NK.SHIPS[this.data.settings.ship]) this.data.settings.ship = 'vega';
      if (!this.data.ships.includes(this.data.settings.ship)) this.data.settings.ship = 'vega';
      if (!NK.DIFFICULTIES[this.data.settings.difficulty]) this.data.settings.difficulty = 'contencion';
      if (!NK.SCRAP_PAINTS[this.data.settings.paint] || !this.data.paints.includes(this.data.settings.paint)) this.data.settings.paint = 'standard';
      if (this.data.settings.kit !== 'none' && !NK.SCRAP_KITS[this.data.settings.kit]) this.data.settings.kit = 'none';
      this.data.settings.volume = NK.utils.clamp(Number(this.data.settings.volume) || 0, 0, 1);
      this.persist();
      return this.data;
    },

    migrateLegacy() {
      try {
        const oldVolume = parseFloat(localStorage.getItem(LEGACY_VOLUME));
        if (Number.isFinite(oldVolume)) this.data.settings.volume = NK.utils.clamp(oldVolume, 0, 1);
        const oldDiff = localStorage.getItem(LEGACY_DIFF);
        if (oldDiff && NK.DIFFICULTIES[oldDiff]) this.data.settings.difficulty = oldDiff;
        else if (oldDiff && NK.DIFF_MIGRATION[oldDiff]) this.data.settings.difficulty = NK.DIFF_MIGRATION[oldDiff];
        const oldShip = localStorage.getItem(LEGACY_SHIP);
        if (oldShip && NK.SHIPS[oldShip]) {
          this.data.settings.ship = oldShip;
          if (!this.data.ships.includes(oldShip)) this.data.ships.push(oldShip);
        }
        const rawOldRecords = localStorage.getItem(LEGACY_RECORDS);
        if (rawOldRecords) {
          const old = JSON.parse(rawOldRecords);
          for (const key of ['facil', 'normal', 'dificil']) {
            const entry = old[key];
            const score = entry && typeof entry === 'object' ? entry.bestScore : entry;
            const target = NK.DIFF_MIGRATION[key] || key;
            if (!this.data.records[target]) continue;
            this.data.records[target].bestScore = Math.max(this.data.records[target].bestScore, Math.max(0, Number(score) || 0));
          }
        }
        const oldSingleRecord = Number(localStorage.getItem(LEGACY_OLD_RECORD)) || 0;
        if (oldSingleRecord > this.data.records.contencion.bestScore) {
          this.data.records.contencion.bestScore = oldSingleRecord;
        }
      } catch (e) { /* sin almacenamiento o datos corruptos */ }
    },

    persist() {
      try { localStorage.setItem(SAVE_KEY, JSON.stringify(this.data)); } catch (e) { /* ignorar */ }
    },

    record(diffKey) {
      if (!this.data.records[diffKey]) {
        this.data.records[diffKey] = { bestScore: 0, bestNode: 0, bestCycle: 1 };
      }
      return this.data.records[diffKey];
    },

    /* KRAKEN RELEE: la camara conserva como moriste en cada Nodo. */
    registerDeath(nodeKey, data) {
      if (!nodeKey || !data) return;
      const previous = this.data.deaths[nodeKey] || { count: 0 };
      this.data.deaths[nodeKey] = {
        attack: String(data.attack || 'contacto'),
        x: Math.round(Number(data.x) || 0),
        y: Math.round(Number(data.y) || 0),
        cycle: Math.max(1, Math.floor(Number(data.cycle) || 1)),
        count: (Number(previous.count) || 0) + 1,
      };
      this.persist();
    },

    deathRecord(nodeKey) {
      const record = this.data.deaths[nodeKey];
      return record && typeof record === 'object' ? record : null;
    },

    /* Muestra testigo: el registro forense de un Nodo, abierto al vencerlo en Cero. */
    registerWitness(nodeKey, data) {
      if (!nodeKey || !data) return;
      this.data.witnesses[nodeKey] = {
        attack: String(data.attack || 'contacto'),
        x: Math.round(Number(data.x) || 0),
        y: Math.round(Number(data.y) || 0),
        cycle: Math.max(1, Math.floor(Number(data.cycle) || 1)),
        kills: (Number(this.data.witnesses[nodeKey] && this.data.witnesses[nodeKey].kills) || 0) + 1,
      };
      this.persist();
    },

    witnessRecord(nodeKey) {
      const record = this.data.witnesses[nodeKey];
      return record && typeof record === 'object' ? record : null;
    },

    /* Registro forense: la ultima sesion de ECO sobre como cayo el piloto. */
    registerWitnessLog(entry) {
      if (!entry) return;
      const log = Array.isArray(this.data.witnessLog) ? this.data.witnessLog : [];
      log.push({
        cause: String(entry.cause || 'contacto'),
        node: Math.max(0, Math.floor(Number(entry.node) || 0)),
        cycle: Math.max(1, Math.floor(Number(entry.cycle) || 1)),
        habit: Number(entry.habit) || 0,
        frames: Array.isArray(entry.frames) ? entry.frames.slice(-60) : [],
      });
      this.data.witnessLog = log.slice(-12);
      this.persist();
    },

    addScrap(amount) {
      const value = Math.max(0, Math.floor(amount));
      if (!value) return 0;
      this.data.scrap += value;
      this.data.stats.scrapEarned += value;
      this.persist();
      return value;
    },

    spendScrap(amount) {
      const cost = Math.max(0, Math.floor(amount));
      if (!cost || this.data.scrap < cost) return false;
      this.data.scrap -= cost;
      this.persist();
      return true;
    },

    unlockShip(key) {
      if (!NK.SHIPS[key] || this.data.ships.includes(key)) return false;
      this.data.ships.push(key);
      this.persist();
      return true;
    },

    hasShip(key) {
      return this.data.ships.includes(key);
    },

    hasBlueprint(moduleKey) {
      return this.data.blueprints.includes(moduleKey);
    },

    hasModule(moduleKey) {
      return this.data.modules.includes(moduleKey);
    },

    fabricate(moduleKey) {
      const def = NK.POWERUPS[moduleKey];
      if (!def || def.base || def.dropOnly || !this.hasBlueprint(moduleKey) || this.hasModule(moduleKey)) return false;
      const cost = def.cost || 999;
      if (this.data.scrap < cost) return false;
      this.data.scrap -= cost;
      this.data.modules.push(moduleKey);
      this.persist();
      return true;
    },

    buyScrapUpgrade(key) {
      const def = NK.SCRAP_UPGRADES[key];
      const level = this.data.upgrades[key] || 0;
      if (!def || level >= def.costs.length || this.data.scrap < def.costs[level]) return false;
      this.data.scrap -= def.costs[level];
      this.data.upgrades[key] = level + 1;
      this.persist();
      return true;
    },

    buyKit(key) {
      const def = NK.SCRAP_KITS[key];
      if (!def || this.data.scrap < def.cost) return false;
      this.data.scrap -= def.cost;
      this.data.kits[key] = (this.data.kits[key] || 0) + 1;
      this.persist();
      return true;
    },

    consumeRunKit(oneLife) {
      if (oneLife) return null;
      const key = this.data.settings.kit;
      if (!NK.SCRAP_KITS[key] || !(this.data.kits[key] > 0)) return null;
      this.data.kits[key] -= 1;
      if (this.data.kits[key] <= 0) this.data.settings.kit = 'none';
      this.persist();
      return NK.SCRAP_KITS[key];
    },

    buyPaint(key) {
      const def = NK.SCRAP_PAINTS[key];
      if (!def || def.scoreGate || this.data.paints.includes(key) || this.data.scrap < def.cost) return false;
      this.data.scrap -= def.cost;
      this.data.paints.push(key);
      this.persist();
      return true;
    },

    equipPaint(key) {
      if (!NK.SCRAP_PAINTS[key] || !this.data.paints.includes(key)) return false;
      this.data.settings.paint = key;
      this.persist();
      return true;
    },

    buyLoreLog(key) {
      const log = NK.ECO_LOGS.find((entry) => entry.key === key);
      if (!log || (log.requiresBoss && !this.data.bosses.includes(log.requiresBoss)) || this.data.loreLogs.includes(key) || this.data.scrap < log.cost) return false;
      this.data.scrap -= log.cost;
      this.data.loreLogs.push(key);
      this.persist();
      return true;
    },

    registerBoss(nodeId) {
      const boss = NK.BOSSES.find((b) => b.id === nodeId);
      if (!boss) return { first: false, ship: null, module: null };
      const first = !this.data.bosses.includes(nodeId);
      const moduleNew = !this.hasBlueprint(boss.module);
      let ship = null;

      if (first) {
        this.data.bosses.push(nodeId);
        this.data.bosses.sort((a, b) => a - b);
        this.data.stats.bossesKilled += 1;
      }
      if (moduleNew) this.data.blueprints.push(boss.module);
      if (!this.data.codex.includes(nodeId)) this.data.codex.push(nodeId);

      const unlockKey = NK.SHIP_UNLOCK_NODE[nodeId];
      if (unlockKey && !this.data.ships.includes(unlockKey)) {
        this.data.ships.push(unlockKey);
        ship = unlockKey;
      }

      this.persist();
      return { first, ship, module: moduleNew ? boss.module : null };
    },

    registerMiniboss(key) {
      if (!NK.MINIBOSSES.some((entry) => entry.key === key)) return false;
      if (!this.data.minibosses.includes(key)) this.data.minibosses.push(key);
      this.persist();
      return true;
    },

    registerEcho(key) {
      if (!NK.ECHO_RECORDS.some((entry) => entry.key === key)) return false;
      if (!this.data.echoes.includes(key)) this.data.echoes.push(key);
      this.persist();
      return true;
    },

    registerMilestone(nodeId) {
      const milestone = NK.MILESTONES.find((entry) => entry.node === nodeId);
      if (!milestone || this.data.milestones.includes(milestone.key)) return null;
      this.data.milestones.push(milestone.key);
      this.data.kits[milestone.tool] = (this.data.kits[milestone.tool] || 0) + 1;
      if (!this.data.loreLogs.includes(milestone.log)) this.data.loreLogs.push(milestone.log);
      if (!this.data.paints.includes(milestone.paint)) this.data.paints.push(milestone.paint);
      this.persist();
      return milestone;
    },

    registerLeviathanMemory(key) {
      if (!NK.LEVIATHAN_MEMORIES.some((entry) => entry.key === key)) return false;
      if (!this.data.leviathanMemories.includes(key)) this.data.leviathanMemories.push(key);
      this.persist();
      return true;
    },

    registerEnding(key) {
      if (!NK.ENDINGS[key]) return false;
      if (!this.data.endings.includes(key)) this.data.endings.push(key);
      this.persist();
      return true;
    },

    modulePool() {
      return NK.BASE_POWERUPS.concat(this.data.modules.filter((key) => NK.POWERUPS[key]));
    },

    updateRecord(diffKey, run) {
      const rec = this.record(diffKey);
      let changed = false;
      this.lastScorePaintUnlocks = [];
      if (run.score > rec.bestScore) { rec.bestScore = Math.floor(run.score); changed = true; }
      if (run.node > rec.bestNode) { rec.bestNode = run.node; changed = true; }
      if (run.cycle > rec.bestCycle) { rec.bestCycle = run.cycle; changed = true; }
      this.data.stats.scoreArchive = Object.values(this.data.records).reduce((total, record) => total + Math.max(0, Math.floor(record.bestScore || 0)), 0);
      for (const key of Object.keys(NK.SCRAP_PAINTS)) {
        const paint = NK.SCRAP_PAINTS[key];
        if (paint.scoreGate && this.data.stats.scoreArchive >= paint.scoreGate && (!paint.requiresBoss || this.data.bosses.includes(paint.requiresBoss)) && !this.data.paints.includes(key)) {
          this.data.paints.push(key);
          this.lastScorePaintUnlocks.push(key);
          changed = true;
        }
      }
      if (changed) this.persist();
      return changed;
    },

    saveSetting(key, value) {
      this.data.settings[key] = value;
      this.persist();
    },
  };

  /* ---------------- audio ---------------- */
  NK.audio = {
    ctx: null,
    master: null,
    noiseBuffer: null,
    muted: false,

    get volume() {
      return NK.save.data.settings.volume;
    },

    ensure() {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return false;
        try { this.ctx = new AC(); } catch (e) { return false; }
        this.master = this.ctx.createGain();
        this.master.gain.value = this.muted ? 0 : this.volume;
        this.master.connect(this.ctx.destination);

        const len = Math.floor(this.ctx.sampleRate * 1.2);
        this.noiseBuffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const data = this.noiseBuffer.getChannelData(0);
        for (let i = 0; i < len; i++) {
          data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2);
        }
      }
      if (this.master) this.master.gain.value = this.muted ? 0 : this.volume;
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return true;
    },

    applyGain() {
      if (this.master) this.master.gain.value = this.muted ? 0 : this.volume;
    },

    setVolume(value, persist) {
      const v = NK.utils.clamp(Number(value) || 0, 0, 1);
      if (v > 0 && this.muted) this.muted = false;
      NK.save.data.settings.volume = v;
      if (persist) NK.save.persist();
      this.applyGain();
      if (NK.ui && NK.ui.syncVolume) NK.ui.syncVolume();
    },

    toggleMute() {
      this.muted = !this.muted;
      this.applyGain();
      if (NK.ui && NK.ui.syncSoundButton) NK.ui.syncSoundButton();
      if (!this.muted) {
        this.ensure();
        this.tone(660, 990, 0.1, 'triangle', 0.03);
      }
      return this.muted;
    },

    tone(f1, f2, dur, type, vol) {
      if (!this.ctx || !this.master || this.muted) return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type || 'square';
      osc.frequency.setValueAtTime(Math.max(1, f1), t);
      osc.frequency.exponentialRampToValueAtTime(Math.max(1, f2), t + dur);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(vol, t + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(t);
      osc.stop(t + dur + 0.03);
    },

    noise(dur, vol, cutoff) {
      if (!this.ctx || !this.master || this.muted || !this.noiseBuffer) return;
      const t = this.ctx.currentTime;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(cutoff, t);
      filter.frequency.exponentialRampToValueAtTime(Math.max(90, cutoff * 0.35), t + dur);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(vol, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.master);
      src.start(t);
      src.stop(t + Math.min(dur, this.noiseBuffer.duration) + 0.02);
    },

    sfxShoot() { this.tone(1250, 520, 0.05, 'square', 0.011); },
    sfxEnemyShoot() { this.tone(340, 185, 0.1, 'sawtooth', 0.010); },
    sfxHit() { this.noise(0.42, 0.15, 900); this.tone(160, 45, 0.38, 'sawtooth', 0.05); },
    sfxExplosion(big) {
      this.noise(big ? 0.5 : 0.22, big ? 0.16 : 0.08, big ? 1450 : 1000);
      this.tone(big ? 110 : 150, 40, big ? 0.3 : 0.18, 'triangle', 0.03);
    },
    sfxPowerup() {
      this.tone(720, 1080, 0.12, 'triangle', 0.03);
      window.setTimeout(() => this.tone(1080, 1440, 0.1, 'triangle', 0.02), 80);
    },
    sfxLevel() {
      this.tone(520, 880, 0.12, 'triangle', 0.028);
      window.setTimeout(() => this.tone(880, 1320, 0.16, 'triangle', 0.028), 115);
    },
    sfxShield() { this.noise(0.28, 0.12, 1800); this.tone(300, 90, 0.24, 'sawtooth', 0.03); },
    sfxEMP() { this.noise(0.7, 0.2, 1600); this.tone(90, 36, 0.6, 'sawtooth', 0.06); this.tone(520, 160, 0.35, 'triangle', 0.03); },
    sfxMissile() { this.tone(620, 1120, 0.09, 'sawtooth', 0.012); },
    sfxDrone() { this.tone(1500, 980, 0.045, 'triangle', 0.006); },
    sfxBeam() { this.tone(180, 60, 0.5, 'sawtooth', 0.025); this.noise(0.5, 0.08, 1200); },
    sfxBossAlert() {
      [0, 180, 360, 540].forEach((ms, i) => window.setTimeout(
        () => this.tone(i % 2 ? 260 : 170, i % 2 ? 210 : 140, 0.17, 'sawtooth', 0.032), ms
      ));
    },
    sfxBossDeath() {
      this.noise(1.1, 0.2, 900);
      [170, 130, 95, 62].forEach((f, i) => window.setTimeout(
        () => this.tone(f, f * 0.55, 0.45, 'triangle', 0.038), i * 170
      ));
    },
    sfxVictory() {
      [523, 659, 784, 1046].forEach((f, i) => window.setTimeout(
        () => this.tone(f, f * 1.01, 0.22, 'triangle', 0.032), i * 125
      ));
    },
    sfxGameOver() {
      this.noise(0.8, 0.13, 700);
      [440, 330, 247, 165].forEach((f, i) => window.setTimeout(
        () => this.tone(f, f * 0.98, 0.28, 'triangle', 0.033), i * 150
      ));
    },
    sfxClick() { this.tone(640, 880, 0.06, 'triangle', 0.022); },
    sfxBuy() {
      this.tone(520, 780, 0.09, 'triangle', 0.03);
      window.setTimeout(() => this.tone(780, 1170, 0.12, 'triangle', 0.026), 90);
    },
    sfxError() { this.tone(260, 160, 0.16, 'square', 0.025); },
  };

  /* ---------------- estado global ---------------- */
  NK.resetBuffs = function () {
    const buffs = NK.state.buffs;
    for (const key of Object.keys(buffs)) buffs[key] = 0;
    for (const key of Object.keys(NK.state.buffRanks)) NK.state.buffRanks[key] = 0;
  };

  NK.state = {
    mode: 'menu',
    W: 0,
    H: 0,
    DPR: 1,
    canvas: null,
    ctx: null,
    bgCanvas: null,
    stars: [],
    time: 0,
    lastTime: 0,

    shipKey: 'vega',
    ship: NK.SHIPS.vega,
    difficulty: 'contencion',
    diff: NK.DIFFICULTIES.contencion,

    score: 0,
    threat: 0,
    cycle: 1,
    nodeIndex: 0,
    lives: 3,
    lifeSlots: 3,
    maxShield: 2,

    player: null,
    enemies: [],
    bullets: [],
    enemyBullets: [],
    powerups: [],
    activeSynergies: [],
    particles: [],
    texts: [],
    beams: [],
    bossBeams: [],
    calibrationLines: [],
    bossCysts: [],
    bossRocks: [],
    bossHooks: [],
    bossWalls: [],
    bossTentacles: [],
    hazard: { lanes: [], strips: [] },
    shockwaves: [],
    singularities: [],
    arcs: [],
    decoy: null,
    decoyTwin: null,
    decoyAimStep: 0,
    mucusCooldown: 0,
    nacreCharges: 0,
    threadTimer: 0,
    sentryTimer: 0,
    broodKills: 0,
    synapseKills: 0,
    bossCadenceTimer: 0,
    lastDamageSource: 'contacto',
    lastDamageDetail: null,
    dodgeHabit: 0,
    dodgeHabitRun: 0,
    reopenedNodes: [],

    buffs: {
      rapid: 0, triple: 0, prism: 0, pierce: 0,
      aim: 0, drone: 0, laser: 0, chain: 0,
      magnet: 0, mirror: 0, overdrive: 0, homing: 0, slow: 0,
      echo: 0, mycelium: 0,
      knot: 0, mucus: 0, decoy: 0, branchia: 0, thread: 0,
      nacre: 0, sentry: 0, brood: 0, oracleStep: 0, synapse: 0,
    },
    buffRanks: { triple: 0, pierce: 0, prism: 0, drone: 0, chain: 0, mirror: 0, overdrive: 0, echo: 0, mycelium: 0,
      mucus: 0, decoy: 0, branchia: 0, thread: 0, nacre: 0, sentry: 0, brood: 0, synapse: 0 },
    myceliumTimer: 0,
    echoFireCounter: 0,
    overdriveFireCounter: 0,

    boss: null,
    bossIntroTimer: 0,
    bossDefeatTimer: 0,
    bossActive: false,
    miniboss: null,
    minibossPending: null,
    minibossesDone: [],
    pendingRoute: null,
    activeRoute: null,
    routeHistory: [],
    runBrokenParts: [],
    leviathanMemory: null,
    rescueUsed: false,

    spawnTimer: 0,
    fireTimer: 0,
    missileTimer: 0,
    droneFire: 0,
    laserTimer: 0,
    novaTimer: 0,
    prismTimer: 0,
    uid: 1,
    invuln: 0,
    shake: 0,
    flash: 0,
    hudTimer: 0,
    elapsed: 0,
    slowFactor: 1,

    keys: Object.create(null),
    touch: { active: false, x: 0, y: 0 },
    dodgeTap: false,
    dodgeCooldown: 0,

    runScrap: 0,
    scrapRemainder: 0,
    metaUpgrades: { cadence: 0, navigation: 0, salvage: 0 },
    runStart: 0,
    lastRun: null,
    lastRecordBeat: false,
    echoSource: null,
    echoCapture: [],
    echoCaptureTimer: 0,
    witnessBuffer: [],
    witnessTimer: 0,
    witness: null,
    echoEvent: null,
    echoActor: null,
  };

  NK.input = {
    isFiring() {
      return !!(NK.state.keys.Space || NK.state.keys.KeyZ || NK.state.keys.KeyJ || NK.state.touch.active);
    },
    movement() {
      let x = 0;
      let y = 0;
      const k = NK.state.keys;
      if (k.ArrowLeft || k.KeyA) x -= 1;
      if (k.ArrowRight || k.KeyD) x += 1;
      if (k.ArrowUp || k.KeyW) y -= 1;
      if (k.ArrowDown || k.KeyS) y += 1;
      if (NK.state.touch.active) {
        const dx = NK.state.touch.x - NK.state.player.x;
        const dy = NK.state.touch.y - NK.state.player.y;
        const d = Math.hypot(dx, dy);
        if (d > 8) {
          x = dx / d;
          y = dy / d;
        }
      }
      const len = Math.hypot(x, y);
      if (len > 0) {
        x /= len;
        y /= len;
      }
      return { x, y };
    },
  };

  NK.canvas = {
    init() {
      const canvas = document.getElementById('game');
      const ctx = canvas.getContext('2d', { alpha: false });
      NK.state.canvas = canvas;
      NK.state.ctx = ctx;
      NK.state.bgCanvas = document.createElement('canvas');
      this.resize();
    },
    resize() {
      const st = NK.state;
      st.W = Math.max(320, window.innerWidth);
      st.H = Math.max(320, window.innerHeight);
      st.DPR = Math.min(window.devicePixelRatio || 1, 2);
      const canvas = st.canvas;
      if (!canvas) return;
      canvas.width = Math.round(st.W * st.DPR);
      canvas.height = Math.round(st.H * st.DPR);
      canvas.style.width = st.W + 'px';
      canvas.style.height = st.H + 'px';
      if (NK.render && NK.render.buildBackground) NK.render.buildBackground();
      if (NK.render && NK.render.makeStars) NK.render.makeStars();
      if (st.player) {
        st.player.x = NK.utils.clamp(st.player.x, 22, st.W - 22);
        st.player.y = NK.utils.clamp(st.player.y, 68, st.H - 26);
      }
      if (NK.ui && NK.ui.onResize) NK.ui.onResize();
    },
  };
})(window.NK = window.NK || {});
