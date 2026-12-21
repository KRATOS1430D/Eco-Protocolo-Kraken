/* ============================================================
   Puente entre el juego (window.NK) y el renderer PixiJS.

   - Solo se activa con ?renderer=webgl.
   - Si WebGL no inicializa, deja Canvas 2D como respaldo.
   - No conoce reglas de juego: lee el estado ya calculado y lo
     entrega al renderer tipado de pixiRenderer.ts.
   - Pasada unica: un frame -> un renderer.render().
   ============================================================ */
import {
  createPixiArenaRenderer,
  type ArenaRenderer,
  type AtmosphereView,
  type CalibrationLineView,
  type HazardLayerView,
  type ProjectileAtlasView,
  type ProjectileView,
} from './pixiRenderer';

type GameState = Record<string, any>;

interface PixiRenderApi {
  active: boolean;
  frame(state: GameState, nodeKey: string): void;
  stats(): Record<string, number>;
}

const NK: any = (window.NK = window.NK || {});
const lastStats: Record<string, number> = {
  atmosphere: 0, stars: 0, edges: 0, background: 0, denied: 0, particles: 0,
  pickups: 0, enemies: 0, boss: 0, guardian: 0, player: 0, playerBullets: 0,
  effects: 0, popups: 0, flash: 0, bossPointer: 0, tells: 0, weakPoint: 0,
  lines: 0, safeLines: 0, drain: 0, capacitor: 0, beams: 0, projectiles: 0,
};
const api: PixiRenderApi = {
  active: false,
  frame: () => {},
  stats: () => ({ ...lastStats }),
};
NK.pixiRender = api;

if (new URLSearchParams(location.search).get('renderer') === 'webgl') void init();

async function init(): Promise<void> {
  const renderer = await createPixiArenaRenderer();
  if (!renderer) return;
  NK.pixiArenaRenderer = renderer;
  mount(renderer.canvas);
  api.active = true;
  api.frame = (state, nodeKey) => drawArenaFrame(renderer, state, nodeKey);
  window.addEventListener('resize', () => {
    if (NK.state) renderer.resize(NK.state.W, NK.state.H);
    syncRect(renderer.canvas);
  });
}

/* El canvas Pixi se muestra en pantalla con el mismo rect que la arena. El
   canvas 2D se oculta (visibility) pero conserva su caja para medir el rect. */
function mount(canvas: HTMLCanvasElement): void {
  const game = document.getElementById('game');
  if (!game || !game.parentElement) return;
  canvas.className = 'pixi-arena-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.pointerEvents = 'none';
  game.parentElement.insertBefore(canvas, game.nextSibling);
  game.style.visibility = 'hidden';
  syncRect(canvas);
}

function syncRect(canvas: HTMLCanvasElement): void {
  const game = document.getElementById('game');
  if (!game) return;
  const rect = game.getBoundingClientRect();
  const style = getComputedStyle(game);
  canvas.style.position = 'fixed';
  canvas.style.left = rect.left + 'px';
  canvas.style.top = rect.top + 'px';
  canvas.style.width = rect.width + 'px';
  canvas.style.height = rect.height + 'px';
  canvas.style.zIndex = style.zIndex === 'auto' ? '0' : style.zIndex;
  canvas.style.opacity = '1';
}

function drawArenaFrame(renderer: ArenaRenderer, state: GameState, nodeKey: string): void {
  renderer.resize(state.W, state.H);
  const helpers = NK.render || {};
  const atmosphere = atmosphereView(state, nodeKey, helpers);
  const environment = helpers.environmentView
    ? helpers.environmentView(state)
    : { stars: [], edges: true, background: null, backgroundKey: '', deniedLanes: null, deniedPulse: 0 };
  const particles = helpers.ambientParticleDataFor ? helpers.ambientParticleDataFor(state) : null;
  const hazards = hazardFrame(state);
  const projectiles = projectileFrame(state, helpers);
  const pickups = helpers.pickupViews ? helpers.pickupViews(state) : [];
  const enemies = (state.enemies || []).map((enemy: any) => {
    const cfg = (NK.ENEMY_TYPES || {})[enemy.type] || {};
    return {
      x: enemy.x,
      y: enemy.y,
      r: enemy.r || 8,
      rotation: enemy.rot || 0,
      color: enemy.elite ? '#d19a62' : (cfg.color || '#78869a'),
      alpha: 1,
      hpRatio: enemy.maxHp > 1 ? Math.max(0, Math.min(1, (enemy.hp || 0) / enemy.maxHp)) : 1,
    };
  });
  const boss = state.boss && helpers.bossAtlasFrame ? helpers.bossAtlasFrame(state.boss, state.boss.r) : null;
  const guardian = state.miniboss && helpers.guardianAtlasFrame ? helpers.guardianAtlasFrame(state.miniboss) : null;
  const player = helpers.playerShipView ? helpers.playerShipView(state) : null;
  const playerBullets = helpers.playerBulletViews ? helpers.playerBulletViews(state) : [];
  const extra = helpers.playerExtraView ? helpers.playerExtraView(state) : { engine: false, scars: 0 };
  const effects = helpers.fxViews ? helpers.fxViews(state) : [];
  const popups = helpers.fxPopupViews ? helpers.fxPopupViews(state) : [];
  const flashAlpha = helpers.flashAlphaView ? helpers.flashAlphaView(state) : 0;
  const bossPointerX = helpers.bossPointerX ? helpers.bossPointerX(state) : null;

  lastStats.atmosphere = atmosphere ? 1 : 0;
  lastStats.stars = environment.stars.length;
  lastStats.edges = environment.edges ? 1 : 0;
  lastStats.background = environment.background ? 1 : 0;
  lastStats.denied = environment.deniedLanes ? environment.deniedLanes.length : 0;
  lastStats.particles = particles ? particles.items.length : 0;
  lastStats.pickups = pickups.length;
  lastStats.enemies = enemies.length;
  lastStats.boss = boss ? 1 : 0;
  lastStats.guardian = guardian ? 1 : 0;
  lastStats.player = player ? 1 : 0;
  lastStats.playerBullets = playerBullets.length;
  lastStats.effects = effects.length;
  lastStats.popups = popups.length;
  lastStats.flash = flashAlpha > 0 ? 1 : 0;
  lastStats.bossPointer = bossPointerX !== null ? 1 : 0;
  lastStats.tells = (boss && boss.tell ? 1 : 0) + (guardian && guardian.tell ? 1 : 0);
  lastStats.weakPoint = boss && boss.weakPoint ? 1 : 0;
  lastStats.lines = hazards.lines.length;
  lastStats.safeLines = hazards.lines.filter((line) => !line.willFire && line.time < line.charge).length;
  lastStats.drain = hazards.drain ? 1 : 0;
  lastStats.capacitor = hazards.capacitor ? 1 : 0;
  lastStats.beams = hazards.beams.length;
  lastStats.projectiles = projectiles ? projectiles.projectiles.length : 0;

  renderer.renderArena({
    environment, atmosphere, particles, hazards, projectiles, pickups, enemies,
    boss, guardian, player, playerBullets,
    engine: extra.engine, scars: extra.scars,
    effects, popups, flashAlpha, bossPointerX,
  });
}

