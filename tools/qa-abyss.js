/* qa-abyss.js - Ruta 2, Paso 7: ABISMO, Nodos 8-10 y SILENCIO */
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.resolve(__dirname, '..');
const noop = () => {};

function createEnvironment() {
  const store = {};
  const sandbox = {
    console, setTimeout, clearTimeout, setInterval, clearInterval,
    requestAnimationFrame: noop, cancelAnimationFrame: noop,
    performance: { now: () => Date.now() },
    URLSearchParams: function (s) { this.get = () => null; this.has = () => false; this.forEach = noop; },
    location: { search: '', href: '' },
    navigator: { userAgent: 'node', maxTouchPoints: 0 },
    Image: function Image() {},
    localStorage: {
      getItem: (k) => (Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null),
      setItem: (k, v) => { store[k] = String(v); },
      removeItem: (k) => { delete store[k]; },
    },
    document: {
      addEventListener: noop, removeEventListener: noop,
      getElementById: () => ({ style: {}, classList: { add: noop, remove: noop, toggle: noop }, textContent: '' }),
      querySelector: () => null, querySelectorAll: () => [],
    },
  };
  sandbox.window = sandbox;
  sandbox.window.NK = {};
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);

  const load = (f) => vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), sandbox, { filename: f });
  load('js/rng.js');
  load('js/config.js');
  load('js/core.js');
  load('js/danmaku-core.js');
  sandbox.window.NK.ui = new Proxy({ showBanner: noop, updateHUD: noop, showToast: noop, showKrakenNote: noop, updateBossBar: noop, showBossBar: noop, showBossIntro: noop, hideFarewell: noop, showFarewell: noop }, { get: (t, p) => (p in t ? t[p] : noop) });
  load('js/entities.js');
  load('js/bosses.js');
  load('js/director.js');

  return { NK: sandbox.window.NK, store, sandbox };
}

const env = createEnvironment();
const NK = env.NK;

const results = [];
function check(name, ok, detail) {
  results.push({ name, ok, detail: detail || '' });
}

/* 1. La configuracion de ABISMO declara el Paso 7 completo. */
const abyss = NK.DIFFICULTIES.maximo.abyss;
check('ABISMO: Taller deshabilitado', abyss.noWorkshop === true);
check('ABISMO: genoma acumulado completo', abyss.fullGenome === true);
check('ABISMO: zona negada definida', !!(abyss.deniedZone && abyss.deniedZone.fromNode === 1 && abyss.deniedZone.expandNode === 8));
check('ABISMO: SILENCIO entre 10 y 15 s', !!(abyss.silence && abyss.silence.duration >= 10 && abyss.silence.duration <= 15),
  'duration=' + (abyss.silence && abyss.silence.duration));

/* 1b. Sin historial, ABISMO no inventa un genoma: cae en el carril central. */
NK.save.data.genomeArchive = { runs: [], active: null, summary: { total: 0, victories: 0, zones: Array(9).fill(0), causes: {} } };
check('genoma acumulado: sin historial no inventa lectura', NK.genome.aggregate() === null);
NK.save.data.maxProtocolUnlocked = true;
NK.save.data.settings.difficulty = 'maximo';
NK.director.startRun();
NK.state.mode = 'playing';
check('ABISMO sin historial: zona negada en el carril central', NK.state.deniedZone && NK.state.deniedZone.lane === 1,
  'lane=' + (NK.state.deniedZone && NK.state.deniedZone.lane));

/* 2. Genoma acumulado: resume el archivo, no la ultima incursion. */
const vectorA = NK.genome.normalize([1, 8, 10, 20, 30, 1, 6, 7, 8, 9, 1, 11]);
const vectorB = NK.genome.normalize([1, 2, 30, 40, 50, 2, 66, 77, 88, 99, 2, 22]);
NK.save.data.genomeArchive = {
  runs: [
    { vector: vectorA, victory: false, cause: 'haz', attack: 'haz' },
    { vector: vectorB, victory: true, cause: 'victoria', attack: 'proyectil' },
  ],
  active: null,
  summary: { total: 2, victories: 1, zones: [0, 0, 0, 0, 0, 0, 1, 0, 1], causes: { haz: 1, victoria: 1 } },
};
const aggregate = NK.genome.aggregate();
check('genoma acumulado: existe', !!aggregate && Array.isArray(aggregate.vector));
check('genoma acumulado: zona dominante del archivo', aggregate.vector[1] === 6,
  'zone=' + aggregate.vector[1]);
check('genoma acumulado: promedio de borde/disparo/foco',
  aggregate.vector[2] === 20 && aggregate.vector[3] === 30 && aggregate.vector[4] === 40,
  'edge=' + aggregate.vector[2] + ' fire=' + aggregate.vector[3] + ' focus=' + aggregate.vector[4]);
