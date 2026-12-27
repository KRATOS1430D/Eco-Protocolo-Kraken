/* qa-pwa-touch.js - QA minimo de pulido PWA y tactil.
   Comprueba:
     A. THUMB_OFFSET_Y al arrastrar y cero deriva en toque quieto.
     B. Auto-disparo tactil respetando Ajustes (y valor por defecto la primera vez).
     C. FOCO por toque en tactil vs mantener en escritorio.
     D. manifest.webmanifest, iconos y guardas de registro de sw.js. */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const root = path.resolve(__dirname, '..');
const noop = () => {};

function read(rel) {
  return fs.readFileSync(path.join(root, rel), 'utf8');
}

function createSandbox(withEntities) {
  const store = {};
  const sandbox = {
    console, Math, Object, Array, Number, String, Date, JSON,
    window: {},
    document: {
      getElementById: () => ({ style: {} }),
      querySelector: () => null,
    },
    localStorage: {
      getItem: (key) => (Object.prototype.hasOwnProperty.call(store, key) ? store[key] : null),
      setItem: (key, value) => { store[key] = String(value); },
      removeItem: (key) => { delete store[key]; },
    },
    setTimeout, clearTimeout, setInterval, clearInterval,
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  for (const file of ['js/rng.js', 'js/config.js', 'js/core.js']) {
    vm.runInContext(read(file), sandbox, { filename: file });
  }
  const NK = sandbox.window.NK;
  NK.audio = new Proxy({}, { get: () => noop });
  NK.ui = new Proxy({}, { get: () => noop });
  if (withEntities) {
    vm.runInContext(read('js/entities.js'), sandbox, { filename: 'js/entities.js' });
  }
  return { sandbox, NK, store };
}

const results = [];
function check(name, ok, detail) {
  results.push({ name, ok: !!ok, detail: detail || '' });
}

/* ---------------- A. THUMB_OFFSET_Y y toque quieto ---------------- */

{
  const { NK } = createSandbox(true);
  const st = NK.state;
  function setup() {
    st.mode = 'playing';
    st.runMode = 'normal';
    st.viewW = 390;
    st.viewH = 844;
    st.W = 390;
    st.H = 844;
    st.camInit = true;
    st.camX = 0;
    st.diff = NK.DIFFICULTIES.contencion;
    st.ship = NK.SHIPS.vega;
    st.boss = null;
    st.bossActive = false;
    st.bossCadenceTimer = 0;
    st.enemies = [];
    st.bullets = [];
    st.enemyBullets = [];
    st.particles = [];
    st.shockwaves = [];
    st.hazard = { lanes: [], strips: [] };
    st.keys = {};
    st.gamepad = { left: false, right: false, up: false, down: false, fire: false, focus: false };
    st.dodgeTap = false;
    st.focus = false;
    st.focusTouch = false;
    st.focusToggleLatch = false;
    st.player = null;
    NK.entities.startPlayer();
    st.player.x = 195;
    st.player.y = 500;
    st.player.vx = 0;
    st.player.vy = 0;
    st.touch.active = false;
    st.touch.thumb = false;
  }

  setup();
  NK.input.touchBegin(100, 600);
  NK.input.touchMove(100, 640);
  const expectedY = 500 + 40 - NK.THUMB_OFFSET_Y;
  check('A1/offset-constante', NK.THUMB_OFFSET_Y === 28, 'THUMB_OFFSET_Y=' + NK.THUMB_OFFSET_Y);
  check('A2/arrastre-activa-offset', st.touch.thumb && Math.abs(st.touch.targetY - expectedY) < 1e-6,
    'thumb=' + st.touch.thumb + ' targetY=' + st.touch.targetY + ' esperado=' + expectedY);
  check('A3/arrastre-mantiene-x', Math.abs(st.touch.targetX - 195) < 1e-6, 'targetX=' + st.touch.targetX);

  setup();
  NK.input.touchBegin(100, 600);
  for (let i = 0; i < 10; i++) NK.input.touchMove(100, 600);
  const targetX = st.touch.targetX;
  const targetY = st.touch.targetY;
  check('A4/toque-quieto-sin-offset', !st.touch.thumb && targetX === 195 && targetY === 500,
    'thumb=' + st.touch.thumb + ' target=' + targetX + ',' + targetY);
  for (let i = 0; i < 60; i++) NK.entities.updatePlayer(1 / 60);
  const drift = Math.hypot(st.player.x - 195, st.player.y - 500);
  check('A5/toque-quieto-sin-deriva', drift < 1e-6, 'drift=' + drift.toFixed(6));
  NK.input.touchEnd();
}

/* ---------------- B. Auto-disparo tactil y Ajustes ---------------- */

{
  const { NK, store } = createSandbox(false);
  const st = NK.state;
  const settings = NK.save.data.settings;
  st.mode = 'playing';
  st.keys = {};
  st.touch.active = false;
  st.gamepad = { connected: false, index: null, left: false, right: false, up: false, down: false, fire: false, focus: false };
  st.playerInputs = [];

  check('B1/default-pc-apagado', settings.autoFire === false && settings.autoFireChosen === false,
    'autoFire=' + settings.autoFire + ' chosen=' + settings.autoFireChosen);
  settings.autoFire = false;
  check('B2/apagado-no-dispara', NK.input.isFiring() === false, 'isFiring=' + NK.input.isFiring());
  settings.autoFire = true;
  check('B3/encendido-dispara', NK.input.isFiring() === true, 'isFiring=' + NK.input.isFiring());
  settings.autoFire = false;
  st.touch.active = true;
  check('B4/arrastre-dispara-manual', NK.input.isFiring() === true, 'touch.active con autoFire=false debe permitir disparo manual');
  st.touch.active = false;

  settings.autoFire = false;
  settings.autoFireChosen = false;
  const changed = NK.save.ensureTouchAutoFireDefault();
  const stored = JSON.parse(store[NK.save.key] || '{}');
  check('B5/tactil-primera-vez-activa', changed === true && settings.autoFire === true && settings.autoFireChosen === true,
    'changed=' + changed + ' autoFire=' + settings.autoFire + ' chosen=' + settings.autoFireChosen);
  check('B6/default-persistido', !!(stored.settings && stored.settings.autoFire === true && stored.settings.autoFireChosen === true),
    'guardado=' + JSON.stringify(stored.settings && { autoFire: stored.settings.autoFire, autoFireChosen: stored.settings.autoFireChosen }));

  NK.save.setAutoFire(false);
  const again = NK.save.ensureTouchAutoFireDefault();
  check('B7/desmarcado-respetado', again === false && settings.autoFire === false && settings.autoFireChosen === true,
    'again=' + again + ' autoFire=' + settings.autoFire + ' chosen=' + settings.autoFireChosen);

  const interfaceSource = read('js/interface.js');
  const coreSource = read('js/core.js');
  check('B8/interfaz-aplica-default', /ensureTouchAutoFireDefault/.test(interfaceSource), 'applyUiMode debe llamar ensureTouchAutoFireDefault');
  check('B9/interfaz-checkbox-setAutoFire', /id === 'auto-fire'\)\s*NK\.save\.setAutoFire\(event\.target\.checked\)/.test(interfaceSource),
    'el checkbox debe usar NK.save.setAutoFire');
  check('B10/sin-forzar-touchAutoFire', !/touchAutoFire/.test(coreSource) && !/touchAutoFire/.test(interfaceSource),
    'no debe quedar el forzado tactil anterior');
}

