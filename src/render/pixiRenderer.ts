/* ============================================================
   Renderer PixiJS (WebGL) aislado de la logica de juego.

   Fase 2: dibuja solo las capas migradas (atmosfera del Nodo y
   atlas de proyectiles). La logica sigue viviendo en js/ y este
   modulo no la lee ni la modifica: recibe una vista ya resuelta.

   El arbol de 8 capas queda preparado para la Opcion B (puerto
   completo). Hoy solo atmosphere y projectiles reciben contenido;
   las demas se limpian sin dibujar para no alterar el z-order.
   ============================================================ */
import { Application, Container, Graphics, Rectangle, Sprite, Text, Texture } from 'pixi.js';

/** Imagen a pantalla completa con alfa y desplazamiento vertical lento. */
export interface AtmosphereView {
  image: HTMLImageElement;
  alpha: number;
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Proyectil ya resuelto por la capa JS (mismos datos que usa el hitbox). */
export interface ProjectileView {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  family: string;
  color?: string;
}

/** Onda expansiva aditiva ya resuelta. */
export interface WaveView {
  x: number;
  y: number;
  radius: number;
  alpha: number;
  color: string;
}

/** Atlas canon de proyectiles (8x2 celdas de 32 px) y proyectiles activos. */
export interface ProjectileAtlasView {
  image: HTMLImageElement;
  columns: number;
  rows: number;
  cellWidth: number;
  cellHeight: number;
  cells: Record<string, { col: number; row: number }>;
  rotating: string[];
  projectiles: ProjectileView[];
}

/** Particula ambiental ya resuelta (misma matematica que el Canvas 2D). */
export interface ParticleView {
  x: number;
  y: number;
  alpha: number;
  size: number;
}

/** Capa de particulas: forma compartida y lista de posiciones. */
export interface ParticleLayerView {
  shape: string;
  color: string;
  items: ParticleView[];
}

/** Enemigo menor, capsula o fragmento ya resuelto. */
export interface EnemyView {
  x: number;
  y: number;
  r: number;
  rotation: number;
  color: string;
  alpha: number;
  hpRatio: number;
}

/** Celda de un atlas 4x4 (jefe o guardian) ya resuelta. */
export interface AtlasSpriteView {
  image: HTMLImageElement;
  col: number;
  row: number;
  columns: number;
  rows: number;
  x: number;
  y: number;
  width: number;
  height: number;
  alpha: number;
  rotation?: number;
  enraged?: boolean;
  weakPoint?: { x: number; y: number } | null;
  shield?: number;
  focus?: boolean;
  tint?: number;
  tell?: TellView | null;
}

/** Aviso de jefe/guardian ya resuelto. */
export interface TellView {
  type: string;
  x: number;
  y: number;
  progress: number;
  targetX: number | null;
  targetY: number | null;
  points: Array<{ x: number; y: number }> | null;
}

/** Popup corto de texto (dano, puntos, graze). */
export interface PopupView {
  x: number;
  y: number;
  text: string;
  alpha: number;
  weak: boolean;
}

/** Estrella del campo de fondo. */
export interface StarView {
  x: number;
  y: number;
  size: number;
  alpha: number;
  color: string;
}

/** Entorno de la arena: estrellas y marcos laterales. */
export interface EnvironmentView {
  stars: StarView[];
  edges: boolean;
  background: HTMLCanvasElement | null;
  backgroundKey: string;
  deniedLanes: number[] | null;
  deniedPulse: number;
}

/** Recogible/powerup visible. */
export interface PickupView {
  x: number;
  y: number;
  r: number;
  color: string;
  kind: string;
}

/** Bala del jugador. */
export interface PlayerBulletView {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  color: string;
  homing: boolean;
  pierce: number;
  wide: boolean;
}

/** Linea de calibracion de FORJA ya resuelta. */
export interface CalibrationLineView {
  x: number;
  y: number;
  angle: number;
  length: number;
  width: number;
  endX: number;
  endY: number;
  time: number;
  charge: number;
  life: number;
  willFire: boolean;
}

/** Campo de drenaje de CARROÑERO. */
export interface DrainView {
  x: number;
  y: number;
  radius: number;
}

/** Anillo/arcos del capacitor de CARROÑERO. */
export interface CapacitorView {
  x: number;
  y: number;
  radius: number;
  count: number;
  lit: number;
  exposed: boolean;
}

/** Haz activo de jefe o guardian. */
export interface BossBeamView {
  x: number;
  width: number;
  time: number;
  charge: number;
  active: number;
  life: number;
}

/** Frame completo de la arena para la pasada unica WebGL. */
export interface ArenaFrameView extends ArenaActorsView {
  atmosphere: AtmosphereView | null;
  hazards: HazardLayerView;
  projectiles: ProjectileAtlasView | null;
  enemySprites: AtlasSpriteView[];
  pickupSprites: AtlasSpriteView[];
  waves: WaveView[];
  shake: number;
  /** 0 = sin halos, 1 = todos, 2+ = uno de cada N. */
  glowStep: number;
}

/** Contenido de la capa hazards. */
export interface HazardLayerView {
  lines: CalibrationLineView[];
  drain: DrainView | null;
  capacitor: CapacitorView | null;
  beams: BossBeamView[];
}

/** Contenido de las capas particlesBg, enemies y bossGuardian. */
export interface ArenaActorsView {
  environment: EnvironmentView;
  particles: ParticleLayerView | null;
  pickups: PickupView[];
  enemies: EnemyView[];
  boss: AtlasSpriteView | null;
  guardian: AtlasSpriteView | null;
  player: AtlasSpriteView | null;
  playerBullets: PlayerBulletView[];
  engine: boolean;
  scars: number;
  effects: AtlasSpriteView[];
  popups: PopupView[];
  flashAlpha: number;
  bossPointerX: number | null;
}

/** Contrato minimo que expone el renderer al resto del juego. */
export interface ArenaRenderer {
  readonly kind: 'webgl';
  readonly canvas: HTMLCanvasElement;
  resize(width: number, height: number): void;
  renderAtmosphere(view: AtmosphereView | null): HTMLCanvasElement;
  renderProjectiles(view: ProjectileAtlasView | null): HTMLCanvasElement;
  renderActors(view: ArenaActorsView): HTMLCanvasElement;
  renderHazards(view: HazardLayerView): HTMLCanvasElement;
  /** Pasada unica: llena las 8 capas y hace un solo renderer.render(). */
  renderArena(view: ArenaFrameView): void;
  destroy(): void;
}

/** Nombres y orden real de las capas de la arena. */
export type ArenaLayerName =
  | 'atmosphere'
  | 'particlesBg'
  | 'hazards'
  | 'projectiles'
  | 'enemies'
  | 'bossGuardian'
  | 'playerEco'
  | 'fx';

/** Familias con estela direccional en la pasada unica. */
const TRAIL_FAMILIES = new Set([
  'aguja_presagio',
  'dardo_vigia',
  'esquirla_cancerbero',
  'pulso_crisol',
  'escoria_forja',
]);

const ARENA_LAYER_ORDER: readonly ArenaLayerName[] = [
  'atmosphere',
  'particlesBg',
  'hazards',
  'projectiles',
  'enemies',
  'bossGuardian',
  'playerEco',
  'fx',
];

/** Contenedor con pooling de sprites: no se asigna un Sprite por frame. */
class SpriteLayer {
  readonly container = new Container();
  private readonly pool: Sprite[] = [];
  private used = 0;

