/* ============================================================
   narrative.js - Aperturas y cierres narrativos de campana
   Los textos viven en NK.NARRATIVE (js/config.js) y en
   js/narrative-data.js. Esta capa solo decide cuando mostrarlos;
   no toca el guardado ni el combate.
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

  // Los 4 cierres de desenlace viven en NK.NARRATIVE.close, por clave de final.
  if (NK.NARRATIVE && NK.NARRATIVE.close && NK.NARRATIVE_CLOSES) {
    Object.assign(NK.NARRATIVE.close, NK.NARRATIVE_CLOSES);
  }

  // En PROTOCOLO ABISMO la fuente es exclusivamente NK.ABYSS_*: nunca se cae
  // al texto base de narrative-data.js.
  function abyssActive() {
    return !!(NK.state && NK.state.diff && NK.state.diff.key === 'maximo');
  }
  function pickAbyss(abyssTable, baseTable) {
    if (abyssActive()) return abyssTable || {};
    return baseTable || {};
  }

  function key(kind, nodeId) {
    return kind + ':' + Number(nodeId);
  }

  function textFor(kind, nodeId) {
    const table = NK.NARRATIVE && NK.NARRATIVE[kind];
    const text = table ? (table[nodeId] || table[Number(nodeId)]) : '';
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

  /* ---------------- retratos de la protagonista ----------------
     narrative-data.js lo genera tools/import-narrative.js desde los Markdown
     aprobados, así que los retratos se asignan al mostrar (sin tocar textos ni
     el archivo de datos). La tabla es la fuente unica: ajustar una expresion es
     cambiar un valor pNN. Los retratos viven en assets/portraits/ (p01..p25).
     Indices 01-19 son los originales; 20-25 las expresiones nuevas. */
  const PROTAGONIST_SPEAKER = 'IMPRESIÓN';
  const BOSS_PORTRAITS = {
    1: 'p07', 2: 'p08', 3: 'p09', 4: 'p17', 5: 'p16',
    6: 'p18', 7: 'p11', 8: 'p24', 9: 'p23', 10: 'p22',
  };
  const GUARDIAN_PORTRAITS = {
    alveolo: 'p16', reverso: 'p17', vestigial: 'p18', sincro: 'p04',
    crisol: 'p11', bastion: 'p24', antifona: 'p19', presagio: 'p23',
  };
  const IMPRESSION_PORTRAITS = { enemy: 'p07', guard: 'p16', shop: 'p01', ship: 'p01' };
  const ENDING_PORTRAITS = { repair: 'p13', breach: 'p17', echo: 'p18', discharge: 'p21' };

  function portraitForId(id) {
    const text = String(id || '');
    let match = text.match(/^(?:scene:)?(repair|breach|echo|discharge)-/);
    if (match) return ENDING_PORTRAITS[match[1]] || null;
    match = text.match(/boss:(\d+)/);
    if (match) return BOSS_PORTRAITS[match[1]] || 'p16';
    match = text.match(/guardian:([a-z]+)/) || text.match(/guardian-([a-z]+)-/);
    if (match) return GUARDIAN_PORTRAITS[match[1]] || 'p16';
    if (text.indexOf('enemy:') === 0) return IMPRESSION_PORTRAITS.enemy;
    if (text.indexOf('shop:') === 0) return IMPRESSION_PORTRAITS.shop;
    if (text.indexOf('ship:') === 0) return IMPRESSION_PORTRAITS.ship;
    return null;
  }

  /* Copia las lineas de la protagonista con su retrato; nunca muta NK.*. */
  function withPortraits(lines, id) {
    const portrait = portraitForId(id);
    if (!portrait || !lines || !lines.length) return lines;
    return lines.map(function (line) {
      if (!line || line.portrait || line.speaker !== PROTAGONIST_SPEAKER) return line;
      return Object.assign({}, line, { portrait: portrait });
    });
  }

  /* Paneles del visor: mismo retrato cuando la protagonista habla. En los
     paneles de final la voz va dentro del texto ("IMPRESIÓN: ..."). */
  function panelsWithPortraits(panels, id) {
    if (!panels) return panels;
    const context = portraitForId(id);
    return panels.map(function (p) {
      const lines = withPortraits(p.lines, id);
      const speaks = (p.lines || []).some(function (line) {
        return line && (line.speaker === PROTAGONIST_SPEAKER || /^IMPRESIÓN:/i.test(String(line.text || '')));
      });
      return Object.assign({}, p, { lines: lines, portrait: p.portrait || (speaks ? context : undefined) });
    });
  }


  /* ---------------- datos persistentes ---------------- */
  function saveData() {
    return NK.save && NK.save.data ? NK.save.data : null;
  }

  function persist() {
    if (NK.save && typeof NK.save.persist === 'function') NK.save.persist();
  }

  function isCoop() {
    return !!(NK.state && (NK.state.multiplayerActive || NK.state.multiplayerSession));
  }

  function isCampaign() {
    return !NK.state || !NK.state.runMode || NK.state.runMode === 'campana';
  }

  function deathCount(deathKey) {
    const data = saveData();
    const record = data && data.deaths ? data.deaths[deathKey] : null;
    return record ? Math.max(0, Number(record.count) || 0) : 0;
  }

  /* Las conversaciones se indexan por entidad (boss:1, guardian:alveolo);
     el archivo de muertes usa nodo-1 y guardian-alveolo. */
  function deathKeyFor(convKey) {
    const parts = String(convKey || '').split(':');
    if (parts[0] === 'boss') return 'nodo-' + parts[1];
    if (parts[0] === 'guardian') return 'guardian-' + parts[1];
    return convKey;
  }

  function convRepeatMin() {
    const rules = NK.NARRATIVE_RULES || {};
    const value = Number(rules.convRepeatMin);
    return Number.isFinite(value) && value > 0 ? value : 2;
  }

  /* ---------------- Primeras Impresiones ---------------- */
  function impressionEntry(id) {
    const impressions = pickAbyss(NK.ABYSS_FIRST_IMPRESSIONS, NK.FIRST_IMPRESSIONS);
    return impressions[id] || null;
  }

  function impressionSeen(id) {
    const data = saveData();
    return !!(data && Array.isArray(data.firstImpressions) && data.firstImpressions.includes(id));
  }

  function markImpression(id) {
    const data = saveData();
    if (!data) return false;
    if (!Array.isArray(data.firstImpressions)) data.firstImpressions = [];
    if (data.firstImpressions.includes(id)) return false;
    data.firstImpressions.push(id);
    persist();
    return true;
  }

  function impressionList() {
    const table = pickAbyss(NK.ABYSS_FIRST_IMPRESSIONS, NK.FIRST_IMPRESSIONS);
    return Object.keys(table).map(function (id) {
      const entry = table[id];
      return { id: id, kind: entry.kind, title: entry.title, todo: entry.todo || null, lines: entry.lines, seen: impressionSeen(id) };
    });
  }

  /* ---------------- conversaciones largas ---------------- */
  function conversationVariant(convKey) {
    return deathCount(deathKeyFor(convKey)) >= convRepeatMin() ? 'repeat' : 'first';
  }

  function conversationSeen(convKey, variant) {
    const data = saveData();
    const id = 'conv:' + convKey + ':' + (variant || conversationVariant(convKey));
    return !!(data && Array.isArray(data.conversationsSeen) && data.conversationsSeen.includes(id));
  }

  function markConversation(id) {
    const data = saveData();
    if (!data) return false;
    if (!Array.isArray(data.conversationsSeen)) data.conversationsSeen = [];
    if (data.conversationsSeen.includes(id)) return false;
    data.conversationsSeen.push(id);
    persist();
    return true;
  }

  function conversationList() {
    const table = pickAbyss(NK.ABYSS_CONVERSATIONS, NK.CONVERSATIONS);
    const rows = [];
    Object.keys(table).forEach(function (convKey) {
      const entry = table[convKey];
      ['first', 'repeat'].forEach(function (variant) {
        if (!entry[variant] || !entry[variant].length) return;
        rows.push({
          id: 'conv:' + convKey + ':' + variant,
          key: convKey,
          kind: entry.kind,
          title: entry.entity || entry.title,
          entry: entry.title || '',
          variant: variant,
          seen: conversationSeen(convKey, variant),
        });
      });
    });
    return rows;
  }

  /* ---------------- cola de dialogo ---------------- */
  const queue = [];
  let current = null;

  function finishCurrent() {
    const item = current;
    current = null;
    if (item && typeof item.after === 'function') item.after();
    pump();
  }

  function pump() {
    if (current || !queue.length) return;
    current = queue.shift();
    // Escena con arte: el visor reutilizable la dibuja; si no hay visor,
    // sus lineas caen al dialogo normal para no perder texto.
    if (current.kind === 'scene' && NK.scenes && NK.ui && typeof NK.ui.openSceneViewer === 'function') {
      const opened = NK.ui.openSceneViewer({ id: current.id, comic: !!current.comic, panels: panelsWithPortraits(current.panels, current.id), onClose: finishCurrent });
      if (opened) return;
    }
    let lines = current.lines;
    if ((!lines || !lines.length) && current.kind === 'scene') {
      lines = [];
      (current.panels || []).forEach(function (panel) {
        (panel.lines || []).forEach(function (line) { lines.push(line); });
      });
    }
    if (lines && lines.length && NK.ui && typeof NK.ui.openDialogue === 'function') {
      const opened = NK.ui.openDialogue({
        id: current.id,
        kind: current.kind,
        mode: current.mode,
        lines: withPortraits(lines, current.id),
        onClose: finishCurrent,
      });
      if (opened) return;
    }
    // Respaldo sin interfaz: una linea por toast, sin bloquear.
    if (lines && lines.length && NK.ui && NK.ui.showToast) {
      lines.forEach(function (line) {
        NK.ui.showToast((line.speaker ? line.speaker + ': ' : '') + line.text, 'memory');
      });
    }
    finishCurrent();
  }

  function enqueue(item) {
    const hasLines = item && item.lines && item.lines.length;
    const hasPanels = item && item.kind === 'scene' && item.panels && item.panels.length;
    if (!hasLines && !hasPanels) return false;
    // Una escena modal (jefe o guardian) manda sobre la tira de combate.
    if (item.mode === 'modal' && current && current.mode === 'strip') {
      queue.unshift(item);
      if (NK.ui && typeof NK.ui.closeDialogue === 'function') NK.ui.closeDialogue();
      return true;
    }
    queue.push(item);
    pump();
    return true;
  }

  function enqueueSequence(items, done) {
    const list = (items || []).filter(Boolean);
    if (!list.length) { if (typeof done === 'function') done(); return false; }
    if (typeof done === 'function') list[list.length - 1].after = done;
    list.forEach(enqueue);
    return true;
  }

  function takeImpression(id, mode) {
    const entry = impressionEntry(id);
    if (!entry || !entry.lines || !entry.lines.length) return null;
    // Entradas marcadas TODO (texto pendiente de decision) no se muestran.
    if (entry.todo) return null;
    if (impressionSeen(id) || isCoop()) return null;
    markImpression(id);
    return { id: id, kind: 'impression', mode: mode || 'modal', lines: entry.lines.slice() };
  }

  function takeConversation(convKey) {
    if (!isCampaign() || isCoop()) return null;
    const conversationTable = pickAbyss(NK.ABYSS_CONVERSATIONS, NK.CONVERSATIONS);
    const entry = conversationTable[convKey] || null;
    if (!entry) return null;
    const variant = conversationVariant(convKey);
    const lines = entry[variant];
    if (!lines || !lines.length) return null;
    const id = 'conv:' + convKey + ':' + variant;
    const data = saveData();
    if (data && Array.isArray(data.conversationsSeen) && data.conversationsSeen.includes(id)) return null;
    markConversation(id);
    return { id: id, kind: 'conversation', mode: 'modal', lines: lines.slice() };
  }

  /* Escena de jefe: Primera Impression (una vez) -> llegada (cada vez; con
     arte la primera) -> conversacion (una vez por variante) -> intro del jefe. */
  function playBossScene(bossId, def) {
    const items = [];
    const reactiveState = NK.state;
    const reactive = reactiveState && reactiveState.bossMemoryLine;
    if (reactive && reactive.text && reactive.mode === (reactiveState.diff && reactiveState.diff.key === 'maximo' ? 'abismo' : 'base')) {
      items.push({ id: 'memory-boss:' + bossId + ':' + Date.now(), kind: 'memory', mode: 'modal', lines: [{ speaker: 'KRAKEN', text: reactive.text }] });
    }
    const impression = takeImpression('boss:' + bossId, 'modal');
    if (impression) items.push(impression);
    const bossArrivals = pickAbyss(NK.ABYSS_ARRIVALS && NK.ABYSS_ARRIVALS.boss, NK.ARRIVALS && NK.ARRIVALS.boss);
    const arrival = bossArrivals ? bossArrivals[bossId] : null;
    const abyssText = NK.state && NK.state.diff && NK.state.diff.key === 'maximo' && NK.ABYSS_BOSS_TEXT && NK.ABYSS_BOSS_TEXT[def && def.shape];
    if (abyssText) {
      items.push({id:'abyss-arrival:'+bossId,kind:'arrival',mode:'modal',lines:[{speaker:def.name,text:abyssText.arrival}]});
      const finishAbyss = function () { if (NK.ui && NK.ui.showBossIntro) NK.ui.showBossIntro(def, abyssText.appear); };
      return enqueueSequence(items, finishAbyss);
    }
    // LEVIATAN extra: el manto despierta al entrar al Nodo 10 (una vez).
    if (isCampaign() && bossId === 10 && NK.scenes && NK.scenes.firstTime('leviathan-extra-1')) {
      items.push({ id: 'scene:leviathan-extra:1', kind: 'scene', mode: 'modal',
        panels: [NK.scenes.panel('leviathan-extra-1', [], { label: 'NODO 10 - EL MANTO DESPIERTA' })] });
    }
    if (isCampaign() && arrival && arrival.arrival && arrival.arrival.length) {
      const sceneId = 'arrival-boss-' + bossId;
      const withArt = NK.scenes && NK.scenes.firstTime(sceneId);
      if (withArt) {
        items.push({ id: 'scene:' + sceneId, kind: 'scene', mode: 'modal',
          panels: [NK.scenes.panel(sceneId, arrival.arrival, { label: 'NODO ' + bossId + ' - CONTACTO HOSTIL' })] });
      } else {
        items.push({ id: 'arrival:boss:' + bossId, kind: 'arrival', mode: 'modal', lines: arrival.arrival });
      }
    }
    const conversation = takeConversation('boss:' + bossId);
    if (conversation) items.push(conversation);
    const finish = function () {
      if (def && NK.ui && typeof NK.ui.showBossIntro === 'function') NK.ui.showBossIntro(def, arrival && arrival.appear);
    };
    if (!items.length) { finish(); return false; }
    return enqueueSequence(items, finish);
  }

  /* Escena de guardian: Primera Impresion + reto (una vez) o reto suelto,
     luego la conversacion. El reto usa su ilustracion cuando existe. */
  function playGuardianScene(guardianKey, def) {
    const guardianArrivals = pickAbyss(NK.ABYSS_ARRIVALS && NK.ABYSS_ARRIVALS.guardian, NK.ARRIVALS && NK.ARRIVALS.guardian);
    const arrival = guardianArrivals ? guardianArrivals[guardianKey] : null;
    const name = (arrival && arrival.name) || (def && def.name) || 'GUARDIAN';
    const challenge = arrival && arrival.challenge ? [{ speaker: name, text: arrival.challenge }] : [];
    const items = [];
    const impression = takeImpression('guardian:' + guardianKey, 'modal');
    const retoId = 'guardian-' + guardianKey + '-reto';
    const retoArt = !!(NK.scenes && NK.scenes.isReady && NK.scenes.isReady(retoId));
    if (impression) {
      // Sin arte, el reto sigue viajando dentro de la Primera Impression.
      if (!retoArt) impression.lines = impression.lines.concat(challenge);
      items.push(impression);
    }
    if (retoArt && challenge.length) {
      items.push({ id: 'scene:' + retoId, kind: 'scene', mode: 'modal',
        panels: [NK.scenes.panel(retoId, challenge, { label: name })] });
    } else if (!impression && challenge.length && NK.ui && NK.ui.showToast) {
      NK.ui.showToast(name + ': ' + challenge[0].text, 'memory', 5200);
    }
    const conversation = takeConversation('guardian:' + guardianKey);
    if (conversation) items.push(conversation);
    return enqueueSequence(items);
  }

  function announceLines(lines) {
    (lines || []).forEach(function (line) {
      if (!NK.ui || !NK.ui.showToast) return;
      NK.ui.showToast((line.speaker ? line.speaker + ': ' : '') + line.text, 'memory', 5200);
    });
  }

  function playBossDefeat(bossId) {
    if (!isCampaign()) return false;
    const bossArrivals = pickAbyss(NK.ABYSS_ARRIVALS && NK.ABYSS_ARRIVALS.boss, NK.ARRIVALS && NK.ARRIVALS.boss);
    const arrival = bossArrivals ? bossArrivals[bossId] : null;
    if (!arrival) return false;
    // El registro de caida del jefe (una vez) y, en el Nodo 10, la escena de
    // KRAKEN como sistema. Si el visor no esta, se conservan los avisos.
    const boss = NK.BOSSES ? NK.BOSSES[bossId - 1] : null;
    const abyssText = NK.state && NK.state.diff && NK.state.diff.key === 'maximo' && NK.ABYSS_BOSS_TEXT && NK.ABYSS_BOSS_TEXT[boss && boss.shape];
    if (abyssText) { announceLines([{speaker: boss.name, text: abyssText.defeat}]); return true; }
    const key = boss && boss.shape ? boss.shape : null;
    const panels = [];
    if (NK.scenes && key && NK.scenes.firstTime('boss-' + key + '-caida')) {
      panels.push(NK.scenes.panel('boss-' + key + '-caida', [], { label: 'REGISTRO - ' + String(boss.name || '').toUpperCase() + ' CAE' }));
    }
    if (NK.scenes && bossId === 10 && NK.scenes.firstTime('leviathan-extra-5')) {
      panels.push(NK.scenes.panel('leviathan-extra-5', arrival.defeat || [], { label: 'KRAKEN - EL SISTEMA' }));
    }
    if (panels.length && enqueue({ id: 'scene:defeat:' + bossId, kind: 'scene', mode: 'modal', panels })) {
      return true;
    }
    announceLines(arrival.defeat);
    return true;
  }

  function playGuardianResult(guardianKey, outcome) {
    if (!isCampaign()) return false;
    const guardianArrivals = pickAbyss(NK.ABYSS_ARRIVALS && NK.ABYSS_ARRIVALS.guardian, NK.ARRIVALS && NK.ARRIVALS.guardian);
    const arrival = guardianArrivals ? guardianArrivals[guardianKey] : null;
    if (!arrival) return false;
    let lines = null;
    if (outcome === 'victory') lines = [{ speaker: arrival.name, text: arrival.victory }, { speaker: 'IMPRESIÓN', text: arrival.impression }];
    else if (outcome === 'retreat') lines = [{ speaker: arrival.name, text: arrival.retreat }];
    if (!lines) return false;
    // Victoria/retirada con su ilustracion; si no hay arte, aviso de texto.
    const sceneId = 'guardian-' + guardianKey + '-' + (outcome === 'victory' ? 'victoria' : 'retirada');
    if (NK.scenes && NK.scenes.isReady(sceneId)
      && enqueue({ id: 'scene:' + sceneId, kind: 'scene', mode: 'modal',
        panels: [NK.scenes.panel(sceneId, lines, { label: arrival.name })] })) {
      return true;
    }
    announceLines(lines);
    return true;
  }

  /* Retirada: hoy ningún evento de juego termina un encuentro de guardián sin
     derrotarlo, así que no hay condición natural que dispare esta escena. El
     helper queda documentado para cuando exista (o para QA/consola) y la
     ilustración se puede previsualizar con ?scene=guardian-<clave>-retirada. */
  function playGuardianRetreat(guardianKey) {
    return playGuardianResult(guardianKey, 'retirada');
  }

  function endingClose(endingKey) {
    return textFor('close', endingKey);
  }

  /* Escena con arte fuera de la cola de llegada (apertura, finales...).
     Reutiliza el visor de escenas sin acoplarse a Primeras Impresiones. */
  function playScene(panels, done, opts) {
    if (!panels || !panels.length) return false;
    const item = { id: 'scene:' + ((panels[0] && panels[0].image) || 'panel'), kind: 'scene', mode: 'modal', comic: !!(opts && opts.comic), panels };
    return enqueueSequence([item], done);
  }

  function playOpening() {
    if (!enabled || isCoop() || !isCampaign()) return false;
    if (!NK.scenes || typeof NK.scenes.openingPanels !== 'function') return false;
    // La apertura completa se ve una vez por archivo; sigue disponible con ?scene=opening-1.
    if (NK.scenes.seen('opening-6')) return false;
    const panels = NK.scenes.openingPanels();
    if (!panels) return false;
    return enqueue({ id: 'scene:opening', kind: 'scene', mode: 'modal', comic: true, panels });
  }

  function dialogueOpen() {
    return !!current || !!(NK.ui && typeof NK.ui.sceneOpen === 'function' && NK.ui.sceneOpen());
  }

  function resetDialogue() {
    queue.length = 0;
    current = null;
    if (NK.ui && typeof NK.ui.closeDialogue === 'function') NK.ui.closeDialogue();
    if (NK.ui && typeof NK.ui.closeSceneViewer === 'function') NK.ui.closeSceneViewer();
  }

  NK.narrative = {
    open(nodeId) { return show('open', nodeId); },
    close(nodeId) { return show('close', nodeId); },
    endingClose,
    reset() { for (const k in seen) delete seen[k]; resetDialogue(); },
    setEnabled(value) { enabled = !!value; return enabled; },
    isEnabled() { return enabled; },
    hasSeen(kind, nodeId) { return !!seen[key(kind, nodeId)]; },
    textFor,
    dialogueOpen,
    resetDialogue,
    playScene,
    playOpening,
    playBossScene,
    playGuardianScene,
    playBossDefeat,
    playGuardianResult,
    playGuardianRetreat,
  };

  NK.firstImpressions = {
    trigger: function (id, options) {
      const opts = options || {};
      const entry = impressionEntry(id);
      if (!entry) return false;
      const item = takeImpression(id, opts.mode || (entry.kind === 'enemy' ? 'strip' : 'modal'));
      return item ? enqueue(item) : false;
    },
    seen: impressionSeen,
    list: impressionList,
  };

  NK.conversations = {
    trigger: function (convKey) {
      const item = takeConversation(convKey);
      return item ? enqueue(item) : false;
    },
    variantFor: conversationVariant,
    seen: conversationSeen,
    list: conversationList,
    deathCount: deathCount,
    repeatMin: convRepeatMin,
  };
})((function () { return this.NK || (this.NK = {}); })());
