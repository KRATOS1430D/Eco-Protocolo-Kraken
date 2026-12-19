/* ============================================================
   qa-archive.js - Guarda de la pagina ANATOMIA TERMINAL
   El logro maximo_anatomia no es la puerta del atlas -max (eso es
   siempre activo en ABISMO): abre su propia pagina del Archivo y vela
   la pestana ABISMO de la galeria de jefes hasta obtenerlo.
   Esta prueba verifica el cableado sobre el codigo real.
   ============================================================ */

const fs = require('fs');

let passed = 0;
let failed = 0;

function ok(msg) { console.log('OK  ' + msg); passed++; }
function fail(msg) { console.log('FAIL ' + msg); failed++; }

const ui = fs.readFileSync('js/interface.js', 'utf8');
const core = fs.readFileSync('js/core.js', 'utf8');

// (a) El desbloqueo depende del logro
if (/terminal:\s*earned\.has\('maximo_anatomia'\)/.test(ui)) {
  ok('La pagina terminal se desbloquea con maximo_anatomia');
} else {
  fail('archivePageUnlocks no expone terminal ligado a maximo_anatomia');
}

// (b) La pagina aparece en la navegacion del Archivo
if (/\{\s*id:\s*'terminal',\s*name:\s*'ANATOMIA TERMINAL'/.test(ui)) {
  ok('La navegacion del Archivo incluye ANATOMIA TERMINAL');
} else {
  fail('archivePagesMarkup no incluye la pagina terminal');
}

// (c) La subpagina tiene render propio y estado bloqueado
const subpage = ui.slice(ui.indexOf('function archiveSubpageMarkup'));
const subBody = subpage.slice(0, subpage.indexOf('function archiveMarkup'));
if (/activeArchivePage === 'terminal'/.test(subBody) && /archiveTerminalPage\(save\)/.test(subBody) && /archiveLockedPage\('Anatomia terminal'/.test(subBody)) {
  ok('La subpagina terminal tiene render y aviso de bloqueo');
} else {
  fail('archiveSubpageMarkup no resuelve la pagina terminal completa');
}

// (d) La pagina usa el atlas terminal y los puntos debiles reales
const page = ui.slice(ui.indexOf('function archiveTerminalPage'), ui.indexOf('function archiveSubpageMarkup'));
if (/NK\.BOSS_WEAKPOINTS\[boss\.id\]/.test(page) && /MAX_BOSS_ATLAS_KEYS\[boss\.id\]/.test(page)) {
  ok('Anatomia terminal usa puntos debiles y atlas -max');
} else {
  fail('Anatomia terminal no usa NK.BOSS_WEAKPOINTS o MAX_BOSS_ATLAS_KEYS');
}

// (e) El Atlas de cicatrices vuelve a abrirse con maximo_anatomia
if (/scars:\s*\['anatomia_completa',\s*'cero_anatomia',\s*'maximo_anatomia'\]\.some/.test(ui)) {
  ok('El Atlas de cicatrices se abre tambien con maximo_anatomia');
} else {
  fail('scars no incluye maximo_anatomia');
}

// (f) La recompensa del logro ya no promete las variantes del atlas
if (/id:\s*'maximo_anatomia'[^}]*reward:\s*'PÁGINA ANATOMÍA TERMINAL'/.test(core)) {
  ok('El logro anuncia la pagina del Archivo como recompensa');
} else {
  fail('La recompensa de maximo_anatomia no apunta a la pagina terminal');
}
if (!/id:\s*'maximo_anatomia'[^}]*VARIANTES TERMINALES DEL ATLAS/.test(core)) {
  ok('El logro ya no promete VARIANTES TERMINALES DEL ATLAS');
} else {
  fail('El logro sigue prometiendo las variantes del atlas');
}

// (g) El Codice vela la pestana ABISMO hasta obtener el logro
const codexStart = ui.indexOf('function codexMarkup');
const codex = ui.slice(codexStart, ui.indexOf('let bossCodexFrame'));
const lockAt = codex.indexOf("archiveLockedPage('Jefes de ABISMO'");
if (codexStart < 0 || lockAt < 0) {
  fail('codexMarkup no vela la galeria ABISMO');
} else if (!/hasAchievement\('maximo_anatomia'\)/.test(codex)) {
  fail('codexMarkup no consulta maximo_anatomia');
} else if (lockAt > codex.indexOf('const variantRows')) {
  fail('el aviso de bloqueo llega despues de construir las variantes');
} else {
  ok('El Codice vela la galeria ABISMO con maximo_anatomia');
}

const css = fs.readFileSync('css/game.css', 'utf8');
if (/\.boss-atlas-tab\.locked\s*\{/.test(css)) {
  ok('La pestana velada tiene estilo propio (boss-atlas-tab.locked)');
} else {
  fail('falta .boss-atlas-tab.locked en css/game.css');
}

console.log(`\n=== RESULTADO ARCHIVE: ${passed} OK, ${failed} FAIL ===`);
process.exit(failed > 0 ? 1 : 0);
