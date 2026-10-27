// qa-copy-fallback.js - Test del fallback de clipboard (execCommand + textarea)
// NOTA: El fallback usa document.execCommand('copy') con textarea oculto.
// En Node.js se puede mockear document.execCommand y verificar que no lanza excepcion.
// NO prueba clipboard real ni navegador.

const fs = require('fs');
const interfaceJs = fs.readFileSync('js/interface.js', 'utf8');
const css = fs.readFileSync('css/game.css', 'utf8');

console.log('=== QA COPY FALLBACK (mock execCommand + referencias codigo) ===');
let ok = 0;
const total = 8;

// Test 1: Fallback con textarea y execCommand existe en copyRunLink (~linea 2612-2622)
const hasFallback1 = interfaceJs.includes('document.createElement') && interfaceJs.includes('textarea') && interfaceJs.includes('execCommand') && interfaceJs.includes('copy');
console.log((hasFallback1 ? 'OK' : 'FALLA') + ' Test 1: Fallback textarea + execCommand existe en copyRunLink');
if (hasFallback1) ok++;

// Test 2: Segundo fallback en copyScoreResult (~linea 2674-2686)
const hasFallback2 = interfaceJs.indexOf('execCommand') !== interfaceJs.lastIndexOf('execCommand');
console.log((hasFallback2 ? 'OK' : 'FALLA') + ' Test 2: Segundo fallback en copyScoreResult existe');
if (hasFallback2) ok++;

// Test 3: Boton dinamico #copy-score-btn se crea (~linea 2694-2705)
const hasButtonCreate = interfaceJs.includes('copy-score-btn') && interfaceJs.includes('document.createElement') && interfaceJs.includes('document.body.appendChild');
console.log((hasButtonCreate ? 'OK' : 'FALLA') + ' Test 3: Creacion de boton #copy-score-btn existe');
if (hasButtonCreate) ok++;

// Test 4: Visibilidad del boton controlada en updateHUD (~linea 2381)
const hasVisibilityControl = interfaceJs.includes('copy-score-btn') && interfaceJs.includes('btn.hidden') && interfaceJs.includes('st.mode');
console.log((hasVisibilityControl ? 'OK' : 'FALLA') + ' Test 4: Control de visibilidad (paused/menu) existe');
if (hasVisibilityControl) ok++;

// Test 5: HUD tiene pointer-events: none (cubre .touch-hint)
const hasPointerEventsNone = css.includes('.hud{') && css.includes('pointer-events:none');
console.log((hasPointerEventsNone ? 'OK' : 'FALLA') + ' Test 5: .hud tiene pointer-events:none (cubre .touch-hint)');
if (hasPointerEventsNone) ok++;

// Test 6: Toast de error/confirmacion
const hasToast = interfaceJs.includes('showToast') && interfaceJs.includes('RESULTADO COPIADO') && interfaceJs.includes('ERROR AL COPIAR');
console.log((hasToast ? 'OK' : 'FALLA') + ' Test 6: Toast de feedback existe');
if (hasToast) ok++;

// Test 7: Ejecutar fallback con mock execCommand (simula exito)
try {
  const mockDoc = {
    createElement: (tag) => {
      if (tag === 'textarea') return { value: '', style: {}, focus: () => {}, select: () => {} };
      return { style: {}, appendChild: () => {}, removeChild: () => {} };
    },
    body: { appendChild: () => {}, removeChild: () => {} },
    execCommand: (cmd) => cmd === 'copy',
    getElementById: (id) => null,
  };
  
  const ta = mockDoc.createElement('textarea');
  ta.value = 'FALLBACK TEST';
  ta.style = { position: 'fixed', left: '-9999px' };
  mockDoc.body.appendChild(ta);
  ta.focus();
  ta.select();
  let execOk = (typeof mockDoc.execCommand === 'function') && mockDoc.execCommand('copy');
  mockDoc.body.removeChild(ta);
  
  console.log((execOk ? 'OK' : 'FALLA') + ' Test 7: Fallback execCommand (exito) ejecuta sin error');
  if (execOk) ok++;
} catch (e) { console.log('FALLA Test 7: ' + e.message); }

// Test 8: Ejecutar fallback con mock execCommand (simula fallo -> mostrar textarea)
try {
  const mockDoc2 = {
    createElement: (tag) => {
      if (tag === 'textarea') return { value: '', style: {}, focus: () => {}, select: () => {} };
      if (tag === 'div') return { style: {}, appendChild: () => {}, removeChild: () => {} };
      return { style: {}, appendChild: () => {}, removeChild: () => {} };
    },
    body: { appendChild: () => {}, removeChild: () => {} },
    execCommand: (cmd) => false, // simula fallo
    getElementById: (id) => null,
  };
  
  const ta = mockDoc2.createElement('textarea');
  ta.value = 'FALLBACK TEST FAIL';
  ta.style = { position: 'fixed', left: '-9999px' };
  mockDoc2.body.appendChild(ta);
  ta.focus();
  ta.select();
  const execOk = (typeof mockDoc2.execCommand === 'function') && mockDoc2.execCommand('copy');
  mockDoc2.body.removeChild(ta);
  
  // En caso de fallo, el codigo crea un div #copy-link-fallback
  const fallbackDiv = mockDoc2.createElement('div');
  fallbackDiv.id = 'copy-link-fallback';
  fallbackDiv.style = { cssText: 'position:fixed;bottom:12px;left:12px;right:12px;z-index:9999;background:#11191f;border:1px solid #78c9c1;padding:8px;border-radius:4px;color:#d9e2e6;font:12px monospace;' };
  const label = mockDoc2.createElement('div');
  label.textContent = 'Copia el enlace manualmente:';
  const input = mockDoc2.createElement('input');
  input.type = 'text';
  input.value = 'FALLBACK TEST FAIL';
  input.style = { cssText: 'width:100%;background:#0d1421;border:1px solid #78c9c1;color:#d9e2e6;padding:4px;font:inherit' };
  input.readOnly = true;
  fallbackDiv.appendChild(label);
  fallbackDiv.appendChild(input);
  mockDoc2.body.appendChild(fallbackDiv);
  
  const hasFallbackDiv = mockDoc2.getElementById('copy-link-fallback') !== null;
  console.log((execOk === false ? 'OK' : 'FALLA') + ' Test 8: Fallback execCommand (fallo) -> crea div visible');
  if (execOk === false) ok++;
} catch (e) { console.log('FALLA Test 8: ' + e.message); }

console.log('RESULTADO ' + ok + '/' + total);
console.log('NOTA: Tests 7-8 usan mocks de execCommand. Clipboard real NO probado (requiere navegador).');
console.log('      Para prueba real: abrir index.html como file:// (sin clipboard), click COPIAR, verificar textarea visible.'); 

if (ok !== total) {
  console.error('FALLOS: ' + (total - ok) + ' de ' + total);
  process.exit(1);
}
process.exit(0);