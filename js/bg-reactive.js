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
    base: '#080d1a', steel: '105,124,148', ash: '108,119,135', rust: '107,88,91', abyss: '84,26,42'
  };
  let lastShockAt = -100;
  let lastBoss = null;
  let lastHp = 0;
  let lastPhase = 0;
  const lastOutput = { bpm: 96, beat: 0, phase: 1, phase2: false, speed: 1, color: '', tilt: 0, shock: 0, count: 48, quiet: false };
  const frameSettings = { quiet: false, high: false, count: 48 };
  function nodeName(st) {
    const boss = st && st.boss && st.boss.def;
    if (boss && boss.name) return boss.name;
    const def = NK.BOSSES && NK.BOSSES[Math.max(0, Number(st && st.nodeIndex) || 0)];
    return def && def.name || '';
  }
  function palette(st) {
    if (st && st.diff && st.diff.key === 'maximo') return COLORS.abyss;
    const n = nodeName(st);
    if (/COLMENA/.test(n)) return COLORS.steel;
    if (/FORJA/.test(n)) return COLORS.rust;
    if (/CANCERBERO/.test(n)) return COLORS.ash;
    return '91,108,132';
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
  function draw(c, st) {
    if (!c || !st || !(st.W > 0) || !(st.H > 0)) return null;
    const opt = settings(st), phase = Number(st.boss && st.boss.phase) || 1;
    const hp = Number(st.boss && st.boss.hp) || 0;
    updateEvents(st, hp, phase);
    const bpm = Math.max(30, Math.min(220, Number(st.music && st.music.bpm) || Number(st.music && st.music.targetBpm) || 96));
    const t = Number(st.time) || 0, beat = opt.quiet ? 0 : (1 + Math.sin(t * bpm * Math.PI / 30)) * .5;
    const phase2 = phase >= 2, speed = opt.quiet ? 0 : (phase2 ? 1.12 : 1) * (st.diff && st.diff.key === 'maximo' ? 1.035 : 1);
    const color = palette(st), tilt = opt.quiet || !st.player ? 0 : Math.max(-1, Math.min(1, (st.player.x / st.W - .5) * .34));
    const shock = opt.quiet ? 0 : Math.max(0, 1 - (t - lastShockAt) / .48);
    lastOutput.bpm = bpm; lastOutput.beat = beat; lastOutput.phase = phase; lastOutput.phase2 = phase2;
    lastOutput.speed = speed; lastOutput.color = color; lastOutput.tilt = tilt; lastOutput.shock = shock;
    lastOutput.count = opt.count; lastOutput.quiet = opt.quiet;
    const cx = st.W * .5 + tilt * st.W * .06, horizon = st.H * .33;
    c.save(); c.lineWidth = 1; c.strokeStyle = 'rgba(' + color + ',' + (opt.high ? .018 : .032 + beat * .009) + ')';
    // Capa lejana: fuga vertical, grilla de perspectiva y pulso atado al BPM.
    for (let i = -5; i <= 5; i++) { c.beginPath(); c.moveTo(cx, horizon); c.lineTo(cx + i * st.W * .19, st.H); c.stroke(); }
    for (let i = 0; i < 8; i++) { const p = ((i / 8 + t * .018 * speed) % 1); const y = horizon + p * p * (st.H - horizon); c.beginPath(); c.moveTo(0, y); c.lineTo(st.W, y); c.stroke(); }
    const rings = /VIGÍA|ESPIRAL|ORÁCULO|LEVIATÁN/.test(nodeName(st));
    // Capa media: arquitectura en escala 1/z, siempre en el margen de luminancia.
    c.strokeStyle = 'rgba(' + color + ',' + (opt.high ? .014 : .025 + beat * .006) + ')';
    for (let i = 0; i < 5; i++) {
      const z = ((i / 5 + t * .035 * speed) % 1), r = 18 + z * Math.max(st.W, st.H) * .44;
      const x = cx + (i % 2 ? -1 : 1) * st.W * (.2 + z * .24);
      const y = horizon + z * st.H * .42;
      c.beginPath();
      if (rings) c.ellipse(cx, y, r * .72, r * .22, 0, 0, Math.PI * 2);
      else if (/COLMENA/.test(nodeName(st))) { for (let k = 0; k <= 6; k++) { const a = k * Math.PI / 3; const px = x + Math.cos(a) * r * .35, py = y + Math.sin(a) * r * .35; if (!k) c.moveTo(px, py); else c.lineTo(px, py); } }
      else { c.moveTo(x - r * .25, y + r * .5); c.lineTo(x - r * .18, y - r * .5); c.lineTo(x + r * .18, y - r * .5); c.lineTo(x + r * .25, y + r * .5); c.closePath(); }
      c.stroke();
    }
    // Capa cercana: deriva pooled fija, desplazada contra el movimiento horizontal.
    c.fillStyle = 'rgba(' + color + ',' + (opt.high ? .025 : .055) + ')';
    const count = Math.min(MAX_PARTICLES, opt.count);
    for (let i = 0; i < count; i++) { const p = particles[i]; if (!opt.quiet) p.y = (p.y + .0008 * speed * (1.25 - p.z)) % 1; const x = ((p.x + tilt * -.06 + 1) % 1) * st.W, y = p.y * st.H; c.fillRect(x, y, 1 + p.z, 1 + p.z); }
    if (shock > 0) { c.strokeStyle = 'rgba(' + color + ',' + (.06 * shock) + ')'; c.beginPath(); c.arc(cx, horizon, (1 - shock) * st.W * .46, 0, Math.PI * 2); c.stroke(); }
    c.restore(); return lastOutput;
  }
  NK.BGReactive = { draw, particlePool: particles, getLastOutput: function () { return lastOutput; } };
})(typeof window !== 'undefined' ? window : globalThis);
