/* ============================================================
   Eco - Protocolo Kraken
   Arnes de verificacion: biblioteca global de sprites (FASE 10.2)
   Inspecciona los WebP reales y prueba el helper cargando interface.js.
   ============================================================ */
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { spawnSync } = require('node:child_process');

const ROOT = path.resolve(__dirname, '..');
const ATLAS_DIR = path.join(ROOT, 'assets', 'sprites', 'atlases');
// Fixtures versionados: la CI no tiene scratch/. Si faltan, se conserva el
// comportamiento local que los lee de scratch/.
const FIXTURE_DIR = path.join(ROOT, 'tools', 'fixtures', 'sprite-atlas');
const NORMALIZED_DIR = path.join(ROOT, 'scratch', 'sprite-atlas-normalized');
const MANIFEST = fs.existsSync(path.join(FIXTURE_DIR, 'manifest-56-cells.json'))
  ? path.join(FIXTURE_DIR, 'manifest-56-cells.json')
  : path.join(NORMALIZED_DIR, 'manifest-56-cells.json');
const DOC_MANIFEST = path.join(ROOT, 'docs', 'SPRITE_ATLAS_CELL_MANIFEST.md');
const VIEWER_DATA = fs.existsSync(path.join(FIXTURE_DIR, 'sprite-atlas-viewer-data.js'))
  ? path.join(FIXTURE_DIR, 'sprite-atlas-viewer-data.js')
  : path.join(ROOT, 'scratch', 'sprite-atlas-viewer-data.js');
const VIEWER_HTML = path.join(ROOT, 'scratch', 'sprite-atlas-viewer.html');

const SPECS = [
  { key: 'hazards-destructible', cols: 4, rows: 4, w: 256, h: 256 },
  { key: 'terrain-hazards', cols: 4, rows: 2, w: 256, h: 128 },
  { key: 'bullets-fx', cols: 4, rows: 4, w: 256, h: 256 },
  { key: 'boss-organs-fx', cols: 4, rows: 2, w: 256, h: 128 },
  { key: 'fx-telegraphs', cols: 4, rows: 2, w: 256, h: 128 },
];

let passed = 0;
function test(name, fn) {
  fn();
  passed += 1;
  console.log(`PASS: ${name}`);
}

/* Cabecera VP8L real: RIFF/WEBP/VP8L, 0x2F, 14+14 bits de tamano, bit de alpha. */
function inspectWebP(file) {
  const b = fs.readFileSync(file);
  assert.equal(b.toString('ascii', 0, 4), 'RIFF', 'falta cabecera RIFF');
  assert.equal(b.toString('ascii', 8, 12), 'WEBP', 'falta marca WEBP');
  assert.equal(b.toString('ascii', 12, 16), 'VP8L', 'se esperaba WebP lossless VP8L');
  assert.equal(b[20], 0x2f, 'firma VP8L invalida');
  const bits = b.readUInt32LE(21);
  return {
    width: (bits & 0x3fff) + 1,
    height: ((bits >>> 14) & 0x3fff) + 1,
    alphaUsed: ((bits >>> 28) & 1) === 1,
    version: (bits >>> 29) & 7,
    bytes: b.length,
  };
}

function sha256(file) {
  const crypto = require('node:crypto');
  return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex').toUpperCase();
}

