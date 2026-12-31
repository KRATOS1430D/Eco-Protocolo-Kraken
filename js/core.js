/* ============================================================
   Navegitas - Protocolo Kraken
   Nucleo: utilidades, guardado/meta-progresion, audio, estado.
   ============================================================ */
(function (NK) {
  'use strict';

  /* ---------------- utilidades ---------------- */
  NK.utils = {
    rand(a, b) { return a + NK.rng.random() * (b - a); },
    clamp(v, a, b) { return v < a ? a : v > b ? b : v; },
    /* Densidad de patrones segun el ancho activo del campo: 1 a 960 px,
       hasta 1.8 en 1728+ px. Evita que un jefe dispare 5 puntos en un
       desierto de 1920 px sin castigar pantallas pequenas. */
    arenaDensity() {
      const width = (typeof NK.visibleWidth === 'function')
        ? NK.visibleWidth()
        : ((NK.state && (NK.state.viewW || NK.state.W)) || 960);
      return NK.utils.clamp(Number(width) / 960, 1, 1.8);
    },
    lerp(a, b, t) { return a + (b - a) * t; },
    dist2(x1, y1, x2, y2) {
      const dx = x1 - x2;
      const dy = y1 - y2;
      return dx * dx + dy * dy;
    },
    pick(entries) {
      let total = 0;
      for (const entry of entries) total += entry[1];
      let roll = NK.rng.random() * total;
      for (const entry of entries) {
        roll -= entry[1];
        if (roll <= 0) return entry[0];
      }
      return entries[entries.length - 1][0];
    },
    formatScore(n) {
      return String(Math.max(0, Math.floor(n))).padStart(6, '0');
    },
    formatNumber(n) {
      return Math.max(0, Math.floor(n)).toLocaleString('es-CO');
    },
    pad2(n) {
      return String(n).padStart(2, '0');
    },
    chance(p) {
      return NK.rng.random() < p;
    },
    now() {
      return (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
    },
  };

  /* ---------------- guardado / meta ---------------- */
  const SAVE_KEY = 'navecitas.protocolo_kraken.save.v1';
  const SAVE_TRANSFER_MAX = 200000;
  const LEGACY_VOLUME = 'navecitas.volume.v1';
  const LEGACY_DIFF = 'navecitas.difficulty.v1';
  const LEGACY_RECORDS = 'navecitas.records.v2';
  const LEGACY_OLD_RECORD = 'navecitas.record.v1';
  const LEGACY_SHIP = 'navecitas.ship.v1';

  function isNodeKey(key) {
    return typeof key === 'string' && /^nodo-\d+$/.test(key)
      && Array.isArray(NK.BOSSES) && NK.BOSSES.some((boss) => 'nodo-' + boss.id === key);
  }

  const GENOME_LIMIT = 12;
  const GENOME_VECTOR_SIZE = 12;
  /* Segundos reales de muestreo antes de leer una incursion. Por debajo, la
     nave todavia esta en su posicion inicial y el unico "habito" que se veria
     es el sesgo de arranque. Se cuenta dt, no fotogramas: a 144 Hz 600
     fotogramas serian 4 s. */
  const GENOME_MIN_SECONDS = 10;
  /* Puntuacion de la zona cuando el vector viene del archivo: ahi no hay
     conteo de celdas, solo la zona dominante. */
  const GENOME_ARCHIVE_ZONE_SCORE = 0.55;
  const COVER_PRESSURE_ROUTES = ['incubator', 'magnetic-field', 'optic-tunnel'];
  const ACHIEVEMENT_CATALOG = [
    { id: 'cero_campana', name: 'UNA SOLA IMPRESIÓN', condition: 'Gana una campaña completa en PROTOCOLO CERO.', reward: 'INSIGNIA CERO' },
    { id: 'tres_rutas_presion', name: 'PRESIÓN HASTA EL FINAL', condition: 'Elige las tres rutas de presión en una campaña y gana.', reward: 'MAPA DE PRESIÓN' },
    { id: 'cerco_sin_rescate', name: 'SIN REIMPRESIÓN', condition: 'Gana una campaña en CERCO sin usar rescate.', reward: 'SKIN ROMPEOLAS: MANTO DE CONTENCIÓN' },
    { id: 'manto_intacto', name: 'MANTO INTACTO', condition: 'Gana una campaña en CERCO sin recibir impactos.', reward: 'SKIN BRÚJULA: CASCO SIN FISURAS' },
    { id: 'anatomia_completa', name: 'ANATOMÍA ABIERTA', condition: 'Rompe la pieza débil de los diez jefes en una campaña y gana.', reward: 'ATLAS DE CICATRICES' },
    { id: 'descarga_limpia', name: 'DESCARGA LIMPIA', condition: 'Completa SOLO ÓRGANOS sin romper una cadena de score activa.', reward: 'SKIN ARIETE: TRAZA DE ECO' },
    { id: 'sin_injertos', name: 'SIN INJERTOS', condition: 'Gana una campaña en CERCO sin recoger poderes temporales.', reward: 'SKIN ESTILETE: SILENCIO DE ECO' },
    { id: 'protocolo_maximo', name: 'PROTOCOLO ABISMO', condition: 'Gana una campaña en PROTOCOLO ABISMO.', reward: 'REGISTRO DE PROTOCOLOS' },
    { id: 'cero_presion_total', name: 'CERO BAJO PRESIÓN', condition: 'Gana una campaña en CERO tras elegir las tres rutas de presión.', reward: 'INSIGNIA CERO DE PRESIÓN' },
    { id: 'cero_anatomia', name: 'CERO: ANATOMÍA ABIERTA', condition: 'Rompe la pieza débil de los diez jefes en CERO y gana.', reward: 'PÁGINAS CERO DEL ATLAS' },
    { id: 'descarga_sin_dano', name: 'DESCARGA SIN RASGUÑOS', condition: 'Completa SOLO ÓRGANOS sin recibir impactos.', reward: 'INSIGNIA DE CADENA INTACTA' },
    { id: 'descarga_purgada', name: 'PURGA PERFECTA', condition: 'Completa SOLO ÓRGANOS en PURGADA sin romper una cadena de score activa.', reward: 'ENTRADA DE PURGA' },
    { id: 'maximo_sin_dano', name: 'ABISMO: INTACTO', condition: 'Gana PROTOCOLO ABISMO sin recibir impactos.', reward: 'MARCO TERMINAL' },
    { id: 'maximo_presion_total', name: 'ABISMO BAJO PRESIÓN', condition: 'Gana en PROTOCOLO ABISMO tras elegir las tres rutas de presión.', reward: 'SKIN FARO: NERVIO DE CIERRE' },
    { id: 'maximo_anatomia', name: 'ABISMO: ANATOMÍA ABIERTA', condition: 'Rompe la pieza débil de los diez jefes en una campaña de PROTOCOLO ABISMO y gana.', reward: 'PÁGINA ANATOMÍA TERMINAL' },
    { id: 'leviatan_sin_margen', name: 'LEVIATÁN SIN MARGEN', condition: 'Derrota al LEVIATÁN en PROTOCOLO ABISMO sin recibir impactos durante ese combate.', reward: 'COLAPSO DE KRAKEN EN ABISMO' },
  ];
  const ACHIEVEMENT_IDS = ACHIEVEMENT_CATALOG.map((entry) => entry.id);
  const MAXIMUM_UNLOCK_ACHIEVEMENTS = [
    'tres_rutas_presion', 'cerco_sin_rescate', 'manto_intacto', 'anatomia_completa',
    'descarga_limpia', 'sin_injertos', 'descarga_sin_dano', 'descarga_purgada',
  ];
  NK.ACHIEVEMENTS = ACHIEVEMENT_CATALOG.map((entry) => Object.assign({}, entry));
  NK.ACHIEVEMENT_IDS = ACHIEVEMENT_IDS.slice();
  NK.MAX_PROTOCOL_UNLOCK_ACHIEVEMENTS = MAXIMUM_UNLOCK_ACHIEVEMENTS.slice();
  const GENOME_POWER_KEYS = [
    'rapid', 'triple', 'prism', 'pierce', 'aim', 'drone', 'laser', 'chain',
    'magnet', 'mirror', 'overdrive', 'homing', 'slow', 'echo', 'mycelium',
    'knot', 'mucus', 'decoy', 'branchia', 'thread', 'nacre', 'sentry', 'brood',
    'oracleStep', 'synapse',
  ];

  function genomeByte(value) {
    return Math.max(0, Math.min(255, Math.round(Number(value) || 0)));
  }

  function genomeHash(value) {
    const text = String(value || '');
    let hash = 2166136261;
    for (let i = 0; i < text.length; i++) {
      hash ^= text.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    return (hash >>> 0) % 255 + 1;
  }

  function sanitizeGenomeArchive(value) {
    const empty = { runs: [], active: null, summary: { total: 0, victories: 0, zones: Array(9).fill(0), causes: {} } };
    if (!value || typeof value !== 'object') return empty;
    const runs = Array.isArray(value.runs) ? value.runs.slice(-GENOME_LIMIT).filter((run) =>
      run && Array.isArray(run.vector) && run.vector.length === GENOME_VECTOR_SIZE
      && run.vector.every((entry) => Number.isFinite(entry) && entry >= 0 && entry <= 255)
    ).map((run) => ({
      vector: run.vector.map(genomeByte),
      victory: !!run.victory,
      cause: typeof run.cause === 'string' ? run.cause.slice(0, 40) : 'desconocida',
    })) : [];
    const old = value.summary && typeof value.summary === 'object' ? value.summary : {};
    const activeVector = value.active && Array.isArray(value.active.vector) ? value.active.vector : null;
    return {
      runs,
      active: activeVector && activeVector.length === GENOME_VECTOR_SIZE
        && activeVector.every((entry) => Number.isFinite(entry) && entry >= 0 && entry <= 255)
        ? { vector: activeVector.map(genomeByte), imported: !!value.active.imported } : null,
      summary: {
        total: Math.max(runs.length, Math.floor(Number(old.total) || 0)),
        victories: Math.max(0, Math.floor(Number(old.victories) || 0)),
        zones: Array.from({ length: 9 }, (_, i) => Math.max(0, Math.floor(Number(old.zones && old.zones[i]) || 0))),
        causes: old.causes && typeof old.causes === 'object' ? Object.fromEntries(
          Object.entries(old.causes).filter(([key, count]) => typeof key === 'string' && Number.isFinite(count))
            .slice(0, 32).map(([key, count]) => [key.slice(0, 40), Math.max(0, Math.floor(count))])
        ) : {},
      },
    };
  }

  function defaultSave() {
    const records = {};
    for (const key of NK.DIFF_ORDER) {
      records[key] = { bestScore: 0, bestNode: 0, bestCycle: 1 };
    }
    return {
      version: 14,
      scrap: 0,
      ships: ['vega'],
      blueprints: [],
      modules: [],
      bosses: [],
      relics: [],
      codex: [],
      minibosses: [],
      echoes: [],
      milestones: [],
      leviathanMemories: [],
      endings: [],
      coverRoutes: [],
      achievements: [],
      maxProtocolUnlocked: false,
      echoTrace: null,
      genomeArchive: { runs: [], active: null, summary: { total: 0, victories: 0, zones: Array(9).fill(0), causes: {} } },
      deaths: {},
      witnesses: {},
      witnessLog: [],
      countermeasures: { bait: false, blindNode: null },
      loreLogs: [],
      firstImpressions: [],
      conversationsSeen: [],
      scenesSeen: {},
      upgrades: { cadence: 0, navigation: 0, salvage: 0 },
      kits: { volley: 0, prism: 0 },
      paints: ['standard'],
      weekly: {},
      bestBossProgressPct: {},
      anomalies: [],
      records,
      settings: {
        volume: 0.7,
        muted: false,
        ship: 'vega',
        difficulty: 'contencion',
        runMode: 'campana',
        // MODO ESPEJO y NODO 0 viven en settings: no cambian la version v14.
        mirrorMode: false,
        seedPrologue: false,
        sealMode: 'off',
        chainTier: 'contenida',
        tutorialSeen: false,
        kit: 'none',
        paint: 'standard',
        shipSkins: { titan: '', vega: '', quasar: '', specter: '', aurora: '', nova: '' },
        musicVolume: 1,
        sfxVolume: 1,
        reduceMotion: false,
        highContrast: false,
        colorblind: false,
        enemyBulletOpacity: 1,
        flashIntensity: 'normal',
        decoration: 'completo', // 'completo' | 'reducido' | 'apagado'
        focusToggle: false,
        pilotImprint: 'base',
        autoFire: false,
        autoFireChosen: false, // Marca si el jugador ya eligio Auto-disparo.
        // 0 = automatico segun el Nodo; 1..10 = fondo fijado en el menu.
        fixedVista: 0,
        uiMode: 'auto',
        gameWidthMode: 'full', // 'full' = mapa completo, 'centered' = ancho maximo centrado (T4)
         layoutPreset: 'auto', // 'auto' = segun ventana, 'phone'/'pc'/'wide' = resolucion fija
      },
      stats: {
        runs: 0,
        victories: 0,
        bossesKilled: 0,
        scrapEarned: 0,
        scoreArchive: 0,
      },
    };
  }

  /* Compara claves de fecha por dia calendario aceptando formatos viejos:
     'Y-M-D' (local, actual) y 'YYYY-MM-DD' (UTC con ceros, historico).
     Evita resetear la racha al unificar el formato de fecha. */
  function dayNumber(value) {
    const parts = String(value || '').split('-').map((part) => Number(part));
    if (parts.length !== 3) return null;
    const [y, m, d] = parts;
    if (!Number.isInteger(y) || !Number.isInteger(m) || !Number.isInteger(d) || y < 1 || m < 1 || m > 12 || d < 1 || d > 31) return null;
    const dt = new Date(Date.UTC(y, m - 1, d));
    if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) return null;
    return Math.floor(dt.getTime() / 86400000);
  }

  function sameDayKey(a, b) {
    const an = dayNumber(a);
    const bn = dayNumber(b);
    return an !== null && bn !== null && an === bn;
  }

  NK.dateKey = function (date) {
    const d = date instanceof Date ? date : new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + day;
  };

  // Anomalias de Registro (Tanda 5): datos propios fuera de js/narrative-data.js.
  // Cero DPS permanente y sin bloquear ninguno de los 4 finales.
  NK.ANOMALY_CATALOG = [
    { id: 'anom_lente_duplicada', name: 'Lente Duplicada', trail: 'amber', text: 'Registro paralelo de la primera lectura: dos trayectorias coinciden al milisegundo.' },
    { id: 'anom_celda_vacia', name: 'Celda Reservada', trail: 'amber', text: 'Una celda hexagonal de COLMENA muestra marcas de salida desde el interior.' },
    { id: 'anom_cicatriz_termica', name: 'Cicatriz Antigua', trail: 'amber', text: 'El conducto de TALADRO ya tenía una soldadura previa de la misma nave.' },
    { id: 'anom_costura_abierta', name: 'Costura Inversa', trail: 'amber', text: 'ESPIRAL midió esta curva antes de que llegaras; la firma no coincide del todo.' },
    { id: 'anom_eco_anterior', name: 'Eco Anterior', trail: 'amber', text: 'Fragmento de audio en ámbar: alguien ya pidió silenciar la quinta cámara.' },
    { id: 'anom_registro_cero', name: 'Registro Cero', trail: 'amber', text: 'Entrada sin fecha en el archivo de KRAKEN: la impresión original nunca se cerró.' },
  ];

  NK.anomalies = {
    CHANCE: 0.14,
    checkMastery(st) {
      if (!st) return false;
      return (Number(st.graze) || 0) >= 25 || !st.encounterHit || !st.encounterShieldUsed;
    },
    unlockedList() {
      const arr = NK.save && NK.save.data && Array.isArray(NK.save.data.anomalies) ? NK.save.data.anomalies : [];
      return arr;
    },
    rollReward(st, forcedRoll) {
      const mastery = this.checkMastery(st);
      if (!mastery) return { triggered: false, unlocked: false, entry: null, dpsBonus: 0 };
      const r = Number.isFinite(Number(forcedRoll)) ? Number(forcedRoll)
        : (NK.rng && typeof NK.rng.random === 'function' ? NK.rng.random() : Math.random());
      if (r >= this.CHANCE) return { triggered: false, unlocked: false, entry: null, dpsBonus: 0 };
      const unlocked = this.unlockedList();
      const next = NK.ANOMALY_CATALOG.find((a) => !unlocked.includes(a.id)) || NK.ANOMALY_CATALOG[0];
      let isNew = false;
      const dev = !!(st && st.devDanmaku && st.devDanmaku.active);
      if (!dev && NK.save && NK.save.data) {
        if (!Array.isArray(NK.save.data.anomalies)) NK.save.data.anomalies = [];
        if (!NK.save.data.anomalies.includes(next.id)) {
          NK.save.data.anomalies.push(next.id);
          isNew = true;
          if (typeof NK.save.persist === 'function') NK.save.persist();
        }
      }
      if (NK.ui && NK.ui.showToast) {
        NK.ui.showToast('CÁPSULA ANÓMALA · ' + next.name.toUpperCase(), 'loot');
      }
      return { triggered: true, unlocked: isNew, entry: next, dpsBonus: 0 };
    },
  };

  NK.save = {
    key: SAVE_KEY,
    data: defaultSave(),

    load() {
      let loaded = null;
      let rawSave = null;
      try {
        rawSave = localStorage.getItem(SAVE_KEY);
        if (rawSave) loaded = JSON.parse(rawSave);
      } catch (e) { loaded = null; }
      if (!loaded && rawSave) {
        // Recuperacion automatica si SAVE_KEY se corrompio: intenta backup y perfil espejo.
        const fallbackKeys = [
          'navecitas.protocolo_kraken.save.backup.v1',
          'navecitas.protocolo_kraken.profile.v1',
          'navecitas.protocolo_kraken.profile.backup.v1',
        ];
        for (const fbKey of fallbackKeys) {
          try {
            const fbRaw = localStorage.getItem(fbKey);
            if (!fbRaw) continue;
            const parsed = JSON.parse(fbRaw);
            if (parsed && typeof parsed === 'object') {
              loaded = parsed.data && typeof parsed.data === 'object' ? parsed.data : parsed;
              break;
            }
          } catch (e) { /* probar siguiente respaldo */ }
        }
      }

      const base = defaultSave();
      if (loaded && typeof loaded === 'object') {
        this.data = {
          ...base,
          ...loaded,
          ships: Array.isArray(loaded.ships) ? [...new Set(loaded.ships)] : base.ships,
          blueprints: Array.isArray(loaded.blueprints) ? [...new Set(loaded.blueprints)] : [],
          modules: Array.isArray(loaded.modules) ? [...new Set(loaded.modules)] : [],
          bosses: Array.isArray(loaded.bosses) ? [...new Set(loaded.bosses)] : [],
          relics: Array.isArray(loaded.relics) ? [...new Set(loaded.relics)].filter((key) => NK.RELICS && NK.RELICS[key]) : [],
          codex: Array.isArray(loaded.codex) ? [...new Set(loaded.codex)] : [],
          minibosses: Array.isArray(loaded.minibosses) ? [...new Set(loaded.minibosses)] : [],
          echoes: Array.isArray(loaded.echoes) ? [...new Set(loaded.echoes)] : [],
          milestones: Array.isArray(loaded.milestones) ? [...new Set(loaded.milestones)] : [],
          leviathanMemories: Array.isArray(loaded.leviathanMemories) ? [...new Set(loaded.leviathanMemories)] : [],
          endings: Array.isArray(loaded.endings) ? [...new Set(loaded.endings)] : [],
          coverRoutes: Array.isArray(loaded.coverRoutes) ? [...new Set(loaded.coverRoutes)].filter((key) => COVER_PRESSURE_ROUTES.includes(key)) : [],
          achievements: Array.isArray(loaded.achievements) ? [...new Set(loaded.achievements)].filter((key) => ACHIEVEMENT_IDS.includes(key)) : [],
          maxProtocolUnlocked: !!loaded.maxProtocolUnlocked,
          echoTrace: loaded.echoTrace && Array.isArray(loaded.echoTrace.frames) ? loaded.echoTrace : null,
          genomeArchive: sanitizeGenomeArchive(loaded.genomeArchive),
          deaths: loaded.deaths && typeof loaded.deaths === 'object' ? { ...loaded.deaths } : {},
          witnesses: loaded.witnesses && typeof loaded.witnesses === 'object' ? { ...loaded.witnesses } : {},
          witnessLog: Array.isArray(loaded.witnessLog) ? loaded.witnessLog.slice(-12) : [],
          loreLogs: Array.isArray(loaded.loreLogs) ? [...new Set(loaded.loreLogs)] : [],
          firstImpressions: Array.isArray(loaded.firstImpressions) ? [...new Set(loaded.firstImpressions)] : [],
          conversationsSeen: Array.isArray(loaded.conversationsSeen) ? [...new Set(loaded.conversationsSeen)] : [],
          scenesSeen: loaded.scenesSeen && typeof loaded.scenesSeen === 'object' && !Array.isArray(loaded.scenesSeen) ? { ...loaded.scenesSeen } : {},
          upgrades: { ...base.upgrades, ...(loaded.upgrades || {}) },
          kits: { ...base.kits, ...(loaded.kits || {}) },
          paints: Array.isArray(loaded.paints) ? [...new Set(['standard', ...loaded.paints])] : ['standard'],
          weekly: loaded.weekly && typeof loaded.weekly === 'object' && !Array.isArray(loaded.weekly) ? { ...loaded.weekly } : {},
          bestBossProgressPct: loaded.bestBossProgressPct && typeof loaded.bestBossProgressPct === 'object' && !Array.isArray(loaded.bestBossProgressPct)
            ? JSON.parse(JSON.stringify(loaded.bestBossProgressPct)) : {},
          anomalies: Array.isArray(loaded.anomalies) ? [...new Set(loaded.anomalies.filter((k) => typeof k === 'string'))] : [],
          records: { ...base.records },
          settings: {
            ...base.settings,
            ...(loaded.settings || {}),
            shipSkins: { ...base.settings.shipSkins, ...((loaded.settings && loaded.settings.shipSkins) || {}) },
          },
          stats: { ...base.stats, ...(loaded.stats || {}) },
        };
        for (const key of new Set(NK.DIFF_ORDER.concat('maximo'))) {
          const rec = loaded.records && loaded.records[key];
          if (rec && typeof rec === 'object') {
            this.data.records[key] = {
              bestScore: Math.max(0, Number(rec.bestScore) || 0),
              bestNode: Math.max(0, Number(rec.bestNode) || 0),
              bestCycle: Math.max(1, Number(rec.bestCycle) || 1),
            };
          }
        }
        // Fusion de dificultades: FACIL y NORMAL pasan a CONTENCION, DIFICIL a CERCO.
        // El record migrado conserva la mejor marca de los modos fusionados.
        const oldRecords = (loaded.records && typeof loaded.records === 'object') ? loaded.records : {};
        const mergeRecord = (target, sources) => {
          for (const source of sources) {
            const rec = oldRecords[source];
            if (!rec || typeof rec !== 'object') continue;
            const current = this.data.records[target];
            if (Math.max(0, Number(rec.bestScore) || 0) > current.bestScore) {
              current.bestScore = Math.max(0, Number(rec.bestScore) || 0);
              current.bestNode = Math.max(0, Number(rec.bestNode) || 0);
              current.bestCycle = Math.max(1, Number(rec.bestCycle) || 1);
            }
          }
        };
        if (oldRecords.facil || oldRecords.normal) {
          mergeRecord('contencion', ['facil', 'normal']);
        }
        if (oldRecords.dificil) mergeRecord('cerco', ['dificil']);
        if (oldRecords.cero) mergeRecord('cero', ['cero']);
        const oldDifficulty = loaded.settings && loaded.settings.difficulty;
        if (oldDifficulty && NK.DIFF_MIGRATION[oldDifficulty]) {
          this.data.settings.difficulty = NK.DIFF_MIGRATION[oldDifficulty];
        }
      } else {
        this.migrateLegacy();
      }

      this.data.stats.scoreArchive = Object.values(this.data.records).reduce((total, record) => total + Math.max(0, Math.floor(record.bestScore || 0)), 0);
      for (const key of Object.keys(NK.SCRAP_PAINTS)) {
        const paint = NK.SCRAP_PAINTS[key];
        if (paint.scoreGate && this.data.stats.scoreArchive >= paint.scoreGate && (!paint.requiresBoss || this.data.bosses.includes(paint.requiresBoss)) && !this.data.paints.includes(key)) this.data.paints.push(key);
      }
      if (!this.data.ships.includes('vega')) this.data.ships.push('vega');
      this.data.minibosses = this.data.minibosses.filter((key) => NK.MINIBOSSES.some((entry) => entry.key === key));
      this.data.echoes = this.data.echoes.filter((key) => NK.ECHO_RECORDS.some((entry) => entry.key === key));
      this.data.milestones = this.data.milestones.filter((key) => NK.MILESTONES.some((entry) => entry.key === key));
      this.data.leviathanMemories = this.data.leviathanMemories.filter((key) => NK.LEVIATHAN_MEMORIES.some((entry) => entry.key === key));
      this.data.endings = this.data.endings.filter((key) => NK.ENDINGS[key] || key === 'cero');
      if (this.data.echoTrace) {
        this.data.echoTrace.frames = this.data.echoTrace.frames.filter((frame) => Array.isArray(frame) && frame.length >= 4 && frame.every(Number.isFinite)).slice(-240);
        if (this.data.echoTrace.frames.length < 4) this.data.echoTrace = null;
      }
      const __cm = this.data.countermeasures && typeof this.data.countermeasures === 'object' ? this.data.countermeasures : {};
      this.data.countermeasures = { bait: !!__cm.bait, blindNode: isNodeKey(__cm.blindNode) ? __cm.blindNode : null };
        this.data.version = 14;
      for (const key of Object.keys(base.upgrades)) this.data.upgrades[key] = NK.utils.clamp(Math.floor(Number(this.data.upgrades[key]) || 0), 0, NK.SCRAP_UPGRADES[key].costs.length);
      for (const key of Object.keys(base.kits)) this.data.kits[key] = Math.max(0, Math.floor(Number(this.data.kits[key]) || 0));
      this.data.loreLogs = this.data.loreLogs.filter((key) => NK.ECO_LOGS.some((log) => log.key === key));
      if (NK.FIRST_IMPRESSIONS) this.data.firstImpressions = this.data.firstImpressions.filter((id) => !!NK.FIRST_IMPRESSIONS[id]);
      if (NK.CONVERSATIONS) this.data.conversationsSeen = this.data.conversationsSeen.filter((id) => {
        const parts = String(id).split(':');
        if (parts[0] !== 'conv') return false;
        const variant = parts.pop();
        return (variant === 'first' || variant === 'repeat') && !!NK.CONVERSATIONS[parts.slice(1).join(':')];
      });
      this.data.paints = this.data.paints.filter((key) => NK.SCRAP_PAINTS[key]);
      if (!this.data.paints.includes('standard')) this.data.paints.push('standard');
      const selectedSkins = this.data.settings.shipSkins && typeof this.data.settings.shipSkins === 'object'
        ? this.data.settings.shipSkins : {};
      this.data.settings.shipSkins = {};
      for (const skin of NK.SHIP_SKIN_REWARDS) {
        const earned = this.hasShipSkin(skin.id);
        this.data.settings.shipSkins[skin.ship] = earned && selectedSkins[skin.ship] === skin.id ? skin.id : '';
      }
      if (!NK.PILOT_IMPRINTS[this.data.settings.pilotImprint]) this.data.settings.pilotImprint = 'base';
      if (!NK.SHIPS[this.data.settings.ship]) this.data.settings.ship = 'vega';
      if (!this.data.ships.includes(this.data.settings.ship)) this.data.settings.ship = 'vega';
      if (!NK.DIFFICULTIES[this.data.settings.difficulty]) this.data.settings.difficulty = 'contencion';
      if (!NK.SCRAP_PAINTS[this.data.settings.paint] || !this.data.paints.includes(this.data.settings.paint)) this.data.settings.paint = 'standard';
      if (this.data.settings.kit !== 'none' && !NK.SCRAP_KITS[this.data.settings.kit]) this.data.settings.kit = 'none';
      this.data.settings.volume = NK.utils.clamp(Number(this.data.settings.volume) || 0, 0, 1);
      if (typeof this.data.settings.muted !== 'boolean') this.data.settings.muted = false;
      if (typeof this.data.settings.musicVolume !== 'number') this.data.settings.musicVolume = 1;
      if (typeof this.data.settings.sfxVolume !== 'number') this.data.settings.sfxVolume = 1;
      if (typeof this.data.settings.fixedVista !== 'number') this.data.settings.fixedVista = 0;
      this.data.settings.fixedVista = NK.utils.clamp(Math.round(this.data.settings.fixedVista) || 0, 0, 10);
      this.data.settings.musicVolume = NK.utils.clamp(Number(this.data.settings.musicVolume) || 0, 0, 1);
      this.data.settings.sfxVolume = NK.utils.clamp(Number(this.data.settings.sfxVolume) || 0, 0, 1);
      if (typeof this.data.settings.reduceMotion !== 'boolean') this.data.settings.reduceMotion = false;
      if (typeof this.data.settings.highContrast !== 'boolean') this.data.settings.highContrast = false;
      if (typeof this.data.settings.colorblind !== 'boolean') this.data.settings.colorblind = false;
      if (!Number.isFinite(this.data.settings.enemyBulletOpacity)) this.data.settings.enemyBulletOpacity = 1;
      this.data.settings.enemyBulletOpacity = NK.utils.clamp(this.data.settings.enemyBulletOpacity, .35, 1);
      if (this.data.settings.flashIntensity !== 'reduced') this.data.settings.flashIntensity = 'normal';
      if (['completo', 'reducido', 'apagado'].indexOf(this.data.settings.decoration) < 0) this.data.settings.decoration = 'completo';
      if (typeof this.data.settings.focusToggle !== 'boolean') this.data.settings.focusToggle = false;
      if (typeof this.data.settings.autoFire !== 'boolean') this.data.settings.autoFire = false;
      if (typeof this.data.settings.autoFireChosen !== 'boolean') this.data.settings.autoFireChosen = false;
      if (typeof this.data.settings.mirrorMode !== 'boolean') this.data.settings.mirrorMode = false;
      if (typeof this.data.settings.seedPrologue !== 'boolean') this.data.settings.seedPrologue = false;
      // Sin desenlace no hay modo espejo, aunque venga de una copia externa.
      if (this.data.settings.mirrorMode && !this.data.endings.length) this.data.settings.mirrorMode = false;
      if (NK.layout.MODES.indexOf(this.data.settings.uiMode) < 0) this.data.settings.uiMode = 'auto';
      this.evaluateMaxProtocolUnlock();
      // Un save antiguo puede traer ABISMO seleccionado sin el acceso ganado.
      // Se corrige una sola vez al cargar para que el Hangar y la partida coincidan.
      if (this.data.settings.difficulty === 'maximo' && !this.data.maxProtocolUnlocked) this.data.settings.difficulty = 'cerco';
      this.persist();
      return this.data;
    },

    migrateLegacy() {
      try {
        const oldVolume = parseFloat(localStorage.getItem(LEGACY_VOLUME));
        if (Number.isFinite(oldVolume)) this.data.settings.volume = NK.utils.clamp(oldVolume, 0, 1);
        const oldDiff = localStorage.getItem(LEGACY_DIFF);
        if (oldDiff && NK.DIFFICULTIES[oldDiff]) this.data.settings.difficulty = oldDiff;
        else if (oldDiff && NK.DIFF_MIGRATION[oldDiff]) this.data.settings.difficulty = NK.DIFF_MIGRATION[oldDiff];
        const oldShip = localStorage.getItem(LEGACY_SHIP);
        if (oldShip && NK.SHIPS[oldShip]) {
          this.data.settings.ship = oldShip;
          if (!this.data.ships.includes(oldShip)) this.data.ships.push(oldShip);
        }
        const rawOldRecords = localStorage.getItem(LEGACY_RECORDS);
        if (rawOldRecords) {
          const old = JSON.parse(rawOldRecords);
          for (const key of ['facil', 'normal', 'dificil']) {
            const entry = old[key];
            const score = entry && typeof entry === 'object' ? entry.bestScore : entry;
            const target = NK.DIFF_MIGRATION[key] || key;
            if (!this.data.records[target]) continue;
            this.data.records[target].bestScore = Math.max(this.data.records[target].bestScore, Math.max(0, Number(score) || 0));
          }
        }
        const oldSingleRecord = Number(localStorage.getItem(LEGACY_OLD_RECORD)) || 0;
        if (oldSingleRecord > this.data.records.contencion.bestScore) {
          this.data.records.contencion.bestScore = oldSingleRecord;
        }
      } catch (e) { /* sin almacenamiento o datos corruptos */ }
    },

    persist() {
      try {
        const serialized = JSON.stringify(this.data);
        const prev = localStorage.getItem(SAVE_KEY);
        if (prev && prev !== serialized && prev.charCodeAt(0) === 123) {
          localStorage.setItem('navecitas.protocolo_kraken.save.backup.v1', prev);
        }
        localStorage.setItem(SAVE_KEY, serialized);
      } catch (e) { /* ignorar */ }
    },

    /* ---------------- Paso 5: exportar/importar el guardado completo ----------------
       El texto exportado lleva TODO el progreso (logros, records, Taller, genoma,
       registro de muertes, ajustes). Al importar se escribe en la clave real y se
       reutiliza load(), que ya aplica migraciones y limites de seguridad. */
    exportSave() {
      const data = JSON.parse(JSON.stringify(this.data));
      delete data.version;
      return JSON.stringify({
        magic: 'ECO-SAVE',
        version: 14,
        savedAt: new Date().toISOString(),
        data,
      });
    },

    importSave(raw) {
      const fail = (message) => {
        if (NK.ui && NK.ui.showToast) NK.ui.showToast(message, 'error');
        return false;
      };
      const text = typeof raw === 'string' ? raw.trim() : '';
      if (!text) return fail('Pega una copia de guardado');
      if (text.length > SAVE_TRANSFER_MAX) return fail('La copia es demasiado grande');

      let payload = null;
      try { payload = JSON.parse(text); } catch (e) { return fail('La copia no es un guardado valido'); }
      if (!payload || payload.magic !== 'ECO-SAVE' || !payload.data || typeof payload.data !== 'object' || Array.isArray(payload.data)) {
        return fail('La copia no es un guardado de ECO');
      }
      const version = Number(payload.version);
      if (!Number.isInteger(version) || version < 1 || version > 14) return fail('Version de guardado no compatible');

      const data = payload.data;
      // Rechazo estructural: tipos claramente corruptos no tocan el guardado real.
      const objects = ['settings', 'stats', 'records', 'upgrades', 'kits', 'genomeArchive', 'countermeasures', 'deaths', 'witnesses', 'scenesSeen'];
      for (const field of objects) {
        if (data[field] !== undefined && (typeof data[field] !== 'object' || data[field] === null || Array.isArray(data[field]))) {
          return fail('Guardado incompleto: ' + field);
        }
      }
      const arrays = ['ships', 'blueprints', 'modules', 'bosses', 'codex', 'minibosses', 'echoes', 'milestones',
        'leviathanMemories', 'endings', 'coverRoutes', 'achievements', 'witnessLog', 'loreLogs', 'paints',
        'firstImpressions', 'conversationsSeen'];
      for (const field of arrays) {
        if (data[field] !== undefined && !Array.isArray(data[field])) return fail('Guardado incompleto: ' + field);
      }
      if (data.scrap !== undefined && (!Number.isFinite(Number(data.scrap)) || Number(data.scrap) < 0)) {
        return fail('Guardado incompleto: chatarra');
      }

      // Escribir, cargar (migra v1/v13 y valida rangos) y persistir. Si algo falla,
      // se restaura la copia anterior intacta.
      let backup = null;
      try { backup = localStorage.getItem(SAVE_KEY); } catch (e) { backup = null; }
      try {
        localStorage.setItem(SAVE_KEY, JSON.stringify(data));
        this.load();
        if (!this.data || !this.data.settings || !this.data.records) throw new Error('load incompleto');
        this.persist();
      } catch (e) {
        try {
          if (backup === null) localStorage.removeItem(SAVE_KEY);
          else localStorage.setItem(SAVE_KEY, backup);
          this.load();
        } catch (restoreError) { /* el guardado anterior se conserva si el navegador lo permite */ }
        return fail('No se pudo importar; se conservo el guardado anterior');
      }
      if (NK.ui && NK.ui.showToast) NK.ui.showToast('Guardado importado y migrado', 'success');
      return true;
    },

    recordCoverRoute(key) {
      if (!COVER_PRESSURE_ROUTES.includes(key)) return false;
      if (!Array.isArray(this.data.coverRoutes)) this.data.coverRoutes = [];
      if (this.data.coverRoutes.includes(key)) return false;
      this.data.coverRoutes.push(key);
      this.persist();
      return true;
    },

    recordRun() {
      // La incursión semanal tiene su propia marca local y no toca el diario normal.
      if (NK.state && NK.state.weekly) return;
      const difficulty = (NK.save && NK.save.data && NK.save.data.settings && NK.save.data.settings.difficulty) || 'contencion';
      const runMode = (NK.save && NK.save.data && NK.save.data.settings && NK.save.data.settings.runMode) || 'campana';
      const key = String(difficulty).toLowerCase();
      if (!this.data.records[key]) {
        this.data.records[key] = { bestScore: 0, bestNode: 0, bestCycle: 1, lastDate: '', streak: 0, dailyHistory: [] };
      }
      const rec = this.data.records[key];
      const score = (typeof state !== 'undefined' && state.score) ? Math.max(0, Math.floor(Number(state.score) || 0)) : 0;
      const nodeIndex = (typeof state !== 'undefined' && state.nodeIndex) ? Math.max(1, Math.floor(Number(state.nodeIndex) || 0)) : 1;
      const graze = (typeof state !== 'undefined' && state.graze) ? Math.max(0, Math.floor(Number(state.graze) || 0)) : 0;
      const sealBroken = !!(typeof state !== 'undefined' && state.sealBroken);
      const seed = (NK.rng && typeof NK.rng.getSeed === 'function') ? NK.rng.getSeed() : '';
      const today = this.dailyKey();
      if (score > rec.bestScore) rec.bestScore = score;
      if (nodeIndex > rec.bestNode) rec.bestNode = nodeIndex;
      const todayNum = dayNumber(today);
      const lastNum = dayNumber(rec.lastDate);
      if (sameDayKey(today, rec.lastDate)) { rec.streak = Math.max(1, Number(rec.streak) || 0); }
      else if (todayNum !== null && lastNum !== null && (todayNum - lastNum) === 1) { rec.streak = (Number(rec.streak) || 0) + 1; }
      else { rec.streak = 1; }
      rec.lastDate = today;
      if (!Array.isArray(rec.dailyHistory)) rec.dailyHistory = [];
      rec.dailyHistory.push({ date: today, mode: String(runMode), difficulty: String(difficulty), node: nodeIndex, score, graze, sealBroken: sealBroken, seed: String(seed) });
      if (rec.dailyHistory.length > 30) rec.dailyHistory = rec.dailyHistory.slice(-30);
      this.persist();
    },

    awardAchievement(id) {
      if (!ACHIEVEMENT_IDS.includes(id)) return false;
      if (!Array.isArray(this.data.achievements)) this.data.achievements = [];
      if (this.data.achievements.includes(id)) return false;
      this.data.achievements.push(id);
      this.persist();
      if (NK.ui && NK.ui.refreshAchievementCover) NK.ui.refreshAchievementCover();
      this.evaluateMaxProtocolUnlock();
      return true;
    },

    hasAchievement(id) {
      return ACHIEVEMENT_IDS.includes(id) && Array.isArray(this.data.achievements) && this.data.achievements.includes(id);
    },

    hasShipSkin(id) {
      const skin = NK.SHIP_SKIN_REWARDS.find((entry) => entry.id === id);
      if (!skin) return false;
      // Trofeo maestro: requiere las cinco libreas MK-II declaradas en
      // `requires` (titan, vega, quasar, specter, aurora).
      if (skin.master) {
        const required = Array.isArray(skin.requires) && skin.requires.length
          ? skin.requires
          : NK.SHIP_SKIN_REWARDS.filter((entry) => !entry.master).map((entry) => entry.id);
        return required.every((id) => this.hasShipSkin(id));
      }
      // Un desenlace desbloquea la librea aunque falte el logro: son cinco
      // skins ya existentes, no se anade ninguna nueva.
      const byEnding = !!skin.ending && Array.isArray(this.data.endings) && this.data.endings.includes(skin.ending);
      return this.hasAchievement(skin.achievement) || byEnding;
    },

    equippedShipSkin(shipKey) {
      const key = shipKey || this.data.settings.ship;
      const id = this.data.settings.shipSkins && this.data.settings.shipSkins[key];
      const skin = NK.SHIP_SKIN_REWARDS.find((entry) => entry.id === id && entry.ship === key);
      return skin && this.hasShipSkin(skin.id) ? skin : null;
    },

    equipShipSkin(id) {
      const shipKey = this.data.settings.ship;
      if (!this.data.settings.shipSkins || typeof this.data.settings.shipSkins !== 'object') this.data.settings.shipSkins = {};
      if (id === 'standard') {
        this.data.settings.shipSkins[shipKey] = '';
        this.persist();
        return true;
      }
      const skin = NK.SHIP_SKIN_REWARDS.find((entry) => entry.id === id);
      if (!skin || skin.ship !== shipKey || !this.hasShipSkin(id)) return false;
      this.data.settings.shipSkins[shipKey] = id;
      this.persist();
      return true;
    },

    evaluateMaxProtocolUnlock() {
      if (this.data.maxProtocolUnlocked) return false;
      const endings = Array.isArray(this.data.endings) ? this.data.endings : [];
      if (!(endings.length > 0)) return false;
      this.data.maxProtocolUnlocked = true;
      this.persist();
      return true;
    },

    record(diffKey) {
      if (!this.data.records[diffKey]) {
        this.data.records[diffKey] = { bestScore: 0, bestNode: 0, bestCycle: 1 };
      }
      return this.data.records[diffKey];
     },
     dailyKey() {
       // Delegado a la unica funcion de fecha del juego (js/rng.js, hora local).
       return NK.dateKey();
     },
     updateDailyRecord(run) {
       if (!run) return false;
       if (!this.data.daily || typeof this.data.daily !== 'object') this.data.daily = {};
       const key = this.dailyKey();
       const current = this.data.daily[key] || null;
       if (!current || (Number(run.score) || 0) > (Number(current.score) || 0)) {
         this.data.daily[key] = { date: key, score: Math.floor(Number(run.score) || 0), node: Number(run.node) || 0, cycle: Number(run.cycle) || 1, ship: String(run.ship || ''), difficulty: String(run.difficulty || ''), victory: !!run.victory };
         this.persist();
         return true;
       }
       return false;
     },

    /* Invasión semanal: mejor marca local por semana ISO. Sin cuentas. */
    updateWeeklyRecord(run) {
      if (!run) return false;
      const key = String(run.weekKey || '').slice(0, 12);
      if (!key) return false;
      if (!this.data.weekly || typeof this.data.weekly !== 'object' || Array.isArray(this.data.weekly)) this.data.weekly = {};
      const prev = this.data.weekly[key];
      const score = Math.max(0, Math.floor(Number(run.score) || 0));
      if (prev && score <= (Number(prev.score) || 0)) return false;
      this.data.weekly[key] = {
        score,
        node: Math.max(0, Math.floor(Number(run.node) || 0)),
        weeklyNode: Math.max(1, Math.min(10, Math.floor(Number(run.weeklyNode) || 1))),
        ship: String(run.ship || ''),
        seed: String(run.seed || ''),
        victory: !!run.victory,
        date: this.dailyKey(),
      };
      for (const old of Object.keys(this.data.weekly).sort().slice(0, -8)) delete this.data.weekly[old];
      this.persist();
      return true;
    },

    /* KRAKEN RELEE: la camara conserva como moriste en cada Nodo. */
     registerDeath(nodeKey, data) {
      if (!nodeKey || !data) return;
      const previous = this.data.deaths[nodeKey] || { count: 0 };
      this.data.deaths[nodeKey] = {
        attack: String(data.attack || 'contacto'),
        x: Math.round(Number(data.x) || 0),
        y: Math.round(Number(data.y) || 0),
        cycle: Math.max(1, Math.floor(Number(data.cycle) || 1)),
        count: (Number(previous.count) || 0) + 1,
        habit: Number(data.habit) || 0,
        habitRun: Math.round((Number(data.habitRun) || 0) * 10) / 10,
        focusTime: Math.max(0, Number(data.focusTime) || 0),
      };
      this.persist();
    },

    deathRecord(nodeKey) {
      const record = this.data.deaths[nodeKey];
      return record && typeof record === 'object' ? record : null;
    },

    readingProfile(nodeKey) {
      if (typeof nodeKey !== 'string' || !/^nodo-\d+$/.test(nodeKey)) return null;
      const bossId = Number(nodeKey.replace('nodo-', '')) || 0;
      const death = this.deathRecord(nodeKey);
      const witness = this.witnessRecord(nodeKey);
      const forensicList = Array.isArray(this.data.witnessLog) ? this.data.witnessLog : [];
      const forensic = forensicList.filter((entry) => Number(entry.node) === bossId - 1).slice(-1)[0] || null;
      let habit = 0;
      let habitRun = 0;
      if (death && Object.prototype.hasOwnProperty.call(death, 'habit')) {
        habit = Number(death.habit) || 0;
        habitRun = Math.round((Number(death.habitRun) || 0) * 10) / 10;
      } else if (forensic) {
        habit = Number(forensic.habit) || 0;
        habitRun = Math.round((Number(forensic.habitRun) || 0) * 10) / 10;
      }
      const focusTime = death ? Math.max(0, Number(death.focusTime) || 0) : 0;
      const attack = death ? String(death.attack || 'contacto') : null;
      return {
        nodeKey,
        bossId,
        death: death || null,
        witness: witness || null,
        forensic: forensic || null,
        attack,
        habit,
        habitRun,
        focusTime,
        witnessUnlocked: !!witness,
      };
    },

    canUseCountermeasures() {
      const diff = this.data && this.data.settings && this.data.settings.difficulty;
      if (diff === 'cero') return false;
      try {
        const active = typeof NK !== 'undefined' && NK.state && (NK.state.mode === 'playing' || NK.state.mode === 'paused');
        if (active && NK.state.diff && NK.state.diff.key === 'cero') return false;
      } catch (e) {}
      return true;
    },

    purgeDeathRecord(nodeKey) {
      if (!isNodeKey(nodeKey) || !this.data.deaths || !this.data.deaths[nodeKey]) return false;
      delete this.data.deaths[nodeKey];
      this.persist();
      return true;
    },

    buyCountermeasure(key, nodeKey) {
      if (!this.canUseCountermeasures()) return false;
      const cm = NK.COUNTERMEASURES || {};
      if (key === 'purge') {
        if (!isNodeKey(nodeKey) || !this.data.deaths || !this.data.deaths[nodeKey]) return false;
        const cost = cm.purge ? cm.purge.cost : 100;
        if (this.data.scrap < cost) return false;
        this.data.scrap -= cost;
        delete this.data.deaths[nodeKey];
        this.persist();
        return true;
      }
      if (key === 'bait') {
        if (this.data.countermeasures && this.data.countermeasures.bait) return false;
        const cost = cm.bait ? cm.bait.cost : 150;
        if (this.data.scrap < cost) return false;
        this.data.scrap -= cost;
        if (!this.data.countermeasures) this.data.countermeasures = { bait: false, blindNode: null };
        this.data.countermeasures.bait = true;
        this.persist();
        return true;
      }
      if (key === 'blind') {
        if (!isNodeKey(nodeKey)) return false;
        if (this.data.countermeasures && this.data.countermeasures.blindNode) return false;
        const cost = cm.blind ? cm.blind.cost : 80;
        if (this.data.scrap < cost) return false;
        this.data.scrap -= cost;
        if (!this.data.countermeasures) this.data.countermeasures = { bait: false, blindNode: null };
        this.data.countermeasures.blindNode = nodeKey;
        this.persist();
        return true;
      }
      return false;
    },

    consumeCountermeasures(diffKey) {
      const empty = { bait: false, blindNode: null };
      if (diffKey === 'cero') return empty;
      const cm = this.data.countermeasures && typeof this.data.countermeasures === 'object' ? this.data.countermeasures : { bait: false, blindNode: null };
      const copy = { bait: !!cm.bait, blindNode: isNodeKey(cm.blindNode) ? cm.blindNode : null };
      if (this.data.countermeasures) {
        this.data.countermeasures.bait = false;
        this.data.countermeasures.blindNode = null;
      }
      this.persist();
      return copy;
    },

    /* Muestra testigo: el registro forense de un Nodo, abierto al vencerlo en Cero. */
    registerWitness(nodeKey, data) {
      if (!nodeKey || !data) return;
      this.data.witnesses[nodeKey] = {
        attack: String(data.attack || 'contacto'),
        x: Math.round(Number(data.x) || 0),
        y: Math.round(Number(data.y) || 0),
        cycle: Math.max(1, Math.floor(Number(data.cycle) || 1)),
        kills: (Number(this.data.witnesses[nodeKey] && this.data.witnesses[nodeKey].kills) || 0) + 1,
      };
      this.persist();
    },

    witnessRecord(nodeKey) {
      const record = this.data.witnesses[nodeKey];
      return record && typeof record === 'object' ? record : null;
    },

    /* Registro forense: la ultima sesion de ECO sobre como cayo el piloto. */
    registerWitnessLog(entry) {
      if (!entry) return;
      const log = Array.isArray(this.data.witnessLog) ? this.data.witnessLog : [];
      log.push({
        cause: String(entry.cause || 'contacto'),
        node: Math.max(0, Math.floor(Number(entry.node) || 0)),
        cycle: Math.max(1, Math.floor(Number(entry.cycle) || 1)),
        habit: Number(entry.habit) || 0,
        habitRun: Math.round((Number(entry.habitRun) || 0) * 10) / 10,
        frames: Array.isArray(entry.frames) ? entry.frames.slice(-60) : [],
      });
      this.data.witnessLog = log.slice(-12);
      this.persist();
    },

    addScrap(amount) {
      const value = Math.max(0, Math.floor(amount));
      if (!value) return 0;
      this.data.scrap += value;
      this.data.stats.scrapEarned += value;
      this.persist();
      return value;
    },

    spendScrap(amount) {
      const cost = Math.max(0, Math.floor(amount));
      if (!cost || this.data.scrap < cost) return false;
      this.data.scrap -= cost;
      this.persist();
      return true;
    },

    unlockShip(key) {
      if (!NK.SHIPS[key] || this.data.ships.includes(key)) return false;
      this.data.ships.push(key);
      this.persist();
      return true;
    },

    hasShip(key) {
      return this.data.ships.includes(key);
    },

    hasBlueprint(moduleKey) {
      return this.data.blueprints.includes(moduleKey);
    },

    hasModule(moduleKey) {
      return this.data.modules.includes(moduleKey);
    },

    fabricate(moduleKey) {
      const def = NK.POWERUPS[moduleKey];
      if (!def || def.base || def.dropOnly || !this.hasBlueprint(moduleKey) || this.hasModule(moduleKey)) return false;
      const cost = def.cost || 999;
      if (this.data.scrap < cost) return false;
      this.data.scrap -= cost;
      this.data.modules.push(moduleKey);
      this.persist();
      return true;
    },

    buyScrapUpgrade(key) {
      const def = NK.SCRAP_UPGRADES[key];
      const level = this.data.upgrades[key] || 0;
      if (!def || level >= def.costs.length || this.data.scrap < def.costs[level]) return false;
      this.data.scrap -= def.costs[level];
      this.data.upgrades[key] = level + 1;
      this.persist();
      return true;
    },

    buyKit(key) {
      const def = NK.SCRAP_KITS[key];
      if (!def || this.data.scrap < def.cost) return false;
      this.data.scrap -= def.cost;
      this.data.kits[key] = (this.data.kits[key] || 0) + 1;
      this.persist();
      return true;
    },

    consumeRunKit(oneLife) {
      if (oneLife) return null;
      const key = this.data.settings.kit;
      if (!NK.SCRAP_KITS[key] || !(this.data.kits[key] > 0)) return null;
      this.data.kits[key] -= 1;
      if (this.data.kits[key] <= 0) this.data.settings.kit = 'none';
      this.persist();
      return NK.SCRAP_KITS[key];
    },

    buyPaint(key) {
      const def = NK.SCRAP_PAINTS[key];
      if (!def || def.scoreGate || this.data.paints.includes(key) || this.data.scrap < def.cost) return false;
      this.data.scrap -= def.cost;
      this.data.paints.push(key);
      this.persist();
      return true;
    },

    equipPaint(key) {
      if (!NK.SCRAP_PAINTS[key] || !this.data.paints.includes(key)) return false;
      this.data.settings.paint = key;
      this.persist();
      return true;
    },

    buyLoreLog(key) {
      const log = NK.ECO_LOGS.find((entry) => entry.key === key);
      if (!log || (log.requiresBoss && !this.data.bosses.includes(log.requiresBoss)) || this.data.loreLogs.includes(key) || this.data.scrap < log.cost) return false;
      this.data.scrap -= log.cost;
      this.data.loreLogs.push(key);
      this.persist();
      return true;
    },

    registerBoss(nodeId) {
      const boss = NK.BOSSES.find((b) => b.id === nodeId);
      if (!boss) return { first: false, ship: null, module: null };
      const first = !this.data.bosses.includes(nodeId);
      const moduleNew = !this.hasBlueprint(boss.module);
      let ship = null;

      if (first) {
        this.data.bosses.push(nodeId);
        this.data.bosses.sort((a, b) => a - b);
        this.data.stats.bossesKilled += 1;
      }
      if (moduleNew) this.data.blueprints.push(boss.module);
      if (!this.data.codex.includes(nodeId)) this.data.codex.push(nodeId);

      const unlockKey = NK.SHIP_UNLOCK_NODE[nodeId];
      if (unlockKey && !this.data.ships.includes(unlockKey)) {
        this.data.ships.push(unlockKey);
        ship = unlockKey;
      }

      this.persist();
      return { first, ship, module: moduleNew ? boss.module : null };
    },

    registerRelic(key) {
      if (!NK.RELICS || !NK.RELICS[key] || this.data.relics.includes(key)) return false;
      this.data.relics.push(key);
      this.data.relics.sort((a, b) => NK.RELIC_ORDER.indexOf(a) - NK.RELIC_ORDER.indexOf(b));
      this.persist();
      return true;
    },

    registerMiniboss(key) {
      if (!NK.MINIBOSSES.some((entry) => entry.key === key)) return false;
      if (!this.data.minibosses.includes(key)) this.data.minibosses.push(key);
      this.persist();
      return true;
    },

    registerEcho(key) {
      if (!NK.ECHO_RECORDS.some((entry) => entry.key === key)) return false;
      if (!this.data.echoes.includes(key)) this.data.echoes.push(key);
      this.persist();
      return true;
    },

    registerMilestone(nodeId) {
      const milestone = NK.MILESTONES.find((entry) => entry.node === nodeId);
      if (!milestone || this.data.milestones.includes(milestone.key)) return null;
      this.data.milestones.push(milestone.key);
      this.data.kits[milestone.tool] = (this.data.kits[milestone.tool] || 0) + 1;
      if (!this.data.loreLogs.includes(milestone.log)) this.data.loreLogs.push(milestone.log);
      if (!this.data.paints.includes(milestone.paint)) this.data.paints.push(milestone.paint);
      this.persist();
      return milestone;
    },

    registerLeviathanMemory(key) {
      if (!NK.LEVIATHAN_MEMORIES.some((entry) => entry.key === key)) return false;
      if (!this.data.leviathanMemories.includes(key)) this.data.leviathanMemories.push(key);
      this.persist();
      return true;
    },

    registerEnding(key) {
      if (!NK.ENDINGS[key] && key !== 'cero') return false;
      const isNew = !this.data.endings.includes(key);
      if (isNew) this.data.endings.push(key);
      this.evaluateMaxProtocolUnlock();
      // SKINS POR FINAL: cada desenlace desbloquea su librea canon.
      const skin = NK.FINAL_SKIN_BY_ENDING && NK.FINAL_SKIN_BY_ENDING[key];
      this.lastFinalSkinUnlock = null;
      if (skin && (!this.data.settings.shipSkins || !this.data.settings.shipSkins[skin.ship])) {
        if (!this.data.settings.shipSkins) this.data.settings.shipSkins = {};
        this.data.settings.shipSkins[skin.ship] = skin.id;
        this.lastFinalSkinUnlock = skin;
      }
      this.persist();
      return isNew;
    },

    modulePool() {
      return NK.BASE_POWERUPS.concat(this.data.modules.filter((key) => NK.POWERUPS[key]));
    },

    updateRecord(diffKey, run) {
      const rec = this.record(diffKey);
      let changed = false;
      this.lastScorePaintUnlocks = [];
      if (run.score > rec.bestScore) { rec.bestScore = Math.floor(run.score); changed = true; }
      if (run.node > rec.bestNode) { rec.bestNode = run.node; changed = true; }
      if (run.cycle > rec.bestCycle) { rec.bestCycle = run.cycle; changed = true; }
      this.data.stats.scoreArchive = Object.values(this.data.records).reduce((total, record) => total + Math.max(0, Math.floor(record.bestScore || 0)), 0);
      for (const key of Object.keys(NK.SCRAP_PAINTS)) {
        const paint = NK.SCRAP_PAINTS[key];
        if (paint.scoreGate && this.data.stats.scoreArchive >= paint.scoreGate && (!paint.requiresBoss || this.data.bosses.includes(paint.requiresBoss)) && !this.data.paints.includes(key)) {
          this.data.paints.push(key);
          this.lastScorePaintUnlocks.push(key);
          changed = true;
        }
      }
      if (this.evaluateMaxProtocolUnlock()) changed = true;
      if (changed) this.persist();
      return changed;
    },

    setAutoFire(value) {
      this.data.settings.autoFire = !!value;
      this.data.settings.autoFireChosen = true;
      this.persist();
    },

    ensureTouchAutoFireDefault() {
      const settings = this.data.settings;
      if (settings.autoFireChosen) return false;
      settings.autoFire = true;
      settings.autoFireChosen = true;
      this.persist();
      return true;
    },

    saveSetting(key, value) {
      if (key === 'difficulty') {
        if (!NK.DIFFICULTIES[value]) return;
        if (value === 'maximo' && !this.data.maxProtocolUnlocked) return;
      }
      if (key === 'uiMode' && NK.layout.MODES.indexOf(value) < 0) return;
      if (key === 'decoration' && ['completo', 'reducido', 'apagado'].indexOf(value) < 0) return;
      this.data.settings[key] = value;
      this.persist();
    },
  };

  /* ---------------- audio ---------------- */
  /* ---------------- musica original ---------------- */
  /* Frecuencias a partir del nombre de nota. Todo se sintetiza: no hay archivos
     de audio, no hay licencias, no hay descargas. */
  const MUSIC_NOTE_OFFSET = { C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11 };
  function audioPresetKeyForScene(name) {
    if (name === 'jefe-1') return 'vigia';
    if (name === 'jefe-2') return 'hive';
    if (name === 'jefe-9') return 'oracle';
    if (name === 'jefe-10' && NK.state && NK.state.diff && NK.state.diff.key === 'maximo') return 'leviathan_abyss';
    return null;
  }
  function loadAudioPresetV1(data) {
    if (!data || typeof data !== 'object' || data.format !== 'eco-kraken-audio-v1') return null;
    if (!Number.isFinite(Number(data.bpm)) || !Number.isFinite(Number(data.rootMidi))) return null;
    const layers = {};
    for (const key of ['bass', 'arp', 'perc', 'drone']) {
      const layer = data.layers && data.layers[key];
      const vol = Number(layer && (typeof layer === 'number' ? layer : layer.vol));
      if (!Number.isFinite(vol)) return null;
      layers[key] = { vol: Math.max(0, Math.min(1, vol)), mute: !!(layer && layer.mute), solo: !!(layer && layer.solo) };
    }
    const sfx = {};
    for (const key of ['shoot', 'impact', 'telegraph', 'bossring', 'dash', 'phasebreak', 'lowhp']) {
      const value = data.sfx && data.sfx[key];
      if (!value || !Number.isFinite(Number(value.tone)) || !Number.isFinite(Number(value.dur))) return null;
      sfx[key] = { tone: Math.max(0, Math.min(1, Number(value.tone))), dur: Math.max(0, Math.min(1, Number(value.dur))) };
    }
    return {
      format: 'eco-kraken-audio-v1', bpm: Math.max(30, Math.min(220, Number(data.bpm))),
      scale: typeof data.scale === 'string' ? data.scale : 'menor', rootMidi: Math.max(24, Math.min(96, Number(data.rootMidi))),
      cutoff: Math.max(120, Math.min(6000, Number(data.cutoff) || 520)), tension: Math.max(0, Math.min(100, Number(data.tension) || 0)),
      master: Math.max(0, Math.min(1, Number(data.master) || 0)), layers, sfx,
    };
  }
  const AUDIO_SCALE_STEPS = { menor: [0, 2, 3, 5, 7, 8, 10] };
  const MUSIC_ROOT_MIDI = { 'jefe-1': 33, 'jefe-2': 40, 'jefe-9': 32, 'jefe-10': 36 };
  const SFX_PRESET_CATEGORY = {
    shoot: 'shoot', hitHull: 'impact', hit: 'impact', explosionBass: 'impact', explosionNoise: 'impact', explosionSpark: 'impact',
    bossAlert: 'telegraph', beamCharge: 'telegraph', guardianTell: 'telegraph', bossRing: 'bossring', bossDeath: 'bossring', bossDeathNoise: 'bossring',
    dash: 'dash', phaseImpact: 'phasebreak', phaseRise: 'phasebreak', lowHull: 'lowhp',
  };
  function musicNote(name) {
    const match = /^([A-G][#b]?)(-?\d+)$/.exec(String(name || 'A4'));
    if (!match) return 220;
    let midi = (parseInt(match[2], 10) + 1) * 12 + (MUSIC_NOTE_OFFSET[match[1]] || 0);
    // Paso 8: el centro tonal del organo se desplaza segun el genoma. El
    // desplazamiento se fija al entrar en el tema para que no oscile a mitad.
    const audio = NK.audio;
    const preset = audio && audio.music && audio.music.activePreset;
    if (preset) {
      const scene = audio.music.scene;
      midi += preset.rootMidi - (MUSIC_ROOT_MIDI[scene] || preset.rootMidi);
      const scale = AUDIO_SCALE_STEPS[preset.scale];
      if (scale) {
        const relative = midi - preset.rootMidi;
        const octave = Math.floor(relative / 12);
        const pitch = ((relative % 12) + 12) % 12;
        let closest = scale[0];
        for (const step of scale) if (Math.abs(step - pitch) < Math.abs(closest - pitch)) closest = step;
        midi = preset.rootMidi + octave * 12 + closest;
      }
    }
    midi += (audio && audio.music && audio.music.transpose) || 0;
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  /* Habito dominante -> semitonos. La zona (0..8) da el centro y el rasgo
     continuo mas alto (borde, disparo, foco, poder) el color. Sin lectura
     clara no se transpone: la partitura suena como esta escrita. */
  function genomeTonalShift() {
    const G = NK.genome;
    if (!G) return 0;
    const agg = typeof G.aggregate === 'function' ? G.aggregate() : null;
    const vector = agg && agg.vector ? agg.vector
      : (typeof G.current === 'function' ? G.current() : null);
    if (!Array.isArray(vector) || vector.length < 6) return 0;
    const zone = Math.max(0, Math.min(8, Math.round(Number(vector[1]) || 0)));
    const traits = [[2, -2], [3, -1], [4, 1], [5, 2]];
    let habit = 0;
    let best = 24;
    for (const entry of traits) {
      const value = Number(vector[entry[0]]) || 0;
      if (value > best) { best = value; habit = entry[1]; }
    }
    return Math.max(-5, Math.min(5, zone - 4 + habit));
  }

  const MUSIC_SCENES = {
    /* Temas de jefe: un motor generativo con diez parameterizaciones. Cada
       Nodo suena a si mismo y todos comparten el mismo lenguaje musical. */
    'jefe-1': {
      /* VIGIA - sensor: casi silencio, una nota alta que pulsa cada dos compases. */
      bpm: 96,
      pad: ['A3', 'E4'], padEvery: 2, padDur: 3.4, padVol: .05, padType: 'sine', padCut: 1200,
      bass: ['A1'], bassEvery: 8, bassDur: 1.6, bassVol: .07, bassCut: 200,
      motif: ['A4', 'E5', 'D5', 'E5'], motifEvery: 8, motifDur: 1.1, motifVol: .055, motifType: 'sine', stepShift: 1, phraseShift: 2, motifRest: [1, 0, 0, 1],
      riser: .6,
    },
    'jefe-2': {
      /* COLMENA - enjambre: dieciseisavas densas y la frase en canon. */
      bpm: 158,
      pad: ['E2', 'B2'], padEvery: 1, padDur: 1.1, padVol: .04, padType: 'sawtooth', padCut: 700,
      bass: ['E2', 'E2', 'B2', 'E2'], bassEvery: 2, bassDur: .22, bassVol: .085, bassCut: 300,
      motif: ['E4', 'G4', 'B4', 'G4', 'D5', 'B4', 'G4', 'E4'], motifEvery: 1, motifDur: .1, motifVol: .034, motifType: 'square', stepShift: 1, phraseShift: 2, motifRest: [1, 1, 0, 1, 1, 0, 1, 0],
      canon: [3, .024],
      hit: true, hitEvery: 4, hitVol: .055, hitCut: 2200,
      riser: .7,
    },
    'jefe-3': {
      /* TALADRO - excavacion: ostinato descendente y filtro que se cierra. */
      bpm: 142,
      pad: ['A1'], padEvery: 1, padDur: 1.0, padVol: .05, padType: 'sawtooth', padCut: 500,
      bass: ['A2', 'G2', 'F2', 'E2', 'D2', 'C2', 'B1', 'A1'], bassEvery: 2, bassDur: .24, bassVol: .09, bassCut: 320,
      descend: true,
      motif: ['A3', 'E3', 'A2', 'E3'], motifEvery: 2, motifDur: .14, motifVol: .03, motifType: 'square', stepShift: 1, phraseShift: 1, motifRest: [1, 1, 0, 1],
      hit: true, hitEvery: 2, hitVol: .05, hitCut: 1200,
      filterClose: true,
      riser: .7,
    },
    'jefe-4': {
      /* ESPIRAL - geometria: la frase rota un grado en cada compas. */
      bpm: 144,
      pad: ['B1', 'F#2'], padEvery: 1, padDur: 1.1, padVol: .04, padType: 'triangle', padCut: 620,
      bass: ['B1'], bassEvery: 4, bassDur: .5, bassVol: .08, bassCut: 260,
      motif: ['B4', 'D5', 'C#5', 'D5', 'F#5', 'D5', 'C#5', 'B4'], motifEvery: 2, motifDur: .16, motifVol: .034, motifType: 'square', stepShift: 1, phraseShift: 2, motifRest: [1, 1, 0, 1, 1, 0, 1, 1],
      hit: true, hitEvery: 8, hitVol: .05, hitCut: 2600,
      riser: .8,
    },
    'jefe-5': {
      /* CARRONERO - reciclaje: motivo entrecortado que el organo se devuelve. */
      bpm: 130,
      pad: ['D2', 'A2'], padEvery: 1, padDur: 1.2, padVol: .04, padType: 'sawtooth', padCut: 560,
      bass: ['D2', 'D2', 'A2', 'D2', 'F2', 'A2', 'C3', 'A2'], bassEvery: 2, bassDur: .24, bassVol: .085, bassCut: 300,
      motif: ['A4', 'C5', 'A4', 'G4', 'A4', 'E4'], motifEvery: 1, motifDur: .07, motifVol: .03, motifType: 'square', stepShift: 1, phraseShift: 1, motifRest: [1, 0, 1, 1, 0, 1],
      echo: [2, .022],
      hit: true, hitEvery: 4, hitVol: .05, hitCut: 1700,
      riser: .6,
    },
    'jefe-6': {
      /* GEMINIS - doble: la misma frase dos veces, la segunda tres octavos tarde. */
      bpm: 148,
      pad: ['C#2', 'G#2'], padEvery: 1, padDur: 1.0, padVol: .04, padType: 'sawtooth', padCut: 700,
      bass: ['C#2', 'C#2', 'G#2', 'C#2'], bassEvery: 2, bassDur: .2, bassVol: .085, bassCut: 320,
      motif: ['C#5', 'E5', 'G#5', 'E5', 'B4', 'E5', 'G#5', 'B5'], motifEvery: 1, motifDur: .1, motifVol: .032, motifType: 'square', stepShift: 1, phraseShift: 2, motifRest: [1, 1, 1, 0, 1, 1, 0, 1],
      canon: [3, .026],
      hit: true, hitEvery: 4, hitVol: .055, hitCut: 2400,
      riser: .8,
    },
    'jefe-7': {
      /* FORJA - yunque: golpes en el tiempo fuerte, pedal grave, voz metalica. */
      bpm: 134,
      pad: ['D1', 'D2'], padEvery: 1, padDur: 1.4, padVol: .055, padType: 'sawtooth', padCut: 420,
      bass: ['D1', 'D1', 'A1', 'D1'], bassEvery: 4, bassDur: .7, bassVol: .095, bassCut: 220,
      motif: ['D4', 'A4', 'D5', 'F5'], motifEvery: 4, motifDur: .2, motifVol: .038, motifType: 'triangle', stepShift: 1, phraseShift: 1, motifRest: [1, 0, 1, 0],
      hit: true, hitEvery: 4, hitVol: .08, hitCut: 700,
      riser: .8,
    },
    'jefe-8': {
      /* CANCERBERO - caza: el bajo sube y la frase persigue al oyente. */
      bpm: 154,
      pad: ['F2'], padEvery: 1, padDur: .9, padVol: .04, padType: 'sawtooth', padCut: 640,
      bass: ['F2', 'G2', 'A2', 'Bb2', 'C3', 'D3', 'Eb3', 'F3'], bassEvery: 2, bassDur: .2, bassVol: .09, bassCut: 330, ascend: true,
      motif: ['C5', 'D5', 'Eb5', 'C5', 'G4', 'C5', 'D5', 'F5'], motifEvery: 1, motifDur: .09, motifVol: .033, motifType: 'square', stepShift: 1, phraseShift: 2, motifRest: [1, 1, 0, 1, 1, 1, 0, 1],
      hit: true, hitEvery: 2, hitVol: .05, hitCut: 2800,
      riser: .7,
    },
    'jefe-9': {
      /* ORACULO - prediccion: la frase suena un paso antes de que llegue. */
      bpm: 122,
      pad: ['Ab2', 'Eb3'], padEvery: 2, padDur: 2.2, padVol: .05, padType: 'sine', padCut: 900,
      bass: ['Ab1', 'Ab1', 'Gb1', 'Ab1'], bassEvery: 4, bassDur: .8, bassVol: .075, bassCut: 190,
      motif: ['Ab4', 'C5', 'Ab4', 'G4', 'Eb4', 'G4'], motifEvery: 3, motifDur: .22, motifVol: .04, motifType: 'triangle', anticipate: true, stepShift: 1, phraseShift: 1, motifRest: [1, 0, 1, 0],
      bell: ['Eb5', 'C5'], bellEvery: 8,
      riser: 1.0,
    },
    'jefe-10': {
      /* LEVIATAN - terminal: todo a la vez, drone grave y percusion continua. */
      bpm: 158,
      pad: ['C2', 'C3', 'G3', 'C4'], padEvery: 1, padDur: 1.2, padVol: .05, padType: 'sawtooth', padCut: 760,
      bass: ['C2', 'C2', 'G2', 'C2', 'Ab2', 'C2', 'G2', 'C3'], bassEvery: 1, bassDur: .2, bassVol: .1, bassCut: 340,
      motif: ['C5', 'G5', 'Ab5', 'G5', 'F5', 'Eb5', 'G5', 'C6'], motifEvery: 1, motifDur: .1, motifVol: .034, motifType: 'square', stepShift: 1, phraseShift: 2, motifRest: [1, 1, 1, 1, 0, 1, 1, 0],
      hit: true, hitEvery: 1, hitVol: .06, hitCut: 1500,
      bell: ['C5', 'Eb5', 'G5'], bellEvery: 8,
      riser: 1.2,
    },
    /* Portada: el abismo antes de entrar. Un drone grave y muy lento. */
    portada: {
      /* Portada: el abismo que te repite. Modo frigio, lento, con eco. */
      bpm: 62,
      pad: ['A1', 'A2', 'E3'], padEvery: 2, padDur: 4.2, padVol: .05, padType: 'sawtooth', padCut: 420,
      bass: ['A1', 'A1', 'F1', 'G1'], bassEvery: 8, bassDur: 1.6, bassVol: .085, bassCut: 200,
      motif: ['E4', 'F4', 'E4', 'D4', 'C4', 'D4', 'E4', 'A4'], motifEvery: 4, motifDur: .55, motifVol: .042, motifType: 'sine', stepShift: 1, phraseShift: 2, motifRest: [1, 0, 1, 0],
      echo: [6, .021],
      bell: ['A4', 'E5'], bellEvery: 16,
      riser: .8,
    },
    /* Hangar: la flota espera. Tono calido, pulso suave, motivo de cinco notas. */
    hangar: {
      /* Hangar: la flota que espera, en Re dorio. Calido y con eco propio. */
      bpm: 84,
      pad: ['D2', 'A2', 'D3'], padEvery: 1, padDur: 2.4, padVol: .042, padType: 'triangle', padCut: 620,
      bass: ['D2', 'D2', 'A2', 'F2'], bassEvery: 4, bassDur: .44, bassVol: .075, bassCut: 300,
      motif: ['A4', 'D5', 'C5', 'A4', 'F4', 'A4', 'D5', 'F5'], motifEvery: 2, motifDur: .3, motifVol: .04, motifType: 'triangle', stepShift: 1, phraseShift: 1, motifRest: [1, 1, 0, 1, 1, 0, 1, 0],
      canon: [4, .022],
      pulse: 'D2', pulseEvery: 8, pulseVol: .05,
    },
    /* Combate: pulso de corrosion en mi menor, sin tregua. */
    combate: {
      /* Combate: la camara te persigue. Gancho mel?dico que se mueve cada comp?s. */
      bpm: 146,
      pad: ['E2', 'E3', 'B3'], padEvery: 1, padDur: 1.3, padVol: .036, padType: 'sawtooth', padCut: 520,
      bass: ['E2', 'E2', 'B2', 'E2', 'G2', 'E2', 'B2', 'E3'], bassEvery: 2, bassDur: .26, bassVol: .095, bassCut: 340,
      motif: ['E5', 'D5', 'B4', 'E5', 'G5', 'F#5', 'E5', 'B4'], motifEvery: 2, motifDur: .17, motifVol: .044, motifType: 'sawtooth', stepShift: 1, phraseShift: 2, motifRest: [1, 0, 1, 1, 0, 1, 0, 0],
      canon: [2, .026],
      pulse: 'E1', pulseEvery: 2, pulseVol: .085,
      hit: true, hitEvery: 4, hitVol: .07, hitCut: 2100,
    },
    /* Jefe: el organo al completo. Se suma una octava sucia y el pulso no para. */
    jefe: {
      bpm: 150,
      pad: ['C2', 'C3', 'G3'], padDur: 1.3, padVol: .042, padType: 'sawtooth', padCut: 480, riser: .8,
      bass: ['C2', 'C2', 'G2', 'C2', 'D#2', 'C2', 'G2', 'C3'], bassEvery: 2, bassDur: .28, bassVol: .095, bassCut: 340,
      motif: ['C5', 'G4', 'A#4', 'G4', 'D5', 'A#4', 'G4', 'C5'], motifEvery: 1, motifDur: .12, motifVol: .038, motifType: 'square',
      pulse: 'C1', pulseEvery: 4, pulseVol: .11,
      hit: true, hitEvery: 4, hitVol: .07, hitCut: 2300,
      bell: ['G4', 'A#4', 'C5'], bellEvery: 16,
    },
    /* FOCO: el piloto se concentra. El mundo se aleja y solo queda la respiracion. */
    foco: {
      bpm: 72,
      pad: ['A2', 'E3'], padEvery: 1, padDur: 2.6, padVol: .05, padType: 'sine', padCut: 460,
      bass: ['A1'], bassEvery: 4, bassDur: 1.1, bassVol: .07, bassCut: 180,
      motif: ['E4', 'B4', 'E5'], motifEvery: 4, motifDur: .8, motifVol: .05, motifType: 'sine', stepShift: 1, phraseShift: 1, motifRest: [1, 0, 0, 1],
      bell: ['A4', 'E5'], bellEvery: 8,
      echo: [4, .02],
    },
    'final-repair': {
      bpm: 72,
      pad: ['C3', 'G3', 'E4'], padEvery: 2, padDur: 4.0, padVol: .05, padType: 'sine', padCut: 900,
      bass: ['C2'], bassEvery: 4, bassDur: 1.2, bassVol: .07, bassCut: 220,
      motif: ['G4', 'E4', 'C4', 'E4'], motifEvery: 4, motifDur: .6, motifVol: .05, motifType: 'sine', stepShift: 1, phraseShift: 1, motifRest: [1, 0, 1, 0],
      bell: ['C5', 'G4'], bellEvery: 8,
      riser: .6,
    },
    'final-breach': {
      bpm: 96,
      pad: ['E2', 'B2', 'D3'], padEvery: 1, padDur: 2.2, padVol: .045, padType: 'sawtooth', padCut: 600,
      bass: ['E2', 'E2', 'B1', 'E2'], bassEvery: 2, bassDur: .3, bassVol: .09, bassCut: 260,
      motif: ['E5', 'D5', 'B4', 'A4'], motifEvery: 2, motifDur: .22, motifVol: .04, motifType: 'square', stepShift: 1, phraseShift: 2, motifRest: [1, 0, 1, 1],
      hit: true, hitEvery: 4, hitVol: .05, hitCut: 1800,
      riser: .7,
    },
    'final-echo': {
      bpm: 60,
      pad: ['A2', 'E3'], padEvery: 2, padDur: 4.5, padVol: .05, padType: 'sine', padCut: 700,
      bass: ['A1'], bassEvery: 8, bassDur: 1.8, bassVol: .075, bassCut: 180,
      motif: ['E4', 'A4', 'E5', 'A4'], motifEvery: 4, motifDur: .7, motifVol: .045, motifType: 'sine', stepShift: 1, phraseShift: 1, motifRest: [1, 0, 1, 0],
      echo: [4, .018],
      bell: ['A4', 'E5'], bellEvery: 12,
      riser: .5,
    },
    'final-discharge': {
      bpm: 120,
      pad: ['C2', 'G2'], padEvery: 1, padDur: 1.4, padVol: .05, padType: 'sawtooth', padCut: 500,
      bass: ['C2', 'C2', 'G2', 'C2'], bassEvery: 1, bassDur: .22, bassVol: .1, bassCut: 300,
      motif: ['C5', 'G5', 'C6', 'G5'], motifEvery: 1, motifDur: .12, motifVol: .04, motifType: 'square', stepShift: 1, phraseShift: 2, motifRest: [1, 1, 0, 1],
      hit: true, hitEvery: 2, hitVol: .07, hitCut: 2000,
      riser: .9,
    },
  };

  NK.audio = {
    ctx: null,
    master: null,
    noiseBuffer: null,
    muted: false,
    musicGain: null,
    sfxGain: null,
    sfxFilter: null,
    voices: [],

    get volume() {
      return NK.save.data.settings.volume;
    },

    ensure() {
      // El mute es estado de guardado: un save con mute activo debe seguir
      // silencioso tras recargar, aunque el objeto de audio sea nuevo.
      if (NK.save && NK.save.data && typeof NK.save.data.settings.muted === 'boolean') {
        this.muted = NK.save.data.settings.muted;
      }
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return false;
        try { this.ctx = new AC(); } catch (e) { return false; }
        this.master = this.ctx.createGain();
        this.master.gain.value = this.muted ? 0 : this.volume;
        this.master.connect(this.ctx.destination);
        this.musicGain = this.ctx.createGain();
        this.musicGain.gain.value = (NK.save && NK.save.data && NK.save.data.settings && typeof NK.save.data.settings.musicVolume === 'number') ? NK.save.data.settings.musicVolume : 1;
        this.musicGain.connect(this.master);
        this.sfxGain = this.ctx.createGain();
        this.sfxGain.gain.value = (NK.save && NK.save.data && NK.save.data.settings && typeof NK.save.data.settings.sfxVolume === 'number') ? NK.save.data.settings.sfxVolume : 1;
        // Paso 8: suavizado global de agudos. El valor vive en NK.JUICE.sfxr.
        const lowpass = (NK.JUICE && NK.JUICE.sfxr && NK.JUICE.sfxr.sfxLowpass) || 0;
        if (lowpass > 0) {
          this.sfxFilter = this.ctx.createBiquadFilter();
          this.sfxFilter.type = 'lowpass';
          this.sfxFilter.frequency.value = lowpass;
          this.sfxGain.connect(this.sfxFilter);
          this.sfxFilter.connect(this.master);
        } else {
          this.sfxGain.connect(this.master);
        }

        const len = Math.floor(this.ctx.sampleRate * 1.2);
        this.noiseBuffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const data = this.noiseBuffer.getChannelData(0);
        for (let i = 0; i < len; i++) {
          data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2);
        }
      }
      if (this.master) this.master.gain.value = this.muted ? 0 : this.volume;
      if (this.ctx.state === 'suspended') {
        const pending = this.ctx.resume();
        if (pending && typeof pending.catch === 'function') pending.catch(() => { /* el proximo gesto reintenta */ });
      }
      return true;
    },

    applyGain() {
      if (this.master) this.master.gain.value = this.muted ? 0 : this.volume;
      const mv = (NK.save && NK.save.data && NK.save.data.settings && typeof NK.save.data.settings.musicVolume === 'number') ? NK.save.data.settings.musicVolume : 1;
      const sv = (NK.save && NK.save.data && NK.save.data.settings && typeof NK.save.data.settings.sfxVolume === 'number') ? NK.save.data.settings.sfxVolume : 1;
      if (this.musicGain) {
        this.musicGain.gain.value = this.muted ? 0 : mv;
      }
      if (this.sfxGain) {
        this.sfxGain.gain.value = this.muted ? 0 : sv;
      }
    },

    setVolume(value, persist) {
      const v = NK.utils.clamp(Number(value) || 0, 0, 1);
      if (v > 0 && this.muted) {
        this.muted = false;
        NK.save.data.settings.muted = false;
        if (persist) NK.save.persist();
      }
      NK.save.data.settings.volume = v;
      if (persist) NK.save.persist();
      this.applyGain();
      if (NK.ui && NK.ui.syncVolume) NK.ui.syncVolume();
     },
     setMusicVolume(value, persist) {
       const v = NK.utils.clamp(Number(value) || 0, 0, 1);
       NK.save.data.settings.musicVolume = v;
       if (persist) NK.save.persist();
       this.applyGain();
       if (NK.ui && NK.ui.syncVolume) NK.ui.syncVolume();
     },
     setSfxVolume(value, persist) {
       const v = NK.utils.clamp(Number(value) || 0, 0, 1);
       NK.save.data.settings.sfxVolume = v;
       if (persist) NK.save.persist();
       this.applyGain();
       if (NK.ui && NK.ui.syncVolume) NK.ui.syncVolume();
    },

    // El sonido se apaga cuando la pesta?a deja de verse o la ventana pierde
    // el foco, y vuelve solo si el jugador lo dejo sonando.
    suspendForBackground() {
      if (!this.ctx || this.muted) return;
      this.backgrounded = true;
      if (this.ctx.state === 'running') this.ctx.suspend();
    },
    resumeFromBackground() {
      if (!this.ctx || this.muted || !this.backgrounded) return;
      this.backgrounded = false;
      if (this.ctx.state === 'suspended') this.ctx.resume();
    },
    stopEverything() {
      this.stopExternalTrack(0.05);
      this.musicStop();
      if (this.ctx && this.ctx.state === 'running') this.ctx.suspend();
    },

    unlockAudio() {
      if (!this.ensure()) {
        if (typeof console !== 'undefined') console.warn('[AUDIO] Web Audio no disponible en este navegador');
        return false;
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        const pending = this.ctx.resume();
        if (pending && typeof pending.catch === 'function') {
          pending.catch((error) => { if (typeof console !== 'undefined') console.warn('[AUDIO] resume rechazado', error); });
        }
      }
      if (this.music && this.music.scene) {
        this.musicStart();
        this.tryPlayExternalScene(this.music.scene);
      }
      if (typeof console !== 'undefined') console.info('[AUDIO] desbloqueo', this.diagnose());
      return !this.ctx || this.ctx.state !== 'suspended';
    },

    /* Estado legible del audio para consola y QA. No cambia nada. */
    diagnose() {
      const settings = (NK.save && NK.save.data && NK.save.data.settings) || {};
      const info = {
        ctx: this.ctx ? this.ctx.state : null,
        muted: !!this.muted,
        savedMuted: !!settings.muted,
        master: this.master ? Math.round(this.master.gain.value * 100) / 100 : null,
        musicVolume: typeof settings.musicVolume === 'number' ? settings.musicVolume : null,
        sfxVolume: typeof settings.sfxVolume === 'number' ? settings.sfxVolume : null,
        scene: this.music ? this.music.scene : null,
        playing: !!(this.music && this.music.playing),
        timer: !!(this.music && this.music.timer),
        voices: this.voices ? this.voices.length : 0,
      };
      if (typeof document !== 'undefined' && document.body && document.body.dataset) {
        document.body.dataset.audioState = String(info.ctx || 'none') + (info.muted ? ':muted' : '');
      }
      return info;
    },

    toggleMute() {
      this.muted = !this.muted;
      if (NK.save && NK.save.data) {
        NK.save.data.settings.muted = this.muted;
        NK.save.persist();
      }
      this.applyGain();
      if (NK.ui && NK.ui.syncSoundButton) NK.ui.syncSoundButton();
      if (!this.muted) {
        this.ensure();
        this.tone(660, 990, 0.1, 'triangle', 0.03);
      }
      return this.muted;
    },

    /* Tope de voces con prioridad: primero se corta la de menor prioridad y,
       entre iguales, la mas antigua. Un sonido bajo nunca corta a uno alto. */
    reserveVoice(node, end, priority) {
      if (!this.ctx) return false;
      if (!this.voices) this.voices = [];
      const now = this.ctx.currentTime;
      for (let i = this.voices.length - 1; i >= 0; i--) {
        if (this.voices[i].end <= now) this.voices.splice(i, 1);
      }
      const pr = priority == null ? ((NK.JUICE && NK.JUICE.voicePriorityNormal) || 1) : priority;
      if (this.voices.length < ((NK.JUICE && NK.JUICE.audioMaxVoices) || 8)) {
        this.voices.push({ node: node, end: end, priority: pr, start: now });
        return true;
      }
      let victim = 0;
      for (let i = 1; i < this.voices.length; i++) {
        const v = this.voices[i];
        const best = this.voices[victim];
        if (v.priority < best.priority || (v.priority === best.priority && v.start < best.start)) victim = i;
      }
      const old = this.voices[victim];
      if (pr < old.priority) {
        try { node.stop(now); } catch (error) { /* cortamos la nueva */ }
        return false;
      }
      try { old.node.stop(now); } catch (error) { /* ya habia terminado */ }
      this.voices.splice(victim, 1);
      this.voices.push({ node: node, end: end, priority: pr, start: now });
      return true;
    },

    duckMusic(duration, gain) {
      if (!this.ctx || !this.musicGain) return;
      const J = NK.JUICE || {};
      const dur = duration || J.musicDuckDuration || 0.9;
      const low = gain || J.musicDuckGain || 0.45;
      const base = (this.muted || !NK.save || !NK.save.data || !NK.save.data.settings
        || typeof NK.save.data.settings.musicVolume !== 'number') ? 1 : NK.save.data.settings.musicVolume;
      const now = this.ctx.currentTime;
      const p = this.musicGain.gain;
      p.cancelScheduledValues(now);
      p.setValueAtTime(this.muted ? 0 : base, now);
      p.linearRampToValueAtTime(Math.max(0.0001, base * low), now + 0.05);
      p.linearRampToValueAtTime(this.muted ? 0 : base, now + dur);
    },

    tone(f1, f2, dur, type, vol, priority) {
      if (!this.ctx || !this.master || this.muted) return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type || 'square';
      osc.frequency.setValueAtTime(Math.max(1, f1), t);
      osc.frequency.exponentialRampToValueAtTime(Math.max(1, f2), t + dur);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(vol, t + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(gain);
      gain.connect(this.sfxGain || this.master);
      osc.start(t);
      osc.stop(t + dur + 0.03);
      this.reserveVoice(osc, t + dur + 0.03, priority);
    },

    noise(dur, vol, cutoff, priority) {
      if (!this.ctx || !this.master || this.muted || !this.noiseBuffer) return;
      const t = this.ctx.currentTime;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(cutoff, t);
      filter.frequency.exponentialRampToValueAtTime(Math.max(90, cutoff * 0.35), t + dur);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(vol, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain || this.master);
      src.start(t);
      src.stop(t + Math.min(dur, this.noiseBuffer.duration) + 0.02);
      this.reserveVoice(src, t + Math.min(dur, this.noiseBuffer.duration) + 0.02, priority);
    },

    /* Generador tipo sfxr: onda con barrido de frecuencia, ruido filtrado y
       envolvente. Todos los valores vienen de NK.JUICE.sfxr. */
    sfxr(name, overrides) {
      if (!this.ctx || !this.master || this.muted) return;
      const J = NK.JUICE || {};
      const cfg = J.sfxr || {};
      const base = cfg.sounds && cfg.sounds[name];
      if (!base) return;
      const p = overrides ? Object.assign({}, base, overrides) : base;
      const category = SFX_PRESET_CATEGORY[name];
      const profileSfx = this.music && this.music.activePreset && category && this.music.activePreset.sfx[category];
      if (profileSfx) {
        if (p.f0) p.f0 *= profileSfx.tone;
        if (p.f1) p.f1 *= profileSfx.tone;
        p.dur *= profileSfx.dur;
      }
      const t = this.ctx.currentTime;
      const dur = Math.max(0.012, p.dur || 0.12);
      const vol = Math.max(0, Math.min(1, p.vol == null ? 0.03 : p.vol));
      const pr = p.priority == null ? ((J.voicePriorityNormal) || 1) : p.priority;
      const attack = Math.max(0.002, (p.attack == null ? cfg.attackDefault || .01 : p.attack) * dur);
      const sustain = p.sustain == null ? (cfg.sustainDefault == null ? .6 : cfg.sustainDefault) : p.sustain;
      const out = this.ctx.createGain();
      out.gain.setValueAtTime(0.0001, t);
      out.gain.linearRampToValueAtTime(vol, t + attack);
      out.gain.linearRampToValueAtTime(Math.max(0.0001, vol * sustain), t + Math.max(attack + .002, dur * .4));
      out.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      let sink = out;
      if (p.cutoff) {
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(Math.max(90, p.cutoff), t);
        if (p.cutoffEnd) filter.frequency.exponentialRampToValueAtTime(Math.max(90, p.cutoffEnd), t + dur);
        out.connect(filter);
        sink = filter;
      }
      sink.connect(this.sfxGain || this.master);
      if (p.wave !== 'noise' && p.f0) {
        const osc = this.ctx.createOscillator();
        osc.type = p.wave || 'square';
        osc.frequency.setValueAtTime(Math.max(1, p.f0), t);
        osc.frequency.exponentialRampToValueAtTime(Math.max(1, p.f1 || p.f0), t + dur);
        osc.connect(out);
        osc.start(t);
        osc.stop(t + dur + .03);
        this.reserveVoice(osc, t + dur + .03, pr);
        if (p.sub > 0) {
          const sub = this.ctx.createOscillator();
          const sg = this.ctx.createGain();
          sub.type = 'sine';
          sub.frequency.setValueAtTime(Math.max(1, p.f0 * .5), t);
          sub.frequency.exponentialRampToValueAtTime(Math.max(1, (p.f1 || p.f0) * .5), t + dur);
          sg.gain.value = Math.min(1, p.sub);
          sub.connect(sg);
          sg.connect(out);
          sub.start(t);
          sub.stop(t + dur + .03);
          this.reserveVoice(sub, t + dur + .03, pr);
        }
      }
      const amount = p.wave === 'noise' && p.noise == null ? 1 : (p.noise || 0);
      if (amount > 0 && this.noiseBuffer) {
        const src = this.ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        const ng = this.ctx.createGain();
        ng.gain.value = amount;
        src.connect(ng);
        ng.connect(out);
        src.start(t);
        src.stop(t + Math.min(dur, this.noiseBuffer.duration) + .02);
        this.reserveVoice(src, t + Math.min(dur, this.noiseBuffer.duration) + .02, pr);
      }
    },

    sfxShoot() { this.sfxr('shoot', { priority: (NK.JUICE && NK.JUICE.voicePriorityCritical) || 3 }); },
    sfxEnemyShoot() { this.sfxr('enemyShoot'); },
    sfxBossRing() { this.sfxr('bossRing', { priority: (NK.JUICE && NK.JUICE.voicePriorityCritical) || 3 }); },
    sfxHit() { this.sfxr('hitHull'); },
    /* Explosion por capas con el generador sfxr: grave + ruido + chispa. */
    sfxExplosion(big) {
      const S = (NK.JUICE && NK.JUICE.sfxr && NK.JUICE.sfxr.sounds) || {};
      const bass = S.explosionBass || { dur: .3, vol: .055 };
      const noise = S.explosionNoise || { dur: .22, vol: .16 };
      const spark = S.explosionSpark || { dur: .07, vol: .02 };
      const scale = big ? 1 : 0.6;
      const priority = big ? ((NK.JUICE && NK.JUICE.voicePriorityNormal) || 1) : ((NK.JUICE && NK.JUICE.voicePriorityLow) || 0);
      this.sfxr('explosionBass', { dur: bass.dur * scale, vol: bass.vol * scale, priority });
      this.sfxr('explosionNoise', { dur: noise.dur * scale, vol: noise.vol * scale, priority });
      this.sfxr('explosionSpark', { dur: spark.dur * scale, vol: spark.vol * scale, priority });
    },
    sfxPowerup() {
      this.sfxr('powerup');
      window.setTimeout(() => this.sfxr('powerup2'), 80);
    },
    sfxLevel() {
      this.sfxr('level');
      window.setTimeout(() => this.sfxr('level2'), 115);
    },
    sfxShield() { this.sfxr('shield'); },
    sfxEMP() { this.sfxr('emp'); this.sfxr('emp2'); },
    sfxMissile() { this.sfxr('missile'); },
    sfxDrone() { this.sfxr('drone'); },
    sfxBeam() { this.sfxr('beam'); },
    sfxBossAlert() {
      // El aviso del organo baja la musica una vez; no apilar cuatro ducks.
      this.duckMusic();
      [0, 180, 360, 540].forEach((ms, i) => window.setTimeout(
        () => this.sfxr('bossAlert', { f0: i % 2 ? 260 : 170, f1: i % 2 ? 210 : 140, priority: (NK.JUICE && NK.JUICE.voicePriorityCritical) || 3 }), ms
      ));
    },
    sfxBossDeath() {
      this.sfxr('bossDeathNoise');
      [170, 130, 95, 62].forEach((f, i) => window.setTimeout(
        () => this.sfxr('bossDeath', { f0: f, f1: f * .55 }), i * 170
      ));
    },
    sfxVictory() {
      [523, 659, 784, 1046].forEach((f, i) => window.setTimeout(
        () => this.sfxr('victory', { f0: f, f1: f * 1.01 }), i * 125
      ));
    },
    sfxGameOver() {
      this.sfxr('gameOverNoise');
      [440, 330, 247, 165].forEach((f, i) => window.setTimeout(
        () => this.sfxr('gameOver', { f0: f, f1: f * .98 }), i * 150
      ));
    },
    sfxClick() { this.sfxr('click'); },
    sfxBuy() {
      this.sfxr('buy');
      window.setTimeout(() => this.sfxr('buy2'), 90);
    },
    sfxError() { this.sfxr('error'); },

    /* Fase 2 de audio: identidad propia para los eventos que antes
       compartian sonido generico. */
    sfxPhaseShift() {
      // El cambio de fase pesa: impacto sub-grave + resonancia metalica
      // ascendente, y la musica cede un instante.
      this.duckMusic(1.2, .5);
      this.sfxr('phaseImpact');
      this.sfxr('phaseRise');
    },
    sfxBeamCharge() { this.sfxr('beamCharge', { priority: (NK.JUICE && NK.JUICE.voicePriorityCritical) || 3 }); },
    sfxGuardianTell() { this.sfxr('guardianTell', { priority: (NK.JUICE && NK.JUICE.voicePriorityCritical) || 3 }); },
    sfxGuardianDown() {
      this.sfxr('guardianDown');
      this.sfxr('guardianDownTone');
    },
    sfxLowHull() {
      if (!this.ctx || this.muted) return;
      const now = this.ctx.currentTime;
      // Un aviso discreto: nunca mas de uno cada 8 s.
      if (this.lowHullAt != null && now - this.lowHullAt < 8) return;
      this.lowHullAt = now;
      this.sfxr('lowHull');
    },
    sfxVoiceBlip(speaker) {
      if (NK.JUICE && NK.JUICE.voiceBlips === false) return;
      const label = String(speaker || '');
      const pilot = /IMPRESI|PRESIÓN|PILOTO/i.test(label);
      const boss = /^(VIG|COLM|TALADRO|ESPIRAL|CARRO|GÉMINIS|GEMINIS|FORJA|CANCER|ORÁCULO|ORACULO|KRAKEN|LEVIAT|GUARD|ALV|REVERSO|SINCRO|BASTI|PRESAGIO|VESTIGIAL|CRISOL|ANTÍFONA|ANTIFONA)/i.test(label);
      const base = pilot ? 500 : boss ? 210 : 340;
      this.sfxr('voiceBlip', { f0: base, f1: base * (pilot ? .86 : boss ? .78 : .92), vol: .010, priority: 0 });
    },
    /* Blip metalico del radar: mas agudo y claro en 'safe'. */
    sfxTelemetry(kind) {
      this.sfxr('telemetry', kind === 'safe' ? { f0: 660, f1: 440 } : { f0: 240, f1: 150 });
    },

    /* T5: Sonidos sintetizados nuevos (WebAudio 0 KB) */
    sfxDash() { this.sfxr('dash'); },
    sfxPerfectDodge() { this.sfxr('perfectDodge'); },
    sfxGraze(combo) {
      const c = Math.max(0, Math.min(30, Number(combo) || 0));
      if (c > 0) this.sfxr('graze', { f0: 2000 + c * 26, f1: 1500 + c * 20 });
      else this.sfxr('graze');
    },
    sfxPurge() {
      this.sfxr('purge');
      window.setTimeout(() => this.sfxr('purgeEcho'), 400);
    },
    sfxShieldBreak() { this.sfxr('shieldBreak'); },
    sfxFocusOn() { this.sfxr('focusOn'); },
    sfxFocusOff() { this.sfxr('focusOff'); },
    sfxGrazeShield() {
      this.sfxr('grazeShield');
      window.setTimeout(() => this.sfxr('grazeShield2'), 50);
    },
    sfxGrazePurge() {
      this.sfxr('grazePurge');
      window.setTimeout(() => this.sfxr('grazePurge2'), 100);
    },
    sfxRescue() {
      this.sfxr('rescue');
      window.setTimeout(() => this.sfxr('rescue2'), 300);
    },
    sfxGamepadDisconnect() { this.sfxr('gamepadDisconnect'); },
    sfxKrakenRelee() {
      [0, 150, 300].forEach((ms) => window.setTimeout(() => this.sfxr('krakenRelee'), ms));
    },
    sfxBait() { this.sfxr('bait'); },
    sfxPurgeClean() {
      [523, 659, 784, 1046].forEach((f, i) => window.setTimeout(
        () => this.sfxr('purgeClean', { f0: f, f1: f * 1.01 }), i * 125
      ));
    },
    sfxToastLoot() { this.sfxr('toastLoot'); },
    sfxToastMemory() { this.sfxr('toastMemory'); },
    sfxToastError() { this.sfxr('toastError'); },

    /* ---------------- musica original sintetizada ---------------- */
    /* Nada de archivos ni licencias: cuatro temas compuestos con osciladores.
       El tema cambia con el momento de la incursion. */
    music: { scene: 'portada', step: 0, nextTime: 0, timer: 0, playing: false, bus: null, buses: [], filter: null, bpm: 54, targetBpm: 54, transpose: 0, partBroken: false, halfHealth: false, shipLow: false, phaseIntensity: 1, silenceTimer: null, silenceTimeout: null, silenceScene: null, silenceActive: false, silenceRemaining: 0, silenceTotal: 0, silenceHeartbeat: 0, silenceBeat: 0.9, presetKey: null, activePreset: null },

    audioPresetForScene(name) {
      const key = audioPresetKeyForScene(name);
      const data = key && NK.AUDIO_PRESETS_V1 && NK.AUDIO_PRESETS_V1[key];
      return data ? { key, preset: data } : null;
    },
    loadPresetV1(data) { return loadAudioPresetV1(data); },
    musicBeat(beats, sceneName) {
      const name = sceneName || this.music.scene || 'jefe-10';
      const resolved = this.audioPresetForScene(name);
      const scene = MUSIC_SCENES[name];
      const bpm = resolved ? resolved.preset.bpm : (scene && scene.bpm) || this.music.targetBpm || 120;
      return 60 / Math.max(30, bpm) * Math.max(1, Number(beats) || 1);
    },
    musicLayerVolume(layer, volume) {
      const preset = this.music && this.music.activePreset;
      const item = preset && preset.layers && preset.layers[layer];
      return volume * (item && !item.mute ? item.vol : item && item.mute ? 0 : 1);
    },

    /* FOCO: entra en su tema mientras el piloto se concentra y vuelve al
       anterior al soltar. El cambio de tema es la senal de que el modo esta
       activo: el agua se detiene un momento. */
    focusMusic(on) {
      if (!this.music) return;
      if (on) {
        if (this.music.focusLock) return;
        this.music.focusLock = true;
        this.music.focusReturn = this.music.scene === 'foco' ? (this.music.focusReturn || 'combate') : this.music.scene;
        this.musicScene('foco');
        this.sfxFocusOn();
      } else {
        if (!this.music.focusLock) return;
        this.music.focusLock = false;
        this.musicScene(this.music.focusReturn || 'combate');
        this.sfxFocusOff();
      }
    },

    musicScene(name) {
      if (!this.music) return;
      const wasSilence = !!this.music.silenceActive;
      if (wasSilence) this.cancelSilence();
      // Con el FOCO activo la musica se queda en su tema. Cualquier cambio de
      // escena se guarda para cuando el piloto suelte la concentracion.
      if (this.music.focusLock && name !== 'foco') {
        if (name === 'hangar' || name === 'portada') this.music.focusLock = false;
        else { this.music.focusReturn = name; return; }
      }
      const resolvedPreset = this.audioPresetForScene(name);
      const priorPresetKey = this.music.presetKey;
      this.music.presetKey = resolvedPreset ? resolvedPreset.key : null;
      this.music.activePreset = resolvedPreset ? resolvedPreset.preset : null;
      if (priorPresetKey !== this.music.presetKey && this.music.scene === name) this.music.scene = null;
      if (wasSilence) this.music.scene = null;
      if (this.music.scene === name) return;
      const scene = MUSIC_SCENES[name];
      this.music.scene = name;
      // El genoma solo afina los temas de organo; portada, hangar y finales
      // conservan su tonalidad escrita. FOCO mantiene el tema que tenia.
      if (name.indexOf('jefe-') === 0) this.music.transpose = genomeTonalShift();
      else if (name !== 'foco') this.music.transpose = 0;
      this.music.step = 0;
      this.music.nextTime = 0;
      this.music.partBroken = false;
      this.music.halfHealth = false;
      // La intensidad de fase pertenece al encuentro: se conserva al ir y
      // volver del FOCO, y se reinicia fuera de los temas de jefe.
      if (name.indexOf('jefe-') !== 0) this.music.phaseIntensity = 1;
      if (this.music.silenceTimer) { clearInterval(this.music.silenceTimer); this.music.silenceTimer = null; }
      if (!scene) { this.musicStop(); return; }
      this.music.targetBpm = this.music.activePreset ? this.music.activePreset.bpm : scene.bpm;
      const presetMaster = this.music.activePreset ? this.music.activePreset.master : 1;
      // El navegador solo deja sonar el audio tras un gesto: si el contexto sigue
      // en pausa, la escena queda armada y arranca sola en el primer clic.
      if (!this.ctx || this.ctx.state !== 'running') return;
      const at = this.ctx.currentTime;
      const oldBus = this.music.bus;
      // Cada escena tiene su propio bus: el tema viejo se apaga mientras el
      // nuevo entra, y los dos se oyen solapados.
      this.music.bus = this.musicNewBus();
      this.music.bus.gain.setValueAtTime(0.0001, at);
      if (!this.music.externalActive) {
        this.music.bus.gain.exponentialRampToValueAtTime(presetMaster, at + 1.4);
      }
      if (oldBus) {
        oldBus.gain.cancelScheduledValues(at);
        oldBus.gain.setValueAtTime(Math.max(0.0001, oldBus.gain.value), at);
        oldBus.gain.exponentialRampToValueAtTime(0.0001, at + 0.9);
        this.music.buses.push({ bus: oldBus, until: at + 1.2 });
      }
      // Barrido de filtro: el agua se abre un momento y vuelve a cerrarse.
      const filter = this.musicChain();
      if (filter) {
        filter.frequency.cancelScheduledValues(at);
        const cutoff = (this.music.activePreset && this.music.activePreset.cutoff) || 520;
        filter.frequency.setValueAtTime(cutoff, at);
        filter.frequency.exponentialRampToValueAtTime(240, at + 0.45);
        filter.frequency.exponentialRampToValueAtTime(cutoff, at + 1.2);
      }
      if (scene.riser) this.musicRiser(at, scene.riser);
      this.musicStart();
      this.tryPlayExternalScene(name);
    },

    /* ---------------- Motor musical hibrido (pistas externas + fallback WebAudio) ----------------
       Si existen pistas en assets/audio/music/<key>.mp3 (generadas con Google Flow / AI Music),
       se reproducen con crossfade conectadas a musicGain. Si faltan (404, offline o standalone),
       se marcan ausentes y el sintetizador WebAudio sigue sonando sin errores. */
    externalTrackKey(sceneName) {
      if (!sceneName) return null;
      const isAbyss = !!(NK.state && NK.state.diff && NK.state.diff.key === 'maximo');
      if (sceneName === 'portada') return 'portada';
      if (sceneName === 'hangar') return 'hangar';
      if (sceneName === 'combate') return isAbyss ? 'abismo' : 'combate';
      if (sceneName === 'jefe-10') return isAbyss ? 'abismo' : 'leviatan';
      if (sceneName.indexOf('jefe-') === 0) {
        if (isAbyss) return 'abismo';
        const n = parseInt(sceneName.slice(5), 10) || 1;
        if (n <= 3) return 'jefes-tempranos';
        if (n <= 6) return 'jefes-medios';
        return 'jefes-tardios';
      }
      return null;
    },

    stopExternalTrack(fadeSeconds) {
      if (!this.music) return;
      const fade = Number.isFinite(fadeSeconds) ? Math.max(0.05, fadeSeconds) : 2.0;
      const ext = this.music.externalNode;
      const extGain = this.music.externalGain;
      this.music.externalNode = null;
      this.music.externalGain = null;
      this.music.externalTrack = null;
      this.music.externalActive = false;
      if (extGain && this.ctx) {
        try {
          const at = this.ctx.currentTime;
          extGain.gain.cancelScheduledValues(at);
          extGain.gain.setValueAtTime(Math.max(0, extGain.gain.value), at);
          extGain.gain.linearRampToValueAtTime(0, at + fade);
        } catch (e) { /* nada */ }
      }
      if (ext) {
        try { ext.stop(this.ctx ? this.ctx.currentTime + fade + 0.08 : 0); } catch (e) { /* ya detenido */ }
      }
    },

    tryPlayExternalScene(sceneName) {
      if (!this.ctx || !this.music || typeof fetch !== 'function' || typeof this.ctx.decodeAudioData !== 'function') return;
      if (typeof location !== 'undefined' && location.protocol === 'file:') return;
      const key = this.externalTrackKey(sceneName);
      if (!key) { this.stopExternalTrack(1.4); return; }
      if (this.music.externalTrack === key && this.music.externalActive) return;
      if (!this.music.trackBuffers) this.music.trackBuffers = Object.create(null);
      const cached = this.music.trackBuffers[key];
      if (cached === 'missing') {
        // Si abismo.mp3 no existe, intenta la pista base de la escena antes de caer a WebAudio.
        if (key === 'abismo' && sceneName !== 'combate') {
          const fallbackKey = sceneName === 'jefe-10' ? 'leviatan'
            : (parseInt(sceneName.slice(5), 10) || 1) <= 3 ? 'jefes-tempranos'
            : (parseInt(sceneName.slice(5), 10) || 1) <= 6 ? 'jefes-medios' : 'jefes-tardios';
          if (this.music.trackBuffers[fallbackKey] !== 'missing') this.startExternalKey(fallbackKey, sceneName);
          else this.stopExternalTrack(1.4);
        } else {
          this.stopExternalTrack(1.4);
        }
        return;
      }
      this.startExternalKey(key, sceneName);
    },

    startExternalKey(key, sceneName) {
      if (!this.ctx || !this.music) return;
      if (!this.music.trackBuffers) this.music.trackBuffers = Object.create(null);
      const cached = this.music.trackBuffers[key];
      const mount = (buffer) => {
        if (!this.ctx || !this.music || this.music.scene !== sceneName || this.music.silenceActive) return;
        // Crossfade suave (2.0 s salida, 2.2 s entrada) para evitar saltos bruscos.
        this.stopExternalTrack(2.0);
        // Apaga suavemente el bus sintetizado si estaba sonando de respaldo.
        if (this.music.bus) {
          try {
            const atBus = this.ctx.currentTime;
            this.music.bus.gain.cancelScheduledValues(atBus);
            this.music.bus.gain.setValueAtTime(Math.max(0.0001, this.music.bus.gain.value), atBus);
            this.music.bus.gain.linearRampToValueAtTime(0.0001, atBus + 1.2);
          } catch (e) { /* nada */ }
        }
        try {
          const src = this.ctx.createBufferSource();
          const gain = this.ctx.createGain();
          const at = this.ctx.currentTime;
          src.buffer = buffer;
          src.loop = true;
          gain.gain.setValueAtTime(0, at);
          gain.gain.linearRampToValueAtTime(0.95, at + 2.2);
          src.connect(gain);
          gain.connect(this.musicGain || this.master);
          src.start(at);
          this.music.externalNode = src;
          this.music.externalGain = gain;
          this.music.externalTrack = key;
          this.music.externalActive = true;
        } catch (e) {
          this.music.externalActive = false;
        }
      };
      if (cached && cached !== 'loading' && cached !== 'missing') { mount(cached); return; }
      if (cached === 'loading' || cached === 'missing') return;
      this.music.trackBuffers[key] = 'loading';
      fetch('assets/audio/music/' + key + '.mp3')
        .then((res) => (res && res.ok ? res.arrayBuffer() : null))
        .then((buf) => (buf && this.ctx ? this.ctx.decodeAudioData(buf.slice(0)) : null))
        .then((decoded) => {
          if (!decoded) { this.music.trackBuffers[key] = 'missing'; return; }
          this.music.trackBuffers[key] = decoded;
          mount(decoded);
        })
        .catch(() => { if (this.music && this.music.trackBuffers) this.music.trackBuffers[key] = 'missing'; });
    },

    // Cadena de la musica: bus de escena -> filtro de transicion -> master.
    musicChain() {
      if (!this.ctx || !this.master) return null;
      if (!this.music.filter) {
        this.music.filter = this.ctx.createBiquadFilter();
        this.music.filter.type = 'lowpass';
        this.music.filter.frequency.value = 520;
        this.music.filter.Q.value = 0.7;
        this.music.filter.connect(this.musicGain || this.master);
      }
      return this.music.filter;
    },

    musicNewBus() {
      const filter = this.musicChain();
      const bus = this.ctx.createGain();
      bus.gain.value = 0.0001;
      bus.connect(filter);
      return bus;
    },

    // Barrido de entrada: el aviso de que algo va a empezar.
    musicRiser(at, dur) {
      if (!this.ctx || !this.music.bus || !this.noiseBuffer) return;
      const src = this.ctx.createBufferSource();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();
      src.buffer = this.noiseBuffer;
      src.loop = true;
      filter.type = 'bandpass';
      filter.Q.value = 4;
      filter.frequency.setValueAtTime(300, at);
      filter.frequency.exponentialRampToValueAtTime(4200, at + dur);
      gain.gain.setValueAtTime(0.0001, at);
      gain.gain.exponentialRampToValueAtTime(0.05, at + dur * 0.85);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + dur + 0.15);
      src.connect(filter); filter.connect(gain); gain.connect(this.music.bus);
      src.start(at); src.stop(at + dur + 0.2);
    },

    musicStart() {
      if (!this.ensure()) return;
      if (this.music.timer) return;
      this.music.playing = true;
      this.musicChain();
      if (!this.music.bus) {
        this.music.bus = this.musicNewBus();
        const at = this.ctx.currentTime;
        this.music.bus.gain.setValueAtTime(0.0001, at);
        const presetMaster = this.music.activePreset ? this.music.activePreset.master : 1;
        this.music.bus.gain.exponentialRampToValueAtTime(presetMaster, at + 1.4);
      }
      // El tema arranca en el primer paso: no hay silencio inicial.
      this.music.step = 0;
      this.music.nextTime = this.ctx.currentTime + 0.12;
      this.music.timer = window.setInterval(() => this.musicTick(), 60);
    },

    musicStop() {
      if (!this.music || !this.music.timer) return;
      window.clearInterval(this.music.timer);
      this.music.timer = 0;
      this.music.playing = false;
    },

    // Voz sostenida con filtro: el fondo grave de cada escena.
    musicPad(freq, at, dur, vol, type, cutoff, layer) {
      if (!this.ctx || !this.master) return;
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();
      osc.type = type || 'sawtooth';
      osc.frequency.value = freq;
      filter.type = 'lowpass';
      const tunedCutoff = (this.music.activePreset && this.music.activePreset.cutoff) || cutoff || 520;
      filter.frequency.setValueAtTime(tunedCutoff, at);
      filter.frequency.linearRampToValueAtTime(Math.max(120, tunedCutoff * .45), at + dur);
      filter.Q.value = 3;
      gain.gain.setValueAtTime(0.0001, at);
      gain.gain.exponentialRampToValueAtTime(this.musicLayerVolume(layer || 'bass', vol), at + Math.min(.6, dur * .35));
      gain.gain.exponentialRampToValueAtTime(0.0001, at + dur);
      osc.connect(filter); filter.connect(gain); gain.connect(this.music.bus || this.master);
      osc.start(at); osc.stop(at + dur + 0.05);
    },

    // Nota corta: el motivo que se repite.
    musicPluck(freq, at, dur, vol, type, layer) {
      if (!this.ctx || !this.master) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type || 'triangle';
      osc.frequency.setValueAtTime(freq, at);
      gain.gain.setValueAtTime(0.0001, at);
      gain.gain.exponentialRampToValueAtTime(this.musicLayerVolume(layer || 'arp', vol), at + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + dur);
      osc.connect(gain); gain.connect(this.music.bus || this.master);
      osc.start(at); osc.stop(at + dur + 0.03);
    },

    // Golpe grave: el pulso que marca el ritmo.
    musicPulse(freq, at, vol, layer) {
      if (!this.ctx || !this.master) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, at);
      osc.frequency.exponentialRampToValueAtTime(Math.max(28, freq * 0.45), at + 0.13);
      gain.gain.setValueAtTime(this.musicLayerVolume(layer || 'bass', vol), at);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.2);
      osc.connect(gain); gain.connect(this.music.bus || this.master);
      osc.start(at); osc.stop(at + 0.24);
    },

    // Percusion de ruido: el filo del organo.
    musicHit(at, vol, cutoff) {
      if (!this.ctx || !this.master || !this.noiseBuffer) return;
      const src = this.ctx.createBufferSource();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();
      src.buffer = this.noiseBuffer;
      filter.type = 'bandpass';
      filter.frequency.value = cutoff || 1400;
      filter.Q.value = 1.1;
      const profile = this.music.activePreset;
      gain.gain.setValueAtTime(this.musicLayerVolume('perc', vol * (profile ? 1 + profile.tension / 400 : 1)), at);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.14);
      src.connect(filter); filter.connect(gain); gain.connect(this.music.bus || this.master);
      src.start(at); src.stop(at + 0.16);
    },

     musicPartBroken() {
       if (!this.music) return;
       this.music.partBroken = true;
       if (this.music.filter && this.ctx) { try { this.music.filter.frequency.setTargetAtTime(360, this.ctx.currentTime, 0.4); } catch (e) { /* nada */ } }
     },
     musicBossHalf() {
       if (!this.music) return;
       this.music.halfHealth = true;
     },
     /* Intensidad por fase del jefe: 1 F1, 2 F2, 3 F3. Solo cambia la mezcla
        (filtro, contrapulso y arpegio); el bucle de 64 pasos no se toca. */
     musicPhase(value) {
       if (!this.music) return 1;
       const phase = Math.max(1, Math.min(3, Math.round(Number(value) || 1)));
       this.music.phaseIntensity = phase;
       return phase;
     },
     musicShipLow(on) {
       if (!this.music) return;
       this.music.shipLow = !!on;
     },
     cancelSilence() {
       if (!this.music) return;
       this.music.silenceActive = false;
       this.music.silenceRemaining = 0;
       this.music.silenceHeartbeat = 0;
       if (this.music.silenceTimer) { clearInterval(this.music.silenceTimer); this.music.silenceTimer = null; }
       if (this.music.silenceTimeout) { clearTimeout(this.music.silenceTimeout); this.music.silenceTimeout = null; }
     },
     musicSilence(duration) {
       if (!this.music) return;
       this.cancelSilence();
       this.stopExternalTrack(0.35);
       const dur = Math.max(10, Number(duration) || 12);
       this.music.silenceActive = true;
       this.music.silenceBeat = this.musicBeat(2, 'jefe-10');
       this.music.silenceRemaining = dur;
       this.music.silenceTotal = dur;
       this.music.silenceHeartbeat = 0;
       this.music.silenceScene = this.music.scene || 'jefe-10';
       this.music.focusLock = false;
       this.musicStop();
     },
     updateSilence(dt) {
       if (!this.music || !this.music.silenceActive) return;
       const step = Math.max(0, Number(dt) || 0);
       this.music.silenceRemaining = Math.max(0, this.music.silenceRemaining - step);
       this.music.silenceHeartbeat += step;
       const beat = Math.max(0.1, Number(this.music.silenceBeat) || this.musicBeat(2, 'jefe-10'));
       while (this.music.silenceHeartbeat >= beat) {
         this.music.silenceHeartbeat -= beat;
         if (!this.muted) this.tone(42, 40, 0.18, 'sine', 0.06);
       }
       if (this.music.silenceRemaining <= 0) {
         this.finishSilence();
       }
     },
     finishSilence() {
       if (!this.music || !this.music.silenceActive) return;
       this.music.silenceActive = false;
       const restore = this.music.silenceScene || 'jefe-10';
       this.music.silenceScene = null;
       this.music.silenceRemaining = 0;
       this.music.silenceHeartbeat = 0;
       this.music.focusLock = false;
       this.music.scene = null;
       this.musicScene(restore);
       if (NK.save && Array.isArray(NK.save.data.loreLogs) && !NK.save.data.loreLogs.includes('quiet')) {
         NK.save.data.loreLogs.push('quiet');
         NK.save.persist();
       }
     },
     musicSilenceUpdate(dt) { this.updateSilence(dt); },
     /* Estado del SILENCIO para la senal visual: aviso para quien juega sin
        sonido. beat va de 0 a 1 una vez por latido. */
     silenceInfo() {
       if (!this.music || !this.music.silenceActive) return { active: false, beat: 0, remaining: 0, total: 0 };
       const total = Math.max(0.1, Number(this.music.silenceTotal) || 12);
       return {
         active: true,
         beat: Math.max(0, Math.min(1, (Number(this.music.silenceHeartbeat) || 0) / (Number(this.music.silenceBeat) || this.musicBeat(2, 'jefe-10')))),
         remaining: Math.max(0, Number(this.music.silenceRemaining) || 0),
         total: total,
       };
     },

     stopTheme() {
       this.cancelSilence();
       this.stopExternalTrack(0.3);
       if (this.music) { this.music.scene = null; }
       this.musicStop();
       if (this.music && this.music.bus && this.ctx) {
         try {
           const at = this.ctx.currentTime;
           this.music.bus.gain.cancelScheduledValues(at);
           this.music.bus.gain.setValueAtTime(Math.max(0.0001, this.music.bus.gain.value), at);
           this.music.bus.gain.exponentialRampToValueAtTime(0.0001, at + 0.3);
         } catch (e) { /* nada */ }
       }
     },
     playTheme(name) { this.musicScene(name); },
     tonalShift() { return genomeTonalShift(); },
    musicTick() {
      if (!this.ctx || this.muted || !this.music.scene || this.music.silenceActive) return;
      const scene = MUSIC_SCENES[this.music.scene];
      if (!scene) return;
      const now = this.ctx.currentTime;
      // El tempo no salta: glidea al nuevo durante un segundo y medio.
      this.music.bpm += (this.music.targetBpm - this.music.bpm) * 0.09;
      // Si hay una pista externa (Google Flow / AI Music) sonando, se mantiene
      // el pulso BPM para el fondo reactivo pero no se solapan notas synth.
      if (this.music.externalActive) return;
      const stepDur = 60 / Math.max(30, this.music.bpm) / 2;
      // Los buses de las escenas que ya se apagaron se desconectan.
      const keep = [];
      for (const entry of this.music.buses) {
        if (entry.until > now) keep.push(entry);
        else { try { entry.bus.disconnect(); } catch (e) { /* ya suelto */ } }
      }
      this.music.buses = keep;
      // TALADRO: el filtro se cierra a medida que avanza la escena.
      if (this.music.filter) {
        if (this.music.shipLow) {
          this.music.filter.frequency.setTargetAtTime(260, now, 0.4);
        } else if (this.music.partBroken) {
          this.music.filter.frequency.setTargetAtTime(this.music.activePreset ? this.music.activePreset.cutoff * .68 : 360, now, 0.5);
        } else if (scene.filterClose) {
          const target = Math.max(170, 520 - this.music.step * 5);
          this.music.filter.frequency.setTargetAtTime(target, now, 0.5);
        } else {
          // La fase abre el filtro: F1 520 Hz, F2 650 Hz, F3 780 Hz + modulacion sutil por Combo Meter.
          const cutoff = (this.music.activePreset && this.music.activePreset.cutoff) || 520;
          const comboBoost = Math.min(0.28, (Number(NK.state && NK.state.combo) || 0) * 0.008);
          this.music.comboTension = comboBoost;
          const target = cutoff * (1 + ((this.music.phaseIntensity || 1) - 1) * .25 + comboBoost);
          this.music.filter.frequency.setTargetAtTime(target, now, 0.8);
        }
      }
      let guard = 0;
      while (this.music.nextTime < now + 0.4 && guard++ < 32) {
        this.musicSchedule(scene, this.music.step, this.music.nextTime);
        this.music.step = (this.music.step + 1) % 64;
        this.music.nextTime += stepDur;
      }
    },

    musicSchedule(scene, step, at) {
      if (!scene) return;
      const H = musicNote;
      const s = step % 16;
      const bar = Math.floor(step / 16);
      const stepDur = 60 / Math.max(30, this.music.bpm) / 2;
      const norm = (value, length) => ((value % length) + length) % length;
      const intensity = Math.max(1, Math.min(3, this.music.phaseIntensity || 1));

      // Fondo sostenido: se renueva cada compas, o cada dos si la escena respira.
      if (scene.pad && s === 0 && bar % (scene.padEvery || 1) === 0) {
        for (const note of scene.pad) {
          this.musicPad(H(note), at, scene.padDur || 3.6, scene.padVol || 0.045, scene.padType || 'sawtooth', scene.padCut || 460, 'drone');
        }
      }
      // Bajo: puede ascender o descender por compas.
      if (scene.bass && s % (scene.bassEvery || 2) === 0) {
        const dir = scene.descend ? -1 : (scene.ascend ? 1 : 0);
        const index = norm(bar * dir, scene.bass.length);
        this.musicPad(H(scene.bass[index]), at, scene.bassDur || 0.42, scene.bassVol || 0.08, 'triangle', scene.bassCut || 300, 'bass');
      }
      // Pulso grave: el latido de la camara.
      if (scene.pulse && s % (scene.pulseEvery || 4) === 0) {
        this.musicPulse(H(scene.pulse), at, scene.pulseVol || 0.09);
      }
      // Intensidad por fase: contrapulso y arpegio se suman encima del mismo
      // bucle de 64 pasos, sin reemplazar ninguna voz existente.
      if (intensity >= 2 && scene.bass) {
        if (s % (intensity >= 3 ? 2 : 4) === 2) {
          const note = scene.bass[norm(bar, scene.bass.length)];
          this.musicPluck(H(note) * (intensity >= 3 ? 1.5 : 1.335), at, .10, .014 + intensity * .004, 'triangle');
        }
        if (scene.pulse && s % (scene.pulseEvery || 4) === Math.floor((scene.pulseEvery || 4) / 2)) {
          this.musicPulse(H(scene.pulse) * 1.5, at, (scene.pulseVol || .09) * .45);
        }
      }
      if (intensity >= 3 && scene.motif && s % 4 === 3) {
        const note = scene.motif[(step + 2) % scene.motif.length];
        this.musicPluck(H(note) * 2, at, .06, .008, 'square');
      }
      // Percusion de ruido: el filo del organo. Se apaga al romper la pieza.
      if (scene.hit && !this.music.partBroken && s % (scene.hitEvery || 4) === 0) {
        this.musicHit(at, scene.hitVol || 0.06, scene.hitCut || 1500);
      }
      // Contrapulso al 50% de vida del organo.
      if (this.music.halfHealth && s % 4 === 0) {
        this.musicPluck(musicNote('C5'), at, .08, .022, 'triangle');
      }
      // Latido con la nave baja.
      if (this.music.shipLow && s % 4 === 0) {
        this.musicPulse(musicNote('A1'), at, .12);
      }
      // Motivo: la frase que se repite. Puede rotar en cada compas y entrar
      // anticipada, un paso antes de donde el oyente la espera.
      if (scene.motif && scene.motifEvery) {
        const offset = scene.anticipate ? scene.motifEvery - 1 : 0;
        const slot = Math.floor(step / scene.motifEvery);
        // Silencios dentro de la frase: la melodica respira y no es un bip.
        const rests = scene.motifRest;
        const plays = !rests || rests[slot % rests.length] !== 0;
        if (s % scene.motifEvery === offset && plays) {
          // La frase avanza nota a nota y se desplaza en cada frase: el motivo
          // se mueve y no se repite como un bip constante.
          const phrase = Math.floor(step / (scene.motifEvery * (scene.motifSteps || scene.motif.length)));
          const index = norm(phrase * (scene.phraseShift || 0) + slot * (scene.stepShift || scene.shift || 0), scene.motif.length);
          const note = scene.motif[index];
          const dur = scene.motifDur || 0.16;
          this.musicPluck(H(note), at, dur, scene.motifVol || 0.034, scene.motifType || 'square');
          // Canon: la misma frase entra otra vez, mas tarde y mas baja.
          if (scene.canon) {
            this.musicPluck(H(note), at + scene.canon[0] * stepDur, dur * 1.3, scene.canon[1], scene.motifType || 'square');
          }
          // Eco: el organo devuelve su propia musica.
          if (scene.echo) {
            this.musicPluck(H(note), at + scene.echo[0] * stepDur, 0.09, scene.echo[1], 'square');
          }
        }
      }
      // Campana: el detalle metalico.
      if (scene.bell && s % (scene.bellEvery || 8) === 0) {
        const note = scene.bell[norm(Math.floor(step / (scene.bellEvery || 8)), scene.bell.length)];
        this.musicPluck(H(note), at, 0.7, 0.04, 'sine');
      }
    },
  };

  /* ---------------- estado global ---------------- */
  NK.resetBuffs = function () {
    const buffs = NK.state.buffs;
    for (const key of Object.keys(buffs)) buffs[key] = 0;
    for (const key of Object.keys(NK.state.buffRanks)) NK.state.buffRanks[key] = 0;
  };

  NK.state = {
    mode: 'menu',
    W: 0,
    H: 0,
    viewW: 0,
    viewH: 0,
    camX: 0,
    DPR: 1,
    canvas: null,
    ctx: null,
    bgCanvas: null,
    stars: [],
    time: 0,
    lastTime: 0,

    shipKey: 'vega',
    ship: NK.SHIPS.vega,
    difficulty: 'contencion',
    diff: NK.DIFFICULTIES.contencion,
    runMode: 'campana',
    chainTier: 'contenida',
    chainHits: 0,
    chainIndex: 0,
    chainTimer: 0,
    chainGuardians: [],

    score: 0,
    threat: 0,
    cycle: 1,
    nodeIndex: 0,
    lives: 3,
    lifeSlots: 3,
    maxShield: 2,

    // F1 co-op: indice 0 es siempre el piloto local. Los accesos legacy
    // state.player.x siguen apuntando a ese indice para no alterar el modo solo.
    player: null,
    playerInputs: [],
    enemies: [],
    bullets: [],
    enemyBullets: [],
    powerups: [],
    activeRelics: [],
    pendingRelicKey: null,
    relicVictoryPending: false,
    relicVictoryTimer: 0,
    relicGeminiCounter: 0,
    relicGrazeRemainder: 0,
    activeSynergies: [],
    particles: [],
    effects: [],
    texts: [],
    beams: [],
    bossBeams: [],
    calibrationLines: [],
    bossCysts: [],
    signalMarks: [],
    bossRocks: [],
    bossScars: [],
    bossHooks: [],
    bossWalls: [],
    bossTentacles: [],
    hazard: { lanes: [], strips: [] },
    shockwaves: [],
    singularities: [],
    arcs: [],
    decoy: null,
    decoyTwin: null,
    decoyAimStep: 0,
    mucusCooldown: 0,
    nacreCharges: 0,
    threadTimer: 0,
    sentryTimer: 0,
    broodKills: 0,
    synapseKills: 0,
    bossCadenceTimer: 0,
    graze: 0,
    focus: false,
    focusTouch: false,
    focusToggleLatch: false,
    safeTime: 0,
    sealBroken: false,
    grazeFlash: 0,
    purgeReady: false,
    lastDamageSource: 'contacto',
    lastDamageDetail: null,
    // Memoria de ECO (Paso 4): patron que mato al piloto en ESTA incursion.
    // Vive solo en memoria; nunca se guarda en localStorage.
    deathPattern: null,
    deathDetail: null,
    dodgeHabit: 0,
    dodgeHabitRun: 0,
    focusTime: 0,
    countermeasures: { bait: false, blindNode: null },
    reopenedNodes: [],

    buffs: {
      rapid: 0, triple: 0, prism: 0, pierce: 0,
      unstable: 0,
      aim: 0, drone: 0, laser: 0, chain: 0,
      magnet: 0, mirror: 0, overdrive: 0, homing: 0, slow: 0,
      echo: 0, mycelium: 0,
      knot: 0, mucus: 0, decoy: 0, branchia: 0, thread: 0,
      nacre: 0, sentry: 0, brood: 0, oracleStep: 0, synapse: 0,
    },
    buffRanks: { triple: 0, pierce: 0, prism: 0, drone: 0, chain: 0, mirror: 0, overdrive: 0, echo: 0, mycelium: 0,
      mucus: 0, decoy: 0, branchia: 0, thread: 0, nacre: 0, sentry: 0, brood: 0, synapse: 0 },
    myceliumTimer: 0,
    echoFireCounter: 0,
    overdriveFireCounter: 0,

    boss: null,
    bossIntroTimer: 0,
    bossDefeatTimer: 0,
    bossActive: false,
    miniboss: null,
    minibossPending: null,
    minibossesDone: [],
    pendingRoute: null,
    activeRoute: null,
    routeHistory: [],
    runBrokenParts: [],
    runHits: 0,
    runPowerupsCollected: 0,
    runBossHits: {},
    runScoreChainBreaks: 0,
    leviathanMemory: null,
    rescueUsed: false,

    spawnTimer: 0,
    fireTimer: 0,
    missileTimer: 0,
    droneFire: 0,
    laserTimer: 0,
    novaTimer: 0,
    prismTimer: 0,
    uid: 1,
    invuln: 0,
    shake: 0,
    flash: 0,
    hudTimer: 0,
    elapsed: 0,
    slowFactor: 1,
    hitstop: 0,
    bossDeathSlow: 0,
    particleCap: NK.JUICE ? NK.JUICE.particleCap : 520,

    keys: Object.create(null),
    touch: { active: false, thumb: false, x: 0, y: 0, dedoX: 0, dedoY: 0, naveX: 0, naveY: 0, targetX: 0, targetY: 0 },
    // El mando nunca escribe sobre keys: asi puede convivir con teclado, raton
    // y tactil sin borrar una pulsacion que sigue activa.
    gamepad: { connected: false, index: null, left: false, right: false, up: false, down: false, fire: false, focus: false },
    dodgeTap: false,
    dodgeCooldown: 0,

    runScrap: 0,
    scrapRemainder: 0,
    metaUpgrades: { cadence: 0, navigation: 0, salvage: 0 },
    runStart: 0,
    lastRun: null,
    lastRecordBeat: false,
    echoSource: null,
    echoCapture: [],
    echoCaptureTimer: 0,
    witnessBuffer: [],
    witnessTimer: 0,
    witness: null,
    krakenNote: '',
    echoEvent: null,
    echoActor: null,
  };

  NK.players = {
    local() {
      const list = NK.state.player;
      return Array.isArray(list) ? (list[0] || null) : list;
    },
    list() {
      const list = NK.state.player;
      return Array.isArray(list) ? list : (list ? [list] : []);
    },
    alive() {
      return this.list().filter((player) => player && player.alive !== false && player.hp !== 0);
    },
    target(x, y) {
      const alive = this.alive();
      if (!alive.length) return this.local();
      let best = alive[0];
      let bestDist = Infinity;
      for (const player of alive) {
        const d = (Number.isFinite(x) && Number.isFinite(y)) ? NK.utils.dist2(x, y, player.x, player.y) : 0;
        if (d < bestDist) { bestDist = d; best = player; }
      }
      return best;
    },
    attachLegacyAliases(list) {
      const players = list || [];
      const fields = ['x', 'y', 'vx', 'vy', 'r', 'shield', 'thruster', 'dodgeTime', 'dodgeX', 'dodgeY', 'hp', 'maxHp', 'alive'];
      for (const field of fields) {
        if (Object.prototype.hasOwnProperty.call(players, field)) continue;
        Object.defineProperty(players, field, {
          configurable: true,
          enumerable: false,
          get() { return players[0] ? players[0][field] : undefined; },
          set(value) { if (players[0]) players[0][field] = value; },
        });
      }
      return players;
    },
    setInput(index, input) {
      const i = Math.max(0, Number(index) || 0);
      NK.state.playerInputs[i] = Object.assign({ moveX: 0, moveY: 0, fire: false, focus: false, dash: false }, input || {});
      const player = this.list()[i];
      if (player) player.input = NK.state.playerInputs[i];
    },
  };

  /* Memoria de ECO (RUTA 2, Paso 4). El fantasma solo puede aparecer:
     - fuera de ABISMO (clave interna 'maximo'),
     - durante la incursion en la que murio el piloto,
     - para el patron mas reciente que lo mato,
     - en los ultimos 0.35 s antes de que el ataque se ejecute.
     La funcion es pura para poder probarla sin canvas. */
  const GHOST_LEAD_TIME = 0.35;
  NK.ecoMemory = {
    leadTime: GHOST_LEAD_TIME,
    patternType(source, detail) {
      if (!NK.bosses || typeof NK.bosses.replaySpecFor !== 'function') return null;
      const spec = NK.bosses.replaySpecFor(source || 'contacto', detail || null);
      return spec && spec.type ? spec.type : null;
    },
    ghostActive(opts) {
      const options = opts || {};
      if (options.diffKey === 'maximo') return false;
      if (!options.pattern) return false;
      if (options.mode && options.mode !== 'playing') return false;
      if (!options.tellType) return false;
      const expected = this.patternType(options.pattern, options.patternDetail);
      if (!expected || options.tellType !== expected) return false;
      const remaining = Number(options.tellTimer);
      return remaining > 0 && remaining <= GHOST_LEAD_TIME;
    },
  };

  /* Vector del genoma a partir de una muestra en curso o cerrada. Lo usan
     finish() y snapshot(), para que la lectura en vivo y la archivada sean
     exactamente el mismo dato. */
  function genomeVectorFromRun(run, st, cause, node) {
    const zones = run.zones;
    let zone = 0;
    for (let i = 1; i < zones.length; i++) if (zones[i] > zones[zone]) zone = i;
    const powerKeys = Object.keys(run.powers).sort();
    const routes = Array.isArray(st.routeHistory) ? st.routeHistory.map((entry) => entry && entry.route).filter(Boolean) : [];
    const samples = Math.max(1, run.samples);
    return NK.genome.normalize([
      1,
      zone,
      Math.round((1 - run.edgeTotal / samples) * 255),
      Math.round(run.firing / samples * 255),
      Math.round(run.focus / samples * 255),
      powerKeys.length,
      powerKeys[0] ? genomeHash(powerKeys[0]) : 0,
      powerKeys.length > 1 ? genomeHash(powerKeys.slice(1).join('|')) : 0,
      routes.length ? genomeHash(routes.join('|')) : 0,
      routes.length,
      Math.round(node / Math.max(1, NK.BOSSES.length) * 255),
      genomeHash(cause),
    ]);
  }

  NK.genome = {
    normalize(vector) {
      const values = Array.isArray(vector) ? vector.slice(0, GENOME_VECTOR_SIZE) : [];
      while (values.length < GENOME_VECTOR_SIZE) values.push(0);
      return values.map(genomeByte);
    },
    active: null,
    current() {
      const archive = NK.save && NK.save.data && NK.save.data.genomeArchive;
      if (!archive) return null;
      const valid = (vector) => Array.isArray(vector) && vector.length === GENOME_VECTOR_SIZE
        && vector.every((entry) => Number.isFinite(entry) && entry >= 0 && entry <= 255);
      if (archive.active && valid(archive.active.vector)) return archive.active.vector.slice();
      const runs = Array.isArray(archive.runs) ? archive.runs : [];
      for (let i = runs.length - 1; i >= 0; i--) if (runs[i] && valid(runs[i].vector)) return runs[i].vector.slice();
      return null;
    },
    /* Paso 7: en ABISMO KRAKEN arranca con TODO lo que ha leido de ti, no con
       la ultima incursion. Resume el archivo: la celda dominante manda, los
       rasgos continuos se promedian y los hashes toman la lectura mas reciente. */
    aggregate() {
      const archive = NK.save && NK.save.data && NK.save.data.genomeArchive;
      if (!archive) return null;
      const valid = (vector) => Array.isArray(vector) && vector.length === GENOME_VECTOR_SIZE
        && vector.every((entry) => Number.isFinite(entry) && entry >= 0 && entry <= 255);
      const runs = (Array.isArray(archive.runs) ? archive.runs : []).filter((run) => run && valid(run.vector));
      // Sin historial no hay genoma que acumular: el llamador decide el
      // fallback neutro (la zona negada cae en el carril central).
      if (!runs.length) return null;
      const vector = [];
      const recent = runs.length ? runs[runs.length - 1].vector : null;
      const summary = archive.summary && Array.isArray(archive.summary.zones) ? archive.summary.zones : null;
      const zoneTotal = summary ? summary.reduce((sum, value) => sum + (Number(value) || 0), 0) : 0;
      let zone = 0;
      if (summary && zoneTotal > 0) {
        for (let i = 1; i < summary.length; i++) if ((Number(summary[i]) || 0) > (Number(summary[zone]) || 0)) zone = i;
      } else if (recent) {
        zone = Math.min(8, Math.max(0, Math.round(recent[1])));
      }
      const mean = (index) => runs.length
        ? Math.round(runs.reduce((sum, run) => sum + (Number(run.vector[index]) || 0), 0) / runs.length)
        : 0;
      for (let i = 0; i < GENOME_VECTOR_SIZE; i++) {
        if (i === 1) vector.push(zone);
        else if (i >= 2 && i <= 4) vector.push(runs.length ? mean(i) : 0);
        else if (i === 5) vector.push(runs.length ? Math.max.apply(null, runs.map((run) => Number(run.vector[5]) || 0)) : 0);
        else vector.push(recent ? Number(recent[i]) || 0 : 0);
      }
      vector[0] = 1;
      // Peso de la celda dominante: proporcion real del archivo. Si no hay
      // resumen, se usa el valor conservador del archivo.
      const zoneScore = zoneTotal > 0
        ? Math.max(0, Math.min(1, (Number(summary[zone]) || 0) / zoneTotal))
        : (runs.length ? GENOME_ARCHIVE_ZONE_SCORE : null);
      return { vector: this.normalize(vector), zoneScore };
    },
    exportText() {
      const vector = this.current();
      if (!vector) return '';
      const payload = vector.map((value) => genomeByte(value).toString(16).padStart(2, '0')).join('').toUpperCase();
      const checksum = vector.reduce((sum, value) => sum + genomeByte(value), 0) & 255;
      return 'ECO1-' + payload + '-' + checksum.toString(16).padStart(2, '0').toUpperCase();
    },
    importText(text) {
      const match = /^ECO1-([0-9A-F]{24})-([0-9A-F]{2})$/i.exec(String(text || '').trim());
      if (!match) return { ok: false, reason: 'formato' };
      const vector = [];
      for (let i = 0; i < match[1].length; i += 2) vector.push(parseInt(match[1].slice(i, i + 2), 16));
      if (vector.length !== GENOME_VECTOR_SIZE || vector.some((value) => !Number.isInteger(value) || value < 0 || value > 255)
        || vector[0] !== 1 || vector[1] > 8 || vector[5] > GENOME_POWER_KEYS.length
        || parseInt(match[2], 16) !== (vector.reduce((sum, value) => sum + value, 0) & 255)) {
        return { ok: false, reason: 'integridad' };
      }
      const archive = sanitizeGenomeArchive(NK.save.data.genomeArchive);
      archive.active = { vector, imported: true };
      NK.save.data.genomeArchive = archive;
      NK.save.persist();
      return { ok: true, vector: vector.slice() };
    },
    observe(dt) {
      const st = NK.state;
      if (st.mode !== 'playing' || !st.player || !st.W || !st.H) return;
      if (!this.active || this.active.runStart !== st.runStart) {
        this.active = {
          runStart: st.runStart, zones: Array(9).fill(0), samples: 0, seconds: 0,
          edgeTotal: 0, firing: 0, focus: 0, powers: Object.create(null),
        };
      }
      const run = this.active;
      const col = Math.min(2, Math.max(0, Math.floor(st.player.x / st.W * 3)));
      const row = Math.min(2, Math.max(0, Math.floor(st.player.y / st.H * 3)));
      run.zones[row * 3 + col] += 1;
      run.samples += 1;
      run.seconds += Number.isFinite(dt) && dt > 0 ? Math.min(dt, 0.25) : 1 / 60;
      const edge = Math.min(st.player.x, st.W - st.player.x, st.player.y, st.H - st.player.y);
      run.edgeTotal += Math.max(0, Math.min(1, edge / Math.max(1, Math.min(st.W / 2, st.H / 2))));
      if (NK.input && NK.input.isFiring && NK.input.isFiring()) run.firing += 1;
      if (NK.input && NK.input.isFocus && NK.input.isFocus()) run.focus += 1;
      for (const key of GENOME_POWER_KEYS) {
        if ((st.buffs && st.buffs[key] > 0) || (st.buffRanks && st.buffRanks[key] > 0)) run.powers[key] = true;
      }
    },
    /* Muestra parcial de la incursion en curso, sin cerrar ni archivar nada.
       Por debajo del minimo no hay lectura: la posicion de arranque no es un
       habito. */
    snapshot() {
      const st = NK.state;
      const run = this.active;
      if (!st || !run || run.seconds < GENOME_MIN_SECONDS) return null;
      return genomeVectorFromRun(run, st, 'en curso', Math.max(0, Number(st.nodeIndex) || 0));
    },
    /* Cuanto pesa la celda dominante en la muestra viva (0..1). El archivo no
       guarda el conteo por celda: para el se usa GENOME_ARCHIVE_ZONE_SCORE. */
    zoneShare() {
      const run = this.active;
      if (!run || !run.samples) return null;
      let top = 0;
      for (const count of run.zones) if (count > top) top = count;
      return top / run.samples;
    },
    finish(lastRun, captured) {
      const st = NK.state;
      const run = captured || this.active;
      if (!run) return false;
      const victory = !!(lastRun && lastRun.victory);
      const cause = victory ? 'victoria' : String(st.lastDamageSource || 'contacto');
      const node = Math.max(0, Number(lastRun && lastRun.node) || Number(st.nodeIndex) || 0);
      const vector = genomeVectorFromRun(run, st, cause, node);
      const zone = vector[1];
      if (NK.save && NK.save.data) {
        const archive = sanitizeGenomeArchive(NK.save.data.genomeArchive);
        archive.runs.push({ vector, victory, cause, attack: (NK.bosses ? NK.bosses.readPlayer().attack : null) });
        archive.runs = archive.runs.slice(-GENOME_LIMIT);
        archive.active = null;
        archive.summary.total += 1;
        if (victory) archive.summary.victories += 1;
        archive.summary.zones[zone] += 1;
        archive.summary.causes[cause] = (archive.summary.causes[cause] || 0) + 1;
        NK.save.data.genomeArchive = archive;
        NK.save.persist();
      }
      if (this.active === run) this.active = null;
      return true;
    },
  };

  /* ---------------- LECTURA DE KRAKEN ---------------- */
  /* Unica fuente de verdad: puntua los cinco rasgos del genoma, los ordena y
     les asigna su anticuerpo. La nota de la pantalla y los anticuerpos del
     jefe salen de aqui, asi no pueden discrepar. */
  const READING_ZONES = [
    'el tercio superior izquierdo', 'el tercio superior', 'el tercio superior derecho',
    'el tercio izquierdo', 'el centro', 'el tercio derecho',
    'el tercio inferior izquierdo', 'el tercio inferior', 'el tercio inferior derecho',
  ];
  const READING_TRAITS = [
    { id: 'zone', antibody: 'roots', antibodyLabel: 'raices que cierran ese carril' },
    { id: 'edge', antibody: 'edge', label: 'te pegas a los bordes', antibodyLabel: 'barrido de borde' },
    { id: 'fire', antibody: 'volley', label: 'disparas sin parar', antibodyLabel: 'rafaga que castiga la quietud' },
    { id: 'focus', antibody: 'pulse', label: 'te concentras para esquivar', antibodyLabel: 'pulso que lo contrarresta' },
    { id: 'power', antibody: 'pulse', label: 'usas siempre el mismo poder', antibodyLabel: 'pulso que lo contrarresta' },
  ];

  /* zoneScore: peso de la celda dominante en la muestra viva. Sin el (archivo)
     se usa GENOME_ARCHIVE_ZONE_SCORE. */
  function readingRank(vector, zoneScore) {
    if (!Array.isArray(vector) || vector.length < 12) return [];
    const zone = Math.min(8, Math.max(0, Math.round(Number(vector[1]) || 0)));
    const zoneValue = Number.isFinite(zoneScore)
      ? Math.max(0, Math.min(1, zoneScore))
      : GENOME_ARCHIVE_ZONE_SCORE;
    const powers = Number(vector[5]) || 0;
    const score = {
      zone: zoneValue,
      edge: (Number(vector[2]) || 0) / 255,
      fire: (Number(vector[3]) || 0) / 255,
      focus: (Number(vector[4]) || 0) / 255,
      power: powers === 1 ? .8 : (powers === 2 ? .55 : 0),
    };
    return READING_TRAITS.map((trait, order) => ({
      id: trait.id,
      key: trait.id === 'zone' ? 'zone:' + zone : trait.id,
      order: order,
      score: score[trait.id],
      label: trait.id === 'zone' ? 'vives en ' + READING_ZONES[zone] : trait.label,
      antibody: trait.antibody,
      antibodyLabel: trait.antibodyLabel,
    })).sort((a, b) => b.score - a.score || a.order - b.order);
  }

  /* Dos rasgos para la nota: el mas fuerte y el siguiente si tiene senal. */
  function readingTraits(vector, zoneScore) {
    const ranked = readingRank(vector, zoneScore);
    if (!ranked.length) return [];
    const traits = [ranked[0]];
    if (ranked[1] && ranked[1].score >= .3) traits.push(ranked[1]);
    return traits;
  }

  /* Anticuerpos en orden de fuerza, sin repetir familia. Los usa el jefe. */
  function readingAntibodies(vector, zoneScore, limit) {
    const ranked = readingRank(vector, zoneScore);
    const max = Math.max(0, Math.min(3, Number.isFinite(limit) ? Math.round(limit) : 3));
    const out = [];
    for (const trait of ranked) {
      if (out.length >= max) break;
      if (out.indexOf(trait.antibody) < 0) out.push(trait.antibody);
    }
    return out;
  }

  function readingLine(vector, zoneScore, limit) {
    const traits = readingTraits(vector, zoneScore);
    if (!traits.length) return '';
    const labels = traits.map((trait) => trait.label.toUpperCase());
    const maxAntibodies = Number.isFinite(limit) ? Math.max(0, Math.round(limit)) : 3;
    if (maxAntibodies <= 0) {
      return 'KRAKEN ANOTO: ' + labels.join(' Y ') + '.';
    }
    const antibodies = [];
    for (const trait of traits) {
      const label = trait.antibodyLabel.toUpperCase();
      if (antibodies.indexOf(label) < 0) antibodies.push(label);
    }
    const shownAntibodies = antibodies.slice(0, maxAntibodies);
    return 'KRAKEN ANOTO: ' + labels.join(' Y ') + '. ANTICUERPO' + (shownAntibodies.length > 1 ? 'S' : '') + ': ' + shownAntibodies.join(', ') + '.';
  }

  NK.reading = {
    zones: READING_ZONES.slice(),
    rank: readingRank,
    traits: readingTraits,
    antibodies: readingAntibodies,
    line: readingLine,
    /* Lectura de la incursion en curso. Sin muestra suficiente no hay nota:
       KRAKEN no lee la posicion de arranque como si fuera un habito. */
    vector() {
      return NK.genome && NK.genome.snapshot ? NK.genome.snapshot() : null;
    },
    zoneScore() {
      return NK.genome && NK.genome.zoneShare ? NK.genome.zoneShare() : null;
    },
    lineNow() { return readingLine(this.vector(), this.zoneScore(), NK.state.diff ? NK.state.diff.antibodyCount : 3); },
    liveLine() {
      const live = NK.genome && NK.genome.snapshot ? NK.genome.snapshot() : null;
      return live ? readingLine(live, this.zoneScore(), NK.state.diff ? NK.state.diff.antibodyCount : 3) : '';
    },
    /* Acumulado de todas las incursiones archivadas, para el Codice. */
    accumulated() {
      const archive = (NK.save && NK.save.data && NK.save.data.genomeArchive) || {};
      const runs = Array.isArray(archive.runs) ? archive.runs : [];
      const counts = Object.create(null);
      let samples = 0;
      for (const run of runs) {
        const traits = readingTraits(run && run.vector);
        if (!traits.length) continue;
        samples += 1;
        for (const trait of traits) {
          const entry = counts[trait.key] || (counts[trait.key] = { key: trait.key, label: trait.label, antibody: trait.antibody, antibodyLabel: trait.antibodyLabel, count: 0 });
          entry.count += 1;
        }
      }
      const list = Object.keys(counts).map((key) => counts[key])
        .sort((a, b) => b.count - a.count || (a.key.indexOf('zone:') === 0 ? -1 : 1));
      return { samples: samples, total: runs.length, traits: list.slice(0, 3) };
    },
  };

  // La propiedad conserva su uso normal y archiva al cierre de la incursion.
  // En modo normal espera la ventana de rescate antes de confirmar una derrota.
  let lastRunValue = NK.state.lastRun;
  let genomeFinishSerial = 0;
  Object.defineProperty(NK.state, 'lastRun', {
    configurable: true,
    enumerable: true,
    get() { return lastRunValue; },
    set(value) {
      lastRunValue = value;
      genomeFinishSerial += 1;
      const finishSerial = genomeFinishSerial;
      if (!value || !NK.genome.active) return;
      const run = NK.genome.active;
      if (value.victory) {
        NK.genome.finish(value, run);
      } else {
        const delay = NK.state.diff && NK.state.diff.oneLife ? 0 : 12000;
        setTimeout(() => {
          if (finishSerial !== genomeFinishSerial) return;
          if (NK.state.mode === 'over' && (!NK.state.diff || NK.state.diff.oneLife || NK.state.rescueUsed)) {
            NK.genome.finish(value, run);
          } else if (NK.state.mode === 'over') {
            // La ventana de rescate expiro; la muerte queda archivada.
            NK.genome.finish(value, run);
          }
        }, delay);
      }
    },
  });

  NK.input = {
    forPlayer(index) {
      const i = Math.max(0, Number(index) || 0);
      return NK.state.playerInputs[i] || { moveX: 0, moveY: 0, fire: false, focus: false, dash: false };
    },
    setPlayer(index, input) {
      if (NK.players && NK.players.setInput) NK.players.setInput(index, input);
    },
    isFiring() {
      if (NK.state.mode !== 'playing') return false;
      if (NK.save && NK.save.data && NK.save.data.settings && NK.save.data.settings.autoFire) return true;
      const local = this.forPlayer(0);
      return !!(local.fire || NK.state.keys.Space || NK.state.keys.KeyZ || NK.state.keys.KeyJ || NK.state.touch.active || NK.state.gamepad.fire);
    },
    /* FOCO: la concentracion del piloto. Shift en teclado, boton en tactil. */
    isFocus() {
      if (NK.save && NK.save.data && NK.save.data.settings && NK.save.data.settings.focusToggle) {
        return !!(NK.state.focusToggleLatch || NK.state.focusTouch);
      }
      const local = this.forPlayer(0);
      return !!(local.focus || NK.state.keys.ShiftLeft || NK.state.keys.ShiftRight || NK.state.keys.KeyX || NK.state.focusToggleLatch || NK.state.focusTouch || NK.state.gamepad.focus);
    },
    focusPress(isTouch, toggleEnabled) {
      const st = NK.state;
      if (toggleEnabled || isTouch) {
        st.focusTouch = false;
        st.focusToggleLatch = !st.focusToggleLatch;
        return true;
      }
      st.focusTouch = true;
      return false;
    },
    focusRelease(isTouch, toggleEnabled) {
      if (toggleEnabled || isTouch) return false;
      if (!NK.state.focusTouch) return false;
      NK.state.focusTouch = false;
      return true;
    },
    touchBegin(screenX, screenY) {
      const st = NK.state;
      if (!st.player) return;
      st.touch.active = true;
      st.touch.thumb = false;
      st.touch.dedoX = screenX; st.touch.dedoY = screenY;
      st.touch.naveX = st.player.x; st.touch.naveY = st.player.y;
      st.touch.targetX = st.player.x; st.touch.targetY = st.player.y;
      st.touch.x = screenX; st.touch.y = screenY;
    },
    touchMove(screenX, screenY) {
      const st = NK.state;
      if (!st.touch.active || !st.player) return;
      let factor = 1;
      if (st.canvas && typeof st.canvas.getBoundingClientRect === 'function') {
        const rect = st.canvas.getBoundingClientRect();
        factor = st.viewW / (rect.width || st.viewW);
      }
      const W = st.W, H = st.H;
      const t = st.touch;
      // Un toque quieto no desplaza la nave; el offset entra cuando ya hay arrastre.
      if (!t.thumb && Math.hypot(screenX - t.dedoX, screenY - t.dedoY) > 6) t.thumb = true;
      const lift = t.thumb ? (NK.THUMB_OFFSET_Y || 0) : 0;
      let tx = t.naveX + (screenX - t.dedoX) * factor;
      let ty = t.naveY + (screenY - t.dedoY) * factor - lift;
      const cx = Math.max(22, Math.min(W - 22, tx));
      const cy = Math.max(68, Math.min(H - 26, ty));
      if (cx !== tx || cy !== ty) {
        t.dedoX = screenX; t.naveX = cx;
        t.dedoY = screenY - lift / factor; t.naveY = cy;
        tx = cx; ty = cy;
      }
      t.targetX = tx; t.targetY = ty;
      t.x = screenX; t.y = screenY;
    },
    touchEnd() {
      const st = NK.state;
      st.touch.active = false;
    },
    movement(dt) {
      if (NK.genome) NK.genome.observe(dt);      let x = 0;
      let y = 0;
      const k = NK.state.keys;
      if (k.ArrowLeft || k.KeyA) x -= 1;
      if (k.ArrowRight || k.KeyD) x += 1;
      if (k.ArrowUp || k.KeyW) y -= 1;
      if (k.ArrowDown || k.KeyS) y += 1;
      const gp = NK.state.gamepad;
      if (gp.left) x -= 1;
      if (gp.right) x += 1;
      if (gp.up) y -= 1;
      if (gp.down) y += 1;
      if (NK.state.touch.active) {
        const t = NK.state.touch;
        const dx = t.targetX - NK.state.player.x;
        const dy = t.targetY - NK.state.player.y;
        const d = Math.hypot(dx, dy);
        if (d > 8) {
          x = dx / d;
          y = dy / d;
        }
      }
      const len = Math.hypot(x, y);
      if (len > 0) {
        x /= len;
        y /= len;
      }
      return { x, y };
    },
  };

  NK.canvas = {
    init() {
      const canvas = document.getElementById('game');
      const ctx = canvas.getContext('2d', { alpha: false });
      NK.state.canvas = canvas;
      NK.state.ctx = ctx;
      NK.state.bgCanvas = document.createElement('canvas');
      this.resize();
    },
    resize() {
      const st = NK.state;
      const presetKey = (NK.save && NK.save.data && NK.save.data.settings && NK.save.data.settings.layoutPreset) || 'auto';
      const preset = NK.layout.PRESETS ? NK.layout.PRESETS[presetKey] : null;
      // Modo ancho de juego (T4): 'full' = mapa completo, 'centered' = ancho maximo centrado
      const gameWidthMode = (NK.save && NK.save.data && NK.save.data.settings && NK.save.data.settings.gameWidthMode) || 'full';
      const isCentered = gameWidthMode === 'centered';
      let gameW, gameH;
      if (preset) {
        gameW = preset.w;
        gameH = preset.h;
      } else {
        const maxGameW = isCentered ? NK.MAX_GAME_WIDTH : window.innerWidth;
        gameW = Math.max(320, Math.min(maxGameW, window.innerWidth));
        gameH = Math.max(320, window.innerHeight);
      }

      st.viewW = gameW;
      st.viewH = gameH;
      st.W = Math.round(st.viewW * NK.WORLD_SCALE);
      st.H = st.viewH;
      st.DPR = Math.min(window.devicePixelRatio || 1, 2);

      const canvas = st.canvas;
      if (!canvas) return;
      canvas.width = Math.round(st.viewW * st.DPR);
      canvas.height = Math.round(st.viewH * st.DPR);

      // Ajustar el canvas a la ventana (letterbox) cuando hay preset fijo
      if (preset) {
        const scale = Math.min(window.innerWidth / gameW, window.innerHeight / gameH);
        const dispW = Math.max(1, Math.floor(gameW * scale));
        const dispH = Math.max(1, Math.floor(gameH * scale));
        const offX = Math.max(0, Math.floor((window.innerWidth - dispW) / 2));
        const offY = Math.max(0, Math.floor((window.innerHeight - dispH) / 2));
        canvas.style.width = dispW + 'px';
        canvas.style.height = dispH + 'px';
        canvas.style.marginLeft = offX + 'px';
        canvas.style.marginRight = offX + 'px';
        canvas.style.marginTop = offY + 'px';
        canvas.style.marginBottom = offY + 'px';
      } else if (isCentered && window.innerWidth > NK.MAX_GAME_WIDTH) {
        const maxGameW2 = NK.MAX_GAME_WIDTH;
        const offset = Math.round((window.innerWidth - gameW) / 2);
        canvas.style.width = gameW + 'px';
        canvas.style.height = gameH + 'px';
        canvas.style.marginLeft = offset + 'px';
        canvas.style.marginRight = offset + 'px';
        canvas.style.marginTop = '0';
        canvas.style.marginBottom = '0';
      } else {
        canvas.style.width = st.viewW + 'px';
        canvas.style.height = st.viewH + 'px';
        canvas.style.marginLeft = '0';
        canvas.style.marginRight = '0';
        canvas.style.marginTop = '0';
        canvas.style.marginBottom = '0';
      }

      if (NK.render && NK.render.buildBackground) NK.render.buildBackground();
      if (NK.render && NK.render.makeStars) NK.render.makeStars();
      if (st.player) {
        st.player.x = NK.utils.clamp(st.player.x, 22, st.W - 22);
        st.player.y = NK.utils.clamp(st.player.y, 68, st.H - 26);
      }
      if (NK.ui && NK.ui.onResize) NK.ui.onResize();
    },
  };

  /* Camara horizontal con zona muerta de pantalla. Con el mapa completo
     (NK.WORLD_SCALE = 1) el mundo mide lo mismo que la vista, maxCam es 0 y la
     camara se queda fija en 0: el jefe nunca sale de cuadro. El mecanismo sigue
     aqui para que subir WORLD_SCALE vuelva a habilitar el recorrido. */
  NK.camera = {
    margin: 22,
    update(dt) {
      const st = NK.state;
      if (!st || !st.player) return;
      const view = st.viewW || st.W;
      const maxCam = Math.max(0, st.W - view);
      if (!st.camInit) {
        st.camX = NK.utils.clamp(st.player.x - view / 2, 0, maxCam);
        st.camInit = true;
        return;
      }
      const margin = NK.camera.margin;
      const sx = st.player.x - st.camX;
      let wanted = st.camX;
      if (sx < margin) wanted = st.camX + (sx - margin);
      else if (sx > view - margin) wanted = st.camX + (sx - (view - margin));
      st.camX = NK.utils.clamp(wanted, 0, maxCam);
    },
  };

  /* Modo de interfaz: movil (touch) o PC. La deteccion es pura para poder
     probarla sin navegador; la aplicacion al DOM vive en interface.js. */
  NK.layout = {
    PRESETS: {
      auto: null,
      phone: { w: 390, h: 900 },
      pc: { w: 1024, h: 768 },
      wide: { w: 1920, h: 1080 },
    },
    PRESET_LABELS: { auto: 'Auto', phone: 'Telefono', pc: 'PC', wide: 'Amplio' },
    MODES: ['auto', 'touch', 'pc'],
    detect(env) {
      const e = env || {};
      const touchPoints = Math.max(0, Number(e.touchPoints) || 0);
      return (e.hoverNone && (e.coarse || touchPoints > 0)) ? 'touch' : 'pc';
    },
    resolve(preference, env) {
      return preference === 'touch' || preference === 'pc'
        ? preference
        : NK.layout.detect(env);
    },
    compactBuffs(entries, max) {
      const list = Array.isArray(entries) ? entries : [];
      const limit = Math.max(0, Math.floor(max == null ? 2 : Number(max) || 0));
      return { visible: list.slice(0, limit), hidden: list.slice(limit) };
    },
  };

  NK.visibleWidth = function (st) {
    const s = st || NK.state;
    if (!s) return 0;
    return s.viewW || (s.W ? s.W / (NK.WORLD_SCALE || 1) : 0);
  };

  /* ---------------- Registro de sesion (solo memoria) ---------------- */
  /* Log de validacion humana: no toca el guardado ni localStorage.
     Los enganches del juego lo llaman dentro de try/catch. */
  NK.sessionLog = (function () {
    const MAX = 300;
    let events = [];
    let header = '';
    let nodeStart = 0;
    let nodeHits = 0;
    const dash = (v) => (v === undefined || v === null || v === '' ? '-' : String(v).replace(/[\t\r\n]+/g, ' '));
    const secs = (v) => { const n = Number(v); return Number.isFinite(n) ? Math.round(n * 10) / 10 : 0; };
    function currentDiff() {
      const st = NK.state || {};
      if (st.diff && st.diff.key) return st.diff.key;
      try { return (NK.save.data.settings.difficulty) || '-'; } catch (e) { return '-'; }
    }
    function currentNode() {
      const st = NK.state || {};
      if (st.boss && st.boss.def && Number(st.boss.def.id) > 0) return Number(st.boss.def.id);
      if (st.miniboss && st.miniboss.def && st.miniboss.def.key) return 'G:' + st.miniboss.def.key;
      return (Number(st.nodeIndex) || 0) + 1;
    }
    function currentKey() {
      const st = NK.state || {};
      if (st.boss && st.boss.def) return 'nodo-' + (Number(st.boss.def.id) || 0);
      if (st.miniboss && st.miniboss.def) return 'guardian-' + st.miniboss.def.key;
      return 'nodo-' + ((Number(st.nodeIndex) || 0) + 1);
    }
    function isReopened() {
      const st = NK.state || {};
      return !!(st.reopenedNodes && st.reopenedNodes.indexOf(currentKey()) >= 0);
    }
    function grade() {
      try {
        const el = document.getElementById('hud-grade');
        return (el && el.dataset && el.dataset.grade) ? el.dataset.grade : '-';
      } catch (e) { return '-'; }
    }
    function scrub(v) { return String(v).replace(/[^\x09\x0A\x20-\x7E]/g, '?'); }
    function clear() {
      events = [];
      nodeStart = 0;
      nodeHits = 0;
      const st = NK.state || {};
      const build = (NK.BUILD && NK.BUILD.id) ? NK.BUILD.id : '-';
      const seed = (NK.rng && typeof NK.rng.getSeed === 'function') ? NK.rng.getSeed() : '-';
      const vista = (st.W || 0) + 'x' + (st.H || 0);
      header = '#KRAKEN-LOG v1 build=' + build + ' diff=' + currentDiff() + ' seed=' + seed + ' vista=' + vista;
    }
    function push(type, opts) {
      const o = opts || {};
      const st = NK.state || {};
      const player = st.player || {};
      if (type === 'HIT') nodeHits += 1;
      const tRun = o.tRun != null ? Number(o.tRun) : (Number(st.elapsed) || 0);
      const nodo = o.nodo != null ? o.nodo : currentNode();
      const fase = o.fase != null ? o.fase : (st.boss && st.boss.phase ? st.boss.phase : '-');
      const ataque = o.ataque != null ? o.ataque : (st.lastDamageSource || '-');
      const W = Number(st.W) || 0;
      const H = Number(st.H) || 0;
      const px = W > 0 ? Math.round(Math.max(0, Math.min(1, (Number(player.x) || 0) / W)) * 100) : '-';
      const py = H > 0 ? Math.round(Math.max(0, Math.min(1, (Number(player.y) || 0) / H)) * 100) : '-';
      const tNodo = o.tNodo != null ? Number(o.tNodo) : Math.max(0, tRun - nodeStart);
      const cuts = [
        secs(tRun),
        dash(type),
        dash(nodo),
        dash(fase),
        dash(ataque),
        dash(px),
        dash(py),
        secs(tNodo),
        dash(st.lives),
        dash(player.shield),
        st.sealBroken ? 1 : 0,
        isReopened() ? 1 : 0,
        dash(Math.floor(Number(st.score) || 0)),
        dash(Number(st.graze) || 0),
        nodeHits,
        dash(o.grado != null ? o.grado : (type === 'RUNEND' ? grade() : '-')),
        dash(o.chatarra != null ? o.chatarra : (type === 'RUNEND' && st.lastRun ? st.lastRun.scoreScrap : '-'))
      ];
      events.push(scrub(cuts.join('\t')));
      if (events.length > MAX) events.splice(0, events.length - MAX);
      if (type === 'NODEEND') { nodeHits = 0; nodeStart = tRun; }
    }
    function summary() {
      const hits = [];
      for (const line of events) {
        const c = line.split('\t');
        if (c[1] !== 'HIT') continue;
        hits.push({ nodo: c[2], ataque: c[4], px: Number(c[5]) });
      }
      if (!hits.length) return { hits: 0 };
      const attacks = {}, nodes = {}, sides = { izquierda: 0, derecha: 0, centro: 0 };
      let pxN = 0;
      for (const h of hits) {
        if (h.ataque && h.ataque !== '-') attacks[h.ataque] = (attacks[h.ataque] || 0) + 1;
        if (h.nodo && h.nodo !== '-') nodes[h.nodo] = (nodes[h.nodo] || 0) + 1;
        if (Number.isFinite(h.px) && h.px >= 0) {
          pxN++;
          if (h.px < 42) sides.izquierda++;
          else if (h.px > 58) sides.derecha++;
          else sides.centro++;
        }
      }
      const top = (obj) => Object.keys(obj).sort((a, b) => obj[b] - obj[a])[0] || null;
      let side = null, sidePct = 0;
      if (pxN) {
        side = sides.izquierda >= sides.derecha && sides.izquierda >= sides.centro ? 'izquierda' : sides.derecha >= sides.centro ? 'derecha' : 'centro';
        sidePct = Math.round(sides[side] / pxN * 100);
      }
      const worstAttack = top(attacks);
      const worstNode = top(nodes);
      return {
        hits: hits.length,
        topAttack: worstAttack,
        side,
        sidePct,
        worstNode: worstNode && /^\d+$/.test(worstNode) ? { node: Number(worstNode), hits: nodes[worstNode] } : null,
      };
    }
    function toText() { return [header].concat(events).join('\n'); }
    clear();
    return { push, clear, toText, summary, MAX };
  })();
})(window.NK = window.NK || {});
