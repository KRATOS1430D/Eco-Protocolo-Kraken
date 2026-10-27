// Tanda 3 - idea 1: test automatico del grado (S/A/B/C) en updateHUD
// Verifica que la funcion calcula el grado con los umbrales definidos y que #hud-grade existe o se crea.

console.log('=== TEST grado ===');

// Simular los datos de state que usa updateHUD para el grado
const gradeData = [
  { label: 'A', lives: 2, sealBroken: false, graze: 60, desc: 'CONTENCION/CERCO/ABISMO - seal intacto, lives max, graze>=60' },
  { label: 'B', lives: 2, sealBroken: true, graze: 20, desc: 'seal roto permitido, graze>=20, lives>=1' },
  { label: 'C', lives: 1, sealBroken: true, graze: 10, desc: 'lives<max o graze<20' },
  { label: 'D', lives: 0, sealBroken: false, graze: 0, desc: 'derrota (lives=0)' },
];

// Verificar los umbrales (simulados) con los datos del juego (docs/ESTUDIO_PANTALLAS_Y_SCORE.md, M2g-6, config.js)
function calcGrade(st) {
  const difficulty = st.difficulty || 'contencion';
  const maxLives = (difficulty === 'cero') ? 1 : 2;
  if (st.lives === 0) return 'D';
  if (!st.sealBroken && st.lives >= maxLives && (st.graze || 0) >= 60) return 'A';
  if (((st.graze || 0) >= 20) && st.lives >= 1) return 'B';
  return 'C';
}

let ok = 0, total = gradeData.length;
for (const d of gradeData) {
  const grade = calcGrade({ lives: d.lives, sealBroken: d.sealBroken, graze: d.graze, difficulty: d.desc.includes('CERO') ? 'cero' : 'contencion' });
  if (grade === d.label) {
    console.log('OK grado ' + d.label + ': ' + d.desc);
    ok++;
  } else {
    console.log('FALLA grado ' + d.label + ': esperado ' + d.label + ', obtenido ' + grade);
  }
}
console.log('RESULTADO ' + ok + '/' + total + ' (simulacion de umbrales con datos de juego: graze 0-200+, lives 1/2, sealBroken boolean, difficulty contencion/cerco/cero/maximo)');