/* ---------- stub de DOM para ejecutar el interface.js real en Node ---------- */
function createEngine() {
  const noop = () => {};
  const recordedImages = [];
  const contexts = [];

  function fakeCtx() {
    const ctx = {
      calls: [], states: [], flags: [], transforms: [], saveCount: 0, restoreCount: 0,
      save() { this.flags.push({}); this.saveCount += 1; },
      restore() { this.flags.pop(); this.restoreCount += 1; },
      translate(x, y) { this.transforms.push(['translate', x, y]); },
      rotate(a) { this.transforms.push(['rotate', a]); },
      drawImage() {
        this.calls.push(Array.from(arguments));
        const top = this.flags[this.flags.length - 1] || {};
        this.states.push({ smooth: top.smooth, alpha: top.alpha });
      },
      beginPath: noop, closePath: noop, fill: noop, stroke: noop, fillRect: noop,
      clearRect: noop, fillText: noop, strokeText: noop, moveTo: noop, lineTo: noop,
      arc: noop, ellipse: noop, rect: noop, clip: noop, scale: noop, setTransform: noop,
      measureText: () => ({ width: 0 }), createLinearGradient: () => ({ addColorStop: noop }),
      createRadialGradient: () => ({ addColorStop: noop }),
    };
    Object.defineProperty(ctx, 'imageSmoothingEnabled', {
      get() { return this.flags.length ? this.flags[this.flags.length - 1].smooth : undefined; },
      set(v) { if (this.flags.length) this.flags[this.flags.length - 1].smooth = v; },
      configurable: true,
    });
    Object.defineProperty(ctx, 'globalAlpha', {
      get() {
        const top = this.flags[this.flags.length - 1];
        return top && top.alpha !== undefined ? top.alpha : 1;
      },
      set(v) { if (this.flags.length) this.flags[this.flags.length - 1].alpha = v; },
      configurable: true,
    });
    contexts.push(ctx);
    return new Proxy(ctx, {
      get(target, key) {
        if (key in target) return target[key];
        if (typeof key === 'symbol') return undefined;
        return noop;
      },
      set(target, key, value) { target[key] = value; return true; },
    });
  }

  const makeStyle = () => new Proxy({}, {
    get(target, key) {
      if (key in target) return target[key];
      if (typeof key === 'symbol') return undefined;
      return noop;
    },
    set(target, key, value) { target[key] = value; return true; },
  });

  function makeEl(tag) {
    const base = {
      tagName: tag || 'div', style: makeStyle(), dataset: {}, hidden: false,
      textContent: '', innerHTML: '', value: '', width: 1280, height: 720,
      classList: { add: noop, remove: noop, toggle: noop, contains: () => false },
      children: [], firstChild: null, parentNode: null,
      addEventListener: noop, removeEventListener: noop, appendChild: noop,
      removeChild: noop, insertAdjacentHTML: noop, setAttribute: noop,
      getAttribute: () => null, focus: noop, select: noop, click: noop, remove: noop,
      cloneNode: () => makeEl(tag),
      querySelector: () => makeEl('div'), querySelectorAll: () => [],
      getBoundingClientRect: () => ({ left: 0, top: 0, width: 1280, height: 720 }),
      getContext: () => fakeCtx(),
    };
    return new Proxy(base, {
      get(target, key) {
        if (key in target) return target[key];
        if (typeof key === 'symbol') return undefined;
        return noop;
      },
      set(target, key, value) { target[key] = value; return true; },
    });
  }

  class FakeImage {
    constructor() {
      this.decoding = 'auto';
      this.complete = false;
      this.naturalWidth = 0;
      this.naturalHeight = 0;
      this.__listeners = {};
      this.decode = () => Promise.resolve();
      const self = this;
      Object.defineProperty(this, 'src', {
        get() { return self.__src; },
        set(value) {
          self.__src = value;
          recordedImages.push(value);
          self.complete = true;
          const rel = String(value).replace(/^data:.*$/, '').replace(/\\/g, '/');
          const spec = SPECS.find((s) => rel.endsWith(`${s.key}.webp`));
          if (spec) { self.naturalWidth = spec.w; self.naturalHeight = spec.h; }
          else { self.naturalWidth = 256; self.naturalHeight = 256; }
        },
        configurable: true,
      });
    }
    addEventListener(type, cb) { (this.__listeners[type] = this.__listeners[type] || []).push(cb); }
    removeEventListener() {}
  }

  const ctx = {
    console, Math, Number, Array, Object, Set, Map, String, Boolean, JSON, Promise,
    Infinity, NaN, isFinite, parseInt, parseFloat, Date, RegExp, Error, TypeError,
    URLSearchParams, Image: FakeImage,
    location: { search: '' },
    navigator: { userAgent: 'node', clipboard: { writeText: () => Promise.resolve() } },
    document: {
      createElement: (tag) => makeEl(tag),
      getElementById: () => makeEl('div'),
      querySelector: () => makeEl('div'),
      querySelectorAll: () => [],
      addEventListener: noop, removeEventListener: noop,
      execCommand: noop, body: makeEl('body'),
      documentElement: makeEl('html'),
    },
    window: null,
    localStorage: { getItem: () => null, setItem: noop, removeItem: noop },
    performance: { now: () => 0 },
    requestAnimationFrame: noop,
    setTimeout: noop,
    clearTimeout: noop,
    addEventListener: noop,
    removeEventListener: noop,
    NK: {},
  };
  ctx.window = ctx;
  ctx.globalThis = ctx;
  vm.createContext(ctx);
  for (const file of ['js/rng.js', 'js/config.js', 'js/core.js', 'js/entities.js',
    'js/bosses.js', 'js/director.js']) {
    vm.runInContext(fs.readFileSync(path.join(ROOT, file), 'utf8'), ctx, { filename: file });
  }
  ctx.NK.audio = new Proxy({ silenceInfo: () => null }, {
    get: (t, k) => (k in t ? t[k] : noop),
  });
  ctx.NK.input = { movement: () => ({ x: 0, y: 0 }), isFocus: () => false, isFiring: () => false };
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'js', 'interface.js'), 'utf8'), ctx,
    { filename: 'js/interface.js' });
  // La decodificacion real es asincrona; el stub la marca lista para que el
  // helper pueda dibujar en la misma prueba sin esperar microtareas.
  for (const key of ctx.NK.ui.universalAtlases.keys) {
    const img = ctx.NK.ui.spriteAtlasImage(key);
    if (img) img.__krakenDecoded = true;
  }
  return { ctx, recordedImages, contexts, makeEl };
}