/* ---------------- C. FOCO tactil vs escritorio ---------------- */

{
  const { NK } = createSandbox(false);
  const st = NK.state;
  const settings = NK.save.data.settings;
  settings.focusToggle = false;
  st.focusToggleLatch = false;
  st.focusTouch = false;
  st.keys = {};
  st.gamepad = { left: false, right: false, up: false, down: false, fire: false, focus: false };
  st.playerInputs = [];

  let changed = NK.input.focusPress(false, false);
  check('C1/escritorio-mantener-press', changed === false && st.focusTouch === true && NK.input.isFocus() === true,
    'changed=' + changed + ' focusTouch=' + st.focusTouch + ' isFocus=' + NK.input.isFocus());
  NK.input.focusRelease(false, false);
  check('C2/escritorio-mantener-release', st.focusTouch === false && NK.input.isFocus() === false,
    'focusTouch=' + st.focusTouch + ' isFocus=' + NK.input.isFocus());

  st.focusToggleLatch = false;
  st.focusTouch = false;
  changed = NK.input.focusPress(true, false);
  check('C3/tactil-toque-activa', changed === true && st.focusToggleLatch === true && st.focusTouch === false && NK.input.isFocus() === true,
    'changed=' + changed + ' latch=' + st.focusToggleLatch + ' isFocus=' + NK.input.isFocus());
  NK.input.focusRelease(true, false);
  check('C4/tactil-soltar-mantiene', st.focusToggleLatch === true && NK.input.isFocus() === true,
    'latch=' + st.focusToggleLatch + ' isFocus=' + NK.input.isFocus());
  changed = NK.input.focusPress(true, false);
  check('C5/tactil-segundo-toque-apaga', changed === true && st.focusToggleLatch === false && NK.input.isFocus() === false,
    'changed=' + changed + ' latch=' + st.focusToggleLatch + ' isFocus=' + NK.input.isFocus());

  st.focusToggleLatch = false;
  st.focusTouch = false;
  changed = NK.input.focusPress(false, true);
  NK.input.focusRelease(false, true);
  check('C6/ajuste-toggle-escritorio', changed === true && st.focusToggleLatch === true && st.focusTouch === false && NK.input.isFocus() === true,
    'latch=' + st.focusToggleLatch + ' focusTouch=' + st.focusTouch + ' isFocus=' + NK.input.isFocus());

  const interfaceSource = read('js/interface.js');
  check('C7/interfaz-usa-focusPress/Release', /focusPress\(currentUiMode\(\) === 'touch'/.test(interfaceSource) &&
    /focusRelease\(currentUiMode\(\) === 'touch'/.test(interfaceSource),
    'los manejadores del boton FOCO deben delegar en NK.input.focusPress/focusRelease');
}

/* ---------------- D. Manifest, iconos y guardas del SW ---------------- */

function pngSize(file) {
  const buf = fs.readFileSync(path.join(root, file));
  if (buf.length < 24 || buf.toString('ascii', 1, 4) !== 'PNG') return null;
  return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) };
}

