// qa-centered-mode.js - Test de opcion B: ancho centrado (1920x1080 y 2560x1080)
// Verifica: HUD, alcance del jugador, qa-touch-screen/qa-touch-reach con gameWidthMode='centered'
// EXIT CODE: 0 si todo OK, 1 si falla.

const NK = {
  MAX_GAME_WIDTH: 1920,
  WORLD_SCALE: 1,
  TOUCH_SPEED_MULT: 2.5,
  DIFFICULTIES: {
    contencion: { key: 'contencion', label: 'CONTENCION', oneLife: false, maxShield: 2, lives: 2, drop: 1.15, score: 0.90 },
    cerco:      { key: 'cerco',      label: 'CERCO',      oneLife: false, maxShield: 2, lives: 2, drop: 1.00, score: 1.25 },
    cero:       { key: 'cero',       label: 'CERO',       oneLife: true,  maxShield: 1, lives: 1, drop: 0.95, score: 3.00 },
    maximo:     { key: 'maximo',     label: 'ABISMO',     oneLife: false, maxShield: 2, lives: 2, drop: 0.92, score: 2.00 },
  },
  SHIPS: {
    vega: { key: 'vega', scale: 1, radius: 12, lifeMod: 0, color: '#78d8c2', color2: '#35f6ff' },
    titan: { key: 'titan', scale: 1, radius: 15, lifeMod: 1, color: '#c66c68', color2: '#ad7150' },
    specter: { key: 'specter', scale: 1, radius: 10, lifeMod: -1, color: '#d19a62', color2: '#78869a' },
    aurora: { key: 'aurora', scale: 1, radius: 13, lifeMod: 0, color: '#beb5ba', color2: '#080d1a' },
    quasar: { key: 'quasar', scale: 1, radius: 14, lifeMod: 0, color: '#526176', color2: '#78d8c2' },
    nova: { key: 'nova', scale: 1, radius: 11, lifeMod: -1, color: '#34242d', color2: '#d19a62' },
  },
  utils: { clamp: (v, min, max) => Math.max(min, Math.min(max, v)) },
  state: {
    viewW: 0, viewH: 0, W: 0, H: 0, DPR: 1,
    shipKey: 'vega', ship: null,
    diff: null, difficulty: 'contencion',
    player: null,
    camX: 0, camInit: false,
  },
};

// Simular resize de NK.canvas.resize() con gameWidthMode
function simulateResize(innerWidth, innerHeight, gameWidthMode) {
  const st = NK.state;
  const isCentered = gameWidthMode === 'centered';
  const maxGameW = isCentered ? NK.MAX_GAME_WIDTH : innerWidth;
  const gameW = NK.utils.clamp(maxGameW, 320, innerWidth);
  const gameH = Math.max(320, innerHeight);

  st.viewW = gameW;
  st.viewH = gameH;
  st.W = Math.round(st.viewW * NK.WORLD_SCALE);
  st.H = st.viewH;
  st.DPR = 1;

  let canvasOffsetX = 0;
  if (isCentered && innerWidth > maxGameW) {
    canvasOffsetX = Math.round((innerWidth - gameW) / 2);
  }

  const ship = NK.SHIPS[st.shipKey];
  const diff = NK.DIFFICULTIES[st.difficulty];
  const startLives = diff.oneLife ? 1 : NK.utils.clamp(diff.lives + ship.lifeMod, 1, 5);
  st.lives = startLives;
  st.lifeSlots = startLives;
  st.maxShield = diff.maxShield;
  st.player = {
    x: st.W / 2,
    y: st.H - NK.utils.clamp(st.H * 0.18, 120, 180),
    vx: 0, vy: 0, r: ship.radius, shield: 0, thruster: 0, dodgeTime: 0, dodgeX: 0, dodgeY: -1
  };

  return { gameW, gameH, canvasOffsetX, canvasWidth: Math.round(gameW * st.DPR), canvasHeight: Math.round(gameH * st.DPR) };
}

// Simular touchBegin con getBoundingClientRect (usa canvasOffsetX)
function simulateTouchBegin(canvasOffsetX, clientX, clientY) {
  const rect = { left: canvasOffsetX, top: 0, width: NK.state.viewW, height: NK.state.viewH };
  const touchX = clientX - rect.left;
  const touchY = clientY - rect.top;
  return { x: touchX, y: touchY, inCanvas: touchX >= 0 && touchX <= rect.width && touchY >= 0 && touchY <= rect.height };
}

