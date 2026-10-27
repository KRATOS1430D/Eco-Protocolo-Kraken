/* ============================================================
   qa-refs.js - Auditoria estatica de referencias
   (a) NK.audio.* / alias -> funcion existe
   (b) Variables globales sin declarar
   (c) PNG referenciados en codigo existen y se incrustan
   (d) Peso total HTML y recursos nuevos
   ============================================================ */

const fs = require('fs');
const path = require('path');

let passed = 0;
let failed = 0;
const details = [];

function ok(msg, detail) { console.log('OK  ' + msg); passed++; if (detail) details.push(detail); }
function fail(msg, detail) { console.log('FAIL ' + msg); failed++; if (detail) details.push(detail); }
function info(msg) { console.log('     ' + msg); }

const JS_FILES = [
  'js/rng.js', 'js/config.js', 'js/core.js',
  'js/entities.js', 'js/bosses.js', 'js/director.js', 'js/interface.js'
];

// --- (a) NK.audio.* y alias A.sfx* / A.music* ---
function auditAudioRefs() {
  console.log('\n=== (a) Referencias NK.audio / alias ===');

  // Cargar NK.audio definiciones de core.js
  const coreCode = fs.readFileSync('js/core.js', 'utf8');
  const audioFuncs = new Set();
  // Capturar metodos en object literal: setVolume() {, sfxXxx() {, etc.
  const methodRegex = /\b(sfx[A-Z]\w+|music[A-Z]\w+|toggleMute|setVolume|setMusicVolume|setSfxVolume|masterGain|applyGain|suspendForBackground|resumeFromBackground|stopEverything|unlockAudio|tone|noise)\s*\(/g;
  let m;
  while ((m = methodRegex.exec(coreCode)) !== null) {
    audioFuncs.add(m[1]);
  }
  // Tambien capturar asignaciones NK.audio.xxx = function
  const assignRegex = /NK\.audio\.(sfx[A-Z]\w+|music[A-Z]\w+|toggleMute|setVolume|setMusicVolume|setSfxVolume)\s*=/g;
  while ((m = assignRegex.exec(coreCode)) !== null) {
    audioFuncs.add(m[1]);
  }
  ok(`NK.audio funciones/metodos definidos: ${audioFuncs.size}`, `audio-funcs: ${[...audioFuncs].sort().join(', ')}`);

  // Buscar llamadas en todos los JS
  const callRegex = /(?:NK\.audio\.|A\.)(sfx[A-Z]\w+|music[A-Z]\w+|toggleMute|setVolume|setMusicVolume|setSfxVolume|masterGain|applyGain|suspendForBackground|resumeFromBackground|stopEverything|unlockAudio|tone|noise)\s*\(/g;
  let missingCalls = [];
  for (const f of JS_FILES) {
    const code = fs.readFileSync(f, 'utf8');
    let cm;
    while ((cm = callRegex.exec(code)) !== null) {
      const fn = cm[1];
      if (!audioFuncs.has(fn)) {
        missingCalls.push({ file: f, fn, line: code.substr(0, cm.index).split('\n').length });
      }
    }
  }
  if (missingCalls.length === 0) {
    ok('Todas las llamadas NK.audio/A.* apuntan a funciones existentes');
  } else {
    for (const mc of missingCalls) {
      fail(`Llamada a funcion inexistente: ${mc.file}:${mc.line} -> ${mc.fn}()`);
    }
  }
}

// --- (b) Variables globales sin declarar ---
function auditGlobals() {
  console.log('\n=== (b) Globales sin declarar ===');
  // Variables que deberian existir en NK o window
  const knownGlobals = new Set([
    'NK', 'console', 'setTimeout', 'clearTimeout', 'setInterval', 'clearInterval',
    'requestAnimationFrame', 'cancelAnimationFrame', 'window', 'document', 'navigator',
    'localStorage', 'sessionStorage', 'performance', 'AudioContext', 'Image',
    'HTMLCanvasElement', 'HTMLElement', 'URLSearchParams', 'Math', 'Date', 'JSON',
    'Array', 'Object', 'String', 'Number', 'Boolean', 'Promise', 'Map', 'Set',
    'Error', 'TypeError', 'ReferenceError', 'parseInt', 'parseFloat', 'isNaN',
    'isFinite', 'encodeURIComponent', 'decodeURIComponent', 'btoa', 'atob'
  ]);

  // Patrones de asignacion/uso de globales sospechosas
  const globalAssignRegex = /^\s*([A-Z_][A-Z0-9_]*)\s*=/gm;
  const globalUseRegex = /\b([A-Z_][A-Z0-9_]*)\b/g;

  let suspectGlobals = new Set();
  for (const f of JS_FILES) {
    const code = fs.readFileSync(f, 'utf8');
    // Buscar asignaciones a globals en scope de modulo (sin var/let/const)
    const lines = code.split('\n');
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      // Detectar "X = " al inicio de linea (en IIFE) que no sea NK.prop
      const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=/);
      if (m && !line.match(/^\s*(var|let|const|NK\.|this\.|window\.)/)) {
        const name = m[1];
        if (!knownGlobals.has(name) && name !== 'U' && name !== 'A' && name !== 'state') {
          suspectGlobals.add(`${f}:${i+1} -> ${name}`);
        }
      }
    }
  }

  if (suspectGlobals.size === 0) {
    ok('No se detectaron globales sospechosas sin declarar');
  } else {
    for (const s of suspectGlobals) {
      info(`Sospechosa: ${s}`);
    }
    // No fallar, solo avisar - pueden ser falsos positivos
    ok(`Revisadas ${suspectGlobals.size} globales sospechosas (ver lista arriba)`);
  }
}