  constructor() {
    this.container.label = 'layer';
  }

  begin(): void {
    this.container.removeChildren();
    this.used = 0;
  }

  take(): Sprite {
    let sprite = this.pool[this.used];
    if (!sprite) {
      sprite = new Sprite();
      this.pool.push(sprite);
    }
    this.used += 1;
    this.container.addChild(sprite);
    return sprite;
  }

  get count(): number {
    return this.used;
  }
}

class PixiArenaRenderer implements ArenaRenderer {
  readonly kind = 'webgl' as const;
  private readonly app: Application;
  private readonly layers = {} as Record<ArenaLayerName, SpriteLayer>;
  private readonly images = new Map<HTMLImageElement, Texture>();
  private readonly families = new Map<string, Texture>();
  private readonly cells = new Map<string, Texture>();
  private readonly imageIds = new WeakMap<HTMLImageElement, number>();
  private readonly particlePool: Graphics[] = [];
  private readonly enemyPool: Graphics[] = [];
  private readonly furyPool: Graphics[] = [];
  private readonly hazardPool: Graphics[] = [];
  private readonly playerPool: Graphics[] = [];
  private readonly envPool: Graphics[] = [];
  private readonly texts: Text[] = [];
  private readonly hazardTexts: Text[] = [];
  private bgTexture: Texture | null = null;
  private bgKey = '';
  private glowTexture: Texture | null = null;
  private glowStep = 1;
  private imageIdSeq = 0;
  private width = 1;
  private height = 1;

  constructor(app: Application) {
    this.app = app;
    for (const name of ARENA_LAYER_ORDER) {
      const layer = new SpriteLayer();
      layer.container.label = name;
      this.layers[name] = layer;
      app.stage.addChild(layer.container);
    }
  }

  get canvas(): HTMLCanvasElement {
    return this.app.canvas as HTMLCanvasElement;
  }

  resize(width: number, height: number): void {
    const w = Math.max(1, Math.round(width));
    const h = Math.max(1, Math.round(height));
    if (w === this.width && h === this.height) return;
    this.width = w;
    this.height = h;
    this.app.renderer.resize(w, h);
  }

  renderAtmosphere(view: AtmosphereView | null): HTMLCanvasElement {
    this.clearAll();
    const layer = this.layers.atmosphere;
    layer.begin();
    if (view) {
      const sprite = layer.take();
      sprite.texture = this.imageTexture(view.image);
      sprite.position.set(view.x, view.y);
      sprite.width = view.width;
      sprite.height = view.height;
      sprite.alpha = view.alpha;
      sprite.rotation = 0;
    }
    return this.present();
  }

