'use strict';
/* qa-expansion.js - Verifica las funciones anadidas con aprobacion de canon:
   Nodo 0 (La Semilla), Modo Espejo, fusiones temporales, eco-parasito,
   libreas por desenlace y el fix de rueda del raton. */

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.resolve(__dirname, '..');
const noop = () => {};

function createEnv() {
  const store = {};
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
  const load = (f) => vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), sandbox, { filename: f });
  for (const f of ['js/rng.js', 'js/config.js', 'js/core.js']) load(f);
  sandbox.window.NK.ui = new Proxy({}, { get: () => noop });
  for (const f of ['js/entities.js', 'js/bosses.js', 'js/director.js']) load(f);
  return sandbox.window.NK;
}

const results = [];
function check(name, ok, detail) { results.push({ name, ok: !!ok, detail: detail || '' }); }

const NK = createEnv();

/* 1. Configuracion canonica. */
check('Nodo 0 definido fuera de los 10 Nodos',
  !!NK.SEED_BOSS && NK.SEED_BOSS.id === 0 && !NK.BOSSES.some(b => b.id === 0));
check('cinco fusiones temporales', (NK.TEMPORAL_FUSIONS || []).length === 5,
  'cantidad=' + (NK.TEMPORAL_FUSIONS || []).length);
check('cinco libreas de desenlace', (NK.FINAL_SKINS || []).length === 5,
  'cantidad=' + (NK.FINAL_SKINS || []).length);
check('parasito con desbloqueo en Nodo 7',
  !!(NK.ENEMY_TYPES && NK.ENEMY_TYPES.parasite && NK.ENEMY_TYPES.parasite.unlockNode === 7));

/* 2. Ajustes nuevos con sanificacion. */
NK.save.data.settings.mirrorMode = true;
NK.save.data.settings.seedPrologue = true;
NK.save.data.endings = [];
NK.save.load();
check('espejo se apaga sin desenlaces', NK.save.data.settings.mirrorMode === false,
  'mirrorMode=' + NK.save.data.settings.mirrorMode);
check('prologo se sanifica como booleano', typeof NK.save.data.settings.seedPrologue === 'boolean');

/* 3. Nodo 0: se abre fuera del indice y no toca records. */
NK.save.data.settings.seedPrologue = true;
NK.save.data.settings.runMode = 'campana';
NK.director.startRun();
const st = NK.state;
check('prologo queda pendiente al iniciar', st.seedPending === true);
st.invuln = 1e9;
for (let i = 0; i < 120 && !st.boss; i++) { st.invuln = 1e9; NK.director.update(0.05); }
check('La Semilla aparece con id 0', !!st.boss && st.boss.def.id === 0,
  'id=' + (st.boss && st.boss.def.id));
check('Nodo 0 no avanza el indice', st.nodeIndex === 0, 'nodeIndex=' + st.nodeIndex);
const recordsAntes = JSON.stringify(NK.save.data.records);
NK.director.onBossDefeated(NK.SEED_BOSS);
check('Nodo 0 no modifica records', JSON.stringify(NK.save.data.records) === recordsAntes);
check('Nodo 0 cierra y vuelve a Amenaza', st.seedEncounter === false && !st.seedPending && st.mode === 'playing');

/* 4. Modo Espejo. */
NK.save.data.endings = ['repair'];
NK.save.data.settings.mirrorMode = true;
NK.save.data.settings.seedPrologue = false;
NK.save.data.genomeArchive = {
  runs: [{ vector: NK.genome.normalize([1, 5, 120, 40, 30, 1, 3, 4, 5, 6, 7, 8]), victory: false, cause: 'haz' }],
  active: null,
  summary: { total: 1, victories: 0, zones: Array(9).fill(0), causes: {} },
};
NK.director.startRun();
check('espejo activo con desenlace', NK.state.mirrorMode === true);
check('fuentes de lectura disponibles', Array.isArray(NK.bosses.mirrorSources()) && NK.bosses.mirrorSources().length > 0,
  'fuentes=' + NK.bosses.mirrorSources().join(','));
NK.director.startBoss();
const mb = NK.state.boss;
check('jefe armado con patrones espejo', !!mb && Array.isArray(mb.mirrorSpecs) && mb.mirrorSpecs.length > 0,
  'patrones=' + (mb && mb.mirrorSpecs ? mb.mirrorSpecs.length : 0));
check('aura de espejo activa', !!(mb && mb.mirrorAura));
check('patrones marcados', !!(mb && mb.mirrorSpecs.every(s => s.mirrorPattern === true)));

/* 5. Fusiones temporales. */
const st2 = NK.state;
st2.buffs.aim = 8; st2.buffs.mirror = 8;
NK.entities.activateTemporalFusions();
check('fusion se activa 6 s', st2.fusions && st2.fusions['pulso-espejo'] === 6,
  'dur=' + (st2.fusions && st2.fusions['pulso-espejo']));
check('fusion queda registrada como usada', st2.fusionUsed.indexOf('pulso-espejo') >= 0);
st2.invuln = 1e9;
NK.director.update(7);
check('fusion expira y sale de la lista',
  !st2.fusions['pulso-espejo'] && st2.activeFusions.indexOf('pulso-espejo') < 0);
NK.entities.activateTemporalFusions();
check('fusion no se reimprime en la misma incursion', !st2.fusions['pulso-espejo']);

/* 6. Eco-parasito: robo y devolucion. */
st2.buffs.prism = 5;
const parasito = NK.entities.spawnEnemy('parasite', { x: st2.player.x, y: st2.player.y - 40 });
check('parasito robó un injerto', NK.entities.stealPowerFromPlayer(parasito) === true
  && parasito.stolen === 'prism' && st2.buffs.prism === 0,
  'robado=' + (parasito && parasito.stolen));
const antes = st2.powerups.length;
NK.entities.damageEnemy(parasito, 9999);
const capsula = st2.powerups.slice(antes).find(p => p.graft && p.fromParasite);
check('al morir devuelve capsula dorada', !!capsula && capsula.type === 'prism',
  'tipo=' + (capsula && capsula.type));

/* 7. Libreas por desenlace. */
const nuevo = NK.save.registerEnding('breach');
check('desenlace registra y desbloquea librea',
  nuevo === true && !!NK.save.lastFinalSkinUnlock && NK.save.data.settings.shipSkins.vega === 'seamless-hull',
  'librea=' + (NK.save.lastFinalSkinUnlock && NK.save.lastFinalSkinUnlock.name));

/* 8. Rueda: scroll nativo libre, sin salto de foco; el panel de titulo puede desplazarse. */
const ui = fs.readFileSync(path.join(root, 'js', 'interface.js'), 'utf8');
const cssText = fs.readFileSync(path.join(root, 'css', 'game.css'), 'utf8');
check('rueda: modo pointer y scroll nativo sin preventDefault',
  /document\.addEventListener\('wheel', \(\) => setInputMode\('pointer'\), \{ passive: true \}\)/.test(ui)
  && !/wheelScrollableAncestor/.test(ui));
check('panel de titulo con scroll vertical en escritorio',
  /\.title-shell\{[^}]*overflow-y:auto/.test(cssText));

let passed = 0;
for (const r of results) {
  console.log((r.ok ? 'OK   ' : 'FAIL ') + r.name + (r.detail ? ' - ' + r.detail : ''));
  if (r.ok) passed++;
}
console.log('RESULTADO: ' + (passed === results.length ? 'PASS' : 'FAIL') + ' (' + passed + '/' + results.length + ')');
process.exit(passed === results.length ? 0 : 1);
