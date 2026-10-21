const fs = require('fs');
const path = require('path');

const rootDir = path.resolve(__dirname, '..');

const charMap = {
  '\u00e1': 'a', '\u00c1': 'A', // á, Á
  '\u00e9': 'e', '\u00c9': 'E', // é, É
  '\u00ed': 'i', '\u00cd': 'I', // í, Í
  '\u00f3': 'o', '\u00d3': 'O', // ó, Ó
  '\u00fa': 'u', '\u00da': 'U', // ú, Ú
  '\u00f1': 'n', '\u00d1': 'N', // ñ, Ñ
  '\u00b7': '-',                 // · (middle dot)
  '\u00ab': '"', '\u00bb': '"', // «, »
  '\u2014': '-', '\u2013': '-', // —, –
  '\u2192': '>',                 // →
  '\u00d7': 'x',                 // ×
  '\u2161': 'II',                // Ⅱ
  '\u00a1': '',  '\u00bf': '',   // ¡, ¿
  '\u2212': '-',                 // −
  '\u2248': '~',                 // ≈
  '\u0338': '/',                 // combining slash
};

function sanitizeText(str) {
  // specific replacements
  let s = str;
  s = s.replace(/\u266B\u0338|\u266B\//g, 'MUTE');
  s = s.replace(/\u266B/g, 'AUDIO');
  for (const [char, replacement] of Object.entries(charMap)) {
    s = s.split(char).join(replacement);
  }
  return s;
}

const targetFiles = [
  'index.html',
  'css/game.css',
  'js/config.js',
  'js/core.js',
  'js/entities.js',
  'js/bosses.js',
  'js/director.js',
  'js/interface.js'
];

targetFiles.forEach(relPath => {
  const fullPath = path.join(rootDir, relPath);
  if (!fs.existsSync(fullPath)) return;
  const original = fs.readFileSync(fullPath, 'utf8');
  const sanitized = sanitizeText(original);
  if (original !== sanitized) {
    fs.writeFileSync(fullPath, sanitized, 'utf8');
    console.log(`Sanitized: ${relPath}`);
  } else {
    console.log(`No changes needed: ${relPath}`);
  }
});
