/* ============================================================
   Eco - Protocolo Kraken
   danmaku-core.js - primitivas ligeras de patrones para Canvas 2D.

   API compacta (sin dependencias, sin WebGL):
     NK.DanmakuCore.fan(params, origin, aimAngle)       -> disparos en abanico
     NK.DanmakuCore.ring(params, origin, aimAngle)      -> anillo con huecos
     NK.DanmakuCore.spiral(params, origin)              -> brazos de espiral
     NK.DanmakuCore.curtain(params, origin)             -> cortina ondulante
     NK.DanmakuCore.aimedBurst(params, origin, aim)     -> rafaga controlada
     NK.DanmakuCore.createTelegraphPool(n)              -> avisos reutilizables
     NK.DanmakuCore.emitTelegraph(pool, params)
     NK.DanmakuCore.drawTelegraphs(ctx, pool)
     NK.DanmakuCore.microJuice(state, strength)

   Las funciones puras reciben parametros JSON y devuelven descriptores
   { x, y, angle, speed, tone, r, ... }. El llamador decide como convertirlos
   en proyectiles (aqui se usan directamente sobre state.enemyBullets).
   El hot loop (update/draw) no crea objetos: los avisos viven en un pool
   fijo preasignado y las primitivas solo se invocan al disparar.
   ============================================================ */
