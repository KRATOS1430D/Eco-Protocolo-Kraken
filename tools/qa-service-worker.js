#!/usr/bin/env node
/* ============================================================
   qa-service-worker.js - Prueba E2E del service worker con navegador real.
   Sirve el runtime en local (sin tocar el repo), registra sw.js con ?sw=1,
   recarga sin conexion y simula la subida de CACHE_VERSION sirviendo solo
   sw.js con la version incrementada en memoria.

   Requisitos: Playwright con Chromium (en CI se instala antes).
   Local: NODE_PATH apuntando a node_modules con playwright/playwright-core;
   si usas playwright-core, indica el navegador con CHROMIUM_PATH.
   ============================================================ */
'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');

const ROOT = path.resolve(__dirname, '..');
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.glb': 'model/gltf-binary',
  '.woff2': 'font/woff2',
  '.ogg': 'audio/ogg',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav'
};

function loadPlaywright() {
  try { return require('playwright'); } catch (e) { /* seguimos */ }
  try { return require('playwright-core'); } catch (e) {
    console.error('FALTA playwright: instala playwright o playwright-core para ejecutar esta prueba.');
    process.exit(2);
  }
}

function wait(ms) { return new Promise((resolve) => setTimeout(resolve, ms)); }

async function poll(fn, timeoutMs, intervalMs) {
  const deadline = Date.now() + timeoutMs;
  let last;
  while (Date.now() < deadline) {
    try {
      last = await fn();
      if (last) return last;
    } catch (e) { last = null; }
    await wait(intervalMs || 250);
  }
  return null;
}

const swOriginal = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
const versionMatch = swOriginal.match(/const CACHE_VERSION = '([^']+)';/);
const oldVersion = versionMatch ? versionMatch[1] : null;
const bumpedVersion = oldVersion
  ? (/[0-9]+$/.test(oldVersion) ? oldVersion.replace(/([0-9]+)$/, (_, n) => String(Number(n) + 1)) : oldVersion + '-siguiente')
  : null;
const oldCache = oldVersion ? 'eco-kraken-' + oldVersion : null;
const newCache = bumpedVersion ? 'eco-kraken-' + bumpedVersion : null;
const UNRELATED_CACHE = 'otro-origen-prueba';

