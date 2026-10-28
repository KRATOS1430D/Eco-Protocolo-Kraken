/* ============================================================
   qa-loop.js - Guarda del bucle de render
   El fallo de la build 9508acd: frame() dejo de reagendarse y el
   lienzo se quedaba en negro sin errores de consola. Esta prueba
   verifica sobre el codigo real que frame() se reagenda antes de
   cualquier salida temprana y que drawFrame() se llama cada frame.
   ============================================================ */

const fs = require('fs');

let passed = 0;
let failed = 0;

function ok(msg) { console.log('OK  ' + msg); passed++; }
function fail(msg) { console.log('FAIL ' + msg); failed++; }

const source = fs.readFileSync('js/interface.js', 'utf8');

// Extrae el cuerpo de una funcion contando llaves, sin confundirse con
// cadenas, plantillas, expresiones regulares ni comentarios.
function extractBody(text, signature) {
  const start = text.indexOf(signature);
  if (start < 0) return null;
  const open = text.indexOf('{', start + signature.length - 1);
  if (open < 0) return null;
  let depth = 0;
  for (let i = open; i < text.length; i++) {
    const ch = text[i];
    if (ch === '/' && text[i + 1] === '/') {
      const nl = text.indexOf('\n', i);
      if (nl < 0) break;
      i = nl;
      continue;
    }
    if (ch === '/' && text[i + 1] === '*') {
      const end = text.indexOf('*/', i + 2);
      if (end < 0) break;
      i = end + 1;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === '`') {
      const quote = ch;
      for (i++; i < text.length; i++) {
        if (text[i] === '\\') { i++; continue; }
        if (text[i] === quote) break;
      }
      continue;
    }
    if (ch === '{') depth++;
    else if (ch === '}') {
      depth--;
      if (depth === 0) return text.slice(open + 1, i);
    }
  }
  return null;
}

// (a) frame() existe y es una funcion
const frameBody = extractBody(source, 'function frame(now)');
if (!frameBody) {
  fail('frame(now) no encontrada en js/interface.js');
} else {
  ok('frame(now) localizada');
}

if (frameBody) {
  // (b) Se reagenda a si misma dentro del frame
  const schedules = frameBody.match(/window\.requestAnimationFrame\(\s*frame\s*\)/g) || [];
  if (schedules.length === 1) ok('frame() se reagenda una sola vez por frame');
  else fail('frame() debe reagendarse exactamente 1 vez (encontrado: ' + schedules.length + ')');

  // (c) El reagendado va antes de la salida temprana por frameFault; si no,
  //     un fallo puntual de dibujo congelaria el bucle para siempre.
  const scheduleAt = frameBody.indexOf('window.requestAnimationFrame(frame)');
  const faultAt = frameBody.indexOf('if (frameFault)');
  if (scheduleAt >= 0 && (faultAt < 0 || scheduleAt < faultAt)) {
    ok('El reagendado ocurre antes de la salida temprana de frameFault');
  } else {
    fail('El reagendado debe ir antes de "if (frameFault)"');
  }

  // (d) Cada frame intenta pintar
  if (frameBody.includes('drawFrame()')) ok('frame() llama a drawFrame()');
  else fail('frame() no llama a drawFrame(): el lienzo quedaria vacio');

  // (e) La simulacion del director solo avanza jugando
  if (/state\.mode\s*===\s*'playing'/.test(frameBody) && frameBody.includes('NK.director.update(')) {
    ok('NK.director.update() queda condicionado a state.mode === "playing"');
  } else {
    fail('frame() debe avanzar NK.director.update() solo en "playing"');
  }

  // (f) Sin bucles dobles: 1 arranque (window.requestAnimationFrame(frame))
  //     fuera de frame(), mas el reagendado interno = 2 en total.
  const outside = source.replace(frameBody, '');
  const extra = (outside.match(/window\.requestAnimationFrame\(\s*frame\s*\)/g) || []).length;
  if (extra === 1) ok('Un unico arranque del bucle fuera de frame()');
  else fail('Debe haber 1 arranque del bucle fuera de frame() (encontrado: ' + extra + ')');
}

// (g) drawFrame() no pinta sin contexto, pero tampoco lo silencia sin aviso
const drawBody = extractBody(source, 'function drawFrame()');
if (!drawBody) {
  fail('drawFrame() no encontrada');
} else if (/if\s*\(\s*!state\.ctx\s*\)\s*return/.test(drawBody)) {
  ok('drawFrame() se protege si state.ctx no existe');
} else {
  fail('drawFrame() debe protegerse si state.ctx no existe');
}

// (h) drawBoss() tambien pinta en la galeria del Codice, sin partida: no puede
//     leer state.player directamente (era el crash del aviso "quiebre").
const bossBody = extractBody(source, 'function drawBoss(boss, targetContext)');
if (!bossBody) {
  fail('drawBoss() no encontrada');
} else if (/state\.player\s*[.\[]/.test(bossBody)) {
  fail('drawBoss() lee state.player sin proteger: la galeria del Codice se rompe sin partida');
} else {
  ok('drawBoss() no depende de state.player (seguro fuera de partida)');
}

console.log(`\n=== RESULTADO LOOP: ${passed} OK, ${failed} FAIL ===`);
if (failed > 0) process.exit(1);
