/* qa-touch-reach.js - Verifica que el arrastre hacia la derecha en movil alcanza el borde derecho del mundo. */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const root = path.resolve(__dirname, '..');
const noop = () => {};

const sandbox = {
  console, Math, Object, Array, Number, String, Date,
  window: {}, document: { getElementById: () => ({ style: {} }), querySelector: () => null },
  setTimeout, clearTimeout, setInterval, clearInterval,
};
sandbox.window = sandbox; sandbox.globalThis = sandbox;
vm.createContext(sandbox);

function load(file) {
  vm.runInContext(fs.readFileSync(path.join(root, file), 'utf8'), sandbox, { filename: file });
}
load('js/rng.js');
load('js/config.js');
load('js/core.js');
const NK = sandbox.window.NK;
NK.audio = new Proxy({}, { get: () => noop });
NK.ui = { showToast: noop, showBanner: noop, updateHUD: noop, showBossBar: noop, showBossIntro: noop, hideBossIntro: noop, showKrakenNote: noop, showFarewell: noop };
load('js/entities.js');

const results = [];
const check = (n, ok, d) => results.push({ name: n, ok, detail: d });

// Naves reales desde el codigo (enumeradas, no hardcodeadas)
const shipKeys = Object.keys(NK.SHIPS || {});
console.log('Naves detectadas (' + shipKeys.length + '): ' + shipKeys.join(', '));

const viewports = [
  { name: '360x640', w: 360, h: 640 },
  { name: '390x844', w: 390, h: 844 },
  { name: '412x915', w: 412, h: 915 },
];

for (const vp of viewports) {
  for (const key of shipKeys) {
    // Reset escenario
    NK.state.mode = 'playing';
    NK.state.runMode = 'normal';
    NK.state.W = Math.round(vp.w * 1.5);
    NK.state.H = vp.h;
    NK.state.viewW = vp.w;
    NK.state.viewH = vp.h;
    NK.state.diff = NK.DIFFICULTIES.normal;
    NK.state.ship = Object.assign({}, NK.SHIPS[key]);
    NK.state.player = { x: NK.state.W / 2, y: vp.h - 160, r: NK.SHIPS[key].radius || 15, vx: 0, vy: 0, shield: 0, alive: true };
    NK.state.boss = null; NK.state.bossActive = false;
    NK.state.enemyBullets = []; NK.state.hazard = { lanes: [], strips: [] };

    // Posicionar al jugador en el borde izquierdo y arrastrar al borde derecho de la pantalla
    NK.state.player.x = 22; // borde izquierdo util
    NK.state.touch = { active: true, x: vp.w, y: vp.h / 2 }; // toque en el borde derecho de la pantalla

    // Simular movimiento con arrastre a la derecha (como haria el jugador en movil)
    // El juego usa update con dt real (~0.016)
    // El usuario arrastra hacia la derecha; con touch en el borde derecho, dx = vp.w - player.x
    // Pero como player.x esta en coordenadas del mundo (W) y touch.x en pantalla (vp.w),
    // dx puede ser negativo si player.x > vp.w, impidiendo llegar al borde derecho del mundo.
    let maxXReached = NK.state.player.x;
    for (let i = 0; i < 300; i++) { // ~5 segundos de movimiento
      NK.entities.updatePlayer(0.016); // avanza el estado del jugador con la fisica
      if (NK.state.player.x > maxXReached) maxXReached = NK.state.player.x;
    }

    const leftReach = NK.state.player.x - 22; // distancia que puede recorrer desde el borde izquierdo
    const rightReach = NK.state.W - 22 - maxXReached; // distancia restante al borde derecho del mundo
    // Si leftReach es mayor que rightReach, hay un tramo inaccesible a la derecha (asimetria)
    const canReachRight = maxXReached >= NK.state.W - 22 - 10; // con 10 px de margen
    const canReachLeft = maxXReached >= 22 + 10; // debe llegar al borde izquierdo (ya esta)

    // Comprobacion simetrica: que la distancia que recorre a la derecha sea comparable a la izquierda
    check(
      'REACH-' + vp.name + '-' + key,
      canReachRight,
      'maxX=' + maxXReached.toFixed(1) + ' W=' + NK.state.W + ' rightMargin=' + (NK.state.W - 22 - maxXReached).toFixed(1) + ' leftMargin=' + (maxXReached - 22).toFixed(1) + ' canReachRight=' + canReachRight
    );
  }
}

console.log('');
let failed = 0;
for (const item of results) {
  if (!item.ok) failed++;
  console.log((item.ok ? 'OK   ' : 'FALLA') + ' ' + item.name + (item.ok ? '' : ' | ' + item.detail));
}
console.log('');
console.log('RESULTADO REACH ' + (results.length - failed) + '/' + results.length);
process.exit(failed ? 1 : 0);
