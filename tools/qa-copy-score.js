// qa-copy-score.js - Documentacion de limitaciones del test de copyScoreResult
// copyScoreResult() requiere: NK.ui, state (partida activa), navigator.clipboard/document.execCommand
// En Node.js NO se puede ejecutar la funcion real porque:
// 1. No hay DOM (document, navigator.clipboard)
// 2. No hay state real de partida
// 3. NK.ui no esta inicializado fuera del navegador
//
// Este test SOLO verifica que la funcion existe en el codigo fuente
// y que el texto generado (simulado) contiene los campos esperados.
// NO prueba clipboard real, fallback, ni integracion con state real.

const fs = require('fs');
const interfaceJs = fs.readFileSync('js/interface.js', 'utf8');

console.log('=== QA COPY SCORE (referencia de codigo, NO ejecucion real) ===');
let ok = 0;
const total = 7;

// Test 1: Funcion copyScoreResult existe en interface.js
const hasCopyScoreResult = interfaceJs.includes('copyScoreResult() {');
console.log((hasCopyScoreResult ? 'OK' : 'FALLA') + ' Test 1: copyScoreResult() existe en interface.js');
if (hasCopyScoreResult) ok++;

// Test 2: Genera texto con SCORE
const hasScoreField = interfaceJs.includes('SCORE:') && interfaceJs.includes('st.score');
console.log((hasScoreField ? 'OK' : 'FALLA') + ' Test 2: Incluye campo SCORE');
if (hasScoreField) ok++;

// Test 3: Genera texto con NODO
const hasNodeField = interfaceJs.includes('NODO:') && interfaceJs.includes('st.nodeIndex');
console.log((hasNodeField ? 'OK' : 'FALLA') + ' Test 3: Incluye campo NODO');
if (hasNodeField) ok++;

// Test 4: Genera texto con RUTA (dificultad)
const hasRouteField = interfaceJs.includes('RUTA:') && interfaceJs.includes('difficulty');
console.log((hasRouteField ? 'OK' : 'FALLA') + ' Test 4: Incluye campo RUTA');
if (hasRouteField) ok++;

// Test 5: Genera texto con SEMILLA
const hasSeedField = interfaceJs.includes('SEMILLA:') && interfaceJs.includes('NK.rng.getSeed');
console.log((hasSeedField ? 'OK' : 'FALLA') + ' Test 5: Incluye campo SEMILLA');
if (hasSeedField) ok++;

// Test 6: Genera texto con GRAZE
const hasGrazeField = interfaceJs.includes('GRAZE:') && interfaceJs.includes('st.graze');
console.log((hasGrazeField ? 'OK' : 'FALLA') + ' Test 6: Incluye campo GRAZE');
if (hasGrazeField) ok++;

// Test 7: Genera texto con SELLO
const hasSealField = interfaceJs.includes('SELLO:') && interfaceJs.includes('st.sealBroken');
console.log((hasSealField ? 'OK' : 'FALLA') + ' Test 7: Incluye campo SELLO');
if (hasSealField) ok++;

console.log('RESULTADO ' + ok + '/' + total);
console.log('NOTA: Este test NO ejecuta copyScoreResult() real (requiere navegador, DOM, state, clipboard).');
console.log('      Para prueba real: abrir index.html, jugar partida, pausar, click boton COPIAR.');

if (ok !== total) {
  console.error('FALLOS: ' + (total - ok) + ' de ' + total);
  process.exit(1);
}
process.exit(0);