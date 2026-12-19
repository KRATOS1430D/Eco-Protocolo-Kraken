#!/usr/bin/env node
/* Minificador conservador del HTML autonomo.
 * - JS: quita comentarios de linea completa, indentacion y lineas vacias.
 *   No renombra variables ni propiedades y conserva los saltos de linea.
 * - CSS: quita comentarios, colapsa espacios y aprieta puntuacion.
 */
'use strict';

const fs = require('fs');
const path = process.argv[2];
if (!path) {
  console.error('Uso: node tools/minify-standalone.js <archivo.html>');
  process.exit(2);
}

function minifyJs(code) {
  const lines = code.split(/\r?\n/);
  const out = [];
  let inBlock = false;
  for (let line of lines) {
    let text = line.trim();
    if (inBlock) {
      const end = text.indexOf('*/');
      if (end < 0) continue;
      text = text.slice(end + 2).trim();
      inBlock = false;
      if (!text) continue;
    }
    while (text.startsWith('/*')) {
      const end = text.indexOf('*/');
      if (end < 0) { inBlock = true; text = ''; break; }
      text = text.slice(end + 2).trim();
    }
    if (!text || text.startsWith('//')) continue;
    out.push(text);
  }
  return out.join('\n');
}

function minifyCss(css) {
  let out = '';
  let quote = null;
  for (let i = 0; i < css.length; i++) {
    const ch = css[i];
    const next = css[i + 1];
    if (quote) {
      out += ch;
      if (ch === '\\') { out += css[++i] || ''; continue; }
      if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") { quote = ch; out += ch; continue; }
    if (ch === '/' && next === '*') {
      const end = css.indexOf('*/', i + 2);
      i = end < 0 ? css.length : end + 1;
      continue;
    }
    if (/\s/.test(ch)) {
      let j = i;
      while (j < css.length && /\s/.test(css[j])) j++;
      const prev = out[out.length - 1];
      const nxt = css[j];
      if (prev && nxt && /[A-Za-z0-9_\-)]/.test(prev) && /[A-Za-z0-9_\-.(#]/.test(nxt)) out += ' ';
      i = j - 1;
      continue;
    }
    out += ch;
  }
  return out.replace(/\s*([{}:;,>+~])\s*/g, '$1');
}

let html = fs.readFileSync(path, 'utf8');
const before = html.length;
html = html.replace(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi, (whole, attrs, code) => {
  if (/\bsrc=/i.test(attrs)) return whole;
  return '<script' + attrs + '>' + minifyJs(code) + '</script>';
});
html = html.replace(/<style\b([^>]*)>([\s\S]*?)<\/style>/gi, (whole, attrs, css) => {
  return '<style' + attrs + '>' + minifyCss(css) + '</style>';
});

// Validacion: cada bloque JS minificado debe seguir siendo parseable.
for (const match of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)) {
  const code = match[1];
  if (!code.trim()) continue;
  try { new Function(code); } catch (error) {
    throw new Error('JS invalido tras minificar: ' + error.message);
  }
}

fs.writeFileSync(path, html, 'utf8');
console.log('Minificacion: ' + ((before - html.length) / 1024).toFixed(1) + ' KB ahorrados (' + before + ' -> ' + html.length + ' bytes).');
