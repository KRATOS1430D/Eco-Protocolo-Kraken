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
  const dialogues = [];
  const intros = [];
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
  load('js/narrative-data.js');
  sandbox.NK.state = { runMode: 'campana' };
  sandbox.NK.ui = {
    showToast: (text, type) => toasts.push({ text, type }),
    showBanner: (text) => toasts.push({ text, type: 'banner' }),
    openDialogue: (payload) => { dialogues.push(payload); return true; },
    closeDialogue: () => {},
    showBossIntro: (def, line) => { intros.push({ id: def && def.id, line: line || '' }); },
  };
  load('js/narrative.js');
  return { NK: sandbox.NK, toasts, dialogues, intros };
}

function drain(env, limit) {
  let guard = 0;
  while (env.dialogues.length && guard++ < (limit || 30)) {
    const dialogue = env.dialogues.shift();
    if (dialogue.onClose) dialogue.onClose();
  }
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

// --- Primeras Impresiones y conversaciones largas ---
check('62 Primeras Impresiones cargadas', Object.keys(NK.FIRST_IMPRESSIONS).length === 62);
check('18 conversaciones cargadas', Object.keys(NK.CONVERSATIONS).length === 18);
check('4 textos de impresión de piloto', Object.keys(NK.PILOT_IMPRINT_TEXTS).length === 4);
check('convRepeatMin es 2', NK.conversations.repeatMin() === 2);
NK.save = {
  data: { deaths: {}, firstImpressions: [], conversationsSeen: [] },
  persist() {},
};
check('sin muertes: primera llegada', NK.conversations.variantFor('boss:1') === 'first');
NK.save.data.deaths['nodo-1'] = { count: 2 };
check('dos muertes: tras caídas previas', NK.conversations.variantFor('boss:1') === 'repeat');
NK.save.data.deaths['guardian-alveolo'] = { count: 3 };
check('el guardián usa su propia clave', NK.conversations.variantFor('guardian:alveolo') === 'repeat');
const beforeDialogue = env.dialogues.length;
check('trigger de Primera Impresión encola', NK.firstImpressions.trigger('enemy:grunt') === true);
check('la Primera Impresión se marca vista', NK.firstImpressions.seen('enemy:grunt') === true);
check('no se repite', NK.firstImpressions.trigger('enemy:grunt') === false);
check('abre una tira no bloqueante', env.dialogues[beforeDialogue] && env.dialogues[beforeDialogue].mode === 'strip');
env.dialogues[beforeDialogue].onClose();
const beforeConversation = env.dialogues.length;
check('trigger de conversación encola', NK.conversations.trigger('boss:1') === true);
check('la conversación se marca vista', NK.conversations.seen('boss:1', 'repeat') === true);
check('no se repite la misma variante', NK.conversations.trigger('boss:1') === false);
check('la conversación abre modal', env.dialogues[beforeConversation] && env.dialogues[beforeConversation].mode === 'modal');
check('la Entrada no se muestra como diálogo', !env.dialogues[beforeConversation].lines.some((line) => line.text === NK.CONVERSATIONS['boss:1'].title));
env.dialogues[beforeConversation].onClose();
check('lista de Primeras Impresiones tiene 62', NK.firstImpressions.list().length === 62);
check('lista de conversaciones tiene 36 variantes', NK.conversations.list().length === 36);
check('10 llegadas de jefe', Object.keys(NK.ARRIVALS.boss).length === 10);
check('8 guardianes', Object.keys(NK.ARRIVALS.guardian).length === 8);
check('4 comics de final', Object.keys(NK.ENDING_COMICS).length === 4);
check('4 cierres de desenlace', Object.keys(NK.NARRATIVE_CLOSES).length === 4);
check('el Sello de Cero conserva el texto aprobado', /Núcleo de reimpresión… apagado/.test(NK.SEAL_CERO_TEXT));
const introBefore = env.intros.length;
check('playBossScene encola', NK.narrative.playBossScene(2, { id: 2, name: 'COLMENA' }) === true);
check('playBossScene abre la Primera Impresión primero', env.dialogues[0] && env.dialogues[0].kind === 'impression');
drain(env);
check('playBossScene termina en la intro del jefe', env.intros.length === introBefore + 1 && env.intros[env.intros.length - 1].line === NK.ARRIVALS.boss[2].appear);
NK.narrative.playGuardianScene('sincro', { name: 'SINCRO' });
check('la Primera Impresión del guardián incluye el reto', env.dialogues[0] && env.dialogues[0].lines.some((line) => line.text === NK.ARRIVALS.guardian.sincro.challenge));
drain(env);

let pass = 0;
let fail = 0;
for (const r of results) {
  if (r.ok) { pass++; console.log('OK   ' + r.name); }
  else { fail++; console.log('FAIL ' + r.name + (r.detail ? ' [' + r.detail + ']' : '')); }
}
console.log('\nRESULTADO NARRATIVE: ' + pass + '/' + results.length);
process.exit(fail ? 1 : 0);
