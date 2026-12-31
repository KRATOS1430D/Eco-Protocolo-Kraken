/* ============================================================
   Navecitas - Protocolo Kraken
   Entidades y reglas de combate: nave, enemigos, proyectiles,
   mejoras, particulas, laseres, singularidades y dano.
   ============================================================ */
(function (NK) {
  'use strict';

  const U = NK.utils;
  const A = NK.audio;
  const state = NK.state;
  const DM = NK.DanmakuCore || null;

  function nearestTarget(x, y) {
    let best = null;
    let bestDist = Infinity;
    if (NK.bosses && NK.bosses.isHittable && NK.bosses.isHittable()) {
      const boss = state.boss;
      const d = U.dist2(x, y, boss.x, boss.y);
      if (d < bestDist) { bestDist = d; best = { x: boss.x, y: boss.y, kind: 'boss' }; }
    }
    if (state.miniboss) {
      const d = U.dist2(x, y, state.miniboss.x, state.miniboss.y);
      if (d < bestDist) { bestDist = d; best = { x: state.miniboss.x, y: state.miniboss.y, kind: 'miniboss', ref: state.miniboss }; }
    }
    for (const e of state.enemies) {
      const d = U.dist2(x, y, e.x, e.y);
      if (d < bestDist) { bestDist = d; best = { x: e.x, y: e.y, kind: 'enemy', ref: e }; }
    }
    return best;
  }

  function aimedPlayerTarget() {
    const targets = [];
    if (state.decoy && state.decoy.life > 0) targets.push(state.decoy);
    if (state.decoyTwin && state.decoyTwin.life > 0) targets.push(state.decoyTwin);
    if (!targets.length) return NK.players && NK.players.target ? NK.players.target() : state.player;
    const target = targets[state.decoyAimStep % targets.length];
    state.decoyAimStep += 1;
    return target;
  }

  /* ---------------- particulas (pool preasignado, sin push/splice) ---------------- */
  const JUICE = NK.JUICE || {};
  const PARTICLE_CAP = JUICE.particleCap || 520;
  // Tope duro de proyectiles enemigos: valvula de rendimiento, no dificultad.
  // Ajustable con NK.JUICE.maxEnemyBullets sin tocar el motor.
  const MAX_ENEMY_BULLETS = Math.max(64, Math.round(JUICE.maxEnemyBullets || 480));
  const particlePool = Array.from({ length: PARTICLE_CAP }, () => ({
    active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, max: 1,
    size: 1, color: '#e8e2d2', drag: 0.92, grav: 0, spriteCell: null,
    flashFrames: 0, kind: 0, rot: 0, spin: 0,
  }));
  let particleCursor = 0;
  state.particles = particlePool;

  function ensureParticlePool() {
    if (state.particles !== particlePool) state.particles = particlePool;
  }

  function resetParticles() {
    for (let i = 0; i < particlePool.length; i++) particlePool[i].active = false;
    particleCursor = 0;
    state.particles = particlePool;
  }

  function acquireParticle() {
    ensureParticlePool();
    const cap = Math.min(particlePool.length, Math.max(1, state.particleCap || PARTICLE_CAP));
    let p = null;
    for (let n = 0; n < cap; n++) {
      const idx = (particleCursor + n) % cap;
      if (!particlePool[idx].active) { p = particlePool[idx]; particleCursor = (idx + 1) % cap; break; }
    }
    if (!p) { p = particlePool[particleCursor % cap]; particleCursor = (particleCursor + 1) % cap; }
    p.active = true;
    p.flashFrames = 0; p.kind = 0; p.spriteCell = null; p.rot = 0; p.spin = 0;
    return p;
  }

  function addParticle(x, y, vx, vy, life, size, color, drag, grav, options) {
    const p = acquireParticle();
    p.x = x; p.y = y; p.vx = vx; p.vy = vy;
    p.life = life; p.max = life; p.size = size; p.color = color;
    p.drag = drag === undefined ? 0.92 : drag;
    p.grav = grav || 0;
    if (options) {
      p.flashFrames = options.flashFrames || 0;
      p.kind = options.kind || 0;
      p.rot = options.rot || 0;
      p.spin = options.spin || 0;
      p.spriteCell = options.spriteCell == null ? null : options.spriteCell;
    }
    return p;
  }

  function addImpactSprite(x, y, spriteCell, size, life) {
    addParticle(x, y, 0, 0, life, size, '#e8e2d2', 1, 0, {
      spriteCell: spriteCell,
      flashFrames: JUICE.flashFrames || 2,
    });
  }

  // Efectos de atlas: explosiones, escudo, EMP, estela y singularidad.
  // Cada uno recorre las 4 columnas de su fila y se apaga al final.
  function spawnSpriteEffect(atlas, row, x, y, size, life, rotation, layer) {
    if (!state.effects) state.effects = [];
    if (state.effects.length > 48) state.effects.shift();
    state.effects.push({
      atlas,
      row,
      x,
      y,
      size,
      life: life || 0.4,
      maxLife: life || 0.4,
      age: 0,
      rotation: rotation || 0,
      layer: layer === 'back' ? 'back' : 'front',
    });
  }

  function fxRand(a, b) {
    return a + Math.random() * (b - a);
  }

  function burst(x, y, count, color, speed, size, life) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = speed * fxRand(0.25, 1.15);
      addParticle(x, y, Math.cos(a) * s, Math.sin(a) * s, life * fxRand(0.6, 1.4), size * fxRand(0.5, 1.4), color, 0.9, 26);
    }
  }

  function popText(x, y, text, color, kind) {
    if (kind === 'score') {
      const active = state.texts.filter((entry) => entry.kind === 'score');
      if (active.length >= 12) state.texts.splice(state.texts.indexOf(active[0]), 1);
    }
    state.texts.push({ x, y, text, vy: kind === 'score' ? -52 : -46, life: kind === 'score' ? .96 : 1.0, max: kind === 'score' ? .96 : 1.0, age: 0, kind: kind || 'plain', color: color || '#e8e2d2' });
  }

  function addArc(x1, y1, x2, y2, color) {
    state.arcs.push({ x1, y1, x2, y2, life: 0.18, maxLife: 0.18, color: color || '#c66c68' });
  }

  /* ---------------- jugador ---------------- */
  function initialShieldFor(shipKey, difficultyKey) {
    return difficultyKey === 'cero' && shipKey !== 'titan' ? 1 : 0;
  }

  function startPlayer() {
    const ship = state.ship;
    const diff = state.diff;
    const startLives = diff.oneLife ? 1 : U.clamp(diff.lives + ship.lifeMod, 1, NK.MAX_LIVES);
    state.lives = startLives;
    state.lifeSlots = startLives;
    state.maxShield = diff.maxShield;
    const imprintKey = NK.save && NK.save.data && NK.save.data.settings && NK.save.data.settings.pilotImprint || 'base';
    if (imprintKey === 'carronera') state.maxShield = Math.max(1, state.maxShield - 1);
    state.pilotImprint = imprintKey;
    state.imprintGraze = 0;
    state.imprintFireBoost = 0;
    const localPlayer = {
      id: 'local',
      x: state.W / 2,
      y: state.H - U.clamp(state.H * 0.18, 120, 180),
      vx: 0,
      vy: 0,
      r: ship.radius,
      shield: initialShieldFor(ship.key, diff.key),
      thruster: 0,
      dodgeTime: 0,
      dodgeX: 0,
      dodgeY: -1,
      perfectDodgeWindow: 0,
      perfectDodgeUsed: false,
      alive: true,
      lives: startLives,
      invuln: 0.85,
      input: { moveX: 0, moveY: 0, fire: false, focus: false, dash: false },
    };
    state.playerInputs = [];
    state.player = NK.players && NK.players.attachLegacyAliases
      ? NK.players.attachLegacyAliases([localPlayer]) : [localPlayer];
    if (NK.players && NK.players.setInput) NK.players.setInput(0, localPlayer.input);
    state.fireTimer = 0;
    state.missileTimer = 0;
    state.droneFire = 0;
    state.laserTimer = 0;
    state.prismTimer = 0;
    state.novaTimer = 3.5;
    state.invuln = localPlayer.invuln;
    state.dodgeCooldown = 0;
    state.perfectDodges = 0;
    state.ecoCharge = 0;
    state.combo = 0;
    state.comboTimer = 0;
    state.ecoPurgeTimer = 0;
    state.ecoPurgeMax = 3.8;
    state.ecoPurgeRadius = 118;
    state.ecoPurgeScale = 1.0;
    state.ecoPurgeCleared = 0;
    state.coopPartnerEcoReady = false;
    state.coopPurgeSyncWindow = 0;
    state.coopPartnerPurgeWindow = 0;
    state.coopPurgeLinked = false;
    state.synergyInerciaGraze = 0;
    state.synergyLenteTimer = 0;
    state.synergyEstelaTimer = 0;
    state.synergyEstelaCharges = 0;
    state.synergyResonanciaAcc = 0;
    state.prevFocusState = false;
    if (NK.runMods && typeof NK.runMods.recomputeStats === 'function') NK.runMods.recomputeStats(state);
    if (NK.multiplayer && typeof NK.multiplayer.sendEcoReady === 'function') NK.multiplayer.sendEcoReady(false);
    state.dodgeTap = false;
    state.echoFireCounter = 0;
    state.decoy = null;
    state.decoyTwin = null;
    state.decoyAimStep = 0;
    state.mucusCooldown = 0;
    state.nacreCharges = 0;
    state.threadTimer = 0;
    state.sentryTimer = 0;
    state.broodKills = 0;
    state.synapseKills = 0;
    NK.resetBuffs();
    if (ship.key === 'aurora') state.buffs.drone = 8;
    if (NK.ui && NK.ui.updateHUD) NK.ui.updateHUD();
  }

  function safeRespawnPos() {
    const minX = 48;
    const maxX = Math.max(minX + 1, (state.W || 960) - 48);
    const y = Math.max(80, (state.H || 720) - 96);
    const candidates = [0.5, 0.25, 0.75, 0.38, 0.62].map((f) => U.clamp((state.W || 960) * f, minX, maxX));
    let bestX = candidates[0];
    let bestScore = -Infinity;
    for (const cx of candidates) {
      let minDist2 = Infinity;
      for (const b of state.enemyBullets || []) {
        const d2 = U.dist2(cx, y, b.x, b.y);
        if (d2 < minDist2) minDist2 = d2;
      }
      for (const e of state.enemies || []) {
        const d2 = U.dist2(cx, y, e.x, e.y);
        if (d2 < minDist2) minDist2 = d2;
      }
      if (minDist2 > bestScore) { bestScore = minDist2; bestX = cx; }
    }
    return { x: bestX, y };
  }

  function tickPilotRespawn(player, dt) {
    if (!state.multiplayerActive || state.mode !== 'playing' || !player || player.alive !== false) return false;
    if (state.diff && state.diff.oneLife) return false;
    if (!(player.respawnTimer > 0)) return false;
    if (livePilots().length === 0) return false;
    player.respawnTimer = Math.max(0, player.respawnTimer - dt);
    if (player.respawnTimer > 0) return false;
    const pos = safeRespawnPos();
    player.x = pos.x;
    player.y = pos.y;
    player.vx = 0;
    player.vy = 0;
    player.alive = true;
    player.lives = 1;
    player.shield = Math.min(state.maxShield || 1, 1);
    player.invuln = 2.5;
    if (player === localPilot()) syncLocalPilot(player);
    spawnSpriteEffect('effect-coop-rescue', 0, player.x, player.y, 92, 0.55, 0, 'front');
    burst(player.x, player.y, 20, '#6be6cf', 240, 2.6, 0.55);
    if (NK.ui && NK.ui.updateHUD) NK.ui.updateHUD();
    if (NK.multiplayer && NK.multiplayer.cabinTransmission) NK.multiplayer.cabinTransmission('revive');
    return true;
  }

  function updatePlayer(dt) {
    const player = state.player;
    if (!player) return;
    // En co-op un piloto caido queda fuera hasta que reaparece (2,5 s si otro
    // sigue vivo) o el grupo lo devuelva (RELEE o rescate): su nave no se mueve,
    // no dispara ni recoge poderes.
    if (state.multiplayerActive && player.alive === false) {
      tickPilotRespawn(localPilot(), dt);
      return;
    }
    if (player.invuln == null) player.invuln = Number(state.invuln) || 0;
    state.invuln = player.invuln;
    const ship = state.ship;

    const move = NK.input.movement(dt);
    // FOCO: mantener la tecla concentra al piloto. Cambia la musica, el graze
    // y el multiplicador. Es la mecanica central del Bullet Hell.
    const focusOn = state.mode === 'playing' && NK.input.isFocus();
    if (focusOn !== state.focus) {
      state.focus = focusOn;
      if (focusOn) state.contractFocusUsed = true;
      if (NK.audio && NK.audio.focusMusic) NK.audio.focusMusic(focusOn);
      if (NK.ui && NK.ui.updateHUD) NK.ui.updateHUD();
    }
    // Casco de supervivencia: sin dano, el escudo se reforja solo.
    // ABISMO alarga la espera: la recuperacion tambien es parte de la presion.
    const abyss = state.diff && state.diff.abyss;
    const shieldRegen = abyss && Number.isFinite(abyss.shieldRegen) ? abyss.shieldRegen : 25;
    if (state.mode === 'playing' && state.diff && state.diff.key !== 'cero') {
      const pilots = (NK.players && typeof NK.players.list === 'function') ? NK.players.list() : (state.player ? [state.player] : []);
      for (const pilot of pilots) {
        if (!pilot || !pilot.alive || pilot.shield >= state.maxShield) continue;
        if (pilot === state.player) {
          state.safeTime = (state.safeTime || 0) + dt;
          if (state.safeTime >= shieldRegen) {
            state.safeTime = 0;
            pilot.shield += 1;
            if (NK.ui) NK.ui.showToast('ESCUDO REFORJADO - CASCO ESTABLE', 'loot');
            if (NK.ui && NK.ui.updateHUD) NK.ui.updateHUD();
          }
        } else {
          pilot.safeTime = (pilot.safeTime || 0) + dt;
          if (pilot.safeTime >= shieldRegen) {
            pilot.safeTime = 0;
            pilot.shield += 1;
          }
        }
      }
    }
    const ms = state.modStats || null;
    const imprintDashRate = state.pilotImprint === 'vigia' ? 1 / 1.15 : state.pilotImprint === 'carronera' ? 1 / .85 : 1;
    const lp = localPilot();
    const criticalHullDash = ((lp && lp.lives === 1) || player.lives === 1) ? 1.25 : 1;
    const modDashRate = (ms ? ms.dashRechargeMult : 1) * (state.focus && ms ? ms.focusDashRechargeMult : 1);
    state.dodgeCooldown = Math.max(0, state.dodgeCooldown - dt * (state.buffs.branchia > 0 ? (state.buffRanks.branchia >= 2 ? 1.75 : 1.45) : 1) * imprintDashRate * criticalHullDash * modDashRate);
    if (player.perfectDodgeWindow > 0) player.perfectDodgeWindow = Math.max(0, player.perfectDodgeWindow - dt);
    if (state.comboTimer > 0) {
      state.comboTimer = Math.max(0, state.comboTimer - dt * (ms ? ms.comboDecayMult : 1));
      if (state.comboTimer <= 0) state.combo = 0;
    }
    if (state.ecoPurgeTimer > 0) {
      state.ecoPurgeTimer = Math.max(0, state.ecoPurgeTimer - dt);
      if (state.ecoPurgeTimer <= 0) {
        state.coopPurgeLinked = false;
        state.coopPurgeSyncWindow = 0;
        if (state.synergyResonanciaAcc > 0) {
          state.ecoCharge = Math.min(100, (Number(state.ecoCharge) || 0) + state.synergyResonanciaAcc);
          state.synergyResonanciaAcc = 0;
          notifyEcoReadyEdge();
        }
      }
    }
    if (state.synergyLenteTimer > 0) state.synergyLenteTimer = Math.max(0, state.synergyLenteTimer - dt);
    if (ms && ms.synergyLente && state.focus && !state.prevFocusState && state.synergyLenteTimer <= 0) {
      state.synergyLenteTimer = 4.0;
      const pulseR2 = 190 * 190;
      for (let i = state.enemyBullets.length - 1; i >= 0; i--) {
        const eb = state.enemyBullets[i];
        if (U.dist2(player.x, player.y, eb.x, eb.y) <= pulseR2) {
          eb.vx = (eb.vx || 0) * 0.85;
          eb.vy = (eb.vy || 0) * 0.85;
        }
      }
      state.shockwaves.push({ x: player.x, y: player.y, r: 16, max: 190, life: 0.25, maxLife: 0.25, color: '#78d8c2' });
    }
    state.prevFocusState = !!state.focus;
    if (state.synergyEstelaTimer > 0) {
      state.synergyEstelaTimer = Math.max(0, state.synergyEstelaTimer - dt);
      if (state.synergyEstelaTimer <= 0) state.synergyEstelaCharges = 0;
    }
    if (NK.ghost && typeof NK.ghost.sample === 'function') {
      const gFlags = (state.focus ? 1 : 0) | (player.dodgeTime > 0 ? 2 : 0) | (state.ecoPurgeTimer > 0 ? 4 : 0);
      NK.ghost.sample(dt, player.x, player.y, gFlags);
    }
    if (state.coopPurgeSyncWindow > 0) state.coopPurgeSyncWindow = Math.max(0, state.coopPurgeSyncWindow - dt);
    if (state.coopPartnerPurgeWindow > 0) state.coopPartnerPurgeWindow = Math.max(0, state.coopPartnerPurgeWindow - dt);
    if (state.coopPurgeLinked && !hasLiveCoopPartner()) {
      state.coopPurgeLinked = false;
      state.coopPurgeSyncWindow = 0;
    }
    state.titanWave = Math.max(0, (state.titanWave || 0) - dt);
    if (state.dodgeTap) {
      state.dodgeTap = false;
      if (state.dodgeCooldown <= 0) {
        const length = Math.hypot(move.x, move.y);
        player.dodgeX = length > 0.08 ? move.x / length : (Math.abs(player.vx) > 25 ? Math.sign(player.vx) : 0);
        player.dodgeY = length > 0.08 ? move.y / length : (Math.abs(player.vy) > 25 ? Math.sign(player.vy) : -1);
        if (Math.hypot(player.dodgeX, player.dodgeY) < .1) player.dodgeY = -1;
        player.dodgeTime = .24;
        player.perfectDodgeWindow = 0.10 + (ms ? ms.perfectDodgeWindowBonus : 0);
        player.perfectDodgeUsed = false;
        state.contractDashUsed = true;
        state.dodgeCooldown = 1.9;
        player.invuln = Math.max(player.invuln, .52);
        state.invuln = player.invuln;
        // Estela de la evasiva, orientada hacia donde se lanza la nave.
        spawnSpriteEffect('effect-dash', 0, player.x, player.y, 76, 0.28, Math.atan2(player.dodgeY, player.dodgeX), 'back');
        // KRAKEN RELEE: la camara memoriza hacia donde te mueves al esquivar.
        if (player.dodgeX < -0.25) {
          state.dodgeHabit = -1;
          state.dodgeHabitRun = (state.dodgeHabitRun || 0) * .5 + 1;
        } else if (player.dodgeX > 0.25) {
          state.dodgeHabit = 1;
          state.dodgeHabitRun = (state.dodgeHabitRun || 0) * .5 + 1;
        }
        // Evasion Perfecta al iniciar dash: cualquier bala dentro de <= player.r.
        const pr = player.r || 14;
        const pr2 = pr * pr;
        for (let i = state.enemyBullets.length - 1; i >= 0; i--) {
          const b = state.enemyBullets[i];
          if (!player.perfectDodgeUsed && U.dist2(player.x, player.y, b.x, b.y) <= pr2) {
            triggerPerfectDodge(player);
            break;
          }
        }
        const radius = 116;
        for (let i = state.enemyBullets.length - 1; i >= 0; i--) {
          const b = state.enemyBullets[i];
          if (U.dist2(player.x, player.y, b.x, b.y) <= (radius + (b.r || 0)) ** 2) state.enemyBullets.splice(i, 1);
        }
        if (NK.relics) NK.relics.clearDashLane(player);
        state.shockwaves.push({ x: player.x, y: player.y, r: 18, max: radius, life: .32, maxLife: .32, color: '#78d8c2' });
        burst(player.x, player.y, 12, '#7fcd9f', 150, 1.8, .28);
        A.sfxDash();
      }
    }
    const smooth = Math.min(1, dt * 11);
    const unstableMove = state.buffs.unstable > 0 ? 0.85 : 1;
    if (player.dodgeTime > 0) {
      player.dodgeTime = Math.max(0, player.dodgeTime - dt);
      player.vx = player.dodgeX * 810 * unstableMove;
      player.vy = player.dodgeY * 810 * unstableMove;
      player.x += player.vx * dt;
      player.y += player.vy * dt;
    } else {
      const swimBoost = (state.buffs.branchia > 0 ? (state.buffRanks.branchia >= 2 ? 1.38 : 1.24) : 1)
        * unstableMove
        * (fusionActive('marea-muco') ? 1.25 : 1);
      const navigation = (1 + ((state.metaUpgrades && state.metaUpgrades.navigation) || 0) * .03) * (player.lives === 1 ? .75 : 1);
      // En FOCO la nave se mueve al 45 %: se gana precision a cambio de ritmo.
      const focusSpeed = state.focus ? .45 * (NK.relics ? NK.relics.focusSpeedMultiplier() : 1) : 1;
      const touchMul = (state.touch && state.touch.active) ? (NK.TOUCH_SPEED_MULT || 1) : 1;
      // dt puede valer 0 (clamp inferior del bucle): sin esta guardia el paso
      // queda en 0 y step / dt produce NaN en la velocidad de la nave.
      if (state.touch && state.touch.active && dt > 0) {
        // Tactil: el paso se acota por la distancia que falta, de modo que la
        // nave nunca pasa del objetivo y un dedo quieto no oscila. Sin
        // suavizado y con zona muerta tactil de 0.5 px.
        const dx = state.touch.targetX - player.x;
        const dy = state.touch.targetY - player.y;
        const dist = Math.hypot(dx, dy);
        if (dist <= .5) {
          player.vx = 0; player.vy = 0;
        } else {
          const step = Math.min(dist, ship.speed * touchMul * swimBoost * navigation * focusSpeed * dt);
          player.vx = dx / dist * step / dt;
          player.vy = dy / dist * step / dt;
        }
      } else {
        player.vx += (move.x * ship.speed * touchMul * swimBoost * navigation * focusSpeed - player.vx) * smooth;
        player.vy += (move.y * ship.speed * touchMul * swimBoost * navigation * focusSpeed - player.vy) * smooth;
      }
      player.x += player.vx * dt;
      player.y += player.vy * dt;
    }

    const margin = 22;
    const top = 68;
    const bottom = state.H - 26;
    if (player.x < margin) { player.x = margin; player.vx = 0; }
    if (player.x > state.W - margin) { player.x = state.W - margin; player.vx = 0; }
    if (player.y < top) { player.y = top; player.vy = 0; }
    if (player.y > bottom) { player.y = bottom; player.vy = 0; }

    const engineScale = player.r / 15;
    player.thruster -= dt;
    const fullCap = (NK.JUICE && NK.JUICE.particleCap) || 520;
    const lowQ = (state.particleCap || fullCap) < fullCap;
    const thrustGap = ((NK.JUICE && NK.JUICE.thrusterInterval) || 0.018) * (lowQ ? 2 : 1);
    let guard = 0;
    while (player.thruster <= 0 && guard < 6) {
      player.thruster += thrustGap;
      guard++;
      addParticle(
        player.x + U.rand(-5, 5),
        player.y + 16 * engineScale,
        -player.vx * 0.05 + U.rand(-22, 22),
        U.rand(130, 250),
        U.rand(0.2, 0.42),
        U.rand(1.2, 3),
        Math.random() < 0.55 ? ship.color : ship.color2,
        0.9,
        0
      );
    }

    state.fireTimer -= dt;
    if (state.fireTimer < -0.3) state.fireTimer = -0.3;
    if (NK.input.isFiring() && state.fireTimer <= 0) {
      const rapid = state.buffs.rapid > 0 ? 0.63 : 1;
      const over = state.buffs.overdrive > 0 ? (state.buffRanks.overdrive >= 2 ? 0.82 : 0.70) : 1;
      const cadence = 1 - ((state.metaUpgrades && state.metaUpgrades.cadence) || 0) * .025;
      // Sincronia de casco contra jefe: +15 % de cadencia (intervalo x 0,87).
      // Bonificacion de brecha: +10 % extra durante 4 s tras romper una pieza.
      const bossSync = (state.bossActive || state.bossCadenceTimer > 0) ? 0.87 : 1;
      const breachSync = state.bossCadenceTimer > 0 ? 0.90 : 1;
      const fusionCadence = fusionActive('dron-cadena') ? .75 : 1;
      const imprintCadence = state.pilotImprint === 'fractura' && state.imprintFireBoost > 0 ? .72 : 1;
      const unstableCadence = state.buffs.unstable > 0 ? .8 : 1;
      state.fireTimer = ship.fire * rapid * over * cadence * bossSync * breachSync * fusionCadence * imprintCadence * unstableCadence;
      fire();
    }
    state.imprintFireBoost = Math.max(0, (state.imprintFireBoost || 0) - dt);

    if (ship.key === 'nova') {
      state.novaTimer -= dt;
      if (state.novaTimer <= 0) {
        state.novaTimer = 3.5;
        launchMissiles(1, 1.5);
      }
    }
  }

  function fireRemotePlayer(player, ship) {
    let damage = Math.max(1, Number(ship.damage) || 8);
    const firstShot = state.bullets.length;
    state.bullets.push({
      x: player.x,
      y: player.y - 8,
      vx: 0,
      vy: -420,
      r: ship.key === 'quasar' ? 4 : 3.2,
      damage,
      color: ship.color || '#78d8c2',
      wide: ship.key === 'titan' || ship.key === 'quasar',
      pierce: (ship.key === 'quasar' ? 40 : (state.buffs.pierce > 0 ? (state.buffRanks.pierce >= 2 ? 4 : 2) : 0))
        + (NK.relics ? NK.relics.pierceBonus() : 0),
      siege: ship.key === 'quasar',
      remoteOwner: player.id,
    });
    if (NK.relics) NK.relics.recordShotVolley(firstShot);
  }

  function updateRemotePlayers(dt) {
    if (!state.multiplayerActive || state.multiplayerRole !== 'host' || !Array.isArray(state.player)) return;
    for (const player of state.player.slice(1)) {
      if (!player) continue;
      if (player.alive === false) {
        tickPilotRespawn(player, dt);
        continue;
      }
      player.invuln = Math.max(0, (Number(player.invuln) || 0) - dt);
      const input = player.input || { moveX: 0, moveY: 0, fire: false, focus: false, dash: false };
      const ship = NK.SHIPS[player.shipKey] || NK.SHIPS.vega;
      const smooth = Math.min(1, Math.max(0, dt * 11));
      const focusSpeed = input.focus ? .45 * (NK.relics ? NK.relics.focusSpeedMultiplier() : 1) : 1;
      player.vx += (Number(input.moveX) * ship.speed * focusSpeed - player.vx) * smooth;
      player.vy += (Number(input.moveY) * ship.speed * focusSpeed - player.vy) * smooth;
      player.x = U.clamp(player.x + player.vx * dt, 22, state.W - 22);
      player.y = U.clamp(player.y + player.vy * dt, 68, state.H - 26);
      player.fireTimer = Math.max(0, (player.fireTimer || 0) - dt);
      if (input.fire && player.fireTimer <= 0) {
        player.fireTimer = ship.fire || .16;
        fireRemotePlayer(player, ship);
      }
    }
  }

  /* EL RADIO DE IMPACTO.
     En FOCO la nave se encoge: es la mecanica clasica del bullet hell y cada
     nave lo hace a su manera (una fortaleza se encoge mas que una sombra). */
  function hitRadius() {
    return hitRadiusFor(localPilot());
  }

  function fire() {
    const player = state.player;
    const ship = state.ship;
    const s = player.r / 15;
    const color = ship.color;
    const overdrive = state.buffs.overdrive > 0;
    const overdriveRank = state.buffRanks.overdrive || 0;
    // Con una sola vida el casco se tensa: mas dano, menos maneuvera.
    const lastLife = state.lives === 1 ? 1.4 : 1;
    const fusionDamage = fusionActive('pulso-espejo') ? 1.25 : 1;
    let damage = Math.round((ship.damage + (overdrive ? (overdriveRank >= 2 ? 6 : 3) : 0)) * lastLife * fusionDamage);
    // ESTILETE: en FOCO la sombra ve y sus disparos se curvan hacia el enemigo.
    // ESTILETE: sus disparos siempre derivan; en FOCO la curva es certera.
    const shadow = ship.key === 'specter';
    const sombraCierta = shadow && !!state.focus;
    // ARIETE: el canon de asedio atraviesa todo lo que encuentra.
    const siege = ship.key === 'quasar';
    const pierce = (ship.key === 'quasar' ? 40 : 0) + (state.buffs.pierce > 0 ? (state.buffRanks.pierce >= 2 ? 4 : 2) : 0)
      + (NK.relics ? NK.relics.pierceBonus() : 0)
      + (fusionActive('pulso-espejo') ? 2 : 0);
    const wide = ship.key === 'titan' || ship.key === 'quasar';
const bossAim = state.bossActive && state.boss ? Math.max(-150, Math.min(150, (state.boss.x - player.x) * 0.55)) : 0;
    const y = player.y - 14 * s;
    const firstShot = state.bullets.length;
    const shot = (x, vx, vy, extra) => {
      const opts = extra || {};
      state.bullets.push({
        x, y,
        vx, vy,
        r: wide ? 4 : 3.2,
        damage,
        color,
        wide,
        aim: state.buffs.aim > 0,
        pierce,
        hitTargets: pierce > 1 ? new Set() : null,
        // ARIETE: la bala de asedio no pierde fuerza al atravesar.
        siege,
        // ESTILETE: en FOCO el disparo busca al enemigo.
        homing: opts.homing || shadow,
        homingLife: opts.homingLife != null ? opts.homingLife : (sombraCierta ? .55 : (shadow ? .3 : undefined)),
        ...opts,
      });
    };

    if (state.buffs.triple > 0) {
      if (state.buffRanks.triple >= 2) {
        shot(player.x, 0, -930);
        shot(player.x - 10 * s, -145, -880);
        shot(player.x + 10 * s, 145, -880);
        shot(player.x - 19 * s, -270, -800);
        shot(player.x + 19 * s, 270, -800);
      } else {
        shot(player.x, 0, -930);
        shot(player.x - 8 * s, -150, -850);
        shot(player.x + 8 * s, 150, -850);
      }
    } else {
      for (const offset of [-ship.wing, ship.wing]) {
        shot(player.x + offset, bossAim, -880);
      }
    }

    if (state.buffs.mirror > 0) {
      if (state.buffRanks.mirror >= 2) {
        shot(player.x - 9, -190, 620);
        shot(player.x - 4, -65, 700);
        shot(player.x + 4, 65, 700);
        shot(player.x + 9, 190, 620);
      } else {
        shot(player.x - 6, -70, 680);
        shot(player.x + 6, 70, 680);
      }
    }

    if (overdrive) {
      state.overdriveFireCounter += 1;
      if (overdriveRank >= 2 && state.overdriveFireCounter % 4 === 0) {
        shot(player.x - 14 * s, -220, -820, { damage: Math.max(1, damage - 1), r: 5, color: '#d19a62' });
        shot(player.x + 14 * s, 220, -820, { damage: Math.max(1, damage - 1), r: 5, color: '#d19a62' });
      }
    }

    if (state.buffs.echo > 0) state.echoFireCounter += 1;
    const echoEvery = state.buffRanks.echo >= 2 ? 2 : 3;
    if (state.buffs.echo > 0 && state.echoFireCounter % echoEvery === 0) {
      const originalShots = state.bullets.slice(firstShot);
      for (const bullet of originalShots) {
        state.bullets.push({
          ...bullet,
          delay: .18,
          damage: Math.max(1, Math.floor((bullet.damage || 1) * .55)),
          r: Math.max(2, (bullet.r || 3) * .82),
          color: '#c7bb8b',
          hitTargets: null,
          echo: true,
        });
      }
    }
    if (NK.relics) NK.relics.recordShotVolley(firstShot);

    for (let i = 0; i < 4; i++) {
      addParticle(player.x + U.rand(-10, 10), player.y - 16 * s, U.rand(-40, 40), U.rand(-190, -80), 0.18, 1.6, color, 0.9, 0);
    }
    // Fogonazo corto en la boca del canon: se lee el ritmo de disparo.
    spawnSpriteEffect('effects-explosions', 3, player.x, y - 6 * s, 38 * s, 0.14, 0, 'front');
    A.sfxShoot();
  }

  function launchMissiles(count, damageOverride, options) {
    const player = state.player;
    const ship = state.ship;
    const s = player.r / 15;
    const n = count || 2;
    const opts = options || {};
    for (let i = 0; i < n; i++) {
      const side = n === 1 ? 0 : (i % 2 === 0 ? -1 : 1);
      state.bullets.push({
        x: player.x + side * ship.wing * s,
        y: player.y - 8 * s,
        vx: side * 95,
        vy: -480,
        r: 4.2,
        damage: damageOverride || 20,
        color: '#d19a62',
        glow: 'rgba(209,154,98,.75)',
        homing: true,
        homingLife: 3,
        wide: true,
        blast: opts.blast || false,
      });
    }
    burst(player.x, player.y - 12, 4, '#d19a62', 90, 1.7, 0.3);
    A.sfxMissile();
  }

  function dronePosition(index) {
    const offset = index ? Math.PI : 0;
    return {
      x: state.player.x + Math.cos(state.time * 1.8 + offset) * 38,
      y: state.player.y - 6 + Math.sin(state.time * 2.3 + offset) * 14,
    };
  }

  function updateDrone(dt) {
    // FARO: su dron no se acaba. Es la nodriza: el dron trabaja mientras ella exista.
    if (state.ship && state.ship.key === 'aurora') state.buffs.drone = Math.max(state.buffs.drone, 1);
    if (state.buffs.drone <= 0) {
      state.droneFire = 0;
      return;
    }
    // El pulso del dron roza por el piloto los proyectiles que se le acercan.
    if (state.ship && state.ship.key === 'aurora') {
      state.dronePulse = (state.dronePulse || 0) - dt;
      if (state.dronePulse <= 0) {
        // FARO: en FOCO el dron vigila el doble.
        state.dronePulse = state.focus ? 1.25 : 2.5;
        const pos = dronePosition(0);
        let rozados = 0;
        for (const b of state.enemyBullets) {
          if (b.grazed) continue;
          const grazeRadius = 74 * (NK.relics ? NK.relics.grazeMultiplier(state.focus) : 1);
          if (U.dist2(b.x, b.y, pos.x, pos.y) < grazeRadius * grazeRadius) { b.grazed = true; rozados++; }
        }
        if (rozados > 0) {
          state.graze = (state.graze || 0) + rozados;
          if (NK.relics) NK.relics.onGraze(rozados);
          if (NK.ui && NK.ui.updateHUD) NK.ui.updateHUD();
          burst(pos.x, pos.y, 5, '#78d8c2', 70, 1.4, .3);
        }
      }
    }
    state.droneFire -= dt;
    if (state.droneFire > 0) return;
    const rank = state.buffRanks.drone || 1;
    state.droneFire = rank >= 2 ? 0.52 : 0.34;
    const count = rank >= 2 ? 2 : 1;
    const speed = 760;
    for (let i = 0; i < count; i++) {
      const pos = dronePosition(i);
      const target = nearestTarget(pos.x, pos.y);
      const angle = target ? Math.atan2(target.y - pos.y, target.x - pos.x) : -Math.PI / 2;
      state.bullets.push({
        x: pos.x,
        y: pos.y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        r: 2.6,
        damage: 10,
        color: '#78d8c2',
        glow: 'rgba(120,216,194,.72)',
        ally: true,
      });
      burst(pos.x, pos.y, 1, '#78d8c2', 60, 1.2, 0.2);
    }
    A.sfxDrone();
  }

  function laserStrike() {
    const target = nearestTarget(state.player.x, state.player.y);
    if (!target) return;
    const width = 26;
    state.beams.push({ x: target.x, width, life: 0.3, maxLife: 0.3 });
    spawnSpriteEffect('fx-laser-column', 0, target.x, state.H * 0.5, state.H * 0.9, 0.5, 0, 'front');
    for (let i = state.enemies.length - 1; i >= 0; i--) {
      const e = state.enemies[i];
      if (Math.abs(e.x - target.x) < width / 2 + e.r) {
        damageEnemy(e, 2);
      }
    }
    if (NK.bosses && NK.bosses.isHittable() && Math.abs(state.boss.x - target.x) < width / 2 + state.boss.r) {
      NK.bosses.damage(2);
    }
    if (state.miniboss && Math.abs(state.miniboss.x - target.x) < width / 2 + state.miniboss.r) damageMiniBoss(2);
    burst(target.x, target.y, 10, '#d19a62', 180, 2.4, 0.35);
    A.sfxBeam();
  }

  function updatePrism(dt) {
    if (state.buffs.prism <= 0) return;
    state.prismTimer -= dt;
    if (state.prismTimer > 0) return;
    state.prismTimer = 0.34;

    const player = state.player;
    const radius = state.buffRanks.prism >= 2 ? 96 : 68;
    for (let i = state.enemyBullets.length - 1; i >= 0; i--) {
      const b = state.enemyBullets[i];
      if (U.dist2(player.x, player.y, b.x, b.y) < radius * radius) {
        burst(b.x, b.y, 2, '#e8e2d2', 80, 1.4, 0.2);
        state.enemyBullets.splice(i, 1);
      }
    }
    for (let i = state.enemies.length - 1; i >= 0; i--) {
      const e = state.enemies[i];
      if (U.dist2(player.x, player.y, e.x, e.y) < (radius + 20) * (radius + 20)) {
        damageEnemy(e, 1);
      }
    }
    if (NK.bosses && NK.bosses.isHittable()) {
      const b = state.boss;
      if (U.dist2(player.x, player.y, b.x, b.y) < (radius + b.r) * (radius + b.r)) NK.bosses.damage(1);
    }
    if (state.miniboss && U.dist2(player.x, player.y, state.miniboss.x, state.miniboss.y) < (radius + state.miniboss.r) ** 2) damageMiniBoss(1);
  }

  function updateHomingBuffs(dt) {
    // YESCA: su misil es innato. Lanza uno cada 3,5 s y detona al impactar.
    const nova = state.ship && state.ship.key === 'nova';
    if (nova) state.buffs.homing = Math.max(state.buffs.homing, 1);
    if (state.buffs.homing <= 0) {
      state.missileTimer = 0;
      return;
    }
    state.missileTimer -= dt;
    if (state.missileTimer <= 0) {
      // YESCA: en FOCO la prediccion se acelera.
      state.missileTimer = nova ? (state.focus ? 1.6 : 3.5) : 0.72;
      launchMissiles(nova ? 1 : 2, nova ? 26 : undefined, nova ? { blast: true } : null);
    }
  }

  /* ---------------- FUSIONES TEMPORALES ---------------- */
  /* Cinco pares nuevos (distintos de POWER_SYNERGIES). Cada fusion dura
     6 s, se imprime una vez por incursion y convive con las sinergias. */
  function fusionActive(key) {
    return !!(state.fusions && (state.fusions[key] || 0) > 0);
  }

  function tickTemporalFusions(dt) {
    if (!state.fusions) return;
    for (const key of Object.keys(state.fusions)) {
      state.fusions[key] = Math.max(0, state.fusions[key] - dt);
      if (state.fusions[key] > 0) continue;
      delete state.fusions[key];
      if (Array.isArray(state.activeFusions)) {
        const idx = state.activeFusions.indexOf(key);
        if (idx >= 0) state.activeFusions.splice(idx, 1);
      }
    }
  }

  function activateTemporalFusions() {
    const list = NK.TEMPORAL_FUSIONS || [];
    if (!list.length || !state.player) return;
    if (!state.fusions) state.fusions = {};
    if (!Array.isArray(state.fusionUsed)) state.fusionUsed = [];
    if (!Array.isArray(state.activeFusions)) state.activeFusions = [];
    for (const fusion of list) {
      if (state.fusionUsed.indexOf(fusion.key) >= 0) continue;
      if (state.fusions[fusion.key] > 0) continue;
      if (!fusion.pair.every((key) => (state.buffs[key] || 0) > 0)) continue;
      state.fusionUsed.push(fusion.key);
      state.fusions[fusion.key] = 6;
      state.activeFusions.push(fusion.key);
      spawnSpriteEffect('fx-fusion-aura', 0, state.player.x, state.player.y, 150, .9, 0, 'back');
      burst(state.player.x, state.player.y, 22, fusion.color || '#78d8c2', 240, 2.4, .6);
      state.shockwaves.push({ x: state.player.x, y: state.player.y, r: 14, max: 92, life: .36, maxLife: .36, color: fusion.color || '#78d8c2' });
      if (NK.ui) {
        NK.ui.showBanner('FUSION TEMPORAL - ' + fusion.name);
        NK.ui.showToast('FUSION 6 s - ' + fusion.name, 'memory');
      }
    }
  }

  function updateBuffs(dt) {
    const buffs = state.buffs;
    tickTemporalFusions(dt);
    for (const key of Object.keys(buffs)) {
      if (buffs[key] > 0) {
        buffs[key] = Math.max(0, buffs[key] - dt);
        if (buffs[key] === 0 && Object.prototype.hasOwnProperty.call(state.buffRanks, key)) state.buffRanks[key] = 0;
      }
    }
    state.slowFactor = buffs.slow > 0 ? 0.55 : 1;
    state.mucusCooldown = Math.max(0, state.mucusCooldown - dt);
    if (state.decoy) {
      if (buffs.decoy <= 0) { state.decoy = null; state.decoyTwin = null; state.decoyAimStep = 0; }
      else {
        state.decoy.life = buffs.decoy;
        if (state.decoyTwin) state.decoyTwin.life = buffs.decoy;
      }
    }

    if (buffs.thread > 0) {
      state.threadTimer -= dt;
      if (state.threadTimer <= 0) {
        state.threadTimer = state.buffRanks.thread >= 2 ? .62 : .9;
        const count = state.buffRanks.thread >= 2 ? 3 : 2;
        const targets = state.enemies.toSorted((a, b) => U.dist2(state.player.x, state.player.y, a.x, a.y) - U.dist2(state.player.x, state.player.y, b.x, b.y)).slice(0, count);
        if (NK.bosses && NK.bosses.isHittable() && targets.length < count) targets.push(state.boss);
        if (state.miniboss && targets.length < count) targets.push(state.miniboss);
        let x = state.player.x, y = state.player.y;
        for (const target of targets) {
          if (!target) continue;
          addArc(x, y, target.x, target.y, '#c8bda9');
          if (target === state.boss) NK.bosses.damage(10);
          else if (target === state.miniboss) damageMiniBoss(10);
          else damageEnemy(target, 10);
          x = target.x; y = target.y;
        }
      }
    } else state.threadTimer = 0;

    if (buffs.sentry > 0) {
      state.sentryTimer -= dt;
      if (state.sentryTimer <= 0) {
        state.sentryTimer = state.buffRanks.sentry >= 2 ? .62 : .95;
        const target = nearestTarget(state.player.x, state.player.y);
        if (target) {
          if (target.kind === 'enemy') state.markedTargetUid = target.ref.uid;
          state.bullets.push({ x: state.player.x, y: state.player.y - 7, vx: 0, vy: -390, r: 3.4, damage: 10, color: '#d1b878', homing: true, homingLife: 1.8 });
        }
      }
    } else state.sentryTimer = 0;

    updateDrone(dt);
    updateHomingBuffs(dt);
    updatePrism(dt);

    if (buffs.mycelium > 0) {
      state.myceliumTimer -= dt;
      if (state.myceliumTimer <= 0) {
          const evolved = state.buffRanks.mycelium >= 2;
          state.myceliumTimer = evolved ? 1.05 : 0.88;
        const player = state.player;
          const spread = evolved ? 3 : 2;
          for (let i = -spread; i <= spread; i++) {
            const angle = -Math.PI / 2 + i * (evolved ? 0.14 : 0.16);
          state.bullets.push({
            x: player.x, y: player.y - 8,
            vx: Math.cos(angle) * 120, vy: Math.sin(angle) * 570,
            r: 2.8, damage: 10, color: '#78d8c2',
          });
        }
      }
    } else {
      state.myceliumTimer = 0;
    }

    if (buffs.laser > 0) {
      state.laserTimer -= dt;
      if (state.laserTimer <= 0) {
        state.laserTimer = 0.8;
        laserStrike();
      }
    } else {
      state.laserTimer = 0;
    }
    activateTemporalFusions();
  }

  /* ---------------- dano / muerte del jugador ---------------- */
  /* Cada dano lleva su origen etiquetado. KRAKEN RELEE necesita saber que
     patron mato al piloto para poder repetirlo en la siguiente incursion. */
  function localPilot() {
    return NK.players && NK.players.local ? NK.players.local() : state.player;
  }

  function livePilots() {
    return NK.players && NK.players.alive ? NK.players.alive() : (localPilot() ? [localPilot()] : []);
  }

  function syncLocalPilot(player) {
    if (player !== localPilot()) return;
    state.lives = Math.max(0, Number(player.lives) || 0);
    state.invuln = Math.max(0, Number(player.invuln) || 0);
  }

  function pilotInvuln(player) {
    // El temporizador del piloto es la fuente de verdad. state.invuln es solo
    // un espejo para el HUD; copiarlo aqui podia resucitar un valor viejo.
    return Math.max(0, Number(player && player.invuln) || 0);
  }

  function hitRadiusFor(player) {
    if (!player) return 0;
    const focused = player === localPilot() ? state.focus : !!(player.input && player.input.focus);
    const shrink = state.ship && state.ship.focusShrink ? state.ship.focusShrink : 0.75;
    return player.r * (focused ? shrink : 1);
  }

  // UNICA FUENTE DEL NUCLEO DE IMPACTO. Es el radio que colisiona con las balas
  // y el que se dibuja como punto blanco: no puede haber dos verdades.
  function liveCoopPartner() {
    if (!(state.multiplayerActive || state.multiplayerSession)) return null;
    if (!NK.players || typeof NK.players.list !== 'function') return null;
    const local = localPilot() || state.player;
    const list = NK.players.list();
    for (let i = 0; i < list.length; i++) {
      const other = list[i];
      if (other && other !== local && other.alive !== false && (other.lives == null || other.lives > 0)) {
        return other;
      }
    }
    return null;
  }

  function hasLiveCoopPartner() {
    return !!liveCoopPartner();
  }

  function notifyEcoReadyEdge() {
    if (!(state.multiplayerActive || state.multiplayerSession)) return;
    if (NK.multiplayer && typeof NK.multiplayer.sendEcoReady === 'function') {
      NK.multiplayer.sendEcoReady((Number(state.ecoCharge) || 0) >= 100);
    }
  }

  function promoteToSyncedPurge() {
    const ms = state.modStats || null;
    const fullDur = Math.max(1.2, 3.8 + (ms ? ms.purgeDurationBonus : 0));
    const fullRad = Math.round(118 * (ms ? ms.purgeRadiusMult : 1));
    state.coopPurgeLinked = true;
    state.coopPurgeSyncWindow = 0;
    state.coopPartnerPurgeWindow = 0;
    state.ecoPurgeScale = 1.0;
    state.ecoPurgeMax = fullDur;
    state.ecoPurgeTimer = fullDur;
    state.ecoPurgeRadius = fullRad;
    const player = localPilot() || state.player;
    if (player) {
      state.shockwaves.push({ x: player.x, y: player.y, r: 22, max: Math.max(140, fullRad), life: 0.36, maxLife: 0.36, color: '#78d8c2' });
    }
    if (A && typeof A.sfxPurge === 'function') A.sfxPurge();
    if (NK.ui && NK.ui.showToast) NK.ui.showToast('PURGA SINCRONIZADA', 'memory');
    if (NK.ui && NK.ui.updateHUD) NK.ui.updateHUD();
  }

  function onPartnerEcoPurgeTrigger() {
    const ms = state.modStats || null;
    state.coopPartnerEcoReady = false;
    if (state.ecoPurgeTimer > 0 && state.coopPurgeSyncWindow > 0 && hasLiveCoopPartner()) {
      promoteToSyncedPurge();
      return 'purge-sync';
    }
    state.coopPartnerPurgeWindow = 1.2 + (ms ? ms.coopSyncWindowBonus : 0);
    if (NK.ui && NK.ui.updateHUD) NK.ui.updateHUD();
    return 'window';
  }

  function addEcoCharge(baseAmount, isGraze) {
    if (state.ecoPurgeTimer > 0) return 0;
    const amt = Number(baseAmount) || 0;
    if (amt <= 0) return 0;
    const ms = state.modStats || null;
    const lp = localPilot();
    const critMult = ((lp && lp.lives === 1) || (state.player && state.player.lives === 1)) ? 1.25 : 1;
    const modMult = (ms ? ms.ecoChargeMult : 1) * (isGraze && ms ? ms.grazeEcoChargeMult : 1);
    const before = Number(state.ecoCharge) || 0;
    state.ecoCharge = Math.min(100, before + amt * critMult * modMult);
    notifyEcoReadyEdge();
    return state.ecoCharge - before;
  }

  function bumpCombo(delta) {
    const ms = state.modStats || null;
    state.combo = (Number(state.combo) || 0) + (delta || 1);
    state.comboTimer = 2.9 * (ms ? ms.comboDurationMult : 1);
  }

  function triggerEcoPulse(purgeScale) {
    const player = localPilot() || state.player;
    if (state.mode !== 'playing' || !player || player.alive === false) return null;
    const ms = state.modStats || null;
    const charge = Number(state.ecoCharge) || 0;
    const shieldCost = ms ? ms.shieldCost : 50;
    if (charge >= 100) {
      const coopPaired = hasLiveCoopPartner();
      const baseDur = Math.max(1.2, 3.8 + (ms ? ms.purgeDurationBonus : 0));
      const fullRad = Math.round(118 * (ms ? ms.purgeRadiusMult : 1));
      const halfRad = Math.round(88 * (ms ? ms.purgeRadiusMult : 1));
      const syncWin = 1.2 + (ms ? ms.coopSyncWindowBonus : 0);
      state.ecoCharge = 0;
      notifyEcoReadyEdge();
      if (coopPaired) {
        if (NK.multiplayer && typeof NK.multiplayer.sendEcoPurgeTrigger === 'function') {
          NK.multiplayer.sendEcoPurgeTrigger();
        }
        if (state.coopPartnerPurgeWindow > 0) {
          promoteToSyncedPurge();
          return 'purge-sync';
        }
        // Media Purga inmediata (sin lag percibido) + ventana de sincronia de 1.2 s.
        state.ecoPurgeScale = 0.5;
        state.ecoPurgeMax = baseDur * 0.5;
        state.ecoPurgeTimer = state.ecoPurgeMax;
        state.ecoPurgeRadius = halfRad;
        state.ecoPurgeCleared = 0;
        state.coopPurgeSyncWindow = syncWin;
        state.coopPurgeLinked = false;
        state.shockwaves.push({ x: player.x, y: player.y, r: 18, max: halfRad, life: 0.28, maxLife: 0.28, color: '#78d8c2' });
        if (A && typeof A.sfxPurge === 'function') A.sfxPurge();
        if (NK.ui && NK.ui.showToast) NK.ui.showToast('MEDIA PURGA · ESPERANDO ENLACE', 'memory');
        if (NK.ui && NK.ui.updateHUD) NK.ui.updateHUD();
        return 'purge-half';
      }
      const scale = Number.isFinite(Number(purgeScale)) && Number(purgeScale) > 0 ? Number(purgeScale) : 1.0;
      state.ecoPurgeScale = scale;
      state.ecoPurgeMax = baseDur * scale;
      state.ecoPurgeTimer = state.ecoPurgeMax;
      state.ecoPurgeRadius = fullRad;
      state.ecoPurgeCleared = 0;
      state.coopPurgeSyncWindow = 0;
      state.coopPurgeLinked = false;
      state.shockwaves.push({ x: player.x, y: player.y, r: 20, max: state.ecoPurgeRadius, life: 0.32, maxLife: 0.32, color: '#78d8c2' });
      if (A && typeof A.sfxPurge === 'function') A.sfxPurge();
      if (NK.ui && NK.ui.showToast) NK.ui.showToast('PROTOCOLO DE PURGA ACTIVO', 'memory');
      if (NK.ui && NK.ui.updateHUD) NK.ui.updateHUD();
      return 'purge';
    }
    if (charge >= shieldCost) {
      state.encounterShieldUsed = true;
      state.ecoCharge = Math.max(0, charge - shieldCost);
      notifyEcoReadyEdge();
      const maxS = Math.max(0, Number(state.maxShield) || 0);
      if (maxS > 0 && (Number(player.shield) || 0) < maxS) {
        player.shield = Math.min(maxS, (Number(player.shield) || 0) + 1);
        if (state.player && state.player !== player) state.player.shield = player.shield;
      }
      if (ms && ms.synergyRebote) state.dodgeCooldown = 0;
      // Limpia proyectiles cercanos incluso con escudo al maximo (nunca clic muerto en panico).
      const clearR = Math.round(150 * (ms ? ms.shieldClearRadiusMult : 1));
      for (let i = state.enemyBullets.length - 1; i >= 0; i--) {
        const b = state.enemyBullets[i];
        if (U.dist2(player.x, player.y, b.x, b.y) <= (clearR + (b.r || 0)) ** 2) {
          removeEnemyBulletAt(i);
        }
      }
      state.shockwaves.push({ x: player.x, y: player.y, r: 18, max: clearR, life: 0.30, maxLife: 0.30, color: '#78d8c2' });
      burst(player.x, player.y, 10, '#78d8c2', 160, 1.8, 0.28);
      if (A && typeof A.sfxGrazeShield === 'function') A.sfxGrazeShield();
      if (NK.ui && NK.ui.showToast) NK.ui.showToast('ESCUDO DE CONTENCIÓN', 'loot');
      if (NK.ui && NK.ui.updateHUD) NK.ui.updateHUD();
      return 'shield';
    }
    return null;
  }

  function triggerPerfectDodge(player) {
    if (!player || player.perfectDodgeUsed) return false;
    const ms = state.modStats || null;
    player.perfectDodgeUsed = true;
    player.perfectDodgeWindow = 0;
    state.perfectDodges = (state.perfectDodges || 0) + 1;
    const refund = Math.min(0.85, 0.40 + (ms ? ms.perfectDodgeRefundBonus : 0));
    state.dodgeCooldown = Math.max(0, (state.dodgeCooldown || 0) * (1 - refund));
    state.hitstop = Math.max(state.hitstop || 0, 0.018);
    if (ms && ms.synergyEstela) {
      state.synergyEstelaTimer = 1.5;
      state.synergyEstelaCharges = 3;
    }
    addEcoCharge(15, false);
    bumpCombo(3);
    if (NK.shipFx && typeof NK.shipFx.triggerPerfectDodge === 'function') {
      NK.shipFx.triggerPerfectDodge(player.x, player.y);
    }
    if (A && typeof A.sfxPerfectDodge === 'function') A.sfxPerfectDodge();
    return true;
  }

  // Graze sigue usando player.r (radio exterior) para conservar el roce.
  function playerCoreHitRadius(player) {
    if (!player) return 0;
    return Math.max(2, hitRadiusFor(player) - 2);
  }

  function damagePilot(player, source, detail) {
    if (state.mode !== 'playing' || !player || player.alive === false || pilotInvuln(player) > 0) return false;
    if (state.runMode === 'recitados' && state.recital) state.recital.clean = false;
    state.safeTime = 0;
    state.runHits = (state.runHits || 0) + 1;
    const logHit = () => {
      try { if (NK.sessionLog) NK.sessionLog.push('HIT'); } catch (e) { /* el registro nunca rompe el dano */ }
    };
    let fractureTriggered = false;
    let fractureAlreadyTriggered = false;
    const fracturePulse = () => {
      if (!fractureTriggered) return;
      const radius = 118;
      for (let i = state.enemyBullets.length - 1; i >= 0; i--) {
        const bullet = state.enemyBullets[i];
        if (U.dist2(player.x, player.y, bullet.x, bullet.y) <= (radius + (bullet.r || 0)) ** 2) state.enemyBullets.splice(i, 1);
      }
      state.shockwaves.push({ x: player.x, y: player.y, r: 18, max: radius, life: .30, maxLife: .30, color: '#c66c68' });
      state.imprintFireBoost = 3;
      burst(player.x, player.y, 14, '#c66c68', 175, 2.1, .34);
      fractureTriggered = false;
      fractureAlreadyTriggered = true;
    };
    if (!state.sealBroken) {
      state.sealBroken = true;
      if (NK.ui && NK.ui.showBanner) NK.ui.showBanner('EL SELLO SE ROMPE');
      if (NK.ui && NK.ui.updateHUD) NK.ui.updateHUD();
      spawnSpriteEffect('effect-seal-break', 0, player.x, player.y, 88, 0.52, 0, 'front');
      fractureTriggered = player === localPilot() && state.pilotImprint === 'fractura';
      fracturePulse();
    }
    if (state.boss && state.boss.def) {
      const bossId = Number(state.boss.def.id) || 0;
      if (bossId > 0) {
        if (!state.runBossHits || typeof state.runBossHits !== 'object') state.runBossHits = {};
        state.runBossHits[bossId] = (Number(state.runBossHits[bossId]) || 0) + 1;
      }
    }
    const ship = player === localPilot() ? state.ship : (NK.SHIPS[player.shipKey] || NK.SHIPS.vega);
    if (ship && ship.key === 'titan' && player.titanWave <= 0) {
      player.titanWave = 5;
      const waveRadius = 155 * ((player === localPilot() && state.focus) || (player.input && player.input.focus) ? 2 : 1);
      for (let i = state.enemyBullets.length - 1; i >= 0; i--) {
        const b = state.enemyBullets[i];
        if (U.dist2(b.x, b.y, player.x, player.y) < waveRadius * waveRadius) state.enemyBullets.splice(i, 1);
      }
      state.shockwaves.push({ x: player.x, y: player.y, r: 20, max: waveRadius, life: .34, maxLife: .34, color: '#d19a62' });
      burst(player.x, player.y, 18, '#d19a62', 230, 2.6, .5);
      A.sfxShield();
    }
    if (NK.director && NK.director.breakScoreChain) NK.director.breakScoreChain();
    state.lastDamageSource = source || 'contacto';
    state.lastDamageDetail = detail || null;
    try { if (typeof navigator !== 'undefined' && navigator.vibrate) navigator.vibrate(100); } catch (e) { /* ignore */ }
    if (state.runMode === 'descarga') state.chainHits = (state.chainHits || 0) + 1;

    if (player === localPilot() && state.buffs.mucus > 0 && state.mucusCooldown <= 0) {
      state.mucusCooldown = state.buffRanks.mucus >= 2 ? .58 : 1.05;
      player.invuln = Math.max(player.invuln || 0, .18);
      syncLocalPilot(player);
      burst(player.x, player.y, 12, '#83b9a5', 180, 2, .34);
      A.sfxShield();
      logHit();
      return true;
    }

    if (player.shield > 0) {
      player.shield -= 1;
      if (!fractureAlreadyTriggered && player === localPilot() && state.pilotImprint === 'fractura') fractureTriggered = true;
      state.contractShieldUsed = true;
      player.invuln = 1.2;
      state.flash = 0.65;
      state.shake = 13;
      burst(player.x, player.y, 24, '#78d8c2', 300, 3, 0.6);
      burst(player.x, player.y, 8, '#ffffff', 160, 2, 0.35);
      spawnSpriteEffect('effects-energy', 0, player.x, player.y, 96, 0.32, 0, 'back');
      A.sfxShield();
      fracturePulse();
      syncLocalPilot(player);
      if (NK.ui && NK.ui.updateHUD) NK.ui.updateHUD();
      logHit();
      return true;
    }

    player.lives = Math.max(0, (Number(player.lives) || 0) - 1);
    player.invuln = 2.2;
    state.flash = 1;
    state.shake = 20;
    syncLocalPilot(player);
    burst(player.x, player.y, 30, '#c66c68', 350, 3.2, 0.8);
    burst(player.x, player.y, 10, '#ffffff', 190, 2, 0.5);
    // Impacto de casco: metal grave, distinto del escudo y de la ruptura.
    A.sfxHit();
    if (player.lives <= 0) A.sfxShieldBreak();
    if (NK.ui && NK.ui.updateHUD) NK.ui.updateHUD();
    logHit();

    if (player.lives <= 0) {
      player.alive = false;
      if (NK.director && NK.state) NK.state.incursionDeaths = Math.min(5, (Number(NK.state.incursionDeaths) || 0) + 1);
      state.deathPattern = String(state.lastDamageSource || 'contacto');
      state.deathDetail = state.lastDamageDetail || null;
      if (NK.director && NK.director.tryReopenAfterDeath && NK.director.tryReopenAfterDeath(state.lastDamageSource, state.lastDamageDetail)) return true;
      burst(player.x, player.y, 50, ship && ship.color ? ship.color : state.ship.color, 430, 3.6, 1);
      spawnSpriteEffect('effects-explosions', 1, player.x, player.y, 180, 0.62, 0, 'front');
      const alive = livePilots();
      if (state.multiplayerActive && alive.length > 0 && !(state.diff && state.diff.oneLife)) {
        player.respawnTimer = 2.5;
      } else {
        player.respawnTimer = 0;
      }
      const sharedCeroClose = !!(state.multiplayerSession && state.diff && state.diff.relee && state.coopNodeDeaths && Object.values(state.coopNodeDeaths).some((count) => Number(count) >= 1));
      if (NK.director && NK.director.playerDied && (!state.multiplayerSession || sharedCeroClose || alive.length === 0)) NK.director.playerDied();
    }
    return true;
  }

  function damagePlayer(source, detail) {
    return damagePilot(localPilot(), source, detail);
  }

  /* ---------------- enemigos ---------------- */
  function scaleEnemyHp(base) {
    const node = state.nodeIndex;
    const cycle = 1 + (state.cycle - 1) * 0.18;
    return Math.max(1, Math.round(base * state.diff.hp * (1 + node * 0.07) * cycle));
  }

  function spawnEnemy(type, options) {
    const cfg = NK.ENEMY_TYPES[type];
    if (!cfg) return null;
    const opts = options || {};
    const margin = 54;
    // Los enemigos deben nacer DENTRO del encuadre: con el margen anterior
    // podian aparecer a 60px fuera (x>state.W) y quedar fuera de alcance.
    const viewLeft = (state.camX || 0) + 24;
    const viewRight = (state.camX || 0) + (state.viewW || state.W) - 24;
    const x = opts.x !== undefined
      ? U.clamp(opts.x, viewLeft, Math.max(viewLeft + 1, viewRight))
      : U.rand(viewLeft, Math.max(viewLeft + 1, viewRight));
    const elite = !!opts.elite;
    const baseHp = scaleEnemyHp(cfg.hp);
    const hp = elite ? Math.ceil(baseHp * 1.6) : baseHp;
    const speedScale = state.diff.speed * 1.18 * (1 + (state.cycle - 1) * 0.05);

    const e = {
      uid: state.uid++,
      type,
      elite,
      x,
      y: opts.y !== undefined ? opts.y : -40,
      r: cfg.radius,
      hp,
      maxHp: hp,
      score: cfg.score * (elite ? 1.6 : 1),
      threat: cfg.threat + (elite ? 1 : 0),
      vy: U.rand(cfg.vy[0], cfg.vy[1]) * speedScale,
      phase: U.rand(0, Math.PI * 2),
      t: 0,
      rot: Math.PI,
      flash: 0,
      waveId: state.waveBeatCount || 0,
    };

    if (type === 'shooter') {
      e.targetY = U.rand(90, Math.max(150, Math.min(310, state.H * 0.36)));
      e.fire = U.rand(0.55, 1.15);
      e.windup = 0;
      e.hover = 0;
      e.rot = 0;
    } else if (type === 'weaver') {
      const amp = U.rand(50, 90) + state.nodeIndex * 3;
      e.amp = amp;
      e.baseX = opts.x !== undefined
        ? U.clamp(opts.x, amp + 34, Math.max(amp + 35, state.W - amp - 34))
        : U.rand(amp + 34, Math.max(amp + 35, state.W - amp - 34));
      e.x = e.baseX;
      e.freq = U.rand(1.7, 2.6);
      e.y = -30;
      e.fire = U.rand(1.5, 2.3);
      e.windup = 0;
    } else if (type === 'kamikaze') {
      e.vy = U.rand(85, 115) * speedScale;
      e.diveSpeed = (330 + state.nodeIndex * 12) * state.diff.speed;
      e.lockY = U.rand(100, Math.max(140, Math.min(250, state.H * 0.4)));
      e.locked = false;
      e.vx = 0;
    } else if (type === 'tank') {
      e.fire = U.rand(0.85, 1.45);
      e.y = -52;
      e.r = 22;
    } else if (type === 'cyst') {
      e.targetY = U.rand(100, Math.max(150, Math.min(280, state.H * 0.34)));
      e.bloom = U.rand(1.4, 2.0);
      e.charge = 0;
      e.linger = 0;
    } else if (type === 'needle') {
      e.targetY = U.rand(90, Math.max(145, Math.min(260, state.H * 0.3)));
      e.windup = 0;
      e.lockX = x;
      e.diveStarted = false;
      e.aiming = false;
      e.dashing = false;
    } else if (type === 'mantle' || type === 'valve' || type === 'lens' || type === 'ootheca' || type === 'recycler') {
      e.targetY = U.rand(95, Math.max(150, Math.min(300, state.H * 0.36)));
      e.fire = U.rand(0.8, 1.5);
      e.windup = 0;
      e.charge = 0;
      e.linger = 0;
      e.rot = 0;
    } else if (type === 'mimic') {
      e.targetY = U.rand(100, Math.max(150, Math.min(290, state.H * 0.34)));
      e.fire = U.rand(0.7, 1.2);
      e.windup = 0;
      e.linger = 0;
      e.baseX = x;
      e.amp = U.rand(42, 78);
      e.rot = 0;
    } else if (type === 'parasite') {
      // No dispara: busca el casco, roba un injierto y huye con el.
      e.targetY = U.rand(110, Math.max(160, Math.min(320, state.H * 0.38)));
      e.stolen = null;
      e.stealFlash = 0;
      e.vy *= 1.25;
      e.rot = 0;
    } else {
      e.wob = U.rand(22, 46);
      e.fire = U.rand(1.7, 2.7);
      e.windup = 0;
    }

    // Los organos flotantes entran con decision: tardar cinco segundos en
    // colocarse convertia cada oleada en una espera.
    if (type === 'shooter' || type === 'cyst' || type === 'mantle' || type === 'valve' || type === 'lens' || type === 'ootheca' || type === 'recycler' || type === 'mimic') {
      e.vy *= 1.4;
    }

    state.enemies.push(e);
    return e;
  }

  function spawnRandomEnemy() {
    const node = state.nodeIndex;
    const maxEnemies = 14 + Math.min(6, node);
    if (state.enemies.length >= maxEnemies) return;
    const weights = [
      ['grunt', Math.max(25, 66 - node * 3)],
      ['shooter', 10 + node * 2],
    ];
    if (node >= 1) weights.push(['weaver', (node === 5 ? 2 : 1) * (6 + node * 2)]);
    if (node >= 2) weights.push(['kamikaze', 5 + node * 2]);
    if (node >= 3) weights.push(['tank', (node === 6 ? 3 : 1) * (3 + node)]);
    if (node >= 4) weights.push(['cyst', 4 + Math.floor((node - 4) * 0.8)]);
    if (node >= 6) weights.push(['needle', 4 + Math.floor((node - 6) * 0.9)]);
    if (node >= 3) weights.push(['mantle', 4 + Math.floor((node - 3) * 0.4)], ['ootheca', 3 + Math.floor((node - 3) * 0.35)]);
    if (node >= 4) weights.push(['mimic', (node === 8 ? 2 : 1) * (4 + Math.floor((node - 4) * 0.35))]);
    if (node >= 5) weights.push(['valve', 4 + Math.floor((node - 5) * 0.4)]);
    if (node >= 7) weights.push(['lens', (node === 7 ? 3 : 1) * (4 + Math.floor((node - 7) * 0.45))]);
    if (node >= 9) weights.push(['recycler', 4]);
    // ECO-PARASITO: solo en Nodos avanzados (7 en adelante) o en el prologo.
    if (node >= 7 || state.seedEncounter) weights.push(['parasite', state.seedEncounter ? 9 : 4 + (node - 7)]);
    const type = U.pick(weights);
    const eliteChance = node >= 3 ? 0.06 + node * 0.015 : 0;
    spawnEnemy(type, { elite: NK.rng.random() < eliteChance });
  }

  function spawnMiniBoss(def) {
    if (!def || state.miniboss) return false;
    const scale = state.diff.hp * (1 + state.nodeIndex * .035) * (1 + (state.cycle - 1) * .12);
    state.miniboss = {
      def, x: state.W / 2, y: -def.radius * 2, targetY: state.H * .2,
      r: def.radius, hp: Math.max(20, Math.round(def.hp * scale)), maxHp: Math.max(20, Math.round(def.hp * scale)),
      t: 0, flash: 0, entering: true, attackTimer: .75, tellTimer: 0,
      tellX: state.player.x, tellY: state.player.y, tellDuration: 0, tellPattern: def.pattern,
      activePattern: null, activeVariant: null, currentStep: null, sequenceIndex: 0,
      attackFlashTimer: 0, hatchGapAngle: Math.atan2(state.player.y - state.H * .2, state.player.x - state.W / 2),
      rotation: 0,
      duetStep: 0, duetPending: 0, duetGap: 5, duetPhase: 0,
      vestigialWindow: -1,
      auxTimer: 1.2, enraged: false,
    };
    if (DM) {
      const abyss = !!(state.diff && state.diff.key === 'maximo');
      state.miniboss.danmaku = {
        telegraphs: DM.createTelegraphPool(6),
        origin: { x: state.miniboss.x, y: state.miniboss.y },
        abyss: abyss,
        ab: abyss ? 1.18 : 1,
        ringRot: 0, ringAngle: 0, spiralAngle: 0, fanFlip: 1,
      };
    }
    state.bossActive = true;
    state.enemyBullets.length = 0;
    if (NK.ui) {
      NK.ui.hideThreat(true);
      NK.ui.showMiniBossBar(state.miniboss);
      NK.ui.showBossIntro({ id: def.targetBoss, name: def.name, intro: def.title + ' - ' + def.tell });
    }
    A.sfxBossAlert();
    return true;
  }

  const GUARDIAN_PROJECTILES = {
    alveolo: 'espora_alveolo',
    reverso: 'anillo_reverso',
    bastion: 'barrera_bastion',
    presagio: 'aguja_presagio',
    crisol: 'pulso_crisol',
    antifona: 'malla_antifona',
    sincro: 'pulso_crisol',
    vestigial: 'orbe_oraculo',
  };

  /* Guardianes: un mapa corto por guardian elige primitivas de danmaku-core
     (menos densidad que un jefe, hueco seguro menta y nucleo claro).
     ABISMO reutiliza un unico multiplicador ab (giro/cadencia/hueco). */
  const GUARDIAN_DM = {
    alveolo: { tele: 'ring', prims: [
      { k: 'ring', n: 11, s: .84, gap: .46, gapMode: 'hatch', turn: .9, layers: 1 },
      { k: 'fan', n: 5, arc: .58, s: 1.02, step: 10 },
    ], vars: { wide: { gap: 1.18 }, tight: { gap: .8 }, shift: { turn: 1.5 } } },
    reverso: { tele: 'ring', spin: .68, prims: [
      { k: 'spiral', arms: 2, waves: 2, s: .92, accel: -14, advance: .46 },
      { k: 'ring', n: 10, s: .76, gap: .52, gapMode: 'dual', layers: 1 },
    ], vars: { clockwise: { spin: .68 }, reverse: { spin: -.68 }, 'reverse-fast': { spin: -.95 } } },
    sincro: { tele: 'line', prims: [
      { k: 'fan', n: 5, arc: .42, s: 1.02, step: 12, tilt: .16, lobe: 1, pulse: 0 },
      { k: 'burst', n: 4, spread: .09, max: .24, s: 1.14, tilt: .04, pulse: 1 },
    ] },
    bastion: { tele: 'line', safeTele: 1, prims: [
      { k: 'curtain', gapPx: 58, step: 48, s: .92, wave: 9, freq: 2.8, echo: 1 },
      { k: 'burst', n: 2, spread: .06, max: .12, s: 1.02 },
    ], vars: { left: { echo: 1 }, right: { echo: -1 }, center: { echo: .5 } } },
    presagio: { tele: 'line', prims: [
      { k: 'burst', n: 3, spread: .09, max: .24, s: 1.14, aim: 'tell', capsule: 1 },
      { k: 'ring', n: 11, s: .74, gap: .38, gapMode: 'aim', gapOff: .5, layers: 1 },
    ] },
    vestigial: { tele: 'pulse', prims: [
      { k: 'spiral', arms: 2, waves: 2, s: .92, accel: -10, advance: .5, mode: 'spiral' },
      { k: 'burst', n: 4, spread: .09, max: .26, s: 1.08, dual: 1, mode: 'lens' },
    ] },
    crisol: { tele: 'pulse', prims: [
      { k: 'ring', n: 12, s: .78, gap: .42, gapMode: 'aim', gapOff: .5, layers: 2 },
    ], vars: { wide: { gap: 1.18 }, tight: { gap: .8 } } },
    antifona: { tele: 'ring', spin: -1.05, prims: [
      { k: 'ring', n: 12, s: .8, gap: .5, gapMode: 'spin', layers: 1 },
      { k: 'burst', n: 3, spread: .09, max: .24, s: 1.12, lead: .45 },
    ], vars: { close: { gap: .78 }, open: { gap: 1.24 } } },
  };

  function miniTarget() {
    return NK.players && NK.players.target ? NK.players.target()
      : (Array.isArray(state.player) ? state.player[0] : state.player);
  }

  function miniVariant(mini, cfg) {
    return (cfg.vars && mini.activeVariant && cfg.vars[mini.activeVariant]) || {};
  }

  function emitMiniCoreShots(mini, shots, color, core) {
    for (let i = 0; i < shots.length; i++) {
      const s = shots[i];
      const b = {
        x: s.x, y: s.y,
        vx: Math.cos(s.angle) * s.speed,
        vy: Math.sin(s.angle) * s.speed,
        r: s.r == null ? 4.5 : Math.min(5, s.r),
        tone: s.tone || 1,
        color: color, core: core,
        // VESTIGIAL alterna memoria: orbe en la ventana de lente, anillo en la espiral.
        family: mini.def.key === 'vestigial'
          ? (mini.activeVariant === 'lens' ? 'orbe_oraculo' : 'anillo_reverso')
          : (GUARDIAN_PROJECTILES[mini.def.key] || null),
      };
      if (s.accel) b.accel = s.accel;
      if (s.waveAmp) {
        b.waveAmp = s.waveAmp; b.waveFreq = s.waveFreq;
        b.wavePhase = s.wavePhase || 0; b.waveT = 0; b.waveDisp = 0;
      }
      state.enemyBullets.push(b);
    }
  }

  function guardianGapArgs(mini, o, aim, layer) {
    const dm = mini.danmaku;
    const cfg = GUARDIAN_DM[mini.def.key] || {};
    const v = miniVariant(mini, cfg);
    const w = Math.max(.18, (o.gap || .42) * (v.gap || 1) / dm.ab);
    const mode = o.gapMode || 'aim';
    const l = layer || 0;
    if (mode === 'dual') {
      const base = dm.ringAngle + l * .6;
      return { gaps: [{ angle: base, width: w }, { angle: base + Math.PI, width: w }] };
    }
    let angle;
    if (mode === 'hatch') angle = mini.hatchGapAngle;
    else if (mode === 'spin') angle = dm.ringAngle + l * .7;
    else angle = aim + (o.gapOff || 0) + l * Math.PI * .5;
    return { gapAngle: angle, gapWidth: w };
  }

  function emitGuardianTelegraph(mini, warn) {
    const dm = mini.danmaku;
    const cfg = GUARDIAN_DM[mini.def.key];
    if (!DM || !dm || !cfg) return;
    const tint = DM.tint(dm.abyss);
    const ox = mini.x, oy = mini.y + mini.r * .35;
    const aim = Math.atan2(mini.tellY - oy, mini.tellX - ox);
    const kind = cfg.tele || 'pulse';
    if (kind === 'ring') {
      const rp = cfg.prims.find((p) => p.k === 'ring') || {};
      const gap = guardianGapArgs(mini, rp, aim, 0);
      DM.emitTelegraph(dm.telegraphs, Object.assign({
        kind: 'ring', x: ox, y: oy, radius: mini.r + 17,
        duration: warn, color: tint.danger, core: tint.core, width: 2.4,
      }, gap));
    } else if (kind === 'line') {
      if (cfg.safeTele) {
        DM.emitTelegraph(dm.telegraphs, {
          kind: 'line', x: mini.tellX, y: mini.y + mini.r,
          targetX: mini.tellX, targetY: state.H * .92,
          duration: warn, color: tint.safe, core: tint.safe, width: 3.2,
        });
      } else {
        DM.emitTelegraph(dm.telegraphs, {
          kind: 'line', x: ox, y: oy, targetX: mini.tellX, targetY: mini.tellY,
          duration: warn, color: tint.accent, core: tint.core, width: 2.4,
        });
      }
    } else {
      DM.emitTelegraph(dm.telegraphs, {
        kind: 'pulse', x: ox, y: oy, radius: mini.r + 16,
        duration: warn, color: tint.accent, core: tint.core, width: 2.6,
      });
    }
  }

  function fireGuardianCurtain(mini, gapX, speed, o, v, tint, ab) {
    const dm = mini.danmaku;
    if (!DM || !dm) return;
    const gap = Math.max(38, (o.gapPx || 58) / ab);
    const step = Math.max(28, (o.step || 48) / ab);
    const leftW = gapX - gap / 2 - 24;
    const rightW = state.W - 24 - (gapX + gap / 2);
    const segs = [];
    if (leftW > 8) segs.push({ x: 24, w: leftW });
    if (rightW > 8) segs.push({ x: gapX + gap / 2, w: rightW });
    for (let i = 0; i < segs.length; i++) {
      const seg = segs[i];
      const n = Math.max(1, Math.round(seg.w / step) + 1);
      const shots = DM.curtain({
        count: n, width: seg.w, cx: seg.x + seg.w / 2,
        y: mini.y + mini.r * .45, angle: Math.PI / 2, speed: speed,
        waveAmp: (o.wave || 9) * (v.wave || 1), waveFreq: o.freq || 2.6,
        wavePhaseStep: .55, tone: 1, r: 4.5,
      }, dm.origin);
      emitMiniCoreShots(mini, shots, tint.danger, tint.core);
    }
  }

  function fireMiniBossPattern(mini) {
    const cfg = GUARDIAN_DM[mini.def.key];
    const dm = mini.danmaku;
    if (!DM || !cfg || !dm) return;
    const abyss = dm.abyss;
    const ab = dm.ab;
    const tint = DM.tint(abyss);
    const v = miniVariant(mini, cfg);
    const pressure = U.arenaDensity() * (mini.enraged ? 1.12 : 1);
    const pattern = mini.activePattern || mini.def.pattern;
    const baseSpeed = (pattern === 'vestigial' ? 195 + state.nodeIndex * 6 : 165 + state.nodeIndex * 6) * state.diff.bullet;
    const target = miniTarget();
    const ox = mini.x, oy = mini.y + mini.r * .35;
    dm.origin.x = ox; dm.origin.y = oy;
    const aimLive = target ? Math.atan2(target.y - oy, target.x - ox) : Math.PI / 2;
    const aimTell = Math.atan2(mini.tellY - oy, mini.tellX - ox);
    const firePulse = pattern === 'duet' ? (mini.duetPhase | 0) : null;
    for (let pi = 0; pi < cfg.prims.length; pi++) {
      const o = cfg.prims[pi];
      if (pattern === 'duet' && o.pulse != null && o.pulse !== firePulse) continue;
      if (o.mode && o.mode !== mini.activeVariant) continue;
      if (o.k === 'ring') {
        const n = Math.max(4, Math.round(o.n * pressure * (v.n || 1)));
        const layers = o.layers || 1;
        const speed = baseSpeed * (o.s || 1);
        for (let layer = 0; layer < layers; layer++) {
          const aim = o.gapMode === 'aim' ? aimTell : aimLive;
          const gap = guardianGapArgs(mini, o, aim, layer);
          const shots = DM.ring(Object.assign({
            count: n,
            speed: speed * (layers > 1 && layer ? .8 : 1),
            radius: mini.r * .55,
            rotation: dm.ringRot,
            speedStep: 6, tone: 1, r: 4.5,
          }, gap), dm.origin, aim);
          emitMiniCoreShots(mini, shots, tint.danger, tint.core);
        }
        if (o.gapMode === 'hatch') mini.hatchGapAngle += (o.turn || .85) * (v.turn || 1) * ab;
      } else if (o.k === 'fan') {
        const n = Math.max(3, Math.round(o.n * pressure * (v.n || 1)));
        const flip = dm.fanFlip || 1;
        const fx = ox + (o.lobe ? flip * mini.r * .42 : 0);
        const shots = DM.fan({
          count: n, spread: (o.arc || .5) * (v.arc || 1),
          speed: baseSpeed * (o.s || 1), speedStep: o.step || 10,
          aim: true, tilt: (o.tilt || 0) * flip + (v.tilt || 0),
          tone: 1, r: 4.5,
        }, { x: fx, y: oy }, aimTell);
        emitMiniCoreShots(mini, shots, tint.accent, tint.core);
        if (o.tilt || o.lobe) dm.fanFlip = -flip;
      } else if (o.k === 'spiral') {
        const arms = Math.max(1, Math.round((o.arms || 2) * (v.arms || 1)));
        const waves = Math.max(1, o.waves || 2);
        for (let w = 0; w < waves; w++) {
          const shots = DM.spiral({
            arms: arms, angle: dm.spiralAngle + w * .55,
            speed: baseSpeed * (o.s || 1),
            speedScale: .84 + .16 * Math.sin(mini.t * 2.2 + w * .8),
            accel: o.accel || 0, tone: 1, r: 4.5,
          }, dm.origin);
          emitMiniCoreShots(mini, shots, tint.danger, tint.core);
        }
        dm.spiralAngle += (o.advance || .5) * ab;
      } else if (o.k === 'burst') {
        const n = Math.max(2, Math.round(o.n * (mini.enraged ? 1.1 : 1) * (v.n || 1)));
        let baseAim = o.aim === 'tell' ? aimTell : aimLive;
        if (o.lead && target) {
          const lead = o.lead === true ? ((mini.currentStep && mini.currentStep.lead) || .45) : o.lead;
          const tx = target.x + (target.vx || 0) * lead;
          const ty = target.y + (target.vy || 0) * lead;
          baseAim = Math.atan2(ty - oy, tx - ox);
        }
        const sides = o.dual ? [-1, 1] : [0];
        const spread = (o.spread || .09) * (v.spread || 1);
        const speedB = baseSpeed * (o.s || 1);
        for (let si = 0; si < sides.length; si++) {
          const side = sides[si];
          const bx = ox + side * mini.r * .42;
          const shots = DM.aimedBurst({
            count: n, spread: spread, maxSpread: o.max || .24,
            speed: speedB, speedStep: 6,
            tilt: (o.tilt || 0) + side * .12,
            tone: 2, r: 4.5,
          }, { x: bx, y: oy }, baseAim + side * .06);
          emitMiniCoreShots(mini, shots, tint.accent, tint.core);
        }
        if (o.capsule && target) {
          const splitBase = Math.atan2(target.y - oy, target.x - ox);
          state.enemyBullets.push({
            x: ox, y: oy,
            vx: Math.cos(splitBase) * baseSpeed * .55,
            vy: Math.sin(splitBase) * baseSpeed * .55,
            r: 7, tone: 2, color: tint.accent, core: tint.core, capsule: true,
            splitAt: 1.0, splitTotal: 1.0, splitCount: abyss ? 6 : 5, splitArc: 1.4,
            splitSpeed: baseSpeed * .8, splitMode: 'fan', splitBase, tag: 'capsula',
            family: 'capsula_fragmento',
          });
        }
      } else if (o.k === 'curtain') {
        const gapX = Math.max(28, Math.min(state.W - 28, mini.tellX));
        const speed = baseSpeed * (o.s || 1);
        fireGuardianCurtain(mini, gapX, speed, o, v, tint, ab);
        if (o.echo) {
          const dir = v.echo != null ? v.echo : .5;
          const echoGap = Math.max(54, Math.min(state.W - 54, gapX + dir * state.W * .18));
          const echoTimer = .42 / ab;
          mini.gateEcho = { timer: echoTimer, gapX: echoGap, speed: speed, o: o, v: v, tint: tint };
          DM.emitTelegraph(dm.telegraphs, {
            kind: 'line', x: echoGap, y: mini.y + mini.r,
            targetX: echoGap, targetY: state.H * .92,
            duration: echoTimer, color: tint.safe, core: tint.safe, width: 3.2,
          });
        }
      }
    }
    if (pattern === 'duet') {
      if ((mini.duetPhase | 0) === 0) {
        mini.duetPhase = 1;
        mini.duetPending = .46 / ab;
      } else {
        mini.duetPhase = 0;
      }
    }
    burst(mini.x, mini.y + mini.r * .6, 5, mini.def.color, 110, 2, .32);
    A.sfxEnemyShoot();
    DM.microJuice(state, 1.0, { hitstop: 0.008 });
  }

  function updateMiniBoss(dt) {
    const mini = state.miniboss;
    if (!mini) return;
    mini.t += dt;
    mini.flash = Math.max(0, mini.flash - dt);
    mini.attackFlashTimer = Math.max(0, mini.attackFlashTimer - dt);
    if (DM && mini.danmaku) {
      const dm = mini.danmaku;
      dm.telegraphs.update(dt);
      const cfg = GUARDIAN_DM[mini.def.key];
      if (cfg) {
        const active = mini.activeVariant || (mini.currentStep && mini.currentStep.variant) || null;
        const v = (cfg.vars && active && cfg.vars[active]) || {};
        const spin = v.spin != null ? v.spin : (cfg.spin || 0);
        if (mini.tellTimer <= 0) dm.ringAngle += spin * dm.ab * dt;
        dm.ringRot += .18 * dm.ab * dt;
      }
    }
    if (mini.entering) {
      mini.y = Math.min(mini.targetY, mini.y + 110 * dt);
      if (mini.y >= mini.targetY) mini.entering = false;
    } else {
      mini.x = state.W / 2 + Math.sin(mini.t * .68) * Math.min(state.W * .28, 150);
      mini.y = mini.targetY + Math.sin(mini.t * 1.4) * 8;
      if (mini.tellTimer > 0) {
        mini.tellTimer -= dt;
        if (mini.tellTimer <= 0) {
          const step = mini.currentStep || { pattern: mini.def.pattern, recovery: 1.3 };
          mini.activePattern = step.pattern;
          mini.activeVariant = step.variant || null;
          fireMiniBossPattern(mini);
          mini.attackFlashTimer = .28;
          const ab = mini.danmaku ? mini.danmaku.ab : 1;
          mini.attackTimer = (step.recovery || 1.3) * (mini.enraged ? .62 : .74) / ab;
          mini.auxTimer = Math.max(mini.auxTimer === undefined ? 0 : mini.auxTimer, .8);
          mini.sequenceIndex = (mini.sequenceIndex + 1) % mini.def.sequence.length;
          mini.activePattern = null;
          mini.activeVariant = null;
        }
      } else {
        mini.attackTimer -= dt;
        if (mini.attackTimer <= 0) {
          const sequence = mini.def.sequence;
          const step = sequence[mini.sequenceIndex % sequence.length];
          mini.currentStep = step;
          mini.tellPattern = step.pattern;
          mini.activeVariant = step.variant || null;
          const lead = step.lead || .3;
          const tellTarget = NK.players && NK.players.target ? NK.players.target()
            : (Array.isArray(state.player) ? state.player[0] : state.player);
          if (step.pattern === 'gate') {
            const laneX = { left: .18, center: .5, right: .82 }[step.variant] || .5;
            mini.tellX = state.W * laneX;
          } else {
            mini.tellX = U.clamp((tellTarget ? tellTarget.x : state.W / 2) + (tellTarget && tellTarget.vx || 0) * lead, 26, state.W - 26);
          }
          mini.tellY = U.clamp((tellTarget ? tellTarget.y : state.H * .8) + (tellTarget && tellTarget.vy || 0) * lead, 90, state.H - 30);
          const brief = mini.danmaku ? (mini.danmaku.abyss ? .40 : .54) : (step.tell || .9);
          const warn = Math.min(step.tell || brief, brief) / (mini.danmaku ? mini.danmaku.ab : 1);
          mini.tellTimer = warn;
          mini.tellDuration = warn;
          emitGuardianTelegraph(mini, warn);
          A.sfxGuardianTell();
        }
      }
      // Segundo pulso de SINCRO: el hueco ya se desplazo y hay que recolocarse.
      if (mini.duetPending > 0) {
        mini.duetPending -= dt;
        if (mini.duetPending <= 0) {
          mini.duetPending = 0;
          mini.activePattern = 'duet';
          mini.activeVariant = mini.currentStep ? mini.currentStep.variant : null;
          fireMiniBossPattern(mini);
          mini.attackFlashTimer = .28;
          mini.activePattern = null;
          mini.activeVariant = null;
        }
      }
      // Segundo muro escalonado de BASTION: el hueco cambia de sitio y obliga
      // a cruzar de carril entre las dos cortinas.
      if (mini.gateEcho) {
        mini.gateEcho.timer -= dt;
        if (mini.gateEcho.timer <= 0) {
          const echo = mini.gateEcho;
          mini.gateEcho = null;
          const ab = mini.danmaku ? mini.danmaku.ab : 1;
          fireGuardianCurtain(mini, echo.gapX, echo.speed, echo.o, echo.v || {}, echo.tint, ab);
          if (DM) DM.microJuice(state, 1.0, { hitstop: 0.008 });
        }
      }
    }
    if (!mini.entering) {
      if (!mini.enraged && mini.hp <= mini.maxHp * .4) {
        mini.enraged = true;
        mini.auxTimer = Math.min(mini.auxTimer === undefined ? 1.2 : mini.auxTimer, .45);
        burst(mini.x, mini.y, 14, mini.def.color || '#d19a62', 180, 2.4, .5);
        if (NK.ui && NK.ui.showBanner) NK.ui.showBanner('EL GUARDIAN ACELERA');
        if (NK.multiplayer && NK.multiplayer.cabinTransmission) NK.multiplayer.cabinTransmission('fury');
      }
      mini.auxTimer = (mini.auxTimer === undefined ? 1.2 : mini.auxTimer) - dt;
      // Presion entre patrones: un proyectil lento y legible, nunca durante el aviso.
      if (mini.tellTimer <= 0 && mini.auxTimer <= 0) {
        const ab = mini.danmaku ? mini.danmaku.ab : 1;
        mini.auxTimer = (mini.enraged ? .95 : 1.35) / ab;
        const before = state.enemyBullets.length;
        enemyShootAimed(mini, 1, 0, (mini.enraged ? 185 : 160) * state.diff.bullet, 1, mini.r * .55);
        for (let b = before; b < state.enemyBullets.length; b++) {
          const aux = state.enemyBullets[b];
          aux.aux = true;
          if (mini.danmaku && DM) {
            const tint = DM.tint(mini.danmaku.abyss);
            aux.color = tint.accent;
            aux.core = tint.core;
          }
        }
      }
    }
    for (const player of livePilots()) {
      const rr = mini.r * .58 + hitRadiusFor(player) - 1;
      if (pilotInvuln(player) <= 0 && U.dist2(mini.x, mini.y, player.x, player.y) < rr * rr) {
        damagePilot(player, 'contacto', { x: mini.x, y: mini.y });
      }
    }
    if (NK.ui) NK.ui.updateMiniBossBar(mini);
  }

  function damageMiniBoss(amount) {
    const mini = state.miniboss;
    if (!mini || mini.hp <= 0) return false;
    mini.hp -= amount;
    mini.flash = .14;
    burst(mini.x + U.rand(-mini.r * .45, mini.r * .45), mini.y + U.rand(-mini.r * .45, mini.r * .45), 4, '#e8e2d2', 120, 1.8, .25);
    if (mini.hp <= 0) {
      const def = mini.def;
      burst(mini.x, mini.y, 28, def.color, 300, 3.2, .72);
      A.sfxGuardianDown();
      state.enemyBullets.length = 0;
      state.miniboss = null;
      state.bossActive = false;
      if (NK.ui) { NK.ui.hideBossBar(); NK.ui.hideBossIntro(); NK.ui.hideThreat(false); }
      if (NK.director && NK.director.onMiniBossDefeated) NK.director.onMiniBossDefeated(def);
    }
    if (NK.ui && state.miniboss) NK.ui.updateMiniBossBar(state.miniboss);
    return true;
  }

  function enemyShootAimed(source, count, spread, speed, tone, yOffset) {
    if (state.mode !== 'playing') return;
    const originY = source.y + (yOffset || 14);
    const fallback = Number.isFinite(source.aimX) || Number.isFinite(source.aimY) ? state.player : aimedPlayerTarget();
    const targetX = Number.isFinite(source.aimX) ? source.aimX : fallback.x;
    const targetY = Number.isFinite(source.aimY) ? source.aimY : fallback.y;
    const base = Math.atan2(targetY - originY, targetX - source.x);
    for (let i = 0; i < count; i++) {
      const a = base + (i - (count - 1) / 2) * spread;
      state.enemyBullets.push({
        x: source.x,
        y: originY,
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed,
        r: tone ? 6 : 4.5,
        tone: tone || 0,
        family: source && source.def ? (GUARDIAN_PROJECTILES[source.def.key] || null) : null,
      });
    }
    burst(source.x, originY, 3, tone ? '#78d8c2' : '#d19a62', 90, 1.7, 0.3);
    A.sfxEnemyShoot();
  }

  function enemyShootRadial(source, count, speed) {
    const offset = source.t * 0.35;
    const gapAngle = Math.atan2(state.player.y - source.y, state.player.x - source.x);
    for (let i = 0; i < count; i++) {
      const angle = offset + i / count * Math.PI * 2;
      let gap = angle - gapAngle;
      while (gap > Math.PI) gap -= Math.PI * 2;
      while (gap < -Math.PI) gap += Math.PI * 2;
      if (Math.abs(gap) < .34) continue;
      state.enemyBullets.push({
        x: source.x, y: source.y,
        vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
        r: 5, tone: 2, color: '#a84e58',
      });
    }
    burst(source.x, source.y, 8, '#a84e58', 100, 1.7, 0.28);
    A.sfxEnemyShoot();
  }

  /* ECO-PARASITO: arranca un poder activo. Conserva la clave para
     devolverla como capsula dorada cuando el parasito muere. */
  function stealPowerFromPlayer(enemy) {
    if (!enemy || enemy.stolen) return false;
    const pool = Array.isArray(NK.POWERUP_ORDER) ? NK.POWERUP_ORDER : Object.keys(NK.POWERUPS || {});
    let key = null;
    for (const candidate of pool) {
      if ((state.buffs[candidate] || 0) > 0) { key = candidate; break; }
    }
    if (!key) return false;
    state.buffs[key] = 0;
    if (Object.prototype.hasOwnProperty.call(state.buffRanks, key)) state.buffRanks[key] = 0;
    enemy.stolen = key;
    enemy.stealFlash = .8;
    spawnSpriteEffect('fx-parasito-steal', 0, enemy.x, enemy.y, 96, .5, 0, 'front');
    burst(enemy.x, enemy.y, 14, '#d19a62', 180, 2, .4);
    if (NK.ui) {
      NK.ui.showToast('PARASITO ROBO - ' + String((NK.POWERUPS[key] && NK.POWERUPS[key].name) || key).toUpperCase(), 'memory');
      if (NK.ui.updateHUD) NK.ui.updateHUD();
    }
    return true;
  }

  function updateEnemies(dt) {
      const sdt = dt * state.slowFactor;
    const fullCap = (NK.JUICE && NK.JUICE.particleCap) || 520;
    const lowQ = (state.particleCap || fullCap) < fullCap;
    for (let i = state.enemies.length - 1; i >= 0; i--) {
      const e = state.enemies[i];
      e.t += sdt;
      // Primera Impresión del enemigo: al entrar en la zona visible, no al
      // spawnear (los enemigos nacen en y=-40). En CO-OP no se dispara.
      if (!e.impressionShown && e.y > -e.r && e.y < state.H + e.r) {
        e.impressionShown = true;
        if (NK.firstImpressions) NK.firstImpressions.trigger('enemy:' + e.type);
      }
      if (e.flash > 0) e.flash = Math.max(0, e.flash - dt);
      if (e.vy > 0 && !e.routeSac && e.y < state.H) {
        e.exhaust = (e.exhaust || 0) - sdt;
        if (e.exhaust <= 0) {
          e.exhaust = ((NK.JUICE && NK.JUICE.enemyExhaustInterval) || 0.09) * (lowQ ? 2 : 1);
          const cfgType = NK.ENEMY_TYPES[e.type];
          addParticle(
            e.x + U.rand(-4, 4), e.y - (e.r || 20) * 0.7,
            U.rand(-18, 18), U.rand(55, 120),
            (NK.JUICE && NK.JUICE.enemyExhaustLife) || 0.26,
            ((NK.JUICE && NK.JUICE.enemyExhaustSize) || 1.6) * (e.elite ? 1.4 : 1),
            (cfgType && cfgType.color) || '#c66c68', 0.9, 0
          );
        }
      }

      if (e.routeSac) {
        if (e.resolved) continue;
        e.fire = Math.max(0, e.fire - sdt);
        if (state.anatomy && state.anatomy.enemyUid === e.uid) state.anatomy.timer = e.fire;
        if (e.fire <= 0) {
          e.resolved = true;
          const cfg = (NK.ROUTE_ANATOMY && NK.ROUTE_ANATOMY[e.routeKey || 'incubator']) || {};
          const x = e.x;
          const y = e.y;
          state.enemies.splice(i, 1);
          const add = NK.entities.spawnEnemy(cfg.addType || 'tank', { x: x, y: y, elite: !!cfg.addElite });
          if (add) {
            add.y = y;
            add.vy = 20;
            add.targetY = y;
          }
          if (state.anatomy && state.anatomy.enemyUid === e.uid) state.anatomy.resolved = true;
          NK.entities.burst(x, y, 18, '#c66c68', 220, 2.6, 0.6);
          NK.entities.popText(x, y - (e.r || 26) - 8, 'EL SACO ECLOSIONO - ENJAMBRE IMPRESO', '#c66c68');
          if (NK.ui) {
            NK.ui.showBanner('EL SACO ECLOSIONO - ENJAMBRE IMPRESO');
            NK.ui.showToast('ADD IMPRESO: ' + String(cfg.addType || 'tank').toUpperCase(), 'loot');
          }
        }
        continue;
      }

      if (e.type === 'grunt') {
        e.y += e.vy * sdt;
        e.x += Math.sin(e.t * 1.6 + e.phase) * e.wob * sdt;
        e.rot = Math.PI + Math.sin(e.t * 1.6 + e.phase) * 0.2;
        if (state.nodeIndex >= 2) {
          if (e.windup > 0) {
            e.windup -= sdt;
            if (e.windup <= 0) {
              enemyShootAimed(e, 1, 0, 135 * state.diff.bullet, 0, 10);
              e.aimX = e.aimY = undefined;
            }
          } else {
            e.fire -= sdt;
            if (e.fire <= 0 && e.y > 60) {
              e.fire = U.rand(2.4, 3.3);
              e.windup = .34;
              const target = aimedPlayerTarget();
              e.aimX = U.clamp(target.x + (target.vx || 0) * .2, 24, state.W - 24);
              e.aimY = target.y;
            }
          }
        }
      } else if (e.type === 'weaver') {
        e.y += e.vy * sdt;
        e.x = e.baseX + Math.sin(e.t * e.freq + e.phase) * e.amp;
        e.rot = Math.PI + Math.sin(e.t * e.freq + e.phase) * 0.55;
        if (e.windup > 0) {
          e.windup -= sdt;
          if (e.windup <= 0) {
            enemyShootAimed(e, 2, .09, 155 * state.diff.bullet, 0, 8);
            e.aimX = e.aimY = undefined;
          }
        } else {
          e.fire -= sdt;
          if (e.fire <= 0 && e.y > 50) {
            e.fire = U.rand(2.5, 3.2);
            e.windup = .3;
            const target = aimedPlayerTarget();
            e.aimX = U.clamp(target.x + (target.vx || 0) * .25, 24, state.W - 24);
            e.aimY = target.y;
          }
        }
      } else if (e.type === 'kamikaze') {
        if (!e.locked) {
          e.y += e.vy * sdt;
          e.x += Math.sin(e.t * 2 + e.phase) * 24 * sdt;
          e.rot = Math.PI;
          if (e.y >= e.lockY) {
            e.locked = true;
            const a = Math.atan2(state.player.y - e.y, state.player.x - e.x);
            e.vx = Math.cos(a) * e.diveSpeed;
            e.vy = Math.sin(a) * e.diveSpeed;
            burst(e.x, e.y, 8, '#c66c68', 160, 2, 0.35);
            A.sfxEnemyShoot();
          }
        } else {
          e.x += e.vx * sdt;
          e.y += e.vy * sdt;
          e.rot = Math.atan2(e.vy, e.vx) + Math.PI / 2;
          if (Math.random() < 0.35) addParticle(e.x, e.y, fxRand(-20, 20), fxRand(-20, 20), 0.25, 1.8, '#c66c68', 0.9, 0);
        }
      } else if (e.type === 'shooter') {
        if (e.y < e.targetY - 12) {
          e.y += e.vy * sdt;
        } else {
          e.y = e.targetY + Math.sin(e.t * 1.5 + e.phase) * 8;
          e.x += Math.sin(e.t * 0.9 + e.phase) * 22 * sdt;
          e.hover += sdt;
          if (e.windup > 0) {
            e.windup -= sdt;
            if (e.windup <= 0) {
              enemyShootAimed(e, state.nodeIndex >= 5 ? 3 : 1, 0.15, (220 + state.nodeIndex * 8) * state.diff.bullet, 0, 14);
              e.aimX = e.aimY = undefined;
            }
          } else {
            e.fire -= sdt;
            if (e.fire <= 0) {
              e.fire = Math.max(1.05, 2.15 - state.nodeIndex * 0.08) + U.rand(0, 0.35);
              e.windup = .36;
              const target = aimedPlayerTarget();
              e.aimX = U.clamp(target.x + (target.vx || 0) * .3, 24, state.W - 24);
              e.aimY = target.y + (target.vy || 0) * .2;
            }
          }
          if (e.hover > 9) e.y += 120 * sdt;
        }
        e.rot = Math.sin(e.t * 2 + e.phase) * 0.08;
      } else if (e.type === 'cyst') {
        if (e.y < e.targetY - 12) e.y += e.vy * sdt;
        else {
          e.linger += sdt;
          if (e.linger > 7) e.y += e.vy * 1.35 * sdt;
          else e.y = e.targetY + Math.sin(e.t * 1.1 + e.phase) * 6;
          e.x += Math.sin(e.t * .7 + e.phase) * 18 * sdt;
          if (e.charge > 0) {
            e.charge = Math.max(0, e.charge - sdt);
            if (e.charge === 0) enemyShootRadial(e, state.nodeIndex >= 7 ? 10 : 8, (165 + state.nodeIndex * 5) * state.diff.bullet);
          } else {
            e.bloom -= sdt;
            if (e.bloom <= 0) {
              e.charge = .58;
              e.bloom = U.rand(2.5, 3.3);
            }
          }
        }
        e.rot = Math.sin(e.t * .8 + e.phase) * .1;
      } else if (e.type === 'needle') {
        if (!e.diveStarted) {
          if (e.y < e.targetY) e.y += e.vy * sdt;
          else {
            e.diveStarted = true;
            e.aiming = true;
            e.windup = .52;
            e.lockX = U.clamp(state.player.x + state.player.vx * .38, 38, state.W - 38);
            e.lockY = U.clamp(state.player.y + state.player.vy * .25, 90, state.H - 30);
          }
        }
        if (e.aiming) {
          e.windup -= sdt;
          if (e.windup <= 0) {
            e.aiming = false;
            const angle = Math.atan2(e.lockY - e.y, e.lockX - e.x);
            e.vx = Math.cos(angle) * (390 + state.nodeIndex * 5) * state.diff.speed;
            e.vy = Math.sin(angle) * (390 + state.nodeIndex * 5) * state.diff.speed;
            e.dashing = true;
            burst(e.x, e.y, 5, '#78d8c2', 110, 1.6, .24);
          }
        } else if (e.diveStarted) {
          e.x += (e.vx || 0) * sdt;
          e.y += (e.vy || 0) * sdt;
        }
        e.rot = e.dashing ? Math.atan2(e.vy, e.vx) + Math.PI / 2 : Math.PI;
      } else if (e.type === 'mantle' || e.type === 'valve' || e.type === 'lens' || e.type === 'ootheca' || e.type === 'recycler') {
        if (e.y < e.targetY - 12) e.y += e.vy * sdt;
        else {
          e.linger += sdt;
          if (e.linger <= 8) e.y = e.targetY + Math.sin(e.t * .85 + e.phase) * 7;
          else e.y += e.vy * 1.45 * sdt;
          e.x += Math.sin(e.t * .62 + e.phase) * (e.type === 'lens' ? 12 : 20) * sdt;
          if (e.type === 'mantle' || e.type === 'valve') {
            if (e.charge > 0) {
              e.charge = Math.max(0, e.charge - sdt);
              if (e.charge === 0) {
                if (e.type === 'mantle') enemyShootRadial(e, state.nodeIndex >= 7 ? 9 : 7, (122 + state.nodeIndex * 4) * state.diff.bullet);
                else enemyShootAimed(e, 5, .16, (186 + state.nodeIndex * 5) * state.diff.bullet, 0, 16);
              }
            } else {
              e.fire -= sdt;
              if (e.fire <= 0) { e.fire = e.type === 'mantle' ? U.rand(2.2, 2.9) : U.rand(1.8, 2.4); e.charge = e.type === 'mantle' ? .72 : .56; }
            }
          } else if (e.type === 'lens') {
            if (e.windup > 0) {
              e.windup -= sdt;
              if (e.windup <= 0) {
                enemyShootAimed(e, state.nodeIndex >= 9 ? 5 : 3, .075, (280 + state.nodeIndex * 5) * state.diff.bullet, 1, 18);
                e.aimX = e.aimY = undefined;
              }
            } else {
              e.fire -= sdt;
              if (e.fire <= 0) {
                e.fire = U.rand(2.0, 2.7); e.windup = .62;
                const target = aimedPlayerTarget();
                e.aimX = U.clamp(target.x + (target.vx || 0) * .42, 24, state.W - 24); e.aimY = target.y;
              }
            }
          } else if (e.type === 'ootheca') {
            e.fire -= sdt;
            if (e.fire <= 0 && state.enemies.length < 14 + Math.min(6, state.nodeIndex)) {
              e.fire = U.rand(2.8, 3.6);
              const count = state.nodeIndex >= 7 ? 2 : 1;
              for (let n = 0; n < count; n++) spawnEnemy('grunt', { x: U.clamp(e.x + (n ? 28 : -28), 28, state.W - 28), y: e.y + e.r * .6 });
              burst(e.x, e.y + e.r * .4, 8, '#a9b887', 100, 2, .35);
            }
          } else {
            if (e.charge > 0) {
              e.charge = Math.max(0, e.charge - sdt);
              if (e.charge === 0) enemyShootRadial(e, state.nodeIndex >= 9 ? 10 : 8, (150 + state.nodeIndex * 4) * state.diff.bullet);
            } else {
              e.fire -= sdt;
              if (e.fire <= 0) { e.fire = U.rand(2.3, 3.0); e.charge = .64; }
            }
          }
        }
        e.rot = Math.sin(e.t * .8 + e.phase) * (e.type === 'lens' ? .025 : .11);
      } else if (e.type === 'mimic') {
        if (e.y < e.targetY - 12) e.y += e.vy * sdt;
        else {
          e.linger += sdt;
          if (e.linger <= 7) {
            e.y = e.targetY + Math.sin(e.t * 1.3 + e.phase) * 10;
            e.x = U.clamp(e.baseX + Math.sin(e.t * .9 + e.phase) * e.amp, 28, state.W - 28);
          } else e.y += e.vy * 1.4 * sdt;
          if (e.windup > 0) {
            e.windup -= sdt;
            if (e.windup <= 0) { enemyShootAimed(e, 1, 0, (190 + state.nodeIndex * 5) * state.diff.bullet, 0, 12); e.aimX = e.aimY = undefined; }
          } else {
            e.fire -= sdt;
            if (e.fire <= 0) {
              e.fire = U.rand(1.7, 2.2); e.windup = .4;
              const target = aimedPlayerTarget();
              e.aimX = target.x; e.aimY = target.y;
            }
          }
        }
        e.rot = Math.sin(e.t * 2 + e.phase) * .14;
      } else if (e.type === 'parasite') {
        // Deriva hacia el carril del piloto; si lleva un injierto robado huye.
        const player = state.player;
        const targetX = player ? player.x : state.W / 2;
        const dx = targetX - e.x;
        const drift = e.stolen ? -1 : 1;
        e.x += U.clamp(dx, -1, 1) * (e.stolen ? 62 : 34) * sdt * drift;
        if (e.y < e.targetY) e.y += e.vy * sdt;
        else e.y = e.targetY + Math.sin(e.t * 2.4 + e.phase) * 9;
        if (e.stealFlash > 0) e.stealFlash = Math.max(0, e.stealFlash - dt);
        e.rot = Math.atan2(U.clamp(dx, -1, 1) * .3, 1) + Math.sin(e.t * 5) * .06;
      } else {
        e.y += e.vy * sdt;
        e.x += Math.sin(e.t * 0.8 + e.phase) * 16 * sdt;
        e.rot = Math.PI + Math.sin(e.t * 1.2 + e.phase) * 0.08;
        if (e.windup > 0) {
          e.windup -= sdt;
          if (e.windup <= 0) {
            enemyShootAimed(e, 3, 0.18, (178 + state.nodeIndex * 4) * state.diff.bullet, 0, 24);
            e.aimX = e.aimY = undefined;
          }
        } else {
          e.fire -= sdt;
          if (e.fire <= 0 && e.y > 50) {
            e.fire = Math.max(1.35, 2.45 - state.nodeIndex * 0.07) + U.rand(0, 0.4);
            e.windup = .44;
            const target = aimedPlayerTarget();
            e.aimX = U.clamp(target.x + (target.vx || 0) * .22, 24, state.W - 24);
            e.aimY = target.y;
          }
        }
      }

      if (e.x < -120 || e.x > state.W + 120 || e.y > state.H + 70) {
        state.enemies.splice(i, 1);
        continue;
      }

      if (state.mode === 'playing' && !e.noContact) {
        let removedByContact = false;
        for (const player of livePilots()) {
          if (removedByContact || pilotInvuln(player) > 0) continue;
          const rr = e.r + hitRadiusFor(player) - 1;
          if (U.dist2(e.x, e.y, player.x, player.y) < rr * rr) {
            if (e.type === 'parasite' && !e.stolen && player === localPilot() && stealPowerFromPlayer(e)) {
              // El robo no quita vida: el parasito se lleva el injierto y se aparta.
              player.invuln = Math.max(player.invuln || 0, .85);
              syncLocalPilot(player);
              e.y -= 48;
              removedByContact = true;
              break;
            }
            killEnemy(i, false);
            damagePilot(player, 'contacto', { x: e.x, y: e.y });
            removedByContact = true;
          }
        }
      }
    }
  }

  function damageEnemy(enemy, amount) {
    if (!enemy || enemy.hp <= 0) return;
    if (enemy.routeSac && enemy.resolved) return;
    enemy.hp -= amount;
    enemy.flash = 0.09;
    addEcoCharge(0.8);
    bumpCombo(1);
    if (enemy.hp <= 0) {
      const idx = state.enemies.indexOf(enemy);
      if (idx >= 0) killEnemy(idx, true);
    }
  }

  /* Explosion en capas: destello de dos frames, anillo, escombros y humo.
     Todo sale del pool y usa unicamente colores de la paleta del juego. */
  function explosionLayers(x, y, color, big) {
    const scale = big ? 1.4 : 1;
    const flashFrames = JUICE.flashFrames || 2;
    for (let i = 0; i < (JUICE.sparkCount || 6); i++) {
      const a = Math.random() * Math.PI * 2;
      const s = (big ? 240 : 160) * fxRand(0.3, 1);
      addParticle(x, y, Math.cos(a) * s, Math.sin(a) * s, JUICE.sparkLife || 0.12,
        (big ? 4 : 3) * scale, '#e8e2d2', 0.86, 20, { flashFrames: flashFrames });
    }
    spawnShockwave(x, y, big ? JUICE.ringRadiusBoss : JUICE.ringRadius, color, JUICE.ringLife || 0.36);
    for (let i = 0; i < (JUICE.debrisCount || 10); i++) {
      const a = Math.random() * Math.PI * 2;
      const s = (big ? 300 : 210) * fxRand(0.35, 1.1);
      const tone = i % 3 === 0 ? '#e8e2d2' : i % 3 === 1 ? '#c66c68' : '#382a3a';
      addParticle(x, y, Math.cos(a) * s, Math.sin(a) * s - 90, JUICE.debrisLife || 0.9,
        (big ? 4.5 : 3.5) * scale, tone, 0.96, JUICE.debrisGravity || 520,
        { kind: 1, rot: Math.random() * Math.PI, spin: fxRand(-(JUICE.debrisSpin || 7), JUICE.debrisSpin || 7) });
    }
    for (let i = 0; i < (JUICE.smokeCount || 8); i++) {
      const a = Math.random() * Math.PI * 2;
      const s = (big ? 70 : 45) * fxRand(0.4, 1);
      addParticle(x, y, Math.cos(a) * s, Math.sin(a) * s - 25, JUICE.smokeLife || 1.0,
        (JUICE.smokeSize || 9) * scale * fxRand(0.7, 1.3), '#382a3a', 0.94, -18, { kind: 2 });
    }
  }

  function killEnemy(index, award) {
    const e = state.enemies[index];
    if (!e) return;
    const wasRouteSac = !!e.routeSac;
    if (wasRouteSac && !e.resolved) {
      e.resolved = true;
      if (state.anatomy && state.anatomy.enemyUid === e.uid) state.anatomy.resolved = true;
      const reward = e.rewardScrap || ((NK.ROUTE_ANATOMY && NK.ROUTE_ANATOMY[e.routeKey || 'incubator'] && NK.ROUTE_ANATOMY[e.routeKey || 'incubator'].rewardScrap) || 80);
      if (NK.director && NK.director.addScrapRun) NK.director.addScrapRun(reward);
      NK.entities.popText(e.x, e.y - (e.r || 26) - 8, 'SACO DESTRUIDO - ' + reward + ' CHATARRA', '#c66c68');
      if (NK.ui) NK.ui.showBanner('SACO DESTRUIDO - ' + reward + ' CHATARRA');
    }
    state.enemies.splice(index, 1);

    const color = e.elite ? '#d19a62' : (NK.ENEMY_TYPES[e.type] ? NK.ENEMY_TYPES[e.type].color : '#d19a62');
    const big = e.type === 'tank';
    addImpactSprite(e.x, e.y, 3, big ? 12 : 8, .24);
    spawnSpriteEffect('effects-explosions', big ? 1 : 0, e.x, e.y, big ? 160 : 82, big ? 0.52 : 0.32, 0, 'front');
    burst(e.x, e.y, big ? 28 : e.type === 'grunt' ? 14 : 18, color, big ? 320 : 270, big ? 3.6 : 3, big ? 0.8 : 0.6);
    burst(e.x, e.y, big ? 12 : 6, '#e8e2d2', big ? 180 : 130, 2, 0.35);
    explosionLayers(e.x, e.y, color, big);
    if (big || e.elite) state.hitstop = Math.max(state.hitstop, JUICE.hitstopEnemy || 0.05);
    state.shake = Math.max(state.shake, big ? 10 : e.type === 'weaver' ? 3 : 5);
    A.sfxExplosion(big);

    // ECO-PARASITO: al morir suelta el poder robado como capsula dorada.
    if (e.type === 'parasite' && e.stolen) {
      const graft = spawnPowerup(e.x, e.y, e.stolen);
      if (graft) { graft.graft = true; graft.fromParasite = true; }
      spawnSpriteEffect('fx-parasito-release', 0, e.x, e.y, 110, .6, 0, 'front');
      if (NK.ui) NK.ui.showToast('CAPSULA DORADA - INJERTO RECUPERADO', 'loot');
    }

    if (award && !wasRouteSac) {
      if (NK.director && NK.director.onEnemyKilled) NK.director.onEnemyKilled(e);
      if (state.buffs.brood > 0) {
        state.broodKills += 1;
        const threshold = state.buffRanks.brood >= 2 ? 2 : 3;
        if (state.broodKills >= threshold) {
          state.broodKills = 0;
          const darts = state.buffRanks.brood >= 2 ? 5 : 3;
          for (let n = 0; n < darts; n++) {
            const a = -Math.PI / 2 + (n - (darts - 1) / 2) * .18;
            state.bullets.push({ x: e.x, y: e.y, vx: Math.cos(a) * 210, vy: Math.sin(a) * 420, r: 3, damage: 10, color: '#a9b887', homing: true, homingLife: 1.5 });
          }
          burst(e.x, e.y, 7, '#a9b887', 95, 1.8, .3);
        }
      }
      if (state.buffs.synapse > 0) {
        state.synapseKills += 1;
        const threshold = state.buffRanks.synapse >= 2 ? 3 : 4;
        if (state.synapseKills >= threshold) {
          state.synapseKills = 0;
          const radius = state.buffRanks.synapse >= 2 ? 210 : 165;
          for (let b = state.enemyBullets.length - 1; b >= 0; b--) {
            const bullet = state.enemyBullets[b];
            if (U.dist2(e.x, e.y, bullet.x, bullet.y) < radius * radius) state.enemyBullets.splice(b, 1);
          }
          state.shockwaves.push({ x: e.x, y: e.y, r: 18, max: radius, life: .36, maxLife: .36, color: '#c49b72' });
          burst(e.x, e.y, 12, '#c49b72', 130, 2, .38);
        }
      }
      maybeDropPowerup(e);
    }
  }

  function activePowerBuffCount() {
    if (!state.buffs) return 0;
    let count = 0;
    for (const key of Object.keys(state.buffs)) {
      if ((state.buffs[key] || 0) > 0) count++;
    }
    return count;
  }

  function maybeDropPowerup(e) {
    const cfg = NK.ENEMY_TYPES[e.type];
    if (!cfg) return;
    if (state.bossActive || state.boss) return;
    const nodeIdx = Number(state.nodeIndex) || 0;
    if (state.nodePowerupDropNode !== nodeIdx) {
      state.nodePowerupDropNode = nodeIdx;
      state.nodePowerupDrops = 0;
      state.lastPowerupDropWave = -1;
    }
    const maxDropsPerNode = 2;
    if ((state.nodePowerupDrops || 0) >= maxDropsPerNode) return;
    const waveId = Number.isFinite(e.waveId) ? e.waveId : (Number(state.waveBeatCount) || 0);
    if (waveId > 0 && state.lastPowerupDropWave === waveId) return;
    const now = Number(state.elapsed) || 0;
    const lastAt = Number(state.lastPowerupDropAt);
    const minGap = e.elite ? 14 : 16;
    const hasPrevDrop = Number.isFinite(lastAt) && lastAt >= 0 && ((state.nodePowerupDrops || 0) > 0 || lastAt > 0);
    if (hasPrevDrop && now - lastAt < minGap) return;
    // Atenua el drop cuando el piloto ya tiene varios poderes activos para
    // evitar inflar las oleadas normales, sin cortar el suministro si va vacio.
    const active = activePowerBuffCount();
    const saturation = active >= 3 ? 0.16 : active === 2 ? 0.34 : active === 1 ? 0.62 : 1.0;
    const baseRate = e.elite ? 0.38 : 0.22;
    const chance = Math.min(0.45, cfg.drop * state.diff.drop * baseRate * saturation);
    if (NK.rng.random() > chance) return;
    state.lastPowerupDropAt = now;
    if (waveId > 0) state.lastPowerupDropWave = waveId;
    state.nodePowerupDrops = (state.nodePowerupDrops || 0) + 1;
    spawnPowerup(e.x, e.y, choosePowerupType(e));
  }

  /* ---------------- power-ups ---------------- */
  function choosePowerupType(source) {
    const pool = NK.save.modulePool();
    const choices = [];
    const organicChoices = [];
    for (const key of pool) {
      const def = NK.POWERUPS[key];
      if (!def) continue;
      if (key === 'life' && (state.diff.oneLife || state.diff.noLifeDrops || state.lives >= NK.MAX_LIVES)) continue;
      if (key === 'shield' && state.player.shield >= state.maxShield) continue;
      choices.push([key, def.weight || 8]);
    }
    const affinity = source && NK.ENEMY_TYPES[source.type] && NK.ENEMY_TYPES[source.type].powerAffinity;
    if (affinity) {
      for (const key of NK.POWERUP_ORDER) {
        const def = NK.POWERUPS[key];
        if (def && def.dropOnly && def.affinity === affinity && def.unlockNode <= state.nodeIndex + 1) organicChoices.push([key, def.weight || 6]);
      }
    }
    // Una criatura nueva debe ensenar su adaptacion con frecuencia suficiente
    // para que el vinculo entre silueta y poder se entienda en partida.
    if (organicChoices.length && NK.rng.random() < .62) return U.pick(organicChoices);
    if (!choices.length) return 'rapid';
    return U.pick(choices);
  }

  function spawnPowerup(x, y, forcedType) {
    const type = forcedType || choosePowerupType();
    if (!NK.POWERUPS[type]) return;
    const p = {
      uid: state.uid++,
      type,
      x, y,
      vy: U.rand(60, 90),
      phase: U.rand(0, Math.PI * 2),
      t: 0,
    };
    state.powerups.push(p);
    return p;
  }

  function spawnRelicDrop(key, x, y) {
    if (!NK.RELICS || !NK.RELICS[key]) return null;
    const p = {
      uid: state.uid++, type: 'relic', relicKey: key,
      x: Number.isFinite(x) ? x : state.W / 2,
      y: Number.isFinite(y) ? y : state.H * .25,
      vy: 42, phase: U.rand(0, Math.PI * 2), t: 0,
    };
    state.powerups.push(p);
    return p;
  }

  function applyPowerup(type) {
    const def = NK.POWERUPS[type];
    if (!def) return;
    const player = state.player;
    const power = state.ship.power || 1;
    let message = '';

    const addBuff = (key, base, options) => {
      const opts = options || {};
      const active = state.buffs[key] > 0;
      const rank = state.buffRanks[key] || 0;
      const relicScale = NK.relics ? NK.relics.powerDurationMultiplier() : 1;
      const gained = (active ? (opts.stackSeconds || base * 0.3) : base * power) * relicScale;
      state.buffs[key] = Math.min((opts.cap || 30) * relicScale, state.buffs[key] + gained);
      if (Object.prototype.hasOwnProperty.call(state.buffRanks, key)) {
        if (!active) state.buffRanks[key] = 1;
        else if (opts.evolve && rank < (opts.maxRank || 2)) state.buffRanks[key] = rank + 1;
      }
      return state.buffRanks[key] || 1;
    };

    switch (type) {
      case 'rapid':
        addBuff('rapid', 10);
        message = 'RAFAGA';
        break;
      case 'triple':
        message = addBuff('triple', 12, { cap: 24, stackSeconds: 3.5, evolve: true }) >= 2 ? 'QUINTUPLE' : 'TRIPLE';
        break;
      case 'shield':
        if (player.shield < state.maxShield) {
          player.shield += 1;
          message = 'ESCUDO +1';
        } else {
          NK.director.addScore(300, player.x, player.y - 20);
          message = 'ESCUDO MAX.';
        }
        break;
      case 'life':
        if (state.diff.oneLife || state.diff.noLifeDrops || player.lives >= NK.MAX_LIVES) {
          NK.director.addScore(600, player.x, player.y - 20);
          message = 'VIDA > PUNTOS';
        } else {
          player.lives += 1;
          player.alive = true;
          if (player === localPilot()) {
            state.lives = player.lives;
            state.lifeSlots = Math.max(state.lifeSlots, state.lives);
          }
          message = 'VIDA +1';
        }
        if (message !== 'VIDA > PUNTOS') spawnSpriteEffect('fx-reprint-burst', 0, player.x, player.y, 96, 0.55, 0, 'front');
        break;
      case 'emp':
        detonateEMP();
        message = 'PULSO EMP';
        break;
      case 'repair':
        if (!state.diff.oneLife && !state.diff.noLifeDrops && player.lives < NK.MAX_LIVES) {
          player.lives += 1;
          player.alive = true;
          if (player === localPilot()) {
            state.lives = player.lives;
            state.lifeSlots = Math.max(state.lifeSlots, state.lives);
          }
          message = 'VIDA REPARADA';
        } else if (player.shield < state.maxShield) {
          player.shield += 1;
          message = 'ESCUDO REPARADO';
        } else {
          NK.director.addScore(300, player.x, player.y - 20);
          message = 'REPARACION > PUNTOS';
        }
        if (message !== 'REPARACION > PUNTOS') spawnSpriteEffect('fx-reprint-burst', 0, player.x, player.y, 96, 0.55, 0, 'front');
        break;
      case 'prism':
        addBuff('prism', 8, { cap: 18, stackSeconds: 3, evolve: true });
        state.prismTimer = 0;
        message = 'PRISMA';
        break;
      case 'pierce':
        message = addBuff('pierce', 10, { cap: 18, stackSeconds: 3.5, evolve: true }) >= 2 ? 'PERFORANTE II' : 'PERFORANTE';
        break;
      case 'aim':
        addBuff('aim', 12);
        message = 'PUNTERIA';
        break;
      case 'drone':
        message = addBuff('drone', 14, { cap: 26, stackSeconds: 4, evolve: true }) >= 2 ? 'ENJAMBRE ALIADO' : 'DRON';
        state.droneFire = 0;
        break;
      case 'laser':
        addBuff('laser', 8);
        state.laserTimer = 0;
        message = 'LASER ORBITAL';
        break;
      case 'chain':
        message = addBuff('chain', 10, { cap: 18, stackSeconds: 3, evolve: true }) >= 2 ? 'CADENA AMPLIADA' : 'CADENA VOLTAICA';
        break;
      case 'magnet':
        addBuff('magnet', 12);
        message = 'IMAN';
        break;
      case 'mirror':
        message = addBuff('mirror', 10, { cap: 18, stackSeconds: 3, evolve: true }) >= 2 ? 'ESPEJO FRACTAL' : 'ESPEJO';
        break;
      case 'overdrive':
        if (state.buffs.overdrive <= 0) state.overdriveFireCounter = 0;
        message = addBuff('overdrive', 8, { cap: 14, stackSeconds: 2.5, evolve: true }) >= 2 ? 'SOBRECARGA DE FORJA' : 'SOBRECARGA';
        break;
      case 'homing':
        addBuff('homing', 10);
        state.missileTimer = 0;
        message = 'MISILES';
        break;
      case 'slow':
        addBuff('slow', 6, { cap: 12, stackSeconds: 2 });
        message = 'CÁMARA LENTA';
        break;
      case 'echo':
        if (state.buffs.echo <= 0) state.echoFireCounter = 0;
        message = addBuff('echo', 8, { cap: 16, stackSeconds: 2.5, evolve: true }) >= 2 ? 'ECO EN FASE' : 'ECO RETARDADO';
        break;
      case 'mycelium':
        message = addBuff('mycelium', 9, { cap: 18, stackSeconds: 3, evolve: true }) >= 2 ? 'RED MICELAR' : 'MICELIO';
        state.myceliumTimer = 0;
        break;
      case 'unstable':
        state.buffs.unstable = 8;
        message = 'INESTABLE: +25% CADENCIA / -15% MOVIMIENTO';
        break;
      case 'knot': {
        const half = state.W * .105;
        for (let i = state.enemyBullets.length - 1; i >= 0; i--) {
          if (Math.abs(state.enemyBullets[i].x - player.x) <= half) state.enemyBullets.splice(i, 1);
        }
        state.beams.push({ x: player.x, width: half * 2, life: .48, maxLife: .48, color: def.color });
        state.shockwaves.push({ x: player.x, y: player.y, r: 16, max: 84, life: .3, maxLife: .3, color: def.color });
        message = 'CORREDOR ABIERTO';
        break;
      }
      case 'mucus':
        { const active = state.buffs.mucus > 0;
        message = addBuff('mucus', 9, { cap: 18, stackSeconds: 2.5, evolve: true }) >= 2 ? 'VELO REFORZADO' : 'VELO MUCOSO';
        if (!active) state.mucusCooldown = 0;
        break;
        }
      case 'decoy': {
        const side = player.x < state.W * .5 ? 1 : -1;
        const rank = addBuff('decoy', 7, { cap: 14, stackSeconds: 3, evolve: true });
        state.decoy = { x: U.clamp(player.x + side * Math.min(190, state.W * .25), 40, state.W - 40), y: Math.max(95, player.y - 24), life: state.buffs.decoy };
        state.decoyTwin = rank >= 2 ? { x: U.clamp(player.x - side * Math.min(150, state.W * .22), 40, state.W - 40), y: Math.max(120, player.y + 24), life: state.buffs.decoy } : null;
        message = rank >= 2 ? 'ECO DOBLE' : 'SEÑUELO DE ECO';
        break;
      }
      case 'branchia':
        message = addBuff('branchia', 9, { cap: 18, stackSeconds: 3, evolve: true }) >= 2 ? 'IMPULSO BRANQUIAL II' : 'IMPULSO BRANQUIAL';
        break;
      case 'thread':
        { const active = state.buffs.thread > 0;
        message = addBuff('thread', 9, { cap: 18, stackSeconds: 3, evolve: true }) >= 2 ? 'TELARANA VIVA' : 'HILO DE TEJEDOR';
        if (!active) state.threadTimer = 0;
        break;
        }
      case 'nacre': {
        const rank = addBuff('nacre', 8, { cap: 16, stackSeconds: 3, evolve: true });
        state.nacreCharges = Math.min(rank >= 2 ? 5 : 3, state.nacreCharges + (rank >= 2 ? 3 : 2));
        message = rank >= 2 ? 'NÁCAR FRACTAL' : 'NUBE DE NÁCAR';
        break;
      }
      case 'sentry':
        { const active = state.buffs.sentry > 0;
        message = addBuff('sentry', 10, { cap: 20, stackSeconds: 3, evolve: true }) >= 2 ? 'VIGÍA EN FASE' : 'SONDA DE VIGÍA';
        if (!active) state.sentryTimer = 0;
        break;
        }
      case 'brood':
        { const active = state.buffs.brood > 0;
        message = addBuff('brood', 10, { cap: 20, stackSeconds: 3, evolve: true }) >= 2 ? 'ECLOSIÓN RÁPIDA' : 'ECLOSIÓN DE COLMENA';
        if (!active) state.broodKills = 0;
        break;
        }
      case 'oracleStep': {
        let bestX = player.x, bestScore = Infinity;
        for (let sample = 1; sample <= 9; sample++) {
          const x = state.W * sample / 10;
          let score = 0;
          for (const b of state.enemyBullets) {
            const dx = x - b.x, dy = player.y - b.y, d2 = dx * dx + dy * dy;
            if (d2 < 210 * 210) score += 1 / Math.max(500, d2);
          }
          if (score < bestScore) { bestScore = score; bestX = x; }
        }
        player.x = bestX;
        player.invuln = Math.max(player.invuln || 0, .52);
        syncLocalPilot(player);
        for (let i = state.enemyBullets.length - 1; i >= 0; i--) {
          const b = state.enemyBullets[i];
          if (U.dist2(bestX, player.y, b.x, b.y) < 110 * 110) state.enemyBullets.splice(i, 1);
        }
        state.shockwaves.push({ x: bestX, y: player.y, r: 16, max: 108, life: .32, maxLife: .32, color: def.color });
        message = 'PASO DE ORÁCULO';
        break;
      }
      case 'synapse':
        { const active = state.buffs.synapse > 0;
        message = addBuff('synapse', 12, { cap: 24, stackSeconds: 3, evolve: true }) >= 2 ? 'RECICLAJE SINÁPTICO II' : 'CHATARRA SINÁPTICA';
        if (!active) state.synapseKills = 0;
        break;
        }
      case 'singularity': {
        const target = nearestTarget(player.x, player.y);
        const sx = target ? target.x : player.x;
        const sy = target ? target.y : player.y - 40;
        spawnSingularity(sx, sy);
        spawnSpriteEffect('fx-singularity', 0, sx, sy, 180, 0.7, 0, 'front');
        message = 'SINGULARIDAD';
        break;
      }
      default:
        break;
    }

    activatePowerSynergies();

    burst(player.x, player.y, 12, def.color, 180, 2.4, 0.5);
    popText(player.x, player.y - 28, message, def.color);
    A.sfxPowerup();
    if (NK.ui && NK.ui.updateHUD) NK.ui.updateHUD();
  }

  function activatePowerSynergies() {
    if (!Array.isArray(state.activeSynergies)) state.activeSynergies = [];
    for (const synergy of NK.POWER_SYNERGIES) {
      if (state.activeSynergies.includes(synergy.key)) continue;
      if (!synergy.pair.every((key) => state.buffs[key] > 0)) continue;
      for (const key of synergy.ranks) state.buffRanks[key] = Math.max(2, state.buffRanks[key] || 0);
      // La combinacion concentra parte de la senal en tiempo, no en dano bruto.
      for (const key of synergy.pair) {
        const cap = key === 'triple' ? 24 : 20;
        state.buffs[key] = Math.min(cap, state.buffs[key] + 2);
      }
      state.activeSynergies.push(synergy.key);
      const cineNow = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
      state.synergyCine = { key: synergy.key, name: synergy.name, until: cineNow + 1200 };
      burst(state.player.x, state.player.y, 20, '#78d8c2', 230, 2.2, .62);
      state.shockwaves.push({ x: state.player.x, y: state.player.y, r: 12, max: 72, life: .3, maxLife: .3, color: '#78d8c2' });
      if (NK.ui) NK.ui.showToast('SINERGIA ECO - ' + synergy.name, 'memory');
    }
  }

  function updatePowerups(dt) {
    const player = state.player;
    // El piloto local caido en co-op no puede absorber poderes desde su nave.
    const collectorOut = !!(state.multiplayerActive && player && player.alive === false);
    const magnet = !collectorOut && state.buffs.magnet > 0;
    for (let i = state.powerups.length - 1; i >= 0; i--) {
      const p = state.powerups[i];
      p.t += dt;
      p.y += p.vy * dt;
      p.x += Math.sin(p.t * 2.2 + p.phase) * 18 * dt;

      if (magnet) {
        const dx = player.x - p.x;
        const dy = player.y - p.y;
        const d = Math.hypot(dx, dy);
        if (d < 320 && d > 1) {
          const pull = 300 * dt;
          p.x += (dx / d) * pull;
          p.y += (dy / d) * pull;
        }
      }

      if (p.y > state.H + 34) {
        state.powerups.splice(i, 1);
        continue;
      }

      const relic = !!p.relicKey;
      const collector = relic && state.multiplayerActive && NK.players
        ? NK.players.alive().find((candidate) => U.dist2(p.x, p.y, candidate.x, candidate.y) < (24 + (candidate.r || 14)) ** 2)
        : (!collectorOut && U.dist2(p.x, p.y, player.x, player.y) < (24 + player.r) ** 2 ? player : null);
      if (collector) {
        if (relic) {
          if (NK.relics) NK.relics.collect(p.relicKey);
          if (state.mode !== 'playing') {
            state.powerups.splice(i, 1);
            return;
          }
        } else {
          state.runPowerupsCollected = (state.runPowerupsCollected || 0) + 1;
          state.contractPowerUsed = true;
          applyPowerup(p.type);
          if (NK.relics) NK.relics.onPowerupCollected();
        }
        state.powerups.splice(i, 1);
      }
    }
  }

  function pullPowerups(x, y, radius, dt) {
    // El campo tractor sigue siendo generico: mueve y descarta pickups sueltos.
    // Solo CARRONERO (id 5) convierte la absorcion en carga de capacitor.
    const boss = state.boss;
    const capacitor = !!(boss && boss.def && boss.def.id === 5);
    for (let i = state.powerups.length - 1; i >= 0; i--) {
      const p = state.powerups[i];
      if (p.relicKey) continue;
      const dx = x - p.x;
      const dy = y - p.y;
      const d = Math.hypot(dx, dy);
      if (d < radius && d > 1) {
        p.x += (dx / d) * 190 * dt;
        p.y += (dy / d) * 190 * dt;
        // CAPACITOR DE CHATARRA: absorber mejora si hay espacio.
        // La primera pieza de un ciclo nuevo reabre la restauracion.
        if (d < 46 && capacitor && boss.charge < boss.chargeMax) {
          if (boss.charge === 0) boss.capacitorRestored = false;
          boss.charge += 1;
          boss.recoveryPowerups.push(p.type);
          burst(p.x, p.y, 5, boss.def.palette.accent || '#d19a62', 100, 1.6, 0.3);
          state.powerups.splice(i, 1);
        } else if (d < 46) {
          burst(p.x, p.y, 5, '#d19a62', 100, 1.6, 0.3);
          state.powerups.splice(i, 1);
        }
      }
    }
  }

  function detonateEMP() {
    for (const b of state.enemyBullets) {
      addParticle(b.x, b.y, U.rand(-80, 80), U.rand(-80, 80), U.rand(0.2, 0.4), 1.8, '#e8e2d2', 0.9, 0);
    }
    state.enemyBullets = [];

    for (let i = state.enemies.length - 1; i >= 0; i--) {
      const e = state.enemies[i];
      e.hp -= 3;
      e.flash = 0.12;
      if (e.hp <= 0) killEnemy(i, true);
    }

    if (NK.bosses && NK.bosses.isHittable()) NK.bosses.damage(10);
    if (state.miniboss) damageMiniBoss(8);

    spawnShockwave(state.player.x, state.player.y, Math.max(state.W, state.H) * 0.8);
    spawnSpriteEffect('fx-emp-pulse', 0, state.player.x, state.player.y, 200, 0.46, 0, 'front');
    state.flash = Math.max(state.flash, 0.8);
    state.shake = Math.max(state.shake, 18);
    popText(state.player.x, state.player.y - 34, 'PULSO EMP!', '#e8e2d2');
    A.sfxEMP();
  }

  /* ---------------- proyectiles ---------------- */
  /* La detonacion del misil de YESCA: el impacto se convierte en un area. */
  function explodeBlast(x, y, radius, damage) {
    const r2 = radius * radius;
    for (let j = state.enemies.length - 1; j >= 0; j--) {
      const e = state.enemies[j];
      if (U.dist2(e.x, e.y, x, y) < r2) {
        e.hp -= damage;
        e.flash = .09;
        if (e.hp <= 0) killEnemy(j, true);
      }
    }
    if (state.miniboss && U.dist2(state.miniboss.x, state.miniboss.y, x, y) < r2) damageMiniBoss(damage);
    if (NK.bosses && NK.bosses.isHittable && NK.bosses.isHittable() && state.boss
      && U.dist2(state.boss.x, state.boss.y, x, y) < (radius + state.boss.r) ** 2) NK.bosses.damage(damage);
    state.shockwaves.push({ x, y, r: 12, max: radius, life: .3, maxLife: .3, color: '#ad7150' });
    burst(x, y, 16, '#ad7150', 210, 2.5, .45);
  }

  function updateBullets(dt) {
    for (let i = state.bullets.length - 1; i >= 0; i--) {
      const b = state.bullets[i];

      if (b.delay > 0) {
        b.delay = Math.max(0, b.delay - dt);
        continue;
      }

      if (b.homing) {
        const target = nearestTarget(b.x, b.y);
        if (target) {
          const speed = Math.max(560, Math.hypot(b.vx, b.vy));
          const desired = Math.atan2(target.y - b.y, target.x - b.x);
          const current = Math.atan2(b.vy, b.vx);
          let diff = desired - current;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          const angle = current + U.clamp(diff, -5 * dt, 5 * dt);
          b.vx = Math.cos(angle) * speed;
          b.vy = Math.sin(angle) * speed;
        }
        b.homingLife -= dt;
        if (b.homingLife <= 0) b.homing = false;
        addParticle(b.x, b.y + 4, U.rand(-18, 18), U.rand(40, 100), 0.22, 1.8, '#d19a62', 0.9, 0);
      } else if (b.aim) {
        const target = nearestTarget(b.x, b.y);
        if (target) {
          const speed = Math.hypot(b.vx, b.vy);
          const desired = Math.atan2(target.y - b.y, target.x - b.x);
          const current = Math.atan2(b.vy, b.vx);
          let diff = desired - current;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          const angle = current + U.clamp(diff, -2.2 * dt, 2.2 * dt);
          b.vx = Math.cos(angle) * speed;
          b.vy = Math.sin(angle) * speed;
        }
      }

      b.x += b.vx * dt;
      b.y += b.vy * dt;

      if (b.y < -28 || b.y > state.H + 28 || b.x < -24 || b.x > state.W + 24) {
        state.bullets.splice(i, 1);
        continue;
      }

      if (NK.bosses && NK.bosses.hitTest && NK.bosses.hitTest(b)) {
        const damage = b.damage || 1;
        NK.bosses.damage(damage, b);
        addEcoCharge(0.8);
        bumpCombo(1);
        addImpactSprite(b.x, b.y, 1, 7, .19);
        burst(b.x, b.y, 4, '#ffffff', 140, 1.8, 0.25);
        burst(b.x, b.y, 3, '#d19a62', 120, 2, 0.3);
        if (b.blast) explodeBlast(b.x, b.y, 78, damage);
        state.bullets.splice(i, 1);
        continue;
      }

      if (state.miniboss && U.dist2(state.miniboss.x, state.miniboss.y, b.x, b.y) < (state.miniboss.r + (b.r || 3)) ** 2) {
        damageMiniBoss(b.damage || 1);
        addImpactSprite(b.x, b.y, 0, 6, .16);
        if (b.pierce > 0) { b.pierce -= 1; if (!b.siege) b.damage = Math.max(1, Math.floor((b.damage || 1) * .8)); }
        else state.bullets.splice(i, 1);
        continue;
      }

      // Rocas de escoria: armadura ablativa, un impacto vale un punto de hp
      // (el dano de la bala no se aplica: la roca se abre a golpes).
      let rockHit = false;
      for (let k = state.bossRocks.length - 1; k >= 0; k--) {
        const rock = state.bossRocks[k];
        if (rock.destroyed || rock.expiring) continue;
        if (b.hitTargets && b.hitTargets.has(rock.uid)) continue;
        const rr = rock.r + (b.r || 3);
        if (U.dist2(rock.x, rock.y, b.x, b.y) < rr * rr) {
          if (b.hitTargets) b.hitTargets.add(rock.uid);
          rock.hp -= 1;
          rock.flash = 0.09;
          addImpactSprite(b.x, b.y, 1, 6, .16);
          burst(b.x, b.y, 4, '#d19a62', 130, 2, 0.25);
          if (rock.hp <= 0) destroyRock(rock, 'destroy');
          if (b.pierce > 0) {
            b.pierce -= 1;
            if (!b.siege) b.damage = Math.max(1, Math.floor((b.damage || 1) * .8));
          } else {
            state.bullets.splice(i, 1);
            rockHit = true;
          }
          break;
        }
      }
      if (rockHit) continue;

      let removed = false;
      for (let j = state.enemies.length - 1; j >= 0; j--) {
        const e = state.enemies[j];
        if (b.hitTargets && b.hitTargets.has(e.uid)) continue;
        const rr = e.r + b.r;
        if (U.dist2(e.x, e.y, b.x, b.y) < rr * rr) {
          if (b.hitTargets) b.hitTargets.add(e.uid);
          const damage = b.damage || 1;
          e.hp -= damage;
          if (b.blast) explodeBlast(b.x, b.y, 78, damage);
          e.flash = 0.09;
          addImpactSprite(b.x, b.y, 0, 5, .15);
          burst(b.x, b.y, 4, '#ffffff', 130, 1.7, 0.25);
          burst(b.x, b.y, 3, NK.ENEMY_TYPES[e.type] ? NK.ENEMY_TYPES[e.type].color : '#d19a62', 100, 2, 0.3);

          if (state.buffs.chain > 0) {
            let chained = 0;
            const chainLimit = (state.buffRanks.chain >= 2 ? 4 : 2) + (fusionActive('nacar-hilo') ? 2 : 0);
            const chainRadius = (state.buffRanks.chain >= 2 ? 210 : 160) + (fusionActive('nacar-hilo') ? 40 : 0);
            for (let k = state.enemies.length - 1; k >= 0 && chained < chainLimit; k--) {
              const other = state.enemies[k];
              if (other === e) continue;
              if (U.dist2(e.x, e.y, other.x, other.y) < chainRadius * chainRadius) {
                other.hp -= 1;
                other.flash = 0.08;
                addArc(e.x, e.y, other.x, other.y, '#c66c68');
                chained++;
                if (other.hp <= 0) killEnemy(k, true);
              }
            }
          }

          if (e.hp <= 0) killEnemy(j, true);

          if (b.pierce > 0) {
            b.pierce -= 1;
            if (!b.siege) b.damage = Math.max(1, Math.floor(b.damage * 0.8));
          } else {
            state.bullets.splice(i, 1);
            removed = true;
          }
          break;
        }
      }
      if (removed) continue;
    }
  }

  function maxEnemyBullets() {
    return MAX_ENEMY_BULLETS;
  }

  // Tope duro: descarta los proyectiles mas recientes. Los que ya estan en
  // pantalla conservan su trayectoria y el juego nunca se congela.
  function capEnemyBullets() {
    const list = state.enemyBullets;
    if (!list) return 0;
    let dropped = 0;
    while (list.length > MAX_ENEMY_BULLETS) { list.pop(); dropped += 1; }
    return dropped;
  }

  // Baja un proyectil sin mover el resto del array (swap-and-pop).
  function removeEnemyBulletAt(index) {
    const list = state.enemyBullets;
    const last = list.pop();
    if (index < list.length) list[index] = last;
  }

  function updateEnemyBullets(dt) {
    const sdt = dt * state.slowFactor;
    capEnemyBullets();
    for (let i = state.enemyBullets.length - 1; i >= 0; i--) {
      const b = state.enemyBullets[i];
      // El array puede haberse vaciado o reasignado DENTRO del bucle (purga
      // de 200 roces, muerte CERO con RELEE, onda de ROMPEOLAS): protege el acceso.
      if (!b) continue;

      if (b.homing > 0) {
        const speed = Math.hypot(b.vx, b.vy);
        const targetX = b.mirror ? state.W - state.player.x : state.player.x;
        const desired = Math.atan2(state.player.y - b.y, targetX - b.x);
        const current = Math.atan2(b.vy, b.vx);
        let diff = desired - current;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        const angle = current + U.clamp(diff, -2.2 * sdt, 2.2 * sdt);
        b.vx = Math.cos(angle) * speed;
        b.vy = Math.sin(angle) * speed;
        b.homing -= sdt;
        // Estela determinista y barata: una particula cada 0.07 s (aprox. cada
        // 4 frames a 60 fps) en vez de una moneda al aire por frame.
        b.trailClock = (b.trailClock || 0) + sdt;
        if (b.trailClock >= 0.07) {
          b.trailClock -= 0.07;
          addParticle(b.x, b.y, U.rand(-16, 16), U.rand(-16, 16), 0.28, 1.5, '#d19a62', 0.9, 0);
        }
      }

      const imprintSlow = state.pilotImprint === 'vigia' && state.focus && state.player
        && U.dist2(b.x, b.y, state.player.x, state.player.y) <= 150 * 150 ? .85 : 1;
      // Danmaku core: aceleracion/deceleracion suave y onda lateral sin alloc.
      if (b.accel) {
        const sp = Math.hypot(b.vx, b.vy);
        if (sp > 0.001) {
          const next = Math.max(30, sp + b.accel * sdt);
          const k = next / sp;
          b.vx *= k;
          b.vy *= k;
        }
      }
      let stepX = b.vx * sdt * imprintSlow;
      let stepY = b.vy * sdt * imprintSlow;
      if (b.waveAmp) {
        const wt = (b.waveT || 0) + sdt * (b.waveFreq || 1);
        b.waveT = wt;
        const prev = b.waveDisp || 0;
        const disp = Math.sin(wt + (b.wavePhase || 0)) * b.waveAmp;
        b.waveDisp = disp;
        const delta = disp - prev;
        const baseSpeed = Math.hypot(b.vx, b.vy) || 1;
        stepX += (-b.vy / baseSpeed) * delta * imprintSlow;
        stepY += (b.vx / baseSpeed) * delta * imprintSlow;
      }
      b.x += stepX;
      b.y += stepY;

      if (b.x < -40 || b.x > state.W + 40 || b.y < -40 || b.y > state.H + 40) {
        removeEnemyBulletAt(i);
        continue;
      }

      // CAPSULA DE DIVISION RETARDADA: aviso lento que se abre en abanico o
      // anillo pequeno tras splitAt. Los hijos se anaden al final del array y
      // el recorrido es descendente, asi que no se procesan en el mismo frame.
      if (b.splitAt > 0) {
        b.splitAt -= sdt;
        if (b.splitAt <= 0) {
          const total = Math.max(2, Math.min(16, Math.round(b.splitCount || 6)));
          const base = Number.isFinite(b.splitBase) ? b.splitBase : Math.atan2(b.vy, b.vx);
          const arc = Number.isFinite(b.splitArc) ? b.splitArc : Math.PI * 1.4;
          const speed = Math.max(40, Number(b.splitSpeed) || 150);
          const mode = b.splitMode || 'fan';
          for (let k = 0; k < total; k++) {
            const a = mode === 'ring'
              ? base + (k / total) * Math.PI * 2
              : base + (total === 1 ? 0 : (k - (total - 1) / 2) * (arc / (total - 1)));
            state.enemyBullets.push({
              x: b.x, y: b.y,
              vx: Math.cos(a) * speed, vy: Math.sin(a) * speed,
              r: 4, tone: b.tone || 2, color: b.color, tag: 'division',
              family: b.family || 'capsula_fragmento',
            });
          }
          // Los hijos recien anadidos no pueden desbordar el tope.
          capEnemyBullets();
          burst(b.x, b.y, 6, b.color || '#c8bda9', 110, 1.6, .30);
          A.sfxEnemyShoot();
          removeEnemyBulletAt(i);
          continue;
        }
      }

      // ESTELA SOLIDA (DASH + ESCUDO): micro-escudo de 1.5 s que borra hasta 3 balas.
      const msB = state.modStats || null;
      const purgePilot = localPilot() || state.player;
      if (state.mode === 'playing' && purgePilot && state.synergyEstelaTimer > 0 && state.synergyEstelaCharges > 0) {
        const estelaR = (purgePilot.r || 14) + 26 + (b.r || 4);
        if (U.dist2(b.x, b.y, purgePilot.x, purgePilot.y) <= estelaR * estelaR) {
          removeEnemyBulletAt(i);
          state.synergyEstelaCharges -= 1;
          burst(b.x, b.y, 2, '#78d8c2', 80, 1.2, 0.2);
          continue;
        }
      }

      // PROTOCOLO DE PURGA: manipulacion pura de balas (0 bono de dano al arma).
      // Evapora balas dentro del halo unico de ECO, en el haz enlazado Co-op
      // (Purga Sincronizada), empuja capsulas de COLMENA antes de fragmentarse
      // y ralentiza las balas del borde.
      if (state.mode === 'playing' && state.ecoPurgeTimer > 0 && purgePilot) {
        const purgeR = state.ecoPurgeRadius || 118;
        const slowR = purgeR + 52;
        const pd2 = U.dist2(b.x, b.y, purgePilot.x, purgePilot.y);
        if (b.capsule && pd2 <= (purgeR + 75) * (purgeR + 75)) {
          const d = Math.max(1, Math.sqrt(pd2));
          const nx = (b.x - purgePilot.x) / d;
          const ny = (b.y - purgePilot.y) / d;
          b.vx = (b.vx || 0) + nx * 190 * Math.max(dt, 0.016);
          b.vy = (b.vy || 0) + ny * 190 * Math.max(dt, 0.016);
          b.purgePushed = true;
          continue;
        }
        let evaporated = pd2 <= purgeR * purgeR;
        if (!evaporated && state.coopPurgeLinked) {
          const partner = liveCoopPartner();
          if (partner) {
            const ax = purgePilot.x;
            const ay = purgePilot.y;
            const dx = partner.x - ax;
            const dy = partner.y - ay;
            const len2 = dx * dx + dy * dy;
            let tSeg = len2 > 0.0001 ? ((b.x - ax) * dx + (b.y - ay) * dy) / len2 : 0;
            if (tSeg < 0) tSeg = 0;
            else if (tSeg > 1) tSeg = 1;
            const cx = ax + dx * tSeg;
            const cy = ay + dy * tSeg;
            const beamR = 22 + (b.r || 4);
            const segD2 = (b.x - cx) * (b.x - cx) + (b.y - cy) * (b.y - cy);
            if (segD2 <= beamR * beamR) evaporated = true;
          }
        }
        if (evaporated) {
          const bx = b.x;
          const by = b.y;
          removeEnemyBulletAt(i);
          state.ecoPurgeCleared = (state.ecoPurgeCleared || 0) + 1;
          if (msB && msB.synergyResonancia && state.ecoPurgeCleared % 10 === 0) {
            state.synergyResonanciaAcc = Math.min(50, (state.synergyResonanciaAcc || 0) + 10);
          }
          bumpCombo(1);
          if (NK.director && NK.director.addScore) NK.director.addScore(25);
          burst(bx, by, 2, '#78d8c2', 85, 1.3, 0.22);
          continue;
        } else if (pd2 <= slowR * slowR && !b.purgeSlowed) {
          const edgeSlow = msB ? msB.purgeEdgeSlowMult : 0.65;
          b.vx = (b.vx || 0) * edgeSlow;
          b.vy = (b.vy || 0) * edgeSlow;
          b.purgeSlowed = true;
        }
      }

      // EVASION PERFECTA: durante la ventana de 100 ms tras iniciar dash,
      // cualquier bala enemiga dentro de <= player.r activa el pulso (max 1 por dash).
      if (state.mode === 'playing' && state.player && state.player.perfectDodgeWindow > 0 && !state.player.perfectDodgeUsed) {
        const pr = state.player.r || 14;
        if (U.dist2(b.x, b.y, state.player.x, state.player.y) <= pr * pr) {
          triggerPerfectDodge(state.player);
        }
      }

      // GRAZE: pasar rozando un proyectil sin que te toque es la habilidad que
      // mas rinde. Suma puntos, multiplica la puntuacion y carga la purga.
      if (state.mode === 'playing' && !b.grazed && state.player) {
        const hitR = state.player.r + (b.r || 5);
        // BRÚJULA: la ventana de roce es mas ancha. Es la nave de quien esta aprendiendo.
        // BRÚJULA: en FOCO la ventana de roce se abre un 50% mas.
        const relicGraze = NK.relics ? NK.relics.grazeMultiplier(state.focus) : 1;
        const ventana = (state.ship && state.ship.grazeWindow ? state.ship.grazeWindow : 22) * (state.focus ? 1.5 * relicGraze : 1);
        const lpGraze = localPilot();
        const criticalHullGraze = ((lpGraze && lpGraze.lives === 1) || state.player.lives === 1) ? 1.20 : 1;
        const modGrazeMult = (msB ? msB.grazeRadiusMult : 1) * (state.focus && msB ? msB.focusGrazeMult : 1);
        const grazeR = (hitR + ventana) * criticalHullGraze * modGrazeMult;
        const d2 = U.dist2(b.x, b.y, state.player.x, state.player.y);
        if (d2 < grazeR * grazeR && d2 > hitR * hitR * .55) {
          b.grazed = true;
          // En FOCO el roce vale doble: acercar la nave al proyectil renta.
          state.graze = (state.graze || 0) + (state.focus ? 2 : 1);
          if (msB && msB.synergyInercia) {
            state.synergyInerciaGraze = (state.synergyInerciaGraze || 0) + 1;
            if (state.synergyInerciaGraze % 6 === 0) state.dodgeCooldown = 0;
          }
          if (NK.relics) NK.relics.onGraze(state.focus ? 2 : 1);
          if (state.pilotImprint === 'carronera') {
            state.imprintGraze = (state.imprintGraze || 0) + 1;
            if (state.imprintGraze % 5 === 0 && NK.save && NK.save.addScrap) NK.save.addScrap(1);
          }
          state.grazeFlash = .25;
          addEcoCharge(3.0, true);
          bumpCombo(state.focus ? 2 : 1);
          A.sfxGraze(state.combo);
          spawnSpriteEffect('fx-graze-spark', 0, b.x, b.y, 24, 0.18, 0, 'front');
          if (NK.ui && NK.ui.updateHUD && state.graze % 5 === 0) NK.ui.updateHUD();
          NK.entities.burst(b.x, b.y, 2, '#78d8c2', 90, 1.2, .3);
          if (state.graze % 60 === 0) {
            // Cada 60 roces: un escudo extra o la purga de pantalla.
            if (state.player.shield < state.maxShield) {
              state.player.shield += 1;
              A.sfxGrazeShield();
              if (NK.ui) NK.ui.showToast('GRAZE - ESCUDO REFORJADO', 'loot');
            } else {
              state.purgeReady = true;
              A.sfxGrazePurge();
              if (NK.ui) NK.ui.showToast('GRAZE - PURGA CARGADA', 'loot');
            }
          }
          if (state.graze % 200 === 0) {
            // La purga: la camara se limpia sola de proyectiles.
            const cleared = state.enemyBullets.length;
            state.enemyBullets.length = 0;
            state.purgeReady = false;
            spawnSpriteEffect('effect-purge', 0, state.player.x, state.player.y, 128, 0.42, 0, 'front');
            state.flash = Math.max(state.flash, .5);
            A.sfxPurge();
            if (NK.ui) NK.ui.showToast('PURGA - ' + cleared + ' PROYECTILES BORRADOS', 'memory');
            // El array se ha vaciado DENTRO del bucle que lo recorre: seguir
            // iterando daria b === undefined y b.homing lanzaria TypeError.
            break;
          }
        }
      }

      if (state.mode === 'playing') {
        let hit = false;
        for (const player of livePilots()) {
          if (pilotInvuln(player) > 0) continue;
          const rr = b.r + playerCoreHitRadius(player);
          if (U.dist2(b.x, b.y, player.x, player.y) >= rr * rr) continue;
          if (player === localPilot() && state.buffs.nacre > 0 && state.nacreCharges > 0) {
            removeEnemyBulletAt(i);
            state.nacreCharges -= 1;
            const angle = -Math.PI / 2 + U.rand(-.12, .12);
            state.bullets.push({ x: player.x, y: player.y - 8, vx: Math.cos(angle) * 280, vy: Math.sin(angle) * 420, r: 3.4, damage: 10, color: '#d4d1c4', homing: true, homingLife: 1.3 });
            burst(player.x, player.y, 4, '#d4d1c4', 90, 1.5, .22);
          } else {
            removeEnemyBulletAt(i);
            damagePilot(player, b.tag ? b.tag : (b.homing ? 'misil' : 'proyectil'), { x: b.x, y: b.y });
          }
          hit = true;
          break;
        }
        if (hit) continue;
      }
    }
  }

  /* ---------------- laseres y efectos ---------------- */
  function spawnBossBeam(x, width, charge, active, sweep, scarDuration, widthEnd) {
    state.bossBeams.push({
      x,
      width,
      // Haz que se estrecha: la anchura inicial se conserva para el dibujo y la
      // colision se recalcula por frame hasta width1.
      width0: width,
      width1: Number.isFinite(widthEnd) ? Math.min(width, Math.max(4, widthEnd)) : width,
      charge,
      active,
      // Un haz que barre: durante la descarga avanza lateralmente y denies
      // espacio en movimiento, no una columna quieta.
      sweep: sweep || 0,
      time: 0,
      // Cola de 0,08 s: el haz se apaga visualmente, sin volver al contorno.
      life: charge + active + 0.08,
      hit: false,
      // TALADRO: al apagarse el haz deja una cicatriz termica que sigue
      // quemando un rato. La franja reservada se reescribe al nacer la cicatriz.
      scarDuration: scarDuration == null ? 2.4 : scarDuration,
      scarSpawned: false,
      stripRef: null,
    });
    A.sfxBeamCharge();
  }

  function spawnCalibrationLine(x, y, angle, length, charge, active, width, willFire, volley, rotate) {
    state.calibrationLines.push({
      x, y, angle, length, width,
      endX: x + Math.cos(angle) * length,
      endY: y + Math.sin(angle) * length,
      charge, active,
      time: 0,
      life: charge + active + 0.15,
      willFire,
      fired: false,
      rotate: rotate || 0,
      // Volley compartido: toda la descarga puede tocar una sola vez.
      volley: volley || { hit: false },
    });
    A.sfxBeamCharge();
  }

  function pointSegmentDistance(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1, dy = y2 - y1;
    const len2 = dx * dx + dy * dy;
    if (len2 === 0) return Math.hypot(px - x1, py - y1);
    let t = ((px - x1) * dx + (py - y1) * dy) / len2;
    t = Math.max(0, Math.min(1, t));
    return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
  }

  function updateBossBeams(dt) {
    for (let i = state.bossBeams.length - 1; i >= 0; i--) {
      const beam = state.bossBeams[i];
      beam.time += dt;
      // El barrido se evalua como segmento [prevX, beam.x]: a dt=0.04 y 300
      // px/s el haz avanza 12 px y no puede saltarse al piloto.
      const prevX = beam.x;
      const firing = beam.time >= beam.charge && beam.time <= beam.charge + beam.active;
      // Carga y disparo son eventos distintos: el aviso ya sono al nacer.
      if (firing && !beam.firedSound) { beam.firedSound = true; A.sfxBeam(); }
      if (firing && beam.width1 != null && beam.width1 !== beam.width0) {
        const progress = U.clamp((beam.time - beam.charge) / Math.max(0.01, beam.active), 0, 1);
        beam.width = beam.width0 + (beam.width1 - beam.width0) * progress;
      }
      if (firing && beam.sweep) beam.x += beam.sweep * dt;
      if (firing && state.mode === 'playing') {
        const fromX = Math.min(prevX, beam.x);
        const toX = Math.max(prevX, beam.x);
        for (const player of livePilots()) {
          if (pilotInvuln(player) > 0) continue;
          const half = beam.width / 2 + hitRadiusFor(player) * 0.6;
          if (player.x > fromX - half && player.x < toX + half) {
            damagePilot(player, 'haz', { x: beam.x, y: player.y });
          }
        }
      }
      if (!beam.scarSpawned && beam.time >= beam.charge + beam.active) spawnScar(beam);
      if (beam.time >= beam.life) state.bossBeams.splice(i, 1);
    }
  }

  /* TALADRO: la cicatriz nace una sola vez, cuando el haz termina de descargar.
     Reutiliza la franja ya reservada para que dibujo y dano no se desincronicen. */
  function spawnScar(beam) {
    beam.scarSpawned = true;
    const born = state.time;
    const scar = {
      x: beam.x,
      halfWidth: beam.width / 2,
      born,
      until: born + beam.scarDuration,
      hit: false,
      hitPlayers: new Set(),
      stripRef: beam.stripRef || null,
    };
    if (scar.stripRef) {
      scar.stripRef.center = scar.x;
      scar.stripRef.halfWidth = scar.halfWidth;
      scar.stripRef.until = scar.until;
    }
    state.bossScars.push(scar);
  }

  function updateBossScars() {
    for (let i = state.bossScars.length - 1; i >= 0; i--) {
      const scar = state.bossScars[i];
      if (scar.cooling) {
        if (state.time >= scar.coolingUntil) state.bossScars.splice(i, 1);
        continue;
      }
      if (state.time > scar.until) { state.bossScars.splice(i, 1); continue; }
      if (state.mode !== 'playing') continue;
      if (!scar.hitPlayers) scar.hitPlayers = new Set();
      for (const player of livePilots()) {
        if (scar.hitPlayers.has(player.id) || pilotInvuln(player) > 0) continue;
        if (Math.abs(player.x - scar.x) < scar.halfWidth + hitRadiusFor(player) * 0.6) {
          scar.hitPlayers.add(player.id);
          scar.hit = true;
          damagePilot(player, 'cicatriz', { x: scar.x, y: player.y });
        }
      }
    }
  }

  function updateCalibrationLines(dt) {
    for (let i = state.calibrationLines.length - 1; i >= 0; i--) {
      const line = state.calibrationLines[i];
      line.time += dt;
      const charging = line.time < line.charge;
      // Durante el aviso el abanico puede girar: la linea que va a disparar
      // no esta donde estaba al empezar la cuenta atras.
      if (charging && line.rotate) {
        line.angle += line.rotate * dt;
        line.endX = line.x + Math.cos(line.angle) * line.length;
        line.endY = line.y + Math.sin(line.angle) * line.length;
      }
      const firing = line.time >= line.charge && line.time <= line.charge + line.active && line.willFire && !line.fired;
      if (firing && !line.soundPlayed) { line.soundPlayed = true; A.sfxBeam(); }

      if (firing && state.mode === 'playing') {
        if (!line.volley.hitPlayers) line.volley.hitPlayers = new Set();
        for (const player of livePilots()) {
          if (line.volley.hitPlayers.has(player.id) || pilotInvuln(player) > 0) continue;
          const d = pointSegmentDistance(player.x, player.y, line.x, line.y, line.endX, line.endY);
          if (d < line.width / 2 + hitRadiusFor(player) * 0.6) {
            damagePilot(player, 'calibracion', { x: line.x, y: line.y });
            line.fired = true;
            line.volley.hitPlayers.add(player.id);
            line.volley.hit = true;
          }
        }
      }

      if (line.time >= line.life) state.calibrationLines.splice(i, 1);
    }
  }

  function updateBossCysts(dt) {
    if (state.mode !== 'playing') return;
    for (let i = state.bossCysts.length - 1; i >= 0; i--) {
      const c = state.bossCysts[i];
      if (!c.alive) { state.bossCysts.splice(i, 1); continue; }
      c.hatch -= dt;
      // Colision con disparos del jugador: destruye el panal antes de que eclosione
      for (let b = state.bullets.length - 1; b >= 0; b--) {
        const bullet = state.bullets[b];
        if (U.dist2(bullet.x, bullet.y, c.x, c.y) < (c.r + bullet.r) * (c.r + bullet.r)) {
          c.alive = false;
          state.bullets.splice(b, 1);
          NK.entities.burst(c.x, c.y, 8, '#c66c68', 140, 2, 0.4);
          break;
        }
      }
      if (c.hatch <= 0) {
        c.alive = false;
        if (c.burstCount > 0) {
          const count = Math.min(12, Math.max(1, Math.floor(c.burstCount)));
          const speed = Math.max(80, Number(c.burstSpeed) || 140);
          for (let shot = 0; shot < count; shot++) {
            const angle = Math.PI * (0.2 + 0.6 * (shot + 0.5) / count);
            state.enemyBullets.push({
              x: c.x, y: c.y,
              vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
              r: 4.5, tone: 1, color: '#c66c68', tag: 'cyst-burst', family: 'espora_alveolo',
            });
          }
        } else {
          NK.entities.spawnEnemy('grunt', { x: c.x, y: c.y });
          NK.entities.spawnEnemy('weaver', { x: c.x + 12, y: c.y });
        }
        NK.entities.burst(c.x, c.y, 10, '#c66c68', 160, 2, 0.5);
      }
    }
  }

  /* TALADRO: rocas de escoria. Dano normalizado a 1 por impacto (armadura
     ablativa); fractura natural entre 58 % y 62 % de la altura; tope global de
     esquirlas para que ocho rocas no saturen la pantalla. */
  const ROCK_SHARD_CAP = 24;

  function shardRoom() {
    let n = 0;
    for (const b of state.enemyBullets) if (b.tag === 'esquirla') n += 1;
    return Math.max(0, ROCK_SHARD_CAP - n);
  }

  function spawnRockShards(rock, kind) {
    const count = kind === 'expire' ? rock.expireShards : rock.shards;
    const speed = kind === 'expire' ? rock.expireSpeed : rock.shardSpeed;
    const total = Math.min(count || 0, shardRoom());
    for (let s = 0; s < total; s++) {
      // Al expirar, las esquirlas caen; al romperse a proposito, salen en cruz.
      const a = kind === 'expire'
        ? Math.PI * (0.15 + (s + 0.5) / Math.max(total, 1) * 0.7)
        : (s / Math.max(total, 1)) * Math.PI * 2 + 0.3;
      state.enemyBullets.push({
        x: rock.x, y: rock.y,
        vx: Math.cos(a) * speed, vy: Math.sin(a) * speed,
        r: 4, tone: 1, color: '#c66c68', tag: 'esquirla', family: 'capsula_fragmento',
        life: rock.shardLife,
      });
    }
  }

  function destroyRock(rock, kind) {
    if (rock.destroyed) return;
    rock.destroyed = true;
    rock.deathKind = kind;
    rock.hp = 0;
    rock.shatterTimer = 0.22;
    spawnRockShards(rock, kind);
    NK.entities.burst(rock.x, rock.y, 8, '#c66c68', 150, 2, 0.4);
    const index = state.bossRocks.indexOf(rock);
    if (index >= 0) state.bossRocks.splice(index, 1);
  }

  function updateBossRocks(dt) {
    if (state.mode !== 'playing') return;
    for (let i = state.bossRocks.length - 1; i >= 0; i--) {
      const r = state.bossRocks[i];
      if (r.destroyed) continue;
      if (r.flash > 0) r.flash = Math.max(0, r.flash - dt);
      if (r.expiring) {
        r.expireTimer -= dt;
        if (r.expireTimer <= 0) destroyRock(r, 'expire');
        continue;
      }
      r.x += r.vx * dt;
      r.y += r.vy * dt;
      r.timer -= dt;
      if (r.timer <= 0 || r.y >= r.fractureY) {
        // Aviso critico de 0.4 s: la roca se detiene justo donde va a fragmentar.
        r.y = r.fractureY;
        r.vx = 0; r.vy = 0;
        r.hp = Math.min(r.hp, 1);
        r.expiring = true;
        r.expireTimer = 0.4;
      }
    }
  }

  function updateBossHooks(dt) {
    if (state.mode !== 'playing') return;
    for (let i = state.bossHooks.length - 1; i >= 0; i--) {
      const h = state.bossHooks[i];
      h.life -= dt;
      if (!h.active) {
        h.charge -= dt;
        if (h.charge <= 0) {
          h.active = true;
          const dx = h.tx - h.x;
          const dy = h.ty - h.y;
          const dist = Math.hypot(dx, dy) || 1;
          h.vx = (dx / dist) * 110;
          h.vy = (dy / dist) * 110;
        }
      } else {
        h.x += h.vx * dt;
        h.y += h.vy * dt;
        if (!h.hitPlayers) h.hitPlayers = new Set();
        for (const player of livePilots()) {
          const pr = player.r;
          if (h.hitPlayers.has(player.id) || pilotInvuln(player) > 0) continue;
          if (U.dist2(h.x, h.y, player.x, player.y) < (h.r + pr) * (h.r + pr)) {
            h.hitPlayers.add(player.id);
            h.hit = true;
            // Golpe real: el dano pasa por el sistema habitual (escudo/vida/invuln).
            damagePilot(player, 'scent_mark', { x: h.x, y: h.y });
            player.vx = h.vx * 0.5;
            player.vy = h.vy * 0.5;
            if (player === localPilot()) state.dodgeCooldown = Math.max(state.dodgeCooldown, 1.5);
            burst(h.x, h.y, 10, '#d19a62', 160, 2, 0.4);
          }
        }
      }
      if (h.life <= 0) state.bossHooks.splice(i, 1);
    }
  }

  function updateBossWalls(dt) {
    if (state.mode !== 'playing') return;
    for (let i = state.bossWalls.length - 1; i >= 0; i--) {
      const w = state.bossWalls[i];
      // Raices: sellan un carril entero y hacen dano al contacto. No bloquean
      // balas ni usan escotilla; el carril libre lo garantiza hazardAllowsLane.
      if (w.kind === 'root') {
        if (!w.active) {
          w.hatch -= dt;
          if (w.hatch <= 0) w.active = true;
          continue;
        }
        w.life -= dt;
        if (w.life > 0) {
          for (const player of livePilots()) {
            if (pilotInvuln(player) <= 0 && Math.abs(player.x - w.x) < w.width / 2) {
              damagePilot(player, 'raiz', { x: player.x, y: player.y });
            }
          }
        } else {
          w.fade = (Number.isFinite(w.fade) ? w.fade : 0.4) - dt;
          if (w.fade <= 0) state.bossWalls.splice(i, 1);
        }
        continue;
      }
      // Barrido de borde: hace dano al contacto como un contorno en el borde.
      if (w.kind === 'edge') {
        if (!w.active) {
          if (w.hatch === undefined && w.tell !== undefined) w.hatch = w.tell;
          w.hatch -= dt;
          if (w.hatch <= 0) w.active = true;
          continue;
        }
        w.life -= dt;
        if (w.life > 0) {
          for (const player of livePilots()) {
            const inEdge = (w.side === 'left' && player.x < w.width)
              || (w.side === 'right' && player.x > state.W - w.width)
              || (w.side === 'bottom' && player.y > state.H - w.width);
            if (inEdge && pilotInvuln(player) <= 0) {
              damagePilot(player, 'borde', { x: player.x, y: player.y });
            }
          }
        } else {
          w.fade = (Number.isFinite(w.fade) ? w.fade : 0.4) - dt;
          if (w.fade <= 0) state.bossWalls.splice(i, 1);
        }
        continue;
      }
      if (!w.active) {
        w.hatch -= dt;
        if (w.hatch <= 0) w.active = true;
      } else {
        w.life -= dt;
        // Columna de contacto: hiere fuera de la escotilla y deja pasar los disparos.
        for (const player of livePilots()) {
          if (pilotInvuln(player) > 0 || Math.abs(player.x - w.x) >= w.width / 2) continue;
          const inGap = Math.abs(player.x - w.gapX) < w.width / 4;
          if (!inGap) damagePilot(player, 'muro', { x: player.x, y: player.y });
        }
        if (w.life <= 0) state.bossWalls.splice(i, 1);
      }
    }
  }

  function updateBossTentacles(dt) {
    const boss = state.boss;
    if (!boss || state.mode !== 'playing') return;
    for (let i = state.bossTentacles.length - 1; i >= 0; i--) {
      const t = state.bossTentacles[i];
      t.t += dt;
      t.life -= dt;
      if (t.t < 0) continue;
      const progress = Math.min(1, t.t / 2.5);
      const side = t.side;
      const x = side < 0 ? 40 : state.W - 40;
      const radius = 120 * (1 - progress * 0.5);
      const y = boss.y + Math.sin(progress * Math.PI) * 60;
      // Dano si el jugador esta dentro del tentaculo
      for (const player of livePilots()) {
        if (pilotInvuln(player) <= 0 && U.dist2(player.x, player.y, x, y) < radius * radius * 0.45) {
          damagePilot(player, 'tentaculo', { x, y });
        }
      }
      if (t.life <= 0) state.bossTentacles.splice(i, 1);
    }
  }

  /* ---------------- cobertura de peligro ---------------- */
  /* Registro de que zonas ocupa ahora mismo un ataque. Sirve para garantizar
     que siempre queda un corredor libre: ningun ataque puede cerrar la pantalla. */
  const hazardCorridor = () => 110;

  function hazardReset() {
    state.hazard = { lanes: [], strips: [] };
    state.bossScars = [];
    state.bossRocks = [];
    if (state.boss) state.boss.spiralSeam = null;
  }

  function hazardPrune() {
    const hazard = state.hazard;
    hazard.lanes = hazard.lanes.filter((lane) => lane.until > state.time);
    hazard.strips = hazard.strips.filter((strip) => strip.until > state.time);
  }

  // Registra un carril de tres bloqueado durante `duration` segundos.
  function hazardClaimLane(lane, duration) {
    state.hazard.lanes.push({ lane, until: state.time + duration });
  }

  // Registra una franja vertical [center, halfWidth] bloqueada.
  function hazardClaimStrip(center, halfWidth, duration) {
    const strip = { center, halfWidth, until: state.time + duration };
    state.hazard.strips.push(strip);
    return strip;
  }

  // Ancho maximo de una franja para que al menos quede el corredor minimo.
  // 48 px es el margen de casco reservado a cada lado del corredor.
  function hazardMaxStripWidth() {
    return Math.max(24, (state.W - hazardCorridor() - 48) / 2);
  }

  // Ancho del mayor corredor vertical libre considerando lo ya ocupado.
  function hazardFreeCorridor() {
    const hazard = state.hazard;
    const blocked = [];
    for (const strip of hazard.strips) {
      blocked.push([strip.center - strip.halfWidth, strip.center + strip.halfWidth]);
    }
    const laneWidth = state.W / 3;
    for (const entry of hazard.lanes) {
      blocked.push([entry.lane * laneWidth, (entry.lane + 1) * laneWidth]);
    }
    if (!blocked.length) return state.W;
    blocked.sort((a, b) => a[0] - b[0]);
    let cursor = 0;
    let best = 0;
    for (const [start, end] of blocked) {
      if (start > cursor) best = Math.max(best, start - cursor);
      cursor = Math.max(cursor, end);
    }
    return Math.max(best, state.W - cursor);
  }

  // Comprueba si anadir un carril deja todavia un corredor aceptable.
  // minCorridor: margen extra del llamador (p. ej. 2.5 anchos de nave).
  function hazardAllowsLane(lane, minCorridor) {
    const laneWidth = state.W / 3;
    const start = lane * laneWidth;
    const end = start + laneWidth;
    const blocked = [];
    for (const strip of state.hazard.strips) {
      blocked.push([strip.center - strip.halfWidth, strip.center + strip.halfWidth]);
    }
    for (const entry of state.hazard.lanes) {
      const other = entry.lane * laneWidth;
      blocked.push([other, other + laneWidth]);
    }
    blocked.push([start, end]);
    blocked.sort((a, b) => a[0] - b[0]);
    let cursor = 0;
    let best = 0;
    for (const [bStart, bEnd] of blocked) {
      if (bStart > cursor) best = Math.max(best, bStart - cursor);
      cursor = Math.max(cursor, bEnd);
    }
    best = Math.max(best, state.W - cursor);
    return best >= Math.max(hazardCorridor(), Number(minCorridor) || 0);
  }

  // Un haz vertical solo es legal si no apaga el ultimo corredor.
  function hazardAllowsStrip(center, halfWidth) {
    const blocked = [];
    for (const strip of state.hazard.strips) {
      blocked.push([strip.center - strip.halfWidth, strip.center + strip.halfWidth]);
    }
    const laneWidth = state.W / 3;
    for (const entry of state.hazard.lanes) {
      blocked.push([entry.lane * laneWidth, (entry.lane + 1) * laneWidth]);
    }
    blocked.push([center - halfWidth, center + halfWidth]);
    blocked.sort((a, b) => a[0] - b[0]);
    let cursor = 0;
    let best = 0;
    for (const [bStart, bEnd] of blocked) {
      if (bStart > cursor) best = Math.max(best, bStart - cursor);
      cursor = Math.max(cursor, bEnd);
    }
    best = Math.max(best, state.W - cursor);
    return best >= hazardCorridor();
  }

  // Variante con posicion del jugador: una franja que lo encierra no vale,
  // aunque deje corredor en otra parte de la pantalla.
  function hazardAllowsStripAt(center, halfWidth, playerX) {
    if (Number.isFinite(playerX) && Math.abs(playerX - center) <= halfWidth) return false;
    return hazardAllowsStrip(center, halfWidth);
  }

  /* ---------------- senal de organo ---------------- */
  /* El organo presenta varias opciones y solo una es real. El jugador tiene que
     leer, no solo esquivar. La real se marca un instante antes de dispararse. */
  function spawnSignalMarks(spec, marks) {
    const real = (spec.real === undefined ? 0 : spec.real) % marks.length;
    state.signalMarks = marks.map((mark, index) => ({
      x: mark.x, y: mark.y, r: mark.r || 46,
      real: index === real,
      warn: spec.warn || 1.1,
      effect: spec.effect || 'eruption',
      speed: spec.speed || 200,
      count: spec.count || 10,
      t: 0,
      done: false,
    }));
  }

  function updateSignalMarks(dt) {
    for (let i = state.signalMarks.length - 1; i >= 0; i--) {
      const mark = state.signalMarks[i];
      mark.t += dt;
      if (mark.t < mark.warn) continue;
      if (mark.real && !mark.done) {
        mark.done = true;
        // La real estalla: el resto eran se?uelos.
        if (mark.effect === 'wall') {
          // La marca real ya fue el aviso: se resuelve como un haz corto y
          // rojo que si hace dano. Antes era un muro de 3,5 s con hueco en su
          // propio centro: no heria, tapaba otros haces y parecia un laser.
          const width = mark.r * 2;
          spawnBossBeam(mark.x, width, 0, 0.42);
          hazardClaimStrip(mark.x, width / 2, 0.42);
        } else if (mark.effect === 'missiles') {
          for (let k = 0; k < 3; k++) {
            state.enemyBullets.push({
              x: mark.x + (k - 1) * 18, y: mark.y,
              vx: (k - 1) * 70, vy: 180,
              r: 6, tone: 3, color: '#d1745a',
            });
          }
        } else {
          for (let k = 0; k < mark.count; k++) {
            const a = (k / mark.count) * Math.PI * 2;
            state.enemyBullets.push({
              x: mark.x, y: mark.y,
              vx: Math.cos(a) * mark.speed, vy: Math.sin(a) * mark.speed,
              r: 5, tone: 1, color: '#e8e2d2',
            });
          }
          burst(mark.x, mark.y, 10, '#c66c68', 170, 2, 0.4);
        }
        A.sfxEnemyShoot();
      }
      if (mark.t >= mark.warn + 0.35) state.signalMarks.splice(i, 1);
    }
  }

  function updateHazard() {
    hazardPrune();
  }

  function updateBeams(dt) {
    for (let i = state.beams.length - 1; i >= 0; i--) {
      const beam = state.beams[i];
      beam.life -= dt;
      if (beam.life <= 0) state.beams.splice(i, 1);
    }
    updateBossBeams(dt);
    updateBossScars();
    updateCalibrationLines(dt);
    updateBossCysts(dt);
    updateBossRocks(dt);
    updateBossHooks(dt);
    updateBossWalls(dt);
    updateBossTentacles(dt);
    updateHazard();
    updateSignalMarks(dt);
  }

  function spawnShockwave(x, y, max, color, life) {
    const span = life || 0.75;
    state.shockwaves.push({
      x, y, r: 24, max, life: span, maxLife: span,
      color: color || '#78d8c2',
    });
  }

  function updateShockwaves(dt) {
    for (let i = state.shockwaves.length - 1; i >= 0; i--) {
      const s = state.shockwaves[i];
      s.life -= dt;
      if (s.life <= 0) {
        state.shockwaves.splice(i, 1);
        continue;
      }
      const progress = 1 - s.life / s.maxLife;
      s.r = 24 + (s.max - 24) * progress;
    }
  }

  function spawnSingularity(x, y) {
    state.singularities.push({ x, y, life: 1.6, maxLife: 1.6, radius: 170, tick: 0 });
    spawnSpriteEffect('effects-energy', 3, x, y, 240, 1.15, 0, 'back');
    state.shake = Math.max(state.shake, 10);
    A.sfxEMP();
  }

  function updateSingularities(dt) {
    for (let i = state.singularities.length - 1; i >= 0; i--) {
      const sing = state.singularities[i];
      sing.life -= dt;
      sing.tick -= dt;
      if (sing.life <= 0) {
        state.singularities.splice(i, 1);
        continue;
      }

      for (let j = state.enemies.length - 1; j >= 0; j--) {
        const e = state.enemies[j];
        const dx = sing.x - e.x;
        const dy = sing.y - e.y;
        const d = Math.hypot(dx, dy);
        if (d < sing.radius && d > 1) {
          e.x += (dx / d) * 180 * dt;
          e.y += (dy / d) * 180 * dt;
          if (sing.tick <= 0) {
            e.hp -= 1;
            e.flash = 0.08;
            if (e.hp <= 0) killEnemy(j, true);
          }
        }
      }

      if (sing.tick <= 0) {
        sing.tick = 0.28;
        if (NK.bosses && NK.bosses.isHittable() && U.dist2(sing.x, sing.y, state.boss.x, state.boss.y) < (sing.radius + state.boss.r) ** 2) {
          NK.bosses.damage(1);
        }
        if (state.miniboss && U.dist2(sing.x, sing.y, state.miniboss.x, state.miniboss.y) < (sing.radius + state.miniboss.r) ** 2) damageMiniBoss(1);
      }

      for (let k = state.enemyBullets.length - 1; k >= 0; k--) {
        const b = state.enemyBullets[k];
        if (U.dist2(sing.x, sing.y, b.x, b.y) < sing.radius * sing.radius) {
          burst(b.x, b.y, 2, '#78d8c2', 80, 1.3, 0.2);
          state.enemyBullets.splice(k, 1);
        }
      }
    }
  }

  function updateEffects(dt) {
    for (const player of (Array.isArray(state.player) ? state.player : [state.player])) {
      if (!player) continue;
      player.invuln = Math.max(0, (Number(player.invuln) || 0) - dt);
    }
    const local = localPilot();
    if (local) syncLocalPilot(local);
    ensureParticlePool();
    for (let i = 0; i < particlePool.length; i++) {
      const p = particlePool[i];
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) { p.active = false; continue; }
      if (p.flashFrames > 0) p.flashFrames -= 1;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      const drag = Math.pow(p.drag, dt * 60);
      p.vx *= drag;
      p.vy *= drag;
      p.vy += p.grav * dt;
      if (p.spin) p.rot += p.spin * dt;
    }

    for (let i = state.texts.length - 1; i >= 0; i--) {
      const t = state.texts[i];
      t.life -= dt;
      t.age = (t.age || 0) + dt;
      if (t.life <= 0) {
        state.texts.splice(i, 1);
        continue;
      }
      t.y += t.vy * dt;
      t.vy *= Math.pow(0.94, dt * 60);
    }

    for (let i = state.arcs.length - 1; i >= 0; i--) {
      state.arcs[i].life -= dt;
      if (state.arcs[i].life <= 0) state.arcs.splice(i, 1);
    }

    updateBeams(dt);
    updateShockwaves(dt);
    updateSingularities(dt);

    if (state.effects) {
      for (let i = state.effects.length - 1; i >= 0; i--) {
        const fx = state.effects[i];
        fx.age += dt;
        if (fx.age >= fx.maxLife) state.effects.splice(i, 1);
      }
    }

    if (state.shake > 0) state.shake = Math.max(0, state.shake - 55 * dt);
    if (state.flash > 0) state.flash = Math.max(0, state.flash - 4.5 * dt);
  }

  NK.entities = {
    nearestTarget,
    addParticle,
    burst,
    resetParticles,
    explosionLayers,
    popText,
    startPlayer,
    hitRadius,
    hitRadiusFor,
    playerCoreHitRadius,
    maxEnemyBullets,
    initialShieldFor,
    pilotInvuln,
    livePilots,
    updatePlayer,
    updateRemotePlayers,
    fire,
    damagePlayer,
    damagePilot,
    spawnEnemy,
    spawnRandomEnemy,
    spawnMiniBoss,
    updateMiniBoss,
    damageMiniBoss,
    updateEnemies,
    enemyShootAimed,
    damageEnemy,
    killEnemy,
    maybeDropPowerup,
    spawnPowerup,
    spawnRelicDrop,
    updatePowerups,
    applyPowerup,
    pullPowerups,
    updateBossHooks,
    detonateEMP,
    updateBullets,
    updateEnemyBullets,
    updateBuffs,
    updateEffects,
    spawnBossBeam,
    spawnCalibrationLine,
    spawnSignalMarks,
    updateSignalMarks,
    hazardReset,
    hazardPrune,
    hazardClaimLane,
    hazardClaimStrip,
    hazardFreeCorridor,
    hazardAllowsLane,
    hazardAllowsStrip,
    hazardAllowsStripAt,
    hazardMaxStripWidth,
    spawnShockwave,
    spawnSingularity,
    spawnSpriteEffect,
    fusionActive,
    activateTemporalFusions,
    stealPowerFromPlayer,
    laserStrike,
    dronePosition,
    launchMissiles,
    triggerEcoPulse,
    onPartnerEcoPurgeTrigger,
    addEcoCharge,
    bumpCombo,
    _hazardCorridor: hazardCorridor,
  };
})(window.NK = window.NK || {});




