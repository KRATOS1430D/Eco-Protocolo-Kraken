'use strict';

/* Ciclo de vida de pilotos en co-op con el motor real (host autoritativo):
   - un piloto caido (0 vidas) queda inerte: no se mueve, no dispara y no
     recoge poderes que le devuelvan vidas con alive=false;
   - el piloto remoto vivo si se mueve con el input que reenvia el relay;
   - cuando caen todos, el host entra en 'over' con lastRun listo para el snapshot;
   - el rescate compartido devuelve a todos con 1 vida, 1 escudo e invulnerabilidad;
   - en CERO la primera muerte reabre el Nodo y la segunda cierra la incursion. */

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.resolve(__dirname, '../..');
const noop = () => {};
const sandbox = {
  console, setTimeout, clearTimeout, setInterval, clearInterval,
  requestAnimationFrame: noop, cancelAnimationFrame: noop,
  performance: { now: () => Date.now() },
  URLSearchParams: function () { this.get = () => null; this.has = () => false; this.forEach = noop; },
  location: { search: '', href: '' },
  navigator: { userAgent: 'node', maxTouchPoints: 0 },
  Image: function Image() {},
  localStorage: { getItem: () => null, setItem: noop, removeItem: noop },
  document: {
    addEventListener: noop, removeEventListener: noop,
    getElementById: () => ({ style: {}, classList: { add: noop, remove: noop, toggle: noop }, textContent: '' }),
    querySelector: () => null, querySelectorAll: () => [],
  },
};
sandbox.window = sandbox;
sandbox.window.NK = {};
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
const load = (file) => vm.runInContext(fs.readFileSync(path.join(root, file), 'utf8'), sandbox, { filename: file });
load('js/rng.js');
load('js/config.js');
load('js/core.js');
sandbox.window.NK.audio = new Proxy({}, { get: () => noop });
sandbox.window.NK.ui = new Proxy({}, { get: () => noop });
load('js/entities.js');
load('js/bosses.js');
load('js/director.js');

const NK = sandbox.window.NK;

function startCoop(difficulty) {
  NK.state.keys = Object.create(null);
  NK.state.dodgeTap = false;
  NK.state.focus = false;
  NK.state.powerups = [];
  NK.save.data.maxProtocolUnlocked = true;
  NK.director.startRun({ confirmed: true, runMode: 'campana', multiplayerHost: true, multiplayerDifficulty: difficulty });
  NK.state.multiplayerActive = true;
  NK.state.multiplayerRole = 'host';
  NK.state.W = 960;
  NK.state.H = 720;
  const local = NK.players.local();
  local.id = 'host-1';
  local.invuln = 0;
  local.shield = 0;
  local.x = NK.state.W / 2;
  local.y = NK.state.H - 150;
  const remote = {
    id: 'guest-1', x: local.x + 100, y: local.y, vx: 0, vy: 0, r: 15,
    shield: 0, lives: local.lives, invuln: 0, alive: true, shipKey: 'vega',
    input: { moveX: 0, moveY: 0, fire: false, focus: false, dash: false },
  };
  NK.state.player = NK.players.attachLegacyAliases([local, remote]);
  return { local, remote };
}

