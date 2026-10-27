// qa-grade.js - Test exhaustivo del grado actual (ANTES de T2)
// Incluye 4 dificultades, fronteras (graze=59/60, 19/20), CERO (maxLives=1).
// EXIT CODE: 0 si todo OK, 1 si falla.

const GRADE_TESTS = [
  // CONTENCION/CERCO/ABISMO (maxLives = 2)
  { label: 'A', difficulty: 'contencion', lives: 2, sealBroken: false, graze: 60,  desc: 'CONTENCION seal intacto, max lives, graze=60 (frontera A)' },
  { label: 'A', difficulty: 'contencion', lives: 2, sealBroken: false, graze: 100, desc: 'CONTENCION seal intacto, max lives, graze=100' },
  { label: 'A', difficulty: 'cerco',      lives: 2, sealBroken: false, graze: 60,  desc: 'CERCO seal intacto, max lives, graze=60' },
  { label: 'A', difficulty: 'maximo',     lives: 2, sealBroken: false, graze: 60,  desc: 'ABISMO seal intacto, max lives, graze=60' },
  { label: 'B', difficulty: 'contencion', lives: 2, sealBroken: true,  graze: 20,  desc: 'CONTENCION seal roto, max lives, graze=20 (frontera B)' },
  { label: 'B', difficulty: 'contencion', lives: 2, sealBroken: true,  graze: 59,  desc: 'CONTENCION seal roto, max lives, graze=59 (sigue B, graze>=20)' },
  { label: 'B', difficulty: 'contencion', lives: 1, sealBroken: false, graze: 20,  desc: 'CONTENCION seal intacto, lives<max, graze=20 (frontera B)' },
  { label: 'B', difficulty: 'contencion', lives: 1, sealBroken: true,  graze: 100, desc: 'CONTENCION seal roto, lives<max, graze=100' },
  { label: 'C', difficulty: 'contencion', lives: 2, sealBroken: true,  graze: 19,  desc: 'CONTENCION seal roto, max lives, graze=19 -> C (frontera B: graze<20)' },
  { label: 'C', difficulty: 'contencion', lives: 1, sealBroken: true,  graze: 10,  desc: 'CONTENCION seal roto, lives<max, graze<20' },
  { label: 'C', difficulty: 'contencion', lives: 2, sealBroken: true,  graze: 10,  desc: 'CONTENCION seal roto, max lives, graze<20' },
  { label: 'C', difficulty: 'contencion', lives: 2, sealBroken: false, graze: 10,  desc: 'CONTENCION seal intacto, max lives, graze<20' },
  { label: 'B', difficulty: 'contencion', lives: 2, sealBroken: false, graze: 59,  desc: 'CONTENCION seal intacto, max lives, graze=59 -> B (graze>=20, no llega a A)' },
  { label: 'D', difficulty: 'contencion', lives: 0, sealBroken: false, graze: 0,   desc: 'CONTENCION derrota (lives=0)' },

  // CERO (maxLives = 1)
  { label: 'A', difficulty: 'cero',       lives: 1, sealBroken: false, graze: 60,  desc: 'CERO seal intacto, maxLives=1, graze=60 (frontera A)' },
  { label: 'A', difficulty: 'cero',       lives: 1, sealBroken: false, graze: 100, desc: 'CERO seal intacto, maxLives=1, graze=100' },
  { label: 'B', difficulty: 'cero',       lives: 1, sealBroken: true,  graze: 20,  desc: 'CERO seal roto, maxLives=1, graze=20 (frontera B)' },
  { label: 'B', difficulty: 'cero',       lives: 1, sealBroken: true,  graze: 59,  desc: 'CERO seal roto, maxLives=1, graze=59' },
  { label: 'C', difficulty: 'cero',       lives: 1, sealBroken: true,  graze: 19,  desc: 'CERO seal roto, maxLives=1, graze=19 -> C (frontera B: graze<20)' },
  { label: 'C', difficulty: 'cero',       lives: 1, sealBroken: true,  graze: 10,  desc: 'CERO seal roto, maxLives=1, graze<20' },
  { label: 'C', difficulty: 'cero',       lives: 1, sealBroken: false, graze: 10,  desc: 'CERO seal intacto, maxLives=1, graze<20' },
  { label: 'B', difficulty: 'cero',       lives: 1, sealBroken: false, graze: 59,  desc: 'CERO seal intacto, maxLives=1, graze=59 -> B (graze>=20, no llega a A)' },
  { label: 'D', difficulty: 'cero',       lives: 0, sealBroken: false, graze: 0,   desc: 'CERO derrota (lives=0)' },
];

function calcGrade(st) {
  const difficulty = st.difficulty || 'contencion';
  const maxLives = (difficulty === 'cero') ? 1 : 2;
  if (st.lives === 0) return 'D';
  if (!st.sealBroken && st.lives >= maxLives && (st.graze || 0) >= 60) return 'A';
  if (((st.graze || 0) >= 20) && st.lives >= 1) return 'B';
  return 'C';
}

console.log('=== QA GRADE (22 casos: 4 dificultades, fronteras, CERO) ===');
let ok = 0;
for (const t of GRADE_TESTS) {
  const grade = calcGrade({ lives: t.lives, sealBroken: t.sealBroken, graze: t.graze, difficulty: t.difficulty });
  const pass = grade === t.label;
  console.log((pass ? 'OK' : 'FALLA') + ' grado ' + t.label + ' (' + t.difficulty + '): lives=' + t.lives + ' sealBroken=' + t.sealBroken + ' graze=' + t.graze + ' -> ' + grade);
  if (pass) ok++;
}

const total = GRADE_TESTS.length;
console.log('RESULTADO ' + ok + '/' + total);

if (ok !== total) {
  console.error('FALLOS: ' + (total - ok) + ' de ' + total);
  process.exit(1);
}
process.exit(0);