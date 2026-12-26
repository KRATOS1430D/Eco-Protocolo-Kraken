/* Verificación de assets de landing/: 0 referencias rotas.
   Lee las rutas reales de index.html, landing.css y landing.js (SHOTS, PEEK, bossArt, literales). */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = __dirname;
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const html = read('index.html');
const css = read('landing.css');
const js = read('landing.js');

/* Extrae un bloque `const NOMBRE = {...}` / `[...]` o una función, con llaves equilibradas. */
function extractBlock(src, startMarker) {
  const start = src.indexOf(startMarker);
  if (start < 0) throw new Error('No se encontró: ' + startMarker);
  const objOpen = src.indexOf('{', start);
  const arrOpen = src.indexOf('[', start);
  const open = arrOpen >= 0 && (objOpen < 0 || arrOpen < objOpen) ? arrOpen : objOpen;
  const openCh = src[open], closeCh = openCh === '{' ? '}' : ']';
  let depth = 0;
  for (let i = open; i < src.length; i++) {
    if (src[i] === openCh) depth++;
    else if (src[i] === closeCh) { depth--; if (depth === 0) return src.slice(start, i + 1); }
  }
  throw new Error('Bloque sin cerrar: ' + startMarker);
}
function evalDecl(marker, name) {
  const block = extractBlock(js, marker).replace(/^const\s+/, 'var ');
  return vm.runInNewContext(block + '\n' + name + ';', {});
}

const SHOTS = evalDecl('const SHOTS = {', 'SHOTS');
const PEEK = evalDecl('const PEEK = {', 'PEEK');
const BOSSES = evalDecl('const BOSSES = [', 'BOSSES');
const bossArtSrc = extractBlock(js, 'function bossArt');
const bossArt = vm.runInNewContext('(' + bossArtSrc + ')');

const refs = new Set();
const add = (r) => refs.add(r);
const isOptional = (r) => r === 'assets/hero-loop.mp4'; // video opcional con fallback

/* 1. Referencias estáticas en HTML */
for (const m of html.matchAll(/(?:src|href|poster|data-src)="(assets\/[^"]+)"/g)) {
  if (!isOptional(m[1])) add(m[1]);
}
/* 2. url() en CSS */
for (const m of css.matchAll(/url\(["']?(assets\/[^"')]+)["']?\)/g)) add(m[1]);
/* 3. Literales 'assets/...' en JS (ignora plantillas dinámicas) */
for (const m of js.matchAll(/'(assets\/[^']+)'/g)) {
  const r = m[1];
  if (/[+\/]$|-$/.test(r) || isOptional(r)) continue;
  add(r);
}
/* 4. Galería y tira del Hero: SHOTS por modo + índices de PEEK válidos */
const shotProblems = [];
for (const mode of Object.keys(SHOTS)) {
  SHOTS[mode].forEach((s, i) => {
    if (!s.file) shotProblems.push('SHOTS.' + mode + '[' + i + '] sin file');
    else add('assets/' + s.file);
  });
  const peekCount = (html.match(new RegExp('data-peek="[0-9]+"', 'g')) || []).length;
  if (!PEEK[mode] || PEEK[mode].length !== peekCount) {
    shotProblems.push('PEEK.' + mode + ' no coincide con ' + peekCount + ' botones data-peek');
  }
  (PEEK[mode] || []).forEach((p, i) => {
    if (!SHOTS[mode][p.shot]) shotProblems.push('PEEK.' + mode + '[' + i + '].shot=' + p.shot + ' fuera de SHOTS');
  });
}
/* 5. Jefes: arte de llegada de cada Nodo en BASE y ABISMO, según bossArt() */
for (const b of BOSSES) {
  add(bossArt(b.id, false));
  add(bossArt(b.id, true));
}

/* Comprobación de existencia */
let broken = 0;
const missing = [];
const paths = [...refs].sort();
for (const r of paths) {
  const p = path.resolve(ROOT, r);
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).size === 0) { broken++; missing.push(r); }
}
const optionalNote = 'hero-loop.mp4 opcional, ausente: ' + (fs.existsSync(path.join(ROOT, 'assets/hero-loop.mp4')) ? 'no' : 'sí');
console.log('Referencias comprobadas: ' + refs.size + ' (' + optionalNote + ')');
console.log('Galeria: BASE ' + SHOTS.base.length + ' / ABISMO ' + SHOTS.abismo.length + ' · Jefes: ' + BOSSES.length + ' x2');
if (shotProblems.length) {
  console.log('Problemas de estructura: ' + shotProblems.length);
  for (const m of shotProblems) console.log('  ' + m);
  process.exit(1);
}
if (broken) {
  console.log('Assets rotos: ' + broken);
  for (const m of missing) console.log('  FALTA ' + m);
  process.exit(1);
}
console.log('Assets rotos: 0');
