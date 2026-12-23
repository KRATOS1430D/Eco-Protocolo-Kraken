'use strict';
/* qa-audio-presets.js: presets de juego, fallback, pulso SILENCIO y voces. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const noop = () => {};
function param() { return { value: 0, setValueAtTime: noop, linearRampToValueAtTime: noop, exponentialRampToValueAtTime: noop, cancelScheduledValues: noop, setTargetAtTime: noop }; }
function node(extra) { return Object.assign({ connect: noop, disconnect: noop, start: noop, stop: noop }, extra || {}); }
class FakeAudioContext {
  constructor() { this.currentTime = 0; this.sampleRate = 8000; this.destination = node(); this.state = 'running'; this.frequencies = []; this.stops = []; }
  createGain() { return node({ gain: param() }); }
  createOscillator() {
    const frequency = param();
    frequency.setValueAtTime = (value) => this.frequencies.push(value);
    frequency.exponentialRampToValueAtTime = (value) => this.frequencies.push(value);
    return node({ type: '', frequency, stop: (at) => this.stops.push(at) });
  }
  createBufferSource() { return node({ buffer: null }); }
  createBiquadFilter() { return node({ type: '', frequency: param(), Q: param() }); }
  createBuffer(channels, length) { return { duration: length / this.sampleRate, getChannelData: () => new Float32Array(length) }; }
  resume() { return Promise.resolve(); }
}
const sandbox = {
  console, Math, Number, Array, Object, Set, Map, String, Boolean, JSON, Date, parseInt, parseFloat, isFinite,
  URLSearchParams, location: { search: '' }, navigator: { userAgent: 'node' },
  setTimeout: noop, clearTimeout: noop, setInterval: () => 1, clearInterval: noop, requestAnimationFrame: noop,
  localStorage: { getItem: () => null, setItem: noop, removeItem: noop },
  document: { addEventListener: noop, getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], body: { classList: { add: noop, remove: noop } } },
};
sandbox.window = sandbox; sandbox.globalThis = sandbox; sandbox.NK = {};
vm.createContext(sandbox);
for (const file of ['js/rng.js', 'js/config.js', 'js/core.js']) vm.runInContext(fs.readFileSync(path.join(root, file), 'utf8'), sandbox, { filename: file });
sandbox.AudioContext = FakeAudioContext;
const NK = sandbox.NK;
const checks = [];
function check(name, fn) { try { fn(); checks.push([name, true, '']); } catch (e) { checks.push([name, false, e.message]); } }

check('four approved eco-kraken-audio-v1 profiles and exact values', () => {
  const p = NK.AUDIO_PRESETS_V1;
  assert.equal(p.format, 'eco-kraken-audio-v1');
  assert.deepEqual(Object.keys(p).filter((k) => k !== 'format').sort(), ['hive', 'leviathan_abyss', 'oracle', 'vigia']);
  for (const [key, bpm, rootMidi, cutoff, tension, master, layers, sfx] of [
    ['vigia',96,38,1650,38,.78,[.85,.58,.45,.65],[[.58,.22],[.42,.30],[.72,.48],[.34,.52],[.68,.24],[.48,.65],[.68,.40]]],
    ['oracle',122,41,2600,58,.76,[.62,.88,.55,.72],[[.62,.20],[.55,.26],[.82,.36],[.44,.42],[.74,.22],[.58,.62],[.78,.35]]],
    ['hive',158,37,4200,78,.74,[.82,.76,.90,.35],[[.64,.16],[.68,.22],[.76,.28],[.40,.34],[.78,.18],[.44,.58],[.82,.28]]],
    ['leviathan_abyss',158,33,1950,96,.80,[1,.64,.88,.96],[[.50,.18],[.32,.38],[.54,.40],[.22,.68],[.60,.22],[.26,.90],[.72,.38]]],
  ]) assert.deepEqual([p[key].bpm, p[key].rootMidi, p[key].cutoff, p[key].tension, p[key].master], [bpm, rootMidi, cutoff, tension, master]);
  for (const [key, , , , , , layers, sfx] of [
    ['vigia',96,38,1650,38,.78,[.85,.58,.45,.65],[[.58,.22],[.42,.30],[.72,.48],[.34,.52],[.68,.24],[.48,.65],[.68,.40]]],
    ['oracle',122,41,2600,58,.76,[.62,.88,.55,.72],[[.62,.20],[.55,.26],[.82,.36],[.44,.42],[.74,.22],[.58,.62],[.78,.35]]],
    ['hive',158,37,4200,78,.74,[.82,.76,.90,.35],[[.64,.16],[.68,.22],[.76,.28],[.40,.34],[.78,.18],[.44,.58],[.82,.28]]],
    ['leviathan_abyss',158,33,1950,96,.80,[1,.64,.88,.96],[[.50,.18],[.32,.38],[.54,.40],[.22,.68],[.60,.22],[.26,.90],[.72,.38]]],
  ]) {
    assert.deepEqual(['bass','arp','perc','drone'].map((name) => p[key].layers[name].vol), layers);
    assert.deepEqual(['shoot','impact','telegraph','bossring','dash','phasebreak','lowhp'].map((name) => [p[key].sfx[name].tone,p[key].sfx[name].dur]), sfx);
  }
});
check('snapshot loader accepts sandbox object shape and rejects other formats', () => {
  const snapshot = Object.assign({ format: 'eco-kraken-audio-v1' }, NK.AUDIO_PRESETS_V1.vigia);
  snapshot.layers.bass = { vol: .4, mute: true, solo: false };
  const loaded = NK.audio.loadPresetV1(snapshot);
  assert.equal(loaded.layers.bass.vol, .4); assert.equal(loaded.layers.bass.mute, true);
  assert.equal(NK.audio.loadPresetV1({ format: 'other' }), null);
});
check('scene mapping selects profiles and clean fallback for other bosses', () => {
  NK.state.diff = NK.DIFFICULTIES.cerco;
  NK.audio.musicScene('jefe-1'); assert.equal(NK.audio.music.targetBpm, 96); assert.equal(NK.audio.music.presetKey, 'vigia');
  NK.audio.musicScene('jefe-2'); assert.equal(NK.audio.music.presetKey, 'hive');
  NK.audio.musicScene('jefe-9'); assert.equal(NK.audio.music.presetKey, 'oracle');
  NK.audio.musicScene('jefe-3'); assert.equal(NK.audio.music.activePreset, null); assert.equal(NK.audio.music.targetBpm, 142);
  NK.state.diff = NK.DIFFICULTIES.maximo;
  NK.audio.musicScene('jefe-10'); assert.equal(NK.audio.music.presetKey, 'leviathan_abyss');
});
check('LEVIATAN SILENCIO uses two beats from its live 158 BPM', () => {
  const beat = NK.audio.musicBeat(2, 'jefe-10');
  assert.ok(Math.abs(beat - 60 / 158 * 2) < 1e-12);
  NK.audio.musicSilence(12); assert.ok(Math.abs(NK.audio.music.silenceBeat - beat) < 1e-12);
  NK.audio.updateSilence(beat / 2); assert.ok(NK.audio.silenceInfo().beat > .49 && NK.audio.silenceInfo().beat < .51);
});
check('critical boss telegraph and player shot preempt minor explosion voices', () => {
  NK.audio.ensure();
  const fake = () => ({ stop: noop });
  NK.audio.voices = Array.from({ length: NK.JUICE.audioMaxVoices }, (_, i) => ({ node: fake(), priority: NK.JUICE.voicePriorityHigh, start: i, end: 999 }));
  assert.equal(NK.audio.reserveVoice(fake(), 999, NK.JUICE.voicePriorityNormal), false);
  assert.equal(NK.audio.reserveVoice(fake(), 999, NK.JUICE.voicePriorityCritical), true);
  assert.equal(NK.JUICE.voicePriorityCritical, 3);
  NK.state.diff = NK.DIFFICULTIES.maximo;
  NK.audio.musicScene('jefe-10');
  NK.audio.voices = [];
  const requested = [];
  const reserve = NK.audio.reserveVoice;
  NK.audio.reserveVoice = (_node, _end, priority) => { requested.push(priority); return true; };
  const before = NK.audio.ctx.frequencies.length;
  NK.audio.sfxShoot();
  assert.equal(NK.audio.ctx.frequencies[before], 840);
  assert.equal(NK.audio.ctx.frequencies[before + 1], 210);
  assert.ok(requested.length && requested.every((priority) => priority === NK.JUICE.voicePriorityCritical));
  requested.length = 0;
  NK.audio.sfxBeamCharge();
  assert.ok(requested.length && requested.every((priority) => priority === NK.JUICE.voicePriorityCritical));
  requested.length = 0;
  NK.audio.sfxExplosion(false);
  assert.ok(requested.length && requested.every((priority) => priority === NK.JUICE.voicePriorityLow));
  NK.audio.reserveVoice = reserve;
});
check('AudioContext absence is a safe no-op', () => {
  const noAudio = { console, Math, Number, Array, Object, Set, Map, String, Boolean, JSON, Date, parseInt, parseFloat, isFinite,
    URLSearchParams, location: { search: '' }, navigator: { userAgent: 'node' }, setTimeout: noop, clearTimeout: noop,
    setInterval: () => 1, clearInterval: noop, requestAnimationFrame: noop, localStorage: sandbox.localStorage, document: sandbox.document };
  noAudio.window = noAudio; noAudio.globalThis = noAudio; noAudio.NK = {};
  vm.createContext(noAudio);
  for (const file of ['js/rng.js', 'js/config.js', 'js/core.js']) vm.runInContext(fs.readFileSync(path.join(root, file), 'utf8'), noAudio, { filename: file });
  assert.equal(noAudio.NK.audio.ensure(), false);
  assert.doesNotThrow(() => noAudio.NK.audio.musicScene('jefe-10'));
});

let passed = 0;
for (const [name, ok, detail] of checks) { console.log((ok ? 'OK   ' : 'FAIL ') + name + (detail ? ' - ' + detail : '')); if (ok) passed++; }
console.log('RESULTADO: ' + (passed === checks.length ? 'PASS' : 'FAIL') + ' (' + passed + '/' + checks.length + ')');
process.exit(passed === checks.length ? 0 : 1);
