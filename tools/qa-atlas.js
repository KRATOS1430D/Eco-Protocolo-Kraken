/* QA del Atlas por capas: manifiesto, laminas, efectos y alineacion de hotspots. */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const atlasDir = path.join(root, 'assets', 'atlas');
const manifest = JSON.parse(fs.readFileSync(path.join(atlasDir, 'atlas-manifest.json'), 'utf8'));
const REF_W = 1344;
const REF_H = 756;
let passed = 0;
function test(name, fn) { fn(); passed += 1; console.log('PASS: ' + name); }

function webpSize(file) {
  const b = fs.readFileSync(file);
  assert.equal(b.toString('ascii', 0, 4), 'RIFF', file + ': no es RIFF');
  assert.equal(b.toString('ascii', 8, 12), 'WEBP', file + ': no es WebP');
  const chunk = b.toString('ascii', 12, 16);
  if (chunk === 'VP8X') return [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1];
  if (chunk === 'VP8L') {
    const bits = b.readUInt32LE(21);
    return [(bits & 0x3fff) + 1, ((bits >> 14) & 0x3fff) + 1];
  }
  if (chunk === 'VP8 ') return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
  throw new Error(file + ': chunk WebP desconocido ' + chunk);
}

function pngHeader(file) {
  const b = fs.readFileSync(file);
  assert.equal(b.toString('ascii', 1, 4), 'PNG', file + ': no es PNG');
  return { width: b.readUInt32BE(16), height: b.readUInt32BE(20), bitDepth: b[24], colorType: b[25] };
}

function expectedFiles() {
  const expected = { l1: [], l2: [], l3: [] };
  for (const image of manifest.levels.l1.images) expected.l1.push(path.basename(image.file));
  expected.l2.push(path.basename(manifest.levels.l2.image.file));
  for (const entry of manifest.levels.l3.entries) expected.l3.push(path.basename(entry.image));
  return expected;
}

test('el manifiesto declara 3 niveles y formato WebP canonico', () => {
  assert.deepEqual(Object.keys(manifest.levels).sort(), ['l1', 'l2', 'l3']);
  assert.equal(manifest.image_format.extension, 'webp');
  assert.ok(manifest.image_format.quality >= 82 && manifest.image_format.quality <= 88);
  assert.equal(manifest.image_format.no_baked_text, true);
  assert.equal(manifest.image_format.no_baked_ui, true);
});

test('las 14 laminas existen, son 1344x756 y no hay duplicados', () => {
  const expected = expectedFiles();
  for (const level of ['l1', 'l2', 'l3']) {
    const actual = fs.readdirSync(path.join(atlasDir, level)).filter((name) => !name.startsWith('.')).sort();
    assert.deepEqual(actual, expected[level].slice().sort(), level + ': archivos inesperados o faltantes');
    for (const name of actual) {
      const [w, h] = webpSize(path.join(atlasDir, level, name));
      assert.equal(w, REF_W, name + ': ancho');
      assert.equal(h, REF_H, name + ': alto');
    }
  }
});

test('las 10 entradas L3 estan listas y apuntan a su lamina y reliquia', () => {
  const entries = manifest.levels.l3.entries;
  assert.equal(entries.length, 10);
  assert.deepEqual(entries.map((entry) => entry.order), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  for (const entry of entries) {
    assert.equal(entry.status, 'ready');
    assert.ok(fs.existsSync(path.join(atlasDir, entry.image)), entry.id + ': lamina');
    assert.ok(fs.existsSync(path.join(root, entry.relic_path)), entry.id + ': reliquia');
  }
});

test('L1 compone la atmosfera con screen y mascara central', () => {
  const overlay = manifest.levels.l1.images.find((image) => image.id === 'atmosphere');
  assert.ok(overlay);
  assert.equal(overlay.role, 'overlay');
  assert.equal(overlay.status, 'ready');
  assert.equal(overlay.blend_mode, 'screen');
  assert.equal(overlay.center_color, '#080d1a');
  const css = fs.readFileSync(path.join(root, 'css', 'atlas.css'), 'utf8');
  assert.match(css, /\.atlas-layer\[data-role="overlay"\][^}]*mix-blend-mode:\s*screen/);
  assert.match(css, /\.atlas-layer\[data-role="overlay"\][^}]*mask-image:\s*radial-gradient/);
});

test('L2 tiene 5 zonas y 10 hotspots alineados de dos en dos', () => {
  const level = manifest.levels.l2;
  assert.equal(level.orbital_zones.length, 5);
  assert.equal(level.hotspots.length, 10);
  assert.deepEqual(level.hotspots.map((spot) => spot.order), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  assert.deepEqual(level.hotspots.map((spot) => spot.node_id), level.sequence);
  for (const spot of level.hotspots) {
    const zone = level.orbital_zones.find((item) => item.order === spot.zone);
    assert.ok(zone, spot.node_id + ': zona inexistente');
    const dx = (spot.x - zone.x) / 100 * REF_W;
    const dy = (spot.y - zone.y) / 100 * REF_H;
    assert.ok(Math.hypot(dx, dy) <= zone.radius_px, spot.node_id + ': fuera de su zona orbital');
    assert.ok(spot.x >= 0 && spot.x <= 100 && spot.y >= 0 && spot.y <= 100);
    assert.ok(fs.existsSync(path.join(root, spot.relic_path)), spot.node_id + ': icono de reliquia');
  }
  for (const zone of level.orbital_zones) {
    assert.equal(level.hotspots.filter((spot) => spot.zone === zone.order).length, 2, 'zona ' + zone.order);
  }
});

test('ship_fx_sheet conserva 384x128 RGBA y rejilla 12x4 de 32x32', () => {
  const file = path.join(root, 'assets', 'effects', 'ship_fx_sheet.png');
  assert.ok(fs.existsSync(file));
  const png = pngHeader(file);
  assert.equal(png.width, 384);
  assert.equal(png.height, 128);
  assert.equal(png.bitDepth, 8);
  assert.equal(png.colorType, 6, 'debe ser RGBA');
  assert.equal(png.width % 12, 0);
  assert.equal(png.height % 4, 0);
  assert.equal(png.width / 12, 32);
  assert.equal(png.height / 4, 32);
});

test('la UI del Atlas conserva el layout y el panel sin solape', () => {
  const html = fs.readFileSync(path.join(root, 'atlas.html'), 'utf8');
  const css = fs.readFileSync(path.join(root, 'css', 'atlas.css'), 'utf8');
  for (const level of ['l1', 'l2', 'l3']) {
    assert.match(html, new RegExp('id="atlas-' + level + '"[^>]*class="[^"]*atlas-' + level));
  }
  assert.match(css, /\.atlas-l3-art img\s*\{[^}]*object-fit:\s*contain/);
  assert.match(css, /\.atlas-level-chip,\s*#atlas-level\s*\{/);
  assert.doesNotMatch(css, /\.atlas-level-chip,\s*\.atlas-level\s*\{/);
});

console.log('\nRESULTADO ATLAS: ' + passed + '/' + passed);
