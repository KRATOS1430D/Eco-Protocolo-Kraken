#!/usr/bin/env node
/* ============================================================
   qa-hangar-models.js - Verificacion de los GLB del Hangar 3D.
   - Comprueba +Y Up (la altura Y es la dimension menor).
   - Comprueba morro hacia -Z (el extremo -Z es mas estrecho que +Z).
   - Mide el centro exacto de cada boca de tobera: busca el anillo
     de vertices mas trasero alrededor de cada posicion esperada.
   Uso: node tools/qa-hangar-models.js
   ============================================================ */
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const MODELS = path.join(ROOT, 'assets', 'models');

// Pistas por nave (x esperada de cada boca y tolerancia lateral).
// Salen de los scripts de Blender; el centro exacto se mide en el GLB.
const SHIPS = {
  specter: { mouths: [{ x: 0.0, tol: 0.6 }] },
  aurora: {
    mouths: [
      { x: -2.95, tol: 0.45 },
      { x: -0.40, tol: 0.35 },
      { x: 0.40, tol: 0.35 },
      { x: 2.95, tol: 0.45 },
    ],
  },
  quasar: { mouths: [{ x: -1.65, tol: 0.8 }, { x: 1.65, tol: 0.8 }] },
  nova: {
    mouths: [
      { x: -1.66, tol: 0.45 },
      { x: 0.0, tol: 0.5 },
      { x: 1.66, tol: 0.45 },
    ],
  },
};

let failures = 0;

function fail(message) {
  failures += 1;
  console.log('FAIL ' + message);
}

function readGlb(file) {
  const data = fs.readFileSync(file);
  const magic = data.readUInt32LE(0);
  if (magic !== 0x46546c67) throw new Error('No es un GLB: ' + file);
  const version = data.readUInt32LE(4);
  const total = data.readUInt32LE(8);
  let offset = 12;
  let json = null;
  let bin = null;
  while (offset < total) {
    const length = data.readUInt32LE(offset);
    const type = data.readUInt32LE(offset + 4);
    const chunk = data.subarray(offset + 8, offset + 8 + length);
    if (type === 0x4e4f534a) json = JSON.parse(chunk.toString('utf8'));
    else if (type === 0x004e4942) bin = chunk;
    offset += 8 + length;
  }
  return { json, bin, version, bytes: data.length };
}

function positionsOf(glb) {
  const { json, bin } = glb;
  const points = [];
  for (const mesh of json.meshes || []) {
    for (const primitive of mesh.primitives || []) {
      const accessor = json.accessors[primitive.attributes.POSITION];
      const view = json.bufferViews[accessor.bufferView];
      const start = (view.byteOffset || 0) + (accessor.byteOffset || 0);
      const stride = view.byteStride || 12;
      for (let i = 0; i < accessor.count; i++) {
        const base = start + i * stride;
        points.push([
          bin.readFloatLE(base),
          bin.readFloatLE(base + 4),
          bin.readFloatLE(base + 8),
        ]);
      }
    }
  }
  return points;
}

function bounds(points) {
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (const p of points) {
    for (let i = 0; i < 3; i++) {
      if (p[i] < min[i]) min[i] = p[i];
      if (p[i] > max[i]) max[i] = p[i];
    }
  }
  return { min, max, size: max.map((v, i) => v - min[i]) };
}

function widestXInSlab(points, zMin, zMax) {
  let widest = 0;
  for (const p of points) {
    if (p[2] >= zMin && p[2] <= zMax) widest = Math.max(widest, Math.abs(p[0]));
  }
  return widest;
}

function measureMouth(points, hint) {
  const near = points.filter((p) => Math.abs(p[0] - hint.x) <= hint.tol);
  if (!near.length) return null;
  // Agrupa por Z y elige el anillo trasero con forma circular real
  // (descarta aristas sueltas de 3-4 vertices).
  const groups = new Map();
  for (const p of near) {
    const key = Math.round(p[2] * 200) / 200;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(p);
  }
  const keys = [...groups.keys()].sort((a, b) => b - a);
  for (const key of keys) {
    const ring = groups.get(key);
    if (ring.length < 6) continue;
    const center = [0, 0, 0];
    for (const p of ring) for (let i = 0; i < 3; i++) center[i] += p[i];
    for (let i = 0; i < 3; i++) center[i] /= ring.length;
    let radius = 0;
    for (const p of ring) radius += Math.hypot(p[0] - center[0], p[1] - center[1]);
    radius /= ring.length;
    if (radius < 0.05) continue;
    return {
      x: Number(center[0].toFixed(4)),
      y: Number(center[1].toFixed(4)),
      z: Number(center[2].toFixed(4)),
      radius: Number(radius.toFixed(4)),
      ring: ring.length,
    };
  }
  return null;
}

for (const [ship, config] of Object.entries(SHIPS)) {
  const file = path.join(MODELS, ship + '.glb');
  if (!fs.existsSync(file)) {
    fail(ship + ': falta ' + file);
    continue;
  }
  const glb = readGlb(file);
  const points = positionsOf(glb);
  const box = bounds(points);
  const [sx, sy, sz] = box.size;

  const upOk = sy <= sx * 1.05 && sy <= sz * 1.05;
  if (!upOk) fail(ship + ': +Y Up dudoso (X ' + sx.toFixed(2) + ', Y ' + sy.toFixed(2) + ', Z ' + sz.toFixed(2) + ')');

  const slab = Math.max(0.15, sz * 0.12);
  const noseWidth = widestXInSlab(points, box.min[2], box.min[2] + slab);
  const tailWidth = widestXInSlab(points, box.max[2] - slab, box.max[2]);
  const noseOk = noseWidth < tailWidth;
  if (!noseOk) fail(ship + ': morro no apunta a -Z (ancho proa ' + noseWidth.toFixed(2) + ' >= cola ' + tailWidth.toFixed(2) + ')');

  const mouths = config.mouths.map((hint) => measureMouth(points, hint)).filter(Boolean);
  if (mouths.length !== config.mouths.length) {
    fail(ship + ': bocas medidas ' + mouths.length + ' de ' + config.mouths.length);
  }

  if (ship === 'quasar') {
    if (mouths.length !== 2) fail('quasar: se esperaban 2 bocas');
    for (const mouth of mouths) {
      if (Math.abs(Math.abs(mouth.x) - 1.65) > 0.05) {
        fail('quasar: boca fuera de x ~ +-1.65 -> ' + mouth.x);
      }
    }
  }

  const label = upOk && noseOk ? 'OK  ' : 'FAIL';
  console.log(
    label + ' ' + ship.padEnd(8) +
    ' bytes=' + String(glb.bytes).padStart(6) +
    ' dims=' + [sx, sy, sz].map((v) => v.toFixed(2)).join(' x ') +
    '  morro -Z=' + (noseOk ? 'si' : 'NO') + ' (' + noseWidth.toFixed(2) + ' < ' + tailWidth.toFixed(2) + ')' +
    '  +Y Up=' + (upOk ? 'si' : 'NO')
  );
  for (const mouth of mouths) {
    console.log(
      '     boca  x=' + mouth.x.toFixed(3) +
      ' y=' + mouth.y.toFixed(3) +
      ' z=' + mouth.z.toFixed(3) +
      '  r=' + mouth.radius.toFixed(3) +
      '  anillo=' + mouth.ring
    );
  }
}

console.log(failures ? 'RESULTADO HANGAR-MODELS: ' + failures + ' fallo(s)' : 'RESULTADO HANGAR-MODELS: OK');
process.exit(failures ? 1 : 0);
