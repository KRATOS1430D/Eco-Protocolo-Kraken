/* ============================================================
   Eco - Protocolo Kraken
   Configuracion y datos del juego.
   Este archivo no toca el DOM: solo define constantes, naves,
   mejoras, jefes, lore y curvas de progresion.
   ============================================================ */
(function (NK) {
  'use strict';

  NK.VERSION = '3.3.0';
  NK.MAX_LIVES = 5;
  /* Mapa completo: el mundo mide exactamente lo que la pantalla. No hay
     scroll horizontal, asi que el jefe y su patron siempre quedan en cuadro.
     Si se sube por encima de 1 vuelve la camara y el jefe puede salir de vista. */
  NK.WORLD_SCALE = 1;
  NK.TOUCH_SPEED_MULT = 2.5;
  /* Thumb offset: al arrastrar, la nave queda estos px de mundo por encima
     de la linea relativa del dedo para que el pulgar no tape el hitbox. */
  NK.THUMB_OFFSET_Y = 28;
  NK.MAX_CYCLE = 99;

  /* T4: ancho maximo para modo 'centered' (pantallas grandes) */
  NK.MAX_GAME_WIDTH = 1920;

  /* ---------- campana / amenaza ---------- */
  /* Puntos de Amenaza (no puntos de score) necesarios para cada Nodo. */
  NK.THRESHOLDS = [30, 80, 145, 225, 325, 445, 585, 745, 925, 1125];
  NK.THRESHOLD_CYCLE_MULT = 1.40;
  NK.ROUTE_ANATOMY = {
    incubator: {
      key: 'incubator',
      label: 'SACO DE HUEVOS',
      hp: 120,
      timer: 20,
      rewardScrap: 80,
      addType: 'tank',
      addElite: false,
      xFactor: 0.18,
      yFactor: 0.32,
      radius: 26,
    },
  };
  NK.BOSS_DEFEAT_DELAY = 3.4;

  /* Fase 1 de juice: todos los tiempos en segundos y todas las cantidades
     ajustables aqui. El color siempre sale de la paleta KRAKEN_INK. */
  NK.JUICE = {
    particleCap: 520,
    slowFrameThresholdMs: 20,
    restoreMarginMs: 3,
    perfWindow: 60,
    hitstopScale: 0.05,
    hitstopEnemy: 0.05,
    hitstopBoss: 0.08,
    bossDeathSlow: 0.5,
    bossDeathSlowScale: 0.4,
    flashFrames: 2,
    sparkLife: 0.12,
    sparkCount: 6,
    debrisCount: 10,
    debrisLife: 0.9,
    debrisGravity: 520,
    debrisSpin: 7,
    smokeCount: 8,
    smokeLife: 1.0,
    smokeSize: 9,
    ringLife: 0.36,
    ringRadius: 72,
    ringRadiusBoss: 108,
    bossChainGapMin: 0.12,
    bossChainGapMax: 0.24,
    bossChainCountMin: 8,
    bossChainCountMax: 16,
    bossChainSizeMin: 80,
    bossChainSizeMax: 130,
    bossFinalBurst: 70,
    glowSize: 32,

    /* Fase 2: parallax, estelas, propulsores y audio por capas. */
    parallaxLayers: [
      { count: 34, size: .9, alpha: .35, speed: 12, color: '#685a6b' },
      { count: 28, size: 1.4, alpha: .55, speed: 40, color: '#78869a' },
      { count: 18, size: 2.0, alpha: .85, speed: 90, color: '#e8e2d2' },
    ],
    parallaxNodeBoost: .05,
    nebulaCount: 4,
    nebulaAlpha: .12,
    nebulaSpeed: 2,
    trailStretch: 2.2,
    trailAlpha: .30,
    thrusterInterval: .018,
    enemyExhaustInterval: .09,
    enemyExhaustLife: .26,
    enemyExhaustSize: 1.6,
    audioMaxVoices: 10,
    voicePriorityLow: 0,
    voicePriorityNormal: 1,
    voicePriorityHigh: 2,
    voicePriorityCritical: 3,
    musicDuckGain: .45,
    musicDuckDuration: .9,
    voiceBlips: true,

    /* Generador tipo sfxr dentro de WebAudio. Cero archivos de sonido.
       wave: sawtooth|square|sine|triangle|noise; f0 -> f1 en dur segundos.
       noise: cantidad 0-1; cutoff/cutoffEnd: filtro lowpass en Hz.
       priority: 0 baja, 1 normal, 2 alta (explosiones y jefe). */
    sfxr: {
      attackDefault: .004,
      sustainDefault: .35,
      /* Suavizado global de agudos: los efectos mas punzantes (graze, drone,
         clics) molestan en sesiones largas. 0 desactiva el filtro. */
      sfxLowpass: 5600,
      /* Diseno organico-oscuro: barridos descendentes, ruido filtrado que
         se cierra y cola corta. sub anade un oscilador una octava abajo. */
      sounds: {
        shoot: { wave: 'triangle', f0: 1680, f1: 420, dur: .045, vol: .014, noise: .22, cutoff: 2600, cutoffEnd: 620, priority: 0 },
        enemyShoot: { wave: 'sawtooth', f0: 420, f1: 130, dur: .085, vol: .012, noise: .25, cutoff: 1500, cutoffEnd: 380, priority: 0 },
        hit: { wave: 'sawtooth', f0: 120, f1: 34, dur: .32, vol: .065, sub: .55, noise: .55, cutoff: 900, cutoffEnd: 150, priority: 2 },
        explosionBass: { wave: 'sine', f0: 92, f1: 32, dur: .45, vol: .075, sub: .45, priority: 2 },
        explosionNoise: { wave: 'noise', dur: .30, vol: .22, cutoff: 2400, cutoffEnd: 260, priority: 2 },
        explosionSpark: { wave: 'triangle', f0: 1600, f1: 620, dur: .085, vol: .018, priority: 2 },
        powerup: { wave: 'triangle', f0: 460, f1: 920, dur: .16, vol: .032, noise: .15, cutoff: 1800, cutoffEnd: 500, priority: 0 },
        powerup2: { wave: 'triangle', f0: 920, f1: 1380, dur: .12, vol: .022, priority: 0 },
        level: { wave: 'triangle', f0: 420, f1: 840, dur: .16, vol: .030, noise: .12, cutoff: 1600, priority: 0 },
        level2: { wave: 'triangle', f0: 840, f1: 1260, dur: .18, vol: .026, priority: 0 },
        shield: { wave: 'sawtooth', f0: 260, f1: 70, dur: .26, vol: .034, noise: .55, cutoff: 2000, cutoffEnd: 300, priority: 1 },
        emp: { wave: 'sawtooth', f0: 76, f1: 28, dur: .65, vol: .065, sub: .5, noise: .6, cutoff: 1800, cutoffEnd: 220, priority: 1 },
        emp2: { wave: 'triangle', f0: 440, f1: 120, dur: .38, vol: .032, priority: 1 },
        missile: { wave: 'sawtooth', f0: 940, f1: 260, dur: .085, vol: .014, noise: .2, cutoff: 1900, cutoffEnd: 420, priority: 0 },
        drone: { wave: 'triangle', f0: 900, f1: 460, dur: .05, vol: .007, priority: 0 },
        beam: { wave: 'sawtooth', f0: 150, f1: 40, dur: .58, vol: .042, sub: .2, noise: .55, cutoff: 1500, cutoffEnd: 180, priority: 1 },
        bossAlert: { wave: 'sawtooth', f0: 150, f1: 105, dur: .24, vol: .040, sub: .4, noise: .25, cutoff: 700, cutoffEnd: 240, priority: 2 },
        bossRing: { wave: 'sine', f0: 90, f1: 60, dur: .24, vol: .036, sub: .25, cutoff: 420, cutoffEnd: 140, priority: 2 },
        bossDeath: { wave: 'triangle', f0: 130, f1: 58, dur: .60, vol: .045, sub: .55, priority: 2 },
        bossDeathNoise: { wave: 'noise', dur: 1.3, vol: .24, cutoff: 1200, cutoffEnd: 180, priority: 2 },
        victory: { wave: 'triangle', f0: 392, f1: 523, dur: .26, vol: .030, priority: 1 },
        gameOver: { wave: 'triangle', f0: 330, f1: 165, dur: .32, vol: .034, sub: .4, priority: 1 },
        gameOverNoise: { wave: 'noise', dur: .9, vol: .14, cutoff: 600, cutoffEnd: 160, priority: 1 },
        click: { wave: 'triangle', f0: 480, f1: 360, dur: .055, vol: .016, priority: 0 },
        buy: { wave: 'triangle', f0: 440, f1: 660, dur: .10, vol: .028, priority: 0 },
        buy2: { wave: 'triangle', f0: 660, f1: 990, dur: .13, vol: .024, priority: 0 },
        error: { wave: 'square', f0: 190, f1: 95, dur: .17, vol: .024, noise: .25, cutoff: 600, priority: 0 },
        dash: { wave: 'square', f0: 620, f1: 180, dur: .055, vol: .022, noise: .8, cutoff: 1600, cutoffEnd: 300, priority: 0 },
        perfectDodge: { wave: 'sine', f0: 1320, f1: 2240, dur: .11, vol: .028, priority: 3 },
        graze: { wave: 'sine', f0: 2000, f1: 1500, dur: .022, vol: .008, priority: 0 },
        purge: { wave: 'sawtooth', f0: 70, f1: 26, dur: .55, vol: .055, sub: .6, noise: .5, cutoff: 420, cutoffEnd: 120, priority: 1 },
        purgeEcho: { wave: 'sine', f0: 680, f1: 420, dur: .12, vol: .018, priority: 0 },
        shieldBreak: { wave: 'triangle', f0: 110, f1: 48, dur: .32, vol: .065, sub: .5, noise: .6, cutoff: 520, cutoffEnd: 140, priority: 1 },
        focusOn: { wave: 'sine', f0: 560, f1: 1080, dur: .20, vol: .014, priority: 0 },
        focusOff: { wave: 'sine', f0: 1080, f1: 560, dur: .20, vol: .014, priority: 0 },
        grazeShield: { wave: 'sine', f0: 760, f1: 1120, dur: .10, vol: .010, priority: 0 },
        grazeShield2: { wave: 'sine', f0: 1400, f1: 2000, dur: .05, vol: .005, priority: 0 },
        grazePurge: { wave: 'triangle', f0: 340, f1: 240, dur: .15, vol: .020, priority: 0 },
        grazePurge2: { wave: 'sine', f0: 680, f1: 460, dur: .10, vol: .010, priority: 0 },
        rescue: { wave: 'sine', f0: 160, f1: 640, dur: .42, vol: .032, noise: .2, cutoff: 900, priority: 1 },
        rescue2: { wave: 'sine', f0: 960, f1: 1280, dur: .09, vol: .014, priority: 0 },
        gamepadDisconnect: { wave: 'square', f0: 100, f1: 55, dur: .32, vol: .040, noise: .45, cutoff: 350, priority: 0 },
        krakenRelee: { wave: 'sawtooth', f0: 145, f1: 98, dur: .24, vol: .034, sub: .45, noise: .3, cutoff: 620, cutoffEnd: 200, priority: 2 },
        bait: { wave: 'sawtooth', f0: 820, f1: 300, dur: .22, vol: .026, priority: 0 },
        purgeClean: { wave: 'triangle', f0: 392, f1: 523, dur: .16, vol: .028, priority: 0 },
        toastLoot: { wave: 'triangle', f0: 640, f1: 820, dur: .07, vol: .009, priority: 0 },
        toastMemory: { wave: 'sine', f0: 480, f1: 640, dur: .09, vol: .009, priority: 0 },
        toastError: { wave: 'square', f0: 170, f1: 95, dur: .15, vol: .020, priority: 0 },
        /* Fase 2 de audio: impacto de casco, cambio de fase, carga de haz,
           guardianes, vida baja y voz narrativa. Todo sintetizado. */
        hitHull: { wave: 'sawtooth', f0: 120, f1: 42, dur: .34, vol: .075, sub: .6, noise: .5, cutoff: 900, cutoffEnd: 140, priority: 2 },
        phaseImpact: { wave: 'sine', f0: 72, f1: 28, dur: .55, vol: .085, sub: .65, noise: .25, cutoff: 520, cutoffEnd: 110, priority: 2 },
        phaseRise: { wave: 'sawtooth', f0: 180, f1: 760, dur: .50, vol: .035, noise: .15, cutoff: 900, cutoffEnd: 3200, priority: 2 },
        beamCharge: { wave: 'sine', f0: 280, f1: 840, dur: .50, vol: .013, noise: .06, cutoff: 1100, cutoffEnd: 3200, priority: 0 },
        guardianTell: { wave: 'triangle', f0: 240, f1: 150, dur: .24, vol: .032, sub: .45, cutoff: 900, cutoffEnd: 300, priority: 1 },
        guardianDown: { wave: 'noise', dur: .70, vol: .16, cutoff: 1400, cutoffEnd: 160, priority: 2 },
        guardianDownTone: { wave: 'triangle', f0: 180, f1: 44, dur: .75, vol: .055, sub: .6, priority: 2 },
        lowHull: { wave: 'sine', f0: 118, f1: 74, dur: .18, vol: .020, sub: .35, priority: 1 },
        voiceBlip: { wave: 'triangle', f0: 420, f1: 360, dur: .045, vol: .010, priority: 0 },
        telemetry: { wave: 'square', f0: 520, f1: 300, dur: .06, vol: .008, noise: .08, cutoff: 2400, cutoffEnd: 900, priority: 0 },
      },
    },
  };

  /* Presets aprobados exportables desde tools/audio-sandbox.html. Los valores
     de capas/SFX conservan su formato eco-kraken-audio-v1 al entrar al motor. */
  const audioLayers = (bass, arp, perc, drone) => ({
    bass: { vol: bass, mute: false, solo: false }, arp: { vol: arp, mute: false, solo: false },
    perc: { vol: perc, mute: false, solo: false }, drone: { vol: drone, mute: false, solo: false },
  });
  const audioSfx = (shoot, impact, telegraph, bossring, dash, phasebreak, lowhp) => ({
    shoot: { tone: shoot[0], dur: shoot[1] }, impact: { tone: impact[0], dur: impact[1] },
    telegraph: { tone: telegraph[0], dur: telegraph[1] }, bossring: { tone: bossring[0], dur: bossring[1] },
    dash: { tone: dash[0], dur: dash[1] }, phasebreak: { tone: phasebreak[0], dur: phasebreak[1] },
    lowhp: { tone: lowhp[0], dur: lowhp[1] },
  });
  NK.AUDIO_PRESETS_V1 = {
    format: 'eco-kraken-audio-v1',
    vigia: { bpm: 96, scale: 'menor', rootMidi: 38, cutoff: 1650, tension: 38, master: 0.78,
      layers: audioLayers(.85, .58, .45, .65), sfx: audioSfx([.58,.22],[.42,.30],[.72,.48],[.34,.52],[.68,.24],[.48,.65],[.68,.40]) },
    oracle: { bpm: 122, scale: 'menor', rootMidi: 41, cutoff: 2600, tension: 58, master: 0.76,
      layers: audioLayers(.62, .88, .55, .72), sfx: audioSfx([.62,.20],[.55,.26],[.82,.36],[.44,.42],[.74,.22],[.58,.62],[.78,.35]) },
    hive: { bpm: 158, scale: 'menor', rootMidi: 37, cutoff: 4200, tension: 78, master: 0.74,
      layers: audioLayers(.82, .76, .90, .35), sfx: audioSfx([.64,.16],[.68,.22],[.76,.28],[.40,.34],[.78,.18],[.44,.58],[.82,.28]) },
    leviathan_abyss: { bpm: 158, scale: 'menor', rootMidi: 33, cutoff: 1950, tension: 96, master: 0.80,
      layers: audioLayers(1.0, .64, .88, .96), sfx: audioSfx([.50,.18],[.32,.38],[.54,.40],[.22,.68],[.60,.22],[.26,.90],[.72,.38]) },
  };

  /* FONDO POR NODO. Solo datos: color base del gradiente, color de nebulosa,
     multiplicadores de capas, textura repetible, franjas laterales y preset de
     particulas ambientales. Las claves 1..10 corresponden a los Nodos 1..10; la
     clave 0 es el fondo por defecto (prologo/victoria).
     textureAlpha se limita en el render a 0.06-0.08 para conservar el contraste
     central; textureEdgeBoost es el extra relativo de textura en los bordes.
     Mapa de texturas: membrana: Nodos 1, 4, 9 · panal: Nodo 2 ·
     placas: Nodos 3, 5, 7 · oseo: Nodos 6, 8, 10. */
  const nodeTint = (rgb, alpha) => 'rgba(' + rgb + ',' + alpha + ')';
  const nodeBackground = (data) => Object.assign({
    texture: null, textureAlpha: 0, textureSpeed: 1, textureTint: null, textureScroll: 28, textureEdgeBoost: 0,
    edge: null, edgeBlink: null, edgeAlpha: 0, edgeWidthFrac: .14, edgeScroll: 48,
    particles: null,
  }, data);
  NK.NODE_BACKGROUNDS = {
    0: nodeBackground({ base: '#111728', baseMid: '#080d1a', baseEnd: '#09090e', nebula: '120,216,194', starSpeed: 1.00, starAlpha: 1.00, nebulaSpeed: 1.00, nebulaAlpha: .12 }),
    1: nodeBackground({ base: '#0f1b2b', baseMid: '#08121c', baseEnd: '#07090f', nebula: '120,216,194', starSpeed: 1.05, starAlpha: 1.0, nebulaSpeed: 1.0, nebulaAlpha: .073,
      texture: 'membrana', textureAlpha: .075, textureSpeed: .92, textureScroll: 26, textureEdgeBoost: .55, textureTint: nodeTint('120,216,194', .24),
      edge: 'vigia', edgeBlink: 'vigiaBlink', edgeAlpha: .74, edgeWidthFrac: .14, edgeScroll: 42, particles: 'spores' }),
    2: nodeBackground({ base: '#1a1613', baseMid: '#0f0d0f', baseEnd: '#0a0808', nebula: '209,154,98', starSpeed: 1.10, starAlpha: 1.0, nebulaSpeed: 1.0, nebulaAlpha: .11,
      texture: 'panal', textureAlpha: .072, textureSpeed: .95, textureScroll: 28, textureEdgeBoost: .62, textureTint: nodeTint('209,154,98', .24),
      edge: 'colmena', edgeAlpha: .70, edgeWidthFrac: .14, edgeScroll: 46, particles: 'amberMotes' }),
    3: nodeBackground({ base: '#121820', baseMid: '#0a0e14', baseEnd: '#08090c', nebula: '209,154,98', starSpeed: 1.15, starAlpha: 1.0, nebulaSpeed: 1.0, nebulaAlpha: .11,
      texture: 'placas', textureAlpha: .070, textureSpeed: 1.00, textureScroll: 30, textureEdgeBoost: .58, textureTint: nodeTint('209,154,98', .22),
      edge: 'taladro', edgeAlpha: .72, edgeWidthFrac: .14, edgeScroll: 50, particles: 'grit' }),
    4: nodeBackground({ base: '#0f1a28', baseMid: '#08111b', baseEnd: '#070a10', nebula: '120,216,194', starSpeed: 1.20, starAlpha: 1.0, nebulaSpeed: 1.15, nebulaAlpha: .077,
      texture: 'membrana', textureAlpha: .066, textureSpeed: 1.02, textureScroll: 32, textureEdgeBoost: .54, textureTint: nodeTint('120,216,194', .24),
      edge: 'espiral', edgeAlpha: .68, edgeWidthFrac: .14, edgeScroll: 54, particles: 'filaments' }),
    5: nodeBackground({ base: '#1a1814', baseMid: '#100f0d', baseEnd: '#09080a', nebula: '209,154,98', starSpeed: 1.25, starAlpha: 1.0, nebulaSpeed: 1.0, nebulaAlpha: .104,
      texture: 'placas', textureAlpha: .074, textureSpeed: .98, textureScroll: 29, textureEdgeBoost: .64, textureTint: nodeTint('209,154,98', .24),
      edge: 'carronero', edgeAlpha: .74, edgeWidthFrac: .14, edgeScroll: 58, particles: 'scrapDust' }),
    6: nodeBackground({ base: '#14171f', baseMid: '#0b0e14', baseEnd: '#08090c', nebula: '232,226,210', starSpeed: 1.30, starAlpha: 1.0, nebulaSpeed: 1.0, nebulaAlpha: .077,
      texture: 'oseo', textureAlpha: .070, textureSpeed: 1.04, textureScroll: 33, textureEdgeBoost: .56, textureTint: nodeTint('232,226,210', .20),
      edge: { left: 'geminisLeft', right: 'geminisRight' }, edgeAlpha: .70, edgeWidthFrac: .14, edgeScroll: 62, particles: 'twinMotes' }),
    7: nodeBackground({ base: '#1a1216', baseMid: '#0f0a0e', baseEnd: '#09070a', nebula: '168,78,88', starSpeed: 1.35, starAlpha: 1.0, nebulaSpeed: 1.0, nebulaAlpha: .12,
      texture: 'placas', textureAlpha: .078, textureSpeed: 1.06, textureScroll: 34, textureEdgeBoost: .68, textureTint: nodeTint('168,78,88', .22),
      edge: 'forja', edgeAlpha: .78, edgeWidthFrac: .14, edgeScroll: 66, particles: 'embers' }),
    8: nodeBackground({ base: '#170f13', baseMid: '#0d080b', baseEnd: '#080507', nebula: '168,78,88', starSpeed: 1.54, starAlpha: 1.0, nebulaSpeed: 1.0, nebulaAlpha: .12,
      texture: 'oseo', textureAlpha: .072, textureSpeed: 1.08, textureScroll: 35, textureEdgeBoost: .60, textureTint: nodeTint('168,78,88', .20),
      edge: 'cancerbero', edgeAlpha: .80, edgeWidthFrac: .14, edgeScroll: 68, particles: 'ash' }),
    9: nodeBackground({ base: '#11181f', baseMid: '#0a1016', baseEnd: '#07090c', nebula: '120,216,194', starSpeed: 1.31, starAlpha: 0.90, nebulaSpeed: 0.70, nebulaAlpha: .082,
      texture: 'membrana', textureAlpha: .064, textureSpeed: 1.12, textureScroll: 36, textureEdgeBoost: .52, textureTint: nodeTint('120,216,194', .22),
      edge: 'oraculo', edgeAlpha: .72, edgeWidthFrac: .14, edgeScroll: 70, particles: 'oracleEyes' }),
    10: nodeBackground({ base: '#0d1017', baseMid: '#07090e', baseEnd: '#050608', nebula: '232,226,210', starSpeed: 1.20, starAlpha: 0.60, nebulaSpeed: 0.60, nebulaAlpha: .099,
      texture: 'oseo', textureAlpha: .068, textureSpeed: 1.15, textureScroll: 38, textureEdgeBoost: .58, textureTint: nodeTint('232,226,210', .20),
      edge: 'leviatan', edgeAlpha: .76, edgeWidthFrac: .14, edgeScroll: 72, particles: 'abyss' }),
  };
  NK.NODE_BACKGROUND_DEFAULT = NK.NODE_BACKGROUNDS[0];
  /* Fuentes de textura repetible y franjas laterales por clave. El render
     mantiene un respaldo procedural si una imagen no carga. */
  NK.NODE_TEXTURE_SOURCES = {
    membrana: 'assets/backgrounds/tex-membrana-b-256.png',
    panal: 'assets/backgrounds/tex-panal-256.png',
    placas: 'assets/backgrounds/tex-placas-256.png',
    oseo: 'assets/backgrounds/tex-oseo-256.png',
  };
  NK.NODE_EDGE_SOURCES = {
    vigia: 'assets/backgrounds/edge-vigia-b-final-64x256.png',
    vigiaBlink: 'assets/backgrounds/edge-vigia-b-blink-64x256.png',
    colmena: 'assets/backgrounds/edge-colmena-64x256.png',
    taladro: 'assets/backgrounds/edge-taladro-64x256.png',
    espiral: 'assets/backgrounds/edge-espiral-64x256.png',
    carronero: 'assets/backgrounds/edge-carronero-64x256.png',
    geminisLeft: 'assets/backgrounds/edge-geminis-l-64x256.png',
    geminisRight: 'assets/backgrounds/edge-geminis-r-64x256.png',
    forja: 'assets/backgrounds/edge-forja-64x256.png',
    cancerbero: 'assets/backgrounds/edge-cancerbero-64x256.png',
    oraculo: 'assets/backgrounds/edge-oraculo-64x256.png',
    leviatan: 'assets/backgrounds/edge-leviatan-64x256.png',
  };
  /* Particulas ambientales decorativas: no colisionan, no hacen dano y no
     usan el pool de gameplay. Se dibujan bajo balas y naves. */
  /* Atmosfera de combate: fuente `atmosfera_combate_10_nodos.json` del paquete
     de pulido. Es solo presentacion: telon ultra-sutil + particulas ambientales
     por Nodo, sin colision ni efecto en la dificultad. */
  NK.ATMOSFERA_COMBATE = {
    version: 1,
    opacityRange: [0.06, 0.10],
    scrollSpeedPxPerSec: 12,
    nodes: {
      1: { id: 'node-01-vigia', tint: '#12323d', particleColor: '#78d8c2', particleType: 'ring-dust', density: 14, speed: 18 },
      2: { id: 'node-02-colmena', tint: '#332615', particleColor: '#d19a62', particleType: 'hex-spark', density: 18, speed: 22 },
      3: { id: 'node-03-taladro', tint: '#1f2733', particleColor: '#a8b2be', particleType: 'grit', density: 22, speed: 34 },
      4: { id: 'node-04-espiral', tint: '#161e3d', particleColor: '#78d8c2', particleType: 'spiral-dot', density: 20, speed: 26 },
      5: { id: 'node-05-carronero', tint: '#2e241b', particleColor: '#d19a62', particleType: 'bronze-dust', density: 24, speed: 16 },
      6: { id: 'node-06-geminis', tint: '#232530', particleColor: '#e8e2d2', particleType: 'twin-mote', density: 16, speed: 20 },
      7: { id: 'node-07-forja', tint: '#38181c', particleColor: '#d8623e', particleType: 'ember', density: 26, speed: 40 },
      8: { id: 'node-08-cancerbero', tint: '#181a21', particleColor: '#9aa0ab', particleType: 'cold-ash', density: 24, speed: 20 },
      9: { id: 'node-09-oraculo', tint: '#102833', particleColor: '#78d8c2', particleType: 'glyph-mote', density: 18, speed: 14 },
      10: { id: 'node-10-leviatan', tint: '#090d1a', particleColor: '#8ad4d4', particleType: 'abyss-spore', density: 20, speed: 12 },
    },
  };

  NK.NODE_AMBIENT_PRESETS = {
    spores: { count: 20, color: '#78d8c2', alpha: .14, size: 1.6, speed: 7, drift: 6, dir: -1, shape: 'mote' },
    amberMotes: { count: 22, color: '#d19a62', alpha: .13, size: 1.5, speed: 9, drift: 5, dir: 1, shape: 'mote' },
    grit: { count: 18, color: '#9ca9b4', alpha: .11, size: 1.3, speed: 12, drift: 3, dir: 1, shape: 'flake' },
    filaments: { count: 16, color: '#78d8c2', alpha: .12, size: 1.8, speed: 6, drift: 8, dir: -1, shape: 'streak' },
    scrapDust: { count: 18, color: '#d19a62', alpha: .12, size: 1.6, speed: 13, drift: 4, dir: 1, shape: 'flake' },
    twinMotes: { count: 18, color: '#e8e2d2', alpha: .12, size: 1.4, speed: 8, drift: 4, dir: -1, shape: 'mote' },
    embers: { count: 24, color: '#c66c68', alpha: .15, size: 1.5, speed: 16, drift: 6, dir: -1, shape: 'ember' },
    ash: { count: 20, color: '#c66c68', alpha: .11, size: 1.5, speed: 12, drift: 5, dir: 1, shape: 'flake' },
    oracleEyes: { count: 16, color: '#78d8c2', alpha: .13, size: 1.5, speed: 6, drift: 6, dir: -1, shape: 'mote' },
    abyss: { count: 22, color: '#a84e58', alpha: .13, size: 1.4, speed: 14, drift: 4, dir: -1, shape: 'ember' },
  };

  /* Contratos de KRAKEN: pactos opcionales antes de descender. Se evaluan al
     derrotar cada Nodo; si se cumple la condicion, cae chatarra extra. */
  NK.KRAKEN_CONTRACTS = {
    none: { key: 'none', name: 'SIN CONTRATO', desc: 'Sin pacto. Juega normal.', reward: 0 },
    shield: { key: 'shield', name: 'PIEL DESNUDA', desc: 'Sin escudo. KRAKEN dice que el casco también suda.', reward: 120 },
    focus: { key: 'focus', name: 'A OJO', desc: 'Sin FOCO. KRAKEN se ofende si entrecierras los ojos.', reward: 100 },
    powers: { key: 'powers', name: 'AYUNO DE INJERTOS', desc: 'Sin poderes. KRAKEN te ha puesto a dieta.', reward: 140 },
    nodash: { key: 'nodash', name: 'QUIETO QUE TE VEO', desc: 'Sin evasiva. KRAKEN cree que bailas y no le gusta.', reward: 110 },
    triple: { key: 'triple', name: 'KRAKEN SE ABURRE', desc: 'Sin escudo, FOCO, poderes ni evasiva. Nada de nada.', reward: 320 },
  };

  NK.DIFFICULTIES = {
    contencion: {
      key: 'contencion',
      label: 'CONTENCIÓN',
      short: 'CONTENCIÓN',
      lives: 4,
      spawn: 1.12,
      speed: 0.95,
      hp: 0.92,
      bullet: 0.92,
      bossHp: 0.95,
      drop: 1.15,
      score: 0.90,
      maxShield: 2,
      oneLife: false,
      noLifeDrops: false,
      threatMult: 1,
      readsPlayer: true,
      antibodyCount: 0,
      habitShot: false,
      desc: 'Protocolo de entrada. KRAKEN aún no lee tu señal.',
    },
    cerco: {
      key: 'cerco',
      label: 'CERCO',
      short: 'CERCO',
      lives: 2,
      spawn: 0.88,
      speed: 1.10,
      hp: 1.12,
      bullet: 1.06,
      bossHp: 1.12,
      drop: 1.00,
      score: 1.25,
      maxShield: 2,
      oneLife: false,
      noLifeDrops: false,
      threatMult: 1,
      readsPlayer: true,
      antibodyCount: 1,
      habitShot: true,
      desc: 'Equipo veterano. Menos margen; los órganos responden a ti.',
    },
    cero: {
      key: 'cero',
      label: 'PROTOCOLO CERO',
      short: 'CERO',
      lives: 1,
      spawn: 0.95,
      speed: 1.08,
      hp: 1.10,
      bullet: 1.05,
      bossHp: 1.10,
      drop: 0.95,
      score: 3.00,
      maxShield: 1,
      oneLife: true,
      noLifeDrops: true,
      threatMult: 1,
      readsPlayer: true,
      relee: true,
      antibodyCount: 1,
      habitShot: true,
      desc: 'Una vida, un escudo, sin rescate. KRAKEN usa tus muertes contra ti.',
    },
    maximo: {
      key: 'maximo',
      label: 'PROTOCOLO ABISMO',
      short: 'ABISMO',
      desc: 'Contención anulada. KRAKEN recuerda tus patrones; el Taller permanece sellado.',
      lives: 2,
      spawn: 0.80,
      speed: 1.18,
      hp: 1.20,
      bullet: 1.14,
      bossHp: 1.26,
      drop: 0.92,
      score: 2.00,
      maxShield: 2,
      oneLife: false,
      noLifeDrops: false,
      threatMult: 1.12,
      readsPlayer: true,
      antibodyCount: 3,
      habitShot: true,
      abyss: {
        guardianAt: 0.46,
        waveExtraFrom: 2,
        waveExtra: 0.18,
        shieldRegen: 38,
        bossShield: false,
        reopenAfterDeath: false,
        bossPressure: 1.14,
        // Paso 7: en ABISMO KRAKEN ya te ha leido. El Taller queda sellado,
        // arranca con el genoma acumulado completo y tu celda dominante se
        // vuelve hostil desde el primer Nodo.
        noWorkshop: true,
        fullGenome: true,
        deniedZone: {
          fromNode: 1,
          expandNode: 8,
          spawnEvery: 2.4,
          expandEvery: 4.5,
          pulseOn: 2.2,
          pulseOff: 1.6,
        },
        // SILENCIO del LEVIATAN: el latido de audio y el anillo visual comparten
        // este pulso. El carril seguro rota una vez por latido.
        // Dos beats dan ~0.76 s a 158 BPM: deja al jugador leer el carril.
        silence: { duration: 12, beats: 2 },
        adaptation: {
          count: 3,
          delayScale: 0.78,
          intervalScale: 0.84,
          speedScale: 1.06,
          secondAt: 0.18,
        },
      },
      desc: 'Defensa terminal. KRAKEN lee tu huella: guardianes antes, más anticuerpos. Dos vidas y rescate normal.',
    },
  };
  NK.DIFF_ORDER = ['contencion', 'cerco', 'cero', 'maximo'];
  /* Mapas de la fusion: FACIL y NORMAL pasan a CONTENCION, DIFICIL pasa a CERCO. */
  NK.DIFF_MIGRATION = { facil: 'contencion', normal: 'contencion', dificil: 'cerco', cero: 'cero' };

  /* ---------- taller de reciclaje / expansion de ECO ---------- */
  NK.SCRAP_UPGRADES = {
    cadence: { name: 'SINCRONÍA DE DISPARO', desc: 'Reduce un poco el intervalo entre salvas. No se aplica en Protocolo Cero.', costs: [160, 320, 560], effect: '-2,5% por nivel' },
    navigation: { name: 'TIMÓN DE INERCIA', desc: 'Mejora la respuesta de movimiento de la nave. No se aplica en Protocolo Cero.', costs: [140, 300, 520], effect: '+3% de velocidad por nivel' },
    salvage: { name: 'RECUPERADOR DE ALEACIÓN', desc: 'Aumenta la chatarra recuperada durante una incursión. No se aplica en Protocolo Cero.', costs: [180, 360, 600], effect: '+6% de chatarra por nivel' },
  };
  NK.SCRAP_KITS = {
    volley: { name: 'BOBINA DE SALIDA', desc: 'Empieza la incursión con RÁFAGA durante 9 segundos.', cost: 110, buff: 'rapid', duration: 9 },
    prism: { name: 'PRISMA PREIMPRESO', desc: 'Empieza la incursión con PRISMA durante 7 segundos.', cost: 130, buff: 'prism', duration: 7 },
  };
  NK.SCRAP_PAINTS = {
    standard: { name: 'CASCO DE SERVICIO', desc: 'Pintura original de la Navecitas.', cost: 0, color: '#78869a', color2: '#394355' },
    copper: { name: 'COBRE DE SALVAMENTO', desc: 'Pátina cobriza de la flota invasora.', cost: 220, color: '#d19a62', color2: '#62432e' },
    spore: { name: 'ESPORA DE ECO', desc: 'Bioluminiscencia tenue recuperada de la cámara.', cost: 260, color: '#78d8c2', color2: '#315a59' },
    bone: { name: 'MARFIL DE OOTECA', desc: 'Hueso cálido y placas pálidas de la Colmena.', cost: 300, color: '#e8e2d2', color2: '#8e8492' },
    echoTrace: { name: 'TRAZA DE ECO', desc: 'ECO imprime una ruta luminosa con los datos de vuelo mejor archivados.', cost: 0, scoreGate: 8000, color: '#b9e5d3', color2: '#426f68' },
    leviathan: { name: 'MANTO TERMINAL', desc: 'Una pátina de KRAKEN recuperada al registrar la defensa del LEVIATÁN.', cost: 0, scoreGate: 30000, requiresBoss: 10, color: '#c66c68', color2: '#382a3a' },
  };
  NK.ECO_LOGS = [
    { key: 'chamber', name: 'CÁMARA CINCO', cost: 90, text: 'Registro de destino: quinta cámara de terraformación. El mapa exterior no describe lo que hay dentro de KRAKEN.' },
    { key: 'directive', name: 'ORDEN INCOMPLETA', cost: 150, text: 'Fragmento de directiva: conservar el ecosistema. Contener cualquier señal que altere el ciclo. La orden no distingue entre intrusión y rescate.' },
    { key: 'echo', name: 'PATRÓN REPETIDO', cost: 210, text: 'ECO encuentra trazas de una trayectoria parecida en impresiones dañadas. No puede confirmar quién dejó esos registros.' },
    { key: 'quiet', name: 'CUANDO CALLE EL LEVIATÁN', cost: 280, requiresBoss: 10, text: 'Si la defensa terminal cae, la cámara no sabe si debe sanar, cerrarse o esperar. La señal de terraformación continúa, débil, bajo el silencio.' },
  ];

  /* ---------- naves ---------- */
  NK.SHIPS = {
    vega: {
      key: 'vega',
      name: 'BRÚJULA',
      role: 'Equilibrada',
      unlockNode: 0,
      color: '#78869a',
      color2: '#394355',
      glow: 'rgba(120,216,194,.6)',
      engine: 'rgba(198,220,216,.7)',
      engine2: 'rgba(74,111,114,.3)',
      speed: 500,
      fire: 0.15,
      damage: 10,
      radius: 15,
      lifeMod: 0,
      power: 1.25,
      wing: 7,
      scale: 1,
      grazeWindow: 32,
      focusShrink: 0.85,
      focusSkill: 'LECTURA',
      passive: 'Su ventana de roce es un 45% más ancha y en FOCO se abre un 50% más: puedes aprender rozando.',
      desc: 'La nave que perdona. Su casco abierto convierte el roce en puntos.',
      stats: [3, 3, 3],
    },
    titan: {
      key: 'titan',
      name: 'ROMPEOLAS',
      role: 'Fortaleza',
      unlockNode: 2,
      color: '#d19a62',
      color2: '#62432e',
      glow: 'rgba(209,154,98,.65)',
      engine: 'rgba(234,208,167,.7)',
      engine2: 'rgba(133,84,54,.35)',
      speed: 405,
      fire: 0.23,
      damage: 20,
      radius: 19,
      lifeMod: 1,
      power: 0.90,
      wing: 9,
      scale: 1.18,
      focusShrink: 0.55,
      focusSkill: 'YUNQUE',
      passive: '+1 vida y cañones de 2 daños. Al recibir un impacto suelta una onda que borra los proyectiles; en FOCO la onda sale el doble de ancha.',
      desc: 'Blindaje de la Colmena. Hitbox enorme; al golpearla, el casco despeja la sala.',
      stats: [2, 2, 5],
    },
    specter: {
      key: 'specter',
      name: 'ESTILETE',
      role: 'Cazador',
      unlockNode: 4,
      color: '#beb5ba',
      color2: '#6e626c',
      glow: 'rgba(184,187,170,.55)',
      engine: 'rgba(219,220,201,.7)',
      engine2: 'rgba(110,116,101,.35)',
      speed: 580,
      fire: 0.12,
      damage: 10,
      radius: 13,
      lifeMod: -1,
      power: 1.00,
      wing: 6,
      scale: 0.88,
      focusShrink: 0.70,
      focusSkill: 'VER',
      passive: 'Velocidad y cadencia extremas. Sus disparos siempre derivan hacia el enemigo; en FOCO la curva se vuelve certera.',
      desc: 'Sigilo del Nodo Espiral. En FOCO, la sombra apunta sola.',
      stats: [5, 5, 1],
    },
    aurora: {
      key: 'aurora',
      name: 'FARO',
      role: 'Soporte',
      unlockNode: 3,
      color: '#78d8c2',
      color2: '#62556b',
      glow: 'rgba(120,216,194,.62)',
      engine: 'rgba(198,220,216,.7)',
      engine2: 'rgba(74,111,114,.35)',
      speed: 475,
      fire: 0.15,
      damage: 11,
      radius: 15,
      lifeMod: 0,
      power: 1.40,
      wing: 7,
      scale: 1.02,
      focusShrink: 0.80,
      focusSkill: 'VIGÍA',
      passive: 'Su dron es permanente y su pulso roza los proyectiles cercanos por ti; en FOCO el pulso se dispara el doble de rápido. Sus mejoras duran un 40% más.',
      desc: 'Nodriza con enlace de Colmena y GÉMINIS. Su dron roza las balas al enemigo.',
      stats: [4, 3, 3],
    },
    quasar: {
      key: 'quasar',
      name: 'ARIETE',
      role: 'Artilleria',
      unlockNode: 6,
      color: '#ad7150',
      color2: '#684938',
      glow: 'rgba(191,129,87,.65)',
      engine: 'rgba(234,208,167,.7)',
      engine2: 'rgba(104,73,56,.35)',
      speed: 385,
      fire: 0.27,
      damage: 30,
      radius: 18,
      lifeMod: 0,
      power: 1.00,
      wing: 10,
      scale: 1.12,
      focusShrink: 0.60,
      focusSkill: 'ASEDIO',
      passive: 'Su cañón atraviesa todo lo que encuentra. En FOCO hace además un 50% más de daño contra los jefes. Muy lenta, pero devastadora.',
      desc: 'Cañón de asedio de Cancerbero. Atraviesa todo y sigue pegando.',
      stats: [1, 1, 4],
    },
    nova: {
      key: 'nova',
      name: 'YESCA',
      role: 'Asalto',
      unlockNode: 9,
      color: '#e8e2d2',
      color2: '#6a606c',
      glow: 'rgba(183,199,183,.6)',
      engine: 'rgba(221,225,200,.7)',
      engine2: 'rgba(102,118,109,.35)',
      speed: 530,
      fire: 0.14,
      damage: 10,
      radius: 13,
      lifeMod: -1,
      power: 1.10,
      wing: 7,
      scale: 0.92,
      focusShrink: 0.70,
      focusSkill: 'PREDICT',
      passive: 'Lanza un misil teledirigido que detona al impactar; en FOCO los lanza el doble de rápido y con más radio. Frágil y explosiva.',
      desc: 'Asalto del Nodo ORÁCULO. Dispara al objetivo; la explosión hace el resto.',
      stats: [4, 4, 2],
    },
  };
  NK.SHIP_ORDER = ['vega', 'titan', 'specter', 'aurora', 'quasar', 'nova'];
  NK.PILOT_IMPRINTS = {
    base: { key: 'base', name: 'Impresión Cero-5', frame: 0, desc: 'Sin modificadores: conserva la experiencia y los récords puros.' },
    vigia: { key: 'vigia', name: 'Impresión Vigía', frame: 1, desc: 'En FOCO, ralentiza 15% las balas cercanas. DASH recarga 15% más lento.' },
    carronera: { key: 'carronera', name: 'Impresión Carroñera', frame: 2, desc: 'GRAZE cercano da chatarra extra y DASH recarga 15% más rápido. -1 escudo máximo, mínimo 1.' },
    fractura: { key: 'fractura', name: 'Impresión Fractura', frame: 3, desc: 'Al romper SELLO o perder escudo, limpia balas cercanas y aumenta la cadencia durante 3 s.' },
  };
  // Libreas ganadas por logros. El frame sigue el orden de la hoja 5x1:
  // ROMPEOLAS, BRÚJULA, ARIETE, ESTILETE y FARO.
  NK.SHIP_SKIN_REWARDS = [
    { id: 'mantle-containment', achievement: 'cerco_sin_rescate', ending: 'repair', ship: 'titan', name: 'MANTO DE CONTENCIÓN', frame: 0 },
    { id: 'seamless-hull', achievement: 'manto_intacto', ending: 'breach', ship: 'vega', name: 'CASCO SIN FISURAS', frame: 1 },
    { id: 'echo-trace', achievement: 'descarga_limpia', ending: 'echo', ship: 'quasar', name: 'TRAZA DE ECO', frame: 2 },
    { id: 'echo-silence', achievement: 'sin_injertos', ending: 'discharge', ship: 'specter', name: 'SILENCIO DE ECO', frame: 3 },
    { id: 'closing-nerve', achievement: 'maximo_presion_total', ending: 'cero', ship: 'aurora', name: 'NERVIO DE CIERRE', frame: 4 },
    // Trofeo maestro: NOVA no tiene celda en la tira de 5 libreas; su casco
    // MK-II sale de la rejilla 3x2 y se desbloquea al conseguir las otras cinco.
    { id: 'master-mk2', ship: 'nova', name: 'MK-II MAESTRA', master: true, frame: 0,
      requires: ['mantle-containment', 'seamless-hull', 'echo-trace', 'echo-silence', 'closing-nerve'] },
  ];

  /* Cinco desenlaces, cinco libreas ya existentes. El orden sigue la tira de
     ui-skin-final-badges.webp (32 px por insignia) y la decision D60. */
  NK.FINAL_SKINS = ['repair', 'breach', 'echo', 'discharge', 'cero'];
  NK.FINAL_SKIN_BY_ENDING = (function () {
    const map = {};
    NK.SHIP_SKIN_REWARDS.forEach((entry) => { if (entry.ending) map[entry.ending] = entry; });
    return map;
  })();

  /* TUNEO DEL RECORRIDO DE LOS ORGANOS.
     La velocidad de desplazamiento baja un 20 % y el alcance crece con la fase:
     en la primera fase el organo no se sale del centro (sus patrones se leen),
     en la ultima barre la camara entera. Ningun organo empieza en una esquina. */
  /* CALIBRACION DEL DANMAKU.
     Medido con tools/calibracion.js (la ocupacion de pantalla, no la vida):
       - el anillo nacia en un punto: 16 balas en la misma celda, una pared;
       - el abanico cerraba el corredor del piloto a 704 px;
       - el perseguidor mantenia la presion 4,2 s seguidos.
     Estos tres topes devuelven la curva a su sitio sin tocar el diseno. */
  NK.DANMAKU = {
    ringRadius: 42,   // el anillo nace abierto: se lee como anillo desde el primer frame
    fanAim: 0.26,     // el abanico conserva su anchura y deja corredor
    homingTime: 0.72, // el perseguidor suelta antes y se vuelve legible
    homingCount: 0.8, // y sale con menos armas: la presion se sostiene menos
  };
  /* Margen de camino seguro para cualquier cierre de carril: 2.5 veces el ancho
     de la caja de colision de la nave. */
  NK.SAFE_PATH_FACTOR = 2.5;

  /* Nodo que desbloquea cada nave (0 = disponible desde el inicio). */
  /* Las llaves son el ID del Nodo derrotado. FARO, ARIETE y YESCA son
     las tres naves nuevas acordadas para los Nodos 3, 6 y 9. */
  NK.SHIP_UNLOCK_NODE = { 2: 'titan', 3: 'aurora', 4: 'specter', 6: 'quasar', 9: 'nova' };

  /* ---------- mejoras ---------- */
  /*
     base: disponible desde el inicio.
     node: Nodo que entrega el plano; despues se fabrica en el Taller.
     kind: timed | instant | charge
  */
  NK.POWERUPS = {
    rapid: {
      key: 'rapid', name: 'RÁFAGA', glyph: 'R', color: '#d19a62',
      kind: 'timed', duration: 10, base: true, weight: 18,
      desc: 'Reduce el tiempo entre disparos durante 10 s.',
    },
    triple: {
      key: 'triple', name: 'TRIPLE', glyph: '3', color: '#a84e58',
      kind: 'timed', duration: 12, base: true, weight: 16,
      desc: 'Disparo triple durante 12 s.',
    },
    shield: {
      key: 'shield', name: 'ESCUDO', glyph: 'S', color: '#78d8c2',
      kind: 'charge', base: true, weight: 12,
      desc: 'Añade una carga de escudo (máximo según dificultad).',
    },
    life: {
      key: 'life', name: 'VIDA', glyph: '+', color: '#d4e68a',
      kind: 'instant', base: true, weight: 6,
      desc: 'Recupera una vida. En Protocolo Cero se convierte en puntos.',
    },
    emp: {
      key: 'emp', name: 'EMP', glyph: 'E', color: '#e8e2d2',
      kind: 'instant', base: true, weight: 6,
      desc: 'Pulso electromagnético: limpia proyectiles y daña a todo el enjambre.',
    },
    repair: {
      key: 'repair', name: 'REPARACIÓN', glyph: 'H', color: '#78d8c2',
      kind: 'instant', base: true, weight: 8,
      desc: 'Repara una vida o un escudo. En Cero solo puede rellenar el escudo.',
    },
    prism: {
      key: 'prism', name: 'PRISMA', glyph: 'P', color: '#e8e2d2',
      kind: 'timed', duration: 8, base: true, weight: 9,
      desc: 'Aura de 8 s que destruye proyectiles cercanos y daña enemigos.',
    },
    pierce: {
      key: 'pierce', name: 'PERFORANTE', glyph: 'T', color: '#c66c68',
      kind: 'timed', duration: 10, base: true, weight: 10,
      desc: 'Los disparos atraviesan hasta 3 enemigos durante 10 s.',
    },

    aim: {
      key: 'aim', name: 'PUNTERÍA', glyph: 'A', color: '#d19a62',
      kind: 'timed', duration: 12, node: 1, weight: 9, cost: 120,
      desc: 'Los disparos corrigen su trayectoria hacia el objetivo durante 12 s.',
    },
    drone: {
      key: 'drone', name: 'DRON', glyph: 'D', color: '#78d8c2',
      kind: 'timed', duration: 14, node: 2, weight: 9, cost: 150,
      desc: 'Un dron aliado dispara automáticamente durante 14 s.',
    },
    laser: {
      key: 'laser', name: 'LÁSER ORBITAL', glyph: 'L', color: '#c66c68',
      kind: 'timed', duration: 8, node: 3, weight: 8, cost: 180,
      desc: 'Columnas orbitales caen sobre el enemigo más cercano durante 8 s.',
    },
    chain: {
      key: 'chain', name: 'CADENA VOLTAICA', glyph: 'C', color: '#78869a',
      kind: 'timed', duration: 10, node: 4, weight: 8, cost: 200,
      desc: 'Cada impacto salta a enemigos cercanos durante 10 s.',
    },
    magnet: {
      key: 'magnet', name: 'IMÁN', glyph: 'M', color: '#78d8c2',
      kind: 'timed', duration: 12, node: 5, weight: 8, cost: 220,
      desc: 'Atrae las mejoras cercanas durante 12 s.',
    },
    mirror: {
      key: 'mirror', name: 'ESPEJO', glyph: 'Y', color: '#beb5ba',
      kind: 'timed', duration: 10, node: 6, weight: 8, cost: 240,
      desc: 'Añade disparos hacia atrás durante 10 s. Un duplicado abre una salva de cuatro puntas y suma 3 s.',
    },
    overdrive: {
      key: 'overdrive', name: 'SOBRECARGA', glyph: 'O', color: '#d19a62',
      kind: 'timed', duration: 8, node: 7, weight: 7, cost: 260,
      desc: 'Aumenta daño y cadencia durante 8 s. El duplicado libera una salva de placas de FORJA y suma 2,5 s.',
    },
    homing: {
      key: 'homing', name: 'MISILES', glyph: 'X', color: '#78869a',
      kind: 'timed', duration: 10, node: 8, weight: 8, cost: 280,
      desc: 'Lanza misiles teledirigidos durante 10 s.',
    },
    slow: {
      key: 'slow', name: 'CÁMARA LENTA', glyph: 'Z', color: '#78869a',
      kind: 'timed', duration: 6, node: 9, weight: 7, cost: 300,
      desc: 'Ralentiza enemigos y proyectiles durante 6 s.',
    },
    singularity: {
      key: 'singularity', name: 'SINGULARIDAD', glyph: 'G', color: '#78d8c2',
      kind: 'instant', node: 10, weight: 6, cost: 350,
      desc: 'Un pozo gravitatorio atrae y tritura a los enemigos cercanos.',
    },
    echo: {
      key: 'echo', name: 'ECO RETARDADO', glyph: 'E', color: '#d19a62',
      kind: 'timed', duration: 8, base: true, weight: 5,
      desc: 'ECO reimprime cada tercera salva con menos fuerza y retraso durante 8 s. El duplicado la repite cada dos.',
    },
    mycelium: {
      key: 'mycelium', name: 'MICELIO', glyph: 'M', color: '#78d8c2',
      kind: 'timed', duration: 9, base: true, weight: 5,
      desc: 'Una colonia dispara cinco esporas durante 9 s. El duplicado abre siete ángulos y suma 3 s.',
    },
    /* Injertos recuperados de organos menores. No se fabrican: cada firma
       defensiva puede imprimir su adaptacion durante la incursion. */
    knot: { key: 'knot', name: 'NUDO DE CONTENCIÓN', glyph: 'N', color: '#d5c9ad', kind: 'instant', dropOnly: true, affinity: 'valve', unlockNode: 6, weight: 7, desc: 'ECO abre un corredor de tejido y limpia una franja de proyectiles.' },
    mucus: { key: 'mucus', name: 'VELO MUCOSO', glyph: 'V', color: '#83b9a5', kind: 'timed', duration: 9, dropOnly: true, affinity: 'mantle', unlockNode: 4, weight: 6, desc: 'Una membrana absorbe un impacto cada cierto tiempo. Repetirla endurece la capa.' },
    decoy: { key: 'decoy', name: 'SEÑUELO DE ECO', glyph: 'E', color: '#b8a58a', kind: 'timed', duration: 7, dropOnly: true, affinity: 'mimic', unlockNode: 5, weight: 6, desc: 'Una impresión falsa atrae las salvas dirigidas durante unos segundos.' },
    branchia: { key: 'branchia', name: 'IMPULSO BRANQUIAL', glyph: 'B', color: '#78c8bb', kind: 'timed', duration: 9, dropOnly: true, affinity: 'valve', unlockNode: 6, weight: 6, desc: 'Las branquias impulsan la nave y recuperan antes la evasión.' },
    thread: { key: 'thread', name: 'HILO DE TEJEDOR', glyph: 'H', color: '#c8bda9', kind: 'timed', duration: 9, dropOnly: true, affinity: 'weaver', unlockNode: 2, weight: 6, desc: 'Cada pulso enlaza y daña enemigos próximos con un hilo vivo.' },
    nacre: { key: 'nacre', name: 'NUBE DE NÁCAR', glyph: 'N', color: '#d4d1c4', kind: 'timed', duration: 8, dropOnly: true, affinity: 'mantle', unlockNode: 6, weight: 5, desc: 'Placas orbitantes interceptan y devuelven varios proyectiles.' },
    sentry: { key: 'sentry', name: 'SONDA DE VIGÍA', glyph: 'S', color: '#d1b878', kind: 'timed', duration: 10, dropOnly: true, affinity: 'lens', unlockNode: 8, weight: 5, desc: 'Una sonda marca amenazas y dispara al objetivo más peligroso.' },
    brood: { key: 'brood', name: 'ECLOSIÓN DE COLMENA', glyph: 'C', color: '#a9b887', kind: 'timed', duration: 10, dropOnly: true, affinity: 'ootheca', unlockNode: 4, weight: 5, desc: 'Las bajas alimentan larvas aliadas que saltan sobre el enjambre.' },
    oracleStep: { key: 'oracleStep', name: 'PASO DE ORÁCULO', glyph: 'P', color: '#a9bcc1', kind: 'instant', dropOnly: true, affinity: 'mimic', unlockNode: 8, weight: 5, desc: 'ECO elige una ruta menos poblada, desplaza la nave y despeja el aterrizaje.' },
    synapse: { key: 'synapse', name: 'CHATARRA SINÁPTICA', glyph: 'X', color: '#c49b72', kind: 'timed', duration: 12, dropOnly: true, affinity: 'recycler', unlockNode: 10, weight: 5, desc: 'Cada cuatro bajas recicladas libera un pulso que limpia el perímetro.' },
    unstable: { key: 'unstable', name: 'SOBRECARGA INESTABLE', glyph: '!', color: '#c66c68', kind: 'timed', duration: 8, bossGraftOnly: true, weight: 0, desc: 'Disparas un 25 % más rápido y te mueves un 15 % más lento durante 8 s.' },
  };
  const POWERUP_INKS = {
    rapid: '#d19a62', triple: '#e8e2d2', shield: '#78d8c2', life: '#e8e2d2',
    emp: '#d19a62', repair: '#78d8c2', prism: '#beb5ba', pierce: '#c66c68',
    aim: '#d19a62', drone: '#78d8c2', laser: '#c66c68', chain: '#beb5ba',
    magnet: '#78869a', mirror: '#beb5ba', overdrive: '#d19a62', homing: '#d19a62',
    slow: '#78869a', singularity: '#e8e2d2', echo: '#d19a62', mycelium: '#78d8c2',
    knot: '#d5c9ad', mucus: '#83b9a5', decoy: '#b8a58a', branchia: '#78c8bb',
    thread: '#c8bda9', nacre: '#d4d1c4', sentry: '#d1b878', brood: '#a9b887',
    oracleStep: '#a9bcc1', synapse: '#c49b72', unstable: '#c66c68',
  };
  Object.keys(POWERUP_INKS).forEach((key) => { NK.POWERUPS[key].color = POWERUP_INKS[key]; });
  NK.BASE_POWERUPS = Object.keys(NK.POWERUPS).filter((k) => NK.POWERUPS[k].base);
  NK.BOSS_MODULES = Object.keys(NK.POWERUPS).filter((k) => !NK.POWERUPS[k].base && !NK.POWERUPS[k].dropOnly && !NK.POWERUPS[k].bossGraftOnly);
  NK.MODULE_BY_NODE = {};
  for (const key of NK.BOSS_MODULES) {
    NK.MODULE_BY_NODE[NK.POWERUPS[key].node] = key;
  }
  NK.POWERUP_ORDER = Object.keys(NK.POWERUPS);

  /* Reliquias únicas dejadas por los diez Nodos. Sus efectos viven solo en
     la incursión; el Archivo conserva cuáles se han recogido. */
  NK.RELIC_ORDER = ['vigia', 'colmena', 'taladro', 'espiral', 'carronero', 'geminis', 'forja', 'cancerbero', 'oraculo', 'leviatan'];
  NK.RELICS = {
    vigia: { key: 'vigia', name: 'OJO DE VIGÍA', boss: 1, frame: 0, effect: 'En FOCO, el radio de GRAZE aumenta 12%.', color: '#78d8c2' },
    colmena: { key: 'colmena', name: 'ALVÉOLO DE COLMENA', boss: 2, frame: 1, effect: 'Los poderes temporales duran 15% más.', color: '#d19a62' },
    taladro: { key: 'taladro', name: 'BROCA DE TALADRO', boss: 3, frame: 2, effect: 'PERFORANTE atraviesa un enemigo adicional.', color: '#c66c68' },
    espiral: { key: 'espiral', name: 'HÉLICE DE ESPIRAL', boss: 4, frame: 3, effect: 'La velocidad de movimiento en FOCO aumenta 10%.', color: '#78869a' },
    carronero: { key: 'carronero', name: 'GARRA DE CARROÑERO', boss: 5, frame: 4, effect: 'Cada 8 GRAZE concede 1 chatarra de incursión.', color: '#d19a62' },
    geminis: { key: 'geminis', name: 'NÚCLEOS DE GÉMINIS', boss: 6, frame: 5, effect: 'Cada quinta salva se repite con 40% de daño.', color: '#78d8c2' },
    forja: { key: 'forja', name: 'CRISOL DE FORJA', boss: 7, frame: 6, effect: 'Recoger un poder añade 1,5 s al poder temporal con menos tiempo.', color: '#c66c68' },
    cancerbero: { key: 'cancerbero', name: 'FAUCES DE CANCERBERO', boss: 8, frame: 7, effect: 'DASH limpia proyectiles en un corredor de 36 px.', color: '#d19a62' },
    oraculo: { key: 'oraculo', name: 'PRISMA DE ORÁCULO', boss: 9, frame: 8, effect: 'Los avisos de los jefes empiezan 0,15 s antes.', color: '#e8e2d2' },
    leviatan: { key: 'leviatan', name: 'TENTÁCULO DE LEVIATÁN', boss: 10, frame: 9, effect: 'Aumenta 8% el efecto de la otra reliquia equipada.', color: '#78869a' },
  };

  /* Sinergias: ECO reconoce dos injertos compatibles y reimprime su rango II
     una sola vez por incursion. No anaden multiplicadores ocultos de dano. */
  NK.POWER_SYNERGIES = [
    { key: 'containment', name: 'SALVA DE CONTENCION', pair: ['rapid', 'triple'], ranks: ['triple'], text: 'La ráfaga alimenta los canales del disparo triple: evoluciona a QUINTUPLE y prolonga ambos injertos.' },
    { key: 'fracture', name: 'PRISMA FRACTAL', pair: ['prism', 'mirror'], ranks: ['prism', 'mirror'], text: 'El espejo devuelve la luz del prisma: el aura crece y la salva abre cuatro puntas.' },
    { key: 'arc', name: 'ARCO PERFORANTE', pair: ['pierce', 'chain'], ranks: ['pierce', 'chain'], text: 'El impacto atraviesa la línea y la cadena salta más lejos entre defensas.' },
    { key: 'spore-memory', name: 'MICELIO DE ECO', pair: ['echo', 'mycelium'], ranks: ['echo', 'mycelium'], text: 'La colonia aprende el ritmo de la reimpresión y abre más ángulos de ataque.' },
    { key: 'brood-wing', name: 'ALA DE OOTECA', pair: ['drone', 'brood'], ranks: ['drone', 'brood'], text: 'El dron transporta las larvas aliadas: la escolta y la eclosión alcanzan su forma avanzada.' },
  ];

  /* FUSIONES TEMPORALES: cinco pares distintos de las sinergias actuales.
     Si los dos injertos estan activos a la vez, la mejora dura 6 s y se
     reimprime una sola vez por incursion. icono = frame de ui-fusion-icons.webp. */
  NK.TEMPORAL_FUSIONS = [
    { key: 'pulso-espejo', name: 'PULSO DE ESPEJO', pair: ['aim', 'mirror'], icon: 0, color: '#e8e2d2', text: 'PUNTERÍA + ESPEJO: las balas atraviesan y ganan fuerza durante 6 s.' },
    { key: 'marea-muco', name: 'MAREA BRANQUIAL', pair: ['mucus', 'branchia'], icon: 1, color: '#83b9a5', text: 'VELO MUCOSO + IMPULSO BRANQUIAL: la nave se desliza más rápido durante 6 s.' },
    { key: 'eco-espejo', name: 'ECO DESDOBLADO', pair: ['echo', 'decoy'], icon: 2, color: '#d19a62', text: 'ECO RETARDADO + SEÑUELO: la señal vale más puntos durante 6 s.' },
    { key: 'nacar-hilo', name: 'HILO DE NÁCAR', pair: ['nacre', 'thread'], icon: 3, color: '#d4d1c4', text: 'NUBE DE NÁCAR + HILO DE TEJEDOR: la cadena salta a más objetivos durante 6 s.' },
    { key: 'dron-cadena', name: 'ENJAMBRE CONDUCTOR', pair: ['drone', 'chain'], icon: 4, color: '#beb5ba', text: 'DRON + CADENA VOLTAICA: la cadencia se acelera durante 6 s.' },
  ];

  /* Hitos persistentes: cada paquete combina herramienta, archivo, pintura y
     un cambio ambiental acumulativo que representa el desgaste de la camara. */
  NK.MILESTONES = [
    { key: 'first-seam', node: 3, name: 'PRIMERA COSTURA', tool: 'volley', log: 'chamber', paint: 'spore', text: 'La membrana de cultivo se abre. ECO recupera una bobina, un registro y la tinta bioluminiscente de la cámara.' },
    { key: 'pressure-memory', node: 6, name: 'PRESIÓN APRENDIDA', tool: 'prism', log: 'directive', paint: 'copper', text: 'La red de presión queda expuesta. ECO conserva una placa de prisma, una directiva y cobre de la carcasa.' },
    { key: 'blind-sight', node: 9, name: 'LA CÁMARA MIRA HACIA DENTRO', tool: 'volley', log: 'echo', paint: 'bone', text: 'El foco del ORÁCULO se quiebra. Una bobina, una memoria y una pintura de nácar llegan al Archivo.' },
  ];

  /* ---------- NUEVO GRADO (T2, PROVISIONAL) ---------- */
  /* Indice = 0.6*scoreRel + 0.3*resistencia + 0.1*grazeNorm
     scoreRel = score / scoreRef[difficulty][node] (score YA escalado por diff.score)
     resistencia = (vidas + escudos) / (maxVidas + maxEscudos)
     grazeNorm = Math.min(1, graze / 100)
     sealBroken: -0.15 al indice, impide grado S si true
     Umbrales PROVISIONALES - ajustar tras pruebas reales */
  NK.GRADE_CONFIG = {
    enabled: true,
    weights: { score: 0.6, resistance: 0.3, graze: 0.1 },
    sealBrokenPenalty: 0.15,
    sealBrokenBlocksS: true,
    // Puntuaciones de referencia por dificultad y nodo (score YA escalado por diff.score)
    // Basado en simulacion: nodo 10 completado ~150k-300k segun dificultad
    scoreRef: {
      contencion: [8000, 18000, 30000, 45000, 62000, 80000, 100000, 122000, 145000, 170000],
      cerco:      [12000, 25000, 40000, 58000, 78000, 100000, 124000, 150000, 178000, 210000],
      cero:       [20000, 40000, 65000, 95000, 130000, 170000, 215000, 265000, 320000, 380000],
      maximo:     [15000, 32000, 52000, 75000, 102000, 132000, 165000, 200000, 240000, 285000],
    },
    // Umbrales de indice para S/A/B/C/D (0-1)
    thresholds: { S: 0.85, A: 0.70, B: 0.50, C: 0.30, D: 0 },
    // Graze para normalizacion (100 = grazeNorm=1)
    grazeMax: 100,
    // Clave localStorage para debug (NO en NK.save)
    debugKey: 'kraken_grade_debug',
  };

  NK.LEVIATHAN_MEMORIES = [
    { key: 'shelter', name: 'MEMORIA DE REFUGIO', title: 'La salida que evitaste', lanes: [0, 2, 1], lore: 'El LEVIATÁN conserva la ruta de mantenimiento. En la última cámara desplaza las salidas hacia los corredores que evitaste; ECO marca cada apertura antes del cierre.' },
    { key: 'pressure', name: 'MEMORIA DE PRESIÓN', title: 'La ruta que atravesaste', lanes: [2, 0, 1], lore: 'El LEVIATÁN recuerda los conductos de alta presión. Su secuencia de cierre comienza por el carril opuesto al nervio que atravesaste; el aviso señala siempre el hueco seguro.' },
    { key: 'fracture', name: 'MEMORIA DE FRACTURA', title: 'Los órganos que abriste', lanes: [1, 0, 2], lore: 'Las piezas rotas de otros Nodos dejaron una señal anatómica. El LEVIATÁN alterna la salida para proteger el manto abierto, pero anuncia cada carril libre.' },
  ];

  NK.RESCUE_COST = 160;

  NK.COUNTERMEASURES = {
    purge: { cost: 100, label: 'PURGA DE MUESTRA', desc: 'Borra el registro de muerte de un Nodo.' },
    bait:  { cost: 150, label: 'SENUELO DE LECTURA', desc: 'Invierte la proxima relectura hacia el lado contrario.' },
    blind: { cost: 80,  label: 'RUIDO DE ECO', desc: 'Ciega la adaptacion de la camara en un Nodo concreto.' },
  };

  /* Modo de incursion: la DESCARGA CONTINUA encadena los diez Nodos sin pausa. */
  /* Niveles de la descarga: la cadena normal y la purgada, con aura roja. */
  NK.CHAIN_TIERS = {
    contenida: {
      key: 'contenida', label: 'CONTENIDA',
      desc: 'La cadena de siempre: diez órganos y tres vidas.',
      hp: 1, cadence: 1, aura: false,
    },
    purgada: {
      key: 'purgada', label: 'PURGADA',
      desc: 'Los órganos reciben +25% de vida y +15% de cadencia, y llevan aura roja. Sin un solo impacto: PURGA LIMPIA.',
      hp: 1.25, cadence: 1.15, aura: true,
    },
  };

  NK.RUN_MODES = {
    campana: {
      key: 'campana', label: 'CAMPAÑA',
      desc: 'La incursión de siempre: la amenaza marca el ritmo y eliges ruta entre Nodos.',
    },
    recitados: {
      key: 'recitados', label: 'CÁMARA DE RECITADOS',
      desc: 'Ocho órganos presentan tres movimientos cada uno. No hay que matarlos: hay que sobrevivir a toda la partitura. El roce suma puntos.',
    },
    descarga: {
      key: 'descarga', label: 'SOLO ÓRGANOS',
      desc: 'Diez Nodos encadenados sin pausa, con el guardián de cada sector en el hueco. Usas las vidas de la dificultad elegida (más el modificador de la nave) para toda la cadena: cada órgano devuelve un escudo, nunca una vida.',
    },
    calibration: {
      key: 'calibration', label: 'CALIBRACIÓN',
      desc: 'Incursión diaria con semilla fija y sin amenaza: mide tu patrón y actualiza el registro diario.',
    },
  };
  NK.ENDINGS = {
    repair: { key: 'repair', name: 'LA CÁMARA VUELVE A RESPIRAR', title: 'Ruta de restauración', lore: 'ECO usa las rutas de mantenimiento para separar tu señal de la defensa. KRAKEN no se apaga: por primera vez, deja de perseguirte y dirige sus recursos a sanar la Quinta Cámara.' },
    breach: { key: 'breach', name: 'UNA SEÑAL ATRAVIESA EL MANTO', title: 'Ruta de ruptura', lore: 'El cruce por los nervios activos abre una salida hacia el exterior. ECO transmite la señal de KRAKEN junto con la tuya; no sabe si alguien podrá distinguir una llamada de auxilio de una alarma.' },
    echo: { key: 'echo', name: 'ECO ELIGE ESPERAR', title: 'Ruta de la memoria', lore: 'Las tres memorias del LEVIATÁN y el registro del silencio permiten a ECO interrumpir la orden de cierre. No borra la defensa ni decide por ti: conserva la señal abierta para que ambas puedan ser escuchadas.' },
    discharge: { key: 'discharge', name: 'LA CÁMARA SE VACÍA', title: 'Ruta de descarga', lore: 'No hubo pausa entre los diez órganos. KRAKEN no tuvo tiempo de recalibrar y el manto quedó abierto. Lo que quedó del Sector 5 respira sin guardián: es la primera vez que la cámara queda vacía.' },
  };

  /* NODO 0 - LA SEMILLA. Prologo opcional FUERA de NK.BOSSES: la campana
     sigue teniendo diez organos, los records no se tocan y este encuentro
     no entra en el indice de nodos. Reutiliza los patrones de VIGIA con un
     parasito suelto para ensenar el robo de poderes. */
  NK.SEED_BOSS = {
    id: 0, name: 'LA SEMILLA', sigil: '0', shape: 'seed', size: 0.82,
    title: 'El órgano que precede al ojo',
    lore: 'Antes de mirar, KRAKEN germina. La SEMILLA no defiende un Nodo: comprueba si la señal que llega merece seguir respirando. ECO la recuerda de un descenso que nunca llegó a empezar.',
    memory: 'La cámara recuerda un nombre que aún no existe.',
    intro: 'LA SEMILLA se abre antes de que VIGÍA te vea.',
    hp: 620, phases: 1,
    palette: { hull: '#e8e2d2', hull2: '#a84e58', hull3: '#382a3a', dark: '#111728', wing: '#302733', accent: '#78d8c2', core: '#d19a62', core2: '#78d8c2' },
    move: { pattern: 'sweep', reach: 0.8, speed: 0.38, vertical: 6, depth: 'fondo' },
    attacks: [[
      { type: 'aimed', delay: 1.6, interval: 2.2, count: 2, spread: 0.16, speed: 195, tone: 1 },
      { type: 'ring', delay: 3.0, interval: 4.2, count: 8, speed: 160, tone: 1 },
      { type: 'minions', delay: 6.0, interval: 12.0, count: 1, kinds: ['parasite'] },
      { type: 'blink', delay: 8.0, interval: 14.0, charge: 0.9, count: 5, spread: 0.36, speed: 205, tone: 1 },
    ]],
  };

  /* ---------- forense de la muerte (Muestra testigo) ---------- */
  /* Cada causa tiene un nombre tecnico y la lectura de ECO: que paso, por que
     paso y que habria bastado para no pasar. */
  NK.WITNESS_CAUSES = {
    contacto: {
      name: 'CONTACTO CON EL ÓRGANO',
      reading: 'Tu casco rozó el cuerpo del órgano. La masa del jefe es un muro con bordes: no se cruza, se rodea.',
      advice: 'El radio seguro es una vez y media su cuerpo.',
    },
    haz: {
      name: 'HAZ DE PERFORACIÓN',
      reading: 'Una columna de presión te alcanzó en vertical. El aviso previo dura 0,85 s y dibuja la columna entera antes de disparar.',
      advice: 'El haz se esquiva cambiando de carril, nunca de fila.',
    },
    calibracion: {
      name: 'LÁSER DE CALIBRACIÓN',
      reading: 'Cruzaste una línea de calibración. La línea que se vuelve cobre es la que dispara, 0,18 s después de marcarse.',
      advice: 'Solo hay una línea marcada. Las demás son señuelos.',
    },
    misil: {
      name: 'MISIL DE RASTREO',
      reading: 'Un misil te siguió el olor y cerró la distancia. El seguimiento dura 3,2 s desde que te olió.',
      advice: 'La descarga de presión corta el seguimiento: esquivar y evadir en el mismo gesto.',
    },
    proyectil: {
      name: 'DISPARO DIRIGIDO',
      reading: 'Un disparo dirigido te alcanzó. No apuntaba a donde ibas: apuntaba a donde ya estabas.',
      advice: 'La puntería se rompe cambiando de carril, no de ritmo.',
    },
    esquirla: {
      name: 'ESCORIA DEL TALADRO',
      reading: 'Una esquirla te cortó. La roca se parte 1,1 s después de caer y lanza cuatro fragmentos en cruz.',
      advice: 'Las esquirlas salen en cruz: se esquivan por parejas, no de una en una.',
    },
    muro: {
      name: 'MURO DE PLACAS',
      reading: 'La forja levantó un dique donde estaba tu carril. Las placas tardan 1,5 s en endurecer.',
      advice: 'Cada dique tiene una escotilla. Se lee antes de que cuaje.',
    },
    tentaculo: {
      name: 'CIERRE DE TENTÁCULOS',
      reading: 'El manto se cerró sobre el corredor. El espacio se comprimió mientras seguías dentro de él.',
      advice: 'El corredor se desplaza: hay que cruzarlo, no quedarse.',
    },
    quiste: {
      name: 'ECLOSIÓN DE PANAL',
      reading: 'Un panel eclosionó encima de ti. Los panales se contraen antes de abrir: ese era el aviso.',
      advice: 'Se leen por la contracción. El panal abierto ya no avisa.',
    },
  };

  /* ---------- patrones deterministas ---------- */
  /* Sin azar: cada jefe tiene un ciclo fijo de vectores que dispara y una
     secuencia fija de carriles libres. Lo que se repite se aprende. */
  NK.CALIBRATION_CYCLES = {
    1: [[0, 2], [1, 3], [0, 3], [1, 2]],
    6: [[0, 2, 4], [1, 3, 5], [0, 3, 5], [1, 2, 4]],
    7: [[0, 2, 4], [1, 3], [0, 3], [2, 4], [1, 4]],
    9: [[0, 3, 6], [1, 4], [2, 5], [0, 4, 6]],
  };
  /* El carril seguro no vuelve atras: la secuencia esta fijada por organo. */
  NK.SAFE_LANE_SEQUENCES = {
    3: [1, 2, 0, 2, 1, 0],
    4: [0, 2, 1, 0, 2, 1],
    5: [2, 0, 1, 1, 0, 2],
    6: [1, 0, 2, 0, 1, 2],
    7: [0, 1, 2, 1, 2, 0],
    8: [2, 1, 0, 1, 2, 0],
    9: [1, 2, 0, 2, 1, 0],
    10: [0, 2, 1, 1, 2, 0],
  };

  /* ---------- despedidas ---------- */
  /* Cada organo, al entrar en su ultimo tramo, ejecuta un recitado final: un
     patron fijo, inevitable en apariencia, con un hueco unico y learnable.
     La primera vez se muere; la segunda se atraviesa. */
  NK.FAREWELLS = {
    1: [
      { name: 'EL JUICIO', at: .5, tell: 1.2, gap: .7, pattern: [
        { type: 'beam_calibration', lines: 6, shots: 3, charge: .8, active: .38, width: 11, spread: 1.2 },
        { type: 'ring', count: 22, speed: 205, tone: 1 },
        { type: 'beam_calibration', lines: 7, shots: 4, charge: .7, active: .36, width: 10, spread: 1.5 },
        { type: 'aimed', count: 7, spread: .1, speed: 265, tone: 1 },
      ] },
      { name: 'LA SENTENCIA', at: .25, tell: 1.1, gap: .55, pattern: [
        { type: 'beam_calibration', lines: 9, shots: 6, charge: .7, active: .36, width: 10, spread: 1.6 },
        { type: 'ring', count: 26, speed: 215, tone: 2 },
        { type: 'signal', marks: 6, warn: .9, effect: 'eruption', count: 18, speed: 215, radius: 46 },
        { type: 'beam_calibration', lines: 6, shots: 4, charge: .6, active: .34, width: 15, spread: 1.8 },
      ] },
    ],
    2: [
      { name: 'LA ECLOSIÓN GENERAL', at: .5, tell: 1.2, gap: .7, pattern: [
        { type: 'signal', marks: 5, warn: .8, effect: 'eruption', count: 16, speed: 205, radius: 52 },
        { type: 'ring', count: 20, speed: 195, tone: 1 },
        { type: 'signal', marks: 6, warn: .7, effect: 'eruption', count: 18, speed: 215, radius: 48 },
      ] },
      { name: 'LA NODRIZA VACÍA', at: .25, tell: 1.1, gap: .5, pattern: [
        { type: 'ring', count: 24, speed: 205, tone: 2 },
        { type: 'signal', marks: 7, warn: .7, effect: 'eruption', count: 20, speed: 225, radius: 44 },
        { type: 'ring', count: 28, speed: 215, tone: 2 },
        { type: 'aimed', count: 9, spread: .09, speed: 270, tone: 1 },
      ] },
    ],
    3: [
      { name: 'PERFORACIÓN EN CRUZ', at: .5, tell: 1.2, gap: .8, pattern: [
        { type: 'beam', charge: .8, active: .5, width: 46, sweep: 240 },
        { type: 'slag', count: 11 },
        { type: 'beam', charge: .8, active: .5, width: 46, sweep: -240 },
      ] },
      { name: 'EL ÚLTIMO CONDUCTO', at: .25, tell: 1.1, gap: .6, pattern: [
        { type: 'beam', charge: .7, active: .5, width: 52, sweep: 300 },
        { type: 'signal', marks: 5, warn: .8, effect: 'eruption', count: 16, speed: 215, radius: 50 },
        { type: 'beam', charge: .7, active: .5, width: 52, sweep: -300 },
        { type: 'slag', count: 13 },
      ] },
    ],
    4: [
      { name: 'EL NUDO', at: .5, tell: 1.2, gap: .8, pattern: [
        { type: 'spiral', arms: 3, speed: 190, tone: 2 },
        { type: 'ring', count: 20, speed: 200, tone: 2 },
        { type: 'spiral', arms: 4, speed: 200, tone: 2 },
      ] },
      { name: 'EL NUDO INFINITO', at: .25, tell: 1.1, gap: .5, pattern: [
        { type: 'spiral', arms: 4, speed: 205, tone: 2 },
        { type: 'ring', count: 24, speed: 215, tone: 2 },
        { type: 'spiral', arms: 5, speed: 215, tone: 2 },
        { type: 'ring', count: 28, speed: 225, tone: 2 },
      ] },
    ],
    5: [
      { name: 'LA RECOLECCIÓN', at: .5, tell: 1.2, gap: .7, pattern: [
        { type: 'fan', count: 15, gap: 2, shift: 4, speed: 235, tone: 1 },
        { type: 'homing', count: 6, speed: 200, homing: 3.2, tone: 3 },
        { type: 'fan', count: 17, gap: 2, shift: 5, speed: 245, tone: 1 },
      ] },
      { name: 'LO QUE NO SOLTAS', at: .25, tell: 1.1, gap: .55, pattern: [
        { type: 'homing', count: 8, speed: 215, homing: 3.4, tone: 3 },
        { type: 'fan', count: 19, gap: 2, shift: 6, speed: 255, tone: 1 },
        { type: 'homing', count: 8, speed: 225, homing: 3.4, tone: 3 },
        { type: 'aimed', count: 11, spread: .08, speed: 275, tone: 1 },
      ] },
    ],
    6: [
      { name: 'LA CRUZ', at: .5, tell: 1.2, gap: .7, pattern: [
        { type: 'beam_calibration', lines: 6, shots: 4, charge: .8, active: .36, width: 11, spread: 1.4 },
        { type: 'aimed', count: 9, spread: .08, speed: 270, tone: 1 },
        { type: 'beam_calibration', lines: 7, shots: 4, charge: .7, active: .34, width: 10, spread: 1.7 },
      ] },
      { name: 'UN SOLO NÚCLEO', at: .25, tell: 1.1, gap: .55, pattern: [
        { type: 'beam_calibration', lines: 10, shots: 7, charge: .7, active: .34, width: 10, spread: 1.8 },
        { type: 'ring', count: 24, speed: 210, tone: 2 },
        { type: 'beam_calibration', lines: 8, shots: 5, charge: .6, active: .32, width: 10, spread: 2 },
        { type: 'aimed', count: 12, spread: .07, speed: 280, tone: 1 },
      ] },
    ],
    7: [
      { name: 'EL MARTILLAZO', at: .5, tell: 1.2, gap: .7, pattern: [
        { type: 'beam', charge: .8, active: .5, width: 58, sweep: 220 },
        { type: 'signal', marks: 5, warn: .8, effect: 'wall', radius: 56 },
        { type: 'beam', charge: .8, active: .5, width: 58, sweep: -220 },
      ] },
      { name: 'EL YUNQUE', at: .25, tell: 1.1, gap: .55, pattern: [
        { type: 'beam', charge: .7, active: .5, width: 64, sweep: 280 },
        { type: 'signal', marks: 6, warn: .7, effect: 'wall', radius: 54 },
        { type: 'beam', charge: .7, active: .5, width: 64, sweep: -280 },
        { type: 'fan', count: 17, gap: 2, shift: 5, speed: 250, tone: 1 },
      ] },
    ],
    8: [
      { name: 'LA JAURÍA', at: .5, tell: 1.2, gap: .7, pattern: [
        { type: 'homing', count: 7, speed: 210, homing: 3.2, tone: 3 },
        { type: 'fan', count: 15, gap: 2, shift: 4, speed: 240, tone: 1 },
        { type: 'homing', count: 7, speed: 220, homing: 3.2, tone: 3 },
      ] },
      { name: 'EL RASTRO FINAL', at: .25, tell: 1.1, gap: .5, pattern: [
        { type: 'signal', marks: 7, warn: .7, effect: 'missiles', radius: 44 },
        { type: 'homing', count: 9, speed: 235, homing: 3.4, tone: 3 },
        { type: 'fan', count: 19, gap: 2, shift: 6, speed: 260, tone: 1 },
        { type: 'aimed', count: 12, spread: .07, speed: 285, tone: 1 },
      ] },
    ],
    9: [
      { name: 'LA RAMA', at: .5, tell: 1.2, gap: .7, pattern: [
        { type: 'beam_calibration', lines: 7, shots: 4, charge: .8, active: .36, width: 11, spread: 1.5, predict: 1.2 },
        { type: 'ring', count: 22, speed: 205, tone: 2 },
        { type: 'beam_calibration', lines: 11, shots: 6, charge: .7, active: .34, width: 10, spread: 1.8, predict: 1.2 },
      ] },
      { name: 'LO QUE VAS A SER', at: .25, tell: 1.1, gap: .5, pattern: [
        { type: 'beam_calibration', lines: 12, shots: 7, charge: .7, active: .34, width: 10, spread: 1.9, predict: 1.2 },
        { type: 'aimed', count: 13, spread: .07, speed: 280, tone: 1 },
        { type: 'beam_calibration', lines: 9, shots: 5, charge: .6, active: .32, width: 10, spread: 2.1, predict: 1.2 },
        { type: 'ring', count: 28, speed: 220, tone: 2 },
      ] },
    ],
    10: [
      { name: 'EL CIERRE', at: .5, tell: 1.2, gap: .7, pattern: [
        { type: 'tentacle_close' },
        { type: 'fan', count: 19, gap: 2, shift: 6, speed: 255, tone: 2 },
        { type: 'tentacle_close' },
      ] },
      { name: 'LA CÁMARA SE VACÍA', at: .25, tell: 1.2, gap: .45, pattern: [
        { type: 'tentacle_close' },
        { type: 'beam_calibration', lines: 8, shots: 5, charge: .7, active: .34, width: 10, spread: 2 },
        { type: 'tentacle_close' },
        { type: 'fan', count: 21, gap: 2, shift: 7, speed: 265, tone: 2 },
        { type: 'slag', count: 15 },
        { type: 'ring', count: 30, speed: 225, tone: 2 },
      ] },
    ],
  };


  /* ---------- la camara de recitados ---------- */
  /* Ocho organos, tres movimientos cada uno. Cada movimiento es una breve
     frase de salvas telegrafiadas; no se mata al jefe, se sobrevive a toda la
     partitura. Las pausas se expresan despues de cada salva en segundos. */
  NK.RECITADOS = [
    { name: 'LECTURA DEL OJO', boss: 1, reward: 3000, movements: [
      { name: 'PUPILA FIJA', salvos: [
        { type: 'beam_calibration', lines: 4, shots: 2, indices: [0, 3], charge: 1, active: .34, width: 13, spread: .85, recovery: 2.5 },
        { type: 'aimed', count: 3, spread: .13, speed: 185, recovery: 2.4 },
      ] },
      { name: 'CORONA ABIERTA', salvos: [
        { type: 'ring', count: 10, speed: 155, tone: 1, recovery: 2.6 },
        { type: 'fan', count: 13, gap: 3, shift: 3, speed: 205, tone: 2, recovery: 2.8 },
      ] },
      { name: 'VEREDICTO MÓVIL', salvos: [
        { type: 'beam_calibration', lines: 5, shots: 2, indices: [0, 4], charge: 1.1, active: .38, width: 12, spread: 1.05, predict: .8, recovery: 2.8 },
        { type: 'beam', width: 44, charge: .95, active: .42, sweep: 155, recovery: 3 },
      ] },
    ] },
    { name: 'VOZ DE LA COLMENA', boss: 2, reward: 3500, movements: [
      { name: 'ECLOSIÓN', salvos: [
        { type: 'signal', marks: 4, warn: 1.05, effect: 'eruption', count: 9, speed: 175, radius: 46, recovery: 3.2 },
        { type: 'aimed', count: 3, spread: .14, speed: 180, tone: 1, recovery: 2.6 },
      ] },
      { name: 'ALAS EN CRUCE', salvos: [
        { type: 'fan', count: 14, gap: 3, shift: 4, speed: 215, tone: 1, recovery: 2.8 },
        { type: 'ring', count: 12, speed: 165, tone: 2, recovery: 2.8 },
      ] },
      { name: 'NODRIZA VACÍA', salvos: [
        { type: 'signal', marks: 5, across: true, warn: 1.2, effect: 'eruption', count: 11, speed: 195, radius: 48, recovery: 3.3 },
        { type: 'aimed', count: 4, spread: .16, speed: 195, tone: 3, recovery: 2.8 },
      ] },
    ] },
    { name: 'EL NUDO', boss: 4, reward: 4000, movements: [
      { name: 'PRIMERA VUELTA', salvos: [
        { type: 'spiral', arms: 2, speed: 155, tone: 2, recovery: 2.6 },
        { type: 'ring', count: 11, speed: 150, tone: 1, recovery: 2.6 },
      ] },
      { name: 'CRUCE DEL EJE', salvos: [
        { type: 'fan', count: 13, gap: 3, shift: 3, speed: 205, tone: 2, recovery: 2.7 },
        { type: 'spiral', arms: 3, speed: 170, tone: 3, recovery: 2.8 },
      ] },
      { name: 'NUDO CERRADO', salvos: [
        { type: 'beam', width: 42, charge: 1, active: .4, sweep: 170, recovery: 2.8 },
        { type: 'spiral', arms: 4, speed: 180, tone: 2, recovery: 3 },
      ] },
    ] },
    { name: 'CORONA DE FORJA', boss: 7, reward: 4200, movements: [
      { name: 'ESCORIA CALIENTE', salvos: [
        { type: 'slag', count: 6, fixed: true, recovery: 3 },
        { type: 'aimed', count: 3, spread: .14, speed: 185, tone: 1, recovery: 2.5 },
      ] },
      { name: 'PLACAS MÓVILES', salvos: [
        { type: 'plate_wall', duration: 2.8, lanes: [0, 1], recovery: 3.1 },
        { type: 'beam', width: 42, charge: 1, active: .42, sweep: -145, recovery: 3 },
      ] },
      { name: 'YUNQUE ABIERTO', salvos: [
        { type: 'fan', count: 14, gap: 3, shift: 4, speed: 215, tone: 1, recovery: 2.8 },
        { type: 'ring', count: 12, speed: 165, tone: 3, recovery: 2.8 },
      ] },
    ] },
    { name: 'RASTRO DEL CARROÑERO', boss: 5, reward: 4400, movements: [
      { name: 'MARCA DE OLOR', salvos: [
        { type: 'scent_mark', recovery: 2.7 },
        { type: 'homing', count: 3, speed: 175, homing: 2.4, tone: 3, recovery: 3 },
      ] },
      { name: 'CARRIL DE CAZA', salvos: [
        { type: 'fan', count: 13, gap: 3, shift: 4, speed: 210, tone: 2, recovery: 2.8 },
        { type: 'aimed', count: 4, spread: .17, speed: 195, tone: 3, recovery: 2.8 },
      ] },
      { name: 'ÚLTIMA PRESA', salvos: [
        { type: 'homing', count: 4, speed: 190, homing: 2.8, tone: 3, recovery: 3 },
        { type: 'ring', count: 12, speed: 170, tone: 1, recovery: 2.8 },
      ] },
    ] },
    { name: 'OJO QUE CALCULA', boss: 9, reward: 5000, movements: [
      { name: 'PREDICCIÓN CORTA', salvos: [
        { type: 'beam_calibration', lines: 5, shots: 2, indices: [0, 4], charge: 1, active: .34, width: 11, spread: 1, predict: .8, recovery: 2.8 },
        { type: 'aimed', count: 3, spread: .15, speed: 190, tone: 3, recovery: 2.5 },
      ] },
      { name: 'VENTANA FALSA', salvos: [
        { type: 'signal', marks: 4, across: true, warn: 1.15, effect: 'eruption', count: 10, speed: 190, radius: 46, recovery: 3.1 },
        { type: 'homing', count: 3, speed: 185, homing: 2.6, tone: 2, recovery: 3 },
      ] },
      { name: 'LECTURA FINAL', salvos: [
        { type: 'beam_calibration', lines: 7, shots: 3, indices: [0, 3, 6], charge: 1.1, active: .38, width: 10, spread: 1.25, predict: 1.1, recovery: 3 },
        { type: 'beam', width: 40, charge: 1, active: .4, sweep: 170, recovery: 3 },
      ] },
    ] },
    { name: 'MAPA DEL TALADRO', boss: 3, reward: 5200, movements: [
      { name: 'PERFORACIÓN EN LÍNEA', salvos: [
        { type: 'slag', count: 6, fixed: true, recovery: 3 },
        { type: 'fan', count: 13, gap: 3, shift: 3, speed: 210, tone: 1, recovery: 2.8 },
      ] },
      { name: 'CÁMARA DE PRESIÓN', salvos: [
        { type: 'beam', width: 48, charge: 1, active: .42, sweep: 165, recovery: 3 },
        { type: 'ring', count: 12, speed: 165, tone: 2, recovery: 2.8 },
      ] },
      { name: 'BROCA Y PLACA', salvos: [
        { type: 'plate_wall', duration: 2.8, lanes: [1, 2], recovery: 3.2 },
        { type: 'beam_calibration', lines: 5, shots: 2, indices: [1, 3], charge: 1.05, active: .38, width: 12, spread: 1.1, recovery: 3 },
      ] },
    ] },
    { name: 'CIERRE DEL LEVIATÁN', boss: 10, reward: 8000, movements: [
      { name: 'BRAZO DE PRUEBA', salvos: [
        { type: 'tentacle_close', recovery: 3 },
        { type: 'ring', count: 13, speed: 165, tone: 3, recovery: 3 },
      ] },
      { name: 'CÁMARA ESTRECHA', salvos: [
        { type: 'beam', width: 46, charge: 1.05, active: .42, sweep: -180, recovery: 3.2 },
        { type: 'homing', count: 4, speed: 185, homing: 2.7, tone: 2, recovery: 3.2 },
      ] },
      { name: 'ÚLTIMA SEÑAL', salvos: [
        { type: 'tentacle_close', recovery: 3 },
        { type: 'beam_calibration', lines: 6, shots: 2, indices: [0, 5], charge: 1.1, active: .38, width: 11, spread: 1.2, predict: .9, recovery: 3.2 },
        { type: 'fan', count: 14, gap: 3, shift: 4, speed: 220, tone: 3, recovery: 3.2 },
      ] },
    ] },
  ];

  /* ---------- enemigos ---------- */
  NK.ENEMY_TYPES = {
    grunt: {
      key: 'grunt', name: 'ZÁNGANO', color: '#78869a',
      hp: 10, score: 100, threat: 1, scrap: 0.18, drop: 0.10,
      radius: 15, vy: [82, 120], unlockNode: 0,
    },
    shooter: {
      key: 'shooter', name: 'PÓLIPO', color: '#c66c68',
      hp: 20, score: 250, threat: 2, scrap: 0.24, drop: 0.22,
      radius: 17, vy: [85, 115], unlockNode: 0,
    },
    weaver: {
      key: 'weaver', name: 'TEJEDOR', color: '#c8bda9',
      hp: 10, score: 150, threat: 2, scrap: 0.20, drop: 0.12,
      radius: 13, vy: [110, 150], unlockNode: 1, powerAffinity: 'weaver',
    },
    kamikaze: {
      key: 'kamikaze', name: 'LINFOCITO', color: '#c66c68',
      hp: 10, score: 200, threat: 2, scrap: 0.22, drop: 0.12,
      radius: 14, vy: [70, 100], unlockNode: 2,
    },
    tank: {
      key: 'tank', name: 'BLINDADO', color: '#68616e',
      hp: 50, score: 400, threat: 4, scrap: 0.35, drop: 0.48,
      radius: 22, vy: [40, 62], unlockNode: 3,
    },
    cyst: {
      key: 'cyst', name: 'QUISTE', color: '#a84e58',
      hp: 30, score: 360, threat: 3, scrap: 0.30, drop: 0.34,
      radius: 19, vy: [46, 68], unlockNode: 4,
    },
    needle: {
      key: 'needle', name: 'AGUJA', color: '#78d8c2',
      hp: 20, score: 320, threat: 3, scrap: 0.28, drop: 0.26,
      radius: 16, vy: [90, 125], unlockNode: 6,
    },
    mantle: { key: 'mantle', name: 'MANTO NACARADO', color: '#83b9a5', hp: 40, score: 440, threat: 3, scrap: 0.32, drop: 0.48, radius: 20, vy: [42, 60], unlockNode: 3, powerAffinity: 'mantle' },
    mimic: { key: 'mimic', name: 'MÍMICA', color: '#b8a58a', hp: 20, score: 380, threat: 3, scrap: 0.28, drop: 0.42, radius: 16, vy: [58, 78], unlockNode: 4, powerAffinity: 'mimic' },
    valve: { key: 'valve', name: 'VÁLVULA BRANQUIAL', color: '#78c8bb', hp: 30, score: 420, threat: 3, scrap: 0.3, drop: 0.46, radius: 18, vy: [48, 66], unlockNode: 5, powerAffinity: 'valve' },
    lens: { key: 'lens', name: 'LENTE VIGÍA', color: '#d1b878', hp: 20, score: 460, threat: 4, scrap: 0.3, drop: 0.42, radius: 15, vy: [38, 56], unlockNode: 7, powerAffinity: 'lens' },
    ootheca: { key: 'ootheca', name: 'OOTECA', color: '#a9b887', hp: 40, score: 500, threat: 4, scrap: 0.36, drop: 0.48, radius: 21, vy: [36, 52], unlockNode: 3, powerAffinity: 'ootheca' },
    recycler: { key: 'recycler', name: 'RECICLADOR', color: '#c49b72', hp: 50, score: 560, threat: 4, scrap: 0.5, drop: 0.5, radius: 22, vy: [34, 48], unlockNode: 9, powerAffinity: 'recycler' },
    // ECO-PARASITO: no dispara. Roba un injierto activo al tocar la nave y lo
    // devuelve como capsula dorada al morir. Solo aparece en Nodos avanzados
    // y en el prologo de LA SEMILLA.
    parasite: { key: 'parasite', name: 'PARÁSITO DE ECO', color: '#d19a62', hp: 26, score: 420, threat: 3, scrap: 0.3, drop: 0, radius: 17, vy: [70, 96], unlockNode: 7, powerAffinity: 'echo' },
  };

  /* ---------- bloques cortos de oleadas coreografiadas (tension -> pico -> respiro) ---------- */
  NK.WAVE_BEATS = [
    {
      key: 'pincer',
      minNode: 0,
      breather: 1.55,
      units: [
        { type: 'weaver', xRatio: 0.24, yOffset: -24 },
        { type: 'shooter', xRatio: 0.56, yOffset: -52 },
        { type: 'weaver', xRatio: 0.76, yOffset: -28 },
      ],
    },
    {
      key: 'vanguard',
      minNode: 1,
      breather: 1.65,
      units: [
        { type: 'tank', xRatio: 0.44, yOffset: -22 },
        { type: 'grunt', xRatio: 0.28, yOffset: -48 },
        { type: 'grunt', xRatio: 0.66, yOffset: -44 },
      ],
    },
    {
      key: 'crossfire',
      minNode: 3,
      breather: 1.70,
      units: [
        { type: 'shooter', xRatio: 0.26, yOffset: -26 },
        { type: 'shooter', xRatio: 0.74, yOffset: -42 },
        { type: 'kamikaze', xRatio: 0.48, yOffset: -66 },
      ],
    },
    {
      key: 'swarm_arc',
      minNode: 0,
      breather: 1.50,
      units: [
        { type: 'grunt', xRatio: 0.31, yOffset: -20 },
        { type: 'grunt', xRatio: 0.54, yOffset: -36 },
        { type: 'weaver', xRatio: 0.71, yOffset: -24 },
      ],
    },
  ];

  /* ---------- guardianes menores de camara ---------- */
  NK.MINIBOSSES = [
    { key: 'alveolo', name: 'ALVÉOLO', title: 'La cuna que no cierra', targetBoss: 2, sprite: 'ootheca', color: '#a9b887', hp: 560, sequence: [
      { pattern: 'hatch', variant: 'wide', tell: .96, recovery: 1.34 },
      { pattern: 'hatch', variant: 'shift', tell: .88, recovery: 1.18 },
      { pattern: 'hatch', variant: 'tight', tell: 1.02, recovery: 1.42 },
    ], radius: 25, pattern: 'hatch', lore: 'Una cámara de incubación separada de COLMENA. ALVÉOLO no fabrica un ejército: protege una sola cría y la cubre con una corona de disparos. La abertura de la corona siempre deja un paso.', memory: 'No destruye por odio. Solo mantiene cerrada la última cuna.', tell: 'Las celdas exteriores se encienden antes de que la corona se abra.' },
    { key: 'reverso', name: 'REVERSO', title: 'La curva que recuerda', targetBoss: 4, sprite: 'mimic', color: '#b8a58a', hp: 640, sequence: [
      { pattern: 'spiral', variant: 'clockwise', tell: .98, recovery: 1.42 },
      { pattern: 'spiral', variant: 'reverse', tell: .9, recovery: 1.22 },
      { pattern: 'spiral', variant: 'reverse-fast', tell: .86, recovery: 1.45 },
    ], radius: 26, pattern: 'spiral', lore: 'Una membrana de navegación que conserva la curvatura de la cámara. REVERSO traza dos arcos que parecen cerrarse, pero dejan un corredor entre sus vueltas; es el primer mapa vivo de ESPIRAL.', memory: 'La ruta más corta no siempre es la línea recta.', tell: 'Dos anillos desfasados anuncian por dónde girará el patrón.' },
    { key: 'sincro', name: 'SINCRO', title: 'El pulso doble', targetBoss: 6, sprite: 'valve', color: '#78c8bb', hp: 800, sequence: [
      { pattern: 'duet', variant: 'short', tell: .94, recovery: 1.38 },
      { pattern: 'duet', variant: 'cross', tell: .86, recovery: 1.2 },
      { pattern: 'duet', variant: 'short', tell: 1.0, recovery: 1.48 },
    ], radius: 27, pattern: 'duet', lore: 'SINCRO es una válvula partida en dos lóbulos que descargan alternados. Su ritmo anticipa la respuesta de GÉMINIS: seguir el primer pulso deja al piloto frente al segundo.', memory: 'Dos impulsos. Una sola respiración para cruzarlos.', tell: 'El primer pulso abre el hueco; el segundo lo desplaza. Quedarte en el primero te deja en el segundo.' },
    { key: 'bastion', name: 'BASTIÓN', title: 'La compuerta móvil', targetBoss: 8, sprite: 'tank', color: '#d19a62', hp: 800, sequence: [
      { pattern: 'gate', variant: 'left', tell: 1.08, recovery: 1.4 },
      { pattern: 'gate', variant: 'right', tell: .96, recovery: 1.24 },
      { pattern: 'gate', variant: 'center', tell: 1.12, recovery: 1.5 },
    ], radius: 30, pattern: 'gate', lore: 'Una placa blindada que KRAKEN desplaza por la cámara para contener intrusos. BASTIÓN abre una rendija segura en cada descarga; CANCERBERO heredó de él el hábito de cerrar rutas antes de perseguir.', memory: 'Una defensa también puede enseñar dónde no quedarse.', tell: 'La marca horizontal señala la descarga; el hueco cambia de lado en cada ciclo.' },
    { key: 'presagio', name: 'PRESAGIO', title: 'La pupila anterior', targetBoss: 10, sprite: 'lens', color: '#d1b878', hp: 920, sequence: [
      { pattern: 'predict', variant: 'near', lead: .48, tell: 1.02, recovery: 1.48 },
      { pattern: 'predict', variant: 'far', lead: .78, tell: .94, recovery: 1.3 },
      { pattern: 'predict', variant: 'near', lead: .92, tell: .88, recovery: 1.56 },
    ], radius: 29, pattern: 'predict', lore: 'PRESAGIO es una lente anterior al ORÁCULO. No alcanza a corregir sus lecturas: fija un punto y dispara una salva corta hacia ese recuerdo. El LEVIATÁN conserva el mismo método a escala de cámara.', memory: 'La predicción solo alcanza el lugar donde estuviste.', tell: 'La pupila queda clavada en el punto marcado; cambiar de carril rompe la lectura.' },
    { key: 'vestigial', name: 'CÁMARA VESTIGIAL', title: 'El archivo que respira', targetBoss: 5, sprite: 'vestigial', color: '#78d8c2', hp: 1560, sequence: [
      { pattern: 'vestigial', variant: 'spiral', tell: 1.05, recovery: 1.42 },
      { pattern: 'vestigial', variant: 'lens', tell: .98, recovery: 1.28 },
      { pattern: 'vestigial', variant: 'spiral', tell: .9, recovery: 1.18 },
      { pattern: 'vestigial', variant: 'lens', tell: .86, recovery: 1.5 },
    ], radius: 26, pattern: 'vestigial', lore: 'Antes de sellar los Nodos, KRAKEN construyó cámaras de archivo para conservar los patrones de defensa de los órganos que iba a perder. Esta es la última que quedó: una bolsa de memoria que ya no defiende un órgano, solo lo recuerda. Confunde al piloto con un patrón que ya murió, porque ECO lo reimprime. No ataca para matar: ataca para archivar. Dentro guarda dos memorias: una espiral de ESPIRAL y una lente de VIGÍA. Solo abre una ventana a la vez; la que se enciende primero anuncia el patrón.', memory: 'ARCHIVO INCOMPLETO. LA SEÑAL NO HA MUERTO.', tell: 'La ventana que se enciende primero anuncia el patrón; la otra permanece cerrada.' },
    // CRISOL y ANTÍFONA dibujan su atlas 4x4 canon (guardian-crisol /
    // guardian-antifona). `sprite` es solo respaldo de emergencia si el atlas
    // no carga: por eso conserva siluetas ya existentes (mantle / mimic).
    { key: 'crisol', name: 'CRISOL', title: 'El molde que se cierra', targetBoss: 7, sprite: 'mantle', color: '#d19a62', hp: 820,
      sequence: [
        { pattern: 'pulse', variant: 'wide', tell: 1.00, recovery: 1.40 },
        { pattern: 'pulse', variant: 'tight', tell: 0.90, recovery: 1.22 },
        { pattern: 'pulse', variant: 'wide', tell: 0.95, recovery: 1.30 },
      ], radius: 28, pattern: 'pulse', lore: 'CRISOL fundía los cascos de naves caídas para templar las placas de FORJA. Ahora funde sin que nadie se lo pida: cierra moldes al azar, con una sola rendija por donde el metal aún no ha cuajado.', memory: 'El molde recuerda la forma de lo que ya no vuelve.', tell: 'El frente del molde se cierra sobre ti; el hueco es la única plancha que no ha cuajado.' },
    { key: 'antifona', name: 'ANTÍFONA', title: 'La respuesta que llega antes', targetBoss: 9, sprite: 'mimic', color: '#78869a', hp: 880, sequence: [
      { pattern: 'net', variant: 'close', tell: .90, recovery: 1.30 },
      { pattern: 'net', variant: 'open', tell: .84, recovery: 1.18 },
      { pattern: 'net', variant: 'close', tell: .88, recovery: 1.40 },
    ], radius: 28, pattern: 'net', lore: 'ANTÍFONA responde antes de que le preguntes. Descarga un pulso para que te muevas y otro para donde acabas de ir: es el ensayo del ORÁCULO, que no apunta a donde estás sino a donde estarás.', memory: 'Quien sigue el primer pulso ya está en el segundo.', tell: 'La red gira alrededor de su eje; el hueco se cierra y se abre antes de que respondas.' },
  ];

  NK.ECHO_RECORDS = [
    { key: 'drift', name: 'Deriva de la primera señal', title: 'Una ruta sin piloto', lore: 'ECO reimprime una secuencia de maniobras de una incursión anterior. La nave no vuelve: solo queda el movimiento, desfasado de la cámara presente.', memory: 'La señal dejó de moverse antes de llegar a esta pared.', node: 3, pose: 'deriva' },
    { key: 'volley', name: 'Salva que llegó tarde', title: 'El disparo posterior', lore: 'Los destellos son una salva que el registro de ECO guardó con retraso. No hiere ni atrae defensas: permite ver el último ritmo de fuego que cruzó la cámara.', memory: 'El arma siguió disparando unos instantes después del silencio.', node: 6, pose: 'salva' },
    { key: 'last-signal', name: 'Última señal', title: 'El borde de la memoria', lore: 'En la última reimpresión, la trayectoria se fragmenta antes de desaparecer. El LEVIATÁN reconoce esos vacíos como recuerdos propios de KRAKEN.', memory: 'No es una copia. Es lo que el organismo logró conservar.', node: 9, pose: 'disolucion' },
  ];

  /* ---------- jefes ---------- */
  /* phases: 1, 2 o 3. attacks[phaseIndex] = patrones de esa fase. */
  NK.BOSSES = [
    {
      id: 1, name: 'VIGÍA', sigil: 'I', shape: 'eye', size: 0.95,
      title: 'El ojo que abre el sector',
      lore: 'Primera lente de la cámara. Lee cada señal y decide si se contiene o se borra.',
      memory: 'Señal nueva. Contorno conocido. Coincidencia incompleta.',
      intro: 'VIGÍA ha fijado la lente en ti.',
      hp: 1650, phases: 2, module: 'aim',
      palette: { hull: '#e8e2d2', hull2: '#a84e58', hull3: '#382a3a', dark: '#111728', wing: '#302733', accent: '#d19a62', core: '#d19a62', core2: '#a84e58' },
      move: { pattern: 'sweep', reach: 0.52, speed: 0.42, vertical: 8, depth: 'fondo' },
      attacks: [
        [
          { type: 'aimed', delay: 1.0, interval: 2.1, count: 3, spread: 0.14, speed: 215, tone: 1, followUp: { delay: 0.32, count: 2, spread: 0.12, speed: 225, tone: 1 } },
          { type: 'beam_calibration', delay: 2.2, interval: 5.5, lines: 4, shots: 2, width: 14, charge: 0.90, active: 0.38, spread: 0.90 },
          { type: 'fan', delay: 3.0, interval: 4.0, count: 11, gap: 2, shift: 3, speed: 195, tone: 1 },
          { type: 'blink', delay: 4.5, interval: 7.5, charge: 0.65, count: 7, spread: 0.24, speed: 225, tone: 1 },
        ],
        [
          { type: 'predict', delay: 1.0, interval: 2.8, count: 3, spread: 0.13, speed: 235, lead: 0.45, tone: 2, lectura: 0.45 },
          { type: 'beam_calibration', delay: 1.8, interval: 5.0, lines: 4, shots: 2, width: 14, charge: 0.85, active: 0.38, spread: 1.05, rotate: 0.32, predict: 0.85 },
          { type: 'beam', delay: 2.2, interval: 6.5, charge: 0.9, active: 0.5, width: 44, widthEnd: 18, atPlayer: true, sweep: 150, scarDuration: 1.8 },
          { type: 'fan', delay: 2.4, interval: 3.4, count: 13, gap: 2, shift: 4, speed: 210, tone: 1 },
          { type: 'blink', delay: 3.8, interval: 6.5, charge: 0.45, count: 9, spread: 0.21, speed: 235, tone: 2, pulses: 2, pulseGap: 0.30 },
        ],
      ],
    },
    {
      id: 2, name: 'COLMENA', sigil: 'II', shape: 'hive', size: 1.08,
      title: 'La fortaleza hexagonal',
      lore: 'Fortaleza hexagonal de acero frío. Reparte la presión entre sus celdas y sella cada brecha.',
      memory: 'Una celda permanece reservada. No consta para quién.',
      intro: 'Las celdas de COLMENA empiezan a cerrarse.',
      hp: 2200, phases: 2, module: 'drone',
      palette: { hull: '#e8e2d2', hull2: '#8b9aa8', hull3: '#37424e', dark: '#0d1322', wing: '#303b47', accent: '#78d8c2', core: '#e8e2d2', core2: '#a84e58' },
      move: { pattern: 'hive_windows', anchors: [0.50, 0.35, 0.50, 0.65], marchSpeed: 155, marchSpeed2: 185, hold: 2.6, hold2: 2.0, vertical: 8, depth: 'avance', depthAmount: 0.12, depthAmount2: 0.14, depthSpeed: 0.22 },
      attacks: [
        [
          { type: 'ring', channel: 'secondary', delay: 1.4, interval: 2.6, count: 12, speed: 155, tone: 1, gapCount: 3, gapWidth: 0.46, alternateOffset: true, telegraph: 'ring' },
          { type: 'aimed', delay: 1.2, interval: 2.2, count: 3, spread: 0.14, speed: 225, tone: 1, followUp: { delay: 0.30, count: 2, spread: 0.12, speed: 235, tone: 1 } },
          { type: 'cysts', delay: 2.8, interval: 7.5, count: 4, radius: 58, hatch: 1.8, burstCount: 5, burstSpeed: 140, maxAlive: 4 },
          { type: 'signal', delay: 4.5, interval: 8.0, marks: 3, warn: 1.15, effect: 'eruption', count: 10, speed: 175, radius: 52, banner: 'COLMENA - UNA CELDA VA A ECLOSIONAR' },
          { type: 'minions', delay: 1.8, interval: 6.5, count: 2, kinds: ['grunt', 'weaver'], maxAlive: 3 },
        ],
        [
          { type: 'ring', channel: 'secondary', delay: 1.0, interval: 3.2, doublePulse: true, pulseGap: 0.35, count: 12, speed: 150, speed2: 185, tone: 2, gapCount: 3, gapWidth: 0.38, alternateOffset: true, telegraph: 'ring' },
          { type: 'aimed', delay: 1.1, interval: 2.2, count: 3, spread: 0.13, speed: 235, tone: 1, followUp: { delay: 0.28, count: 4, spread: 0.11, speed: 245, tone: 2 } },
          { type: 'fan', delay: 2.0, interval: 3.4, count: 13, gap: 2, shift: 3, speed: 215, tone: 1 },
          { type: 'cysts', delay: 2.2, interval: 7.0, count: 5, radius: 60, hatch: 1.8, burstCount: 5, burstSpeed: 150, maxAlive: 5 },
          { type: 'signal', delay: 3.8, interval: 7.5, marks: 4, warn: 1.10, effect: 'eruption', count: 12, speed: 185, radius: 48, banner: 'COLMENA - UNA CELDA VA A ECLOSIONAR' },
          { type: 'minions', delay: 1.5, interval: 6.0, count: 2, kinds: ['kamikaze', 'weaver'], flank: true, maxAlive: 4 },
          { type: 'capsule', delay: 3.2, interval: 8.0, count: 2, spread: 0.40, speed: 90, splitAt: 1.1, splitCount: 6, splitArc: 1.3, splitSpeed: 150, lead: 0.35, tone: 2 },
          { type: 'roots', delay: 6.0, interval: 11.0, tell: 1.1, duration: 2.2 },
        ],
      ],
    },
    {
      id: 3, name: 'TALADRO', sigil: 'III', shape: 'drill', size: 1.0,
      title: 'La perforadora del anillo',
      lore: 'Abre y cierra los conductos de la cámara. Sus haces marcan el punto antes de cortarlo.',
      memory: 'Ruta de entrada repetida. Sellar otra vez.',
      intro: 'TALADRO carga el haz de perforación.',
      hp: 2900, phases: 2, module: 'laser',
      scarLife: 2.4,
      palette: { hull: '#e8e2d2', hull2: '#c66c68', hull3: '#3c3040', dark: '#111728', wing: '#302733', accent: '#d19a62', core: '#d19a62', core2: '#a84e58' },
      move: { pattern: 'lane', reach: 1, hold: 2.6, run: 430, vertical: 5, depth: 'fondo', anchorLeft: 0.28, anchorRight: 0.72 },
      attacks: [
        [
          { type: 'beam', delay: 2.0, interval: 4.0, charge: 0.9, active: 0.55, width: 46, atPlayer: false, sweep: 210, scarDuration: 2.4 },
          { type: 'aimed', delay: 1.2, interval: 1.8, count: 3, spread: 0.12, speed: 258, tone: 2 },
          { type: 'slag', delay: 3.5, interval: 10.0, count: 6, hp: 3, timer: 6.0, shards: 4, shardSpeed: 170, expireShards: 4, expireSpeed: 140, shardLife: 2.6 },
        ],
        [
          { type: 'beam', delay: 1.4, interval: 3.2, charge: 0.85, active: 0.6, width: 58, atPlayer: false, sweep: -240, scarDuration: 2.4 },
          { type: 'ring', delay: 2.0, interval: 3.6, count: 10, speed: 218, tone: 2 },
          { type: 'slag', delay: 3.0, interval: 9.0, count: 8, hp: 4, timer: 5.0, shards: 6, shardSpeed: 190, expireShards: 4, expireSpeed: 150, shardLife: 2.6 },
          { type: 'edge', delay: 2.4, interval: 9.0, alternate: true, tell: 0.6, duration: 1.4, shards: 4 },
        ],
      ],
    },
    {
      id: 4, name: 'ESPIRAL', sigil: 'IV', shape: 'spiral', size: 1.0,
      title: 'La geometría que no termina',
      lore: 'Regula el giro de la cámara. Sus curvas parecen abiertas hasta que se cierran.',
      memory: 'Esta vuelta ya se midió. La forma coincide; quien la traza, no.',
      intro: 'ESPIRAL empieza a cerrar la curva.',
      hp: 3500, phases: 2, module: 'chain',
      palette: { hull: '#e8e2d2', hull2: '#78869a', hull3: '#303044', dark: '#111728', wing: '#302733', accent: '#78d8c2', core: '#e8e2d2', core2: '#78d8c2' },
      // ESPIRAL no orbita: el unico movimiento dominante son las dos corrientes.
      // El organo se queda cerca del centro para que el canal sea legible.
      move: { pattern: 'drift', reach: 0, speed: 0.35, vertical: 1, depth: 'fondo' },
      attacks: [
        [
          { type: 'spiral', delay: 1.4, interval: 0.24, speed: 220, tone: 2 },
          { type: 'ring', delay: 3.0, interval: 4.6, count: 14, speed: 205, tone: 1 },
          { type: 'seam_sweep', delay: 6.0, interval: 9.0, duration: 2.4 },
          { type: 'curva_cerrada', delay: 7.5, interval: 12.0, duration: 1.6 },
        ],
        [
          { type: 'spiral', delay: 1.0, interval: 0.18, speed: 230, tone: 2 },
          { type: 'reverse_spiral', delay: 3.5, interval: 8.0, duration: 3.5 },
          { type: 'curva_cerrada', delay: 7.0, interval: 10.0, duration: 1.8 },
          { type: 'split_ring', delay: 4.8, interval: 4.8, count: 26, speed: 195, tone: 1 },
          { type: 'ring', delay: 2.2, interval: 4.0, count: 18, speed: 215, tone: 2 },
          { type: 'seam_sweep', delay: 9.5, interval: 10.0, duration: 2.8 },
        ],
      ],
    },
    {
      id: 5, name: 'CARROÑERO', sigil: 'V', shape: 'scavenger', size: 1.0,
      title: 'El que recoge lo que dejas',
      lore: 'Recupera lo que cae. Su campo de succión devuelve la materia a la cámara.',
      memory: 'Restos de muchas copias. Una sola aleación.',
      intro: 'CARROÑERO ha activado la succión.',
      hp: 2580, phases: 2, module: 'magnet',
      palette: { hull: '#e8e2d2', hull2: '#7a634b', hull3: '#302733', dark: '#111728', wing: '#302733', accent: '#d19a62', core: '#d4e68a', core2: '#78d8c2' },
      move: { pattern: 'hunt', reach: 1, speed: 0.65, vertical: 8, depth: 'avance', depthAmount: 0.2, depthSpeed: 0.34 },
      attacks: [
        [
          { type: 'drain', delay: 1.6, interval: 4.2, radius: 500 },
          { type: 'fan', delay: 2.4, interval: 4.8, count: 13, gap: 2, shift: 3, speed: 240, tone: 1 },
          { type: 'ring', delay: 2.2, interval: 2.3, count: 14, speed: 200, tone: 1 },
          { type: 'scent_mark', delay: 4.0, interval: 8.0 },
        ],
        [
          { type: 'homing', delay: 1.4, interval: 3.4, count: 6, speed: 210, homing: 3.2, tone: 3, echoSalvo: 1.1 },
          { type: 'fan', delay: 3.0, interval: 5.2, count: 13, gap: 2, shift: 3, speed: 250, tone: 1 },
          { type: 'missiles', delay: 2.6, interval: 4.6, count: 3, speed: 240, spread: 0.24 },
          { type: 'aimed', delay: 1.0, interval: 1.5, count: 4, spread: 0.12, speed: 252, tone: 1 },
          { type: 'scent_mark', delay: 3.5, interval: 7.5 },
        ],
      ],
    },
    {
      id: 6, name: 'GÉMINIS', sigil: 'VI', shape: 'twin', size: 1.0, twin: true,
      title: 'Dos núcleos, una sola voluntad',
      lore: 'Dos núcleos, una voluntad. Uno lee dónde estuviste y el otro dónde estarás.',
      memory: 'Dos lecturas, un mismo origen. El origen no figura.',
      intro: 'GÉMINIS sincroniza sus núcleos.',
      hp: 3000, phases: 2, module: 'mirror',
      palette: { hull: '#e8e2d2', hull2: '#a84e58', hull3: '#705a4d', dark: '#111728', wing: '#352c38', accent: '#e8e2d2', core: '#ffffff', core2: '#a84e58' },
      move: { pattern: 'split', reach: 1, speed: 0.55, vertical: 12, depth: 'medio' },
      attacks: [
        [
          { type: 'aimed', delay: 1.0, interval: 1.5, count: 2, spread: 0.10, speed: 258, tone: 1, crossfire: true },
          { type: 'ring', delay: 2.4, interval: 3.3, count: 10, speed: 200, tone: 2 },
          { type: 'beam_calibration', delay: 3.5, interval: 8.0, lines: 5, shots: 2, width: 13, charge: 0.90, active: 0.40, spread: 0.95 },
        ],
        [
          { type: 'aimed', delay: 0.9, interval: 1.2, count: 2, spread: 0.08, speed: 270, tone: 1, crossfire: true },
          { type: 'spiral', delay: 1.8, interval: 0.26, rate: 0.52, speed: 200, arms: 2, step: 0.34, tone: 2 },
          { type: 'beam_calibration', delay: 3.0, interval: 7.0, lines: 5, shots: 2, width: 12, charge: 0.85, active: 0.40, spread: 1.05, rotate: 0.5 },
        ],
      ],
    },
    {
      id: 7, name: 'FORJA', sigil: 'VII', shape: 'forge', size: 1.1,
      title: 'El yunque de los anillos',
      lore: 'Funde los restos y les da forma de placa. Marca el carril libre antes de cerrar los demás.',
      memory: 'Cada molde sale incompleto del mismo lado.',
      intro: 'FORJA templa sus placas.',
      hp: 3450, phases: 2, module: 'overdrive', armor: 0.12,
      palette: { hull: '#e8e2d2', hull2: '#d19a62', hull3: '#3c3040', dark: '#111728', wing: '#302733', accent: '#d19a62', core: '#e8e2d2', core2: '#a84e58' },
      move: { pattern: 'anchor', reach: 1, marchSpeed: 185, hold: 2.6, vertical: 6, depth: 'fondo' },
      attacks: [
        [
          { type: 'ring', delay: 1.8, interval: 2.8, count: 14, speed: 205, tone: 1 },
          { type: 'aimed', delay: 1.2, interval: 1.8, count: 3, spread: 0.12, speed: 258, tone: 1 },
          { type: 'fan', delay: 2.6, interval: 5.0, count: 11, gap: 2, shift: 2, speed: 195, tone: 1 },
          { type: 'beam_calibration', delay: 3.4, interval: 8.5, lines: 5, shots: 2, width: 14, charge: 0.90, active: 0.40, spread: 0.95, rotate: 0.28 },
          { type: 'plate_wall', delay: 4.0, interval: 11.0 },
          { type: 'signal', delay: 5.2, interval: 11.0, marks: 4, warn: 1.25, effect: 'wall', radius: 58, banner: 'FORJA - UN HAZ VA A CERRARSE' },
        ],
        [
          { type: 'beam', delay: 1.4, interval: 3.4, charge: 0.9, active: 0.46, width: 64, atPlayer: true },
          { type: 'missiles', delay: 2.0, interval: 5.5, count: 4, speed: 230, spread: 0.30 },
          { type: 'minions', delay: 2.2, interval: 4.6, count: 2, kinds: ['tank', 'shooter'] },
          { type: 'plate_wall', delay: 3.5, interval: 10.0 },
          { type: 'signal', delay: 4.6, interval: 10.0, marks: 5, warn: 1.25, effect: 'wall', radius: 54, banner: 'FORJA - UN HAZ VA A CERRARSE' },
        ],
      ],
    },
    {
      id: 8, name: 'CANCERBERO', sigil: 'VIII', shape: 'hound', size: 1.0,
      title: 'El perro que caza señales',
      lore: 'Tres torretas de basalto vigilan el umbral. No dispara para borrar, sino para que nada pase sin contarse.',
      memory: 'Cuenta anterior: una señal sin nombre. Resultado: cero.',
      intro: 'CANCERBERO ha abierto la cuenta.',
      hp: 3800, phases: 2, module: 'homing',
      palette: { hull: '#e8e2d2', hull2: '#c66c68', hull3: '#382a3a', dark: '#111728', wing: '#302733', accent: '#d19a62', core: '#d19a62', core2: '#a84e58' },
      move: { pattern: 'intercept', reach: 1, speed: 0.85, vertical: 12, depth: 'avance', depthAmount: 0.24, depthSpeed: 0.4 },
      attacks: [
        [
          { type: 'homing', delay: 1.4, interval: 3.8, count: 4, speed: 190, homing: 3.2, tone: 3 },
          { type: 'missiles', delay: 2.8, interval: 6.5, count: 3, speed: 240, spread: 0.24 },
          { type: 'aimed', delay: 1.2, interval: 2.2, count: 3, spread: 0.14, speed: 258, tone: 1 },
          { type: 'scent_mark', delay: 4.0, interval: 10.0, banner: 'CANCERBERO - OLOR DE MOTOR' },
          { type: 'signal', delay: 5.4, interval: 10.5, marks: 4, warn: 1.1, effect: 'missiles', radius: 46, banner: 'CANCERBERO - UN RASTRO TIENE OLOR' },
        ],
        [
          { type: 'minions', delay: 1.8, interval: 4.0, count: 2, kinds: ['kamikaze', 'mimic', 'lens'] },
          { type: 'missiles', delay: 2.6, interval: 6.0, count: 3, speed: 250, spread: 0.24 },
          { type: 'homing', delay: 2.2, interval: 3.4, count: 4, speed: 200, homing: 3.4, tone: 3, stagger: 0.4, staggerWaves: 2 },
          { type: 'scent_mark', delay: 3.5, interval: 9.0, banner: 'CANCERBERO - OLOR DE MOTOR' },
          { type: 'signal', delay: 4.8, interval: 9.5, marks: 5, warn: 1.1, effect: 'missiles', radius: 44, banner: 'CANCERBERO - UN RASTRO TIENE OLOR' },
          { type: 'edge', delay: 3.4, interval: 9.5, alternate: true, tell: 0.6, duration: 1.4 },
        ],
      ],
    },
    {
      id: 9, name: 'ORÁCULO', sigil: 'IX', shape: 'oracle', size: 1.0,
      title: 'El que ya sabe dónde estarás',
      lore: 'Calcula la posición siguiente a partir de las anteriores. Cambiar de costumbre rompe su lectura.',
      memory: 'Trayectorias completas. Primer renglón ausente.',
      intro: 'ORÁCULO ya trazó tu siguiente paso.',
      hp: 4260, phases: 2, module: 'slow',
      palette: { hull: '#e8e2d2', hull2: '#78869a', hull3: '#303044', dark: '#111728', wing: '#302733', accent: '#78869a', core: '#ffffff', core2: '#78d8c2' },
      move: { pattern: 'predict', reach: 1, speed: 0.5, vertical: 10, depth: 'fondo' },
      attacks: [
        [
          { type: 'predict', delay: 1.2, interval: 1.7, count: 4, spread: 0.10, speed: 268, lead: 0.55, tone: 2, lectura: 0.5 },
          { type: 'ring', delay: 2.4, interval: 3.4, count: 12, speed: 212, tone: 2 },
          { type: 'beam_calibration', delay: 3.5, interval: 8.0, lines: 5, shots: 2, width: 12, charge: 0.85, active: 0.40, spread: 1.05, rotate: 0.4, predict: 1.2 },
        ],
        [
          { type: 'spiral', delay: 1.4, interval: 0.22, rate: 0.46, speed: 205, arms: 2, step: 0.36, tone: 2 },
          { type: 'predict', delay: 1.0, interval: 1.4, count: 6, spread: 0.08, speed: 277, lead: 0.75, tone: 1, lectura: 0.5 },
          { type: 'minions', delay: 3.8, interval: 7.2, count: 2, kinds: ['lens', 'mimic', 'ootheca'] },
          { type: 'beam_calibration', delay: 3.0, interval: 7.0, lines: 6, shots: 2, width: 11, charge: 0.80, active: 0.38, spread: 1.20, rotate: 0.55, predict: 1.2 },
          { type: 'capsule', delay: 4.0, interval: 9.0, count: 2, spread: 0.50, speed: 95, splitAt: 1.0, splitCount: 8, splitArc: 1.8, splitSpeed: 160, predictAim: true, lead: 0.6, tone: 2 },
        ],
      ],
    },
    {
      id: 10, name: 'KRAKEN - LEVIATÁN', sigil: 'X', shape: 'leviathan', size: 1.2,
      title: 'La forma que guarda la cámara',
      lore: 'Defensa terminal de la quinta cámara. No es el corazón: es lo que impide tocarlo. La voz está detrás.',
      memory: 'Clasificación vigente: infección. Revisión pendiente.',
      intro: 'La defensa terminal emerge.',
      hp: 5660, phases: 3, module: 'singularity',
      palette: { hull: '#524550', hull2: '#a84e58', hull3: '#382a3a', dark: '#111728', wing: '#302733', accent: '#78d8c2', core: '#e8e2d2', core2: '#a84e58' },
      move: { pattern: 'throb', reach: 1, speed: 0.72, vertical: 12, depth: 'avance', depthAmount: 0.26, depthSpeed: 0.22 },
      attacks: [
        [
          { type: 'ring', delay: 1.0, interval: 2.2, count: 16, gapDeg: 40, speed: 205, tone: 1 },
          { type: 'aimed', delay: 1.8, interval: 2.2, count: 4, spread: 0.10, maxSpread: 0.30, speed: 235, tone: 1 },
        ],
        [
          { type: 'spiral', delay: 0.9, interval: 0.18, rate: 0.44, speed: 210, arms: 2, invertWarn: 0.6, tone: 2 },
          { type: 'homing', delay: 2.4, interval: 4.2, count: 4, speed: 185, homing: 3.0, tone: 3 },
        ],
        [
          { type: 'ring', delay: 1.4, interval: 4.5, count: 18, gapCount: 3, gapWidth: 0.65, speed: 205, tone: 2 },
          { type: 'slag', delay: 3.8, interval: 8.5, count: 7 },
          { type: 'tentacle_close', delay: 6.2, interval: 10.5, warn: 0.8 },
        ],
      ],
    },
  ];
  const KRAKEN_INK = {
    hull: '#524550', hull2: '#c66c68', hull3: '#34242d', dark: '#111728',
    wing: '#302733', accent: '#78d8c2', core: '#e8e2d2', core2: '#78d8c2',
  };
  NK.BOSSES.forEach((boss) => { boss.palette = Object.assign({}, KRAKEN_INK, boss.palette || {}); });

  /* ---------- progresion meta ---------- */
  NK.MODULE_COST = {};
  NK.BOSS_SCRAP = {};
  NK.BOSSES.forEach((boss) => {
    NK.MODULE_COST[boss.module] = NK.POWERUPS[boss.module].cost;
    NK.BOSS_SCRAP[boss.id] = 70 + boss.id * 15;
  });
  NK.VICTORY_SCRAP_BONUS = 100;
  NK.SCRAP_PER_KILL_CHANCE = 0.22;

  /* ---------- T3: conversion score -> chatarra (PROVISIONAL) ---------- */
  /* Al terminar la partida, convierte parte del score en chatarra.
     Tasa baja (5%) y tope (200) para no romper economia (~1800-2000 chatarra/run).
     CERO incluido: tiene economia propia (~1300 scrap/run) y cap 200 es ~15% proporcional.
     Interruptor enabled para apagar con un cambio. */
  NK.SCORE_TO_SCRAP = {
    enabled: true,
    rate: 0.05,       // 5% del score
    cap: 200,         // maximo 200 chatarra por conversion
    minScore: 1000,   // solo si score >= 1000
    // excludeCero: false, // CERO incluido: cap 200 es ~15% de su ingreso base (~1300)
  };

  /* ---------- textos de lore / interfaz ---------- */
  NK.LORE = {
    tagline: 'Sector 5 no termina. KRAKEN se reconstruye. Tú eres la amenaza que no puede dejar de volver.',
    intro: 'La nave colonia Navecitas irrumpe en la quinta cámara de terraformación del interior de KRAKEN. La inteligencia interpreta tu flota como una infección. ECO, el núcleo de impresión, reconstruye tu nave cada vez que caes. Desciende por los diez Nodos y atraviesa la defensa terminal de la cámara.',
    codex: 'ARCHIVO ECO // Registros recuperados de los diez Nodos de contención. Cada entrada contiene la firma del órgano, su tecnología y una advertencia.',
    lab: 'TALLER DE ASIMILACIÓN // Los planos recuperados de los Nodos permiten fabricar módulos de combate. La chatarra se obtiene destruyendo enemigos y Nodos.',
    hangar: 'HANGAR // ECO solo puede imprimir una nave a la vez. Los planos de las demás están bloqueados detrás de los Nodos.',
    cero: 'PROTOCOLO CERO // ECO apaga el núcleo de reimpresión para alimentar un único escudo de emergencia. Una vida. Sin rescate.',
    victory: 'Has vencido al Leviatán. La quinta cámara queda en silencio, pero una señal de terraformación continúa bajo el manto. ECO la guarda para otra incursión.',
    defeat: 'ECO ha perdido la señal de tu patrón. La Navecitas conserva tus datos... y KRAKEN conserva los restos.',
    cycles: 'Cada ciclo es una capa más profunda del mismo organismo. KRAKEN aprende de tus patrones de vuelo.',
  };

  /* ---------- narrativa de campana ----------
     Textos de apertura y cierre por Nodo. Viven aqui, separados de la logica
     (js/narrative.js), para poder portarlos a otro motor sin reescribirlos.
     Cada linea es PROPUESTA hasta que el propietario la apruebe. */
  /* Conversaciones largas: el contador persistente de muertes elige variante.
     Primera llegada por debajo del umbral; "tras caidas previas" desde el. */
  NK.NARRATIVE_RULES = { convRepeatMin: 2 };
  NK.NARRATIVE = {
    open: {
      1: 'Reimpresión parcial. ECO registra la entrada; la cámara aún clasifica.',
      2: 'Cada pérdida enemiga queda pendiente de reposición. El mecanismo es familiar.',
      3: 'Conducto de terraformación. La presión del anillo sostiene algo vivo.',
      4: 'Energía repartida entre anillos. El pulso no se detiene.',
      5: 'Restos de la flota aún con calor. Algo los reutiliza.',
      6: 'ECO compara dos lecturas idénticas. Una debería ser incompleta.',
      7: 'El blindaje nuevo trae marcas de flota. ECO guarda el registro.',
      8: 'Cada señal que sale de la cámara es cazada. ECO también emite.',
      9: 'Predicción revisada tras cada pérdida. ECO cuenta las suyas.',
      10: 'Última cámara registrada. Aquí el mapa exterior termina.',
    },
    close: {},
  };

  NK.COLORS = {
    cyan: '#78d8c2',
    magenta: '#c66c68',
    amber: '#d19a62',
    green: '#78869a',
    violet: '#beb5ba',
    ink: '#080d1a',
  };

  /* ---------- records por dificultad ---------- */
  NK.defaultRecord = function () {
    return { bestScore: 0, bestNode: 0, bestCycle: 1 };
  };
})(typeof window !== 'undefined' ? (window.NK = window.NK || {}) : (module.exports = {}));





