/* Atlas interactivo por capas de ECO · Protocolo Kraken.
   Consume assets/atlas/atlas-manifest.json y navega L1 -> L2 -> L3. */
(function () {
  'use strict';

  const ATLAS_ROOT = 'assets/atlas/';
  const LEVEL_LABELS = { l1: 'L1 · APROXIMACIÓN', l2: 'L2 · VISTA ORBITAL', l3: 'L3 · INSPECCIÓN DE SECTOR' };
  const state = { manifest: null, level: 'l1', nodeId: null, indexOpen: false, locked: false };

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

  function spriteTile(path, cols, rows, col, row, label, sub) {
    return '<figure class="atlas-sprite-tile"><span class="atlas-sprite" role="img" aria-label="' + esc(label) + '" style="' + spriteStyle(path, cols, rows, col, row) + '"></span>'
      + '<figcaption><b>' + esc(label) + '</b>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</figcaption></figure>';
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
        const holder = img.closest('.atlas-layer, .atlas-l2-map, .atlas-l3-art');
        if (holder) holder.classList.add('missing');
      }, { once: true });
      img.src = img.dataset.src;
      img.removeAttribute('data-src');
    });
  }

  function l3Entry(nodeId) {
    return (state.manifest.levels.l3.entries || []).find((entry) => entry.id === nodeId) || null;
  }

  function renderL1() {
    const level = state.manifest.levels.l1;
    els.l1.innerHTML = (level.images || []).map((image) => {
      const missing = image.status === 'pending';
      return '<div class="atlas-layer' + (missing ? ' missing' : '') + '" data-role="' + esc(image.role) + '">'
        + (missing ? '' : '<img data-src="' + ATLAS_ROOT + esc(image.file) + '" alt="' + esc(image.alt) + '">')
        + '<span class="fallback-label">' + esc(image.id) + ' · pendiente</span>'
        + '</div>';
    }).join('')
      + '<button class="atlas-l1-hotspot" data-action="enter-l2" type="button"><b>KRAKEN</b><small>MACRO · ENTRAR</small></button>'
      + '<p class="atlas-l1-caption">' + esc(level.description) + '</p>';
    hydrateImages(els.l1);
  }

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

  function renderL3(nodeId) {
    const entry = l3Entry(nodeId) || state.manifest.levels.l3.entries[0];
    if (!entry) return;
    state.nodeId = entry.id;
    els.l3.style.setProperty('--accent', entry.accent_color);
    const relic = entry.relic || {};
    const artMissing = entry.status === 'pending';
    const bossSlug = entry.id.replace(/^\d+-/, '');
    const bossPath = 'assets/sprites/atlases/boss-' + bossSlug + '.webp';
    const bossMaxPath = 'assets/sprites/atlases/boss-' + bossSlug + '-max.webp';
    const guardianPath = entry.guardian_id ? 'assets/sprites/atlases/' + entry.guardian_id + '.webp' : null;
    const enemies = entry.debut_enemies || [];
    const projectiles = entry.projectiles || [];
    const dossier = '<div class="atlas-dossier">'
      + '<h3>Dossier de señales</h3>'
      + '<div class="dossier-group"><h4>Jefe · Nodo ' + pad(entry.order) + '</h4><div class="sprite-row">'
      + spriteTile(bossPath, BOSS_GRID[0], BOSS_GRID[1], 0, 0, entry.boss.name, 'base')
      + spriteTile(bossMaxPath, BOSS_GRID[0], BOSS_GRID[1], 0, 0, entry.boss.name, 'MAX')
      + '</div></div>'
      + '<div class="dossier-group"><h4>Guardián previo</h4>'
      + (guardianPath ? '<div class="sprite-row">' + spriteTile(guardianPath, GUARDIAN_GRID[0], GUARDIAN_GRID[1], 0, 0, entry.guardian_name || entry.guardian_id, entry.guardian_id) + '</div>' : '<p class="dossier-empty">Sin guardián previo.</p>')
      + '</div>'
      + '<div class="dossier-group"><h4>Enemigos que debutan</h4>'
      + (enemies.length ? '<div class="sprite-row">' + enemies.map((enemy) => {
        const grid = ENEMY_ATLAS_GRID[enemy.atlas] || [4, 4];
        return spriteTile('assets/sprites/atlases/' + enemy.atlas + '.webp', grid[0], grid[1], 0, enemy.row, enemy.name || enemy.id, enemy.atlas + ' · fila ' + enemy.row);
      }).join('') + '</div>' : '<p class="dossier-empty">Sin enemigos nuevos.</p>')
      + '</div>'
      + '<div class="dossier-group"><h4>Proyectiles</h4>'
      + (projectiles.length ? '<div class="sprite-row">' + projectiles.map((item) => spriteTile(PROJECTILE_ATLAS.path, PROJECTILE_ATLAS.cols, PROJECTILE_ATLAS.rows, item.col, item.row, item.id, 'celda ' + item.col + ',' + item.row)).join('') + '</div>' : '<p class="dossier-empty">Sin proyectiles propios.</p>')
      + '</div>'
      + '</div>';
    els.l3.innerHTML = '<div class="atlas-l3-art' + (artMissing ? ' missing' : '') + '" data-label="' + esc(entry.name) + ' · LÁMINA PENDIENTE">'
      + (artMissing ? '' : '<img data-src="' + ATLAS_ROOT + esc(entry.image) + '" alt="' + esc(entry.name) + '"></div>')
      + '<aside class="atlas-l3-panel" style="--accent:' + esc(entry.accent_color) + '">'
      + '<span class="node-order">NODO ' + pad(entry.order) + ' · ' + esc(entry.id) + '</span>'
      + '<h2>' + esc(entry.name) + '</h2>'
      + '<p class="boss-line">' + esc(entry.boss.name) + ' · ' + esc(entry.boss.descriptor) + '</p>'
      + '<span class="biome-line">' + esc(entry.biome) + '</span>'
      + '<p>' + esc(entry.biome_desc) + '</p>'
      + '<p class="lore">' + esc(entry.lore_snippet) + '</p>'
      + '<p class="arrival">' + esc(entry.arrival_line || '') + '</p>'
      + dossier
      + '<div class="atlas-relic-card">'
      + (entry.relic_path ? '<img src="' + esc(entry.relic_path) + '" alt="">' : '')
      + '<div><b>' + esc(relic.name || 'RELIQUIA') + '</b><small>' + esc(relic.effect || '') + '</small></div></div>'
      + '</aside>';
    hydrateImages(els.l3);
  }

  function renderIndex() {
    const entries = (state.manifest.levels.l3.entries || []).slice().sort((a, b) => a.order - b.order);
    els.index.innerHTML = '<h2>Vista Índice</h2><p>' + esc(state.manifest.description) + '</p><ol>'
      + entries.map((entry) => '<li><b>' + pad(entry.order) + '</b><button class="index-node" type="button" data-node-id="' + esc(entry.id) + '">' + esc(entry.name) + '<br><small>' + esc(entry.biome) + '</small></button><small>' + esc(entry.relic.name) + '</small></li>').join('')
      + '</ol>';
  }

  function updateChrome() {
    if (els.level) els.level.textContent = LEVEL_LABELS[state.level] || state.level.toUpperCase();
    if (els.back) els.back.hidden = state.level === 'l1';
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

  function bind() {
    els.stage.addEventListener('click', (event) => {
      const enter = event.target.closest('[data-action="enter-l2"]');
      if (enter) { setLevel('l2'); return; }
      const spot = event.target.closest('.atlas-hotspot');
      if (spot) { renderL3(spot.dataset.nodeId); setLevel('l3'); return; }
      const indexNode = event.target.closest('.index-node');
      if (indexNode) { renderL3(indexNode.dataset.nodeId); toggleIndex(false); setLevel('l3'); }
    });
    els.back.addEventListener('click', () => setLevel(state.level === 'l3' ? 'l2' : 'l1'));
    els.indexToggle.addEventListener('click', () => toggleIndex());
    window.addEventListener('resize', sizeL2Frame);
    window.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        if (state.indexOpen) { toggleIndex(false); return; }
        if (state.level !== 'l1') setLevel(state.level === 'l3' ? 'l2' : 'l1');
      }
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
    renderL3(state.manifest.levels.l3.entries[0] && state.manifest.levels.l3.entries[0].id);
    renderIndex();
    bind();
    updateChrome();
  }

  init();
})();
