'use strict';
/* qa-audio-review.js - Paso 8: revision de audio sin reescribir el motor.
   Verifica mute persistente, duck en avisos de jefe y centro tonal segun
   el genoma. Usa un AudioContext falso y un localStorage compartido para
   simular una recarga. */

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.resolve(__dirname, '..');
const noop = () => {};

function param() {
  return {
    value: 0, setValueAtTime: noop, linearRampToValueAtTime: noop,
    exponentialRampToValueAtTime: noop, cancelScheduledValues: noop, setTargetAtTime: noop
  };
}
function node(extra) {
  return Object.assign({ connect: noop, disconnect: noop, start: noop, stop: noop }, extra || {});
}
class FakeCtx {
  constructor() {
    this.currentTime = 0;
    this.sampleRate = 44100;
    this.destination = node();
    this.state = 'running';
  }
  createGain() { return node({ gain: param() }); }
  createOscillator() { return node({ type: '', frequency: param() }); }
  createBufferSource() { return node({ buffer: null }); }
  createBiquadFilter() { return node({ type: '', frequency: param(), Q: param() }); }
  createBuffer(ch, len, rate) { return { duration: len / rate, getChannelData: () => new Float32Array(len) }; }
}

function createEnv(store) {
  const sandbox = {
    console, setTimeout: noop, clearTimeout: noop, setInterval: noop, clearInterval: noop,
    requestAnimationFrame: noop, cancelAnimationFrame: noop,
    performance: { now: () => Date.now() },
    URLSearchParams: function () { this.get = () => null; this.has = () => false; this.forEach = noop; },
    location: { search: '', href: '' },
    navigator: { userAgent: 'node', maxTouchPoints: 0 },
    Image: function () {},
    localStorage: {
      getItem: (k) => (Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null),
      setItem: (k, v) => { store[k] = String(v); },
      removeItem: (k) => { delete store[k]; },
    },
    document: {
      addEventListener: noop, removeEventListener: noop,
      getElementById: () => ({ style: {}, classList: { add: noop, remove: noop, toggle: noop }, textContent: '' }),
      querySelector: () => null, querySelectorAll: () => [], body: { classList: { contains: () => false } },
    },
  };
  sandbox.window = sandbox;
  sandbox.window.NK = {};
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  for (const f of ['js/rng.js', 'js/config.js', 'js/core.js']) {
    vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), sandbox, { filename: f });
  }
  sandbox.window.AudioContext = FakeCtx;
  return sandbox.window.NK;
}

const results = [];
function check(name, ok, detail) { results.push({ name, ok: !!ok, detail: detail || '' }); }

/* 1. Mute persistente entre recargas. */
const store = {};
const nk1 = createEnv(store);
nk1.audio.ensure();
nk1.audio.toggleMute();
check('mute se guarda al activarlo', nk1.save.data.settings.muted === true,
  'guardado=' + nk1.save.data.settings.muted);
check('master queda en 0 al silenciar', nk1.audio.master.gain.value === 0,
  'gain=' + nk1.audio.master.gain.value);
const nk2 = createEnv(store);
nk2.save.load();
nk2.audio.ensure();
check('mute sobrevive a la recarga', nk2.audio.muted === true, 'enMemoria=' + nk2.audio.muted);
nk2.audio.setVolume(0.5, true);
check('subir volumen quita el mute y lo guarda',
  nk2.audio.muted === false && nk2.save.data.settings.muted === false,
  'muted=' + nk2.audio.muted + ' guardado=' + nk2.save.data.settings.muted);

/* 2. Duck al sonar el aviso de jefe (una sola vez, no cuatro). */
let ducks = 0;
const realDuck = nk2.audio.duckMusic.bind(nk2.audio);
nk2.audio.duckMusic = function () { ducks++; return realDuck(); };
nk2.audio.sfxBossAlert();
check('aviso de jefe baja la musica una vez', ducks === 1, 'llamadas=' + ducks);

/* 3. Centro tonal segun el genoma dominante. */
const vector = nk2.genome.normalize([1, 8, 200, 10, 20, 0, 3, 4, 5, 6, 7, 8]);
nk2.save.data.genomeArchive = {
  runs: [{ vector, victory: false, cause: 'haz', attack: 'haz' }],
  active: null,
  summary: { total: 1, victories: 0, zones: [0, 0, 0, 0, 0, 0, 0, 0, 1], causes: {} },
};
// zona 8 -> +4, rasgo dominante borde -> -2 = +2 semitonos.
check('genoma dominante desplaza el tono', nk2.audio.tonalShift() === 2,
  'shift=' + nk2.audio.tonalShift());
nk2.audio.musicScene('jefe-1');
check('el tema de jefe toma el desplazamiento', nk2.audio.music.transpose === 2,
  'transpose=' + nk2.audio.music.transpose);

/* 4. Intensidad por fase y SILENCIO. */
nk2.audio.musicPhase(1);
const p1 = nk2.audio.music.phaseIntensity;
nk2.audio.musicPhase(2);
const p2 = nk2.audio.music.phaseIntensity;
nk2.audio.musicPhase(3);
const p3 = nk2.audio.music.phaseIntensity;
check('intensidad de fase F1/F2/F3', p1 === 1 && p2 === 2 && p3 === 3, `${p1}/${p2}/${p3}`);
nk2.audio.musicSilence(12);
const stepBefore = nk2.audio.music.step;
nk2.audio.musicTick();
check('SILENCIO detiene la musica', nk2.audio.music.silenceActive && nk2.audio.music.step === stepBefore,
  'silencio=' + nk2.audio.music.silenceActive + ' step=' + stepBefore + '->' + nk2.audio.music.step);

nk2.audio.musicScene('portada');
check('portada no se transpone', nk2.audio.music.transpose === 0,
  'transpose=' + nk2.audio.music.transpose);
check('portada reinicia la intensidad', nk2.audio.music.phaseIntensity === 1,
  'intensity=' + nk2.audio.music.phaseIntensity);
nk2.save.data.genomeArchive = { runs: [], active: null, summary: { total: 0, victories: 0, zones: Array(9).fill(0), causes: {} } };
check('sin historial no hay desplazamiento', nk2.audio.tonalShift() === 0,
  'shift=' + nk2.audio.tonalShift());

let passed = 0;
for (const r of results) {
  console.log((r.ok ? 'OK   ' : 'FAIL ') + r.name + (r.detail ? ' - ' + r.detail : ''));
  if (r.ok) passed++;
}
console.log('RESULTADO: ' + (passed === results.length ? 'PASS' : 'FAIL') + ' (' + passed + '/' + results.length + ')');
process.exit(passed === results.length ? 0 : 1);
