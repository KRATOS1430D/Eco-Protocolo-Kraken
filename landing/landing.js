(function () {
  'use strict';

  const reduceMotion = (() => {
    try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; }
  })();

  /* Menú móvil */
  const menuToggle = document.getElementById('menu-toggle');
  const mobileNav = document.getElementById('mobile-nav');
  if (menuToggle && mobileNav) {
    menuToggle.addEventListener('click', () => {
      const open = mobileNav.hidden;
      mobileNav.hidden = !open;
      menuToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    mobileNav.addEventListener('click', (ev) => {
      if (ev.target.closest('a')) {
        mobileNav.hidden = true;
        menuToggle.setAttribute('aria-expanded', 'false');
      }
    });
  }

  /* 1. Hero video (solo si existe hero-loop.mp4 y no hay reduced-motion) */
  const heroVideo = document.getElementById('hero-video');
  const heroCanvas = document.getElementById('hero-canvas');
  if (heroVideo && !reduceMotion && heroVideo.dataset.src) {
    fetch(heroVideo.dataset.src, { method: 'HEAD' }).then((res) => {
      if (!res.ok) return;
      heroVideo.src = heroVideo.dataset.src;
      heroVideo.hidden = false;
      heroVideo.play().catch(() => { heroVideo.hidden = true; });
      if (heroCanvas) heroCanvas.style.opacity = '0.28';
    }).catch(() => { /* fallback silencioso al canvas */ });
  }

  /* 2. Toggle global BASE / PROTOCOLO ABISMO (transformación real del Hero) */
  const PROTOCOL_KEY = 'kraken_landing_protocol';
  const heroEl = document.getElementById('hero');
  const heroArtStage = document.getElementById('hero-art-stage');
  const heroTagline = document.getElementById('hero-tagline');
  const heroCtaMain = document.getElementById('hero-cta-main');
  const protoBtn = document.getElementById('protocol-toggle');
  const protoLabel = document.getElementById('protocol-label');
  const heroTerminal = document.getElementById('hero-terminal');
  const teaserNote = document.getElementById('teaser-mode-note');
  let switchTimer = 0;

  const ABYSS_LINES = {
    1: '«La lente ya no me busca. Me reconoce.»',
    6: '«Antes y después coinciden. Eres la misma.»',
    10: '«KRAKEN te reconoce. Aun así cierra el paso.»',
  };

  /* Arte de llegada de un Nodo (BASE o ABISMO), versión @half para tarjetas y ficha */
  function bossArt(id, abyss) {
    return 'assets/bosses/arrival-boss-' + id + (abyss ? '-abismo' : '') + '@half.webp';
  }

  function applyProtocol(mode, animate, persist) {
    const abyss = mode === 'abismo';
    const current = abyss ? 'abismo' : 'base';
    document.documentElement.setAttribute('data-protocol', current);
    if (protoBtn) protoBtn.setAttribute('aria-pressed', String(abyss));
    if (protoLabel) protoLabel.textContent = abyss ? 'ABISMO' : 'BASE';
    /* ECO y arte del Hero se cruzan por CSS con las capas base/abismo */
    document.querySelectorAll('#boss-grid [data-boss] img').forEach((img) => {
      img.src = bossArt(img.closest('[data-boss]').dataset.boss, abyss);
    });
    if (dImg && modal && !modal.hidden && dImg.dataset.bossId) {
      dImg.src = bossArt(dImg.dataset.bossId, abyss);
    }
    if (heroTerminal) {
      heroTerminal.textContent = abyss
        ? 'KRAKEN // PROTOCOLO ABISMO ACTIVO'
        : 'KRAKEN // Cuerpo ajeno. Iniciando lectura.';
    }
    if (heroTagline) {
      heroTagline.innerHTML = abyss
        ? 'Contención retirada. <strong>Su registro coincide con el mío.</strong>'
        : 'Una señal no debería volver. <strong>Tú sí.</strong>';
    }
    if (heroCtaMain) heroCtaMain.textContent = abyss ? 'ENTRAR AL ABISMO' : 'JUGAR EN EL NAVEGADOR';
    if (teaserNote) teaserNote.hidden = !abyss;
    setGalleryMode(abyss);
    if (animate && heroEl && !reduceMotion) {
      heroEl.classList.remove('is-switching');
      void heroEl.offsetWidth;
      heroEl.classList.add('is-switching');
      if (switchTimer) clearTimeout(switchTimer);
      switchTimer = setTimeout(() => heroEl.classList.remove('is-switching'), 260);
    }
    document.querySelectorAll('[data-boss-line]').forEach((el) => {
      const line = abyss ? ABYSS_LINES[Number(el.dataset.bossLine)] : '';
      el.textContent = line || '';
      el.hidden = !line;
    });
    if (persist !== false) { try { localStorage.setItem(PROTOCOL_KEY, current); } catch (e) {} }
  }

  /* Textos de promoción ABISMO para enlaces ?proto=abismo (título, og y Twitter) */
  const SHARE_ABISMO = {
    title: 'Eco: Protocolo Kraken — PROTOCOLO ABISMO',
    desc: 'KRAKEN abrió su archivo de invasores: 2 vidas, escudo 2 y retratos carmesí. Gratis en navegador, PWA y Windows 3.2.0.',
    image: 'https://kratos1430d.github.io/Eco-Protocolo-Kraken/assets/bosses/arrival-boss-10-abismo.webp',
  };
  function applyAbyssShareMeta() {
    document.title = SHARE_ABISMO.title;
    [
      ['meta[property="og:title"]', SHARE_ABISMO.title],
      ['meta[property="og:description"]', SHARE_ABISMO.desc],
      ['meta[name="twitter:title"]', SHARE_ABISMO.title],
      ['meta[name="twitter:description"]', SHARE_ABISMO.desc],
      ['meta[property="og:image"]', SHARE_ABISMO.image],
      ['meta[name="twitter:image"]', SHARE_ABISMO.image],
    ].forEach(([sel, value]) => {
      const el = document.querySelector(sel);
      if (el) el.setAttribute('content', value);
    });
  }

  let savedProto = 'base';
  let fromUrl = false;
  try { savedProto = localStorage.getItem(PROTOCOL_KEY) === 'abismo' ? 'abismo' : 'base'; } catch (e) {}
  try {
    const protoParam = new URLSearchParams(location.search || '').get('proto');
    if (protoParam === 'abismo' || protoParam === 'base') { savedProto = protoParam; fromUrl = true; }
    if (protoParam === 'abismo') applyAbyssShareMeta();
  } catch (e) {}

  if (protoBtn) {
    protoBtn.addEventListener('click', () => {
      const next = document.documentElement.getAttribute('data-protocol') === 'abismo' ? 'base' : 'abismo';
      applyProtocol(next, true);
    });
  }

  /* Parallax ligero al ratón sobre el arte del Hero */
  if (heroEl && heroArtStage && !reduceMotion && window.matchMedia('(hover: hover)').matches) {
    heroEl.addEventListener('pointermove', (ev) => {
      const r = heroEl.getBoundingClientRect();
      const px = ((ev.clientX - r.left) / Math.max(1, r.width) - 0.5) * -18;
      const py = ((ev.clientY - r.top) / Math.max(1, r.height) - 0.5) * -12;
      heroArtStage.style.setProperty('--px', px.toFixed(1) + 'px');
      heroArtStage.style.setProperty('--py', py.toFixed(1) + 'px');
    }, { passive: true });
  }

  /* 3. Banner de reto opcional por URL: ?r=cero&n=6&s=1 */
  (function challengeBannerFromUrl() {
    const banner = document.getElementById('challenge-banner');
    const textEl = document.getElementById('challenge-text');
    if (!banner || !textEl) return;
    let params;
    try { params = new URLSearchParams(location.search || ''); } catch (e) { return; }
    const rawMode = (params.get('r') || '').toLowerCase();
    const rawNode = params.get('n');
    const rawSeal = params.get('s');
    const modeMap = { normal: 'Normal', contencion: 'CONTENCIÓN', cerco: 'CERCO', cero: 'CERO', abismo: 'ABISMO' };
    if (!modeMap[rawMode] || rawNode == null) return;
    const nodeNum = Number(rawNode);
    if (!Number.isInteger(nodeNum) || nodeNum < 1 || nodeNum > 10) return;
    const sealText = rawSeal === '1' ? ' con el sello intacto' : rawSeal === '0' ? ' con el sello roto' : '';
    textEl.textContent = 'Un piloto alcanzó el Nodo ' + String(nodeNum).padStart(2, '0') + ' en ' + modeMap[rawMode] + sealText + '. ¿Lo superas?';
    banner.hidden = false;
  })();

  /* 5. Canvas danmaku vivo en el Hero (BASE vs ABISMO 158 BPM) */
  (function initHeroCanvas() {
    if (!heroCanvas || typeof heroCanvas.getContext !== 'function') return;
    const ctx = heroCanvas.getContext('2d');
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    let w = 0, h = 0, t = 0;
    const BEAT_PERIOD = 0.7595; // 158 BPM (SILENCIO)
    const stars = Array.from({ length: 76 }, (_, i) => ({
      x: (i * 97) % 1000 / 1000,
      y: (i * 193) % 1000 / 1000,
      r: (i % 4 === 0) ? 1.8 : 1.0,
      sp: 0.01 + (i % 5) * 0.006,
    }));
    function resize() {
      w = heroCanvas.clientWidth || window.innerWidth;
      h = heroCanvas.clientHeight || 640;
      heroCanvas.width = w * dpr;
      heroCanvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    function drawBullet(x, y, r, color, coreAlpha) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(232,226,210,' + coreAlpha + ')';
      ctx.beginPath();
      ctx.arc(x, y, r * 0.44, 0, Math.PI * 2);
      ctx.fill();
    }
    function render() {
      const abyss = document.documentElement.getAttribute('data-protocol') === 'abismo';
      ctx.clearRect(0, 0, w, h);

      // Estrellas de profundidad
      ctx.fillStyle = abyss ? 'rgba(232,226,210,.42)' : 'rgba(232,226,210,.55)';
      for (const s of stars) {
        const y = ((s.y + t * s.sp * (abyss ? 1.7 : 1)) % 1) * h;
        ctx.fillRect(s.x * w, y, s.r, s.r);
      }

      const cx = w * 0.72;
      const cy = h * 0.43;
      const maxR = Math.hypot(w * 0.55, h * 0.65);

      if (abyss) {
        // Pulso radial 158 BPM
        const beat = 1 - ((t % BEAT_PERIOD) / BEAT_PERIOD);
        const pulseR = 68 + (1 - beat) * 240;
        ctx.save();
        ctx.globalAlpha = 0.22 + beat * 0.34;
        ctx.strokeStyle = '#a84e58';
        ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(cx, cy, pulseR, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();

        // Cruces diagonales carmesi/bronce con pulso sutil
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(t * 0.08);
        ctx.globalAlpha = 0.2 + beat * 0.16;
        ctx.strokeStyle = '#d19a62';
        ctx.lineWidth = 2;
        for (let i = 0; i < 4; i++) {
          const a = (i * Math.PI) / 2 + 0.35;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * -maxR, Math.sin(a) * -maxR);
          ctx.lineTo(Math.cos(a) * maxR, Math.sin(a) * maxR);
          ctx.stroke();
        }
        ctx.globalAlpha = 0.55 + beat * 0.25;
        for (let i = 0; i < 14; i++) {
          const d = ((t * 120 + i * 46) % (maxR * 1.3));
          const dir = i % 2 === 0 ? 1 : -1;
          const a = dir > 0 ? 0.35 : -0.35;
          const bx = Math.cos(a) * d;
          const by = Math.sin(a) * d * dir;
          drawBullet(bx, by, 3.4, i % 2 === 0 ? '#a84e58' : '#d19a62', 0.7);
          drawBullet(-bx, -by, 3.4, i % 2 === 0 ? '#d19a62' : '#a84e58', 0.7);
        }
        ctx.restore();

        // Doble espiral cruzada 1.8x
        const speedT = t * 1.8;
        ctx.save();
        for (let ring = 0; ring < 9; ring++) {
          const rad = ((speedT * 78 + ring * 58) % maxR) + 46;
          const alpha = Math.max(0.08, 0.72 * (1 - rad / maxR));
          for (let arm = 0; arm < 5; arm++) {
            const a1 = (arm * Math.PI * 2) / 5 + speedT * 0.55 + rad * 0.0052;
            const a2 = (arm * Math.PI * 2) / 5 - speedT * 0.48 - rad * 0.0044;
            ctx.globalAlpha = alpha;
            drawBullet(cx + Math.cos(a1) * rad, cy + Math.sin(a1) * rad, 4.2, '#a84e58', 0.85);
            drawBullet(cx + Math.cos(a2) * rad * 0.88, cy + Math.sin(a2) * rad * 0.88, 3.6, '#d19a62', 0.72);
          }
        }
        ctx.restore();
      } else {
        // BASE: arcos y espirales lentas en menta y hueso
        ctx.save();
        for (let ring = 0; ring < 7; ring++) {
          const rad = ((t * 48 + ring * 68) % maxR) + 44;
          const alpha = Math.max(0.06, 0.56 * (1 - rad / maxR));
          ctx.globalAlpha = alpha * 0.35;
          ctx.strokeStyle = '#78d8c2';
          ctx.lineWidth = 1;
          ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2); ctx.stroke();

          ctx.globalAlpha = alpha * 0.75;
          for (let arc = 0; arc < 2; arc++) {
            const start = t * 0.16 + arc * Math.PI + rad * 0.004;
            ctx.strokeStyle = arc === 0 ? '#78d8c2' : '#e8e2d2';
            ctx.beginPath(); ctx.arc(cx, cy, rad, start, start + 0.55); ctx.stroke();
          }

          ctx.globalAlpha = alpha;
          for (let arm = 0; arm < 4; arm++) {
            const a = (arm * Math.PI) / 2 + t * 0.28 + rad * 0.0038;
            const color = (arm + ring) % 3 === 0 ? '#e8e2d2' : '#78d8c2';
            drawBullet(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad, 3.6, color, 0.75);
          }
        }
        ctx.restore();
      }

      // Desvanecimiento sobre la columna izquierda para garantizar lectura limpia
      const fadeLeft = ctx.createLinearGradient(0, 0, w * 0.46, 0);
      fadeLeft.addColorStop(0, 'rgba(8,13,26,.82)');
      fadeLeft.addColorStop(1, 'rgba(8,13,26,0)');
      ctx.fillStyle = fadeLeft;
      ctx.fillRect(0, 0, w * 0.46, h);
    }
    resize();
    render();
    window.addEventListener('resize', () => { resize(); render(); });
    if (!reduceMotion) {
      let last = 0;
      let rafId = 0;
      let inView = true;
      function tick(ts) {
        rafId = 0;
        if (document.hidden || !inView) return; // pausa sin gasto: reanuda al volver
        if (!last) last = ts;
        const dt = Math.min(0.05, Math.max(0, (ts - last) / 1000));
        last = ts;
        t += dt;
        render();
        rafId = requestAnimationFrame(tick);
      }
      function syncLoop() {
        if (document.hidden || !inView) {
          if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
          last = 0;
        } else if (!rafId) {
          rafId = requestAnimationFrame(tick);
        }
      }
      document.addEventListener('visibilitychange', syncLoop);
      if ('IntersectionObserver' in window && heroEl) {
        new IntersectionObserver((entries) => {
          inView = entries[0] ? entries[0].isIntersecting : true;
          syncLoop();
        }, { threshold: 0.01 }).observe(heroEl);
      }
      syncLoop();
    }
  })();

  /* 6. Cursor de escaneo */
  const scanCursor = document.getElementById('scan-cursor');
  if (scanCursor && !reduceMotion && window.matchMedia('(hover: hover)').matches) {
    window.addEventListener('pointermove', (ev) => {
      scanCursor.style.left = ev.clientX + 'px';
      scanCursor.style.top = ev.clientY + 'px';
      scanCursor.style.opacity = '1';
    }, { passive: true });
    document.addEventListener('pointerleave', () => { scanCursor.style.opacity = '0'; });
  }

  /* 7. Scroll reveal */
  const reveals = document.querySelectorAll('[data-reveal]');
  if ('IntersectionObserver' in window && !reduceMotion) {
    const io = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      }
    }, { threshold: 0.12 });
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add('is-visible'));
  }

  /* 8. Telemetría de scroll NODO 01 -> 10 */
  const stNode = document.getElementById('st-node');
  const stSector = document.getElementById('st-sector');
  const stFill = document.getElementById('st-fill');
  function updateTelemetry() {
    const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const pct = Math.max(0, Math.min(1, window.scrollY / max));
    const node = Math.max(1, Math.min(10, Math.floor(pct * 9.99) + 1));
    if (stNode) stNode.textContent = 'NODO ' + String(node).padStart(2, '0') + ' / 10';
    if (stFill) stFill.style.height = Math.round(pct * 100) + '%';
    const sections = document.querySelectorAll('[data-sector]');
    let current = 'PORTADA';
    sections.forEach((s) => {
      if (s.getBoundingClientRect().top <= window.innerHeight * 0.45) current = s.dataset.sector || current;
    });
    if (stSector) stSector.textContent = current;
  }
  window.addEventListener('scroll', updateTelemetry, { passive: true });
  updateTelemetry();

  /* 9. Pestañas accesibles del Expediente */
  const tabs = Array.from(document.querySelectorAll('[role="tab"]'));
  function activateTab(tab, focus) {
    tabs.forEach((t) => {
      const sel = t === tab;
      t.setAttribute('aria-selected', sel ? 'true' : 'false');
      t.tabIndex = sel ? 0 : -1;
      const panel = document.getElementById(t.getAttribute('aria-controls'));
      if (panel) panel.hidden = !sel;
    });
    if (focus) tab.focus();
  }
  tabs.forEach((tab, idx) => {
    tab.addEventListener('click', () => activateTab(tab, false));
    tab.addEventListener('keydown', (ev) => {
      if (ev.key === 'ArrowRight') { ev.preventDefault(); activateTab(tabs[(idx + 1) % tabs.length], true); }
      if (ev.key === 'ArrowLeft') { ev.preventDefault(); activateTab(tabs[(idx - 1 + tabs.length) % tabs.length], true); }
      if (ev.key === 'Home') { ev.preventDefault(); activateTab(tabs[0], true); }
      if (ev.key === 'End') { ev.preventDefault(); activateTab(tabs[tabs.length - 1], true); }
    });
  });

  /* 10. 10 Nodos (arte a sangre) */
  const BOSSES = [
    { id: 1, name: 'VIGÍA', title: 'El ojo que abre el sector', lore: 'Primera lente de la cámara. Lee cada señal y decide si se contiene o se borra.' },
    { id: 2, name: 'COLMENA', title: 'La fortaleza hexagonal', lore: 'Fortaleza hexagonal de acero frío. Reparte la presión entre sus celdas y sella cada brecha.' },
    { id: 3, name: 'TALADRO', title: 'La perforadora del anillo', lore: 'Abre y cierra los conductos de la cámara. Sus haces marcan el punto antes de cortarlo.' },
    { id: 4, name: 'ESPIRAL', title: 'La geometría que no termina', lore: 'Regula el giro de la cámara. Sus curvas parecen abiertas hasta que se cierran.' },
    { id: 5, name: 'CARROÑERO', title: 'El que recoge lo que dejas', lore: 'Recupera lo que cae. Su campo de succión devuelve la materia a la cámara.' },
    { id: 6, name: 'GÉMINIS', title: 'Dos núcleos, una sola voluntad', lore: 'Dos núcleos, una voluntad. Uno lee dónde estuviste y el otro dónde estarás.' },
    { id: 7, name: 'FORJA', title: 'El yunque de los anillos', lore: 'Funde los restos y les da forma de placa. Marca el carril libre antes de cerrar los demás.' },
    { id: 8, name: 'CANCERBERO', title: 'El perro que caza señales', lore: 'Tres torretas de basalto vigilan el umbral. No dispara para borrar, sino para que nada pase sin contarse.' },
    { id: 9, name: 'ORÁCULO', title: 'El que ya sabe dónde estarás', lore: 'Calcula la posición siguiente a partir de las anteriores. Cambiar de costumbre rompe su lectura.' },
    { id: 10, name: 'LEVIATÁN', title: 'La forma que guarda la cámara', lore: 'Defensa terminal de la quinta cámara. No es el corazón: es lo que impide tocarlo. La voz está detrás.' },
  ];
  const bossGrid = document.getElementById('boss-grid');
  const modal = document.getElementById('dossier-modal');
  const closeBtn = document.getElementById('dossier-close');
  const dImg = document.getElementById('dossier-img');
  const dNode = document.getElementById('dossier-node');
  const dName = document.getElementById('dossier-name');
  const dTitle = document.getElementById('dossier-title');
  const dLore = document.getElementById('dossier-lore');
  let lastFocus = null;

  function openDossier(b, trigger) {
    if (!modal) return;
    lastFocus = trigger || document.activeElement;
    dImg.dataset.bossId = String(b.id);
    dImg.src = bossArt(b.id, document.documentElement.getAttribute('data-protocol') === 'abismo');
    dImg.alt = 'Nodo ' + b.id + ' - ' + b.name;
    dNode.textContent = 'NODO ' + String(b.id).padStart(2, '0') + ' // EXPEDIENTE';
    dName.textContent = b.name;
    dTitle.textContent = b.title;
    dLore.textContent = b.lore;
    modal.hidden = false;
    closeBtn && closeBtn.focus();
  }
  function closeDossier() {
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  if (bossGrid) {
    bossGrid.innerHTML = BOSSES.map((b) =>
      '<button type="button" class="boss-card" data-boss="' + b.id + '">' +
      '<img src="' + bossArt(b.id, false) + '" alt="Nodo ' + b.id + ' ' + b.name + '" loading="lazy">' +
      '<div class="boss-overlay"><span>NODO ' + String(b.id).padStart(2, '0') + '</span><strong>' + b.name + '</strong><em data-boss-line="' + b.id + '" hidden></em></div></button>'
    ).join('');
    bossGrid.addEventListener('click', (ev) => {
      const btn = ev.target.closest('[data-boss]');
      if (!btn) return;
      const b = BOSSES.find((x) => x.id === Number(btn.dataset.boss));
      if (b) openDossier(b, btn);
    });
  }
  if (closeBtn) closeBtn.addEventListener('click', closeDossier);
  if (modal) modal.addEventListener('click', (ev) => { if (ev.target === modal) closeDossier(); });

  /* 11. 8 Guardianes */
  const GUARDIANS = [
    { key: 'alveolo', name: 'ALVÉOLO', node: 'PRE-NODO 02', role: 'La cuna que no cierra.' },
    { key: 'reverso', name: 'REVERSO', node: 'PRE-NODO 04', role: 'Arcos que anticipan ESPIRAL.' },
    { key: 'vestigial', name: 'VESTIGIAL', node: 'PRE-NODO 05', role: 'Archivo vivo de dos memorias.' },
    { key: 'sincro', name: 'SINCRO', node: 'PRE-NODO 06', role: 'Dos lóbulos alternados.' },
    { key: 'crisol', name: 'CRISOL', node: 'PRE-NODO 07', role: 'Molde que precede a FORJA.' },
    { key: 'bastion', name: 'BASTIÓN', node: 'PRE-NODO 08', role: 'Compuerta móvil de basalto.' },
    { key: 'antifona', name: 'ANTÍFONA', node: 'PRE-NODO 09', role: 'Ensayo del ORÁCULO.' },
    { key: 'presagio', name: 'PRESAGIO', node: 'PRE-NODO 10', role: 'Pupila anterior al LEVIATÁN.' },
  ];
  const guardianGrid = document.getElementById('guardian-grid');
  if (guardianGrid) {
    guardianGrid.innerHTML = GUARDIANS.map((g) =>
      '<article class="guardian-card">' +
      '<img src="assets/guardians/guardian-' + g.key + '-reto@half.webp" alt="Guardián ' + g.name + '" loading="lazy">' +
      '<div class="guardian-body"><span class="eyebrow">' + g.node + '</span><h3>' + g.name + '</h3><p>' + g.role + '</p></div></article>'
    ).join('');
  }

  /* 12. 6 Naves */
  const SHIPS = [
    { key: 'vega', name: 'BRÚJULA', role: 'Equilibrada', focus: 'FOCO: LECTURA', desc: 'Convierte el roce en puntos.' },
    { key: 'titan', name: 'ROMPEOLAS', role: 'Fortaleza', focus: 'FOCO: YUNQUE', desc: 'Al recibir impacto, despeja la sala.' },
    { key: 'specter', name: 'ESTILETE', role: 'Cazador', focus: 'FOCO: VER', desc: 'Sus disparos curvan hacia el blanco.' },
    { key: 'aurora', name: 'FARO', role: 'Soporte', focus: 'FOCO: VIGÍA', desc: 'Dron permanente que roza balas.' },
    { key: 'quasar', name: 'ARIETE', role: 'Artillería', focus: 'FOCO: ASEDIO', desc: 'Cañón perforante contra jefes.' },
    { key: 'nova', name: 'YESCA', role: 'Asalto', focus: 'FOCO: PREDICT', desc: 'Misiles teledirigidos explosivos.' },
  ];
  const shipGrid = document.getElementById('ship-grid');
  if (shipGrid) {
    shipGrid.innerHTML = SHIPS.map((s) =>
      '<article class="ship-card">' +
      '<div class="ship-top"><img src="assets/ships/' + s.key + '.webp" alt="Nave ' + s.name + '" loading="lazy"><span class="ship-role">' + s.role + '</span></div>' +
      '<h3>' + s.name + '</h3><p>' + s.desc + '</p><span class="ship-focus">' + s.focus + '</span></article>'
    ).join('');
  }

  /* 13. Galería + Lightbox (arte real BASE y ABISMO) */
  const SHOTS = {
    base: [
      { file: 'showcase/menu-principal.jpg', caption: 'PORTADA Y MENÚ PRINCIPAL' },
      { file: 'showcase/hangar-3d-aurora.jpg', caption: 'HANGAR 3D · NAVE FARO' },
      { file: 'showcase/hangar-3d-quasar.jpg', caption: 'HANGAR 3D · NAVE ARIETE' },
      { file: 'showcase/atlas-v3-l2-planeta.jpg', caption: 'ATLAS · CAPA PLANETA' },
      { file: 'showcase/atlas-v3-l3-nodo01.jpg', caption: 'ATLAS · NODO 01 VIGÍA' },
      { file: 'showcase/gameplay-ship-fx.jpg', caption: 'COMBATE Y EFECTOS DE NAVE' },
      { file: 'showcase/save-checkpoint-aviso.jpg', caption: 'CHECKPOINT LOCAL' },
      { file: 'showcase/vista-movil-390.jpg', caption: 'PWA MÓVIL · 390 PX', mobile: true },
      { file: 'pixel/portada-leviatan.png', caption: 'LÁMINA PIXEL · NODO 10 LEVIATÁN' },
    ],
    abismo: [
      { file: 'scenes/portada-fondo-abismo.webp', caption: 'ABISMO · PORTADA CARMESÍ' },
      { file: 'showcase/abismo-hangar.jpg', caption: 'ABISMO · HANGAR DE LA FLOTA' },
      { file: 'showcase/abismo-hud.jpg', caption: 'ABISMO · HUD · NODO 01 VIGÍA' },
      { file: 'scenes/boss-forge-caida-abismo@half.webp', caption: 'ABISMO · FORJA DERROTADA' },
      { file: 'bosses/arrival-boss-10-abismo.webp', caption: 'ABISMO · LLEGADA DEL LEVIATÁN' },
      { file: 'bosses/arrival-boss-4-abismo.webp', caption: 'ABISMO · LLEGADA DE ESPIRAL' },
      { file: 'scenes/boss-oracle-registro-abismo@half.webp', caption: 'ABISMO · ORÁCULO EN REGISTRO' },
      { file: 'showcase/abismo-movil-390.jpg', caption: 'ABISMO · VISTA MÓVIL 390 PX', mobile: true },
    ],
  };
  /* Tira del Hero: índice de galería y rótulo por protocolo */
  const PEEK = {
    base: [
      { shot: 4, label: 'NODO 01 · VIGÍA' },
      { shot: 5, label: 'COMBATE DANMAKU' },
      { shot: 1, label: 'HANGAR 3D · FARO' },
    ],
    abismo: [
      { shot: 2, label: 'ABISMO · HUD' },
      { shot: 4, label: 'ABISMO · LEVIATÁN' },
      { shot: 7, label: 'ABISMO · MÓVIL 390' },
    ],
  };
  let activeMode = 'base';
  function shots() { return SHOTS[activeMode]; }
  function setGalleryMode(abyss) {
    activeMode = abyss ? 'abismo' : 'base';
    const list = shots();
    document.querySelectorAll('#gallery-grid [data-shot]').forEach((btn, i) => {
      const s = list[i];
      if (!s) return;
      const img = btn.querySelector('img');
      const span = btn.querySelector('span');
      btn.classList.toggle('mobile', !!s.mobile);
      if (img) { img.src = 'assets/' + s.file; img.alt = s.caption; }
      if (span) span.textContent = s.caption;
    });
    document.querySelectorAll('#hero-peek-strip [data-peek]').forEach((btn) => {
      const p = PEEK[activeMode][Number(btn.dataset.peek)];
      const s = p && list[p.shot];
      if (!s) return;
      btn.dataset.shot = String(p.shot);
      const img = btn.querySelector('img');
      const span = btn.querySelector('span');
      if (img) { img.src = 'assets/' + s.file; img.alt = s.caption; }
      if (span) span.textContent = p.label;
    });
    if (lightbox && !lightbox.hidden) renderLightbox();
  }
  const galleryGrid = document.getElementById('gallery-grid');
  const lightbox = document.getElementById('lightbox');
  const lbImg = document.getElementById('lb-img');
  const lbCaption = document.getElementById('lb-caption');
  const lbClose = document.getElementById('lb-close');
  const lbPrev = document.getElementById('lb-prev');
  const lbNext = document.getElementById('lb-next');
  let lbIndex = 0;
  let lbFocus = null;

  function renderLightbox() {
    const list = shots();
    const s = list[lbIndex];
    if (!s) return;
    lbImg.src = 'assets/' + s.file;
    lbImg.alt = s.caption;
    lbCaption.textContent = (lbIndex + 1) + ' / ' + list.length + ' · ' + s.caption;
  }
  function openLightbox(idx, trigger) {
    if (!lightbox) return;
    const total = shots().length;
    lbFocus = trigger || document.activeElement;
    lbIndex = (idx + total) % total;
    renderLightbox();
    lightbox.hidden = false;
    lbClose && lbClose.focus();
  }
  function closeLightbox() {
    if (!lightbox || lightbox.hidden) return;
    lightbox.hidden = true;
    if (lbFocus && lbFocus.focus) lbFocus.focus();
  }
  function stepLightbox(dir) {
    const total = shots().length;
    lbIndex = (lbIndex + dir + total) % total;
    renderLightbox();
  }
  if (galleryGrid) {
    galleryGrid.innerHTML = SHOTS.base.map((s, i) =>
      '<button type="button" class="shot-btn' + (s.mobile ? ' mobile' : '') + '" data-shot="' + i + '">' +
      '<img src="assets/' + s.file + '" alt="' + s.caption + '" loading="lazy">' +
      '<span>' + s.caption + '</span></button>'
    ).join('');
    galleryGrid.addEventListener('click', (ev) => {
      const btn = ev.target.closest('[data-shot]');
      if (btn) openLightbox(Number(btn.dataset.shot), btn);
    });
  }
  const peekStrip = document.getElementById('hero-peek-strip');
  if (peekStrip) {
    peekStrip.addEventListener('click', (ev) => {
      const btn = ev.target.closest('[data-shot]');
      if (btn) openLightbox(Number(btn.dataset.shot), btn);
    });
  }
  if (lbClose) lbClose.addEventListener('click', closeLightbox);
  if (lbPrev) lbPrev.addEventListener('click', () => stepLightbox(-1));
  if (lbNext) lbNext.addEventListener('click', () => stepLightbox(1));
  if (lightbox) lightbox.addEventListener('click', (ev) => { if (ev.target === lightbox) closeLightbox(); });

  document.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape') { closeDossier(); closeLightbox(); }
    else if (lightbox && !lightbox.hidden) {
      if (ev.key === 'ArrowLeft') stepLightbox(-1);
      if (ev.key === 'ArrowRight') stepLightbox(1);
    }
  });

  /* 14. SELLO demo */
  const sealDemo = document.getElementById('seal-demo');
  const sealTitle = document.getElementById('seal-demo-title');
  const sealDesc = document.getElementById('seal-demo-desc');
  if (sealDemo) {
    sealDemo.addEventListener('click', () => {
      const broken = sealDemo.classList.toggle('is-broken');
      sealDemo.setAttribute('aria-pressed', broken ? 'true' : 'false');
      if (sealTitle) sealTitle.textContent = broken ? 'SELLO: ROTO' : 'SELLO: INTACTO';
      if (sealDesc) sealDesc.textContent = broken
        ? 'Primer impacto recibido. El juego sigue, pero los no-hit exigen el sello intacto.'
        : 'El primer impacto —aunque lo absorba el escudo— lo rompe. Toca para simular la fractura.';
    });
  }

  /* 15. Web Audio ambiente (silenciado por defecto) */
  const audioBtn = document.getElementById('audio-toggle');
  const audioLabel = document.getElementById('audio-label');
  let audioCtx = null, audioOn = false, beatTimer = 0;
  function pulseBeat() {
    if (!audioCtx || !audioOn) return;
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(56, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.28);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.06, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);
    osc.connect(gain); gain.connect(audioCtx.destination);
    osc.start(now); osc.stop(now + 0.45);
  }
  if (audioBtn) {
    audioBtn.addEventListener('click', () => {
      audioOn = !audioOn;
      audioBtn.setAttribute('aria-pressed', audioOn ? 'true' : 'false');
      if (audioLabel) audioLabel.textContent = audioOn ? 'AUDIO ON' : 'AUDIO';
      if (audioOn) {
        if (!audioCtx) {
          const AC = window.AudioContext || window.webkitAudioContext;
          if (AC) audioCtx = new AC();
        }
        if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
        pulseBeat();
        beatTimer = window.setInterval(pulseBeat, 1100);
      } else if (beatTimer) { window.clearInterval(beatTimer); beatTimer = 0; }
    });
  }

  /* 16. Compartir (el enlace refleja el modo activo) */
  function shareUrl() {
    try {
      const u = new URL(location.href);
      if (document.documentElement.getAttribute('data-protocol') === 'abismo') u.searchParams.set('proto', 'abismo');
      else u.searchParams.delete('proto');
      return u.toString();
    } catch (e) { return location.href; }
  }
  const shareBtn = document.getElementById('share-btn');
  const toast = document.getElementById('toast');
  let toastTimer = 0;
  function showToast(msg) {
    if (!toast) return;
    toast.textContent = msg; toast.hidden = false;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toast.hidden = true; }, 2200);
  }
  if (shareBtn) {
    shareBtn.addEventListener('click', async () => {
      const url = shareUrl();
      if (navigator.share) {
        try { await navigator.share({ title: 'Eco: Protocolo Kraken', text: 'Una señal no debería volver. Tú sí.', url }); return; } catch (e) {}
      }
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(url);
          showToast('ENLACE COPIADO');
          return;
        }
      } catch (e) {}
      showToast('COPIA LA BARRA DE DIRECCIONES');
    });
  }

  /* 16B. Medición ligera del embudo: cuenta clics en este navegador y, si existe, envía un aviso sin cookies a window.KRAKEN_ANALYTICS_URL. */
  const trackEvent = (name) => {
    try {
      const key = 'navecitas.kraken.analytics.v1';
      const data = JSON.parse(localStorage.getItem(key) || '{}');
      data[name] = (Number(data[name]) || 0) + 1;
      localStorage.setItem(key, JSON.stringify(data));
    } catch (e) { /* sin almacenamiento */ }
    try {
      if (typeof window.KRAKEN_ANALYTICS_URL === 'string' && navigator.sendBeacon) {
        navigator.sendBeacon(window.KRAKEN_ANALYTICS_URL, JSON.stringify({ event: name, path: location.pathname }));
      }
    } catch (e) { /* sin telemetria externa */ }
  };
  document.addEventListener('click', (ev) => {
    const el = ev.target && ev.target.closest ? ev.target.closest('a.cta, #weekly-play, #weekly-league-add, #weekly-share-card, #weekly-challenge-copy') : null;
    if (el) trackEvent((el.id || 'cta') + ':' + (el.textContent || '').trim().slice(0, 30));
  }, true);

  /* 17. Invasión semanal: Nodo, semilla y fechas de la semana actual */
  (function initWeekly() {
    const api = window.NK && window.NK.weekly;
    if (!api) return;
    const info = api.info(new Date());
    const boss = BOSSES.find((b) => b.id === info.node);
    const pad = (n) => String(n).padStart(2, '0');
    const setText = (id, text) => { const el = document.getElementById(id); if (el) el.textContent = text; };
    setText('weekly-week', info.key);
    setText('weekly-title', 'NODO ' + pad(info.node) + (boss ? ' · ' + boss.name : ''));
    setText('weekly-seed', info.seedLabel);
    const monday = info.monday.split('-').map(Number);
    const sunday = info.sunday.split('-').map(Number);
    const fmt = (parts, opts) => new Date(parts[0], parts[1] - 1, parts[2]).toLocaleDateString('es-ES', opts);
    let dates = info.monday + ' / ' + info.sunday;
    try {
      dates = monday[0] === sunday[0] && monday[1] === sunday[1]
        ? monday[2] + ' – ' + sunday[2] + ' ' + fmt(monday, { month: 'short' }) + ' ' + sunday[0]
        : fmt(monday, { day: 'numeric', month: 'short', year: 'numeric' }) + ' – ' + fmt(sunday, { day: 'numeric', month: 'short', year: 'numeric' });
    } catch (e) { /* fechas ISO si el navegador no formatea */ }
    setText('weekly-dates', dates);
    const art = document.getElementById('weekly-art');
    if (art && boss) art.src = bossArt(info.node, false);
    const copyBtn = document.getElementById('weekly-copy');
    if (copyBtn) copyBtn.addEventListener('click', async () => {
      const text = info.seedLabel;
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(text);
          showToast('SEMILLA COPIADA: ' + text);
          return;
        }
      } catch (e) {}
      showToast('COPIA LA SEMILLA: ' + text);
    });

    /* Comparador local de marcas semanales: solo lee códigos, sin red. */
    const codeA = document.getElementById('weekly-code-a');
    const codeB = document.getElementById('weekly-code-b');
    const compareBtn = document.getElementById('weekly-compare-btn');
    const compareOut = document.getElementById('weekly-compare-result');
    const fmtScore = (n) => String(Math.max(0, Math.floor(Number(n) || 0))).padStart(6, '0');
    const showCompare = (text, tone) => {
      if (!compareOut) return;
      compareOut.textContent = text;
      compareOut.dataset.tone = tone || '';
      compareOut.hidden = false;
    };
    const compareCodes = () => {
      const a = api.parseCode(codeA ? codeA.value : '');
      const b = api.parseCode(codeB ? codeB.value : '');
      if (!a) { showCompare('Revisa tu código: debe ser como ECO-2026-W52-12450.', 'error'); if (codeA) codeA.focus(); return; }
      if (!b) { showCompare('Revisa el código de tu amigo: debe ser como ECO-2026-W52-12450.', 'error'); if (codeB) codeB.focus(); return; }
      if (a.weekKey !== b.weekKey) {
        showCompare('Los códigos son de semanas distintas (' + a.weekKey + ' y ' + b.weekKey + '). Comparen la misma semana.', 'error');
        return;
      }
      const diff = a.score - b.score;
      const lead = diff === 0 ? 'EMPATE EN ' + a.weekKey : diff > 0 ? 'VAS GANANDO EN ' + a.weekKey : 'TU AMIGO VA GANANDO EN ' + a.weekKey;
      const detail = 'Tú: ' + fmtScore(a.score) + ' · Amigo: ' + fmtScore(b.score) + (diff === 0 ? '' : ' · Diferencia: ' + fmtScore(Math.abs(diff)));
      showCompare(lead + ' — ' + detail, diff === 0 ? 'tie' : diff > 0 ? 'win' : 'lose');
    };
    if (compareBtn && codeA && codeB && compareOut) {
      compareBtn.addEventListener('click', compareCodes);
      [codeA, codeB].forEach((input) => input.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter') { ev.preventDefault(); compareCodes(); }
      }));
    }
    // Si la landing comparte origen con el juego, propone el código de tu mejor marca actual.
    let saved = null;
    try {
      const raw = localStorage.getItem('navecitas.protocolo_kraken.save.v1');
      saved = raw ? JSON.parse(raw) : null;
    } catch (e) { saved = null; }
    const rec = saved && saved.weekly ? saved.weekly[info.key] : null;
    const ownCode = rec && codeA && !codeA.value && api.codeFor ? api.codeFor(info.key, rec.score) : '';
    if (ownCode && codeA) codeA.value = ownCode;

    const esc = (v) => String(v).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
    const ownParsed = () => api.parseCode(codeA ? codeA.value : '') || (rec && api.codeFor ? api.parseCode(api.codeFor(info.key, rec.score)) : null);

    /* Racha de semanas jugadas (solo guardado local). */
    const streakEl = document.getElementById('weekly-streak');
    if (streakEl && saved && saved.weekly) {
      let streak = 0;
      for (let n = 0; n < 520; n++) {
        const d = new Date();
        d.setDate(d.getDate() - n * 7);
        const k = api.info(d).key;
        if (saved.weekly[k] && Number(saved.weekly[k].score) > 0) streak += 1; else break;
      }
      streakEl.hidden = false;
      streakEl.textContent = streak > 0
        ? 'RACHA: ' + streak + (streak === 1 ? ' SEMANA SEGUIDA' : ' SEMANAS SEGUIDAS') + ' · MEJOR MARCA ' + fmtScore(rec ? rec.score : 0)
        : 'AÚN SIN RACHA: juega la semanal de esta semana para empezar.';
    }

    /* Liga local de amigos: códigos guardados en este navegador, ordenados por marca. */
    const LEAGUE_KEY = 'navecitas.kraken.weekleague.v1';
    const leagueEl = document.getElementById('weekly-league');
    const leagueName = document.getElementById('weekly-league-name');
    const readLeague = () => {
      try { const l = JSON.parse(localStorage.getItem(LEAGUE_KEY) || '[]'); return Array.isArray(l) ? l : []; } catch (e) { return []; }
    };
    const writeLeague = (list) => { try { localStorage.setItem(LEAGUE_KEY, JSON.stringify(list.slice(0, 20))); } catch (e) { /* sin almacenamiento */ } };
    const renderLeague = () => {
      if (!leagueEl) return;
      const rows = readLeague().map((e) => {
        const p = api.parseCode(e.code || '');
        return p ? { name: e.name || 'AMIGO', weekKey: p.weekKey, score: p.score, code: api.codeFor(p.weekKey, p.score) } : null;
      }).filter(Boolean);
      if (!rows.length) { leagueEl.hidden = true; leagueEl.innerHTML = ''; return; }
      const mine = api.parseCode(codeA ? codeA.value : '');
      const focusWeek = mine ? mine.weekKey : rows[0].weekKey;
      const shown = rows.filter((r) => r.weekKey === focusWeek).sort((a, b) => b.score - a.score);
      leagueEl.hidden = false;
      leagueEl.innerHTML = '<span class="weekly-label">MI LIGA LOCAL · ' + esc(focusWeek) + '</span>' +
        (shown.length
          ? '<ol>' + shown.map((r, i) => '<li><span class="lg-pos">' + (i + 1) + '</span><strong>' + esc(r.name) + '</strong><code>' + fmtScore(r.score) + '</code><button type="button" class="tool-btn lg-del" data-league-code="' + esc(r.code) + '" aria-label="Quitar código">×</button></li>').join('') + '</ol>'
          : '<p class="weekly-league-empty">Añade códigos de la semana ' + esc(focusWeek) + '.</p>');
    };
    const leagueAdd = document.getElementById('weekly-league-add');
    if (leagueAdd && codeB) {
      leagueAdd.addEventListener('click', () => {
        const p = api.parseCode(codeB.value);
        if (!p) { showCompare('Pega primero un código de amigo válido para añadirlo a tu liga.', 'error'); codeB.focus(); return; }
        const code = api.codeFor(p.weekKey, p.score);
        const name = ((leagueName && leagueName.value) || '').trim().toUpperCase().slice(0, 16) || 'AMIGO';
        const list = readLeague().filter((e) => api.codeFor((api.parseCode(e.code || '') || {}).weekKey || '', (api.parseCode(e.code || '') || {}).score || 0) !== code);
        list.unshift({ name, code, saved: Date.now() });
        writeLeague(list);
        renderLeague();
        showToast('CÓDIGO AÑADIDO A MI LIGA');
      });
    }
    if (leagueEl) {
      leagueEl.addEventListener('click', (ev) => {
        const btn = ev.target.closest('[data-league-code]');
        if (!btn) return;
        const code = btn.getAttribute('data-league-code');
        writeLeague(readLeague().filter((e) => {
          const p = api.parseCode(e.code || '');
          return !p || api.codeFor(p.weekKey, p.score) !== code;
        }));
        renderLeague();
      });
    }

    /* Enlace de reto: abre la landing con el código del amigo ya puesto en el comparador. */
    const challengeBtn = document.getElementById('weekly-challenge-copy');
    if (challengeBtn) {
      challengeBtn.addEventListener('click', async () => {
        const mine = ownParsed();
        if (!mine) { showToast('PEGA TU CÓDIGO SEMANAL PRIMERO'); if (codeA) codeA.focus(); return; }
        let url = '';
        try {
          const u = new URL(location.href);
          u.search = '';
          u.hash = '#semanal';
          u.searchParams.set('reto', api.codeFor(mine.weekKey, mine.score));
          url = u.toString();
        } catch (e) { url = location.href + '?reto=' + encodeURIComponent(api.codeFor(mine.weekKey, mine.score)) + '#semanal'; }
        try {
          if (navigator.clipboard && navigator.clipboard.writeText) { await navigator.clipboard.writeText(url); showToast('ENLACE DE RETO COPIADO'); return; }
        } catch (e) { /* sin portapapeles */ }
        showCompare('Copia este enlace de reto: ' + url, 'tie');
      });
    }
    try {
      const params = new URLSearchParams(location.search);
      const challenge = params.get('reto') || params.get('challenge');
      const p = challenge ? api.parseCode(challenge) : null;
      if (p && codeB) {
        codeB.value = api.codeFor(p.weekKey, p.score);
        const mine = ownParsed();
        if (mine && codeA && !codeA.value) codeA.value = api.codeFor(mine.weekKey, mine.score);
        showCompare('RETO ABIERTO: supera ' + fmtScore(p.score) + ' en ' + p.weekKey + '. Pega tu código y pulsa COMPARAR.', 'info');
      }
    } catch (e) { /* enlace de reto no valido */ }

    /* Tarjeta PNG 1200×630 generada en el navegador, sin red. */
    const cardBtn = document.getElementById('weekly-share-card');
    if (cardBtn) {
      cardBtn.addEventListener('click', () => {
        const mine = ownParsed();
        if (!mine) { showToast('PEGA TU CÓDIGO SEMANAL PRIMERO'); if (codeA) codeA.focus(); return; }
        const W = 1200, H = 630;
        const canvas = document.createElement('canvas');
        canvas.width = W; canvas.height = H;
        const ctx = canvas.getContext('2d');
        if (!ctx) { showToast('ESTE NAVEGADOR NO PUEDE GENERAR LA TARJETA'); return; }
        const drawCard = (icon) => {
          ctx.fillStyle = '#080d1a'; ctx.fillRect(0, 0, W, H);
          ctx.strokeStyle = 'rgba(46,62,92,.55)'; ctx.lineWidth = 1;
          for (let x = 0; x <= W; x += 60) { ctx.beginPath(); ctx.moveTo(x + .5, 0); ctx.lineTo(x + .5, H); ctx.stroke(); }
          for (let y = 0; y <= H; y += 60) { ctx.beginPath(); ctx.moveTo(0, y + .5); ctx.lineTo(W, y + .5); ctx.stroke(); }
          ctx.strokeStyle = '#2e3e5c'; ctx.lineWidth = 3; ctx.strokeRect(28, 28, W - 56, H - 56);
          ctx.fillStyle = '#78d8c2'; ctx.fillRect(28, 28, 6, H - 56);
          ctx.textBaseline = 'alphabetic';
          ctx.fillStyle = '#78d8c2'; ctx.font = '700 22px Consolas, monospace'; ctx.fillText('INVASIÓN SEMANAL // ' + mine.weekKey, 72, 118);
          ctx.fillStyle = '#e8e2d2'; ctx.font = '700 92px Segoe UI, Arial, sans-serif'; ctx.fillText('ECO', 66, 224);
          ctx.fillStyle = '#78d8c2'; ctx.font = '700 32px Consolas, monospace'; ctx.fillText('PROTOCOLO KRAKEN', 72, 274);
          ctx.fillStyle = '#9ca9b4'; ctx.font = '600 26px Segoe UI, Arial, sans-serif'; ctx.fillText('Una señal no debería volver. Tú sí.', 72, 334);
          ctx.fillStyle = '#d19a62'; ctx.font = '700 22px Consolas, monospace'; ctx.fillText('MI MEJOR MARCA', 72, 408);
          ctx.fillStyle = '#e8e2d2'; ctx.font = '700 96px Consolas, monospace'; ctx.fillText(fmtScore(mine.score), 66, 506);
          ctx.fillStyle = '#9ca9b4'; ctx.font = '600 20px Consolas, monospace'; ctx.fillText('CÓDIGO ' + api.codeFor(mine.weekKey, mine.score), 72, 566);
          ctx.strokeStyle = 'rgba(120,216,194,.35)'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(980, 314, 150, 0, Math.PI * 2); ctx.stroke();
          if (icon) { try { ctx.imageSmoothingEnabled = false; ctx.drawImage(icon, 884, 218, 192, 192); } catch (e) { /* sin icono */ } }
          ctx.fillStyle = '#9ca9b4'; ctx.font = '600 18px Consolas, monospace'; ctx.fillText('Juega la semanal en el navegador', 72, 592);
          canvas.toBlob((blob) => {
            if (!blob) { showToast('NO SE PUDO GENERAR LA TARJETA'); return; }
            try {
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url; a.download = 'eco-kraken-' + mine.weekKey + '-' + fmtScore(mine.score) + '.png';
              document.body.appendChild(a); a.click(); a.remove();
              setTimeout(() => URL.revokeObjectURL(url), 2000);
              showToast('TARJETA PNG DESCARGADA');
            } catch (e) { showToast('NO SE PUDO DESCARGAR LA TARJETA'); }
          }, 'image/png');
        };
        const icon = new Image();
        let done = false;
        const finish = () => { if (done) return; done = true; drawCard(icon.complete && icon.naturalWidth ? icon : null); };
        icon.onload = finish;
        icon.onerror = finish;
        icon.src = 'assets/brand/pwa-icon-192.png';
        setTimeout(finish, 400);
      });
    }

    renderLeague();
  })();

  /* Precarga del arte ABISMO (Hero + galería) para que el primer cambio de toggle no parpadee */
  const ABYSS_PRELOAD = Array.from(new Set([
    'assets/bosses/arrival-boss-10-abismo.webp',
    'assets/ui/eco_furia.webp',
  ].concat(SHOTS.abismo.map((s) => 'assets/' + s.file))));
  let abyssPrefetched = false;
  function preloadAbyssArt() {
    if (abyssPrefetched) return;
    abyssPrefetched = true;
    ABYSS_PRELOAD.forEach((src) => {
      const img = new Image();
      img.decoding = 'async';
      img.src = src;
    });
  }
  if (protoBtn) {
    protoBtn.addEventListener('pointerenter', preloadAbyssArt, { passive: true });
    protoBtn.addEventListener('focus', preloadAbyssArt);
  }
  if ('requestIdleCallback' in window) window.requestIdleCallback(preloadAbyssArt, { timeout: 2500 });
  else setTimeout(preloadAbyssArt, 1200);

  // Aplicar protocolo guardado después de construir las tarjetas de jefes.
  // Si el modo viene de ?proto=, no se persiste: el enlace de campaña no fija el modo.
  applyProtocol(savedProto, false, !fromUrl);
})();
