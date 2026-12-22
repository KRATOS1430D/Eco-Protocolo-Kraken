#!/usr/bin/env node
/* ============================================================
   stage-desktop.js - Prepara dist-desktop/ para Tauri.

   Copia SOLO lo necesario para jugar: index.html, atlas.html,
   css/, js/ y assets/. Excluye docs/, tools/, server/, src-tauri/
   y node_modules/.
   ============================================================ */
'use strict';

const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'dist-desktop');
const ENTRIES = ['index.html', 'atlas.html', 'css', 'js', 'assets'];

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

for (const entry of ENTRIES) {
  const source = path.join(ROOT, entry);
  if (!fs.existsSync(source)) {
    console.warn('[stage-desktop] falta ' + entry + ', se omite');
    continue;
  }
  fs.cpSync(source, path.join(OUT, entry), { recursive: true });
}

let files = 0;
let bytes = 0;
(function walk(dir) {
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name);
    const stat = fs.statSync(full);
    if (stat.isDirectory()) walk(full);
    else { files += 1; bytes += stat.size; }
  }
})(OUT);

console.log('[stage-desktop] dist-desktop: ' + files + ' archivos, ' + (bytes / 1048576).toFixed(1) + ' MB');
