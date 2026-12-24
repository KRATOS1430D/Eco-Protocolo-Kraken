#!/usr/bin/env node
/* export-narrative.js - reconstruye desde js/narrative-data.js los seis
   Markdown que consume tools/import-narrative.js.
   Uso: node tools/export-narrative.js <carpeta-de-salida>  (desde la raiz del repo) */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.resolve(__dirname, '..');
const out = process.argv[2];
if (!out) { console.error('Uso: node tools/export-narrative.js <carpeta>'); process.exit(1); }
fs.mkdirSync(out, { recursive: true });

const box = {};
vm.createContext(box);
vm.runInContext(fs.readFileSync(path.join(root, 'js', 'narrative-data.js'), 'utf8'), box);
const NK = box.NK;

/* id -> encabezado, leido del propio importador para no duplicar el mapa */
const importer = fs.readFileSync(path.join(root, 'tools', 'import-narrative.js'), 'utf8');
const mapSource = importer.match(/const IMPRESSION_IDS = (\{[\s\S]*?\n\});/)[1];
const NAMES = {};
for (const [name, value] of Object.entries(vm.runInNewContext('(' + mapSource + ')'))) {
  const id = typeof value === 'string' ? value : value.id;
  if (!NAMES[id]) NAMES[id] = name;
}

const quote = (l) => '> **' + l.speaker + (l.voice ? ' (' + l.voice + ')' : '') + ':** ' + l.text;
const write = (name, rows) => fs.writeFileSync(path.join(out, name), rows.join('\n') + '\n', 'utf8');

/* 1-3. primeras impresiones */
const groups = { generales: [], guardianes: [], naves: [] };
for (const entry of Object.values(NK.FIRST_IMPRESSIONS)) {
  if (!NAMES[entry.id]) throw new Error('Sin encabezado para ' + entry.id);
  const g = entry.kind === 'guardian' ? 'guardianes' : entry.kind === 'ship' ? 'naves' : 'generales';
  groups[g].push('## ' + NAMES[entry.id], '', ...entry.lines.map(quote), '');
}
write('1-primeras-impresiones.md', groups.generales);
write('2-impresiones-guardianes.md', groups.guardianes);
write('3-impresiones-naves.md', groups.naves);

/* 4. conversaciones */
const conv = [];
Object.values(NK.CONVERSATIONS).forEach((c, i) => {
  const tag = c.kind === 'guardian' ? 'guardián' : 'Nodo ' + c.id.split(':')[1];
  conv.push('## [ORDEN ' + (i + 1) + '] ' + c.entity + ' · ' + tag, '', '**Entrada:** "' + c.title + '"', '',
    '### Primera vez', '', ...c.first.map(quote), '', '### Tras varias caídas', '', ...c.repeat.map(quote), '');
});
write('4-conversaciones.md', conv);

/* 5. impresiones de piloto */
const pilot = [];
for (const [key, lines] of Object.entries(NK.PILOT_IMPRINT_TEXTS)) {
  pilot.push('## IMPRESIÓN ' + key.toUpperCase() + ' (`' + key + '`)', '', '**Texto de ECO:**', '',
    ...lines.map((t) => '> ' + t), '');
}
write('5-impresiones-piloto.md', pilot);

/* 6. llegadas, guardianes, finales, cierres y sello */
const all = [];
const row = (a, b) => '| ' + a + ' | ' + b + ' |';
const note = (l) => (l.italic ? '*(' + l.text + ')*' : l.text);
for (const b of Object.values(NK.ARRIVALS.boss)) {
  all.push('## Jefe: ' + b.name, '', '### Llegada', '', row('Hablante', 'Texto'), row('---', '---'),
    ...b.arrival.map((l) => row(l.italic ? 'IMPRESIÓN' : l.speaker, note(l))), '',
    '### Intro y derrota', '', row('Momento', 'Texto'), row('---', '---'), row('Al aparecer', b.appear),
    ...b.defeat.map((l) => row(l.speaker === b.name ? 'Al caer' : 'Impresión', note(l))), '');
}
for (const g of Object.values(NK.ARRIVALS.guardian)) {
  all.push('## Guardián previo: ' + g.name + ' · guardián', '', row('Momento', 'Texto'), row('---', '---'),
    row('Reto', g.challenge), row('Victoria', g.victory), row('Retirada', g.retreat), row('Impresión', g.impression), '');
}
for (const e of Object.values(NK.ENDING_COMICS)) {
  all.push('## ' + e.key.toUpperCase() + ' · "' + e.title + '" (hablante: ' + e.speaker + ')', '');
  e.panels.forEach((p, i) => all.push('**Panel ' + (i + 1) + '**', '', '- **Rótulo:** "' + p.caption + '"',
    '- **Diálogo:** ' + p.dialogue, ''));
}
all.push('## Cierres', '');
for (const [key, text] of Object.entries(NK.NARRATIVE_CLOSES)) all.push('- ' + key + ' / ' + text + ' (KRAKEN)');
all.push('', 'Sello de Cero (ECO): "' + NK.SEAL_CERO_TEXT + '"');
write('6-llegadas-y-finales.md', all);
console.log('6 archivos escritos en ' + out);
