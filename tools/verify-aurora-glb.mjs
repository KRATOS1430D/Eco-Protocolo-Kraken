/*
   verify-aurora-glb.mjs - Valida assets/models/aurora.glb sin navegador.

   Comprueba:
   - Contenedor GLB valido (magic/version/longitud).
   - Conteo de triangulos por primitiva (<= 3500).
   - 4 materiales con los colores canonicos (baseColorFactor lineal -> sRGB).
   - Sin camaras ni luces.
   - Orientacion +Y arriba (la altura es el eje Y) y origen centrado.

   Uso: node tools/verify-aurora-glb.mjs
*/
import { readFileSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const GLB_PATH = join(ROOT, "assets", "models", "aurora.glb");
const MAX_TRIANGLES = 3500;
const CANON = {
  "#111728": [0x11, 0x17, 0x28],
  "#2e3e5c": [0x2e, 0x3e, 0x5c],
  "#e8e2d2": [0xe8, 0xe2, 0xd2],
  "#78d8c2": [0x78, 0xd8, 0xc2],
};

let failures = 0;
const check = (ok, label, detail = "") => {
  console.log(`${ok ? "OK  " : "FALLA"} ${label}${detail ? " -> " + detail : ""}`);
  if (!ok) failures++;
};

const buf = readFileSync(GLB_PATH);
const size = statSync(GLB_PATH).size;

check(buf.readUInt32LE(0) === 0x46546c67, "Magic glTF");
check(buf.readUInt32LE(4) === 2, "Version GLB 2");
check(buf.readUInt32LE(8) === size, "Longitud declarada = tamano real", `${size} B`);

// Chunk JSON
const jsonLen = buf.readUInt32LE(12);
const jsonType = buf.readUInt32LE(16);
check(jsonType === 0x4e4f534a, "Primer chunk es JSON");
const gltf = JSON.parse(buf.subarray(20, 20 + jsonLen).toString("utf8"));

// Triangulos
let triangles = 0;
let primitives = 0;
for (const mesh of gltf.meshes ?? []) {
  for (const prim of mesh.primitives) {
    primitives++;
    const count = prim.indices != null
      ? gltf.accessors[prim.indices].count
      : gltf.accessors[prim.attributes.POSITION].count;
    check(count % 3 === 0, `Primitiva ${mesh.name} indexada en triangulos`, `${count} indices`);
    triangles += count / 3;
  }
}
check(triangles <= MAX_TRIANGLES, "Triangulos <= 3500", `${triangles} tris en ${primitives} primitivas`);

// Materiales
const found = new Map();
for (const mat of gltf.materials ?? []) {
  const f = mat.pbrMetallicRoughness?.baseColorFactor;
  if (!f) continue;
  const toSrgb = (c) => (c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055);
  const hex = "#" + f.slice(0, 3).map((c) => Math.round(toSrgb(c) * 255).toString(16).padStart(2, "0")).join("");
  found.set(hex, mat.name);
}
for (const hex of Object.keys(CANON)) {
  check(found.has(hex), `Material canonico ${hex}`, found.get(hex) ?? "no encontrado");
}
check(found.size === 4, "Exactamente 4 materiales", [...found.keys()].join(", "));

// Sin camaras ni luces
check(!gltf.cameras?.length, "Sin camaras");
check(!gltf.extensions?.KHR_lights_punctual, "Sin luces");

// Orientacion y origen: min/max de todas las POSITION
const mins = [Infinity, Infinity, Infinity];
const maxs = [-Infinity, -Infinity, -Infinity];
for (const mesh of gltf.meshes ?? []) {
  for (const prim of mesh.primitives) {
    const acc = gltf.accessors[prim.attributes.POSITION];
    for (let i = 0; i < 3; i++) {
      mins[i] = Math.min(mins[i], acc.min[i]);
      maxs[i] = Math.max(maxs[i], acc.max[i]);
    }
  }
}
const dims = maxs.map((v, i) => v - mins[i]);
const center = maxs.map((v, i) => (v + mins[i]) / 2);
check(dims[1] < dims[0] && dims[1] < dims[2], "+Y arriba (altura en Y)", `dim ${dims.map((d) => d.toFixed(2)).join(" x ")}`);
check(Math.abs(dims[0] - dims[2]) < dims[0] * 0.15, "Planta cuadrada aprox. (envergadura ~ eslora)", `${dims[0].toFixed(2)} vs ${dims[2].toFixed(2)}`);
check(center.every((c) => Math.abs(c) < 0.01), "Origen centrado en el bounding box", `centro [${center.map((c) => c.toFixed(3)).join(", ")}]`);

console.log(`\n${failures === 0 ? "TODO OK" : failures + " FALLA(S)"} - ${size} B, ${triangles} tris`);
process.exit(failures === 0 ? 0 : 1);
