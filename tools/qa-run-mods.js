/* ============================================================
   Eco - Protocolo Kraken
   QA de Tanda 4: Adaptaciones de ECO (js/run-mods.js + js/abyss-mods.js)
   - 15 modulos base + 6 sinergias exactas + tope estricto de 5 ranuras.
   - Reemplazo y evolucion a Nivel II.
   - Afinidad innata y pasiva de las 6 naves (+ MK-II).
   - CERO bono de dano plano (flatDamageBonus === 0).
   - Adaptaciones Corruptas exclusivas de PROTOCOLO ABISMO con doble filo.
   - Persistencia en retryInstant, checkpoint y eleccion conservar/rehacer en descend().
   ============================================================ */
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');
const results = [];

function check(name, ok, detail) {
  results.push({ name, ok: !!ok });
  console.log((ok ? 'OK   ' : 'FAIL ') + name + (detail ? ': ' + detail : ''));
}

function createHarness() {
  const store = {};
  const noop = () => {};
  const sandbox = {
    console, Math, Number, Array, Object, Set, Map, String, Boolean, JSON,
    Infinity, NaN, isFinite, parseInt, parseFloat, Date,
    URLSearchParams: function (q) {
      const m = new Map(String(q || '').replace(/^\?/, '').split('&').filter(Boolean).map((p) => p.split('=')));
      this.get = (k) => (m.has(k) ? m.get(k) : null);
    },
    location: { search: '' },
    navigator: { userAgent: 'node' },
    localStorage: {
      getItem: (k) => (Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null),
      setItem: (k, v) => { store[k] = String(v); },
      removeItem: (k) => { delete store[k]; },
    },
    performance: { now: () => 0 },
    requestAnimationFrame: noop, setTimeout: noop, clearTimeout: noop,
    MutationObserver: function () { this.observe = noop; },
    document: { head: { appendChild: noop }, body: { classList: { add: noop, remove: noop } }, createElement: () => ({ getContext: () => null, style: {} }), getElementById: () => null, querySelector: () => null, querySelectorAll: () => [] },
    NK: {},
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  for (const f of ['js/rng.js', 'js/config.js', 'js/core.js', 'js/save.js', 'js/run-mods.js', 'js/abyss-mods.js']) {
    vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), sandbox, { filename: f });
  }
  sandbox.NK.ui = new Proxy({}, { get: () => noop });
  sandbox.NK.audio = new Proxy({}, { get: () => noop });
  sandbox.NK.input = { movement: () => ({ x: 0, y: 0 }), isFocus: () => false, isFiring: () => false };
  for (const f of ['js/entities.js', 'js/bosses.js', 'js/director.js']) {
    vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), sandbox, { filename: f });
  }
  return sandbox.NK;
}

const NK = createHarness();
const rm = NK.runMods;

// 1. Catalogo base: 15 modulos, 6 sinergias, 0 bono DPS plano
check('catalogo base tiene 15 adaptaciones y 6 sinergias',
  rm.CATALOG.length === 15 && rm.SYNERGIES.length === 6,
  'mods=' + rm.CATALOG.length + ' synergies=' + rm.SYNERGIES.length);

// 2. Tope estricto de 5 ranuras, evolucion a Niv. II y reemplazo
const st = NK.state;
st.diff = NK.DIFFICULTIES.contencion;
st.shipKey = 'vega';
st.runMods = [];
for (let i = 0; i < 5; i++) {
  const res = rm.applyChoice(st, rm.CATALOG[i].id);
  assert.equal(res.ok, true);
}
const fullReject = rm.applyChoice(st, rm.CATALOG[5].id);
const evoOk = rm.applyChoice(st, rm.CATALOG[0].id);
const replaceOk = rm.applyChoice(st, rm.CATALOG[5].id, 2);
check('tope estricto de 5 ranuras, evolucion Niv. II y reemplazo por indice',
  st.runMods.length === 5 && fullReject.ok === false && fullReject.reason === 'SLOTS_FULL'
    && evoOk.ok === true && evoOk.action === 'evolve' && st.runMods[0].level === 2
    && replaceOk.ok === true && replaceOk.action === 'replace' && st.runMods[2].id === rm.CATALOG[5].id,
  'len=' + st.runMods.length + ' evoLv=' + st.runMods[0].level + ' slot2=' + st.runMods[2].id);