  renderProjectiles(view: ProjectileAtlasView | null): HTMLCanvasElement {
    this.clearAll();
    const layer = this.layers.projectiles;
    layer.begin();
    if (view) {
      const rotating = new Set(view.rotating);
      const atlas = this.imageTexture(view.image);
      for (const bullet of view.projectiles) {
        const cell = view.cells[bullet.family];
        if (!cell) continue;
        const sprite = layer.take();
        sprite.texture = this.familyTexture(atlas, bullet.family, cell, view);
        sprite.anchor.set(0.5);
        sprite.position.set(bullet.x, bullet.y);
        const size = Math.max(14, bullet.r * 4.2);
        sprite.width = size;
        sprite.height = size;
        sprite.alpha = 1;
        sprite.rotation = rotating.has(bullet.family) ? Math.atan2(bullet.vy, bullet.vx) : 0;
      }
    }
    return this.present();
  }

  renderActors(view: ArenaActorsView): HTMLCanvasElement {
    this.clearAll();
    this.drawEnvironment(view.environment, null);
    this.drawParticles(view.particles);
    this.drawPickups(view.pickups);
    this.drawEnemies(view.enemies);
    this.drawAtlas(view.guardian);
    this.drawAtlas(view.boss);
    this.drawPlayerBullets(view.playerBullets);
    this.drawPlayer(view.player, view.engine, view.scars);
    this.drawEffects(view.effects);
    this.drawPopups(view.popups);
    this.drawFlash(view.flashAlpha);
    this.drawBossPointer(view.bossPointerX);
    return this.present();
  }

  renderHazards(view: HazardLayerView): HTMLCanvasElement {
    this.clearAll();
    this.drawHazards(view);
    return this.present();
  }

  destroy(): void {
    this.app.destroy(true, { children: true });
  }

  private drawHazards(view: HazardLayerView): void {
    const layer = this.layers.hazards;
    if (view.lines.length) {
      const g = this.takeGraphics(layer.container, this.hazardPool);
      let textIndex = 0;
      for (const line of view.lines) {
        const dx = line.endX - line.x;
        const dy = line.endY - line.y;
        const len = Math.hypot(dx, dy) || 1;
        const ux = dx / len;
        const uy = dy / len;
        const px = -uy;
        const py = ux;
        // Carril seguro: banda menta, bordes discontinuos, chevron y SEGURO.
        if (!line.willFire && line.time < line.charge) {
          const half = Math.max(66, line.width * 5) / 2;
          g.poly([
            line.x + px * half, line.y + py * half,
            line.endX + px * half, line.endY + py * half,
            line.endX - px * half, line.endY - py * half,
            line.x - px * half, line.y - py * half,
          ]);
          g.fill({ color: '#78d8c2', alpha: .14 });
          for (let d = 0; d < len; d += 16) {
            const e = Math.min(len, d + 7);
            g.moveTo(line.x + ux * d + px * half, line.y + uy * d + py * half);
            g.lineTo(line.x + ux * e + px * half, line.y + uy * e + py * half);
            g.moveTo(line.x + ux * d - px * half, line.y + uy * d - py * half);
            g.lineTo(line.x + ux * e - px * half, line.y + uy * e - py * half);
          }
          g.stroke({ color: '#78d8c2', width: 1.5, alpha: .3 });
          const cy = Math.min(len - 26, this.height * .72);
          const bx = line.x + ux * cy;
          const by = line.y + uy * cy;
          g.poly([
            bx - px * 12 + ux * 10, by - py * 12 + uy * 10,
            bx, by,
            bx + px * 12 + ux * 10, by + py * 12 + uy * 10,
          ]);
          g.stroke({ color: '#78d8c2', width: 3, alpha: .85 });
          let text = this.hazardTexts[textIndex];
          if (!text) {
            text = new Text({
              text: 'SEGURO',
              style: {
                fontFamily: 'Cascadia Mono, Consolas, monospace',
                fontSize: 11,
                fontWeight: 'bold',
                fill: 0x78d8c2,
              },
            });
            this.hazardTexts.push(text);
          }
          textIndex += 1;
          text.text = 'SEGURO';
          text.anchor.set(.5);
          text.position.set(bx, by + 28);
          text.alpha = .85;
          layer.container.addChild(text);
        }
      }
      for (const line of view.lines) {
        const dx = line.endX - line.x;
        const dy = line.endY - line.y;
        const len = Math.hypot(dx, dy) || 1;
        const ux = dx / len;
        const uy = dy / len;
        const charging = line.time < line.charge;
        const firing = !charging && line.time <= line.charge + 0.4 && line.willFire;
        const progress = line.time / Math.max(.01, line.life);
        const blink = Math.abs(Math.sin(line.time * 10));
        const marked = charging && line.willFire && (line.charge - line.time) <= .45;
        const alpha = firing ? .95
          : marked ? .7 + .28 * blink
            : charging ? (line.willFire ? .4 + .2 * blink : .12)
              : Math.max(0, 1 - progress) * .22;
        if (!line.willFire && !charging) {
          // Senuelo: gris discontinuo.
          for (let d = 0; d < len; d += 14) {
            const e = Math.min(len, d + 6);
            g.moveTo(line.x + ux * d, line.y + uy * d);
            g.lineTo(line.x + ux * e, line.y + uy * e);
          }
          g.stroke({ color: '#8e8492', width: 1.5, alpha });
        } else {
          g.moveTo(line.x, line.y);
          g.lineTo(line.endX, line.endY);
          g.stroke({ color: line.willFire ? '#c66c68' : '#8e8492', width: firing ? 4 : 2, alpha });
        }
      }
    }
    // Halo aditivo de las lineas coral activas de FORJA.
    {
      const add = this.takeGraphics(layer.container, this.hazardPool);
      add.blendMode = 'add';
      let any = false;
      for (const line of view.lines) {
        if (!line.willFire) continue;
        const charging = line.time < line.charge;
        const firing = !charging && line.time <= line.charge + .4;
        if (!charging && !firing) continue;
        add.moveTo(line.x, line.y);
        add.lineTo(line.endX, line.endY);
        any = true;
      }
      if (any) add.stroke({ color: '#c66c68', width: 8, alpha: .16 });
    }
    if (view.drain) {
      const g = this.takeGraphics(layer.container, this.hazardPool);
      const r = view.drain.radius;
      for (let i = 0; i < 40; i++) {
        const a0 = (i / 40) * Math.PI * 2;
        g.arc(view.drain.x, view.drain.y, r, a0, a0 + 0.1);
      }
      g.stroke({ color: '#d19a62', width: 1.5, alpha: .45 });
    }
    if (view.capacitor) {
      const cap = view.capacitor;
      const g = this.takeGraphics(layer.container, this.hazardPool);
      const step = (Math.PI * 2) / Math.max(1, cap.count);
      for (let i = 0; i < cap.count; i++) {
        const a0 = -Math.PI / 2 + i * step + 0.12;
        g.arc(cap.x, cap.y, cap.radius, a0, a0 + step - 0.24);
      }
      g.stroke({ color: cap.exposed ? '#e8e2d2' : '#d19a62', width: cap.exposed ? 5 : 3, alpha: .85 });
      if (cap.lit > 0) {
        for (let i = 0; i < cap.lit; i++) {
          const a0 = -Math.PI / 2 + i * step + 0.12;
          g.arc(cap.x, cap.y, cap.radius + 4, a0, a0 + step - 0.24);
        }
        g.stroke({ color: '#78d8c2', width: 3, alpha: .9 });
        const glow = this.takeGraphics(layer.container, this.hazardPool);
        glow.blendMode = 'add';
        for (let i = 0; i < cap.lit; i++) {
          const a0 = -Math.PI / 2 + i * step + 0.12;
          glow.arc(cap.x, cap.y, cap.radius + 4, a0, a0 + step - 0.24);
        }
        glow.stroke({ color: '#78d8c2', width: 9, alpha: .16 });
      }
    }
    if (view.beams.length) {
      const g = this.takeGraphics(layer.container, this.hazardPool);
      for (const beam of view.beams) {
        const firing = beam.active > 0 && beam.time >= beam.charge;
        const alpha = firing ? .55 : .18;
        g.rect(beam.x - beam.width / 2, 0, beam.width, this.height);
        g.fill({ color: firing ? '#c66c68' : '#78d8c2', alpha });
      }
    }
  }

