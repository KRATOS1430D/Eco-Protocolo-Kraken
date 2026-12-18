/* QA de las diez reliquias de Nodo y sus reglas de incursion. */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const state = {
  buffs: { rapid: 0, triple: 0, prism: 0, pierce: 0, aim: 0, drone: 0, laser: 0, chain: 0, magnet: 0, mirror: 0, overdrive: 0, homing: 0, slow: 0, echo: 0, mycelium: 0, mucus: 0, decoy: 0, branchia: 0, thread: 0, nacre: 0, sentry: 0, brood: 0, oracleStep: 0, synapse: 0 },
  enemies: [{ id: 1 }], enemyBullets: [{ x: 120, y: 140, r: 3 }, { x: 400, y: 400, r: 3 }],
  bullets: [], powerups: [{ relicKey: null, type: 'rapid' }, { relicKey: 'vigia' }], W: 800, H: 600,
};
const archive = [];
const scraps = [];
const spawned = [];
const sandbox = { window: null, console, NK: { state } };
sandbox.window = sandbox;
vm.createContext(sandbox);
for (const file of ['js/config.js']) {
  vm.runInContext(fs.readFileSync(path.join(root, file), 'utf8'), sandbox, { filename: file });
}
const NK = sandbox.NK;
NK.save = { registerRelic: (key) => { if (!archive.includes(key)) archive.push(key); } };
NK.director = { addScrapRun: (amount) => scraps.push(amount) };
NK.entities = { spawnRelicDrop: (key, x, y) => { const drop = { key, x, y }; spawned.push(drop); return drop; } };
NK.ui = { showToast() {}, updateHUD() {}, showRelicChoice() {}, closeRelicChoice() {}, showBanner() {} };
vm.runInContext(fs.readFileSync(path.join(root, 'js/relics.js'), 'utf8'), sandbox, { filename: 'js/relics.js' });
const relics = NK.relics;
let passed = 0;
function test(name, fn) { fn(); passed += 1; console.log('PASS: ' + name); }