// 3. Afinidad innata y pasiva para las 6 naves (+ MK-II)
const ships = ['vega', 'titan', 'specter', 'aurora', 'quasar', 'nova'];
const affResults = {};
for (const ship of ships) {
  st.shipKey = ship;
  st.runMods = [];
  const stats = rm.recomputeStats(st);
  affResults[ship] = Object.assign({}, stats);
  assert.equal(stats.flatDamageBonus, 0);
}
const mk2Ok = rm.isAffinity('specter_mk2', rm.getMod('eco_ventana_seda'));
check('afinidad innata y pasiva sutil en las 6 naves + MK-II con 0 bono DPS plano',
  affResults.vega.comboDurationMult > 1.09
    && affResults.titan.shieldClearRadiusMult > 1.14
    && affResults.specter.perfectDodgeWindowBonus >= 0.015
    && affResults.aurora.purgeRadiusMult > 1.11 && affResults.aurora.coopSyncWindowBonus >= 0.30
    && affResults.quasar.focusTransitionBonus >= 0.25
    && affResults.nova.grazeEcoChargeMult > 1.09
    && mk2Ok === true,
  '6 naves + mk2 OK');

// 4. Activacion de las 6 sinergias exactas
st.shipKey = 'vega';
// Combinando modulos que cubren GRAZE, DASH, FOCO, ECO, ESCUDO activamos las 6 sinergias
st.runMods = [
  { id: 'eco_filo_roce', level: 1 },      // GRAZE + DASH
  { id: 'eco_halo_extenso', level: 1 },   // ECO + FOCO
  { id: 'eco_sello_rapido', level: 1 },   // ESCUDO + DASH
];
const synStats = rm.recomputeStats(st);
check('las 6 sinergias se activan al reunir pares de etiquetas',
  synStats.synergyInercia && synStats.synergyLente && synStats.synergyEstela
    && synStats.synergyResonancia && synStats.synergyAguja && synStats.synergyRebote
    && synStats.activeSynergies.length === 6 && synStats.flatDamageBonus === 0,
  'active=' + synStats.activeSynergies.join(','));

// 5. Adaptaciones Corruptas exclusivas de PROTOCOLO ABISMO con doble filo y cero herencia base
st.diff = NK.DIFFICULTIES.contencion;
const baseChoices = rm.rollChoices(st, 3);
st.diff = NK.DIFFICULTIES.maximo;
st.runMods = [];
const abyssChoices = rm.rollChoices(st, 3);
const allCorrupt = abyssChoices.length === 3 && abyssChoices.every((c) => c.corrupt && c.costDesc && c.costDesc.length > 0);
const noBaseLeak = abyssChoices.every((c) => !rm.CATALOG.some((b) => b.id === c.id || b.desc === c.desc));
rm.applyChoice(st, 'abismo_registro_incompleto');
const corruptStats = rm.recomputeStats(st);
check('PROTOCOLO ABISMO ofrece solo Adaptaciones Corruptas de doble filo sin herencia base ni DPS plano',
  baseChoices.every((c) => !c.corrupt) && allCorrupt && noBaseLeak
    && corruptStats.grazeEcoChargeMult > 1.40 && corruptStats.comboDecayMult > 1.25 && corruptStats.flatDamageBonus === 0,
  'abyss=' + abyssChoices.map((c) => c.id).join(','));

// 6. Persistencia en retryInstant y eleccion conservar/rehacer build al descender ciclo
NK.save.data.settings.difficulty = 'contencion';
NK.save.data.settings.ship = 'vega';
NK.director.startRun({});
rm.applyChoice(NK.state, 'eco_filo_roce');
rm.applyChoice(NK.state, 'eco_halo_extenso');
NK.state.lastDefeatNode = 0;
NK.state.lastDefeatBossId = 0;
NK.director.retryInstant();
const keptOnRetry = NK.state.runMods.length === 2;

// Al ganar y descender: conservar build vs reconstruir desde cero
NK.state.mode = 'win';
NK.director.descend({ keepBuild: true });
const keptOnDescend = NK.state.runMods.length === 2 && NK.state.cycle === 2;
NK.state.mode = 'win';
NK.director.descend({ keepBuild: false });
const resetOnDescend = NK.state.runMods.length === 0 && NK.state.cycle === 3;
check('retryInstant conserva build y descend() soporta conservar o reconstruir desde cero',
  keptOnRetry && keptOnDescend && resetOnDescend,
  'retry=' + keptOnRetry + ' keep=' + keptOnDescend + ' fresh=' + resetOnDescend);

const passed = results.filter((r) => r.ok).length;
console.log('\nRESULTADO RUN-MODS: ' + passed + '/' + results.length);
process.exit(passed === results.length ? 0 : 1);