/* ---------- verificaciones ---------- */
test('1. existencia de los cinco WebP integrados', () => {
  for (const s of SPECS) {
    const p = path.join(ATLAS_DIR, `${s.key}.webp`);
    assert.ok(fs.existsSync(p), `falta ${p}`);
    assert.ok(fs.statSync(p).size > 1000, `${p} demasiado pequeno`);
  }
});

test('2. dimensiones exactas inspeccionando la cabecera WebP real', () => {
  for (const s of SPECS) {
    const info = inspectWebP(path.join(ATLAS_DIR, `${s.key}.webp`));
    assert.equal(info.width, s.w, `${s.key} ancho`);
    assert.equal(info.height, s.h, `${s.key} alto`);
    assert.equal(info.version, 0, `${s.key} version VP8L`);
  }
});

test('3. grillas correctas (multiplo exacto de 64)', () => {
  for (const s of SPECS) {
    const info = inspectWebP(path.join(ATLAS_DIR, `${s.key}.webp`));
    assert.equal(info.width / 64, s.cols, `${s.key} columnas`);
    assert.equal(info.height / 64, s.rows, `${s.key} filas`);
  }
});

const manifest = JSON.parse(fs.readFileSync(MANIFEST, 'utf8'));
test('4. existencia de las 56 referencias del manifiesto', () => {
  const cells = manifest.atlases.flatMap((a) => a.cells);
  assert.equal(cells.length, 56);
  assert.equal(new Set(cells.map((c) => c.name)).size, 56, 'nombres duplicados');
  for (const c of cells) {
    assert.ok(c.name && /^[a-z0-9_]+$/.test(c.name), `nombre invalido: ${c.name}`);
    assert.ok(c.row >= 1 && c.col >= 1, `coordenada invalida: ${c.name}`);
  }
  const doc = fs.readFileSync(DOC_MANIFEST, 'utf8');
  for (const c of cells) assert.ok(doc.includes(`\`${c.name}\``), `${c.name} falta en el manifiesto documental`);
});

test('5. correspondencia nombre-coordenada en manifiesto, documentacion y visualizador', () => {
  const doc = fs.readFileSync(DOC_MANIFEST, 'utf8');
  const viewerSource = fs.readFileSync(VIEWER_DATA, 'utf8');
  const viewer = vm.runInNewContext(
    viewerSource + '\nwindow.VIEWER_CELLS;',
    { window: {} });
  assert.equal(viewer.length, 56);
  let docIndex = 0;
  for (const a of manifest.atlases) {
    for (const c of a.cells) {
      const v = viewer.find((x) => x.name === c.name);
      assert.ok(v, `${c.name} falta en datos del visualizador`);
      assert.equal(v.atlas, a.name, `${c.name} atlas`);
      assert.equal(v.row, c.row - 1, `${c.name} fila (base 0)`);
      assert.equal(v.col, c.col - 1, `${c.name} columna (base 0)`);
      const expectedBox = `[${c.finalBox.join(', ')}]`;
      const pos = doc.indexOf(`\`${c.name}\``, docIndex);
      assert.ok(pos >= docIndex, `${c.name} fuera de orden en la documentacion`);
      assert.ok(doc.slice(pos, pos + 320).includes(expectedBox), `${c.name} coordenadas documentales incorrectas`);
      docIndex = pos + 1;
    }
  }
});