check('genoma acumulado: poder maximo', aggregate.vector[5] === 2, 'powers=' + aggregate.vector[5]);
check('genoma acumulado: peso de la celda dominante', Math.abs(aggregate.zoneScore - 0.5) < 0.001,
  'zoneScore=' + aggregate.zoneScore);

/* 3. La incursion ABISMO abre la zona negada en el carril dominante. */
function startAbyss() {
  NK.save.data.maxProtocolUnlocked = true;
  NK.save.data.settings.difficulty = 'maximo';
  NK.director.startRun();
  NK.state.player = { x: 300, y: 300, r: 15, shield: 0 };
  NK.state.nodeIndex = 0;
  NK.state.mode = 'playing';
}
startAbyss();
check('ABISMO: la zona negada arranca activa', !!(NK.state.deniedZone && NK.state.deniedZone.active));
check('ABISMO: el carril negado sale del genoma (zona 6 -> columna 0)',
  NK.state.deniedZone.lane === 0, 'lane=' + (NK.state.deniedZone && NK.state.deniedZone.lane));
check('ABISMO: el carril negado se anuncia', NK.state.deniedZone.announcedNode === 0,
  'announced=' + NK.state.deniedZone.announcedNode);

/* 4. Nodo 8: la zona se ensancha y pulsa; si pulsa, ocupa dos tercios. */
NK.state.nodeIndex = 7;
NK.state.deniedZone.expandTimer = 0;
NK.state.deniedZone.phase = 'off';
NK.director.tickDeniedZone(0.01);
check('Nodo 8: la zona se ensancha a dos carriles',
  NK.director.deniedLanes().length === 2, 'lanes=' + NK.director.deniedLanes().join(','));
NK.state.deniedZone.expandTimer = 0;
NK.director.tickDeniedZone(0.01);
check('Nodo 8: la zona pulsa y vuelve a un carril',
  NK.director.deniedLanes().length === 1, 'lanes=' + NK.director.deniedLanes().join(','));
check('Nodo 8: se avisa al entrar', NK.state.deniedZone.announcedNode === 8,
  'announced=' + NK.state.deniedZone.announcedNode);

/* 5. Nodo 9: hasta tres muertes pasadas, distintas, una por fase. */
NK.save.data.deaths = {
  'nodo-2': { attack: 'haz', count: 3, x: 100, y: 200 },
  'nodo-4': { attack: 'proyectil', count: 1, x: 300, y: 200 },
  'nodo-5': { attack: 'haz', count: 2, x: 120, y: 210 },
  'nodo-7': { attack: 'raiz', count: 1, x: 400, y: 200 },
};
const past = NK.bosses.pastDeathsFor(9);
check('Nodo 9: toma hasta 3 patrones', past.length === 3, 'total=' + past.length);
check('Nodo 9: prioriza la muerte mas repetida', past[0] && past[0].attack === 'haz',
  'primero=' + (past[0] && past[0].attack));
check('Nodo 9: no repite el mismo ataque', past.filter((entry) => entry.attack === 'haz').length === 1);
const fakeBoss = { def: { id: 9 }, attacks: [], timers: [], phase: 2, pastDeaths: past };
NK.bosses.armPastDeathFor(fakeBoss, 2);
check('Nodo 9: cada fase abre con un patron del registro',
  fakeBoss.attacks.length === 1 && fakeBoss.tellTimer === 1.4,
  'attacks=' + fakeBoss.attacks.length + ' tell=' + fakeBoss.tellTimer);
check('Nodo 9: el patron armado es del registro',
  fakeBoss.attacks[0] && fakeBoss.attacks[0].type === NK.bosses.replaySpecFor(past[1].attack, past[1]).type,
  'type=' + (fakeBoss.attacks[0] && fakeBoss.attacks[0].type));
check('Nodo 9: fuera del Nodo 9 no hay secuencia', NK.bosses.pastDeathsFor(8).length === 0);

/* 6. SILENCIO: informacion visual y carril que rota cada latido. */
const audio = NK.audio;
audio.musicSilence(abyss.silence.duration);
const info = audio.silenceInfo();
check('SILENCIO: se activa con duracion de 10 a 15 s', info.active === true && info.total >= 10 && info.total <= 15,
  'total=' + info.total);
audio.updateSilence(0.4);
const midway = audio.silenceInfo();
check('SILENCIO: el pulso visual avanza dentro del latido', midway.beat > 0.3 && midway.beat < 0.6,
  'beat=' + midway.beat);
check('SILENCIO: el tiempo restante baja', midway.remaining < abyss.silence.duration,
  'remaining=' + midway.remaining);

