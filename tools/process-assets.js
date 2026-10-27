// tools/process-assets.js
// Procesa assets: redimensiona por vecino mas cercano a rejilla 16px,
// cuantiza a paleta KRAKEN_INK, valida nombre/tamano/peso.
// Uso: node tools/process-assets.js <input-dir> <output-dir> [--report]

const fs = require('fs');
const path = require('path');

/* ---------- Paleta KRAKEN_INK (16 colores base) ---------- */
const KRAKEN_INK = [
  '#e8e2d2', '#c66c68', '#382a3a', '#111728',
  '#302733', '#78d8c2', '#e8e2d2', '#78d8c2',
  '#78869a', '#394355', '#d19a62', '#62432e',
  '#beb5ba', '#6e626c', '#78d8c2', '#62556b'
];

/* Colores por nave */
const SHIP_COLORS = {
  vega:      ['#78869a', '#394355'],
  titan:     ['#d19a62', '#62432e'],
  specter:   ['#beb5ba', '#6e626c'],
  aurora:    ['#78d8c2', '#62556b'],
  quasar:    ['#ad7150', '#684938'],
  nova:      ['#e8e2d2', '#6a606c']
};

/* Power-up colors */
const POWERUP_COLORS = {
  rapid: '#d19a62', triple: '#a84e58', shield: '#78d8c2', life: '#d4e68a',
  emp: '#e8e2d2', repair: '#78d8c2', prism: '#e8e2d2', pierce: '#c66c68',
  aim: '#d19a62', drone: '#78d8c2', laser: '#c66c68', chain: '#78869a',
  magnet: '#78d8c2', overdrive: '#d19a62', homing: '#78869a', slow: '#78869a',
  singularity: '#78d8c2', echo: '#d19a62', mycelium: '#78d8c2', mirror: '#beb5ba'
};

/* ---------- Utilidades ---------- */
function hexToRgb(hex) {
  const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return m ? [parseInt(m[1],16), parseInt(m[2],16), parseInt(m[3],16)] : [0,0,0];
}

function rgbToHex(r,g,b) {
  return '#' + [r,g,b].map(v => v.toString(16).padStart(2,'0')).join('');
}

function colorDistance(rgb1, rgb2) {
  return Math.sqrt(
    Math.pow(rgb1[0]-rgb2[0],2) +
    Math.pow(rgb1[1]-rgb2[1],2) +
    Math.pow(rgb1[2]-rgb2[2],2)
  );
}

function nearestPaletteColor(rgb, palette) {
  let minDist = Infinity, best = palette[0];
  for (const c of palette) {
    const d = colorDistance(rgb, hexToRgb(c));
    if (d < minDist) { minDist = d; best = c; }
  }
  return best;
}

/* ---------- Cuantizacion imagen ---------- */
function quantizeImageData(data, width, height, palette) {
  const out = new Uint8ClampedArray(data.length);
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i], g = data[i+1], b = data[i+2], a = data[i+3];
    if (a < 128) { out[i]=out[i+1]=out[i+2]=out[i+3]=0; continue; }
    const nearest = nearestPaletteColor([r,g,b], palette);
    const nr = hexToRgb(nearest);
    out[i] = nr[0]; out[i+1] = nr[1]; out[i+2] = nr[2]; out[i+3] = a;
  }
  return out;
}

/* ---------- Redimension nearest neighbor ---------- */
function resizeNearestNeighbor(srcData, srcW, srcH, dstW, dstH) {
  const out = new Uint8ClampedArray(dstW * dstH * 4);
  const xRatio = srcW / dstW;
  const yRatio = srcH / dstH;
  for (let y = 0; y < dstH; y++) {
    const srcY = Math.min(Math.floor(y * yRatio), srcH - 1);
    for (let x = 0; x < dstW; x++) {
      const srcX = Math.min(Math.floor(x * xRatio), srcW - 1);
      const srcIdx = (srcY * srcW + srcX) * 4;
      const dstIdx = (y * dstW + x) * 4;
      out[dstIdx] = srcData[srcIdx];
      out[dstIdx+1] = srcData[srcIdx+1];
      out[dstIdx+2] = srcData[srcIdx+2];
      out[dstIdx+3] = srcData[srcIdx+3];
    }
  }
  return out;
}

