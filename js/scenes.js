// @ts-check
/* ============================================================
   scenes.js - Visor de escenas narrativas y retratos de la protagonista.
   Los datos viven en js/scenes-data.js (generado por
   tools/import-scenes-2026-12.py a partir de assets/scenes/manifest.json).
   Esta capa resuelve rutas, carga las imagenes bajo demanda y guarda en el
   archivo las escenas ya vistas. El dibujo lo hace NK.ui (openSceneViewer).
   ============================================================ */
(function (NK) {
  'use strict';

  const manifest = /** @type {import('../src/types/kraken').ScenesManifest} */ (NK.SCENES_MANIFEST || { scenes: {}, portraits: {} });
  const SCENES = manifest.scenes || {};
  const PORTRAITS = manifest.portraits || {};
  /** @type {Record<string, HTMLImageElement>} */
  const imageCache = Object.create(null);

  /** @param {string} id @returns {import('../src/types/kraken').ScenesManifestEntry|null} */
  function entry(id) { return SCENES[id] || null; }

  /** @param {string} id @returns {string} */
  function status(id) { const e = entry(id); return e ? e.status : 'missing'; }

  /** @param {string} id @returns {boolean} */
  function isReady(id) { return status(id) === 'ready'; }

  /** @param {string} id @param {boolean} [half] @returns {string} */
  function url(id, half) {
    const e = entry(id);
    if (!e) return '';
    const file = /** @type {string} */ (half ? e.half : e.file);
    // En el build completo la ruta ya es un data URI incrustado.
    if (/^data:/.test(file)) return file;
    const base = manifest.base || 'assets/scenes';
    return base + '/' + file;
  }

  /** @param {string} id @returns {HTMLImageElement|null} */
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

  /** @param {string} id @returns {HTMLImageElement|null} */
  function cached(id) {
    const src = url(id, false);
    return imageCache[src] || null;
  }

  /* ---------------- retratos ---------------- */
  /** @param {string|number|null|undefined} ref @returns {import('../src/types/kraken').ScenesManifestEntry|null} */
  function portraitEntry(ref) {
    if (ref == null) return null;
    if (typeof ref === 'string' && PORTRAITS[ref]) return PORTRAITS[ref];
    const n = Number(ref);
    if (!Number.isFinite(n)) return null;
    return PORTRAITS['p' + String(Math.max(1, Math.min(25, Math.round(n)))).padStart(2, '0')] || null;
  }

  /** @param {string|number} ref @param {boolean} [half] @returns {string} */
  function portraitUrl(ref, half) {
    const p = portraitEntry(ref);
    if (!p) return '';
    const file = /** @type {string} */ (half ? p.half : p.file);
    if (/^data:/.test(file)) return file;
    return 'assets/portraits/' + file;
  }

  /** @returns {import('../src/types/kraken').ScenesManifestEntry[]} */
  function portraitList() {
    return Object.keys(PORTRAITS).sort().map((id) => PORTRAITS[id]);
  }

  /* ---------------- escenas vistas ---------------- */
  /** @returns {import('../src/types/kraken').SaveState|null} */
  function saveData() { return NK.save && NK.save.data ? NK.save.data : null; }

  /** @param {string} id @returns {boolean} */
  function seen(id) {
    const data = saveData();
    return !!(data && data.scenesSeen && data.scenesSeen[id]);
  }

  /** @param {string} id @returns {boolean} */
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
  /** @param {string} id @returns {boolean} */
  function firstTime(id) { return isReady(id) && !seen(id); }

  /* ---------------- paneles ---------------- */
  /* Panel: { image, lines: [{speaker, text, italic}], label, portrait } */
  /**
   * @param {string} image
   * @param {import('../src/types/kraken').DialogueLine[]} [lines]
   * @param {Record<string, unknown>} [extra]
   * @returns {import('../src/types/kraken').ScenePanel}
   */
  function panel(image, lines, extra) {
    return Object.assign({ image, lines: lines || [] }, extra || {});
  }

  /** @param {string} endingKey @returns {import('../src/types/kraken').ScenePanel[]|null} */
  function endingPanels(endingKey) {
    /** @type {{ title?: string, panels?: Array<{caption?: string, dialogue?: string}> }|undefined} */
    const comic = NK.ENDING_COMICS && NK.ENDING_COMICS[endingKey];
    if (!comic || !Array.isArray(comic.panels)) return null;
    const comicPanels = comic.panels;
    const panels = [];
    comicPanels.forEach((p, i) => {
      const id = endingKey + '-' + (i + 1);
      if (!isReady(id)) return;
      const lines = [];
      if (p.caption) lines.push({ text: p.caption, italic: true });
      if (p.dialogue) {
        const raw = String(p.dialogue);
        lines.push({ text: raw, italic: /^\*.*\*$/.test(raw) });
      }
      panels.push(panel(id, lines, { label: (comic.title || endingKey).toUpperCase() + ' - ' + (i + 1) + '/' + comicPanels.length }));
    });
    // PROVISIONAL: el Leviatán aún no tiene sus 3 recuerdos reales para esta
    // escena. Cuando lleguen los textos definitivos, se reemplaza esta línea y
    // se reordena el panel. No inventar lore aquí.
    if (endingKey === 'echo' && firstTime('leviathan-extra-6')) {
      panels.push(panel('leviathan-extra-6', [
        { text: 'Las tres memorias del Leviatán se ordenan en el registro silencioso.', italic: true },
      ], { label: 'MEMORIAS DEL LEVIATÁN' }));
    }
    return panels.length ? panels : null;
  }

  /** @returns {import('../src/types/kraken').ScenePanel[]|null} */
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
  /**
   * @param {import('../src/types/kraken').ScenePanel[]} panels
   * @param {{ onClose?: () => void, half?: boolean, id?: string }} [opts]
   * @returns {boolean}
   */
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

  NK.scenes = /** @type {import('../src/types/kraken').ScenesApi} */ ({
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
  });
})((function () { return window.NK || (window.NK = {}); })());
