/* ============================================================
   Eco - Protocolo Kraken
   QA ligero de FX procedurales de nave (js/ship-fx.js) y cache offscreen
   de las 16 familias de proyectiles (js/interface.js):
   - Conserva assets/effects/ship_fx_sheet.png y su registro en js/assets.js.
   - js/ship-fx.js es 100 % procedural con pool fijo, paletas mint/bronze/coral,
     estela 360 sin bug `Number(dodgeY) || -1`, y firma publica NK.shipFx intacta.
   - js/interface.js pre-renderiza las 16 familias en cache offscreen (base y ABISMO).
   ============================================================ */
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');
const results = [];

function check(name, ok, detail) {
  results.push({ name, ok: !!ok });
  console.log((ok ? 'OK   ' : 'FAIL ') + name + (detail ? ': ' + detail : ''));
}

const file = path.join(ROOT, 'assets/effects/ship_fx_sheet.png');
const exists = fs.existsSync(file);
check('hoja en disco conservada', exists, 'assets/effects/ship_fx_sheet.png');

const assets = fs.readFileSync(path.join(ROOT, 'js/assets.js'), 'utf8');
check(
  'manifiesto de assets conservado',
  /ship-fx-sheet\.png[\s\S]{0,200}assets\/effects\/ship_fx_sheet\.png/.test(assets),
);

const shipFxPath = path.join(ROOT, 'js/ship-fx.js');
check('modulo js/ship-fx.js', fs.existsSync(shipFxPath));
const shipFx = fs.existsSync(shipFxPath) ? fs.readFileSync(shipFxPath, 'utf8') : '';
check('expone NK.shipFx completo',
  /NK\.shipFx\s*=\s*\{/.test(shipFx)
  && /drawBehind/.test(shipFx)
  && /drawFront/.test(shipFx)
  && /paletteFor/.test(shipFx)
  && /ensureImage/.test(shipFx)
  && /ready:/.test(shipFx));
check('paletas mint/bronze/coral', /'mint'/.test(shipFx) && /'bronze'/.test(shipFx) && /'coral'/.test(shipFx));
check('pool fijo y estela fija (0 alocaciones)',
  /const POOL_SIZE = 32/.test(shipFx) && /const TRAIL_SIZE = 8/.test(shipFx));
check('sin dependencia runtime de drawImage en ship-fx', !/\.drawImage\(/.test(shipFx));
check('bug Number(dodgeY) || -1 corregido', !/Number\(dodgeY\)\s*\|\|\s*-1/.test(shipFx));

// Prueba funcional ligera de NK.shipFx (drawBehind + drawFront sin excepciones)
let drawCalls = 0;
const fakeCtx = new Proxy({}, {
  get: (_, prop) => {
    if (prop === 'fill' || prop === 'stroke') return () => { drawCalls++; };
    return () => {};
  },
  set: () => true,
});
const sandbox = { window: null, NK: { save: { data: { settings: { paint: 'standard' } } } }, Math, Number, Array };
sandbox.window = sandbox;
vm.createContext(sandbox);
vm.runInContext(shipFx, sandbox, { filename: 'js/ship-fx.js' });
const st = {
  time: 1.0,
  focus: true,
  dodgeCooldown: 0,
  diff: { key: 'contencion' },
  ship: { key: 'vega' },
  player: { x: 200, y: 300, vx: 120, vy: -80, r: 14, lives: 1, invuln: 2.2, dodgeTime: 0.1, dodgeX: 1, dodgeY: 0, alive: true },
};
sandbox.NK.shipFx.drawBehind(fakeCtx, st);
st.time = 1.05;
sandbox.NK.shipFx.drawBehind(fakeCtx, st);
sandbox.NK.shipFx.drawFront(fakeCtx, st);
check('NK.shipFx ready() y dibujo procedural activo', sandbox.NK.shipFx.ready() === true && drawCalls >= 6, 'calls=' + drawCalls);

// Verificacion de cache offscreen de las 16 familias de proyectiles en js/interface.js
const iface = fs.readFileSync(path.join(ROOT, 'js/interface.js'), 'utf8');
const families = [
  'aguja_presagio', 'hex_colmena', 'escoria_forja', 'esquirla_cancerbero',
  'capsula_geminis_coral', 'capsula_geminis_cyan', 'anillo_reverso', 'dardo_vigia',
  'orbe_oraculo', 'pulso_crisol', 'malla_antifona', 'barrera_bastion',
  'perseguidor_leviatan', 'capsula_fragmento', 'espora_alveolo', 'drenaje_carronero',
];
const allFamiliesInCache = families.every((f) => iface.includes("case '" + f + "':"));
check('16 familias canon pre-renderizadas en cache offscreen',
  allFamiliesInCache && /PROJECTILE_CACHE_SIZE = 64/.test(iface) && /ensureProjectileCache/.test(iface));
check('paletas base y ABISMO + nucleo #e8e2d2 en proyectiles',
  /projectileCache = \{ base: null, abismo: null \}/.test(iface)
  && /const core = '#e8e2d2'/.test(iface)
  && /const isAbyss = !!\(st\.diff && st\.diff\.key === 'maximo'\)/.test(iface));

const checkAll = fs.readFileSync(path.join(ROOT, 'tools/check-all.js'), 'utf8');
check('registrado en check-all', /tools\/qa-ship-fx\.js/.test(checkAll));

const passed = results.filter((r) => r.ok).length;
console.log('\nRESULTADO ' + passed + '/' + results.length);
process.exit(passed === results.length ? 0 : 1);