test('6. integridad de transparencia (cabecera + pixeles reales via Pillow)', () => {
  for (const s of SPECS) {
    const info = inspectWebP(path.join(ATLAS_DIR, `${s.key}.webp`));
    assert.equal(info.alphaUsed, true, `${s.key} sin canal alpha`);
  }
  const script = [
    'import json,os,sys',
    'from PIL import Image',
    'out=[]',
    'for n in sys.argv[1:]:',
    ' im=Image.open(n).convert("RGBA")',
    ' a=im.getchannel("A")',
    ' out.append({"name":os.path.basename(n),"transparent":sum(1 for v in a.get_flattened_data() if v==0),',
    '  "bbox":list(a.getbbox()),"size":list(im.size)})',
    'print(json.dumps(out))',
  ].join('\n');
  const files = SPECS.map((s) => path.join(ATLAS_DIR, `${s.key}.webp`));
  const r = spawnSync('python', ['-c', script, ...files], { cwd: ROOT, encoding: 'utf8' });
  assert.equal(r.status, 0, `Pillow no disponible: ${r.stderr}`);
  const rows = JSON.parse(r.stdout.trim());
  assert.equal(rows.length, 5);
  for (const row of rows) {
    const spec = SPECS.find((s) => `${s.key}.webp` === row.name);
    assert.ok(spec, `${row.name} no esperado`);
    assert.ok(row.transparent > 0, `${row.name} sin pixeles transparentes`);
    assert.deepEqual(row.size, [spec.w, spec.h], `${row.name} dimensiones reales`);
    assert.equal(row.bbox.length, 4, `${row.name} bbox alpha invalido`);
  }
});

test('7. registro de los cinco atlas en el cargador real', () => {
  const { ctx } = createEngine();
  const api = ctx.NK.ui;
  assert.ok(api && typeof api.drawUniversalAtlasCell === 'function', 'helper no expuesto');
  assert.deepEqual(Array.from(api.universalAtlases.keys), SPECS.map((s) => s.key));
  for (const s of SPECS) {
    assert.deepEqual(Array.from(api.universalAtlases.grids[s.key]), [s.cols, s.rows]);
    const img = api.spriteAtlasImage(s.key);
    assert.ok(img, `${s.key} no esta en la cache SPRITE_ATLASES`);
    assert.equal(img.naturalWidth, s.w);
    assert.equal(img.naturalHeight, s.h);
  }
  const src = fs.readFileSync(path.join(ROOT, 'js', 'interface.js'), 'utf8');
  assert.ok(src.includes('const UNIVERSAL_ATLAS_GRIDS'), 'falta metadata de grillas');
  assert.ok(src.includes('LAZY_SPRITE_ATLASES.delete(key)'), 'los atlas universales quedaron lazy');
});

test('8. extraccion de celdas con el helper (56/56)', () => {
  const { ctx, contexts } = createEngine();
  const api = ctx.NK.ui;
  const c = contexts[0];
  let drawn = 0;
  for (const a of manifest.atlases) {
    for (const cell of a.cells) {
      c.calls.length = 0; c.states.length = 0; c.transforms.length = 0;
      const beforeSave = c.saveCount, beforeRestore = c.restoreCount;
      const ok = api.drawUniversalAtlasCell(c, a.name, cell.col - 1, cell.row - 1, 10, 20, 64, 0.5, 0);
      assert.equal(ok, true, `${cell.name} no se dibujo`);
      assert.equal(c.calls.length, 1, `${cell.name} numero de drawImage`);
      const args = c.calls[0];
      assert.deepEqual(Array.from(args.slice(1, 5)),
        [(cell.col - 1) * 64, (cell.row - 1) * 64, 64, 64], `${cell.name} region de origen`);
      assert.deepEqual(Array.from(args.slice(5)), [10, 20, 64, 64], `${cell.name} destino`);
      assert.equal(c.states[0].smooth, false, `${cell.name} suavizado activo`);
      assert.equal(c.states[0].alpha, 0.5, `${cell.name} alpha no aplicado`);
      assert.equal(c.saveCount - beforeSave, c.restoreCount - beforeRestore,
        `${cell.name} save/restore desbalanceados`);
      drawn += 1;
    }
  }
  assert.equal(drawn, 56);
  // Rotacion alrededor del centro y restauracion del estado
  c.calls.length = 0; c.states.length = 0; c.transforms.length = 0;
  const beforeSave = c.saveCount, beforeRestore = c.restoreCount;
  const rotated = api.drawUniversalAtlasCell(c, 'bullets-fx', 0, 0, 100, 200, 48, 0.8, Math.PI / 2);
  assert.equal(rotated, true);
  assert.ok(c.transforms.some((t) => t[0] === 'translate' && t[1] === 124 && t[2] === 224), 'sin centrado');
  assert.ok(c.transforms.some((t) => t[0] === 'rotate'), 'sin rotacion');
  assert.equal(c.saveCount - beforeSave, c.restoreCount - beforeRestore, 'estado del canvas no restaurado');
  assert.deepEqual(Array.from(c.calls[0].slice(5)), [-24, -24, 48, 48]);
});

