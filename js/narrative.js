/* ============================================================
   narrative.js - Aperturas y cierres narrativos de campana
   Los textos viven en NK.NARRATIVE (js/config.js). Esta capa solo
   decide cuando mostrarlos; no toca el guardado ni el combate.
   ============================================================ */
(function (NK) {
  'use strict';

  // Lo ya mostrado en ESTA incursion: se reinicia al empezar otra.
  const seen = Object.create(null);
  let enabled = true;

  // Ajuste sin persistencia: ?narrative=0 (o off/false) desactiva las escenas.
  try {
    const search = (typeof location !== 'undefined' && location.search) || '';
    const params = typeof URLSearchParams !== 'undefined' ? new URLSearchParams(search) : null;
    const flag = params ? params.get('narrative') : null;
    if (flag === '0' || flag === 'off' || flag === 'false') enabled = false;
  } catch (e) { /* sin location: se queda activada */ }

  function key(kind, nodeId) {
    return kind + ':' + Number(nodeId);
  }

  function textFor(kind, nodeId) {
    const table = NK.NARRATIVE && NK.NARRATIVE[kind];
    const text = table ? table[Number(nodeId)] : '';
    return text ? String(text) : '';
  }

  function canShow(kind, nodeId) {
    if (!enabled) return false;
    // Solo la campana: descarga, recitados y calibracion no reciben escenas.
    if (!NK.state || NK.state.runMode !== 'campana') return false;
    const id = Number(nodeId);
    if (!Number.isFinite(id) || id < 1 || id > NK.BOSSES.length) return false;
    if (seen[key(kind, id)]) return false;
    return !!textFor(kind, id);
  }

  function show(kind, nodeId) {
    if (!canShow(kind, nodeId)) return false;
    seen[key(kind, nodeId)] = true;
    // El toast es la via menos intrusiva: no reemplaza el banner de jefe,
    // ni el de KRAKEN RELEE, ni la intro del jefe; solo se apila.
    if (NK.ui && NK.ui.showToast) NK.ui.showToast(textFor(kind, nodeId), 'memory');
    return true;
  }

  NK.narrative = {
    open(nodeId) { return show('open', nodeId); },
    close(nodeId) { return show('close', nodeId); },
    reset() { for (const k in seen) delete seen[k]; },
    setEnabled(value) { enabled = !!value; return enabled; },
    isEnabled() { return enabled; },
    hasSeen(kind, nodeId) { return !!seen[key(kind, nodeId)]; },
    textFor,
  };
})((function () { return this.NK || (this.NK = {}); })());
