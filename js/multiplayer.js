/* F1: cliente WebSocket opt-in. Sin parametro mp, este modulo no hace nada. */
(function (NK) {
  'use strict';

  if (!NK.BUILD) NK.BUILD = { id: 'source-dev', hash: 'source-dev', dirty: true };
  const state = NK.state;
  const qp = new URLSearchParams(window.location.search || '');
  let remoteUrl = qp.get('mpServer') || 'ws://127.0.0.1:8787';
  const difficultyParam = qp.get('difficulty') || qp.get('mpDifficulty');
  const requestedDifficulty = ['contencion', 'cerco', 'cero', 'maximo'].includes(difficultyParam) ? difficultyParam : null;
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

  function syncLobbyUI() {
    const panel = document.getElementById('panel-content');
    if (!panel) return;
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
          const shipName = (shipDef && shipDef.name) || String(entry.ship || 'VEGA').toUpperCase();
          const role = entry.role === 'host' ? 'ANFITRION' : 'PILOTO';
          return 'P' + (idx + 1) + ' (' + role + ') · ' + shipName;
        }).join(' | ');
      } else {
        groupEl.textContent = 'Sin pilotos conectados';
      }
    }
    const codeInput = document.getElementById('coop-code');
    if (codeInput && client.room) codeInput.value = client.room;
  }

  function show(text, tone) {
    client.statusText = text || 'Desconectado';
    client.statusTone = tone || '';
    syncLobbyUI();
    if (!client.overlay) return;
    const status = client.overlay.querySelector('[data-mp-status]');
    if (status) { status.textContent = text; status.dataset.tone = tone || ''; }
  }

  function stopWithError(code) {
    client.active = false;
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
    if (paused) show('Sala pausada' + (reason ? ' / ' + reason : ''), 'wait');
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
    root.innerHTML = '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px"><div data-mp-title style="color:#78d8c2;font-weight:600">' + overlayTitle() + '</div><button type="button" data-mp-toggle title="Contraer/expandir panel CO-OP" style="background:#182238;color:#78d8c2;border:1px solid #496075;border-radius:4px;padding:0 6px;cursor:pointer;line-height:1.3">-</button></div><div data-mp-body style="margin-top:6px"><div data-mp-status>Desconectado</div><div data-mp-campaign style="margin-top:4px;color:#d1b878">Esperando sala</div><div data-mp-group style="margin-top:4px"></div><div data-mp-route style="display:none;margin-top:6px"><div style="color:#c66c68;margin-bottom:4px">RUTA COMPARTIDA</div><button data-mp-route-safe>SEGURA</button><button data-mp-route-risk>RIESGO</button></div><div style="display:flex;gap:6px;margin-top:6px"><input data-mp-code maxlength="6" placeholder="CODIGO" style="width:86px;background:#111728;color:#e8e2d2;border:1px solid #59657a;padding:3px 4px;text-transform:uppercase"><button data-mp-join>UNIR</button><button data-mp-stop>PARAR</button></div></div>';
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
    const socket = new WebSocket(remoteUrl);
    client.socket = socket;
    client.active = true;
    client.role = kind === 'host' ? 'host' : 'guest';
    show('Conectando ' + remoteUrl + '...', 'wait');
    socket.addEventListener('open', () => {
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
        client.role = 'host';
        client.maxPlayers = packet.payload.maxPlayers || client.maxPlayers;
        client.difficulty = packet.payload.difficulty || client.difficulty;
        if (packet.payload.buildId && packet.payload.buildId !== client.buildId) return stopWithError('VERSION_MISMATCH');
        refreshOverlayTitle();
        show('Sala ' + client.room + ' / esperando P2', 'ok');
        socket.send(JSON.stringify(message('room.ready', { ready: true })));
      } else if (packet.type === 'room.joined') {
        client.room = packet.room; client.playerId = packet.playerId; client.resumeToken = packet.payload.resumeToken || client.resumeToken;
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
        beginPresentation();
        show('Nodo 1 sincronizado / 2 pilotos', 'ok');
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
      if (!client.active) return;
      show('Red perdida; reintentando 3 s', 'error');
      clearTimeout(client.reconnectTimer);
      client.reconnectTimer = setTimeout(() => {
        if (client.room && client.playerId && client.resumeToken) connectResume();
      }, 3000);
    });
    if (client.role === 'guest' && !client.inputTimer) client.inputTimer = setInterval(sendInput, 1000 / 30);
    if (!client.pingTimer) client.pingTimer = setInterval(sendPing, 2000);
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
        refreshOverlayTitle();
        show('Conexion recuperada', 'ok');
      }
      if (packet.type === 'snapshot') applySnapshot(packet.payload);
      if (packet.type === 'room.pong') applyPong(packet);
      if (packet.type === 'room.player-left') removeRemotePlayer(packet.payload && packet.payload.playerId || packet.playerId);
      if (packet.type === 'room.ended') stopWithError((packet.payload && packet.payload.reason) || 'ROOM_ENDED');
      if (packet.type === 'error') stopWithError(packet.payload && packet.payload.code || 'RESUME_FAILED');
    });
    socket.addEventListener('close', () => {
      if (!client.active) return;
      clearTimeout(client.reconnectTimer);
      client.reconnectTimer = setTimeout(connectResume, 3000);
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
    if (packet.mode !== 'delta' || !client.snapshot) return null;
    if (packet.baseTick != null && Number(packet.baseTick) !== Number(client.snapshot.serverTick)) return null;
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
    (Array.isArray(snapshot.relicArchive) ? snapshot.relicArchive : []).forEach((key) => { if (NK.save && NK.save.registerRelic) NK.save.registerRelic(key); });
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
    state.hazard = { lanes: snapshot.hazards || [], strips: [] };
    state.score = snapshot.scoreShared || 0;
    state.nodeIndex = Math.max(0, Number(snapshot.node || 1) - 1);
    state.sealBroken = !!snapshot.sealBroken;
    state.rescueUsed = !!snapshot.rescueUsed;
    state.mpCampaign = snapshot;
    renderCampaign(snapshot);
    presentGuestPhase(snapshot);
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
    }, serialized, { def });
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
    if (client.role === 'host') {
      // El anfitrion no recibe snapshots: su panel de grupo sale del estado vivo.
      if (client.overlay) renderRoster(client.overlay.querySelector('[data-mp-group]'));
      return;
    }
    const blend = Math.min(1, Math.max(.08, (Number(dt) || 0) * 12));
    for (const player of state.player) {
      if (!player || !player.id) continue;
      const target = client.targets.get(player.id);
      if (!target) continue;
      player.x += (target.x - player.x) * blend;
      player.y += (target.y - player.y) * blend;
      player.vx = target.vx; player.vy = target.vy;
      player.shield = target.shield; player.lives = target.lives; player.invuln = target.invuln || 0; player.alive = target.alive;
    }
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
      guardian: state.miniboss ? { id: state.miniboss.def && state.miniboss.def.key, name: state.miniboss.def && state.miniboss.def.name, hp: state.miniboss.hp, maxHp: state.miniboss.maxHp, phase: state.miniboss.phase || 1, x: state.miniboss.x, y: state.miniboss.y, r: state.miniboss.r } : null,
      enemies: entityList(state.enemies, 'enemy', (enemy) => ({ kind: enemy.kind, x: enemy.x, y: enemy.y, r: enemy.r, hp: enemy.hp, maxHp: enemy.maxHp })),
      enemyBullets: entityList(state.enemyBullets, 'enemy-bullet'),
      playerBullets: entityList(state.bullets, 'player-bullet'),
      hazards: state.hazard && Array.isArray(state.hazard.lanes) ? entityList(state.hazard.lanes, 'hazard') : [],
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
    if (config.server) remoteUrl = String(config.server).trim();
    if (['contencion', 'cerco', 'cero', 'maximo'].includes(config.difficulty)) client.difficulty = config.difficulty;
    if ([2, 3, 4].includes(Number(config.maxPlayers))) client.maxPlayers = Number(config.maxPlayers);
    if (config.ship && NK.SHIPS && NK.SHIPS[config.ship]) state.shipKey = config.ship;
  }
  function startHost(options) { configure(options); connect('host'); }
  function join(code, options) { configure(options); if (code) connect('join', code); }
  function stop() {
    client.active = false;
    client.room = null;
    client.playerId = null;
    client.roomPlayers = [];
    client.statusText = 'Desconectado';
    client.statusTone = '';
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
    syncLobbyUI();
  }

  NK.multiplayer = { startHost, join, configure, stop, syncLobbyUI, applySnapshot, update, afterSimulation, setVisibility, setPaused, chooseRoute, chooseRelic, applyRemoteRoute, applyRemoteRelicChoice, recordResult, coopRecords, client };
  window.addEventListener('beforeunload', () => { if (client.active && client.socket) client.socket.close(); });
  const mpMode = qp.get('mp') || '';
  if (mpMode === 'host') startHost();
  else if (mpMode.indexOf('join=') === 0) join(mpMode.slice(5));
  else if (mpMode === 'join') join(qp.get('code') || '');
})(window.NK);
