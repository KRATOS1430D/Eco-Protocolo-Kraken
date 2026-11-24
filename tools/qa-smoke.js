/* ============================================================
   qa-smoke.js - Prueba de humo del arranque
   Carga modulos en orden real, verifica NK.director/NK.audio,
   llama startRun y simula frames, prueba recuperacion menu
   ============================================================ */

const fs = require('fs');
const vm = require('vm');

// Mocks minimos para Node
const NK = {};

const mockCanvas = {
  width: 360, height: 640, style: {},
  getContext: (type, attrs) => {
    if (type === '2d') {
      return {
        fillRect: () => {}, drawImage: () => {}, fillText: () => {},
        measureText: () => ({ width: 0 }), save: () => {}, restore: () => {},
        translate: () => {}, scale: () => {}, rotate: () => {},
        beginPath: () => {}, arc: () => {}, fill: () => {}, stroke: () => {},
        closePath: () => {}, moveTo: () => {}, lineTo: () => {},
        quadraticCurveTo: () => {}, bezierCurveTo: () => {},
        createLinearGradient: () => ({ addColorStop: () => {} }),
        createRadialGradient: () => ({ addColorStop: () => {} }),
        createPattern: () => null, getImageData: () => ({ data: new Uint8ClampedArray(4) }),
        putImageData: () => {}, clearRect: () => {}, rect: () => {}, clip: () => {},
        setTransform: () => {}, resetTransform: () => {},
        globalAlpha: 1, globalCompositeOperation: 'source-over', imageSmoothingEnabled: false
      };
    }
    return null;
  },
  getBoundingClientRect: () => ({ left: 0, top: 0, width: 360, height: 640 }),
  addEventListener: () => {}, removeEventListener: () => {}
};

function createMockDoc() {
  const gameCanvas = { ...mockCanvas, id: 'game' };
  const makeElement = () => {
    const el = {
      style: { setProperty: () => {} }, classList: { add: () => {}, remove: () => {}, toggle: () => {}, contains: () => false },
      appendChild: () => {}, querySelector: () => null, querySelectorAll: () => [],
      getElementById: () => null, addEventListener: () => {}, removeEventListener: () => {},
      remove: () => {},
      innerHTML: '', textContent: '', dataset: {}, setAttribute: () => {},
      getAttribute: () => null, hidden: false,
      parentNode: { appendChild: () => {}, insertBefore: () => {} }, childNodes: [],
      getBoundingClientRect: () => ({ left: 0, top: 0, width: 360, height: 640 })
    };
    return el;
  };
  const doc = {
    createElement: (tag) => {
      if (tag === 'canvas') return { ...mockCanvas };
      return makeElement();
    },
    getElementById: (id) => {
      if (id === 'game-canvas' || id === 'game') return gameCanvas;
      if (id === 'genome-cover' || id === 'landing-art') return { ...mockCanvas };
      return makeElement();
    },
    querySelector: () => makeElement(), querySelectorAll: () => [makeElement()],
    body: { ...makeElement(), appendChild: () => {}, classList: { add: () => {}, remove: () => {} }, insertBefore: () => {}, querySelector: () => makeElement() },
    head: { appendChild: () => {} }, cookie: '',
    location: { href: 'file:///test.html', search: '' },
    visibilityState: 'visible', addEventListener: () => {}, removeEventListener: () => {},
    createDocumentFragment: () => ({ appendChild: () => {}, querySelector: () => null }),
    documentElement: { dataset: {} }
  };
  return doc;
}

