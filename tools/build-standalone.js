#!/usr/bin/env node
/* ============================================================
   build-standalone.js - Genera HTML autonomo (version Node.js)
   Incluye NK.BUILD con hash, fecha y dirty flag
   ============================================================ */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const projectRoot = path.resolve(__dirname, '..');
const indexPath = path.join(projectRoot, 'index.html');
const cssPath = path.join(projectRoot, 'css', 'game.css');
const spriteDirectory = path.join(projectRoot, 'assets', 'sprites');
const runtimeSpriteDirectories = ['atlases', 'buttons', 'cover', 'effects', 'hud', 'ui'];

// Get build info
function getBuildInfo() {
  let hash = 'nogit';
  try {
    hash = execSync('git rev-parse --short HEAD', { cwd: projectRoot, encoding: 'utf8' }).trim();
  } catch (e) {}
  const date = new Date().toISOString();
  let dirty = false;
  try {
    const status = execSync('git status --porcelain', { cwd: projectRoot, encoding: 'utf8' }).trim();
    dirty = status.length > 0;
  } catch (e) {}
  const buildId = hash + (dirty ? '+dirty' : '');
  return { hash, date, dirty, buildId };
}

const buildInfo = getBuildInfo();
// Nombre legible y estable: la version del juego. El hash/fecha/dirty siguen
// disponibles dentro del HTML en NK.BUILD para diagnostico.
const versionMatch = fs.readFileSync(path.join(projectRoot, 'js', 'config.js'), 'utf8')
  .match(/NK\.VERSION\s*=\s*'([^']+)'/);
const version = versionMatch ? versionMatch[1] : 'sin-version';
const fileName = `Eco_Protocolo_Kraken_v${version}.html`;
const outputPath = path.join(projectRoot, 'dist', fileName);

console.log('Ejecutando check-all.js...');
const checkResult = require('child_process').spawnSync('node', ['tools/check-all.js'], { cwd: projectRoot, encoding: 'utf8' });
if (checkResult.status !== 0) {
  console.error('check-all FALLÓ - no se generará el HTML');
  console.error(checkResult.stdout.toString());
  console.error(checkResult.stderr.toString());
  process.exit(1);
}
console.log('check-all: PASS');

if (!fs.existsSync(spriteDirectory)) {
  throw new Error('No se encontró assets/sprites para incrustar los sprites.');
}

const spriteData = {};
let atlasCount = 0;
for (const directory of runtimeSpriteDirectories) {
  const assetDirectory = path.join(spriteDirectory, directory);
  if (!fs.existsSync(assetDirectory)) continue;
  const files = fs.readdirSync(assetDirectory, { recursive: true });
  for (const file of files) {
    if (!file.endsWith('.png') && !file.endsWith('.webp')) continue;
    const fullPath = path.join(assetDirectory, file);
    const stat = fs.statSync(fullPath);
    if (!stat.isFile()) continue;
    const relative = path.relative(projectRoot, fullPath).replace(/\\/g, '/');
    // Si existe el WebP, se incrusta ese y se ignora el PNG original de respaldo.
    if (file.endsWith('.png') && fs.existsSync(fullPath.replace(/\.png$/i, '.webp'))) continue;
    const data = fs.readFileSync(fullPath);
    const b64 = data.toString('base64');
    const mime = file.endsWith('.webp') ? 'image/webp' : 'image/png';
    spriteData[relative] = 'data:' + mime + ';base64,' + b64;
    if (directory === 'atlases') atlasCount++;
  }
}
if (atlasCount < 10) {
  throw new Error('Falta uno o más atlas; se esperaban diez hojas locales.');
}

let html = fs.readFileSync(indexPath, 'utf8');
let css = fs.readFileSync(cssPath, 'utf8');

