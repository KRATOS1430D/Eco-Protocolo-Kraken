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

  /* T3: conversion score -> chatarra al final de la partida */
  function convertScoreToScrap() {
    const cfg = NK.SCORE_TO_SCRAP;
    if (!cfg || !cfg.enabled) return 0;
    // CERO ya no esta excluido: tiene economia propia (~1300 scrap/run) y conversion es proporcional (cap 200 ~15%)
    const score = Math.floor(state.score || 0);
    if (score < (cfg.minScore || 1000)) return 0;
    const scrap = Math.min(cfg.cap || 200, Math.floor(score * (cfg.rate || 0.05)));
    if (scrap > 0) addScrapRun(scrap);
    return scrap;
  }

  /* Modo de prueba por URL (?dev=1): no escribe en el guardado real. */
  function devDanmakuFromOptions(opts) {
    if (!opts) return null;
    const bossId = Number(opts.devBoss) || 0;
    const rush = !!opts.devRush;
    if (!rush && !(bossId >= 1 && bossId <= NK.BOSSES.length)) return null;
    return {
      active: true,
      finished: false,
      rush: rush,
      queue: rush ? [1, 4, 6, 7] : [bossId],
      index: 0,
      abyss: !!opts.devAbyss,
      phase: opts.devPhase === 2 ? 2 : 1,
      sealBroken: !!opts.devSealBroken,
      seed: typeof opts.devSeed === 'string' && opts.devSeed.trim() ? opts.devSeed.trim().slice(0, 20) : '',
      architect: !!opts.devArchitect,
      pending: 0,
      timer: 0,
    };
  }

  const seenBossIntros = new Set();

  function startRun(options) {
    const opts = options || {};
    state.skipSeenIntro = !!opts.skipSeenIntro;
    state.perfectDodges = 0;
    state.multiplayerSession = !!opts.multiplayerHost;
    const multiplayerHost = state.multiplayerSession;
    const save = NK.save;
    const dev = devDanmakuFromOptions(opts);
    const devMode = !!dev;
    state.devDanmaku = dev;
    /* Invasión semanal: semilla fija, Nodo de la semana y CONTENCIÓN.
       opts.weekly puede ser true (semana actual) o una clave 'YYYY-Www' pasada. */
    const weekly = !devMode && opts.weekly && NK.weekly
      ? NK.weekly.info(typeof opts.weekly === 'string' ? opts.weekly : undefined) : null;
    try {
      const params = new URLSearchParams(location.search || '');
      const urlSeed = params.get('seed');
      if (urlSeed) NK.rng.setSeed(urlSeed);
      if (!multiplayerHost && !devMode && params.get('ship') && NK.SHIPS[params.get('ship')]) save.data.settings.ship = params.get('ship');
      const requestedDiff = params.get('difficulty');
      if (!multiplayerHost && !devMode && !weekly && requestedDiff && NK.DIFFICULTIES[requestedDiff]
        && (requestedDiff !== 'maximo' || save.data.maxProtocolUnlocked)) {
        save.data.settings.difficulty = requestedDiff;
      }
      if (!multiplayerHost && !devMode && !weekly && params.get('mode') && NK.RUN_MODES[params.get('mode')]) save.data.settings.runMode = params.get('mode');
    } catch (e) { /* sin location */ }
    const shipKey = NK.SHIPS[save.data.settings.ship] && save.hasShip(save.data.settings.ship)
      ? save.data.settings.ship
      : 'vega';
    const requestedDifficulty = devMode
      ? (dev.abyss ? 'maximo' : 'contencion')
      : weekly ? 'contencion'
      : multiplayerHost ? (opts.multiplayerDifficulty || 'contencion') : save.data.settings.difficulty;
    const diffKey = NK.DIFFICULTIES[requestedDifficulty]
      && (requestedDifficulty !== 'maximo' || save.data.maxProtocolUnlocked || multiplayerHost || devMode)
      ? requestedDifficulty
      : (requestedDifficulty === 'maximo' ? 'cerco' : 'contencion');
    if (!multiplayerHost && !devMode && requestedDifficulty !== diffKey) { save.data.settings.difficulty = diffKey; save.persist(); }
    const paint = NK.SCRAP_PAINTS[save.data.settings.paint] || NK.SCRAP_PAINTS.standard;

    state.shipKey = shipKey;
    state.ship = Object.assign({}, NK.SHIPS[shipKey], { color: paint.color, color2: paint.color2 });
    state.difficulty = diffKey;
    state.diff = NK.DIFFICULTIES[diffKey];
    state.countermeasures = (multiplayerHost || devMode) ? {} : NK.save.consumeCountermeasures(diffKey);
    if (state.countermeasures && (state.countermeasures.bait || state.countermeasures.blindNode)) {
      if (NK.ui) NK.ui.showToast('ECO PREPARÓ SEÑUELO / RUIDO', 'memory');
    }
    state.cycle = Math.max(1, Math.min(NK.MAX_CYCLE, opts.cycle || 1));

    // Determinar runMode ANTES de la logica de semilla
    state.runMode = (devMode || weekly) ? 'campana' : ((opts && opts.runMode) || save.data.settings.runMode || 'campana');
    if (!NK.RUN_MODES[state.runMode]) state.runMode = 'campana';
    state.architectMode = !!(opts && opts.architect);
    if (state.architectMode && NK.rng && typeof NK.rng.setSeed === 'function' && typeof NK.dateKey === 'function') {
      NK.rng.setSeed('architect-' + NK.dateKey());
    }
    // Press Your Luck: EXCLUSIVO de Boss Rush (descarga) y Modo Arquitecto (NUNCA campana).
    state.pressLuckActive = !!(state.runMode === 'descarga' || state.architectMode);
    state.pressLuckPot = 0;
    state.pressLuckBanked = 0;
    state.pressLuckMult = 1.0;
    state.pressLuckDepth = 0;
    state.encounterHit = false;
    state.encounterShieldUsed = false;

    // MODO ESPEJO / NODO 0 / FUSIONES TEMPORALES: estado de incursion.
    // Solo se activan desde ajustes, con desenlaces ya registrados en v14.
    state.mirrorMode = !devMode && !!save.data.settings.mirrorMode && (save.data.endings || []).length > 0;
    const soloOrganos = state.runMode === 'descarga' || state.runMode === 'recitados' || state.runMode === 'calibration';
    state.seedPrologue = !!save.data.settings.seedPrologue && !soloOrganos && !devMode && !weekly;
    state.seedPending = state.seedPrologue;
    state.fusions = {};
    state.activeFusions = [];
    state.fusionUsed = [];
    state.activeRelics = [];
    state.pendingRelicKey = null;
    state.relicVictoryPending = false;
    state.pendingModChoices = null;
    if (NK.runMods && typeof NK.runMods.restore === 'function') {
      NK.runMods.restore(state, Array.isArray(opts.keepRunMods) ? opts.keepRunMods : []);
    } else {
      state.runMods = Array.isArray(opts.keepRunMods) ? opts.keepRunMods.slice(0, 5) : [];
    }
    state.relicVictoryTimer = 0;
    state.relicGeminiCounter = 0;
    state.relicGrazeRemainder = 0;

    // T5: calibracion diaria - semilla fija por fecha (SOLO si no hay seed en URL)
    const urlParams = new URLSearchParams(location.search || '');
    const hasUrlSeed = urlParams.get('seed') != null;
    if (weekly) {
      NK.rng.setSeed(weekly.seedLabel);
    } else if (dev && dev.seed) {
      NK.rng.setSeed(dev.seed);
    } else if (!hasUrlSeed && state.runMode === 'calibration' && (opts.daily || save.data.settings.runMode === 'calibration')) {
      const dailySeed = NK.dateKey();
      NK.rng.setSeed(dailySeed);
    }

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
    state.contractShieldUsed = false;
    state.contractFocusUsed = false;
    state.contractPowerUsed = false;
    state.contractDashUsed = false;
    state.archivoSeen = false;
    state.incursionDeaths = 0;
    state.coopNodeDeaths = {};
    state.deathPattern = null;
    state.deathDetail = null;
    // Paso 7: ABISMO abre con tu celda dominante hostil. La zona se calcula
    // del genoma acumulado, no de la ultima incursion.
    state.deniedZone = null;
    if (state.diff && state.diff.abyss && state.diff.abyss.deniedZone) {
      const aggregate = NK.genome && typeof NK.genome.aggregate === 'function' ? NK.genome.aggregate() : null;
      const zone = aggregate && aggregate.vector ? aggregate.vector[1] : 4;
      const lane = Math.min(2, Math.max(0, Math.round(Number(zone)) % 3));
      state.deniedZone = {
        active: true,
        lane: lane,
        extraLanes: [],
        spawnTimer: state.diff.abyss.deniedZone.spawnEvery,
        expandTimer: 0,
        phase: 'off',
        announcedNode: 0,
      };
    }
    const workshopSealed = !!(state.diff && (state.diff.oneLife || (state.diff.abyss && state.diff.abyss.noWorkshop)));
    state.metaUpgrades = (multiplayerHost || workshopSealed)
      ? { cadence: 0, navigation: 0, salvage: 0 }
      : Object.assign({}, save.data.upgrades);
    state.runStart = U.now();
    try { if (NK.sessionLog) NK.sessionLog.clear(); } catch (e) { /* el registro nunca rompe la incursion */ }
    state.boss = null;
    state.bossActive = false;
    state.bossCooldown = 0;
    state.miniboss = null;
    state.minibossPending = null;
    state.minibossesDone = [];
    state.pendingRoute = null;
    state.activeRoute = null;
    state.anatomy = null;
    state.sealBroken = !!(dev && dev.sealBroken);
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
      state.recital = { index: 0, moveIndex: 0, clean: true, done: 0, cleanCount: 0, completedMovements: 0 };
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
    state.runHits = 0;
    state.runPowerupsCollected = 0;
    state.runBossHits = {};
    state.runScoreChainBreaks = 0;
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
    state.bossScars = [];
    if (state.boss) state.boss.spiralSeam = null;
    state.hazard = { lanes: [], strips: [] };
    state.lastDamageSource = 'contacto';
    state.lastDamageDetail = null;
    state.dodgeHabit = 0;
    state.dodgeHabitRun = 0;
    state.focusTime = 0;
    state.reopenedNodes = [];
    state.weekly = weekly ? { key: weekly.key, node: weekly.node, seed: weekly.seedLabel } : null;
    state.beams = [];
    state.shockwaves = [];
    state.singularities = [];
    state.enemies = [];
    state.bullets = [];
    state.enemyBullets = [];
    state.powerups = [];
    state.activeSynergies = [];
    if (NK.entities && NK.entities.resetParticles) NK.entities.resetParticles();
    state.texts = [];
    state.arcs = [];
    state.spawnTimer = 0.28;
    state.waveBeatCount = 0;
    state.lastPowerupDropAt = -Infinity;
    state.lastPowerupDropWave = -1;
    state.nodePowerupDrops = 0;
    state.nodePowerupDropNode = 0;
    state.invuln = 0;
    state.flash = 0;
    state.shake = 0;
    state.slowFactor = 1;
    state.hitstop = 0;
    state.bossDeathSlow = 0;
    state.particleCap = NK.JUICE ? NK.JUICE.particleCap : 520;
    state.lastRun = null;
    state.lastRecordBeat = false;
    state.rescueUsed = false;
    const oldTrace = multiplayerHost ? null : save.data.echoTrace;
    state.echoSource = oldTrace && Array.isArray(oldTrace.frames) && oldTrace.frames.length >= 4
      ? Object.assign({}, oldTrace, { frames: oldTrace.frames.map((frame) => frame.slice()) }) : null;
    state.echoCapture = [];
    state.echoCaptureTimer = 0;
    state.witnessBuffer = [];
    state.witnessTimer = 0;
    state.witness = null;
    state.krakenNote = '';
    state.echoEvent = null;
    state.echoActor = null;
    state.uid = 1;

    const kit = (multiplayerHost || devMode) ? null : save.consumeRunKit(workshopSealed);
    if (kit) {
      state.buffs[kit.buff] = kit.duration;
      if (NK.ui) NK.ui.showToast('ECO IMPRIME - ' + kit.name, 'loot');
    }

    if (!multiplayerHost && !devMode) {
      save.data.stats.runs += 1;
      save.persist();
    }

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
      NK.ui.showBanner(dev ? ((dev.architect ? 'ARQUITECTO - ' : 'DEV - ') + NK.BOSSES[dev.queue[0] - 1].name) : weekly ? 'INVASIÓN SEMANAL - ' + weekly.seedLabel : 'NODO 01 - VIGÍA');
      if (weekly) NK.ui.showToast('INVASIÓN SEMANAL - NODO ' + U.pad2(weekly.node) + ' - SEMILLA ' + weekly.seedLabel + ' - PROTOCOLO CONTENCIÓN', 'memory');
      if (state.diff && state.diff.abyss) {
        NK.ui.showToast('PROTOCOLO ABISMO - GUARDIANES ANTES Y RECARGA DE ESCUDO LENTA', 'memory');
      }
      if (state.echoSource) NK.ui.showToast('ECO RECUPERA UNA DERIVA DE UN DESCENSO ANTERIOR.', 'memory');
      if (state.seedPending) {
        NK.ui.showBanner('PRÓLOGO - LA SEMILLA');
        NK.ui.showToast('PRÓLOGO - LA SEMILLA - UN ÓRGANO FUERA DEL ÍNDICE DE LA CAMPAÑA', 'memory');
      }
      if (state.mirrorMode) NK.ui.showToast('MODO ESPEJO - KRAKEN LEERÁ TU ÚLTIMA HUELLA', 'memory');
    }
    if (NK.narrative) {
      NK.narrative.reset();
      // El prologo de LA SEMILLA va antes del Nodo 1: su apertura espera.
      // El modo dev o reintento rapido salta la narrativa de apertura.
      if (!devMode && !weekly && !state.seedPending && !state.skipSeenIntro) {
        if (state.cycle === 1 && !multiplayerHost) NK.narrative.playOpening();
        NK.narrative.open(1);
      }
    }
    A.sfxLevel();
    if (dev) {
      state.nodeIndex = dev.queue[0] - 1;
      state.threat = 0;
      state.bossCooldown = 0;
      state.spawnTimer = 999;
      if (NK.ui) { NK.ui.hideThreat(false); NK.ui.updateThreat(); }
      NK.bosses.spawn();
      if (dev.phase === 2 && state.boss) {
        state.boss.phase = 2;
        state.boss.hp = Math.min(state.boss.hp, Math.max(1, Math.floor((state.boss.maxHp || state.boss.hp) * 0.6)));
      }
    }
    if (weekly) {
      // Arranque real en el Nodo de la semana: sin oleada previa ni prólogo.
      state.nodeIndex = weekly.node - 1;
      state.threat = 0;
      state.bossCooldown = 0;
      state.spawnTimer = 999;
      if (NK.ui) { NK.ui.hideThreat(true); NK.ui.updateThreat(); }
      NK.bosses.spawn();
    }
    if (!dev && !weekly && Number.isInteger(opts.retryNode) && opts.retryNode >= 0 && opts.retryNode < NK.BOSSES.length) {
      state.nodeIndex = opts.retryNode;
      state.threat = 0;
      state.bossCooldown = 0;
      if (opts.retryBoss) {
        state.spawnTimer = 999;
        startBoss();
      }
    }
  }

  function retryInstant() {
    if (state.multiplayerSession) return false;
    const retryNode = Number.isInteger(state.lastDefeatNode) ? state.lastDefeatNode : state.nodeIndex;
    const retryBoss = Number(state.lastDefeatBossId) > 0;
    const keepCycle = state.cycle || 1;
    const keepMode = state.runMode || 'campana';
    const keepWeekly = state.weekly ? state.weekly.key : false;
    const keepRunMods = NK.runMods ? NK.runMods.serialize(state) : (Array.isArray(state.runMods) ? state.runMods.slice() : []);
    startRun({
      skipSeenIntro: true,
      retryNode,
      retryBoss,
      cycle: keepCycle,
      runMode: keepMode,
      weekly: keepWeekly,
      keepRunMods,
    });
    return true;
  }

  function addScore(base, x, y, colorOverride) {
    const multiplier = state.scoreChainTimer > 0 ? (state.scoreChainMultiplier || 1) : 1;
    // El graze multiplica la puntuacion: esquivar cerca rinde mas que lejos.
    // En FOCO la puntuacion del roce se multiplica: la concentracion renta.
    const grazeMult = Math.min(2.5, (1 + Math.floor((state.graze || 0) / 20) * .1) * (state.focus ? 1.3 : 1));
    // FUSION TEMPORAL ECO DESDOBLADO: la senal vale mas durante 6 s.
    const fusionMult = state.fusions && (state.fusions['eco-espejo'] || 0) > 0 ? 1.25 : 1;
    const amount = Math.round(base * state.diff.score * multiplier * grazeMult * fusionMult);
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
    const sealed = !!(state.diff && (state.diff.oneLife || (state.diff.abyss && state.diff.abyss.noWorkshop)));
    const boost = sealed ? 0 : ((state.metaUpgrades && state.metaUpgrades.salvage) || 0) * .06;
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
    if (state.devDanmaku && state.devDanmaku.active) return;
    // En DESCARGA CONTINUA no hay amenaza que contar: la cadena marca el ritmo.
    if (state.runMode === 'descarga') return;
    if (state.bossActive || state.boss || state.miniboss) return;
    if (state.bossCooldown > 0) return;
    if (state.nodeIndex >= NK.BOSSES.length) return;
    const need = thresholdFor(state.nodeIndex);
    const guardianAt = state.diff && state.diff.abyss && Number.isFinite(state.diff.abyss.guardianAt)
      ? state.diff.abyss.guardianAt : .58;
    const sentinel = NK.MINIBOSSES.find((entry) => entry.targetBoss === state.nodeIndex + 1 && !state.minibossesDone.includes(entry.key));
    if (sentinel && state.threat >= need * guardianAt) {
      state.minibossPending = sentinel;
      // Antes solo se llamaba si no quedaba ningun enemigo. Un enemigo nacido
      // fuera del encuadre podia no morir nunca y bloquear el Nodo para siempre.
      startMiniBoss(sentinel);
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
    if (NK.narrative && typeof NK.narrative.playGuardianScene === 'function') NK.narrative.playGuardianScene(def.key, def);
  }

  function onMiniBossDefeated(def) {
    if (!def) return;
    if (state.runMode === 'descarga') {
      state.chainTimer = 0.9;
      if (NK.ui) NK.ui.showBanner('GUARDIAN ROTO - EL ORGANO SIGUE');
      return;
    }
    if (!state.minibossesDone.includes(def.key)) state.minibossesDone.push(def.key);
    const first = !state.multiplayerSession && !NK.save.data.minibosses.includes(def.key);
    if (!state.multiplayerSession) NK.save.registerMiniboss(def.key);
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
    if (NK.narrative && NK.narrative.playGuardianResult) NK.narrative.playGuardianResult(def.key, 'victory');
    if (NK.anomalies && typeof NK.anomalies.rollReward === 'function') NK.anomalies.rollReward(state);
    state.encounterHit = false;
    state.encounterShieldUsed = false;
    // Tanda 4: ofrecer Adaptaciones de ECO (1 de 3) tras derrotar al Guardian.
    // Solo pausa cuando existe UI real montada (no bloquea tests headless).
    if (NK.runMods && !state.multiplayerSession && NK.ui && typeof NK.ui.showModChoice === 'function') {
      const choices = NK.runMods.rollChoices(state, 3);
      if (choices.length) {
        state.pendingModChoices = choices;
        const opened = NK.ui.showModChoice(choices, def);
        if (opened === true) { state.mode = 'mod-choice'; return; }
      }
    }
    checkThreshold();
  }

  function saveEchoTrace() {
    if (!Array.isArray(state.echoCapture) || state.echoCapture.length < 4) return;
    const frames = state.echoCapture.slice(-ECHO_FRAME_LIMIT).map((frame, index, all) => [
      Math.round((frame[0] - all[0][0]) * 10) / 10, frame[1], frame[2], frame[3],
    ]);
    if (state.multiplayerSession) return;
    NK.save.data.echoTrace = {
      frames,
      duration: frames[frames.length - 1][0],
      node: state.nodeIndex,
      cycle: state.cycle,
      survived: state.mode === 'win',
    };
    if (!state.multiplayerSession) NK.save.persist();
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
    if (!entry || !Array.isArray(entry.movements) || !entry.movements.length) return;
    const progress = state.recital || {};
    state.nodeIndex = entry.boss - 1;
    state.bossCooldown = 0;
    NK.bosses.spawn();
    const boss = state.boss;
    if (!boss) return;
    // El organo no se mata: se sobrevive a sus tres movimientos.
    boss.recital = true;
    boss.farewells = [];
    state.recital = {
      index: index,
      moveIndex: 0,
      clean: true,
      done: progress.done || 0,
      cleanCount: progress.cleanCount || 0,
      completedMovements: progress.completedMovements || 0,
    };
    state.recitalPending = 0;
    beginRecitalMove(0);
  }

  function beginRecitalMove(moveIndex) {
    const recital = state.recital;
    if (!recital || !state.boss || state.mode !== 'playing') return false;
    const entry = NK.RECITADOS[recital.index];
    const movement = entry && entry.movements[moveIndex];
    if (!movement || !NK.bosses.beginRecitalMovement(movement)) return false;
    recital.moveIndex = moveIndex;
    recital.transitioning = false;
    recital.nextMoveIndex = null;
    recital.nextRecitalIndex = null;
    state.recitalPending = 0;
    if (NK.ui) {
      NK.ui.hideThreat(false);
      NK.ui.showBanner('RECITAL ' + U.pad2(recital.index + 1) + '/08 - MOV ' + (moveIndex + 1) + '/3 - ' + movement.name);
      NK.ui.updateThreat();
    }
    if (NK.bosses.updateBossBar) NK.bosses.updateBossBar();
    return true;
  }

  function clearRecitalHazards() {
    state.enemyBullets = [];
    state.bossBeams = [];
    state.calibrationLines = [];
    state.bossCysts = [];
    state.signalMarks = [];
    state.bossRocks = [];
    state.bossHooks = [];
    state.bossWalls = [];
    state.bossTentacles = [];
    state.bossScars = [];
    if (state.boss) state.boss.spiralSeam = null;
    state.hazard = { lanes: [], strips: [] };
  }

  function onRecitalMovementComplete() {
    const recital = state.recital;
    if (!recital || recital.transitioning || state.runMode !== 'recitados' || state.mode !== 'playing') return;
    const entry = NK.RECITADOS[recital.index];
    if (!entry) return;
    recital.transitioning = true;
    recital.completedMovements = (recital.completedMovements || 0) + 1;
    const nextMove = recital.moveIndex + 1;
    if (nextMove < entry.movements.length) {
      recital.nextMoveIndex = nextMove;
      state.recitalPending = 1.15;
      if (NK.ui) {
        NK.ui.showBanner('MOVIMIENTO ' + (recital.moveIndex + 1) + ' COMPLETO - SIGUIENTE EN CAMINO');
        NK.ui.updateThreat();
      }
      return;
    }
    // Los peligros siguen activos entre movimientos y solo se despejan al cerrar el organo.
    clearRecitalHazards();
    // El organo termina su partitura: se paga una sola vez y pasa el siguiente.
    const reward = recital.clean ? entry.reward : Math.round(entry.reward * .4);
    if (recital.clean) recital.cleanCount = (recital.cleanCount || 0) + 1;
    recital.done = (recital.done || 0) + 1;
    addScore(reward, state.W / 2, state.H * .3);
    if (NK.ui) {
      NK.ui.showBanner((recital.clean ? 'RECITADO LIMPIO - ' : 'RECITADO SUPERADO - ') + entry.name);
      NK.ui.showToast((recital.clean ? 'SIN UN SOLO IMPACTO - ' : 'CON IMPACTOS - ') + NK.utils.formatScore(reward), 'memory');
    }
    state.boss = null;
    state.bossActive = false;
    if (NK.ui) NK.ui.hideBossBar();
    const next = recital.index + 1;
    if (next >= NK.RECITADOS.length) {
      endRunVictory();
      return;
    }
    recital.nextRecitalIndex = next;
    state.recitalPending = 1.8;
    state.bossCooldown = 1.8;
    if (NK.ui) NK.ui.updateThreat();
  }

  function startBoss() {
    if (state.mode !== 'playing' || state.boss || state.bossActive || state.nodeIndex >= NK.BOSSES.length) return;
    state.bossCooldown = 0;
    if (NK.ui) NK.ui.hideThreat(true);
    NK.bosses.spawn();
    const bossId = state.boss && state.boss.def ? state.boss.def.id : (NK.BOSSES[state.nodeIndex] ? NK.BOSSES[state.nodeIndex].id : state.nodeIndex + 1);
    state.encounterHit = false;
    state.encounterShieldUsed = false;
    if (NK.ghost && typeof NK.ghost.startFight === 'function') {
      NK.ghost.startFight(bossId, !!(state.runMode === 'descarga' || state.architectMode));
    }
    const def = state.boss && state.boss.def ? state.boss.def : NK.BOSSES[state.nodeIndex];
    state.bossMemoryLine = null;
    if (def && def.id >= 1 && def.id <= 10 && NK.memoryLines && NK.bossMemory) {
      state.bossMemoryLine = NK.memoryLines.pickMemoryLine(def.shape, {
        mode: state.diff && state.diff.key === 'maximo' ? 'maximo' : 'normal',
        ship: state.shipKey,
        contractRisk: !!(state.contract && state.contract !== 'none'),
      });
    }
    // Escena: Primera Impresion -> llegada -> conversacion -> intro del jefe.
    // En reintento rapido con intro ya vista en la sesion, entra en combate (< 1 s).
    const skipIntro = !!(state.skipSeenIntro && seenBossIntros.has(bossId));
    seenBossIntros.add(bossId);
    if (skipIntro) {
      if (state.boss) state.boss.entryDuration = 0.35;
    } else if (NK.narrative && typeof NK.narrative.playBossScene === 'function') {
      NK.narrative.playBossScene(bossId, def);
    } else if (NK.ui) {
      NK.ui.showBossIntro(def);
    }
  }

  /* ---------------- KRAKEN RELEE ---------------- */
  /* Nombre legible del patron que mato al piloto, para nombrarlo en pantalla. */
  const RELEE_PATTERN_NAMES = {
    cicatriz: 'CICATRIZ', raiz: 'RAÍZ', borde: 'BARRIDO DE BORDE', rafaga: 'RÁFAGA',
    costura: 'COSTURA', scent_mark: 'MARCA DE OLOR', capsula: 'CÁPSULA',
    division: 'CÁPSULA DIVIDIDA', 'cyst-burst': 'ECLOSIÓN DE PANAL',
  };
  function releePatternLabel(source) {
    const key = String(source || 'contacto');
    const cause = NK.WITNESS_CAUSES && NK.WITNESS_CAUSES[key];
    if (cause && cause.name) return cause.name;
    return RELEE_PATTERN_NAMES[key] || key.replace(/_/g, ' ').toUpperCase();
  }
  /* Clave del organo en curso: sirve para archivar muertes y muestras. */
  function currentNodeKey() {
    if (state.boss) return 'nodo-' + state.boss.def.id;
    if (state.miniboss) return 'guardian-' + state.miniboss.def.key;
    return 'nodo-' + (state.nodeIndex + 1);
  }

  function tryCoopReleeAfterDeath(source, detail) {
    const key = currentNodeKey();
    if (!state.coopNodeDeaths || typeof state.coopNodeDeaths !== 'object') state.coopNodeDeaths = {};
    const deaths = Number(state.coopNodeDeaths[key]) || 0;
    if (deaths >= 1) return false;
    state.coopNodeDeaths[key] = deaths + 1;
    state.reopenedNodes = state.reopenedNodes || [];
    if (!state.reopenedNodes.includes(key)) state.reopenedNodes.push(key);
    state.mode = 'playing';
    state.lives = 1;
    state.invuln = 2.2;
    state.flash = 0.6;
    state.shake = 12;
    for (const player of NK.players ? NK.players.list() : []) {
      player.alive = true;
      player.lives = 1;
      player.shield = 0;
      player.invuln = 2.2;
      player.x = U.clamp(Number(player.x) || state.W / 2, 22, state.W - 22);
      player.y = U.clamp(Number(player.y) || state.H - 150, 68, state.H - 26);
    }
    state.enemyBullets = [];
    state.bullets = [];
    state.bossBeams = [];
    state.calibrationLines = [];
    state.bossCysts = [];
    if (Array.isArray(state.bossRocks)) state.bossRocks.length = 0;
    state.bossHooks = [];
    state.bossWalls = [];
    state.bossTentacles = [];
    state.bossReverseSpiral = null;
    if (Array.isArray(state.bossScars)) state.bossScars.length = 0;
    if (NK.entities && NK.entities.burst && state.player) NK.entities.burst(state.player.x, state.player.y, 26, '#78d8c2', 260, 3, 0.6);
    A.sfxKrakenRelee();
    if (NK.ui) {
      const label = releePatternLabel(source);
      NK.ui.showBanner('KRAKEN RELEE - EL GRUPO REGRESA');
      NK.ui.showToast('KRAKEN RELEE TU MUERTE: ' + label + ' VUELVE AL FRENTE - TODOS LOS PILOTOS VUELVEN', 'memory', 6500);
      NK.ui.updateHUD();
    }
    state.krakenNote = NK.reading ? NK.reading.lineNow() : '';
    if (state.krakenNote && NK.ui && NK.ui.showKrakenNote) NK.ui.showKrakenNote(state.krakenNote);
    if (!state.multiplayerSession) {
      state.witness = {
        cause: source || 'contacto', node: state.nodeIndex, cycle: state.cycle,
        habit: state.dodgeHabit || 0, habitRun: Math.round((state.dodgeHabitRun || 0) * 10) / 10,
        frames: state.witnessBuffer.slice(), x: state.player ? Math.round(state.player.x) : 0, y: state.player ? Math.round(state.player.y) : 0,
      };
      NK.save.registerWitnessLog(state.witness);
    }
    NK.bosses.replayLethalPattern(source, detail);
    return true;
  }

  /* Protocolo Cero: la primera muerte en cada organo no cierra la incursion.
     KRAKEN repite el patron lethal y devuelve al piloto con margen.
     ABISMO no recibe esta reapertura: sus dos vidas son todo el margen. */
  function tryReopenAfterDeath(source, detail) {
    if (!state.diff || !state.diff.relee) return false;
    if (state.diff.abyss && state.diff.abyss.reopenAfterDeath === false) return false;
    if (state.mode !== 'playing') return false;
    if (state.multiplayerSession) return tryCoopReleeAfterDeath(source, detail);
    const key = currentNodeKey();
    if (!state.boss && !state.miniboss) return false;
    if (state.reopenedNodes && state.reopenedNodes.includes(key)) return false;
    if (!state.reopenedNodes) state.reopenedNodes = [];
    state.reopenedNodes.push(key);
    state.lives = 1;
    state.invuln = 2.2;
    if (NK.players && NK.players.local) {
      const local = NK.players.local();
      if (local) { local.lives = 1; local.invuln = 2.2; local.alive = true; }
    }
    state.flash = 0.6;
    state.shake = 12;
    state.enemyBullets = [];
    state.bossBeams = [];
    state.calibrationLines = [];
    NK.entities.burst(state.player.x, state.player.y, 26, '#78d8c2', 260, 3, 0.6);
    A.sfxKrakenRelee();
    if (NK.ui) {
      const label = releePatternLabel(source);
      NK.ui.showBanner('KRAKEN RELEE - ' + label, 3600);
      NK.ui.showToast('KRAKEN RELEE TU MUERTE: ' + label + ' VUELVE AL FRENTE', 'memory', 6500);
      NK.ui.updateHUD();
    }
    // La reapertura tambien es una anotacion: misma linea que vera al morir.
    state.krakenNote = NK.reading ? NK.reading.lineNow() : '';
    if (state.krakenNote && NK.ui && NK.ui.showKrakenNote) NK.ui.showKrakenNote(state.krakenNote);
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
    if (!state.multiplayerSession) NK.save.registerWitnessLog(state.witness);
    NK.bosses.replayLethalPattern(source, detail);
    return true;
  }

  function onBossDefeated(def) {
    const dev = state.devDanmaku;
    if (dev && dev.active) {
      // Modo dev: no registra Nodo, reliquias, records ni logros.
      state.bossActive = false;
      state.boss = null;
      if (NK.ui) {
        NK.ui.hideBossIntro();
        NK.ui.hideBossBar();
        NK.ui.hideThreat(false);
      }
      if (dev.rush && dev.index < dev.queue.length - 1) {
        dev.index += 1;
        dev.pending = dev.queue[dev.index];
        dev.timer = 1.2;
        state.nodeIndex = dev.pending - 1;
        if (NK.ui) {
          NK.ui.showBanner('DEV RUSH - ' + NK.BOSSES[dev.pending - 1].name + ' EN CAMINO');
          NK.ui.updateThreat();
        }
        A.sfxExplosion(true);
        return;
      }
      dev.finished = true;
      if (NK.ui) {
        NK.ui.showBanner('DEV - ' + def.name + ' DESTRUIDO');
        NK.ui.showToast('MODO DEV: sin progreso guardado. Elige otro jefe en la barra.', 'memory');
        NK.ui.updateHUD();
      }
      A.sfxExplosion(true);
      return;
    }
    if (NK.audio && NK.audio.musicScene) NK.audio.musicScene('combate');
    if (!state.multiplayerSession && def && def.id >= 1 && NK.save && NK.save.recordBossProgress) {
      NK.save.recordBossProgress(state.diff ? state.diff.key : state.difficulty, def.id, 100);
    }
    /* NODO 0: cierra el prologo sin tocar el indice de la campana, los
       records ni los desbloqueos de Nodo. Despues vuelve a Amenaza normal. */
    if (def && def.id === 0) {
      state.seedEncounter = false;
      state.seedPending = false;
      state.nodeIndex = 0;
      state.threat = 0;
      state.bossCooldown = 2.6;
      state.spawnTimer = 1.6;
      if (NK.entities && NK.entities.spawnSpriteEffect) {
        NK.entities.spawnSpriteEffect('fx-semilla-open', 0, state.W / 2, state.H * .3, 220, 0.8, 0, 'front');
      }
      if (NK.ui) {
        NK.ui.hideThreat(false);
        NK.ui.showBanner('PRÓLOGO - LA SEMILLA: CERRADO - VIGÍA TE ESPERA');
        NK.ui.showToast('LA SEMILLA SE ABRE - PRÓLOGO ARCHIVADO FUERA DEL ÍNDICE', 'memory');
        NK.ui.updateThreat();
      }
      if (NK.narrative) NK.narrative.open(1);
      A.sfxExplosion(true);
      return;
    }
    if (!state.multiplayerSession && def && def.id >= 1 && def.id <= 10 && NK.bossMemory) {
      NK.bossMemory.register(def.shape, 'win', { mode: state.diff && state.diff.key === 'maximo' ? 'maximo' : 'normal', ship: state.shipKey, contract: state.contract });
    }
    if (NK.relics && def && def.id >= 1 && def.id <= 10) {
      const x = state.boss ? state.boss.x : state.W / 2;
      const y = state.boss ? state.boss.y + 24 : Math.max(80, state.H * .25);
      NK.relics.spawnDrop(def.id, x, y);
    }
    // El organo cae: la camara se limpia y el nodo avanza en ambos modos.
    state.bossActive = false;
    state.boss = null;
    state.nodeIndex = def.id;
    if (state.activeRoute && state.activeRoute.targetNode <= def.id) state.activeRoute = null;
    try { if (NK.sessionLog) NK.sessionLog.push('NODEEND', { nodo: def.id }); } catch (e) { /* el registro nunca rompe la incursion */ }
    for (let i = state.enemies.length - 1; i >= 0; i--) if (state.enemies[i] && state.enemies[i].routeSac) state.enemies.splice(i, 1);
    state.anatomy = null;
    // Contrato de KRAKEN: se evalua al caer cada organo.
    if (state.contract && state.contract !== 'none' && NK.KRAKEN_CONTRACTS) {
      const contract = NK.KRAKEN_CONTRACTS[state.contract];
      const limpio = !state.contractShieldUsed && !state.contractFocusUsed && !state.contractPowerUsed && !state.contractDashUsed;
      const ok = state.contract === 'triple' ? limpio
        : state.contract === 'shield' ? !state.contractShieldUsed
        : state.contract === 'focus' ? !state.contractFocusUsed
        : state.contract === 'powers' ? !state.contractPowerUsed
        : state.contract === 'nodash' ? !state.contractDashUsed : false;
      const stampNow = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
      state.contractStamp = { index: ok ? 0 : 1, until: stampNow + 1600 };
      if (ok && contract && contract.reward) {
        addScrapRun(contract.reward);
        if (NK.ui) NK.ui.showToast('CONTRATO CUMPLIDO - ' + contract.name + ' - +' + contract.reward + ' CHATARRA', 'loot');
      } else if (NK.ui && contract) {
        NK.ui.showToast('CONTRATO ROTO - ' + contract.name, 'memory');
      }
      state.contractShieldUsed = false;
      state.contractFocusUsed = false;
      state.contractPowerUsed = false;
      state.contractDashUsed = false;
    }
    if (NK.ui) {
      NK.ui.hideBossIntro();
      NK.ui.hideBossBar();
      NK.ui.hideThreat(false);
    }
    if (NK.narrative && NK.narrative.playBossDefeat) NK.narrative.playBossDefeat(def.id);
    if (NK.ghost && typeof NK.ghost.finishFight === 'function') NK.ghost.finishFight(true);
    if (NK.anomalies && typeof NK.anomalies.rollReward === 'function') NK.anomalies.rollReward(state);
    if (state.runMode === 'descarga' || state.architectMode) {
      // Press Your Luck (exclusivo Boss Rush / Arquitecto, sin auto-bank).
      const roundPot = Math.round((800 + def.id * 350) * (state.pressLuckMult || 1));
      state.pressLuckPot = (Number(state.pressLuckPot) || 0) + roundPot;
      state.chainIndex = def.id;
      state.chainTimer = 2.5;
      state.chainGuardians = NK.MINIBOSSES
        .filter((entry) => entry.targetBoss === def.id + 1 && !state.minibossesDone.includes(entry.key))
        .map((entry) => entry.key);
      if (NK.ui) {
        NK.ui.updateHUD();
        NK.ui.updateThreat();
        NK.ui.showBanner('DESCARGA - ' + (NK.BOSSES[def.id] ? NK.BOSSES[def.id].name : 'SIGUIENTE') + ' EN CAMINO');
      }
      if (def.id >= NK.BOSSES.length) {
        if (NK.relics) NK.relics.beginTerminalWindow();
        return;
      }
      state.bossCooldown = 2.6;
      state.spawnTimer = 1.6;
      A.sfxExplosion(true);
      if (NK.ui && typeof NK.ui.showPressLuckChoice === 'function') {
        const opened = NK.ui.showPressLuckChoice({
          pot: state.pressLuckPot,
          banked: state.pressLuckBanked,
          mult: state.pressLuckMult,
          nextBoss: NK.BOSSES[def.id],
        });
        if (opened === true) state.mode = 'press-luck';
      }
      return;
    }

    addScore(1000 + def.id * 500, state.W / 2, state.H * 0.32);
    addScrapRun(NK.BOSS_SCRAP[def.id] || 80);

    const meta = state.multiplayerSession ? { first: false, module: null, ship: null } : NK.save.registerBoss(def.id);
    const milestone = state.multiplayerSession ? null : NK.save.registerMilestone(def.id);
    // Muestra testigo: al vencer un Nodo en Cero se abre su registro forense.
    if (state.diff && state.diff.readsPlayer) {
      const record = state.multiplayerSession ? null : NK.save.deathRecord('nodo-' + def.id);
      if (!state.multiplayerSession) NK.save.registerWitness('nodo-' + def.id, {
        attack: (record && record.attack) || 'contacto',
        x: record ? record.x : state.W / 2,
        y: record ? record.y : state.H / 2,
        cycle: state.cycle,
      });
      if (NK.ui) NK.ui.showToast('MUESTRA TESTIGO ABIERTA - NODO ' + def.id, 'memory');
    }
    if (!state.multiplayerSession && def.id === 10 && state.leviathanMemory) NK.save.registerLeviathanMemory(state.leviathanMemory.key);
    if (!state.multiplayerSession) {
      if (!state.weekly) NK.save.updateRecord(state.difficulty, { score: state.score, node: def.id, cycle: state.cycle });
      announceScorePaints();
    }

    if (NK.narrative) {
      NK.narrative.close(def.id);
      if (def.id < NK.BOSSES.length) NK.narrative.open(def.id + 1);
    }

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
      // Debug: log al completar nodo
      if (NK.gradeDebugLog) NK.gradeDebugLog({ endOfNode: true, node: def.id, victory: false });
      if (def.id >= NK.BOSSES.length) {
        if (NK.relics) NK.relics.beginTerminalWindow();
        return;
      }
      NK.ui.updateHUD();
      NK.ui.updateThreat();
    }

    if (def.id >= NK.BOSSES.length) {
      if (NK.relics) NK.relics.beginTerminalWindow();
      else endRunVictory();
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
        nodeId: 2, nextNode: 3, title: 'Bifurcación de cultivo',
        intro: 'La Quinta Cámara se divide bajo la antigua red de terraformación. ECO detecta dos trazas posibles.',
        safe: { key: 'maintenance', name: 'Conducto de mantenimiento', room: 'PARED INTERNA - BAJA ACTIVIDAD', detail: 'La pared interna conserva placas de KRAKEN. Menos cuerpos interceptarán el corredor.', reward: '~9% menos oleadas - 60 de chatarra - escudo reparado si falta; si no, ráfaga' },
        risk: { key: 'incubator', name: 'Nervio incubador', room: 'CÁMARA DE ECLOSIÓN - ACTIVIDAD ALTA', detail: 'El nervio está lleno de larvas impresas. ECO puede extraer energía del enjambre. Saco de huevos: destruirlo deja 80 de chatarra; ignorarlo eclosiona un add.', reward: '~19% más oleadas - +6% de velocidad de proyectiles - 120 de chatarra - pulso EMP' },
      },
      5: {
        nodeId: 5, nextNode: 6, title: 'Cruce del anillo magnético',
        intro: 'El Carroñero dejó abierto un paso por el drenaje y otro entre los restos que aún orbitan.',
        safe: { key: 'cold-drain', name: 'Drenaje frío', room: 'TUBERÍA DE PURGA - FLUJO ESTABLE', detail: 'El fluido de terraformación amortigua los disparos y reduce el tránsito de defensas.', reward: '~9% menos oleadas - 60 de chatarra - escudo reparado si falta; si no, ráfaga' },
        risk: { key: 'magnetic-field', name: 'Campo magnético', room: 'CINTURÓN DE RESTOS - CAMPO INESTABLE', detail: 'El campo arrastra chatarra y proyectiles hacia el mismo corredor. ECO puede cosechar ambos.', reward: '~19% más oleadas - +6% de velocidad de proyectiles - 120 de chatarra - pulso EMP' },
      },
      8: {
        nodeId: 8, nextNode: 9, title: 'Sifón de observación',
        intro: 'La pupila del ORÁCULO dejó dos salidas. Una se oculta de la red sensorial; la otra atraviesa su foco.',
        safe: { key: 'decompression', name: 'Ruta de descompresión', room: 'CÁMARA CIEGA - SEÑAL ATENUADA', detail: 'La cámara ciega rompe la línea de visión de KRAKEN y deja respirar al piloto.', reward: '~9% menos oleadas - 60 de chatarra - escudo reparado si falta; si no, ráfaga' },
        risk: { key: 'optic-tunnel', name: 'Túnel óptico', room: 'CONDUCTO RETINAL - LECTURA DIRECTA', detail: 'El túnel alimenta a la defensa con tu posición, pero el ojo expone su reserva de energía.', reward: '~19% más oleadas - +6% de velocidad de proyectiles - 120 de chatarra - pulso EMP' },
      },
    };
    return gates[nodeId] || null;
  }

  function spawnRouteAnatomy(key) {
    const cfg = NK.ROUTE_ANATOMY && NK.ROUTE_ANATOMY[key];
    if (!cfg) return null;
    // La camara solo encuadra una parte del mundo. El saco debe nacer dentro
    // de la vista actual, no pegado al borde izquierdo del mapa.
    const viewW = NK.visibleWidth();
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
    // El invitado no decide la ruta en local: la pide al anfitrion, que es
    // quien simula la campana y aplica la bifurcacion.
    if (state.multiplayerActive && state.multiplayerRole === 'guest') {
      if (state.mode !== 'route' || !state.pendingRoute) return false;
      if (NK.multiplayer && typeof NK.multiplayer.chooseRoute === 'function') return NK.multiplayer.chooseRoute(key);
      return false;
    }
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
    if (!state.multiplayerSession && NK.save && typeof NK.save.recordCoverRoute === 'function') NK.save.recordCoverRoute(pick.key);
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

  function evaluateVictoryAchievements() {
    const campaign = state.runMode === 'campana';
    const difficulty = state.diff && state.diff.key;
    const pressureRoutes = ['incubator', 'magnetic-field', 'optic-tunnel'];
    const choseAllPressureRoutes = pressureRoutes.every((route) =>
      (state.routeHistory || []).some((entry) => entry && entry.route === route));
    const brokenParts = new Set(Array.isArray(state.runBrokenParts) ? state.runBrokenParts : []);
    const brokeEveryWeakPoint = Array.from({ length: NK.BOSSES.length }, (_, index) => index + 1)
      .every((nodeId) => brokenParts.has(nodeId));
    const noHits = (state.runHits || 0) === 0;
    const unbrokenScoreChain = (state.runScoreChainBreaks || 0) === 0;
    const conditions = {
      cero_campana: campaign && difficulty === 'cero',
      tres_rutas_presion: campaign && choseAllPressureRoutes,
      cerco_sin_rescate: campaign && difficulty === 'cerco' && !state.rescueUsed,
      manto_intacto: campaign && difficulty === 'cerco' && noHits,
      anatomia_completa: campaign && brokeEveryWeakPoint,
      descarga_limpia: state.runMode === 'descarga' && unbrokenScoreChain,
      sin_injertos: campaign && difficulty === 'cerco' && (state.runPowerupsCollected || 0) === 0,
      protocolo_maximo: campaign && difficulty === 'maximo',
      cero_presion_total: campaign && difficulty === 'cero' && choseAllPressureRoutes,
      cero_anatomia: campaign && difficulty === 'cero' && brokeEveryWeakPoint,
      descarga_sin_dano: state.runMode === 'descarga' && noHits,
      descarga_purgada: state.runMode === 'descarga' && state.chainTier === 'purgada' && unbrokenScoreChain,
      maximo_sin_dano: campaign && difficulty === 'maximo' && noHits,
      maximo_presion_total: campaign && difficulty === 'maximo' && choseAllPressureRoutes,
      maximo_anatomia: campaign && difficulty === 'maximo' && brokeEveryWeakPoint,
      leviatan_sin_margen: campaign && difficulty === 'maximo' &&
        Number(state.runBossHits && state.runBossHits[10] || 0) === 0,
    };
    const unlocked = [];
    for (const achievement of NK.ACHIEVEMENTS || []) {
      if (conditions[achievement.id] && NK.save.awardAchievement(achievement.id)) unlocked.push(achievement.id);
    }
    return unlocked;
  }

  function endRunVictory() {
    if (state.mode === 'win' || state.mode === 'over') return;
    const risky = state.routeHistory.filter((entry) => !['maintenance', 'cold-drain', 'decompression'].includes(entry.route)).length;
    // PURGA LIMPIA: encadenar los diez sin recibir un impacto tiene premio.
    if (state.runMode === 'descarga' && (state.chainHits || 0) === 0) {
      addScore(5000, state.W / 2, state.H * .24);
      A.sfxPurgeClean();
      if (NK.ui) NK.ui.showToast('PURGA LIMPIA - LA CÁMARA NO TE TOCÓ', 'memory');
    }
    const endingKey = state.runMode === 'descarga'
      ? 'discharge'
      : NK.save.data.loreLogs.includes('quiet') && NK.save.data.leviathanMemories.length >= NK.LEVIATHAN_MEMORIES.length
        ? 'echo' : risky >= 2 ? 'breach' : 'repair';
    const ending = NK.ENDINGS[endingKey];
    const firstEnding = !state.multiplayerSession && !(NK.save.data.endings || []).length;
    const wasMaxProtocolUnlocked = state.multiplayerSession ? false : !!NK.save.data.maxProtocolUnlocked;
    const newEnding = state.multiplayerSession ? false : NK.save.registerEnding(endingKey);
    if (!state.multiplayerSession && state.diff && state.diff.key === 'cero') NK.save.registerEnding('cero');
    const unlockedSkin = state.multiplayerSession ? null : NK.save.lastFinalSkinUnlock;
    state.mode = 'win';
    if (!state.weekly && NK.checkpoint && NK.checkpoint.clear) NK.checkpoint.clear();
    saveEchoTrace();
    state.echoEvent = null;
    state.echoActor = null;
    addScrapRun(NK.VICTORY_SCRAP_BONUS);
    // T3: conversion score -> chatarra
    const scoreScrap = convertScoreToScrap();
    state.lastRun = {
      score: Math.floor(state.score),
      node: NK.BOSSES.length,
      cycle: state.cycle,
      scrap: state.runScrap,
      scoreScrap: scoreScrap,
      victory: true,
      ending: endingKey,
      endingName: ending.name,
      endingLore: ending.lore,
      ship: state.ship.name,
      difficulty: state.diff.label,
      difficultyKey: state.diff ? state.diff.key : state.difficulty,
      elapsed: Math.round(state.elapsed || 0),
      sealBroken: !!state.sealBroken,
      ...weeklyRunFields(),
    };
    try { if (NK.sessionLog) NK.sessionLog.push('RUNEND', { nodo: NK.BOSSES.length }); } catch (e) { /* el registro nunca rompe la incursion */ }
    state.lastRecordBeat = (state.multiplayerSession || state.weekly) ? false : NK.save.updateRecord(state.difficulty, state.lastRun);
    state.lastRun.newAchievements = state.multiplayerSession ? [] : evaluateVictoryAchievements();
    state.lastRun.maxProtocolUnlocked = !state.multiplayerSession && !wasMaxProtocolUnlocked && !!NK.save.data.maxProtocolUnlocked;
    if (state.multiplayerSession && NK.multiplayer && NK.multiplayer.recordResult) NK.multiplayer.recordResult(state.lastRun);
    if (!state.multiplayerSession) {
      announceScorePaints();
      NK.save.data.stats.victories += 1;
      NK.save.persist();
      if (NK.save && NK.save.updateDailyRecord && !state.weekly) NK.save.updateDailyRecord(state.lastRun);
      saveWeeklyResult();
    }


    if (NK.ui) {
      NK.ui.showHUD(false);
      NK.ui.hideBossBar();
      NK.ui.hideThreat(true);
      const showResult = function () {
        NK.ui.showWin(state.lastRun);
        if (state.lastRun.newAchievements.length) {
          NK.ui.showToast('LOGROS NUEVOS - ' + state.lastRun.newAchievements.length, 'memory');
        }
        if (state.lastRun.maxProtocolUnlocked) NK.ui.showToast('PROTOCOLO ABISMO DISPONIBLE', 'loot');
        if (unlockedSkin) NK.ui.showToast('LIBREA DE DESENLACE - ' + unlockedSkin.name, 'loot');
        if (firstEnding) NK.ui.showToast('MODO ESPEJO DISPONIBLE EN AJUSTES', 'memory');
      };
      // El comic ilustrado del final se lee antes de la pantalla de resultado.
      const endingScenes = (!state.multiplayerSession && NK.scenes && NK.narrative
        && typeof NK.narrative.playScene === 'function') ? NK.scenes.endingPanels(endingKey) : null;
      if (endingScenes) {
        // Se encola: si queda una escena de derrota del jefe abierta, se lee antes.
        NK.narrative.playScene(endingScenes, showResult, { comic: true });
      } else {
        showResult();
      }
    }
    // Debug: log final de partida (victoria)
    if (NK.gradeDebugLog) NK.gradeDebugLog({ victory: true, node: NK.BOSSES.length, endOfNode: true });
    A.sfxVictory();
     if (NK.audio && NK.audio.music) NK.audio.music.focusLock = false;
     if (NK.audio && NK.audio.musicScene) NK.audio.musicScene('final-' + endingKey);
  }

  /* Campos semanales que viajan en lastRun (tarjeta, resultado y guardado). */
  function weeklyRunFields() {
    return state.weekly
      ? { weekly: true, weekKey: state.weekly.key, seed: state.weekly.seed, weeklyNode: state.weekly.node }
      : { weekly: false, weekKey: '', seed: '', weeklyNode: 0 };
  }

  /* Invasión semanal: guarda en local la mejor marca de la semana en curso. */
  function saveWeeklyResult() {
    if (!state.weekly || !state.lastRun || state.multiplayerSession || !NK.save.updateWeeklyRecord) return;
    const improved = NK.save.updateWeeklyRecord(state.lastRun);
    const rec = NK.save.data.weekly && NK.save.data.weekly[state.weekly.key];
    state.lastRun.weeklyNewBest = !!improved;
    state.lastRun.weeklyBest = rec ? Number(rec.score) || 0 : Number(state.lastRun.score) || 0;
  }

  function playerDied() {
    if (state.mode !== 'playing') return;
    const dev = !!(state.devDanmaku && state.devDanmaku.active);
    state.focusToggleLatch = false;
    if (NK.audio && NK.audio.focusMusic) NK.audio.focusMusic(false);
    // La concentracion se suelta con el piloto: la musica vuelve al abismo.
    state.focus = false;
    state.focusTouch = false;
    if (NK.audio && NK.audio.focusMusic) NK.audio.focusMusic(false);
    if (NK.audio && NK.audio.musicScene) NK.audio.musicScene('portada');
    state.mode = 'over';
    if (!state.weekly && NK.checkpoint && NK.checkpoint.clear) NK.checkpoint.clear();
    if (state.multiplayerSession) {
      for (const player of NK.players ? NK.players.list() : []) player.alive = false;
    }
    for (let i = state.enemies.length - 1; i >= 0; i--) if (state.enemies[i] && state.enemies[i].routeSac) state.enemies.splice(i, 1);
    state.anatomy = null;
    if (!dev) saveEchoTrace();
    state.echoEvent = null;
    state.echoActor = null;
    state.bossActive = false;
    // La camara archiva como termino la incursion: que patron mato al piloto.
    const deathKey = state.boss ? 'nodo-' + state.boss.def.id : (state.miniboss ? 'guardian-' + state.miniboss.def.key : null);
    // El prologo no ensucia el archivo de muertes de los diez Nodos.
    if (!dev && !state.multiplayerSession && deathKey && deathKey !== 'nodo-0') {
      NK.save.registerDeath(deathKey, {
        attack: state.lastDamageSource || 'contacto',
        x: state.player ? state.player.x : state.W / 2,
        y: state.player ? state.player.y : state.H / 2,
        cycle: state.cycle,
        habit: state.dodgeHabit || 0,
        habitRun: Math.round((state.dodgeHabitRun || 0) * 10) / 10,
        focusTime: state.focusTime || 0,
      });
      if (state.boss && state.boss.def && NK.bossMemory) {
        NK.bossMemory.register(state.boss.def.shape, 'death', { mode: state.diff && state.diff.key === 'maximo' ? 'maximo' : 'normal', ship: state.shipKey, contract: state.contract });
      }
    }
    // Lo que KRAKEN se lleva de esta caida: dos rasgos y su anticuerpo.
    state.krakenNote = NK.reading ? NK.reading.lineNow() : '';
    // T3: conversion score -> chatarra (tambien en derrota; en dev no se guarda)
    if (NK.ghost && typeof NK.ghost.finishFight === 'function') NK.ghost.finishFight(false);
    if (state.pressLuckActive) state.pressLuckPot = 0; // Pierde bote no asegurado
    const scoreScrap = dev ? 0 : convertScoreToScrap();
    const diffKeyNow = state.diff ? state.diff.key : state.difficulty;
    let bossId = 0;
    let bossName = '';
    let bossProgressPct = null;
    let bestBossProgressPct = null;
    if (state.boss && state.boss.def && state.boss.def.id >= 1 && state.boss.maxHp > 0) {
      bossId = state.boss.def.id;
      bossName = state.boss.def.name || '';
      bossProgressPct = Math.max(0, Math.min(100, Math.round(((state.boss.maxHp - Math.max(0, state.boss.hp)) / state.boss.maxHp) * 100)));
      const prevBest = NK.save && NK.save.bestBossProgress ? NK.save.bestBossProgress(diffKeyNow, bossId) : 0;
      if (!dev && !state.multiplayerSession && NK.save && NK.save.recordBossProgress) {
        bestBossProgressPct = NK.save.recordBossProgress(diffKeyNow, bossId, bossProgressPct).best;
      } else {
        bestBossProgressPct = Math.max(prevBest, bossProgressPct);
      }
    }
    state.lastDefeatNode = state.nodeIndex;
    state.lastDefeatBossId = bossId;
    state.lastRun = {
      score: Math.floor(state.score),
      node: state.nodeIndex,
      cycle: state.cycle,
      scrap: state.runScrap,
      scoreScrap: scoreScrap,
      victory: false,
      ship: state.ship.name,
      difficulty: state.diff.label,
      difficultyKey: diffKeyNow,
      bossId,
      bossName,
      bossProgressPct,
      bestBossProgressPct,
      elapsed: Math.round(state.elapsed || 0),
      sealBroken: !!state.sealBroken,
      ...weeklyRunFields(),
    };
    try {
      if (NK.sessionLog) {
        NK.sessionLog.push('NODEEND');
        NK.sessionLog.push('RUNEND');
      }
    } catch (e) { /* el registro nunca rompe la incursion */ }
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
    if (state.multiplayerSession && NK.multiplayer && NK.multiplayer.recordResult) NK.multiplayer.recordResult(state.lastRun);
    if (!dev && !state.multiplayerSession) {
      NK.save.registerWitnessLog(state.witness);
      state.lastRecordBeat = state.weekly ? false : NK.save.updateRecord(state.difficulty, state.lastRun);
      announceScorePaints();
      saveWeeklyResult();
      NK.save.persist();
    }

    if (NK.ui) {
      NK.ui.showHUD(false);
      NK.ui.hideBossBar();
      NK.ui.hideThreat(true);
      NK.ui.showGameOver(state.lastRun);
    }
    // Debug: log final de partida (derrota)
    if (NK.gradeDebugLog) NK.gradeDebugLog({ victory: false, node: state.nodeIndex, endOfNode: true });
    A.sfxGameOver();
  }

  function rescueRun() {
    if (state.mode !== 'over' || state.diff.oneLife || state.rescueUsed) return false;
    if (state.multiplayerSession && state.multiplayerRole === 'guest') return false;
    const dev = !!(state.devDanmaku && state.devDanmaku.active);
    if (!dev && !NK.save.spendScrap(NK.RESCUE_COST)) return false;
    state.rescueUsed = true;
    state.mode = 'playing';
    state.lives = 1;
    state.lifeSlots = Math.max(1, state.lifeSlots);
    state.player.shield = Math.min(state.maxShield, Math.max(1, state.player.shield));
    for (const player of NK.players ? NK.players.list() : []) {
      player.alive = true;
      player.lives = 1;
      player.shield = Math.min(state.maxShield, Math.max(1, player.shield || 0));
      player.invuln = 2.2;
      if (state.effects) state.effects.push({ atlas: 'effect-coop-rescue', row: 0, x: player.x, y: player.y, size: 96, age: 0, maxLife: 0.6, rotation: 0, layer: 'front' });
    }
    state.player.x = U.clamp(state.player.x, 28, state.W - 28);
    state.player.y = U.clamp(state.player.y, state.H * .55, state.H - 40);
    state.invuln = 2.2;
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
    state.bossScars = [];
    if (state.boss) {
      state.boss.spiralSeam = null;
      if (state.boss.danmaku) {
        if (Array.isArray(state.boss.danmaku.bullets)) state.boss.danmaku.bullets.length = 0;
        if (Array.isArray(state.boss.danmaku.telegraphs)) state.boss.danmaku.telegraphs.length = 0;
      }
    }
    if (state.miniboss && state.miniboss.danmaku) {
      if (Array.isArray(state.miniboss.danmaku.bullets)) state.miniboss.danmaku.bullets.length = 0;
      if (Array.isArray(state.miniboss.danmaku.telegraphs)) state.miniboss.danmaku.telegraphs.length = 0;
    }
    state.beams = [];
    state.shockwaves = [];
    state.bossActive = !!(state.boss || state.miniboss);
    state.lastRun = null;
    if (A.musicScene) {
      if (state.boss && state.boss.def) A.musicScene('jefe-' + (state.boss.def.id === 0 ? 1 : state.boss.def.id));
      else A.musicScene('combate');
    }
    if (NK.ui) {
      NK.ui.setOverlay(null);
      NK.ui.showHUD(true);
      NK.ui.hideThreat(false);
      if (state.boss) NK.ui.showBossBar(state.boss);
      else if (state.miniboss) NK.ui.showMiniBossBar(state.miniboss);
      NK.ui.updateHUD();
      NK.ui.updateThreat();
      NK.ui.showBanner('ECO REIMPRIME - ULTIMA OPORTUNIDAD');
      A.sfxRescue();
      NK.ui.showToast('Rescate usado - invulnerabilidad breve - no disponible otra vez', 'memory');
    }
    return true;
  }

  function resolvePressLuck(choice) {
    if (!state.pressLuckActive) return false;
    const player = NK.players && NK.players.local ? NK.players.local() : state.player;
    if (choice === 'bank') {
      state.pressLuckBanked = (Number(state.pressLuckBanked) || 0) + (Number(state.pressLuckPot) || 0);
      state.score += Number(state.pressLuckPot) || 0;
      state.pressLuckPot = 0;
      state.pressLuckMult = 1.0;
      if (player) {
        if (player.lives < (state.lifeSlots || 2)) {
          player.lives += 1;
          state.lives = player.lives;
        }
        player.shield = Math.max(player.shield || 0, state.maxShield || 0);
      }
    } else if (choice === 'push') {
      state.pressLuckMult = Math.round(((Number(state.pressLuckMult) || 1) + 0.5) * 100) / 100;
      state.pressLuckDepth = (Number(state.pressLuckDepth) || 0) + 1;
      // Sin reparar casco: riesgo real.
    } else {
      return false;
    }
    if (state.mode === 'press-luck') state.mode = 'playing';
    if (NK.ui && NK.ui.updateHUD) NK.ui.updateHUD();
    return true;
  }

  function chooseRunMod(modId, replaceIndex) {
    if (!NK.runMods) return false;
    if (modId && modId !== 'discard') {
      const res = NK.runMods.applyChoice(state, modId, replaceIndex);
      if (!res.ok) return false;
    }
    state.pendingModChoices = null;
    if (state.mode === 'mod-choice') {
      state.mode = 'playing';
      checkThreshold();
    }
    if (NK.ui && NK.ui.updateHUD) NK.ui.updateHUD();
    return true;
  }

  function descend(options) {
    if (state.mode !== 'win') return;
    const opts = options || {};
    const nextCycle = state.cycle + 1;
    const keepRunMods = opts.keepBuild && NK.runMods ? NK.runMods.serialize(state) : [];
    startRun({ cycle: Math.min(NK.MAX_CYCLE, nextCycle), keepRunMods });
  }

  function spawnWave(dt) {
    // Solo la campana reparte enemigos normales. CONTINUA encadena organos y
    // guardianes: una oleada suelta al abrir rompe la promesa del modo.
    if (state.devDanmaku && state.devDanmaku.active) return;
    if (state.runMode !== 'campana') return;
    if (state.bossActive || state.boss || state.minibossPending || state.miniboss || state.bossCooldown > 0) return;
    if (state.nodeIndex >= NK.BOSSES.length) return;
    state.spawnTimer -= dt;
    if (state.spawnTimer > 0) return;

    const routePressure = state.activeRoute && state.activeRoute.targetNode === state.nodeIndex + 1 ? state.activeRoute.spawnMultiplier : 1;
    const base = Math.max(0.35, 0.70 - state.nodeIndex * 0.035) * state.diff.spawn * routePressure;
    const cycleScale = 1 + (state.cycle - 1) * 0.08;
    state.waveBeatCount = (state.waveBeatCount || 0) + 1;

    // Ritmo de camara: 4 pulsos procedurales (tension) -> 1 bloque coreografiado
    // organico con jitter determinista (pico) -> pausa breve de lectura (respiro).
    const beats = NK.WAVE_BEATS && NK.WAVE_BEATS.filter((b) => state.nodeIndex >= (b.minNode || 0));
    if (beats && beats.length && state.waveBeatCount % 5 === 0 && (state.enemies ? state.enemies.length : 0) <= 6) {
      const beat = NK.rng.pick(beats);
      const flip = NK.rng.chance(0.5) ? -1 : 1;
      for (const unit of beat.units) {
        const baseRatio = flip < 0 ? (1 - unit.xRatio) : unit.xRatio;
        const jitterX = U.rand(-28, 28);
        const x = U.clamp(state.W * baseRatio + jitterX, 32, state.W - 32);
        const y = (unit.yOffset || -26) + U.rand(-10, 6);
        const type = (unit.type === 'kamikaze' && state.nodeIndex >= 5 && NK.rng.chance(0.45)) ? 'needle'
          : (unit.type === 'tank' && state.nodeIndex >= 2 && NK.rng.chance(0.4)) ? 'cyst'
          : unit.type;
        NK.entities.spawnEnemy(type, { x, y });
      }
      state.spawnTimer = (base * (beat.breather || 1.6)) / cycleScale;
      return;
    }

    state.spawnTimer = base * U.rand(0.72, 1.18) / cycleScale;
    // La camara vuelve a mezclar: una pieza, un par o un trio, con tipos y
    // posiciones sorteados. La formacion fija se leia como una fila.
    NK.entities.spawnRandomEnemy();
    if (state.nodeIndex >= 4 && NK.rng.random() < 0.25) NK.entities.spawnRandomEnemy();
    if (state.nodeIndex >= 7 && NK.rng.random() < 0.16) NK.entities.spawnRandomEnemy();
    // ABISMO ocupa el hueco entre oleadas: una defensa mas por ciclo en los
    // Nodos medios y tardios. El limite de enemigos de la arena sigue mandando.
    const abyss = state.diff && state.diff.abyss;
    if (abyss && Number.isFinite(abyss.waveExtra)
      && state.nodeIndex + 1 >= (abyss.waveExtraFrom || 2)
      && NK.rng.random() < abyss.waveExtra) NK.entities.spawnRandomEnemy();
  }

  /* Paso 7: carriles hostiles de ABISMO. `lane` es el tercio dominante del
     genoma acumulado; desde el Nodo 8 se enciende un segundo carril por pulsos. */
  function deniedLanesNow() {
    const dz = state.deniedZone;
    if (!dz || !dz.active) return [];
    const lanes = [dz.lane];
    if (dz.phase === 'on') for (const lane of dz.extraLanes) if (lanes.indexOf(lane) < 0) lanes.push(lane);
    return lanes;
  }

  function updateDeniedZone(dt) {
    if (state.devDanmaku && state.devDanmaku.active) return;
    const dz = state.deniedZone;
    const cfg = state.diff && state.diff.abyss && state.diff.abyss.deniedZone;
    if (!dz || !dz.active || !cfg || state.mode !== 'playing') return;
    const node = state.nodeIndex + 1;
    if (node < (cfg.fromNode || 1)) return;
    if (dz.announcedNode !== node) {
      dz.announcedNode = node;
      if (NK.ui) {
        const name = ['IZQUIERDA', 'CENTRO', 'DERECHA'][dz.lane] || 'CENTRO';
        NK.ui.showToast(node >= (cfg.expandNode || 8)
          ? 'ZONA NEGADA SE ENSANCHA - CARRIL ' + name
          : 'ZONA NEGADA - KRAKEN OCUPA EL CARRIL ' + name, 'memory');
      }
    }
    if (node >= (cfg.expandNode || 8)) {
      dz.expandTimer -= dt;
      if (dz.expandTimer <= 0) {
        if (dz.phase === 'on') {
          dz.phase = 'off';
          dz.extraLanes = [];
          dz.expandTimer = cfg.pulseOff || 1.6;
        } else {
          dz.phase = 'on';
          dz.extraLanes = [(dz.lane + 1) % 3];
          dz.expandTimer = cfg.pulseOn || 2.2;
        }
      }
    }
    dz.spawnTimer -= dt;
    if (dz.spawnTimer <= 0) {
      dz.spawnTimer = cfg.spawnEvery || 2.4;
      const lanes = deniedLanesNow();
      const lane = lanes[Math.floor(NK.rng.random() * lanes.length)] || dz.lane;
      NK.entities.spawnEnemy('grunt', { x: (lane + 0.5) * state.W / 3, y: -30 });
    }
  }

  function update(dt) {
    if (state.mode !== 'playing') return;
    if (state.multiplayerActive && state.multiplayerRole !== 'host') {
      state.elapsed += dt;
      return;
    }
    if (state.multiplayerPaused) return;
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
    if (state.multiplayerActive && state.multiplayerRole === 'host' && NK.entities.updateRemotePlayers) NK.entities.updateRemotePlayers(dt);
    if (state.player && NK.audio) {
      // El piloto no tiene HP: la salud de la incursion son las vidas restantes.
      const slots = Math.max(1, Number(state.lifeSlots) || Number(state.player.lives) || 1);
      const ratio = Math.max(0, Number(state.lives) || 0) / slots;
      if (NK.audio.musicShipLow) NK.audio.musicShipLow(ratio <= .34);
      // Aviso de casco bajo con cooldown propio (8 s). En CERO, donde se sale
      // con una sola vida, no se dispara desde el primer segundo.
      if (NK.audio.sfxLowHull && ratio <= .34 && slots > 1) NK.audio.sfxLowHull();
      if (NK.multiplayer && NK.multiplayer.cabinTransmission && ratio <= .34 && slots > 1) NK.multiplayer.cabinTransmission('lowHull');
    }
    NK.entities.updatePowerups(dt);
    if (state.mode !== 'playing') return;
    NK.entities.updateEnemies(dt);
    // Mismo criterio: el guardian pendiente no espera a que muera el ultimo enemigo.
    if (state.minibossPending) startMiniBoss(state.minibossPending);
    if (state.miniboss) NK.entities.updateMiniBoss(dt);
    if (state.boss) NK.bosses.update(dt);
    // Modo dev: encadena el siguiente jefe sin pasar por la campana.
    if (state.devDanmaku && state.devDanmaku.active && state.devDanmaku.pending > 0) {
      const dev = state.devDanmaku;
      dev.timer -= dt;
      if (dev.timer <= 0 && !state.boss) {
        const next = dev.pending;
        dev.pending = 0;
        state.nodeIndex = next - 1;
        state.bossCooldown = 0;
        state.threat = 0;
        NK.bosses.spawn();
        if (NK.ui) {
          NK.ui.updateThreat();
          NK.ui.showBanner('DEV - ' + NK.BOSSES[next - 1].name);
        }
      }
    }
    NK.entities.updateBullets(dt);
    NK.entities.updateEnemyBullets(dt);
    NK.entities.updateEffects(dt);

    if (state.mode !== 'playing') return;
    if (state.relicVictoryPending) {
      state.relicVictoryTimer = Math.max(0, (state.relicVictoryTimer || 0) - dt);
      if (state.relicVictoryTimer <= 0) {
        state.relicVictoryPending = false;
        endRunVictory();
      }
      return;
    }
    if (state.runMode === 'recitados') {
      if (state.recitalPending > 0) {
        state.recitalPending -= dt;
        if (state.recitalPending <= 0 && state.recital) {
          if (state.recital.nextMoveIndex != null) beginRecitalMove(state.recital.nextMoveIndex);
          else if (state.recital.nextRecitalIndex != null) startRecital(state.recital.nextRecitalIndex);
        }
      }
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
    updateDeniedZone(dt);
    // El prologo se abre en cuanto la camara esta lista, antes de la Amenaza.
    if (state.seedPending && !state.boss && !state.miniboss && state.bossCooldown <= 0 && state.mode === 'playing') {
      state.seedPending = false;
      state.seedEncounter = true;
      startBoss();
    }
    checkThreshold();
  }

  function breakScoreChain() {
    const wasActive = (state.scoreChainTimer || 0) > 0 || (state.scoreChainKills || 0) > 0;
    if (wasActive && state.runMode === 'descarga') state.runScoreChainBreaks = (state.runScoreChainBreaks || 0) + 1;
    state.scoreChainTimer = 0;
    state.scoreChainKills = 0;
    state.scoreChainMultiplier = 1;
    if (wasActive && NK.ui && NK.ui.updateScoreChain) NK.ui.updateScoreChain(0, 1, 0);
  }

  function resetRun() { state.countermeasures = { bait: false, blindNode: null }; state.focusTime = 0; }
  NK.director = {
    startRun,
    retryInstant,
    hasSeenBossIntro: function (id) { return seenBossIntros.has(id); },
    clearSeenBossIntros: function () { seenBossIntros.clear(); },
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
    chooseRunMod,
    resolvePressLuck,
    thresholdFor,
    checkThreshold,
    startBoss,
    chooseRoute,
    spawnRouteAnatomy,
    tryReopenAfterDeath,
    currentNodeKey,
    startRecital,
    onRecitalMovementComplete,
    deniedLanes: function () { return deniedLanesNow(); },
    tickDeniedZone: function (dt) { updateDeniedZone(dt); },
  };
})(window.NK = window.NK || {});