test('hay diez reliquias con Nodo y celda únicos', () => {
  assert.equal(NK.RELIC_ORDER.length, 10);
  assert.equal(new Set(NK.RELIC_ORDER).size, 10);
  assert.deepEqual(Array.from(NK.RELIC_ORDER, (key) => NK.RELICS[key].boss), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  assert.deepEqual(Array.from(NK.RELIC_ORDER, (key) => NK.RELICS[key].frame), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
});

test('recoger registra y activa como maximo dos reliquias', () => {
  state.activeRelics = []; state.mode = 'playing';
  relics.collect('vigia'); relics.collect('colmena');
  assert.deepEqual(state.activeRelics, ['vigia', 'colmena']);
  assert.equal(relics.collect('taladro'), true);
  assert.equal(state.mode, 'relic-choice');
  assert.equal(state.pendingRelicKey, 'taladro');
  assert.equal(state.activeRelics.length, 2);
  assert.deepEqual(archive, ['vigia', 'colmena', 'taladro']);
});

test('descartar la tercera conserva equipo y deja el registro', () => {
  assert.equal(relics.choose('discard'), true);
  assert.deepEqual(state.activeRelics, ['vigia', 'colmena']);
  assert.equal(state.pendingRelicKey, null);
  assert.equal(state.mode, 'playing');
  assert.ok(archive.includes('taladro'));
});

test('sustituir el segundo espacio aplica la reliquia entrante', () => {
  relics.collect('taladro');
  assert.equal(relics.choose(1), true);
  assert.deepEqual(state.activeRelics, ['vigia', 'taladro']);
});

test('Colmena extiende duracion y Leviatan amplifica la otra reliquia', () => {
  state.activeRelics = ['colmena'];
  assert.ok(Math.abs(relics.powerDurationMultiplier() - 1.15) < 1e-9);
  state.activeRelics = ['colmena', 'leviatan'];
  assert.ok(Math.abs(relics.powerDurationMultiplier() - 1.162) < 1e-9);
});

test('Taladro agrega perforacion solo con PERFORANTE activo', () => {
  state.activeRelics = ['taladro']; state.buffs.pierce = 0;
  assert.equal(relics.pierceBonus(), 0);
  state.buffs.pierce = 1;
  assert.equal(relics.pierceBonus(), 1);
  assert.equal(typeof relics.bossDamageMultiplier, 'undefined');
});

test('Vigia y Espiral modifican FOCO; Oracle amplia el aviso', () => {
  state.activeRelics = ['vigia', 'espiral'];
  assert.ok(Math.abs(relics.grazeMultiplier(true) - 1.12) < 1e-9);
  assert.equal(relics.grazeMultiplier(false), 1);
  assert.ok(Math.abs(relics.focusSpeedMultiplier() - 1.10) < 1e-9);
  state.activeRelics = ['oraculo'];
  assert.ok(Math.abs(relics.warningBonus() - 0.15) < 1e-9);
});

test('Carronero concede una chatarra por cada ocho GRAZE', () => {
  state.activeRelics = ['carronero']; state.relicGrazeRemainder = 0; scraps.length = 0;
  relics.onGraze(7); assert.deepEqual(scraps, []);
  relics.onGraze(1); assert.deepEqual(scraps, [1]);
});

test('Leviatan aumenta la carga efectiva de Carronero', () => {
  state.activeRelics = ['carronero', 'leviatan']; state.relicGrazeRemainder = 0; scraps.length = 0;
  relics.onGraze(8);
  assert.deepEqual(scraps, [1]);
  assert.ok(Math.abs(state.relicGrazeRemainder - 0.64) < 1e-9);
});

test('Forja extiende el poder temporal con menos tiempo restante', () => {
  state.activeRelics = ['forja']; state.buffs.rapid = 4; state.buffs.triple = 2; state.buffs.pierce = 0; state.buffs.prism = 0;
  assert.equal(relics.has('forja'), true);
  relics.onPowerupCollected();
  assert.equal(state.buffs.triple, 3.5);
  assert.equal(state.buffs.rapid, 4);
});

test('Cancerbero limpia proyectiles dentro del corredor del DASH', () => {
  state.activeRelics = ['cancerbero'];
  state.enemyBullets = [{ x: 100, y: 100, r: 3 }, { x: 220, y: 150, r: 3 }, { x: 100, y: 200, r: 3 }];
  relics.clearDashLane({ x: 100, y: 100, dodgeX: 1, dodgeY: 0 });
  assert.deepEqual(state.enemyBullets.map((bullet) => bullet.y), [150, 200]);
});

test('Geminis repite cada quinta salva al cuarenta por ciento', () => {
  state.activeRelics = ['geminis']; state.relicGeminiCounter = 0; state.bullets = [];
  for (let i = 0; i < 4; i++) { state.bullets.push({ damage: 10, r: 3, y: 300 }); relics.recordShotVolley(state.bullets.length - 1); }
  assert.equal(state.bullets.length, 4);
  state.bullets.push({ damage: 10, r: 3, y: 300 });
  relics.recordShotVolley(state.bullets.length - 1);
  assert.equal(state.bullets.length, 6);
  assert.equal(state.bullets[5].damage, 4);
});

test('el Nodo deja su reliquia y la ventana terminal preserva su objeto', () => {
  assert.deepEqual(relics.spawnDrop(10, 22, 33), { key: 'leviatan', x: 22, y: 33 });
  assert.equal(relics.spawnDrop(0, 22, 33), null);
  state.enemies = [{ id: 1 }]; state.enemyBullets = [{ x: 1 }]; state.bullets = [{ x: 2 }];
  state.powerups = [{ type: 'rapid' }, { relicKey: 'vigia' }, { relicKey: 'leviatan' }];
  relics.beginTerminalWindow();
  assert.equal(state.relicVictoryPending, true);
  assert.equal(state.relicVictoryTimer, 3);
  assert.equal(state.enemies.length + state.enemyBullets.length + state.bullets.length, 0);
  assert.deepEqual(state.powerups.map((item) => item.relicKey), ['leviatan']);
});

console.log('\nRESULTADO: ' + passed + '/' + passed);
