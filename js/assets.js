// @ts-check
/* ============================================================
   Eco - Protocolo Kraken
   Manifiesto de assets y carga tolerante a fallos.
   ============================================================ */
(function (NK) {
  'use strict';

  /* ---------- Manifiesto de assets ---------- */
  /* Cada entrada: { path, type, size, frames, palette, required, fallback } */
  NK.assets = {
    manifest: {
      /* UI / HUD */
      'ui/life.png':        { path: 'assets/sprites/ui/life.webp',        type: 'sprite', size: 16, palette: 'base', required: true,  fallback: 'css' },
      'ui/shield.png':      { path: 'assets/sprites/ui/shield.webp',      type: 'sprite', size: 16, palette: 'base', required: true,  fallback: 'css' },
      'ui/grade-s.png':     { path: 'assets/sprites/ui/grade-s.webp',     type: 'sprite', size: 48, palette: 'base', required: false, fallback: 'css' },
      'ui/grade-a.png':     { path: 'assets/sprites/ui/grade-a.webp',     type: 'sprite', size: 48, palette: 'base', required: false, fallback: 'css' },
      'ui/grade-b.png':     { path: 'assets/sprites/ui/grade-b.webp',     type: 'sprite', size: 48, palette: 'base', required: false, fallback: 'css' },
      'ui/grade-c.png':     { path: 'assets/sprites/ui/grade-c.webp',     type: 'sprite', size: 48, palette: 'base', required: false, fallback: 'css' },
      'ui/grade-d.png':     { path: 'assets/sprites/ui/grade-d.webp',     type: 'sprite', size: 48, palette: 'base', required: false, fallback: 'css' },
      'ui/focus.png':       { path: 'assets/sprites/ui/focus.webp',       type: 'sprite', size: 24, frames: 3, palette: 'base', required: false, fallback: 'css' },
      'ui/dodge.png':       { path: 'assets/sprites/ui/dodge.webp',       type: 'sprite', size: 24, frames: 3, palette: 'base', required: false, fallback: 'css' },
      'ui/grade-bar.png':   { path: 'assets/sprites/ui/grade-bar.webp',   type: 'sprite', size: 100, palette: 'base', required: false, fallback: 'css' },
      'ui/threat-bar.png':  { path: 'assets/sprites/ui/threat-bar.webp',  type: 'sprite', size: 128, palette: 'base', required: false, fallback: 'css' },
      'ui/boss-bar.png':    { path: 'assets/sprites/ui/boss-bar.webp',    type: 'sprite', size: 128, palette: 'base', required: false, fallback: 'css' },
      'ui/buff-rapid.png':      { path: 'assets/sprites/ui/buff-rapid.webp',      type: 'sprite', size: 20, palette: 'base', required: false, fallback: 'css' },
      'ui/buff-triple.png':     { path: 'assets/sprites/ui/buff-triple.webp',     type: 'sprite', size: 20, palette: 'base', required: false, fallback: 'css' },
      'ui/buff-shield.png':     { path: 'assets/sprites/ui/buff-shield.webp',     type: 'sprite', size: 20, palette: 'base', required: false, fallback: 'css' },
      'ui/buff-life.png':       { path: 'assets/sprites/ui/buff-life.webp',       type: 'sprite', size: 20, palette: 'base', required: false, fallback: 'css' },
      'ui/buff-emp.png':        { path: 'assets/sprites/ui/buff-emp.webp',        type: 'sprite', size: 20, palette: 'base', required: false, fallback: 'css' },
      'ui/buff-repair.png':     { path: 'assets/sprites/ui/buff-repair.webp',     type: 'sprite', size: 20, palette: 'base', required: false, fallback: 'css' },
      'ui/buff-prism.png':      { path: 'assets/sprites/ui/buff-prism.webp',      type: 'sprite', size: 20, palette: 'base', required: false, fallback: 'css' },
      'ui/buff-pierce.png':     { path: 'assets/sprites/ui/buff-pierce.webp',     type: 'sprite', size: 20, palette: 'base', required: false, fallback: 'css' },
      'ui/buff-chain.png':      { path: 'assets/sprites/ui/buff-chain.webp',      type: 'sprite', size: 20, palette: 'base', required: false, fallback: 'css' },
      'ui/buff-magnet.png':     { path: 'assets/sprites/ui/buff-magnet.webp',     type: 'sprite', size: 20, palette: 'base', required: false, fallback: 'css' },
      'ui/buff-overdrive.png':  { path: 'assets/sprites/ui/buff-overdrive.webp',  type: 'sprite', size: 20, palette: 'base', required: false, fallback: 'css' },
      'ui/buff-homing.png':     { path: 'assets/sprites/ui/buff-homing.webp',     type: 'sprite', size: 20, palette: 'base', required: false, fallback: 'css' },
      'ui/buff-slow.png':       { path: 'assets/sprites/ui/buff-slow.webp',       type: 'sprite', size: 20, palette: 'base', required: false, fallback: 'css' },
      'ui/buff-singularity.png':{ path: 'assets/sprites/ui/buff-singularity.webp',type: 'sprite', size: 20, palette: 'base', required: false, fallback: 'css' },
      'ui/buff-echo.png':       { path: 'assets/sprites/ui/buff-echo.webp',       type: 'sprite', size: 20, palette: 'base', required: false, fallback: 'css' },
      'ui/seal-intact.png':     { path: 'assets/sprites/ui/seal-intact.webp',     type: 'sprite', size: 32, palette: 'base', required: false, fallback: 'css' },
      'ui/seal-broken.png':     { path: 'assets/sprites/ui/seal-broken.webp',     type: 'sprite', size: 32, palette: 'base', required: false, fallback: 'css' },
      'ui/kraken-relee.png':    { path: 'assets/sprites/ui/kraken-relee.webp',    type: 'sprite', size: 32, palette: 'base', required: false, fallback: 'css' },
      'ui/coop-route.png':      { path: 'assets/sprites/ui/coop-route.webp',      type: 'sprite', size: 32, palette: 'base', required: false, fallback: 'css' },
      'ui/proto-contencion.png':{ path: 'assets/sprites/ui/proto-contencion.webp',type: 'sprite', size: 32, palette: 'base', required: false, fallback: 'css' },
      'ui/proto-cerco.png':     { path: 'assets/sprites/ui/proto-cerco.webp',     type: 'sprite', size: 32, palette: 'base', required: false, fallback: 'css' },
      'ui/proto-cero.png':      { path: 'assets/sprites/ui/proto-cero.webp',      type: 'sprite', size: 32, palette: 'base', required: false, fallback: 'css' },
      'ui/proto-abismo.png':    { path: 'assets/sprites/ui/proto-abismo.webp',    type: 'sprite', size: 32, palette: 'base', required: false, fallback: 'css' },
      'ui/coop-host.png':       { path: 'assets/sprites/ui/coop-host.webp',       type: 'sprite', size: 32, palette: 'base', required: false, fallback: 'css' },
      'ui/coop-guest.png':      { path: 'assets/sprites/ui/coop-guest.webp',      type: 'sprite', size: 32, palette: 'base', required: false, fallback: 'css' },
      'ui/coop-reconnect.png':  { path: 'assets/sprites/ui/coop-reconnect.webp',  type: 'sprite', size: 32, palette: 'base', required: false, fallback: 'css' },
      'ui/coop-fallen.png':     { path: 'assets/sprites/ui/coop-fallen.webp',     type: 'sprite', size: 32, palette: 'base', required: false, fallback: 'css' },

      /* Naves jugables */
      'ships/vega.png':         { path: 'assets/ships/vega.webp',                 type: 'sprite', size: 72, palette: 'base', required: false, fallback: 'css' },
      'ships/titan.png':        { path: 'assets/ships/titan.webp',                type: 'sprite', size: 72, palette: 'base', required: false, fallback: 'css' },
      'ships/specter.png':      { path: 'assets/ships/specter.webp',              type: 'sprite', size: 72, palette: 'base', required: false, fallback: 'css' },
      'ships/aurora.png':       { path: 'assets/ships/aurora.webp',               type: 'sprite', size: 72, palette: 'base', required: false, fallback: 'css' },
      'ships/quasar.png':       { path: 'assets/ships/quasar.webp',               type: 'sprite', size: 72, palette: 'base', required: false, fallback: 'css' },
      'ships/nova.png':         { path: 'assets/ships/nova.webp',                 type: 'sprite', size: 72, palette: 'base', required: false, fallback: 'css' },
      'ships/coop-beacon-fallen.png': { path: 'assets/ships/coop-beacon-fallen.webp', type: 'sprite', size: 64, palette: 'base', required: false, fallback: 'css' },
      'ships/eco-scar-reprint.png':   { path: 'assets/ships/eco-scar-reprint.webp',   type: 'sprite', size: 64, palette: 'base', required: false, fallback: 'css' },
      'ships/eco-scar-relee.png':     { path: 'assets/ships/eco-scar-relee.webp',     type: 'sprite', size: 64, palette: 'base', required: false, fallback: 'css' },
      'ships/coop-squad-ring.png':    { path: 'assets/ships/coop-squad-ring.webp',    type: 'sprite', size: 64, palette: 'base', required: false, fallback: 'css' },

      /* Efectos */
      'effects/purge.png':      { path: 'assets/sprites/effects/purge.webp',      type: 'sprite', size: 64, frames: 8, palette: 'base', required: false, fallback: 'particle' },
      'effects/graze.png':      { path: 'assets/sprites/effects/graze.webp',      type: 'sprite', size: 16, frames: 3, palette: 'base', required: false, fallback: 'particle' },
      'effects/dash.png':       { path: 'assets/sprites/effects/dash.webp',       type: 'sprite', size: 8, frames: 4, palette: 'base', required: false, fallback: 'particle' },
      'effects/emp.png':        { path: 'assets/sprites/effects/emp.webp',        type: 'sprite', size: 32, frames: 6, palette: 'base', required: false, fallback: 'particle' },
      'effects/dash-trail.png': { path: 'assets/sprites/effects/dash-trail.webp', type: 'sprite', size: 8, frames: 4, palette: 'base', required: false, fallback: 'particle' },
      'effects/seal-break.png':   { path: 'assets/sprites/effects/seal-break.webp',   type: 'sprite', size: 64, frames: 6, palette: 'base', required: false, fallback: 'particle' },
      'effects/silence-pulse.png':{ path: 'assets/sprites/effects/silence-pulse.webp',type: 'sprite', size: 64, frames: 6, palette: 'base', required: false, fallback: 'particle' },
      'effects/coop-rescue.png':  { path: 'assets/sprites/effects/coop-rescue.webp',  type: 'sprite', size: 64, frames: 6, palette: 'base', required: false, fallback: 'particle' },

      /* Botones tactiles */
      'buttons/touch-focus.png': { path: 'assets/sprites/buttons/touch-focus.webp', type: 'sprite', size: 64, frames: 3, palette: 'base', required: false, fallback: 'css' },
      'buttons/touch-dodge.png': { path: 'assets/sprites/buttons/touch-dodge.webp', type: 'sprite', size: 64, frames: 3, palette: 'base', required: false, fallback: 'css' },

      /* HUD barras 9-slice */
      'hud/grade-bar.png':      { path: 'assets/sprites/hud/grade-bar.webp',      type: 'sprite', size: 100, palette: 'base', required: false, fallback: 'css' },
      'hud/threat-bar.png':     { path: 'assets/sprites/hud/threat-bar.webp',     type: 'sprite', size: 128, palette: 'base', required: false, fallback: 'css' },
      'hud/boss-bar.png':       { path: 'assets/sprites/hud/boss-bar.webp',       type: 'sprite', size: 128, palette: 'base', required: false, fallback: 'css' },

      /* Portada / Extras */

      /* Fondos vivos por Nodo: texturas repetibles y franjas laterales */
      'backgrounds/tex-membrana-b.png': { path: 'assets/backgrounds/tex-membrana-b-256.png', type: 'texture', size: 256, palette: 'base', required: false, fallback: null },
      'backgrounds/tex-panal.png':      { path: 'assets/backgrounds/tex-panal-256.png',      type: 'texture', size: 256, palette: 'base', required: false, fallback: null },
      'backgrounds/tex-placas.png':     { path: 'assets/backgrounds/tex-placas-256.png',     type: 'texture', size: 256, palette: 'base', required: false, fallback: null },
      'backgrounds/tex-oseo.png':       { path: 'assets/backgrounds/tex-oseo-256.png',       type: 'texture', size: 256, palette: 'base', required: false, fallback: null },
      'backgrounds/edge-vigia.png':     { path: 'assets/backgrounds/edge-vigia-b-final-64x256.png', type: 'edge', size: 256, palette: 'base', required: false, fallback: null },
      'backgrounds/edge-vigia-blink.png':{ path: 'assets/backgrounds/edge-vigia-b-blink-64x256.png', type: 'edge', size: 256, palette: 'base', required: false, fallback: null },
      'backgrounds/edge-colmena.png':   { path: 'assets/backgrounds/edge-colmena-64x256.png',  type: 'edge', size: 256, palette: 'base', required: false, fallback: null },
      'backgrounds/edge-taladro.png':   { path: 'assets/backgrounds/edge-taladro-64x256.png',  type: 'edge', size: 256, palette: 'base', required: false, fallback: null },
      'backgrounds/edge-espiral.png':   { path: 'assets/backgrounds/edge-espiral-64x256.png',  type: 'edge', size: 256, palette: 'base', required: false, fallback: null },
      'backgrounds/edge-carronero.png': { path: 'assets/backgrounds/edge-carronero-64x256.png', type: 'edge', size: 256, palette: 'base', required: false, fallback: null },
      'backgrounds/edge-geminis-l.png': { path: 'assets/backgrounds/edge-geminis-l-64x256.png', type: 'edge', size: 256, palette: 'base', required: false, fallback: null },
      'backgrounds/edge-geminis-r.png': { path: 'assets/backgrounds/edge-geminis-r-64x256.png', type: 'edge', size: 256, palette: 'base', required: false, fallback: null },
      'backgrounds/edge-forja.png':     { path: 'assets/backgrounds/edge-forja-64x256.png',    type: 'edge', size: 256, palette: 'base', required: false, fallback: null },
      'backgrounds/edge-cancerbero.png':{ path: 'assets/backgrounds/edge-cancerbero-64x256.png', type: 'edge', size: 256, palette: 'base', required: false, fallback: null },
      'backgrounds/edge-oraculo.png':   { path: 'assets/backgrounds/edge-oraculo-64x256.png',  type: 'edge', size: 256, palette: 'base', required: false, fallback: null },
      'backgrounds/edge-leviatan.png':  { path: 'assets/backgrounds/edge-leviatan-64x256.png', type: 'edge', size: 256, palette: 'base', required: false, fallback: null },

      /* Jefes ABISMO (completar) - placeholders en manifesto */
      'ui-node-relics.png':     { path: 'assets/sprites/atlases/ui-node-relics.webp', type: 'atlas', size: 48, frames: 10, palette: 'base', required: false, fallback: 'css' },
      'ui-pilot-imprints.png':  { path: 'assets/sprites/atlases/ui-pilot-imprints.webp', type: 'atlas', size: 48, frames: 4, palette: 'base', required: false, fallback: 'css' },
      'boss-vigia-max.png':     { path: 'assets/sprites/atlases/boss-vigia-max.webp',     type: 'atlas', size: 256, frames: 16, palette: 'vigia', required: false, fallback: 'atlas-base' },
      'boss-colmena-max.png':   { path: 'assets/sprites/atlases/boss-colmena-max.webp',   type: 'atlas', size: 256, frames: 16, palette: 'colmena', required: false, fallback: 'atlas-base' },
      'boss-taladro-max.png':   { path: 'assets/sprites/atlases/boss-taladro-max.webp',   type: 'atlas', size: 256, frames: 16, palette: 'taladro', required: false, fallback: 'atlas-base' },
      'boss-espiral-max.png':   { path: 'assets/sprites/atlases/boss-espiral-max.webp',   type: 'atlas', size: 256, frames: 16, palette: 'espiral', required: false, fallback: 'atlas-base' },
      'boss-carronero-max.png': { path: 'assets/sprites/atlases/boss-carronero-max.webp', type: 'atlas', size: 256, frames: 16, palette: 'carronero', required: false, fallback: 'atlas-base' },
      'boss-geminis-max.png':   { path: 'assets/sprites/atlases/boss-geminis-max.webp',   type: 'atlas', size: 256, frames: 16, palette: 'geminis', required: false, fallback: 'atlas-base' },
      'boss-forja-max.png':     { path: 'assets/sprites/atlases/boss-forja-max.webp',     type: 'atlas', size: 256, frames: 16, palette: 'forja', required: false, fallback: 'atlas-base' },
      'boss-cancerbero-max.png':{ path: 'assets/sprites/atlases/boss-cancerbero-max.webp',type: 'atlas', size: 256, frames: 16, palette: 'cancerbero', required: false, fallback: 'atlas-base' },
      'boss-oraculo-max.png':   { path: 'assets/sprites/atlases/boss-oraculo-max.webp',   type: 'atlas', size: 256, frames: 16, palette: 'oraculo', required: false, fallback: 'atlas-base' },
      'boss-leviatan-max.png':  { path: 'assets/sprites/atlases/boss-leviatan-max.webp',  type: 'atlas', size: 256, frames: 16, palette: 'leviatan', required: false, fallback: 'atlas-base' },

      /* Kit modular de laseres: tiras de 4 fotogramas, 64 px de alto */
      'laser-thin.png':            { path: 'assets/sprites/atlases/laser-thin-4f.png',            type: 'atlas', size: 16, frames: 4, palette: 'base', required: false, fallback: 'atlas-base' },
      'laser-beam-crimson.png':    { path: 'assets/sprites/atlases/laser-beam-crimson-4f.png',    type: 'atlas', size: 32, frames: 4, palette: 'base', required: false, fallback: 'atlas-base' },
      'laser-wall-hazard.png':     { path: 'assets/sprites/atlases/laser-wall-hazard-4f.png',     type: 'atlas', size: 64, frames: 4, palette: 'base', required: false, fallback: 'atlas-base' },
      'laser-telegraph-rail.png':  { path: 'assets/sprites/atlases/laser-telegraph-rail-4f.png',  type: 'atlas', size: 16, frames: 4, palette: 'base', required: false, fallback: 'atlas-base' },
      'laser-scar-thermal.png':    { path: 'assets/sprites/atlases/laser-scar-thermal-4f.png',    type: 'atlas', size: 32, frames: 4, palette: 'base', required: false, fallback: 'atlas-base' },

      /* FX de la nave del jugador (hoja 12x4 de celdas 32x32) */
      'effects/ship-fx-sheet.png': { path: 'assets/effects/ship_fx_sheet.png', type: 'sheet', size: 32, frames: 48, palette: 'base', required: false, fallback: 'procedural' },
    },

    /* Cache de imagenes cargadas */
    _cache: {},

    /* Carga tolerante a fallos - Promise que nunca rechaza */
    load(key) {
      const entry = this.manifest[key];
      if (!entry) {
        console.warn('[NK.assets] Asset no en manifiesto:', key);
        return Promise.resolve(null);
      }
      if (this._cache[key]) return Promise.resolve(this._cache[key]);

      return new Promise((resolve) => {
        const img = new Image();
        img.decoding = 'async';
        img.onload = () => {
          this._cache[key] = img;
          resolve(img);
        };
        img.onerror = () => {
          console.warn('[NK.assets] Fallo cargando:', key, entry.path);
          // Fallback segun tipo
          if (entry.fallback === 'css') resolve('css-fallback');
          else if (entry.fallback === 'particle') resolve('particle-fallback');
          else if (entry.fallback === 'atlas-base') resolve('atlas-base-fallback');
          else resolve(null);
        };
        img.src = entry.path;
      });
    },

    /* Carga multiple - nunca falla completamente */
    async loadAll(keys) {
      const results = await Promise.allSettled(keys.map(k => this.load(k)));
      const loaded = {};
      results.forEach((r, i) => { loaded[keys[i]] = r.status === 'fulfilled' ? r.value : null; });
      return loaded;
    },

    /* Obtiene imagen del cache (sincrono) */
    get(key) {
      return this._cache[key] || null;
    },

    /* Verifica si esta cargado */
    has(key) {
      return !!this._cache[key];
    },

    /* Precarga assets criticos (UI basica) */
    async preloadCritical() {
      const critical = [
        'ui/life.png', 'ui/shield.png', 'ui/focus.png', 'ui/dodge.png',
        'ui/grade-s.png', 'ui/grade-a.png', 'ui/grade-b.png', 'ui/grade-c.png', 'ui/grade-d.png',
        'buttons/touch-focus.png', 'buttons/touch-dodge.png',
        'effects/ship-fx-sheet.png'
      ];
      await this.loadAll(critical);
    },

    /* Estadisticas de carga */
    getStats() {
      const total = Object.keys(this.manifest).length;
      const loaded = Object.keys(this._cache).length;
      const failed = Object.keys(this.manifest).filter(k => !this._cache[k] && this._cache[k] !== null).length;
      return { total, loaded, failed, pending: total - loaded - failed };
    }
  };

  /* ---------- Helper: carga sprites desde assets ---------- */
  NK.assets.getSprite = function(key) {
    const entry = this.manifest[key];
    if (!entry) return null;
    return this._cache[key] || null;
  };

  /* ---------- Integracion con sistema de sprites existente ---------- */
  /* Hook para que ensureSpriteAtlas use NK.assets si existe */
  NK.assets._patchSpriteLoader = function() {
    const originalEnsure = NK.ensureSpriteAtlas;
    NK.ensureSpriteAtlas = function(key) {
      // Primero intenta assets nuevo
      if (NK.assets.manifest[key]) {
        const img = NK.assets.get(key);
        if (img) return img;
        // Carga bajo demanda
        NK.assets.load(key).then(img => {
          if (img && img !== 'css-fallback' && img !== 'particle-fallback') {
            NK.SPRITE_ATLASES[key] = img;
          }
        });
        const cached = NK.assets.get(key);
        if (cached && cached !== 'css-fallback') return cached;
      }
      // Fallback a loader original
      return originalEnsure(key);
    };
    // Ejecutar patch cuando NK.interface este listo
    if (typeof NK.ensureSpriteAtlas === 'function') {
      this._patchSpriteLoader();
    }
  };

  /* Auto-patch cuando interface carga */
  if (typeof NK.ensureSpriteAtlas === 'function') {
    NK.assets._patchSpriteLoader();
  }

})((function() { return window.NK || (window.NK = {}); })());