{
  let manifest = null;
  try { manifest = JSON.parse(read('manifest.webmanifest')); } catch (e) { manifest = null; }
  check('D1/manifest-json', !!manifest && manifest.name === 'Eco - Protocolo Kraken' && manifest.short_name === 'Eco Kraken',
    manifest ? manifest.name + ' / ' + manifest.short_name : 'JSON invalido');
  check('D2/manifest-campos', !!manifest && manifest.start_url === './' && manifest.scope === './' &&
    manifest.display === 'standalone' && !!manifest.theme_color && !!manifest.background_color,
    manifest ? [manifest.start_url, manifest.scope, manifest.display, manifest.theme_color, manifest.background_color].join(' | ') : '');
  const icons = manifest && Array.isArray(manifest.icons) ? manifest.icons : [];
  const sizes = icons.map((icon) => icon.sizes);
  check('D3/iconos-192-y-512', sizes.includes('192x192') && sizes.includes('512x512'), 'sizes=' + sizes.join(','));
  const iconsValid = icons.length > 0 && icons.every((icon) => {
    const dim = pngSize(icon.src);
    if (!dim) return false;
    const [w, h] = String(icon.sizes).split('x').map(Number);
    return dim.w === w && dim.h === h && icon.type === 'image/png';
  });
  check('D4/iconos-existen-y-miden', iconsValid, icons.map((icon) => icon.src + ':' + icon.sizes).join(' | '));
  const maskable = icons.filter((icon) => String(icon.purpose || '').split(/\s+/).includes('maskable'));
  check('D5/maskable-192-y-512', maskable.length >= 2 && maskable.some((icon) => icon.sizes === '192x192') && maskable.some((icon) => icon.sizes === '512x512'),
    'maskable=' + maskable.map((icon) => icon.sizes).join(','));

  const html = read('index.html');
  check('D6/index-manifest-y-apple', /<link rel="manifest" href="manifest\.webmanifest">/.test(html) &&
    /<link rel="apple-touch-icon"[^>]*href="assets\/ui\/apple-touch-icon\.png"/.test(html) &&
    /apple-mobile-web-app-capable" content="yes"/.test(html) &&
    /apple-mobile-web-app-status-bar-style" content="black"/.test(html),
    'faltan metadatos/enlaces Apple o manifest');
  const apple = pngSize('assets/ui/apple-touch-icon.png');
  check('D7/apple-touch-icon-180', !!apple && apple.w === 180 && apple.h === 180, apple ? apple.w + 'x' + apple.h : 'no existe');

  const sw = read('sw.js');
  check('D8/sw-version-v2', /const CACHE_VERSION = 'v([2-9]|\d{2,})';/.test(sw) && /const CACHE_PREFIX = 'eco-kraken-';/.test(sw) && /caches\.delete\(key\)/.test(sw),
    'CACHE_VERSION debe ser >= v2 y borrar caches anteriores');
  check('D9/sw-mismo-origen', /url\.origin !== self\.location\.origin/.test(sw) && /request\.method !== 'GET'/.test(sw),
    'el SW debe ignorar metodos no GET y otros origenes');

  const match = html.match(/<script>\s*\/\* PWA:[\s\S]*?<\/script>/);
  check('D10/sw-script-inline', !!match, 'no se encontro el script inline de registro');
  const code = match ? match[0].replace(/^<script>/, '').replace(/<\/script>$/, '') : '';

  async function runGuard(opts) {
    const calls = { register: [], getRegistrations: 0, unregister: [], load: [], otherUnregister: [] };
    const listeners = {};
    const swApi = {
      register(url, options) { calls.register.push({ url, options }); return Promise.resolve({}); },
      getRegistrations() {
        calls.getRegistrations += 1;
        return Promise.resolve([
          { active: { scriptURL: 'https://example.com/sw.js' }, unregister() { calls.unregister.push('own'); return Promise.resolve(true); } },
          { active: { scriptURL: 'https://example.com/other.js' }, unregister() { calls.otherUnregister.push('other'); return Promise.resolve(true); } },
        ]);
      },
    };
    const sandbox = {
      console, URL, URLSearchParams,
      location: opts.location,
      navigator: opts.noServiceWorker ? {} : { serviceWorker: swApi },
      window: { addEventListener(event, fn) { if (event === 'load') calls.load.push(fn); } },
    };
    sandbox.window.window = sandbox.window;
    vm.createContext(sandbox);
    try {
      vm.runInContext(code, sandbox, { filename: 'index.html#sw-register' });
      for (const fn of calls.load) fn();
      await Promise.resolve();
      await Promise.resolve();
      await Promise.resolve();
      return { error: null, calls };
    } catch (error) {
      return { error, calls };
    }
  }

  (async () => {
    let r = await runGuard({ location: { hostname: 'example.com', protocol: 'https:', search: '', href: 'https://example.com/' } });
    check('D11/https-registra', !r.error && r.calls.register.length === 1 && r.calls.register[0].url === './sw.js' && r.calls.register[0].options.scope === './',
      r.error ? String(r.error) : 'register=' + JSON.stringify(r.calls.register));

    r = await runGuard({ location: { hostname: 'localhost', protocol: 'http:', search: '', href: 'http://localhost:8000/' } });
    check('D12/localhost-apagado', !r.error && r.calls.register.length === 0 && r.calls.getRegistrations === 0,
      r.error ? String(r.error) : 'register=' + r.calls.register.length + ' getRegistrations=' + r.calls.getRegistrations);

    r = await runGuard({ location: { hostname: 'localhost', protocol: 'http:', search: '?sw=1', href: 'http://localhost:8000/?sw=1' } });
    check('D13/sw1-activa', !r.error && r.calls.register.length === 1,
      r.error ? String(r.error) : 'register=' + r.calls.register.length);

    r = await runGuard({ location: { hostname: 'example.com', protocol: 'https:', search: '?sw=0', href: 'https://example.com/?sw=0' } });
    check('D14/sw0-desregistra-solo-propio', !r.error && r.calls.getRegistrations === 1 && r.calls.unregister.length === 1 &&
      r.calls.otherUnregister.length === 0 && r.calls.register.length === 0,
      r.error ? String(r.error) : 'unregister=' + r.calls.unregister.join(',') + ' other=' + r.calls.otherUnregister.length);

    r = await runGuard({ noServiceWorker: true, location: { hostname: 'example.com', protocol: 'https:', search: '', href: 'https://example.com/' } });
    check('D15/sin-sw-api-no-rompe', !r.error && r.calls.register.length === 0, r.error ? String(r.error) : 'ok');

    let failed = 0;
    for (const item of results) {
      if (!item.ok) {
        failed++;
        console.log('FALLA ' + item.name + (item.detail ? ' | ' + item.detail : ''));
      }
    }
    console.log('RESULTADO PWA-TOUCH ' + (results.length - failed) + '/' + results.length);
    process.exit(failed ? 1 : 0);
  })();
}
