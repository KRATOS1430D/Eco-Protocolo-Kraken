/* ============================================================
   Eco - Protocolo Kraken
   Fase 2 de audio: verifica los enlaces reales (dano de casco,
   cambio de fase), la proteccion de voces, el mute, la
   intensidad por fase y el SILENCIO, sin audio fisico.
   ============================================================ */
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');
const noop = () => {};

function param() {
  return {
    value: 0, setValueAtTime: noop, linearRampToValueAtTime: noop,
    exponentialRampToValueAtTime: noop, cancelScheduledValues: noop, setTargetAtTime: noop,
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
  }
  createGain() { return node({ gain: param() }); }
  createOscillator() { this.osc++; return node({ type: '', frequency: param() }); }
  createBufferSource() { this.src++; return node({ buffer: null }); }
  createBiquadFilter() { return node({ type: '', frequency: param(), Q: param() }); }
  createBuffer(ch, len, rate) { return { duration: len / rate, getChannelData: () => new Float32Array(len) }; }
  resume() {}
}

function createHarness() {
  const ctx = {
    console,
    Math, Number, Array, Object, Set, Map, String, Boolean, JSON,
    Infinity, NaN, isFinite, parseInt, parseFloat, Date,
    URLSearchParams,
    location: { search: '' },
    navigator: { userAgent: 'node' },
    document: {
      createElement: () => ({ getContext: () => null, style: {} }),
      getElementById: () => null,
      querySelector: () => null,
      querySelectorAll: () => [],
      body: { classList: { add: noop, remove: noop } },
    },
    window: null,
    localStorage: { getItem: () => null, setItem: noop, removeItem: noop },
    performance: { now: () => 0 },
    requestAnimationFrame: noop,
    setTimeout: noop,
    clearTimeout: noop,
    setInterval: noop,
    clearInterval: noop,
    NK: {},
  };
  ctx.window = ctx;
  ctx.globalThis = ctx;
  vm.createContext(ctx);
  for (const file of ['js/rng.js', 'js/config.js', 'js/core.js', 'js/entities.js', 'js/bosses.js', 'js/director.js']) {
    vm.runInContext(fs.readFileSync(path.join(ROOT, file), 'utf8'), ctx, { filename: file });
  }
  ctx.AudioContext = FakeCtx;
  ctx.NK.ui = new Proxy({}, { get: () => noop });
  ctx.NK.input = { movement: () => ({ x: 0, y: 0 }), isFocus: () => false, isFiring: () => false };
  return ctx;
}

function setupBattle(ctx, bossId) {
  const NK = ctx.NK;
  const state = NK.state;
  state.W = 1280;
  state.H = 720;
  state.viewW = 1280;
  state.viewH = 720;
  state.mode = 'playing';
  state.runMode = 'campana';
  state.nodeIndex = bossId - 1;
  state.cycle = 1;
  state.diff = NK.DIFFICULTIES.contencion;
  state.time = 0;
  state.hitstop = 0;
  state.slowFactor = 1;
  state.invuln = 0;
  state.dodgeCooldown = 0;
  state.dodgeTime = 0;
  state.focus = false;
  state.buffs = { rapid: 0, triple: 0, pierce: 0, overdrive: 0, echo: 0, mirror: 0, aim: 0, drone: 0, nacre: 0, mucus: 0 };
  state.buffRanks = {};
  state.enemies = [];
  state.bullets = [];
  state.enemyBullets = [];
  state.bossBeams = [];
  state.bossCysts = [];
  state.bossRocks = [];
  state.bossHooks = [];
  state.bossWalls = [];
  state.bossTentacles = [];
  state.bossScars = [];
  state.calibrationLines = [];
  state.signalMarks = [];
  state.beams = [];
  state.particles = [];
  state.powerups = [];
  state.hazard = { lanes: [], strips: [] };
  state.ship = NK.SHIPS.vega;
  NK.entities.startPlayer();
  state.player.x = 640;
  state.player.y = 590;
  state.player.shield = 999;
  state.lives = 3;
  state.lifeSlots = 3;

  const def = NK.BOSSES.find((b) => b.id === bossId);
  assert.ok(def, `Jefe ${bossId} debe existir`);
  NK.bosses.spawn(def);
  state.boss.entering = false;
  state.boss.transition = 0;
  state.boss.dying = 0;
  state.boss.y = state.boss.baseY;
  return { NK, state, boss: state.boss };
}

const results = [];
function check(name, ok, detail) {
  results.push({ name, ok: !!ok, detail: detail || '' });
}
function spy(obj, name) {
  const original = obj[name];
  const record = { count: 0 };
  obj[name] = function () {
    record.count += 1;
    return original.apply(this, arguments);
  };
  return record;
}

const ctx = createHarness();
const NK = ctx.NK;
check('AudioContext de prueba disponible', NK.audio.ensure() === true);

const { state, boss } = setupBattle(ctx, 1);

/* 1. sfxHit al dano de casco, no al escudo. */
const hitSpy = spy(NK.audio, 'sfxHit');
state.player.shield = 0;
NK.players.local().lives = 3;
state.lives = 3;
NK.players.local().invuln = 0;
state.invuln = 0;
NK.entities.damagePilot(NK.players.local(), 'proyectil', { x: 100, y: 100 });
check('sfxHit se invoca al recibir dano de casco', hitSpy.count === 1 && state.lives === 2,
  'llamadas=' + hitSpy.count + ' vidas=' + state.lives);
hitSpy.count = 0;
state.player.shield = 1;
NK.players.local().invuln = 0;
state.invuln = 0;
NK.entities.damagePilot(NK.players.local(), 'proyectil', { x: 100, y: 100 });
check('el escudo absorbe sin sfxHit', hitSpy.count === 0, 'llamadas=' + hitSpy.count);

