/* ============================================================
   Eco - Protocolo Kraken
   QA de js/save.js - reanudacion coop:
   - 2 pilotos con vidas/escudo DISTINTOS deben conservar su
     propio estado al reanudar el checkpoint,
   - un checkpoint viejo (solo escalares lives/shield) sigue
     migrando sin crashear.
   ============================================================ */
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');
const SAVE_KEY = 'navecitas.protocolo_kraken.save.v1';
const RUN_KEY = 'navecitas.protocolo_kraken.run.v1';
const ZEROS = { lives: 0, shield: 0 };
const results = [];

function check(name, ok, detail) {
  results.push({ name, ok: !!ok });
  console.log((ok ? 'OK   ' : 'FAIL ') + name + (detail ? ': ' + detail : ''));
}

function makeStorage() {
  const map = new Map();
  return {
    map,
    localStorage: {
      getItem: (key) => (map.has(key) ? map.get(key) : null),
      setItem: (key, value) => { map.set(key, String(value)); },
      removeItem: (key) => { map.delete(key); },
      clear: () => { map.clear(); },
    },
  };
}

function makePilot(id, lives, shield) {
  return { id, lives, shield, alive: true, x: 100, y: 200 };
}

function makeSandbox(localStorage, saveData) {
  const pilots = [makePilot('p1', 3, 1), makePilot('p2', 1, 0)];
  const NK = {
    DIFF_ORDER: ['contencion', 'cerco', 'cero', 'maximo'],
    dateKey: () => new Date().toISOString().split('T')[0],
    save: {
      key: SAVE_KEY,
      data: saveData,
      load() { this.data = JSON.parse(localStorage.getItem(this.key) || '{}'); },
      equippedShipSkin() { return null; },
    },
    state: null,
    players: {
      local: () => pilots[0],
      list: () => pilots,
    },
    director: {
      startRun() {
        NK.state = { nodeIndex: 0, activeRelics: [], score: 0, cycle: 1, threat: 0, mode: 'playing', bossCooldown: 5, player: pilots };
      },
      startBoss() { NK.state.bossActive = true; },
    },
    MAX_LIVES: 5,
    SHIPS: { vega: { name: 'BRUJULA' }, aurora: { name: 'FARO' } },
    BOSSES: Array.from({ length: 10 }, (_, i) => ({ name: 'NODO-' + (i + 1) })),
    MINIBOSSES: [],
  };
  const sandbox = {
    window: { NK }, NK, localStorage, console, location: { search: '' },
    URLSearchParams: function (query) {
      const values = new Map(String(query || '').replace(/^\?/, '').split('&').filter(Boolean).map((part) => {
        const [key, value] = part.split('=');
        return [decodeURIComponent(key || ''), decodeURIComponent(value || '')];
      }));
      this.get = (key) => (values.has(key) ? values.get(key) : null);
    },
  };
  return { sandbox, NK, pilots };
}

const profileData = {
  version: 14,
  ships: ['vega', 'aurora'],
  achievements: [],
  paints: ['standard'],
  records: {},
  settings: { ship: 'vega', paint: 'standard', difficulty: 'contencion', runMode: 'campana', shipSkins: {} },
  stats: {},
};

const { localStorage } = makeStorage();
localStorage.setItem(SAVE_KEY, JSON.stringify(profileData));
const { sandbox, NK, pilots } = makeSandbox(localStorage, JSON.parse(JSON.stringify(profileData)));
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(path.join(ROOT, 'js/save.js'), 'utf8'), sandbox, { filename: 'js/save.js' });
const profile = sandbox.window.NK.saveProfile;
const checkpoint = sandbox.window.NK.checkpoint;

check('save.js expone NK.checkpoint', !!checkpoint);

// 1) Guardar con 2 pilotos distintos y reanudar.
NK.state = {
  nodeIndex: 2, shipKey: 'vega', difficulty: 'contencion', runMode: 'campana',
  score: 900, cycle: 1, activeRelics: [], boss: null, miniboss: null,
  player: pilots, mode: 'playing', sealBroken: false,
};
check('checkpoint coop guardado', checkpoint.save('node') === true && !!checkpoint.read());

// Simula recarga: los objetos jugador vuelven con valores neutros.
pilots[0].lives = 5; pilots[0].shield = 5;
pilots[1].lives = 5; pilots[1].shield = 5;

const resumed = checkpoint.resume();
check('continuar coop reanuda la partida', resumed === true);
check('piloto local conserva sus vidas/escudo', pilots[0].lives === 3 && pilots[0].shield === 1,
  'p1=' + pilots[0].lives + '/' + pilots[0].shield);
check('segundo piloto conserva SUS vidas/escudo', pilots[1].lives === 1 && pilots[1].shield === 0,
  'p2=' + pilots[1].lives + '/' + pilots[1].shield + ' (esperado 1/0)');

// 2) Checkpoint VIEJO sin pilots[]: migra a ambos con los escalares del guardado.
localStorage.clear();
const oldData = {
  node: 3, nodeName: 'NODO-3', ship: 'vega', paint: 'standard', skin: '',
  difficulty: 'contencion', runMode: 'campana', phase: 'waves',
  lives: 2, shield: 0, score: 100, cycle: 1, scanActive: [], sealBroken: false,
};
const oldSavedAt = new Date().toISOString();
const oldPayload = { schemaVersion: 1, reason: 'node', savedAt: oldSavedAt, data: oldData };
oldPayload.checksum = profile.checksum({ schemaVersion: 1, reason: 'node', savedAt: oldSavedAt, data: oldData });
localStorage.setItem(RUN_KEY, JSON.stringify(oldPayload));
NK.state = { nodeIndex: 0, mode: 'menu', player: pilots };
const oldResume = checkpoint.resume();
check('checkpoint viejo coop migra sin crashear', !!oldResume);
check('checkpoint viejo aplica el escalar a ambos pilotos (compatibilidad)', pilots[0].lives === 2 && pilots[1].lives === 2,
  'p1=' + pilots[0].lives + ' p2=' + pilots[1].lives);

// 3) Reconexion EN OTRO ORDEN con checkpoint NUEVO que tiene pilots[]:
// Al reanudar, cada piloto recibe sus stats por indice, no por orden de conexion.
localStorage.clear();
pilots[0].lives = 3; pilots[0].shield = 1;
pilots[1].lives = 1; pilots[1].shield = 0;
NK.state.player = pilots;
checkpoint.save('node');
NK.state.player = [makePilot('px', 0, 0), makePilot('py', 0, 0)];
const newResume = checkpoint.resume();
check('checkpoint NUEVO: p1 conserva 3/1', pilots[0].lives === 3 && pilots[0].shield === 1);
check('checkpoint NUEVO: p2 conserva 1/0', pilots[1].lives === 1 && pilots[1].shield === 0);

const passed = results.filter((r) => r.ok).length;
console.log('\nRESULTADO COOP-RESUME: ' + passed + '/' + results.length);
process.exit(passed === results.length ? 0 : 1);