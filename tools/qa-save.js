/* ============================================================
   Eco - Protocolo Kraken
   QA de js/save.js:
   - compatibilidad con la clave historica de localStorage,
   - exportar -> modificar -> importar,
   - archivo corrupto rechazado sin destruir el guardado,
   - checkpoint de Nodo: guardar, releer, resumir y descartar.
   ============================================================ */
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');
const SAVE_KEY = 'navecitas.protocolo_kraken.save.v1';
const results = [];

function check(name, ok, detail) {
  results.push({ name, ok: !!ok });
  console.log((ok ? 'OK   ' : 'FAIL ') + name + (detail ? ': ' + detail : ''));
}

function makeStorage(initial) {
  const map = new Map(Object.entries(initial || {}));
  return {
    map,
    localStorage: {
      getItem: (key) => (map.has(key) ? map.get(key) : null),
      setItem: (key, value) => { map.set(key, String(value)); },
      removeItem: (key) => { map.delete(key); },
    },
  };
}

function makeSandbox(localStorage, saveData) {
  const NK = {
    save: {
      key: SAVE_KEY,
      data: saveData,
      load() { this.data = JSON.parse(localStorage.getItem(this.key) || '{}'); },
      equippedShipSkin() { return null; },
    },
    state: null,
    players: null,
    director: null,
    MAX_LIVES: 5,
    SHIPS: { vega: { name: 'BRUJULA' }, aurora: { name: 'FARO' } },
    BOSSES: Array.from({ length: 10 }, (_, i) => ({ name: 'NODO-' + (i + 1) })),
    MINIBOSSES: [],
  };
  const sandbox = {
    window: { NK }, NK, localStorage, console, location: { search: '' },
    URLSearchParams: function (query) {
      const values = new Map(String(query || '').replace(/^\?/, '').split('&').filter(Boolean).map((part) => {
        const [key, value] = part.split('='); return [decodeURIComponent(key || ''), decodeURIComponent(value || '')];
      }));
      this.get = (key) => values.has(key) ? values.get(key) : null;
    },
  };
  return { sandbox, NK };
}

const oldSave = {
  version: 14,
  ships: ['vega', 'titan'],
  achievements: ['manto_intacto'],
  paints: ['standard', 'copper'],
  records: { contenido: { bestScore: 1200, bestNode: 4, bestCycle: 1 } },
  settings: { ship: 'vega', paint: 'standard', difficulty: 'contencion', runMode: 'campana', shipSkins: {} },
  stats: { runs: 3, victories: 1, bossesKilled: 2, scrapEarned: 500, scoreArchive: 8000 },
};

let { localStorage, map } = makeStorage();
localStorage.setItem(SAVE_KEY, JSON.stringify(oldSave));
let { sandbox, NK } = makeSandbox(localStorage, JSON.parse(JSON.stringify(oldSave)));
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(path.join(ROOT, 'js/save.js'), 'utf8'), sandbox, { filename: 'js/save.js' });
const profile = sandbox.window.NK.saveProfile;
const checkpoint = sandbox.window.NK.checkpoint;

check('save.js expone NK.storage, NK.saveProfile y NK.checkpoint', !!(sandbox.window.NK.storage && profile && checkpoint));

// 1) Compatibilidad con la clave historica.
const built = profile.build();
check('perfil schemaVersion 1 con el guardado existente', built.schemaVersion === 1 && built.data.ships.length === 2 && built.data.achievements[0] === 'manto_intacto');
check('la clave historica no se borra', localStorage.getItem(SAVE_KEY) !== null && JSON.parse(localStorage.getItem(SAVE_KEY)).version === 14);

// 2) Exportar -> modificar -> importar.
const exported = profile.exportText();
NK.save.data.ships = [];
NK.save.data.achievements = [];
localStorage.setItem(SAVE_KEY, JSON.stringify(NK.save.data));
const imported = profile.importText(exported);
check('importar restaura el perfil', imported.ok && NK.save.data.ships.length === 2 && NK.save.data.achievements[0] === 'manto_intacto');

// 3) Corrupto / checksum invalido -> rechazado sin destruir.
const before = localStorage.getItem(SAVE_KEY);
const tampered = exported.replace('"checksum": "', '"checksum": "x');
const rejected = profile.importText(tampered);
check('checksum invalido rechazado', !rejected.ok, rejected.error);
check('el guardado actual queda intacto', localStorage.getItem(SAVE_KEY) === before);

// 4) Checkpoint de Nodo 03 con kills y ritmo acumulados.
NK.state = {
  nodeIndex: 2, shipKey: 'aurora', difficulty: 'cerco', runMode: 'campana',
  score: 12345, cycle: 2, activeRelics: ['vigia'], boss: null, miniboss: null,
  player: null, mode: 'playing', sealBroken: false,
  scoreChainKills: 145, threat: 84, elapsed: 123.4, spawnTimer: .5,
  scoreChainTimer: 1.2, scoreChainMultiplier: 1.3, buffs: { rapid: 2 },
};
NK.players = { local: () => ({ lives: 3, shield: 1 }), list: () => [{ lives: 3, shield: 1 }] };
NK.director = {
  startRun() { NK.state = { nodeIndex: 0, activeRelics: [], score: 0, cycle: 1, threat: 0, mode: 'playing', bossCooldown: 5 }; },
  startBoss() { NK.state.bossActive = true; },
};
check('checkpoint guardado', checkpoint.save('node') === true && !!checkpoint.read());
check('resumen del checkpoint', /Nodo 03/.test(checkpoint.summary()) && /FARO/.test(checkpoint.summary()), checkpoint.summary());
const resumed = checkpoint.resume();
check('continuar restaura Nodo, nave y estado', resumed && NK.state.nodeIndex === 2 && NK.save.data.settings.ship === 'aurora' && NK.state.score === 12345);
check('continuar conserva kills y ritmo del Nodo',
  resumed && NK.state.scoreChainKills >= 145 && NK.state.threat === 84 && Math.abs(NK.state.elapsed - 123.4) < .01 && NK.state.buffs.rapid === 2,
  'kills=' + NK.state.scoreChainKills + ' threat=' + NK.state.threat + ' elapsed=' + NK.state.elapsed);