  private drawParticles(view: ParticleLayerView | null): void {
    const layer = this.layers.particlesBg;
    if (!view) return;
    for (const p of view.items) {
      const g = this.takeGraphics(layer.container, this.particlePool);
      const a = p.alpha;
      const s = p.size;
      if (view.shape === 'streak') {
        g.rect(p.x, p.y, Math.max(1, s * .55), s * 4.5);
        g.fill({ color: view.color, alpha: a });
      } else if (view.shape === 'flake') {
        g.rect(p.x, p.y, s, s);
        g.fill({ color: view.color, alpha: a });
        g.rect(p.x - s * .45, p.y + s * .25, s * .9, Math.max(.7, s * .35));
        g.fill({ color: view.color, alpha: a * .55 });
      } else if (view.shape === 'ember') {
        g.rect(p.x, p.y, s, s);
        g.fill({ color: view.color, alpha: a });
        g.rect(p.x - s, p.y, s, s);
        g.rect(p.x + s, p.y, s * .5, s);
        g.fill({ color: view.color, alpha: a * .35 });
      } else {
        g.circle(p.x, p.y, s * .55);
        g.fill({ color: view.color, alpha: a });
      }
    }
  }

  private drawEnemies(view: EnemyView[]): void {
    const layer = this.layers.enemies;
    for (const enemy of view) {
      const g = this.takeGraphics(layer.container, this.enemyPool);
      g.position.set(enemy.x, enemy.y);
      g.rotation = enemy.rotation;
      g.poly([0, -enemy.r, enemy.r * .72, 0, 0, enemy.r, -enemy.r * .72, 0]);
      g.fill({ color: enemy.color, alpha: enemy.alpha });
      g.circle(0, 0, Math.max(1.5, enemy.r * .28));
      g.fill({ color: '#111728', alpha: enemy.alpha });
      if (enemy.hpRatio < 1) {
        const w = enemy.r * 2;
        g.rect(-enemy.r, -enemy.r - 8, w, 3);
        g.fill({ color: '#e8e2d2', alpha: .13 });
        g.rect(-enemy.r, -enemy.r - 8, w * Math.max(0, enemy.hpRatio), 3);
        g.fill({ color: enemy.color, alpha: .9 });
      }
    }
  }

