'use strict';
/* qa-sfxr.js - Verifica el generador WebAudio sin archivos de sonido.
   Comprueba que los metodos sfx* llaman al sintetizador sin errores, que
   el sub-oscilador se crea, que el tope de voces se respeta y que la tabla
   de parametros sigue completa. */

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.resolve(__dirname, '..');
const noop = () => {};
function param() {
  return {
    value: 0, setValueAtTime: noop, linearRampToValueAtTime: noop,
    exponentialRampToValueAtTime: noop, cancelScheduledValues: noop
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
    this.osc = 0;
    this.src = 0;
    this.filters = 0;
  }
  createGain() { return node({ gain: param() }); }
  createOscillator() { this.osc++; return node({ type: '', frequency: param() }); }
  createBufferSource() { this.src++; return node({ buffer: null }); }
  createBiquadFilter() { this.filters++; return node({ type: '', frequency: param() }); }
  createBuffer(ch, len, rate) { return { duration: len / rate, getChannelData: () => new Float32Array(len) }; }
  resume() {}
}

const sandbox = {
  console, setTimeout, clearTimeout, setInterval, clearInterval,
  URLSearchParams: function () { this.get = () => null; this.has = () => false; this.forEach = noop; },
  location: { search: '', href: '' },
  navigator: { userAgent: 'node', maxTouchPoints: 0 },
  Image: function () {},
  localStorage: { getItem: () => null, setItem: noop, removeItem: noop },
  document: {
    addEventListener: noop, removeEventListener: noop,
    getElementById: () => ({ style: {}, classList: { add: noop, remove: noop, toggle: noop }, textContent: '' }),
    querySelector: () => null, querySelectorAll: () => []
  }
};
sandbox.window = sandbox;
sandbox.window.NK = {};
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
for (const file of ['js/rng.js', 'js/config.js', 'js/core.js']) {
  vm.runInContext(fs.readFileSync(path.join(root, file), 'utf8'), sandbox, { filename: file });
}
sandbox.window.AudioContext = FakeCtx;

const NK = sandbox.window.NK;
const checks = [];
function check(name, ok, detail) { checks.push({ name, ok: !!ok, detail }); }

try {
  NK.audio.ensure();
  const names = Object.keys(NK.audio).filter(k => /^sfx[A-Z]/.test(k) && typeof NK.audio[k] === 'function');
  const errors = [];
  for (const n of names) {
    try { n === 'sfxExplosion' ? NK.audio.sfxExplosion(true) : NK.audio[n](); }
    catch (e) { errors.push(n + ':' + e.message); }
  }
  check('metodos sfx*', names.length >= 34, 'cantidad=' + names.length);
  const required = ['sfxPhaseShift', 'sfxBeamCharge', 'sfxGuardianTell', 'sfxGuardianDown', 'sfxLowHull', 'sfxVoiceBlip'];
  check('metodos nuevos presentes', required.every(n => typeof NK.audio[n] === 'function'),
    required.filter(n => typeof NK.audio[n] !== 'function').join(',') || 'todos');
  check('sin errores al disparar', errors.length === 0, JSON.stringify(errors));

  const before = NK.audio.ctx.osc;
  NK.audio.sfxr('bossDeath');
  const bossVoices = NK.audio.ctx.osc - before;
  check('sub-oscilador en bossDeath', bossVoices === 2, 'osciladores=' + bossVoices);
  check('tope de voces', NK.audio.voices.length <= NK.JUICE.audioMaxVoices,
    NK.audio.voices.length + '/' + NK.JUICE.audioMaxVoices);
  const fakeNode = () => ({ stop: noop });
  NK.audio.voices = Array.from({ length: NK.JUICE.audioMaxVoices }, () => ({ node: fakeNode(), priority: 2, start: 0, end: 999 }));
  const lowAdmitted = NK.audio.reserveVoice(fakeNode(), 999, 0);
  const highAdmitted = NK.audio.reserveVoice(fakeNode(), 999, 2);
  check('prioridad: una voz alta no se expulsa', lowAdmitted === false && highAdmitted === true,
    'low=' + lowAdmitted + ' high=' + highAdmitted);
  NK.audio.voices = [];
  NK.audio.lowHullAt = null;
  NK.audio.muted = true;
  const oscBefore = NK.audio.ctx.osc;
  NK.audio.sfxPhaseShift(); NK.audio.sfxGuardianDown(); NK.audio.sfxLowHull(); NK.audio.sfxVoiceBlip('IMPRESIÓN');
  check('mute silencia los sonidos nuevos', NK.audio.ctx.osc === oscBefore, 'osciladores=' + (NK.audio.ctx.osc - oscBefore));
  NK.audio.muted = false;

  const sfxr = NK.JUICE.sfxr || {};
  const sounds = sfxr.sounds || {};
  const keys = Object.keys(sounds);
  check('tabla de sonidos', keys.length === 56, 'cantidad=' + keys.length);
  check('envolvente seca', sfxr.attackDefault === .004 && sfxr.sustainDefault === .35,
    'attack=' + sfxr.attackDefault + ' sustain=' + sfxr.sustainDefault);
  check('suavizado de agudos', sfxr.sfxLowpass > 0,
    'sfxLowpass=' + sfxr.sfxLowpass);
  const bad = keys.filter(k => !sounds[k] || !sounds[k].wave || !sounds[k].dur || sounds[k].vol == null);
  check('parametros completos', bad.length === 0, JSON.stringify(bad));
} catch (e) {
  check('ejecucion', false, e.message);
}

let passed = 0;
for (const c of checks) {
  console.log((c.ok ? 'OK   ' : 'FAIL ') + c.name + (c.detail ? ' - ' + c.detail : ''));
  if (c.ok) passed++;
}
console.log('RESULTADO: ' + (passed === checks.length ? 'PASS' : 'FAIL') + ' (' + passed + '/' + checks.length + ')');
process.exit(passed === checks.length ? 0 : 1);
