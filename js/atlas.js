/* Atlas interactivo de ECO · Protocolo Kraken.
   Consume assets/atlas/atlas-manifest.json.
   Flujo: L2 (planeta) -> L3 (lamina + pines + enciclopedia flotante). */
(function () {
  'use strict';

  const embedded = window.parent !== window;
  const ATLAS_ROOT = 'assets/atlas/';
  const LEVEL_LABELS = { l1: 'L1 · ÓRBITA', l2: 'L2 · VISTA ORBITAL', l3: 'L3 · INSPECCIÓN DE SECTOR' };
  const state = { manifest: null, level: 'l1', nodeId: null, indexOpen: false, locked: false, pins: [], pin: null };

  const els = {
    stage: document.getElementById('atlas-stage'),
    l1: document.getElementById('atlas-l1'),
    l2: document.getElementById('atlas-l2'),
    l3: document.getElementById('atlas-l3'),
    index: document.getElementById('atlas-index'),
    status: document.getElementById('atlas-status'),
    level: document.getElementById('atlas-level'),
    back: document.getElementById('atlas-back'),
    indexToggle: document.getElementById('atlas-index-toggle'),
  };
  const backGame = document.getElementById('atlas-back-game');
  if (embedded) {
    document.body.classList.add('atlas-embedded');
    if (backGame) backGame.addEventListener('click', (event) => {
      event.preventDefault();
      window.parent.postMessage({ type: 'eco-atlas-close' }, '*');
    });
  }

  const esc = (value) => String(value == null ? '' : value)
    .replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const pad = (value) => String(value || 0).padStart(2, '0');

  /* Rejillas reales de los atlas del juego (columnas x filas). */
  const ENEMY_ATLAS_GRID = { common: [4, 4], resistant: [4, 4], special: [4, 5], 'enemy-parasito': [4, 4] };
  const GUARDIAN_GRID = [4, 4];
  const BOSS_GRID = [4, 4];
  const PROJECTILE_ATLAS = { path: 'assets/sprites/projectiles/proyectiles_canon_atlas.webp', cols: 8, rows: 2 };

  function spriteStyle(path, cols, rows, col, row) {
    const x = cols > 1 ? (col / (cols - 1)) * 100 : 0;
    const y = rows > 1 ? (row / (rows - 1)) * 100 : 0;
    return "background-image:url('" + esc(path) + "');background-size:" + (cols * 100) + "% " + (rows * 100) + "%;background-position:" + x.toFixed(3) + "% " + y.toFixed(3) + "%";
  }

  function sizeL2Frame() {
    const frame = els.l2.querySelector('.atlas-l2-frame');
    if (!frame) return;
    const width = els.l2.clientWidth;
    const height = els.l2.clientHeight;
    if (!width || !height) return;
    const w = Math.min(width, height * 16 / 9);
    frame.style.width = w + 'px';
    frame.style.height = (w * 9 / 16) + 'px';
  }

  function setStatus(text, error) {
    if (!els.status) return;
    els.status.hidden = !text;
    els.status.textContent = text || '';
    els.status.classList.toggle('error', !!error);
  }

  function hydrateImages(root) {
    if (!root) return;
    root.querySelectorAll('img[data-src]').forEach((img) => {
      img.addEventListener('error', () => {
        img.hidden = true;
        const holder = img.closest('.atlas-l2-map, .atlas-l3-art');
        if (holder) holder.classList.add('missing');
      }, { once: true });
      img.src = img.dataset.src;
      img.removeAttribute('data-src');
    });
  }

  function l3Entry(nodeId) {
    return (state.manifest.levels.l3.entries || []).find((entry) => entry.id === nodeId) || null;
  }

  /* ---------------- L1: órbita ---------------- */
  function renderL1() {
    const level = state.manifest.levels.l1 || {};
    const images = level.images || [];
    const byId = (id) => images.find((image) => image.id === id && image.status !== 'pending');
    const base = byId('deep-space') || images[0];
    const atmo = byId('atmosphere');
    // La portada orbital v4 se activa cuando el manifiesto la declara
    // (`"hero": "l1/atlas_l1_planeta_orbital_v4.webp"`) y el archivo existe.
    const heroPath = level.hero || null;
    els.l1.innerHTML = '<div class="atlas-l1-hero" data-action="enter-l2" role="button" tabindex="0" aria-label="Explorar el planeta">'
      + '<img class="atlas-l1-hero-img" src="' + esc(base ? ATLAS_ROOT + base.file : '') + '" alt="">'
      + (atmo ? '<img class="atlas-l1-hero-atmo" src="' + esc(ATLAS_ROOT + atmo.file) + '" alt="Planeta orbital de KRAKEN">' : '')
      + '<button class="atlas-l1-explore" type="button" data-action="enter-l2">EXPLORAR PLANETA</button>'
      + '</div>';
    // Si existe la portada orbital v4, se usa; si no, se conserva la composicion sin el anillo viejo.
    if (!heroPath) return;
    fetch(ATLAS_ROOT + heroPath, { method: 'HEAD' }).then((response) => {
      if (!response.ok || !els.l1) return;
      const img = els.l1.querySelector('.atlas-l1-hero-img');
      const atmoEl = els.l1.querySelector('.atlas-l1-hero-atmo');
      if (img) img.src = ATLAS_ROOT + heroPath;
      if (atmoEl) atmoEl.remove();
    }).catch(() => { /* sin portada nueva */ });
  }

  /* ---------------- L2 ---------------- */
  function renderL2() {
    const level = state.manifest.levels.l2;
    const hotspots = level.hotspots || [];
    const points = hotspots.map((spot) => spot.x + ',' + spot.y).join(' ');
    const circles = hotspots.map((spot) => '<circle cx="' + spot.x + '" cy="' + spot.y + '" r=".65"></circle>').join('');
    const marks = hotspots.map((spot) => {
      const entry = l3Entry(spot.node_id);
      const relic = entry && entry.relic_path;
      return '<button class="atlas-hotspot" type="button" data-node-id="' + esc(spot.node_id) + '" style="left:' + spot.x + '%;top:' + spot.y + '%;--accent:' + esc(spot.accent_color) + '" aria-label="Nodo ' + spot.order + ': ' + esc(spot.label) + '">'
        + '<span class="hotspot-num">' + pad(spot.order) + '</span>'
        + (relic ? '<img src="' + esc(relic) + '" alt="">' : '')
        + '<span class="hotspot-label">' + esc(spot.label) + '</span></button>';
    }).join('');
    const mapMissing = level.image.status === 'pending';
    els.l2.innerHTML = '<div class="atlas-l2-frame">'
      + '<div class="atlas-l2-map' + (mapMissing ? ' missing' : '') + '">'
      + (mapMissing ? '' : '<img data-src="' + ATLAS_ROOT + esc(level.image.file) + '" alt="' + esc(level.image.alt) + '">')
      + '</div>'
      + '<svg class="atlas-links" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polyline points="' + points + '"></polyline>' + circles + '</svg>'
      + marks
      + '<span class="atlas-l2-note">SECUENCIA 01 → 10 · TOCA UN NODO PARA INSPECCIONAR</span>'
      + '</div>';
    hydrateImages(els.l2);
    window.requestAnimationFrame(sizeL2Frame);
  }

  /* ---------------- L3: pines + enciclopedia ---------------- */
  function pinList(entry) {
    const pins = [];
    const accent = entry.accent_color;
    pins.push({
      kind: 'Nodo', short: 'FICHA', name: entry.name,
      sub: 'Nodo ' + pad(entry.order) + ' · ' + entry.biome,
      desc: [entry.biome_desc, entry.lore_snippet, entry.arrival_line].filter(Boolean).join(' '),
      sprite: { type: 'none' }, accent,
    });
    const bossSlug = entry.id.replace(/^\d+-/, '');
    pins.push({
      kind: 'Jefe', short: 'JEFE', name: entry.boss.name,
      sub: 'Base · ' + entry.boss.descriptor,
      desc: 'Lamina base del organo del Nodo ' + pad(entry.order) + '.',
      sprite: { type: 'atlas', path: 'assets/sprites/atlases/boss-' + bossSlug + '.webp', cols: BOSS_GRID[0], rows: BOSS_GRID[1], col: 0, row: 0 },
      accent,
    });
    pins.push({
      kind: 'Jefe', short: 'MAX', name: entry.boss.name + ' · MAX',
      sub: 'Variante terminal',
      desc: 'Version de ABISMO del organo: mas presion y patrones completos.',
      sprite: { type: 'atlas', path: 'assets/sprites/atlases/boss-' + bossSlug + '-max.webp', cols: BOSS_GRID[0], rows: BOSS_GRID[1], col: 0, row: 0 },
      accent,
    });
    if (entry.guardian_id) {
      pins.push({
        kind: 'Guardian', short: 'GUARD', name: entry.guardian_name || entry.guardian_id,
        sub: 'Guardian previo',
        desc: 'Centinela de camara que protege la entrada del Nodo.',
        sprite: { type: 'atlas', path: 'assets/sprites/atlases/' + entry.guardian_id + '.webp', cols: GUARDIAN_GRID[0], rows: GUARDIAN_GRID[1], col: 0, row: 0 },
        accent,
      });
    }
    for (const enemy of entry.debut_enemies || []) {
      const grid = ENEMY_ATLAS_GRID[enemy.atlas] || [4, 4];
      pins.push({
        kind: 'Enemigo', short: 'ENEM', name: enemy.name || enemy.id,
        sub: enemy.id,
        desc: 'Debut en el Nodo ' + pad(entry.order) + ' · atlas ' + enemy.atlas + ', fila ' + enemy.row + '.',
        sprite: { type: 'atlas', path: 'assets/sprites/atlases/' + enemy.atlas + '.webp', cols: grid[0], rows: grid[1], col: 0, row: enemy.row },
        accent,
      });
    }
    for (const shot of entry.projectiles || []) {
      pins.push({
        kind: 'Proyectil', short: 'PROY', name: shot.id,
        sub: 'Celda ' + shot.col + ',' + shot.row,
        desc: 'Proyectil caracteristico del Nodo · atlas canonico de 16 familias.',
        sprite: { type: 'atlas', path: PROJECTILE_ATLAS.path, cols: PROJECTILE_ATLAS.cols, rows: PROJECTILE_ATLAS.rows, col: shot.col, row: shot.row },
        accent,
      });
    }
    if (entry.relic) {
      pins.push({
        kind: 'Reliquia', short: 'RELIQ', name: entry.relic.name,
        sub: 'Recompensa de Nodo',
        desc: entry.relic.effect || '',
        sprite: entry.relic_path ? { type: 'img', path: entry.relic_path } : { type: 'none' },
        accent,
      });
    }
    return pins;
  }

  /* Reparte los pines en una elipse: separacion uniforme, sin solapes. */
  function pinPositions(count) {
    const out = [];
    for (let i = 0; i < count; i += 1) {
      const angle = -Math.PI / 2 + (i / Math.max(1, count)) * Math.PI * 2;
      out.push({ x: 50 + 38 * Math.cos(angle), y: 52 + 34 * Math.sin(angle) });
    }
    return out;
  }

  function pinSprite(pin, big) {
    const size = pin.sprite;
    if (size.type === 'atlas') {
      return '<span class="pin-art' + (big ? ' big' : '') + '" role="img" aria-label="' + esc(pin.name) + '" style="' + spriteStyle(size.path, size.cols, size.rows, size.col, size.row) + '"></span>';
    }
    if (size.type === 'img') {
      return '<img class="pin-art pin-img' + (big ? ' big' : '') + '" src="' + esc(size.path) + '" alt="' + esc(pin.name) + '">';
    }
    return '<span class="pin-art pin-glyph' + (big ? ' big' : '') + '" aria-hidden="true">' + esc(pin.short.slice(0, 1)) + '</span>';
  }

  function renderL3(nodeId) {
    const entry = l3Entry(nodeId) || state.manifest.levels.l3.entries[0];
    if (!entry) return;
    state.nodeId = entry.id;
    state.pin = null;
    els.l3.style.setProperty('--accent', entry.accent_color);
    const artMissing = entry.status === 'pending';
    const pins = pinList(entry);
    state.pins = pins;
    const positions = pinPositions(pins.length);
    const pinMarkup = pins.map((pin, index) => {
      const pos = positions[index];
      return '<button class="atlas-pin" type="button" data-pin="' + index + '" style="left:' + pos.x.toFixed(2) + '%;top:' + pos.y.toFixed(2) + '%;--accent:' + esc(pin.accent) + '" aria-label="' + esc(pin.kind + ': ' + pin.name) + '">'
        + pinSprite(pin, false)
        + '<span class="pin-short">' + esc(pin.short) + '</span></button>';
    }).join('');
    els.l3.innerHTML = '<div class="atlas-l3-stage">'
      + '<div class="atlas-l3-art' + (artMissing ? ' missing' : '') + '" data-label="' + esc(entry.name) + ' · LÁMINA PENDIENTE">'
      + (artMissing ? '' : '<img data-src="' + ATLAS_ROOT + esc(entry.image) + '" alt="' + esc(entry.name) + '">')
      + '</div>'
      + '<div class="atlas-l3-pins">' + pinMarkup + '</div>'
      + '<div class="atlas-l3-caption"><b>NODO ' + pad(entry.order) + ' · ' + esc(entry.name) + '</b><span>' + esc(entry.biome) + '</span></div>'
      + '</div>'
      + '<div class="atlas-modal" id="atlas-modal" hidden>'
      + '<div class="atlas-modal-backdrop" data-close-pin></div>'
      + '<article class="atlas-card" role="dialog" aria-modal="true" aria-labelledby="atlas-card-title">'
      + '<button class="atlas-card-close" type="button" data-close-pin aria-label="Cerrar">×</button>'
      + '<div class="atlas-card-art"></div>'
      + '<div class="atlas-card-body">'
      + '<span class="atlas-card-kind"></span>'
      + '<h2 class="atlas-card-title" id="atlas-card-title"></h2>'
      + '<p class="atlas-card-sub"></p>'
      + '<p class="atlas-card-desc"></p>'
      + '</div></article></div>';
    hydrateImages(els.l3);
  }

  function openPin(index) {
    const pin = state.pins[index];
    const modal = document.getElementById('atlas-modal');
    if (!pin || !modal) return;
    const art = modal.querySelector('.atlas-card-art');
    if (art) art.innerHTML = pinSprite(pin, true);
    const kind = modal.querySelector('.atlas-card-kind');
    if (kind) kind.textContent = pin.kind;
    const title = modal.querySelector('.atlas-card-title');
    if (title) title.textContent = pin.name;
    const sub = modal.querySelector('.atlas-card-sub');
    if (sub) sub.textContent = pin.sub || '';
    const desc = modal.querySelector('.atlas-card-desc');
    if (desc) desc.textContent = pin.desc || '';
    modal.hidden = false;
    state.pin = index;
  }

  function closePin() {
    const modal = document.getElementById('atlas-modal');
    if (modal) modal.hidden = true;
    state.pin = null;
  }

  /* ---------------- índice ---------------- */
  function renderIndex() {
    const entries = (state.manifest.levels.l3.entries || []).slice().sort((a, b) => a.order - b.order);
    els.index.innerHTML = '<h2>Vista Índice</h2><p>' + esc(state.manifest.description) + '</p><ol>'
      + entries.map((entry) => '<li><b>' + pad(entry.order) + '</b><button class="index-node" type="button" data-node-id="' + esc(entry.id) + '">' + esc(entry.name) + '<br><small>' + esc(entry.biome) + '</small></button><small>' + esc(entry.relic.name) + '</small></li>').join('')
      + '</ol>';
  }

  function updateChrome() {
    if (els.level) els.level.textContent = LEVEL_LABELS[state.level] || state.level.toUpperCase();
    if (els.back) {
      els.back.hidden = state.level === 'l1';
      els.back.textContent = state.level === 'l3' ? '← Planeta' : '← Órbita';
    }
    if (els.stage) els.stage.dataset.level = state.level;
    if (els.indexToggle) els.indexToggle.setAttribute('aria-expanded', state.indexOpen ? 'true' : 'false');
    if (els.index) els.index.hidden = !state.indexOpen;
  }

  function setLevel(level) {
    if (state.locked || !level || level === state.level) return;
    const current = els[state.level];
    const next = els[level];
    if (!next) return;
    state.locked = true;
    if (level !== 'l3') closePin();
    if (current) current.classList.remove('is-active');
    next.classList.add('is-active');
    state.level = level;
    updateChrome();
    window.setTimeout(() => { state.locked = false; }, 380);
  }

  function toggleIndex(force) {
    state.indexOpen = force == null ? !state.indexOpen : !!force;
    updateChrome();
  }

  function handleEscape(event) {
    if (event.key !== 'Escape') return;
    if (embedded) {
      event.preventDefault();
      window.parent.postMessage({ type: 'eco-atlas-close' }, '*');
      return;
    }
    if (state.pin !== null) { closePin(); return; }
    if (state.indexOpen) { toggleIndex(false); return; }
    if (state.level === 'l3') setLevel('l2');
    else if (state.level === 'l2') setLevel('l1');
  }
  window.addEventListener('keydown', handleEscape);

  function bind() {
    els.stage.addEventListener('click', (event) => {
      const target = event.target.closest ? event.target : null;
      if (!target) return;
      if (target.closest('[data-action="enter-l2"]')) { setLevel('l2'); return; }
      if (target.closest('[data-close-pin]')) { closePin(); return; }
      const pin = target.closest('.atlas-pin');
      if (pin) { openPin(Number(pin.dataset.pin)); return; }
      const spot = target.closest('.atlas-hotspot');
      if (spot) { renderL3(spot.dataset.nodeId); setLevel('l3'); return; }
      const indexNode = target.closest('.index-node');
      if (indexNode) { renderL3(indexNode.dataset.nodeId); toggleIndex(false); setLevel('l3'); }
    });
    if (els.back) els.back.addEventListener('click', () => setLevel(state.level === 'l3' ? 'l2' : 'l1'));
    if (els.indexToggle) els.indexToggle.addEventListener('click', () => toggleIndex());
    els.stage.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      const hero = event.target.closest ? event.target.closest('[data-action="enter-l2"]') : null;
      if (!hero) return;
      event.preventDefault();
      setLevel('l2');
    });
    window.addEventListener('resize', sizeL2Frame);
    window.addEventListener('keydown', (event) => {
      if (event.key === 'i' || event.key === 'I') toggleIndex();
    });
  }

  async function init() {
    try {
      const response = await fetch(ATLAS_ROOT + 'atlas-manifest.json', { cache: 'no-store' });
      if (!response.ok) throw new Error('HTTP ' + response.status);
      state.manifest = await response.json();
    } catch (error) {
      setStatus('No se pudo cargar el Atlas. Abre esta página con un servidor local (no file://).', true);
      return;
    }
    setStatus(null);
    renderL1();
    renderL2();
    renderIndex();
    bind();
    updateChrome();
  }

  init();
})();
