/* ============================================================
   scenes.js - Visor de escenas narrativas y retratos de la protagonista.
   Los datos viven en js/scenes-data.js (generado por
   tools/import-scenes-2026-12.py a partir de assets/scenes/manifest.json).
   Esta capa resuelve rutas, carga las imagenes bajo demanda y guarda en el
   archivo las escenas ya vistas. El dibujo lo hace NK.ui (openSceneViewer).
   ============================================================ */
(function (NK) {
  'use strict';

  const manifest = NK.SCENES_MANIFEST || { scenes: {}, portraits: {} };
  const SCENES = manifest.scenes || {};
  const PORTRAITS = manifest.portraits || {};
  const imageCache = Object.create(null);

  function entry(id) { return SCENES[id] || null; }

  function status(id) { const e = entry(id); return e ? e.status : 'missing'; }

  function isReady(id) { return status(id) === 'ready'; }

  function url(id, half) {
    const e = entry(id);
    if (!e) return '';
    const file = half ? e.half : e.file;
    // En el build completo la ruta ya es un data URI incrustado.
    if (/^data:/.test(file)) return file;
    const base = manifest.base || 'assets/scenes';
    return base + '/' + file;
  }

  function preload(id) {
    if (!isReady(id)) return null;
    const src = url(id, false);
    if (imageCache[src]) return imageCache[src];
    const img = new Image();
    img.decoding = 'async';
    img.src = src;
    imageCache[src] = img;
    return img;
  }

  function cached(id) {
    const src = url(id, false);
    return imageCache[src] || null;
  }

  /* ---------------- retratos ---------------- */
  function portraitEntry(ref) {
    if (ref == null) return null;
    if (typeof ref === 'string' && PORTRAITS[ref]) return PORTRAITS[ref];
    const n = Number(ref);
    if (!Number.isFinite(n)) return null;
    return PORTRAITS['p' + String(Math.max(1, Math.min(25, Math.round(n)))).padStart(2, '0')] || null;
  }

  function portraitUrl(ref, half) {
    const p = portraitEntry(ref);
    if (!p) return '';
    const file = half ? p.half : p.file;
    if (/^data:/.test(file)) return file;
    return 'assets/portraits/' + file;
  }

  function portraitList() {
    return Object.keys(PORTRAITS).sort().map((id) => PORTRAITS[id]);
  }

  /* ---------------- escenas vistas ---------------- */
  function saveData() { return NK.save && NK.save.data ? NK.save.data : null; }

  function seen(id) {
    const data = saveData();
    return !!(data && data.scenesSeen && data.scenesSeen[id]);
  }

  function markSeen(id) {
    const data = saveData();
    if (!data || !id) return false;
    if (!data.scenesSeen || typeof data.scenesSeen !== 'object') data.scenesSeen = {};
    if (data.scenesSeen[id]) return false;
    data.scenesSeen[id] = true;
    if (NK.save.persist) NK.save.persist();
    return true;
  }

  /* Primera vez: la escena existe y no se ha visto en este archivo. */
  function firstTime(id) { return isReady(id) && !seen(id); }

  /* ---------------- paneles ---------------- */
  /* Panel: { image, lines: [{speaker, text, italic}], label, portrait } */
  function panel(image, lines, extra) {
    return Object.assign({ image, lines: lines || [] }, extra || {});
  }

  function endingPanels(endingKey) {
    const comic = NK.ENDING_COMICS && NK.ENDING_COMICS[endingKey];
    if (!comic || !Array.isArray(comic.panels)) return null;
    const panels = [];
    comic.panels.forEach((p, i) => {
      const id = endingKey + '-' + (i + 1);
      if (!isReady(id)) return;
      const lines = [];
      if (p.caption) lines.push({ text: p.caption, italic: true });
      if (p.dialogue) {
        const raw = String(p.dialogue);
        lines.push({ text: raw, italic: /^\*.*\*$/.test(raw) });
      }
      panels.push(panel(id, lines, { label: (comic.title || endingKey).toUpperCase() + ' - ' + (i + 1) + '/' + comic.panels.length }));
    });
    // Tres memorias definitivas del Leviatán: ruta evitada, presión cruzada y
    // fractura conservada. ECO las observa sin corregirlas.
    if (endingKey === 'echo' && firstTime('leviathan-extra-6')) {
      panels.push(panel('leviathan-extra-6', [
        { text: 'La primera memoria no guarda una voz: guarda una ruta. El Leviatán recuerda el corredor que evitamos, y en él dibuja una salida que ya no conduce a ninguna parte…', italic: true },
        { text: 'La segunda memoria pesa como una cámara a presión. Recuerda el nervio que atravesamos y el pulso que respondió desde el otro lado, sin saber aún si era defensa o súplica…', italic: true },
        { text: 'La tercera memoria es una fractura que respira. ECO la observa como esfera cian, sin rostro, y no la corrige: solo la conserva… lo que KRAKEN perdió también merece ser archivado.', italic: true },
      ], { label: 'MEMORIAS DEL LEVIATÁN' }));
    }
    return panels.length ? panels : null;
  }

  function openingPanels() {
    const panels = [];
    for (let i = 1; i <= 6; i++) {
      const id = 'opening-' + i;
      if (!isReady(id)) continue;
      panels.push(panel(id, [], { label: 'APERTURA ' + i + '/6' }));
    }
    return panels.length ? panels : null;
  }

  /* Reproduce una secuencia de paneles de forma directa (sin cola narrativa).
     La usa el visor de depuracion ?scene= y la podra reutilizar el sistema de
     Primeras Impresiones. opts: { onClose, half, id } */
  function play(panels, opts) {
    if (!panels || !panels.length) return false;
    if (!NK.ui || typeof NK.ui.openSceneViewer !== 'function') return false;
    return NK.ui.openSceneViewer({
      id: (opts && opts.id) || panels[0].image,
      panels,
      half: !!(opts && opts.half),
      onClose: opts && opts.onClose,
    });
  }

  NK.scenes = {
    manifest,
    entry,
    status,
    isReady,
    url,
    preload,
    cached,
    seen,
    markSeen,
    firstTime,
    panel,
    endingPanels,
    openingPanels,
    play,
    portraitUrl,
    portraitList,
    portraitEntry,
    reducedMotion() {
      try {
        if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return true;
      } catch (e) { /* sin matchMedia */ }
      return !!(NK.save && NK.save.data && NK.save.data.settings && NK.save.data.settings.reduceMotion);
    },
  };
})((function () { return this.NK || (this.NK = {}); })());
