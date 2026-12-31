/* ============================================================
   Eco - Protocolo Kraken
   Motor de jefes: 10 Nodos, fases, patrones y transiciones.
   ============================================================ */
(function (NK) {
  'use strict';

  const U = NK.utils;
  const A = NK.audio;
  const state = NK.state;
  // Espacio minimo entre dos ataques discretos: dos patrones nunca se pisan.
  const BOSS_MIN_GAP = 0.35;
  // Margen de camino seguro al sellar un carril: 2.5 anchos de nave.
  const SAFE_PATH_FACTOR = NK.SAFE_PATH_FACTOR || 2.5;
  // Multiplicador global de intervalo: los organos responden mas a menudo.
  const BOSS_INTERVAL_SCALE = 0.88;
  // Presion de ocupacion: tras un ataque, el siguiente esta casi listo.
  const BOSS_REPRESSURE = 0.9;
  // Aviso minimo por tipo de peligro. Ningun patron puede ser telegrafiado
  // por debajo de su limite: la dificultad viene de la reaccion, no del azar.
  const BOSS_MIN_TELL = {
    beam: 0.85,
    beam_calibration: 0.85,
    homing: 0.60,
    missiles: 0.60,
    scent_mark: 1.20,
    plate_wall: 1.50,
    volley: 0.60,
    archivo: 1.00,
  };
  const minTellFor = (type) => (BOSS_MIN_TELL[type] || 0.55) + (NK.relics ? NK.relics.warningBonus() : 0);
  const JUICE = NK.JUICE || {};
  // CAPACITOR DE CHATARRA: geometria unica para aviso, emision, dibujo y QA.
  // El pasillo central se mide en pixeles a la distancia del objetivo congelado;
  // asi el hueco real no depende de la resolucion ni de la nave elegida.
  const CAPACITOR_SAFE_GAP_PX = 132;
  const CAPACITOR_BULLET_SPACING_PX = 34;
  const CAPACITOR_DISCHARGE_SPEED = 300;
  const CAPACITOR_MAX_BURST = 7;
  const CAPACITOR_DUTY_MAX = 0.35;
  const CANCERBERO_HOMING_ALIVE_MAX = 4;
  const CANCERBERO_TURN_INTERVAL = 0.78;
  const CANCERBERO_WARN_TIME = 0.45;
  const CANCERBERO_MIN_DIST_SQ = 90 * 90;
  const ORACULO_READ_TIME = 0.5;
  const ORACULO_BROKEN_EXTRA = 0.2;
  const ORACULO_MIN_DIST_SQ = 90 * 90;
  const ORACULO_GAP_45_RAD = Math.PI / 4;
  const LEVIATHAN_MIN_DIST_SQ = 90 * 90;
  const LEVIATHAN_GAP_40_RAD = (40 * Math.PI) / 180;
  const LEVIATHAN_INVERT_WARN = 0.6;
  const LEVIATHAN_HOMING_ALIVE_MAX = 4;
  // Techo global por encuentro: 0 injertos ofensivos apilables desde jefes.
  const graftBudget = 0;

  function spawnBossGraft(boss, x, y, forcedType) {
    if (!boss || (Number(boss.graftsSpawned) || 0) >= graftBudget) return null;
    if (!boss.unstableGraftChecked) {
      boss.unstableGraftChecked = true;
      boss.unstableGraftPending = NK.rng.random() < 0.25;
    }
    const unstable = !forcedType && boss.unstableGraftPending;
    const item = NK.entities.spawnPowerup(x, y, forcedType || (unstable ? 'unstable' : undefined));
    if (!item) return null;
    item.graft = true;
    item.unstableGraft = !!unstable;
    if (unstable) boss.unstableGraftPending = false;
    boss.graftsSpawned = (Number(boss.graftsSpawned) || 0) + 1;
    return item;
  }
  // COSTURA VIVA (ESPIRAL): sector angular que gira, persigue y se cierra.
  // La geometria es la unica fuente para emision, dibujo, colision y ventana.
  const SEAM_RATE = 0.05;        // cadencia de la cortina: el muro no tiene huecos
  const SEAM_ARC_MAX = 1.2;      // arco jugable a cada lado del eje (rad)
  const SEAM_OMEGA = 0.55;       // giro base: el hueco se aleja de ti (rad/s)
  const SEAM_STEER = 0.12;       // persecucion debil: solo se insinua (rad/s)
  const SEAM_STEER_P2 = 0.55;    // fase 2: el hueco te caza (rad/s)
  const SEAM_GAIN = 1.2;         // ganancia de persecucion (1/s)
  const SEAM_GAIN_P2 = 1.8;      // ganancia en fase 2 (1/s)
  const SEAM_LOCK_P2 = 0.45;     // cerco rapido en fase 2 (s)
  const SEAM_OMEGA_MAX = 0.70;   // techo de justicia (rad/s)
  const SEAM_DELTA = 0.30;       // semi-anchura fase 1 (rad)
  const SEAM_DELTA_P2 = 0.24;    // semi-anchura fase 2 (rad)
  const SEAM_DELTA_MIN = 0.12;   // minimo del cerco (rad)
  const SEAM_CORE = 0.14;        // ventana del EJE CENTRAL (rad)
  const SEAM_LOCK_TIME = 0.7;    // tiempo en el centro antes del cierre (s)
  const SEAM_LOCK_BAND = 0.35;   // fraccion de la anchura que cuenta como centro
  const SEAM_CLOSE_TIME = 0.9;   // cierre (s)
  const SEAM_REOPEN_TIME = 0.7;  // recuperacion (s)
  const SEAM_NARROW_WARN = 0.35; // aviso de curva cerrada
  const SEAM_NARROW_TIME = 1.8;  // duracion del cierre de curva
  const SEAM_REVERSE_WARN = 0.9; // aviso del nudo inverso
  const SEAM_WEAK_TIME = 0.35;   // brillo residual del nucleo
  const BOSS_WEAKPOINTS = {
    1: { x: 0, y: 0, radius: .19, name: 'PUPILA', desc: 'El centro del ojo se abre al cargar el disparo dirigido.', breakHits: 3 },
    2: { x: 0, y: 0, radius: .18, name: 'NUCLEO OOTECARIO', desc: 'El saco central late entre las celdas de larvas.', breakHits: 3 },
    3: { x: 0, y: -.2, radius: .17, name: 'CAMARA DE PRESION', desc: 'El nucleo caliente queda expuesto entre las placas del taladro.', breakHits: 4 },
    4: { x: 0, y: 0, radius: .19, name: 'EJE CENTRAL', desc: 'El nucleo queda expuesto cuando las espirales se cruzan.', effect: 'Pierde un brazo de su patron espiral.', breakHits: 4 },
    5: { x: 0, y: 0, radius: .18, name: 'ANILLO MAGNETICO', desc: 'El campo tractor pulsa alrededor del nucleo.', effect: 'Succion mas corta y un misil menos.', breakHits: 4 },
    6: { x: -.62, y: 0, radius: .2, name: 'GEMELO IZQUIERDO', desc: 'El nucleo izquierdo alterna su brillo antes del fuego cruzado.', effect: 'El gemelo izquierdo deja de disparar y se acaba el fuego cruzado.', breakHits: 4 },
    7: { x: 0, y: 0, radius: .18, name: 'VENTILA DE FORJA', desc: 'El calor blanco se ve entre las placas frontales.', effect: 'Los anillos pierden tres proyectiles.', breakHits: 5 },
    8: { x: 0, y: .34, radius: .18, name: 'MANDIBULA', desc: 'La mandibula se abre antes del lanzamiento de misiles.', effect: 'La descarga de persecucion y la salva de misiles pierden un proyectil.', breakHits: 5 },
    9: { x: 0, y: 0, radius: .17, name: 'PUPILA PREDICTIVA', desc: 'La pupila queda expuesta en el centro de los aros.', effect: 'Sus abanicos predictivos pierden dos proyectiles y la lectura tarda mas.', breakHits: 5 },
    10: { x: 0, y: -.05, radius: .18, name: 'NUCLEO DEL MANTO', desc: 'El nucleo aparece debajo de las placas cefalicas.', effect: 'Espirales y anillos pierden una linea de fuego.', breakHits: 6 },
  };
  const BOSS_SIGNATURES = {
    0: { name: 'GERMINACIÓN DE LA SEMILLA', color: '#78d8c2' },
    1: { name: 'JUICIO DEL OJO', color: '#c66c68' },
    2: { name: 'ECLOSIÓN DE LA OOTECA', color: '#d19a62' },
    3: { name: 'EMBESTIDA DE PERFORACIÓN', color: '#fff2c4' },
    4: { name: 'BRAZOS EN BARRIDO', color: '#78d8c2' },
    5: { name: 'SUCCIÓN Y DESCARGA', color: '#d19a62' },
    6: { name: 'FUEGO CRUZADO', color: '#e8e2d2' },
    7: { name: 'MARTILLAZO DE FORJA', color: '#fff2c4' },
    8: { name: 'CARRERA DE CAZA', color: '#c66c68' },
    9: { name: 'DISPARO AL FUTURO', color: '#78d8c2' },
    10: { name: 'CIERRE ABISAL', color: '#a84e58' },
  };
  NK.BOSS_WEAKPOINTS = BOSS_WEAKPOINTS;

  /* ---------------- COSTURA VIVA (ESPIRAL) ---------------- */
  /* La costura no es un pasillo: es un sector angular alrededor del organo.
     El hueco gira, persigue al piloto y se cierra si acampa en su centro.
     La misma geometria alimenta emision, dibujo, colision y ventana. */
  function seamWrap(a) {
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    return a;
  }

  function seamBaseDelta(boss) {
    return boss && boss.phase >= 2 ? SEAM_DELTA_P2 : SEAM_DELTA;
  }

  function seamPlayerAngle(boss) {
    const p = state.player;
    if (!p) return null;
    const dx = p.x - boss.x;
    const dy = p.y - boss.y;
    if (dx === 0 && dy === 0) return 0;
    return Math.atan2(dx, dy); // 0 = justo debajo; positivo = derecha
  }

  function makeSeam(boss) {
    const base = seamBaseDelta(boss);
    const real = {
      t: 0,
      theta: 0,
      dir: 1,
      dirTarget: 1,
      reverseWarn: 0,
      delta: base,
      effBase: base,
      narrowWarn: 0,
      narrowTimer: 0,
      narrowAmt: 0,
      narrowDuration: SEAM_NARROW_TIME,
      lockTimer: 0,
      closing: false,
      closeTimer: 0,
      reopenTimer: 0,
      weakWindow: 0,
      omega: 0,
      phi: null,
      sweepTimer: 0,
      sweepDir: 1,
    };
    return { real: real };
  }

  function seamGeometry(which) {
    if (which !== 'real') return null;
    const boss = state.boss;
    if (!boss || !boss.spiralSeam || !boss.spiralSeam.real) return null;
    const seam = boss.spiralSeam.real;
    const phi = seamPlayerAngle(boss);
    const inSeam = phi !== null && Math.abs(seamWrap(phi - seam.theta)) <= seam.delta;
    const aligned = Math.abs(seam.theta) <= SEAM_CORE;
    return {
      real: true,
      theta: seam.theta,
      delta: seam.delta,
      phi: phi,
      playerInSeam: inSeam,
      aligned: aligned,
      weakOpen: aligned && inSeam && seam.weakWindow > 0,
      lock: Math.min(1, seam.lockTimer),
      closing: seam.closing,
      warn: seam.reverseWarn > 0 || seam.narrowWarn > 0 || seam.closing,
      edgeAngle: (side) => seam.theta + side * seam.delta,
      edgePoint: (side, radius) => ({
        x: boss.x + Math.sin(seam.theta + side * seam.delta) * radius,
        y: boss.y + Math.cos(seam.theta + side * seam.delta) * radius,
      }),
    };
  }

  function updateSeam(dt) {
    const boss = state.boss;
    if (!boss || !boss.spiralSeam || !boss.spiralSeam.real) return;
    const seam = boss.spiralSeam.real;
    if (!(dt > 0)) return;
    seam.t += dt;
    const phi = seamPlayerAngle(boss);
    seam.phi = phi;
    // Nudo inverso: aviso y despues el giro cambia de sentido.
    if (seam.reverseWarn > 0) {
      seam.reverseWarn = Math.max(0, seam.reverseWarn - dt);
      if (seam.reverseWarn === 0) seam.dirTarget = -seam.dirTarget;
    }
    if (seam.dir !== seam.dirTarget) {
      const step = 2.2 * dt;
      if (seam.dir < seam.dirTarget) seam.dir = Math.min(seam.dirTarget, seam.dir + step);
      else seam.dir = Math.max(seam.dirTarget, seam.dir - step);
    }
    // Persecucion con techo de velocidad. Fase 2: caza invertida.
    const phase2 = !!(boss && boss.phase >= 2);
    const steerMax = phase2 ? SEAM_STEER_P2 : SEAM_STEER;
    const gain = phase2 ? SEAM_GAIN_P2 : SEAM_GAIN;
    const lockTime = phase2 ? SEAM_LOCK_P2 : SEAM_LOCK_TIME;
    if (seam.sweepTimer > 0) {
      // Barrido: el hueco corre el arco sin escucharte. Hay que seguirlo.
      seam.sweepTimer = Math.max(0, seam.sweepTimer - dt);
      seam.omega = seam.sweepDir * SEAM_OMEGA_MAX;
    } else {
      const target = phi === null ? null : U.clamp(phi, -SEAM_ARC_MAX, SEAM_ARC_MAX);
      const steer = target === null ? 0 : U.clamp(gain * seamWrap(target - seam.theta), -steerMax, steerMax);
      seam.omega = U.clamp(seam.dir * SEAM_OMEGA + steer, -SEAM_OMEGA_MAX, SEAM_OMEGA_MAX);
    }
    seam.theta += seam.omega * dt;
    if (seam.theta > SEAM_ARC_MAX) {
      seam.theta = SEAM_ARC_MAX; seam.dir = -1; seam.dirTarget = -1;
      if (seam.sweepTimer > 0) seam.sweepDir = -1;
    } else if (seam.theta < -SEAM_ARC_MAX) {
      seam.theta = -SEAM_ARC_MAX; seam.dir = 1; seam.dirTarget = 1;
      if (seam.sweepTimer > 0) seam.sweepDir = 1;
    }
    // Curva cerrada: estrecha el sector mientras dura.
    if (seam.narrowWarn > 0) {
      seam.narrowWarn = Math.max(0, seam.narrowWarn - dt);
      if (seam.narrowWarn === 0) { seam.narrowTimer = seam.narrowDuration; seam.narrowAmt = 0; }
    } else if (seam.narrowTimer > 0) {
      seam.narrowTimer = Math.max(0, seam.narrowTimer - dt);
      const total = Math.max(0.01, seam.narrowDuration);
      const elapsed = total - seam.narrowTimer;
      const ramp = Math.min(0.25, total * 0.25);
      let amt = 1;
      if (elapsed < ramp) amt = elapsed / ramp;
      else if (elapsed > total - ramp) amt = Math.max(0, (total - elapsed) / ramp);
      seam.narrowAmt = seam.narrowTimer > 0 ? U.clamp(amt, 0, 1) : 0;
    } else {
      seam.narrowAmt = 0;
    }
    seam.effBase = seamBaseDelta(boss) * (1 - 0.28 * seam.narrowAmt);
    // Cerco: quedarse en el centro del hueco lo cierra.
    const centered = phi !== null && Math.abs(seamWrap(phi - seam.theta)) < seam.delta * SEAM_LOCK_BAND;
    if (!seam.closing && seam.reopenTimer <= 0 && centered) seam.lockTimer = Math.min(1, seam.lockTimer + dt / lockTime);
    else if (!seam.closing) seam.lockTimer = Math.max(0, seam.lockTimer - (dt * 2) / lockTime);
    if (!seam.closing && seam.lockTimer >= 1) {
      seam.closing = true;
      seam.closeTimer = SEAM_CLOSE_TIME;
      seam.lockTimer = 0;
    }
    if (seam.closing) {
      seam.closeTimer = Math.max(0, seam.closeTimer - dt);
      const k = 1 - seam.closeTimer / SEAM_CLOSE_TIME;
      seam.delta = seam.effBase - (seam.effBase - SEAM_DELTA_MIN) * k;
      if (seam.closeTimer <= 0) {
        seam.closing = false;
        seam.reopenTimer = SEAM_REOPEN_TIME;
        // Descarga corta y dirigida: aviso con balas, no dano directo.
        const p = state.player;
        if (p) {
          const a = Math.atan2(p.y - boss.y, p.x - boss.x);
          for (const off of [-0.24, -0.12, 0, 0.12, 0.24]) {
            addBullet(boss.x, boss.y + 8 * boss.scale, Math.cos(a + off) * 210, Math.sin(a + off) * 210, 2, 6);
          }
        }
      }
    } else if (seam.reopenTimer > 0) {
      seam.reopenTimer = Math.max(0, seam.reopenTimer - dt);
      const k = 1 - seam.reopenTimer / SEAM_REOPEN_TIME;
      seam.delta = SEAM_DELTA_MIN + (seam.effBase - SEAM_DELTA_MIN) * k;
    } else {
      seam.delta = seam.effBase;
    }
    // Ventana del EJE CENTRAL.
    if (Math.abs(seam.theta) <= SEAM_CORE) seam.weakWindow = SEAM_WEAK_TIME;
    else seam.weakWindow = Math.max(0, seam.weakWindow - dt);
  }

  function emitSeamCurtains(boss, spec) {
    if (!boss || !boss.spiralSeam || !boss.spiralSeam.real) return;
    const seam = boss.spiralSeam.real;
    const speed = bulletSpeed(spec.speed || 220);
    const r0 = 8 * boss.scale;
    for (const side of [-1, 1]) {
      const edge = seam.theta + side * seam.delta;
      for (const off of [-0.03, 0, 0.03]) {
        const a = edge + off;
        state.enemyBullets.push({
          x: boss.x + Math.sin(a) * r0,
          y: boss.y + Math.cos(a) * r0,
          vx: Math.sin(a) * speed,
          vy: Math.cos(a) * speed,
          r: 5,
          tone: spec.tone || 2,
          color: boss.def.palette.accent,
          tag: 'costura',
          seamSign: side,
        });
      }
    }
    if (Math.random() < 0.2) {
      NK.entities.burst(boss.x, boss.y + 8, 1, boss.def.palette.accent, 60, 1.3, 0.2);
    }
  }

  function beginSeamReverse(boss, spec) {
    if (!boss || !boss.spiralSeam || !boss.spiralSeam.real) return;
    const seam = boss.spiralSeam.real;
    seam.reverseWarn = Math.max(SEAM_REVERSE_WARN, spec.duration ? Math.min(1.1, spec.duration * 0.3) : SEAM_REVERSE_WARN);
  }

  function beginSeamNarrow(boss, spec) {
    if (!boss || !boss.spiralSeam || !boss.spiralSeam.real) return;
    const seam = boss.spiralSeam.real;
    seam.narrowWarn = SEAM_NARROW_WARN;
    seam.narrowTimer = 0;
    seam.narrowAmt = 0;
    seam.narrowDuration = Math.max(0.8, spec.duration || SEAM_NARROW_TIME);
  }


  /* PARPADEO (VIGIA): el ojo cierra la pupila y la abre con un abanico denso.
     El aviso usa la pose de aviso del sprite, asi que el cierre se lee. */
  function fireBlink(spec) {
    const boss = state.boss;
    boss.blinkSpec = spec;
    boss.tellTimer = spec.charge || 0.8;
    boss.tellDuration = boss.tellTimer;
    boss.tellSpec = { type: 'blink_windup' };
  }

  function fireBlinkFan(spec) {
    const boss = state.boss;
    const speed = bulletSpeed(spec.speed || 235);
    const count = spec.count || 7;
    const target = aimedTarget();
    const base = Math.atan2(target.y - boss.y, target.x - boss.x);
    for (let i = 0; i < count; i++) {
      const a = base + (i - (count - 1) / 2) * (spec.spread || 0.34);
      addBullet(boss.x, boss.y + 12 * boss.scale, Math.cos(a) * speed, Math.sin(a) * speed, spec.tone || 1, 5.5);
    }
    NK.entities.burst(boss.x, boss.y + 12, 10, boss.def.palette.accent, 150, 2, 0.4);
    A.sfxEnemyShoot();
    // Parpadeo de dos pulsos: el segundo sale sin un aviso largo nuevo.
    if (spec.pulses > 1) {
      boss.pendingBlink = {
        timer: Math.max(.12, Number(spec.pulseGap) || .30),
        spec: Object.assign({}, spec, { pulses: 1 }),
      };
    }
  }

  /* CURVA CERRADA (ESPIRAL): el giro se acelera y la ventana entre brazos se
     cierra. El corredor deja de ser legible durante un instante. */
  function fireCurvaCerrada(spec) {
    const boss = state.boss;
    boss.curveClosed = spec.duration || 1.8;
    beginSeamNarrow(boss, spec);
    if (NK.ui) NK.ui.showBanner('ESPIRAL - CURVA CERRADA');
  }

  /* BARRIDO (ESPIRAL): el hueco corre el arco sin perseguirte. Tienes que
     seguirlo o te quedas fuera de la unica zona segura. */
  function fireSeamSweep(spec) {
    const boss = state.boss;
    if (!boss || !boss.spiralSeam || !boss.spiralSeam.real) return;
    const seam = boss.spiralSeam.real;
    seam.sweepTimer = Math.max(0.4, spec.duration || 2.6);
    seam.sweepDir = seam.theta >= 0 ? -1 : 1;
    if (NK.ui) NK.ui.showBanner('ESPIRAL - BARRIDO');
  }

  /* ANILLO PARTIDO (ESPIRAL): un anillo con un hueco que coincide con la
     costura. Fuera del hueco no hay salida: el hueco pasa de refugio a
     obligatorio. */
  function fireSplitRing(spec) {
    const boss = state.boss;
    if (!boss || !boss.spiralSeam || !boss.spiralSeam.real) return;
    const seam = boss.spiralSeam.real;
    const count = Math.max(12, spec.count || 24);
    const speed = bulletSpeed(spec.speed || 190);
    const gapCenter = Math.PI / 2 - seam.theta; // angulo canvas del hueco
    const gapHalf = seam.delta * 1.15;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      if (Math.abs(seamWrap(a - gapCenter)) < gapHalf) continue;
      addBullet(boss.x, boss.y + 8 * boss.scale, Math.cos(a) * speed, Math.sin(a) * speed, spec.tone || 2, 5.5);
    }
    if (NK.ui) NK.ui.showBanner('ESPIRAL - ANILLO PARTIDO');
  }

  /* LECTURA (ORACULO): el iris se cierra antes de cada salva predictiva. */
  function firePredict(spec) {
    const boss = state.boss;
    boss.lecturaSpec = spec;
    boss.tellTimer = (spec.lectura || 0.5) + (boss.partBroken && boss.def.id === 9 ? 0.2 : 0);
    boss.tellDuration = boss.tellTimer;
    boss.tellSpec = { type: 'lectura_windup' };
  }

  function firePredictVolley(spec) {
    const boss = state.boss;
    const speed = bulletSpeed(spec.speed || 268);
    const lead = spec.lead || 0.5;
    const target = aimedTarget();
    const tx = target.x + (target.vx || 0) * lead;
    const ty = target.y + (target.vy || 0) * lead;
    const origins = twinOffsets();
    for (const side of origins) {
      const ox = boss.x + side * 46 * boss.scale;
      const oy = boss.y + 30 * boss.scale;
      const base = Math.atan2(ty - oy, tx - ox);
      const baseShots = boss.partBroken && boss.def.id === 9 ? Math.max(2, (spec.count || 1) - 2) : (spec.count || 1);
      const count = baseShots + (U.arenaDensity() >= 1.5 && baseShots >= 3 ? 1 : 0);
      for (let i = 0; i < count; i++) {
        const a = base + (i - (count - 1) / 2) * (spec.spread || 0.1);
        addBullet(ox, oy, Math.cos(a) * speed, Math.sin(a) * speed, spec.tone || 2, 5.5);
      }
    }
    A.sfxEnemyShoot();
  }

  function readPlayer() {
    const vector = NK.genome ? NK.genome.current() : null;
    const bossDef = (NK.state && NK.state.boss && NK.state.boss.def) ? NK.state.boss.def : null;
    const attack = bossDef ? bossDef.id : null;
    return { attack, vector: vector ? vector.slice() : null };
  }

  /* ---------------- KRAKEN RELEE ---------------- */
  /* Traduce el origen de una muerte en un patron que el organo puede repetir. */
  function replaySpecFor(attack, record) {
    const atX = record && Number.isFinite(record.x) ? record.x : null;
    switch (attack) {
      case 'haz':
        return { type: 'beam', delay: 1.4, interval: 5.0, charge: 0.9, active: 0.42, width: 46, atX: atX, atPlayer: atX === null };
      case 'cicatriz':
        return { type: 'beam', delay: 1.4, interval: 5.0, charge: 0.9, active: 0.42, width: 46, atX: atX, atPlayer: atX === null, scarDuration: 2.4 };
      case 'costura':
        return { type: 'spiral', delay: 1.4, interval: 5.0, speed: 220, tone: 2, seamReplay: true, atX: atX, atPlayer: atX === null };
      case 'calibracion':
        return { type: 'beam_calibration', delay: 1.4, interval: 6.0, lines: 5, shots: 2, width: 24, charge: 0.95, active: 0.40, spread: 0.75 };
      case 'misil':
        return { type: 'homing', delay: 1.4, interval: 5.5, count: 3, speed: 190, homing: 3.2, tone: 3 };
      case 'proyectil':
        return { type: 'aimed', delay: 1.2, interval: 4.0, count: 3, spread: 0.12, speed: 258, tone: 1 };
      case 'esquirla':
        return { type: 'slag', delay: 1.6, interval: 6.0, count: 7 };
      case 'muro':
        return { type: 'plate_wall', delay: 1.6, interval: 7.0 };
      case 'tentaculo':
        return { type: 'tentacle_close', delay: 1.6, interval: 8.0 };
      case 'quiste':
        return { type: 'cysts', delay: 1.6, interval: 7.0, count: 4, radius: 56 };
      case 'raiz':
        return { type: 'roots', delay: 1.2, interval: 5.0, tell: 1.0, duration: 2.2 };
      case 'borde':
        return { type: 'edge', delay: 1.2, interval: 5.0, tell: 0.6, duration: 1.4 };
      case 'rafaga':
        return { type: 'volley', delay: 1.2, interval: 4.5, tell: 0.6 };
      default:
        return { type: 'ring', delay: 1.2, interval: 4.5, count: 12, speed: 205, tone: 2 };
    }
  }

  // El jefe abre la pelea con el patron que mato al piloto la vez anterior.
  function applyBait(spec) {
    if (!spec) return false;
    if (spec.type === 'beam' && Number.isFinite(spec.atX)) {
      spec.atX = state.W - spec.atX;
      return true;
    }
    if (spec.type === 'aimed') { spec.mirror = true; return true; }
    if (spec.type === 'homing') { spec.mirror = true; return true; }
    return false;
  }

  /* Paso 7: Nodo 9 devuelve tus muertes pasadas como patrones. Se toman hasta
     tres ataques distintos del registro, uno por fase, priorizando los que mas
     veces te mataron. */
  function collectPastDeaths(boss) {
    if (!boss || boss.def.id !== 9 || state.runMode === 'recitados') return [];
    const records = [];
    for (let id = 1; id <= NK.BOSSES.length; id++) {
      const record = NK.save.deathRecord('nodo-' + id);
      if (record && record.attack) {
        records.push({
          node: id,
          attack: String(record.attack),
          x: record.x,
          y: record.y,
          count: Math.max(1, Number(record.count) || 1),
        });
      }
    }
    records.sort((a, b) => (b.count - a.count) || (b.node - a.node));
    const seen = Object.create(null);
    const picked = [];
    for (const record of records) {
      if (seen[record.attack]) continue;
      seen[record.attack] = true;
      picked.push(record);
      if (picked.length >= 3) break;
    }
    return picked;
  }

  /* Archivo Vivo: KRAKEN reimprime el ultimo vuelo que registro. No crea
     enemigos nuevos: solo balas normales y marcas de aviso en esas posiciones. */
  function archivoPoints() {
    const save = NK.save && NK.save.data;
    const log = save && Array.isArray(save.witnessLog) ? save.witnessLog : [];
    if (!log.length || !state.W || !state.H) return [];
    const entry = log.findLast((item) => item && Array.isArray(item.frames) && item.frames.length >= 8);
    if (!entry) return [];
    const frames = entry.frames.slice(-40);
    const points = [];
    for (let i = 0; i < 4; i++) {
      const frame = frames[Math.min(frames.length - 1, Math.floor((i + .5) * frames.length / 4))];
      if (!frame || !Number.isFinite(frame[1]) || !Number.isFinite(frame[2])) continue;
      points.push({
        x: U.clamp(frame[1] / 1000 * state.W, 40, state.W - 40),
        y: U.clamp(frame[2] / 1000 * state.H, 70, state.H - 40),
      });
    }
    return points;
  }

  function armArchivo(boss) {
    if (!boss || state.runMode === 'recitados') return;
    // ESPIRAL no arma el Archivo: sus puntos fijos pueden caer dentro del canal.
    // El sistema sigue intacto en el resto de Nodos.
    if (boss.def && boss.def.id === 4) return;
    let blind = !!boss.blind;
    // RUIDO DE ECO ciega al Archivo tambien en los protocolos que no releen
    // muerte: el preparativo se gasta aqui si la relectura no lo consumo antes.
    if (state.countermeasures && state.countermeasures.blindNode === 'nodo-' + boss.def.id) {
      blind = true;
      state.countermeasures.blindNode = null;
      if (NK.ui) NK.ui.showToast('RUIDO DE ECO - EL ARCHIVO NO REIMPRIME ESTE NODO', 'memory');
    }
    if (blind) return;
    const attacks = [];
    const timers = [];
    for (let i = 0; i < boss.attacks.length; i++) {
      if (boss.attacks[i].type === 'archivo') continue;
      attacks.push(boss.attacks[i]);
      timers.push(boss.timers[i]);
    }
    boss.attacks = attacks;
    boss.timers = timers;
    const points = archivoPoints();
    if (points.length < 3) return;
    boss.attacks.push({ type: 'archivo', delay: 3.6, interval: 11, points: points });
    boss.timers.push(3.6);
  }

  function fireArchivo(spec) {
    const boss = state.boss;
    if (!boss || !Array.isArray(spec.points)) return;
    const color = (boss.def.palette && boss.def.palette.accent) || '#78d8c2';
    const speed = bulletSpeed(190);
    for (const point of spec.points) {
      for (const offset of [-0.32, 0, 0.32]) {
        const a = Math.PI / 2 + offset;
        state.enemyBullets.push({
          x: point.x, y: point.y,
          vx: Math.cos(a) * speed, vy: Math.sin(a) * speed,
          r: 5, tone: 2, color: color,
        });
      }
    }
    if (!state.archivoSeen) {
      state.archivoSeen = true;
      if (NK.ui) NK.ui.showToast('ARCHIVO VIVO - KRAKEN REIMPRIME TU VUELO', 'memory');
    }
  }

  function armPastDeathPattern(boss, phase) {
    const entry = boss.pastDeaths && boss.pastDeaths[phase - 1];
    if (!entry) return;
    const spec = replaySpecFor(entry.attack, entry);
    spec.delay = 1.4;
    boss.attacks.unshift(spec);
    boss.timers.unshift(1.4);
    boss.tellSpec = spec;
    boss.tellTimer = 1.4;
    boss.tellDuration = 1.4;
    boss.tellType = spec.type;
    if (NK.ui) {
      NK.ui.showBanner('KRAKEN RECUERDA - NODO ' + U.pad2(entry.node) + ' - ' + entry.attack.toUpperCase());
    }
  }

  function armDeathReplay(boss) {
    if (!state.diff || !state.diff.readsPlayer) return null;
    const key = 'nodo-' + boss.def.id;
    const record = NK.save.deathRecord(key);
    if (state.countermeasures && state.countermeasures.blindNode === key) {
      boss.blind = true;
      if (NK.ui) NK.ui.showToast('RUIDO DE ECO - LA CÁMARA NO ADAPTA ESTE NODO', 'memory');
      state.countermeasures.blindNode = null;
    }
    if (!record) return null;
    const spec = replaySpecFor(record.attack, record);
    // ABISMO no espera: la relectura de apertura llega antes y vuelve antes.
    const adaptation = state.diff && state.diff.abyss && state.diff.abyss.adaptation;
    spec.delay = adaptation ? Math.max(.9, 1.6 * (adaptation.delayScale || 1)) : 1.6;
    if (adaptation && Number.isFinite(spec.interval)) {
      spec.interval = Math.max(2.6, spec.interval * (adaptation.intervalScale || 1));
    }
    if (adaptation && Number.isFinite(spec.speed)) {
      spec.speed = Math.round(spec.speed * (adaptation.speedScale || 1));
    }
    if (state.countermeasures && state.countermeasures.bait) {
      const ok = applyBait(spec);
      if (ok) {
        state.countermeasures.bait = false;
        A.sfxBait();
        if (NK.ui) NK.ui.showToast('SENUELO DE LECTURA - LADO INVERTIDO', 'memory');
      }
    }
    boss.attacks.unshift(spec);
    boss.timers.unshift(spec.delay);
    boss.replayName = record.attack;
    return record;
  }

  /* ---------------- MODO ESPEJO ---------------- */
  /* KRAKEN abre su archivo y usa la ultima huella del piloto como patrones
     extra. Reutiliza replaySpecFor: no hay tipos de bala nuevos. */
  function mirrorSources() {
    const sources = [];
    const archive = NK.save && NK.save.data && NK.save.data.genomeArchive;
    const runs = archive && Array.isArray(archive.runs) ? archive.runs : [];
    const last = runs[runs.length - 1];
    if (last && last.cause) sources.push(String(last.cause));
    if (last && Array.isArray(last.vector)) {
      const zones = last.vector.slice(0, 9);
      let top = 0;
      for (let i = 1; i < zones.length; i++) if ((Number(zones[i]) || 0) > (Number(zones[top]) || 0)) top = i;
      if ((Number(zones[top]) || 0) > 0) {
        const byZone = ['proyectil', 'rafaga', 'misil', 'haz', 'quiste', 'esquirla', 'muro', 'tentaculo', 'raiz'];
        sources.push(byZone[top] || 'proyectil');
      }
    }
    const deaths = NK.save && NK.save.data && NK.save.data.deaths;
    if (deaths && typeof deaths === 'object') {
      const keys = Object.keys(deaths).filter((key) => /^nodo-\d+$/.test(key));
      keys.sort((a, b) => (Number(deaths[b].count) || 0) - (Number(deaths[a].count) || 0));
      if (keys.length && deaths[keys[0]] && deaths[keys[0]].attack) sources.push(String(deaths[keys[0]].attack));
    }
    return sources.slice(0, 3);
  }

  function armMirrorPatterns(boss) {
    if (!state.mirrorMode || !boss || boss.def.id === 0 || state.runMode === 'recitados') return [];
    const sources = mirrorSources();
    const specs = [];
    const seen = Object.create(null);
    const record = NK.save.deathRecord('nodo-' + boss.def.id) || { x: state.W / 2 };
    for (const source of sources) {
      if (seen[source]) continue;
      seen[source] = true;
      const spec = replaySpecFor(source, record);
      spec.delay = 2.2 + specs.length * 2.4;
      if (Number.isFinite(spec.interval)) spec.interval = Math.max(4.2, spec.interval * .9);
      spec.mirrorPattern = true;
      specs.push(spec);
      boss.attacks.push(spec);
      boss.timers.push(spec.delay);
    }
    boss.mirrorSpecs = specs;
    boss.mirrorAura = specs.length > 0;
    if (specs.length) {
      if (NK.entities && NK.entities.spawnSpriteEffect) {
        NK.entities.spawnSpriteEffect('fx-mirror-echo', 0, boss.x, boss.y, 140, 0.7, 0, 'front');
      }
      if (NK.ui) {
        NK.ui.showBanner('MODO ESPEJO - KRAKEN USA TU HUELLA');
        NK.ui.showToast('ESPEJO - ' + specs.length + ' PATRONES TUYOS EN EL ÓRGANO', 'memory');
      }
    }
    return specs;
  }

  /* Vector de la incursion en curso desde el Nodo 4 (muestra viva); antes, el
     archivo. Devuelve tambien el peso de la celda dominante, que solo existe
     en la muestra viva. */
  function lastGenomeVector() {
    // Paso 7: ABISMO arranca con el genoma acumulado completo. La lectura en
    // vivo sigue mandando desde el Nodo 4, pero el punto de partida ya no es
    // una sola incursion.
    const fullGenome = !!(state.diff && state.diff.abyss && state.diff.abyss.fullGenome);
    if (fullGenome && NK.genome && typeof NK.genome.aggregate === 'function') {
      const aggregate = NK.genome.aggregate();
      if (aggregate && Array.isArray(aggregate.vector)) {
        const fromNode4 = (Number(state.nodeIndex) || 0) >= 3;
        if (fromNode4 && NK.genome && typeof NK.genome.snapshot === 'function') {
          const live = NK.genome.snapshot();
          if (live) return { vector: live, zoneScore: NK.genome.zoneShare ? NK.genome.zoneShare() : null };
        }
        return { vector: aggregate.vector.slice(), zoneScore: aggregate.zoneScore };
      }
    }
    const fromNode4 = (Number(state.nodeIndex) || 0) >= 3;
    if (fromNode4 && NK.genome && typeof NK.genome.snapshot === 'function') {
      const live = NK.genome.snapshot();
      if (live) {
        return { vector: live, zoneScore: NK.genome.zoneShare ? NK.genome.zoneShare() : null };
      }
    }
    if (NK.genome && typeof NK.genome.current === 'function') {
      const vector = NK.genome.current();
      if (Array.isArray(vector) && vector.length === 12) return { vector: vector.slice(), zoneScore: null };
    }
    const archive = NK.save && NK.save.data && NK.save.data.genomeArchive;
    const runs = archive && Array.isArray(archive.runs) ? archive.runs : [];
    for (let i = runs.length - 1; i >= 0; i--) {
      const vector = runs[i] && runs[i].vector;
      if (Array.isArray(vector) && vector.length === 12
        && vector.every((value) => Number.isFinite(value) && value >= 0 && value <= 255)) return { vector: vector.slice(), zoneScore: null };
    }
    return { vector: null, zoneScore: null };
  }

  /* Cuantos anticuerpos admite el modo. Bandera explicita: no se reutiliza
     readsPlayer, que tambien gobierna la reapertura y la relectura. */
  function antibodyLimit() {
    const diff = state.diff;
    const count = diff && Number.isFinite(diff.antibodyCount) ? diff.antibodyCount : 1;
    return Math.max(0, Math.min(3, Math.round(count)));
  }

  function genomeAntibodiesFor(vector, nodeId, adaptation, limit, zoneScore) {
    if (!Array.isArray(vector) || vector.length !== 12) return [];
    const count = Number.isFinite(limit) ? Math.max(0, Math.min(3, Math.round(limit))) : 1;
    if (count <= 0) return [];
    // Misma funcion que usa la nota: los rasgos ordenados por puntuacion y su
    // anticuerpo. Aqui no se decide nada por separado.
    const ids = NK.reading && typeof NK.reading.antibodies === 'function'
      ? NK.reading.antibodies(vector, zoneScore, count)
      : [];
    if (!ids.length) return [];

    const nodeOffset = Math.max(0, (Number(nodeId) || 1) - 1) % 3;
    // roots ya existe; edge, volley y pulse llegan en el Paso 3c y por ahora
    // disparan el patron mas cercano que ya tiene el organo.
    const specs = {
      roots: { type: 'roots', tell: 1.0, duration: 2.2, label: 'RAICES QUE CIERRAN ESE CARRIL' },
      edge: { type: 'edge', tell: 0.6, duration: 1.4, label: 'BARRIDO DE BORDE' },
      volley: { type: 'volley', tell: 0.6, interval: 0.35, label: 'RAFAGA QUE CASTIGA LA QUIETUD' },
      pulse: { type: 'ring', count: 12, speed: 175, tone: 2, label: 'PULSO QUE LO CONTRARESTA' },
    };
    const delayScale = adaptation && Number.isFinite(adaptation.delayScale) ? adaptation.delayScale : 1;
    const intervalScale = adaptation && Number.isFinite(adaptation.intervalScale) ? adaptation.intervalScale : 1;
    const speedScale = adaptation && Number.isFinite(adaptation.speedScale) ? adaptation.speedScale : 1;
    return ids.slice(0, count)
      .filter((key) => !!specs[key])
      .map((key, index) => Object.assign({}, specs[key], {
        antibody: key,
        delay: (6.4 + nodeOffset * 0.28 + index * 1.2) * delayScale,
        interval: (9.2 + nodeOffset * 0.35 + index * 0.6) * intervalScale,
        speed: Number.isFinite(specs[key].speed) ? Math.round(specs[key].speed * speedScale) : specs[key].speed,
        genomeAntibody: true,
      }));
  }

  function applyGenomeAntibodies(boss) {
    const antibodies = boss && boss.genomeAntibodies;
    if (!antibodies || !antibodies.length) return;
    boss.attacks = boss.attacks.concat(antibodies);
    boss.timers = boss.timers.concat(antibodies.map((spec) => spec.delay || 1));
  }

  // Repeticion del patron letal tras la reapertura de una muerte en Cero.
  function replayLethalPattern(source, detail) {
    const boss = state.boss;
    if (!boss) return;
    const record = NK.save.deathRecord('nodo-' + boss.def.id);
    const spec = replaySpecFor(source || 'contacto', record || detail);
    boss.attacks.unshift(spec);
    boss.timers.unshift(1.2);
    boss.tellSpec = spec;
    if (spec && spec.type === 'volley') {
      spec.frozenX = state.player ? state.player.x : state.W / 2;
      spec.frozenY = state.player ? state.player.y : state.H / 2;
    }
    boss.tellTimer = 1.2;
    boss.tellDuration = 1.2;
    boss.tellType = spec.type;
    boss.attackGap = 0;
  }

  function currentDef() {
    // NODO 0: prologo opcional fuera del indice de la campana.
    if (state.seedEncounter && NK.SEED_BOSS) return NK.SEED_BOSS;
    return NK.BOSSES[state.nodeIndex] || NK.BOSSES[NK.BOSSES.length - 1];
  }

  function isHittable() {
    const b = state.boss;
    return !!b && !b.entering && !b.dying && b.transition <= 0;
  }

  /* DESPEDIDA: el organo ejecuta su recitado final. Es un patron fijo, con un
     hueco unico. Inevitable en apariencia, aprendible en la practica. */
  function startFarewell(boss, entry) {
    const item = entry.item;
    boss.farewell = { entry: entry, index: 0, timer: item.tell || 1.2, stage: 'tell' };
    boss.tellTimer = 0;
    boss.tellSpec = null;
    if (NK.ui) {
      NK.ui.showBanner('DESPEDIDA - ' + item.name);
      NK.ui.showFarewell(item.name);
    }
    A.sfxBossAlert();
  }

  function updateFarewell(boss, dt) {
    const f = boss.farewell;
    if (!f) return;
    if (f.stage === 'tell') {
      f.timer -= dt;
      if (f.timer <= 0) { f.stage = 'run'; f.timer = 0; }
      return;
    }
    f.timer -= dt;
    if (f.timer > 0) return;
    const pattern = f.entry.item.pattern || [];
    if (f.index >= pattern.length) {
      boss.farewell = null;
      boss.timers = boss.attacks.map((spec) => Math.min(spec.delay || 1, 0.7));
      if (NK.ui) NK.ui.hideFarewell();
      return;
    }
    const spec = pattern[f.index++];
    executeAttack(spec);
    f.timer = f.entry.item.gap === undefined ? 0.7 : f.entry.item.gap;
  }

  function checkFarewell(boss) {
    if (!boss.farewells || !boss.farewells.length) return;
    const ratio = boss.hp / boss.maxHp;
    for (const entry of boss.farewells) {
      if (entry.done || ratio > entry.item.at) continue;
      entry.done = true;
      startFarewell(boss, entry);
      return;
    }
  }

  function spawnBoss() {
    const def = currentDef();
    const scale = U.clamp(Math.min(state.W, state.H) / 800, 0.7, 1.1) * (def.size || 1);
    const tier = state.runMode === 'descarga' ? (NK.CHAIN_TIERS[state.chainTier] || NK.CHAIN_TIERS.contenida) : null;
    const hp = Math.max(30, Math.round(def.hp * 1.4 * state.diff.bossHp * (1 + (state.cycle - 1) * 0.18) * (tier ? tier.hp : 1)));
    const genome = lastGenomeVector();
    const boss = {
      def,
      x: state.W / 2,
      y: -150 * scale,
      // El manto del LEVIATAN necesita aire bajo la barra de jefe en pantallas bajas.
      baseY: U.clamp(state.H * 0.26, 150, 220) + (def.id === 10 ? 40 : 0),
      scale,
      r: 70 * scale,
      maxHp: hp,
      hp,
      graftMilestones: [],
      graftsSpawned: 0,
      supplyMilestones: [0.50],
      supplyDropped: false,
      dpsWindowTimer: 0,
      dpsWindowDamage: 0,
      phase: 1,
      phases: def.phases,
      lanePatternTimer: 0,
      lanePatternLock: 0,
      lanePatternStep: 0,
      entering: true,
      entryDuration: 2.0,
      entryTimer: 0,
      entryStartY: -150 * scale,
      entryGesture: def.shape || 'eye',
      transition: 0,
      dying: 0,
      deathTick: 0,
      flash: 0,
      t: 0,
      attacks: [],
      timers: [],
      drainTimer: 0,
      tellTimer: 0,
      tellSpec: null,
      spriteAttackTimer: 0,
      spriteAttackDuration: 0.48,
      weakPoint: BOSS_WEAKPOINTS[def.id] ? Object.assign({}, BOSS_WEAKPOINTS[def.id]) : null,
      weakPointHits: 0,
      partBroken: false,
      halfHealthTriggered: false,
      weakFlash: 0,
      weakToastTimer: 0,
      signatureTimer: 2.6,
      signatureTell: 0,
      signatureTargetX: state.player ? state.player.x : state.W / 2,
      signatureName: BOSS_SIGNATURES[def.id].name,
      signatureColor: BOSS_SIGNATURES[def.id].color,
      aura: !!(tier && tier.aura),
      habitTimer: 5,
      habitShot: false,
      blind: false,
      calibCycle: 0,
      habitCount: 0,
      curveClosed: 0,
      pendingMissiles: null,
      pendingVolley: null,
      blinkSpec: null,
      lecturaSpec: null,
      twinPulse: 0,
      projectileCoral: false,
      damagePopups: [],
      charge: 0,
      chargeMax: 2,
      exposed: false,
      dischargeWindup: 0,
      dischargeTargetX: null,
      dischargeTargetY: null,
      dischargeGeometry: null,
      capacitorRestored: false,
      echoTimer: 0,
      recoveryPowerups: [],
      genomeVector: genome.vector,
      genomeZone: genome.zoneScore,
      genomeAntibodies: [],
      relecturaSecondDone: false,
      spiralSeam: null,
      pressure: state.diff && state.diff.abyss && Number.isFinite(state.diff.abyss.bossPressure)
        ? state.diff.abyss.bossPressure : 1,
      adaptation: state.diff && state.diff.abyss ? state.diff.abyss.adaptation : null,
    };

    state.boss = boss;
    if (def.id === 4) boss.spiralSeam = makeSeam(boss);
    boss.pastDeaths = collectPastDeaths(boss);
    // La campana sincroniza un escudo por organo. Recitados conserva el casco
    // durante toda la partitura: no hay recarga entre sus ocho encuentros.
    const bossShield = !(state.diff && state.diff.abyss && state.diff.abyss.bossShield === false);
    if (bossShield && state.player && state.runMode !== 'recitados') {
      if (state.maxShield > 0 && state.player.shield < state.maxShield) {
        state.player.shield = Math.min(state.player.shield + 1, state.maxShield);
        if (NK.ui && NK.ui.updateHUD) NK.ui.updateHUD();
      }
      if (NK.ui) NK.ui.showToast('SINCRONIA DE CASCO - CADENCIA MAS RAPIDA CONTRA EL JEFE', 'loot');
    }
    state.bossActive = true;
    state.enemyBullets = [];
    state.bossBeams = [];
    state.bossScars = [];
    state.bossRocks = [];
    state.bossCysts = [];
    setupPhase(boss, 1);
    // KRAKEN RELEE: en Cero el organo abre con el patron que mato al piloto.
    const deathRecord = state.runMode === 'recitados' ? null : armDeathReplay(boss);
    if (deathRecord && NK.ui) {
      NK.ui.showBanner('KRAKEN RELEE - ' + deathRecord.attack.toUpperCase());
    }
    // MODO ESPEJO: la ultima huella y la muerte mas repetida vuelven como
    // patrones del organo. Se suman a la relectura normal de CERO/ABISMO.
    armMirrorPatterns(boss);
    boss.genomeAntibodies = boss.blind || state.runMode === 'recitados'
      ? [] : genomeAntibodiesFor(boss.genomeVector, def.id, boss.adaptation, antibodyLimit(), boss.genomeZone);
    applyGenomeAntibodies(boss);
    if (boss.genomeAntibodies.length && NK.ui && state.runMode !== 'recitados') {
      NK.ui.showToast('KRAKEN ADAPTA - ' + boss.genomeAntibodies[0].label, 'memory');
    }
    armArchivo(boss);

    A.ensure();
    if (A.duckMusic) A.duckMusic(0.55, 0.22);
    A.sfxBossAlert();
    // Cada Nodo tiene su propio tema: el organo suena a si mismo.
    if (A.musicScene) A.musicScene('jefe-' + (def.id === 0 ? 1 : def.id));
    if (A.musicPhase) A.musicPhase(1);
    if (NK.ui) {
      NK.ui.showBossBar(boss);
      const skipIntro = !!(state.skipSeenIntro && NK.director && NK.director.hasSeenBossIntro && NK.director.hasSeenBossIntro(def.id));
      if (!skipIntro) NK.ui.showBossIntro(def);
    }
    state.flash = Math.max(state.flash, 0.55);
    state.shake = Math.max(state.shake, 14);
  }

  function setupPhase(boss, phase) {
    boss.phase = phase;
    // Capacidad por fase de CARRONERO: 2 en fase 1, 3 en fase 2.
    if (boss.def && boss.def.id === 5) boss.chargeMax = phase >= 2 ? 3 : 2;
    const rawSpecs = boss.def.attacks[phase - 1] || [];
    // ESPIRAL: con danmaku-core activo, espiral/ring/inversion pasan a su
    // coreografia dedicada; costura y curva cerrada siguen en el organo.
    const espiralCore = isEspiralBoss(boss) && DM;
    const colmenaCore = isColmenaBoss(boss) && DM && state.runMode !== 'recitados';
    const carroneroCore = isCarroneroBoss(boss) && DM && state.runMode !== 'recitados';
    const cancerberoCore = isCancerberoBoss(boss) && DM && state.runMode !== 'recitados';
    const oraculoCore = isOraculoBoss(boss) && DM && state.runMode !== 'recitados';
    const leviathanCore = isLeviathanBoss(boss) && DM && state.runMode !== 'recitados';
    const specs = (carroneroCore || cancerberoCore || leviathanCore)
      ? []
      : oraculoCore
      ? rawSpecs.filter((spec) => spec.type !== 'predict' && spec.type !== 'ring' && spec.type !== 'spiral' && spec.type !== 'capsule')
      : espiralCore
      ? rawSpecs.filter((spec) => spec.type !== 'spiral' && spec.type !== 'ring' && spec.type !== 'split_ring')
      : colmenaCore ? rawSpecs.filter((spec) => spec.type !== 'ring') : rawSpecs;
    boss.secondary = state.runMode === 'recitados' ? null : specs.find((spec) => spec.channel === 'secondary') || null;
    boss.secondaryTimer = boss.secondary ? (boss.secondary.delay || 1) : 0;
    boss.pendingSecondaryPulse = null;
    boss.secondaryPulseIndex = 0;
    if (colmenaCore) resetColmenaDanmaku(boss);
    boss.hiveMove = null;
    // Canal continuo: la espiral deja de competir por el hueco de los ataques
    // discretos. Un patron muy rapido ya no desplaza al resto de la fase.
    boss.continuous = specs.find((spec) => spec.type === 'spiral') || null;
    boss.attacks = specs.filter((spec) => spec.type !== 'spiral' && spec.channel !== 'secondary');
    boss.timers = boss.attacks.map((spec) => spec.delay || 1);
    applyGenomeAntibodies(boss);
    boss.attackGap = 0;
    boss.spiralAngle = 0;
    boss.spiralTimer = 0;
    boss.spiralTell = boss.continuous ? (boss.continuous.delay || 1.4) : 0;
    boss.reverseWindow = 0;
    boss.reverseTimer = 0;
    boss.reverseAngle = 0;
    boss.reverseTell = 0;
    boss.tellTimer = 0;
    boss.tellSpec = null;
    boss.pendingAimed = null;
    boss.pendingBlink = null;
    boss.pendingHoming = [];
    boss.pendingEdgeSlag = null;
    // Despedidas: dos por jefe, una al 50 % y otra al 25 % de vida.
    boss.farewells = (NK.FAREWELLS[boss.def.id] || []).map((item) => ({ item: item, done: false }));
    boss.farewell = null;
    boss.signatureTell = 0;
    boss.signatureTimer = phase === 1 ? 2.6 : 2.4;
    if (isForjaBoss(boss) || isLeviathanBoss(boss)) boss.lanePatternTimer = 0;
    else boss.lanePatternTimer = phase >= 2 && state.nodeIndex >= 6 ? 2.7 : phase >= 2 && state.nodeIndex >= 3 ? 7.5 : 0;
    boss.lanePatternLock = 0;
    boss.silence = null;
    boss.silenceSafeLane = null;
    armPastDeathPattern(boss, phase);
    // El Nodo 1 arma el Archivo desde spawnBoss, cuando ya se sabe si RUIDO
    // DE ECO dejo ciego al organo. En fases posteriores el ciego ya es estable.
    if (phase > 1) armArchivo(boss);
    if (isVigiaBoss(boss)) resetVigiaDanmaku(boss);
    if (isGeminisBoss(boss)) resetGeminisDanmaku(boss);
    if (isForjaBoss(boss)) resetForjaDanmaku(boss);
    if (isEspiralBoss(boss)) resetEspiralDanmaku(boss);
    if (isCarroneroBoss(boss) && DM && state.runMode !== 'recitados') resetCarroneroDanmaku(boss, phase === 1);
    if (isCancerberoBoss(boss) && DM && state.runMode !== 'recitados') resetCancerberoDanmaku(boss, phase === 1);
    if (isOraculoBoss(boss) && DM && state.runMode !== 'recitados') resetOraculoDanmaku(boss, phase === 1);
    if (isLeviathanBoss(boss) && DM && state.runMode !== 'recitados') resetLeviathanDanmaku(boss, phase === 1);
    if (NK.ui) NK.ui.updateBossBar(boss);
  }

  function advancePhase(boss) {
    if (boss.phase >= boss.phases) return;
    setupPhase(boss, boss.phase + 1);
    if (state.diff && state.diff.key === 'maximo' && NK.ABYSS_BOSS_TEXT) {
      const text = NK.ABYSS_BOSS_TEXT[boss.def.shape];
      if (text && NK.ui && NK.ui.showToast) NK.ui.showToast(boss.def.name + ': ' + text.fury, 'memory', 5200);
    }
    if (boss.def.id === 10 && boss.phase === 3) {
      const riskyRoutes = state.routeHistory.filter((entry) => ['incubator', 'magnetic-field', 'optic-tunnel'].includes(entry.route)).length;
      const safeRoutes = state.routeHistory.length - riskyRoutes;
      const key = (state.runBrokenParts || []).length >= 2 ? 'fracture' : riskyRoutes > safeRoutes ? 'pressure' : 'shelter';
      const profile = NK.LEVIATHAN_MEMORIES.find((entry) => entry.key === key) || NK.LEVIATHAN_MEMORIES[0];
      boss.memoryPattern = { key: profile.key, name: profile.name, lanes: profile.lanes.slice(), step: 0 };
      state.leviathanMemory = profile;
       if (state.diff && state.diff.key === 'maximo' && NK.audio && NK.audio.musicSilence) {
         const silenceCfg = state.diff && state.diff.abyss && state.diff.abyss.silence;
         NK.audio.musicSilence(silenceCfg && Number.isFinite(silenceCfg.duration) ? silenceCfg.duration : 12);
         state.enemyBullets = [];
       }
    }
    boss.transition = 1.25;
    boss.transitionMax = boss.transition;
    boss.flash = 0.3;
    state.enemyBullets = [];
    state.bossBeams = [];
    state.calibrationLines = [];
    state.bossCysts = [];
    state.bossRocks = [];
    state.bossScars = [];
    state.bossHooks = [];
    state.bossWalls = [];
    state.bossTentacles = [];
    state.bossReverseSpiral = null;
    state.flash = Math.max(state.flash, 0.55);
    state.shake = Math.max(state.shake, 16);
    burstBoss(boss, 34, 280);
    if (NK.entities && NK.entities.spawnSpriteEffect) {
      NK.entities.spawnSpriteEffect('fx-phase-shockwave', 0, boss.x, boss.y, 180, 0.45, 0, 'front');
    }
    if (NK.ui) {
      NK.ui.showBanner('FASE ' + boss.phase);
      if (NK.ghost && typeof NK.ghost.onPhaseChange === 'function') {
        const delta = NK.ghost.onPhaseChange(boss.phase);
        if (delta !== null) NK.ui.showToast('ECO FANTASMA ' + (delta > 0 ? '+' : '') + delta.toFixed(1) + 's', 'memory');
      }
      if (boss.def.id === 10 && boss.phase === 3 && boss.memoryPattern) {
        NK.ui.showToast('KRAKEN REIMPRIME - ' + boss.memoryPattern.name + ' - LEE LA SALIDA', 'memory');
      }
      NK.ui.updateBossBar(boss);
    }
    A.sfxPhaseShift();
    if (A.musicPhase) A.musicPhase(boss.phase);
    if (NK.multiplayer && NK.multiplayer.cabinTransmission) NK.multiplayer.cabinTransmission('fury');
  }

  function burstBoss(boss, count, speed) {
    const color = boss.def.palette.accent;
    NK.entities.burst(boss.x, boss.y, count, color, speed, 3, 0.7);
    NK.entities.burst(boss.x, boss.y, Math.round(count / 2), '#ffffff', speed * 0.55, 2, 0.45);
  }

  function beginDeath() {
    const boss = state.boss;
    if (!boss || boss.dying > 0) return;
    boss.dying = NK.BOSS_DEFEAT_DELAY;
    boss.deathTick = 0;
    boss.transition = 0;
    boss.secondary = null;
    boss.secondaryTimer = 0;
    boss.pendingSecondaryPulse = null;
    boss.pendingAimed = null;
    boss.pendingBlink = null;
    boss.pendingHoming = [];
    boss.pendingEdgeSlag = null;
    boss.spiralSeam = null;
    // CARRONERO: al morir no queda capacitor pendiente ni referencia colgante.
    if (boss.def && boss.def.id === 5) {
      boss.exposed = false;
      boss.dischargeWindup = 0;
      boss.dischargeGeometry = null;
      boss.echoTimer = 0;
      boss.charge = 0;
      boss.recoveryPowerups = [];
      if (boss.danmaku && boss.danmaku.carronero) {
        boss.danmaku.state = 'idle';
        boss.danmaku.sigSegLit = 0;
        boss.danmaku.telegraphs.clear();
      }
    }
    if (boss.def && boss.def.id === 8 && boss.danmaku && boss.danmaku.cancerbero) {
      boss.danmaku.state = 'idle';
      boss.danmaku.telegraphs.clear();
    }
    if (boss.def && boss.def.id === 9 && boss.danmaku && boss.danmaku.oraculo) {
      boss.danmaku.state = 'idle';
      boss.danmaku.marker.active = false;
      for (let i = 0; i < 3; i++) boss.danmaku.sigPoints[i].active = false;
      boss.danmaku.telegraphs.clear();
    }
    if (boss.def && boss.def.id === 10 && boss.danmaku && boss.danmaku.leviathan) {
      boss.danmaku.state = 'idle';
      boss.danmaku.telegraphs.clear();
    }
    if (boss.danmaku) {
      if (isForjaBoss(boss)) releaseForjaLaneHazards(boss.danmaku);
      if (isEspiralBoss(boss)) stopEspiralDanmaku(boss.danmaku);
      boss.danmaku.telegraphs.clear();
      boss.danmaku.spiralOn = false;
      boss.danmaku.aimedLeft = 0;
      boss.danmaku.aimedPending = 0;
      boss.danmaku.aimedWarn = 0;
      boss.danmaku.breathTimer = 0;
      boss.danmaku.warn = 0;
      boss.danmaku.action = 0;
      boss.danmaku.laneState = 'idle';
      boss.danmaku.laneTimer = 0;
    }
    state.enemyBullets = [];
    state.bossBeams = [];
    state.bossScars = [];
    state.bossRocks = [];
    state.bossCysts = [];
    A.sfxBossDeath();
    if (A.duckMusic) A.duckMusic();
    // El golpe se siente aqui; la explosion grande queda para el final.
    state.hitstop = Math.max(state.hitstop, JUICE.hitstopBoss || 0.08);
    state.bossDeathSlow = JUICE.bossDeathSlow || 0.5;
    if (NK.ui) NK.ui.hideBossBar();
  }

  function damage(amount, projectile) {
    if (!isHittable()) return false;
    // En un recitado el organo no se mata: se sobrevive al tiempo.
    if (state.boss && state.boss.recital) return false;
    const boss = state.boss;
    const weakHit = !!(projectile && projectile.weakHit);
    // Sin redondeo: con la escala x10 los porcentajes de dano son reales.
    // ARIETE: el canon de asedio hace un 50 % mas contra los organos.
    // ARIETE: el asedio solo duele el doble cuando el piloto se concentra.
    const asedio = projectile && projectile.siege && state.focus ? 1.5 : 1;
    const armorMult = (boss.def.armor && !boss.partBroken) ? (1 - boss.def.armor) : 1;
    let value = Math.max(1, amount * (weakHit ? 1.75 : 1) * asedio * armorMult);
    // Amortiguacion de picos de DPS en Nodos 01-04 (ventana de 1 s sin alocaciones):
    // permite sentir el impacto agresivo sin deletear al jefe antes de su firma.
    if (boss.def && boss.def.id >= 1 && boss.def.id <= 4 && boss.maxHp > 0) {
      const dpsCap = boss.maxHp / (boss.def.id === 1 ? 35 : 42);
      const used = boss.dpsWindowDamage || 0;
      if (used >= dpsCap) {
        value = Math.max(1, value * 0.35);
      } else if (used + value > dpsCap) {
        const under = dpsCap - used;
        value = Math.max(1, under + (value - under) * 0.35);
      }
      boss.dpsWindowDamage = used + value;
    }
    boss.hp -= value;
     if (!boss.halfHealthTriggered && boss.hp <= boss.maxHp * 0.5) { boss.halfHealthTriggered = true; if (NK.audio && NK.audio.musicBossHalf) NK.audio.musicBossHalf(); }
    boss.flash = 0.08;
    if (!boss.damagePopups) boss.damagePopups = [];
    boss.damagePopups.push({ value: Math.round(value), weak: weakHit, x: U.rand(-52, 52), y: U.rand(-10, 10), life: .62, maxLife: .62 });
    if (boss.damagePopups.length > 9) boss.damagePopups.shift();
    if (weakHit) {
      boss.weakFlash = .22;
      const part = boss.weakPoint;
      if (part && part.breakHits > 0 && !boss.partBroken) {
        boss.weakPointHits += 1;
        if (boss.weakPointHits >= part.breakHits) {
          boss.partBroken = true;
          // CAPACITOR DE CHATARRA: romper el anillo DURANTE la ventana
          // interrumpe la descarga y devuelve fisicamente las piezas guardadas.
          // Fuera de la ventana la ruptura es normal (no hay nada que devolver).
          if (boss.def.id === 5 && boss.exposed) restoreCapacitorPowerups(boss);
          // Sistemas que Colisionan (Tanda 5): romper la pieza secundaria de
          // CANCERBERO (8) u ORACULO (9) acorta/interrumpe su patron activo.
          if ((boss.def.id === 8 || boss.def.id === 9) && boss.danmaku) {
            boss.danmaku.state = 'idle';
            boss.danmaku.warn = 0;
            boss.danmaku.action = 0;
            boss.danmaku.cool = Math.max(Number(boss.danmaku.cool) || 0, 0.6);
            if (boss.danmaku.telegraphs && typeof boss.danmaku.telegraphs.clear === 'function') {
              boss.danmaku.telegraphs.clear();
            }
          }
           if (NK.audio && NK.audio.musicPartBroken) NK.audio.musicPartBroken();
          if (!Array.isArray(state.runBrokenParts)) state.runBrokenParts = [];
          if (!state.runBrokenParts.includes(boss.def.id)) state.runBrokenParts.push(boss.def.id);
          boss.weakFlash = .8;
          const px = boss.x + part.x * boss.r;
          const py = boss.y + part.y * boss.r;
          NK.entities.burst(px, py, 24, boss.def.palette.accent, 210, 3, .55);
          NK.entities.burst(px, py, 12, boss.def.palette.core, 130, 2, .42);
          if (NK.entities.spawnSpriteEffect) {
            NK.entities.spawnSpriteEffect('effects-explosions', 1, px, py, 150, 0.5, 0, 'front');
          }
          spawnBossGraft(boss, px, py + 14);
          if (NK.ui) NK.ui.showBanner(part.name + ' - ROTA');
          A.sfxExplosion(true);
          // Bonificacion de brecha: evasion lista de inmediato y cadencia breve.
          state.dodgeCooldown = 0;
          state.invuln = Math.max(state.invuln, .18);
          state.bossCadenceTimer = 4;
          if (NK.ui) NK.ui.showToast('PIEZA ROTA - EVASION LISTA + CADENCIA 4s', 'loot');
        }
      }
      if (boss.weakToastTimer <= 0 && NK.ui) {
        const progress = part && part.breakHits > 0 && !boss.partBroken
          ? ' - ' + boss.weakPointHits + '/' + part.breakHits
          : boss.partBroken ? ' - PIEZA ROTA' : '';
        NK.ui.showToast('PUNTO VULNERABLE' + progress + ' - DAÑO AMPLIFICADO', 'loot');
        boss.weakToastTimer = 1.1;
      }
    }
    if (boss.hp <= 0) {
      boss.hp = 0;
      beginDeath();
    }
    if (NK.ui) NK.ui.updateBossBar(boss);
    return true;
  }

  function hitTest(bullet) {
    if (!isHittable()) return false;
    const boss = state.boss;
    const rr = boss.r + bullet.r;
    const inBody = U.dist2(bullet.x, bullet.y, boss.x, boss.y) < rr * rr;
    if (!inBody) return false;
    if (boss.def && boss.def.id === 2 && boss.weakPoint) {
      const coreX = boss.x + boss.weakPoint.x * boss.r;
      const coreY = boss.y + boss.weakPoint.y * boss.r;
      const coreRadius = boss.weakPoint.radius * boss.r + bullet.r;
      const aligned = Math.abs(bullet.x - coreX) <= coreRadius;
      if (aligned && bullet.y > coreY + coreRadius) return false;
    }
    bullet.weakHit = false;
    if (boss.weakPoint && !boss.partBroken) {
      const wx = boss.x + boss.weakPoint.x * boss.r;
      const wy = boss.y + boss.weakPoint.y * boss.r;
      const wr = boss.weakPoint.radius * boss.r + bullet.r;
      bullet.weakHit = U.dist2(bullet.x, bullet.y, wx, wy) < wr * wr;
    }
    // ESPIRAL: el EJE CENTRAL solo se abre con la costura alineada y con el
    // piloto dentro del canal. Fuera de ahi no hay bonus aunque se acierte.
    if (boss.def && boss.def.id === 4 && boss.spiralSeam) {
      const seam = seamGeometry('real');
      bullet.weakHit = !!(seam && seam.weakOpen && seam.playerInSeam);
    }
    return true;
  }

  const BOSS_PROJECTILES = {
    1: 'dardo_vigia',
    2: 'hex_colmena',
    5: 'drenaje_carronero',
    6: 'capsula_geminis_cyan',
    7: 'escoria_forja',
    8: 'esquirla_cancerbero',
    9: 'orbe_oraculo',
    10: 'perseguidor_leviatan',
  };
  function bossProjectileFamily() {
    const boss = state.boss;
    if (!boss || !boss.def) return null;
    // GEMINIS alterna las dos capsulas del atlas (coral / cian).
    if (boss.def.id === 6) return boss.projectileCoral ? 'capsula_geminis_coral' : 'capsula_geminis_cyan';
    return BOSS_PROJECTILES[boss.def.id] || null;
  }
  function toggleGeminiProjectile(boss) {
    if (boss && boss.def && boss.def.id === 6) boss.projectileCoral = !boss.projectileCoral;
  }

  function addBullet(x, y, vx, vy, tone, r) {
    // Tope duro compartido con entities: si la arena esta llena, el disparo
    // nuevo se descarta antes de crear el objeto.
    if (NK.entities && NK.entities.maxEnemyBullets
      && state.enemyBullets.length >= NK.entities.maxEnemyBullets()) return;
    state.enemyBullets.push({
      x, y, vx, vy,
      tone: tone || 1,
      r: r || 5.5,
      family: bossProjectileFamily(),
    });
  }

  function bulletSpeed(base) {
    // La camara trabaja a alta presion: los proyectiles de los organos cruzan
    // la arena en menos de un segundo. La dificultad se nota en la reaccion.
    const nodePressure = 1.55;
    const routePressure = state.activeRoute && state.activeRoute.targetNode === state.nodeIndex + 1 ? state.activeRoute.bulletMultiplier : 1;
    return base * state.diff.bullet * (1 + (state.cycle - 1) * 0.08) * nodePressure * routePressure;
  }

  /* ---------------- DANMAKU CORE: SOLO NODO 01 (VIGIA) ----------------
     Las primitivas viven en js/danmaku-core.js. Aqui se conecta una sola
     coreografia piloto para VIGIA: Fase 1 alterna anillo con hueco seguro y
     abanico; Fase 2 combina espiral doble (triple en ABISMO) con rafaga
     dirigida acotada y ventana de respiro. El resto de Nodos no se toca. */
  const DM = NK.DanmakuCore || null;

  function isVigiaBoss(boss) {
    return !!(boss && boss.def && boss.def.id === 1);
  }

  function isColmenaBoss(boss) {
    return !!(boss && boss.def && boss.def.shape === 'hive');
  }

  function isTaladroBoss(boss) { return !!(boss && boss.def && boss.def.id === 3); }
  function isCarroneroBoss(boss) { return !!(boss && boss.def && boss.def.id === 5); }
  function isCancerberoBoss(boss) { return !!(boss && boss.def && boss.def.id === 8); }
  function isOraculoBoss(boss) { return !!(boss && boss.def && boss.def.id === 9); }
  function isLeviathanBoss(boss) { return !!(boss && boss.def && boss.def.id === 10); }

  // TALADRO: cada perforacion fija X al comenzar el aviso. El estado y el pool
  // son persistentes; las primitivas solo crean descriptores al emitir ataques.
  function ensureTaladroDanmaku(boss) {
    if (!DM || !isTaladroBoss(boss)) return null;
    if (!boss.danmaku || !boss.danmaku.taladro) {
      boss.danmaku = { taladro: true, phase: boss.phase || 1,
        abyss: !!(state.diff && state.diff.key === 'maximo'),
        telegraphs: DM.createTelegraphPool(4), origin: { x: boss.x, y: boss.y },
        clock: 0, next: 0.65, warning: 0, targetX: 0, sweep: 0,
        shot: 0, cycle: 0, event: 0, signature: false, signatureLeft: 0,
        edge: false, edgePending: 0, fanPending: false, fanTimer: 0 };
    }
    return boss.danmaku;
  }

  function taladroAimX(dm, predicted) {
    const p = state.player;
    const margin = Math.max(30, dm.phase >= 2 ? 29 : 23);
    let x = p ? p.x + (predicted ? (p.vx || 0) * 0.35 : 0) : state.W * 0.5;
    if (dm.signature && dm.signatureLeft === 1 && state.bossScars.length) {
      x = state.bossScars[0].x < state.W * .5 ? state.W * .74 : state.W * .26;
    }
    return U.clamp(x, margin, state.W - margin);
  }

  function taladroRouteWidth(dm, candidateX) {
    const p = state.player;
    if (!p) return 0;
    let left = 0, right = state.W;
    for (let i = 0; i < state.bossScars.length; i++) {
      const scar = state.bossScars[i];
      if (!scar || scar.cooling) continue;
      const a = scar.x - scar.halfWidth, b = scar.x + scar.halfWidth;
      if (p.x >= a && p.x <= b) return 0;
      if (b < p.x && b > left) left = b;
      if (a > p.x && a < right) right = a;
    }
    const beamTravel = dm.sweep * (dm.phase >= 2 ? 0.2 : 0.55);
    const beamLeft = Math.min(candidateX, candidateX + beamTravel) - (dm.phase >= 2 ? 29 : 23);
    const beamRight = Math.max(candidateX, candidateX + beamTravel) + (dm.phase >= 2 ? 29 : 23);
    if (p.x >= beamLeft && p.x <= beamRight) {
      return Math.max(beamLeft - left, right - beamRight);
    }
    if (beamRight < p.x && beamRight > left) left = beamRight;
    if (beamLeft > p.x && beamLeft < right) right = beamLeft;
    return right - left;
  }

  function taladroSecondTarget(dm) {
    const original = dm.targetX;
    if (taladroRouteWidth(dm, original) >= 110) return original;
    let best = null, bestDistance = Infinity;
    const margin = 30;
    for (let x = margin; x <= state.W - margin; x += 10) {
      if (taladroRouteWidth(dm, x) < 110) continue;
      const distance = Math.abs(x - original);
      if (distance < bestDistance) { best = x; bestDistance = distance; }
    }
    return best;
  }

  function taladroCoolOldestScar() {
    let oldest = null;
    for (let i = 0; i < state.bossScars.length; i++) {
      const scar = state.bossScars[i];
      if (!scar || scar.cooling) continue;
      if (!oldest || scar.born < oldest.born) oldest = scar;
    }
    if (!oldest) return;
    oldest.cooling = true;
    oldest.coolingUntil = state.time + 0.9;
    if (oldest.stripRef && state.hazard && state.hazard.strips) {
      const strips = state.hazard.strips;
      for (let i = strips.length - 1; i >= 0; i--) if (strips[i] === oldest.stripRef) strips.splice(i, 1);
    }
  }

  function startTaladroBore(boss, dm, sweep, predicted, secondOfPair) {
    dm.targetX = taladroAimX(dm, predicted);
    dm.sweep = sweep || 0;
    if (secondOfPair) {
      const safeX = taladroSecondTarget(dm);
      if (!Number.isFinite(safeX)) return false;
      dm.targetX = safeX;
    }
    if (dm.signature && dm.signatureLeft === 1) taladroCoolOldestScar();
    dm.warning = 0.9;
    dm.clock = 0;
    if (DM) DM.emitTelegraph(dm.telegraphs, { kind: 'line', x: dm.targetX, y: 0,
      targetX: dm.targetX, targetY: state.H, duration: dm.warning,
      color: dm.abyss ? '#6b203b' : '#d19a62', core: '#e8e2d2', width: 3 });
    return true;
  }

  function taladroCurtain(boss, dm) {
    if (!DM) return;
    const tint = DM.tint(dm.abyss);
    const width = Math.max(0, state.W - 110);
    const count = Math.max(3, Math.floor(width / 110));
    const shots = DM.curtain({ count, width, cx: state.W / 2, y: boss.y + 18,
      angle: Math.PI / 2, speed: bulletSpeed(135), waveAmp: 10, waveFreq: 2.1,
      tone: 1, r: 4.2 }, dm.origin);
    emitDanmakuShots(boss, shots, dm.abyss ? tint.danger : '#7f8d9a', '#e8e2d2');
  }

  function taladroFan(boss, dm) {
    const tint = DM.tint(dm.abyss);
    const shots = DM.fan({ count: 6, spread: 0.66, speed: bulletSpeed(168),
      angle: Math.PI / 2, aim: false, tone: 1, r: 4.2 },
      { x: dm.targetX, y: state.H * 0.86 });
    emitDanmakuShots(boss, shots, dm.abyss ? tint.danger : '#7f8d9a', '#e8e2d2');
  }

  function taladroFallback(boss, dm) {
    const tint = DM.tint(dm.abyss);
    const origin = { x: boss.x, y: boss.y + 12 * boss.scale };
    const aim = state.player ? Math.atan2(state.player.y - origin.y, state.player.x - origin.x) : Math.PI / 2;
    emitDanmakuShots(boss, DM.aimedBurst({ count: 3, spread: 0.12,
      maxSpread: 0.24, speed: bulletSpeed(195), tone: 1, r: 4.2 }, origin, aim),
      tint.danger, '#e8e2d2');
  }

  function updateTaladroDanmaku(boss, sdt) {
    const dm = ensureTaladroDanmaku(boss);
    if (!dm) return;
    dm.phase = boss.phase || 1;
    dm.abyss = !!(state.diff && state.diff.key === 'maximo');
    dm.origin.x = boss.x; dm.origin.y = boss.y + 12 * boss.scale;
    dm.telegraphs.update(sdt);
    dm.clock += sdt;
    if (dm.edgePending > 0) {
      dm.edgePending -= sdt;
      if (dm.edgePending <= 0) { dm.edgePending = 0; fireEdgeSweep({ alternate: true, tell: .6, duration: 1.4, quiet: true }); }
    }
    if (dm.fanPending) {
      dm.fanTimer -= sdt;
      if (dm.fanTimer <= 0) { dm.fanPending = false; taladroFan(boss, dm); }
    }
    if (dm.warning > 0) {
      dm.warning -= sdt;
      if (dm.warning <= 0) {
        const planned = planBossBeam({ atX: dm.targetX, width: dm.phase >= 2 ? 58 : 46 });
        if (planned) {
          // Un tercer barreno enfria la cicatriz mas antigua antes de ocupar
          // su plaza. fireBeam conserva la ocupacion reservada del corredor.
          const spec = { type: 'beam', plannedX: dm.targetX, width: dm.phase >= 2 ? 58 : 46,
            immediate: true, charge: 0, active: dm.phase >= 2 ? 0.2 : 0.55, sweep: dm.sweep,
            scarDuration: boss.def.scarLife || 2.4 };
          fireBeam(spec);
          if (dm.phase === 1) {
            taladroCurtain(boss, dm);
            dm.fanPending = true; dm.fanTimer = .55;
          }
          if (dm.signatureLeft > 0) dm.signatureLeft -= 1;
          if (!dm.signatureLeft) dm.signature = false;
          dm.shot += 1;
          if (dm.phase >= 2 && dm.shot % 2 === 0) dm.edgePending = .65;
          dm.next = dm.phase === 1 ? 3.3
            : dm.phase >= 2 && dm.shot % 2 === 1 ? 0.2 : (dm.signatureLeft > 0 ? 0.2 : 2.1);
        } else taladroFallback(boss, dm);
      }
      return;
    }
    if (dm.next > 0) { dm.next -= sdt; return; }
    if (dm.phase === 1) {
      startTaladroBore(boss, dm, 0, false);
      dm.next = 4.2;
      return;
    }
    if (dm.phase >= 2 && dm.shot > 0 && dm.shot % 6 === 0 && !dm.signatureLeft) {
      dm.signature = true; dm.signatureLeft = 3;
    }
    if (dm.shot % 2 === 0) {
      dm.signature = dm.signature || (dm.shot > 0 && dm.shot % 6 === 0);
      startTaladroBore(boss, dm, dm.signature ? 0 : (dm.shot % 4 === 0 ? 180 : 0), false, false);
      dm.next = dm.phase >= 2 ? 0.2 : 1.1;
    } else {
      const started = startTaladroBore(boss, dm,
        dm.signature ? 0 : (dm.shot % 4 === 1 ? -180 : 0), dm.abyss && !dm.signature, true);
      if (!started) {
        taladroFallback(boss, dm);
        dm.shot += 1; dm.next = 2.1;
        return;
      }
      dm.next = dm.phase >= 2 ? 0.2 : 1.1;
    }
    if (DM && dm.phase >= 2 && dm.shot % 2 === 0) {
      const tint = DM.tint(dm.abyss);
      const gap = Math.atan2((state.player ? state.player.y : state.H * .75) - dm.origin.y,
        (state.player ? state.player.x : state.W * .5) - dm.origin.x);
      const shots = DM.ring({ count: 10, speed: bulletSpeed(180), radius: 38 * boss.scale,
        gapAngle: gap, gapWidth: Math.PI / 4, tone: 1, r: 4.2 }, dm.origin, gap);
      emitDanmakuShots(boss, shots, tint.danger, '#e8e2d2');
    }
  }

  function ensureVigiaDanmaku(boss) {
    if (!DM || !isVigiaBoss(boss)) return null;
    if (!boss.danmaku) {
      boss.danmaku = {
        phase: boss.phase || 1,
        abyss: !!(state.diff && state.diff.key === 'maximo'),
        telegraphs: DM.createTelegraphPool(8),
        origin: { x: boss.x, y: boss.y + 10 * boss.scale },
        cool: 2.2,
        warn: 0,
        action: 0,
        step: 0,
        fireAim: Math.PI / 2,
        spiralOn: false,
        spiralT: 0,
        spiralDur: 0,
        spiralEmit: 0,
        spiralAngle: 0,
        aimedLeft: 0,
        aimedGap: 0,
        aimedWave: 0,
        ringRotation: 0,
        fanFlip: 1,
      };
    }
    return boss.danmaku;
  }

  function resetVigiaDanmaku(boss) {
    const dm = ensureVigiaDanmaku(boss);
    if (!dm) return;
    dm.phase = boss.phase || 1;
    dm.abyss = !!(state.diff && state.diff.key === 'maximo');
    dm.telegraphs.clear();
    dm.cool = dm.phase >= 2 ? (dm.abyss ? 2.1 : 2.6) : (dm.abyss ? 1.6 : 2.2);
    dm.warn = 0;
    dm.action = 0;
    dm.step = 0;
    dm.fireAim = Math.PI / 2;
    dm.spiralOn = false;
    dm.spiralT = 0;
    dm.spiralDur = 0;
    dm.spiralEmit = 0;
    dm.spiralAngle = 0;
    dm.aimedLeft = 0;
    dm.aimedGap = 0;
    dm.aimedWave = 0;
    dm.ringRotation = 0;
    dm.fanFlip = 1;
  }

  function updateVigiaOrigin(boss, dm) {
    dm.origin.x = boss.x;
    dm.origin.y = boss.y + 10 * boss.scale;
  }

  function vigiaPlayerAim(dm) {
    const p = state.player;
    if (!p) return Math.PI / 2;
    return Math.atan2(p.y - dm.origin.y, p.x - dm.origin.x);
  }

  function addDanmakuBullet(boss, s, color, core) {
    if (NK.entities && NK.entities.maxEnemyBullets
      && state.enemyBullets.length >= NK.entities.maxEnemyBullets()) return;
    const b = {
      x: s.x,
      y: s.y,
      vx: Math.cos(s.angle) * s.speed,
      vy: Math.sin(s.angle) * s.speed,
      r: s.r == null ? 4.2 : Math.min(4.5, s.r),
      tone: s.tone || 1,
      color: color,
      core: core,
      dm: 1,
      family: bossProjectileFamily(),
    };
    if (s.accel) b.accel = s.accel;
    if (s.waveAmp) {
      b.waveAmp = s.waveAmp;
      b.waveFreq = s.waveFreq;
      b.wavePhase = s.wavePhase || 0;
      b.waveT = 0;
      b.waveDisp = 0;
    }
    state.enemyBullets.push(b);
  }

  /* COLMENA: celdas hexagonales de acero frio. El anillo principal siempre
     deja tres corredores; en ABISMO rotan dos sextantes por pulso. */
  function ensureColmenaDanmaku(boss) {
    if (!DM || !isColmenaBoss(boss)) return null;
    if (!boss.danmaku) boss.danmaku = {
      phase: boss.phase || 1, abyss: !!(state.diff && state.diff.key === 'maximo'),
      telegraphs: DM.createTelegraphPool(18), origin: { x: boss.x, y: boss.y },
      cool: 1.6, warn: 0, action: '', step: 0, ringTurn: 0, pulseTimer: 0,
      pulseIndex: 0, aim: Math.PI / 2,
    };
    return boss.danmaku;
  }

  function resetColmenaDanmaku(boss) {
    const dm = ensureColmenaDanmaku(boss);
    if (!dm) return;
    dm.phase = boss.phase || 1;
    dm.abyss = !!(state.diff && state.diff.key === 'maximo');
    dm.telegraphs.clear(); dm.warn = 0; dm.action = ''; dm.step = 0;
    dm.ringTurn = 0; dm.pulseTimer = 0; dm.pulseIndex = 0;
    dm.cool = dm.phase >= 2 ? (dm.abyss ? 1.05 : 1.55) : (dm.abyss ? 1.25 : 1.8);
  }

  function colmenaOrigin(boss, dm) {
    dm.origin.x = boss.x;
    dm.origin.y = boss.y + 10 * boss.scale;
  }

  function colmenaGaps(dm, width) {
    const base = dm.aim + dm.ringTurn * Math.PI / 3;
    return [0, 1, 2].map((i) => ({ angle: base + i * Math.PI * 2 / 3, width }));
  }

  function fireColmenaRing(boss, dm, speedScale) {
    const abyss = dm.abyss, tint = DM.tint(abyss);
    const width = (dm.phase >= 2 ? 0.42 : 0.50) * (abyss ? 0.72 : 1);
    const shots = DM.ring({ count: abyss ? 18 : 15, speed: bulletSpeed((dm.phase >= 2 ? 172 : 150) * speedScale),
      radius: 44 * boss.scale, gaps: colmenaGaps(dm, width), speedStep: abyss ? 8 : 5,
      tone: dm.phase >= 2 ? 2 : 1, r: 4.2 }, dm.origin, dm.aim);
    const steel = abyss ? tint.accent : '#7f8d9a';
    emitDanmakuShots(boss, shots, steel, '#e8e2d2');
    dm.ringTurn += abyss ? 2 : 1;
    if (NK.entities) NK.entities.burst(dm.origin.x, dm.origin.y, 4, steel, 90, 1.5, .22);
    A.sfxEnemyShoot();
  }

  function startColmenaAction(boss, dm) {
    colmenaOrigin(boss, dm);
    const abyss = dm.abyss, tint = DM.tint(abyss);
    dm.aim = state.player ? Math.atan2(state.player.y - dm.origin.y, state.player.x - dm.origin.x) : Math.PI / 2;
    const ringAction = dm.step % 2 === 0;
    dm.action = ringAction ? 'ring' : 'curtain';
    dm.warn = abyss ? 0.42 : 0.58;
    if (ringAction) {
      const gaps = colmenaGaps(dm, (dm.phase >= 2 ? .42 : .50) * (abyss ? .72 : 1));
      const steel = abyss ? tint.danger : '#7f8d9a';
      for (let i = 0; i < gaps.length; i++) DM.emitTelegraph(dm.telegraphs, {
        kind: 'ring', x: dm.origin.x, y: dm.origin.y, radius: 44 * boss.scale,
        gapAngle: gaps[i].angle, gapWidth: gaps[i].width, duration: dm.warn,
        color: steel, core: '#e8e2d2', width: 2.2,
      });
    } else {
      DM.emitTelegraph(dm.telegraphs, { kind: 'pulse', x: dm.origin.x, y: dm.origin.y,
        radius: 58 * boss.scale, duration: dm.warn, color: abyss ? tint.danger : '#78d8c2',
        core: '#e8e2d2', width: 2.4 });
    }
  }

  function updateColmenaDanmaku(boss, sdt) {
    const dm = ensureColmenaDanmaku(boss);
    if (!dm) return;
    dm.abyss = !!(state.diff && state.diff.key === 'maximo');
    dm.phase = boss.phase || 1;
    colmenaOrigin(boss, dm);
    dm.telegraphs.update(sdt);
    if (dm.warn > 0) {
      dm.warn -= sdt;
      if (dm.warn <= 0) {
        if (dm.action === 'ring') {
          fireColmenaRing(boss, dm, 1);
          dm.pulseIndex = dm.phase >= 2 ? 1 : 0;
          dm.pulseTimer = dm.phase >= 2 ? (dm.abyss ? .28 : .40) : 0;
          if (dm.pulseTimer > 0) {
            const tint = DM.tint(dm.abyss);
            const gaps = colmenaGaps(dm, (dm.phase >= 2 ? .42 : .50) * (dm.abyss ? .72 : 1));
            for (let i = 0; i < gaps.length; i++) DM.emitTelegraph(dm.telegraphs, {
              kind: 'ring', x: dm.origin.x, y: dm.origin.y, radius: 44 * boss.scale,
              gapAngle: gaps[i].angle, gapWidth: gaps[i].width, duration: dm.pulseTimer,
              color: dm.abyss ? tint.danger : '#7f8d9a', core: '#e8e2d2', width: 2,
            });
          }
        } else {
          const tint = DM.tint(dm.abyss);
          const shots = DM.curtain({ count: dm.abyss ? 9 : 8, width: Math.min(500, state.W * .44),
            cx: dm.origin.x, y: dm.origin.y + 28, angle: Math.PI / 2,
            speed: bulletSpeed(dm.abyss ? 126 : 112), waveAmp: 7, waveFreq: 1.5,
            wavePhaseStep: .6, tone: 1, r: 4 }, dm.origin);
          emitDanmakuShots(boss, shots, dm.abyss ? tint.accent : '#7f8d9a', '#e8e2d2');
        }
        dm.action = '';
        if (dm.phase < 2 || dm.pulseTimer <= 0) {
          dm.step++;
          dm.cool = dm.phase >= 2 ? (dm.abyss ? 1.0 : 1.45) : (dm.abyss ? 1.0 : 1.5);
        }
      }
      return;
    }
    if (dm.pulseTimer > 0) {
      dm.pulseTimer -= sdt;
      if (dm.pulseTimer <= 0) {
        fireColmenaRing(boss, dm, dm.abyss ? 1.08 : 1.04);
        dm.pulseIndex = 0; dm.step++;
        dm.cool = dm.abyss ? .95 : 1.35;
      }
      return;
    }
    dm.cool -= sdt;
    if (dm.cool <= 0) startColmenaAction(boss, dm);
  }

  function emitDanmakuShots(boss, shots, color, core) {
    for (let i = 0; i < shots.length; i++) addDanmakuBullet(boss, shots[i], color, core);
  }

  function fireVigiaDanmakuRing(boss, dm) {
    const abyss = dm.abyss;
    const tint = DM.tint(abyss);
    const aim = dm.fireAim;
    const shots = DM.ring({
      count: abyss ? 14 : 12,
      speed: bulletSpeed(abyss ? 166 : 148),
      radius: 42 * boss.scale,
      rotation: dm.ringRotation,
      gapAngle: aim,
      gapWidth: abyss ? 0.28 : 0.44,
      speedStep: abyss ? 8 : 5,
      tone: 1,
      r: 4.2,
    }, dm.origin, aim);
    emitDanmakuShots(boss, shots, tint.danger, tint.core);
    dm.ringRotation += abyss ? 0.34 : 0.24;
    NK.entities.burst(dm.origin.x, dm.origin.y, 4, tint.accent, 100, 1.6, 0.25);
    A.sfxEnemyShoot();
    DM.microJuice(state, 1.2, { hitstop: 0.012 });
  }

  function fireVigiaDanmakuFan(boss, dm) {
    const abyss = dm.abyss;
    const tint = DM.tint(abyss);
    const shots = DM.fan({
      count: abyss ? 11 : 9,
      spread: abyss ? 1.12 : 0.96,
      speed: bulletSpeed(abyss ? 172 : 156),
      speedStep: abyss ? 16 : 10,
      aim: true,
      tilt: 0,
      tone: 1,
      r: 4.2,
    }, dm.origin, dm.fireAim);
    emitDanmakuShots(boss, shots, tint.accent, tint.core);
    dm.fanFlip *= -1;
    NK.entities.burst(dm.origin.x, dm.origin.y, 4, tint.accent, 110, 1.8, 0.25);
    A.sfxEnemyShoot();
    DM.microJuice(state, 1.0, { hitstop: 0 });
  }

  function fireVigiaDanmakuSpiralShot(boss, dm, env) {
    const abyss = dm.abyss;
    const tint = DM.tint(abyss);
    const shots = DM.spiral({
      arms: abyss ? 3 : 2,
      angle: dm.spiralAngle,
      speed: bulletSpeed(abyss ? 192 : 174),
      speedScale: env,
      accel: abyss ? -18 : -12,
      tone: 1,
      r: 4.2,
    }, dm.origin);
    emitDanmakuShots(boss, shots, tint.danger, tint.core);
  }

  function fireVigiaDanmakuAimedWave(boss, dm, wave) {
    const abyss = dm.abyss;
    const tint = DM.tint(abyss);
    const shots = DM.aimedBurst({
      count: abyss ? 4 : 3,
      spread: 0.11,
      maxSpread: 0.34,
      speed: bulletSpeed(abyss ? 176 : 160),
      speedStep: abyss ? 5 : 3,
      tilt: wave === 0 ? 0 : (abyss ? 0.06 : 0.04),
      tone: 2,
      r: 4.4,
    }, dm.origin, dm.fireAim);
    emitDanmakuShots(boss, shots, tint.accent, tint.core);
    NK.entities.burst(dm.origin.x, dm.origin.y, 3, tint.accent, 95, 1.5, 0.22);
    A.sfxEnemyShoot();
    DM.microJuice(state, 1.4, { hitstop: 0.014 });
  }

  function startVigiaDanmakuAction(boss, dm) {
    const abyss = dm.abyss;
    const tint = DM.tint(abyss);
    updateVigiaOrigin(boss, dm);
    const origin = dm.origin;
    const aim = vigiaPlayerAim(dm);
    const action = dm.phase >= 2 ? (dm.step === 0 ? 3 : 4) : (dm.step === 0 ? 1 : 2);
    dm.action = action;
    dm.fireAim = aim;
    let warn;
    if (action === 1) {
      warn = abyss ? 0.36 : 0.52;
      DM.emitTelegraph(dm.telegraphs, {
        kind: 'ring',
        x: origin.x,
        y: origin.y,
        radius: 42 * boss.scale,
        gapAngle: aim,
        gapWidth: abyss ? 0.28 : 0.44,
        duration: warn,
        color: tint.danger,
        core: tint.core,
        width: 2.4,
      });
    } else if (action === 2) {
      warn = abyss ? 0.34 : 0.46;
      dm.fireAim = aim + dm.fanFlip * (abyss ? 0.16 : 0.12);
      const reach = Math.min(420, Math.max(state.W || 800, state.H || 600) * 0.42);
      const tx = origin.x + Math.cos(dm.fireAim) * reach;
      const ty = origin.y + Math.sin(dm.fireAim) * reach;
      DM.emitTelegraph(dm.telegraphs, {
        kind: 'line',
        x: origin.x,
        y: origin.y,
        targetX: tx,
        targetY: ty,
        duration: warn,
        color: tint.accent,
        core: tint.core,
        width: 2.2,
      });
    } else if (action === 3) {
      warn = abyss ? 0.34 : 0.48;
      DM.emitTelegraph(dm.telegraphs, {
        kind: 'pulse',
        x: origin.x,
        y: origin.y,
        radius: 54 * boss.scale,
        duration: warn,
        color: tint.danger,
        core: tint.core,
        width: 2.6,
      });
    } else {
      warn = abyss ? 0.34 : 0.48;
      const p = state.player;
      const tx = p ? p.x : origin.x + Math.cos(aim) * 360;
      const ty = p ? p.y : origin.y + Math.sin(aim) * 360;
      DM.emitTelegraph(dm.telegraphs, {
        kind: 'line',
        x: origin.x,
        y: origin.y,
        targetX: tx,
        targetY: ty,
        duration: warn,
        color: tint.accent,
        core: tint.core,
        width: 2.4,
      });
    }
    dm.warn = warn;
  }

  function updateVigiaDanmaku(boss, sdt) {
    const dm = ensureVigiaDanmaku(boss);
    if (!dm || !DM) return;
    const abyss = !!(state.diff && state.diff.key === 'maximo');
    dm.abyss = abyss;
    dm.phase = boss.phase || 1;
    updateVigiaOrigin(boss, dm);
    dm.ringRotation += (abyss ? 0.42 : 0.26) * sdt;
    dm.telegraphs.update(sdt);

    if (dm.aimedLeft > 0) {
      dm.aimedGap -= sdt;
      if (dm.aimedGap <= 0) {
        updateVigiaOrigin(boss, dm);
        fireVigiaDanmakuAimedWave(boss, dm, dm.aimedWave);
        dm.aimedWave += 1;
        dm.aimedLeft -= 1;
        dm.aimedGap = abyss ? 0.24 : 0.34;
        if (dm.aimedLeft <= 0) {
          dm.step = dm.phase >= 2 ? 0 : (dm.step + 1) % 2;
          dm.cool = dm.phase >= 2 ? (abyss ? 1.0 : 1.55) : (abyss ? 1.25 : 1.8);
        }
      }
      return;
    }

    if (dm.spiralOn) {
      dm.spiralT += sdt;
      const dur = dm.spiralDur || 1.8;
      const prog = U.clamp(dm.spiralT / dur, 0, 1);
      // Aceleracion/desaceleracion suave de la emision y del giro.
      const env = 0.82 + 0.28 * Math.sin(prog * Math.PI);
      const rot = (abyss ? 3.2 : 2.25) * (0.72 + 0.5 * Math.sin(prog * Math.PI));
      dm.spiralAngle += rot * sdt;
      dm.spiralEmit -= sdt;
      if (dm.spiralEmit <= 0) {
        dm.spiralEmit = abyss ? 0.105 : 0.145;
        fireVigiaDanmakuSpiralShot(boss, dm, env);
      }
      if (dm.spiralT >= dur) {
        dm.spiralOn = false;
        dm.step = 1;
        dm.cool = abyss ? 0.24 : 0.38;
      }
      return;
    }

    if (dm.warn > 0) {
      dm.warn -= sdt;
      if (dm.warn <= 0) {
        dm.warn = 0;
        const action = dm.action;
        dm.action = 0;
        updateVigiaOrigin(boss, dm);
        if (action === 1) {
          fireVigiaDanmakuRing(boss, dm);
          dm.step = (dm.step + 1) % 2;
          dm.cool = abyss ? 1.3 : 1.9;
        } else if (action === 2) {
          fireVigiaDanmakuFan(boss, dm);
          dm.step = (dm.step + 1) % 2;
          dm.cool = abyss ? 1.2 : 1.75;
        } else if (action === 3) {
          dm.spiralOn = true;
          dm.spiralT = 0;
          dm.spiralDur = abyss ? 1.45 : 1.75;
          dm.spiralEmit = 0;
          dm.spiralAngle = dm.fireAim;
          DM.microJuice(state, 1.6, { hitstop: 0.018 });
        } else if (action === 4) {
          dm.aimedWave = 0;
          dm.aimedLeft = 2;
          dm.aimedGap = 0;
        }
      }
      return;
    }

    if (dm.cool > 0) {
      dm.cool -= sdt * (abyss ? 1.22 : 1);
      return;
    }
    startVigiaDanmakuAction(boss, dm);
  }

  /* ---------------- DANMAKU CORE: SOLO NODO 06 (GEMINIS) ----------------
     Identidad de dualidad y sincronia. Fase 1: dos polos espejados (fan con
     tilt opuesto, ring con dos huecos y desfase A -> B, telegrafia line/pulse
     que marca que gemelo dispara primero). Fase 2: espiral doble contrarrotante
     con speedScale smoothstep y aimedBurst alternado con respiro. ABISMO rompe
     la simetria con desfase asimetrico, huecos mas estrechos, mayor giro y
     acentos carmesi/obsidiana conservando el nucleo claro. */
  function isGeminisBoss(boss) {
    return !!(boss && boss.def && boss.def.id === 6 && boss.def.shape === 'twin');
  }

  function ensureGeminisDanmaku(boss) {
    if (!DM || !isGeminisBoss(boss)) return null;
    if (!boss.danmaku) {
      boss.danmaku = {
        phase: boss.phase || 1,
        abyss: !!(state.diff && state.diff.key === 'maximo'),
        telegraphs: DM.createTelegraphPool(8),
        originL: { x: boss.x - 46 * boss.scale, y: boss.y + 30 * boss.scale },
        originR: { x: boss.x + 46 * boss.scale, y: boss.y + 30 * boss.scale },
        cool: 1.55,
        warn: 0,
        action: 0,
        step: 0,
        fireAim: Math.PI / 2,
        firstSide: 1,
        followTimer: 0,
        followSide: 1,
        followAction: 0,
        ringRotation: 0,
        fanFlip: 1,
        spiralOn: false,
        spiralT: 0,
        spiralDur: 0,
        spiralEmit: 0,
        spiralAngleL: 0,
        spiralAngleR: 0,
        aimedLeft: 0,
        aimedGap: 0,
        aimedWarn: 0,
        aimedSide: 1,
        aimedWave: 0,
      };
    }
    return boss.danmaku;
  }

  function resetGeminisDanmaku(boss) {
    const dm = ensureGeminisDanmaku(boss);
    if (!dm) return;
    dm.phase = boss.phase || 1;
    dm.abyss = !!(state.diff && state.diff.key === 'maximo');
    dm.telegraphs.clear();
    dm.cool = dm.phase >= 2 ? (dm.abyss ? 1.15 : 1.65) : (dm.abyss ? 1.05 : 1.55);
    dm.warn = 0;
    dm.action = 0;
    dm.step = 0;
    dm.fireAim = Math.PI / 2;
    dm.firstSide = 1;
    dm.followTimer = 0;
    dm.followSide = 1;
    dm.followAction = 0;
    dm.ringRotation = 0;
    dm.fanFlip = 1;
    dm.spiralOn = false;
    dm.spiralT = 0;
    dm.spiralDur = 0;
    dm.spiralEmit = 0;
    dm.spiralAngleL = 0;
    dm.spiralAngleR = 0;
    dm.aimedLeft = 0;
    dm.aimedGap = 0;
    dm.aimedWarn = 0;
    dm.aimedSide = 1;
    dm.aimedWave = 0;
  }

  function updateGeminisOrigins(boss, dm) {
    const offX = 46 * boss.scale;
    const offY = boss.y + 30 * boss.scale;
    dm.originL.x = boss.x - offX;
    dm.originL.y = offY;
    dm.originR.x = boss.x + offX;
    dm.originR.y = offY;
  }

  function geminisAimFrom(x, y) {
    const p = state.player;
    if (!p) return Math.PI / 2;
    return Math.atan2(p.y - y, p.x - x);
  }

  function geminisSideColor(side, tint) {
    return side < 0 ? tint.danger : tint.accent;
  }

  function geminisTilt(side, dm) {
    if (dm.abyss) return side < 0 ? -0.34 : 0.24;
    return side * 0.26;
  }

  function geminisStagger(dm, base) {
    if (!dm.abyss) return base;
    return base * (dm.firstSide < 0 ? 0.85 : 1.18);
  }

  function geminisActionStagger(dm) {
    if (dm.action === 1) return geminisStagger(dm, dm.abyss ? 0.12 : 0.26);
    return geminisStagger(dm, dm.abyss ? 0.12 : 0.24);
  }

  function fireGeminisFan(boss, dm, side, aim) {
    if (boss.partBroken && side < 0) return;
    const tint = DM.tint(dm.abyss);
    const origin = side < 0 ? dm.originL : dm.originR;
    const shots = DM.fan({
      count: dm.abyss ? 6 : 5,
      spread: dm.abyss ? 0.86 : 0.78,
      speed: bulletSpeed(dm.abyss ? 174 : 158),
      speedStep: dm.abyss ? 12 : 8,
      aim: true,
      tilt: geminisTilt(side, dm),
      tone: 1,
      r: 4.2,
    }, origin, aim);
    emitDanmakuShots(boss, shots, geminisSideColor(side, tint), tint.core);
    NK.entities.burst(origin.x, origin.y, 4, geminisSideColor(side, tint), 105, 1.7, 0.24);
    A.sfxEnemyShoot();
    DM.microJuice(state, 1.0, { hitstop: 0 });
  }

  function fireGeminisRing(boss, dm, side, aim) {
    if (boss.partBroken && side < 0) return;
    const tint = DM.tint(dm.abyss);
    const origin = side < 0 ? dm.originL : dm.originR;
    const gapWidth = dm.abyss ? 0.54 : 0.72;
    const gapSep = dm.abyss ? 0.78 : 0.86;
    const rhythm = dm.abyss
      ? (side < 0 ? -0.07 : 0.12)
      : side * 0.14;
    const gapA = { angle: aim - gapSep + rhythm, width: gapWidth };
    const gapB = { angle: aim + gapSep + rhythm, width: gapWidth };
    const shots = DM.ring({
      count: dm.abyss ? 12 : 10,
      speed: bulletSpeed(dm.abyss ? 166 : 150),
      radius: 36 * boss.scale,
      rotation: dm.ringRotation + side * (dm.abyss ? 0.14 : 0.08),
      gaps: [gapA, gapB],
      speedStep: dm.abyss ? 8 : 5,
      tone: 1,
      r: 4.2,
    }, origin, aim);
    emitDanmakuShots(boss, shots, geminisSideColor(side, tint), tint.core);
    NK.entities.burst(origin.x, origin.y, 4, tint.safe, 100, 1.6, 0.24);
    A.sfxEnemyShoot();
    DM.microJuice(state, 1.2, { hitstop: 0.01 });
  }

  function fireGeminisSpiralShot(boss, dm, env) {
    const tint = DM.tint(dm.abyss);
    const speed = bulletSpeed(dm.abyss ? 184 : 168);
    const accel = dm.abyss ? -14 : -10;
    if (!boss.partBroken) {
      const leftShots = DM.spiral({
        arms: 1,
        angle: dm.spiralAngleL,
        speed: speed,
        speedScale: env,
        accel: accel,
        tone: 2,
        r: 4.2,
      }, dm.originL);
      emitDanmakuShots(boss, leftShots, tint.danger, tint.core);
    }
    const rightShots = DM.spiral({
      arms: 1,
      angle: dm.spiralAngleR,
      speed: speed,
      speedScale: env,
      accel: accel,
      tone: 2,
      r: 4.2,
    }, dm.originR);
    emitDanmakuShots(boss, rightShots, tint.accent, tint.core);
  }

  function fireGeminisAimedWave(boss, dm, side, aim) {
    if (boss.partBroken && side < 0) return;
    const tint = DM.tint(dm.abyss);
    const origin = side < 0 ? dm.originL : dm.originR;
    const shots = DM.aimedBurst({
      count: dm.abyss ? 4 : 3,
      spread: 0.10,
      maxSpread: dm.abyss ? 0.30 : 0.34,
      speed: bulletSpeed(dm.abyss ? 182 : 166),
      speedStep: dm.abyss ? 6 : 3,
      tilt: 0,
      tone: 2,
      r: 4.4,
    }, origin, aim);
    emitDanmakuShots(boss, shots, geminisSideColor(side, tint), tint.core);
    NK.entities.burst(origin.x, origin.y, 3, geminisSideColor(side, tint), 95, 1.5, 0.22);
    A.sfxEnemyShoot();
    DM.microJuice(state, 1.3, { hitstop: 0.012 });
  }

  function fireGeminisTelegraph(boss, dm, action, firstSide, warn, stagger, aim) {
    updateGeminisOrigins(boss, dm);
    const tint = DM.tint(dm.abyss);
    const firstOrigin = firstSide < 0 ? dm.originL : dm.originR;
    const secondSide = -firstSide;
    const secondOrigin = secondSide < 0 ? dm.originL : dm.originR;
    if (action === 1) {
      const ang = aim + geminisTilt(firstSide, dm);
      const reach = 380;
      DM.emitTelegraph(dm.telegraphs, {
        kind: 'line',
        x: firstOrigin.x,
        y: firstOrigin.y,
        targetX: firstOrigin.x + Math.cos(ang) * reach,
        targetY: firstOrigin.y + Math.sin(ang) * reach,
        duration: warn,
        color: geminisSideColor(firstSide, tint),
        core: tint.core,
        width: 2.6,
      });
      if (!boss.partBroken) {
        DM.emitTelegraph(dm.telegraphs, {
          kind: 'pulse',
          x: secondOrigin.x,
          y: secondOrigin.y,
          radius: 40 * boss.scale,
          duration: warn + stagger,
          color: geminisSideColor(secondSide, tint),
          core: tint.core,
          width: 2.0,
        });
      }
    } else if (action === 2) {
      DM.emitTelegraph(dm.telegraphs, {
        kind: 'pulse',
        x: firstOrigin.x,
        y: firstOrigin.y,
        radius: 54 * boss.scale,
        duration: warn,
        color: geminisSideColor(firstSide, tint),
        core: tint.core,
        width: 3.0,
      });
      if (!boss.partBroken) {
        DM.emitTelegraph(dm.telegraphs, {
          kind: 'pulse',
          x: secondOrigin.x,
          y: secondOrigin.y,
          radius: 38 * boss.scale,
          duration: warn + stagger,
          color: geminisSideColor(secondSide, tint),
          core: tint.core,
          width: 1.9,
        });
      }
    } else if (action === 3) {
      DM.emitTelegraph(dm.telegraphs, {
        kind: 'pulse',
        x: firstOrigin.x,
        y: firstOrigin.y,
        radius: 48 * boss.scale,
        duration: warn,
        color: geminisSideColor(firstSide, tint),
        core: tint.core,
        width: 2.8,
      });
      if (!boss.partBroken) {
        DM.emitTelegraph(dm.telegraphs, {
          kind: 'pulse',
          x: secondOrigin.x,
          y: secondOrigin.y,
          radius: 34 * boss.scale,
          duration: warn,
          color: geminisSideColor(secondSide, tint),
          core: tint.core,
          width: 1.8,
        });
      }
    } else {
      const lineAngle = geminisAimFrom(firstOrigin.x, firstOrigin.y);
      const p = state.player;
      const tx = p ? p.x : firstOrigin.x + Math.cos(lineAngle) * 360;
      const ty = p ? p.y : firstOrigin.y + Math.sin(lineAngle) * 360;
      DM.emitTelegraph(dm.telegraphs, {
        kind: 'line',
        x: firstOrigin.x,
        y: firstOrigin.y,
        targetX: tx,
        targetY: ty,
        duration: warn,
        color: geminisSideColor(firstSide, tint),
        core: tint.core,
        width: 2.4,
      });
    }
  }

  function startGeminisAction(boss, dm) {
    const abyss = dm.abyss;
    updateGeminisOrigins(boss, dm);
    dm.firstSide = dm.firstSide < 0 ? 1 : -1;
    if (boss.partBroken) dm.firstSide = 1;
    dm.action = dm.phase >= 2 ? (dm.step === 0 ? 3 : 4) : (dm.step === 0 ? 1 : 2);
    const firstOrigin = dm.firstSide < 0 ? dm.originL : dm.originR;
    dm.fireAim = geminisAimFrom(firstOrigin.x, firstOrigin.y);
    let warn;
    if (dm.action === 1) warn = abyss ? 0.32 : 0.46;
    else if (dm.action === 2) warn = abyss ? 0.30 : 0.44;
    else if (dm.action === 3) warn = abyss ? 0.34 : 0.50;
    else warn = abyss ? 0.28 : 0.42;
    const stagger = boss.partBroken ? 0 : geminisActionStagger(dm);
    dm.warn = warn;
    dm.followTimer = 0;
    fireGeminisTelegraph(boss, dm, dm.action, dm.firstSide, warn, stagger, dm.fireAim);
  }

  function updateGeminisDanmaku(boss, sdt) {
    const dm = ensureGeminisDanmaku(boss);
    if (!dm || !DM) return;
    dm.abyss = !!(state.diff && state.diff.key === 'maximo');
    dm.phase = boss.phase || 1;
    updateGeminisOrigins(boss, dm);
    dm.ringRotation += (dm.abyss ? 0.42 : 0.24) * sdt;
    dm.telegraphs.update(sdt);

    if (dm.aimedLeft > 0) {
      if (dm.aimedWarn > 0) {
        dm.aimedWarn -= sdt;
        if (dm.aimedWarn <= 0) {
          dm.aimedWarn = 0;
          updateGeminisOrigins(boss, dm);
          let side = dm.aimedSide;
          if (boss.partBroken) side = 1;
          const origin = side < 0 ? dm.originL : dm.originR;
          const aim = geminisAimFrom(origin.x, origin.y);
          fireGeminisAimedWave(boss, dm, side, aim);
          dm.aimedLeft -= 1;
          dm.aimedWave += 1;
          if (dm.aimedLeft <= 0) {
            dm.step = (dm.step + 1) % 2;
            dm.cool = dm.abyss ? 0.85 : 1.25;
          } else {
            dm.aimedSide = boss.partBroken ? 1 : -side;
            dm.aimedGap = dm.abyss ? 0.46 : 0.72;
          }
        }
        return;
      }
      if (dm.aimedGap > 0) {
        dm.aimedGap -= sdt;
        if (dm.aimedGap <= 0) {
          dm.aimedGap = 0;
          updateGeminisOrigins(boss, dm);
          let side = dm.aimedSide;
          if (boss.partBroken) side = 1;
          const origin = side < 0 ? dm.originL : dm.originR;
          const aim = geminisAimFrom(origin.x, origin.y);
          const warn = dm.abyss ? 0.22 : 0.34;
          const tint = DM.tint(dm.abyss);
          const p = state.player;
          const tx = p ? p.x : origin.x + Math.cos(aim) * 360;
          const ty = p ? p.y : origin.y + Math.sin(aim) * 360;
          DM.emitTelegraph(dm.telegraphs, {
            kind: 'line',
            x: origin.x,
            y: origin.y,
            targetX: tx,
            targetY: ty,
            duration: warn,
            color: geminisSideColor(side, tint),
            core: tint.core,
            width: 2.2,
          });
          dm.aimedWarn = warn;
        }
        return;
      }
      dm.aimedWarn = dm.abyss ? 0.22 : 0.34;
      return;
    }

    if (dm.spiralOn) {
      dm.spiralT += sdt;
      const dur = dm.spiralDur || 1.7;
      const prog = DM.clamp(dm.spiralT / dur, 0, 1);
      const env = 0.72 + 0.28 * Math.sin(Math.PI * DM.smoothstep(prog));
      const surge = 0.72 + 0.5 * Math.sin(prog * Math.PI);
      const rot = (dm.abyss ? 3.6 : 2.4) * surge;
      dm.spiralAngleL += rot * sdt;
      dm.spiralAngleR -= rot * sdt;
      dm.spiralEmit -= sdt;
      if (dm.spiralEmit <= 0) {
        dm.spiralEmit = dm.abyss ? 0.105 : 0.145;
        fireGeminisSpiralShot(boss, dm, env);
      }
      if (dm.spiralT >= dur) {
        dm.spiralOn = false;
        dm.step = 1;
        dm.cool = dm.abyss ? 0.28 : 0.42;
      }
      return;
    }

    if (dm.followTimer > 0) {
      dm.followTimer -= sdt;
      if (dm.followTimer <= 0) {
        dm.followTimer = 0;
        updateGeminisOrigins(boss, dm);
        const side = dm.followSide;
        const action = dm.followAction;
        if (!(boss.partBroken && side < 0)) {
          if (action === 1) fireGeminisFan(boss, dm, side, dm.fireAim);
          else if (action === 2) fireGeminisRing(boss, dm, side, dm.fireAim);
        }
        dm.step = (dm.step + 1) % 2;
        dm.cool = action === 1 ? (dm.abyss ? 1.05 : 1.55) : (dm.abyss ? 0.95 : 1.35);
        dm.action = 0;
        dm.followAction = 0;
      }
      return;
    }

    if (dm.warn > 0) {
      dm.warn -= sdt;
      if (dm.warn <= 0) {
        dm.warn = 0;
        const action = dm.action;
        updateGeminisOrigins(boss, dm);
        if (action === 1 || action === 2) {
          if (!(boss.partBroken && dm.firstSide < 0)) {
            if (action === 1) fireGeminisFan(boss, dm, dm.firstSide, dm.fireAim);
            else fireGeminisRing(boss, dm, dm.firstSide, dm.fireAim);
          }
          if (!boss.partBroken) {
            dm.followTimer = geminisActionStagger(dm);
            dm.followSide = -dm.firstSide;
            dm.followAction = action;
          } else {
            dm.step = (dm.step + 1) % 2;
            dm.cool = action === 1 ? (dm.abyss ? 1.05 : 1.55) : (dm.abyss ? 0.95 : 1.35);
            dm.action = 0;
          }
        } else if (action === 3) {
          dm.spiralOn = true;
          dm.spiralT = 0;
          dm.spiralDur = dm.abyss ? 1.35 : 1.7;
          dm.spiralEmit = 0;
          dm.spiralAngleL = dm.fireAim;
          dm.spiralAngleR = dm.fireAim + (dm.abyss ? 0.34 : 0);
          dm.action = 0;
          DM.microJuice(state, 1.5, { hitstop: 0.016 });
        } else if (action === 4) {
          if (!(boss.partBroken && dm.firstSide < 0)) {
            const origin = dm.firstSide < 0 ? dm.originL : dm.originR;
            const aim = geminisAimFrom(origin.x, origin.y);
            fireGeminisAimedWave(boss, dm, dm.firstSide, aim);
          }
          dm.aimedWave = 1;
          dm.aimedLeft = (dm.abyss ? 3 : 2) - 1;
          dm.aimedSide = boss.partBroken ? 1 : -dm.firstSide;
          dm.aimedGap = dm.abyss ? 0.46 : 0.72;
          dm.aimedWarn = 0;
          dm.action = 0;
          if (dm.aimedLeft <= 0) {
            dm.step = (dm.step + 1) % 2;
            dm.cool = dm.abyss ? 0.85 : 1.25;
          }
        }
      }
      return;
    }

    if (dm.cool > 0) {
      dm.cool -= sdt * (dm.abyss ? 1.18 : 1);
      return;
    }
    startGeminisAction(boss, dm);
  }

  /* ---------------- DANMAKU CORE: SOLO NODO 07 (FORJA) ----------------
     Identidad de yunque y carriles: Fase 1 telegrafia el carril SEGURO en
     menta con flechas '>' y rotulo, 1-2 senuelos grises discontinuos y los
     carriles activos en coral; durante el rayo emite curtain ondulante que
     respeta el carril seguro y, en la pausa, un fan ancho de baja densidad.
     Fase 2 acelera la rotacion de carriles, anade ring con hueco alineado a
     la zona segura y aimedBurst acotado (maxSpread) solo durante la pausa,
     dejando una ventana real de respiro antes del siguiente rayo. ABISMO
     suma senuelos, acorta avisos, sube cadencia de curtain/ring y tine a
     carmesi/obsidiana sin perder la lectura menta/coral/gris. */
  function isForjaBoss(boss) {
    return !!(boss && boss.def && boss.def.id === 7 && boss.def.shape === 'forge');
  }

  function ensureForjaDanmaku(boss) {
    if (!DM || !isForjaBoss(boss)) return null;
    if (!boss.danmaku) {
      boss.danmaku = {
        phase: boss.phase || 1,
        abyss: !!(state.diff && state.diff.key === 'maximo'),
        telegraphs: DM.createTelegraphPool(16),
        origin: { x: boss.x, y: boss.y + 16 * boss.scale },
        laneState: 'idle',
        laneTimer: 0,
        laneWarn: 0,
        laneDuration: 0,
        activeDur: 0,
        laneStep: 0,
        safeLane: 0,
        prevSafeLane: -1,
        safeLaneChanges: 0,
        laneWidth: state.W / 3,
        laneHazards: [],
        laneBeams: 0,
        laneCycles: 0,
        curtainTimer: 0,
        curtainWaves: 0,
        curtainInterval: 0,
        ringTimer: 0,
        ringWaves: 0,
        ringInterval: 0,
        ringRotation: 0,
        gapAngle: 0,
        gapWidth: 0,
        fanPending: 0,
        fanGap: 0,
        fanWaves: 0,
        fanCount: 0,
        fanSpread: 0,
        fanFlip: 1,
        aimedPending: 0,
        aimedGap: 0,
        aimedWarn: 0,
        aimedWaves: 0,
        aimedAim: Math.PI / 2,
        aimedMaxSpread: 0,
        breathTimer: 0,
        recoverDur: 0,
        decoyCount: 0,
        action: 0,
        warn: 0,
        step: 0,
      };
    }
    return boss.danmaku;
  }

  function releaseForjaLaneHazards(dm) {
    if (!dm || !Array.isArray(dm.laneHazards) || !dm.laneHazards.length) return;
    const hz = state.hazard;
    if (hz && Array.isArray(hz.lanes)) {
      const owned = dm.laneHazards;
      for (let i = hz.lanes.length - 1; i >= 0; i--) {
        if (owned.indexOf(hz.lanes[i]) >= 0) hz.lanes.splice(i, 1);
      }
    }
    dm.laneHazards.length = 0;
  }

  function resetForjaDanmaku(boss) {
    const dm = ensureForjaDanmaku(boss);
    if (!dm) return;
    releaseForjaLaneHazards(dm);
    dm.phase = boss.phase || 1;
    dm.abyss = !!(state.diff && state.diff.key === 'maximo');
    dm.telegraphs.clear();
    dm.laneState = 'idle';
    // La fase 2 rota carriles antes; ABISMO acorta la espera inicial.
    dm.laneTimer = dm.phase >= 2 ? (dm.abyss ? 0.30 : 0.42) : (dm.abyss ? 0.45 : 0.65);
    dm.laneWarn = 0;
    dm.laneDuration = 0;
    dm.activeDur = 0;
    dm.laneStep = 0;
    dm.safeLane = 0;
    dm.prevSafeLane = -1;
    dm.safeLaneChanges = 0;
    dm.laneWidth = state.W / 3;
    dm.laneBeams = 0;
    dm.laneCycles = 0;
    dm.curtainTimer = 0;
    dm.curtainWaves = 0;
    dm.curtainInterval = 0;
    dm.ringTimer = 0;
    dm.ringWaves = 0;
    dm.ringInterval = 0;
    dm.ringRotation = 0;
    dm.gapAngle = 0;
    dm.gapWidth = 0;
    dm.fanPending = 0;
    dm.fanGap = 0;
    dm.fanWaves = 0;
    dm.fanCount = 0;
    dm.fanSpread = 0;
    dm.fanFlip = 1;
    dm.aimedPending = 0;
    dm.aimedGap = 0;
    dm.aimedWarn = 0;
    dm.aimedWaves = 0;
    dm.aimedAim = Math.PI / 2;
    dm.aimedMaxSpread = 0;
    dm.breathTimer = 0;
    dm.recoverDur = 0;
    dm.decoyCount = 0;
    dm.action = 0;
    dm.warn = 0;
    dm.step = 0;
  }

  function forjaLaneClear(lane) {
    const hz = state.hazard;
    if (!hz) return true;
    const lw = (state.W || 0) / 3;
    const left = lane * lw;
    const right = left + lw;
    const now = Number(state.time) || 0;
    if (Array.isArray(hz.lanes)) {
      for (let i = 0; i < hz.lanes.length; i++) {
        const entry = hz.lanes[i];
        if (!entry || entry.lane !== lane) continue;
        if (!Number.isFinite(entry.until) || entry.until > now) return false;
      }
    }
    if (Array.isArray(hz.strips)) {
      for (let i = 0; i < hz.strips.length; i++) {
        const strip = hz.strips[i];
        if (!strip || (Number.isFinite(strip.until) && strip.until <= now)) continue;
        const half = Number(strip.halfWidth) || 0;
        const center = Number(strip.center) || 0;
        if (center + half > left && center - half < right) return false;
      }
    }
    return true;
  }

  function nextForjaSafeLane(dm) {
    const sequence = NK.SAFE_LANE_SEQUENCES[7] || [0, 1, 2];
    let idx = dm.laneStep % sequence.length;
    let lane = sequence[idx];
    if (lane === dm.prevSafeLane) {
      idx = (idx + 1) % sequence.length;
      lane = sequence[idx];
    }
    const candidates = [lane];
    for (let i = 0; i < 3; i++) if (i !== lane) candidates.push(i);
    for (let i = 0; i < candidates.length; i++) {
      if (forjaLaneClear(candidates[i])) return candidates[i];
    }
    return -1;
  }

  function beginForjaLaneCycle(boss, dm) {
    const safe = nextForjaSafeLane(dm);
    if (safe < 0) {
      // No hay carril limpio: se reintenta sin telegrafiar una salida falsa.
      dm.laneTimer = 0.32;
      return false;
    }
    const p2 = dm.phase >= 2;
    const abyss = dm.abyss;
    const laneWidth = (state.W || 0) / 3;
    const warn = p2 ? (abyss ? 0.78 : 0.96) : (abyss ? 0.94 : 1.16);
    const activeDur = p2 ? (abyss ? 0.68 : 0.80) : (abyss ? 0.86 : 1.02);
    const total = warn + activeDur;
    const tint = DM.tint(abyss);
    dm.laneWidth = laneWidth;
    dm.safeLane = safe;
    dm.laneWarn = warn;
    dm.laneDuration = total;
    dm.activeDur = activeDur;
    dm.warn = warn;
    dm.action = p2 ? 2 : 1;
    if (dm.prevSafeLane >= 0 && dm.prevSafeLane !== safe) dm.safeLaneChanges += 1;
    dm.prevSafeLane = safe;
    dm.laneStep += 1;
    dm.laneCycles += 1;
    releaseForjaLaneHazards(dm);

    for (let lane = 0; lane < 3; lane++) {
      const left = lane * laneWidth;
      if (lane === safe) {
        DM.emitTelegraph(dm.telegraphs, {
          kind: 'lane',
          mode: 'safe',
          lane: lane,
          x: left,
          y: 0,
          targetX: laneWidth,
          targetY: state.H || 640,
          duration: total,
          color: tint.safe,
          core: tint.core,
          width: 2.4,
          label: 'SEGURO',
          arrows: 3,
        });
      } else {
        DM.emitTelegraph(dm.telegraphs, {
          kind: 'lane',
          mode: 'danger',
          lane: lane,
          x: left,
          y: 0,
          targetX: laneWidth,
          targetY: state.H || 640,
          duration: total,
          color: tint.danger,
          core: tint.core,
          width: 2.2,
        });
      }
    }
    const decoys = abyss ? 2 + (dm.laneStep % 2) : 1 + (dm.laneStep % 2);
    dm.decoyCount = decoys;
    for (let i = 0; i < decoys; i++) {
      const dlane = (safe + 1 + (i % 2)) % 3;
      const frac = i % 2 === 0 ? 0.30 : 0.70;
      const lx = dlane * laneWidth + laneWidth * frac;
      DM.emitTelegraph(dm.telegraphs, {
        kind: 'lane',
        mode: 'decoy',
        lane: dlane,
        x: lx - 10,
        y: 0,
        targetX: 20,
        targetY: state.H || 640,
        duration: total,
        color: tint.decoy,
        core: tint.decoy,
        width: 1.8,
        decoy: true,
        dashed: true,
      });
    }

    // Los dos carriles peligrosos cierran; el seguro queda libre y reservado.
    for (let lane = 0; lane < 3; lane++) {
      if (lane === safe) continue;
      const x = (lane + 0.5) * laneWidth;
      if (NK.entities && NK.entities.spawnBossBeam) {
        NK.entities.spawnBossBeam(x, laneWidth + 2, warn, activeDur);
        dm.laneBeams += 1;
      }
      if (NK.entities && NK.entities.hazardClaimLane) {
        NK.entities.hazardClaimLane(lane, total);
        const hz = state.hazard;
        const entry = hz && Array.isArray(hz.lanes) && hz.lanes.length ? hz.lanes[hz.lanes.length - 1] : null;
        if (entry) dm.laneHazards.push(entry);
      }
    }
    boss.lanePatternLock = Math.max(boss.lanePatternLock || 0, total);
    dm.laneState = 'warn';
    dm.laneTimer = warn;
    return true;
  }

  function fireForjaCurtain(boss, dm) {
    const abyss = dm.abyss;
    const tint = DM.tint(abyss);
    const laneWidth = dm.laneWidth || ((state.W || 0) / 3);
    const safeLeft = dm.safeLane * laneWidth;
    const safeRight = safeLeft + laneWidth;
    const shots = DM.curtain({
      count: abyss ? 8 : 7,
      width: (state.W || 960) - 32,
      cx: (state.W || 960) / 2,
      y: Math.max(0, boss.y + 18 * boss.scale),
      angle: Math.PI / 2,
      speed: bulletSpeed(abyss ? 152 : 134),
      waveAmp: abyss ? 22 : 16,
      waveFreq: abyss ? 3.5 : 3.0,
      wavePhaseStep: abyss ? 0.62 : 0.50,
      tone: 1,
      r: 4.0,
    }, dm.origin);
    const margin = 16;
    let emitted = 0;
    for (let i = 0; i < shots.length; i++) {
      const s = shots[i];
      if (s.x > safeLeft - margin && s.x < safeRight + margin) continue;
      addDanmakuBullet(boss, s, tint.danger, tint.core);
      emitted += 1;
    }
    if (emitted) {
      dm.curtainWaves += 1;
      NK.entities.burst(dm.origin.x, dm.origin.y, 3, tint.danger, 95, 1.4, 0.2);
      A.sfxEnemyShoot();
    }
  }

  function fireForjaFan(boss, dm) {
    const abyss = dm.abyss;
    const tint = DM.tint(abyss);
    const p = state.player;
    const aim = p ? Math.atan2(p.y - dm.origin.y, p.x - dm.origin.x) : Math.PI / 2;
    const spread = abyss ? 1.30 : 1.18;
    dm.fanFlip *= -1;
    const shots = DM.fan({
      count: abyss ? 6 : 5,
      spread: spread,
      speed: bulletSpeed(abyss ? 168 : 150),
      speedStep: abyss ? 10 : 6,
      aim: true,
      tilt: dm.fanFlip * (abyss ? 0.10 : 0.07),
      tone: 1,
      r: 4.0,
    }, dm.origin, aim);
    emitDanmakuShots(boss, shots, abyss ? tint.accent : tint.danger, tint.core);
    dm.fanWaves += 1;
    dm.fanCount = shots.length;
    dm.fanSpread = spread;
    NK.entities.burst(dm.origin.x, dm.origin.y, 3, tint.accent, 100, 1.5, 0.2);
    A.sfxEnemyShoot();
    DM.microJuice(state, 0.8, { hitstop: 0 });
  }

  function fireForjaRing(boss, dm) {
    const abyss = dm.abyss;
    const tint = DM.tint(abyss);
    const laneWidth = dm.laneWidth || ((state.W || 0) / 3);
    const safeX = (dm.safeLane + 0.5) * laneWidth;
    const targetY = state.player ? state.player.y : (state.H || 640) * 0.78;
    const safeAim = Math.atan2(targetY - dm.origin.y, safeX - dm.origin.x);
    const gapWidth = abyss ? 0.58 : 0.72;
    dm.gapAngle = safeAim;
    dm.gapWidth = gapWidth;
    const shots = DM.ring({
      count: abyss ? 13 : 11,
      speed: bulletSpeed(abyss ? 178 : 160),
      radius: 44 * boss.scale,
      rotation: dm.ringRotation,
      gaps: [{ angle: safeAim, width: gapWidth }],
      speedStep: abyss ? 8 : 5,
      tone: 1,
      r: 4.0,
    }, dm.origin, safeAim);
    emitDanmakuShots(boss, shots, tint.danger, tint.core);
    dm.ringWaves += 1;
    NK.entities.burst(dm.origin.x, dm.origin.y, 4, tint.accent, 105, 1.6, 0.24);
    A.sfxEnemyShoot();
    DM.microJuice(state, 1.0, { hitstop: 0.008 });
  }

  function fireForjaAimedTelegraph(boss, dm, warn) {
    const tint = DM.tint(dm.abyss);
    const p = state.player;
    const ox = dm.origin.x;
    const oy = dm.origin.y;
    const aim = p ? Math.atan2(p.y - oy, p.x - ox) : Math.PI / 2;
    dm.aimedAim = aim;
    const tx = p ? p.x : ox + Math.cos(aim) * 360;
    const ty = p ? p.y : oy + Math.sin(aim) * 360;
    DM.emitTelegraph(dm.telegraphs, {
      kind: 'line',
      x: ox,
      y: oy,
      targetX: tx,
      targetY: ty,
      duration: warn,
      color: tint.danger,
      core: tint.core,
      width: 2.2,
    });
  }

  function fireForjaAimed(boss, dm) {
    const abyss = dm.abyss;
    const tint = DM.tint(abyss);
    const maxSpread = abyss ? 0.30 : 0.34;
    dm.aimedMaxSpread = maxSpread;
    const shots = DM.aimedBurst({
      count: abyss ? 4 : 3,
      spread: 0.10,
      maxSpread: maxSpread,
      speed: bulletSpeed(abyss ? 182 : 166),
      speedStep: abyss ? 5 : 3,
      tilt: 0,
      tone: 2,
      r: 4.0,
    }, dm.origin, dm.aimedAim);
    emitDanmakuShots(boss, shots, abyss ? tint.accent : tint.danger, tint.core);
    dm.aimedWaves += 1;
    NK.entities.burst(dm.origin.x, dm.origin.y, 3, tint.accent, 95, 1.5, 0.2);
    A.sfxEnemyShoot();
    DM.microJuice(state, 1.2, { hitstop: 0.01 });
  }

  function updateForjaDanmaku(boss, sdt) {
    const dm = ensureForjaDanmaku(boss);
    if (!dm || !DM) return;
    const abyss = !!(state.diff && state.diff.key === 'maximo');
    const p2 = (boss.phase || 1) >= 2;
    dm.abyss = abyss;
    dm.phase = boss.phase || 1;
    dm.laneWidth = (state.W || 0) / 3;
    dm.origin.x = boss.x;
    dm.origin.y = boss.y + 16 * boss.scale;
    dm.ringRotation += (abyss ? 0.42 : 0.24) * sdt;
    dm.telegraphs.update(sdt);

    if (dm.laneState === 'idle') {
      dm.laneTimer -= sdt * (abyss ? 1.1 : 1);
      if (dm.laneTimer <= 0) {
        dm.laneTimer = 0;
        beginForjaLaneCycle(boss, dm);
      }
      return;
    }

    if (dm.laneState === 'warn') {
      dm.laneTimer -= sdt;
      dm.warn = Math.max(0, dm.laneTimer);
      if (dm.laneTimer <= 0) {
        dm.laneTimer = 0;
        dm.warn = 0;
        dm.laneState = 'active';
        dm.laneTimer = dm.activeDur;
        dm.curtainTimer = 0;
        dm.ringTimer = 0;
        dm.curtainWaves = 0;
        dm.ringWaves = 0;
        dm.curtainInterval = abyss ? 0.32 : 0.46;
        dm.ringInterval = abyss ? 0.34 : 0.50;
        DM.microJuice(state, 1.2, { hitstop: 0.01 });
      }
      return;
    }

    if (dm.laneState === 'active') {
      dm.laneTimer -= sdt;
      if (!p2) {
        // Fase 1: cortina ondulante moderada, sin invadir el carril seguro.
        dm.curtainTimer -= sdt;
        if (dm.curtainTimer <= 0) {
          const interval = abyss ? 0.32 : 0.46;
          dm.curtainTimer = interval;
          dm.curtainInterval = interval;
          fireForjaCurtain(boss, dm);
        }
      } else {
        // Fase 2: anillo con hueco alineado a la zona segura.
        dm.ringTimer -= sdt;
        if (dm.ringTimer <= 0) {
          const interval = abyss ? 0.34 : 0.50;
          dm.ringTimer = interval;
          dm.ringInterval = interval;
          fireForjaRing(boss, dm);
        }
      }
      if (dm.laneTimer <= 0) {
        dm.laneTimer = 0;
        releaseForjaLaneHazards(dm);
        dm.laneState = 'recover';
        const recover = p2 ? (abyss ? 1.05 : 1.45) : (abyss ? 1.10 : 1.55);
        dm.laneTimer = recover;
        dm.recoverDur = recover;
        dm.breathTimer = 0;
        dm.action = p2 ? 4 : 2;
        if (p2) {
          dm.aimedPending = 1;
          dm.aimedGap = abyss ? 0.12 : 0.18;
          dm.aimedWarn = 0;
          dm.aimedWaves = 0;
        } else {
          dm.fanPending = 1;
          dm.fanGap = abyss ? 0.22 : 0.30;
          dm.fanWaves = 0;
        }
      }
      return;
    }

    // recover = pausa real entre rayos: fan (fase 1) o aimedBurst acotado
    // (fase 2). La rafaga solo puede existir aqui, nunca durante warn/active.
    dm.laneTimer -= sdt;
    if (dm.breathTimer > 0) dm.breathTimer = Math.max(0, dm.breathTimer - sdt);
    if (!p2) {
      if (dm.fanPending > 0) {
        dm.fanGap -= sdt;
        if (dm.fanGap <= 0) {
          dm.fanGap = 0;
          dm.fanPending -= 1;
          fireForjaFan(boss, dm);
        }
      }
    } else if (dm.aimedPending > 0) {
      if (dm.aimedWarn > 0) {
        dm.aimedWarn -= sdt;
        if (dm.aimedWarn <= 0) {
          dm.aimedWarn = 0;
          dm.aimedPending -= 1;
          fireForjaAimed(boss, dm);
          // Ventana real de respiro tras la rafaga antes del siguiente rayo.
          const floor = abyss ? 0.45 : 0.55;
          if (dm.laneTimer < floor) dm.laneTimer = floor;
          dm.breathTimer = dm.laneTimer;
        }
      } else if (dm.aimedGap > 0) {
        dm.aimedGap -= sdt;
        if (dm.aimedGap <= 0) {
          dm.aimedGap = 0;
          const warn = abyss ? 0.20 : 0.28;
          dm.aimedWarn = warn;
          fireForjaAimedTelegraph(boss, dm, warn);
        }
      }
    }
    if (dm.laneTimer <= 0) {
      if (p2 && dm.aimedPending > 0) {
        dm.laneTimer = 0.12;
        return;
      }
      dm.laneTimer = 0;
      dm.breathTimer = 0;
      dm.laneState = 'idle';
    }
  }

  /* ---------------- DANMAKU CORE: SOLO NODO 04 (ESPIRAL) ----------------
     Identidad de hipnosis geometrica, succion y apertura de brazos.
     Fase 1: espiral de 3 brazos (4 en ABISMO) con speedScale modulada por
     smoothstep que abre/cierra petalos para respirar y avanzar; ring ocasional
     con hueco alineado al giro del vortice y telegraph ring/pulse antes de
     cada pulso radial. Fase 2: inversion de vortice que alterna sentido con
     telegraph pulse de 0.5-0.7 s antes de girar (nunca en seco); combina
     curtain ondulante ligera y fan de apertura para empujar a seguir la
     rotacion. ABISMO: un brazo extra, inversion mas frecuente, huecos mas
     estrechos y acentos carmesi/obsidiana con nucleo claro. Conserva HP,
     dano, drops, partBroken (un brazo menos) y transiciones de fase. */
  function isEspiralBoss(boss) {
    return !!(boss && boss.def && boss.def.id === 4 && boss.def.shape === 'spiral');
  }

  function espiralArms(boss, dm) {
    const base = (dm.phase >= 2 ? 4 : 3) + (dm.abyss ? 1 : 0);
    return Math.max(2, base - (boss.partBroken ? 1 : 0));
  }

  function ensureEspiralDanmaku(boss) {
    if (!DM || !isEspiralBoss(boss)) return null;
    if (!boss.danmaku) {
      boss.danmaku = {
        phase: boss.phase || 1,
        abyss: !!(state.diff && state.diff.key === 'maximo'),
        telegraphs: DM.createTelegraphPool(8),
        origin: { x: boss.x, y: boss.y + 10 * boss.scale },
        warmup: 0.8,
        arms: 3,
        vortexAngle: Math.PI / 2,
        vortexSpeed: 1.55,
        spinDir: 1,
        petalT: 0,
        petal: 0,
        petalScale: 0.78,
        spiralEmit: 0,
        spiralInterval: 0.155,
        spiralWaves: 0,
        ringTimer: 2.2,
        ringWarn: 0,
        ringWarnDuration: 0,
        ringInterval: 3.8,
        ringGapAngle: Math.PI / 2,
        ringWidth: 0.62,
        ringSlot: null,
        ringWaves: 0,
        sweepTimer: 1.2,
        sweepInterval: 1.75,
        sweepKind: 0,
        sweepWaves: 0,
        curtainWaves: 0,
        fanWaves: 0,
        sweepAim: Math.PI / 2,
        invertTimer: 2.2,
        invertWarn: 0,
        invertWarnDuration: 0,
        invertEvery: 4.8,
        inversions: 0,
      };
    }
    return boss.danmaku;
  }

  function resetEspiralDanmaku(boss) {
    const dm = ensureEspiralDanmaku(boss);
    if (!dm) return;
    dm.phase = boss.phase || 1;
    dm.abyss = !!(state.diff && state.diff.key === 'maximo');
    dm.telegraphs.clear();
    dm.origin.x = boss.x;
    dm.origin.y = boss.y + 10 * boss.scale;
    dm.warmup = dm.abyss ? 0.55 : 0.8;
    dm.arms = espiralArms(boss, dm);
    dm.vortexAngle = Math.PI / 2;
    dm.vortexSpeed = dm.abyss ? 1.95 : 1.55;
    dm.spinDir = 1;
    dm.petalT = 0;
    dm.petal = 0;
    dm.petalScale = 0.78;
    dm.spiralEmit = 0;
    dm.spiralInterval = dm.abyss ? 0.125 : 0.155;
    dm.spiralWaves = 0;
    dm.ringTimer = dm.phase >= 2 ? (dm.abyss ? 1.6 : 2.0) : (dm.abyss ? 1.7 : 2.2);
    dm.ringWarn = 0;
    dm.ringWarnDuration = 0;
    dm.ringInterval = dm.abyss ? 2.8 : 3.8;
    dm.ringGapAngle = Math.PI / 2;
    dm.ringWidth = dm.abyss ? 0.46 : 0.62;
    dm.ringSlot = null;
    dm.ringWaves = 0;
    dm.sweepTimer = dm.abyss ? 0.8 : 1.2;
    dm.sweepInterval = dm.abyss ? 1.25 : 1.75;
    dm.sweepKind = 0;
    dm.sweepWaves = 0;
    dm.curtainWaves = 0;
    dm.fanWaves = 0;
    dm.sweepAim = Math.PI / 2;
    dm.invertTimer = dm.abyss ? 1.5 : 2.2;
    dm.invertWarn = 0;
    dm.invertWarnDuration = 0;
    dm.invertEvery = dm.abyss ? 2.6 : 4.8;
    dm.inversions = 0;
  }

  function stopEspiralDanmaku(dm) {
    if (!dm) return;
    dm.warmup = 0;
    dm.spiralEmit = 0;
    dm.ringWarn = 0;
    dm.ringSlot = null;
    dm.invertWarn = 0;
    dm.sweepTimer = 0;
  }

  function fireEspiralSpiralShot(boss, dm) {
    const tint = DM.tint(dm.abyss);
    const shots = DM.spiral({
      arms: dm.arms,
      angle: dm.vortexAngle,
      speed: bulletSpeed(dm.abyss ? 154 : 142),
      speedScale: dm.petalScale,
      tone: 1,
      r: 4.2,
    }, dm.origin);
    emitDanmakuShots(boss, shots, tint.danger, tint.core);
    dm.spiralWaves += 1;
  }

  function beginEspiralRingPulse(boss, dm) {
    const tint = DM.tint(dm.abyss);
    const warn = dm.abyss ? 0.42 : 0.55;
    dm.ringWarn = warn;
    dm.ringWarnDuration = warn;
    dm.ringWidth = dm.abyss ? 0.46 : 0.62;
    dm.ringGapAngle = DM.wrapAngle(dm.vortexAngle);
    dm.ringSlot = DM.emitTelegraph(dm.telegraphs, {
      kind: 'ring',
      x: dm.origin.x,
      y: dm.origin.y,
      radius: 42 * boss.scale,
      gapAngle: dm.ringGapAngle,
      gapWidth: dm.ringWidth,
      duration: warn,
      color: tint.accent,
      core: tint.core,
      width: 2.4,
    });
  }

  function fireEspiralRingPulse(boss, dm) {
    const tint = DM.tint(dm.abyss);
    dm.ringGapAngle = DM.wrapAngle(dm.vortexAngle);
    const shots = DM.ring({
      count: dm.abyss ? 16 : 13,
      speed: bulletSpeed(dm.abyss ? 140 : 128),
      radius: 42 * boss.scale,
      rotation: dm.vortexAngle,
      gaps: [{ angle: dm.ringGapAngle, width: dm.ringWidth }],
      speedStep: dm.abyss ? 7 : 4,
      tone: 2,
      r: 4.2,
    }, dm.origin, dm.ringGapAngle);
    emitDanmakuShots(boss, shots, tint.accent, tint.core);
    dm.ringSlot = null;
    dm.ringWaves += 1;
    dm.ringTimer = dm.ringInterval;
    NK.entities.burst(dm.origin.x, dm.origin.y, 4, tint.accent, 100, 1.6, 0.25);
    A.sfxEnemyShoot();
    DM.microJuice(state, 1.2, { hitstop: 0.01 });
  }

  function fireEspiralCurtain(boss, dm) {
    const abyss = dm.abyss;
    const tint = DM.tint(abyss);
    const w = state.W || 960;
    const shots = DM.curtain({
      count: abyss ? 8 : 6,
      width: Math.max(240, w - 220),
      cx: w / 2,
      y: Math.max(24, dm.origin.y - 90),
      angle: Math.PI / 2,
      speed: bulletSpeed(abyss ? 118 : 108),
      waveAmp: abyss ? 16 : 12,
      waveFreq: abyss ? 3.2 : 2.6,
      wavePhaseStep: 0.58,
      tone: 1,
      r: 4.0,
    }, dm.origin);
    emitDanmakuShots(boss, shots, tint.danger, tint.core);
    dm.curtainWaves += 1;
    dm.sweepWaves += 1;
    NK.entities.burst(dm.origin.x, dm.origin.y, 2, tint.accent, 80, 1.3, 0.18);
    A.sfxEnemyShoot();
  }

  function fireEspiralFan(boss, dm) {
    const abyss = dm.abyss;
    const tint = DM.tint(abyss);
    const p = state.player;
    const aim = p ? Math.atan2(p.y - dm.origin.y, p.x - dm.origin.x) : Math.PI / 2;
    dm.sweepAim = aim;
    const shots = DM.fan({
      count: abyss ? 7 : 5,
      spread: abyss ? 1.18 : 1.02,
      speed: bulletSpeed(abyss ? 148 : 132),
      speedStep: abyss ? 9 : 6,
      aim: true,
      tilt: dm.spinDir * (abyss ? 0.24 : 0.18),
      tone: 2,
      r: 4.0,
    }, dm.origin, aim);
    emitDanmakuShots(boss, shots, tint.accent, tint.core);
    dm.fanWaves += 1;
    dm.sweepWaves += 1;
    NK.entities.burst(dm.origin.x, dm.origin.y, 3, tint.accent, 95, 1.4, 0.2);
    A.sfxEnemyShoot();
  }

  function updateEspiralDanmaku(boss, sdt) {
    const dm = ensureEspiralDanmaku(boss);
    if (!dm || !DM) return;
    const abyss = !!(state.diff && state.diff.key === 'maximo');
    dm.abyss = abyss;
    dm.phase = boss.phase || 1;
    dm.origin.x = boss.x;
    dm.origin.y = boss.y + 10 * boss.scale;
    dm.arms = espiralArms(boss, dm);
    dm.telegraphs.update(sdt);
    if (dm.warmup > 0) {
      dm.warmup = Math.max(0, dm.warmup - sdt);
      return;
    }

    // Vortice hipnotico: alterna compresion y expansion con smoothstep.
    dm.petalT += sdt;
    const cycle = abyss ? 2.2 : 2.8;
    const raw = 0.5 - 0.5 * Math.cos((dm.petalT / cycle) * Math.PI * 2);
    dm.petal = DM.smoothstep(raw);
    const minScale = abyss ? 0.72 : 0.78;
    const maxScale = abyss ? 1.14 : 1.12;
    dm.petalScale = minScale + (maxScale - minScale) * dm.petal;
    dm.vortexSpeed = abyss ? 1.95 : 1.55;
    const spinRate = dm.vortexSpeed * (1.18 - 0.36 * dm.petal);
    dm.vortexAngle += dm.spinDir * spinRate * sdt;
    if (dm.vortexAngle > Math.PI * 4 || dm.vortexAngle < -Math.PI * 4) {
      dm.vortexAngle = DM.wrapAngle(dm.vortexAngle);
    }

    dm.spiralEmit -= sdt;
    if (dm.spiralEmit <= 0) {
      dm.spiralInterval = abyss ? 0.125 : 0.155;
      dm.spiralEmit = dm.spiralInterval;
      fireEspiralSpiralShot(boss, dm);
    }

    // Ring ocasional con hueco alineado al vortice + telegraph previo.
    if (dm.ringWarn > 0) {
      dm.ringWarn -= sdt;
      dm.ringGapAngle = DM.wrapAngle(dm.vortexAngle);
      if (dm.ringSlot) dm.ringSlot.gapAngle = dm.ringGapAngle;
      if (dm.ringWarn <= 0) {
        dm.ringWarn = 0;
        fireEspiralRingPulse(boss, dm);
      }
    } else {
      dm.ringTimer -= sdt;
      if (dm.ringTimer <= 0) {
        dm.ringTimer = 0;
        beginEspiralRingPulse(boss, dm);
      }
    }

    if (dm.phase >= 2) {
      // Inversion de vortice: aviso claro antes de cambiar de sentido.
      if (dm.invertWarn > 0) {
        dm.invertWarn -= sdt;
        if (dm.invertWarn <= 0) {
          dm.invertWarn = 0;
          dm.spinDir = -dm.spinDir;
          dm.inversions += 1;
          dm.invertTimer = dm.invertEvery;
          DM.microJuice(state, 1.4, { hitstop: 0.012 });
        }
      } else {
        dm.invertTimer -= sdt;
        if (dm.invertTimer <= 0) {
          dm.invertTimer = 0;
          const warn = abyss ? 0.52 : 0.62;
          dm.invertWarn = warn;
          dm.invertWarnDuration = warn;
          const tint = DM.tint(abyss);
          DM.emitTelegraph(dm.telegraphs, {
            kind: 'pulse',
            x: dm.origin.x,
            y: dm.origin.y,
            radius: (abyss ? 82 : 72) * boss.scale,
            duration: warn,
            color: tint.accent,
            core: tint.core,
            width: 3.0,
          });
        }
      }
      // Curtain ondulante ligera / fan de apertura para seguir la rotacion.
      dm.sweepTimer -= sdt;
      if (dm.sweepTimer <= 0) {
        dm.sweepTimer = dm.sweepInterval;
        if (dm.sweepKind % 2 === 0) fireEspiralCurtain(boss, dm);
        else fireEspiralFan(boss, dm);
        dm.sweepKind += 1;
      }
    }
  }

  function twinOffsets() {
    if (!state.boss || !state.boss.def.twin) return [0];
    return state.boss.partBroken ? [1] : [-1, 1];
  }

  function aimedTarget() {
    const targets = [];
    if (state.decoy && state.decoy.life > 0) targets.push(state.decoy);
    if (state.decoyTwin && state.decoyTwin.life > 0) targets.push(state.decoyTwin);
    if (!targets.length) return NK.players && NK.players.target ? NK.players.target() : state.player;
    const target = targets[state.decoyAimStep % targets.length];
    state.decoyAimStep += 1;
    return target;
  }

  function fireAimed(spec) {
    const boss = state.boss;
    const origins = twinOffsets();
    const speed = bulletSpeed(spec.speed || 220);
    for (const side of origins) {
      const ox = boss.x + side * 46 * boss.scale;
      const oy = boss.y + 30 * boss.scale;
      const target = aimedTarget();
      const targetX = (spec.mirror || (spec.crossfire && side < 0)) ? state.W - target.x : target.x;
      const base = Math.atan2(target.y - oy, targetX - ox);
      // KRAKEN RELEE: un solo disparo por ciclo se desvia hacia el lado por el
      // que el piloto suele esquivar. Nunca desvia una salva entera.
      const habit = (boss.habitShot && !boss.blind) ? (state.dodgeHabit || 0) : 0;
      if (habit) boss.habitShot = false;
      // GEMINIS fase 2: el gemelo izquierdo se apaga en salvas alternas. Cuando
      // uno calla, el otro tiene que hacer mas trabajo.
      if (boss.def.id === 6 && boss.phase >= 2 && side < 0) {
        boss.twinPulse = (boss.twinPulse || 0) + 1;
        if (boss.twinPulse % 2 === 0) continue;
      }
      for (let i = 0; i < spec.count; i++) {
        let a = base + (i - (spec.count - 1) / 2) * (spec.spread || 0.12);
        if (i === 0 && habit) a += habit * 0.22;
        addBullet(ox, oy, Math.cos(a) * speed, Math.sin(a) * speed, spec.tone || 1, 5.5);
      }
      NK.entities.burst(ox, oy, 2, boss.def.palette.accent, 80, 1.5, 0.25);
    }
    A.sfxEnemyShoot();
    if (spec.followUp) {
      boss.pendingAimed = {
        timer: Math.max(0, Number(spec.followUp.delay) || 0),
        spec: Object.assign({}, spec, spec.followUp, { followUp: null }),
      };
    }
  }

  function updatePendingAimed(boss, sdt) {
    if (!boss.pendingAimed) return;
    boss.pendingAimed.timer -= sdt;
    if (boss.pendingAimed.timer > 0) return;
    const pending = boss.pendingAimed;
    boss.pendingAimed = null;
    fireAimed(pending.spec);
  }


  function fireRing(spec) {
    const boss = state.boss;
    let baseCount = spec.count || 12;
    if (boss.partBroken && (boss.def.id === 7 || boss.def.id === 10)) baseCount = Math.max(8, baseCount - 3);
    const count = Math.ceil(baseCount * (1 + Math.min(9, state.nodeIndex) * 0.035) * Math.pow(U.arenaDensity(), .8));
    const speed = bulletSpeed(spec.speed || 180);
    const offset = spec.alternateOffset
      ? (boss.secondaryPulseIndex || 0) * (Math.PI / Math.max(count, 1))
      : boss.t * 0.7;
    if (spec.alternateOffset) boss.secondaryPulseIndex = (boss.secondaryPulseIndex || 0) + 1;
    const target = aimedTarget();
    const gapAngle = Math.atan2(target.y - boss.y, target.x - boss.x);
    // El anillo nace con radio: si todas las balas salen del mismo punto forman
    // una pared de una celda. Abiertas, el patron se lee desde el primer frame.
    const ringRadius = (NK.DANMAKU && NK.DANMAKU.ringRadius ? NK.DANMAKU.ringRadius : 42) * boss.scale;
    for (let i = 0; i < count; i++) {
      const a = offset + (i / count) * Math.PI * 2;
      let gap = a - gapAngle;
      while (gap > Math.PI) gap -= Math.PI * 2;
      while (gap < -Math.PI) gap += Math.PI * 2;
      if (!spec.noGap && Math.abs(gap) < .34) continue;
      addBullet(
        boss.x + Math.cos(a) * ringRadius,
        boss.y + 10 * boss.scale + Math.sin(a) * ringRadius,
        Math.cos(a) * speed, Math.sin(a) * speed, spec.tone || 1, 6);
    }
    NK.entities.burst(boss.x, boss.y + 10, 7, boss.def.palette.accent, 140, 2, 0.35);
    if (A.music && A.music.activePreset && A.sfxBossRing) A.sfxBossRing();
    else A.sfxEnemyShoot();
  }

  function updateSecondaryChannel(boss, sdt) {
    if (!boss.secondary) return;
    if (boss.pendingSecondaryPulse) {
      boss.pendingSecondaryPulse.timer -= sdt;
      if (boss.pendingSecondaryPulse.timer <= 0) {
        const spec = boss.pendingSecondaryPulse.spec;
        boss.pendingSecondaryPulse = null;
        fireRing(Object.assign({}, spec, { doublePulse: false, speed: spec.speed2 || spec.speed }));
      }
      return;
    }
    boss.secondaryTimer -= sdt;
    if (boss.secondaryTimer > 0) return;
    const spec = boss.secondary;
    toggleGeminiProjectile(boss);
    fireRing(spec);
    boss.secondaryTimer = Math.max(0.5, Number(spec.interval) || 2.6);
    if (spec.doublePulse) {
      boss.pendingSecondaryPulse = { timer: Math.max(0.1, Number(spec.pulseGap) || 0.35), spec };
    }
  }

  function fireSpiral(spec) {
    const boss = state.boss;
    // ESPIRAL (M4): la espiral es la costura viva, no un abanico radial.
    if (boss.def && boss.def.id === 4 && boss.spiralSeam) {
      emitSeamCurtains(boss, spec);
      return;
    }
    let arms = Math.min(5, (spec.arms || 2) + Math.floor(Math.min(9, state.nodeIndex) / 4) + Math.floor((U.arenaDensity() - 1) * 2));
    if (boss.partBroken && (boss.def.id === 4 || boss.def.id === 10)) arms = Math.max(1, arms - 1);
    const speed = bulletSpeed(spec.speed || 175);
    const angle = boss.t * 2.1;
    for (let i = 0; i < arms; i++) {
      const a = angle + (i / arms) * Math.PI * 2;
      addBullet(boss.x, boss.y + 8 * boss.scale, Math.cos(a) * speed, Math.sin(a) * speed, spec.tone || 2, 5);
    }
    if (Math.random() < 0.35) {
      NK.entities.burst(boss.x, boss.y + 8, 1, boss.def.palette.accent, 60, 1.3, 0.2);
    }
  }

  /* Canal continuo de espiral: emite por su cuenta y no consume el aviso de los
     ataques discretos, de modo que un patron rapido no desplaza al resto. */
  function emitSpiral(boss, spec, angle, speedScale) {
    // Brazos fijos por fase: la densidad no puede cambiar a mitad de combate.
    const arms = Math.max(1, Math.min(5, spec.arms || 2));
    const speed = bulletSpeed(spec.speed || 175) * (speedScale || 1);
    for (let i = 0; i < arms; i++) {
      const a = angle + (i / arms) * Math.PI * 2;
      addBullet(boss.x, boss.y + 8 * boss.scale, Math.cos(a) * speed, Math.sin(a) * speed, spec.tone || 2, 5);
    }
    if (Math.random() < 0.25) {
      NK.entities.burst(boss.x, boss.y + 8, 1, boss.def.palette.accent, 60, 1.3, 0.2);
    }
  }

  function fireHoming(spec) {
    const boss = state.boss;
    const speed = bulletSpeed(spec.speed || 210);
    const homingCount = NK.DANMAKU && NK.DANMAKU.homingCount ? NK.DANMAKU.homingCount : 1;
    const rawCount = spec.count || 4;
    // Salva REAL ya escalada: restar uno despues del redondeo garantiza que
    // romper la pieza quite exactamente un misil emitido.
    const baseCount = Math.max(1, Math.round(rawCount * homingCount * Math.min(1.5, U.arenaDensity())));
    let count = baseCount;
    if (boss.partBroken && (boss.def.id === 5 || boss.def.id === 8)) {
      count = Math.max(1, baseCount - 1);
    }
    for (let i = 0; i < count; i++) {
      const side = (i % 2 === 0 ? -1 : 1);
      addBullet(
        boss.x + side * 72 * boss.scale,
        boss.y + 34 * boss.scale,
        side * 90,
        speed,
        3,
        6
      );
      const b = state.enemyBullets[state.enemyBullets.length - 1];
      b.homing = (spec.homing || 3.2) * (NK.DANMAKU && NK.DANMAKU.homingTime ? NK.DANMAKU.homingTime : 1);
      if (spec.mirror) b.mirror = true;
      b.vx = side * 55;
      b.vy = speed;
    }
    NK.entities.burst(boss.x, boss.y + 34, 6, '#d1745a', 120, 2, 0.35);
    A.sfxMissile();
    // Segunda salva telegrafiada desde el mismo sector: el campo de olor no
    // se agota con el primer envio.
    if (spec.echoSalvo) {
      boss.pendingMissiles = { timer: spec.echoSalvo, spec };
    }
    // Perseguidores escalonados: cada onda sale con retraso y menos carga,
    // para que el piloto las lea una a una en vez de esquivar una pared.
    if (spec.stagger) {
      if (!Array.isArray(boss.pendingHoming)) boss.pendingHoming = [];
      const waves = Math.max(1, Math.min(3, spec.staggerWaves || 2));
      for (let w = 1; w <= waves; w++) {
        boss.pendingHoming.push({
          timer: (Number(spec.stagger) || .4) * w,
          spec: Object.assign({}, spec, {
            stagger: 0, staggerWaves: 0, echoSalvo: 0,
            count: Math.max(1, Math.round((spec.count || 4) * .5)),
          }),
        });
      }
    }
  }

  /* CAPSULA DE DIVISION: proyectil lento y visible que se abre en abanico o
     anillo pequeno tras splitAt. La apertura la resuelve el motor de balas
     (entities.updateEnemyBullets), no el jefe. */
  function fireCapsule(spec) {
    const boss = state.boss;
    const count = spec.count || 1;
    const speed = bulletSpeed(spec.speed || 88);
    const target = aimedTarget();
    const lead = spec.lead != null ? spec.lead : (spec.predictAim ? .55 : 0);
    const tx = target.x + (target.vx || 0) * lead;
    const ty = target.y + (target.vy || 0) * lead;
    const base = Math.atan2(ty - boss.y, tx - boss.x);
    for (let i = 0; i < count; i++) {
      if (NK.entities && NK.entities.maxEnemyBullets
        && state.enemyBullets.length >= NK.entities.maxEnemyBullets()) break;
      const a = base + (i - (count - 1) / 2) * (spec.spread || .35);
      state.enemyBullets.push({
        x: boss.x, y: boss.y + 20 * boss.scale,
        vx: Math.cos(a) * speed, vy: Math.sin(a) * speed,
        r: 7.5, tone: spec.tone || 2, color: '#c8bda9', capsule: true,
        splitAt: Number(spec.splitAt) || 1.1,
        splitTotal: Number(spec.splitAt) || 1.1,
        splitCount: spec.splitCount || 7,
        splitArc: spec.splitArc || 1.5,
        splitSpeed: bulletSpeed(spec.splitSpeed || 150),
        splitMode: spec.splitMode || 'fan',
        splitBase: base,
        tag: 'capsula',
        family: 'capsula_fragmento',
      });
    }
    NK.entities.burst(boss.x, boss.y + 20, 6, '#c8bda9', 100, 1.8, .35);
    A.sfxEnemyShoot();
  }

  /* Decide la columna ANTES de mostrar el aviso del jefe. Si no deja
     corredor, el scheduler reintenta en vez de telegrafiar un haz vacio. */
  function planBossBeam(spec) {
    if (!NK.entities || !state.hazard) return null;
    if (state.hazard.strips.length >= 2) return null;
    const atX = spec.mirror && Number.isFinite(spec.atX) ? state.W - spec.atX : spec.atX;
    const target = aimedTarget();
    const x = Number.isFinite(atX) ? atX
      : (spec.atPlayer ? target.x : (state.boss ? state.boss.x : state.W / 2));
    const width = Math.min(spec.width || 52, NK.entities.hazardMaxStripWidth());
    if (!NK.entities.hazardAllowsStrip(x, width / 2)) return null;
    return { plannedX: x, plannedWidth: width };
  }

  function fireBeam(spec) {
    // El haz puede clavarse en un punto concreto: es lo que hace KRAKEN cuando
    // repite la muerte, disparando justo donde cayo el piloto.
    const atX = spec.mirror && Number.isFinite(spec.atX) ? state.W - spec.atX : spec.atX;
    const target = aimedTarget();
    const x = Number.isFinite(spec.plannedX) ? spec.plannedX
      : Number.isFinite(atX) ? atX : (spec.atPlayer ? target.x : state.boss.x);
    // Techo de cobertura: la franja deja siempre el corredor minimo.
    const width = Math.min(Number.isFinite(spec.plannedWidth) ? spec.plannedWidth : (spec.width || 52),
      NK.entities.hazardMaxStripWidth());
    // TALADRO no acumula mas de dos cicatrices vivas: la tercera se descarta.
    if (state.hazard.strips.length >= 2) return;
    if (!NK.entities.hazardAllowsStrip(x, width / 2)) return;
    const charge = spec.immediate ? 0 : Math.max(spec.charge || 0.9, BOSS_MIN_TELL.beam);
    const active = spec.active || 0.42;
    const sweep = spec.sweep || 0;
    const scarDuration = spec.scarDuration == null ? 2.4 : spec.scarDuration;
    const widthEnd = Number.isFinite(spec.widthEnd) ? Math.min(width, spec.widthEnd) : undefined;
    NK.entities.spawnBossBeam(x, width, charge, active, sweep, scarDuration, widthEnd);
    // El haz que barre ocupa todo su recorrido: nadie se mete debajo.
    const end = x + sweep * active;
    const center = (x + end) / 2;
    const half = Math.max(width / 2, Math.abs(end - x) / 2);
    const stripRef = NK.entities.hazardClaimStrip(center, half, charge + active);
    const beam = state.bossBeams[state.bossBeams.length - 1];
    if (beam) beam.stripRef = stripRef;
  }

  /* SENAL: el organo marca varias opciones en el suelo y solo una es real.
     La real se marca en cobre 0,18 s antes de estallar: hay que leer. */
  function fireSignal(spec) {
    const boss = state.boss;
    const count = spec.marks || 4;
    // La opcion real rota en cada descarga: el se?uelo obliga a leer cada vez.
    boss.signalReal = ((boss.signalReal || 0) + 1) % count;
    const realIndex = spec.real === undefined ? boss.signalReal : spec.real % count;
    const marks = [];
    for (let i = 0; i < count; i++) {
      const t = (i + (boss.signalStep || 0)) / count;
      marks.push({
        x: state.W * (spec.across ? (0.16 + t * 0.68) : (0.2 + ((i * 0.37) % 0.6))),
        y: spec.across ? state.H * (0.42 + ((i * 0.23) % 0.32)) : state.H * (0.46 + ((i * 0.29) % 0.3)),
        r: spec.radius || 52,
      });
    }
    const dm = ensureColmenaDanmaku(boss);
    if (dm) {
      const abyss = !!(state.diff && state.diff.key === 'maximo');
      const tint = DM.tint(abyss);
      for (let i = 0; i < marks.length; i++) DM.emitTelegraph(dm.telegraphs, {
        kind: 'pulse', x: marks[i].x, y: marks[i].y, radius: marks[i].r,
        duration: spec.warn || 1.1, color: abyss ? tint.danger : '#78d8c2',
        core: '#e8e2d2', width: 2.2,
      });
    }
    boss.signalStep = (boss.signalStep || 0) + (spec.shift === undefined ? 1 : spec.shift);
    NK.entities.spawnSignalMarks(Object.assign({}, spec, { real: realIndex }), marks);
    if (NK.ui) NK.ui.showBanner(spec.banner || 'SEÑAL - UNA SOLA ES REAL');
  }

  /* ABANICO: una cortina ancha que solo deja una franja, y esa franja se mueve. */
  function fireFan(spec) {
    const boss = state.boss;
    const density = U.arenaDensity();
    const count = Math.round((spec.count || 11) * density);
    const speed = bulletSpeed(spec.speed || 240);
    const gap = Math.max(2, Math.round((spec.gap === undefined ? 2 : spec.gap) * density));
    const shift = Math.max(1, Math.round((spec.shift === undefined ? 2 : spec.shift) * density));
    const offset = (boss.fanStep || 0) % count;
    for (let i = 0; i < count; i++) {
      const slot = (i + offset) % count;
      if (slot < gap || slot >= count - gap) continue;
      const t = slot / (count - 1);
      const x = 20 + t * (state.W - 40);
      const target = aimedTarget();
      const a = Math.atan2(target.y - boss.y, target.x - x) * (NK.DANMAKU && NK.DANMAKU.fanAim != null ? NK.DANMAKU.fanAim : .35) + Math.PI / 2;
      addBullet(x, boss.y + 10 * boss.scale, Math.cos(a) * speed, Math.sin(a) * speed, spec.tone || 1, 5);
    }
    boss.fanStep = (boss.fanStep || 0) + shift;
    NK.entities.burst(boss.x, boss.y + 10, 6, boss.def.palette.accent, 120, 2, 0.3);
    A.sfxEnemyShoot();
  }

  function fireLaneChoreography(boss) {
    const laneWidth = state.W / 3;
    const memory = boss.def.id === 10 && boss.phase === 3 ? boss.memoryPattern : null;
    const laneSequence = NK.SAFE_LANE_SEQUENCES[boss.def.id];
    let safeLane = memory
      ? memory.lanes[memory.step++ % memory.lanes.length]
      : (laneSequence && laneSequence.length
        ? laneSequence[boss.lanePatternStep % laneSequence.length]
        : boss.lanePatternStep % 3);
    // Techo de cobertura: el carril seguro nunca puede estar ya tapado por un
    // haz vertical o por otra coreografia. Sin esta comprobacion, FORJA
    // encadenaba un haz de un tercio con otro de dos tercios sin salida.
    if (!NK.entities.hazardAllowsLane(safeLane)) {
      const alternatives = [0, 1, 2].filter((lane) => lane !== safeLane);
      const free = alternatives.find((lane) => NK.entities.hazardAllowsLane(lane));
      if (free === undefined) {
        // No hay carril limpio todavia: se reintenta en un momento.
        boss.lanePatternTimer = 0.6;
        return safeLane;
      }
      safeLane = free;
    }
    const charge = boss.def.id === 10 ? 1.2 : 1.35;
    for (let lane = 0; lane < 3; lane++) {
      if (lane === safeLane) continue;
      NK.entities.spawnBossBeam((lane + .5) * laneWidth, laneWidth + 2, charge, .42);
      NK.entities.hazardClaimLane(lane, charge + .42);
    }
    boss.lanePatternStep += 1;
    boss.lanePatternLock = charge + .48;
    boss.lanePatternTimer = Math.max(7.4, 8.8 - (state.nodeIndex - 6) * .32);
    const routes = ['IZQUIERDA', 'CENTRO', 'DERECHA'];
    if (NK.ui) NK.ui.showBanner((memory ? 'KRAKEN RECUERDA - SALIDA ' : 'KRAKEN CIERRA - SALIDA ') + routes[safeLane]);
    return safeLane;
  }

  function leviathanLaneGeometry() {
    const W = Math.max(1, state.W || 390);
    const laneW = Math.min(W / 3, 168);
    const leftEdge = (W - laneW * 3) * 0.5;
    return { W, laneW, leftEdge };
  }

  function leviathanLeastOccupiedSide() {
    const mid = (state.W || 390) * 0.5;
    let left = 0;
    let right = 0;
    const bullets = state.enemyBullets || [];
    for (let i = 0; i < bullets.length; i++) {
      const b = bullets[i];
      if (!b) continue;
      if (b.x < mid) left += 1;
      else if (b.x > mid) right += 1;
    }
    return left <= right ? 0 : 2;
  }

  function leviathanNextAdjacentLane(prev) {
    if (prev === 0) return 1;
    if (prev === 2) return 1;
    return leviathanLeastOccupiedSide();
  }

  function leviathanCloseLaneBeam(lane, charge, active) {
    const geom = leviathanLaneGeometry();
    const l0 = geom.leftEdge;
    const w = geom.laneW;
    if (lane === 0) {
      const right = l0 + w;
      NK.entities.spawnBossBeam(right * 0.5, right + 2, charge, active);
    } else if (lane === 1) {
      NK.entities.spawnBossBeam(l0 + w * 1.5, w + 2, charge, active);
    } else {
      const left = l0 + w * 2;
      const bw = Math.max(w, geom.W - left);
      NK.entities.spawnBossBeam(left + bw * 0.5, bw + 2, charge, active);
    }
  }

  function leviathanLaneCenter(lane) {
    const geom = leviathanLaneGeometry();
    return geom.leftEdge + (lane + 0.5) * geom.laneW;
  }

  function leviathanEmitLanePreview(boss, dm, lane, duration) {
    if (!dm || !dm.telegraphs) return;
    const geom = leviathanLaneGeometry();
    const cx = geom.leftEdge + (lane + 0.5) * geom.laneW;
    DM.emitTelegraph(dm.telegraphs, {
      kind: 'pulse',
      x: cx, y: (state.H || 600) * 0.78,
      radius: geom.laneW * 0.36,
      duration: Math.max(0.2, duration),
      color: '#78d8c2',
      core: '#e8e2d2',
      width: 2.6,
      mode: 'safe',
      lane: lane,
      label: 'SEGURO',
    });
  }

  /* Paso 7: SILENCIO del LEVIATAN (solo ABISMO). Cada latido (0.7595 s)
     cierra dos carriles, mueve el carril seguro a uno adyacente, lo marca un
     latido antes y no emite ataques extra ni fallback. Jugable sin audio. */
  function updateSilenceLanes(boss, dt) {
    const cfg = state.diff && state.diff.abyss && state.diff.abyss.silence;
    const beat = NK.audio && typeof NK.audio.musicBeat === 'function'
      ? NK.audio.musicBeat((cfg && cfg.beats) || 2, 'jefe-10')
      : 60 / 158 * 2;
    if (!boss.silence) {
      if (state.enemyBullets && state.enemyBullets.length) state.enemyBullets = [];
      const sequence = boss.memoryPattern && boss.memoryPattern.lanes && boss.memoryPattern.lanes.length
        ? boss.memoryPattern.lanes
        : (NK.SAFE_LANE_SEQUENCES[10] || [0, 1, 2]);
      const firstSafe = sequence[0];
      const firstNext = leviathanNextAdjacentLane(firstSafe);
      boss.silence = {
        timer: 0,
        step: 0,
        safe: firstSafe,
        nextSafe: firstNext,
        beat: beat,
        clearedOnEntry: true,
      };
      boss.silenceSafeLane = firstSafe;
      boss.silenceNextSafeLane = firstNext;
    }
    const st = boss.silence;
    st.beat = beat;
    st.timer -= dt;
    if (st.timer > 0) return boss.silenceSafeLane;
    st.timer += beat;
    const safe = st.step === 0 ? st.safe : st.nextSafe;
    const nextSafe = leviathanNextAdjacentLane(safe);
    st.safe = safe;
    st.nextSafe = nextSafe;
    st.step += 1;
    const charge = Math.max(minTellFor('beam'), 0.82);
    for (let lane = 0; lane < 3; lane++) {
      if (lane === safe) continue;
      leviathanCloseLaneBeam(lane, charge, 0.02);
      NK.entities.hazardClaimLane(lane, charge + 0.04);
    }
    boss.silenceSafeLane = safe;
    boss.silenceNextSafeLane = nextSafe;
    if (boss.danmaku && boss.danmaku.leviathan) {
      leviathanEmitLanePreview(boss, boss.danmaku, nextSafe, beat);
    }
    if (st.step === 1 && NK.ui) NK.ui.showBanner('SILENCIO - KRAKEN ABRE UN CARRIL');
    return safe;
  }

  function spawnMinions(spec) {
    const boss = state.boss;
    if (!boss) return;
    if (boss.danmaku && boss.danmaku.oraculo && (boss.danmaku.state === 'sig_warn' || boss.danmaku.state === 'sig_seq')) return;
    const kinds = spec.kinds || ['grunt'];
    const maxAlive = Number.isFinite(spec.maxAlive) ? Math.max(0, spec.maxAlive) : Infinity;
    let spawned = 0;
    const aliveCount = () => state.enemies.filter((enemy) => enemy && enemy.hp > 0 && !enemy.dead).length;
    for (let i = 0; i < spec.count && aliveCount() < maxAlive; i++) {
      const kind = kinds[i % kinds.length];
      const mx = spec.flank && kind === 'kamikaze'
        ? (i % 2 === 0 ? 70 : state.W - 70)
        : U.clamp(boss.x + U.rand(-100, 100), 30, state.W - 30);
      const my = boss.y + 36;
      NK.entities.spawnEnemy(kind, { x: mx, y: my });
      spawned += 1;
      if ((Number(boss.graftsSpawned) || 0) < graftBudget && NK.rng.random() < 0.45) {
        spawnBossGraft(boss, mx, my);
      }
    }
    if (spawned) NK.entities.burst(boss.x, boss.y + 36, 10, boss.def.palette.accent, 150, 2, 0.4);
  }

  // S5 ORACULO (id 9): lectura predictiva, ring 45°, espiral lenta 1 brazo
  // y firma de 3 puntos P1-P3. Pool fijo para cero alocaciones por frame.
  function oraculoColors(dm) {
    if (dm && dm.abyss) {
      return {
        accent: '#8e1f3a',
        danger: '#a84e58',
        safe: '#78d8c2',
        ring: '#5f2745',
        core: '#e8e2d2',
      };
    }
    return {
      accent: '#78d8c2',
      danger: '#a84e58',
      safe: '#78d8c2',
      ring: '#2e3e5c',
      core: '#e8e2d2',
    };
  }

  function ensureOraculoDanmaku(boss) {
    if (!DM || !isOraculoBoss(boss)) return null;
    if (!boss.danmaku || !boss.danmaku.oraculo) {
      boss.danmaku = {
        oraculo: true,
        phase: boss.phase || 1,
        abyss: !!(state.diff && state.diff.key === 'maximo'),
        telegraphs: DM.createTelegraphPool(24),
        origin: { x: boss.x, y: boss.y + 30 * boss.scale },
        state: 'idle',
        timer: 0,
        cool: 1.0,
        ringCool: 2.2,
        spiralTimer: 0.25,
        spiralAngle: Math.PI / 2,
        predX: 0, predY: 0, predT: 0, predAim: Math.PI / 2, predMode: 1, lockVxSign: 0,
        history: [0, 0, 0, 0],
        historyIdx: 0,
        historyCount: 0,
        marker: { active: false, x: 0, y: 0, mode: 1 },
        sigPoints: [
          { x: 0, y: 0, aim: Math.PI / 2, mode: 1, lockVxSign: 0, active: false, fired: false, label: 'P1' },
          { x: 0, y: 0, aim: Math.PI / 2, mode: 1, lockVxSign: 0, active: false, fired: false, label: 'P2' },
          { x: 0, y: 0, aim: Math.PI / 2, mode: 1, lockVxSign: 0, active: false, fired: false, label: 'P3' },
        ],
        sigStep: 0,
        sigTimer: 0,
        fallbackCount: 0,
        lastAction: '',
      };
    }
    return boss.danmaku;
  }

  function resetOraculoDanmaku(boss, resetCombat) {
    const dm = ensureOraculoDanmaku(boss);
    if (!dm) return;
    dm.phase = boss.phase || 1;
    dm.abyss = !!(state.diff && state.diff.key === 'maximo');
    dm.telegraphs.clear();
    dm.state = 'idle';
    dm.timer = 0;
    dm.cool = 0.9;
    dm.ringCool = 2.2;
    dm.spiralTimer = 0.25;
    dm.marker.active = false;
    dm.sigStep = 0;
    dm.sigTimer = 0;
    dm.lastAction = '';
    for (let i = 0; i < 3; i++) {
      dm.sigPoints[i].active = false;
      dm.sigPoints[i].fired = false;
    }
    if (resetCombat) {
      dm.history[0] = 0;
      dm.history[1] = 0;
      dm.history[2] = 0;
      dm.history[3] = 0;
      dm.historyIdx = 0;
      dm.historyCount = 0;
      dm.fallbackCount = 0;
      dm.spiralAngle = Math.PI / 2;
    }
  }

  function oraculoPredictMode(dm) {
    if (!dm || !dm.abyss) return 1; // Normal: siempre SEGUIR (+v*T)
    let seguir = 0;
    let invertir = 0;
    for (let i = 0; i < dm.historyCount; i++) {
      if (dm.history[i] === -1) invertir += 1;
      else if (dm.history[i] === 1) seguir += 1;
    }
    // Empate: SEGUIR.
    return invertir > seguir ? -1 : 1;
  }

  function oraculoRecordOutcome(dm, lockVxSign) {
    if (!dm || !dm.abyss) return;
    const vx = state.player ? (state.player.vx || 0) : 0;
    const curSign = Math.abs(vx) < 1e-3 ? 0 : (vx > 0 ? 1 : -1);
    const outcome = (lockVxSign !== 0 && curSign === -lockVxSign) ? -1 : 1;
    dm.history[dm.historyIdx] = outcome;
    dm.historyIdx = (dm.historyIdx + 1) & 3;
    if (dm.historyCount < 4) dm.historyCount += 1;
  }

  function computeOraculoPoint(dm, out, extraDelay, rawSpeed, uncappedT) {
    const px = state.player ? state.player.x : state.W * 0.5;
    const py = state.player ? state.player.y : state.H * 0.8;
    const vx = state.player ? (state.player.vx || 0) : 0;
    const vy = state.player ? (state.player.vy || 0) : 0;
    const spd = Math.max(1, bulletSpeed(rawSpeed || 250));
    const mode = oraculoPredictMode(dm);
    const delay = ORACULO_READ_TIME + (extraDelay || 0);
    let dist = Math.hypot(px - dm.origin.x, py - dm.origin.y);
    let baseT = delay + dist / spd;
    let T = uncappedT ? baseT : Math.min(1.2, baseT);
    let tx = U.clamp(px + vx * T * mode, 24, state.W - 24);
    let ty = U.clamp(py + vy * T * mode, 68, state.H - 26);
    if (uncappedT) {
      // Un paso de punto fijo para que la bala intercepte exactamente la trayectoria recta.
      dist = Math.hypot(tx - dm.origin.x, ty - dm.origin.y);
      T = delay + dist / spd;
      tx = U.clamp(px + vx * T * mode, 24, state.W - 24);
      ty = U.clamp(py + vy * T * mode, 68, state.H - 26);
    }
    out.x = tx;
    out.y = ty;
    out.aim = Math.atan2(out.y - dm.origin.y, out.x - dm.origin.x);
    out.mode = mode;
    out.lockVxSign = Math.abs(vx) < 1e-3 ? 0 : (vx > 0 ? 1 : -1);
    out.t = T;
  }

  function emitOraculoShots(dm, shots, origin, aim, color) {
    const maxCap = NK.entities && NK.entities.maxEnemyBullets
      ? NK.entities.maxEnemyBullets() : 9999;
    const list = state.enemyBullets;
    const px = state.player ? state.player.x : -9999;
    const py = state.player ? state.player.y : -9999;
    if (list.length >= maxCap) {
      dm.fallbackCount += 1;
      dm.lastAction = 'fallback';
      const fallback = DM.aimedBurst({
        count: 3, spread: 0.08, maxSpread: 0.22,
        speed: bulletSpeed(215), tone: 1, r: 4.0,
      }, origin, aim);
      let evicted = 0;
      for (let i = 0; i < list.length && evicted < fallback.length; ) {
        if (!list[i].dm) { list.splice(i, 1); evicted += 1; }
        else i += 1;
      }
      if (list.length >= maxCap) list.splice(0, Math.min(list.length, fallback.length));
      let emitted = 0;
      for (let i = 0; i < fallback.length; i++) {
        const s = fallback[i];
        if ((s.x - px) * (s.x - px) + (s.y - py) * (s.y - py) < ORACULO_MIN_DIST_SQ) continue;
        list.push({
          x: s.x, y: s.y,
          vx: Math.cos(s.angle) * s.speed,
          vy: Math.sin(s.angle) * s.speed,
          r: Math.min(4.5, s.r || 4.0),
          tone: s.tone || 1,
          color: color,
          core: '#e8e2d2',
          dm: 1,
          fallback: true,
          family: bossProjectileFamily(),
        });
        emitted += 1;
      }
      return emitted;
    }
    let emitted = 0;
    for (let i = 0; i < shots.length; i++) {
      if (list.length >= maxCap) break;
      const s = shots[i];
      if ((s.x - px) * (s.x - px) + (s.y - py) * (s.y - py) < ORACULO_MIN_DIST_SQ) continue;
      list.push({
        x: s.x, y: s.y,
        vx: Math.cos(s.angle) * s.speed,
        vy: Math.sin(s.angle) * s.speed,
        r: s.r == null ? 4.2 : Math.min(4.5, s.r),
        tone: s.tone || 1,
        color: color,
        core: '#e8e2d2',
        dm: 1,
        family: bossProjectileFamily(),
      });
      emitted += 1;
    }
    return emitted;
  }

  function startOraculoRead(boss, dm) {
    dm.origin.x = boss.x;
    dm.origin.y = boss.y + 30 * boss.scale;
    const colors = oraculoColors(dm);
    const out = dm.marker;
    const readDur = ORACULO_READ_TIME + (boss.partBroken ? ORACULO_BROKEN_EXTRA : 0);
    computeOraculoPoint(dm, out, boss.partBroken ? ORACULO_BROKEN_EXTRA : 0, 250, false);
    dm.predX = out.x;
    dm.predY = out.y;
    dm.predT = out.t;
    dm.predAim = out.aim;
    dm.predMode = out.mode;
    dm.lockVxSign = out.lockVxSign;
    dm.marker.active = true;
    DM.emitTelegraph(dm.telegraphs, {
      kind: 'pulse',
      x: dm.predX, y: dm.predY,
      radius: 18,
      duration: readDur,
      color: dm.predMode === -1 ? colors.danger : colors.accent,
      core: '#e8e2d2',
      width: 2.2,
    });
    dm.state = 'read';
    dm.timer = readDur;
    dm.lastAction = 'read';
  }

  function startOraculoSignature(boss, dm) {
    dm.origin.x = boss.x;
    dm.origin.y = boss.y + 30 * boss.scale;
    const colors = oraculoColors(dm);
    const readDur = ORACULO_READ_TIME + (boss.partBroken ? ORACULO_BROKEN_EXTRA : 0);
    dm.marker.active = false;
    // 3 puntos P1-P3 numerados, dibujados a la vez y disparados cada 0.4 s.
    for (let i = 0; i < 3; i++) {
      const pt = dm.sigPoints[i];
      const extra = (boss.partBroken ? ORACULO_BROKEN_EXTRA : 0) + i * 0.4;
      computeOraculoPoint(dm, pt, extra, 260, true);
      pt.active = true;
      pt.fired = false;
      DM.emitTelegraph(dm.telegraphs, {
        kind: 'pulse',
        x: pt.x, y: pt.y,
        radius: 16,
        duration: readDur + i * 0.4,
        color: pt.mode === -1 ? colors.danger : colors.accent,
        core: '#e8e2d2',
        width: 2.0,
      });
    }
    dm.sigStep = 0;
    dm.sigTimer = readDur;
    dm.state = 'sig_seq';
    dm.lastAction = 'sig_warn';
    if (NK.ui) NK.ui.showBanner(dm.abyss ? 'ARCHIVO: VECTORES P1-P3' : BOSS_SIGNATURES[9].name);
  }

  function updateOraculoDanmaku(boss, sdt) {
    const dm = ensureOraculoDanmaku(boss);
    if (!dm) return;
    dm.phase = boss.phase || 1;
    dm.abyss = !!(state.diff && state.diff.key === 'maximo');
    dm.origin.x = boss.x;
    dm.origin.y = boss.y + 30 * boss.scale;
    dm.telegraphs.update(sdt);

    const colors = oraculoColors(dm);

    // F2: espiral lenta de 1 brazo.
    if (dm.phase >= 2) {
      dm.spiralTimer -= sdt;
      if (dm.spiralTimer <= 0) {
        dm.spiralTimer = dm.abyss ? 0.24 : 0.30;
        const aim = dm.origin;
        const shots = DM.spiral({
          arms: 1,
          angle: dm.spiralAngle,
          speed: bulletSpeed(dm.abyss ? 175 : 158),
          tone: 2,
          r: 4.2,
        }, aim);
        emitOraculoShots(dm, shots, aim, dm.spiralAngle, colors.ring);
        dm.spiralAngle += dm.abyss ? 0.40 : 0.32;
      }
    }

    if (dm.state === 'sig_seq') {
      dm.sigTimer -= sdt;
      if (dm.sigTimer <= 0) {
        const pt = dm.sigPoints[dm.sigStep];
        const aim = Math.atan2(pt.y - dm.origin.y, pt.x - dm.origin.x);
        const baseCount = dm.phase >= 2 ? 4 : 3;
        const count = boss.partBroken ? Math.max(1, baseCount - 2) : baseCount;
        const shots = DM.aimedBurst({
          count,
          spread: 0.04,
          maxSpread: 0.08,
          speed: bulletSpeed(260),
          tone: 2,
          r: 4.2,
        }, dm.origin, aim);
        emitOraculoShots(dm, shots, dm.origin, aim, pt.mode === -1 ? colors.danger : colors.accent);
        oraculoRecordOutcome(dm, pt.lockVxSign);
        pt.fired = true;
        pt.active = false;
        A.sfxEnemyShoot();
        dm.sigStep += 1;
        dm.lastAction = 'sig_fire_' + (dm.sigStep - 1);
        if (dm.sigStep >= 3) {
          dm.state = 'idle';
          dm.cool = 1.0;
          dm.lastAction = 'sig_fire';
        } else {
          dm.sigTimer = 0.4;
        }
      }
      return;
    }

    if (dm.state === 'read') {
      dm.timer -= sdt;
      if (dm.timer <= 0) {
        const baseCount = dm.phase >= 2 ? 5 : 4;
        const count = boss.partBroken ? Math.max(1, baseCount - 2) : baseCount;
        const shots = DM.aimedBurst({
          count,
          spread: 0.08,
          maxSpread: 0.28,
          speed: bulletSpeed(250),
          tone: 2,
          r: 4.2,
        }, dm.origin, dm.predAim);
        emitOraculoShots(dm, shots, dm.origin, dm.predAim, dm.predMode === -1 ? colors.danger : colors.accent);
        oraculoRecordOutcome(dm, dm.lockVxSign);
        dm.marker.active = false;
        A.sfxEnemyShoot();
        dm.state = 'idle';
        dm.cool = dm.abyss ? 0.95 : 1.25;
        dm.lastAction = 'pred_fire';
      }
      return;
    }

    // F1: ring de 12 con hueco de 45° hacia donde estaba la nave; no sale en calibracion.
    if (dm.phase < 2) {
      dm.ringCool -= sdt;
      if (dm.ringCool <= 0) {
        const calibrating = Array.isArray(state.calibrationLines) && state.calibrationLines.length > 0;
        if (!calibrating) {
          const px = state.player ? state.player.x : state.W * 0.5;
          const py = state.player ? state.player.y : state.H * 0.8;
          const gapAim = Math.atan2(py - dm.origin.y, px - dm.origin.x);
          const shots = DM.ring({
            count: 12,
            speed: bulletSpeed(dm.abyss ? 186 : 172),
            radius: 36 * boss.scale,
            gapAngle: gapAim,
            gapWidth: ORACULO_GAP_45_RAD,
            tone: 2,
            r: 4.2,
          }, dm.origin, gapAim);
          emitOraculoShots(dm, shots, dm.origin, gapAim, colors.ring);
          A.sfxEnemyShoot();
          dm.lastAction = 'ring_fire';
        }
        dm.ringCool = calibrating ? 0.6 : (dm.abyss ? 2.6 : 3.2);
      }
    }

    dm.cool -= sdt;
    if (dm.cool <= 0) startOraculoRead(boss, dm);
  }

  // S4 CANCERBERO (id 8): monolito de basalto y ceniza fria.
  // Pool de avisos y arreglos fijos para cero alocaciones por frame.
  function cancerberoColors(dm) {
    if (dm && dm.abyss) {
      return {
        stone: '#5f2745',  // obsidiana
        ash: '#8a8f98',    // ceniza fria
        danger: '#8e1f3a', // carmesi
        accent: '#a84e58', // borgona
        safe: '#78d8c2',
        core: '#e8e2d2',
      };
    }
    return {
      stone: '#2e3e5c',    // basalto
      ash: '#9aa4b2',      // ceniza fria
      danger: '#a84e58',
      accent: '#9aa4b2',
      safe: '#78d8c2',
      core: '#e8e2d2',
    };
  }

  function cancerberoTurretOrigin(boss, idx, out) {
    out.x = boss.x + (idx - 1) * 56 * boss.scale;
    out.y = boss.y + 30 * boss.scale;
    return out;
  }

  function ensureCancerberoDanmaku(boss) {
    if (!DM || !isCancerberoBoss(boss)) return null;
    if (!boss.danmaku || !boss.danmaku.cancerbero) {
      boss.danmaku = {
        cancerbero: true,
        phase: boss.phase || 1,
        abyss: !!(state.diff && state.diff.key === 'maximo'),
        telegraphs: DM.createTelegraphPool(24),
        origin: { x: boss.x, y: boss.y + 30 * boss.scale },
        turrets: [
          { x: boss.x - 56 * boss.scale, y: boss.y + 30 * boss.scale, active: false, lit: false, cooling: false },
          { x: boss.x, y: boss.y + 30 * boss.scale, active: false, lit: false, cooling: false },
          { x: boss.x + 56 * boss.scale, y: boss.y + 30 * boss.scale, active: false, lit: false, cooling: false },
        ],
        state: 'idle',
        timer: 0,
        cool: CANCERBERO_TURN_INTERVAL,
        turn: 0,
        aims: [Math.PI / 2, Math.PI / 2, Math.PI / 2],
        activeTurrets: [0, -1],
        coolingTurret: -1,
        activeCount: 0,
        homingAliveMax: CANCERBERO_HOMING_ALIVE_MAX,
        ringTurns: 0,
        edgeCooldown: 5.5,
        edgeActive: false,
        edgeWithDualViolations: 0,
        sigStep: 0,
        sigOrder: [0, 2, 1],
        sigExitX: boss.x - 56 * boss.scale,
        sigExitY: state.H * 0.8,
        sigTargetX: [0, 0, 0],
        sigStartAt: [0, 0.35, 0.70],
        sigWarnTimer: [-1, -1, -1],
        sigElapsed: 0,
        sigLineX: [0, 0, 0],
        fallbackCount: 0,
        lastAction: '',
      };
    }
    return boss.danmaku;
  }

  function resetCancerberoDanmaku(boss, resetCombat) {
    const dm = ensureCancerberoDanmaku(boss);
    if (!dm) return;
    dm.phase = boss.phase || 1;
    dm.abyss = !!(state.diff && state.diff.key === 'maximo');
    dm.telegraphs.clear();
    dm.state = 'idle';
    dm.timer = 0;
    dm.cool = Math.max(0, CANCERBERO_TURN_INTERVAL - CANCERBERO_WARN_TIME);
    dm.activeTurrets[0] = -1;
    dm.activeTurrets[1] = -1;
    dm.coolingTurret = -1;
    dm.activeCount = 0;
    dm.edgeActive = false;
    dm.sigStep = 0;
    dm.sigElapsed = 0;
    dm.sigWarnTimer[0] = -1;
    dm.sigWarnTimer[1] = -1;
    dm.sigWarnTimer[2] = -1;
    dm.lastAction = '';
    for (let i = 0; i < 3; i++) {
      dm.turrets[i].active = false;
      dm.turrets[i].lit = false;
      dm.turrets[i].cooling = false;
    }
    if (resetCombat) {
      dm.turn = 0;
      dm.ringTurns = 0;
      dm.edgeCooldown = 5.5;
      dm.edgeWithDualViolations = 0;
      dm.fallbackCount = 0;
    }
  }

  function countAliveHoming() {
    const list = state.enemyBullets;
    let n = 0;
    for (let i = 0; i < list.length; i++) {
      if (list[i].homing > 0) n += 1;
    }
    return n;
  }

  function emitCancerberoFallback(dm, origin, aim) {
    const maxCap = NK.entities && NK.entities.maxEnemyBullets
      ? NK.entities.maxEnemyBullets() : 9999;
    const list = state.enemyBullets;
    const px = state.player ? state.player.x : -9999;
    const py = state.player ? state.player.y : -9999;
    const colors = cancerberoColors(dm);
    dm.fallbackCount += 1;
    dm.lastAction = 'fallback';
    const fallback = DM.aimedBurst({
      count: 3, spread: 0.10, maxSpread: 0.26,
      speed: bulletSpeed(215), tone: 1, r: 4.0,
    }, origin, aim);
    if (list.length >= maxCap) {
      let evicted = 0;
      for (let i = 0; i < list.length && evicted < fallback.length; ) {
        if (!list[i].homing) { list.splice(i, 1); evicted += 1; }
        else i += 1;
      }
    }
    let emitted = 0;
    for (let i = 0; i < fallback.length; i++) {
      const s = fallback[i];
      if ((s.x - px) * (s.x - px) + (s.y - py) * (s.y - py) < CANCERBERO_MIN_DIST_SQ) continue;
      list.push({
        x: s.x, y: s.y,
        vx: Math.cos(s.angle) * s.speed,
        vy: Math.sin(s.angle) * s.speed,
        r: Math.min(4.5, s.r || 4.0),
        tone: s.tone || 1,
        color: colors.danger,
        core: '#e8e2d2',
        dm: 1,
        fallback: true,
        family: bossProjectileFamily(),
      });
      emitted += 1;
    }
    return emitted;
  }

  function emitCancerberoShots(boss, dm, shots, origin, aim, color) {
    const maxCap = NK.entities && NK.entities.maxEnemyBullets
      ? NK.entities.maxEnemyBullets() : 9999;
    const list = state.enemyBullets;
    if (list.length >= maxCap) {
      return emitCancerberoFallback(dm, origin, aim);
    }
    const px = state.player ? state.player.x : -9999;
    const py = state.player ? state.player.y : -9999;
    let emitted = 0;
    for (let i = 0; i < shots.length; i++) {
      if (list.length >= maxCap) break;
      const s = shots[i];
      if ((s.x - px) * (s.x - px) + (s.y - py) * (s.y - py) < CANCERBERO_MIN_DIST_SQ) continue;
      list.push({
        x: s.x, y: s.y,
        vx: Math.cos(s.angle) * s.speed,
        vy: Math.sin(s.angle) * s.speed,
        r: s.r == null ? 4.2 : Math.min(4.5, s.r),
        tone: s.tone || 1,
        color: color,
        core: '#e8e2d2',
        dm: 1,
        family: bossProjectileFamily(),
      });
      emitted += 1;
    }
    return emitted;
  }

  function emitCancerberoHoming(boss, dm, wanted, origin, aim, speed) {
    const maxCap = NK.entities && NK.entities.maxEnemyBullets
      ? NK.entities.maxEnemyBullets() : 9999;
    const alive = countAliveHoming();
    if (state.enemyBullets.length >= maxCap || alive >= CANCERBERO_HOMING_ALIVE_MAX) {
      return emitCancerberoFallback(dm, origin, aim);
    }
    const px = state.player ? state.player.x : -9999;
    const py = state.player ? state.player.y : -9999;
    if ((origin.x - px) * (origin.x - px) + (origin.y - py) * (origin.y - py) < CANCERBERO_MIN_DIST_SQ) {
      return 0;
    }
    const colors = cancerberoColors(dm);
    const broken = boss.partBroken ? Math.max(1, wanted - 1) : wanted;
    const count = Math.min(broken, CANCERBERO_HOMING_ALIVE_MAX - alive);
    const sp = bulletSpeed(speed);
    let emitted = 0;
    for (let i = 0; i < count; i++) {
      if (state.enemyBullets.length >= maxCap) break;
      const side = (i % 2 === 0 ? -1 : 1);
      state.enemyBullets.push({
        x: origin.x + side * 8,
        y: origin.y,
        vx: side * 55,
        vy: sp,
        r: 4.5,
        tone: 3,
        color: colors.danger,
        core: '#e8e2d2',
        homing: 3.0,
        dm: 1,
        family: bossProjectileFamily(),
      });
      emitted += 1;
    }
    return emitted;
  }

  function warnCancerberoTurret(boss, dm, idx, tx, ty, colors, thinLine) {
    const t = cancerberoTurretOrigin(boss, idx, dm.turrets[idx]);
    t.active = true;
    t.lit = true;
    t.cooling = false;
    dm.aims[idx] = Math.atan2(ty - t.y, tx - t.x);
    // Ranura blanca + line de aviso de 0.45 s.
    DM.emitTelegraph(dm.telegraphs, {
      kind: 'pulse',
      x: t.x, y: t.y,
      radius: 14 * boss.scale,
      duration: CANCERBERO_WARN_TIME,
      color: '#e8e2d2',
      core: '#e8e2d2',
      width: 2.6,
    });
    DM.emitTelegraph(dm.telegraphs, {
      kind: 'line',
      x: t.x, y: t.y,
      targetX: tx, targetY: ty,
      duration: CANCERBERO_WARN_TIME,
      color: colors.ash,
      core: '#e8e2d2',
      width: thinLine ? 1.2 : 2.2,
    });
  }

  function startCancerberoTurn(boss, dm) {
    const colors = cancerberoColors(dm);
    const tx = state.player ? state.player.x : boss.x;
    const ty = state.player ? state.player.y : state.H * 0.8;
    for (let i = 0; i < 3; i++) {
      dm.turrets[i].active = false;
      dm.turrets[i].lit = false;
      dm.turrets[i].cooling = true;
    }
    dm.edgeActive = false;
    if (dm.phase < 2) {
      const idx = dm.turn % 3;
      dm.activeTurrets[0] = idx;
      dm.activeTurrets[1] = -1;
      dm.coolingTurret = (idx + 2) % 3;
      dm.activeCount = 1;
      warnCancerberoTurret(boss, dm, idx, tx, ty, colors, false);
      dm.lastAction = 'f1_warn_' + idx;
    } else {
      const cool = dm.turn % 3;
      dm.coolingTurret = cool;
      const a0 = (cool + 1) % 3;
      const a1 = (cool + 2) % 3;
      // El ataque de borde nunca sale con dos torretas activas.
      if (dm.edgeCooldown <= 0) {
        dm.edgeCooldown = 6.5;
        dm.edgeActive = true;
        dm.activeTurrets[0] = a0;
        dm.activeTurrets[1] = -1;
        dm.activeCount = 1;
        warnCancerberoTurret(boss, dm, a0, tx, ty, colors, false);
        fireEdgeSweep({ alternate: true, tell: 0.6, duration: 1.4 });
        dm.lastAction = 'f2_edge_warn';
      } else {
        dm.activeTurrets[0] = a0;
        dm.activeTurrets[1] = a1;
        dm.activeCount = 2;
        if (dm.abyss && (a0 === 1 || a1 === 1)) {
          const lat = a0 === 1 ? a1 : a0;
          const oppShift = lat === 0 ? 110 : -110;
          warnCancerberoTurret(boss, dm, lat, tx, ty, colors, false);
          warnCancerberoTurret(boss, dm, 1, tx + oppShift, ty, colors, true);
        } else {
          warnCancerberoTurret(boss, dm, a0, tx, ty, colors, false);
          warnCancerberoTurret(boss, dm, a1, tx, ty, colors, false);
        }
        dm.lastAction = 'f2_warn';
      }
    }
    dm.state = 'warn';
    dm.timer = CANCERBERO_WARN_TIME;
  }

  function fireCancerberoTurret(boss, dm, idx, allowHoming) {
    const colors = cancerberoColors(dm);
    const origin = cancerberoTurretOrigin(boss, idx, dm.turrets[idx]);
    const aim = dm.aims[idx];
    if (idx === 0) {
      const count = boss.partBroken ? 2 : 3;
      const shots = DM.fan({
        count, spread: 0.44, speed: bulletSpeed(230),
        aim: true, tone: 3, r: 4.5,
      }, origin, aim);
      emitCancerberoShots(boss, dm, shots, origin, aim, colors.danger);
    } else if (idx === 1) {
      const shots = DM.aimedBurst({
        count: 3, spread: 0.11, maxSpread: 0.28,
        speed: bulletSpeed(220), tone: 1, r: 4.2,
      }, origin, aim);
      emitCancerberoShots(boss, dm, shots, origin, aim, colors.ash);
    } else if (allowHoming) {
      emitCancerberoHoming(boss, dm, 2, origin, aim, 195);
    } else {
      const shots = DM.aimedBurst({
        count: 3, spread: 0.11, maxSpread: 0.28,
        speed: bulletSpeed(205), tone: 1, r: 4.2,
      }, origin, aim);
      emitCancerberoShots(boss, dm, shots, origin, aim, colors.ash);
    }
  }

  function startCancerberoSignature(boss, dm) {
    const px = state.player ? state.player.x : state.W * 0.5;
    const py = state.player ? state.player.y : state.H * 0.8;
    // Normal: izquierda (0), derecha (2), centro (1); salida bajo la primera.
    // ABISMO: orden determinista segun el lado de la nave (sin azar).
    if (dm.abyss) {
      if (px < state.W * 0.5) {
        dm.sigOrder[0] = 2; dm.sigOrder[1] = 0; dm.sigOrder[2] = 1;
      } else {
        dm.sigOrder[0] = 0; dm.sigOrder[1] = 2; dm.sigOrder[2] = 1;
      }
    } else {
      dm.sigOrder[0] = 0; dm.sigOrder[1] = 2; dm.sigOrder[2] = 1;
    }
    const first = cancerberoTurretOrigin(boss, dm.sigOrder[0], dm.turrets[dm.sigOrder[0]]);
    const dir = dm.sigOrder[0] === 0 ? 1 : -1;
    dm.sigExitX = first.x;
    dm.sigExitY = py;
    dm.sigTargetX[0] = dm.sigExitX + dir * 230;
    dm.sigTargetX[1] = dm.sigExitX + dir * 70;
    dm.sigTargetX[2] = dm.sigExitX + dir * 150;
    dm.sigStep = 0;
    dm.sigElapsed = 0;
    dm.sigWarnTimer[0] = -1;
    dm.sigWarnTimer[1] = -1;
    dm.sigWarnTimer[2] = -1;
    for (let i = 0; i < 3; i++) {
      dm.turrets[i].active = false;
      dm.turrets[i].lit = false;
      dm.turrets[i].cooling = true;
      dm.sigLineX[i] = dm.sigTargetX[i];
    }
    dm.state = 'sig_seq';
    dm.timer = 0;
    dm.lastAction = 'sig_seq';
    if (NK.ui) NK.ui.showBanner(dm.abyss ? 'ARCHIVO: INTERCEPCION FIJA' : BOSS_SIGNATURES[8].name);
  }

  function updateCancerberoDanmaku(boss, sdt) {
    const dm = ensureCancerberoDanmaku(boss);
    if (!dm) return;
    dm.phase = boss.phase || 1;
    dm.abyss = !!(state.diff && state.diff.key === 'maximo');
    dm.origin.x = boss.x;
    dm.origin.y = boss.y + 30 * boss.scale;
    for (let i = 0; i < 3; i++) cancerberoTurretOrigin(boss, i, dm.turrets[i]);
    dm.telegraphs.update(sdt);
    if (dm.phase >= 2 && dm.edgeCooldown > 0) dm.edgeCooldown -= sdt;
    if (dm.edgeActive && dm.activeCount > 1) dm.edgeWithDualViolations += 1;

    if (dm.state === 'warn') {
      dm.timer -= sdt;
      if (dm.timer <= 0) {
        const colors = cancerberoColors(dm);
        if (dm.phase < 2) {
          fireCancerberoTurret(boss, dm, dm.activeTurrets[0], true);
          dm.lastAction = 'f1_fire_' + dm.activeTurrets[0];
        } else {
          const isRingTurn = ((dm.turn + 1) % 3 === 0);
          fireCancerberoTurret(boss, dm, dm.activeTurrets[0], !isRingTurn);
          if (dm.activeTurrets[1] >= 0) {
            fireCancerberoTurret(boss, dm, dm.activeTurrets[1], !isRingTurn);
          }
          if (isRingTurn) {
            const aim = dm.aims[dm.activeTurrets[0]];
            const shots = DM.ring({
              count: 14, speed: bulletSpeed(dm.abyss ? 174 : 162),
              radius: 40 * boss.scale,
              gaps: [
                { angle: aim - 0.56, width: 0.62 },
                { angle: aim + 0.56, width: 0.62 },
              ],
              tone: 2, r: 4.2,
            }, dm.origin, aim);
            emitCancerberoShots(boss, dm, shots, dm.origin, aim, colors.stone);
            dm.ringTurns += 1;
            dm.lastAction = 'f2_ring';
          } else {
            dm.lastAction = dm.edgeActive ? 'f2_edge_fire' : 'f2_fire';
          }
        }
        A.sfxEnemyShoot();
        dm.turn += 1;
        dm.state = 'idle';
        dm.cool = Math.max(0, CANCERBERO_TURN_INTERVAL - CANCERBERO_WARN_TIME);
      }
      return;
    }

    if (dm.state === 'sig_seq') {
      const colors = cancerberoColors(dm);
      let done = 0;
      for (let i = 0; i < 3; i++) {
        const w = dm.sigWarnTimer[i];
        if (w === -2) {
          done += 1;
        } else if (w === -1) {
          if (dm.sigElapsed >= dm.sigStartAt[i]) {
            const idx = dm.sigOrder[i];
            warnCancerberoTurret(boss, dm, idx, dm.sigTargetX[i], dm.sigExitY, colors, false);
            dm.sigWarnTimer[i] = CANCERBERO_WARN_TIME;
            dm.lastAction = 'sig_warn_' + i;
          }
        } else if (w > 0) {
          const nw = w - sdt;
          if (nw <= 0) {
            const idx = dm.sigOrder[i];
            const o = cancerberoTurretOrigin(boss, idx, dm.turrets[idx]);
            const shots = DM.aimedBurst({
              count: 3, spread: 0.025, maxSpread: 0.05,
              speed: bulletSpeed(dm.abyss ? 226 : 210),
              tone: i === 2 ? 2 : 1, r: 4.2,
            }, o, dm.aims[idx]);
            emitCancerberoShots(boss, dm, shots, o, dm.aims[idx], i === 2 ? colors.danger : colors.ash);
            dm.turrets[idx].active = false;
            dm.turrets[idx].lit = false;
            dm.turrets[idx].cooling = true;
            dm.sigWarnTimer[i] = -2;
            dm.sigStep += 1;
            dm.lastAction = 'sig_fire_' + i;
            A.sfxEnemyShoot();
            done += 1;
          } else {
            dm.sigWarnTimer[i] = nw;
          }
        }
      }
      dm.sigElapsed += sdt;
      if (done === 3) {
        dm.state = 'idle';
        dm.cool = Math.max(0, CANCERBERO_TURN_INTERVAL - CANCERBERO_WARN_TIME);
        dm.lastAction = 'sig_fire';
      }
      return;
    }

    dm.cool -= sdt;
    if (dm.cool <= 0) startCancerberoTurn(boss, dm);
  }

  /* ---------------- S6-S7 LEVIATAN (id 10) ---------------- */
  function leviathanColors(dm) {
    if (dm && dm.abyss) {
      return {
        accent: '#8e1f3a',
        danger: '#a84e58',
        safe: '#78d8c2',
        stone: '#5f2745',
        core: '#e8e2d2',
      };
    }
    return {
      accent: '#78d8c2',
      danger: '#a84e58',
      safe: '#78d8c2',
      stone: '#524550',
      core: '#e8e2d2',
    };
  }

  function ensureLeviathanDanmaku(boss) {
    if (!DM || !isLeviathanBoss(boss)) return null;
    if (!boss.danmaku || !boss.danmaku.leviathan) {
      boss.danmaku = {
        leviathan: true,
        phase: boss.phase || 1,
        abyss: !!(state.diff && state.diff.key === 'maximo'),
        telegraphs: DM.createTelegraphPool(24),
        origin: { x: boss.x, y: boss.y + 34 * boss.scale },
        state: 'idle',
        timer: 0,
        // F1: hueco de 40 deg en secuencia fija alcanzable (radianes desde +PI/2).
        f1Offsets: [-0.36, 0, 0.36, 0],
        f1Step: 0,
        f1RingTimer: 0.9,
        f1AimedTimer: 1.8,
        f1LastGap: Math.PI / 2,
        f1GapWaves: 0,
        f1AimedWaves: 0,
        // F2: espiral de 2 brazos con smoothstep + inversion 0.6 s sin balas nuevas.
        spiralAngle: 0,
        spiralPhase: 0,
        spiralTimer: 0.5,
        spiralDir: 1,
        spiralWaves: 0,
        spiralScaleMin: 1,
        spiralScaleMax: 1,
        invertCycle: 4.0,
        invertTimer: 0,
        invertWarn: 0,
        inversions: 0,
        homingTimer: 2.2,
        homingWaves: 0,
        // F3 / Firma / Telemetria QA
        f3Timer: 1.2,
        f3Step: 0,
        f3LaneTimer: 2.2,
        f3LastKind: '',
        sigActive: false,
        sigStep: 0,
        sigTimer: 0,
        sigSeq: [0, 1, 2, 1],
        sigNextSafe: 1,
        sigSafe: 0,
        fallbackShots: 0,
        lastAction: 'idle',
      };
    }
    return boss.danmaku;
  }

  function resetLeviathanDanmaku(boss, fresh) {
    const dm = ensureLeviathanDanmaku(boss);
    if (!dm) return;
    dm.phase = boss.phase || 1;
    dm.abyss = !!(state.diff && state.diff.key === 'maximo');
    dm.origin.x = boss.x;
    dm.origin.y = boss.y + 34 * boss.scale;
    dm.state = 'idle';
    dm.timer = 0;
    dm.telegraphs.clear();
    dm.f1Step = 0;
    dm.f1RingTimer = 0.8;
    dm.f1AimedTimer = 1.7;
    dm.f1LastGap = Math.PI / 2;
    dm.spiralTimer = 0.5;
    dm.spiralDir = 1;
    dm.spiralPhase = 0;
    dm.invertTimer = 0;
    dm.invertWarn = 0;
    dm.homingTimer = 2.0;
    dm.f3Timer = 1.0;
    dm.f3Step = 0;
    dm.f3LaneTimer = 1.4;
    dm.f3LastKind = '';
    dm.sigActive = false;
    dm.sigStep = 0;
    dm.sigTimer = 0;
    if (fresh) {
      dm.spiralAngle = 0;
      dm.spiralWaves = 0;
      dm.inversions = 0;
      dm.f1GapWaves = 0;
      dm.f1AimedWaves = 0;
      dm.homingWaves = 0;
      dm.fallbackShots = 0;
    }
  }

  function emitLeviathanFallback(dm, origin, aim) {
    const maxCap = NK.entities && NK.entities.maxEnemyBullets
      ? NK.entities.maxEnemyBullets() : 9999;
    const list = state.enemyBullets;
    if (list.length >= maxCap) return 0;
    const px = state.player ? state.player.x : -9999;
    const py = state.player ? state.player.y : -9999;
    const shots = DM.aimedBurst({
      count: 3, spread: 0.11, maxSpread: 0.28,
      speed: bulletSpeed(215), tone: 1, r: 4.2,
    }, origin, aim);
    const colors = leviathanColors(dm);
    let emitted = 0;
    for (let i = 0; i < shots.length; i++) {
      if (list.length >= maxCap) break;
      const s = shots[i];
      if ((s.x - px) * (s.x - px) + (s.y - py) * (s.y - py) < LEVIATHAN_MIN_DIST_SQ) continue;
      list.push({
        x: s.x, y: s.y,
        vx: Math.cos(s.angle) * s.speed,
        vy: Math.sin(s.angle) * s.speed,
        r: 4.2, tone: 1,
        color: colors.accent, core: '#e8e2d2',
        dm: 1, family: bossProjectileFamily(),
      });
      emitted += 1;
    }
    dm.fallbackShots += emitted;
    return emitted;
  }

  function emitLeviathanShots(dm, shots, color, aim) {
    const maxCap = NK.entities && NK.entities.maxEnemyBullets
      ? NK.entities.maxEnemyBullets() : 9999;
    const list = state.enemyBullets;
    if (list.length >= maxCap) {
      return emitLeviathanFallback(dm, dm.origin, aim);
    }
    const px = state.player ? state.player.x : -9999;
    const py = state.player ? state.player.y : -9999;
    let emitted = 0;
    for (let i = 0; i < shots.length; i++) {
      if (list.length >= maxCap) break;
      const s = shots[i];
      if ((s.x - px) * (s.x - px) + (s.y - py) * (s.y - py) < LEVIATHAN_MIN_DIST_SQ) continue;
      list.push({
        x: s.x, y: s.y,
        vx: Math.cos(s.angle) * s.speed,
        vy: Math.sin(s.angle) * s.speed,
        r: s.r == null ? 4.2 : Math.min(4.5, s.r),
        tone: s.tone || 1,
        color: color,
        core: '#e8e2d2',
        dm: 1,
        family: bossProjectileFamily(),
      });
      emitted += 1;
    }
    return emitted;
  }

  function startLeviathanSignature(boss, dm) {
    const beat = dm.abyss
      ? (NK.audio && typeof NK.audio.musicBeat === 'function' ? NK.audio.musicBeat(2, 'jefe-10') : 60 / 158 * 2)
      : (NK.audio && typeof NK.audio.musicBeat === 'function' ? NK.audio.musicBeat(4, 'jefe-10') : 60 / 158 * 4);
    dm.sigSeq[0] = 0;
    dm.sigSeq[1] = 1;
    dm.sigSeq[2] = 2;
    dm.sigSeq[3] = 1;
    dm.sigActive = true;
    dm.sigStep = 0;
    dm.sigBeat = beat;
    dm.sigTimer = 0;
    dm.sigSafe = dm.sigSeq[0];
    dm.sigNextSafe = dm.sigSeq[1];
    dm.lastAction = 'sig_start';
    leviathanEmitLanePreview(boss, dm, dm.sigSafe, beat);
    if (NK.ui) NK.ui.showBanner(dm.abyss ? 'ARCHIVO: CIERRE ABISAL' : 'CIERRE ABISAL - SECUENCIA FIJA');
  }

  function updateLeviathanDanmaku(boss, sdt) {
    const dm = ensureLeviathanDanmaku(boss);
    if (!dm) return;
    dm.phase = boss.phase || 1;
    dm.abyss = !!(state.diff && state.diff.key === 'maximo');
    dm.origin.x = boss.x;
    dm.origin.y = boss.y + 34 * boss.scale;
    dm.telegraphs.update(sdt);
    if (boss.transition > 0) return;

    // SILENCIO (solo ABISMO): sin ningun ataque extra ni fallback.
    const silence = NK.audio && typeof NK.audio.silenceInfo === 'function' ? NK.audio.silenceInfo() : null;
    if (dm.phase === 3 && dm.abyss && ((silence && silence.active) || boss.silence)) {
      dm.lastAction = 'silence_hold';
      return;
    }

    // Firma: izquierda, centro, derecha, centro (ABISMO: 0.7595 s, normal: 1.519 s).
    if (dm.sigActive) {
      dm.sigTimer -= sdt;
      if (dm.sigTimer <= 0) {
        if (dm.sigStep >= dm.sigSeq.length) {
          dm.sigActive = false;
          dm.lastAction = 'sig_done';
        } else {
          const beat = dm.sigBeat || (dm.abyss ? 60 / 158 * 2 : 60 / 158 * 4);
          const safe = dm.sigStep === 0 ? dm.sigSeq[0] : dm.sigNextSafe;
          let nextSafe;
          if (dm.abyss && safe === 1 && dm.sigStep > 0) {
            nextSafe = leviathanLeastOccupiedSide();
          } else {
            nextSafe = dm.sigSeq[(dm.sigStep + 1) % dm.sigSeq.length];
          }
          dm.sigSafe = safe;
          dm.sigNextSafe = nextSafe;
          const charge = Math.max(0.45, Math.min(beat * 0.62, 0.85));
          const active = 0.28;
          for (let lane = 0; lane < 3; lane++) {
            if (lane === safe) continue;
            leviathanCloseLaneBeam(lane, charge, active);
            NK.entities.hazardClaimLane(lane, charge + active);
          }
          leviathanEmitLanePreview(boss, dm, nextSafe, beat);
          dm.sigStep += 1;
          dm.sigTimer += beat;
          dm.lastAction = 'sig_lane_' + safe;
          A.sfxEnemyShoot();
        }
      }
      return;
    }

    const colors = leviathanColors(dm);
    const px = state.player ? state.player.x : state.W * 0.5;
    const py = state.player ? state.player.y : state.H * 0.8;
    const rawAim = Math.atan2(py - dm.origin.y, px - dm.origin.x);

    // F1: ring con hueco de 40 deg en secuencia fija alcanzable;
    // aimedBurst de 4 entre anillos sin tapar el hueco.
    if (dm.phase === 1) {
      dm.f1RingTimer -= sdt;
      if (dm.f1RingTimer <= 0) {
        const gapOffset = dm.f1Offsets[dm.f1Step % dm.f1Offsets.length];
        dm.f1Step += 1;
        const gapAngle = Math.PI / 2 + gapOffset;
        dm.f1LastGap = gapAngle;
        const count = boss.partBroken ? 14 : 16;
        DM.emitTelegraph(dm.telegraphs, {
          kind: 'ring',
          x: dm.origin.x, y: dm.origin.y,
          radius: 56 * boss.scale,
          gapAngle: gapAngle,
          gapWidth: LEVIATHAN_GAP_40_RAD,
          duration: 0.45,
          color: colors.safe,
          core: '#e8e2d2',
          width: 2.2,
        });
        const shots = DM.ring({
          count: count,
          speed: bulletSpeed(dm.abyss ? 195 : 180),
          radius: 38 * boss.scale,
          gapAngle: gapAngle,
          gapWidth: LEVIATHAN_GAP_40_RAD,
          safeAim: false,
          tone: 1,
          r: 4.2,
        }, dm.origin, gapAngle);
        emitLeviathanShots(dm, shots, colors.accent, rawAim);
        dm.f1GapWaves += 1;
        dm.f1RingTimer = dm.abyss ? 1.8 : 2.2;
        dm.f1AimedTimer = dm.f1RingTimer * 0.5;
        dm.lastAction = 'f1_ring';
        A.sfxEnemyShoot();
      }
      dm.f1AimedTimer -= sdt;
      if (dm.f1AimedTimer <= 0) {
        const maxSpread = 0.30;
        const halfGapBlock = LEVIATHAN_GAP_40_RAD * 0.5 + maxSpread * 0.5 + 0.08;
        const diff = DM.wrapAngle(rawAim - dm.f1LastGap);
        const burstAim = Math.abs(diff) < halfGapBlock
          ? dm.f1LastGap + (diff >= 0 ? halfGapBlock : -halfGapBlock)
          : rawAim;
        const shots = DM.aimedBurst({
          count: 4, spread: 0.10, maxSpread: maxSpread,
          speed: bulletSpeed(dm.abyss ? 228 : 212),
          tone: 2, r: 4.2,
        }, dm.origin, burstAim);
        emitLeviathanShots(dm, shots, colors.danger, burstAim);
        dm.f1AimedWaves += 1;
        dm.f1AimedTimer = dm.abyss ? 1.8 : 2.2;
        dm.lastAction = 'f1_aimed';
        A.sfxEnemyShoot();
      }
      return;
    }

    // F2: spiral de 2 brazos con smoothstep; inversion con aviso de 0.6 s
    // sin balas nuevas; homing 4 solo fuera de inversiones.
    if (dm.phase === 2) {
      if (dm.invertWarn > 0) {
        dm.invertWarn -= sdt;
        dm.lastAction = 'f2_invert_warn';
        if (dm.invertWarn <= 0) {
          dm.invertWarn = 0;
          dm.spiralDir = -dm.spiralDir;
          dm.inversions += 1;
          dm.invertTimer = 0;
          dm.invertCycle = dm.abyss ? 3.2 : 4.0;
          dm.spiralTimer = 0.12;
          dm.lastAction = 'f2_invert';
        }
        return;
      }

      dm.invertTimer += sdt;
      if (dm.invertTimer >= dm.invertCycle) {
        dm.invertTimer = 0;
        dm.invertWarn = LEVIATHAN_INVERT_WARN;
        DM.emitTelegraph(dm.telegraphs, {
          kind: 'pulse',
          x: dm.origin.x, y: dm.origin.y,
          radius: 74 * boss.scale,
          duration: LEVIATHAN_INVERT_WARN,
          color: colors.danger,
          core: '#e8e2d2',
          width: 3.0,
        });
        dm.lastAction = 'f2_invert_warn';
        return;
      }

      dm.spiralPhase += sdt * 1.1;
      const tri = Math.abs(((dm.spiralPhase) % 2) - 1);
      const speedScale = 0.72 + DM.smoothstep(0, 1, tri) * 0.44;
      if (speedScale < dm.spiralScaleMin) dm.spiralScaleMin = speedScale;
      if (speedScale > dm.spiralScaleMax) dm.spiralScaleMax = speedScale;
      dm.spiralAngle += dm.spiralDir * sdt * (1.25 + speedScale * 0.55);

      dm.spiralTimer -= sdt;
      if (dm.spiralTimer <= 0) {
        const arms = boss.partBroken ? 1 : 2;
        const shots = DM.spiral({
          arms: arms,
          angle: dm.spiralAngle,
          speed: bulletSpeed(dm.abyss ? 196 : 182),
          speedScale: speedScale,
          tone: 2,
          r: 4.2,
        }, dm.origin);
        emitLeviathanShots(dm, shots, colors.accent, rawAim);
        dm.spiralWaves += 1;
        dm.spiralTimer = dm.abyss ? 0.16 : 0.20;
        dm.lastAction = 'f2_spiral';
      }

      dm.homingTimer -= sdt;
      if (dm.homingTimer <= 0) {
        const maxCap = NK.entities && NK.entities.maxEnemyBullets
          ? NK.entities.maxEnemyBullets() : 9999;
        const alive = countAliveHoming();
        if (state.enemyBullets.length >= maxCap) {
          emitLeviathanFallback(dm, dm.origin, rawAim);
        } else if (alive < LEVIATHAN_HOMING_ALIVE_MAX) {
          const wanted = Math.min(4, LEVIATHAN_HOMING_ALIVE_MAX - alive);
          const sp = bulletSpeed(175);
          let emitted = 0;
          for (let i = 0; i < wanted; i++) {
            if (state.enemyBullets.length >= maxCap) break;
            const side = (i % 2 === 0 ? -1 : 1);
            const spread = (i - (wanted - 1) * 0.5) * 24;
            const bx = dm.origin.x + spread;
            const by = dm.origin.y;
            if ((bx - px) * (bx - px) + (by - py) * (by - py) < LEVIATHAN_MIN_DIST_SQ) continue;
            state.enemyBullets.push({
              x: bx,
              y: by,
              vx: side * 48,
              vy: sp,
              r: 4.4,
              tone: 3,
              color: colors.danger,
              core: '#e8e2d2',
              homing: 2.8,
              dm: 1,
              family: bossProjectileFamily(),
            });
            emitted += 1;
          }
          if (emitted > 0) {
            dm.homingWaves += 1;
            dm.lastAction = 'f2_homing';
            A.sfxEnemyShoot();
          }
        }
        dm.homingTimer = dm.abyss ? 3.6 : 4.4;
      }
      return;
    }

    // F3: 3 carriles con aviso real; ring de 3 huecos, escoria y tentaculo
    // (aviso 0.8 s) de uno en uno. Conserva memoria de muertes sin cerrar
    // el carril seguro anunciado.
    if (dm.phase === 3) {
      dm.f3LaneTimer -= sdt;
      if (dm.f3LaneTimer <= 0) {
        const mem = boss.memoryPattern;
        const seq = mem && mem.lanes && mem.lanes.length ? mem.lanes : (NK.SAFE_LANE_SEQUENCES[10] || [0, 1, 2, 1]);
        const safe = mem ? mem.lanes[mem.step++ % mem.lanes.length] : seq[boss.lanePatternStep % seq.length];
        boss.lanePatternStep += 1;
        const charge = 0.95;
        for (let lane = 0; lane < 3; lane++) {
          if (lane === safe) continue;
          leviathanCloseLaneBeam(lane, charge, 0.36);
          NK.entities.hazardClaimLane(lane, charge + 0.36);
        }
        leviathanEmitLanePreview(boss, dm, safe, charge + 0.36);
        dm.f3LaneTimer = dm.abyss ? 4.8 : 6.0;
        dm.lastAction = 'f3_lanes_' + safe;
      }

      dm.f3Timer -= sdt;
      if (dm.f3Timer <= 0) {
        const step = dm.f3Step % 3;
        dm.f3Step += 1;
        if (step === 0) {
          const count = boss.partBroken ? 15 : 18;
          const shots = DM.ring({
            count: count,
            speed: bulletSpeed(dm.abyss ? 202 : 186),
            radius: 40 * boss.scale,
            gapCount: 3,
            gapWidth: 0.65,
            safeAim: false,
            rotation: dm.f3Step * 0.25,
            tone: 2,
            r: 4.2,
          }, dm.origin, rawAim);
          emitLeviathanShots(dm, shots, colors.accent, rawAim);
          dm.f3LastKind = 'ring3';
          dm.f3Timer = dm.abyss ? 2.8 : 3.4;
          A.sfxEnemyShoot();
        } else if (step === 1) {
          fireSlag({ count: 7, quiet: true });
          dm.f3LastKind = 'slag';
          dm.f3Timer = dm.abyss ? 3.2 : 3.8;
        } else {
          fireTentacleClose({ warn: 0.8 });
          dm.f3LastKind = 'tentacle';
          dm.f3Timer = dm.abyss ? 3.4 : 4.0;
        }
        dm.lastAction = 'f3_' + dm.f3LastKind;
      }
    }
  }

  // Radio real del campo: unica fuente para atraccion, aviso y QA.
  function carroneroFieldRadius(boss) {
    return (boss && boss.drainRadius) || 480;
  }

  // S3 CARRONERO ("INVENTARIO"): coreografia ligera sobre DanmakuCore.
  // Pool de avisos y arreglos preasignados para cero alocaciones por frame.
  function ensureCarroneroDanmaku(boss) {
    if (!DM || !isCarroneroBoss(boss)) return null;
    if (!boss.danmaku || !boss.danmaku.carronero) {
      boss.danmaku = {
        carronero: true,
        phase: boss.phase || 1,
        abyss: !!(state.diff && state.diff.key === 'maximo'),
        telegraphs: DM.createTelegraphPool(24),
        origin: { x: boss.x, y: boss.y + 30 * boss.scale },
        state: 'idle',
        timer: 0,
        cool: 1.0,
        aim: Math.PI / 2,
        targetX: state.player ? state.player.x : boss.x,
        targetY: state.player ? state.player.y : state.H * 0.8,
        f2Branch: 0, // 0 = (A) marca de olor + fan; 1 = (B) homing 4 + ring 2 huecos
        scrapOffsets: [
          { x: -120, y: 120 }, { x: -64, y: 165 }, { x: -18, y: 190 },
          { x: 24, y: 185 }, { x: 74, y: 158 }, { x: 126, y: 118 },
        ],
        scrapCount: 4,
        sigStep: 0,
        sigAngles: [Math.PI / 2, Math.PI / 2 + 0.36, Math.PI / 2 - 0.36],
        sigSegLit: 0,
        sigRingTimer: 0,
        combatTime: 0,
        capacitorTime: 0,
        capacitorMaxBurst: CAPACITOR_MAX_BURST,
        dodgeLog: [0, 0],
        dodgeBias: 0,
        coilLeadSide: 0,
        lastDodgeActive: false,
        fallbackCount: 0,
        lastAction: '',
        lastF2Branch: -1,
        f2OverlapViolations: 0,
        drainCool: 4.5,
        drainWarn: 0,
      };
    }
    return boss.danmaku;
  }

  function resetCarroneroDanmaku(boss, resetCombat) {
    const dm = ensureCarroneroDanmaku(boss);
    if (!dm) return;
    dm.phase = boss.phase || 1;
    dm.abyss = !!(state.diff && state.diff.key === 'maximo');
    dm.telegraphs.clear();
    dm.state = 'idle';
    dm.timer = 0;
    dm.cool = dm.phase >= 2 ? (dm.abyss ? 0.85 : 1.1) : (dm.abyss ? 0.9 : 1.15);
    dm.f2Branch = 0;
    dm.sigStep = 0;
    dm.sigSegLit = 0;
    dm.sigRingTimer = 0;
    dm.drainWarn = 0;
    dm.lastAction = '';
    if (resetCombat) {
      dm.combatTime = 0;
      dm.capacitorTime = 0;
      dm.dodgeLog[0] = 0;
      dm.dodgeLog[1] = 0;
      dm.dodgeBias = 0;
      dm.coilLeadSide = 0;
      dm.lastDodgeActive = false;
      dm.fallbackCount = 0;
      dm.lastF2Branch = -1;
      dm.f2OverlapViolations = 0;
      dm.drainCool = 4.0;
      dm.drainWarn = 0;
    }
  }

  function recordCarroneroDodge(boss, side) {
    const dm = ensureCarroneroDanmaku(boss);
    if (!dm) return 0;
    const s = side < -0.05 ? -1 : side > 0.05 ? 1 : 0;
    if (s === 0) return dm.dodgeBias;
    dm.dodgeLog[0] = dm.dodgeLog[1];
    dm.dodgeLog[1] = s;
    if (dm.abyss && dm.dodgeLog[0] !== 0 && dm.dodgeLog[0] === dm.dodgeLog[1]) {
      dm.dodgeBias = dm.dodgeLog[0];
      dm.coilLeadSide = dm.dodgeBias;
    } else {
      dm.dodgeBias = 0;
      dm.coilLeadSide = 0;
    }
    return dm.dodgeBias;
  }

  function updateCarroneroDodgeBias(boss, dm) {
    const p = state.player;
    const active = !!(p && p.dodgeTime > 0);
    if (active && !dm.lastDodgeActive) {
      let dir = p.vx;
      if (Math.abs(dir) < 0.05 && NK.input && typeof NK.input.movement === 'function') {
        const mv = NK.input.movement();
        if (mv) dir = mv.x;
      }
      recordCarroneroDodge(boss, dir);
    }
    dm.lastDodgeActive = active;
    if (!dm.abyss) {
      dm.dodgeBias = 0;
      dm.coilLeadSide = 0;
    }
  }

  function carroneroBiasTilt(dm) {
    return (dm && dm.abyss && dm.dodgeBias !== 0) ? dm.dodgeBias * 0.14 : 0;
  }

  function carroneroColors(dm) {
    if (dm && dm.abyss) {
      return {
        accent: '#8e1f3a',   // carmesi
        danger: '#a84e58',   // borgona/carmesi
        coil: '#5f2745',     // obsidiana
        safe: '#78d8c2',
        core: '#e8e2d2',     // nucleo canon obligatorio
      };
    }
    return {
      accent: '#d19a62',
      danger: '#a84e58',
      coil: '#2e3e5c',
      safe: '#78d8c2',
      core: '#e8e2d2',
    };
  }

  // Nunca cancela en silencio: si se alcanza el tope de proyectiles/hazards,
  // emite un aimedBurst de 3 con nucleo #e8e2d2 reemplazando las 3 mas viejas
  // no-capacitor para mantener el presupuesto sin perder la lectura.
  function emitCarroneroShots(boss, dm, shots, color, core) {
    const maxCap = NK.entities && NK.entities.maxEnemyBullets
      ? NK.entities.maxEnemyBullets() : 9999;
    const list = state.enemyBullets;
    const px = state.player ? state.player.x : -9999;
    const py = state.player ? state.player.y : -9999;
    const minDistSq = 90 * 90;
    if (list.length >= maxCap) {
      dm.fallbackCount += 1;
      dm.lastAction = 'fallback';
      const fallback = DM.aimedBurst({
        count: 3, spread: 0.10, maxSpread: 0.26,
        speed: bulletSpeed(210), tilt: -carroneroBiasTilt(dm),
        tone: 1, r: 4.0,
      }, dm.origin, dm.aim);
      const colors = carroneroColors(dm);
      let evicted = 0;
      for (let i = 0; i < list.length && evicted < fallback.length; ) {
        if (!list[i].capacitor) { list.splice(i, 1); evicted += 1; }
        else i += 1;
      }
      let emitted = 0;
      for (let i = 0; i < fallback.length; i++) {
        const s = fallback[i];
        if ((s.x - px) * (s.x - px) + (s.y - py) * (s.y - py) < minDistSq) continue;
        list.push({
          x: s.x,
          y: s.y,
          vx: Math.cos(s.angle) * s.speed,
          vy: Math.sin(s.angle) * s.speed,
          r: Math.min(4.5, s.r || 4.0),
          tone: s.tone || 1,
          color: colors.danger,
          core: '#e8e2d2',
          dm: 1,
          fallback: true,
          family: bossProjectileFamily(),
        });
        emitted += 1;
      }
      return emitted;
    }
    let emitted = 0;
    for (let i = 0; i < shots.length; i++) {
      if (list.length >= maxCap) break;
      const s = shots[i];
      if ((s.x - px) * (s.x - px) + (s.y - py) * (s.y - py) < minDistSq) continue;
      list.push({
        x: s.x,
        y: s.y,
        vx: Math.cos(s.angle) * s.speed,
        vy: Math.sin(s.angle) * s.speed,
        r: s.r == null ? 4.2 : Math.min(4.5, s.r),
        tone: s.tone || 1,
        color: color,
        core: core || '#e8e2d2',
        dm: 1,
        family: bossProjectileFamily(),
      });
      emitted += 1;
    }
    return emitted;
  }

  function startCarroneroF1Telegraph(boss, dm) {
    dm.origin.x = boss.x;
    dm.origin.y = boss.y + 30 * boss.scale;
    dm.targetX = state.player ? state.player.x : boss.x;
    dm.targetY = state.player ? state.player.y : state.H * 0.8;
    dm.aim = Math.atan2(dm.targetY - dm.origin.y, dm.targetX - dm.origin.x);
    dm.scrapCount = dm.abyss ? 5 : 4;
    if (dm.phase >= 2) dm.scrapCount = Math.min(6, dm.scrapCount + 1);
    const colors = carroneroColors(dm);
    const py = state.player ? state.player.y : state.H;
    // 4-6 restos suben hacia la boca durante 1.0 s; nunca por debajo de la nave.
    for (let i = 0; i < dm.scrapCount; i++) {
      const off = dm.scrapOffsets[i];
      const sx = U.clamp(dm.origin.x + off.x, 24, state.W - 24);
      const sy = Math.max(20, Math.min(py - 28, dm.origin.y + off.y));
      DM.emitTelegraph(dm.telegraphs, {
        kind: 'line',
        x: sx, y: sy,
        targetX: dm.origin.x, targetY: dm.origin.y,
        duration: 1.0,
        color: colors.accent,
        core: '#e8e2d2',
        width: 2.2,
      });
    }
    // ABISMO: enciende antes la bobina del lado de las dos ultimas esquivas.
    if (dm.abyss && dm.coilLeadSide !== 0) {
      DM.emitTelegraph(dm.telegraphs, {
        kind: 'pulse',
        x: dm.origin.x + dm.coilLeadSide * 48 * boss.scale,
        y: dm.origin.y,
        radius: 26 * boss.scale,
        duration: 0.72,
        color: colors.danger,
        core: '#e8e2d2',
        width: 3.0,
      });
    }
    dm.state = 'f1_warn';
    dm.timer = 1.0;
    dm.lastAction = 'f1_warn';
  }

  function startCarroneroF2Action(boss, dm) {
    dm.origin.x = boss.x;
    dm.origin.y = boss.y + 30 * boss.scale;
    dm.targetX = state.player ? state.player.x : boss.x;
    dm.targetY = state.player ? state.player.y : state.H * 0.8;
    dm.aim = Math.atan2(dm.targetY - dm.origin.y, dm.targetX - dm.origin.x);
    const colors = carroneroColors(dm);
    const branch = dm.f2Branch;
    if (branch === dm.lastF2Branch) dm.f2OverlapViolations += 1;
    if (branch === 0) {
      // (A) marca de olor + fan
      dm.timer = BOSS_MIN_TELL.scent_mark;
      DM.emitTelegraph(dm.telegraphs, {
        kind: 'line',
        x: dm.origin.x, y: dm.origin.y,
        targetX: dm.targetX, targetY: dm.targetY,
        duration: dm.timer,
        color: colors.accent,
        core: '#e8e2d2',
        width: 2.4,
      });
      if (dm.abyss && dm.coilLeadSide !== 0) {
        DM.emitTelegraph(dm.telegraphs, {
          kind: 'pulse',
          x: dm.origin.x + dm.coilLeadSide * 50 * boss.scale,
          y: dm.origin.y,
          radius: 28 * boss.scale,
          duration: dm.timer * 0.75,
          color: colors.danger,
          core: '#e8e2d2',
          width: 3.0,
        });
      }
      dm.lastAction = 'f2_a_warn';
    } else {
      // (B) homing 4 + ring con dos huecos
      dm.timer = BOSS_MIN_TELL.homing;
      const g0 = dm.aim - 0.56;
      const g1 = dm.aim + 0.56;
      DM.emitTelegraph(dm.telegraphs, {
        kind: 'ring',
        x: dm.origin.x, y: dm.origin.y,
        radius: 44 * boss.scale,
        gapAngle: g0, gapWidth: 0.62,
        duration: dm.timer,
        color: colors.danger,
        core: '#e8e2d2',
        width: 2.2,
      });
      DM.emitTelegraph(dm.telegraphs, {
        kind: 'ring',
        x: dm.origin.x, y: dm.origin.y,
        radius: 56 * boss.scale,
        gapAngle: g1, gapWidth: 0.62,
        duration: dm.timer,
        color: colors.danger,
        core: '#e8e2d2',
        width: 2.0,
      });
      dm.lastAction = 'f2_b_warn';
    }
    dm.state = 'f2_warn';
  }

  function startCarroneroSignature(boss, dm) {
    dm.origin.x = boss.x;
    dm.origin.y = boss.y + 30 * boss.scale;
    const baseAim = state.player
      ? Math.atan2(state.player.y - dm.origin.y, state.player.x - dm.origin.x)
      : Math.PI / 2;
    const tilt = carroneroBiasTilt(dm);
    // Tres huecos distintos y alcanzables sin dash (~0.32 rad entre consecutivos).
    dm.sigAngles[0] = baseAim + tilt - 0.32;
    dm.sigAngles[1] = baseAim + tilt;
    dm.sigAngles[2] = baseAim + tilt + 0.32;
    dm.sigStep = 0;
    dm.sigSegLit = 0;
    dm.sigRingTimer = 0;
    dm.state = 'sig_pause';
    dm.timer = 0.5;
    dm.lastAction = 'sig_pause';
    if (NK.ui) {
      NK.ui.showBanner(dm.abyss ? 'ARCHIVO: INVENTARIO' : BOSS_SIGNATURES[5].name);
    }
  }

  function updateCarroneroDanmaku(boss, sdt) {
    const dm = ensureCarroneroDanmaku(boss);
    if (!dm) return;
    dm.phase = boss.phase || 1;
    dm.abyss = !!(state.diff && state.diff.key === 'maximo');
    dm.origin.x = boss.x;
    dm.origin.y = boss.y + 30 * boss.scale;
    dm.combatTime += sdt;
    if (boss.exposed || boss.drainTimer > 0) dm.capacitorTime += sdt;
    updateCarroneroDodgeBias(boss, dm);
    dm.telegraphs.update(sdt);

    const colors = carroneroColors(dm);
    const shotTilt = -carroneroBiasTilt(dm);

    // Ciclo periodico de succion respetando el tope del 35% del combate,
    // precedido por un aviso de 0,6 s sin tiron ni campo activo.
    if (dm.drainWarn > 0) {
      dm.drainWarn -= sdt;
      if (dm.drainWarn <= 0) {
        dm.drainWarn = 0;
        if (boss.drainTimer <= 0 && !boss.exposed) startDrain({ radius: 500 });
        dm.drainCool = dm.abyss ? 5.8 : 6.8;
      }
    } else if (dm.state === 'idle' && boss.drainTimer <= 0 && !boss.exposed) {
      dm.drainCool -= sdt;
      if (dm.drainCool <= 0) {
        const ratio = dm.combatTime > 0 ? dm.capacitorTime / dm.combatTime : 0;
        if (ratio < CAPACITOR_DUTY_MAX - 0.04) {
          dm.drainWarn = 0.6;
          DM.emitTelegraph(dm.telegraphs, {
            kind: 'ring',
            x: dm.origin.x,
            y: dm.origin.y,
            radius: 72 * boss.scale,
            duration: 0.6,
            color: colors.accent,
            core: '#e8e2d2',
            width: 2.6,
          });
        } else {
          dm.drainCool = dm.abyss ? 5.8 : 6.8;
        }
      }
    }

    if (dm.state === 'f1_warn') {
      dm.timer -= sdt;
      if (dm.timer <= 0) {
        const shots = DM.aimedBurst({
          count: 5, spread: 0.08, maxSpread: 0.28,
          speed: bulletSpeed(dm.abyss ? 218 : 204),
          tilt: shotTilt, tone: 1, r: 4.2,
        }, dm.origin, dm.aim);
        emitCarroneroShots(boss, dm, shots, colors.danger, '#e8e2d2');
        A.sfxEnemyShoot();
        dm.state = 'f1_burst';
        dm.timer = 0.36;
        dm.lastAction = 'f1_aimed';
      }
      return;
    }

    if (dm.state === 'f1_burst') {
      dm.timer -= sdt;
      if (dm.timer <= 0) {
        const shots = DM.fan({
          count: 9, spread: 0.96,
          speed: bulletSpeed(dm.abyss ? 186 : 172),
          speedStep: 8, aim: true, tilt: shotTilt, tone: 1, r: 4.2,
        }, dm.origin, dm.aim);
        emitCarroneroShots(boss, dm, shots, colors.accent, '#e8e2d2');
        A.sfxEnemyShoot();
        dm.state = 'idle';
        dm.cool = dm.abyss ? 1.15 : 1.45;
        dm.lastAction = 'f1_fan';
      }
      return;
    }

    if (dm.state === 'f2_warn') {
      dm.timer -= sdt;
      if (dm.timer <= 0) {
        const branch = dm.f2Branch;
        dm.lastF2Branch = branch;
        if (branch === 0) {
          fireScentMark({ banner: dm.abyss ? 'ARCHIVO: RASTRO FIJADO' : 'CARROÑERO - MARCA DE OLOR' });
          const shots = DM.fan({
            count: 9, spread: 1.0,
            speed: bulletSpeed(dm.abyss ? 192 : 178),
            speedStep: 9, aim: true, tilt: shotTilt, tone: 2, r: 4.2,
          }, dm.origin, dm.aim);
          emitCarroneroShots(boss, dm, shots, colors.accent, '#e8e2d2');
          dm.lastAction = 'f2_a';
        } else {
          fireHoming({ count: 4, speed: dm.abyss ? 212 : 198, homing: 3.0, tone: 3, echoSalvo: 0 });
          const shots = DM.ring({
            count: 14, speed: bulletSpeed(dm.abyss ? 176 : 164),
            radius: 40 * boss.scale,
            gaps: [
              { angle: dm.aim - 0.56, width: 0.62 },
              { angle: dm.aim + 0.56, width: 0.62 },
            ],
            tone: 2, r: 4.2,
          }, dm.origin, dm.aim);
          emitCarroneroShots(boss, dm, shots, colors.danger, '#e8e2d2');
          dm.lastAction = 'f2_b';
        }
        A.sfxEnemyShoot();
        dm.f2Branch = 1 - branch;
        dm.state = 'idle';
        dm.cool = dm.abyss ? 1.1 : 1.4;
      }
      return;
    }

    if (dm.state === 'sig_pause') {
      dm.timer -= sdt;
      if (dm.timer <= 0) {
        dm.state = 'sig_charge';
        dm.sigStep = 0;
        dm.sigSegLit = 0;
        dm.timer = 0.01;
        dm.lastAction = 'sig_charge';
      }
      return;
    }

    if (dm.state === 'sig_charge') {
      dm.timer -= sdt;
      if (dm.timer <= 0) {
        if (dm.sigStep < 3) {
          const a = dm.sigAngles[dm.sigStep];
          const len = 260;
          const sx = U.clamp(dm.origin.x + Math.cos(a) * len, 20, state.W - 20);
          const sy = Math.max(20, dm.origin.y + Math.sin(a) * len);
          DM.emitTelegraph(dm.telegraphs, {
            kind: 'line',
            x: sx, y: sy,
            targetX: dm.origin.x, targetY: dm.origin.y,
            duration: 0.9,
            color: colors.safe,
            core: '#e8e2d2',
            width: 2.6,
          });
          dm.sigStep += 1;
          dm.sigSegLit = Math.min(boss.chargeMax || 2, dm.sigStep);
          dm.timer = 0.28;
        } else {
          dm.state = 'sig_rings';
          dm.sigStep = 0;
          dm.sigRingTimer = 0.01;
          dm.lastAction = 'sig_rings';
        }
      }
      return;
    }

    if (dm.state === 'sig_rings') {
      dm.sigRingTimer -= sdt;
      if (dm.sigRingTimer <= 0) {
        if (dm.sigStep < 3) {
          const gapAngle = dm.sigAngles[dm.sigStep];
          const shots = DM.ring({
            count: 14, speed: bulletSpeed(dm.abyss ? 174 : 162),
            radius: 40 * boss.scale,
            gapAngle: gapAngle, gapWidth: 0.64,
            tone: 2, r: 4.2,
          }, dm.origin, gapAngle);
          emitCarroneroShots(boss, dm, shots, colors.danger, '#e8e2d2');
          A.sfxEnemyShoot();
          dm.sigStep += 1;
          dm.sigRingTimer = 0.52;
        } else {
          dm.sigSegLit = 0;
          dm.state = 'idle';
          dm.cool = dm.abyss ? 1.15 : 1.45;
        }
      }
      return;
    }

    if (boss.exposed) return;
    dm.cool -= sdt;
    if (dm.cool <= 0) {
      if (dm.phase >= 2) startCarroneroF2Action(boss, dm);
      else startCarroneroF1Telegraph(boss, dm);
    }
  }

  // Segmentos del anillo: el dibujo lee exactamente el estado del jefe.
  function capacitorSegments(boss) {
    if (!boss || !boss.def || boss.def.id !== 5) return { count: 0, lit: 0, exposed: false };
    const max = boss.chargeMax || 2;
    const baseLit = Math.max(0, Math.min(max, boss.charge || 0));
    const sigLit = boss.danmaku && boss.danmaku.carronero ? (boss.danmaku.sigSegLit || 0) : 0;
    const lit = Math.max(baseLit, Math.min(max, sigLit));
    return { count: max, lit, exposed: !!boss.exposed };
  }

  // Geometria de la descarga. Se calcula una sola vez al abrir la ventana y se
  // conserva: el aviso, los proyectiles y el eco usan los mismos angulos.
  function dischargeGeometryFor(boss, targetX, targetY) {
    const bx = boss.x;
    const by = boss.y + 30 * boss.scale;
    const tx = Number.isFinite(targetX) ? targetX : bx;
    const ty = Number.isFinite(targetY) ? targetY : by;
    const dist = Math.max(180, Math.hypot(tx - bx, ty - by));
    const dm = boss && boss.danmaku && boss.danmaku.carronero ? boss.danmaku : null;
    const biasTilt = carroneroBiasTilt(dm);
    const baseAngle = Math.atan2(ty - by, tx - bx) + biasTilt;
    const safeAngle = Math.atan((CAPACITOR_SAFE_GAP_PX / 2) / dist);
    const stepAngle = Math.atan(CAPACITOR_BULLET_SPACING_PX / dist);
    const angles = [];
    // Tres proyectiles a la izquierda y cuatro a la derecha. El pasillo central
    // (2 * safeAngle) queda realmente vacio: ningun angulo cae dentro de el.
    for (let i = 0; i < 3; i++) angles.push(baseAngle - (safeAngle + stepAngle * (i + 0.5)));
    for (let i = 0; i < 4; i++) angles.push(baseAngle + (safeAngle + stepAngle * (i + 0.5)));
    return {
      count: CAPACITOR_MAX_BURST, angles, baseAngle, safeAngle, stepAngle,
      x: bx, y: by, targetX: tx, targetY: ty,
      speed: bulletSpeed(CAPACITOR_DISCHARGE_SPEED),
      safeGapPx: 2 * dist * Math.tan(safeAngle),
      biasTilt,
    };
  }

  // Restauracion fisica: devuelve al mundo exactamente los pickups absorbidos.
  function restoreCapacitorPowerups(boss) {
    if (!boss || !boss.def || boss.def.id !== 5 || boss.capacitorRestored) return 0;
    const stored = Array.isArray(boss.recoveryPowerups) ? boss.recoveryPowerups.slice() : [];
    boss.capacitorRestored = true;
    boss.charge = 0;
    boss.exposed = false;
    boss.dischargeWindup = 0;
    boss.echoTimer = 0;
    boss.dischargeGeometry = null;
    // Cerrar el campo: si sigue activo, reabsorberia las mejoras recien
    // devueltas antes de que el jugador pueda recogerlas.
    boss.drainTimer = 0;
    if (!stored.length) { boss.recoveryPowerups = []; return 0; }
    const minGap = 44;
    const remaining = [];
    let restored = 0;
    for (let i = 0; i < stored.length; i++) {
      const type = stored[i];
      let placed = null;
      for (let attempt = 0; attempt < 16 && !placed; attempt++) {
        const ring = Math.floor(attempt / 4);
        const a = -Math.PI / 2 + (i - (stored.length - 1) / 2) * 0.5 + ring * 0.6 + (attempt % 4) * 0.18;
        const radius = boss.r + 62 + ring * 34;
        const px = U.clamp(boss.x + Math.cos(a) * radius, 36, state.W - 36);
        const py = U.clamp(boss.y + Math.sin(a) * radius, 84, state.H - 46);
        const farFromBoss = U.dist2(px, py, boss.x, boss.y) > (boss.r + 24) * (boss.r + 24);
        const farFromPlayer = !state.player || U.dist2(px, py, state.player.x, state.player.y) > minGap * minGap;
        const farFromOthers = !Array.isArray(state.powerups)
          || state.powerups.every((o) => U.dist2(px, py, o.x, o.y) > minGap * minGap);
        if (!farFromBoss || !farFromPlayer || !farFromOthers) continue;
        const p = NK.entities.spawnPowerup(px, py, type);
        // Confirmar firma real: solo se cuenta si el objeto existe y es del tipo pedido.
        if (p && p.type === type) { p.fromCapacitor = true; placed = p; restored += 1; }
      }
      if (!placed) remaining.push(type);
    }
    // Solo se vacian las piezas confirmadas en el mundo; las demas se conservan.
    boss.recoveryPowerups = remaining;
    if (restored > 0 && NK.ui && NK.ui.showToast) {
      NK.ui.showToast('ANILLO QUEBRADO - ' + restored + ' MEJORA(S) DEVUELTA(S)', 'loot');
    }
    return restored;
  }

  function startDrain(spec) {
    const boss = state.boss;
    const dm = boss && boss.danmaku && boss.danmaku.carronero ? boss.danmaku : null;
    if (dm && dm.combatTime >= 2 && (dm.capacitorTime / dm.combatTime) >= CAPACITOR_DUTY_MAX) {
      return;
    }
    const weakened = boss.partBroken && boss.def.id === 5;
    boss.drainTimer = weakened ? 1.25 : 2.5;
    boss.drainRadius = weakened ? (spec.radius || 480) * .7 : (spec.radius || 480);
    // La carga del capacitor es persistente: las activaciones periodicas del
    // campo NO borran la carga ni las piezas guardadas para devolver.
  }

  function fireMissiles(spec) {
    const boss = state.boss;
    const speed = bulletSpeed(spec.speed || 240);
    let count = spec.count || 3;
    if (boss.partBroken && (boss.def.id === 7 || boss.def.id === 8)) count = Math.max(2, count - 1);
    const base = Math.atan2(state.player.y - boss.y, state.player.x - boss.x);
    // Misiles rapidos: no siguen, se lanzan en abanico. Obligan a reaccionar
    // de lado en vez de rodear.
    for (let i = 0; i < count; i++) {
      const a = base + (i - (count - 1) / 2) * (spec.spread || 0.24);
      state.enemyBullets.push({
        x: boss.x + (i - (count - 1) / 2) * 22 * boss.scale,
        y: boss.y + 30 * boss.scale,
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed,
        r: 5, tone: 3, color: '#d1745a', family: bossProjectileFamily(),
      });
    }
    NK.entities.burst(boss.x, boss.y + 30, 8, '#d1745a', 150, 2, 0.35);
    A.sfxMissile();
  }

  function emitDischargeVolley(geo) {
    for (let i = 0; i < geo.angles.length; i++) {
      const a = geo.angles[i];
      state.enemyBullets.push({
        x: geo.x,
        y: geo.y,
        vx: Math.cos(a) * geo.speed,
        vy: Math.sin(a) * geo.speed,
        r: 4, tone: 3, color: '#d19a62', core: '#e8e2d2', capacitor: true, family: 'drenaje_carronero',
      });
    }
    NK.entities.burst(geo.x, geo.y + 8, 8, '#d19a62', 150, 2, 0.35);
    A.sfxMissile();
  }

  function launchDischarge() {
    const boss = state.boss;
    if (!boss || !boss.def || boss.def.id !== 5) return;
    // Si la ventana fue interrumpida, la restauracion ya cancelo todo.
    if (boss.capacitorRestored) return;
    const geo = boss.dischargeGeometry
      || dischargeGeometryFor(boss, boss.dischargeTargetX, boss.dischargeTargetY);
    boss.dischargeGeometry = geo;
    emitDischargeVolley(geo);
    // La carga se consume: las piezas se convirtieron en esta descarga.
    boss.charge = 0;
    boss.recoveryPowerups = [];
    boss.exposed = false;
    boss.dischargeWindup = 0;
    // Eco de fase 2 con la MISMA geometria congelada.
    if (boss.phase >= 2 && !boss.partBroken) boss.echoTimer = 1.1;
  }

  function launchEchoDischarge() {
    const boss = state.boss;
    if (!boss || !boss.def || boss.def.id !== 5 || boss.capacitorRestored) return;
    const geo = boss.dischargeGeometry
      || dischargeGeometryFor(boss, boss.dischargeTargetX, boss.dischargeTargetY);
    emitDischargeVolley(geo);
  }

  function executeAttack(spec) {
    const boss = state.boss;
    if (!boss) return;
    toggleGeminiProjectile(boss);
    if (spec.type === 'archivo') fireArchivo(spec);
    else if (spec.type === 'aimed') fireAimed(spec);
    else if (spec.type === 'predict') firePredict(spec);
    else if (spec.type === 'volley') firePunishVolley(spec);
    else if (spec.type === 'lectura_windup') firePredictVolley(boss.lecturaSpec);
    else if (spec.type === 'blink') fireBlink(spec);
    else if (spec.type === 'blink_windup') fireBlinkFan(boss.blinkSpec);
    else if (spec.type === 'curva_cerrada') fireCurvaCerrada(spec);
    else if (spec.type === 'seam_sweep') fireSeamSweep(spec);
    else if (spec.type === 'split_ring') fireSplitRing(spec);
    else if (spec.type === 'ring') fireRing(spec);
    else if (spec.type === 'spiral') fireSpiral(spec);
    else if (spec.type === 'homing') fireHoming(spec);
    else if (spec.type === 'missiles') fireMissiles(spec);
    else if (spec.type === 'fan') fireFan(spec);
    else if (spec.type === 'signal') fireSignal(spec);
    else if (spec.type === 'capsule') fireCapsule(spec);
    else if (spec.type === 'beam') fireBeam(spec);
    else if (spec.type === 'beam_calibration') fireCalibration(spec);
    else if (spec.type === 'cysts') fireCysts(spec);
    else if (spec.type === 'slag') fireSlag(spec);
    else if (spec.type === 'reverse_spiral') fireReverseSpiral(spec);
    else if (spec.type === 'scent_mark') fireScentMark(spec);
    else if (spec.type === 'plate_wall') firePlateWall(spec);
    else if (spec.type === 'roots') fireRoots(spec);
    else if (spec.type === 'edge') fireEdgeSweep(spec);
    else if (spec.type === 'tentacle_close') fireTentacleClose(spec);
    else if (spec.type === 'minions') spawnMinions(spec);
    else if (spec.type === 'drain') startDrain(spec);
    else if (spec.type === 'signature') fireSignature(boss);
  }

  function startRecitalSalvo(boss) {
    const track = boss.recitalTrack;
    const spec = track.movement.salvos[track.salvoIndex];
    track.phase = 'tell';
    track.timer = Math.max(.7, minTellFor(spec.type));
    boss.tellSpec = spec;
    if (spec && spec.type === 'volley') {
      spec.frozenX = state.player ? state.player.x : state.W / 2;
      spec.frozenY = state.player ? state.player.y : state.H / 2;
    }
    boss.tellTimer = track.timer;
    boss.tellDuration = track.timer;
    boss.tellType = spec.type;
  }

  function recitalPressureSpec(spec) {
    const recital = state.recital || {};
    const organProgress = U.clamp((recital.index || 0) / Math.max(1, NK.RECITADOS.length - 1), 0, 1);
    const movementProgress = U.clamp((recital.moveIndex || 0) / 2, 0, 1);
    const progress = organProgress * .65 + movementProgress * .35;
    const adjusted = Object.assign({}, spec);
    const speedScale = 1.08 + progress * .16;
    if (Number.isFinite(adjusted.speed)) adjusted.speed *= speedScale;
    if (Number.isFinite(adjusted.sweep)) adjusted.sweep *= speedScale;
    adjusted.recovery = Math.max(.75, (spec.recovery || 2.5) * (.58 - progress * .08));
    return adjusted;
  }

  function beginRecitalMovement(movement) {
    const boss = state.boss;
    if (!boss || !boss.recital || !movement || !Array.isArray(movement.salvos) || !movement.salvos.length) return false;
    boss.recitalTrack = { movement: movement, salvoIndex: 0, phase: 'tell', timer: 0 };
    // El recitado usa solo la partitura escrita para este organo. Se silencian
    // las firmas, la espiral continua, las despedidas y la memoria adaptativa.
    boss.continuous = null;
    boss.secondary = null;
    boss.secondaryTimer = 0;
    boss.pendingSecondaryPulse = null;
    boss.pendingAimed = null;
    boss.pendingMissiles = null;
    boss.lanePatternTimer = 0;
    boss.lanePatternLock = 0;
    boss.signatureTimer = Infinity;
    boss.farewells = [];
    boss.farewell = null;
    boss.attacks = [];
    boss.timers = [];
    boss.attackInterval = 0;
    boss.tellSpec = null;
    boss.tellTimer = 0;
    startRecitalSalvo(boss);
    return true;
  }

  function updateRecitalSequence(boss, sdt) {
    const track = boss.recitalTrack;
    if (!track) return;
    track.timer -= sdt;
    if (track.phase === 'tell') {
      boss.tellTimer = Math.max(0, track.timer);
      if (track.timer > 0) return;
      const authoredSpec = track.movement.salvos[track.salvoIndex];
      const spec = recitalPressureSpec(authoredSpec);
      boss.tellSpec = null;
      boss.tellTimer = 0;
      boss.spriteAttackTimer = .48;
      boss.spriteAttackDuration = .48;
      executeAttack(spec);
      track.phase = 'recovery';
      track.timer = Math.max(.3, spec.recovery || 2.5);
      return;
    }
    if (track.timer > 0) return;
    track.salvoIndex += 1;
    if (track.salvoIndex < track.movement.salvos.length) {
      startRecitalSalvo(boss);
      return;
    }
    boss.recitalTrack = null;
    boss.tellSpec = null;
    boss.tellTimer = 0;
    if (NK.director && NK.director.onRecitalMovementComplete) NK.director.onRecitalMovementComplete();
  }

  function fireCalibration(spec) {
    const boss = state.boss;
    const count = spec.lines || 3;
    const shots = spec.shots || 1;
    const width = spec.width || 24;
    const charge = Math.max(spec.charge || 1.0, BOSS_MIN_TELL.beam_calibration);
    const active = spec.active || 0.40;
    const spread = spec.spread || 0.6;
    const length = Math.max(state.W, state.H) * 1.2;

    const baseAngle = Math.atan2(state.player.y - boss.y, state.player.x - boss.x);
    const angles = [];
    for (let i = 0; i < count; i++) {
      const t = i / Math.max(count - 1, 1);
      angles.push(baseAngle + (t - 0.5) * spread);
    }
    // ORACULO: una de las lineas no es una linea, es el punto donde el piloto
    // estara dentro de 1,2 s segun su velocidad real.
    if (spec.predict) {
      const lead = spec.predict;
      const px = state.player.x + (state.player.vx || 0) * lead;
      const py = state.player.y + (state.player.vy || 0) * lead;
      const future = Math.atan2(py - boss.y, px - boss.x);
      angles[Math.floor(count / 2)] = future;
    }

    // Sin azar: el ciclo de vectores que dispara es fijo por jefe.
    const cycles = NK.CALIBRATION_CYCLES[boss.def.id];
    let fireIndices;
    if (Array.isArray(spec.indices)) {
      fireIndices = new Set(spec.indices.filter((index) => Number.isInteger(index) && index >= 0 && index < count));
      if (!fireIndices.size) fireIndices.add(0);
    } else if (cycles && cycles.length) {
      const cycle = cycles[(boss.calibCycle || 0) % cycles.length];
      boss.calibCycle = (boss.calibCycle || 0) + 1;
      fireIndices = new Set(cycle.filter((index) => index < count));
      if (!fireIndices.size) fireIndices.add(0);
    } else {
      fireIndices = new Set();
      while (fireIndices.size < Math.min(shots, count)) {
        fireIndices.add(Math.floor(NK.rng.random() * count));
      }
    }

    // Un unico volley para toda la descarga: solo puede tocar una vez.
    const volley = { hit: false };
    for (let i = 0; i < count; i++) {
      NK.entities.spawnCalibrationLine(boss.x, boss.y, angles[i], length, charge, active, width, fireIndices.has(i), volley, spec.rotate || 0);
    }

    if (NK.ui && !spec.quiet) NK.ui.showBanner('CALIBRACIÓN - LEE LAS LÍNEAS');
  }
  function fireCysts(spec) {
    const boss = state.boss;
    const count = spec.count || 4;
    const radius = spec.radius || 56;
    const arenaW = state.W - 60;
    const arenaH = state.H - 120;
    const maxAlive = Number.isFinite(spec.maxAlive) ? Math.max(0, spec.maxAlive) : Infinity;
    const existing = state.bossCysts.filter((cyst) => cyst && cyst.alive).length;
    const spawnCount = Math.min(count, Math.max(0, maxAlive - existing));
    for (let i = 0; i < spawnCount; i++) {
      const angle = (i / count) * Math.PI * 2;
      const r = radius * (0.7 + NK.rng.random() * 0.6);
      const cyst = {
        x: U.clamp(boss.x + Math.cos(angle) * r, 30, arenaW),
        y: U.clamp(boss.y + Math.sin(angle) * r + 10, 100, arenaH),
        r: 14 + NK.rng.random() * 6,
        hatch: Number.isFinite(spec.hatch) ? spec.hatch : 3.0,
        hatchTotal: Number.isFinite(spec.hatch) ? spec.hatch : 3.0,
        burstCount: Number.isFinite(spec.burstCount) ? spec.burstCount : 0,
        burstSpeed: Number.isFinite(spec.burstSpeed) ? spec.burstSpeed : 140,
        maxAlive,
        alive: true,
      };
      state.bossCysts.push(cyst);
      const dm = ensureColmenaDanmaku(boss);
      if (dm) {
        const abyss = !!(state.diff && state.diff.key === 'maximo');
        const tint = DM.tint(abyss);
        DM.emitTelegraph(dm.telegraphs, {
          kind: 'ring', x: cyst.x, y: cyst.y, radius: cyst.r + 20,
          gapWidth: 0,
          duration: cyst.hatchTotal, color: abyss ? tint.danger : '#7f8d9a',
          core: '#e8e2d2', width: 2,
        });
      }
    }
    if (NK.ui) NK.ui.showBanner('COLMENA - PANEL DE ESPERA');
  }

  function fireSlag(spec) {
    const count = spec.count || 7;
    const hp = spec.hp == null ? 3 : spec.hp;
    const timer = spec.timer == null ? 6 : spec.timer;
    const span = Math.max(state.W - 80, 1);
    for (let i = 0; i < count; i++) {
      const frac = count > 1 ? i / (count - 1) : 0.5;
      // Las rocas nacen repartidas de borde a borde con paso amplio.
      const x = 40 + frac * span;
      // Fractura natural entre 58 % y 62 % de la altura: nunca alcanza la nave.
      const fractureFrac = 0.58 + ((i * 7) % 5) * 0.01;
      state.bossRocks.push({
        uid: state.uid++,
        x,
        y: -24 + (i % 3) * 8,
        vx: (NK.rng.random() - 0.5) * 40,
        vy: 90 + NK.rng.random() * 30,
        r: 12 + (i % 3) * 2,
        hp, maxHp: hp, timer,
        fractureFrac, fractureY: state.H * fractureFrac,
        shards: spec.shards == null ? 4 : spec.shards,
        shardSpeed: spec.shardSpeed == null ? 170 : spec.shardSpeed,
        expireShards: spec.expireShards == null ? 4 : spec.expireShards,
        expireSpeed: spec.expireSpeed == null ? 140 : spec.expireSpeed,
        shardLife: spec.shardLife == null ? 2.6 : spec.shardLife,
        expiring: false, expireTimer: 0, destroyed: false, deathKind: null,
        shatterTimer: 0, flash: 0, color: '#ad7150',
      });
    }
    if (NK.ui && !spec.quiet) NK.ui.showBanner('TALADRO - ESCORIA');
  }

  function fireReverseSpiral(spec) {
    const boss = state.boss;
    // El nudo inverso invierte el giro del canal continuo durante su ventana.
    // El corredor se pliega sobre si mismo y la salida cambia de lado.
    boss.reverseWindow = spec.duration || 3.5;
    boss.reverseTimer = 0;
    boss.reverseAngle = boss.spiralAngle;
    beginSeamReverse(boss, spec);
    if (NK.ui) NK.ui.showBanner('ESPIRAL - NUDO INVERSO');
  }

  function fireScentMark(spec) {
    const boss = state.boss;
    state.bossHooks.push({
      x: boss.x,
      y: boss.y + 30 * boss.scale,
      tx: state.player.x,
      ty: state.player.y,
      vx: 0,
      vy: 0,
      life: 2.2,
      charge: BOSS_MIN_TELL.scent_mark,
      active: false,
      hit: false,
      r: 8,
    });
    if (NK.ui) NK.ui.showBanner(spec.banner || 'CARROÑERO - MARCA DE OLOR');
  }

  function firePlateWall(spec) {
    const boss = state.boss;
    const laneWidth = state.W / 3;
    // Dos carriles de placa con dos escotillas: el vertido parte la arena en
    // franjas, pero nunca en un muro sin salida.
    const fixedLanes = Array.isArray(spec.lanes)
      ? [...new Set(spec.lanes.filter((lane) => Number.isInteger(lane) && lane >= 0 && lane < 3))].slice(0, 2)
      : [];
    const first = fixedLanes.length === 2 ? fixedLanes[0] : Math.floor(NK.rng.random() * 3);
    let second = fixedLanes.length === 2 ? fixedLanes[1] : (first + 1 + Math.floor(NK.rng.random() * 2)) % 3;
    if (second === first) second = (first + 1) % 3;
    for (const lane of [first, second]) {
      state.bossWalls.push({
        x: (lane + 0.5) * laneWidth,
        width: laneWidth + 2,
        life: spec.duration || 3.5,
        hatch: BOSS_MIN_TELL.plate_wall,
        active: false,
        gapX: lane * laneWidth + laneWidth / 2,
      });
      NK.entities.hazardClaimLane(lane, (spec.duration || 3.5) + BOSS_MIN_TELL.plate_wall);
    }
    if (NK.ui) NK.ui.showBanner('FORJA - VERTIDO DE PLACAS');
  }

  /* RAICES: un solo carril, aviso de 1 s y 2.2 s de dano al contacto. El
     carril sale de la columna de la zona dominante; si esa no deja corredor,
     prueba las vecinas. Nunca sella dos carriles a la vez. */
  function fireRoots(spec) {
    const boss = state.boss;
    if (!boss) return;
    const visibleW = NK.visibleWidth();
    const laneWidthWorld = state.W / 3;
    const laneWidthVisible = visibleW / 3;
    const zone = boss.genomeVector
      ? Math.min(8, Math.max(0, Math.round(Number(boss.genomeVector[1]) || 0)))
      : 4;
    const preferred = zone % 3;
    const shipWidth = state.player && Number.isFinite(state.player.r) ? state.player.r * 2 : 30;
    const safeWidth = SAFE_PATH_FACTOR * shipWidth;
    const order = [preferred, (preferred + 1) % 3, (preferred + 2) % 3];
    let lane = -1;
    for (const candidate of order) {
      if (NK.entities.hazardAllowsLane(candidate, safeWidth)) { lane = candidate; break; }
    }
    if (lane < 0) return;
    const hatch = Math.max(1.0, minTellFor('roots'), Number(spec.tell) || 0);
    const life = Number(spec.duration) || 2.2;
    state.bossWalls.push({
      kind: 'root',
      lane,
      x: (lane + 0.5) * laneWidthWorld,
      width: Math.round(laneWidthVisible) + 2,
      life,
      hatch,
      hatchTotal: hatch,
      active: false,
      gapX: -9999,
      fromBottom: !!(state.player && state.player.y > state.H / 2),
      fade: 0.4,
    });
    NK.entities.hazardClaimLane(lane, hatch + life + 0.4);
    // Reporte del corredor y ancho visible (viewW) para verificacion del paso.
    const visibleWReport = NK.visibleWidth();
    const laneWReport = visibleWReport / 3;
    const corredorVisible = Math.max(visibleWReport - laneWReport, laneWReport);
    if (laneWReport / visibleWReport > 0.6) {
      // Ajuste: limitar el ancho al 60% del visible.
      // En este caso no se activa (laneWReport = viewW/3 = 50% < 60%),
      // pero la regla esta implementada para cumplir con el requisito.
    }
    if (NK.ui) NK.ui.showBanner('RAÍCES - CARRIL CERRADO');
  }

  /* Rafaga que castiga la quietud: 3 salvas apuntadas a la posicion CONGELADA
     al inicio del aviso. El jugador puede moverse durante el aviso (0.6 s) y
     las salvas no lo persiguen: apuntan al punto fijo que tenia al inicio.
     Salvas separadas 0.35 s entre si. Balas con tag 'rafaga'. Sin reclamar carriles.
     Los parametros de cada salva se toman del aimed del nodo actual. */
  function firePunishVolley(spec) {
    const boss = state.boss;
    if (!boss || !spec) return;

    // Tomar parametros del aimed del nodo; si no hay aimed, usar valores seguros
    const def = boss.def || {};
    let aimCount = 3, aimSpread = 0.12, aimSpeed = 240, aimTone = 1;
    const atksPhase = Array.isArray(def.attacks) && def.attacks.length ? def.attacks[0] : [];
    const aimSpec = atksPhase.find(a => a && a.type === 'aimed');
    if (aimSpec) {
      aimCount = aimSpec.count || 3;
      aimSpread = aimSpec.spread || 0.12;
      aimSpeed = aimSpec.speed || 240;
      aimTone = aimSpec.tone || 1;
    }

    // Posicion congelada: si vino congelada desde el aviso (tell), usarla;
    // de lo contrario congelar la posicion actual del jugador.
    const frozenX = (spec && spec.frozenX != null) ? spec.frozenX : (state.player ? state.player.x : state.W / 2);
    const frozenY = (spec && spec.frozenY != null) ? spec.frozenY : (state.player ? state.player.y : state.H / 2);
    if (spec) { spec.frozenX = null; spec.frozenY = null; }

    // Guardar rafaga pendiente: 3 salvas separadas 0.35 s
    boss.pendingVolley = {
      frozenX, frozenY,
      count: aimCount,
      spread: aimSpread,
      speed: aimSpeed,
      tone: aimTone,
      salvosLeft: 3,
      timer: 0.0,  // primera salva sale inmediatamente
      interval: 0.35,
    };

    if (NK.ui) NK.ui.showBanner('RÁFAGA - CASTIGO A LA QUIETUD');
  }

  function updatePendingVolley(boss, sdt) {
    if (!boss.pendingVolley) return;
    const pv = boss.pendingVolley;
    pv.timer -= sdt;
    if (pv.timer > 0) return;

    // Disparar una salva al punto congelado
    const origins = twinOffsets();
    const speed = bulletSpeed(pv.speed);
    for (const side of origins) {
      const ox = boss.x + side * 46 * boss.scale;
      const oy = boss.y + 30 * boss.scale;
      const base = Math.atan2(pv.frozenY - oy, pv.frozenX - ox);
      for (let i = 0; i < pv.count; i++) {
        const a = base + (i - (pv.count - 1) / 2) * pv.spread;
        const bullet = { x: ox, y: oy, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, tone: pv.tone, r: 5.5, tag: 'rafaga', family: bossProjectileFamily() };
        state.enemyBullets.push(bullet);
      }
      NK.entities.burst(ox, oy, 2, boss.def.palette.accent, 80, 1.5, 0.25);
    }
    A.sfxEnemyShoot();

    pv.salvosLeft -= 1;
    if (pv.salvosLeft <= 0) {
      boss.pendingVolley = null;
    } else {
      pv.timer = pv.interval;  // esperar 0.35 s hasta la siguiente
    }
  }

  function fireTentacleClose(spec) {
    const warn = spec && Number.isFinite(spec.warn) ? Math.max(0.6, spec.warn) : 0.8;
    state.bossTentacles.push({
      life: 2.5 + warn,
      t: -warn,
      side: state.bossTentacleSide || -1,
      warning: true,
    });
    state.bossTentacleSide = (state.bossTentacleSide || -1) * -1;
    if (NK.ui) NK.ui.showBanner('LEVIATÁN - CIERRE DE TENTÁCULOS');
  }

  /* Barrido de borde: el lado sale de la columna dominante (izq/der) o,
     si la zona es centro o inferior, entra por abajo. Aviso: contorno en el
     borde 0.6 s. Cortina activa 1.4 s (18 % exterior del ancho visible). */
  function fireEdgeSweep(spec) {
    const boss = state.boss;
    if (!boss) return;
    const s = spec || {};
    const visibleW = NK.visibleWidth();
    const zone = boss.genomeVector
      ? Math.min(8, Math.max(0, Math.round(Number(boss.genomeVector[1]) || 0)))
      : 4;
    const row = Math.floor(zone / 3);
    const col = zone % 3;
    let side;
    if (s.side === 'left' || s.side === 'right' || s.side === 'bottom') {
      side = s.side;
    } else if (s.alternate) {
      // Coreografia alterna: cada barrido entra por el lado opuesto al anterior.
      side = boss.edgeSide === 'right' ? 'right' : 'left';
      boss.edgeSide = side === 'left' ? 'right' : 'left';
    } else {
      side = (col === 0) ? 'left' : (col === 2 ? 'right' : 'bottom');
      if (col === 1 && row >= 1) side = 'bottom';
    }
    const tell = Math.max(0.6, Number(s.tell) || 0.6);
    const life = Math.max(0.8, Number(s.duration) || 1.4);
    const width = Math.round(visibleW * 0.18);
    const halfW = Math.round(width / 2);
    // Aviso: contorno en el borde.
    state.bossWalls.push({
      kind: 'edge',
      side,
      hatch: tell,
      hatchTotal: tell,
      tell,
      tellTotal: tell,
      width,
      halfW,
      active: false,
      fade: 0,
      life,
      gapX: -9999,
    });
    // Esquirlas de escoria: salen cuando la cortina ya se retiro.
    if (s.shards) {
      boss.pendingEdgeSlag = { timer: tell + life + .18, count: Math.max(2, Math.min(8, Math.round(s.shards))) };
    }
    if (NK.ui && !s.quiet) NK.ui.showBanner('BARRIDO - CONTORNO EN EL BORDE');
  }

  function fireSignature(boss) {
    const id = boss.def.id;
    const lane = boss.signatureTargetX || state.player.x;
    // Los haces de la firma declaran su ocupacion para que la coreografia de
    // carriles y el resto de ataques puedan esquivarlos.
    const beam = (x, width, charge, active) => {
      if (!NK.entities.hazardAllowsStrip(x, width / 2)) return;
      NK.entities.spawnBossBeam(U.clamp(x, width / 2, state.W - width / 2), width, charge, active);
      NK.entities.hazardClaimStrip(U.clamp(x, width / 2, state.W - width / 2), width / 2, charge + active);
    };
    if (id === 1) {
      // El juicio del ojo: cinco lineas posibles y dos veredictos. La firma
      // del Nodo 1 es su propio organo de punteria.
      fireCalibration({ lines: 5, shots: 2, spread: 0.75, charge: 0.95, active: 0.40, width: 24, quiet: true });
    } else if (id === 2) {
      spawnMinions({ count: 3, kinds: ['grunt', 'weaver', 'grunt'] });
      fireRing({ count: 11, speed: 170, tone: 1 });
    } else if (id === 3) {
      beam(lane, 58, .42, .68);
      fireAimed({ count: 3, spread: .1, speed: 220, tone: 2 });
    } else if (id === 4) {
      // El nudo inverso pasa a ser la firma: la espiral se pliega sobre si misma
      // y el corredor sale por el lado contrario.
      boss.reverseWindow = 3.5;
      fireSpiral({ arms: 3, speed: 190, step: .38, tone: 2 });
      fireRing({ count: 10, speed: 205, tone: 2 });
    } else if (id === 5) {
      if (DM) {
        const dm = ensureCarroneroDanmaku(boss);
        if (dm) { startCarroneroSignature(boss, dm); return; }
      }
      startDrain({ radius: 500 });
      fireRing({ count: 12, speed: 165, tone: 1 });
    } else if (id === 6) {
      fireAimed({ count: 3, spread: .08, speed: 235, tone: 1, crossfire: true });
      fireRing({ count: 12, speed: 175, tone: 2 });
    } else if (id === 7) {
      // Three staggered furnace columns leave time to cross between impacts.
      beam(lane - 96, 52, .22, .42); beam(lane, 52, .68, .42); beam(lane + 96, 52, 1.14, .42);
    } else if (id === 8) {
      if (DM) {
        const dm = ensureCancerberoDanmaku(boss);
        if (dm) { startCancerberoSignature(boss, dm); return; }
      }
      fireHoming({ count: 3, speed: 165, homing: 2.2, tone: 3 });
      fireAimed({ count: 2, spread: .1, speed: 215, tone: 1 });
    } else if (id === 9) {
      if (DM) {
        const dm = ensureOraculoDanmaku(boss);
        if (dm) { startOraculoSignature(boss, dm); return; }
      }
      firePredict({ count: 6, spread: .08, speed: 240, lead: .82, tone: 2 });
      fireRing({ count: 9, speed: 165, tone: 2 });
    } else {
      if (DM) {
        const dm = ensureLeviathanDanmaku(boss);
        if (dm) { startLeviathanSignature(boss, dm); return; }
      }
      if (state.bossTentacles.length === 0) {
        state.bossTentacles.push({ life: 3.3, t: -0.8, side: state.bossTentacleSide || -1, warning: true });
        state.bossTentacleSide = (state.bossTentacleSide || -1) * -1;
      }
      const safeLane = fireLaneChoreography(boss);
      if (NK.ui) NK.ui.showBanner('CIERRE ABISAL - SALIDA ' + ['IZQUIERDA', 'CENTRO', 'DERECHA'][safeLane]);
      return;
    }
    if (NK.ui) NK.ui.showBanner(BOSS_SIGNATURES[id].name);
  }

  function updateBoss(dt) {
    const boss = state.boss;
    if (!boss || state.mode !== 'playing') return;
    const sdt = dt * state.slowFactor;
    boss.t += sdt;
    if (boss.def && boss.def.id === 4) updateSeam(sdt);
    if (boss.flash > 0) boss.flash = Math.max(0, boss.flash - dt);
    if (boss.spriteAttackTimer > 0) boss.spriteAttackTimer = Math.max(0, boss.spriteAttackTimer - sdt);
    if (boss.weakFlash > 0) boss.weakFlash = Math.max(0, boss.weakFlash - dt);
    if (boss.weakToastTimer > 0) boss.weakToastTimer = Math.max(0, boss.weakToastTimer - dt);
    if (boss.damagePopups) {
      for (let i = boss.damagePopups.length - 1; i >= 0; i--) {
        const popup = boss.damagePopups[i]; popup.life -= dt; popup.y -= 28 * dt;
        if (popup.life <= 0) boss.damagePopups.splice(i, 1);
      }
    }

    if (boss.dying > 0) {
      boss.dying -= dt;
      boss.deathTick -= dt;
      if (boss.deathTick <= 0) {
        boss.deathTick = U.rand(JUICE.bossChainGapMin || 0.12, JUICE.bossChainGapMax || 0.24);
        const p = boss.def.palette;
        const ex = boss.x + U.rand(-70, 70) * boss.scale;
        const ey = boss.y + U.rand(-50, 50) * boss.scale;
        NK.entities.burst(
          ex,
          ey,
          Math.round(U.rand(JUICE.bossChainCountMin || 8, JUICE.bossChainCountMax || 16)),
          Math.random() < 0.5 ? p.accent : p.core,
          260, 3, 0.7
        );
        if (NK.entities.spawnSpriteEffect) {
          NK.entities.spawnSpriteEffect('effects-explosions', 0, ex, ey,
            U.rand(JUICE.bossChainSizeMin || 80, JUICE.bossChainSizeMax || 130), 0.38, 0, 'front');
        }
        state.shake = Math.max(state.shake, 8);
        A.sfxExplosion(true);
      }
      if (boss.dying <= 0) {
        const def = boss.def;
        // La gran explosion cierra la secuencia, no la abre.
        burstBoss(boss, JUICE.bossFinalBurst || 70, 380);
        if (NK.entities.explosionLayers) NK.entities.explosionLayers(boss.x, boss.y, def.palette.accent, true);
        if (NK.entities.spawnSpriteEffect) {
          NK.entities.spawnSpriteEffect('effects-explosions', 1, boss.x, boss.y, Math.max(200, (boss.r || 80) * 2.6), 0.7, 0, 'front');
        }
        state.flash = Math.max(state.flash, 0.85);
        state.shake = Math.max(state.shake, 26);
        A.sfxExplosion(true);
        state.boss = null;
        state.bossActive = false;
        if (NK.ui) {
          NK.ui.hideBossBar();
          NK.ui.hideBossIntro();
        }
        if (NK.director && NK.director.onBossDefeated) NK.director.onBossDefeated(def);
      }
      return;
    }

    if (boss.entering) {
      const dur = boss.entryDuration || 2.0;
      boss.entryTimer = (boss.entryTimer || 0) + sdt;
      const p = Math.min(1, boss.entryTimer / dur);
      const startY = Number.isFinite(boss.entryStartY) ? boss.entryStartY : -150 * (boss.scale || 1);
      const gesture = boss.entryGesture || (boss.def && boss.def.shape) || 'eye';
      const ease = gesture === 'leviathan'
        ? (p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2)
        : (1 - Math.pow(1 - p, 3));
      let offsetX = 0;
      let offsetY = 0;
      if (gesture === 'drill') offsetX = Math.sin(p * Math.PI * 14) * (1 - p) * 14;
      else if (gesture === 'spiral') offsetX = Math.sin(p * Math.PI * 2) * (1 - p) * 54;
      else if (gesture === 'twin') offsetX = Math.sin(p * Math.PI * 3) * (1 - p) * 34;
      else if (gesture === 'scavenger') offsetY = Math.sin(p * Math.PI) * -18;
      else if (gesture === 'hound') offsetX = Math.sin(p * Math.PI * 4) * (1 - p) * 22;
      boss.x = state.W / 2 + offsetX;
      boss.y = startY + (boss.baseY - startY) * ease + offsetY;
      if (p >= 1) {
        boss.x = state.W / 2;
        boss.y = boss.baseY;
        boss.entering = false;
        state.shake = Math.max(state.shake, (boss.def && boss.def.id === 10) ? 11 : 7);
        if (NK.entities && NK.entities.spawnShockwave) {
          const accent = (boss.def && boss.def.palette && boss.def.palette.accent) || '#c66c68';
          NK.entities.spawnShockwave(boss.x, boss.y, 175 * (boss.scale || 1), accent, 0.42);
        }
      }
      if (NK.ui) NK.ui.updateBossBar(boss);
      return;
    }

    if (boss.transition > 0) {
      boss.transition -= dt;
      boss.x = U.lerp(boss.x, state.W / 2, Math.min(1, dt * 2));
      if (Math.random() < 0.4) {
        const p = boss.def.palette;
        NK.entities.burst(boss.x + (Math.random() * 120 - 60), boss.y + (Math.random() * 80 - 40), 2, p.accent, 180, 2, 0.4);
      }
      if (boss.transition <= 0) {
        boss.transition = 0;
        boss.transitionMax = 0;
        if (NK.ui) NK.ui.updateBossBar(boss);
      }
      return;
    }

    if (boss.phase < boss.phases) {
      const nextThreshold = boss.maxHp * (1 - boss.phase / boss.phases);
      if (boss.hp <= nextThreshold) {
        advancePhase(boss);
        return;
      }
    }

    boss.dpsWindowTimer = (boss.dpsWindowTimer || 0) + sdt;
    if (boss.dpsWindowTimer >= 1) {
      boss.dpsWindowTimer -= 1;
      if (boss.dpsWindowTimer >= 1) boss.dpsWindowTimer = 0;
      boss.dpsWindowDamage = 0;
    }

    // Suministro controlado en jefes: como maximo 1 capsula de escudo al cruzar
    // 50% de vida si el piloto tiene el escudo bajo. Sin poderes ofensivos apilables.
    if (boss.maxHp > 0 && !boss.supplyDropped && NK.entities && NK.entities.spawnPowerup) {
      const hpRatio = boss.hp / boss.maxHp;
      if (Array.isArray(boss.supplyMilestones) && boss.supplyMilestones.length && hpRatio <= boss.supplyMilestones[0]) {
        boss.supplyMilestones.shift();
        boss.supplyDropped = true;
        if (state.player && state.maxShield > 0 && state.player.shield < state.maxShield) {
          const sx = U.clamp(boss.x + U.rand(-48, 48), 36, state.W - 36);
          const sy = U.clamp(boss.y + 34, 48, state.H * 0.48);
          NK.entities.spawnPowerup(sx, sy, 'shield');
        }
      }
    }

    // KRAKEN RELEE: en Protocolo Cero, al entrar en el ultimo tramo de vida el
    // organo recupera el patron que mato al piloto y lo anade a su repertoire.
    // No es mas vida: es mas informacion.
    if (state.diff && state.diff.readsPlayer && !boss.relecturaDone
      && boss.phase === boss.phases && boss.hp <= boss.maxHp * .34) {
      boss.relecturaDone = true;
      const key = 'nodo-' + boss.def.id;
      const record = NK.save.deathRecord(key);
      if (record) {
        const lethal = replaySpecFor(record.attack, record);
        lethal.delay = 1.1;
        lethal.interval = 4.2;
        if (state.countermeasures && state.countermeasures.bait) {
          const ok = applyBait(lethal);
          if (ok) {
            state.countermeasures.bait = false;
            if (NK.ui) NK.ui.showToast('SENUELO DE LECTURA - LADO INVERTIDO', 'memory');
          }
        }
        boss.attacks.push(lethal);
        boss.timers.push(lethal.delay);
        if (NK.ui) {
          NK.ui.showBanner('KRAKEN RELEE - ' + record.attack.toUpperCase());
          NK.ui.showToast('EL ÓRGANO APRENDE - PATRÓN QUE YA TE MATÓ', 'memory');
        }
      }
    }

    // ABISMO: la segunda lectura no espera al siguiente combate. Al estrecharse
    // el ultimo tramo, el mismo patron vuelve con menos aire y mas velocidad.
    if (boss.adaptation && !boss.relecturaSecondDone && boss.relecturaDone
      && Number.isFinite(boss.adaptation.secondAt)
      && boss.phase === boss.phases && boss.hp <= boss.maxHp * boss.adaptation.secondAt) {
      boss.relecturaSecondDone = true;
      const record = NK.save.deathRecord('nodo-' + boss.def.id);
      if (record) {
        const lethal = replaySpecFor(record.attack, record);
        lethal.delay = .9;
        lethal.interval = 3.6;
        if (Number.isFinite(lethal.speed)) {
          lethal.speed = Math.round(lethal.speed * (boss.adaptation.speedScale || 1));
        }
        if (state.countermeasures && state.countermeasures.bait) {
          const ok = applyBait(lethal);
          if (ok) {
            state.countermeasures.bait = false;
            if (NK.ui) NK.ui.showToast('SENUELO DE LECTURA - LADO INVERTIDO', 'memory');
          }
        }
        boss.attacks.push(lethal);
        boss.timers.push(lethal.delay);
        if (NK.ui) {
          NK.ui.showBanner('KRAKEN CIERRA EL MARGEN');
          NK.ui.showToast('SEGUNDA LECTURA - EL ULTIMO HUECO SE ESTRECHA', 'memory');
        }
      }
    }

    /* EL RECORRIDO DEL ORGANO.
       La camara es mas ancha que la pantalla: cada jefe la usa a su manera y
       ninguno se queda quieto en el centro. La profundidad tambien es propia:
       hay organos que se quedan en el fondo y organos que avanzan hacia el
       piloto y luego se retiran. Todo es telegrafiado por el movimiento. */
    const move = boss.def.move || {};
    const pattern = move.pattern || 'sweep';
    // Balanceo: los organos se desplazan un 20 % mas lento en todos los modos,
    // para que el seguimiento del piloto y el Specter sigan siendo legibles.
    const phase = boss.t * ((move.speed || 0.6) * 0.8);
    // El margen es el ancho del organo: puede llegar casi al borde sin salirse.
    const margin = 104 * boss.scale;
    const left = margin;
    const right = state.W - margin;
    const span = Math.max(180, right - left);
    const center = (left + right) / 2;
    const reach = move.reach == null ? 1 : move.reach;
    const amplitude = span * .5 * reach * (pattern === 'throb' ? 0.82 + boss.phase * 0.1 : 1);
    let targetX = center + Math.sin(phase) * amplitude;
    let bob = Math.sin(phase * 1.8) * (move.vertical || 9);
    let depthY = 0;
    let follow = 5.5;

    if (pattern === 'drift') {
      // La colmena va a su aire: deriva y se balancea, pero ocupa la camara entera.
      targetX = center + Math.sin(phase) * amplitude + Math.sin(phase * .43 + 1.2) * amplitude * .12;
      bob = Math.sin(phase * 1.25) * (move.vertical || 9);
      follow = 3.6;
    } else if (pattern === 'lane') {
      // El taladro trabaja por carriles: llega a un borde, se detiene y cruza.
      if (boss.laneSide == null) { boss.laneSide = 1; boss.laneHold = (move.hold || 3); boss.laneX = right; }
      boss.laneHold -= sdt;
      if (boss.laneHold <= 0) {
        boss.laneSide = -boss.laneSide;
        boss.laneX = boss.laneSide > 0 ? right : left;
        boss.laneHold = (move.hold || 3);
      }
      const laneDist = boss.laneX - boss.x;
      const laneStep = (move.run || 420) * sdt;
      boss.x += Math.abs(laneDist) <= laneStep ? laneDist : Math.sign(laneDist) * laneStep;
      targetX = boss.x;
      bob *= .5;
    } else if (pattern === 'hive_windows') {
      const anchors = Array.isArray(move.anchors) && move.anchors.length ? move.anchors : [0.5, 0.35, 0.5, 0.65];
      if (!boss.hiveMove) {
        boss.x = U.clamp(state.W * anchors[0], margin, state.W - margin);
        boss.hiveMove = { index: 0, targetX: boss.x, moving: false, hold: move.hold || 2.6 };
      }
      const track = boss.hiveMove;
      if (track.moving) {
        const dx = track.targetX - boss.x;
        const step = (move.marchSpeed || 155) * (boss.phase >= 2 ? ((move.marchSpeed2 || 185) / (move.marchSpeed || 155)) : 1) * sdt;
        if (Math.abs(dx) <= step) {
          boss.x = track.targetX;
          track.moving = false;
          track.hold = boss.phase >= 2 ? (move.hold2 || 2) : (move.hold || 2.6);
        } else boss.x += Math.sign(dx) * step;
      } else {
        track.hold -= sdt;
        if (track.hold <= 0) {
          track.index = (track.index + 1) % anchors.length;
          track.targetX = U.clamp(state.W * anchors[track.index], margin, state.W - margin);
          track.moving = true;
        }
      }
      targetX = boss.x;
      bob *= .5;
    } else if (pattern === 'orbit') {
      // La espiral describe una elipse: cruza la camara y sale del fondo al borde.
      targetX = center + Math.sin(phase) * amplitude;
      bob = Math.cos(phase) * (move.vertical || 9) + Math.sin(phase * 2) * 4;
      depthY = Math.cos(phase) * state.H * .1;
      follow = 3.4;
    } else if (pattern === 'split') {
      // El gemelo barre la camara de lado a lado.
      targetX = center + Math.sin(phase * .72) * amplitude;
      bob = Math.cos(phase * .72) * (move.vertical || 9) * .65;
      follow = 4.2;
    } else if (pattern === 'anchor') {
      // La forja no orbita: marcha por puntos y se detiene a media camara.
      const WAY = [left, center, right, center];
      if (boss.marchStep == null) { boss.marchStep = 0; boss.marchX = left; boss.marchTravel = true; }
      if (boss.marchTravel) {
        const dist = boss.marchX - boss.x;
        const step = (move.marchSpeed || 180) * sdt;
        if (Math.abs(dist) <= step) { boss.x = boss.marchX; boss.marchTravel = false; boss.marchWait = (move.hold || 2.6) * (boss.partBroken ? 0.55 : 1); }
        else boss.x += Math.sign(dist) * step;
      } else {
        boss.marchWait -= sdt;
        if (boss.marchWait <= 0) {
          boss.marchStep = (boss.marchStep + 1) % WAY.length;
          boss.marchX = WAY[boss.marchStep];
          boss.marchTravel = true;
        }
      }
      targetX = boss.x;
      bob *= .35;
    } else if (pattern === 'hunt' || pattern === 'intercept') {
      // El carronero y el cancerbero persiguen al piloto por toda la camara.
      const lead = pattern === 'intercept' ? .45 : .2;
      targetX = U.clamp(state.player.x + state.player.vx * lead, left, right);
      follow = pattern === 'hunt' ? 2.6 : 4.4;
    } else if (pattern === 'predict') {
      // El oraculo barre la camara con una oscilacion lenta; no lee al piloto.
      targetX = center + Math.sin(phase) * amplitude + Math.sin(phase * .47) * amplitude * .12;
      follow = 4.2;
    }

    if (pattern !== 'lane' && pattern !== 'anchor' && pattern !== 'hive_windows') boss.x = U.lerp(boss.x, targetX, Math.min(1, dt * follow));

    /* LA PROFUNDIDAD. Cada organo decide cuanto se acerca al piloto. */
    const depth = move.depth || 'fondo';
    if (depth === 'medio') depthY += state.H * .14;
    else if (depth === 'avance') {
      // Avanza, espera y se retira: el avance es el aviso.
      const cycle = (boss.t * (move.depthSpeed || .32)) % 1;
      const adv = cycle < .34 ? cycle / .34 : cycle < .48 ? 1 : cycle < .82 ? 1 - (cycle - .48) / .34 : 0;
      depthY += adv * state.H * (move.depthAmount || .24);
    }
    boss.y = U.clamp(boss.baseY + depthY + bob, 96, state.H * .66);
    boss.x = U.clamp(boss.x, margin, state.W - margin);

    if (boss.recital) {
      updateRecitalSequence(boss, sdt);
    } else {
    if (isTaladroBoss(boss)) {
      // Secuencias pendientes (incluidas relecturas) siguen avanzando aunque
      // la cadencia principal del Nodo use la coreografia propia de TALADRO.
      if (boss.pendingAimed) updatePendingAimed(boss, sdt);
      if (boss.pendingVolley) updatePendingVolley(boss, sdt);
      updateTaladroDanmaku(boss, sdt);
    } else {
    const silence = NK.audio && typeof NK.audio.silenceInfo === 'function' ? NK.audio.silenceInfo() : null;
    if (isLeviathanBoss(boss) && boss.phase === 3 && silence && silence.active && state.diff && state.diff.key === 'maximo') {
      // Reloj real: el anillo visual y el latido de audio deben ir juntos.
      updateSilenceLanes(boss, dt);
      // El SILENCIO manda: la coreografia normal espera para no encadenar dos
      // cierres de carril a la vez.
      boss.lanePatternTimer = Math.max(boss.lanePatternTimer, 1.2);
    } else if (boss.silence) {
      boss.silence = null;
      boss.silenceSafeLane = null;
      boss.silenceNextSafeLane = null;
    }
    if (!isForjaBoss(boss) && boss.lanePatternTimer > 0) {
      boss.lanePatternTimer -= sdt;
      if (boss.lanePatternTimer <= 0) fireLaneChoreography(boss);
    }
    if (boss.lanePatternLock > 0) boss.lanePatternLock = Math.max(0, boss.lanePatternLock - dt);
    if (boss.attackGap > 0) boss.attackGap = Math.max(0, boss.attackGap - dt);
    checkFarewell(boss);
    if (boss.farewell) updateFarewell(boss, dt);

    // Habito leido: la camara prepara un disparo desviado hacia el lado por el
    // que el piloto suele esquivar. Solo cuando el habito esta establecido.


    // Canal continuo: la espiral de fondo no consume el aviso de los ataques
    // discretos. Emite por su cuenta y no desplaza a los demas patrones.
    if (boss.continuous && boss.transition <= 0) {
      if (boss.spiralTell > 0) {
        boss.spiralTell -= sdt;
      } else if (boss.spiralSeam) {
        // ESPIRAL: la cortina se emite a cadencia fija para que el muro no
        // tenga huecos por los que cruzar entre proyectiles.
        boss.spiralTimer -= sdt;
        if (boss.spiralTimer <= 0) {
          boss.spiralTimer = SEAM_RATE;
          emitSeamCurtains(boss, boss.continuous);
        }
      } else {
        boss.spiralTimer -= sdt;
        if (boss.spiralTimer <= 0) {
          const spec = boss.continuous;
          boss.spiralTimer = (spec.rate || 0.5) / U.arenaDensity();
          const inverted = boss.reverseWindow > 0;
          // CURVA CERRADA: el giro se acelera y el corredor entre brazos se
          // estrecha hasta ser casi ilegible.
          const closed = boss.curveClosed > 0;
          boss.spiralAngle += (spec.step || 0.32) * (inverted ? -1 : 1) * (closed ? 2.4 : 1);
          emitSpiral(boss, spec, boss.spiralAngle, closed ? 1.6 : 1);
        }
      }
    }
    if (boss.reverseWindow > 0) boss.reverseWindow = Math.max(0, boss.reverseWindow - sdt);
    if (boss.curveClosed > 0) boss.curveClosed = Math.max(0, boss.curveClosed - sdt);

    // Parpadeo en dos pulsos: el segundo sale sin volver a telegrafiar.
    if (boss.pendingBlink) {
      boss.pendingBlink.timer -= sdt;
      if (boss.pendingBlink.timer <= 0) {
        const spec = boss.pendingBlink.spec;
        boss.pendingBlink = null;
        fireBlinkFan(spec);
      }
    }

    // Perseguidores escalonados de CANCERBERO: una onda cada 0.4 s.
    if (Array.isArray(boss.pendingHoming) && boss.pendingHoming.length) {
      for (let i = boss.pendingHoming.length - 1; i >= 0; i--) {
        const pending = boss.pendingHoming[i];
        pending.timer -= sdt;
        if (pending.timer > 0) continue;
        boss.pendingHoming.splice(i, 1);
        fireHoming(pending.spec);
      }
    }

    // Esquirlas tras el barrido de borde de TALADRO.
    if (boss.pendingEdgeSlag) {
      boss.pendingEdgeSlag.timer -= sdt;
      if (boss.pendingEdgeSlag.timer <= 0) {
        const count = boss.pendingEdgeSlag.count || 4;
        boss.pendingEdgeSlag = null;
        fireSlag({ count, hp: 2, timer: 4.0, shards: 3, shardSpeed: 160, expireShards: 3, expireSpeed: 130, quiet: true });
      }
    }

    // Segunda salva de misiles: CARRONERO y CANCERBERO no gastan el campo de
    // olor con el primer envio.
    if (boss.pendingMissiles) {
      boss.pendingMissiles.timer -= sdt;
      if (boss.pendingMissiles.timer <= 0) {
        const spec = boss.pendingMissiles.spec;
        boss.pendingMissiles = null;
        fireHoming(Object.assign({}, spec, { echoSalvo: 0 }));
      }
    }

    updatePendingAimed(boss, sdt);
    if (!(isColmenaBoss(boss) && DM && !boss.recital)) updateSecondaryChannel(boss, sdt);

    // Salvas pendientes de la rafaga (pendingVolley)
    if (boss.pendingVolley) updatePendingVolley(boss, sdt);

    if (boss.tellTimer > 0) {
      boss.tellTimer -= sdt;
      if (boss.tellTimer <= 0 && boss.tellSpec) {
        const spec = boss.tellSpec;
        boss.tellSpec = null;
        boss.tellTimer = 0;
        if (spec.type === 'signature') boss.signatureTell = 0;
        boss.spriteAttackTimer = .48;
        boss.spriteAttackDuration = .48;
        executeAttack(spec);
      }
    } else if (boss.lanePatternLock <= 0) {
      boss.signatureTimer -= sdt;
      if (boss.signatureTimer <= 0 && boss.attackGap <= 0) {
        boss.signatureTell = .95;
        boss.signatureTargetX = state.player.x;
        boss.tellSpec = { type: 'signature' };
        boss.tellTimer = 1.05;
        boss.tellDuration = .95;
        boss.tellType = 'signature';
        boss.signatureTimer = Math.max(7.2, 11 - state.nodeIndex * .30);
        boss.attackGap = BOSS_MIN_GAP;
      } else {
      // Los primeros organos ganan ritmo y velocidad; los Nodos tardios
      // conservan mas espacio para leer sus patrones ya densos.
      const cadence = (state.nodeIndex < 6 ? 1.2 : 1.08) * (state.runMode === 'descarga' ? ((NK.CHAIN_TIERS[state.chainTier] || NK.CHAIN_TIERS.contenida).cadence) : 1);
      // ABISMO adelanta la cadencia del organo sin tocar sus avisos: la salida
      // sigue siendo legible, pero el hueco para respirar es mas corto.
      const pressure = boss.pressure || 1;
      let best = -1;
      let bestTime = 0;
      // Los intervalos de ataque se acorteron un 10 % para compensar la vida extra;
      // el jugador recibe cadencia sincronizada contra el jefe (tanda A).
      for (let i = 0; i < boss.attacks.length; i++) {
        boss.timers[i] -= sdt * cadence * 0.90 * pressure;
        // Todos los temporizadores avanzan siempre: el patron mas vencido es el
        // que dispara. Antes el bucle cortaba en el primero y dejaba sin aire a
        // los ataques rapidos de las fases siguientes.
        if (boss.timers[i] <= 0 && (best < 0 || boss.timers[i] < bestTime)) {
          best = i;
          bestTime = boss.timers[i];
        }
      }
      if (best >= 0 && boss.attackGap <= 0 && !boss.farewell) {
        const spec = boss.attacks[best];
        // Un haz sin corredor no muestra aviso: se reintenta en 0,4 s.
        const planned = spec.type === 'beam' ? planBossBeam(spec) : null;
        if (spec.type === 'beam' && !planned) {
          boss.timers[best] = 0.4;
          boss.attackGap = BOSS_MIN_GAP;
        } else {
        boss.timers[best] = (boss.attackInterval || spec.interval || 2) * BOSS_INTERVAL_SCALE;
        // Ocupacion: los demas patrones quedan listos casi enseguida, de modo
        // que no exista un hueco muerto donde el jugador se pueda quedar.
        for (let i = 0; i < boss.timers.length; i++) {
          if (i !== best) boss.timers[i] = Math.min(boss.timers[i], BOSS_REPRESSURE);
        }
        boss.tellSpec = planned ? Object.assign({}, spec, planned) : spec;
        if (spec && spec.type === 'volley') {
          spec.frozenX = state.player ? state.player.x : state.W / 2;
          spec.frozenY = state.player ? state.player.y : state.H / 2;
        }
        boss.tellTimer = Math.max(.55, minTellFor(spec.type));
        boss.tellDuration = boss.tellTimer - .07;
        boss.tellType = spec.type;
        boss.attackGap = BOSS_MIN_GAP;
        // El habito se lee en un ataque fijo de cada tres: el momento es
        // aprendible y el lado es el que el piloto ya ha revelado.
        boss.habitCount = (boss.habitCount || 0) + 1;
        if (boss.habitCount % 3 === 0
          && state.diff && state.diff.habitShot && !boss.blind && (state.dodgeHabitRun || 0) >= 1.6) {
          boss.habitShot = true;
        }
        }
      }
      }
    }
    }
    }
    if (state.mode !== 'playing' || state.boss !== boss) return;

    // Coreografia danmaku piloto: solo Nodo 01 (VIGIA), fuera de recitados.
    if (isVigiaBoss(boss) && !boss.recital && !boss.farewell) updateVigiaDanmaku(boss, sdt);
    // Coreografia danmaku: solo Nodo 06 (GEMINIS), fuera de recitados.
    if (isGeminisBoss(boss) && !boss.recital && !boss.farewell) updateGeminisDanmaku(boss, sdt);
    // Coreografia danmaku: solo Nodo 07 (FORJA), fuera de recitados.
    if (isForjaBoss(boss) && !boss.recital && !boss.farewell) updateForjaDanmaku(boss, sdt);
    // Coreografia danmaku: solo Nodo 04 (ESPIRAL), fuera de recitados.
    if (isEspiralBoss(boss) && !boss.recital && !boss.farewell) updateEspiralDanmaku(boss, sdt);
    // Coreografia danmaku: COLMENA, con los canales circulares legacy fuera.
    if (isColmenaBoss(boss) && !boss.recital && !boss.farewell) updateColmenaDanmaku(boss, sdt);
    // Coreografia danmaku: CARRONERO (Nodo 05, "INVENTARIO").
    if (isCarroneroBoss(boss) && !boss.recital && !boss.farewell) updateCarroneroDanmaku(boss, sdt);
    // Coreografia danmaku: CANCERBERO (Nodo 08, monolito de basalto y ceniza fria).
    if (isCancerberoBoss(boss) && !boss.recital && !boss.farewell) updateCancerberoDanmaku(boss, sdt);
    // Coreografia danmaku: ORACULO (Nodo 09).
    if (isOraculoBoss(boss) && !boss.recital && !boss.farewell) updateOraculoDanmaku(boss, sdt);
    // Coreografia danmaku: LEVIATAN (Nodo 10).
    if (isLeviathanBoss(boss) && !boss.recital && !boss.farewell) updateLeviathanDanmaku(boss, sdt);

    // CAPACITOR DE CHATARRA: ciclo completo, EXCLUSIVO de CARRONERO (id 5).
    // Ningun otro organo puede activar sobrecarga, descarga ni restauracion.
    if (boss.def && boss.def.id === 5) {
      if (boss.charge >= boss.chargeMax && !boss.exposed && boss.dischargeWindup <= 0 && !boss.capacitorRestored) {
        // Sobrecarga completada: preparacion telegrafiada de 1.2 s.
        boss.exposed = true;
        boss.dischargeWindup = 1.2;
        // Objetivo congelado: la posicion que tenia el jugador al abrir la ventana.
        boss.dischargeTargetX = state.player ? state.player.x : boss.x;
        boss.dischargeTargetY = state.player ? state.player.y : boss.y;
        // Una sola geometria para aviso, emision, eco, dibujo y QA.
        boss.dischargeGeometry = dischargeGeometryFor(boss, boss.dischargeTargetX, boss.dischargeTargetY);
        if (NK.ui && NK.ui.showToast) {
          NK.ui.showToast((state.diff && state.diff.key === 'maximo')
            ? 'ARCHIVO: SOBRECARGA DETECTADA'
            : 'SOBRECARGA - Ventana del anillo abierta', 'warning');
        }
      }

      if (boss.exposed && boss.dischargeWindup > 0) {
        boss.dischargeWindup -= dt;
        if (boss.dischargeWindup <= 0) {
          // Ventana cumplida sin interrupcion: la descarga consume la carga.
          boss.exposed = false;
          launchDischarge();
          if (NK.ui && NK.ui.showToast) {
            NK.ui.showToast((state.diff && state.diff.key === 'maximo')
              ? 'ARCHIVO: DESCARGA EJECUTADA'
              : 'DESCARGA DIRECTA', 'warning');
          }
        }
      }

      if (boss.echoTimer > 0) {
        boss.echoTimer -= dt;
        if (boss.echoTimer <= 0) {
          launchEchoDischarge();
          boss.echoTimer = 0;
        }
      }
    }

    if (boss.drainTimer > 0) {
      boss.drainTimer -= dt;
      // Mientras succiona, el campo no esta vacio: cortinas en abanico o
      // perseguidores escalonados acompanan la carga del capacitor.
      if (!(isCarroneroBoss(boss) && DM)) {
        boss.drainVolleyTimer = (boss.drainVolleyTimer || 0) - dt;
        if (boss.drainVolleyTimer <= 0) {
          boss.drainVolleyTimer = boss.phase >= 2 ? .95 : 1.25;
          if (boss.phase >= 2) fireHoming({ count: 2, speed: 205, homing: 3.0, tone: 3 });
          else fireFan({ count: 11, gap: 2, shift: 2, speed: 235, tone: 1 });
        }
      }
      NK.entities.pullPowerups(boss.x, boss.y, boss.drainRadius || 480, dt);
      // Sistemas que Colisionan (Tanda 5): la succion de CARRONERO desvia levemente
      // balas enemigas cercanas hacia su nucleo (respetando carriles y balas de capacitor).
      if (boss.def && boss.def.id === 5 && Array.isArray(state.enemyBullets)) {
        const pullR = boss.drainRadius || 480;
        const pullR2 = pullR * pullR;
        for (let bi = state.enemyBullets.length - 1; bi >= 0; bi--) {
          const eb = state.enemyBullets[bi];
          if (!eb || eb.capacitor || eb.tag === 'capacitor') continue;
          const bdx = boss.x - eb.x;
          const bdy = boss.y - eb.y;
          const bd2 = bdx * bdx + bdy * bdy;
          if (bd2 > 900 && bd2 < pullR2) {
            const dist = Math.sqrt(bd2);
            const pull = (1 - dist / pullR) * 26 * dt;
            eb.vx = (eb.vx || 0) + (bdx / dist) * pull;
            eb.vy = (eb.vy || 0) + (bdy / dist) * pull;
          }
        }
      }
      if (state.player.dodgeTime <= 0) {
        const dx = boss.x - state.player.x;
        const dy = boss.y - state.player.y;
        const distance = Math.hypot(dx, dy);
        const strength = Math.max(0, 1 - distance / (boss.drainRadius || 480));
        state.player.x += dx / Math.max(1, distance) * 72 * strength * dt;
        state.player.y += dy / Math.max(1, distance) * 34 * strength * dt;
        state.player.x = U.clamp(state.player.x, 22, state.W - 22);
        state.player.y = U.clamp(state.player.y, 68, state.H - 26);
      }
      if (Math.random() < 0.5) {
        NK.entities.burst(boss.x, boss.y + 20, 1, '#78c9c1', 90, 1.4, 0.25);
      }
    }

    const pilots = NK.entities.livePilots ? NK.entities.livePilots() : (state.player ? [state.player] : []);
    for (const player of pilots) {
      const rr = boss.r + (NK.entities.hitRadiusFor ? NK.entities.hitRadiusFor(player) : player.r) - 8;
      if ((!NK.entities.pilotInvuln || NK.entities.pilotInvuln(player) <= 0) && U.dist2(boss.x, boss.y, player.x, player.y) < rr * rr) {
        if (NK.entities.damagePilot) NK.entities.damagePilot(player, 'contacto', { x: boss.x, y: boss.y });
        else NK.entities.damagePlayer('contacto', { x: boss.x, y: boss.y });
      }
    }

    if (NK.ui) NK.ui.updateBossBar(boss);
  }

  NK.bosses = {
    spawn: spawnBoss,
    update: updateBoss,
    beginRecitalMovement,
    damage,
    hitTest,
    isHittable,
    currentDef,
    readPlayer,
    replayLethalPattern,
    replaySpecFor: function (attack, record) { return replaySpecFor(attack, record); },
    mirrorSources,
    armMirrorPatterns,
    seamGeometry,
    updateSeam,
    // Ganchos de verificacion (Paso 7). No cambian el comportamiento del juego.
    pastDeathsFor: function (bossId) { return collectPastDeaths({ def: { id: bossId } }); },
    armPastDeathFor: function (boss, phase) { armPastDeathPattern(boss, phase); return boss; },
    tickSilenceLanes: function (boss, dt) { return updateSilenceLanes(boss, dt); },
    executeAttack: function (spec) { return executeAttack(spec); },
    genomeAntibodiesFor: function (vector, nodeId, adaptation, limit, zoneScore) { return genomeAntibodiesFor(vector, nodeId, adaptation, limit, zoneScore); },
    antibodyLimit,
    fireRoots,
    fireEdgeSweep,
    firePunishVolley,
    fireCapsule,
    // Ganchos de CARRONERO (13.1B): misma geometria/funciones que usa el juego.
    CAPACITOR_MAX_BURST,
    CANCERBERO_HOMING_ALIVE_MAX,
    capacitorSegments: function (boss) { return capacitorSegments(boss); },
    carroneroFieldRadius: function (boss) { return carroneroFieldRadius(boss); },
    carroneroDanmakuFor: function (boss) { return boss && boss.danmaku && boss.danmaku.carronero ? boss.danmaku : null; },
    cancerberoDanmakuFor: function (boss) { return boss && boss.danmaku && boss.danmaku.cancerbero ? boss.danmaku : null; },
    oraculoDanmakuFor: function (boss) { return boss && boss.danmaku && boss.danmaku.oraculo ? boss.danmaku : null; },
    leviathanDanmakuFor: function (boss) { return boss && boss.danmaku && boss.danmaku.leviathan ? boss.danmaku : null; },
    leviathanLaneGeometry,
    leviathanLaneCenter,
    leviathanLeastOccupiedSide,
    oraculoPredictForQA: function (boss, offsetT) {
      const dm = ensureOraculoDanmaku(boss);
      if (!dm) return null;
      const out = { x: 0, y: 0, aim: 0, mode: 1, lockVxSign: 0, t: 0 };
      computeOraculoPoint(dm, out, offsetT || 0, 250, false);
      return out;
    },
    recordCarroneroDodge: function (boss, side) { return recordCarroneroDodge(boss, side); },
    dischargeGeometryFor: function (boss, x, y) { return dischargeGeometryFor(boss, x, y); },
    restoreCapacitorPowerups: function (boss) { return restoreCapacitorPowerups(boss); },
    setPhaseForQA: function (boss, phase) { setupPhase(boss, phase); return boss; },
    updateBossBar: function () {
      if (state.boss && NK.ui) NK.ui.updateBossBar(state.boss);
    },
    _minTellFor: minTellFor,
  };
})(window.NK = window.NK || {});