/* 1. CONTENCION: el anfitrion cae primero; su nave queda inerte y no recoge poderes. */
{
  const { local, remote } = startCoop('contencion');
  assert.ok(local.lives >= 2, 'el piloto local empieza con vidas');
  local.lives = 1;
  local.invuln = 0;
  NK.entities.damagePilot(local, 'proyectil');
  assert.strictEqual(local.lives, 0, 'el piloto local agota sus vidas');
  assert.strictEqual(local.alive, false, 'el piloto local queda fuera');
  assert.strictEqual(NK.state.mode, 'playing', 'la partida sigue mientras el remoto vive');
  assert.strictEqual(remote.alive, true, 'el piloto remoto sigue vivo');

  NK.state.keys.ArrowRight = true;
  const beforeX = local.x;
  for (let i = 0; i < 30; i++) NK.entities.updatePlayer(1 / 60);
  assert.strictEqual(local.x, beforeX, 'el piloto caido no se mueve con el teclado del anfitrion');
  NK.state.keys.ArrowRight = false;

  NK.state.powerups = [{ x: local.x, y: local.y, type: 'repair', t: 0, vy: 0, phase: 0 }];
  for (let i = 0; i < 10; i++) NK.entities.updatePowerups(1 / 60);
  assert.strictEqual(NK.state.powerups.length, 1, 'el piloto caido no absorbe el poder de reparacion');
  assert.strictEqual(local.lives, 0, 'el poder no devuelve vidas al piloto caido');
  assert.strictEqual(local.alive, false, 'el piloto caido no revive por un poder');

  /* 2. El piloto remoto vivo responde al input reenviado por el relay. */
  remote.input.moveX = 1;
  const remoteX = remote.x;
  for (let i = 0; i < 20; i++) NK.entities.updateRemotePlayers(1 / 20);
  assert.ok(remote.x > remoteX + 5, 'el piloto remoto vivo se mueve con su input');

  /* 3. Al caer el ultimo piloto la incursion termina en 'over' con lastRun. */
  remote.lives = 1;
  remote.invuln = 0;
  NK.entities.damagePilot(remote, 'proyectil');
  assert.strictEqual(remote.lives, 0, 'el piloto remoto agota sus vidas');
  assert.strictEqual(remote.alive, false, 'el piloto remoto cae');
  assert.strictEqual(NK.state.mode, 'over', 'sin pilotos vivos la incursion termina');
  assert.ok(NK.state.lastRun && NK.state.lastRun.victory === false, 'lastRun queda listo para el snapshot');
  assert.strictEqual(NK.players.alive().length, 0, 'no quedan pilotos vivos');

  remote.input.moveX = 1;
  const deadX = remote.x;
  for (let i = 0; i < 10; i++) NK.entities.updateRemotePlayers(1 / 20);
  assert.strictEqual(remote.x, deadX, 'un piloto remoto caido no vuelve a moverse');

  /* 4. El rescate compartido cobra 160 de chatarra y devuelve a todo el grupo. */
  NK.save.data.scrap = 100;
  assert.strictEqual(NK.director.rescueRun(), false, 'sin 160 de chatarra no permite rescate');
  assert.strictEqual(NK.state.mode, 'over', 'sigue en over si no alcanza la chatarra');
  NK.save.data.scrap = 200;
  assert.strictEqual(NK.director.rescueRun(), true, 'con 200 de chatarra permite rescate');
  assert.strictEqual(NK.save.data.scrap, 40, 'cobra exactamente 160 de chatarra al anfitrion');
  assert.strictEqual(NK.state.mode, 'playing', 'el rescate reanuda la incursion');
  assert.strictEqual(local.alive, true, 'el rescate revive al anfitrion');
  assert.strictEqual(remote.alive, true, 'el rescate revive al invitado');
  assert.strictEqual(local.lives, 1, 'el rescate deja 1 vida al anfitrion');
  assert.strictEqual(remote.lives, 1, 'el rescate deja 1 vida al invitado');
  assert.ok(local.invuln >= 3.2 - 1e-9 && remote.invuln >= 3.2 - 1e-9, 'el rescate da 3.2 s de invulnerabilidad');
}

/* 5. Reaparicion segura a los 2,5 s de un piloto caido si otro sigue vivo. */
{
  const { local, remote } = startCoop('contencion');
  local.lives = 1;
  local.invuln = 0;
  NK.state.enemyBullets = [{ x: NK.state.W * 0.5, y: NK.state.H - 96, vx: 0, vy: 0, r: 6 }];
  NK.entities.damagePilot(local, 'proyectil');
  assert.strictEqual(local.alive, false, 'el piloto local cae inicialmente');
  assert.ok(local.respawnTimer >= 2.49, 'programa reaparicion a 2,5 s');
  for (let i = 0; i < 60; i++) NK.entities.updatePlayer(1 / 60);
  assert.strictEqual(local.alive, false, 'al segundo 1 sigue fuera de combate');
  for (let i = 0; i < 100; i++) NK.entities.updatePlayer(1 / 60);
  assert.strictEqual(local.alive, true, 'tras 2,5 s reaparece porque otro piloto sigue vivo');
  assert.strictEqual(local.lives, 1, 'reaparece con 1 vida');
  assert.ok(local.invuln >= 2.4, 'reaparece con invulnerabilidad');
  assert.notStrictEqual(local.x, NK.state.W * 0.5, 'evita reaparecer sobre balas enemigas');
  assert.strictEqual(remote.alive, true, 'el otro piloto sigue vivo');
}

/* 6. CERO: primera muerte del grupo reabre; segunda en el mismo Nodo cierra. */
{
  const { local, remote } = startCoop('cero');
  assert.strictEqual(local.lives, 1, 'CERO empieza con 1 vida');
  assert.strictEqual(remote.lives, 1, 'CERO empieza con 1 vida remota');
  local.invuln = 0;
  NK.entities.damagePilot(local, 'proyectil');
  assert.strictEqual(NK.state.mode, 'playing', 'la primera muerte reabre el Nodo');
  assert.strictEqual(local.alive, true, 'RELEE devuelve al anfitrion');
  assert.strictEqual(remote.alive, true, 'RELEE devuelve al invitado');
  assert.strictEqual(local.lives, 1, 'RELEE deja 1 vida al anfitrion');
  assert.strictEqual(remote.lives, 1, 'RELEE deja 1 vida al invitado');
  local.invuln = 0;
  NK.entities.damagePilot(local, 'proyectil');
  assert.strictEqual(NK.state.mode, 'over', 'la segunda muerte en el mismo Nodo cierra la incursion');
  assert.strictEqual(local.alive, false, 'el segundo golpe deja caido al anfitrion');
}

console.log('OK coop lifecycle: piloto caido inerte, remoto vivo se mueve, rescate compartido y CERO relee');
