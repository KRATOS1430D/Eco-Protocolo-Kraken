#!/usr/bin/env node
/* Deduplica data URIs repetidos dentro del HTML autonomo.
 *
 * - En <script>: la primera aparicion se conserva y las demas se sustituyen por
 *   window.__EMBEDDED_ASSETS[n]. Un preludio define el mapa una sola vez.
 * - En <style>: la primera aparicion se conserva y las demas usan una variable
 *   CSS (--embedded-style-n), definida una sola vez en :root.
 *
 * No toca atributos HTML ni intenta deduplicar entre contextos distintos.
 */
'use strict';

const fs = require('fs');
const path = process.argv[2];
if (!path) {
  console.error('Uso: node tools/dedupe-standalone.js <archivo.html>');
  process.exit(2);
}

let html = fs.readFileSync(path, 'utf8');
const blocks = [];
for (const match of html.matchAll(/<(style|script)\b[^>]*>([\s\S]*?)<\/\1>/gi)) {
  blocks.push({
    kind: match[1].toLowerCase(),
    start: match.index + match[0].indexOf('>') + 1,
    end: match.index + match[0].lastIndexOf('</'),
    text: match[2],
  });
}

function applyReplacements(text, replacements) {
  replacements.sort((a, b) => b.start - a.start);
  for (const replacement of replacements) {
    text = text.slice(0, replacement.start) + replacement.value + text.slice(replacement.end);
  }
  return text;
}

const scriptEntries = [];
for (let index = 0; index < blocks.length; index++) {
  const block = blocks[index];
  if (block.kind !== 'script') continue;
  const pattern = /(['"])data:image\/[^'"\s]+\1/g;
  for (const match of block.text.matchAll(pattern)) {
    const after = block.text.slice(match.index + match[0].length).match(/^\s*(.)/);
    if (after && after[1] === ':') continue; // no tocar claves de objeto
    scriptEntries.push({
      block: index,
      start: match.index,
      end: match.index + match[0].length,
      uri: match[0].slice(1, -1),
    });
  }
}

const scriptCounts = new Map();
for (const entry of scriptEntries) scriptCounts.set(entry.uri, (scriptCounts.get(entry.uri) || 0) + 1);

const assetMap = {};
const assetIds = new Map();
let nextAssetId = 0;
const scriptReplacements = new Map();
for (const entry of scriptEntries) {
  if ((scriptCounts.get(entry.uri) || 0) < 2) continue;
  if (!assetIds.has(entry.uri)) {
    assetIds.set(entry.uri, nextAssetId);
    assetMap[nextAssetId] = entry.uri;
    nextAssetId += 1;
  }
  const id = assetIds.get(entry.uri);
  const seenKey = entry.uri;
  if (!scriptReplacements.has(seenKey)) scriptReplacements.set(seenKey, []);
  scriptReplacements.get(seenKey).push({ block: entry.block, start: entry.start, end: entry.end, id });
}

const scriptByBlock = new Map();
for (const [, list] of scriptReplacements) {
  for (const entry of list) {
    if (!scriptByBlock.has(entry.block)) scriptByBlock.set(entry.block, []);
    scriptByBlock.get(entry.block).push({
      start: entry.start,
      end: entry.end,
      value: 'window.__EMBEDDED_ASSETS[' + entry.id + ']',
    });
  }
}

const styleEntries = [];
for (let index = 0; index < blocks.length; index++) {
  const block = blocks[index];
  if (block.kind !== 'style') continue;
  const pattern = /url\((['"])(data:image\/[^'"]+)\1\)/g;
  for (const match of block.text.matchAll(pattern)) {
    styleEntries.push({
      block: index,
      start: match.index,
      end: match.index + match[0].length,
      uri: match[2],
    });
  }
}

const styleCounts = new Map();
for (const entry of styleEntries) styleCounts.set(entry.uri, (styleCounts.get(entry.uri) || 0) + 1);

const styleVars = {};
const styleIds = new Map();
let nextStyleId = 0;
const styleReplacements = new Map();
for (const entry of styleEntries) {
  if ((styleCounts.get(entry.uri) || 0) < 2) continue;
  if (!styleIds.has(entry.uri)) {
    styleIds.set(entry.uri, nextStyleId);
    styleVars[nextStyleId] = entry.uri;
    nextStyleId += 1;
  }
  const id = styleIds.get(entry.uri);
  if (!styleReplacements.has(entry.uri)) styleReplacements.set(entry.uri, []);
  styleReplacements.get(entry.uri).push({ block: entry.block, start: entry.start, end: entry.end, id });
}

const styleByBlock = new Map();
for (const [, list] of styleReplacements) {
  for (const entry of list) {
    if (!styleByBlock.has(entry.block)) styleByBlock.set(entry.block, []);
    styleByBlock.get(entry.block).push({
      start: entry.start,
      end: entry.end,
      value: 'var(--embedded-style-' + entry.id + ')',
    });
  }
}

if (!nextAssetId && !nextStyleId) {
  console.log('Sin duplicados que deduplicar.');
  process.exit(0);
}

const originalLength = html.length;
for (let index = blocks.length - 1; index >= 0; index--) {
  const block = blocks[index];
  let text = block.text;
  if (block.kind === 'script' && scriptByBlock.has(index)) {
    text = applyReplacements(text, scriptByBlock.get(index));
  }
  if (block.kind === 'style' && styleByBlock.has(index)) {
    text = applyReplacements(text, styleByBlock.get(index));
  }
  if (block.kind === 'style' && index === blocks.findIndex((b) => b.kind === 'style')) {
    const vars = Object.keys(styleVars).map((id) => '--embedded-style-' + id + ':url("' + styleVars[id] + '")').join(';');
    if (vars) text = ':root{' + vars + '}\n' + text;
  }
  html = html.slice(0, block.start) + text + html.slice(block.end);
}

if (nextAssetId) {
  const prelude = '<script>window.__EMBEDDED_ASSETS=' + JSON.stringify(assetMap) + ';</script>';
  const firstScript = html.search(/<script\b/i);
  if (firstScript < 0) throw new Error('No hay <script> para insertar el preludio.');
  html = html.slice(0, firstScript) + prelude + html.slice(firstScript);
}

// Validacion: los bloques de script modificados deben seguir siendo parseables.
for (const match of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)) {
  const code = match[1];
  if (!code.trim() || code.includes('window.__EMBEDDED_ASSETS=')) continue;
  try {
    new Function(code); // solo parsea, no ejecuta
  } catch (error) {
    throw new Error('Script invalido tras la deduplicacion: ' + error.message);
  }
}

fs.writeFileSync(path, html, 'utf8');
const saved = originalLength - html.length;
console.log('Deduplicacion: ' + nextAssetId + ' blobs JS y ' + nextStyleId + ' blobs CSS.');
console.log('Ahorro en el HTML: ' + (saved / 1024).toFixed(1) + ' KB (' + originalLength + ' -> ' + html.length + ' bytes).');
