/* ============================================================
   Eco - Protocolo Kraken
   Director de la campana: Amenaza, oleadas, Nodos y ciclos.
   ============================================================ */
(function (NK) {
  'use strict';

  const U = NK.utils;
  const A = NK.audio;
  const state = NK.state;
  const SCORE_NEON = ['#e8e2d2', '#78d8c2', '#d19a62', '#c66c68', '#ad7150'];
  const ECHO_SAMPLE_PERIOD = .28;
  const ECHO_FRAME_LIMIT = 240;
  /* Muestra testigo: ventana forense y muestreo del registro de ECO. */
  const WITNESS_WINDOW = 2.5;
  const WITNESS_SAMPLE_PERIOD = 0.05;

  function thresholdFor(nodeIndex) {
    const base = NK.THRESHOLDS[Math.min(nodeIndex, NK.THRESHOLDS.length - 1)] || 999999;
    return Math.round(base * (1 + (state.cycle - 1) * (NK.THRESHOLD_CYCLE_MULT - 1)));
  }

  function startRun(options) {
    const opts = options || {};
    const save = NK.save;
    try {
      const params = new URLSearchParams(location.search || '');
      const urlSeed = params.get('seed');
      if (urlSeed) NK.rng.setSeed(urlSeed);
      if (params.get('ship') && NK.SHIPS[params.get('ship')]) save.data.settings.ship = params.get('ship');
      if (params.get('difficulty') && NK.DIFFICULTIES[params.get('difficulty')]) save.data.settings.difficulty = params.get('difficulty');
      if (params.get('mode') && NK.RUN_MODES[params.get('mode')]) save.data.settings.runMode = params.get('mode');
    } catch (e) { /* sin location */ }
    const shipKey = NK.SHIPS[save.data.settings.ship] && save.hasShip(save.data.settings.ship)
      ? save.data.settings.ship
      : 'vega';
    const diffKey = NK.DIFFICULTIES[save.data.settings.difficulty] ? save.data.settings.difficulty : 'contencion';
    const paint = NK.SCRAP_PAINTS[save.data.settings.paint] || NK.SCRAP_PAINTS.standard;

    state.shipKey = shipKey;
    state.ship = Object.assign({}, NK.SHIPS[shipKey], { color: paint.color, color2: paint.color2 });
    state.difficulty = diffKey;
    state.diff = NK.DIFFICULTIES[diffKey];
    state.countermeasures = NK.save.consumeCountermeasures(diffKey);
    if (state.countermeasures && (state.countermeasures.bait || state.countermeasures.blindNode)) {
      if (NK.ui) NK.ui.showToast('ECO PREPARO SENUELO / RUIDO', 'memory');
    }
    state.cycle = Math.max(1, Math.min(NK.MAX_CYCLE, opts.cycle || 1));
    state.mode = 'playing';
    state.autoFireTimer = 0;
    state.score = 0;
    state.scoreColorIndex = 0;
    state.scoreChainKills = 0;
    state.scoreChainTimer = 0;
    state.scoreChainMultiplier = 1;
    state.threat = 0;
    state.nodeIndex = 0;
    state.elapsed = 0;
    state.runScrap = 0;
    state.scrapRemainder = 0;
    state.metaUpgrades = state.diff.oneLife ? { cadence: 0, navigation: 0, salvage: 0 } : Object.assign({}, save.data.upgrades);
    state.runStart = U.now();
    state.boss = null;
    state.bossActive = false;
    state.bossCooldown = 0;
    state.miniboss = null;
    state.minibossPending = null;
    state.minibossesDone = [];
    state.pendingRoute = null;
    state.activeRoute = null;
    state.anatomy = null;
    state.runMode = (options && options.runMode) || save.data.settings.runMode || 'campana';
    state.sealed = ((options && options.sealMode) || save.data.settings.sealMode || 'off') === 'sellado';
    state.sealBroken = false;
    state.chainTier = (options && options.chainTier) || save.data.settings.chainTier || 'contenida';
    if (!NK.CHAIN_TIERS[state.chainTier]) state.chainTier = 'contenida';
    state.chainHits = 0;
    state.camX = 0;
    state.camInit = false;
    state.recital = null;
    state.recitalPending = 0;
    // La nave se crea antes que cualquier organo: los jefes y los recitados
    // leen su posicion nada mas aparecer en escena.
    // Si el lienzo se habia roto, la incursion nueva lo arregla.
    if (NK.ui && NK.ui.clearRenderFault) NK.ui.clearRenderFault();
    NK.resetBuffs();
    NK.entities.startPlayer();
    if (state.runMode === 'recitados') {
      state.recital = { index: 0, timer: 0, clean: true, total: 0, done: 0, cleanCount: 0 };
      startRecital(0);
    }
    state.graze = 0;
    state.grazeFlash = 0;
    state.purgeReady = false;
    if (!NK.RUN_MODES[state.runMode]) state.runMode = 'campana';
    state.chainIndex = 0;
    state.chainTimer = state.runMode === 'descarga' ? 1.2 : 0;
    state.chainGuardians = [];
    state.routeHistory = [];
    state.runBrokenParts = [];
    state.leviathanMemory = null;
    state.bossBeams = [];
    state.calibrationLines = [];
    state.bossCysts = [];
    state.signalMarks = [];
    state.bossRocks = [];
    state.bossHooks = [];
    state.bossWalls = [];
    state.bossTentacles = [];
    state.bossReverseSpiral = null;
    state.hazard = { lanes: [], strips: [] };
    state.lastDamageSource = 'contacto';
    state.lastDamageDetail = null;
    state.dodgeHabit = 0;
    state.dodgeHabitRun = 0;
    state.focusTime = 0;
    state.reopenedNodes = [];
    state.beams = [];
    state.shockwaves = [];
    state.singularities = [];
    state.enemies = [];
    state.bullets = [];
    state.enemyBullets = [];
    state.powerups = [];
    state.activeSynergies = [];
    state.particles = [];
    state.texts = [];
    state.arcs = [];
    state.spawnTimer = 0.28;
    state.invuln = 0;
    state.flash = 0;
    state.shake = 0;
    state.slowFactor = 1;
    state.lastRun = null;
    state.lastRecordBeat = false;
    state.rescueUsed = false;
    const oldTrace = save.data.echoTrace;
    state.echoSource = oldTrace && Array.isArray(oldTrace.frames) && oldTrace.frames.length >= 4
      ? Object.assign({}, oldTrace, { frames: oldTrace.frames.map((frame) => frame.slice()) }) : null;
    state.echoCapture = [];
    state.echoCaptureTimer = 0;
    state.witnessBuffer = [];
    state.witnessTimer = 0;
    state.witness = null;
    state.echoEvent = null;
    state.echoActor = null;
    state.uid = 1;

    const kit = save.consumeRunKit(state.diff.oneLife);
    if (kit) {
      state.buffs[kit.buff] = kit.duration;
      if (NK.ui) NK.ui.showToast('ECO IMPRIME - ' + kit.name, 'loot');
    }

    save.data.stats.runs += 1;
    save.persist();

    A.ensure();
    if (NK.ui) {
      NK.ui.setOverlay(null);
      NK.ui.showHUD(true);
      NK.ui.hideBossBar();
      NK.ui.hideBossIntro();
      NK.ui.hideThreat(false);
      NK.ui.updateHUD();
      if (NK.ui.setScoreNeon) NK.ui.setScoreNeon('#fff45c');
      if (NK.ui.updateScoreChain) NK.ui.updateScoreChain(0, 1, 0);
      NK.ui.updateThreat();
      NK.ui.showBanner('NODO 01 - VIGIA');
      if (state.echoSource) NK.ui.showToast('ECO RECUPERA UNA DERIVA DE UN DESCENSO ANTERIOR.', 'memory');
    }
    A.sfxLevel();
  }

  function addScore(base, x, y, colorOverride) {
    const multiplier = state.scoreChainTimer > 0 ? (state.scoreChainMultiplier || 1) : 1;
    // El graze multiplica la puntuacion: esquivar cerca rinde mas que lejos.
    // En FOCO la puntuacion del roce se multiplica: la concentracion renta.
    const grazeMult = Math.min(2.5, (1 + Math.floor((state.graze || 0) / 20) * .1) * (state.focus ? 1.3 : 1));
    const sealMult = state.sealed ? 2 : 1;
    const amount = Math.round(base * state.diff.score * multiplier * grazeMult * sealMult);
    state.score += amount;
    if (x !== undefined && y !== undefined) {
      const rewardColor = colorOverride || (amount >= 1000 ? '#fff45c' : amount >= 250 ? '#ff49dc' : '#35f6ff');
      NK.entities.popText(x, y, '+' + amount, rewardColor, 'score');
    }
    if (colorOverride && NK.ui && NK.ui.setScoreNeon) NK.ui.setScoreNeon(colorOverride);
    if (NK.ui) NK.ui.updateHUD();
    return amount;
  }

  function announceScorePaints() {
    if (!NK.ui) return;
    for (const key of NK.save.lastScorePaintUnlocks || []) {
      const paint = NK.SCRAP_PAINTS[key];
      if (paint) NK.ui.showToast('ECO REIMPRIME - NUEVO ACABADO DE CASCO - ' + paint.name, 'ship');
    }
  }

  function addScrapRun(amount) {
    const boost = state.diff && state.diff.oneLife ? 0 : ((state.metaUpgrades && state.metaUpgrades.salvage) || 0) * .06;
    const exact = Math.max(0, amount) * (1 + boost) + (state.scrapRemainder || 0);
    const value = Math.floor(exact);
    state.scrapRemainder = exact - value;
    if (value > 0) NK.save.addScrap(value);
    state.runScrap += value;
    if (NK.ui) NK.ui.updateHUD();
    return value;
  }

  function onEnemyKilled(enemy) {
    if ((state.scoreChainTimer || 0) <= 0) {
      state.scoreChainKills = 0;
      state.scoreChainMultiplier = 1;
    }
    state.scoreChainKills = (state.scoreChainKills || 0) + 1;
    state.scoreChainTimer = 3.2;
    state.scoreChainMultiplier = Math.min(2, 1 + state.scoreChainKills * .1);
    if (NK.ui && NK.ui.updateScoreChain) NK.ui.updateScoreChain(state.scoreChainKills, state.scoreChainMultiplier, state.scoreChainTimer);
    const rewardColor = SCORE_NEON[state.scoreColorIndex % SCORE_NEON.length];
    state.scoreColorIndex = (state.scoreColorIndex + 1) % SCORE_NEON.length;
    addScore(enemy.score, enemy.x, enemy.y - 6, rewardColor);
    if (NK.rng.random() < NK.SCRAP_PER_KILL_CHANCE) addScrapRun(enemy.elite ? 2 : 1);
    if (!state.bossActive && state.nodeIndex < NK.BOSSES.length) {
      state.threat += enemy.threat * state.diff.threatMult;
      if (NK.ui) NK.ui.updateThreat();
      checkThreshold();
    }
  }

  function checkThreshold() {
    if (state.mode !== 'playing') return;
    // En DESCARGA CONTINUA no hay amenaza que contar: la cadena marca el ritmo.
    if (state.runMode === 'descarga') return;
    if (state.bossActive || state.boss || state.miniboss) return;
    if (state.bossCooldown > 0) return;
    if (state.nodeIndex >= NK.BOSSES.length) return;
    const need = thresholdFor(state.nodeIndex);
    const sentinel = NK.MINIBOSSES.find((entry) => entry.targetBoss === state.nodeIndex + 1 && !state.minibossesDone.includes(entry.key));
    if (sentinel && state.threat >= need * .58) {
      state.minibossPending = sentinel;
      if (!state.enemies.length) startMiniBoss(sentinel);
      return;
    }
    if (state.threat >= need) startBoss();
  }

  function startMiniBoss(def) {
    if (!def || state.miniboss || state.mode !== 'playing') return;
    state.minibossPending = null;
    state.bossCooldown = 0;
    NK.entities.spawnMiniBoss(def);
    if (NK.ui) NK.ui.showBanner('GUARDIAN DE CAMARA - ' + def.name);
  }

  function onMiniBossDefeated(def) {
    if (!def) return;
    if (state.runMode === 'descarga') {
      state.chainTimer = 0.9;
      if (NK.ui) NK.ui.showBanner('GUARDIAN ROTO - EL ORGANO SIGUE');
      return;
    }
    if (!state.minibossesDone.includes(def.key)) state.minibossesDone.push(def.key);
    const first = !NK.save.data.minibosses.includes(def.key);
    NK.save.registerMiniboss(def.key);
    addScore(700 + state.nodeIndex * 90, state.W / 2, state.H * .27);
    addScrapRun(55);
    NK.entities.applyPowerup('rapid');
    state.threat = Math.min(thresholdFor(state.nodeIndex), state.threat + thresholdFor(state.nodeIndex) * .12);
    state.bossCooldown = 1.35;
    state.spawnTimer = 1.4;
    if (NK.ui) {
      NK.ui.showBanner('GUARDIAN ROTO - +55 CHATARRA');
      NK.ui.updateHUD();
      NK.ui.updateThreat();
      if (first) NK.ui.showToast('ECO ARCHIVA - ' + def.name + ' - ' + def.memory, 'memory');
    }
    checkThreshold();
  }

  function saveEchoTrace() {
    if (!Array.isArray(state.echoCapture) || state.echoCapture.length < 4) return;
    const frames = state.echoCapture.slice(-ECHO_FRAME_LIMIT).map((frame, index, all) => [
      Math.round((frame[0] - all[0][0]) * 10) / 10, frame[1], frame[2], frame[3],
    ]);
    NK.save.data.echoTrace = {
      frames,
      duration: frames[frames.length - 1][0],
      node: state.nodeIndex,
      cycle: state.cycle,
      survived: state.mode === 'win',
    };
    NK.save.persist();
  }

  function captureEcho(dt) {
    if (state.player && state.W > 0 && state.H > 0) {
      state.echoCaptureTimer += dt;
      while (state.echoCaptureTimer >= ECHO_SAMPLE_PERIOD) {
        state.echoCaptureTimer -= ECHO_SAMPLE_PERIOD;
        state.echoCapture.push([
          Math.round(state.elapsed * 10) / 10,
          Math.round(U.clamp(state.player.x / state.W, 0, 1) * 1000),
          Math.round(U.clamp(state.player.y / state.H, 0, 1) * 1000),
          NK.input.isFiring() ? 1 : 0,
        ]);
        if (state.echoCapture.length > ECHO_FRAME_LIMIT) state.echoCapture.shift();
      }
      // Muestra testigo: buffer forense de los ultimos 2,5 s con la cercania
      // de Amenazas. Es lo que ECO usa para explicar como cayo el piloto.
      state.witnessTimer += dt;
      while (state.witnessTimer >= WITNESS_SAMPLE_PERIOD) {
        state.witnessTimer -= WITNESS_SAMPLE_PERIOD;
        let threat = 0;
        for (const bullet of state.enemyBullets) {
          if (U.dist2(bullet.x, bullet.y, state.player.x, state.player.y) < 150 * 150) threat += 1;
        }
        state.witnessBuffer.push([
          Math.round(state.elapsed * 100) / 100,
          Math.round(U.clamp(state.player.x / state.W, 0, 1) * 1000),
          Math.round(U.clamp(state.player.y / state.H, 0, 1) * 1000),
          Math.min(9, threat),
        ]);
        const cutoff = state.elapsed - WITNESS_WINDOW;
        while (state.witnessBuffer.length && state.witnessBuffer[0][0] < cutoff) state.witnessBuffer.shift();
      }
    }
    const event = state.echoEvent;
    if (!event) return;
    event.elapsed += dt;
    if (event.elapsed >= event.duration) {
      state.echoEvent = null;
      state.echoActor = null;
      return;
    }
    const from = Math.floor(event.from);
    const to = Math.max(from + 1, Math.floor(event.to));
    const phase = event.elapsed / event.duration;
    const index = Math.min(to, from + Math.floor(phase * (to - from)));
    const frame = event.frames[index];
    if (!frame) { state.echoActor = null; return; }
    state.echoActor = {
      x: frame[1] / 1000 * state.W,
      y: frame[2] / 1000 * state.H,
      firing: frame[3] === 1,
      alpha: event.key === 'last-signal' ? Math.min(1, (1 - phase) * 1.8) : .72,
      key: event.key,
    };
  }

  function beginEchoEvent(nodeId) {
    if (!state.echoSource || !state.echoSource.frames || state.echoSource.frames.length < 4) return;
    const record = NK.ECHO_RECORDS.find((entry) => entry.node === nodeId);
    if (!record) return;
    const frames = state.echoSource.frames;
    const from = record.key === 'drift' ? 0 : record.key === 'volley' ? Math.floor(frames.length * .34) : Math.floor(frames.length * .68);
    const to = Math.max(from + 3, frames.length);
    state.echoEvent = { key: record.key, frames, from, to, elapsed: 0, duration: 8.5 };
    NK.save.registerEcho(record.key);
    if (NK.ui) NK.ui.showToast('ECO REIMPRIME - ' + record.name.toUpperCase(), 'memory');
  }

  /* ---------------- la camara de recitados ---------------- */
  function startRecital(index) {
    const entry = NK.RECITADOS[index];
    if (!entry) return;
    state.nodeIndex = entry.boss - 1;
    state.bossCooldown = 0;
    NK.bosses.spawn();
    const boss = state.boss;
    if (!boss) return;
    // El organo no se mata: recita. Se sobrevive al tiempo.
    boss.recital = true;
    boss.attacks = [entry.attack];
    boss.timers = [1.4];
    boss.attackInterval = entry.interval;
    boss.farewells = [];
    state.recital = { index: index, timer: entry.duration, clean: true, total: entry.duration };
    if (NK.ui) {
      NK.ui.hideThreat(true);
      NK.ui.showBanner('RECITADO ' + (index + 1) + ' / ' + NK.RECITADOS.length + ' - ' + entry.name);
    }
  }

  function updateRecital(dt) {
    const recital = state.recital;
    if (!recital) return;
    if (recital.timer > 0) {
      recital.timer -= dt;
      if (recital.timer > 0) return;
    }
    // El recitado termina: se paga y empieza el siguiente.
    const entry = NK.RECITADOS[recital.index];
    const reward = recital.clean ? entry.reward : Math.round(entry.reward * .4);
    if (recital.clean) state.recital.cleanCount = (state.recital.cleanCount || 0) + 1;
    state.recital.done = (state.recital.done || 0) + 1;
    addScore(reward, state.W / 2, state.H * .3);
    if (NK.ui) {
      NK.ui.showBanner((recital.clean ? 'RECITADO LIMPIO - ' : 'RECITADO SUPERADO - ') + entry.name);
      NK.ui.showToast((recital.clean ? 'SIN UN SOLO IMPACTO - ' : 'CON IMPACTOS - ') + NK.utils.formatScore(reward), 'memory');
    }
    if (state.boss) { state.boss = null; state.bossActive = false; state.enemyBullets = []; }
    const next = recital.index + 1;
    if (next >= NK.RECITADOS.length) {
      endRunVictory();
      return;
    }
    state.recital.timer = 0;
    state.bossCooldown = 1.6;
    state.spawnTimer = 1.6;
    state.recitalPending = 1.8;
  }

  function startBoss() {
    if (state.mode !== 'playing' || state.boss || state.bossActive || state.nodeIndex >= NK.BOSSES.length) return;
    state.bossCooldown = 0;
    if (NK.ui) {
      NK.ui.hideThreat(true);
      NK.ui.showBossIntro(NK.BOSSES[state.nodeIndex]);
    }
    NK.bosses.spawn();
  }

  /* ---------------- KRAKEN RELEE ---------------- */
  /* Clave del organo en curso: sirve para archivar muertes y muestras. */
  function currentNodeKey() {
    if (state.boss) return 'nodo-' + state.boss.def.id;
    if (state.miniboss) return 'guardian-' + state.miniboss.def.key;
    return 'nodo-' + (state.nodeIndex + 1);
  }

  /* Protocolo Cero: la primera muerte en cada organo no cierra la incursion.
     KRAKEN repite el patron lethal y devuelve al piloto con margen. */
  function tryReopenAfterDeath(source, detail) {
    if (!state.diff || !state.diff.readsPlayer) return false;
    if (state.mode !== 'playing') return false;
    const key = currentNodeKey();
    if (!state.boss && !state.miniboss) return false;
    if (state.reopenedNodes && state.reopenedNodes.includes(key)) return false;
    if (!state.reopenedNodes) state.reopenedNodes = [];
    state.reopenedNodes.push(key);
    state.lives = 1;
    state.invuln = 2.2;
    state.flash = 0.6;
    state.shake = 12;
    state.enemyBullets = [];
    state.bossBeams = [];
    state.calibrationLines = [];
    NK.entities.burst(state.player.x, state.player.y, 26, '#78d8c2', 260, 3, 0.6);
    if (NK.ui) {
      NK.ui.showBanner('KRAKEN RELEE - REPITE TU MUERTE');
      NK.ui.showToast('PATRON REPETIDO - LA CAMARA TE DEVUELVE EL CASO', 'memory');
      NK.ui.updateHUD();
    }
    // La muestra testigo tambien se abre aqui: el piloto sobrevivio, pero la
    // camara ya guardo como lo va a matar.
    state.witness = {
      cause: source || 'contacto',
      node: state.nodeIndex,
      cycle: state.cycle,
      habit: state.dodgeHabit || 0,
      habitRun: Math.round((state.dodgeHabitRun || 0) * 10) / 10,
      frames: state.witnessBuffer.slice(),
      x: state.player ? Math.round(state.player.x) : 0,
      y: state.player ? Math.round(state.player.y) : 0,
    };
    NK.save.registerWitnessLog(state.witness);
    NK.bosses.replayLethalPattern(source, detail);
    return true;
  }

  function onBossDefeated(def) {
    if (NK.audio && NK.audio.musicScene) NK.audio.musicScene('combate');
    // El organo cae: la camara se limpia y el nodo avanza en ambos modos.
    state.bossActive = false;
    state.boss = null;
    state.nodeIndex = def.id;
    if (state.activeRoute && state.activeRoute.targetNode <= def.id) state.activeRoute = null;
    for (let i = state.enemies.length - 1; i >= 0; i--) if (state.enemies[i] && state.enemies[i].routeSac) state.enemies.splice(i, 1);
    state.anatomy = null;
    if (NK.ui) {
      NK.ui.hideBossIntro();
      NK.ui.hideBossBar();
      NK.ui.hideThreat(false);
    }
    if (state.runMode === 'descarga') {
      // El escudo vuelve, la vida no: la cadena es de una sola oportunidad.
      if (state.player && state.player.shield < state.maxShield) state.player.shield += 1;
      state.chainIndex = def.id;
      state.chainTimer = 2.5;
      state.chainGuardians = NK.MINIBOSSES
        .filter((entry) => entry.targetBoss === def.id + 1 && !state.minibossesDone.includes(entry.key))
        .map((entry) => entry.key);
      addScore(0, state.W / 2, state.H * .2);
      if (NK.ui) {
        NK.ui.updateHUD();
        NK.ui.updateThreat();
        NK.ui.showBanner('DESCARGA - ' + (NK.BOSSES[def.id] ? NK.BOSSES[def.id].name : 'SIGUIENTE') + ' EN CAMINO');
      }
      if (def.id >= NK.BOSSES.length) {
        endRunVictory();
        return;
      }
      state.bossCooldown = 2.6;
      state.spawnTimer = 1.6;
      A.sfxExplosion(true);
      return;
    }

    addScore(1000 + def.id * 500, state.W / 2, state.H * 0.32);
    addScrapRun(NK.BOSS_SCRAP[def.id] || 80);

    const meta = NK.save.registerBoss(def.id);
    const milestone = NK.save.registerMilestone(def.id);
    // Muestra testigo: al vencer un Nodo en Cero se abre su registro forense.
    if (state.diff && state.diff.readsPlayer) {
      const record = NK.save.deathRecord('nodo-' + def.id);
      NK.save.registerWitness('nodo-' + def.id, {
        attack: (record && record.attack) || 'contacto',
        x: record ? record.x : state.W / 2,
        y: record ? record.y : state.H / 2,
        cycle: state.cycle,
      });
      if (NK.ui) NK.ui.showToast('MUESTRA TESTIGO ABIERTA - NODO ' + def.id, 'memory');
    }
    if (def.id === 10 && state.leviathanMemory) NK.save.registerLeviathanMemory(state.leviathanMemory.key);
    NK.save.updateRecord(state.difficulty, {
      score: state.score,
      node: def.id,
      cycle: state.cycle,
    });
    announceScorePaints();

    if (NK.ui) {
      NK.ui.showBanner('NODO ' + U.pad2(def.id) + ' DESTRUIDO');
      NK.ui.refreshMeta();
      if (milestone) {
        NK.ui.refreshWorld();
        NK.ui.showToast('HITO - ' + milestone.name + ' - KIT, ARCHIVO Y PINTURA RECUPERADOS', 'memory');
      }
      if (meta.first && def.memory) NK.ui.showToast('ECO RECUERDA - ' + def.memory, 'memory');
      if (meta.module) {
        NK.ui.showToast('PLANO RECUPERADO - ' + NK.POWERUPS[meta.module].name + '. Visita el Taller.', 'loot');
      }
      if (meta.ship) {
        NK.ui.showToast('NAVE DESBLOQUEADA - ' + NK.SHIPS[meta.ship].name, 'ship');
      }
      if (def.id === 10 && state.leviathanMemory) NK.ui.showToast('ECO ARCHIVA - ' + state.leviathanMemory.name, 'memory');
      if (def.id >= NK.BOSSES.length) {
        endRunVictory();
        return;
      }
      NK.ui.updateHUD();
      NK.ui.updateThreat();
    }

    if (def.id >= NK.BOSSES.length) {
      endRunVictory();
      return;
    }

    state.bossCooldown = 2.6;
    state.spawnTimer = 1.6;
    A.sfxExplosion(true);

    const route = routeGate(def.id);
    if (route) {
      state.pendingRoute = route;
      state.mode = 'route';
      if (NK.ui) {
        NK.ui.showHUD(false);
        NK.ui.showRouteChoice(route);
      }
    }
    beginEchoEvent(def.id);
  }

  function routeGate(nodeId) {
    const gates = {
      2: {
        nodeId: 2, nextNode: 3, title: 'Bifurcacion de cultivo',
        intro: 'La Quinta Camara se divide bajo la antigua red de terraformacion. ECO detecta dos trazas posibles.',
        safe: { key: 'maintenance', name: 'Conducto de mantenimiento', room: 'PARED INTERNA - BAJA ACTIVIDAD', detail: 'La pared interna conserva placas de KRAKEN. Menos cuerpos interceptaran el corredor.', reward: '~9% menos oleadas - 60 de chatarra - escudo reparado si falta; si no, rafaga' },
        risk: { key: 'incubator', name: 'Nervio incubador', room: 'CAMARA DE ECLOSION - ACTIVIDAD ALTA', detail: 'El nervio esta lleno de larvas impresas. ECO puede extraer energia del enjambre. Saco de huevos: destruirlo deja 80 de chatarra; ignorarlo eclosiona un add.', reward: '~19% mas oleadas - +6% de velocidad de proyectiles - 120 de chatarra - pulso EMP' },
      },
      5: {
        nodeId: 5, nextNode: 6, title: 'Cruce del anillo magnetico',
        intro: 'El Carronero dejo abierto un paso por el drenaje y otro entre los restos que aun orbitan.',
        safe: { key: 'cold-drain', name: 'Drenaje frio', room: 'TUBERIA DE PURGA - FLUJO ESTABLE', detail: 'El fluido de terraformacion amortigua los disparos y reduce el transito de defensas.', reward: '~9% menos oleadas - 60 de chatarra - escudo reparado si falta; si no, rafaga' },
        risk: { key: 'magnetic-field', name: 'Campo magnetico', room: 'CINTURON DE RESTOS - CAMPO INESTABLE', detail: 'El campo arrastra chatarra y proyectiles hacia el mismo corredor. ECO puede cosechar ambos.', reward: '~19% mas oleadas - +6% de velocidad de proyectiles - 120 de chatarra - pulso EMP' },
      },
      8: {
        nodeId: 8, nextNode: 9, title: 'Sifon de observacion',
        intro: 'La pupila del Oraculo dejo dos salidas. Una se oculta de la red sensorial; la otra atraviesa su foco.',
        safe: { key: 'decompression', name: 'Ruta de descompresion', room: 'CAMARA CIEGA - SENAL ATENUADA', detail: 'La camara ciega rompe la linea de vision de KRAKEN y deja respirar al piloto.', reward: '~9% menos oleadas - 60 de chatarra - escudo reparado si falta; si no, rafaga' },
        risk: { key: 'optic-tunnel', name: 'Tunel optico', room: 'CONDUCTO RETINAL - LECTURA DIRECTA', detail: 'El tunel alimenta a la defensa con tu posicion, pero el ojo expone su reserva de energia.', reward: '~19% mas oleadas - +6% de velocidad de proyectiles - 120 de chatarra - pulso EMP' },
      },
    };
    return gates[nodeId] || null;
  }

  function spawnRouteAnatomy(key) {
    const cfg = NK.ROUTE_ANATOMY && NK.ROUTE_ANATOMY[key];
    if (!cfg) return null;
    // La camara solo encuadra una parte del mundo. El saco debe nacer dentro
    // de la vista actual, no pegado al borde izquierdo del mapa.
    const viewW = state.viewW || (state.W / (NK.WORLD_SCALE || 1.5));
    const viewLeft = Number.isFinite(state.camX) ? state.camX : 0;
    const x = U.clamp(viewLeft + viewW * cfg.xFactor, 60, state.W - 60);
    const y = U.clamp(state.H * cfg.yFactor, 70, state.H * 0.62);
    const sac = NK.entities.spawnEnemy('ootheca', { x: x, y: y });
    if (!sac) return null;
    sac.hp = cfg.hp;
    sac.maxHp = cfg.hp;
    sac.r = cfg.radius;
    sac.targetY = y;
    sac.y = y;
    sac.vy = 0;
    sac.linger = 0;
    sac.fire = cfg.timer;
    sac.maxFire = cfg.timer;
    sac.routeSac = true;
    sac.routeKey = cfg.key;
    sac.noContact = true;
    sac.rewardScrap = cfg.rewardScrap;
    sac.resolved = false;
    state.anatomy = {
      key: cfg.key,
      resolved: false,
      x: x,
      y: y,
      timer: cfg.timer,
      maxTimer: cfg.timer,
      enemyUid: sac.uid,
    };
    if (NK.ui) {
      NK.ui.showBanner('RUTA DE INCUBACION - SACO DE HUEVOS EN LA ARENA');
      NK.ui.showToast('SACO DE HUEVOS EN LA ARENA', 'memory');
    }
    return sac;
  }

  function chooseRoute(key) {
    const gate = state.pendingRoute;
    if (state.mode !== 'route' || !gate) return false;
    const pick = key === 'risk' ? gate.risk : key === 'safe' ? gate.safe : null;
    if (!pick) return false;
    const risky = key === 'risk';
    state.activeRoute = {
      key: pick.key,
      targetNode: gate.nextNode,
      spawnMultiplier: risky ? 0.84 : 1.10,
      bulletMultiplier: risky ? 1.06 : 0.94,
    };
    state.routeHistory.push({ gate: gate.nodeId, route: pick.key });
    addScrapRun(risky ? 120 : 60);
    if (risky) NK.entities.applyPowerup('emp');
    else if (state.player.shield < state.maxShield) NK.entities.applyPowerup('shield');
    else NK.entities.applyPowerup('rapid');
    state.pendingRoute = null;
    state.mode = 'playing';
    if (pick.key === 'incubator' && NK.ROUTE_ANATOMY && NK.ROUTE_ANATOMY.incubator) {
      spawnRouteAnatomy('incubator');
    }
    if (NK.ui) {
      NK.ui.setOverlay(null);
      NK.ui.showHUD(true);
      NK.ui.updateHUD();
      NK.ui.updateThreat();
      NK.ui.showToast('ECO REGISTRA - ' + pick.name.toUpperCase(), risky ? 'loot' : 'memory');
    }
    return true;
  }

  function endRunVictory() {
    if (state.mode === 'win' || state.mode === 'over') return;
    const risky = state.routeHistory.filter((entry) => !['maintenance', 'cold-drain', 'decompression'].includes(entry.route)).length;
    // PURGA LIMPIA: encadenar los diez sin recibir un impacto tiene premio.
    if (state.runMode === 'descarga' && (state.chainHits || 0) === 0) {
      addScore(5000, state.W / 2, state.H * .24);
      if (NK.ui) NK.ui.showToast('PURGA LIMPIA - LA CAMARA NO TE TOCO', 'memory');
    }
    const endingKey = state.runMode === 'descarga'
      ? 'discharge'
      : NK.save.data.loreLogs.includes('quiet') && NK.save.data.leviathanMemories.length >= NK.LEVIATHAN_MEMORIES.length
        ? 'echo' : risky >= 2 ? 'breach' : 'repair';
    const ending = NK.ENDINGS[endingKey];
    NK.save.registerEnding(endingKey);
    state.mode = 'win';
    saveEchoTrace();
    state.echoEvent = null;
    state.echoActor = null;
    addScrapRun(NK.VICTORY_SCRAP_BONUS);
    state.lastRun = {
      score: Math.floor(state.score),
      node: NK.BOSSES.length,
      cycle: state.cycle,
      scrap: state.runScrap,
      victory: true,
      ending: endingKey,
      endingName: ending.name,
      endingLore: ending.lore,
      ship: state.ship.name,
      difficulty: state.diff.label,
    };
    state.lastRecordBeat = NK.save.updateRecord(state.difficulty, state.lastRun);
    announceScorePaints();
    NK.save.data.stats.victories += 1;
    NK.save.persist();
     if (NK.save && NK.save.updateDailyRecord) NK.save.updateDailyRecord(state.lastRun);


    if (NK.ui) {
      NK.ui.showHUD(false);
      NK.ui.hideBossBar();
      NK.ui.hideThreat(true);
      NK.ui.showWin(state.lastRun);
    }
    A.sfxVictory();
     if (NK.audio && NK.audio.music) NK.audio.music.focusLock = false;
     if (NK.audio && NK.audio.musicScene) NK.audio.musicScene('final-' + endingKey);
  }

  function playerDied() {
    if (state.mode !== 'playing') return;
    state.focusToggleLatch = false;
    if (NK.audio && NK.audio.focusMusic) NK.audio.focusMusic(false);
    // La concentracion se suelta con el piloto: la musica vuelve al abismo.
    state.focus = false;
    state.focusTouch = false;
    if (NK.audio && NK.audio.focusMusic) NK.audio.focusMusic(false);
    if (NK.audio && NK.audio.musicScene) NK.audio.musicScene('portada');
    state.mode = 'over';
    for (let i = state.enemies.length - 1; i >= 0; i--) if (state.enemies[i] && state.enemies[i].routeSac) state.enemies.splice(i, 1);
    state.anatomy = null;
    saveEchoTrace();
    state.echoEvent = null;
    state.echoActor = null;
    state.bossActive = false;
    // La camara archiva como termino la incursion: que patron mato al piloto.
    const deathKey = state.boss ? 'nodo-' + state.boss.def.id : (state.miniboss ? 'guardian-' + state.miniboss.def.key : null);
    if (deathKey) {
      NK.save.registerDeath(deathKey, {
        attack: state.lastDamageSource || 'contacto',
        x: state.player ? state.player.x : state.W / 2,
        y: state.player ? state.player.y : state.H / 2,
        cycle: state.cycle,
        habit: state.dodgeHabit || 0,
        habitRun: Math.round((state.dodgeHabitRun || 0) * 10) / 10,
        focusTime: state.focusTime || 0,
      });
    }
    state.lastRun = {
      score: Math.floor(state.score),
      node: state.nodeIndex,
      cycle: state.cycle,
      scrap: state.runScrap,
      victory: false,
      ship: state.ship.name,
      difficulty: state.diff.label,
    };
    // Muestra testigo: ECO congela la sesion forense de los ultimos 2,5 s.
    state.witness = {
      cause: state.lastDamageSource || 'contacto',
      node: state.nodeIndex,
      cycle: state.cycle,
      habit: state.dodgeHabit || 0,
      habitRun: Math.round((state.dodgeHabitRun || 0) * 10) / 10,
      frames: state.witnessBuffer.slice(),
      x: state.player ? Math.round(state.player.x) : 0,
      y: state.player ? Math.round(state.player.y) : 0,
    };
    NK.save.registerWitnessLog(state.witness);
    state.lastRecordBeat = NK.save.updateRecord(state.difficulty, state.lastRun);
    announceScorePaints();
    NK.save.persist();

    if (NK.ui) {
      NK.ui.showHUD(false);
      NK.ui.hideBossBar();
      NK.ui.hideThreat(true);
      NK.ui.showGameOver(state.lastRun);
    }
    A.sfxGameOver();
  }

  function rescueRun() {
    if (state.mode !== 'over' || state.diff.oneLife || state.rescueUsed) return false;
    if (!NK.save.spendScrap(NK.RESCUE_COST)) return false;
    state.rescueUsed = true;
    state.mode = 'playing';
    state.lives = 1;
    state.lifeSlots = Math.max(1, state.lifeSlots);
    state.player.shield = Math.min(state.maxShield, Math.max(1, state.player.shield));
    state.player.x = U.clamp(state.player.x, 28, state.W - 28);
    state.player.y = U.clamp(state.player.y, state.H * .55, state.H - 40);
    state.invuln = 3.2;
    state.dodgeCooldown = 0;
    state.enemyBullets = [];
    state.bossBeams = [];
    state.calibrationLines = [];
    state.bossCysts = [];
    state.bossRocks = [];
    state.bossHooks = [];
    state.bossWalls = [];
    state.bossTentacles = [];
    state.bossReverseSpiral = null;
    state.beams = [];
    state.shockwaves = [];
    state.bossActive = !!(state.boss || state.miniboss);
    state.lastRun = null;
    if (NK.ui) {
      NK.ui.setOverlay(null);
      NK.ui.showHUD(true);
      NK.ui.hideThreat(false);
      if (state.boss) NK.ui.showBossBar(state.boss);
      else if (state.miniboss) NK.ui.showMiniBossBar(state.miniboss);
      NK.ui.updateHUD();
      NK.ui.updateThreat();
      NK.ui.showBanner('ECO REIMPRIME - ULTIMA OPORTUNIDAD');
      NK.ui.showToast('Rescate usado - invulnerabilidad breve - no disponible otra vez', 'memory');
    }
    return true;
  }

  function descend() {
    if (state.mode !== 'win') return;
    const nextCycle = state.cycle + 1;
    startRun({ cycle: Math.min(NK.MAX_CYCLE, nextCycle) });
  }

  function spawnWave(dt) {
    if (state.bossActive || state.boss || state.minibossPending || state.miniboss || state.bossCooldown > 0) return;
    if (state.nodeIndex >= NK.BOSSES.length) return;
    state.spawnTimer -= dt;
    if (state.spawnTimer > 0) return;

    const routePressure = state.activeRoute && state.activeRoute.targetNode === state.nodeIndex + 1 ? state.activeRoute.spawnMultiplier : 1;
    const base = Math.max(0.35, 0.70 - state.nodeIndex * 0.035) * state.diff.spawn * routePressure;
    state.spawnTimer = base * U.rand(0.72, 1.18) / (1 + (state.cycle - 1) * 0.08);
    NK.entities.spawnRandomEnemy();
    if (state.nodeIndex >= 4 && NK.rng.random() < 0.25) NK.entities.spawnRandomEnemy();
    if (state.nodeIndex >= 7 && NK.rng.random() < 0.16) NK.entities.spawnRandomEnemy();
  }

  function update(dt) {
    if (state.mode !== 'playing') return;
    if (NK.audio && typeof NK.audio.updateSilence === 'function') NK.audio.updateSilence(dt);

    state.elapsed += dt;
    if (state.focus) state.focusTime += dt;
    if ((state.scoreChainTimer || 0) > 0) {
      state.scoreChainTimer = Math.max(0, state.scoreChainTimer - dt);
      if (state.scoreChainTimer === 0) breakScoreChain();
    }
    captureEcho(dt);
    if (state.bossCooldown > 0) state.bossCooldown = Math.max(0, state.bossCooldown - dt);

    NK.entities.updateBuffs(dt);
    NK.entities.updatePlayer(dt);
     if (state.player && NK.audio && NK.audio.musicShipLow) { const ratio = state.player.maxHp ? state.player.hp / state.player.maxHp : 1; NK.audio.musicShipLow(ratio < 0.35); }
    NK.entities.updatePowerups(dt);
    NK.entities.updateEnemies(dt);
    if (state.minibossPending && !state.enemies.length) startMiniBoss(state.minibossPending);
    if (state.miniboss) NK.entities.updateMiniBoss(dt);
    if (state.boss) NK.bosses.update(dt);
    NK.entities.updateBullets(dt);
    NK.entities.updateEnemyBullets(dt);
    NK.entities.updateEffects(dt);

    if (state.mode !== 'playing') return;
    if (state.runMode === 'recitados') {
      if (state.recitalPending > 0) {
        state.recitalPending -= dt;
        if (state.recitalPending <= 0 && state.recital) startRecital(state.recital.index + 1);
      }
      updateRecital(dt);
    }
    if (state.runMode === 'descarga' && state.chainTimer > 0) {
      state.chainTimer -= dt;
      if (state.chainTimer <= 0 && !state.boss && !state.miniboss) {
        if (state.chainGuardians.length) {
          const key = state.chainGuardians.shift();
          const guardian = NK.MINIBOSSES.find((entry) => entry.key === key);
          if (guardian) startMiniBoss(guardian);
          else state.chainTimer = 0.4;
        } else {
          startBoss();
        }
      }
    }
    spawnWave(dt);
    checkThreshold();
  }

  function breakScoreChain() {
    const wasActive = (state.scoreChainTimer || 0) > 0 || (state.scoreChainKills || 0) > 0;
    state.scoreChainTimer = 0;
    state.scoreChainKills = 0;
    state.scoreChainMultiplier = 1;
    if (wasActive && NK.ui && NK.ui.updateScoreChain) NK.ui.updateScoreChain(0, 1, 0);
  }

  function resetRun() { state.countermeasures = { bait: false, blindNode: null }; state.focusTime = 0; }
  NK.director = {
    startRun,
    resetRun,
    update,
    addScore,
    breakScoreChain,
    addScrapRun,
    onEnemyKilled,
    onBossDefeated,
    onMiniBossDefeated,
    playerDied,
    rescueRun,
    endRunVictory,
    descend,
    thresholdFor,
    checkThreshold,
    startBoss,
    chooseRoute,
    spawnRouteAnatomy,
    tryReopenAfterDeath,
    currentNodeKey,
    startRecital,
    updateRecital,
  };
})(window.NK = window.NK || {});