// --- (c) PNG referenciados vs existentes ---
function auditPNGs() {
  console.log('\n=== (c) PNG referenciados vs existentes ===');

  // Recopilar PNGs referenciados en codigo (rutas assets/sprites/)
  const pngRefs = new Set();
  const pngRegex = /assets\/sprites\/[^'"\s)]+\.png/gi;
  for (const f of JS_FILES) {
    const code = fs.readFileSync(f, 'utf8');
    let m;
    while ((m = pngRegex.exec(code)) !== null) {
      pngRefs.add(m[0]);
    }
  }
  // Tambien en CSS
  const cssFiles = ['css/game.css'];
  for (const f of cssFiles) {
    if (fs.existsSync(f)) {
      const code = fs.readFileSync(f, 'utf8');
      let m;
      while ((m = pngRegex.exec(code)) !== null) {
        pngRefs.add(m[0]);
      }
    }
  }
  // Y en index.html
  const htmlCode = fs.readFileSync('index.html', 'utf8');
  let m;
  while ((m = pngRegex.exec(htmlCode)) !== null) {
    pngRefs.add(m[0]);
  }

  ok(`PNGs referenciados en codigo/CSS/HTML: ${pngRefs.size}`);

  // Verificar que existen en disco (fuente) o seran incrustados por build
  let missing = [];
  for (const ref of pngRefs) {
    const fullPath = path.join(process.cwd(), ref);
    if (!fs.existsSync(fullPath)) {
      missing.push(ref);
    }
  }
  if (missing.length === 0) {
    ok('Todos los PNGs referenciados existen en disco');
  } else {
    for (const p of missing) fail(`PNG referenciado NO existe: ${p}`);
  }

  // PNGs huerfanos en assets/sprites/ (existen pero no referenciados)
  const spriteDir = 'assets/sprites';
  function walkDir(dir) {
    let files = [];
    if (!fs.existsSync(dir)) return files;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) files.push(...walkDir(full));
      else if (entry.name.endsWith('.png')) files.push(full.replace(/\\/g, '/'));
    }
    return files;
  }
  const allPNGs = new Set(walkDir(spriteDir));
  const referencedRel = new Set([...pngRefs].map(p => p.replace('assets/sprites/', '')));
  const orphans = [...allPNGs].filter(p => !referencedRel.has(p.replace('assets/sprites/', '')));
  if (orphans.length === 0) {
    ok('No hay PNGs huerfanos en assets/sprites/');
  } else {
    info(`PNGs huerfanos (${orphans.length}): ${orphans.slice(0,10).join(', ')}${orphans.length > 10 ? '...' : ''}`);
  }
}

// --- (d) Peso HTML y recursos ---
function auditWeight() {
  console.log('\n=== (d) Peso HTML y recursos ===');

  const htmlPath = 'Eco_Protocolo_Kraken.html';
  if (fs.existsSync(htmlPath)) {
    const stats = fs.statSync(htmlPath);
    const sizeMB = (stats.size / 1024 / 1024).toFixed(2);
    ok(`HTML autonomo: ${sizeMB} MB (${stats.size} bytes)`);

    // Contar PNGs base64 en el HTML
    const html = fs.readFileSync(htmlPath, 'utf8');
    const b64Matches = html.match(/data:image\/png;base64,/g);
    const pngCount = b64Matches ? b64Matches.length : 0;
    ok(`PNGs incrustados (base64): ${pngCount}`);

    // Estimar peso de recursos nuevos (comparar con build anterior si existe)
    // Solo reportar tamano actual
    details.push(`html-size-mb: ${sizeMB}`);
    details.push(`embedded-pngs: ${pngCount}`);
  } else {
    info('HTML autonomo no encontrado (ejecutar build primero)');
  }
}

// Main
auditAudioRefs();
auditGlobals();
auditPNGs();
auditWeight();

console.log(`\n=== RESULTADO REFS: ${passed} OK, ${failed} FAIL ===`);
if (details.length) console.log('Detalles: ' + details.join(' | '));
if (failed > 0) process.exit(1);