check('continuar partida mantiene checkpoint y bloqueo del Hangar', checkpoint.hasActive() && !!checkpoint.read());
const interfaceSource = fs.readFileSync(path.join(ROOT, 'js/interface.js'), 'utf8');
check('el menú muestra Continuar partida junto a Nueva partida', interfaceSource.includes("['Continuar partida', 'primary-button', 'data-action=\"continue-run\"']")
  && interfaceSource.includes("['Nueva partida', hasCheckpoint ? 'secondary-button' : 'primary-button'"));
check('Hangar y Taller deshabilitan equipo/mejoras con aviso', interfaceSource.includes('Partida en curso guardada — continúa o descártala')
  && interfaceSource.includes("control.disabled = true") && interfaceSource.includes('[data-ship],[data-equip-ship-skin]'));

// 4b) Checkpoint viejo sin los contadores nuevos: migra sin crashear.
const oldData = {
  node: 3, nodeName: 'NODO-3', ship: 'vega', paint: 'standard', skin: '',
  difficulty: 'contencion', runMode: 'campana', phase: 'waves',
  lives: 2, shield: 0, score: 100, cycle: 1, scanActive: [], sealBroken: false,
};
const oldSavedAt = new Date().toISOString();
const oldPayload = { schemaVersion: 1, reason: 'node', savedAt: oldSavedAt, data: oldData };
oldPayload.checksum = profile.checksum({ schemaVersion: 1, reason: 'node', savedAt: oldSavedAt, data: oldData });
localStorage.setItem('navecitas.protocolo_kraken.run.v1', JSON.stringify(oldPayload));
NK.state = { nodeIndex: 0, mode: 'menu', player: null };
const oldResume = checkpoint.resume();
check('checkpoint viejo migra sin crashear', !!oldResume && NK.state.scoreChainKills === 0 && NK.state.threat === 0);

// 5) Iniciar nueva: solo borra activeRun.
localStorage.setItem(SAVE_KEY, JSON.stringify(oldSave));
NK.state = { nodeIndex: 3, shipKey: 'vega', difficulty: 'contencion', runMode: 'campana', score: 10, cycle: 1, activeRelics: [], boss: null, miniboss: null, player: null, mode: 'playing' };
NK.players = { local: () => ({ lives: 2, shield: 0 }) };
checkpoint.save('node');
check('guardar y salir conserva checkpoint valido para volver al menu', checkpoint.hasActive());
checkpoint.clear();
check('descartar/desbloquear elimina checkpoint sin tocar el perfil', !checkpoint.hasActive() && JSON.parse(localStorage.getItem(SAVE_KEY)).ships.length === 2);

// 6) En modo DEV no se escribe ni se puede reanudar un checkpoint.
NK.state = { nodeIndex: 3, shipKey: 'vega', difficulty: 'contencion', runMode: 'campana', score: 10, cycle: 1, activeRelics: [], boss: null, miniboss: null, player: null, mode: 'playing' };
NK.players = { local: () => ({ lives: 2, shield: 0 }) };
sandbox.location.search = '?dev=1';
const devSave = checkpoint.save('manual');
check('cero checkpoint en ?dev=1', devSave === false && !checkpoint.hasActive(), 'save=' + devSave + ' active=' + checkpoint.hasActive());
const devProg = NK.save.recordBossProgress('contencion', 1, 78);
check('bestBossProgressPct bloqueado en ?dev=1', devProg.improved === false && NK.save.bestBossProgress('contencion', 1) === 0,
  'best=' + NK.save.bestBossProgress('contencion', 1));
sandbox.location.search = '';

// 7) So Close: bestBossProgressPct persiste progreso real por dificultad y jefe.
const p1 = NK.save.recordBossProgress('contencion', 1, 64);
const p2 = NK.save.recordBossProgress('contencion', 1, 42);
const p3 = NK.save.recordBossProgress('contencion', 1, 88);
const p4 = NK.save.recordBossProgress('maximo', 1, 35);
check('bestBossProgressPct guarda maximo real por jefe y dificultad',
  p1.improved === true && p2.improved === false && p3.improved === true
  && NK.save.bestBossProgress('contencion', 1) === 88
  && NK.save.bestBossProgress('maximo', 1) === 35 && p4.best === 35,
  'contencion=' + NK.save.bestBossProgress('contencion', 1) + ' maximo=' + NK.save.bestBossProgress('maximo', 1));

const passed = results.filter((r) => r.ok).length;
console.log('\nRESULTADO SAVE: ' + passed + '/' + results.length);
process.exit(passed === results.length ? 0 : 1);
