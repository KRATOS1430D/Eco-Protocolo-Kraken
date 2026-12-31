/* ============================================================
   ECO - Protocolo Kraken
   Adaptaciones de ECO (Tanda 4):
   - 15 modulos base con etiquetas (GRAZE, FOCO, DASH, ECO, ESCUDO).
   - 6 sinergias exactas por pares de etiquetas.
   - Afinidad innata por las 6 naves (+ MK-II) con peso extra y pasiva sutil.
   - Tope estricto de 5 ranuras (reemplazo, evolucion Niv. II o descarte).
   - CERO modulos de dano plano; precalculo en state.modStats (0 alocaciones/frame).
   ============================================================ */
(function (NK) {
  'use strict';

  const MAX_SLOTS = 5;

  const SHIP_AFFINITY = {
    vega: { tags: ['ECO', 'GRAZE'], desc: '+10% duración Combo Meter' },
    titan: { tags: ['ESCUDO', 'ECO'], desc: '+15% radio limpieza Escudo' },
    specter: { tags: ['DASH', 'GRAZE'], desc: '+15 ms ventana Evasión Perfecta' },
    aurora: { tags: ['ECO', 'FOCO'], desc: '+12% radio Purga y +0.3 s Sincronía Co-op' },
    quasar: { tags: ['FOCO', 'ESCUDO'], desc: 'Transición de FOCO más rápida' },
    nova: { tags: ['GRAZE', 'DASH'], desc: '+10% carga Pulso ECO por graze' },
  };

  const SYNERGIES = [
    { id: 'inercia_cortante', name: 'Inercia Cortante', tags: ['GRAZE', 'DASH'], desc: 'Cada 6 rozaduras reinician el cooldown de dash.' },
    { id: 'lente_contencion', name: 'Lente de Contención', tags: ['FOCO', 'ECO'], desc: 'Entrar en FOCO emite un micro-pulso cada 4 s que ralentiza balas cercanas un 15%.' },
    { id: 'estela_solida', name: 'Estela Sólida', tags: ['DASH', 'ESCUDO'], desc: 'Evasión Perfecta deja un micro-escudo de 1.5 s que borra hasta 3 balas.' },
    { id: 'resonancia_abisal', name: 'Resonancia Abisal', tags: ['GRAZE', 'ECO'], desc: 'Durante Purga, cada 10 balas evaporadas devuelven +10% de carga al siguiente ciclo.' },
    { id: 'aguja_precision', name: 'Aguja de Precisión', tags: ['FOCO', 'GRAZE'], desc: 'En FOCO el radio de graze sube +20% manteniendo el hitbox central mínimo.' },
    { id: 'rebote_tactico', name: 'Rebote Táctico', tags: ['ESCUDO', 'DASH'], desc: 'Activar Escudo de Contención reinicia el cooldown de dash.' },
  ];

  // 15 Adaptaciones de ECO base — CERO dano plano al arma.
  const CATALOG = [
    { id: 'eco_filo_roce', name: 'Filo de Roce', tags: ['GRAZE', 'DASH'], desc: '+14% radio de graze (Niv. II: +22%).', apply(s, lv) { s.grazeRadiusMult *= (lv >= 2 ? 1.22 : 1.14); } },
    { id: 'eco_pulso_cercano', name: 'Pulso Cercano', tags: ['GRAZE', 'ECO'], desc: '+16% carga Pulso ECO por graze (Niv. II: +26%).', apply(s, lv) { s.grazeEcoChargeMult *= (lv >= 2 ? 1.26 : 1.16); } },
    { id: 'eco_paso_corto', name: 'Paso Corto', tags: ['DASH', 'ECO'], desc: '+14% velocidad de recarga de dash (Niv. II: +22%).', apply(s, lv) { s.dashRechargeMult *= (lv >= 2 ? 1.22 : 1.14); } },
    { id: 'eco_ventana_seda', name: 'Ventana de Seda', tags: ['DASH', 'GRAZE'], desc: '+20 ms ventana de Evasión Perfecta (Niv. II: +35 ms).', apply(s, lv) { s.perfectDodgeWindowBonus += (lv >= 2 ? 0.035 : 0.020); } },
    { id: 'eco_lente_calma', name: 'Lente de Calma', tags: ['FOCO', 'GRAZE'], desc: '+15% radio de graze en FOCO (Niv. II: +24%).', apply(s, lv) { s.focusGrazeMult *= (lv >= 2 ? 1.24 : 1.15); } },
    { id: 'eco_eje_firme', name: 'Eje Firme', tags: ['FOCO', 'ESCUDO'], desc: 'Transición de FOCO más ágil (+18% / +30%).', apply(s, lv) { s.focusTransitionBonus += (lv >= 2 ? 0.30 : 0.18); } },
    { id: 'eco_halo_extenso', name: 'Halo Extenso', tags: ['ECO', 'FOCO'], desc: '+14% radio de Purga (Niv. II: +24%).', apply(s, lv) { s.purgeRadiusMult *= (lv >= 2 ? 1.24 : 1.14); } },
    { id: 'eco_compas_largo', name: 'Compás Largo', tags: ['ECO', 'GRAZE'], desc: '+18% duración del Combo Meter (Niv. II: +30%).', apply(s, lv) { s.comboDurationMult *= (lv >= 2 ? 1.30 : 1.18); } },
    { id: 'eco_muro_breve', name: 'Muro Breve', tags: ['ESCUDO', 'ECO'], desc: '+18% radio de limpieza del Escudo de Contención (Niv. II: +30%).', apply(s, lv) { s.shieldClearRadiusMult *= (lv >= 2 ? 1.30 : 1.18); } },
    { id: 'eco_borde_frio', name: 'Borde Frío', tags: ['FOCO', 'ECO'], desc: 'El borde de Purga frena más las balas (0.55x / 0.48x).', apply(s, lv) { s.purgeEdgeSlowMult = Math.min(s.purgeEdgeSlowMult, lv >= 2 ? 0.48 : 0.55); } },
    { id: 'eco_desliz_seguro', name: 'Desliz Seguro', tags: ['DASH', 'ESCUDO'], desc: '+15% devolución extra de dash en Evasión Perfecta (Niv. II: +24%).', apply(s, lv) { s.perfectDodgeRefundBonus += (lv >= 2 ? 0.24 : 0.15); } },
    { id: 'eco_sello_rapido', name: 'Sello Rápido', tags: ['ESCUDO', 'DASH'], desc: 'Escudo de Contención cuesta 45% (Niv. II: 40%).', apply(s, lv) { s.shieldCost = Math.min(s.shieldCost, lv >= 2 ? 40 : 45); } },
    { id: 'eco_enlace_amplio', name: 'Enlace Amplio', tags: ['ECO', 'DASH'], desc: '+0.35 s Sincronía Co-op y +0.4 s Purga (Niv. II: +0.6 s / +0.7 s).', apply(s, lv) { s.coopSyncWindowBonus += (lv >= 2 ? 0.60 : 0.35); s.purgeDurationBonus += (lv >= 2 ? 0.70 : 0.40); } },
    { id: 'eco_camara_serena', name: 'Cámara Serena', tags: ['FOCO', 'DASH'], desc: '+14% recarga de dash mientras mantienes FOCO (Niv. II: +24%).', apply(s, lv) { s.focusDashRechargeMult *= (lv >= 2 ? 1.24 : 1.14); } },
    { id: 'eco_membrana_eco', name: 'Membrana de ECO', tags: ['ESCUDO', 'GRAZE'], desc: '+14% carga Pulso ECO general (Niv. II: +22%).', apply(s, lv) { s.ecoChargeMult *= (lv >= 2 ? 1.22 : 1.14); } },
  ];

  function defaultStats(target) {
    const s = target || {};
    s.grazeRadiusMult = 1;
    s.focusGrazeMult = 1;
    s.dashRechargeMult = 1;
    s.focusDashRechargeMult = 1;
    s.perfectDodgeWindowBonus = 0;
    s.perfectDodgeRefundBonus = 0;
    s.ecoChargeMult = 1;
    s.grazeEcoChargeMult = 1;
    s.comboDurationMult = 1;
    s.comboDecayMult = 1;
    s.shieldClearRadiusMult = 1;
    s.shieldCost = 50;
    s.purgeRadiusMult = 1;
    s.purgeDurationBonus = 0;
    s.purgeEdgeSlowMult = 0.65;
    s.coopSyncWindowBonus = 0;
    s.focusTransitionBonus = 0;
    s.synergyInercia = false;
    s.synergyLente = false;
    s.synergyEstela = false;
    s.synergyResonancia = false;
    s.synergyAguja = false;
    s.synergyRebote = false;
    s.activeSynergies = [];
    s.flatDamageBonus = 0; // Invariante: cero bono de DPS plano.
    return s;
  }

  function isAbyssState(st) {
    return !!(st && ((st.diff && st.diff.key === 'maximo') || st.difficulty === 'maximo'));
  }

  function getPool(st) {
    if (isAbyssState(st) && NK.abyssMods && Array.isArray(NK.abyssMods.CATALOG)) {
      return NK.abyssMods.CATALOG;
    }
    return CATALOG;
  }

  function getMod(id) {
    for (let i = 0; i < CATALOG.length; i++) if (CATALOG[i].id === id) return CATALOG[i];
    if (NK.abyssMods && Array.isArray(NK.abyssMods.CATALOG)) {
      const ab = NK.abyssMods.CATALOG;
      for (let i = 0; i < ab.length; i++) if (ab[i].id === id) return ab[i];
    }
    return null;
  }

  function baseShipKey(shipKey) {
    const raw = String(shipKey || 'vega').toLowerCase().replace(/[-_]?mk2$/i, '').replace(/[-_]?mkii$/i, '');
    return SHIP_AFFINITY[raw] ? raw : 'vega';
  }

  function isAffinity(shipKey, mod) {
    if (!mod || !Array.isArray(mod.tags)) return false;
    const aff = SHIP_AFFINITY[baseShipKey(shipKey)];
    if (!aff) return false;
    return mod.tags.some((t) => aff.tags.includes(t));
  }

  function collectTags(runMods) {
    const tagSet = new Set();
    if (!Array.isArray(runMods)) return tagSet;
    for (let i = 0; i < runMods.length; i++) {
      const def = getMod(runMods[i] && runMods[i].id);
      if (!def || !Array.isArray(def.tags)) continue;
      for (let j = 0; j < def.tags.length; j++) tagSet.add(def.tags[j]);
    }
    return tagSet;
  }

  function wouldActivateSynergy(st, mod) {
    if (!mod || !Array.isArray(mod.tags)) return null;
    const current = collectTags(st && st.runMods);
    const next = new Set(current);
    for (let i = 0; i < mod.tags.length; i++) next.add(mod.tags[i]);
    for (let i = 0; i < SYNERGIES.length; i++) {
      const syn = SYNERGIES[i];
      const had = current.has(syn.tags[0]) && current.has(syn.tags[1]);
      const has = next.has(syn.tags[0]) && next.has(syn.tags[1]);
      if (!had && has) return syn;
    }
    return null;
  }

  function rollChoices(st, count) {
    const n = Math.max(1, Number(count) || 3);
    const pool = getPool(st);
    const shipKey = baseShipKey(st && (st.shipKey || (st.ship && st.ship.key)));
    const existing = new Map();
    if (st && Array.isArray(st.runMods)) {
      for (let i = 0; i < st.runMods.length; i++) {
        existing.set(st.runMods[i].id, st.runMods[i].level || 1);
      }
    }
    const candidates = pool.filter((m) => (existing.get(m.id) || 0) < 2);
    const picked = [];
    const available = candidates.slice();
    const rng = (NK.rng && typeof NK.rng.random === 'function') ? () => NK.rng.random() : Math.random;
    while (picked.length < n && available.length > 0) {
      let totalW = 0;
      for (let i = 0; i < available.length; i++) {
        totalW += isAffinity(shipKey, available[i]) ? 1.85 : 1.0;
      }
      let r = rng() * totalW;
      let idx = 0;
      for (let i = 0; i < available.length; i++) {
        r -= isAffinity(shipKey, available[i]) ? 1.85 : 1.0;
        if (r <= 0) { idx = i; break; }
      }
      const chosen = available.splice(idx, 1)[0];
      picked.push({
        id: chosen.id,
        name: chosen.name,
        tags: chosen.tags.slice(),
        desc: chosen.desc,
        costDesc: chosen.costDesc || '',
        corrupt: !!chosen.corrupt,
        affinity: isAffinity(shipKey, chosen),
        evolve: (existing.get(chosen.id) || 0) === 1,
        synergy: wouldActivateSynergy(st, chosen),
      });
    }
    return picked;
  }

  function applyChoice(st, modId, replaceIndex) {
    if (!st || !modId) return { ok: false, reason: 'INVALID' };
    const def = getMod(modId);
    if (!def) return { ok: false, reason: 'UNKNOWN_MOD' };
    if (!Array.isArray(st.runMods)) st.runMods = [];

    // Evolucion a Nivel II si ya existe en la build
    const existingIdx = st.runMods.findIndex((m) => m && m.id === modId);
    if (existingIdx >= 0) {
      if ((st.runMods[existingIdx].level || 1) >= 2) return { ok: false, reason: 'MAX_LEVEL' };
      st.runMods[existingIdx].level = 2;
      recomputeStats(st);
      return { ok: true, action: 'evolve', slot: existingIdx };
    }

    // Espacio libre (< 5 ranuras)
    if (st.runMods.length < MAX_SLOTS) {
      st.runMods.push({ id: modId, level: 1, corrupt: !!def.corrupt });
      recomputeStats(st);
      return { ok: true, action: 'add', slot: st.runMods.length - 1 };
    }

    // 5 ranuras llenas: requiere replaceIndex valido (0..4)
    const idx = Number(replaceIndex);
    if (!Number.isInteger(idx) || idx < 0 || idx >= MAX_SLOTS) {
      return { ok: false, reason: 'SLOTS_FULL' };
    }
    st.runMods[idx] = { id: modId, level: 1, corrupt: !!def.corrupt };
    recomputeStats(st);
    return { ok: true, action: 'replace', slot: idx };
  }

  function recomputeStats(st) {
    if (!st) return defaultStats(null);
    const s = defaultStats(st.modStats || (st.modStats = {}));

    // 1. Bono pasivo innato de la nave (6 naves + MK-II)
    const shipKey = baseShipKey(st.shipKey || (st.ship && st.ship.key));
    if (shipKey === 'vega') s.comboDurationMult *= 1.10;
    else if (shipKey === 'titan') s.shieldClearRadiusMult *= 1.15;
    else if (shipKey === 'specter') s.perfectDodgeWindowBonus += 0.015;
    else if (shipKey === 'aurora') { s.purgeRadiusMult *= 1.12; s.coopSyncWindowBonus += 0.30; }
    else if (shipKey === 'quasar') s.focusTransitionBonus += 0.25;
    else if (shipKey === 'nova') s.grazeEcoChargeMult *= 1.10;

    // 2. Modulos equipados (max 5 ranuras)
    const list = Array.isArray(st.runMods) ? st.runMods.slice(0, MAX_SLOTS) : [];
    for (let i = 0; i < list.length; i++) {
      const entry = list[i];
      const def = entry && getMod(entry.id);
      if (def && typeof def.apply === 'function') def.apply(s, entry.level || 1);
    }

    // 3. Evaluacion de las 6 sinergias por pares de etiquetas
    const tags = collectTags(list);
    for (let i = 0; i < SYNERGIES.length; i++) {
      const syn = SYNERGIES[i];
      if (tags.has(syn.tags[0]) && tags.has(syn.tags[1])) {
        s.activeSynergies.push(syn.id);
        if (syn.id === 'inercia_cortante') s.synergyInercia = true;
        else if (syn.id === 'lente_contencion') s.synergyLente = true;
        else if (syn.id === 'estela_solida') s.synergyEstela = true;
        else if (syn.id === 'resonancia_abisal') s.synergyResonancia = true;
        else if (syn.id === 'aguja_precision') { s.synergyAguja = true; s.focusGrazeMult *= 1.20; }
        else if (syn.id === 'rebote_tactico') s.synergyRebote = true;
      }
    }

    // Invariante estricto: nunca bono de dano plano.
    s.flatDamageBonus = 0;
    return s;
  }

  function serialize(st) {
    if (!st || !Array.isArray(st.runMods)) return [];
    return st.runMods.slice(0, MAX_SLOTS)
      .filter((m) => m && getMod(m.id))
      .map((m) => ({ id: m.id, level: m.level >= 2 ? 2 : 1, corrupt: !!m.corrupt }));
  }

  function restore(st, list) {
    if (!st) return [];
    const clean = Array.isArray(list)
      ? list.slice(0, MAX_SLOTS)
        .filter((m) => m && getMod(m.id))
        .map((m) => ({ id: m.id, level: m.level >= 2 ? 2 : 1, corrupt: !!m.corrupt }))
      : [];
    st.runMods = clean;
    recomputeStats(st);
    return clean;
  }

  NK.runMods = {
    MAX_SLOTS,
    CATALOG,
    SYNERGIES,
    SHIP_AFFINITY,
    defaultStats,
    getPool,
    getMod,
    isAffinity,
    wouldActivateSynergy,
    rollChoices,
    applyChoice,
    recomputeStats,
    serialize,
    restore,
  };
})(window.NK = window.NK || {});