  private drawAtlas(view: AtlasSpriteView | null): void {
    if (!view) return;
    this.drawAtlasSprite(this.layers.bossGuardian, view);
  }

  private drawAtlasSprite(layer: SpriteLayer, view: AtlasSpriteView): void {
    const sprite = layer.take();
    sprite.texture = this.cellTexture(view);
    sprite.anchor.set(.5);
    sprite.position.set(view.x, view.y);
    sprite.width = view.width;
    sprite.height = view.height;
    sprite.alpha = view.alpha;
    sprite.rotation = view.rotation || 0;
    sprite.tint = view.tint === undefined ? 0xffffff : view.tint;
    if (view.tell) this.drawTell(view.tell);
    if (view.enraged) {
      const angle = (performance.now() / 1000) * 2.4;
      const radius = view.width * .5 + 13;
      const glow = this.takeGraphics(layer.container, this.furyPool);
      glow.blendMode = 'add';
      glow.arc(view.x, view.y, radius, angle, angle + Math.PI * .55);
      glow.stroke({ color: '#c66c68', width: 5, alpha: .28 });
      glow.arc(view.x, view.y, radius, angle + Math.PI, angle + Math.PI * 1.55);
      glow.stroke({ color: '#c66c68', width: 5, alpha: .28 });
      const g = this.takeGraphics(layer.container, this.furyPool);
      g.arc(view.x, view.y, radius, angle, angle + Math.PI * .55);
      g.stroke({ color: '#c66c68', width: 2, alpha: .6 });
      g.arc(view.x, view.y, radius, angle + Math.PI, angle + Math.PI * 1.55);
      g.stroke({ color: '#c66c68', width: 2, alpha: .6 });
    }
    if (view.weakPoint) {
      const g = this.takeGraphics(layer.container, this.furyPool);
      g.circle(view.x + view.weakPoint.x, view.y + view.weakPoint.y, Math.max(6, view.width * .06));
      g.stroke({ color: '#e8e2d2', width: 2, alpha: .85 });
    }
  }

  private drawTell(tell: TellView): void {
    const g = this.takeGraphics(this.layers.bossGuardian.container, this.furyPool);
    const alpha = .3 + .5 * Math.sin(tell.progress * Math.PI);
    if (tell.points) {
      for (const point of tell.points) g.rect(point.x - 8, point.y - 8, 16, 16);
      g.stroke({ color: '#c66c68', width: 2, alpha });
      return;
    }
    if (tell.targetX !== null && tell.targetY !== null) {
      const dx = tell.targetX - tell.x;
      const dy = tell.targetY - tell.y;
      const len = Math.hypot(dx, dy) || 1;
      for (let d = 0; d < len; d += 16) {
        const e = Math.min(len, d + 8);
        g.moveTo(tell.x + dx * (d / len), tell.y + dy * (d / len));
        g.lineTo(tell.x + dx * (e / len), tell.y + dy * (e / len));
      }
      g.stroke({ color: '#c66c68', width: 2, alpha });
      g.rect(tell.targetX - 8, tell.targetY - 8, 16, 16);
      g.stroke({ color: '#c66c68', width: 2, alpha });
      return;
    }
    g.circle(tell.x, tell.y, 30 + tell.progress * 30);
    g.stroke({ color: '#c66c68', width: 2, alpha });
  }

  renderArena(view: ArenaFrameView): void {
    this.glowStep = Math.max(0, Math.round(view.glowStep));
    const shake = Math.max(0, view.shake || 0);
    this.app.stage.position.set(
      shake ? (Math.random() * 2 - 1) * shake : 0,
      shake ? (Math.random() * 2 - 1) * shake : 0,
    );
    this.clearAll();
    this.drawEnvironment(view.environment, view.atmosphere);
    this.drawParticles(view.particles);
    this.drawHazards(view.hazards);
    this.drawProjectiles(view.projectiles);
    this.drawPickups(view.pickups);
    this.drawEnemies(view.enemies);
    for (const sprite of view.pickupSprites) this.drawAtlasSprite(this.layers.enemies, sprite);
    for (const sprite of view.enemySprites) this.drawAtlasSprite(this.layers.enemies, sprite);
    this.drawAtlas(view.guardian);
    this.drawAtlas(view.boss);
    this.drawPlayerBullets(view.playerBullets);
    this.drawPlayer(view.player, view.engine, view.scars);
    this.drawEffects(view.effects);
    this.drawPopups(view.popups);
    this.drawWaves(view.waves);
    this.drawFlash(view.flashAlpha);
    this.drawBossPointer(view.bossPointerX);
    this.present();
  }