(function (NK) {
  'use strict';

  const TAU = Math.PI * 2;

  /* Paleta canon: oscuro de fondo, menta segura, coral/ambar de peligro y
     nucleo claro. ABISMO tine los acentos a carmesi/obsidiana y mantiene el
     nucleo claro para que el hitbox siga leyendose sobre fondo oscuro. */
  const PALETTE = Object.freeze({
    bg: '#080d1a',
    safe: '#78d8c2',
    danger: '#a84e58',
    accent: '#d19a62',
    core: '#e8e2d2',
    // Senuelo: gris frio y apagado, nunca confundible con menta ni coral.
    decoy: '#7f8790',
  });
  const TINT_NORMAL = Object.freeze({
    bg: PALETTE.bg,
    safe: PALETTE.safe,
    danger: PALETTE.danger,
    accent: PALETTE.accent,
    core: PALETTE.core,
    decoy: PALETTE.decoy,
  });
  const TINT_ABYSS = Object.freeze({
    bg: PALETTE.bg,
    safe: PALETTE.safe,
    danger: '#8e1f3a',   // carmesi profundo
    accent: '#5f2745',   // obsidiana carmesi
    core: '#f5efe1',     // nucleo aun mas claro para contraste
    decoy: '#77727d',    // gris con tinte obsidiana, sigue siendo gris
  });

  function num(value, fallback) {
    return Number.isFinite(value) ? value : fallback;
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function wrapAngle(a) {
    while (a > Math.PI) a -= TAU;
    while (a < -Math.PI) a += TAU;
    return a;
  }

  function smoothstep(t) {
    const x = clamp(t, 0, 1);
    return x * x * (3 - 2 * x);
  }

  function tint(abyss) {
    return abyss ? TINT_ABYSS : TINT_NORMAL;
  }

  function originOf(origin) {
    return origin || { x: 0, y: 0 };
  }

  function shot(x, y, angle, speed, params) {
    return {
      x: x,
      y: y,
      angle: angle,
      speed: speed,
      tone: params.tone == null ? 1 : params.tone,
      r: params.r == null ? 4.2 : params.r,
    };
  }

  /* 1. FAN: abanico angular con velocidad escalonada.
     params: count, spread (rad totales), speed, speedStep, angle, aim (bool),
             tilt, offset, muzzle, tone, r. */
  function fan(params, origin, aimAngle) {
    const p = params || {};
    const o = originOf(origin);
    const count = Math.max(1, Math.round(num(p.count, 7)));
    const spread = num(p.spread, 1.0);
    const center = p.aim === false || !Number.isFinite(aimAngle)
      ? num(p.angle, -Math.PI / 2)
      : aimAngle + num(p.tilt, 0);
    const baseSpeed = num(p.speed, 190);
    const speedStep = num(p.speedStep, 0);
    const muzzle = num(p.muzzle, 0);
    const offset = num(p.offset, 0);
    const out = [];
    for (let i = 0; i < count; i++) {
      const t = count === 1 ? 0 : i / (count - 1) - 0.5;
      const a = center + t * spread + offset;
      const speed = Math.max(1, baseSpeed + (i - (count - 1) / 2) * speedStep);
      out.push(shot(o.x + Math.cos(a) * muzzle, o.y + Math.sin(a) * muzzle, a, speed, p));
    }
    return out;
  }

  /* 2. RING: anillo radial con huecos seguros y rotacion progresiva.
     params: count, speed, radius, rotation, startAngle, speedStep,
             gapAngle + gapWidth (un hueco) o gaps:[{angle,width}],
             gapCount (huecos repartidos) + gapWidth, tone, r.
     rotation debe incrementarse por el llamador para girar el patron. */
  function ring(params, origin, aimAngle) {
    const p = params || {};
    const o = originOf(origin);
    const count = Math.max(1, Math.round(num(p.count, 12)));
    const speed = num(p.speed, 170);
    const speedStep = num(p.speedStep, 0);
    const radius = num(p.radius, 0);
    const start = num(p.startAngle, 0) + num(p.rotation, 0);
    const singleGap = Number.isFinite(p.gapAngle)
      ? p.gapAngle
      : (p.safeAim !== false && Number.isFinite(aimAngle) ? aimAngle : null);
    const gapWidth = Math.max(0, num(p.gapWidth, 0.38));
    const gaps = Array.isArray(p.gaps) ? p.gaps : null;
    const gapCount = Math.max(0, Math.round(num(p.gapCount, 0)));
    const out = [];
    for (let i = 0; i < count; i++) {
      const a = start + (i / count) * TAU;
      let blocked = false;
      if (gaps && gaps.length) {
        for (let g = 0; g < gaps.length; g++) {
          const gap = gaps[g];
          if (gap && Math.abs(wrapAngle(a - num(gap.angle, 0))) < Math.max(0, num(gap.width, gapWidth)) * 0.5) {
            blocked = true;
            break;
          }
        }
      } else if (singleGap !== null && gapWidth > 0) {
        if (Math.abs(wrapAngle(a - singleGap)) < gapWidth * 0.5) blocked = true;
      } else if (gapCount > 0 && gapWidth > 0) {
        const step = TAU / gapCount;
        for (let g = 0; g < gapCount; g++) {
          const gapAngle = start + g * step;
          if (Math.abs(wrapAngle(a - gapAngle)) < gapWidth * 0.5) { blocked = true; break; }
        }
      }
      if (blocked) continue;
      const sp = Math.max(1, speed + (i % 2 === 0 ? 0 : speedStep));
      out.push(shot(
        o.x + Math.cos(a) * radius,
        o.y + Math.sin(a) * radius,
        a,
        sp,
        p
      ));
    }
    return out;
  }

  /* 3. SPIRAL: espiral simple o de varios brazos.
     params: arms, angle, speed, speedScale, accel (para frenado/aceleracion
     suave del proyectil en entities), tone, r. El llamador avanza angle y
     modula speedScale con smoothstep() para arrancar/frenar la emision. */
  function spiral(params, origin) {
    const p = params || {};
    const o = originOf(origin);
    const arms = clamp(Math.round(num(p.arms, 2)), 1, 8);
    const angle = num(p.angle, 0);
    const speed = num(p.speed, 170);
    const speedScale = num(p.speedScale, 1);
    const accel = num(p.accel, 0);
    const out = [];
    for (let i = 0; i < arms; i++) {
      const a = angle + (i / arms) * TAU;
      const s = shot(o.x, o.y, a, Math.max(1, speed * speedScale), p);
      if (accel) s.accel = accel;
      out.push(s);
    }
    return out;
  }

  /* 4. CURTAIN: cortina/oleada con desplazamiento lateral sinusoidal.
     params: count, width, cx, y, angle, speed, waveAmp, waveFreq,
             wavePhaseStep, tone, r. Los campos wave* los resuelve
             entities.updateEnemyBullets sin asignar memoria por frame. */
  function curtain(params, origin) {
    const p = params || {};
    const o = originOf(origin);
    const count = Math.max(1, Math.round(num(p.count, 11)));
    const width = num(p.width, 520);
    const cx = Number.isFinite(p.cx) ? p.cx : o.x;
    const y = Number.isFinite(p.y) ? p.y : o.y;
    const angle = num(p.angle, Math.PI / 2);
    const speed = num(p.speed, 175);
    const waveAmp = num(p.waveAmp, 18);
    const waveFreq = num(p.waveFreq, 3.2);
    const phaseStep = num(p.wavePhaseStep, 0.55);
    const out = [];
    for (let i = 0; i < count; i++) {
      const t = count === 1 ? 0.5 : i / (count - 1);
      const s = shot(cx + (t - 0.5) * width, y, angle, speed, p);
      s.waveAmp = waveAmp;
      s.waveFreq = waveFreq;
      s.wavePhase = i * phaseStep;
      out.push(s);
    }
    return out;
  }

  /* 5. AIMED BURST: rafaga dirigida con dispersion acotada.
     params: count, spread (por bala), maxSpread (tope total para no
     encajonar al jugador), speed, speedStep, tilt, offsetAngle, muzzle.
     La dispersion efectiva nunca supera maxSpread entre la primera y la ultima. */
  function aimedBurst(params, origin, aimAngle) {
    const p = params || {};
    const o = originOf(origin);
    const count = Math.max(1, Math.round(num(p.count, 3)));
    const spread = Math.max(0, num(p.spread, 0.11));
    const maxSpread = Math.max(0, num(p.maxSpread, 0.34));
    const center = Number.isFinite(aimAngle) ? aimAngle + num(p.tilt, 0) : num(p.angle, -Math.PI / 2);
    const step = count > 1 ? Math.min(spread, maxSpread / (count - 1)) : 0;
    const speed = num(p.speed, 225);
    const speedStep = num(p.speedStep, 0);
    const muzzle = num(p.muzzle, 0);
    const offset = num(p.offsetAngle, 0);
    const out = [];
    for (let i = 0; i < count; i++) {
      const a = center + (i - (count - 1) / 2) * step + offset;
      const sp = Math.max(1, speed + (i - (count - 1) / 2) * speedStep);
      out.push(shot(o.x + Math.cos(a) * muzzle, o.y + Math.sin(a) * muzzle, a, sp, p));
    }
    return out;
  }

  /* ---------------- TELEGRAFIA LIGERA (pool fijo) ---------------- */
  function makeSlot() {
    return {
      active: false,
      kind: 'pulse',
      x: 0, y: 0, targetX: 0, targetY: 0,
      radius: 42, gapAngle: 0, gapWidth: 0.4,
      duration: 0.5, timer: 0,
      color: null, core: null, width: 2.5,
      angle: 0,
      // Metadatos de carril/aviso FORJA (compatibles con line/ring/pulse).
      mode: 'danger', lane: -1, label: '', arrows: 0,
      decoy: false, dashed: false,
    };
  }

  function createTelegraphPool(capacity) {
    const size = Math.max(1, Math.round(num(capacity, 8)));
    const slots = new Array(size);
    for (let i = 0; i < size; i++) slots[i] = makeSlot();
    return {
      slots: slots,
      // Emite un aviso reutilizando un slot libre (o el mas proximo a expirar).
      emit: function (params) {
        const p = params || {};
        let slot = null;
        for (let i = 0; i < slots.length; i++) {
          if (!slots[i].active) { slot = slots[i]; break; }
        }
        if (!slot) {
          slot = slots[0];
          for (let i = 1; i < slots.length; i++) {
            if (slots[i].timer < slot.timer) slot = slots[i];
          }
        }
        slot.active = true;
        slot.kind = p.kind || 'pulse';
        slot.x = num(p.x, 0);
        slot.y = num(p.y, 0);
        slot.targetX = num(p.targetX, slot.x);
        slot.targetY = num(p.targetY, slot.y);
        slot.radius = num(p.radius, 42);
        slot.gapAngle = num(p.gapAngle, 0);
        slot.gapWidth = num(p.gapWidth, 0.4);
        slot.angle = num(p.angle, 0);
        slot.duration = Math.max(0.01, num(p.duration, 0.5));
        slot.timer = slot.duration;
        slot.color = p.color || null;
        slot.core = p.core || null;
        slot.width = num(p.width, 2.5);
        slot.mode = p.mode || 'danger';
        slot.lane = num(p.lane, -1);
        slot.label = p.label || '';
        slot.arrows = num(p.arrows, 0);
        slot.decoy = !!p.decoy;
        slot.dashed = !!p.dashed || !!p.decoy || slot.mode === 'decoy';
        return slot;
      },
      update: function (dt) {
        for (let i = 0; i < slots.length; i++) {
          const slot = slots[i];
          if (!slot.active) continue;
          slot.timer -= dt;
          if (slot.timer <= 0) {
            slot.timer = 0;
            slot.active = false;
          }
        }
      },
      clear: function () {
        for (let i = 0; i < slots.length; i++) slots[i].active = false;
      },
      draw: function (ctx, forcedTint) {
        drawTelegraphs(ctx, this, forcedTint);
      },
    };
  }

  function drawTelegraphs(ctx, pool, forcedTint) {
    if (!ctx || !pool || !pool.slots) return;
    const pal = forcedTint || TINT_NORMAL;
    const slots = pool.slots;
    for (let i = 0; i < slots.length; i++) {
      const s = slots[i];
      if (!s.active) continue;
      const progress = clamp(1 - s.timer / s.duration, 0, 1);
      const alpha = 0.16 + 0.48 * Math.sin(progress * Math.PI * 0.82);
      const color = s.color || pal.accent;
      ctx.save();
      if (s.kind === 'lane') {
        // Carriles FORJA: menta con flechas '>' y SEGURO; coral con nucleo
        // legible; senuelo gris discontinuo. El mismo dato sirve al dibujo y QA.
        const left = s.x;
        const top = s.y;
        const width = s.targetX > 0 ? s.targetX : Math.max(1, s.radius * 2);
        const height = s.targetY > 0 ? s.targetY : 640;
        const cx = left + width * 0.5;
        const mode = s.mode || (s.decoy ? 'decoy' : 'danger');
        if (mode === 'decoy') {
          ctx.globalAlpha = Math.min(0.78, 0.34 + alpha * 0.5);
          ctx.strokeStyle = color || '#7f8790';
          ctx.lineWidth = Math.max(1.2, s.width);
          ctx.setLineDash([8, 9]);
          ctx.beginPath();
          ctx.moveTo(cx, top);
          ctx.lineTo(cx, top + height);
          if (width > 10) {
            ctx.moveTo(left, top);
            ctx.lineTo(left, top + height);
            ctx.moveTo(left + width, top);
            ctx.lineTo(left + width, top + height);
          }
          ctx.stroke();
          ctx.setLineDash([]);
        } else if (mode === 'safe') {
          const pulse = 0.5 + 0.5 * Math.sin(progress * Math.PI);
          ctx.globalAlpha = 0.12 + 0.10 * pulse;
          ctx.fillStyle = color || pal.safe;
          ctx.fillRect(left, top, width, height);
          ctx.globalAlpha = Math.min(0.9, 0.46 + alpha * 0.6);
          ctx.strokeStyle = color || pal.safe;
          ctx.lineWidth = s.width;
          ctx.setLineDash([]);
          ctx.strokeRect(left + 1, top + 1, Math.max(1, width - 2), Math.max(1, height - 2));
          ctx.fillStyle = color || pal.safe;
          ctx.font = 'bold 16px Cascadia Mono, Consolas, monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          const arrowCount = s.arrows > 0 ? Math.max(1, Math.round(s.arrows)) : 3;
          for (let a = 0; a < arrowCount; a++) {
            const ay = top + height * ((a + 0.6) / (arrowCount + 0.8));
            ctx.globalAlpha = 0.55 + 0.3 * Math.sin(progress * Math.PI + a * 0.7);
            ctx.fillText('>', cx, ay);
          }
          if (s.label) {
            const ly = top + height * 0.78;
            const labelW = Math.min(Math.max(48, width - 10), 92);
            ctx.globalAlpha = 0.74;
            ctx.fillStyle = 'rgba(8,13,26,.74)';
            ctx.fillRect(cx - labelW * 0.5, ly - 10, labelW, 20);
            ctx.globalAlpha = 0.96;
            ctx.fillStyle = color || pal.safe;
            ctx.font = 'bold 12px Cascadia Mono, Consolas, monospace';
            ctx.fillText(s.label, cx, ly);
          }
        } else {
          const pulse = 0.5 + 0.5 * Math.sin(progress * Math.PI);
          ctx.globalAlpha = 0.10 + 0.10 * pulse;
          ctx.fillStyle = color || pal.danger;
          ctx.fillRect(left, top, width, height);
          ctx.globalAlpha = Math.min(0.95, 0.4 + alpha * 0.62);
          ctx.strokeStyle = color || pal.danger;
          ctx.lineWidth = s.width;
          ctx.setLineDash([]);
          ctx.strokeRect(left + 1, top + 1, Math.max(1, width - 2), Math.max(1, height - 2));
          ctx.globalAlpha = Math.min(0.92, 0.44 + alpha * 0.58);
          ctx.strokeStyle = s.core || pal.core;
          ctx.lineWidth = Math.max(2, s.width * 0.55);
          ctx.beginPath();
          ctx.moveTo(cx, top);
          ctx.lineTo(cx, top + height);
          ctx.stroke();
        }
      } else if (s.kind === 'line') {
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = color;
        ctx.lineWidth = s.width;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(s.targetX, s.targetY);
        ctx.stroke();
        ctx.globalAlpha = alpha * 0.75;
        ctx.strokeStyle = s.core || pal.core;
        ctx.lineWidth = Math.max(1, s.width * 0.35);
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(s.targetX, s.targetY);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(s.targetX, s.targetY, 8 + progress * 6, 0, TAU);
        ctx.stroke();
      } else if (s.kind === 'ring') {
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = color;
        ctx.lineWidth = s.width;
        ctx.setLineDash([7, 7]);
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.radius * (0.92 + progress * 0.12), 0, TAU);
        ctx.stroke();
        ctx.setLineDash([]);
        // Hueco seguro en menta: se lee antes de que el anillo exista.
        ctx.globalAlpha = Math.min(0.85, alpha + 0.25);
        ctx.strokeStyle = pal.safe;
        ctx.lineWidth = Math.max(2.5, s.width * 1.4);
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.radius * (0.92 + progress * 0.12),
          s.gapAngle - s.gapWidth * 0.5, s.gapAngle + s.gapWidth * 0.5);
        ctx.stroke();
        if (s.core) {
          ctx.globalAlpha = alpha;
          ctx.fillStyle = s.core;
          ctx.beginPath();
          ctx.arc(s.x, s.y, 3.2, 0, TAU);
          ctx.fill();
        }
      } else {
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = color;
        ctx.lineWidth = s.width;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.radius * (0.55 + progress * 0.7), 0, TAU);
        ctx.stroke();
        ctx.globalAlpha = alpha * 0.7;
        ctx.strokeStyle = s.core || pal.core;
        ctx.lineWidth = Math.max(1, s.width * 0.4);
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.radius * (0.3 + progress * 0.45), 0, TAU);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  /* Micro senal de juice compatible con el hit-stop/shake existente.
     No toca el loop: solo eleva los topes actuales si el motor los soporta. */
  function microJuice(state, strength, options) {
    if (!state) return;
    const opts = options || {};
    const s = num(strength, 1);
    if (strictFinite(state.shake)) state.shake = Math.max(state.shake, 1.8 * s);
    const hit = num(opts.hitstop, 0);
    if (hit > 0 && strictFinite(state.hitstop)) {
      state.hitstop = Math.max(state.hitstop, Math.min(hit, 0.025));
    }
  }

  function strictFinite(v) {
    return typeof v === 'number' && Number.isFinite(v);
  }

  NK.DanmakuCore = {
    VERSION: '1.0.0',
    PALETTE: PALETTE,
    tint: tint,
    num: num,
    clamp: clamp,
    wrapAngle: wrapAngle,
    smoothstep: smoothstep,
    fan: fan,
    ring: ring,
    spiral: spiral,
    curtain: curtain,
    aimedBurst: aimedBurst,
    createTelegraphPool: createTelegraphPool,
    emitTelegraph: function (pool, params) { return pool ? pool.emit(params) : null; },
    drawTelegraphs: drawTelegraphs,
    microJuice: microJuice,
  };
})(window.NK = window.NK || {});
