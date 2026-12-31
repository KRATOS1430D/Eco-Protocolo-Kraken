/* F1: cliente WebSocket opt-in. Sin parametro mp, este modulo no hace nada. */
(function (NK) {
  'use strict';

  if (!NK.BUILD) NK.BUILD = { id: 'source-dev', hash: 'source-dev', dirty: true };
  const state = NK.state;
  const qp = new URLSearchParams(window.location.search || '');
  /* Unica constante a cambiar cuando Render asigne la URL publica. */
  const DEFAULT_RELAY_URL = 'wss://eco-protocolo-kraken.onrender.com';
  function normalizeRelayUrl(value) {
    const raw = String(value || '').trim();
    if (!raw) return DEFAULT_RELAY_URL;
    if (raw.indexOf('https://') === 0) return 'wss://' + raw.slice(8);
    if (raw.indexOf('http://') === 0) return 'ws://' + raw.slice(7);
    return raw;
  }
  function isLocalRelay(url) {
    return /^wss?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?/i.test(String(url || ''));
  }
  /* Deriva la URL HTTP del health check a partir del WebSocket configurado. */
  function healthUrlFor(relayUrl) {
    const raw = normalizeRelayUrl(relayUrl);
    try {
      const parsed = new URL(raw);
      parsed.protocol = parsed.protocol === 'wss:' ? 'https:' : 'http:';
      return parsed.origin + '/health';
    } catch (e) { return null; }
  }
  function roomCodeFromQuery(search) {
    try {
      const raw = new URLSearchParams(search || '').get('room') || '';
      return raw.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
    } catch (e) { return ''; }
  }
  function pingTone(ms) {
    const value = Number(ms);
    if (!Number.isFinite(value) || value <= 0) return 'unknown';
    if (value < 90) return 'mint';
    if (value <= 180) return 'bronze';
    return 'coral';
  }
  /* Backoff de reconexion del invitado: 1 s, 2 s, 4 s; despues se rinde. */
  const RECONNECT_DELAYS = [1000, 2000, 4000];
  function reconnectDelay(attempt) {
    const index = Math.max(0, Math.round(Number(attempt) || 0));
    return index < RECONNECT_DELAYS.length ? RECONNECT_DELAYS[index] : null;
  }
  /* Interpolacion de posiciones remotas: lerp acotado por dt, con snap si el
     salto supera 160 px (respawn, teletransporte o correccion fuerte). */
  const REMOTE_SNAP_DISTANCE = 160;
  function interpolateRemotePoint(from, to, dt, snapDistance) {
    const a = from || { x: 0, y: 0 };
    const b = to || a;
    const dx = (Number(b.x) || 0) - (Number(a.x) || 0);
    const dy = (Number(b.y) || 0) - (Number(a.y) || 0);
    const limit = Number.isFinite(snapDistance) ? snapDistance : REMOTE_SNAP_DISTANCE;
    if (Math.hypot(dx, dy) > limit) return { x: b.x, y: b.y };
    const blend = Math.min(1, Math.max(0.08, Math.max(0, Number(dt) || 0) * 12));
    return { x: a.x + dx * blend, y: a.y + dy * blend };
  }

  /* Telemetria tactica: pulso de radar y micro-transmisiones de cabina. */
  const TELEMETRY_COOLDOWN_MS = 1500;
  const TELEMETRY_PULSE_MS = 1200;
  const WAKE_MS = 600;
  const CABIN_COOLDOWN_MS = 12000;
  const CABIN_DURATION_MS = 1600;
  const CABIN_TRANSMISSIONS = {
    revive: { portrait: 'p18', text: 'Enlace recuperado. Mantén la línea.' },
    fury: { portrait: 'p07', text: 'Picos de señal… cuidado con el barrido.' },
    lowHull: { portrait: 'p10', text: 'Casco al límite. Aguanta.' },
  };
  /* Emotes de Sala de Espera: solo se envian por telemetria mientras se espera. */
  const EMOTE_CATALOG = [
    { id: 'water', text: 'Me voy a por agua, no le den a Iniciar.', portrait: 'p21' },
    { id: 'trust', text: 'Confío en ti (mentira).', portrait: 'p20' },
    { id: 'lag', text: 'Si morimos es lag del server.', portrait: 'p08' },
    { id: 'skill', text: 'Skill issue detectado.', portrait: 'p24' },
    { id: 'serious', text: 'Modo serio: ON.', portrait: 'p22' },
    { id: 'carry', text: 'Carry me, pls.', portrait: 'p16' },
  ];
  const EMOTE_COOLDOWN_MS = 2000;
  function emoteCatalog() { return EMOTE_CATALOG.map((entry) => ({ id: entry.id, text: entry.text })); }
  function readyLabel(players, id) {
    const entry = (players || []).find((item) => item && item.id === id);
    return entry && entry.ready ? 'LISTO' : 'EN ESPERA';
  }
  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  }
  const relayWarmAt = new Map();
  /* Pre-calentamiento silencioso de Render: GET /health con timeout corto.
     No repite en 30 s ni para relays locales. Nunca lanza ni escribe errores. */
  function warmRelay(url) {
    const relay = normalizeRelayUrl(url || remoteUrl);
    if (isLocalRelay(relay)) return false;
    const health = healthUrlFor(relay);
    if (!health) return false;
    const now = Date.now();
    if (relayWarmAt.has(health) && now - relayWarmAt.get(health) < 30000) return false;
    relayWarmAt.set(health, now);
    try {
      const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const timer = controller ? setTimeout(() => controller.abort(), 4000) : null;
      fetch(health, { method: 'GET', mode: 'cors', cache: 'no-store', signal: controller ? controller.signal : undefined })
        .catch(() => {})
        .finally(() => { if (timer) clearTimeout(timer); });
    } catch (e) { /* silencioso por diseno */ }
    return true;
  }
  function inviteUrl(code, relayUrl) {
    const room = String(code || client.room || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
    try {
      const url = new URL(window.location.href);
      const params = new URLSearchParams();
      if (room) params.set('room', room);
      const relay = normalizeRelayUrl(relayUrl || remoteUrl);
      // El relay solo viaja si no es el valor por defecto.
      if (relay && relay !== DEFAULT_RELAY_URL) params.set('relay', relay);
      url.search = params.toString();
      url.hash = '';
      return url.toString();
    } catch (e) { return ''; }
  }

  function telemetryReady(now) {
    const at = Number.isFinite(Number(now)) ? Number(now) : nowMs();
    return at - (client.lastTelemetryAt || 0) >= TELEMETRY_COOLDOWN_MS;
  }

  function addTelemetryPulse(kind, x, y, owner) {
    const born = Number(NK.state && NK.state.time) || 0;
    client.telemetryPulses.push({
      kind: kind === 'safe' ? 'safe' : 'alert',
      x: Number(x) || 0, y: Number(y) || 0,
      owner: owner || null,
      born,
      duration: TELEMETRY_PULSE_MS / 1000,
    });
    if (client.telemetryPulses.length > 12) client.telemetryPulses.shift();
  }

  function addWakeTrail(playerId, kind) {
    if (!playerId) return;
    client.wakeTrails.set(playerId, { kind: kind === 'safe' ? 'safe' : 'alert', until: nowMs() + WAKE_MS });
  }

  /* Envia el pulso por WebSocket con cooldown de 1.5 s. Devuelve false si no
     toca o no hay conexion. */
  function sendTelemetry(kind, x, y, extra) {
    if (!client.socket || client.socket.readyState !== WebSocket.OPEN) return false;
    const emote = kind === 'emote' ? String((extra && extra.emote) || '') : '';
    if (kind === 'emote' && !EMOTE_CATALOG.some((entry) => entry.id === emote)) return false;
    const now = nowMs();
    const cooldown = emote ? EMOTE_COOLDOWN_MS : TELEMETRY_COOLDOWN_MS;
    const last = emote ? client.lastEmoteAt : client.lastTelemetryAt;
    if (now - last < cooldown) return false;
    const payload = { kind: emote ? 'emote' : (kind === 'safe' ? 'safe' : 'alert'), x: Math.round(Number(x) || 0), y: Math.round(Number(y) || 0) };
    if (emote) payload.emote = emote;
    if (emote) client.lastEmoteAt = now; else client.lastTelemetryAt = now;
    client.socket.send(JSON.stringify(message('telemetry', payload)));
    if (emote) {
      addEmoteFeed(emote, client.playerId);
    } else {
      addTelemetryPulse(payload.kind, payload.x, payload.y, client.playerId);
      addWakeTrail(client.playerId || 'local', payload.kind);
    }
    if (NK.audio && NK.audio.sfxTelemetry) NK.audio.sfxTelemetry(payload.kind);
    return true;
  }

  function addEmoteFeed(id, playerId) {
    const entry = EMOTE_CATALOG.find((item) => item.id === id);
    if (!entry) return;
    client.emoteFeed.push({ id, playerId, text: entry.text, portrait: entry.portrait, until: nowMs() + 3000 });
    if (client.emoteFeed.length > 6) client.emoteFeed.shift();
    renderEmoteFeed();
  }

  function renderEmoteFeed() {
    const el = typeof document !== 'undefined' && document.querySelector ? document.querySelector('[data-mp-emotes]') : null;
    const now = nowMs();
    client.emoteFeed = client.emoteFeed.filter((entry) => entry.until > now);
    if (!el) return;
    el.innerHTML = client.emoteFeed.map((entry) => {
      const who = (client.roomPlayers || []).find((pilot) => pilot && pilot.id === entry.playerId);
      const name = (who && who.displayName) || 'PILOTO';
      const url = NK.scenes && NK.scenes.portraitUrl ? NK.scenes.portraitUrl(entry.portrait, false) : '';
      return '<div class="mp-emote"><img src="' + (url || 'assets/portraits/speakers/impresion.webp') + '" alt="" onerror="this.onerror=null;this.src=&#39;assets/portraits/speakers/impresion.webp&#39;"><span><b>' + esc(name) + '</b> ' + entry.text + '</span></div>';
    }).join('');
  }

  function receiveTelemetry(packet) {
    const payload = (packet && packet.payload) || {};
    if (packet && packet.playerId && packet.playerId === client.playerId) return; // ya se pinto al enviar
    if (payload.kind === 'emote') {
      addEmoteFeed(String(payload.emote || ''), packet && packet.playerId);
      if (NK.audio && NK.audio.sfxTelemetry) NK.audio.sfxTelemetry('emote');
      return;
    }
    const kind = payload.kind === 'safe' ? 'safe' : 'alert';
    const x = Number(payload.x) || 0;
    const y = Number(payload.y) || 0;
    addTelemetryPulse(kind, x, y, packet && packet.playerId);
    addWakeTrail(packet && packet.playerId, kind);
    if (NK.audio && NK.audio.sfxTelemetry) NK.audio.sfxTelemetry(kind);
  }

  /* Purga Sincronizada Co-op: eco_ready solo por cambio de estado (nunca por frame)
     y eco_purge_trigger al disparar Purga al 100%. */
  function sendEcoReady(ready) {
    const next = !!ready;
    if (client.lastEcoReadySent === next) return false;
    client.lastEcoReadySent = next;
    if (!client.socket || client.socket.readyState !== 1) return false;
    client.socket.send(JSON.stringify(message('eco_ready', { ready: next })));
    return true;
  }

  function sendEcoPurgeTrigger() {
    if (!client.socket || client.socket.readyState !== 1) return false;
    client.socket.send(JSON.stringify(message('eco_purge_trigger', { at: Date.now() })));
    return true;
  }

  function receiveEcoSignal(packet) {
    if (!packet || (packet.playerId && packet.playerId === client.playerId)) return;
    if (packet.type === 'eco_ready') {
      if (NK.state) NK.state.coopPartnerEcoReady = !!(packet.payload && packet.payload.ready);
      if (NK.ui && NK.ui.updateHUD) NK.ui.updateHUD();
    } else if (packet.type === 'eco_purge_trigger') {
      if (NK.entities && typeof NK.entities.onPartnerEcoPurgeTrigger === 'function') {
        NK.entities.onPartnerEcoPurgeTrigger(packet.playerId);
      }
    }
  }

  function cabinReady(now) {
    const at = Number.isFinite(Number(now)) ? Number(now) : nowMs();
    return at - (client.lastCabinAt || 0) >= CABIN_COOLDOWN_MS;
  }

  function ensureCabinBox() {
    if (client.cabinBox) return client.cabinBox;
    if (!document || typeof document.createElement !== 'function' || !document.body) return null;
    const box = document.createElement('div');
    box.id = 'cabin-transmission';
    box.style.cssText = 'position:fixed;right:14px;top:34%;z-index:6;display:flex;align-items:center;gap:8px;max-width:min(320px,46vw);padding:7px 9px;border:1px solid #2e3e5c;border-radius:8px;background:rgba(8,13,26,.92);color:#e8e2d2;font:12px/1.35 "Segoe UI Variable","Inter",system-ui,sans-serif;pointer-events:none;';
    document.body.appendChild(box);
    client.cabinBox = box;
    return box;
  }

  /* Micro-transmision de cabina: 1.6 s en pantalla, cooldown global de 12 s. */
  function cabinTransmission(kind) {
    if (!(NK.state && (NK.state.multiplayerActive || NK.state.multiplayerSession))) return false;
    const entry = CABIN_TRANSMISSIONS[kind];
    if (!entry || !cabinReady()) return false;
    client.lastCabinAt = nowMs();
    const box = ensureCabinBox();
    if (box) {
      const half = typeof window !== 'undefined' && window.innerWidth < 760;
      const url = NK.scenes && NK.scenes.portraitUrl ? NK.scenes.portraitUrl(entry.portrait, half) : '';
      const portrait = url || 'assets/portraits/speakers/impresion.webp';
      box.innerHTML = '<img src="' + portrait + '" alt="" style="width:42px;height:42px;object-fit:cover;border:1px solid #2e3e5c;border-radius:6px;background:#080d1a" onerror="this.onerror=null;this.src=&#39;assets/portraits/speakers/impresion.webp&#39;">'
        + '<div><span style="display:block;font-size:11px;letter-spacing:.06em;color:#78d8c2">IMPRESIÓN</span><p style="margin:2px 0 0">' + entry.text + '</p></div>';
      box.hidden = false;
      clearTimeout(client.cabinTimer);
      client.cabinTimer = setTimeout(() => { box.hidden = true; }, CABIN_DURATION_MS);
      if (client.cabinTimer && typeof client.cabinTimer.unref === 'function') client.cabinTimer.unref();
    }
    return true;
  }
  let remoteUrl = normalizeRelayUrl(qp.get('relay') || qp.get('mpServer') || DEFAULT_RELAY_URL);
  const difficultyParam = qp.get('difficulty') || qp.get('mpDifficulty');
  const requestedDifficulty = NK.DIFF_ORDER && NK.DIFF_ORDER.includes(difficultyParam) ? difficultyParam : null;
  const client = {
    socket: null,
    room: null,
    playerId: null,
    resumeToken: null,
    role: null,
    buildId: (NK.BUILD && NK.BUILD.id) || 'source-dev',
    sequence: 0,
    inputSequence: 0,
    clientTick: 0,
    active: false,
    reconnectTimer: null,
    connectStartedAt: 0,
    connectTimer: null,
    overlay: null,
    targets: new Map(),
    serverTick: 0,
    serverTickAtMs: 0,
    rttMs: 0,
    pingTimer: null,
    hostTick: 0,
    hostAccumulator: 0,
    lastSnapshotSentAt: 0,
    remotePlayerIds: new Set(),
    roomPlayers: [],
    maxPlayers: 4,
    difficulty: requestedDifficulty || 'contencion',
    statusText: 'Desconectado',
    statusTone: '',
    visibilityPaused: false,
    presentedPhase: null,
    presentedRoute: null,
    audioScene: null,
    audioPhase: 0,
    audioSilence: false,
    guardianTell: false,
    guardianId: null,
    lastBossPhase: null,
    countdownRemaining: 0,
    countdownTotal: 0,
    countdownEl: null,
    pauseNotice: null,
    lastFullRequestAt: 0,
    silenceBeat: 0,
    reconnectAttempt: 0,
    reconnecting: false,
    telemetryPulses: [],
    wakeTrails: new Map(),
    lastTelemetryAt: 0,
    lastCabinAt: 0,
    cabinBox: null,
    cabinTimer: null,
    waiting: false,
    lastEmoteAt: 0,
    emoteFeed: [],
    lobby: { x: .5, y: .72, dash: 0 },
  };
  const entityIds = new WeakMap();
  let nextEntityId = 1;

  function nowMs() {
    return (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
  }

  function currentBuildId() {
    return (NK.BUILD && (NK.BUILD.id || NK.BUILD.hash)) || 'source-dev';
  }

  function estimateServerTick() {
    if (!client.serverTickAtMs) return client.serverTick;
    const elapsedTicks = Math.max(0, nowMs() - client.serverTickAtMs) * 60 / 1000;
    const halfRttTicks = Math.max(0, client.rttMs) * 30 / 1000;
    return Math.max(0, Math.round(client.serverTick + elapsedTicks + halfRttTicks));
  }

  function message(type, payload, room, playerId) {
    return { v: 1, type, id: 'c-' + (++client.sequence), room: room || client.room || '------', playerId: playerId || client.playerId || 'pending', clientTick: client.clientTick, payload: payload || {} };
  }

  function updatePingUI() {
    const rtt = Math.max(0, Math.round(Number(client.rttMs) || 0));
    const label = rtt > 0 ? 'PING ' + rtt + ' ms' : 'PING --';
    const tone = rtt > 0 ? pingTone(rtt) : 'unknown';
    const apply = (el) => { if (!el) return; el.textContent = label; el.dataset.tone = tone; };
    if (client.overlay) apply(client.overlay.querySelector('[data-mp-ping]'));
    const panel = document.getElementById('panel-content');
    if (panel && typeof panel.querySelector === 'function') apply(panel.querySelector('[data-mp-ping]'));
  }

  function stopConnectClock() {
    if (client.connectTimer) { clearInterval(client.connectTimer); client.connectTimer = null; }
  }

  /* Reloj visible mientras se abre el WebSocket remoto. Pasados 3 s el texto
     explica que Render esta despertando. */
  function startConnectClock() {
    stopConnectClock();
    if (isLocalRelay(remoteUrl)) return;
    client.connectStartedAt = Date.now();
    const tick = () => {
      const elapsed = Math.max(0, Math.round((Date.now() - client.connectStartedAt) / 1000));
      if (elapsed > 3) show('Despertando servidor en la nube… (puede tardar 30–50 s) · ' + elapsed + ' s', 'wait');
      else show('Conectando al servidor… ' + elapsed + ' s', 'wait');
    };
    tick();
    client.connectTimer = setInterval(tick, 1000);
  }

  function syncLobbyUI() {
    const panel = document.getElementById('panel-content');
    if (!panel || typeof panel.querySelector !== 'function') return;
    const statusEl = panel.querySelector('[data-mp-status]');
    if (!statusEl) return;
    statusEl.textContent = client.statusText || 'Desconectado';
    statusEl.dataset.tone = client.statusTone || '';
    const campaignEl = panel.querySelector('[data-mp-campaign]');
    if (campaignEl) {
      if (client.room) {
        const diff = NK.DIFFICULTIES && NK.DIFFICULTIES[client.difficulty];
        const diffLabel = (diff && diff.label) || String(client.difficulty || 'CONTENCION').toUpperCase();
        const roleLabel = client.role === 'host' ? 'ANFITRION' : 'INVITADO';
        const count = client.roomPlayers.length || 1;
        campaignEl.textContent = 'SALA ' + client.room + ' · ' + roleLabel + ' · ' + diffLabel + ' · ' + count + '/' + client.maxPlayers;
      } else {
        campaignEl.textContent = 'Esperando sala';
      }
    }
    const groupEl = panel.querySelector('[data-mp-group]');
    if (groupEl) {
      if (client.roomPlayers.length) {
        groupEl.textContent = client.roomPlayers.map((entry, idx) => {
          const shipDef = NK.SHIPS && NK.SHIPS[entry.ship];
          const shipName = (shipDef && shipDef.name) || String(entry.ship || 'BRÚJULA').toUpperCase();
          const role = entry.role === 'host' ? 'ANFITRION' : 'PILOTO';
          return 'P' + (idx + 1) + ' (' + role + ') · ' + shipName;
        }).join(' | ');
      } else {
        groupEl.textContent = 'Sin pilotos conectados';
      }
    }
    const codeInput = document.getElementById('coop-code');
    if (codeInput && client.room) codeInput.value = client.room;
    const readyList = panel.querySelector('[data-mp-ready-list]');
    if (readyList) {
      readyList.innerHTML = (client.roomPlayers.length
        ? client.roomPlayers.map((entry) => '<div class="mp-ready"><b>' + esc(entry.displayName || entry.id) + '</b><span class="' + (entry.ready ? 'ready' : 'wait') + '">' + (entry.ready ? 'LISTO' : 'EN ESPERA') + '</span></div>').join('')
        : '<div class="mp-ready"><span class="wait">Sin pilotos</span></div>');
    }
    const readyButton = panel.querySelector('[data-action="coop-ready"]');
    if (readyButton) readyButton.textContent = readyLabel(client.roomPlayers, client.playerId) === 'LISTO' ? 'CANCELAR LISTO' : 'ESTOY LISTO';
    renderEmoteFeed();
    updatePingUI();
  }

  function show(text, tone) {
    client.statusText = text || 'Desconectado';
    client.statusTone = tone || '';
    syncLobbyUI();
    if (!client.overlay) return;
    const status = client.overlay.querySelector('[data-mp-status]');
    if (status) { status.textContent = text; status.dataset.tone = tone || ''; }
  }

  /* Recuperacion de un delta perdido: en vez de quedarse congelado, el
     invitado pide un snapshot completo. El servidor lo sirve del ultimo
     payload del anfitrion sin esperar reconexion. */
  function requestFullSnapshot() {
    if (!client.socket || client.socket.readyState !== WebSocket.OPEN) return false;
    const now = nowMs();
    if (client.lastFullRequestAt && now - client.lastFullRequestAt < 1500) return false;
    client.lastFullRequestAt = now;
    client.socket.send(JSON.stringify(message('snapshot.request', {
      lastServerTick: client.snapshot ? client.snapshot.serverTick : 0,
    })));
    return true;
  }

  function stopReconnect() {
    clearTimeout(client.reconnectTimer);
    client.reconnectTimer = null;
    client.reconnecting = false;
  }

  /* Reintentos del invitado con backoff 1/2/4 s. Se cancela al salir o cerrar
     el panel; el anfitrion no se reconecta solo porque su salida cierra la sala. */
  function scheduleReconnect() {
    if (client.role !== 'guest' || !client.room || !client.playerId || !client.resumeToken) return false;
    const delay = reconnectDelay(client.reconnectAttempt);
    if (delay == null) {
      client.reconnecting = false;
      show('No se pudo reconectar. Vuelve a unirte a la sala.', 'error');
      return false;
    }
    const attempt = client.reconnectAttempt + 1;
    client.reconnecting = true;
    show('Reconectando… (intento ' + attempt + '/3)', 'wait');
    clearTimeout(client.reconnectTimer);
    client.reconnectTimer = setTimeout(() => {
      client.reconnectAttempt = attempt;
      connectResume();
    }, delay);
    return true;
  }

  function ensurePauseNotice() {
    if (client.pauseNotice) return client.pauseNotice;
    if (!document || typeof document.createElement !== 'function' || !document.body) return null;
    const el = document.createElement('div');
    el.id = 'mp-pause-notice';
    el.style.cssText = 'position:fixed;left:50%;top:16%;transform:translateX(-50%);z-index:10002;padding:10px 18px;border:1px solid #78d8c2;border-radius:8px;background:rgba(17,23,40,.94);color:#e8e2d2;font:600 14px Cascadia Mono,Consolas,monospace;letter-spacing:.04em;text-align:center;';
    document.body.appendChild(el);
    client.pauseNotice = el;
    return el;
  }

  function showPauseNotice(paused, reason) {
    if (!paused) {
      if (client.pauseNotice && typeof client.pauseNotice.remove === 'function') client.pauseNotice.remove();
      client.pauseNotice = null;
      return;
    }
    const el = ensurePauseNotice();
    if (!el) return;
    el.textContent = reason === 'reanudando' ? 'REANUDANDO LA PARTIDA...' : 'PARTIDA EN PAUSA POR EL ANFITRIÓN';
    el.hidden = false;
  }

  /* Cuenta atras visual del inicio: congela la simulacion con
     state.multiplayerPaused durante countdownMs y la libera al llegar a 0. */
  function ensureCountdown() {
    if (client.countdownEl) return client.countdownEl;
    if (!document || typeof document.createElement !== 'function' || !document.body) return null;
    const el = document.createElement('div');
    el.id = 'mp-countdown';
    el.style.cssText = 'position:fixed;inset:0;display:flex;align-items:center;justify-content:center;z-index:10001;pointer-events:none;font:700 72px Cascadia Mono,Consolas,monospace;color:#78d8c2;text-shadow:0 0 24px rgba(120,216,194,.65);';
    document.body.appendChild(el);
    client.countdownEl = el;
    return el;
  }

  function renderCountdown() {
    const el = ensureCountdown();
    if (!el) return;
    const total = Math.max(.1, client.countdownTotal || 1.5);
    const beat = total / 3;
    const value = client.countdownRemaining > 0 ? Math.max(1, Math.ceil(client.countdownRemaining / beat)) : 0;
    el.textContent = value > 0 ? String(value) : '';
    el.hidden = value <= 0;
  }

  function startCountdown(ms) {
    const total = Math.max(300, Math.min(5000, Number(ms) || 1500)) / 1000;
    client.countdownTotal = total;
    client.countdownRemaining = total;
    state.multiplayerPaused = true;
    renderCountdown();
    return total;
  }

  function tickCountdown(dt) {
    if (!(client.countdownRemaining > 0)) return false;
    client.countdownRemaining = Math.max(0, client.countdownRemaining - Math.max(0, Number(dt) || 0));
    renderCountdown();
    if (client.countdownRemaining <= 0) {
      state.multiplayerPaused = false;
      if (client.countdownEl && typeof client.countdownEl.remove === 'function') client.countdownEl.remove();
      client.countdownEl = null;
      return false;
    }
    return true;
  }

  function stopWithError(code) {
    client.active = false;
    client.waiting = false;
    stopConnectClock();
    stopReconnect();
    clearInterval(client.inputTimer); client.inputTimer = null;
    clearInterval(client.pingTimer); client.pingTimer = null;
    show('Error: ' + code, 'error');
    if (client.socket) client.socket.close();
  }

  /* Vidas iniciales de un piloto remoto: misma regla que startPlayer
     (una sola vida en CERO; si no, vidas de la dificultad mas el
     modificador de la nave). */
  function startLivesFor(shipKey) {
    const diff = state.diff || (NK.DIFFICULTIES && NK.DIFFICULTIES[client.difficulty]) || null;
    if (!diff) return 3;
    if (diff.oneLife) return 1;
    const ship = NK.SHIPS && NK.SHIPS[shipKey];
    const mod = ship && Number.isFinite(Number(ship.lifeMod)) ? Number(ship.lifeMod) : 0;
    const max = NK.MAX_LIVES || 4;
    return Math.max(1, Math.min(max, (Number(diff.lives) || 3) + mod));
  }

  function ensurePlayers(entries) {
    client.roomPlayers = entries || client.roomPlayers || [];
    if (!Array.isArray(state.player)) return;
    for (const entry of client.roomPlayers) {
      if (!entry || entry.id === client.playerId || state.player.some((player) => player && player.id === entry.id)) continue;
      const shipKey = entry.ship || 'vega';
      const initialShield = NK.entities && NK.entities.initialShieldFor
        ? NK.entities.initialShieldFor(shipKey, state.diff && state.diff.key) : 0;
      const remote = { id: entry.id, x: state.W * .58, y: state.H - 150, vx: 0, vy: 0, r: 14, shield: initialShield, lives: startLivesFor(shipKey), invuln: 0.85, alive: true, shipKey, input: { moveX: 0, moveY: 0, fire: false, focus: false, dash: false }, fireTimer: 0, dodgeTime: 0 };
      state.player.push(remote);
      client.remotePlayerIds.add(remote.id);
    }
    if (NK.players && NK.players.attachLegacyAliases) NK.players.attachLegacyAliases(state.player);
  }

  function removeRemotePlayer(playerId) {
    if (!playerId || playerId === client.playerId || !Array.isArray(state.player)) return;
    const index = state.player.findIndex((player) => player && player.id === playerId);
    if (index >= 0) {
      state.player.splice(index, 1);
      if (Array.isArray(state.playerInputs)) state.playerInputs.splice(index, 1);
      if (NK.players && NK.players.attachLegacyAliases) NK.players.attachLegacyAliases(state.player);
    }
    state.bullets = (state.bullets || []).filter((bullet) => bullet.remoteOwner !== playerId);
    client.targets.delete(playerId);
    client.remotePlayerIds.delete(playerId);
  }

  function syncPlayers(entries) {
    const list = entries || [];
    const ids = new Set(list.map((entry) => entry && entry.id).filter(Boolean));
    for (const id of Array.from(client.remotePlayerIds)) if (!ids.has(id)) removeRemotePlayer(id);
    ensurePlayers(list);
    syncLobbyUI();
  }

  function applyRemoteInput(packet) {
    if (!packet || client.role !== 'host') return;
    ensurePlayers(client.roomPlayers);
    const index = Array.isArray(state.player) ? state.player.findIndex((player) => player && player.id === packet.playerId) : -1;
    if (index < 0) return;
    if (NK.players && NK.players.setInput) NK.players.setInput(index, packet.payload || {});
  }

  /* El invitado pide una bifurcacion de ruta; el anfitrion la ejecuta con el
     director real y el siguiente snapshot devuelve la campana a 'playing'. */
  function chooseRoute(choice) {
    if (client.role !== 'guest' || !client.socket || client.socket.readyState !== WebSocket.OPEN) return false;
    client.socket.send(JSON.stringify(message('route.choose', { choice })));
    return true;
  }

  function chooseRelic(replaceIndex) {
    if (client.role !== 'guest' || !client.socket || client.socket.readyState !== WebSocket.OPEN) return false;
    if (replaceIndex !== 'discard' && replaceIndex !== 0 && replaceIndex !== 1) return false;
    client.socket.send(JSON.stringify(message('relic.choose', { replaceIndex })));
    return true;
  }

  function applyRemoteRoute(packet) {
    if (!packet || client.role !== 'host') return false;
    const choice = packet.payload && packet.payload.choice;
    if (state.mode !== 'route' || !state.pendingRoute) return false;
    if (!NK.director || typeof NK.director.chooseRoute !== 'function') return false;
    return !!NK.director.chooseRoute(choice);
  }

  function applyRemoteRelicChoice(packet) {
    if (!packet || client.role !== 'host' || state.mode !== 'relic-choice') return false;
    const replaceIndex = packet.payload && packet.payload.replaceIndex;
    return !!(NK.relics && NK.relics.choose(replaceIndex));
  }

  function setPaused(paused, reason) {
    state.multiplayerPaused = !!paused;
    state.multiplayerPauseReason = reason || '';
    if (client.role === 'guest') showPauseNotice(!!paused, reason);
    if (paused) show('Sala pausada' + (reason ? ' / ' + reason : ''), 'wait');
    else show('Sala sincronizada', 'ok');
  }

  /* Pausa manual del anfitrion (menu de pausa). Viaja como room.pause y el
     relay responde room.paused / room.resuming / room.resumed a todos. */
  function hostPause(paused, reason) {
    if (client.role !== 'host' || !client.socket || client.socket.readyState !== WebSocket.OPEN) return false;
    client.socket.send(JSON.stringify(message('room.pause', {
      paused: !!paused,
      reason: reason || (paused ? 'host-menu' : 'host-resume'),
    })));
    return true;
  }

  function overlayTitle() {
    const diff = NK.DIFFICULTIES && NK.DIFFICULTIES[client.difficulty];
    return 'CO-OP / CAMPAÑA ' + ((diff && diff.label) || String(client.difficulty || 'CONTENCION').toUpperCase());
  }

  function refreshOverlayTitle() {
    const title = client.overlay && client.overlay.querySelector('[data-mp-title]');
    if (!title) return;
    const icon = client.role === 'guest' ? 'assets/sprites/ui/coop-guest.webp' : 'assets/sprites/ui/coop-host.webp';
    title.innerHTML = '<img src="' + icon + '" alt="" width="16" height="16" style="vertical-align:-3px;margin-right:6px;image-rendering:pixelated">' + overlayTitle();
  }

  function ensureOverlay() {
    if (client.overlay) return client.overlay;
    const root = document.createElement('div');
    root.id = 'mp-f1-panel';
    root.style.cssText = 'position:fixed;z-index:10000;bottom:14px;left:14px;min-width:220px;max-width:290px;padding:8px 10px;background:rgba(17,23,40,.92);border:1px solid #78d8c2;border-radius:8px;color:#e8e2d2;font:12px Cascadia Mono,Consolas,monospace;';
    root.innerHTML = '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px"><div style="display:flex;align-items:center;gap:8px;min-width:0"><div data-mp-title style="color:#78d8c2;font-weight:600">' + overlayTitle() + '</div><span data-mp-ping class="mp-ping" data-tone="unknown">PING --</span></div><button type="button" data-mp-toggle title="Contraer/expandir panel CO-OP" style="background:#182238;color:#78d8c2;border:1px solid #496075;border-radius:4px;padding:0 6px;cursor:pointer;line-height:1.3">-</button></div><div data-mp-body style="margin-top:6px"><div data-mp-status>Desconectado</div><div data-mp-campaign style="margin-top:4px;color:#d1b878">Esperando sala</div><div data-mp-group style="margin-top:4px"></div><div data-mp-route style="display:none;margin-top:6px"><div style="color:#c66c68;margin-bottom:4px">RUTA COMPARTIDA</div><button data-mp-route-safe>SEGURA</button><button data-mp-route-risk>RIESGO</button></div><div style="display:flex;gap:6px;margin-top:6px"><input data-mp-code maxlength="6" placeholder="CODIGO" style="width:86px;background:#111728;color:#e8e2d2;border:1px solid #59657a;padding:3px 4px;text-transform:uppercase"><button data-mp-join>UNIR</button><button data-mp-stop>PARAR</button></div></div>';
    document.body.appendChild(root);
    const body = root.querySelector('[data-mp-body]');
    const toggleBtn = root.querySelector('[data-mp-toggle]');
    toggleBtn.addEventListener('click', () => {
      const collapsed = body.style.display === 'none';
      body.style.display = collapsed ? 'block' : 'none';
      toggleBtn.textContent = collapsed ? '-' : '+';
    });
    root.querySelector('[data-mp-join]').addEventListener('click', () => join(root.querySelector('[data-mp-code]').value));
    root.querySelector('[data-mp-stop]').addEventListener('click', stop);
    root.querySelector('[data-mp-route-safe]').addEventListener('click', () => sendRouteChoice('safe'));
    root.querySelector('[data-mp-route-risk]').addEventListener('click', () => sendRouteChoice('risk'));
    client.overlay = root;
    if (!state.multiplayerActive && document.getElementById('coop-code')) root.hidden = true;
    refreshOverlayTitle();
    return root;
  }

  function connect(kind, code) {
    ensureOverlay();
    if (client.socket) client.socket.close();
    client.presentedPhase = null;
    client.presentedRoute = null;
    client.snapshot = null;
    client.buildId = currentBuildId();
    // Pre-calentamiento silencioso antes de abrir el socket remoto.
    warmRelay(remoteUrl);
    const socket = new WebSocket(remoteUrl);
    client.socket = socket;
    client.active = true;
    client.role = kind === 'host' ? 'host' : 'guest';
    if (isLocalRelay(remoteUrl)) show('Conectando ' + remoteUrl + '...', 'wait');
    else startConnectClock();
    socket.addEventListener('open', () => {
      stopConnectClock();
      if (kind === 'host') socket.send(JSON.stringify(message('room.create', { authority: 'host', buildId: client.buildId, mode: 'coop', difficulty: client.difficulty, maxPlayers: client.maxPlayers, runMode: 'campana', ship: state.shipKey || 'vega', displayName: 'P1' }, '------', 'pending')));
      else {
        const joinSpec = { authority: 'host', buildId: client.buildId, ship: state.shipKey || 'vega', displayName: 'P2' };
        if (requestedDifficulty) joinSpec.difficulty = requestedDifficulty;
        socket.send(JSON.stringify(message('room.join', joinSpec, String(code || '').toUpperCase(), 'pending')));
      }
    });
    socket.addEventListener('message', (event) => {
      let packet;
      try { packet = JSON.parse(event.data); } catch (e) { return; }
      if (packet.type === 'room.created') {
        client.room = packet.room; client.playerId = packet.playerId; client.resumeToken = packet.payload.resumeToken;
        client.waiting = true;
        if (NK.ui && NK.ui.refreshCoop) NK.ui.refreshCoop();
        client.role = 'host';
        client.maxPlayers = packet.payload.maxPlayers || client.maxPlayers;
        client.difficulty = packet.payload.difficulty || client.difficulty;
        if (packet.payload.buildId && packet.payload.buildId !== client.buildId) return stopWithError('VERSION_MISMATCH');
        refreshOverlayTitle();
        show('Sala ' + client.room + ' / esperando P2', 'ok');
        socket.send(JSON.stringify(message('room.ready', { ready: true })));
      } else if (packet.type === 'room.joined') {
        client.room = packet.room; client.playerId = packet.playerId; client.resumeToken = packet.payload.resumeToken || client.resumeToken;
        client.waiting = true;
        if (NK.ui && NK.ui.refreshCoop) NK.ui.refreshCoop();
        client.maxPlayers = packet.payload.maxPlayers || client.maxPlayers;
        client.difficulty = packet.payload.difficulty || client.difficulty;
        const selfEntry = (packet.payload.players || []).find((entry) => entry.id === client.playerId);
        client.role = (selfEntry && selfEntry.role) || client.role || 'guest';
        if (packet.payload.buildId && packet.payload.buildId !== client.buildId) return stopWithError('VERSION_MISMATCH');
        refreshOverlayTitle();
        ensurePlayers(packet.payload.players || []);
        show('Sala ' + client.room + ' / ' + packet.payload.players.length + '/' + client.maxPlayers, 'ok');
        socket.send(JSON.stringify(message('room.ready', { ready: true })));
      } else if (packet.type === 'room.players') {
        if (packet.payload && packet.payload.buildId && packet.payload.buildId !== client.buildId) return stopWithError('VERSION_MISMATCH');
        syncPlayers((packet.payload && packet.payload.players) || []);
      } else if (packet.type === 'room.player-left') {
        removeRemotePlayer(packet.payload && packet.payload.playerId || packet.playerId);
        if (packet.payload && packet.payload.players) syncPlayers(packet.payload.players);
      } else if (packet.type === 'room.starting') {
        // Fin de la Bahía: se limpian pulsos, estelas y emotes de espera; las
        // micro-transmisiones serias siguen siendo las unicas del combate.
        client.waiting = false;
        client.emoteFeed = [];
        client.telemetryPulses = [];
    client.lastEcoReadySent = false;
        client.wakeTrails.clear();
        renderEmoteFeed();
        beginPresentation();
        startCountdown((packet.payload && packet.payload.countdownMs) || 1500);
        show('Nodo 1 sincronizado / ' + Math.max(2, client.roomPlayers.length) + ' pilotos', 'ok');
      } else if (packet.type === 'host.input' && client.role === 'host') {
        applyRemoteInput(packet);
      } else if (packet.type === 'host.route' && client.role === 'host') {
        applyRemoteRoute(packet);
      } else if (packet.type === 'host.relic' && client.role === 'host') {
        applyRemoteRelicChoice(packet);
      } else if (packet.type === 'snapshot') {
        if (client.role !== 'host') applySnapshot(packet.payload);
      } else if (packet.type === 'room.pong') {
        applyPong(packet);
      } else if (packet.type === 'telemetry') {
        receiveTelemetry(packet);
      } else if (packet.type === 'eco_ready' || packet.type === 'eco_purge_trigger') {
        receiveEcoSignal(packet);
      } else if (packet.type === 'room.paused') {
        setPaused(true, packet.payload && packet.payload.reason);
      } else if (packet.type === 'room.resuming') {
        setPaused(true, 'reanudando');
        show('Reanudando en 1.5 s', 'wait');
      } else if (packet.type === 'room.resumed') {
        if (packet.payload && packet.payload.buildId && packet.payload.buildId !== client.buildId) return stopWithError('VERSION_MISMATCH');
        client.maxPlayers = packet.payload && packet.payload.maxPlayers || client.maxPlayers;
        client.difficulty = packet.payload && packet.payload.difficulty || client.difficulty;
        refreshOverlayTitle();
        if (packet.payload && packet.payload.players) syncPlayers(packet.payload.players);
        setPaused(false);
        show('Sala sincronizada', 'ok');
      } else if (packet.type === 'room.heartbeat') {
        client.serverTick = packet.payload && packet.payload.serverTick || client.serverTick;
      } else if (packet.type === 'room.ended') {
        stopWithError((packet.payload && packet.payload.reason) || 'ROOM_ENDED');
      } else if (packet.type === 'error') {
        show('Error: ' + packet.payload.code, 'error');
      }
    });
    socket.addEventListener('close', () => {
      stopConnectClock();
      if (!client.active) return;
      if (client.role === 'guest') { scheduleReconnect(); return; }
      show('Red perdida; reintentando 3 s', 'error');
      clearTimeout(client.reconnectTimer);
      client.reconnectTimer = setTimeout(() => {
        if (client.room && client.playerId && client.resumeToken) connectResume();
      }, 3000);
    });
    if (client.role === 'guest' && !client.inputTimer) client.inputTimer = setInterval(sendInput, 1000 / 30);
    if (!client.pingTimer) client.pingTimer = setInterval(sendPing, 4000);
  }

  function connectResume() {
    if (!client.room || !client.playerId || !client.resumeToken) return;
    const socket = new WebSocket(remoteUrl);
    client.socket = socket;
    client.active = true;
    socket.addEventListener('open', () => socket.send(JSON.stringify(message('room.resume', { resumeToken: client.resumeToken, buildId: client.buildId, lastServerTick: client.clientTick, lastEventId: 0 }))));
    socket.addEventListener('message', (event) => {
      let packet; try { packet = JSON.parse(event.data); } catch (e) { return; }
      if (packet.type === 'room.resumed') {
        if (packet.payload && packet.payload.buildId && packet.payload.buildId !== client.buildId) return stopWithError('VERSION_MISMATCH');
        if (packet.payload && packet.payload.players) syncPlayers(packet.payload.players);
        client.difficulty = packet.payload && packet.payload.difficulty || client.difficulty;
        client.reconnectAttempt = 0;
        client.reconnecting = false;
        refreshOverlayTitle();
        show('Conexión recuperada', 'ok');
        // Reingreso confirmado: se pide un estado completo para no arrastrar
        // hazardStrips, telegrafia ni fase de jefe viejas.
        requestFullSnapshot();
      }
      if (packet.type === 'snapshot') applySnapshot(packet.payload);
      if (packet.type === 'room.pong') applyPong(packet);
      if (packet.type === 'telemetry') receiveTelemetry(packet);
      if (packet.type === 'eco_ready' || packet.type === 'eco_purge_trigger') receiveEcoSignal(packet);
      if (packet.type === 'room.player-left') removeRemotePlayer(packet.payload && packet.payload.playerId || packet.playerId);
      if (packet.type === 'room.ended') stopWithError((packet.payload && packet.payload.reason) || 'ROOM_ENDED');
      if (packet.type === 'error') stopWithError(packet.payload && packet.payload.code || 'RESUME_FAILED');
    });
    socket.addEventListener('close', () => {
      stopConnectClock();
      if (!client.active) return;
      scheduleReconnect();
    });
  }

  function sendInput() {
    if (!client.active || !client.socket || client.socket.readyState !== WebSocket.OPEN || !client.playerId) return;
    const movement = NK.input && NK.input.movement ? NK.input.movement(0) : { x: 0, y: 0 };
    client.clientTick = estimateServerTick();
    client.inputSequence += 1;
    client.socket.send(JSON.stringify(message('input', { sequence: client.inputSequence, moveX: movement.x, moveY: movement.y, fire: !!(NK.input && NK.input.isFiring && NK.input.isFiring()), focus: !!(NK.input && NK.input.isFocus && NK.input.isFocus()), dash: !!state.dodgeTap })));
  }

  function sendPing() {
    if (!client.active || !client.socket || client.socket.readyState !== WebSocket.OPEN || !client.playerId) return;
    client.socket.send(JSON.stringify(message('room.ping', { clientTimeMs: nowMs() })));
  }

  function applyPong(packet) {
    const sentAt = Number(packet.payload && packet.payload.clientTimeMs);
    if (Number.isFinite(sentAt)) client.rttMs = Math.max(0, Math.min(1000, nowMs() - sentAt));
    if (Number.isInteger(packet.clientTick)) {
      client.serverTick = packet.clientTick;
      client.serverTickAtMs = nowMs();
    }
    updatePingUI();
  }

  function sendRouteChoice(choice) {
    if (!client.socket || client.socket.readyState !== WebSocket.OPEN) return;
    client.socket.send(JSON.stringify(message('route.choose', { choice })));
  }

  function renderRoster(el) {
    if (!el) return;
    el.textContent = (state.player || []).map((player, index) => 'P' + (index + 1) + ' ' + (player && player.alive !== false ? 'VIVO' : 'FUERA') + ' / V' + (player && player.lives != null ? player.lives : 0) + ' E' + ((player && player.shield) || 0)).join(' · ');
  }

  function renderCampaign(snapshot) {
    if (!client.overlay || client.role === 'host') return;
    const campaign = client.overlay.querySelector('[data-mp-campaign]');
    if (campaign) {
      const phaseKey = snapshot.campaignPhase || snapshot.phase;
      const phase = phaseKey === 'waves'
        ? (snapshot.wavesTotal > 0 ? 'OLEADA ' + snapshot.wave + '/' + snapshot.wavesTotal : 'OLEADA')
        : String(phaseKey || '').toUpperCase();
      campaign.textContent = 'NODO ' + snapshot.node + ' ' + (snapshot.nodeName || '') + ' / ' + phase + ' / SCORE ' + (snapshot.scoreShared || 0) + (snapshot.sealBroken ? ' / SELLO ROTO' : ' / SELLADA');
    }
    const group = client.overlay.querySelector('[data-mp-group]');
    if (group) group.textContent = (snapshot.players || []).map((player, index) => 'P' + (index + 1) + ' ' + (player.alive ? 'VIVO' : 'FUERA') + ' / V' + player.lives + ' E' + player.shield).join(' · ');
    const route = client.overlay.querySelector('[data-mp-route]');
    if (route) route.style.display = snapshot.campaignPhase === 'route' || snapshot.phase === 'route' ? 'block' : 'none';
  }

  function expandSnapshot(packet) {
    if (!packet || packet.mode === 'full') return packet.snapshot || packet;
    if (packet.mode !== 'delta' || !client.snapshot) { requestFullSnapshot(); return null; }
    // Un delta sin base comun no se puede aplicar: pedir el snapshot completo
    // en vez de quedarse congelado hasta la reconexion.
    if (packet.baseTick != null && Number(packet.baseTick) !== Number(client.snapshot.serverTick)) { requestFullSnapshot(); return null; }
    const merged = Object.assign({}, client.snapshot, { serverTick: packet.serverTick || client.snapshot.serverTick });
    for (const [key, change] of Object.entries(packet.changes || {})) {
      if (!change || change.entities !== true) { merged[key] = change; continue; }
      const current = new Map((Array.isArray(merged[key]) ? merged[key] : []).map((entry, index) => [String(entry && (entry.id != null ? entry.id : index)), entry]));
      for (const id of change.removed || []) current.delete(String(id));
      for (const entry of change.upsert || []) current.set(String(entry.id), entry);
      for (const item of change.patch || []) {
        const previous = current.get(String(item.id)) || { id: item.id };
        current.set(String(item.id), Object.assign({}, previous, item.fields || {}));
      }
      merged[key] = Array.from(current.values());
    }
    return merged;
  }

  /* El anfitrion es la autoridad tambien fuera de 'playing': ruta, derrota y
     victoria viajan en el snapshot y el invitado muestra la misma pantalla. */
  function presentGuestPhase(snapshot) {
    if (client.role === 'host') return;
    const mode = snapshot.mode;
    if (mode === 'route' && snapshot.route) {
      const key = String(snapshot.route.nodeId || 0) + '>' + String(snapshot.route.nextNode || 0);
      if (client.presentedPhase === 'route' && client.presentedRoute === key) return;
      client.presentedPhase = 'route';
      client.presentedRoute = key;
      state.pendingRoute = snapshot.route;
      if (NK.ui) {
        if (NK.ui.showHUD) NK.ui.showHUD(false);
        if (NK.ui.showRouteChoice) NK.ui.showRouteChoice(snapshot.route);
      }
      return;
    }
    if (mode === 'relic-choice' && snapshot.pendingRelicKey) {
      if (client.presentedPhase === 'relic-choice' && client.presentedRoute === snapshot.pendingRelicKey) return;
      client.presentedPhase = 'relic-choice';
      client.presentedRoute = snapshot.pendingRelicKey;
      if (NK.ui) {
        if (NK.ui.showRelicChoice) NK.ui.showRelicChoice(snapshot.pendingRelicKey, { guest: true });
      }
      return;
    }
    if (mode === 'over' || mode === 'win') {
      if (client.presentedPhase === mode) return;
      client.presentedPhase = mode;
      client.presentedRoute = null;
      state.pendingRoute = null;
      if (NK.ui) {
        if (mode === 'win' && NK.ui.showWin) NK.ui.showWin(snapshot.lastRun || null);
        else if (mode === 'over' && NK.ui.showGameOver) NK.ui.showGameOver(snapshot.lastRun || null);
      }
      return;
    }
    if (mode === 'playing' && client.presentedPhase && client.presentedPhase !== 'playing') {
      client.presentedPhase = 'playing';
      client.presentedRoute = null;
      state.pendingRoute = null;
      if (NK.ui) {
        if (NK.ui.setLanding) NK.ui.setLanding(false);
        if (NK.ui.setOverlay) NK.ui.setOverlay(null);
        if (NK.ui.showHUD) NK.ui.showHUD(true);
      }
    }
  }

  function applySnapshot(packet) {
    const snapshot = expandSnapshot(packet);
    if (!snapshot || !Array.isArray(snapshot.players) || !NK.players) return;
    beginPresentation();
    state.multiplayerActive = true;
    client.serverTick = snapshot.serverTick || client.serverTick;
    client.serverTickAtMs = nowMs();
    if (snapshot.difficulty && NK.DIFFICULTIES && NK.DIFFICULTIES[snapshot.difficulty]) {
      client.difficulty = snapshot.difficulty;
      state.difficulty = snapshot.difficulty;
      state.diff = NK.DIFFICULTIES[snapshot.difficulty];
    }
    if (snapshot.mode) state.mode = snapshot.mode;
    client.snapshot = snapshot;
    for (const remote of snapshot.players) {
      let player = remote.id === client.playerId ? NK.players.local() : NK.players.list().find((candidate) => candidate && candidate.id === remote.id);
      if (!player) {
        player = { id: remote.id, x: remote.x, y: remote.y, vx: remote.vx, vy: remote.vy, r: 14, shield: remote.shield, lives: remote.lives, alive: remote.alive, shipKey: remote.ship, input: {} };
        state.player.push(player);
      } else {
        player.x += (remote.x - player.x) * .35;
        player.y += (remote.y - player.y) * .35;
      }
      player.authoritativeX = remote.x;
      player.authoritativeY = remote.y;
      client.targets.set(remote.id, { x: remote.x, y: remote.y, vx: remote.vx, vy: remote.vy, shield: remote.shield, lives: remote.lives, invuln: remote.invuln, alive: remote.alive });
      player.shield = remote.shield; player.lives = remote.lives; player.invuln = remote.invuln || 0; player.alive = remote.alive;
      player.shipKey = remote.ship || player.shipKey || 'vega';
      if (remote.id === client.playerId) {
        player.id = client.playerId;
        state.player[0] = player;
        if (NK.players.attachLegacyAliases) NK.players.attachLegacyAliases(state.player);
      }
    }
    state.enemyBullets = snapshot.enemyBullets || [];
    state.powerups = (snapshot.items || snapshot.powerups || []).map((item) => Object.assign({ t: state.elapsed }, item));
    state.activeRelics = Array.isArray(snapshot.activeRelics) ? snapshot.activeRelics.filter((key) => NK.RELICS && NK.RELICS[key]) : [];
    state.pendingRelicKey = NK.RELICS && NK.RELICS[snapshot.pendingRelicKey] ? snapshot.pendingRelicKey : null;
    state.relicVictoryPending = !!snapshot.relicVictoryPending;
    state.relicVictoryTimer = Math.max(0, Number(snapshot.relicVictoryTimer) || 0);
    // El archivo de reliquias del anfitrion se conserva SOLO en memoria de la
    // sesion co-op: el invitado no escribe recompensas ajenas en su guardado.
    state.mpRelicArchive = Array.isArray(snapshot.relicArchive) ? snapshot.relicArchive.slice() : [];
    state.bullets = snapshot.playerBullets || [];
    state.enemies = snapshot.enemies || [];
    state.bossBeams = snapshot.bossBeams || [];
    state.calibrationLines = snapshot.calibrationLines || [];
    state.bossCysts = snapshot.bossCysts || [];
    state.signalMarks = snapshot.signalMarks || [];
    state.bossRocks = snapshot.bossRocks || [];
    state.bossHooks = snapshot.bossHooks || [];
    state.bossWalls = snapshot.bossWalls || [];
    state.bossTentacles = snapshot.bossTentacles || [];
    state.bossReverseSpiral = snapshot.bossReverseSpiral || null;
    state.bossScars = snapshot.bossScars || [];
    state.boss = hydrateBoss(snapshot.boss);
    state.bossActive = !!(state.boss || snapshot.guardian);
    state.mpBoss = state.boss;
    state.mpGuardian = snapshot.guardian || null;
    state.mpHazards = snapshot.hazards || [];
    state.hazard = { lanes: snapshot.hazards || [], strips: snapshot.hazardStrips || [] };
    state.score = snapshot.scoreShared || 0;
    state.nodeIndex = Math.max(0, Number(snapshot.node || 1) - 1);
    state.sealBroken = !!snapshot.sealBroken;
    state.rescueUsed = !!snapshot.rescueUsed;
    state.mpCampaign = snapshot;
    renderCampaign(snapshot);
    presentGuestPhase(snapshot);
    if (snapshot.mode === 'playing') syncGuestAudio(snapshot);
    if (NK.ui) {
      if (state.boss && NK.ui.showBossBar) NK.ui.showBossBar(state.boss);
      else if (!state.boss && NK.ui.hideBossBar) NK.ui.hideBossBar();
    }
    if (state.player && state.player[0]) {
      state.lives = state.player[0].lives;
      state.player[0].shield = state.player[0].shield;
    }
  }

  function hydrateBoss(serialized) {
    if (!serialized) return null;
    const idMatch = serialized.id ? String(serialized.id).match(/^n(\d+)/) : null;
    const defId = Number(serialized.defId || (idMatch && idMatch[1]) || 1);
    const def = (NK.BOSSES || []).find((entry) => entry.id === defId) || (NK.BOSSES || [])[0];
    if (!def) return null;
    return Object.assign({
      def,
      r: 70,
      scale: 1,
      t: 0,
      dying: 0,
      flash: 0,
      entering: false,
      aura: false,
      mirrorAura: false,
      partBroken: false,
      weakPoint: null,
      spiralSeam: null,
      tellTimer: 0,
      tellDuration: 0,
      tellSpec: null,
      tellType: null,
      capacitorCharge: 0,
      capacitorMax: 0,
      capacitorExposed: false,
      silence: null,
      signatureTargetX: null,
      lanePatternStep: 0,
    }, serialized, { def });
  }

  /* Audio del invitado: sigue el Nodo, la fase, el SILENCIO y los avisos del
     guardian a partir de los campos compactos del snapshot. */
  function syncGuestAudio(snapshot) {
    if (client.role === 'host' || !snapshot || !NK.audio) return;
    const audio = NK.audio;
    const boss = snapshot.boss;
    const guardian = snapshot.guardian;
    const nodeId = Math.max(1, Number(snapshot.node) || 1);
    const sceneKey = boss ? 'jefe-' + (Number(boss.defId) || nodeId) : 'combate';
    const phase = boss ? Math.max(1, Math.min(3, Number(boss.phase) || 1)) : 0;
    if (client.audioScene !== sceneKey && typeof audio.musicScene === 'function') {
      client.audioScene = sceneKey;
      audio.musicScene(sceneKey);
    }
    if (boss && typeof audio.musicPhase === 'function' && client.audioPhase !== phase) {
      client.audioPhase = phase;
      audio.musicPhase(phase);
      // Cambio de fase: mismo aviso sonoro que el anfitrion, sin repetirlo en
      // cada snapshot.
      if (client.lastBossPhase != null && phase > client.lastBossPhase && typeof audio.sfxPhaseShift === 'function') {
        audio.sfxPhaseShift();
      }
    }
    if (!boss) client.audioPhase = 0;
    client.lastBossPhase = boss ? phase : null;
    const silence = !!(boss && boss.silence);
    if (silence && !client.audioSilence && typeof audio.musicSilence === 'function') {
      client.audioSilence = true;
      audio.musicSilence((boss.silence && boss.silence.audioRemaining) || (boss.silence && boss.silence.audioTotal) || 12);
    } else if (!silence && client.audioSilence) {
      client.audioSilence = false;
    client.silenceBeat = 0;
      if (typeof audio.cancelSilence === 'function') audio.cancelSilence();
      // cancelSilence conserva la escena: se limpia para que musicScene vuelva
      // a arrancar el tema en vez de salir por "misma escena".
      if (audio.music) audio.music.scene = null;
      if (typeof audio.musicScene === 'function') audio.musicScene(sceneKey);
    }
    const tell = !!(guardian && guardian.tell);
    if (tell && !client.guardianTell && typeof audio.sfxGuardianTell === 'function') audio.sfxGuardianTell();
    client.guardianTell = tell;
    const guardianId = guardian ? guardian.id : null;
    if (client.guardianId && !guardianId && typeof audio.sfxGuardianDown === 'function') audio.sfxGuardianDown();
    client.guardianId = guardianId;
  }

  function beginPresentation() {
    if (state.multiplayerActive && Array.isArray(state.player)) return;
    state.multiplayerActive = true;
    state.multiplayerRole = client.role || 'guest';
    state.multiplayerPaused = false;
    state.mode = 'playing';
    state.difficulty = client.difficulty || 'contencion';
    state.diff = NK.DIFFICULTIES && NK.DIFFICULTIES[state.difficulty] ? NK.DIFFICULTIES[state.difficulty] : state.diff;
    state.nodeIndex = 0;
    if (client.role === 'host' && NK.director && NK.director.startRun) NK.director.startRun({ confirmed: true, runMode: 'campana', multiplayerHost: true, multiplayerDifficulty: client.difficulty });
    else if (NK.entities && NK.entities.startPlayer) NK.entities.startPlayer();
    ensurePlayers(client.roomPlayers);
    const campaignLine = client.overlay && client.overlay.querySelector('[data-mp-campaign]');
    if (campaignLine && client.role === 'host') campaignLine.textContent = 'ANFITRIÓN - CAMPAÑA EN CURSO';
    const local = NK.players && NK.players.local ? NK.players.local() : null;
    if (local) local.id = client.playerId || local.id;
    // El invitado no pasa por startRun: hay que quitar la portada y el Hangar
    // o tapan la partida aunque el HUD este visible.
    if (NK.ui && NK.ui.setLanding) NK.ui.setLanding(false);
    if (NK.ui && NK.ui.setOverlay) NK.ui.setOverlay(null);
    if (NK.ui && NK.ui.showHUD) NK.ui.showHUD(true);
    if (client.overlay) client.overlay.hidden = false;
  }

  function update(dt) {
    if (!state.multiplayerActive || !Array.isArray(state.player)) return;
    if (client.telemetryPulses.length) {
      const now = Number(state.time) || 0;
      client.telemetryPulses = client.telemetryPulses.filter((pulse) => now - pulse.born < (pulse.duration || 1.2));
    }
    // SILENCIO del Leviatan en el invitado: mantiene el latido de 0.9 s aunque
    // su reloj de audio no corra (lo cierra el anfitrion via snapshot).
    if (client.audioSilence && NK.audio && typeof NK.audio.tone === 'function') {
      client.silenceBeat += Math.max(0, Number(dt) || 0);
      while (client.silenceBeat >= .9) {
        client.silenceBeat -= .9;
        NK.audio.tone(42, 40, .18, 'sine', .06);
      }
    }
    // Cuenta atras de inicio: congela la simulacion hasta llegar a 0.
    if (tickCountdown(dt)) return;
    if (client.role === 'host') {
      // El anfitrion no recibe snapshots: su panel de grupo sale del estado vivo.
      if (client.overlay) renderRoster(client.overlay.querySelector('[data-mp-group]'));
      return;
    }
    for (const player of state.player) {
      if (!player || !player.id) continue;
      const target = client.targets.get(player.id);
      if (!target) continue;
      const pos = interpolateRemotePoint(player, target, dt);
      player.x = pos.x;
      player.y = pos.y;
      player.vx = target.vx; player.vy = target.vy;
      player.shield = target.shield; player.lives = target.lives; player.invuln = target.invuln || 0; player.alive = target.alive;
    }
  }

  /* Telegrafia compacta: solo lo que el dibujo del invitado necesita para
     reproducir el aviso. Los specs completos (con delays, intervalos, etc.)
     no viajan. */
  function compactTellSpec(spec) {
    if (!spec || typeof spec !== 'object') return null;
    const out = { type: spec.type || null };
    const num = (key, value) => { if (Number.isFinite(Number(value))) out[key] = Math.round(Number(value)); };
    num('atX', spec.atX);
    num('plannedX', spec.plannedX);
    num('plannedWidth', spec.plannedWidth);
    num('frozenX', spec.frozenX);
    num('frozenY', spec.frozenY);
    if (spec.side != null) out.side = spec.side;
    num('angle', spec.angle);
    num('lane', spec.lane);
    if (spec.genomeAntibody) out.genomeAntibody = true;
    if (Array.isArray(spec.points)) {
      out.points = spec.points.slice(0, 12).map((point) => ({
        x: Math.round(Number(point && point.x) || 0),
        y: Math.round(Number(point && point.y) || 0),
      }));
    }
    return out;
  }

  function serializeHostSnapshot() {
    const playerSnapshot = (state.player || []).map((player, index) => ({
      id: player.id,
      displayName: (client.roomPlayers[index] && client.roomPlayers[index].displayName) || ('P' + (index + 1)),
      x: player.x, y: player.y, vx: player.vx || 0, vy: player.vy || 0,
      shield: player.shield || 0, lives: index === 0 ? state.lives : (player.lives == null ? startLivesFor(player.shipKey || 'vega') : player.lives), invuln: player.invuln || 0,
      alive: player.alive !== false, ship: player.shipKey || (index === 0 ? state.shipKey : 'vega'),
    }));
    const plain = (value) => {
      try { return JSON.parse(JSON.stringify(value, (key, entry) => entry instanceof Set ? Array.from(entry) : entry)); } catch (e) { return null; }
    };
    const stableEntityId = (entity, prefix, index) => {
      if (entity && entity.id != null) return String(entity.id);
      if (entity && entity.uid != null) return String(entity.uid);
      if (!entity || typeof entity !== 'object') return prefix + ':' + index;
      if (!entityIds.has(entity)) entityIds.set(entity, prefix + ':' + (nextEntityId++));
      return entityIds.get(entity);
    };
    const entityList = (list, prefix, mapper) => (list || []).map((entity, index) => {
      const value = mapper ? mapper(entity, index) : plain(entity);
      if (!value) return null;
      value.id = stableEntityId(entity, prefix, index);
      return value;
    }).filter(Boolean);
    const silenceInfo = NK.audio && typeof NK.audio.silenceInfo === 'function' ? NK.audio.silenceInfo() : null;
    const boss = state.boss ? {
      defId: state.boss.def && state.boss.def.id,
      id: state.boss.def && state.boss.def.id,
      name: state.boss.def && state.boss.def.name,
      hp: state.boss.hp, maxHp: state.boss.maxHp, phase: state.boss.phase,
      phases: state.boss.phases, x: state.boss.x, y: state.boss.y, r: state.boss.r,
      scale: state.boss.scale, t: state.boss.t, dying: state.boss.dying, flash: state.boss.flash,
      aura: !!state.boss.aura, mirrorAura: !!state.boss.mirrorAura,
      partBroken: !!state.boss.partBroken, weakPoint: state.boss.weakPoint,
      spiralSeam: plain(state.boss.spiralSeam),
      // Telegrafia compacta y estado del capacitor (solo lo que se dibuja).
      tellTimer: Math.max(0, Number(state.boss.tellTimer) || 0),
      tellDuration: Math.max(0, Number(state.boss.tellDuration) || 0),
      tellType: state.boss.tellType || (state.boss.tellSpec && state.boss.tellSpec.type) || null,
      tellSpec: compactTellSpec(state.boss.tellSpec),
      signatureTargetX: Number.isFinite(state.boss.signatureTargetX) ? Math.round(state.boss.signatureTargetX) : null,
      lanePatternStep: Number(state.boss.lanePatternStep) || 0,
      capacitorCharge: Math.max(0, Number(state.boss.charge) || 0),
      capacitorMax: Math.max(0, Number(state.boss.chargeMax) || 0),
      capacitorExposed: !!state.boss.exposed,
      silence: state.boss.silence ? {
        active: true,
        safe: state.boss.silence.safe,
        timer: Math.round((Number(state.boss.silence.timer) || 0) * 10) / 10,
        audioRemaining: silenceInfo && silenceInfo.active ? Math.round((Number(silenceInfo.remaining) || 0) * 10) / 10 : null,
        audioTotal: silenceInfo && silenceInfo.active ? Math.round((Number(silenceInfo.total) || 0) * 10) / 10 : null,
      } : null,
    } : null;
    const items = entityList(state.powerups, 'item', (item) => ({ x: item.x, y: item.y, type: item.type || item.key || 'repair', relicKey: item.relicKey || null, t: item.t, life: item.life }));
    const node = state.nodeIndex + 1;
    const nodeDef = NK.BOSSES && NK.BOSSES[state.nodeIndex];
    return {
      serverTick: client.hostTick,
      buildId: client.buildId,
      node,
      nodeName: nodeDef ? nodeDef.name : 'VIGÍA',
      phase: boss ? boss.phase : 0,
      campaignPhase: boss ? 'boss' : (state.miniboss ? 'guardian' : 'waves'),
      wave: state.waveIndex || 0,
      wavesTotal: state.waveTotal || 0,
      sealBroken: !!state.sealBroken,
      rescueUsed: !!state.rescueUsed,
      difficulty: state.difficulty,
      mode: state.mode,
      route: state.mode === 'route' && state.pendingRoute ? plain(state.pendingRoute) : null,
      activeRelics: (state.activeRelics || []).slice(0, 2),
      pendingRelicKey: state.pendingRelicKey || null,
      relicVictoryPending: !!state.relicVictoryPending,
      relicVictoryTimer: Math.max(0, Number(state.relicVictoryTimer) || 0),
      relicArchive: (NK.save && NK.save.data && Array.isArray(NK.save.data.relics) ? NK.save.data.relics : []).slice(),
      lastRun: (state.mode === 'over' || state.mode === 'win') && state.lastRun ? plain(state.lastRun) : null,
      coopNodeDeaths: state.coopNodeDeaths || {},
      scoreShared: Math.floor(state.score || 0),
      players: playerSnapshot,
      boss,
      guardian: state.miniboss ? { id: state.miniboss.def && state.miniboss.def.key, name: state.miniboss.def && state.miniboss.def.name, hp: state.miniboss.hp, maxHp: state.miniboss.maxHp, phase: state.miniboss.phase || 1, x: state.miniboss.x, y: state.miniboss.y, r: state.miniboss.r, enraged: !!state.miniboss.enraged, tell: !!(state.miniboss.tellTimer > 0) } : null,
      enemies: entityList(state.enemies, 'enemy', (enemy) => ({ kind: enemy.kind, x: enemy.x, y: enemy.y, r: enemy.r, hp: enemy.hp, maxHp: enemy.maxHp })),
      enemyBullets: entityList(state.enemyBullets, 'enemy-bullet'),
      playerBullets: entityList(state.bullets, 'player-bullet'),
      hazards: state.hazard && Array.isArray(state.hazard.lanes) ? entityList(state.hazard.lanes, 'hazard') : [],
      hazardStrips: state.hazard && Array.isArray(state.hazard.strips) ? entityList(state.hazard.strips, 'hazard-strip') : [],
      items,
      powerups: items,
      bossBeams: entityList(state.bossBeams, 'boss-beam'),
      calibrationLines: entityList(state.calibrationLines, 'calibration'),
      bossCysts: entityList(state.bossCysts, 'cyst'),
      signalMarks: entityList(state.signalMarks, 'signal'),
      bossRocks: entityList(state.bossRocks, 'rock'),
      bossHooks: entityList(state.bossHooks, 'hook'),
      bossWalls: entityList(state.bossWalls, 'wall'),
      bossTentacles: entityList(state.bossTentacles, 'tentacle'),
      bossReverseSpiral: plain(state.bossReverseSpiral),
      bossScars: entityList(state.bossScars, 'scar'),
    };
  }

  function afterSimulation(dt) {
    if (client.role !== 'host' || !state.multiplayerActive) return;
    client.hostAccumulator += Math.max(0, Number(dt) || 0) * 60;
    client.hostTick += Math.max(1, Math.floor(client.hostAccumulator));
    client.hostAccumulator -= Math.floor(client.hostAccumulator);
    if (state.multiplayerPaused || !client.socket || client.socket.readyState !== WebSocket.OPEN) return;
    // Fuera de 'playing' (ruta, derrota, victoria) seguimos informando al
    // invitado, a menor ritmo, para que vea la misma pantalla que el anfitrion.
    if (state.mode === 'paused' || state.mode === 'menu') return;
    const now = nowMs();
    const interval = state.mode === 'playing' ? 50 : 200;
    if (now - client.lastSnapshotSentAt < interval) return;
    client.lastSnapshotSentAt = now;
    client.clientTick = client.hostTick;
    client.socket.send(JSON.stringify(message('host.snapshot', serializeHostSnapshot())));
  }

  function setVisibility(hidden) {
    if (client.role !== 'host' || !client.socket || client.socket.readyState !== WebSocket.OPEN) return;
    if (hidden && !client.visibilityPaused) {
      client.visibilityPaused = true;
      setPaused(true, 'host-hidden');
      client.socket.send(JSON.stringify(message('room.pause', { paused: true, reason: 'host-hidden' })));
    } else if (!hidden && client.visibilityPaused) {
      client.visibilityPaused = false;
      client.socket.send(JSON.stringify(message('room.pause', { paused: false, reason: 'host-visible' })));
    }
  }

  const COOP_RECORD_KEY = 'eco-kraken.coop.records.v1';
  function readCoopRecords() {
    try {
      const raw = localStorage.getItem(COOP_RECORD_KEY);
      const parsed = raw ? JSON.parse(raw) : null;
      return parsed && parsed.coop && typeof parsed.coop === 'object' ? parsed : { version: 1, coop: {} };
    } catch (e) { return { version: 1, coop: {} }; }
  }

  function recordResult(run) {
    if (client.role !== 'host' || !state.multiplayerActive || !run) return null;
    const activePlayers = client.roomPlayers.filter((entry) => entry && entry.id).length || (Array.isArray(state.player) ? state.player.length : 2);
    const groupSize = Math.min(4, Math.max(2, activePlayers));
    const difficulty = client.difficulty || state.difficulty || 'contencion';
    const records = readCoopRecords();
    if (!records.coop[difficulty]) records.coop[difficulty] = {};
    const current = records.coop[difficulty][String(groupSize)] || { bestScore: 0, bestNode: 0, bestCycle: 1, victories: 0 };
    current.bestScore = Math.max(Number(current.bestScore) || 0, Math.floor(Number(run.score) || 0));
    current.bestNode = Math.max(Number(current.bestNode) || 0, Math.floor(Number(run.node) || 0));
    current.bestCycle = Math.max(Number(current.bestCycle) || 1, Math.floor(Number(run.cycle) || 1));
    if (run.victory) current.victories = Math.max(0, Number(current.victories) || 0) + 1;
    records.coop[difficulty][String(groupSize)] = current;
    try { localStorage.setItem(COOP_RECORD_KEY, JSON.stringify(records)); } catch (e) { /* sin persistencia disponible */ }
    return current;
  }

  function coopRecords() { return readCoopRecords().coop; }

  function configure(options) {
    const config = options || {};
    if (config.server) remoteUrl = normalizeRelayUrl(config.server);
    if (NK.DIFF_ORDER && NK.DIFF_ORDER.includes(config.difficulty)) client.difficulty = config.difficulty;
    if ([2, 3, 4].includes(Number(config.maxPlayers))) client.maxPlayers = Number(config.maxPlayers);
    if (config.ship && NK.SHIPS && NK.SHIPS[config.ship]) state.shipKey = config.ship;
  }
  function startHost(options) { configure(options); connect('host'); }
  function join(code, options) { configure(options); if (code) connect('join', code); }
  function stop() {
    client.active = false;
    client.waiting = false;
    client.room = null;
    client.playerId = null;
    client.roomPlayers = [];
    client.statusText = 'Desconectado';
    client.statusTone = '';
    stopConnectClock();
    stopReconnect();
    client.reconnectAttempt = 0;
    if (client.cabinTimer) { clearTimeout(client.cabinTimer); client.cabinTimer = null; }
    if (client.cabinBox && typeof client.cabinBox.remove === 'function') client.cabinBox.remove();
    client.cabinBox = null;
    client.telemetryPulses = [];
    client.lastEcoReadySent = false;
    client.wakeTrails.clear();
    client.emoteFeed = [];
    client.lastEmoteAt = 0;
    client.lobby = { x: .5, y: .72, dash: 0 };
    clearInterval(client.inputTimer); client.inputTimer = null;
    clearInterval(client.pingTimer); client.pingTimer = null;
    clearTimeout(client.reconnectTimer);
    if (client.socket) client.socket.close();
    if (client.overlay) client.overlay.remove();
    client.overlay = null;
    state.multiplayerActive = false;
    state.multiplayerPaused = false;
    state.multiplayerRole = null;
    client.presentedPhase = null;
    client.presentedRoute = null;
    client.snapshot = null;
    client.countdownRemaining = 0;
    client.countdownTotal = 0;
    if (client.countdownEl && typeof client.countdownEl.remove === 'function') client.countdownEl.remove();
    client.countdownEl = null;
    showPauseNotice(false);
    if (NK.audio && typeof NK.audio.cancelSilence === 'function') NK.audio.cancelSilence();
    client.audioScene = null;
    client.audioPhase = 0;
    client.audioSilence = false;
    client.silenceBeat = 0;
    client.guardianTell = false;
    client.guardianId = null;
    client.lastBossPhase = null;
    syncLobbyUI();
  }

  NK.multiplayer = { startHost, join, configure, stop, syncLobbyUI, applySnapshot, update, afterSimulation, setVisibility, setPaused, hostPause, requestFullSnapshot, beginCountdown: startCountdown, tickCountdown, chooseRoute, chooseRelic, applyRemoteRoute, applyRemoteRelicChoice, recordResult, coopRecords, client, defaultRelayUrl: DEFAULT_RELAY_URL, isLocalRelay, healthUrlFor, roomCodeFromQuery, pingTone, warmRelay, inviteUrl, reconnectDelay, interpolateRemotePoint, sendTelemetry, receiveTelemetry, sendEcoReady, sendEcoPurgeTrigger, receiveEcoSignal, cabinTransmission, telemetryReady, cabinReady, telemetryCooldownMs: TELEMETRY_COOLDOWN_MS, cabinCooldownMs: CABIN_COOLDOWN_MS, emoteCatalog, readyLabel, emoteCooldownMs: EMOTE_COOLDOWN_MS, lobbyActive: () => !!(client.waiting && client.room) };
  window.addEventListener('beforeunload', () => { if (client.active && client.socket) client.socket.close(); });
  const mpMode = qp.get('mp') || '';
  if (mpMode === 'host') startHost();
  else if (mpMode.indexOf('join=') === 0) join(mpMode.slice(5));
  else if (mpMode === 'join') join(qp.get('code') || '');
})(window.NK);