  private drawWaves(view: WaveView[]): void {
    if (!view.length) return;
    for (const wave of view) {
      const g = this.takeGraphics(this.layers.fx.container, this.furyPool);
      g.blendMode = 'add';
      g.circle(wave.x, wave.y, wave.radius);
      g.stroke({ color: wave.color, width: 3, alpha: wave.alpha });
    }
  }

  private drawProjectiles(view: ProjectileAtlasView | null): void {
    const layer = this.layers.projectiles;
    if (!view) return;
    const rotating = new Set(view.rotating);
    const atlas = this.imageTexture(view.image);
    // Dos pasadas para agrupar blend modes: primero todos los halos 'add'
    // (debajo) y luego todos los sprites normales. Evita alternar lotes.
    const glowStep = Math.max(0, Math.round(this.glowStep));
    let glowIndex = 0;
    for (const bullet of view.projectiles) {
      if (!view.cells[bullet.family]) continue;
      if (glowStep === 0) continue;
      glowIndex += 1;
      if (glowIndex % glowStep !== 0) continue;
      const size = Math.max(14, bullet.r * 4.2);
      const color = bullet.color || '#e8e2d2';
      const speed = Math.hypot(bullet.vx, bullet.vy);
      this.addGlow(layer, bullet.x, bullet.y, size * 1.15, .15, color);
      if (glowStep === 1 && TRAIL_FAMILIES.has(bullet.family) && rotating.has(bullet.family) && speed > 320) {
        this.addGlow(
          layer,
          bullet.x - bullet.vx * .015,
          bullet.y - bullet.vy * .015,
          size * .8,
          .14,
          color,
          Math.atan2(bullet.vy, bullet.vx),
          1 + Math.min(1.2, speed / 360),
        );
      }
    }
    for (const bullet of view.projectiles) {
      const cell = view.cells[bullet.family];
      if (!cell) continue;
      const size = Math.max(14, bullet.r * 4.2);
      const sprite = layer.take();
      sprite.texture = this.familyTexture(atlas, bullet.family, cell, view);
      sprite.anchor.set(0.5);
      sprite.position.set(bullet.x, bullet.y);
      sprite.width = size;
      sprite.height = size;
      sprite.alpha = 1;
      sprite.blendMode = 'normal';
      sprite.rotation = rotating.has(bullet.family) ? Math.atan2(bullet.vy, bullet.vx) : 0;
    }
  }

  private drawEnvironment(view: EnvironmentView, atmosphere: AtmosphereView | null): void {
    const layer = this.layers.atmosphere;
    if (view.background) {
      if (view.backgroundKey !== this.bgKey) {
        this.bgKey = view.backgroundKey;
        this.bgTexture = Texture.from(view.background);
        this.bgTexture.source.scaleMode = 'nearest';
        // Unica subida por cambio de Nodo/tamano; despues se reutiliza.
        this.bgTexture.source.update();
      }
      if (this.bgTexture) {
        const sprite = layer.take();
        sprite.texture = this.bgTexture;
        sprite.anchor.set(0);
        sprite.position.set(0, 0);
        sprite.width = this.width;
        sprite.height = this.height;
        sprite.alpha = 1;
        sprite.rotation = 0;
      }
    }
    if (atmosphere) {
      const sprite = layer.take();
      sprite.texture = this.imageTexture(atmosphere.image);
      sprite.position.set(atmosphere.x, atmosphere.y);
      sprite.width = atmosphere.width;
      sprite.height = atmosphere.height;
      sprite.alpha = atmosphere.alpha;
      sprite.rotation = 0;
    }
    if (view.deniedLanes && view.deniedLanes.length) {
      const g = this.takeGraphics(layer.container, this.envPool);
      const laneW = this.width / 3;
      const alpha = .05 + .05 * view.deniedPulse;
      for (const lane of view.deniedLanes) {
        const lx = Math.max(0, Math.min(2, Number(lane) || 0)) * laneW;
        g.rect(lx, 0, laneW, this.height);
        g.fill({ color: '#c66c68', alpha });
        g.moveTo(lx, 0); g.lineTo(lx, this.height);
        g.moveTo(lx + laneW, 0); g.lineTo(lx + laneW, this.height);
        g.stroke({ color: '#c66c68', width: 1.5, alpha: alpha * 2.4 });
      }
    }
    if (view.edges) {
      const g = this.takeGraphics(layer.container, this.envPool);
      g.rect(0, 0, 14, this.height);
      g.rect(this.width - 14, 0, 14, this.height);
      g.fill({ color: '#080d1a', alpha: .9 });
      g.rect(14, 0, 1, this.height);
      g.rect(this.width - 15, 0, 1, this.height);
      g.fill({ color: '#78d8c2', alpha: .14 });
    }
    if (view.stars.length) {
      const g = this.takeGraphics(layer.container, this.envPool);
      for (const star of view.stars) {
        g.rect(star.x, star.y, star.size, star.size);
        g.fill({ color: star.color, alpha: Math.max(0, Math.min(1, star.alpha)) });
      }
    }
  }

