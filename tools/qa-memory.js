'use strict';
const fs = require('fs');
const vm = require('vm');
const assert = require('assert');
const paths = ['js/save.js', 'js/memory-lines.js'];
function environment(search) {
  const writes = [];
  const localStorage = { getItem() { return null; }, setItem(key, value) { writes.push([key, value]); }, removeItem() {} };
  const NK = { state: {}, save: { data: {}, persist() { writes.push(['persist', JSON.stringify(this.data)]); } } };
  const context = { window: { NK }, NK, localStorage, location: { search: search || '' }, URLSearchParams, console, setTimeout, clearTimeout };
  vm.createContext(context);
  for (const path of paths) vm.runInContext(fs.readFileSync(path, 'utf8'), context, { filename: path });
  return { NK, writes };
}
let passed = 0;
function check(name, fn) { fn(); passed += 1; console.log('PASS ' + name); }

check('legacy save initializes all ten compact entries', () => {
  const { NK } = environment();
  const memory = NK.bossMemory.get('eye');
  assert.deepStrictEqual(JSON.parse(JSON.stringify(memory)), { wins: 0, deaths: 0, abyssWins: 0, abyssDeaths: 0, lastShip: '', lastContract: null, lastResult: null, lastMode: null, deathStreak: 0 });
  assert.strictEqual(Object.keys(NK.save.data.bossMemory).length, 10);
});
check('?dev=1 blocks every memory write', () => {
  const { NK, writes } = environment('?dev=1');
  assert.strictEqual(NK.bossMemory.register('eye', 'death', { ship: 'vega', mode: 'normal' }), false);
  assert.strictEqual(NK.storage.set('probe', '1'), false);
  NK.storage.remove('probe');
  assert.strictEqual(writes.length, 0);
});
check('?bossrush=danmaku blocks every memory write', () => {
  const { NK, writes } = environment('?bossrush=danmaku');
  assert.strictEqual(NK.bossMemory.register('eye', 'win', { ship: 'vega', mode: 'maximo' }), false);
  assert.strictEqual(NK.storage.set('probe', '1'), false);
  NK.storage.remove('probe');
  assert.strictEqual(writes.length, 0);
});
check('death streak and same-ship rematch triggers', () => {
  const { NK } = environment();
  assert.strictEqual(NK.memoryLines.pickMemoryLine('eye', { mode: 'normal', history: NK.bossMemory.get('eye') }), null);
  NK.bossMemory.register('eye', 'death', { mode: 'normal', ship: 'vega' });
  assert.strictEqual(NK.memoryLines.pickMemoryLine('eye', { mode: 'normal', ship: 'vega' }).trigger, 'rematch_same_ship');
  NK.bossMemory.register('eye', 'death', { mode: 'normal', ship: 'vega' });
  assert.strictEqual(NK.memoryLines.pickMemoryLine('eye', { mode: 'normal', ship: 'vega' }).trigger, 'death_streak');
});
check('ABISMO after base win selects independent line and never falls back', () => {
  const { NK } = environment();
  NK.bossMemory.register('hive', 'win', { mode: 'normal', ship: 'vega' });
  const base = NK.memoryLines.pickMemoryLine('hive', { mode: 'normal' });
  const abyss = NK.memoryLines.pickMemoryLine('hive', { mode: 'maximo' });
  assert.strictEqual(abyss.trigger, 'abyss_after_base_win');
  assert.notStrictEqual(base.text, abyss.text);
  assert.notStrictEqual(NK.memoryLines.tables.abismo.hive.first_rematch_after_win, NK.memoryLines.tables.base.hive.first_rematch_after_win);
  delete NK.memoryLines.tables.abismo.hive.abyss_after_base_win;
  assert.strictEqual(NK.memoryLines.pickMemoryLine('hive', { mode: 'maximo' }), null);
});
check('contract risk triggers only with recorded history and all bosses have both tables', () => {
  const { NK } = environment();
  assert.strictEqual(NK.memoryLines.pickMemoryLine('forge', { mode: 'normal', history: {}, contractRisk: true }), null);
  NK.bossMemory.register('forge', 'death', { mode: 'normal', ship: 'vega' });
  assert.strictEqual(NK.memoryLines.pickMemoryLine('forge', { mode: 'normal', ship: 'vega', contractRisk: true }).trigger, 'rematch_same_ship');
  const spentHistory = { wins: 1, deaths: 1, abyssWins: 0, abyssDeaths: 0, lastResult: null, deathStreak: 0 };
  assert.strictEqual(NK.memoryLines.pickMemoryLine('forge', { mode: 'normal', history: spentHistory, contractRisk: true }).trigger, 'contract_risk');
  assert.strictEqual(NK.memoryLines.tables.base.forge.contract_risk !== NK.memoryLines.tables.abismo.forge.contract_risk, true);
  for (const shape of NK.bossMemory.shapes) {
    assert.ok(NK.memoryLines.tables.base[shape]);
    assert.ok(NK.memoryLines.tables.abismo[shape]);
  }
});
console.log('Total: ' + passed + '/6 passed');
