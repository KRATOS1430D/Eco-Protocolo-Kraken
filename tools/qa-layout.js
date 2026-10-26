/* qa-layout.js - QA de la logica pura del modo de interfaz.
   Prueba NK.layout.detect/resolve (js/core.js) y NK.layout.compactBuffs.
   No necesita navegador: son funciones sin DOM. */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const root = path.resolve(__dirname, '..');

const sandbox = {
  console, Math, Object, Array, Number, String, Date, JSON,
  window: {},
  document: { getElementById: () => ({ style: {} }), querySelector: () => null, createElement: () => ({ style: {}, classList: { add() {}, remove() {} } }) },
  setTimeout, clearTimeout, setInterval, clearInterval,
};
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
for (const file of ['js/rng.js', 'js/config.js', 'js/core.js']) {
  vm.runInContext(fs.readFileSync(path.join(root, file), 'utf8'), sandbox, { filename: file });
}
const NK = sandbox.window.NK;
const layout = NK.layout;
const results = [];
function check(name, ok, detail) {
  results.push({ name, ok: !!ok, detail: detail || '' });
}

check('L0/layout-existe', layout && typeof layout.detect === 'function' && typeof layout.resolve === 'function' && typeof layout.compactBuffs === 'function', 'NK.layout.detect/resolve/compactBuffs');

const profiles = [
  ['telefono', { coarse: true, hoverNone: true, touchPoints: 5 }, 'touch'],
  ['telefono-horizontal', { coarse: true, hoverNone: true, touchPoints: 5 }, 'touch'],
  ['pc', { coarse: false, hoverNone: false, touchPoints: 0 }, 'pc'],
  ['portatil-tactil', { coarse: false, hoverNone: false, touchPoints: 10 }, 'pc'],
  ['tablet-con-teclado', { coarse: true, hoverNone: true, touchPoints: 5 }, 'touch'],
  ['coarse-con-hover', { coarse: true, hoverNone: false, touchPoints: 5 }, 'pc'],
  ['hover-sin-touch', { coarse: false, hoverNone: true, touchPoints: 0 }, 'pc'],
  ['sin-datos', {}, 'pc'],
];
for (const [name, env, expected] of profiles) {
  check('L1/detect/' + name, layout.detect(env) === expected, 'esperado ' + expected + ', obtenido ' + layout.detect(env));
}

check('L2/auto-telefono', layout.resolve('auto', { coarse: true, hoverNone: true, touchPoints: 5 }) === 'touch', 'auto + telefono');
check('L2/auto-pc', layout.resolve('auto', { coarse: false, hoverNone: false, touchPoints: 0 }) === 'pc', 'auto + pc');
check('L2/manual-touch-en-pc', layout.resolve('touch', { coarse: false, hoverNone: false, touchPoints: 0 }) === 'touch', 'manual touch gana');
check('L2/manual-pc-en-telefono', layout.resolve('pc', { coarse: true, hoverNone: true, touchPoints: 5 }) === 'pc', 'manual pc gana');
check('L2/preferencia-invalida', layout.resolve('otro', { coarse: true, hoverNone: true, touchPoints: 5 }) === 'touch', 'preferencia invalida vuelve a auto');

const buffs = [
  ['triple', 10], ['drone', 8], ['prism', 6], ['chain', 4], ['mirror', 2],
];
const cap2 = layout.compactBuffs(buffs, 2);
check('L3/buffs-dos-visibles', cap2.visible.length === 2, 'visibles ' + cap2.visible.length);
check('L3/buffs-ocultos', cap2.hidden.length === 3, 'ocultos ' + cap2.hidden.length);
check('L3/buffs-orden', cap2.visible[0][0] === 'triple' && cap2.visible[1][0] === 'drone', 'conserva el orden original');
const cap0 = layout.compactBuffs(buffs, 0);
check('L3/buffs-cero', cap0.visible.length === 0 && cap0.hidden.length === 5, 'max 0');
const capDefault = layout.compactBuffs(buffs);
check('L3/buffs-default', capDefault.visible.length === 2 && capDefault.hidden.length === 3, 'max por defecto 2');
const capEmpty = layout.compactBuffs(null, 2);
check('L3/buffs-vacio', capEmpty.visible.length === 0 && capEmpty.hidden.length === 0, 'null no rompe');

const failed = results.filter((entry) => !entry.ok);
for (const entry of results) {
  console.log((entry.ok ? 'OK  ' : 'FALLA ') + entry.name + ' - ' + entry.detail);
}
console.log('RESULTADO LAYOUT ' + (results.length - failed.length) + '/' + results.length);
if (failed.length) process.exitCode = 1;
