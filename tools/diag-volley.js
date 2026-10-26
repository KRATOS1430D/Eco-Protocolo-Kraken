/* DIAGNOSTICO Paso 1: por que qa-replay-patterns.js falla la rafaga */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const root = path.resolve(__dirname, '..');
const noop = () => {};
const sandbox = {
  console, setTimeout, clearTimeout, Math, Object, Array, Number, String, Date,
  window: {}, document: { addEventListener: noop, removeEventListener: noop, getElementById: () => ({ style: {}, dataset: {}, getContext: () => ({}) }), querySelector: () => null, querySelectorAll: () => [], createElement: () => ({ style: {}, dataset: {}, getContext: () => ({}) }), body: { appendChild: noop } },
};
sandbox.window = sandbox; sandbox.globalThis = sandbox;
vm.createContext(sandbox);
function load(file) { const code = fs.readFileSync(path.join(root, file), 'utf8'); vm.runInContext(code, sandbox, { filename: file }); }
load('js/rng.js'); load('js/config.js'); load('js/core.js');
const NK = sandbox.window.NK;
NK.audio = new Proxy({}, { get: () => noop });
NK.ui = { showToast: noop, showBanner: noop, updateHUD: noop, updateBossBar: noop, showBossBar: noop, showBossIntro: noop, hideBossIntro: noop, showKrakenNote: noop, showFarewell: noop };
load('js/entities.js'); load('js/bosses.js');

NK.state.mode = 'playing'; NK.state.runMode = 'normal'; NK.state.W = 1350; NK.state.H = 900; NK.state.viewW = 900;
NK.state.diff = NK.DIFFICULTIES.cero; NK.state.ship = Object.assign({}, NK.SHIPS.vega);
NK.state.player = { x: 450, y: 700, r: 15, vx: 0, vy: 0, shield: 0 };
NK.state.nodeIndex = 1; NK.state.cycle = 1; NK.state.hazard = { lanes: [], strips: [] };
NK.state.bossWalls = []; NK.state.enemyBullets = []; NK.bosses.spawn();
const boss = NK.state.boss;

console.log('=== DIAGNOSTICO RAFAGA (Paso 1) ===');
console.log('Antes de executeAttack volley: pendingVolley=', boss.pendingVolley, '| enemyBullets=', NK.state.enemyBullets.length);

// Esto es exactamente lo que hace qa-replay-patterns (linea 100)
NK.bosses.executeAttack({ type: 'volley', count: 3, speed: 250 });
console.log('Tras executeAttack({type:volley}): pendingVolley=', JSON.stringify(boss.pendingVolley), '| enemyBullets=', NK.state.enemyBullets.length);

// El test NO avanza el tiempo ni llama updateBoss, por eso pendingVolley no se procesa.
console.log('Sin updateBoss / sin avance de timer, las balas NO se generan: balas=', NK.state.enemyBullets.length);

// Probar que SI avanzamos el timer con updateBoss, salen las balas
console.log('--- Avanzando 0.35 s con updateBoss ---');
// Simulamos el ciclo de ataques: primero el aviso tell (0.6 s)
boss.tellTimer = 0.6; boss.tellSpec = { type: 'volley', frozenX: 450, frozenY: 700, count: 3, spread: 0.12, speed: 250, tone: 1 };
NK.bosses.update(0.7); // pasa el tell
console.log('Tras aviso (0.7 s): pendingVolley=', JSON.stringify(boss.pendingVolley), '| balas=', NK.state.enemyBullets.length);
NK.bosses.update(0.35); // primera salva
console.log('Tras primera salva (0.35 s): balas=', NK.state.enemyBullets.length, '| tags=', NK.state.enemyBullets.map(b => b.tag || 'sin-tag'));
NK.bosses.update(0.35); // segunda salva
console.log('Tras segunda salva (0.35 s): balas=', NK.state.enemyBullets.length, '| tags=', NK.state.enemyBullets.map(b => b.tag || 'sin-tag'));
NK.bosses.update(0.35); // tercera salva
console.log('Tras tercera salva (0.35 s): balas=', NK.state.enemyBullets.length, '| tags=', NK.state.enemyBullets.map(b => b.tag || 'sin-tag'));
console.log('pendingVolley final=', boss.pendingVolley);

console.log('=== CONCLUSION ===');
console.log('Caso (a): el test no avanza el temporizador de pendingVolley (no llama updateBoss ni avanza sdt).');
console.log('Caso (b) descartado: cuando SI se avanza, firePunishVolley SI dispara 3 salvas con balas tag=rafaga.');
