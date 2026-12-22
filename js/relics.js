// @ts-check
/* ============================================================
   Eco - Protocolo Kraken
   Reliquias de jefe: efectos temporales y registro permanente.
   ============================================================ */
(function (NK) {
  'use strict';

  const state = NK.state;
  const MAX_ACTIVE = 2;
  const TERMINAL_WINDOW = 3;
  const timedBuffs = ['rapid', 'triple', 'prism', 'pierce', 'aim', 'drone', 'laser', 'chain', 'magnet', 'mirror', 'overdrive', 'homing', 'slow', 'echo', 'mycelium', 'mucus', 'decoy', 'branchia', 'thread', 'nacre', 'sentry', 'brood', 'oracleStep', 'synapse'];

  /** @returns {string[]} */
  function active() {
    if (!Array.isArray(state.activeRelics)) state.activeRelics = [];
    return state.activeRelics;
  }

  /** @param {string} key @returns {boolean} */
  function has(key) { return active().includes(key); }

  /** @param {string} key @param {number} value @returns {number} */
  function strength(key, value) {
    const amount = Number(value) || 0;
    return has('leviatan') && key !== 'leviatan' ? amount * 1.08 : amount;
  }

  /** @param {string} text */
  function announce(text) {
    if (NK.ui && NK.ui.showToast) NK.ui.showToast(text, 'loot');
    if (NK.ui && NK.ui.updateHUD) NK.ui.updateHUD();
  }

  /** @param {string} key @returns {boolean} */
  function collect(key) {
    if (!NK.RELICS || !NK.RELICS[key]) return false;
    if (NK.save && NK.save.registerRelic) NK.save.registerRelic(key);
    const slot = active().indexOf(key);
    if (slot >= 0) { announce('RELIQUIA YA ACTIVA - ' + NK.RELICS[key].name); return true; }
    if (active().length < MAX_ACTIVE) {
      active().push(key);
      if (key === 'carronero') state.relicGrazeRemainder = 0;
      announce('RELIQUIA ACTIVA - ' + NK.RELICS[key].name);
      return true;
    }
    state.pendingRelicKey = key;
    state.mode = 'relic-choice';
    if (NK.ui && NK.ui.showRelicChoice) NK.ui.showRelicChoice(key, { guest: false });
    return true;
  }

  /** @param {number|'discard'} replaceIndex @returns {boolean} */
  function choose(replaceIndex) {
    const incoming = state.pendingRelicKey;
    if (!NK.RELICS || !NK.RELICS[incoming]) return false;
    if (replaceIndex !== 'discard') {
      const index = Number(replaceIndex);
      if (!Number.isInteger(index) || index < 0 || index >= active().length) return false;
      const replacingCarronero = active()[index] === 'carronero';
      active()[index] = incoming;
      if (incoming === 'carronero' || replacingCarronero) state.relicGrazeRemainder = 0;
      announce('RELIQUIA REEMPLAZADA - ' + NK.RELICS[incoming].name);
    } else announce('RELIQUIA DESCARTADA - REGISTRO ARCHIVADO');
    state.pendingRelicKey = null;
    state.mode = 'playing';
    if (NK.ui && NK.ui.closeRelicChoice) NK.ui.closeRelicChoice();
    return true;
  }

  /** @param {number} nodeId @param {number} x @param {number} y @returns {unknown} */
  function spawnDrop(nodeId, x, y) {
    const def = NK.RELIC_ORDER.map((/** @type {string} */ key) => NK.RELICS[key]).find((/** @type {any} */ entry) => entry.boss === Number(nodeId));
    if (!def || !NK.entities || !NK.entities.spawnRelicDrop) return null;
    return NK.entities.spawnRelicDrop(def.key, x, y);
  }

  /** @returns {boolean} */
  function beginTerminalWindow() {
    const terminalRelic = NK.RELIC_ORDER.map((/** @type {string} */ key) => NK.RELICS[key]).find((/** @type {any} */ entry) => entry.boss === 10);
    state.relicVictoryPending = true;
    state.relicVictoryTimer = TERMINAL_WINDOW;
    state.enemies.length = 0;
    state.enemyBullets.length = 0;
    state.bullets.length = 0;
    state.powerups = state.powerups.filter((/** @type {any} */ item) => item && terminalRelic && item.relicKey === terminalRelic.key);
    state.bossCooldown = 99;
    state.spawnTimer = 99;
    if (NK.ui && NK.ui.showBanner) NK.ui.showBanner('RECOGE LA RELIQUIA TERMINAL - ' + TERMINAL_WINDOW + ' S');
    return true;
  }

  /** @param {number} amount */
  function onGraze(amount) {
    if (!has('carronero')) return;
    const total = (state.relicGrazeRemainder || 0) + Math.max(0, Number(amount) || 0) * strength('carronero', 1);
    const threshold = 8;
    const reward = Math.floor(total / threshold);
    state.relicGrazeRemainder = total % threshold;
    if (reward && NK.director && NK.director.addScrapRun) NK.director.addScrapRun(reward);
  }

  function onPowerupCollected() {
    if (!has('forja')) return;
    /** @type {string|null} */
    let selected = null;
    let lowestRemaining = Infinity;
    for (const key of timedBuffs) {
      const value = state.buffs && Number(state.buffs[key]) || 0;
      if (value > 0 && value < lowestRemaining) {
        selected = key;
        lowestRemaining = value;
      }
    }
    if (selected) state.buffs[selected] = Math.min(30, state.buffs[selected] + strength('forja', 1.5));
  }

  /** @param {any} player */
  function clearDashLane(player) {
    if (!has('cancerbero') || !player) return;
    const dx = player.dodgeX || 0, dy = player.dodgeY || -1;
    const len = Math.hypot(dx, dy) || 1;
    const ux = dx / len, uy = dy / len;
    const width = strength('cancerbero', 36);
    const length = 810 * .24;
    for (let i = state.enemyBullets.length - 1; i >= 0; i--) {
      const bullet = state.enemyBullets[i];
      const rx = bullet.x - player.x, ry = bullet.y - player.y;
      const along = rx * ux + ry * uy;
      const across = Math.abs(rx * uy - ry * ux);
      if (along >= 0 && along <= length && across <= width + (bullet.r || 0)) state.enemyBullets.splice(i, 1);
    }
  }

  /** @returns {number} */
  function powerDurationMultiplier() { return has('colmena') ? 1 + strength('colmena', .15) : 1; }

  /** @returns {number} */
  function focusSpeedMultiplier() { return has('espiral') ? 1 + strength('espiral', .10) : 1; }

  /** @param {boolean} focus @returns {number} */
  function grazeMultiplier(focus) { return focus && has('vigia') ? 1 + strength('vigia', .12) : 1; }

  /** @returns {number} */
  function pierceBonus() { return has('taladro') && state.buffs.pierce > 0 ? 1 : 0; }

  /** @param {number} firstShot */
  function recordShotVolley(firstShot) {
    if (!has('geminis')) return;
    state.relicGeminiCounter = (state.relicGeminiCounter || 0) + 1;
    if (state.relicGeminiCounter % 5 !== 0) return;
    const originals = state.bullets.slice(firstShot);
    for (const bullet of originals) {
      state.bullets.push({ ...bullet, y: bullet.y - 8, delay: .1, damage: Math.max(1, Math.floor((bullet.damage || 1) * strength('geminis', .4))), r: Math.max(2, (bullet.r || 3) * .8), color: '#d19a62', hitTargets: null, relicEcho: true });
    }
  }

  /** @returns {number} */
  function warningBonus() { return has('oraculo') ? strength('oraculo', .15) : 0; }

  NK.relics = /** @type {import('../src/types/kraken').RelicsApi} */ ({
    maxActive: MAX_ACTIVE,
    terminalWindow: TERMINAL_WINDOW,
    active,
    has,
    strength,
    collect,
    choose,
    spawnDrop,
    beginTerminalWindow,
    onGraze,
    onPowerupCollected,
    clearDashLane,
    powerDurationMultiplier,
    focusSpeedMultiplier,
    grazeMultiplier,
    pierceBonus,
    recordShotVolley,
    warningBonus,
  });
})((function () { return window.NK || (window.NK = {}); })());