function atmosphereView(state: GameState, nodeKey: string, helpers: any): AtmosphereView | null {
  const entry = helpers.atmosphereEntry ? helpers.atmosphereEntry(nodeKey) : null;
  const image: HTMLImageElement | null = entry && helpers.combatVistaImage
    ? helpers.combatVistaImage(nodeKey)
    : null;
  const decor = helpers.environmentDecor
    ? helpers.environmentDecor(state)
    : { off: false, reduced: false, textureScale: 1 };
  if (!entry || !image || !image.complete || !image.naturalWidth || decor.off || decor.reduced) return null;
  const atmo = NK.ATMOSFERA_COMBATE || {};
  const alpha = Math.max(.06, Math.min(.10, Number(atmo.opacity) || .08)) * (decor.textureScale || 1);
  const driftSpeed = (Number(atmo.scrollSpeedPxPerSec) || 12) * .25;
  const drift = ((state.time || 0) * driftSpeed) % Math.max(1, state.H * .08);
  const scale = Math.max(state.W / image.naturalWidth, state.H / image.naturalHeight) * 1.08;
  return {
    image,
    alpha,
    x: (state.W - image.naturalWidth * scale) / 2,
    y: (state.H - image.naturalHeight * scale) / 2 - drift,
    width: image.naturalWidth * scale,
    height: image.naturalHeight * scale,
  };
}

function projectileFrame(state: GameState, helpers: any): ProjectileAtlasView | null {
  const image: HTMLImageElement | undefined = helpers.spriteAtlases
    ? helpers.spriteAtlases.projectiles
    : undefined;
  const cells: Record<string, { col: number; row: number }> = helpers.projectileCells || {};
  if (!image || !image.complete || !image.naturalWidth) return null;
  const projectiles: ProjectileView[] = [];
  for (const bullet of state.enemyBullets || []) {
    if (!bullet || !bullet.family || !cells[bullet.family]) continue;
    // Fuera de pantalla no se dibuja: mismo resultado, menos sprites.
    if (bullet.x < -32 || bullet.x > state.W + 32 || bullet.y < -32 || bullet.y > state.H + 32) continue;
    projectiles.push({
      x: bullet.x, y: bullet.y, vx: bullet.vx || 0, vy: bullet.vy || 0,
      r: bullet.r || 4, family: bullet.family,
    });
  }
  return {
    image, columns: 8, rows: 2, cellWidth: 32, cellHeight: 32, cells,
    rotating: Array.from(helpers.rotatingProjectileFamilies || []),
    projectiles,
  };
}

function hazardFrame(state: GameState): HazardLayerView {
  const lines: CalibrationLineView[] = (state.calibrationLines || []).map((line: any) => ({
    x: line.x, y: line.y, angle: line.angle, length: line.length, width: line.width,
    endX: line.endX, endY: line.endY, time: line.time, charge: line.charge,
    life: line.life, willFire: !!line.willFire,
  }));
  const boss = state.boss;
  const segments = boss && NK.bosses && NK.bosses.capacitorSegments
    ? NK.bosses.capacitorSegments(boss)
    : null;
  const drain = boss && boss.drainTimer > 0
    ? {
      x: boss.x,
      y: boss.y,
      radius: NK.bosses && NK.bosses.carroneroFieldRadius ? NK.bosses.carroneroFieldRadius(boss) : 480,
    }
    : null;
  const capacitor = boss && segments && segments.count
    ? {
      x: boss.x, y: boss.y, radius: (boss.r || 60) + 16,
      count: segments.count, lit: segments.lit, exposed: !!segments.exposed,
    }
    : null;
  const beams = (state.bossBeams || []).map((beam: any) => ({
    x: beam.x, width: beam.width, time: beam.time,
    charge: beam.charge, active: beam.active, life: beam.life,
  }));
  return { lines, drain, capacitor, beams };
}
