#!/usr/bin/env node
/* ============================================================
   check-all.js - Ejecuta toda la bateria de verificaciones
   Usado por tools/build-standalone.ps1 antes de generar HTML
   ============================================================ */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const JS_MODULES = [
  'js/rng.js',
  'js/weekly.js',
  'js/config.js',
  'js/narrative-data.js',
  'js/scenes-data.js',
  'js/core.js',
  'js/save.js',
  'js/abyss-lore.js',
  'js/abyss-narrative-abismo.js',
  'js/memory-lines.js',
  'js/narrative.js',
  'js/scenes.js',
  'js/relics.js',
  'js/run-mods.js',
  'js/abyss-mods.js',
  'js/assets.js',
  'js/ship-fx.js',
  'js/danmaku-core.js',
  'js/entities.js',
  'js/bosses.js',
  'js/director.js',
  'js/bg-reactive.js',
  'js/interface.js',
  'js/hangar3d.js',
  'js/multiplayer.js',
  'js/atlas.js'
];

const QA_SCRIPTS = [
  'tools/qa-layout.js',
  'tools/qa-touch-screen.js',
  'tools/qa-touch-reach.js',
  'tools/qa-pwa-touch.js',
  'tools/qa-visible-width.js',
  'tools/qa-volley.js',
  'tools/qa-pressure.js',
  'tools/qa-records.js',
  'tools/qa-grade.js',
  'tools/qa-copy-score.js',
  'tools/qa-copy-fallback.js',
  'tools/qa-record-migration.js',
  'tools/qa-grade-combos.js',
  'tools/qa-score-to-scrap.js',
  'tools/qa-scrap-per-run.js',
  'tools/qa-centered-mode.js',
  'tools/qa-calibration.js',
  'tools/qa-grade-debug-log.js',
  'tools/qa-replay.js',
  'tools/qa-loop.js',
  'tools/qa-archive.js',
  'tools/qa-smoke.js',
  'tools/qa-reading.js',
  'tools/qa-antibodies.js',
  'tools/qa-edge.js',
  'tools/qa-roots.js',
  'tools/qa-relee.js',
  'tools/qa-seal.js',
  'tools/qa-sessionlog.js',
  'tools/qa-coop-client.js',
  'tools/qa-eco-memory.js',
  'tools/qa-save-transfer.js',
  'tools/qa-abyss.js',
  'tools/qa-waves.js',
  'tools/qa-ships.js',
  'tools/qa-sfxr.js',
  'tools/qa-campaign.js',
  'tools/qa-audio-review.js',
  'tools/qa-audio-phase.js',
  'tools/qa-audio-presets.js',
  'tools/qa-expansion.js',
  'tools/qa-replay-patterns.js',
  'tools/qa-carronero.js',
  'tools/qa-sprite-atlases.js',
  'tools/qa-atlas.js',
  'tools/qa-lasers.js',
  'tools/qa-taladro.js',
  'tools/qa-espiral.js',
  'tools/qa-relics.js',
  'tools/qa-vigia.js',
  'tools/qa-colmena.js',
  'tools/qa-pattern-identity.js',
  'tools/qa-gamepad.js',
  'tools/qa-boss-economy.js',
  'tools/qa-initial-shields.js',
  'tools/qa-narrative.js',
  'tools/qa-dialogue-portraits.js',
  'tools/qa-unstable-graft.js',
  'tools/qa-ship-fx.js',
  'tools/qa-miniboss-stall.js',
  'tools/qa-purge-iteration.js',
  'tools/qa-save.js',
  'tools/qa-coop-resume.js',
  'tools/qa-memory.js',
  'tools/qa-combat-damage.js',
  'tools/qa-danmaku.js',
  'tools/qa-hangar-models.js',
  'tools/qa-run-mods.js',
  'tools/qa-tanda5.js'
];

let allPassed = true;
const results = [];

function runCmd(cmd, cwd = process.cwd()) {
  try {
    const out = execSync(cmd, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 60000 });
    return { ok: true, out: out.trim() };
  } catch (e) {
    return { ok: false, out: e.stdout?.toString().trim() || e.stderr?.toString().trim() || e.message };
  }
}

function checkNodeSyntax() {
  console.log('\n=== node --check (' + JS_MODULES.length + ' modulos) ===');
  let ok = true;
  for (const mod of JS_MODULES) {
    const r = runCmd(`node --check ${mod}`);
    if (!r.ok) {
      console.log(`FAIL ${mod}: ${r.out}`);
      ok = false;
    } else {
      console.log(`OK   ${mod}`);
    }
  }
  results.push({ name: 'node-syntax', ok });
  return ok;
}

function checkQaScripts() {
  console.log('\n=== QA Scripts ===');
  let ok = true;
  for (const script of QA_SCRIPTS) {
    if (!fs.existsSync(script)) {
      console.log(`SKIP ${script} (no existe)`);
      continue;
    }
    const r = runCmd(`node ${script}`);
    // Exigir exit code 0: un script que imprime un RESULTADO parcial con fallos
    // sale con codigo 1 y no debe contarse como aprobado.
    const passed = r.ok;
    if (!passed) {
      console.log(`FAIL ${script}: ${r.out.split('\n')[0]}`);
      ok = false;
    } else {
      const m = r.out.match(/RESULTADO\s+(?:[A-Z_-]+:\s*)?(\d+)\/(\d+)/);
      console.log(`OK   ${script} (${m ? m[1] : '?'}/${m ? m[2] : '?'})`);
    }
  }
  results.push({ name: 'qa-scripts', ok });
  return ok;
}

function checkGitDiff() {
  console.log('\n=== git diff --check ===');
  const r = runCmd('git diff --check');
  const ok = r.ok;
  if (!ok) console.log(`FAIL: ${r.out}`);
  else console.log('OK');
  results.push({ name: 'git-diff-check', ok });
  return ok;
}

function checkRefsAudit() {
  console.log('\n=== Auditoria referencias (T4) ===');
  const r = runCmd('node tools/qa-refs.js');
  const ok = r.ok;
  if (!ok) {
    console.log(`FAIL qa-refs: ${r.out.split('\n')[0]}`);
  } else {
    const m = r.out.match(/RESULTADO\s+(\d+)\/(\d+)/);
    console.log(`OK   qa-refs (${m ? m[1] : '?'}/${m ? m[2] : '?'})`);
  }
  results.push({ name: 'qa-refs', ok });
  return ok;
}

function printSummary() {
  console.log('\n=== RESUMEN ===');
  for (const r of results) {
    console.log(`${r.ok ? 'PASS' : 'FAIL'} ${r.name}`);
  }
  const failed = results.filter(r => !r.ok).length;
  console.log(`\nTotal: ${results.length - failed}/${results.length} passed`);
  return failed === 0;
}

function main() {
  console.log('CHECK-ALL - Verificacion completa pre-build');
  console.log('============================================');

  const checks = [
    checkNodeSyntax,
    checkQaScripts,
    checkGitDiff,
    checkRefsAudit
  ];

  let overall = true;
  for (const check of checks) {
    if (!check()) overall = false;
  }

  const finalOk = printSummary() && overall;
  process.exit(finalOk ? 0 : 1);
}

main();