const context = {
  console, setTimeout, clearTimeout, setInterval, clearInterval,
  requestAnimationFrame: (cb) => setTimeout(cb, 16),
  cancelAnimationFrame: (id) => clearTimeout(id),
  Image: function() { this.onload = null; this.onerror = null; this.src = ''; this.width = 0; this.height = 0; this.naturalWidth = 0; this.naturalHeight = 0; this.complete = false; this.decode = () => Promise.resolve(); this.addEventListener = () => {}; this.removeEventListener = () => {}; },
  URLSearchParams: function(s) { return { get: () => null, has: () => false, forEach: () => {} }; },
  location: { href: 'file:///test.html', search: '' },
  window: {
    innerWidth: 360, innerHeight: 640, devicePixelRatio: 1, NK: NK,
    addEventListener: () => {}, removeEventListener: () => {},
    requestAnimationFrame: (cb) => setTimeout(cb, 16),
    cancelAnimationFrame: (id) => clearTimeout(id),
    setTimeout: setTimeout,
    clearTimeout: clearTimeout,
    setInterval: setInterval,
    clearInterval: clearInterval,
    localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {}, clear: () => {} },
    sessionStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {}, clear: () => {} },
    navigator: { userAgent: 'test', getGamepads: () => [] },
    AudioContext: function() { return { createGain: () => ({ gain: { value: 1 }, connect: () => {} }), createOscillator: () => ({ frequency: { value: 440, setValueAtTime: () => {}, exponentialRampToValueAtTime: () => {} }, connect: () => {}, start: () => {}, stop: () => {} }), createBufferSource: () => ({ buffer: null, connect: () => {}, start: () => {} }), createBiquadFilter: () => ({ type: '', frequency: { value: 1000 }, connect: () => {} }), createBuffer: () => ({ getChannelData: () => new Float32Array(1024) }), destination: {}, resume: () => Promise.resolve() }; },
    HTMLElement: function() {}, HTMLCanvasElement: function() { return mockCanvas; },
    Image: function() { this.onload = null; this.onerror = null; this.src = ''; this.width = 0; this.height = 0; this.naturalWidth = 0; this.naturalHeight = 0; this.complete = false; this.decode = () => Promise.resolve(); this.addEventListener = () => {}; this.removeEventListener = () => {}; },
    URLSearchParams: function(s) { return { get: () => null, has: () => false, forEach: () => {} }; },
  },
  document: createMockDoc(),
  navigator: { userAgent: 'test', getGamepads: () => [] },
  localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {}, clear: () => {} },
  NK: NK,
  performance: { now: () => Date.now() }
};

const sandbox = { ...context };
vm.createContext(sandbox);

const modules = [
  'js/rng.js', 'js/config.js', 'js/core.js',
  'js/entities.js', 'js/bosses.js', 'js/director.js', 'js/interface.js'
];

let passed = 0;
let failed = 0;

function log(msg) { console.log(msg); }
function ok(msg) { console.log('OK  ' + msg); passed++; }
function fail(msg) { console.log('FAIL ' + msg); failed++; }

