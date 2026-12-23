/* QA del Atlas por capas: manifiesto, laminas, dossier de sprites y alineacion L2. */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const atlasDir = path.join(root, 'assets', 'atlas');
const manifest = JSON.parse(fs.readFileSync(path.join(atlasDir, 'atlas-manifest.json'), 'utf8'));
const REF_W = 1344;
const REF_H = 756;
const ENEMY_ROWS = { common: 4, resistant: 4, special: 5, 'enemy-parasito': 4 };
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
  if (manifest.levels.l1.hero) expected.l1.push(path.basename(manifest.levels.l1.hero));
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

test('las 14 laminas existen, son 1344x756 y no hay duplicados ni huerfanos', () => {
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

test('L3 tiene 10 entradas listas con jefe, guardian, enemigos y proyectiles reales', () => {
  const entries = manifest.levels.l3.entries;
  assert.equal(entries.length, 10);
  assert.deepEqual(entries.map((entry) => entry.order), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  for (const entry of entries) {
    assert.equal(entry.status, 'ready');
    assert.equal(entry.boss_id, entry.order, entry.id + ': boss_id');
    assert.ok(fs.existsSync(path.join(atlasDir, entry.image)), entry.id + ': lamina');
    assert.ok(fs.existsSync(path.join(root, entry.relic_path)), entry.id + ': reliquia');
    const slug = entry.id.replace(/^\d+-/, '');
    assert.ok(fs.existsSync(path.join(root, 'assets', 'sprites', 'atlases', 'boss-' + slug + '.webp')), entry.id + ': jefe');
    assert.ok(fs.existsSync(path.join(root, 'assets', 'sprites', 'atlases', 'boss-' + slug + '-max.webp')), entry.id + ': jefe max');
    if (entry.guardian_id) {
      assert.ok(fs.existsSync(path.join(root, 'assets', 'sprites', 'atlases', entry.guardian_id + '.webp')), entry.id + ': guardian');
    }
    for (const enemy of entry.debut_enemies) {
      assert.ok(ENEMY_ROWS[enemy.atlas], entry.id + ': atlas de enemigo ' + enemy.atlas);
      assert.ok(enemy.row >= 0 && enemy.row < ENEMY_ROWS[enemy.atlas], entry.id + ': fila de ' + enemy.id);
      assert.ok(fs.existsSync(path.join(root, 'assets', 'sprites', 'atlases', enemy.atlas + '.webp')), entry.id + ': atlas ' + enemy.atlas);
    }
    for (const shot of entry.projectiles) {
      assert.ok(shot.col >= 0 && shot.col < 8 && shot.row >= 0 && shot.row < 2, entry.id + ': celda de ' + shot.id);
    }
  }
  assert.equal(entries.find((entry) => entry.id === '01-vigia').guardian_id, null);
  assert.equal(entries.find((entry) => entry.id === '03-taladro').guardian_id, null);
  assert.ok(fs.existsSync(path.join(root, 'assets', 'sprites', 'projectiles', 'proyectiles_canon_atlas.webp')));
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

test('L2 tiene 10 hotspots individuales, sin zonas antiguas y sin solapes', () => {
  const level = manifest.levels.l2;
  assert.equal(level.orbital_zones, undefined, 'no debe conservar orbital_zones');
  assert.equal(level.hotspots.length, 10);
  assert.deepEqual(level.hotspots.map((spot) => spot.order), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  assert.deepEqual(level.hotspots.map((spot) => spot.node_id), level.sequence);
  for (const spot of level.hotspots) {
    assert.ok(spot.x >= 5 && spot.x <= 95 && spot.y >= 5 && spot.y <= 95, spot.node_id + ': fuera del area segura');
    assert.ok(fs.existsSync(path.join(root, spot.relic_path)), spot.node_id + ': icono de reliquia');
  }
  for (let i = 0; i < level.hotspots.length; i += 1) {
    for (let j = i + 1; j < level.hotspots.length; j += 1) {
      const a = level.hotspots[i];
      const b = level.hotspots[j];
      const dx = (a.x - b.x) / 100 * REF_W;
      const dy = (a.y - b.y) / 100 * REF_H;
      assert.ok(Math.hypot(dx, dy) > 80, a.node_id + ' y ' + b.node_id + ': pines demasiado juntos');
    }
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

test('la UI del Atlas arranca en L2, tiene salida al juego y pines con enciclopedia en L3', () => {
  const html = fs.readFileSync(path.join(root, 'atlas.html'), 'utf8');
  const css = fs.readFileSync(path.join(root, 'css', 'atlas.css'), 'utf8');
  const js = fs.readFileSync(path.join(root, 'js', 'atlas.js'), 'utf8');
  assert.match(html, /id="atlas-l1"[^>]*class="[^"]*atlas-l1/);
  assert.match(html, /id="atlas-l2"[^>]*class="[^"]*atlas-l2/);
  assert.match(html, /id="atlas-l3"[^>]*class="[^"]*atlas-l3/);
  assert.match(html, /id="atlas-back-game"[^>]*href="index\.html"/);
  assert.match(js, /EXPLORAR PLANETA/);
  assert.match(css, /\.atlas-hotspot \.hotspot-label\s*\{[^}]*white-space:\s*normal/);
  assert.match(css, /\.atlas-l2-frame\s*\{[^}]*aspect-ratio:\s*16\s*\/\s*9/);
  assert.match(css, /\.atlas-l2-map img\s*\{[^}]*object-fit:\s*contain/);
  assert.match(css, /\.atlas-l3-art img\s*\{[^}]*object-fit:\s*contain/);
  assert.match(css, /\.atlas-pin\s*\{/);
  assert.match(css, /\.atlas-card-body\s*\{[^}]*min-width:\s*0/);
  assert.match(css, /\.atlas-card-title\s*\{[^}]*overflow-wrap:\s*anywhere/);
  assert.match(css, /section\.atlas-level\s*\{/);
  assert.match(js, /level:\s*'l1'/);
  assert.match(js, /data-pin/);
  assert.match(js, /atlas-card-title/);
  assert.match(js, /pinPositions/);
});

test('Atlas dentro de index.html abre/cierra en iframe lazy sin cambiar la URL', () => {
  const index = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const ui = fs.readFileSync(path.join(root, 'js', 'interface.js'), 'utf8');
  const js = fs.readFileSync(path.join(root, 'js', 'atlas.js'), 'utf8');
  assert.match(index, /id="atlas-overlay"[^>]*hidden/);
  assert.match(index, /id="landing-atlas"[^>]*type="button"/);
  assert.match(ui, /atlasFrame\.src = 'atlas\.html\?embed=1'/);
  assert.match(ui, /function openAtlasOverlay\(\)[\s\S]*?document\.createElement\('iframe'\)/);
  assert.match(ui, /function closeAtlasOverlay\(\)[\s\S]*?atlasFrame\.remove\(\)/);
  assert.match(ui, /landing-atlas'[\s\S]{0,180}openAtlasOverlay\(\)/);
  assert.match(ui, /data-open-atlas/);
  assert.match(ui, /event\.source !== atlasFrame\.contentWindow/);
  assert.match(js, /window\.parent\.postMessage\(\{ type: 'eco-atlas-close' \}/);
  assert.doesNotMatch(ui, /location\.(?:href|assign|replace)\([^)]*atlas\.html/i);
});

console.log('\nRESULTADO ATLAS: ' + passed + '/' + passed);
