/* ============================================================
   ECO - Protocolo Kraken
   FX procedurales de la nave del jugador (sin spritesheet en combate).
   - Propulsores reactivos a velocidad y FOCO (paletas mint, bronze, coral).
   - Estela de dash fluida en 360 grados (buffer circular fijo).
   - Chispas, brasa y humo de dano sobre pool fijo prealocado (0 alocaciones/frame).
   - Luces de ala frontales (menta lista / coral casco bajo).
   Mantiene la firma publica de NK.shipFx para compatibilidad.
   ============================================================ */
(function (NK) {
  'use strict';

  const KEY = 'effects/ship-fx-sheet.png';

  const PALETTES = {
    mint: { outer: '#4aa896', mid: '#78d8c2', core: '#e8e2d2' },
    bronze: { outer: '#8f5d32', mid: '#d19a62', core: '#e8e2d2' },
    coral: { outer: '#7a2b36', mid: '#c66c68', core: '#e8e2d2' },
  };
  const ABYSS_CORAL = { outer: '#5e1422', mid: '#d9384a', core: '#e8e2d2' };

  // Offset de toberas por nave, en unidades del radio de hitbox.
  const THRUSTERS = {
    vega: [[-0.34, 0.95], [0.34, 0.95]],
    titan: [[-0.62, 0.78], [0.62, 0.78], [-0.26, 1.02], [0.26, 1.02]],
    specter: [[0, 1.02]],
    aurora: [[-0.52, 0.72], [0.52, 0.72]],
    quasar: [[-0.30, 0.98], [0.30, 0.98]],
    nova: [[-0.32, 1.00], [0.32, 1.00]],
  };
  const DEFAULT_THRUSTERS = [[0, 1.0]];

  // Luces de ala por nave, en unidades del radio de hitbox.
  const WINGS = {
    vega: [[-0.66, 0.10], [0.66, 0.10]],
    titan: [[-0.88, -0.10], [0.88, -0.10]],
    specter: [[-0.46, 0.06], [0.46, 0.06]],
    aurora: [[-0.82, 0.10], [0.82, 0.10]],
    quasar: [[-0.62, -0.10], [0.62, -0.10]],
    nova: [[-0.72, 0.10], [0.72, 0.10]],
  };
  const DEFAULT_WINGS = [[-0.36, 0], [0.36, 0]];

  // Pool fijo de particulas de dano/casco bajo (0 alocaciones por frame).
  // kind: 0 = chispa, 1 = brasa, 2 = humo.
  const POOL_SIZE = 32;
  const pool = Array.from({ length: POOL_SIZE }, () => ({
    active: false, kind: 0, x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 0.3, size: 2,
  }));
  let poolCursor = 0;

  // Buffer fijo para estela de dash en 360 grados (0 alocaciones por frame).
  const TRAIL_SIZE = 8;
  const dashTrail = Array.from({ length: TRAIL_SIZE }, () => ({
    active: false, x: 0, y: 0, ang: 0, life: 0, maxLife: 0.22,
  }));
  let trailCursor = 0;

  let lastTime = -1;
  let dashClock = 0;
  let dashSampleTimer = 0;
  let damageClock = 0;
  let lowHullTimer = 0;
  let prevInvuln = 0;
  let perfectPulseLife = 0;
  let perfectPulseX = 0;
  let perfectPulseY = 0;
  let rngState = 1337;

  function triggerPerfectDodge(x, y) {
    perfectPulseLife = 0.28;
    perfectPulseX = Number(x) || 0;
    perfectPulseY = Number(y) || 0;
  }

  function fastRand() {
    rngState = (rngState * 1664525 + 1013904223) >>> 0;
    return rngState / 4294967296;
  }

  function spawnParticle(kind, x, y, vx, vy, maxLife, size) {
    const slot = pool[poolCursor];
    poolCursor = (poolCursor + 1) % POOL_SIZE;
    slot.active = true;
    slot.kind = kind;
    slot.x = x;
    slot.y = y;
    slot.vx = vx;
    slot.vy = vy;
    slot.life = maxLife;
    slot.maxLife = maxLife;
    slot.size = size;
  }

  function pushDashTrail(x, y, ang) {
    const node = dashTrail[trailCursor];
    trailCursor = (trailCursor + 1) % TRAIL_SIZE;
    node.active = true;
    node.x = x;
    node.y = y;
    node.ang = ang;
    node.life = 0.22;
    node.maxLife = 0.22;
  }

  function ensureImage() {
    return true;
  }

  function localPlayer(st) {
    const p = st && st.player;
    return Array.isArray(p) ? p[0] : p;
  }

  function paintKey() {
    const settings = NK.save && NK.save.data && NK.save.data.settings;
    return (settings && settings.paint) || 'standard';
  }

  /* Paleta de propulsores/dash: coral manda si el casco esta critico o la
     pintura es de LEVIATAN; bronce para cascos pesados o cobre; menta por
     defecto y para las pinturas de espora/traza. */
  function paletteFor(shipKey, lowHull) {
    if (lowHull) return 'coral';
    const paint = paintKey();
    if (paint === 'leviathan') return 'coral';
    if (paint === 'copper') return 'bronze';
    if (paint === 'spore' || paint === 'echoTrace') return 'mint';
    if (shipKey === 'titan' || shipKey === 'quasar') return 'bronze';
    return 'mint';
  }

  function resolveColors(palette, st) {
    if (palette === 'coral' && st && st.diff && st.diff.key === 'maximo') return ABYSS_CORAL;
    return PALETTES[palette] || PALETTES.mint;
  }

  function tick(st, p, r, lowHull) {
    const t = Number(st && st.time) || 0;
    const dt = lastTime < 0 ? 0 : Math.min(0.1, Math.max(0, t - lastTime));
    lastTime = t;

    const inv = Number(p && p.invuln) || 0;
    // Subida brusca de invulnerabilidad = impacto de escudo (1.2), casco
    // (2.2) o reaparicion. El dash (.52) queda fuera a proposito.
    if (inv >= 1 && inv > prevInvuln + 0.25) {
      damageClock = 0.55;
      for (let k = 0; k < 8; k++) {
        const a = fastRand() * Math.PI * 2;
        const spd = 65 + fastRand() * 140;
        spawnParticle(0, p.x, p.y - r * 0.2, Math.cos(a) * spd, Math.sin(a) * spd,
          0.22 + fastRand() * 0.22, 1.8 + fastRand() * 1.4);
      }
    }
    prevInvuln = inv;

    const dashing = !!(p && (Number(p.dodgeTime) > 0
      || (inv > 0 && Number(st && st.dodgeCooldown) > 1)));
    if (dashing) {
      const dashDx = Number.isFinite(Number(p.dodgeX)) ? Number(p.dodgeX) : 0;
      const dashDy = Number.isFinite(Number(p.dodgeY)) ? Number(p.dodgeY) : -1;
      const ang = Math.atan2(dashDy, dashDx);
      dashClock += dt;
      dashSampleTimer -= dt;
      if (dashSampleTimer <= 0) {
        dashSampleTimer = 0.028;
        pushDashTrail(p.x - Math.cos(ang) * r * 0.65, p.y - Math.sin(ang) * r * 0.65, ang);
      }
    } else {
      dashClock = 0;
      dashSampleTimer = 0;
    }

    if (damageClock > 0) damageClock = Math.max(0, damageClock - dt);
    if (perfectPulseLife > 0) perfectPulseLife = Math.max(0, perfectPulseLife - dt);

    if (lowHull && dt > 0) {
      lowHullTimer -= dt;
      if (lowHullTimer <= 0) {
        lowHullTimer = 0.14;
        const ox = (fastRand() - 0.5) * r * 0.85;
        spawnParticle(2, p.x + ox, p.y - r * 0.15, (fastRand() - 0.5) * 24, 34 + fastRand() * 30,
          0.42 + fastRand() * 0.22, 3.2 + fastRand() * 2.2);
        if (fastRand() < 0.65) {
          spawnParticle(1, p.x - ox * 0.6, p.y - r * 0.1, (fastRand() - 0.5) * 42, 48 + fastRand() * 44,
            0.28 + fastRand() * 0.2, 1.5 + fastRand() * 1.2);
        }
      }
    }

    if (dt > 0) {
      for (let i = 0; i < POOL_SIZE; i++) {
        const pt = pool[i];
        if (!pt.active) continue;
        pt.life -= dt;
        if (pt.life <= 0) { pt.active = false; continue; }
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        if (pt.kind === 0) { pt.vx *= 0.92; pt.vy *= 0.92; }
      }
      for (let i = 0; i < TRAIL_SIZE; i++) {
        const tr = dashTrail[i];
        if (!tr.active) continue;
        tr.life -= dt;
        if (tr.life <= 0) tr.active = false;
      }
    }
  }

  /* Capa trasera: propulsores reactivos, estela de dash 360 y particulas de dano. */
  function drawBehind(c, st) {
    const p = localPlayer(st);
    if (!p || p.alive === false) return;

    const r = Number(p.r) || 14;
    const shipKey = (st.ship && st.ship.key) || p.shipKey || 'vega';
    const lowHull = Number(p.lives) <= 1;
    tick(st, p, r, lowHull);

    const palette = paletteFor(shipKey, lowHull);
    const col = resolveColors(palette, st);
    const t = Number(st.time) || 0;
    const focus = !!(st && st.focus);
    const vx = Number(p.vx) || 0;
    const vy = Number(p.vy) || 0;
    const speedRatio = Math.min(1, Math.hypot(vx, vy) / 460);
    const thrustBoost = vy < -40 ? 1.22 : vy > 40 ? 0.78 : 1.0;
    const flicker = 0.88 + 0.14 * Math.sin(t * 36) + 0.06 * Math.cos(t * 53);

    c.save();

    // 0. Eco Fantasma (Boss Rush / Arquitecto): silueta cian translucida del mejor intento
    if (NK.ghost && typeof NK.ghost.getPlayback === 'function') {
      const gh = NK.ghost.getPlayback();
      if (gh && gh.active) {
        c.save();
        c.translate(gh.x, gh.y);
        c.globalAlpha = 0.28;
        c.strokeStyle = '#78d8c2';
        c.fillStyle = 'rgba(120,216,194,0.16)';
        c.lineWidth = 1.6;
        c.beginPath();
        c.moveTo(0, -r * 1.15);
        c.lineTo(r * 0.85, r * 0.8);
        c.lineTo(0, r * 0.38);
        c.lineTo(-r * 0.85, r * 0.8);
        c.closePath();
        c.fill();
        c.stroke();
        c.globalAlpha = 0.45;
        c.fillStyle = '#e8e2d2';
        c.beginPath();
        c.arc(0, 0, 2.2, 0, Math.PI * 2);
        c.fill();
        c.restore();
      }
    }

    // 1. Estela de dash fluida en 360 grados
    for (let i = 0; i < TRAIL_SIZE; i++) {
      const tr = dashTrail[i];
      if (!tr.active) continue;
      const ratio = tr.life / tr.maxLife;
      const span = r * (0.95 + (1 - ratio) * 0.45);
      c.save();
      c.translate(tr.x, tr.y);
      c.rotate(tr.ang);
      c.globalAlpha = ratio * 0.65;
      c.strokeStyle = col.mid;
      c.lineWidth = Math.max(1.5, 3.2 * ratio);
      c.beginPath();
      c.moveTo(span * 0.35, 0);
      c.lineTo(-span * 0.45, -span * 0.55);
      c.moveTo(span * 0.35, 0);
      c.lineTo(-span * 0.45, span * 0.55);
      c.stroke();
      c.globalAlpha = ratio * 0.45;
      c.fillStyle = col.core;
      c.beginPath();
      c.moveTo(span * 0.2, 0);
      c.lineTo(-span * 0.55, -span * 0.24);
      c.lineTo(-span * 0.55, span * 0.24);
      c.closePath();
      c.fill();
      c.restore();
    }

    if (dashClock > 0) {
      const dashDx = Number.isFinite(Number(p.dodgeX)) ? Number(p.dodgeX) : 0;
      const dashDy = Number.isFinite(Number(p.dodgeY)) ? Number(p.dodgeY) : -1;
      const ang = Math.atan2(dashDy, dashDx);
      const back = r * 1.15;
      const len = r * 1.65;
      c.save();
      c.translate(p.x - Math.cos(ang) * back, p.y - Math.sin(ang) * back);
      c.rotate(ang);
      c.globalAlpha = 0.78;
      c.fillStyle = col.mid;
      c.beginPath();
      c.moveTo(len * 0.3, 0);
      c.lineTo(-len * 0.75, -r * 0.52);
      c.lineTo(-len * 0.45, 0);
      c.lineTo(-len * 0.75, r * 0.52);
      c.closePath();
      c.fill();
      c.globalAlpha = 0.9;
      c.fillStyle = col.core;
      c.beginPath();
      c.moveTo(len * 0.22, 0);
      c.lineTo(-len * 0.42, -r * 0.22);
      c.lineTo(-len * 0.42, r * 0.22);
      c.closePath();
      c.fill();
      c.restore();
    }

    // 2. Propulsores reactivos a velocidad y FOCO
    const thrusters = THRUSTERS[shipKey] || DEFAULT_THRUSTERS;
    const plumeLen = r * (0.95 + speedRatio * 0.55) * thrustBoost * (focus ? 0.74 : 1.0) * flicker;
    const plumeHalfW = r * (focus ? 0.19 : 0.27);
    const tiltX = Math.max(-0.28, Math.min(0.28, -vx / 1400)) * r;

    for (let i = 0; i < thrusters.length; i++) {
      const ox = thrusters[i][0];
      const oy = thrusters[i][1];
      const nx = p.x + ox * r;
      const ny = p.y + oy * r;

      c.globalAlpha = focus ? 0.62 : 0.45;
      c.fillStyle = col.outer;
      c.beginPath();
      c.moveTo(nx - plumeHalfW * 1.25, ny);
      c.lineTo(nx + tiltX, ny + plumeLen * 1.18);
      c.lineTo(nx + plumeHalfW * 1.25, ny);
      c.closePath();
      c.fill();

      c.globalAlpha = 0.88;
      c.fillStyle = col.mid;
      c.beginPath();
      c.moveTo(nx - plumeHalfW, ny);
      c.lineTo(nx + tiltX * 0.7, ny + plumeLen);
      c.lineTo(nx + plumeHalfW, ny);
      c.closePath();
      c.fill();

      c.globalAlpha = focus ? 0.98 : 0.9;
      c.fillStyle = col.core;
      c.beginPath();
      c.moveTo(nx - plumeHalfW * 0.45, ny);
      c.lineTo(nx + tiltX * 0.35, ny + plumeLen * 0.58);
      c.lineTo(nx + plumeHalfW * 0.45, ny);
      c.closePath();
      c.fill();
    }

    // 3. Particulas de dano (chispas, brasa, humo) desde el pool fijo
    for (let i = 0; i < POOL_SIZE; i++) {
      const pt = pool[i];
      if (!pt.active) continue;
      const ratio = pt.life / pt.maxLife;
      if (pt.kind === 2) {
        c.globalAlpha = ratio * 0.42;
        c.fillStyle = '#3a2c38';
        c.beginPath();
        c.arc(pt.x, pt.y, pt.size * (1.35 - ratio * 0.4), 0, Math.PI * 2);
        c.fill();
      } else if (pt.kind === 1) {
        c.globalAlpha = ratio * 0.85;
        c.fillStyle = '#d19a62';
        c.beginPath();
        c.arc(pt.x, pt.y, pt.size * ratio, 0, Math.PI * 2);
        c.fill();
      } else {
        c.globalAlpha = ratio * 0.95;
        c.strokeStyle = ratio > 0.5 ? '#e8e2d2' : '#d19a62';
        c.lineWidth = Math.max(1.2, pt.size * 0.75);
        c.beginPath();
        c.moveTo(pt.x, pt.y);
        c.lineTo(pt.x - pt.vx * 0.032, pt.y - pt.vy * 0.032);
        c.stroke();
      }
    }

    // 4. Pulso sutil de casco critico
    if (lowHull || damageClock > 0) {
      const pulse = lowHull ? (0.34 + 0.22 * Math.sin(t * 8)) : (damageClock / 0.55) * 0.6;
      c.globalAlpha = pulse;
      c.strokeStyle = resolveColors('coral', st).mid;
      c.lineWidth = 1.8;
      c.beginPath();
      c.arc(p.x, p.y, r * (1.08 + (damageClock > 0 ? (0.55 - damageClock) * 0.5 : 0)), 0, Math.PI * 2);
      c.stroke();
    }

    c.restore();
  }

  /* Capa frontal: luces de ala y pulso radial de Evasion Perfecta. */
  function drawFront(c, st) {
    const p = localPlayer(st);
    if (!p || p.alive === false) return;
    const r = Number(p.r) || 14;
    const lowHull = Number(p.lives) <= 1;
    const ready = Number(st.dodgeCooldown) <= 0;

    if (perfectPulseLife > 0) {
      const prog = 1 - perfectPulseLife / 0.28;
      const rad = r * (1.2 + prog * 3.1);
      c.save();
      c.globalAlpha = (1 - prog) * 0.9;
      c.strokeStyle = '#78d8c2';
      c.lineWidth = Math.max(1.2, 3.2 * (1 - prog));
      c.beginPath();
      c.arc(perfectPulseX, perfectPulseY, rad, 0, Math.PI * 2);
      c.stroke();
      c.globalAlpha = (1 - prog) * 0.65;
      c.strokeStyle = '#e8e2d2';
      c.lineWidth = 1.2;
      c.beginPath();
      c.arc(perfectPulseX, perfectPulseY, rad * 0.78, 0, Math.PI * 2);
      c.stroke();
      c.restore();
    }

    // ECO canon: una sola esfera cian (#78d8c2) con UN UNICO halo fino.
    // Durante Protocolo de Purga, ese mismo halo se expande con countdown circular.
    const purgeTimer = Number(st && st.ecoPurgeTimer) || 0;
    const purgeMax = Math.max(0.1, Number(st && st.ecoPurgeMax) || 3.8);
    const ecoCharge = Math.max(0, Math.min(100, Number(st && st.ecoCharge) || 0));
    if (purgeTimer > 0) {
      const ratio = Math.max(0, Math.min(1, purgeTimer / purgeMax));
      const purgeR = Number(st && st.ecoPurgeRadius) || 118;
      c.save();
      c.globalAlpha = 0.85;
      c.strokeStyle = '#78d8c2';
      c.lineWidth = 2.0;
      c.beginPath();
      c.arc(p.x, p.y, purgeR, -Math.PI / 2, -Math.PI / 2 + ratio * Math.PI * 2);
      c.stroke();
      c.globalAlpha = 0.92;
      c.fillStyle = '#78d8c2';
      c.beginPath();
      c.arc(p.x + r * 1.15, p.y - r * 0.65, 3.2, 0, Math.PI * 2);
      c.fill();
      // Haz/onda menta conectando ambas naves durante Purga Sincronizada en Co-op.
      if (st.coopPurgeLinked && NK.players && typeof NK.players.list === 'function') {
        const list = NK.players.list();
        let partner = null;
        for (let i = 0; i < list.length; i++) {
          const other = list[i];
          if (other && other !== p && other.alive !== false && (other.lives == null || other.lives > 0)) {
            partner = other;
            break;
          }
        }
        if (partner) {
          const tNow = Number(st.time) || 0;
          const beamPulse = 0.72 + 0.22 * Math.sin(tNow * 18);
          c.globalAlpha = 0.32 * beamPulse;
          c.strokeStyle = '#78d8c2';
          c.lineWidth = 14;
          c.beginPath();
          c.moveTo(p.x, p.y);
          c.lineTo(partner.x, partner.y);
          c.stroke();
          c.globalAlpha = 0.88 * beamPulse;
          c.strokeStyle = '#78d8c2';
          c.lineWidth = 4;
          c.beginPath();
          c.moveTo(p.x, p.y);
          c.lineTo(partner.x, partner.y);
          c.stroke();
          c.globalAlpha = 0.95;
          c.strokeStyle = '#e8e2d2';
          c.lineWidth = 1.6;
          c.beginPath();
          c.moveTo(p.x, p.y);
          c.lineTo(partner.x, partner.y);
          c.stroke();
        }
      }
      c.restore();
    } else if (ecoCharge > 0) {
      const ox = p.x + r * 1.15;
      const oy = p.y - r * 0.65;
      c.save();
      c.globalAlpha = 0.35 + (ecoCharge / 100) * 0.55;
      c.strokeStyle = '#78d8c2';
      c.lineWidth = 1.2;
      c.beginPath();
      c.arc(ox, oy, 6.2, -Math.PI / 2, -Math.PI / 2 + (ecoCharge / 100) * Math.PI * 2);
      c.stroke();
      c.globalAlpha = 0.88;
      c.fillStyle = '#78d8c2';
      c.beginPath();
      c.arc(ox, oy, 2.8, 0, Math.PI * 2);
      c.fill();
      c.restore();
    }

    if (!lowHull && !ready) return;

    const t = Number(st.time) || 0;
    const pulse = 0.65 + 0.35 * Math.sin(t * (lowHull ? 12 : 6));
    const col = lowHull ? resolveColors('coral', st) : PALETTES.mint;
    const shipKey = (st.ship && st.ship.key) || p.shipKey || 'vega';
    const wings = WINGS[shipKey] || DEFAULT_WINGS;

    c.save();
    for (let i = 0; i < wings.length; i++) {
      const wx = p.x + wings[i][0] * r;
      const wy = p.y + wings[i][1] * r;
      c.globalAlpha = (lowHull ? 0.5 : 0.36) * pulse;
      c.fillStyle = col.mid;
      c.beginPath();
      c.arc(wx, wy, lowHull ? 4.4 : 3.4, 0, Math.PI * 2);
      c.fill();
      c.globalAlpha = (lowHull ? 0.92 : 0.78) * pulse;
      c.fillStyle = col.core;
      c.beginPath();
      c.arc(wx, wy, lowHull ? 1.8 : 1.4, 0, Math.PI * 2);
      c.fill();
    }
    c.restore();
  }

  NK.shipFx = {
    KEY,
    drawBehind,
    drawFront,
    paletteFor,
    triggerPerfectDodge,
    ensureImage,
    ready: () => true,
  };
})(window.NK);
