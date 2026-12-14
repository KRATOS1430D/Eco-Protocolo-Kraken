/* F1: cliente WebSocket opt-in. Sin parametro mp, este modulo no hace nada. */
(function (NK) {
  'use strict';

  const state = NK.state;
  const qp = new URLSearchParams(window.location.search || '');
  const remoteUrl = qp.get('mpServer') || 'ws://127.0.0.1:8787';
  const client = {
    socket: null,
    room: null,
    playerId: null,
    resumeToken: null,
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
  };

  function nowMs() {
    return (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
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

  function show(text, tone) {
    if (!client.overlay) return;
    const status = client.overlay.querySelector('[data-mp-status]');
    if (status) { status.textContent = text; status.dataset.tone = tone || ''; }
  }

  function ensureOverlay() {
    if (client.overlay) return client.overlay;
    const root = document.createElement('div');
    root.id = 'mp-f1-panel';
    root.style.cssText = 'position:fixed;z-index:10000;top:14px;left:14px;min-width:240px;padding:12px;background:rgba(17,23,40,.94);border:1px solid #78d8c2;border-radius:8px;color:#e8e2d2;font:12px Cascadia Mono,Consolas,monospace;';
    root.innerHTML = '<div style="color:#78d8c2;margin-bottom:8px">CO-OP / CAMPANA CONTENCION</div><div data-mp-status>Desconectado</div><div data-mp-campaign style="margin-top:6px;color:#d1b878">Esperando sala</div><div data-mp-group style="margin-top:6px"></div><div data-mp-route style="display:none;margin-top:8px"><div style="color:#c66c68;margin-bottom:4px">RUTA COMPARTIDA</div><button data-mp-route-safe>SEGURA</button><button data-mp-route-risk>RIESGO</button></div><div style="display:flex;gap:6px;margin-top:8px"><input data-mp-code maxlength="6" placeholder="CODIGO" style="width:90px;background:#111728;color:#e8e2d2;border:1px solid #59657a;padding:4px;text-transform:uppercase"><button data-mp-join>UNIR</button><button data-mp-stop>PARAR</button></div>';
    document.body.appendChild(root);
    root.querySelector('[data-mp-join]').addEventListener('click', () => join(root.querySelector('[data-mp-code]').value));
    root.querySelector('[data-mp-stop]').addEventListener('click', stop);
    root.querySelector('[data-mp-route-safe]').addEventListener('click', () => sendRouteChoice('safe'));
    root.querySelector('[data-mp-route-risk]').addEventListener('click', () => sendRouteChoice('risk'));
    client.overlay = root;
    return root;
  }

  function connect(kind, code) {
    ensureOverlay();
    if (client.socket) client.socket.close();
    const socket = new WebSocket(remoteUrl);
    client.socket = socket;
    client.active = true;
    show('Conectando ' + remoteUrl + '...', 'wait');
    socket.addEventListener('open', () => {
      if (kind === 'host') socket.send(JSON.stringify(message('room.create', { mode: 'coop', difficulty: 'contencion', runMode: 'campana', ship: state.shipKey || 'vega', displayName: 'P1' }, '------', 'pending')));
      else socket.send(JSON.stringify(message('room.join', { ship: state.shipKey || 'vega', displayName: 'P2' }, String(code || '').toUpperCase(), 'pending')));
    });
    socket.addEventListener('message', (event) => {
      let packet;
      try { packet = JSON.parse(event.data); } catch (e) { return; }
      if (packet.type === 'room.created') {
        client.room = packet.room; client.playerId = packet.playerId; client.resumeToken = packet.payload.resumeToken;
        show('Sala ' + client.room + ' / esperando P2', 'ok');
        socket.send(JSON.stringify(message('room.ready', { ready: true })));
      } else if (packet.type === 'room.joined') {
        client.room = packet.room; client.playerId = packet.playerId; client.resumeToken = packet.payload.resumeToken || client.resumeToken;
        show('Sala ' + client.room + ' / ' + packet.payload.players.length + '/2', 'ok');
        socket.send(JSON.stringify(message('room.ready', { ready: true })));
      } else if (packet.type === 'room.starting') {
        beginPresentation();
        show('Nodo 1 sincronizado / 2 pilotos', 'ok');
      } else if (packet.type === 'snapshot') {
        applySnapshot(packet.payload);
      } else if (packet.type === 'room.pong') {
        applyPong(packet);
      } else if (packet.type === 'room.resumed') {
        show('Conexion recuperada', 'ok');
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
    if (!client.inputTimer) client.inputTimer = setInterval(sendInput, 1000 / 30);
    if (!client.pingTimer) client.pingTimer = setInterval(sendPing, 2000);
  }

  function connectResume() {
    if (!client.room || !client.playerId || !client.resumeToken) return;
    const socket = new WebSocket(remoteUrl);
    client.socket = socket;
    socket.addEventListener('open', () => socket.send(JSON.stringify(message('room.resume', { resumeToken: client.resumeToken, lastServerTick: client.clientTick, lastEventId: 0 }))));
    socket.addEventListener('message', (event) => {
      let packet; try { packet = JSON.parse(event.data); } catch (e) { return; }
      if (packet.type === 'snapshot') applySnapshot(packet.payload);
      if (packet.type === 'room.pong') applyPong(packet);
      if (packet.type === 'room.resumed') show('Conexion recuperada', 'ok');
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

  function renderCampaign(snapshot) {
    if (!client.overlay) return;
    const campaign = client.overlay.querySelector('[data-mp-campaign]');
    if (campaign) {
      const phase = snapshot.phase === 'waves' ? 'OLEADA ' + snapshot.wave + '/' + snapshot.wavesTotal : String(snapshot.phase || '').toUpperCase();
      campaign.textContent = 'NODO ' + snapshot.node + ' ' + (snapshot.nodeName || '') + ' / ' + phase + ' / SCORE ' + (snapshot.scoreShared || 0) + (snapshot.sealBroken ? ' / SELLO ROTO' : ' / SELLADA');
    }
    const group = client.overlay.querySelector('[data-mp-group]');
    if (group) group.textContent = (snapshot.players || []).map((player, index) => 'P' + (index + 1) + ' ' + (player.alive ? 'VIVO' : 'FUERA') + ' / V' + player.lives + ' E' + player.shield).join(' · ');
    const route = client.overlay.querySelector('[data-mp-route]');
    if (route) route.style.display = snapshot.phase === 'route' ? 'block' : 'none';
  }

  function applySnapshot(snapshot) {
    if (!snapshot || !Array.isArray(snapshot.players) || !NK.players) return;
    beginPresentation();
    state.multiplayerActive = true;
    client.serverTick = snapshot.serverTick || client.serverTick;
    client.serverTickAtMs = nowMs();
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
      client.targets.set(remote.id, { x: remote.x, y: remote.y, vx: remote.vx, vy: remote.vy, shield: remote.shield, lives: remote.lives, alive: remote.alive });
      player.shield = remote.shield; player.lives = remote.lives; player.alive = remote.alive;
      player.shipKey = remote.ship || player.shipKey || 'vega';
      if (remote.id === client.playerId) {
        player.id = client.playerId;
        state.player[0] = player;
        if (NK.players.attachLegacyAliases) NK.players.attachLegacyAliases(state.player);
      }
    }
    state.enemyBullets = snapshot.enemyBullets || [];
    state.powerups = (snapshot.items || snapshot.powerups || []).map((item) => Object.assign({ t: state.elapsed }, item));
    state.bullets = [];
    state.enemies = snapshot.enemies || [];
    state.boss = null;
    state.mpBoss = snapshot.boss || null;
    state.mpGuardian = snapshot.guardian || null;
    state.mpHazards = snapshot.hazards || [];
    state.score = snapshot.scoreShared || 0;
    state.nodeIndex = Math.max(0, Number(snapshot.node || 1) - 1);
    state.sealBroken = !!snapshot.sealBroken;
    state.rescueUsed = !!snapshot.rescueUsed;
    state.mpCampaign = snapshot;
    renderCampaign(snapshot);
    if (state.player && state.player[0]) {
      state.lives = state.player[0].lives;
      state.player[0].shield = state.player[0].shield;
    }
  }

  function beginPresentation() {
    if (state.multiplayerActive && Array.isArray(state.player)) return;
    state.multiplayerActive = true;
    state.mode = 'playing';
    state.difficulty = 'contencion';
    state.diff = NK.DIFFICULTIES && NK.DIFFICULTIES.contencion ? NK.DIFFICULTIES.contencion : state.diff;
    state.nodeIndex = 0;
    if (NK.entities && NK.entities.startPlayer) NK.entities.startPlayer();
    if (NK.ui && NK.ui.showHUD) NK.ui.showHUD(true);
  }

  function update(dt) {
    if (!state.multiplayerActive || !Array.isArray(state.player)) return;
    const blend = Math.min(1, Math.max(.08, (Number(dt) || 0) * 12));
    for (const player of state.player) {
      if (!player || !player.id) continue;
      const target = client.targets.get(player.id);
      if (!target) continue;
      player.x += (target.x - player.x) * blend;
      player.y += (target.y - player.y) * blend;
      player.vx = target.vx; player.vy = target.vy;
      player.shield = target.shield; player.lives = target.lives; player.alive = target.alive;
    }
  }

  function startHost() { connect('host'); }
  function join(code) { if (code) connect('join', code); }
  function stop() {
    client.active = false;
    clearInterval(client.inputTimer); client.inputTimer = null;
    clearInterval(client.pingTimer); client.pingTimer = null;
    clearTimeout(client.reconnectTimer);
    if (client.socket) client.socket.close();
    if (client.overlay) client.overlay.remove();
    client.overlay = null;
    state.multiplayerActive = false;
  }

  NK.multiplayer = { startHost, join, stop, applySnapshot, update, client };
  window.addEventListener('beforeunload', () => { if (client.active && client.socket) client.socket.close(); });
  const mpMode = qp.get('mp') || '';
  if (mpMode === 'host') startHost();
  else if (mpMode.indexOf('join=') === 0) join(mpMode.slice(5));
  else if (mpMode === 'join') join(qp.get('code') || '');
})(window.NK);
