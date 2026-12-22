/* ============================================================
   Eco - Protocolo Kraken
   QA ligero de la hoja de FX de nave (js/ship-fx.js):
   - assets/effects/ship_fx_sheet.png existe y es PNG RGBA 384x128.
   - js/assets.js la registra en el manifiesto.
   - js/ship-fx.js usa celdas de 32 px, las 3 paletas, filtrado nearest,
     fallback seguro y no reintroduce el bug `Number(dodgeY) || -1`.
   ============================================================ */
'use strict';

const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const results = [];

function check(name, ok, detail) {
  results.push({ name, ok: !!ok });
  console.log((ok ? 'OK   ' : 'FAIL ') + name + (detail ? ': ' + detail : ''));
}

const file = path.join(ROOT, 'assets/effects/ship_fx_sheet.png');
const exists = fs.existsSync(file);
check('hoja existe', exists, 'assets/effects/ship_fx_sheet.png');

if (exists) {
  const buf = fs.readFileSync(file);
  check('firma PNG', buf.slice(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])));
  const width = buf.readUInt32BE(16);
  const height = buf.readUInt32BE(20);
  const depth = buf[24];
  const colorType = buf[25];
  check('dimensiones 384x128', width === 384 && height === 128, width + 'x' + height);
  check('RGBA 8 bits', depth === 8 && colorType === 6, 'depth ' + depth + ' colorType ' + colorType);
}

const assets = fs.readFileSync(path.join(ROOT, 'js/assets.js'), 'utf8');
check(
  'manifiesto de assets',
  /ship-fx-sheet\.png[\s\S]{0,200}assets\/effects\/ship_fx_sheet\.png/.test(assets),
);

const shipFxPath = path.join(ROOT, 'js/ship-fx.js');
check('modulo js/ship-fx.js', fs.existsSync(shipFxPath));
const shipFx = fs.existsSync(shipFxPath) ? fs.readFileSync(shipFxPath, 'utf8') : '';
check('expone NK.shipFx', /NK\.shipFx\s*=\s*\{/.test(shipFx) && /drawBehind/.test(shipFx) && /drawFront/.test(shipFx));
check('celdas de 32 px', /const CELL = 32/.test(shipFx));
check('paletas mint/bronce/coral', /'mint'/.test(shipFx) && /'bronze'/.test(shipFx) && /'coral'/.test(shipFx));
check('filtrado nearest', /imageSmoothingEnabled\s*=\s*false/.test(shipFx));
check('fallback seguro', /\.catch\(/.test(shipFx) && /if \(!image\) return;/.test(shipFx));
check('bug Number(dodgeY) || -1 corregido', !/Number\(dodgeY\)\s*\|\|\s*-1/.test(shipFx));

const checkAll = fs.readFileSync(path.join(ROOT, 'tools/check-all.js'), 'utf8');
check('registrado en check-all', /tools\/qa-ship-fx\.js/.test(checkAll));

const passed = results.filter((r) => r.ok).length;
console.log('\nRESULTADO ' + passed + '/' + results.length);
process.exit(passed === results.length ? 0 : 1);
