#!/usr/bin/env node
/* ============================================================
   stage-desktop.js - Prepara dist-desktop/ para Tauri.

   Copia SOLO archivos rastreados por Git dentro de:
   index.html, atlas.html, manifest.webmanifest, sw.js, css/, js/ y assets/.
   Excluye docs/, tools/, server/, src-tauri/, node_modules/,
   assets/sprites/source/ (fuentes de arte, no se usan en runtime) y
   cualquier archivo sin rastrear.
   ============================================================ */
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'dist-desktop');
const ENTRIES = ['index.html', 'atlas.html', 'manifest.webmanifest', 'sw.js', 'css', 'js', 'assets'];

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

const listed = execFileSync('git', ['ls-files', '-z', '--', ...ENTRIES], {
  cwd: ROOT,
  encoding: 'buffer',
  maxBuffer: 64 * 1024 * 1024,
});
const EXCLUDED_PREFIXES = ['assets/sprites/source/'];
const tracked = listed.toString('utf8').split('\0').filter(Boolean)
  .filter((relative) => !EXCLUDED_PREFIXES.some((prefix) => relative.startsWith(prefix)));

let files = 0;
let bytes = 0;
for (const relative of tracked) {
  const source = path.join(ROOT, relative);
  if (!fs.existsSync(source)) continue;
  const target = path.join(OUT, relative);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.copyFileSync(source, target);
  files += 1;
  bytes += fs.statSync(target).size;
}

console.log('[stage-desktop] dist-desktop: ' + files + ' archivos rastreados, ' + (bytes / 1048576).toFixed(1) + ' MB');
