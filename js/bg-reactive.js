(function (root) {
  'use strict';
  const NK = root.NK = root.NK || {};
  const MAX_PARTICLES = 96;
  const particles = new Array(MAX_PARTICLES);
  for (let i = 0; i < MAX_PARTICLES; i++) {
    particles[i] = { x: ((i * 73) % 997) / 997, y: ((i * 193) % 991) / 991,
      z: .15 + ((i * 37) % 83) / 100, drift: ((i % 7) - 3) * .00013 };
  }
  const COLORS = {
    base: '#080d1a',
    abyss: '84,26,42',
    nodes: {
      1: '88,128,136',   // VIGIA: lente fria
      2: '116,136,112',  // COLMENA: tejido de cultivo
      3: '126,112,96',   // TALADRO: tunel mineral
      4: '92,118,148',   // ESPIRAL: corriente abisal
      5: '118,108,94',   // CARRONERO: drenaje de restos
      6: '128,96,118',   // GEMINIS: camara dual
      7: '132,88,78',    // FORJA: camara termica
      8: '108,119,135',  // CANCERBERO: tres carriles blindados
      9: '112,106,144',  // ORACULO: archivo de invasores
      10: '96,132,126',  // LEVIATAN: boveda terminal
    },
  };
  let lastShockAt = -100;
  let lastBoss = null;
  let lastHp = 0;
  let lastPhase = 0;
  const lastOutput = { bpm: 96, beat: 0, phase: 1, phase2: false, speed: 1, color: '', tilt: 0, shock: 0, count: 48, quiet: false, nodeId: 1 };
  const frameSettings = { quiet: false, high: false, count: 48 };
  function nodeName(st) {
    const boss = st && st.boss && st.boss.def;
    if (boss && boss.name) return boss.name;
    const def = NK.BOSSES && NK.BOSSES[Math.max(0, Number(st && st.nodeIndex) || 0)];
    return def && def.name || '';
  }
  function nodeId(st) {
    const boss = st && st.boss && st.boss.def;
    if (boss && Number.isFinite(Number(boss.id)) && Number(boss.id) >= 1) return Math.min(10, Math.max(1, Number(boss.id)));
    const name = nodeName(st);
    if (/VIGÍA|VIGIA/.test(name)) return 1;
    if (/COLMENA/.test(name)) return 2;
    if (/TALADRO/.test(name)) return 3;
    if (/ESPIRAL/.test(name)) return 4;
    if (/CARROÑERO|CARRONERO/.test(name)) return 5;
    if (/GÉMINIS|GEMINIS/.test(name)) return 6;
    if (/FORJA/.test(name)) return 7;
    if (/CANCERBERO/.test(name)) return 8;
    if (/ORÁCULO|ORACULO/.test(name)) return 9;
    if (/LEVIATÁN|LEVIATAN/.test(name)) return 10;
    const idx = Math.max(0, Math.min(9, Number(st && st.nodeIndex) || 0));
    return idx + 1;
  }
  function palette(st, id) {
    if (st && st.diff && st.diff.key === 'maximo') return COLORS.abyss;
    return COLORS.nodes[id] || '91,108,132';
  }
  function settings(st) {
    const s = (NK.save && NK.save.data && NK.save.data.settings) || {};
    const cap = (NK.JUICE && NK.JUICE.particleCap) || 520;
    const slow = (st && st.particleCap && st.particleCap < cap) || s.decoration === 'reducido' || s.decoration === 'apagado';
    frameSettings.quiet = !!(s.reduceMotion || s.highContrast || slow);
    frameSettings.high = !!s.highContrast;
    frameSettings.count = s.decoration === 'apagado' ? 0 : (slow || s.reduceMotion || s.highContrast) ? 12 : 48;
    return frameSettings;
  }
  function updateEvents(st, hp, phase) {
    const boss = st.boss;
    if (!boss) { lastBoss = null; lastHp = 0; lastPhase = 0; return; }
    if (boss !== lastBoss) { lastBoss = boss; lastHp = hp; lastPhase = phase; return; }
    if (phase > lastPhase || (lastHp > 0 && hp < lastHp - Math.max(18, (boss.maxHp || 1) * .035))) lastShockAt = st.time || 0;
    lastHp = hp; lastPhase = phase;
  }
  function drawNodeArchitecture(c, id, W, H, cx, horizon, t, speed, beat, quiet) {
    const maxDim = Math.max(W, H);
    if (id === 1) {
      // VIGIA: anillos de lente + barrido de escaneo lento.
      for (let i = 0; i < 5; i++) {
        const z = ((i / 5 + t * .032 * speed) % 1);
        const r = 20 + z * maxDim * .42;
        c.beginPath(); c.ellipse(cx, horizon + z * H * .42, r * .74, r * .22, 0, 0, Math.PI * 2); c.stroke();
      }
      if (!quiet) {
        const sy = ((t * .08 * speed) % 1) * H;
        c.beginPath(); c.moveTo(0, sy); c.lineTo(W, sy); c.stroke();
      }
    } else if (id === 2) {
      // COLMENA: celdas hexagonales organicas alternadas.
      for (let i = 0; i < 6; i++) {
        const z = ((i / 6 + t * .030 * speed) % 1);
        const r = (22 + z * maxDim * .36) * .36;
        const x = cx + (i % 2 ? -1 : 1) * W * (.16 + z * .24);
        const y = horizon + z * H * .48;
        c.beginPath();
        for (let k = 0; k <= 6; k++) {
          const a = k * Math.PI / 3;
          const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
          if (!k) c.moveTo(px, py); else c.lineTo(px, py);
        }
        c.stroke();
      }
    } else if (id === 3) {
      // TALADRO: costillas octogonales de tunel en fuga.
      for (let i = 0; i < 5; i++) {
        const z = ((i / 5 + t * .042 * speed) % 1);
        const rx = 28 + z * W * .46, ry = 18 + z * H * .34;
        const y = horizon + z * H * .36;
        c.beginPath();
        for (let k = 0; k <= 8; k++) {
          const a = k * Math.PI / 4 + Math.PI / 8;
          const px = cx + Math.cos(a) * rx, py = y + Math.sin(a) * ry;
          if (!k) c.moveTo(px, py); else c.lineTo(px, py);
        }
        c.stroke();
      }
    } else if (id === 4) {
      // ESPIRAL: arcos helicoidales rotatorios alrededor del horizonte.
      const rot = quiet ? 0 : t * .28 * speed;
      for (let i = 0; i < 5; i++) {
        const z = ((i / 5 + t * .035 * speed) % 1);
        const r = 24 + z * maxDim * .44;
        const a0 = rot + i * 1.25;
        c.beginPath(); c.arc(cx, horizon + z * H * .30, r * .62, a0, a0 + Math.PI * .78); c.stroke();
      }
    } else if (id === 5) {
      // CARRONERO: canales de drenaje convergentes hacia el sumidero central.
      for (let i = 0; i < 5; i++) {
        const z = ((i / 5 + t * .036 * speed) % 1);
        const span = 28 + z * W * .44;
        const y = horizon + z * H * .50;
        c.beginPath();
        c.moveTo(cx - span, y - 16); c.lineTo(cx - span * .36, y + 18);
        c.moveTo(cx + span, y - 16); c.lineTo(cx + span * .36, y + 18);
        c.stroke();
      }
    } else if (id === 6) {
      // GEMINIS: doble columna de halos en espejo con puentes de sincronia.
      for (let i = 0; i < 4; i++) {
        const z = ((i / 4 + t * .034 * speed) % 1);
        const r = 14 + z * maxDim * .16;
        const sep = W * (.16 + z * .16);
        const y = horizon + z * H * .46;
        c.beginPath(); c.arc(cx - sep, y, r, 0, Math.PI * 2); c.stroke();
        c.beginPath(); c.arc(cx + sep, y, r, 0, Math.PI * 2); c.stroke();
        c.beginPath(); c.moveTo(cx - sep + r, y); c.lineTo(cx + sep - r, y); c.stroke();
      }
    } else if (id === 7) {
      // FORJA: costillas de horno + bandas termicas en paralaje ascendente.
      for (let i = 0; i < 5; i++) {
        const z = ((i / 5 + t * .032 * speed) % 1);
        const r = 18 + z * maxDim * .42;
        const x = cx + (i % 2 ? -1 : 1) * W * (.22 + z * .22);
        const y = horizon + z * H * .44;
        c.beginPath();
        c.moveTo(x - r * .24, y + r * .46); c.lineTo(x - r * .16, y - r * .46);
        c.lineTo(x + r * .16, y - r * .46); c.lineTo(x + r * .24, y + r * .46);
        c.closePath(); c.stroke();
      }
      if (!quiet) {
        for (let b = 0; b < 3; b++) {
          const hy = H - (((b / 3 + t * .055 * speed) % 1) * H);
          c.beginPath(); c.moveTo(W * .12, hy); c.lineTo(W * .88, hy); c.stroke();
        }
      }
    } else if (id === 8) {
      // CANCERBERO: tres carriles blindados y compuertas transversales.
      for (let lane = -1; lane <= 1; lane++) {
        const bx = cx + lane * W * .24;
        c.beginPath(); c.moveTo(cx + lane * W * .09, horizon); c.lineTo(bx, H); c.stroke();
      }
      for (let i = 0; i < 4; i++) {
        const z = ((i / 4 + t * .040 * speed) % 1);
        const y = horizon + z * z * (H - horizon);
        const w = W * (.28 + z * .54);
        c.beginPath(); c.moveTo(cx - w * .5, y); c.lineTo(cx + w * .5, y); c.stroke();
      }
    } else if (id === 9) {
      // ORACULO: reticula de archivo con rombos de lectura.
      for (let i = 0; i < 5; i++) {
        const z = ((i / 5 + t * .028 * speed) % 1);
        const r = 20 + z * maxDim * .28;
        const y = horizon + z * H * .44;
        c.beginPath();
        c.moveTo(cx, y - r * .42); c.lineTo(cx + r * .68, y);
        c.lineTo(cx, y + r * .42); c.lineTo(cx - r * .68, y);
        c.closePath(); c.stroke();
      }
    } else {
      // LEVIATAN (Nodo 10): boveda terminal + arcos de costilla y anillo de latido.
      for (let i = 0; i < 5; i++) {
        const z = ((i / 5 + t * .034 * speed) % 1);
        const r = 24 + z * maxDim * .48;
        const y = horizon + z * H * .40;
        c.beginPath(); c.ellipse(cx, y, r * .82, r * .26, 0, 0, Math.PI * 2); c.stroke();
      }
      const pulseR = 44 + beat * 28;
      c.beginPath(); c.arc(cx, horizon, pulseR, 0, Math.PI * 2); c.stroke();
    }
  }
  function draw(c, st) {
    if (!c || !st || !(st.W > 0) || !(st.H > 0)) return null;
    const opt = settings(st), phase = Number(st.boss && st.boss.phase) || 1;
    const hp = Number(st.boss && st.boss.hp) || 0;
    const id = nodeId(st);
    updateEvents(st, hp, phase);
    const bpm = Math.max(30, Math.min(220, Number(st.music && st.music.bpm) || Number(st.music && st.music.targetBpm) || 96));
    const t = Number(st.time) || 0, beat = opt.quiet ? 0 : (1 + Math.sin(t * bpm * Math.PI / 30)) * .5;
    const phase2 = phase >= 2, speed = opt.quiet ? 0 : (phase2 ? 1.12 : 1) * (st.diff && st.diff.key === 'maximo' ? 1.035 : 1);
    const color = palette(st, id), tilt = opt.quiet || !st.player ? 0 : Math.max(-1, Math.min(1, (st.player.x / st.W - .5) * .34));
    const shock = opt.quiet ? 0 : Math.max(0, 1 - (t - lastShockAt) / .48);
    const comboLevel = opt.quiet ? 0 : Math.min(1, (Number(st.combo) || 0) / 30);
    lastOutput.bpm = bpm; lastOutput.beat = beat; lastOutput.phase = phase; lastOutput.phase2 = phase2;
    lastOutput.speed = speed; lastOutput.color = color; lastOutput.tilt = tilt; lastOutput.shock = shock;
    lastOutput.combo = comboLevel;
    lastOutput.count = opt.count; lastOutput.quiet = opt.quiet; lastOutput.nodeId = id;
    const cx = st.W * .5 + tilt * st.W * .06, horizon = st.H * .33;
    c.save(); c.lineWidth = 1; c.strokeStyle = 'rgba(' + color + ',' + (opt.high ? .018 : .032 + beat * .009) + ')';
    // Franjas laterales reactivas al Combo Meter (sutiles, 0 alocaciones).
    if (comboLevel > 0.01) {
      const bandW = Math.max(4, Math.round(st.W * (0.012 + comboLevel * 0.018)));
      const bandCol = (st.diff && st.diff.key === 'maximo') ? '217,56,74' : '120,216,194';
      c.fillStyle = 'rgba(' + bandCol + ',' + (0.025 + comboLevel * (0.075 + beat * 0.025)) + ')';
      c.fillRect(0, 0, bandW, st.H);
      c.fillRect(st.W - bandW, 0, bandW, st.H);
    }
    // Capa lejana: fuga vertical, grilla de perspectiva y pulso atado al BPM.
    for (let i = -5; i <= 5; i++) { c.beginPath(); c.moveTo(cx, horizon); c.lineTo(cx + i * st.W * .19, st.H); c.stroke(); }
    for (let i = 0; i < 8; i++) { const p = ((i / 8 + t * .018 * speed) % 1); const y = horizon + p * p * (st.H - horizon); c.beginPath(); c.moveTo(0, y); c.lineTo(st.W, y); c.stroke(); }
    // Capa media: arquitectura espacial unica de cada Nodo en paralaje 1/z.
    c.strokeStyle = 'rgba(' + color + ',' + (opt.high ? .014 : .028 + beat * .007) + ')';
    drawNodeArchitecture(c, id, st.W, st.H, cx, horizon, t, speed, beat, opt.quiet);
    // Capa cercana: deriva pooled fija, desplazada contra el movimiento horizontal.
    c.fillStyle = 'rgba(' + color + ',' + (opt.high ? .025 : .055) + ')';
    const count = Math.min(MAX_PARTICLES, opt.count);
    for (let i = 0; i < count; i++) { const p = particles[i]; if (!opt.quiet) p.y = (p.y + .0008 * speed * (1.25 - p.z)) % 1; const x = ((p.x + tilt * -.06 + 1) % 1) * st.W, y = p.y * st.H; c.fillRect(x, y, 1 + p.z, 1 + p.z); }
    if (shock > 0) { c.strokeStyle = 'rgba(' + color + ',' + (.06 * shock) + ')'; c.beginPath(); c.arc(cx, horizon, (1 - shock) * st.W * .46, 0, Math.PI * 2); c.stroke(); }
    c.restore(); return lastOutput;
  }
  NK.BGReactive = { draw, particlePool: particles, getLastOutput: function () { return lastOutput; } };
})(typeof window !== 'undefined' ? window : globalThis);