  private drawPickups(view: PickupView[]): void {
    if (!view.length) return;
    const g = this.takeGraphics(this.layers.enemies.container, this.enemyPool);
    for (const pickup of view) {
      g.circle(pickup.x, pickup.y, pickup.r);
      g.fill({ color: pickup.color, alpha: .8 });
      g.circle(pickup.x, pickup.y, pickup.r * .45);
      g.fill({ color: '#111728', alpha: .9 });
    }
  }

  private drawPlayerBullets(view: PlayerBulletView[]): void {
    if (!view.length) return;
    for (const bullet of view) {
      this.addGlow(this.layers.playerEco, bullet.x, bullet.y, Math.max(10, bullet.r * 5), .18, bullet.color);
    }
    const g = this.takeGraphics(this.layers.playerEco.container, this.playerPool);
    for (const bullet of view) {
      if (bullet.homing) {
        g.circle(bullet.x, bullet.y, Math.max(2, bullet.r));
        g.fill({ color: bullet.color, alpha: .95 });
      } else {
        g.poly([
          bullet.x, bullet.y - bullet.r * 2,
          bullet.x + bullet.r, bullet.y,
          bullet.x, bullet.y + bullet.r * 2,
          bullet.x - bullet.r, bullet.y,
        ]);
        g.fill({ color: bullet.color, alpha: .95 });
      }
    }
  }

  private drawFlash(alpha: number): void {
    if (!(alpha > 0)) return;
    const g = this.takeGraphics(this.layers.fx.container, this.playerPool);
    g.rect(0, 0, this.width, this.height);
    g.fill({ color: '#e8e2d2', alpha });
  }

  private drawBossPointer(x: number | null): void {
    if (x === null) return;
    const g = this.takeGraphics(this.layers.fx.container, this.playerPool);
    const cx = Math.max(30, Math.min(this.width - 30, x));
    g.poly([cx, 10, cx + 8, 2, cx - 8, 2]);
    g.fill({ color: '#c66c68', alpha: .85 });
    g.rect(cx - 22, 12, 44, 2);
    g.fill({ color: '#c66c68', alpha: .45 });
  }

  private drawPlayer(view: AtlasSpriteView | null, engine: boolean, scars: number): void {
    if (!view) return;
    const layer = this.layers.playerEco;
    if (engine) {
      const g = this.takeGraphics(layer.container, this.playerPool);
      const x = view.x;
      const y = view.y + view.height * .34;
      g.poly([x - 5, y, x + 5, y, x, y + 14]);
      g.fill({ color: '#78d8c2', alpha: .55 });
      g.poly([x - 11, y - 2, x - 6, y - 2, x - 8, y + 10]);
      g.fill({ color: '#c66c68', alpha: .4 });
      g.poly([x + 6, y - 2, x + 11, y - 2, x + 8, y + 10]);
      g.fill({ color: '#c66c68', alpha: .4 });
      // Estelas de propulsor aditivas.
      this.addGlow(layer, x - 6, y + 10, 20, .32, '#78d8c2', 0, .7);
      this.addGlow(layer, x + 6, y + 10, 20, .32, '#78d8c2', 0, .7);
    }
    const sprite = layer.take();
    sprite.texture = this.cellTexture(view);
    sprite.anchor.set(.5);
    sprite.position.set(view.x, view.y);
    sprite.width = view.width;
    sprite.height = view.height;
    sprite.alpha = view.alpha;
    sprite.rotation = view.rotation || 0;
    if (scars > 0) {
      const g = this.takeGraphics(layer.container, this.playerPool);
      for (let i = 0; i < scars; i += 1) {
        const angle = (i / scars) * Math.PI * 2 - Math.PI / (2 * scars);
        const sx = Math.cos(angle) * view.width * .3;
        const sy = Math.sin(angle) * view.height * .3;
        g.moveTo(sx - 3, sy - 3);
        g.lineTo(sx + 3, sy + 3);
        g.moveTo(sx + 3, sy - 3);
        g.lineTo(sx - 3, sy + 3);
      }
      g.stroke({ color: '#c66c68', width: 1.5, alpha: .62 });
    }
    if (view.shield && view.shield > 0) {
      const g = this.takeGraphics(layer.container, this.playerPool);
      g.circle(view.x, view.y, view.width * .55);
      g.stroke({ color: '#78d8c2', width: 2, alpha: .7 });
    }
    if (view.focus) {
      const g = this.takeGraphics(layer.container, this.playerPool);
      g.circle(view.x, view.y, 28);
      g.stroke({ color: '#78d8c2', width: 1, alpha: .45 });
      g.circle(view.x, view.y, 6);
      g.stroke({ color: '#e8e2d2', width: 1.5, alpha: .9 });
      g.circle(view.x, view.y, 1.8);
      g.fill({ color: '#e8e2d2', alpha: 1 });
    }
  }

  private drawEffects(view: AtlasSpriteView[]): void {
    const layer = this.layers.fx;
    for (const fx of view) {
      const sprite = layer.take();
      sprite.texture = this.cellTexture(fx);
      sprite.anchor.set(.5);
      sprite.position.set(fx.x, fx.y);
      sprite.width = fx.width;
      sprite.height = fx.height;
      sprite.alpha = fx.alpha;
      sprite.rotation = fx.rotation || 0;
    }
  }