let beams = 0;
const originalBeam = NK.entities.spawnBossBeam;
NK.entities.spawnBossBeam = function () { beams++; return originalBeam.apply(NK.entities, arguments); };
const silenceBoss = { def: { id: 10 }, phase: 3, memoryPattern: { lanes: [2, 0, 1], step: 0 }, silence: null };
NK.state.W = 900;
NK.state.H = 600;
NK.state.enemyBullets = [{ x: 100, y: 100, vx: 0, vy: 50, r: 4 }];
const safe1 = NK.bosses.tickSilenceLanes(silenceBoss, 0.9);
const clearedBullets = NK.state.enemyBullets.length === 0;
const prewarn1 = silenceBoss.silenceNextSafeLane;
const firstBeams = beams;
const safe2 = NK.bosses.tickSilenceLanes(silenceBoss, 0.9);
NK.entities.spawnBossBeam = originalBeam;
check('SILENCIO: limpia balas al entrar', clearedBullets);
check('SILENCIO: cada latido cierra dos carriles', firstBeams === 2, 'beams=' + firstBeams);
check('SILENCIO: el carril seguro pasa a uno adyacente', safe1 === 2 && safe2 === 1 && Math.abs(safe2 - safe1) === 1, 'safe=' + safe1 + ',' + safe2);
check('SILENCIO: el preaviso marca el proximo carril un latido antes', prewarn1 === safe2, 'prewarn=' + prewarn1 + ' safe2=' + safe2);
check('SILENCIO: el carril seguro queda en el jefe', silenceBoss.silenceSafeLane === 1,
  'lane=' + silenceBoss.silenceSafeLane);

/* 6b. Anchura de carril y deriva de 60 s con dt irregular <= 1 frame. */
NK.state.W = 390;
const geom390 = NK.bosses.leviathanLaneGeometry();
check('LEVIATAN: ruta >= 110 px en 390 px', geom390.laneW >= 110, 'laneW=' + geom390.laneW);
NK.state.W = 1280;
const geom1280 = NK.bosses.leviathanLaneGeometry();
const crossTime = geom1280.laneW / NK.SHIPS.titan.speed;
check('LEVIATAN: cambiar de carril con la nave mas lenta <= 0.45 s', crossTime <= 0.45, 't=' + crossTime.toFixed(3));

const driftBoss = { def: { id: 10 }, phase: 3, memoryPattern: { lanes: [0, 1, 2], step: 0 }, silence: null };
const expectedBeat = NK.audio.musicBeat(2, 'jefe-10');
let elapsed = 0;
let beatsSeen = 0;
let prevLane = null;
const dts = [0.011, 0.023, 0.017, 0.009, 0.027, 0.013, 0.019];
for (let i = 0; elapsed < 60; i++) {
  const dt = dts[i % dts.length];
  elapsed += dt;
  const cur = NK.bosses.tickSilenceLanes(driftBoss, dt);
  if (cur !== prevLane) { beatsSeen += 1; prevLane = cur; }
}
const driftError = Math.abs(elapsed - (beatsSeen - 1) * expectedBeat);
const idealBeats = Math.floor(60 / expectedBeat) + 1;
check('SILENCIO: deriva de 60 s con dt irregular <= 1 frame', Math.abs(beatsSeen - idealBeats) <= 1,
  'beats=' + beatsSeen + ' ideal=' + idealBeats + ' err=' + driftError.toFixed(4));

/* 6c. Firma: nave quieta recibe dano; nave que sigue la secuencia no. */
function runSignatureSim(followSequence) {
  const e2 = createEnvironment();
  const N = e2.NK;
  N.save.data.maxProtocolUnlocked = true;
  N.save.data.settings.difficulty = 'maximo';
  N.director.startRun();
  N.state.W = 1280;
  N.state.H = 720;
  N.state.nodeIndex = 9;
  N.state.mode = 'playing';
  N.state.player = { x: N.bosses.leviathanLaneCenter(1), y: 580, r: 15, shield: 1, invuln: 0 };
  N.state.enemyBullets = [];
  N.state.bossBeams = [];
  N.bosses.spawn(N.BOSSES[9]);
  const b = N.state.boss;
  N.bosses.setPhaseForQA(b, 3);
  b.transition = 0;
  b.farewells.forEach((f) => { f.done = true; });
  b.farewell = null;
  N.audio.cancelSilence();
  const dm = N.bosses.leviathanDanmakuFor(b);
  N.bosses.executeAttack({ type: 'signature' });
  let hits = 0;
  for (let i = 0; i < 650; i++) {
    const dt = 0.01;
    if (followSequence) {
      const targetLane = dm.sigActive ? dm.sigSafe : 1;
      N.state.player.x = N.bosses.leviathanLaneCenter(targetLane);
    }
    N.bosses.update(dt);
    for (let j = N.state.bossBeams.length - 1; j >= 0; j--) {
      const beam = N.state.bossBeams[j];
      beam.t = (beam.t || 0) + dt;
      if (beam.t >= beam.charge && beam.t < beam.charge + beam.active) {
        if (Math.abs(N.state.player.x - beam.x) <= beam.width * 0.5 + N.state.player.r) {
          hits += 1;
        }
      }
      if (beam.t >= beam.charge + beam.active) N.state.bossBeams.splice(j, 1);
    }
  }
  return hits;
}
check('FIRMA: nave quieta recibe dano', runSignatureSim(false) > 0);
check('FIRMA: nave que sigue la secuencia no recibe dano', runSignatureSim(true) === 0);