let bump = false;
const server = http.createServer((req, res) => {
  const urlPath = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname);
  if (urlPath === '/favicon.ico') { res.writeHead(204); res.end(); return; }
  if (urlPath === '/sw.js') {
    const body = bump && bumpedVersion
      ? swOriginal.replace(/const CACHE_VERSION = '[^']+';/, "const CACHE_VERSION = '" + bumpedVersion + "';")
      : swOriginal;
    res.writeHead(200, { 'content-type': MIME['.js'], 'cache-control': 'no-store' });
    res.end(body);
    return;
  }
  const relative = urlPath === '/' ? '/index.html' : urlPath;
  const file = path.join(ROOT, relative);
  if (!file.startsWith(ROOT + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
    res.writeHead(404, { 'content-type': 'text/plain' });
    res.end('not found');
    return;
  }
  res.writeHead(200, { 'content-type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});

const results = [];
function check(name, ok, detail) {
  results.push({ name, ok: !!ok, detail: detail || '' });
  console.log((ok ? 'OK   ' : 'FALLA ') + name + (detail ? ' | ' + detail : ''));
}

async function cacheInfo(page) {
  return page.evaluate(async () => {
    const keys = await caches.keys();
    const info = {};
    for (const key of keys) {
      const cache = await caches.open(key);
      const paths = (await cache.keys()).map((r) => new URL(r.url).pathname);
      info[key] = {
        count: paths.length,
        hasIndex: paths.some((p) => p.endsWith('/index.html')),
        hasConfig: paths.some((p) => p.endsWith('/js/config.js')),
        hasCss: paths.some((p) => p.endsWith('.css'))
      };
    }
    const regs = await navigator.serviceWorker.getRegistrations();
    return {
      keys,
      info,
      regs: regs.map((r) => ({
        scope: r.scope,
        script: r.active && r.active.scriptURL,
        state: r.active && r.active.state,
        waiting: !!r.waiting,
        installing: !!r.installing
      })),
      controller: navigator.serviceWorker.controller && navigator.serviceWorker.controller.scriptURL
    };
  });
}

(async () => {
  let browser = null;
  let failed = false;
  let offlinePhase = false;
  let netErrorGraceUntil = 0;
  try {
    check('version-detectada', !!oldVersion && !!bumpedVersion, oldVersion ? oldVersion + ' -> ' + bumpedVersion : 'sin CACHE_VERSION en sw.js');
    if (!oldVersion) throw new Error('No se pudo leer CACHE_VERSION de sw.js');

    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const origin = 'http://127.0.0.1:' + server.address().port;
    const startUrl = origin + '/?sw=1';

    const pw = loadPlaywright();
    const launchOpts = { headless: true, args: ['--no-sandbox'] };
    if (process.env.CHROMIUM_PATH) launchOpts.executablePath = process.env.CHROMIUM_PATH;
    browser = await pw.chromium.launch(launchOpts);

    const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    const page = await ctx.newPage();
    const pageErrors = [];
    const consoleErrors = [];
    page.on('pageerror', (e) => pageErrors.push(e.message));
    page.on('console', (m) => {
      if (m.type() !== 'error') return;
      // Mientras el contexto esta offline el navegador puede registrar fallos de red esperados.
      const text = m.text();
      // Fallos de red esperados al recargar sin conexion (pueden llegar con retraso).
      if ((offlinePhase || Date.now() < netErrorGraceUntil) && /Failed to load resource|net::ERR_/.test(text)) return;
      consoleErrors.push(text + ' @ ' + JSON.stringify(m.location()));
    });

    await page.goto(startUrl, { waitUntil: 'load', timeout: 60000 });

    const reg = await poll(async () => page.evaluate(async () => {
      const regs = await navigator.serviceWorker.getRegistrations();
      const r = regs.find((item) => item.active && item.active.state === 'activated');
      return r ? { scope: r.scope, script: r.active.scriptURL } : null;
    }), 20000);
    check('registro-sw1', !!reg && reg.scope === origin + '/' && reg.script === origin + '/sw.js',
      reg ? reg.scope + ' | ' + reg.script : 'no se activo el SW');

    // Recarga hasta quedar controlados y volver a recargar para calentar la cache con el shell.
    let controlled = await poll(async () => page.evaluate(() => !!navigator.serviceWorker.controller), 5000);
    if (!controlled) {
      await page.reload({ waitUntil: 'load', timeout: 60000 });
      controlled = await poll(async () => page.evaluate(() => !!navigator.serviceWorker.controller), 10000);
    }
    if (controlled) await page.reload({ waitUntil: 'load', timeout: 60000 });
    const warm = await poll(async () => {
      const state = await cacheInfo(page);
      const c = state.info[oldCache];
      return c && c.hasIndex && c.hasConfig && c.count > 50 ? state : null;
    }, 30000);
    check('cache-caliente', !!warm && !!warm.controller,
      warm ? oldCache + '=' + warm.info[oldCache].count + ' entradas' : 'cache sin scripts del juego');

    await page.evaluate(async (name) => {
      const c = await caches.open(name);
      await c.put(new Request(location.origin + '/prueba-otra-cache'), new Response('ok'));
    }, UNRELATED_CACHE);

    // Sin conexion: recarga servida por el service worker.
    offlinePhase = true;
    await ctx.setOffline(true);
    let offlineOk = true;
    let offlineError = null;
    try {
      await page.reload({ waitUntil: 'load', timeout: 30000 });
      await page.waitForFunction(() => typeof window.NK !== 'undefined' && !!document.querySelector('canvas'), null, { timeout: 15000 });
    } catch (e) {
      offlineOk = false;
      offlineError = e.message;
    }
    const off = await page.evaluate(() => ({
      title: document.title,
      nk: typeof window.NK,
      version: window.NK && window.NK.VERSION,
      canvas: !!document.querySelector('canvas'),
      buttons: document.querySelectorAll('button').length,
      controlled: !!navigator.serviceWorker.controller
    }));
    check('offline-recarga', offlineOk && off.nk === 'object' && off.version && off.canvas && off.buttons > 0 && off.controlled,
      offlineError || JSON.stringify(off));
    await page.waitForTimeout(500);
    offlinePhase = false;
    netErrorGraceUntil = Date.now() + 1500;
    await ctx.setOffline(false);

    // Subida de CACHE_VERSION: el servidor local sirve sw.js con la version siguiente.
    bump = true;
    await page.evaluate(async () => {
      const r = await navigator.serviceWorker.getRegistration();
      if (r) await r.update();
    });
    const bumped = await poll(async () => {
      const state = await cacheInfo(page);
      const regsOk = state.regs.length > 0 && state.regs.every((r) => r.state === 'activated' && !r.waiting && !r.installing);
      const c = state.info[newCache];
      return regsOk && state.keys.includes(newCache) && !state.keys.includes(oldCache) && c && c.count > 0 ? state : null;
    }, 30000);
    check('bump-sw-activo', !!bumped && bumped.regs.every((r) => r.script === origin + '/sw.js'),
      bumped ? JSON.stringify(bumped.regs) : 'el SW nuevo no se activo');
    check('bump-borra-anterior', !!bumped && !bumped.keys.includes(oldCache) && !!bumped.info[newCache] && bumped.keys.includes(UNRELATED_CACHE),
      bumped ? 'claves=' + JSON.stringify(bumped.keys) + ' | ' + newCache + '=' + bumped.info[newCache].count : 'sin estado');

    // Recarga final ya con el SW nuevo.
    await page.reload({ waitUntil: 'load', timeout: 30000 });
    const fin = await cacheInfo(page);
    const finalTitle = await page.title();
    check('bump-recarga', finalTitle === 'Eco - Protocolo Kraken' && !!fin.controller && fin.keys.includes(newCache) && !fin.keys.includes(oldCache),
      'titulo=' + finalTitle + ' | claves=' + JSON.stringify(fin.keys));

    check('sin-errores-pagina', pageErrors.length === 0, JSON.stringify(pageErrors));
    check('sin-errores-consola', consoleErrors.length === 0, JSON.stringify(consoleErrors));
  } catch (e) {
    failed = true;
    console.error('ERROR ' + (e && e.stack || e));
  } finally {
    if (browser) { try { await browser.close(); } catch (e) { /* ya cerrado */ } }
    await new Promise((resolve) => server.close(resolve));
  }

  const failures = results.filter((r) => !r.ok).length;
  console.log('RESULTADO SW-E2E ' + (results.length - failures) + '/' + results.length);
  process.exit(failed || failures ? 1 : 0);
})();