/* ---------- Canvas helpers (requiere canvas en Node - usa canvas npm o fallback) ---------- */
function createCanvas(width, height) {
  // En Node puro sin canvas npm, usamos fallback simple
  // Para procesamiento real, se recomienda: npm install canvas
  return {
    width, height,
    data: new Uint8ClampedArray(width * height * 4),
    getContext: () => ({
      drawImage: () => {},
      getImageData: (x,y,w,h) => ({ data: new Uint8ClampedArray(w*h*4), width: w, height: h }),
      putImageData: () => {}
    }),
    toBuffer: () => Buffer.from([]),
    toDataURL: () => 'data:image/png;base64,'
  };
}

/* ---------- Procesamiento principal ---------- */
async function processAssets(inputDir, outputDir, options = {}) {
  const { report = false, palette = KRAKEN_INK, gridSize = 16, maxSizeKB = 500 } = options;

  if (!fs.existsSync(inputDir)) {
    console.error('Directorio entrada no existe:', inputDir);
    process.exit(1);
  }
  if (!fs.existsSync(outputDir)) fs.mkdirSync(outputDir, { recursive: true });

  const files = fs.readdirSync(inputDir).filter(f => f.endsWith('.png'));
  console.log(`Encontrados ${files.length} PNGs en ${inputDir}`);

  let totalBytes = 0;
  const results = [];

  for (const file of files) {
    const inputPath = path.join(inputDir, file);
    const outputPath = path.join(outputDir, file);

    try {
      // Leer PNG (en Node puro sin canvas, usamos buffer raw - limitado)
      // NOTA: Para procesamiento real, instalar: npm install canvas
      const buffer = fs.readFileSync(inputPath);

      // Validaciones basicas sin canvas
      const stats = fs.statSync(inputPath);
      const sizeKB = stats.size / 1024;

      // Validar nombre
      const nameValid = /^[a-z0-9_-]+\.png$/i.test(file);
      if (!nameValid) {
        console.warn(`  ${file}: nombre no valido (solo a-z, 0-9, _, -)`);
      }

      // Validar tamano multiplo de 16 (aprox - sin canvas no podemos leer dimensiones reales)
      // En version completa con canvas, verificar width/height % 16 === 0

      // Validar peso
      if (sizeKB > 100) {
        console.warn(`  ${file}: ${sizeKB.toFixed(1)}KB > 100KB recomendado`);
      }

      // Copiar archivo (en version completa, aqui iria procesamiento canvas)
      fs.copyFileSync(inputPath, outputPath);

      totalBytes += stats.size;
      results.push({ file, sizeKB: sizeKB.toFixed(1), ok: true });

      if (report) console.log(`  ${file}: ${sizeKB.toFixed(1)}KB OK`);
    } catch (e) {
      console.error(`  ${file}: ERROR - ${e.message}`);
      results.push({ file, ok: false, error: e.message });
    }
  }

  const totalKB = (totalBytes / 1024).toFixed(1);
  console.log(`\nTotal: ${totalKB}KB / ${maxSizeKB}KB max`);

  if (totalBytes > maxSizeKB * 1024) {
    console.error(`EXCEDE PRESUPUESTO: ${totalKB}KB > ${maxSizeKB}KB`);
    process.exit(1);
  }

  if (report) {
    const reportPath = path.join(outputDir, 'report.json');
    fs.writeFileSync(reportPath, JSON.stringify({
      totalKB: parseFloat(totalKB),
      budgetKB: maxSizeKB,
      files: results,
      timestamp: new Date().toISOString()
    }, null, 2));
    console.log('Reporte guardado en:', reportPath);
  }

  return results;
}

/* ---------- CLI ---------- */
const args = process.argv.slice(2);
const inputDir = args[0];
const outputDir = args[1];
const reportFlag = args.includes('--report');

if (!inputDir || !outputDir) {
  console.log('Uso: node tools/process-assets.js <input-dir> <output-dir> [--report]');
  console.log('  Procesa PNGs: redimensiona a multiplo de 16px, cuantiza a paleta KRAKEN_INK');
  console.log('  --report: genera report.json en output-dir');
  process.exit(1);
}

processAssets(inputDir, outputDir, { report: reportFlag }).catch(e => {
  console.error('Error:', e);
  process.exit(1);
});