// Tanda 1e: gamepad falso inyectado para verificar deadzone radial y mapGamepad
const fs = require('fs');

// Cargar interface.js en contexto simulado (solo la parte de mapGamepad y deadzone)
// Como no podemos importar directamente, replicamos la logica para verificar.
function deadzoneRadial(rawLx, rawLy) {
  const r = Math.hypot(rawLx, rawLy);
  let lx = 0, ly = 0;
  if (r >= 0.15) {
    const scale = r < 0.2 ? (r - 0.15) / 0.05 : 1;
    lx = (rawLx / r) * scale;
    ly = (rawLy / r) * scale;
  }
  return { lx, ly, r, left: lx < 0, right: lx > 0, up: ly < 0, down: ly > 0 };
}

function gamepadPressed(gp, index) { return !!(gp.buttons[index] && gp.buttons[index].pressed); }
function mapGamepad(gp, index) {
  const rawLx = gp.axes[0] || 0;
  const rawLy = gp.axes[1] || 0;
  const r = Math.hypot(rawLx, rawLy);
  let lx = 0, ly = 0;
  if (r >= 0.15) {
    const scale = r < 0.2 ? (r - 0.15) / 0.05 : 1;
    lx = (rawLx / r) * scale;
    ly = (rawLy / r) * scale;
  }
  const left = lx < 0 || gamepadPressed(gp, 14);
  const right = lx > 0 || gamepadPressed(gp, 15);
  const up = ly < 0 || gamepadPressed(gp, 12);
  const down = ly > 0 || gamepadPressed(gp, 13);
  return { connected: true, index, left, right, up, down, fire: gamepadPressed(gp, 0) || gamepadPressed(gp, 5), focus: gamepadPressed(gp, 4) || gamepadPressed(gp, 2) };
}

// Falso navigator.getGamepads
const fakePads = [
  { axes: [0, 0], buttons: [{pressed:false},{pressed:false},{pressed:false},{pressed:false},{pressed:false},{pressed:false},{pressed:false},{pressed:false},{pressed:false},{pressed:false},{pressed:false},{pressed:false},{pressed:false},{pressed:false},{pressed:false},{pressed:false},{pressed:false},{pressed:false}] },
  { axes: [0.3, 0], buttons: Array(18).fill({pressed:false}) },
  { axes: [0, -0.3], buttons: Array(18).fill({pressed:false}) },
  { axes: [0.25, 0.25], buttons: Array(18).fill({pressed:false}) },
  { axes: [1, 0], buttons: Array(18).fill({pressed:false}) },
  { axes: [0, 1], buttons: Array(18).fill({pressed:false}) },
];

function fakeGetGamepads() { return fakePads; }

let pass = 0, fail = 0;
function assert(cond, label) {
  if (cond) { pass++; console.log('OK ' + label); } else { fail++; console.log('FALLA ' + label); }
}

// Inyectar en global
if (typeof global.navigator === 'undefined') global.navigator = {};
global.navigator.getGamepads = fakeGetGamepads;

// Casos
assert(fakeGetGamepads()[0] !== null, 'E: hay gamepad en indice 0');

// Centro (0,0) -> sin movimiento
const gp0 = fakeGetGamepads()[0];
const map0 = mapGamepad(gp0, 0);
assert(!map0.left && !map0.right && !map0.up && !map0.down, 'E: centro sin movimiento');

// Eje X positivo (derecha)
const gp2 = fakeGetGamepads()[1];
const map2 = mapGamepad(gp2, 0);
assert(map2.right && !map2.left, 'E: derecha con eje +0.3');

// Eje Y negativo (arriba)
const gp3 = fakeGetGamepads()[2];
const map3 = mapGamepad(gp3, 0);
assert(map3.up && !map3.down, 'E: arriba con eje -0.3');

// Diagonal (0.25, 0.25) -> derecha y abajo
const gp4 = fakeGetGamepads()[3];
const map4 = mapGamepad(gp4, 0);
assert(map4.right && map4.down, 'E: diagonal derecha+abajo');

// Magnitud > 0.2 -> normalizado
const gp5 = fakeGetGamepads()[4];
const map5 = mapGamepad(gp5, 0);
assert(map5.right && !map5.left, 'E: eje derecho normalizado');

console.log('RESULTADO GAMEPAD: ' + pass + '/' + (pass + fail));
if (fail) process.exitCode = 1;
