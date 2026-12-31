/* ============================================================
   save.js - Perfil persistente versionado, exportar/importar y
   checkpoint de partida.
   Se carga DESPUES de core.js (que define NK.save) y antes de la
   interfaz. No reemplaza NK.save: lo envuelve y conserva la clave y
   el formato actuales para no perder progreso existente.
   ============================================================ */
(function (NK) {
  'use strict';

  const SCHEMA_VERSION = 1;
  const MAGIC = 'ECO-SAVE';
  const PROFILE_KEY = 'navecitas.protocolo_kraken.profile.v1';
  const BACKUP_KEY = 'navecitas.protocolo_kraken.profile.backup.v1';
  const RUN_KEY = 'navecitas.protocolo_kraken.run.v1';
  const SAVE_KEY = (NK.save && NK.save.key) || 'navecitas.protocolo_kraken.save.v1';
  const BOSS_MEMORY_SHAPES = ['eye', 'hive', 'drill', 'spiral', 'scavenger', 'twin', 'forge', 'hound', 'oracle', 'leviathan'];
  function memoryWriteAllowed() {
    try {
      const params = new URLSearchParams((typeof location !== 'undefined' && location.search) || '');
      if (params.get('dev') === '1' || params.get('bossrush') === 'danmaku') return false;
    } catch (e) { /* sin URL */ }
    return !(NK.state && NK.state.devDanmaku && NK.state.devDanmaku.active);
  }

  function ensureBestBossProgressMap() {
    if (!NK.save || !NK.save.data) return {};
    if (!NK.save.data.bestBossProgressPct || typeof NK.save.data.bestBossProgressPct !== 'object' || Array.isArray(NK.save.data.bestBossProgressPct)) {
      NK.save.data.bestBossProgressPct = {};
    }
    return NK.save.data.bestBossProgressPct;
  }

  if (NK.save) {
    NK.save.bestBossProgress = function (diffKey, bossId) {
      const map = ensureBestBossProgressMap();
      const dKey = String(diffKey || 'contencion');
      const bKey = String(bossId || '');
      const val = map[dKey] && Number(map[dKey][bKey]);
      return Number.isFinite(val) ? Math.max(0, Math.min(100, Math.round(val))) : 0;
    };
    NK.save.recordBossProgress = function (diffKey, bossId, pct) {
      const clamped = Math.max(0, Math.min(100, Math.round(Number(pct) || 0)));
      const dKey = String(diffKey || 'contencion');
      const bKey = String(bossId || '');
      const prev = NK.save.bestBossProgress(dKey, bKey);
      if (!bKey || !memoryWriteAllowed()) return { best: prev, improved: false, pct: clamped };
      const map = ensureBestBossProgressMap();
      if (!map[dKey] || typeof map[dKey] !== 'object' || Array.isArray(map[dKey])) map[dKey] = {};
      if (clamped > prev) {
        map[dKey][bKey] = clamped;
        if (typeof NK.save.persist === 'function') NK.save.persist();
        return { best: clamped, improved: true, pct: clamped };
      }
      return { best: prev, improved: false, pct: clamped };
    };
  }

  /* Eco Fantasma (Tanda 5): buffer Float32Array prealocado (0 alocaciones/frame),
     muestreo cada 60 ms, serializacion < 25 KB en localStorage con try/catch
     y desactivado en ?dev=1. */
  const GHOST_PREFIX = 'navecitas.protocolo_kraken.ghost.v1.';
  const GHOST_MAX_SAMPLES = 1200; // 72 s a 60 ms (< 20 KB serializado)
  const GHOST_STEP = 0.06;
  const ghostRecBuf = new Float32Array(GHOST_MAX_SAMPLES * 4);
  const ghostPlayOut = { active: false, x: 0, y: 0, flags: 0, t: 0 };
  let ghostRecCount = 0;
  let ghostRecAcc = 0;
  let ghostElapsed = 0;
  let ghostBossId = 0;
  let ghostActive = false;
  let ghostBest = null; // { time, phases: [], samples: [t100, x, y, f, ...] }
  let ghostPhaseTimes = [];

  function loadGhost(bossId) {
    try {
      const raw = storage.get(GHOST_PREFIX + String(bossId));
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.samples) || parsed.samples.length < 4) return null;
      return parsed;
    } catch (e) { return null; }
  }

  function saveGhost(bossId, record) {
    if (!memoryWriteAllowed()) return false;
    try {
      const json = JSON.stringify(record);
      if (json.length >= 25 * 1024) return false;
      storage.set(GHOST_PREFIX + String(bossId), json);
      return true;
    } catch (e) { return false; }
  }

  NK.ghost = {
    MAX_BYTES: 25 * 1024,
    startFight(bossId, enabled) {
      ghostActive = !!(enabled && bossId > 0);
      ghostBossId = Number(bossId) || 0;
      ghostRecCount = 0;
      ghostRecAcc = 0;
      ghostElapsed = 0;
      ghostPhaseTimes = [];
      ghostBest = ghostActive ? loadGhost(ghostBossId) : null;
      if (NK.state) NK.state.ghostDeltaText = '';
    },
    sample(dt, x, y, flags) {
      if (!ghostActive) return;
      const stepDt = Math.max(0, Number(dt) || 0);
      ghostElapsed += stepDt;
      ghostRecAcc += stepDt;
      if (ghostRecAcc >= GHOST_STEP && ghostRecCount < GHOST_MAX_SAMPLES) {
        ghostRecAcc -= GHOST_STEP;
        const idx = ghostRecCount * 4;
        ghostRecBuf[idx] = ghostElapsed;
        ghostRecBuf[idx + 1] = Number(x) || 0;
        ghostRecBuf[idx + 2] = Number(y) || 0;
        ghostRecBuf[idx + 3] = Number(flags) || 0;
        ghostRecCount += 1;
      }
    },
    onPhaseChange(phase) {
      if (!ghostActive) return null;
      const pIdx = Math.max(0, (Number(phase) || 2) - 2);
      ghostPhaseTimes[pIdx] = Math.round(ghostElapsed * 100) / 100;
      if (ghostBest && Array.isArray(ghostBest.phases) && Number.isFinite(ghostBest.phases[pIdx])) {
        const delta = Math.round((ghostElapsed - ghostBest.phases[pIdx]) * 10) / 10;
        const sign = delta > 0 ? '+' : '';
        if (NK.state) NK.state.ghostDeltaText = 'FANTASMA ' + sign + delta.toFixed(1) + 's';
        return delta;
      }
      return null;
    },
    getPlayback() {
      if (!ghostActive || !ghostBest || !Array.isArray(ghostBest.samples)) {
        ghostPlayOut.active = false;
        return ghostPlayOut;
      }
      const arr = ghostBest.samples;
      const count = (arr.length / 4) | 0;
      if (count <= 0) { ghostPlayOut.active = false; return ghostPlayOut; }
      const idx = Math.min(count - 1, Math.floor(ghostElapsed / GHOST_STEP)) * 4;
      ghostPlayOut.active = true;
      ghostPlayOut.t = arr[idx] / 100;
      ghostPlayOut.x = arr[idx + 1];
      ghostPlayOut.y = arr[idx + 2];
      ghostPlayOut.flags = arr[idx + 3];
      return ghostPlayOut;
    },
    finishFight(won) {
      if (!ghostActive || !won || !ghostBossId || ghostRecCount < 1) {
        ghostActive = false;
        return false;
      }
      const total = Math.round(ghostElapsed * 100) / 100;
      const improved = !ghostBest || total < Number(ghostBest.time);
      if (!improved) { ghostActive = false; return false; }
      const samples = [];
      for (let i = 0; i < ghostRecCount; i++) {
        const o = i * 4;
        samples.push(Math.round(ghostRecBuf[o] * 100), Math.round(ghostRecBuf[o + 1]), Math.round(ghostRecBuf[o + 2]), ghostRecBuf[o + 3] | 0);
      }
      const saved = saveGhost(ghostBossId, { time: total, phases: ghostPhaseTimes.slice(), samples });
      ghostActive = false;
      return saved;
    },
    loadBest: loadGhost,
  };

  function normalizeBossMemory(raw) {
    const source = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
    const out = {};
    for (const shape of BOSS_MEMORY_SHAPES) {
      const entry = source[shape] && typeof source[shape] === 'object' ? source[shape] : {};
      out[shape] = {
        wins: Math.max(0, Math.floor(Number(entry.wins) || 0)),
        deaths: Math.max(0, Math.floor(Number(entry.deaths) || 0)),
        abyssWins: Math.max(0, Math.floor(Number(entry.abyssWins) || 0)),
        abyssDeaths: Math.max(0, Math.floor(Number(entry.abyssDeaths) || 0)),
        lastShip: typeof entry.lastShip === 'string' ? entry.lastShip : '',
        lastContract: typeof entry.lastContract === 'string' && entry.lastContract ? entry.lastContract : null,
        lastResult: entry.lastResult === 'win' || entry.lastResult === 'death' ? entry.lastResult : null,
        lastMode: entry.lastMode === 'normal' || entry.lastMode === 'maximo' ? entry.lastMode : null,
        deathStreak: Math.max(0, Math.floor(Number(entry.deathStreak) || 0)),
      };
    }
    return out;
  }

  function ensureBossMemory() {
    if (!NK.save || !NK.save.data) return normalizeBossMemory(null);
    NK.save.data.bossMemory = normalizeBossMemory(NK.save.data.bossMemory);
    return NK.save.data.bossMemory;
  }

  function registerBossMemory(shape, result, context) {
    if (!memoryWriteAllowed() || BOSS_MEMORY_SHAPES.indexOf(shape) < 0 || (result !== 'win' && result !== 'death')) return false;
    const ctx = context || {};
    if (ctx.multiplayer) return false;
    const memory = ensureBossMemory()[shape];
    const abyss = ctx.mode === 'maximo';
    if (result === 'win') {
      if (abyss) memory.abyssWins += 1; else memory.wins += 1;
      memory.deathStreak = 0;
    } else {
      if (abyss) memory.abyssDeaths += 1; else memory.deaths += 1;
      memory.deathStreak += 1;
    }
    memory.lastShip = typeof ctx.ship === 'string' ? ctx.ship : '';
    memory.lastContract = typeof ctx.contract === 'string' && ctx.contract !== 'none' ? ctx.contract : null;
    memory.lastResult = result;
    memory.lastMode = abyss ? 'maximo' : 'normal';
    NK.save.persist();
    return true;
  }

  function bossMemorySnapshot(shape) {
    if (BOSS_MEMORY_SHAPES.indexOf(shape) < 0) return null;
    return Object.assign({}, ensureBossMemory()[shape]);
  }
  NK.bossMemory = { shapes: BOSS_MEMORY_SHAPES.slice(), normalize: normalizeBossMemory, get: bossMemorySnapshot, register: registerBossMemory, writeAllowed: memoryWriteAllowed };

  /* ---------------- almacenamiento intercambiable ---------------- */
  const localStorageAdapter = {
    get(key) { try { return localStorage.getItem(key); } catch (e) { return null; } },
    set(key, value) { try { localStorage.setItem(key, value); return true; } catch (e) { return false; } },
    remove(key) { try { localStorage.removeItem(key); } catch (e) { /* sin storage */ } },
  };
  let storageAdapter = localStorageAdapter;
  const storage = {
    get(key) { return storageAdapter.get(key); },
    set(key, value) { return memoryWriteAllowed() ? storageAdapter.set(key, value) : false; },
    remove(key) { if (memoryWriteAllowed()) storageAdapter.remove(key); },
    /* Un .exe con Tauri podra sustituirlo por un adaptador de archivo JSON. */
    setAdapter(adapter) { if (adapter && adapter.get && adapter.set && adapter.remove) storageAdapter = adapter; },
  };
  NK.storage = storage;

  /* ---------------- adaptador Tauri (escritorio) ----------------
     En el .exe, las 4 claves del juego se replican en save.json dentro de
     app_data_dir(). localStorage sigue siendo la lectura sincrona; el disco
     es la copia que sobrevive a borrar la cache del WebView. */
  const tauriPresent = typeof window !== 'undefined' && (window.__TAURI_INTERNALS__ || window.__TAURI__);
  const tauriInvoke = tauriPresent && window.__TAURI__ && window.__TAURI__.core && window.__TAURI__.core.invoke
    ? window.__TAURI__.core.invoke
    : null;
  const MIRROR_KEYS = [SAVE_KEY, PROFILE_KEY, BACKUP_KEY, RUN_KEY];
  let mirrorReady = false;
  let hydratedFromDisk = !(tauriPresent && tauriInvoke);

  if (tauriPresent && tauriInvoke) {
    try {
      const originalSet = localStorage.setItem.bind(localStorage);
      const originalRemove = localStorage.removeItem.bind(localStorage);
      const mirrored = (key) => MIRROR_KEYS.indexOf(String(key)) >= 0;
      localStorage.setItem = (key, value) => {
        originalSet(key, value);
        // No se espeja hasta hidratar: evita pisar el guardado de disco con defaults.
        if (mirrorReady && mirrored(key)) tauriInvoke('save_write', { key: String(key), value: String(value) }).catch(() => {});
      };
      localStorage.removeItem = (key) => {
        originalRemove(key);
        if (mirrorReady && mirrored(key)) tauriInvoke('save_remove', { key: String(key) }).catch(() => {});
      };
      tauriInvoke('save_read_all').then((disk) => {
        if (disk && typeof disk === 'object') {
          for (const key of Object.keys(disk)) {
            try { originalSet(key, disk[key]); } catch (e) { /* sin storage */ }
          }
        }
        mirrorReady = true;
        hydratedFromDisk = true;
        if (NK.save && typeof NK.save.load === 'function') NK.save.load();
        if (NK.ui && typeof NK.ui.openMenu === 'function') NK.ui.openMenu('jugar');
        if (typeof document !== 'undefined' && document.readyState !== 'loading') showResumePrompt();
      }).catch(() => { mirrorReady = true; hydratedFromDisk = true; });
    } catch (e) { /* WebView sin localStorage escribible: se queda el modo normal */ }
  }

  /* ---------------- checksum y serializacion estable ---------------- */
  function stableStringify(value) {
    if (value === null || value === undefined) return 'null';
    if (typeof value !== 'object') return JSON.stringify(value);
    if (Array.isArray(value)) return '[' + value.map(stableStringify).join(',') + ']';
    return '{' + Object.keys(value).sort()
      .map((key) => JSON.stringify(key) + ':' + stableStringify(value[key]))
      .join(',') + '}';
  }

  function checksum(value) {
    const text = typeof value === 'string' ? value : stableStringify(value);
    let hash = 2166136261 >>> 0;
    for (let i = 0; i < text.length; i++) {
      hash ^= text.charCodeAt(i);
      hash = Math.imul(hash, 16777619) >>> 0;
    }
    return ('00000000' + hash.toString(16)).slice(-8);
  }

  /* ---------------- perfil global ---------------- */
  function saveData() {
    return NK.save && NK.save.data ? NK.save.data : {};
  }

  function profilePayload() {
    return {
      schemaVersion: SCHEMA_VERSION,
      savedAt: new Date().toISOString(),
      data: saveData(),
      checkpoint: checkpointRead(),
    };
  }

  function buildProfile() {
    const payload = profilePayload();
    return Object.assign({ magic: MAGIC, checksum: checksum(payload) }, payload);
  }

  /* Escribe el perfil espejo (con respaldo del anterior). La fuente de verdad
     sigue siendo la clave historica de NK.save. */
  function syncProfile() {
    const previous = storage.get(PROFILE_KEY);
    if (previous) storage.set(BACKUP_KEY, previous);
    const profile = buildProfile();
    storage.set(PROFILE_KEY, JSON.stringify(profile));
    return profile;
  }

  function exportSaveText() {
    const profile = buildProfile();
    storage.set(BACKUP_KEY, JSON.stringify(profile));
    return JSON.stringify(profile, null, 2);
  }

  function exportFileName() {
    const date = new Date().toISOString().slice(0, 10);
    return 'eco_kraken_save_' + date + '.json';
  }

  function downloadSave() {
    const text = exportSaveText();
    const fileName = exportFileName();
    if (typeof document === 'undefined' || typeof Blob === 'undefined' || !document.createElement) {
      return { ok: true, fileName, text };
    }
    const blob = new Blob([text], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return { ok: true, fileName, text };
  }

  /* Valida formato, schema y checksum. Si algo falla NO escribe nada. */
  function importSave(jsonText) {
    let parsed = null;
    try { parsed = JSON.parse(String(jsonText || '')); } catch (e) { return { ok: false, error: 'El archivo no es JSON valido.' }; }
    if (!parsed || typeof parsed !== 'object') return { ok: false, error: 'El archivo no contiene un guardado.' };
    if (parsed.magic !== MAGIC) return { ok: false, error: 'No es un guardado de ECO - Protocolo Kraken.' };
    if (Number(parsed.schemaVersion) !== SCHEMA_VERSION) return { ok: false, error: 'Version de guardado no soportada (' + parsed.schemaVersion + ').' };
    if (!parsed.data || typeof parsed.data !== 'object' || Array.isArray(parsed.data)) return { ok: false, error: 'Falta el perfil del jugador.' };
    const payload = { schemaVersion: parsed.schemaVersion, savedAt: parsed.savedAt, data: parsed.data, checkpoint: parsed.checkpoint || null };
    if (checksum(payload) !== parsed.checksum) return { ok: false, error: 'Checksum invalido: el archivo esta corrupto o fue editado.' };
    // Respaldo del guardado actual antes de sobrescribir.
    const current = storage.get(SAVE_KEY);
    if (current !== null) storage.set(BACKUP_KEY, current);
    if (!storage.set(SAVE_KEY, JSON.stringify(parsed.data))) return { ok: false, error: 'No se pudo escribir el guardado.' };
    if (parsed.checkpoint) storage.set(RUN_KEY, JSON.stringify(parsed.checkpoint));
    else storage.remove(RUN_KEY);
    if (NK.save && typeof NK.save.load === 'function') {
      try { NK.save.load(); } catch (e) { /* la copia ya esta escrita */ }
    }
    return { ok: true, checkpoint: !!parsed.checkpoint };
  }

  function backupText() { return storage.get(BACKUP_KEY); }

  /* ---------------- checkpoint de partida ---------------- */
  function settings() {
    return (NK.save && NK.save.data && NK.save.data.settings) || {};
  }

  function localPlayer() {
    if (NK.players && typeof NK.players.local === 'function') return NK.players.local();
    const p = NK.state && NK.state.player;
    return Array.isArray(p) ? p[0] : p;
  }

  function checkpointData() {
    const state = NK.state;
    const player = localPlayer();
    // La incursión semanal no guarda checkpoint: no se reanuda como campaña.
    if (!state || !player || state.weekly) return null;
    const shipKey = state.shipKey || settings().ship || 'vega';
    const skin = NK.save && NK.save.equippedShipSkin ? NK.save.equippedShipSkin(shipKey) : null;
    // Co-op: cada piloto conserva SUS vidas/escudo al reanudar. Los escalares
    // lives/shield se mantienen para checkpoints viejos y para el resumen.
    const pilotList = NK.players && typeof NK.players.list === 'function' ? NK.players.list() : [player];
    const pilots = pilotList.filter((entry) => entry).map((entry) => ({
      lives: Number(entry.lives) || 0,
      shield: Number(entry.shield) || 0,
    }));
    return {
      node: Math.max(1, Math.min(10, (state.nodeIndex || 0) + 1)),
      nodeName: NK.BOSSES && NK.BOSSES[state.nodeIndex] ? NK.BOSSES[state.nodeIndex].name : '',
      ship: shipKey,
      paint: settings().paint || 'standard',
      skin: skin ? skin.id : '',
      difficulty: state.difficulty || settings().difficulty || 'contencion',
      runMode: state.runMode || settings().runMode || 'campana',
      phase: state.boss ? 'boss' : state.miniboss ? 'guardian' : 'waves',
      lives: Number(player.lives) || 0,
      shield: Number(player.shield) || 0,
      pilots,
      score: Math.floor(Number(state.score) || 0),
      cycle: Number(state.cycle) || 1,
      scanActive: Array.isArray(state.activeRelics) ? state.activeRelics.slice(0, 2) : [],
      runMods: NK.runMods && typeof NK.runMods.serialize === 'function'
        ? NK.runMods.serialize(state)
        : (Array.isArray(state.runMods) ? state.runMods.slice(0, 5) : []),
      sealBroken: !!state.sealBroken,
      // Progreso de la run: sin esto la reanudacion reinicia el ritmo del Nodo.
      threat: Number(state.threat) || 0,
      elapsed: Number(state.elapsed) || 0,
      spawnTimer: Number(state.spawnTimer) || 0,
      scrap: Number(state.runScrap) || 0,
      scrapRemainder: Number(state.scrapRemainder) || 0,
      kills: Number(state.scoreChainKills) || 0,
      chainKills: Number(state.scoreChainKills) || 0,
      chainTimer: Number(state.scoreChainTimer) || 0,
      chainMultiplier: Number(state.scoreChainMultiplier) || 1,
      pendingRelicKey: state.pendingRelicKey || null,
      rescueUsed: !!state.rescueUsed,
      runHits: Number(state.runHits) || 0,
      runPowerups: Number(state.runPowerupsCollected) || 0,
      buffs: state.buffs && typeof state.buffs === 'object' ? Object.assign({}, state.buffs) : null,
      reopenedNodes: Array.isArray(state.reopenedNodes) ? state.reopenedNodes.slice() : [],
      minibossesDone: Array.isArray(state.minibossesDone) ? state.minibossesDone.slice() : [],
      activeRoute: state.activeRoute || null,
      incursionDeaths: Number(state.incursionDeaths) || 0,
      deniedZone: state.deniedZone && typeof state.deniedZone === 'object'
        ? {
          active: !!state.deniedZone.active,
          lane: Number(state.deniedZone.lane) || 0,
          extraLanes: Array.isArray(state.deniedZone.extraLanes) ? state.deniedZone.extraLanes.slice() : [],
          spawnTimer: Number(state.deniedZone.spawnTimer) || 0,
          expandTimer: Number(state.deniedZone.expandTimer) || 0,
          phase: state.deniedZone.phase || 'off',
          announcedNode: Number(state.deniedZone.announcedNode) || 0,
        }
        : null,
    };
  }

  function checkpointSave(reason) {
    if (!memoryWriteAllowed()) return false;
    const data = checkpointData();
    if (!data) return false;
    const payload = {
      schemaVersion: SCHEMA_VERSION,
      reason: reason || 'node',
      savedAt: new Date().toISOString(),
      data,
    };
    payload.checksum = checksum({ schemaVersion: payload.schemaVersion, reason: payload.reason, savedAt: payload.savedAt, data });
    storage.set(RUN_KEY, JSON.stringify(payload));
    if (reason === 'node' || reason === 'post-boss' || reason === 'manual') syncProfile();
    return true;
  }

  function checkpointRead() {
    if (!memoryWriteAllowed()) return null;
    const raw = storage.get(RUN_KEY);
    if (!raw) return null;
    let parsed = null;
    try { parsed = JSON.parse(raw); } catch (e) { return null; }
    if (!parsed || parsed.schemaVersion !== SCHEMA_VERSION || !parsed.data) return null;
    const expected = checksum({ schemaVersion: parsed.schemaVersion, reason: parsed.reason, savedAt: parsed.savedAt, data: parsed.data });
    if (expected !== parsed.checksum) return null;
    return parsed;
  }

  function checkpointClear() {
    if (!memoryWriteAllowed()) return false;
    storage.remove(RUN_KEY);
    return true;
  }

  function checkpointSummary() {
    const cp = checkpointRead();
    if (!cp) return '';
    const d = cp.data;
    const ship = NK.SHIPS && NK.SHIPS[d.ship] ? NK.SHIPS[d.ship].name : String(d.ship || 'NAVE').toUpperCase();
    const maxLives = Math.max(1, NK.MAX_LIVES || 5);
    const hull = Math.round(Math.max(0, Math.min(1, (d.lives + d.shield * .5) / (maxLives + 1))) * 100);
    return 'Nodo ' + String(d.node).padStart(2, '0') + ' - ' + (d.nodeName || '') + ' - Nave ' + ship + ' - Casco ' + hull + '%';
  }

  /* Restaura el checkpoint y arranca la partida en el inicio seguro del Nodo. */
  function checkpointResume() {
    const cp = checkpointRead();
    if (!cp || !NK.director || typeof NK.director.startRun !== 'function') return false;
    const data = cp.data;
    const config = settings();
    config.ship = data.ship;
    config.paint = data.paint;
    config.difficulty = data.difficulty;
    config.runMode = data.runMode;
    if (data.skin) {
      if (!config.shipSkins || typeof config.shipSkins !== 'object') config.shipSkins = {};
      config.shipSkins[data.ship] = data.skin;
    }
    NK.director.startRun({});
    const state = NK.state;
    state.nodeIndex = Math.max(0, Math.min(9, data.node - 1));
    state.score = data.score || 0;
    state.cycle = data.cycle || 1;
    state.sealBroken = !!data.sealBroken;
    state.activeRelics = Array.isArray(data.scanActive) ? data.scanActive.slice() : [];
    if (NK.runMods && typeof NK.runMods.restore === 'function') {
      NK.runMods.restore(state, data.runMods);
    } else {
      state.runMods = Array.isArray(data.runMods) ? data.runMods.slice(0, 5) : [];
    }
    // Restaura el progreso acumulado de la run (compatible con checkpoints viejos).
    state.threat = Number(data.threat) || 0;
    state.elapsed = Number(data.elapsed) || 0;
    state.spawnTimer = Number(data.spawnTimer) || 0;
    state.runScrap = Number(data.scrap) || 0;
    state.scrapRemainder = Number(data.scrapRemainder) || 0;
    state.scoreChainKills = Number(data.chainKills || data.kills) || 0;
    state.scoreChainTimer = Number(data.chainTimer) || 0;
    state.scoreChainMultiplier = Number(data.chainMultiplier) || 1;
    state.pendingRelicKey = data.pendingRelicKey || null;
    state.rescueUsed = !!data.rescueUsed;
    state.runHits = Number(data.runHits) || 0;
    state.runPowerupsCollected = Number(data.runPowerups) || 0;
    if (data.buffs && typeof data.buffs === 'object') {
      if (!state.buffs || typeof state.buffs !== 'object') state.buffs = {};
      Object.assign(state.buffs, data.buffs);
    }
    if (Array.isArray(data.reopenedNodes)) state.reopenedNodes = data.reopenedNodes.slice();
    if (Array.isArray(data.minibossesDone)) state.minibossesDone = data.minibossesDone.slice();
    if (data.activeRoute !== undefined) state.activeRoute = data.activeRoute;
    if (Number.isFinite(Number(data.incursionDeaths))) state.incursionDeaths = Math.max(0, Number(data.incursionDeaths));
    if (data.deniedZone && typeof data.deniedZone === 'object' && state.deniedZone) {
      state.deniedZone.active = !!data.deniedZone.active;
      state.deniedZone.lane = Math.min(2, Math.max(0, Number(data.deniedZone.lane) || 0));
      state.deniedZone.extraLanes = Array.isArray(data.deniedZone.extraLanes) ? data.deniedZone.extraLanes.slice() : [];
      state.deniedZone.spawnTimer = Number(data.deniedZone.spawnTimer) || 0;
      state.deniedZone.expandTimer = Number(data.deniedZone.expandTimer) || 0;
      state.deniedZone.phase = data.deniedZone.phase || 'off';
      state.deniedZone.announcedNode = Number(data.deniedZone.announcedNode) || 0;
    }
    if (NK.audio && NK.audio.ensure) NK.audio.ensure();
    if (NK.audio && NK.audio.musicScene) NK.audio.musicScene('combate');
    if (NK.ui && typeof NK.ui.resetNodeEnvironment === 'function') NK.ui.resetNodeEnvironment();
    if (NK.players && typeof NK.players.list === 'function') {
      const pilots = Array.isArray(data.pilots) ? data.pilots : null;
      NK.players.list().forEach((player, index) => {
        // Checkpoint viejo sin pilots: se reparte el escalar (conducta anterior).
        const saved = pilots && pilots[index] ? pilots[index] : data;
        player.lives = Number(saved.lives) || 0;
        player.shield = Number(saved.shield) || 0;
        player.alive = true;
        player.invuln = 2;
      });
    }
    state.invuln = 2;
    if (typeof document !== 'undefined') {
      const landing = document.getElementById('landing-screen');
      const overlay = document.getElementById('overlay');
      if (landing) landing.hidden = true;
      if (overlay) overlay.hidden = true;
    }
    if (NK.ui && NK.ui.showHUD) NK.ui.showHUD(true);
    if (data.phase === 'boss') {
      state.bossCooldown = 0;
      NK.director.startBoss();
    } else if (data.phase === 'guardian' && NK.MINIBOSSES) {
      state.minibossPending = NK.MINIBOSSES.find((entry) => entry.targetBoss === data.node) || null;
    }
    // Reanudar deja al piloto jugando: se cierra la intro que abrio el Nodo.
    try { if (NK.ui && NK.ui.closeScene) NK.ui.closeScene(); } catch (e) { /* sin escena */ }
    try { if (NK.ui && NK.ui.closeDialogue) NK.ui.closeDialogue(); } catch (e) { /* sin dialogo */ }
    if (typeof document !== 'undefined') {
      const sceneViewer = document.getElementById('scene-viewer');
      const dialogue = document.getElementById('dialogue');
      if (sceneViewer) sceneViewer.hidden = true;
      if (dialogue) dialogue.hidden = true;
    }
    if (state.mode === 'paused') state.mode = 'playing';
    // La run sigue activa: conservar el punto de reanudacion y el bloqueo de
    // Hangar hasta victoria, derrota definitiva o descarte confirmado.
    checkpointSave('resume');
    return true;
  }

  NK.checkpoint = {
    key: RUN_KEY,
    save: checkpointSave,
    read: checkpointRead,
    clear: checkpointClear,
    summary: checkpointSummary,
    resume: checkpointResume,
    hasActive: () => !!checkpointRead(),
  };

  NK.saveProfile = {
    schemaVersion: SCHEMA_VERSION,
    keys: { profile: PROFILE_KEY, backup: BACKUP_KEY, run: RUN_KEY, save: SAVE_KEY },
    checksum,
    stableStringify,
    build: buildProfile,
    sync: syncProfile,
    exportText: exportSaveText,
    exportFileName,
    download: downloadSave,
    importText: importSave,
    backupText,
  };

  /* ---------------- UI (se engancha al final del DOM) ---------------- */
  function injectStyles() {
    if (typeof document === 'undefined' || document.getElementById('save-tools-style')) return;
    const style = document.createElement('style');
    style.id = 'save-tools-style';
    style.textContent = [
      '.save-tools{margin-top:14px;padding:12px;border:1px solid #2e3e5c;border-radius:8px;background:#111728;display:grid;gap:8px}',
      '.save-tools h3{margin:0;color:#78d8c2;font:600 13px var(--display,inherit);letter-spacing:.05em}',
      '.save-tools p{margin:0;color:#e8e2d2;opacity:.72;font-size:11px}',
      '.save-tools .save-row{display:flex;flex-wrap:wrap;gap:8px}',
      '.save-tools button{min-height:34px}',
      '.resume-modal{position:fixed;inset:0;z-index:12000;display:grid;place-items:center;padding:18px;background:rgba(8,13,26,.82)}',
      '.resume-card{width:min(430px,100%);padding:18px;border:1px solid #2e3e5c;border-radius:10px;background:#111728;color:#e8e2d2;box-shadow:0 18px 50px rgba(0,0,0,.55);display:grid;gap:12px}',
      '.resume-card h2{margin:0;color:#78d8c2;font:600 16px var(--display,inherit);letter-spacing:.06em}',
      '.resume-card p{margin:0;font-size:12px;line-height:1.45}',
      '.resume-card .resume-actions{display:flex;flex-wrap:wrap;gap:8px}',
      '.resume-card .danger{border-color:#a84e58;color:#e8b4b4}',
    ].join('');
    document.head.appendChild(style);
  }

  function showResumePrompt() {
    if (typeof document === 'undefined' || document.getElementById('resume-modal')) return;
    if (!checkpointRead()) return;
    const modal = document.createElement('div');
    modal.id = 'resume-modal';
    modal.className = 'resume-modal';
    modal.innerHTML = '<div class="resume-card" role="dialog" aria-modal="true" aria-label="Partida guardada">'
      + '<h2>PARTIDA EN PAUSA</h2>'
      + '<p>ECO conserva un checkpoint estable de tu ultima incursion:</p>'
      + '<p><b>' + checkpointSummary() + '</b></p>'
      + '<div class="resume-actions">'
      + '<button type="button" class="primary-button" id="resume-continue">Continuar partida</button>'
      + '<button type="button" class="secondary-button danger" id="resume-new">Iniciar nueva</button>'
      + '</div></div>';
    document.body.appendChild(modal);
    document.getElementById('resume-continue').addEventListener('click', () => {
      modal.remove();
      checkpointResume();
    });
    document.getElementById('resume-new').addEventListener('click', () => {
      const accepted = typeof window.confirm !== 'function'
        || window.confirm('¿Descartar la partida guardada e iniciar una nueva?');
      if (!accepted) return;
      modal.remove();
      // Solo descarta el checkpoint; los desbloqueos globales no se tocan.
      checkpointClear();
    });
  }

  function injectSettingsTools() {
    const panel = document.getElementById('panel-content');
    if (!panel || panel.querySelector('.save-tools')) return;
    if (!panel.querySelector('[data-action="back-settings"]')) return;
    const block = document.createElement('div');
    block.className = 'save-tools';
    block.innerHTML = '<h3>PROGRESO PERSISTENTE</h3>'
      + '<p>Exporta tu perfil a un archivo o recuperalo en otro equipo.</p>'
      + '<div class="save-row"><button type="button" class="secondary-button" id="save-export">Exportar progreso</button>'
      + '<button type="button" class="secondary-button" id="save-import">Importar progreso</button>'
      + '<input id="save-import-file" type="file" accept="application/json,.json" hidden></div>';
    // Cerca del inicio del panel para que se vea sin bajar toda la pagina.
    const head = panel.querySelector('.section-head');
    if (head && head.nextSibling) panel.insertBefore(block, head.nextSibling);
    else panel.insertBefore(block, panel.firstChild);
    document.getElementById('save-export').addEventListener('click', () => { downloadSave(); });
    const file = document.getElementById('save-import-file');
    document.getElementById('save-import').addEventListener('click', () => file.click());
    file.addEventListener('change', () => {
      const chosen = file.files && file.files[0];
      if (!chosen) return;
      const reader = new FileReader();
      reader.onload = () => {
        const ok = typeof window.confirm !== 'function' || window.confirm('Importar el progreso reemplazara tu guardado actual. Continuar?');
        if (!ok) return;
        const result = importSave(String(reader.result || ''));
        if (!result.ok) { window.alert('No se pudo importar: ' + result.error); return; }
        window.location.reload();
      };
      reader.readAsText(chosen);
    });
  }

  function injectPauseTools() {
    const panel = document.getElementById('panel-content');
    if (!panel || panel.querySelector('#save-exit-button')) return;
    const resume = panel.querySelector('[data-action="resume"]');
    if (!resume) return;
    const row = resume.parentElement;
    if (!row) return;
    const button = document.createElement('button');
    button.type = 'button';
    button.id = 'save-exit-button';
    button.className = 'secondary-button';
    button.textContent = 'Guardar y salir';
    button.addEventListener('click', () => {
      checkpointSave('manual');
      const menuButton = panel.querySelector('[data-action="menu"]');
      if (menuButton) menuButton.click();
    });
    row.appendChild(button);
  }

  function watchDom() {
    if (typeof document === 'undefined') return;
    injectStyles();
    const observer = new MutationObserver(() => {
      injectSettingsTools();
      injectPauseTools();
    });
    observer.observe(document.body, { childList: true, subtree: true });
    injectSettingsTools();
    injectPauseTools();
    // En Tauri se espera a hidratar desde disco antes de ofrecer la reanudacion.
    if (hydratedFromDisk) showResumePrompt();
  }

  /* ---------------- vigilante de checkpoints ---------------- */
  let lastNode = -1;
  let lastBoss = false;
  let lastGuardian = false;

  function checkpointWatch() {
    if (!memoryWriteAllowed()) {
      if (typeof requestAnimationFrame === 'function') requestAnimationFrame(checkpointWatch);
      return;
    }
    const state = NK.state;
    if (state && state.mode === 'playing' && localPlayer()) {
      const node = state.nodeIndex;
      const boss = !!state.boss;
      const guardian = !!state.miniboss;
      if (node !== lastNode) checkpointSave('node');
      else if (lastBoss && !boss) checkpointSave('post-boss');
      else if (lastGuardian && !guardian) checkpointSave('post-guardian');
      lastNode = node;
      lastBoss = boss;
      lastGuardian = guardian;
    } else if (state && !state.weekly && (state.mode === 'over' || state.mode === 'win')) {
      checkpointClear();
      lastNode = -1;
    } else if (state && (state.mode === 'over' || state.mode === 'win' || state.mode === 'menu')) {
      lastNode = -1;
    }
    if (typeof requestAnimationFrame === 'function') requestAnimationFrame(checkpointWatch);
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', watchDom);
    else watchDom();
  }
  if (typeof requestAnimationFrame === 'function') requestAnimationFrame(checkpointWatch);
})(window.NK = window.NK || {});
