/* QA helper NK.visibleWidth() */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const root = path.resolve(__dirname, '..');

const sandbox = {
  console, setTimeout, clearTimeout, setInterval, clearInterval,
  Math, Object, Array, Number, String, Date,
  window: {},
};
sandbox.window = sandbox;

function load(file) {
  const code = fs.readFileSync(path.join(root, file), 'utf8');
  vm.runInNewContext(code, sandbox, { filename: file });
}

load('js/rng.js');
load('js/config.js');
load('js/core.js');

const NK = sandbox.NK;
let passed = 0;
let total = 0;

function check(label, cond, detail) {
  total += 1;
  if (cond) {
    passed += 1;
    console.log('OK    ' + label);
  } else {
    console.error('FAIL  ' + label + (detail ? ' :: ' + detail : ''));
  }
}

// Caso 1: viewW = 0, W = 1350 -> debe calcular W / NK.WORLD_SCALE (1350 / 1.5 = 900)
NK.state.viewW = 0;
NK.state.W = 1350;
const w1 = NK.visibleWidth();
check('Caso 1: viewW = 0, W = 1350 -> visibleWidth = 900', w1 === 900, 'obtenido=' + w1);

// Caso 2: viewW definido (800), W = 1200 -> debe devolver viewW (800)
NK.state.viewW = 800;
NK.state.W = 1200;
const w2 = NK.visibleWidth();
check('Caso 2: viewW = 800, W = 1200 -> visibleWidth = 800', w2 === 800, 'obtenido=' + w2);

// Caso 3: pasando estado explicito con viewW = 0 y W = 480 -> 320
const st3 = { viewW: 0, W: 480 };
const w3 = NK.visibleWidth(st3);
check('Caso 3: st explicito viewW = 0, W = 480 -> visibleWidth = 320', w3 === 320, 'obtenido=' + w3);

// Caso 4: pasando estado explicito con viewW = 390
const st4 = { viewW: 390, W: 585 };
const w4 = NK.visibleWidth(st4);
check('Caso 4: st explicito viewW = 390 -> visibleWidth = 390', w4 === 390, 'obtenido=' + w4);

console.log(`\nRESULTADO ${passed}/${total}`);
if (passed !== total) process.exit(1);
