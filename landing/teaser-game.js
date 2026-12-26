/* Mini-juego aislado de 20 s: nave FARO contra KRAKEN (sin dependencias del juego). */
(function () {
  'use strict';

  const canvas = document.getElementById('teaser-canvas');
  if (!canvas || typeof canvas.getContext !== 'function') return;
  const ctx = canvas.getContext('2d');

  const overlay = document.getElementById('teaser-overlay');
  const startBtn = document.getElementById('teaser-start');
  const fullLink = document.getElementById('teaser-full-link');
  const tagEl = document.getElementById('teaser-status-tag');
  const titleEl = document.getElementById('teaser-overlay-title');
  const descEl = document.getElementById('teaser-overlay-desc');
  const resBox = document.getElementById('teaser-result');
  const resTimeEl = document.getElementById('teaser-res-time');
  const resSealEl = document.getElementById('teaser-res-seal');
  const hudTime = document.getElementById('teaser-time');
  const hudWave = document.getElementById('teaser-wave');
  const hudSeal = document.getElementById('teaser-seal');
  const teaserShell = canvas.closest('.teaser-shell');

  /* Protocolo global: BASE o ABISMO (lee <html data-protocol> sin tocar el runtime del juego) */
  function isAbyss() { return document.documentElement.getAttribute('data-protocol') === 'abismo'; }
  function palette() {
    return isAbyss()
      ? { bg: '#14060d', glow: 'rgba(168,78,88,.22)', star: 'rgba(232,226,210,.36)', ring: '#a84e58', fan: '#d19a62', spiral: '#e0868e', core: '#f0a3ab', boss: '#a84e58', ship: '#e8e2d2', bulletCore: '#ffe1d6' }
      : { bg: '#060a14', glow: 'rgba(120,216,194,.10)', star: 'rgba(232,226,210,.55)', ring: '#78d8c2', fan: '#d19a62', spiral: '#a84e58', core: '#78d8c2', boss: '#78d8c2', ship: '#78d8c2', bulletCore: '#e8e2d2' };
  }
  const MODE = {
    base: { ringCount: 16, ringSpeed: 138, fanCount: 7, fanSpread: 1.05, fanSpeed: 168, spiralArms: 2, spiralSpeed: 158, ringEvery: 1.05, fanEvery: 0.85, spiralEvery: 0.14, playerSpeed: 260 },
    abismo: { ringCount: 24, ringSpeed: 166, fanCount: 10, fanSpread: 1.2, fanSpeed: 206, spiralArms: 3, spiralSpeed: 194, ringEvery: 0.82, fanEvery: 0.62, spiralEvery: 0.095, playerSpeed: 300 },
  };
  function modeCfg() { return isAbyss() ? MODE.abismo : MODE.base; }

  const LOGICAL_W = 480;
  const LOGICAL_H = 540;
  const DURATION = 20.0;
  const DPR = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = LOGICAL_W * DPR;
  canvas.height = LOGICAL_H * DPR;
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);

  // RNG determinista con semilla fija
  let seed = 0x5EC705;
  function resetRng() { seed = 0x5EC705; }
  function rand() {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  }

  let running = false;
  let paused = false;
  let ended = false;
  let elapsed = 0;
  let sealBroken = false;
  let invuln = 0;
  let spawnTimer = 0;
  let wave = 1;
  let spiralAngle = 0;
  let lastTs = 0;
  let rafId = 0;
  let moving = false;
  let pointerActive = false;

  const player = { x: LOGICAL_W / 2, y: LOGICAL_H - 96, r: 5 };
  const boss = { x: LOGICAL_W / 2, y: 88 };
  const bullets = [];
  const stars = Array.from({ length: 42 }, (_, i) => ({
    x: ((i * 73) % LOGICAL_W),
    y: ((i * 127) % LOGICAL_H),
    r: (i % 3 === 0) ? 1.8 : 1.0,
    s: 16 + (i % 4) * 10,
  }));
  const keys = Object.create(null);

  function setHud() {
    if (hudTime) hudTime.textContent = elapsed.toFixed(1).padStart(4, '0') + ' / 20.0 s';
    if (hudWave) hudWave.textContent = (isAbyss() ? 'ABISMO · ' : '') + 'OLEADA ' + wave + ' / 3';
    if (teaserShell) teaserShell.classList.toggle('is-abismo', isAbyss());
    if (hudSeal) {
      hudSeal.textContent = 'SELLO: ' + (sealBroken ? 'ROTO' : 'INTACTO');
      hudSeal.classList.toggle('intact', !sealBroken);
      hudSeal.classList.toggle('broken', sealBroken);
    }
  }

  function showOverlay(tag, title, desc, btnLabel, showResult, won) {
    if (tagEl) tagEl.textContent = tag;
    if (titleEl) titleEl.textContent = title;
    if (descEl) descEl.textContent = desc;
    if (startBtn) startBtn.textContent = btnLabel;
    if (resBox) resBox.hidden = !showResult;
    if (resTimeEl) resTimeEl.textContent = elapsed.toFixed(1) + ' s';
    if (resSealEl) resSealEl.textContent = sealBroken ? 'ROTO' : 'INTACTO';
    if (fullLink) fullLink.hidden = !showResult;
    if (overlay) overlay.hidden = false;
    if (won && tagEl) tagEl.style.color = isAbyss() ? '#e0868e' : '#78d8c2';
    else if (tagEl) tagEl.style.color = '#d19a62';
  }

  function resetState() {
    resetRng();
    elapsed = 0;
    sealBroken = false;
    invuln = 0;
    spawnTimer = 0.25;
    wave = 1;
    spiralAngle = 0;
    bullets.length = 0;
    player.x = LOGICAL_W / 2;
    player.y = LOGICAL_H - 96;
    ended = false;
    paused = false;
    setHud();
  }

  function spawnRing(count, speed, gapCount, offset) {
    const step = (Math.PI * 2) / count;
    const g1 = Math.round(count * 0.25), g2 = Math.round(count * 0.75);
    for (let i = 0; i < count; i++) {
      if (gapCount === 2 && (i === g1 || i === g1 + 1 || i === g2 || i === g2 + 1)) continue;
      const a = offset + i * step;
      bullets.push({ x: boss.x, y: boss.y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, r: 4.5, color: palette().ring });
    }
  }

  function spawnFan(count, spread, speed) {
    const aim = Math.atan2(player.y - boss.y, player.x - boss.x);
    for (let i = 0; i < count; i++) {
      const t = count > 1 ? i / (count - 1) - 0.5 : 0;
      const a = aim + t * spread;
      bullets.push({ x: boss.x, y: boss.y + 12, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, r: 4.5, color: palette().fan });
    }
  }

  function spawnDoubleSpiral(speed) {
    const arms = modeCfg().spiralArms;
    for (let k = 0; k < arms; k++) {
      const a = spiralAngle + k * (Math.PI * 2) / arms;
      bullets.push({ x: boss.x, y: boss.y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, r: 4.2, color: palette().spiral });
    }
    const r = Math.floor(rand() * 2);
    const step = isAbyss() ? 1.25 : 1;
    if (r === 0) spiralAngle += 0.42 * step; else spiralAngle += 0.36 * step;
  }

  function finish(won) {
    running = false;
    ended = true;
    if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
    setHud();
    if (won) {
      showOverlay(
        'PRUEBA COMPLETADA',
        sealBroken ? 'Sobreviviste los 20 s' : 'SELLO intacto',
        'Has superado las tres oleadas de calibración. En la incursión real esperan 10 Nodos y PROTOCOLO ABISMO.',
        'Reintentar',
        true,
        true
      );
    } else {
      showOverlay(
        'SEÑAL CORTADA',
        'KRAKEN te leyó',
        'Segundo impacto registrado. Reintenta para memorizar el hueco o entra a la incursión completa.',
        'Reintentar',
        true,
        false
      );
    }
  }

  function pauseGame() {
    if (!running || paused) return;
    paused = true;
    if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
    showOverlay('EN PAUSA', 'Simulación detenida', 'Pulsa continuar o Enter para retomar la prueba.', 'Continuar', false, false);
  }

  function startOrResume() {
    if (paused && !ended) {
      paused = false;
      if (overlay) overlay.hidden = true;
      lastTs = performance.now();
      rafId = requestAnimationFrame(loop);
      return;
    }
    resetState();
    running = true;
    if (overlay) overlay.hidden = true;
    lastTs = performance.now();
    rafId = requestAnimationFrame(loop);
  }

  function update(dt) {
    elapsed += dt;
    if (elapsed >= DURATION) {
      elapsed = DURATION;
      finish(true);
      return;
    }
    if (invuln > 0) invuln = Math.max(0, invuln - dt);

    // Movimiento por teclado
    let dx = 0, dy = 0;
    if (keys.ArrowLeft || keys.KeyA) dx -= 1;
    if (keys.ArrowRight || keys.KeyD) dx += 1;
    if (keys.ArrowUp || keys.KeyW) dy -= 1;
    if (keys.ArrowDown || keys.KeyS) dy += 1;
    if (dx || dy) {
      const len = Math.hypot(dx, dy);
      const speed = modeCfg().playerSpeed;
      player.x += (dx / len) * speed * dt;
      player.y += (dy / len) * speed * dt;
      moving = true;
    } else if (!pointerActive) {
      moving = false;
    }
    player.x = Math.max(18, Math.min(LOGICAL_W - 18, player.x));
    player.y = Math.max(120, Math.min(LOGICAL_H - 22, player.y));

    // Oleadas: 0-6.5 (anillo), 6.5-13 (abanico), 13-20 (espiral doble)
    wave = elapsed < 6.5 ? 1 : elapsed < 13 ? 2 : 3;
    spawnTimer -= dt;
    if (spawnTimer <= 0) {
      const cfg = modeCfg();
      if (wave === 1) {
        spawnRing(cfg.ringCount, cfg.ringSpeed, 2, elapsed * 0.35);
        spawnTimer = cfg.ringEvery;
      } else if (wave === 2) {
        spawnFan(cfg.fanCount, cfg.fanSpread, cfg.fanSpeed);
        spawnTimer = cfg.fanEvery;
      } else {
        spawnDoubleSpiral(cfg.spiralSpeed);
        spawnTimer = cfg.spiralEvery;
      }
    }

    for (let i = bullets.length - 1; i >= 0; i--) {
      const b = bullets[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.x < -20 || b.x > LOGICAL_W + 20 || b.y < -20 || b.y > LOGICAL_H + 20) {
        bullets.splice(i, 1);
        continue;
      }
      if (invuln <= 0) {
        const d2 = (b.x - player.x) * (b.x - player.x) + (b.y - player.y) * (b.y - player.y);
        const hr = b.r + player.r;
        if (d2 <= hr * hr) {
          bullets.splice(i, 1);
          if (!sealBroken) {
            sealBroken = true;
            invuln = 1.1;
          } else {
            finish(false);
            return;
          }
        }
      }
    }

    for (const s of stars) {
      s.y += s.s * dt;
      if (s.y > LOGICAL_H) s.y -= LOGICAL_H;
    }
    setHud();
  }

  function draw() {
    const p = palette();
    ctx.fillStyle = p.bg;
    ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

    // Halo del jefe (carmesí en ABISMO, menta en BASE)
    const halo = ctx.createRadialGradient(boss.x, boss.y, 10, boss.x, boss.y, 190);
    halo.addColorStop(0, p.glow);
    halo.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

    // Estrellas
    ctx.fillStyle = p.star;
    for (const s of stars) {
      ctx.fillRect(s.x, s.y, s.r, s.r);
    }

    // Jefe / nodo central
    ctx.save();
    ctx.translate(boss.x, boss.y);
    ctx.strokeStyle = isAbyss() ? (wave === 2 ? p.fan : p.boss) : (wave === 3 ? '#a84e58' : wave === 2 ? '#d19a62' : '#78d8c2');
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, 26, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = isAbyss() ? '#200a12' : '#111728';
    ctx.fill();
    ctx.fillStyle = isAbyss() ? (wave === 3 ? p.core : p.boss) : (wave === 3 ? '#a84e58' : '#78d8c2');
    ctx.beginPath();
    ctx.arc(0, 0, 8 + Math.sin(elapsed * (isAbyss() ? 8 : 5)) * 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Balas
    for (const b of bullets) {
      ctx.fillStyle = b.color;
      ctx.beginPath;
      ctx.arc(b.x, b.y, b.r + 1.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = p.bulletCore;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r * 0.45, 0, Math.PI * 2);
      ctx.fill();
    }

    // Nave FARO
    ctx.save();
    ctx.translate(player.x, player.y);
    if (invuln > 0 && Math.floor(invuln * 14) % 2 === 0) ctx.globalAlpha = 0.45;
    ctx.fillStyle = p.ship;
    if (isAbyss()) {
      ctx.shadowColor = '#a84e58';
      ctx.shadowBlur = 12;
    }
    ctx.beginPath();
    ctx.moveTo(0, -15);
    ctx.lineTo(12, 12);
    ctx.lineTo(0, 6);
    ctx.lineTo(-12, 12);
    ctx.closePath();
    ctx.fill();
    // Hitbox visible al mover
    ctx.shadowBlur = 0;
    if (moving || pointerActive) {
      ctx.strokeStyle = '#e8e2d2';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, player.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#a84e58';
      ctx.beginPath();
      ctx.arc(0, 0, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function loop(ts) {
    if (!running || paused) return;
    const dt = Math.min(0.05, Math.max(0, (ts - lastTs) / 1000));
    lastTs = ts;
    update(dt);
    if (running && !paused) {
      draw();
      rafId = requestAnimationFrame(loop);
    }
  }

  function moveFromPointer(ev) {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    player.x = ((ev.clientX - rect.left) / rect.width) * LOGICAL_W;
    player.y = ((ev.clientY - rect.top) / rect.height) * LOGICAL_H;
  }

  canvas.addEventListener('pointerdown', (ev) => {
    if (!running || paused) return;
    pointerActive = true;
    moving = true;
    moveFromPointer(ev);
    canvas.setPointerCapture && canvas.setPointerCapture(ev.pointerId);
  });
  canvas.addEventListener('pointermove', (ev) => {
    if (!running || paused || !pointerActive) return;
    moveFromPointer(ev);
  });
  window.addEventListener('pointerup', () => { pointerActive = false; });

  window.addEventListener('keydown', (ev) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(ev.key) && running && !paused) {
      ev.preventDefault();
    }
    keys[ev.code] = true;
    if (ev.key === 'Escape' && running && !paused) pauseGame();
    if (ev.key === 'Enter' && document.activeElement === canvas && (!running || paused)) startOrResume();
  });
  window.addEventListener('keyup', (ev) => { keys[ev.code] = false; });

  if (startBtn) startBtn.addEventListener('click', startOrResume);

  // Pausa automática si cambia de pestaña o sale de vista
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && running && !paused) pauseGame();
  });
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      if (entries[0] && !entries[0].isIntersecting && running && !paused) pauseGame();
    }, { threshold: 0.1 });
    io.observe(canvas);
  }

  /* Textos del panel según el protocolo global */
  function refreshModeCopy() {
    setHud();
    if (!running && !ended && !paused) {
      if (tagEl) tagEl.textContent = isAbyss() ? 'CANAL LISTO // ABISMO' : 'CANAL LISTO // SEMILLA FIJA';
      if (titleEl) titleEl.textContent = isAbyss() ? 'Nave FARO en el Abismo' : 'Nave FARO en posición';
      if (descEl) descEl.textContent = isAbyss()
        ? 'Protocolo ABISMO en la simulación: 24 balas por anillo, abanicos más anchos y triple espiral. Pulsa iniciar cuando estés listo.'
        : '3 oleadas: anillo con huecos, abanico dirigido y espiral doble. Pulsa iniciar cuando estés listo.';
      if (startBtn) startBtn.textContent = isAbyss() ? 'Iniciar ABISMO' : 'Iniciar prueba';
      if (tagEl) tagEl.style.color = isAbyss() ? '#e0868e' : '#d19a62';
    }
    if (!running) draw();
  }
  if ('MutationObserver' in window) {
    new MutationObserver(refreshModeCopy).observe(document.documentElement, { attributes: true, attributeFilter: ['data-protocol'] });
  }
  refreshModeCopy();

  window.KRAKEN_TEASER = {
    start: startOrResume,
    pause: pauseGame,
    mode: () => (isAbyss() ? 'abismo' : 'base'),
    state: () => ({ running, paused, ended, elapsed, wave, sealBroken, mode: isAbyss() ? 'abismo' : 'base' }),
  };
})();