/* 6d. ABISMO firma: tras centro, el carril real coincide con el preaviso. */
function runAbyssCenterFollowup(bulletSide) {
  const e2 = createEnvironment();
  const N = e2.NK;
  N.save.data.maxProtocolUnlocked = true;
  N.save.data.settings.difficulty = 'maximo';
  N.director.startRun();
  N.state.W = 1280;
  N.state.H = 720;
  N.state.nodeIndex = 9;
  N.state.mode = 'playing';
  N.state.player = { x: N.bosses.leviathanLaneCenter(1), y: 580, r: 15, shield: 1, invuln: 0 };
  N.state.enemyBullets = [];
  N.state.bossBeams = [];
  N.bosses.spawn(N.BOSSES[9]);
  const b = N.state.boss;
  N.bosses.setPhaseForQA(b, 3);
  b.transition = 0;
  b.farewells.forEach((f) => { f.done = true; });
  b.farewell = null;
  N.audio.cancelSilence();
  const bx = bulletSide === 'right' ? N.state.W * 0.8 : N.state.W * 0.2;
  for (let k = 0; k < 6; k++) N.state.enemyBullets.push({ x: bx, y: 300, vx: 0, vy: 0, r: 4 });
  const dm = N.bosses.leviathanDanmakuFor(b);
  N.bosses.executeAttack({ type: 'signature' });
  const steps = [];
  let prevStep = 0;
  for (let i = 0; i < 650 && dm.sigActive; i++) {
    const prevBeamLen = N.state.bossBeams.length;
    const prevTimers = dm.telegraphs.slots.map((s) => (s.active ? s.timer : -1));
    N.bosses.update(0.01);
    if (dm.sigStep > prevStep) {
      prevStep = dm.sigStep;
      const freshBeams = N.state.bossBeams.slice(prevBeamLen);
      const openLanes = [0, 1, 2].filter((lane) => {
        const cx = N.bosses.leviathanLaneCenter(lane);
        return !freshBeams.some((beam) => Math.abs(cx - beam.x) <= beam.width * 0.5);
      });
      const safeSlot = dm.telegraphs.slots.find((s, idx) => s.active && s.mode === 'safe' && s.timer > prevTimers[idx]);
      steps.push({ realSafe: openLanes.length === 1 ? openLanes[0] : -1, announcedNext: safeSlot ? safeSlot.lane : -1 });
    }
  }
  return steps;
}
const rightImb = runAbyssCenterFollowup('right');
const leftImb = runAbyssCenterFollowup('left');
check('FIRMA ABISMO (balas a la derecha): paso 2 coincide con preaviso del centro',
  rightImb.length >= 3 && rightImb[1].realSafe === 1 && rightImb[1].announcedNext === 0 && rightImb[2].realSafe === rightImb[1].announcedNext,
  JSON.stringify(rightImb.slice(0, 3)));
check('FIRMA ABISMO (balas a la izquierda): paso 2 coincide con preaviso del centro',
  leftImb.length >= 3 && leftImb[1].realSafe === 1 && leftImb[1].announcedNext === 2 && leftImb[2].realSafe === leftImb[1].announcedNext,
  JSON.stringify(leftImb.slice(0, 3)));

/* 7. Fuera de ABISMO no hay zona negada. */
NK.save.data.settings.difficulty = 'cerco';
NK.director.startRun();
check('CERCO: no activa la zona negada', NK.state.deniedZone === null,
  'denied=' + String(NK.state.deniedZone));

let passed = 0;
for (const r of results) {
  console.log((r.ok ? 'OK   ' : 'FALLA') + ' ' + r.name + (r.detail ? ' [' + r.detail + ']' : ''));
  if (r.ok) passed++;
}
console.log('\nRESULTADO ABYSS: ' + passed + '/' + results.length);
process.exit(passed === results.length ? 0 : 1);
