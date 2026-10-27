// qa-copy-fallback.js - Documentacion de limitaciones del test de fallback clipboard
// El fallback usa document.execCommand('copy') con textarea oculto.
// En Node.js NO se puede probar porque:
// 1. No hay DOM (document, document.body, document.createElement)
// 2. No hay navigator.clipboard (o no se puede mockear execCommand)
// 3. No hay NK.ui ni boton #copy-score-btn real
//
// Este test SOLO verifica referencias en el codigo fuente.
// NO ejecuta el fallback real.

const fs = require('fs');
const interfaceJs = fs.readFileSync('js/interface.js', 'utf8');
const css = fs.readFileSync('css/game.css', 'utf8');

console.log('=== QA COPY FALLBACK (referencia de codigo, NO ejecucion real) ===');
let ok = 0;
const total = 6;

// Test 1: Fallback con textarea y execCommand existe (lineas ~2612-2622)
const hasFallback1 = interfaceJs.includes('document.createElement') && interfaceJs.includes('textarea') && interfaceJs.includes('execCommand') && interfaceJs.includes('copy');
console.log((hasFallback1 ? 'OK' : 'FALLA') + ' Test 1: Fallback textarea + execCommand existe');
if (hasFallback1) ok++;

// Test 2: Segundo fallback en copyScoreResult (lineas ~2674-2686)
const hasFallback2 = interfaceJs.indexOf('execCommand') !== interfaceJs.lastIndexOf('execCommand');
console.log((hasFallback2 ? 'OK' : 'FALLA') + ' Test 2: Segundo fallback en copyScoreResult existe');
if (hasFallback2) ok++;

// Test 3: Boton dinamico #copy-score-btn se crea (lineas ~2694-2705)
const hasButtonCreate = interfaceJs.includes('copy-score-btn') && interfaceJs.includes('document.createElement') && interfaceJs.includes('document.body.appendChild');
console.log((hasButtonCreate ? 'OK' : 'FALLA') + ' Test 3: Creacion de boton #copy-score-btn existe');
if (hasButtonCreate) ok++;

// Test 4: Visibilidad del boton controlada en updateHUD (linea ~2381)
const hasVisibilityControl = interfaceJs.includes('copy-score-btn') && interfaceJs.includes('btn.hidden') && interfaceJs.includes('st.mode');
console.log((hasVisibilityControl ? 'OK' : 'FALLA') + ' Test 4: Control de visibilidad (paused/menu) existe');
if (hasVisibilityControl) ok++;

// Test 5: HUD tiene pointer-events: none (cubre .touch-hint que esta dentro)
const hasPointerEventsNone = css.includes('.hud{') && css.includes('pointer-events:none');
console.log((hasPointerEventsNone ? 'OK' : 'FALLA') + ' Test 5: .hud tiene pointer-events:none (cubre .touch-hint)');
if (hasPointerEventsNone) ok++;

// Test 6: Toast de error/confirmacion
const hasToast = interfaceJs.includes('showToast') && interfaceJs.includes('RESULTADO COPIADO') && interfaceJs.includes('ERROR AL COPIAR');
console.log((hasToast ? 'OK' : 'FALLA') + ' Test 6: Toast de feedback existe');
if (hasToast) ok++;

console.log('RESULTADO ' + ok + '/' + total);
console.log('NOTA: Este test NO ejecuta fallback real (requiere navegador, DOM, clipboard).');
console.log('      Para prueba real: abrir index.html como file:// (sin clipboard), click COPIAR, verificar textarea visible.'); 

if (ok !== total) {
  console.error('FALLOS: ' + (total - ok) + ' de ' + total);
  process.exit(1);
}
process.exit(0);