test('9. validacion de indice fuera de rango', () => {
  const { ctx, contexts } = createEngine();
  const api = ctx.NK.ui;
  const c = contexts[0];
  const bad = [
    ['hazards-destructible', -1, 0], ['hazards-destructible', 0, -1],
    ['hazards-destructible', 4, 0], ['hazards-destructible', 0, 4],
    ['terrain-hazards', 0, 2], ['terrain-hazards', 4, 1],
    ['bullets-fx', 1.5, 0], ['bullets-fx', 0, 1.5],
    ['no-existe', 0, 0], [null, 0, 0],
  ];
  for (const [key, col, row] of bad) {
    c.calls.length = 0;
    assert.equal(api.drawUniversalAtlasCell(c, key, col, row, 0, 0, 64), false,
      `indice invalido aceptado: ${key}/${col}/${row}`);
    assert.equal(c.calls.length, 0, 'dibujo con indice invalido');
  }
});

test('10. sin duplicacion innecesaria de imagenes', () => {
  const { ctx, recordedImages } = createEngine();
  const api = ctx.NK.ui;
  const c = { save() {}, restore() {}, drawImage() {} };
  Object.defineProperty(c, 'imageSmoothingEnabled', { set() {}, get() { return false; } });
  Object.defineProperty(c, 'globalAlpha', { set() {}, get() { return 1; } });
  for (let i = 0; i < 3; i++) {
    for (const s of SPECS) for (let row = 0; row < s.rows; row++) for (let col = 0; col < s.cols; col++) {
      api.drawUniversalAtlasCell(c, s.key, col, row, 0, 0, 64);
    }
  }
  for (const s of SPECS) {
    const uses = recordedImages.filter((p) => String(p).endsWith(`${s.key}.webp`)).length;
    assert.equal(uses, 1, `${s.key} cargo ${uses} veces; la cache no se reutiliza`);
  }
  assert.equal(recordedImages.filter((p) => /cell|frame/.test(String(p))).length, 0,
    'se crearon imagenes por celda');
  const src = fs.readFileSync(path.join(ROOT, 'js', 'interface.js'), 'utf8');
  assert.ok(src.includes('function drawAtlasCell(c, atlas, columns, rows, col, row, x, y, width, height, alpha)'),
    'drawAtlasCell original debe seguir intacto');
});

test('11. compatibilidad con la compilacion autonoma', () => {
  const files = ['tools/build-standalone.js', 'tools/build-standalone.ps1'];
  for (const f of files) {
    const src = fs.readFileSync(path.join(ROOT, f), 'utf8');
    assert.ok(src.includes('atlases'), `${f} no incrusta la carpeta atlases`);
  }
  const qaPath = path.join(ROOT, 'scratch', 'qa-sprite-atlases-build.html');
  if (fs.existsSync(qaPath)) {
    const html = fs.readFileSync(qaPath, 'utf8');
    for (const s of SPECS) {
      const bytes = fs.readFileSync(path.join(ATLAS_DIR, `${s.key}.webp`));
      assert.ok(html.includes(bytes.toString('base64').slice(0, 48)),
        `${s.key} no incrustado en la compilacion temporal`);
    }
    assert.ok(!/<script\s+src=/.test(html), 'compilacion no autonoma');
  } else {
    console.log('  (compilacion temporal aun no generada; se validara en el paso 8)');
  }
});

console.log(`\nRESULTADO: ${passed}/11`);
if (passed !== 11) process.exitCode = 1;