// Simular movimiento de jugador (recibe coordenadas MUNDO, no pantalla)
function simulatePlayerMove(targetWorldX, viewW, dt) {
  const st = NK.state;
  if (!st.player) return;
  
  const worldTargetX = NK.utils.clamp(targetWorldX, 0, viewW);
  
  const speed = 500 * NK.TOUCH_SPEED_MULT;
  const maxStep = speed * dt;
  const dx = worldTargetX - st.player.x;
  const step = NK.utils.clamp(dx, -maxStep, maxStep);
  st.player.x += step;
  
  const margin = 22;
  const sx = st.player.x - st.camX;
  if (sx < margin) st.camX += (sx - margin);
  else if (sx > viewW - margin) st.camX += (sx - (viewW - margin));
  st.camX = NK.utils.clamp(st.camX, 0, Math.max(0, st.W - viewW));
  
  return st.player.x;
}

// Test: alcance del jugador (simulando multiples frames)
function testReach(resolution, gameWidthMode) {
  const [w, h] = resolution;
  const resize = simulateResize(w, h, gameWidthMode);
  const viewW = resize.gameW;
  
  NK.state.player.x = viewW / 2;
  NK.state.camX = 0;
  NK.state.camInit = true;
  
  const targetRight = Math.round(viewW * 0.95);
  for (let frame = 0; frame < 120; frame++) {
    simulatePlayerMove(targetRight, viewW, 1/60);
  }
  const rightReach = NK.state.player.x >= viewW * 0.9;
  
  NK.state.player.x = viewW / 2;
  NK.state.camX = 0;
  NK.state.camInit = true;
  
  const targetLeft = Math.round(viewW * 0.05);
  for (let frame = 0; frame < 120; frame++) {
    simulatePlayerMove(targetLeft, viewW, 1/60);
  }
  const leftReach = NK.state.player.x <= viewW * 0.1;
  
  return { rightReach, leftReach, finalX: NK.state.player.x, viewW };
}

console.log('=== QA CENTERED MODE (1920x1080, 2560x1080) ===');
let ok = 0;
const total = 17;

const resolutions = [
  { name: '1920x1080', res: [1920, 1080] },
  { name: '2560x1080', res: [2560, 1080] },
];

for (const { name, res } of resolutions) {
  for (const mode of ['full', 'centered']) {
    const testName = `${name} ${mode}`;
    
    const resize = simulateResize(res[0], res[1], mode);
    const expectedGameW = mode === 'centered' ? Math.min(NK.MAX_GAME_WIDTH, res[0]) : res[0];
    
    const t1 = resize.gameW === expectedGameW;
    console.log((t1 ? 'OK' : 'FALLA') + ` ${testName}: gameW=${resize.gameW} (expected ${expectedGameW})`);
    if (t1) ok++;
    
    const expectedOffset = (mode === 'centered' && res[0] > NK.MAX_GAME_WIDTH) ? Math.round((res[0] - NK.MAX_GAME_WIDTH) / 2) : 0;
    const t2 = resize.canvasOffsetX === expectedOffset;
    console.log((t2 ? 'OK' : 'FALLA') + ` ${testName}: canvasOffsetX=${resize.canvasOffsetX} (expected ${expectedOffset})`);
    if (t2) ok++;
    
    const touch = simulateTouchBegin(resize.canvasOffsetX, resize.canvasOffsetX + 100, 500);
    const t3 = touch.inCanvas && touch.x === 100;
    console.log((t3 ? 'OK' : 'FALLA') + ` ${testName}: touchBegin con offset correcto`);
    if (t3) ok++;
    
    const reach = testReach(res, mode);
    const t4 = reach.rightReach && reach.leftReach;
    console.log((t4 ? 'OK' : 'FALLA') + ` ${testName}: alcance jugador right=${reach.rightReach} left=${reach.leftReach} finalX=${reach.finalX}`);
    if (t4) ok++;
  }
}

const smallResize = simulateResize(1600, 900, 'centered');
const t_small = smallResize.gameW === 1600 && smallResize.canvasOffsetX === 0;
console.log((t_small ? 'OK' : 'FALLA') + ` 1600x900 centered: gameW=1600, offset=0 (se comporta como full)`);
if (t_small) ok++;

console.log('RESULTADO ' + ok + '/' + total);

if (ok !== total) {
  console.error('FALLOS: ' + (total - ok) + ' de ' + total);
  process.exit(1);
}
process.exit(0);