/* 2. advancePhase usa sfxPhaseShift y no sfxLevel. */
const phaseSpy = spy(NK.audio, 'sfxPhaseShift');
const levelSpy = spy(NK.audio, 'sfxLevel');
boss.hp = boss.maxHp * (1 - 1 / boss.phases) - 1;
NK.bosses.update(1 / 60);
check('advancePhase llama sfxPhaseShift y no sfxLevel',
  boss.phase === 2 && phaseSpy.count === 1 && levelSpy.count === 0,
  'fase=' + boss.phase + ' phaseShift=' + phaseSpy.count + ' level=' + levelSpy.count);
check('la musica recibe la intensidad de F2', NK.audio.music.phaseIntensity === 2,
  'intensity=' + NK.audio.music.phaseIntensity);

/* 3. Prioridad de voces: una voz alta nunca es expulsada por una baja. */
const fakeNode = () => ({ stop: noop });
NK.audio.voices = Array.from({ length: NK.JUICE.audioMaxVoices }, () => ({ node: fakeNode(), priority: 2, start: 0, end: 999 }));
const lowAdmitted = NK.audio.reserveVoice(fakeNode(), 999, 0);
const highAdmitted = NK.audio.reserveVoice(fakeNode(), 999, 2);
check('prioridad: voz alta protegida frente a una baja', lowAdmitted === false && highAdmitted === true,
  'low=' + lowAdmitted + ' high=' + highAdmitted);
NK.audio.voices = [];

/* 4. Mute respeta los sonidos nuevos. */
NK.audio.muted = true;
NK.audio.lowHullAt = null;
const oscBefore = NK.audio.ctx.osc;
NK.audio.sfxPhaseShift();
NK.audio.sfxGuardianDown();
NK.audio.sfxLowHull();
NK.audio.sfxVoiceBlip('IMPRESIÓN');
check('muted silencia phaseShift/guardianDown/lowHull/voiceBlip',
  NK.audio.ctx.osc === oscBefore, 'osciladores=' + (NK.audio.ctx.osc - oscBefore));
NK.audio.muted = false;

/* 5. Intensidad de fase y SILENCIO. */
NK.audio.musicScene('jefe-1');
const p1 = NK.audio.musicPhase(1);
const p2 = NK.audio.musicPhase(2);
const p3 = NK.audio.musicPhase(3);
check('phaseIntensity cambia entre F1/F2/F3', p1 === 1 && p2 === 2 && p3 === 3, `${p1}/${p2}/${p3}`);
NK.audio.musicSilence(12);
const stepBefore = NK.audio.music.step;
NK.audio.musicTick();
check('SILENCIO detiene la musica',
  NK.audio.music.silenceActive === true && NK.audio.music.step === stepBefore,
  'silencio=' + NK.audio.music.silenceActive + ' step=' + stepBefore + '->' + NK.audio.music.step);
NK.audio.cancelSilence();

/* 6. Haz: carga al telegrafiar y disparo al activarse. */
state.bossBeams = [];
state.hazard = { lanes: [], strips: [] };
const chargeSpy = spy(NK.audio, 'sfxBeamCharge');
const beamSpy = spy(NK.audio, 'sfxBeam');
NK.bosses.executeAttack({ type: 'beam', atX: 640, width: 46, charge: .9, active: .5 });
const chargeAtTell = chargeSpy.count;
const beamAtTell = beamSpy.count;
NK.entities.updateEffects(1.0);
check('haz: carga en el aviso y peso en el disparo',
  chargeAtTell === 1 && beamAtTell === 0 && beamSpy.count === 1,
  'carga=' + chargeAtTell + ' disparoAlAviso=' + beamAtTell + ' disparoFinal=' + beamSpy.count);

/* 7. Guardianes: aviso y colapso con sonido propio. */
state.miniboss = null;
const guardianDef = NK.MINIBOSSES.find((g) => g.key === 'crisol');
NK.entities.spawnMiniBoss(guardianDef);
const mini = state.miniboss;
mini.entering = false;
mini.tellTimer = 0;
mini.attackTimer = 0;
mini.auxTimer = 99;
const tellSpy = spy(NK.audio, 'sfxGuardianTell');
NK.entities.updateMiniBoss(1 / 60);
check('guardian: sfxGuardianTell al anunciar el paso', tellSpy.count === 1, 'llamadas=' + tellSpy.count);
const downSpy = spy(NK.audio, 'sfxGuardianDown');
mini.hp = 1;
NK.entities.damageMiniBoss(10);
check('guardian: sfxGuardianDown al colapsar', downSpy.count === 1 && state.miniboss === null,
  'llamadas=' + downSpy.count + ' miniboss=' + (state.miniboss ? 'vivo' : 'null'));

/* 8. Aviso de casco bajo con cooldown. */
const originalSfxr = NK.audio.sfxr;
let lowCalls = 0;
NK.audio.sfxr = function (name, overrides) {
  if (name === 'lowHull') lowCalls += 1;
  return originalSfxr.call(this, name, overrides);
};
NK.audio.lowHullAt = null;
NK.audio.ctx.currentTime = 100;
NK.audio.sfxLowHull();
NK.audio.sfxLowHull();
check('sfxLowHull respeta el cooldown de 8 s', lowCalls === 1, 'llamadas=' + lowCalls);
NK.audio.sfxr = originalSfxr;

let failed = 0;
for (const item of results) {
  if (!item.ok) failed += 1;
  console.log((item.ok ? 'OK   ' : 'FALLA') + ' ' + item.name + (item.ok ? '' : ' | ' + item.detail));
}
console.log('');
console.log('RESULTADO ' + (results.length - failed) + '/' + results.length);
process.exit(failed ? 1 : 0);
