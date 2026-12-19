/* qa-narrative.js - Aperturas/cierres de campana
   Verifica: textos de NK.NARRATIVE, una vez por Nodo e incursion,
   reinicio por incursion, modos excluidos, interruptor y URL. */
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.resolve(__dirname, '..');

function createEnv(search) {
  const toasts = [];
  const sandbox = {
    console,
    location: { search: search || '' },
    URLSearchParams: function (s) {
      const params = new Map();
      String(s || '').replace(/^\?/, '').split('&').filter(Boolean).forEach((pair) => {
        const parts = pair.split('=');
        params.set(decodeURIComponent(parts[0]), decodeURIComponent(parts[1] || ''));
      });
      this.get = (k) => (params.has(k) ? params.get(k) : null);
      this.has = (k) => params.has(k);
      this.forEach = (fn) => params.forEach((v, k) => fn(v, k));
    },
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  sandbox.NK = {};
  vm.createContext(sandbox);
  const load = (file) => vm.runInContext(fs.readFileSync(path.join(root, file), 'utf8'), sandbox, { filename: file });
  load('js/config.js');
  sandbox.NK.state = { runMode: 'campana' };
  sandbox.NK.ui = {
    showToast: (text, type) => toasts.push({ text, type }),
    showBanner: (text) => toasts.push({ text, type: 'banner' }),
  };
  load('js/narrative.js');
  return { NK: sandbox.NK, toasts };
}

const results = [];
function check(name, ok, detail) { results.push({ name, ok: !!ok, detail: detail || '' }); }

const env = createEnv('');
const NK = env.NK;

check('NK.NARRATIVE.open tiene 10 entradas', Object.keys(NK.NARRATIVE.open).length === 10);
check('Nodo 1 conserva el texto de la tabla',
  NK.NARRATIVE.open[1] === 'Reimpresión parcial. ECO registra la entrada; la cámara aún clasifica.');
check('open(1) se muestra la primera vez', NK.narrative.open(1) === true);
check('open(1) usa un solo toast', env.toasts.length === 1, 'toasts=' + env.toasts.length);
check('el toast es de tipo memory', env.toasts[0] && env.toasts[0].type === 'memory');
check('open(1) no se repite', NK.narrative.open(1) === false && env.toasts.length === 1);
check('open(2) se muestra', NK.narrative.open(2) === true && env.toasts.length === 2);
NK.narrative.reset();
check('reset permite volver a mostrar', NK.narrative.open(1) === true);
check('close sin texto no muestra nada', NK.narrative.close(1) === false);
check('Nodo 0 fuera de rango', NK.narrative.open(0) === false);
check('Nodo 11 fuera de rango', NK.narrative.open(11) === false);
NK.state.runMode = 'descarga';
check('descarga no recibe escenas', NK.narrative.open(3) === false);
NK.state.runMode = 'recitados';
check('recitados no recibe escenas', NK.narrative.open(3) === false);
NK.state.runMode = 'calibration';
check('calibracion no recibe escenas', NK.narrative.open(3) === false);
NK.state.runMode = 'campana';
check('campana vuelve a mostrar', NK.narrative.open(3) === true);
NK.narrative.setEnabled(false);
check('desactivada no muestra', NK.narrative.open(4) === false);
NK.narrative.setEnabled(true);
check('reactivada muestra', NK.narrative.open(4) === true);
check('textFor devuelve cadena', typeof NK.narrative.textFor('open', 1) === 'string');

const disabled = createEnv('?narrative=0');
check('?narrative=0 desactiva al cargar',
  disabled.NK.narrative.isEnabled() === false && disabled.NK.narrative.open(1) === false);
const enabledUrl = createEnv('?narrative=1');
check('?narrative=1 mantiene activa', enabledUrl.NK.narrative.isEnabled() === true);

let pass = 0;
let fail = 0;
for (const r of results) {
  if (r.ok) { pass++; console.log('OK   ' + r.name); }
  else { fail++; console.log('FAIL ' + r.name + (r.detail ? ' [' + r.detail + ']' : '')); }
}
console.log('\nRESULTADO NARRATIVE: ' + pass + '/' + results.length);
process.exit(fail ? 1 : 0);