for (const [relative, dataUri] of Object.entries(spriteData)) {
  css = css.replace(new RegExp('../' + relative.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g'), dataUri);
  css = css.replace(new RegExp(relative.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g'), dataUri);
  html = html.replace(new RegExp(relative.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g'), dataUri);
}

// Capas del parallax de la portada: se incrustan igual que los sprites para
// que el HTML autonomo siga funcionando sin red.
const coverLayerFiles = ['portada-fondo.webp', 'portada-polvo.webp', 'portada-nave.webp'];
for (const file of coverLayerFiles) {
  const relative = 'assets/' + file;
  const layerPath = path.join(projectRoot, relative);
  if (!fs.existsSync(layerPath)) throw new Error('Falta la capa de portada ' + relative);
  const layerData = 'data:image/webp;base64,' + fs.readFileSync(layerPath).toString('base64');
  css = css.split('../' + relative).join(layerData);
  css = css.split(relative).join(layerData);
  html = html.split(relative).join(layerData);
}

const styleLink = '<link rel="stylesheet" href="css/game.css">';
if (!html.includes(styleLink)) throw new Error('No se encontró el enlace local a css/game.css en index.html.');
html = html.replace(styleLink, "<style>\r\n" + css + "\r\n</style>");

const portadaWebp = path.join(projectRoot, 'assets', 'portada.webp');
const portadaJpg = path.join(projectRoot, 'assets', 'portada.jpg');
if (fs.existsSync(portadaWebp)) {
  const portadaData = 'data:image/webp;base64,' + fs.readFileSync(portadaWebp).toString('base64');
  html = html.replace('src="assets/portada.webp"', 'src="' + portadaData + '"');
} else if (fs.existsSync(portadaJpg)) {
  const portadaData = 'data:image/jpeg;base64,' + fs.readFileSync(portadaJpg).toString('base64');
  html = html.replace('src="assets/portada.jpg"', 'src="' + portadaData + '"');
}

const modules = ['rng.js', 'config.js', 'narrative-data.js', 'scenes-data.js', 'core.js', 'narrative.js', 'scenes.js', 'relics.js', 'assets.js', 'entities.js', 'bosses.js', 'director.js', 'interface.js', 'hangar3d.js', 'multiplayer.js'];
for (const module of modules) {
  const tag = '  <script src="js/' + module + '"></script>';
  const modulePath = path.join(projectRoot, 'js', module);
  if (!html.includes(tag)) throw new Error('No se encontró el enlace local a ' + module + ' en index.html.');
  let source = fs.readFileSync(modulePath, 'utf8');
  for (const [relative, dataUri] of Object.entries(spriteData)) {
    source = source.replace(new RegExp(relative.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g'), dataUri);
  }
  const inline = "  <script>\r\n" + source + "\r\n  </script>";
  html = html.replace(tag, inline);
}

if (/<script\s+src=|<link\s+rel="stylesheet"/.test(html)) {
  throw new Error('El HTML generado aun contiene recursos locales externos; no es autonomo.');
}
if (/assets\/sprites\/(atlases|buttons|cover|effects|hud|ui)\//.test(html)) {
  throw new Error('El HTML generado aun contiene rutas locales de sprites.');
}
if (!html.includes('Jefes de ABISMO') || !html.includes('data-boss-atlas-tab')) {
  throw new Error('El HTML generado no contiene la segunda pestaña del Codice de jefes ABISMO.');
}

// Inyectar NK.BUILD antes de cerrar </body>
const buildScript = `  <script>
    NK.BUILD = {
      hash: "${buildInfo.hash}",
      date: "${buildInfo.date}",
      dirty: ${buildInfo.dirty},
      id: "${buildInfo.buildId}"
    };
  </script>`;
html = html.replace('</body>', buildScript + "\r\n</body>");

fs.mkdirSync(path.dirname(outputPath), { recursive: true });
fs.writeFileSync(outputPath, html, 'utf8');
console.log('Generado: ' + outputPath);
console.log(`Version: ${version} | hash: ${buildInfo.hash} | fecha: ${buildInfo.date} | ${buildInfo.dirty ? 'PRUEBA (arbol con cambios)' : 'LIMPIO'}`);
console.log('Sprites incrustados: ' + Object.keys(spriteData).length + ' (WebP/PNG)');
console.log('Galeria de jefes ABISMO: incluida');