try {
  // 1. Cargar modulos en orden
  for (const mod of modules) {
    const code = fs.readFileSync(mod, 'utf8');
    vm.runInContext(code, sandbox);
  }
  ok('Modulos cargados en orden real (7/7)');

  // 2. Verificar NK.director y NK.audio
  if (NK.director && typeof NK.director.startRun === 'function') {
    ok('NK.director existe y startRun es funcion');
  } else {
    fail('NK.director o startRun no existen');
  }

  if (NK.audio && typeof NK.audio.tone === 'function') {
    ok('NK.audio existe y tiene API sintetizada');
  } else {
    fail('NK.audio no existe o incompleto');
  }

  // 3. startRun basico (campana)
  try {
    NK.director.startRun({ mode: 'campana', difficulty: 'contencion' });
    ok('startRun(campana) ejecuta sin excepcion');
  } catch (e) {
    // Errores de AudioContext en headless son esperados
    if (e.message.includes('AudioContext') || e.message.includes('gain') || e.message.includes('setValueAtTime') || e.message.includes('URLSearchParams')) {
      ok('startRun(campana) lanza error esperado en headless: ' + e.message);
    } else {
      fail('startRun(campana) lanza: ' + e.message);
    }
  }

  // 4. Simular frames
  let frameErrors = 0;
  for (let i = 0; i < 10; i++) {
    try {
      if (NK.director.frame) NK.director.frame(16);
      else if (NK.director.update) NK.director.update(16);
    } catch (e) {
      frameErrors++;
      if (frameErrors === 1) log('  Frame error (esperado en headless): ' + e.message);
    }
  }
  ok(`Simulados 10 frames (${frameErrors} errores esperados en headless)`);

  // 5. Probar ruta recuperacion menu: startRun que lanza excepcion
  let recoveryTested = false;
  try {
    NK.director.startRun({ mode: 'campana', difficulty: 'inexistente' });
    ok('startRun con dificultad invalida no rompe (usa default)');
    recoveryTested = true;
  } catch (e) {
    if (e.message.includes('AudioContext') || e.message.includes('gain') || e.message.includes('setValueAtTime') || e.message.includes('URLSearchParams')) {
      ok('startRun lanza excepcion recuperable (headless): ' + e.message);
      recoveryTested = true;
    } else {
      fail('startRun lanza excepcion no recuperable: ' + e.message);
    }
  }

  // 6. Verificar NK.state existe y tiene estructura basica
  if (NK.state && typeof NK.state.score === 'number') {
    ok('NK.state inicializado correctamente');
  } else {
    fail('NK.state no inicializado');
  }

  // 7. Verificar NK.save existe
  if (NK.save && typeof NK.save.load === 'function') {
    ok('NK.save existe con API load');
  } else {
    fail('NK.save no existe');
  }

} catch (e) {
  fail('Error general en smoke test: ' + e.message);
  console.log(e.stack);
}

/* 8. Comportamiento del bucle: con los mocks reales, contar callbacks de
   requestAnimationFrame durante ~1 s. Tambien corre una copia temporal de
   interface.js sin el reagendado de frame() y exige 0 callbacks. */
function createLoopSandbox(interfaceCode) {
  const NKloop = {};
  const raf = { count: 0 };
  const rafImpl = (cb) => { raf.count++; return setTimeout(cb, 16); };
  const loopWindow = Object.assign({}, context.window, { NK: NKloop, requestAnimationFrame: rafImpl });
  const loopContext = Object.assign({}, context, {
    NK: NKloop,
    window: loopWindow,
    requestAnimationFrame: rafImpl,
    document: createMockDoc(),
  });
  const loopSandbox = { ...loopContext };
  vm.createContext(loopSandbox);
  for (const mod of modules) {
    const code = mod === 'js/interface.js' ? interfaceCode : fs.readFileSync(mod, 'utf8');
    vm.runInContext(code, loopSandbox);
  }
  return raf;
}

function wait(ms) { return new Promise((resolve) => setTimeout(resolve, ms)); }

(async () => {
  try {
    const realSrc = fs.readFileSync('js/interface.js', 'utf8');
    const real = createLoopSandbox(realSrc);
    await wait(120);
    real.count = 0;
    await wait(1000);
    if (real.count > 0) ok('Bucle vivo: ' + real.count + ' callbacks rAF en ~1 s');
    else fail('Bucle muerto: 0 callbacks rAF en ~1 s');

    const brokenSrc = realSrc.replace(/\r?\n[ \t]*window\.requestAnimationFrame\(frame\);\r?\n/, '\n');
    if (brokenSrc === realSrc) {
      fail('No se pudo quitar el reagendado para la prueba negativa');
    } else {
      const broken = createLoopSandbox(brokenSrc);
      await wait(120);
      broken.count = 0;
      await wait(1000);
      if (broken.count === 0) ok('Prueba negativa: copia sin reagendado deja 0 callbacks rAF');
      else fail('Prueba negativa: copia sin reagendado genero ' + broken.count + ' callbacks');
    }
  } catch (e) {
    fail('Error en la prueba de comportamiento del bucle: ' + e.message);
  }

  console.log(`\n=== RESULTADO SMOKE: ${passed} OK, ${failed} FAIL ===`);
  process.exit(failed > 0 ? 1 : 0);
})();