  private drawPopups(view: PopupView[]): void {
    const layer = this.layers.fx;
    let index = 0;
    for (const popup of view) {
      let text = this.texts[index];
      if (!text) {
        text = new Text({
          text: '',
          style: {
            fontFamily: 'Cascadia Mono, Consolas, monospace',
            fontSize: 13,
            fontWeight: 'bold',
            fill: 0xe8e2d2,
            stroke: { color: 0x111728, width: 3 },
          },
        });
        this.texts.push(text);
      }
      index += 1;
      text.text = popup.text;
      text.position.set(popup.x, popup.y);
      text.alpha = popup.alpha;
      text.style.fill = popup.weak ? 0xfff2c4 : 0xe8e2d2;
      layer.container.addChild(text);
    }
  }

  /* Textura radial unica generada en memoria: cero allocs por frame. */
  private glow(): Texture {
    if (!this.glowTexture) {
      const size = 64;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const c = canvas.getContext('2d');
      if (c) {
        const gradient = c.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
        gradient.addColorStop(0, 'rgba(255,255,255,1)');
        gradient.addColorStop(.4, 'rgba(255,255,255,.45)');
        gradient.addColorStop(1, 'rgba(255,255,255,0)');
        c.fillStyle = gradient;
        c.fillRect(0, 0, size, size);
      }
      this.glowTexture = Texture.from(canvas);
      this.glowTexture.source.scaleMode = 'linear';
    }
    return this.glowTexture;
  }

  /** Halo aditivo reutilizando el pool de sprites de la capa. */
  private addGlow(
    layer: SpriteLayer,
    x: number,
    y: number,
    size: number,
    alpha: number,
    color: string,
    rotation = 0,
    stretch = 1,
  ): void {
    const sprite = layer.take();
    sprite.texture = this.glow();
    sprite.anchor.set(.5);
    sprite.position.set(x, y);
    sprite.width = size * stretch;
    sprite.height = size;
    sprite.alpha = alpha;
    sprite.tint = color;
    sprite.blendMode = 'add';
    sprite.rotation = rotation;
  }

  private takeGraphics(container: Container, pool: Graphics[]): Graphics {
    let used = 0;
    for (const child of container.children) if (child instanceof Graphics) used += 1;
    let graphics = pool[used];
    if (!graphics) {
      graphics = new Graphics();
      pool.push(graphics);
    }
    graphics.clear();
    container.addChild(graphics);
    return graphics;
  }

  private cellTexture(view: AtlasSpriteView): Texture {
    const key = this.imageKey(view.image) + ':' + view.columns + 'x' + view.rows + ':' + view.col + ',' + view.row;
    let texture = this.cells.get(key);
    if (!texture) {
      const base = this.imageTexture(view.image);
      const cellW = base.width / view.columns;
      const cellH = base.height / view.rows;
      texture = new Texture({
        source: base.source,
        frame: new Rectangle(view.col * cellW, view.row * cellH, cellW, cellH),
      });
      this.cells.set(key, texture);
    }
    return texture;
  }

  private imageKey(image: HTMLImageElement): number {
    let id = this.imageIds.get(image);
    if (id === undefined) {
      this.imageIdSeq += 1;
      id = this.imageIdSeq;
      this.imageIds.set(image, id);
    }
    return id;
  }

  private clearAll(): void {
    for (const name of ARENA_LAYER_ORDER) this.layers[name].begin();
  }

  private present(): HTMLCanvasElement {
    this.app.renderer.render(this.app.stage);
    return this.canvas;
  }

  private imageTexture(image: HTMLImageElement): Texture {
    let texture = this.images.get(image);
    if (!texture) {
      texture = Texture.from(image);
      texture.source.scaleMode = 'nearest';
      this.images.set(image, texture);
    }
    return texture;
  }

  private familyTexture(
    atlas: Texture,
    family: string,
    cell: { col: number; row: number },
    view: ProjectileAtlasView,
  ): Texture {
    let texture = this.families.get(family);
    if (!texture) {
      texture = new Texture({
        source: atlas.source,
        frame: new Rectangle(
          cell.col * view.cellWidth,
          cell.row * view.cellHeight,
          view.cellWidth,
          view.cellHeight,
        ),
      });
      this.families.set(family, texture);
    }
    return texture;
  }
}

/** Crea el renderer WebGL. Devuelve null si WebGL no esta disponible. */
export async function createPixiArenaRenderer(): Promise<ArenaRenderer | null> {
  try {
    const app = new Application();
    await app.init({
      width: 16,
      height: 16,
      backgroundAlpha: 0,
      antialias: false,
      resolution: 1,
      autoDensity: false,
      preference: 'webgl',
      powerPreference: 'high-performance',
      // El juego controla el ritmo: sin ticker propio no hay renders de mas.
      autoStart: false,
    });
    return new PixiArenaRenderer(app);
  } catch (error) {
    console.warn('[pixi] WebGL no disponible; se mantiene Canvas 2D.', error);
    return null;
  }
}
