/* ============================================================
   Renderer PixiJS (WebGL) aislado de la logica de juego.

   Fase 2: dibuja solo las capas migradas (atmosfera del Nodo y
   atlas de proyectiles). La logica sigue viviendo en js/ y este
   modulo no la lee ni la modifica: recibe una vista ya resuelta.

   El arbol de 8 capas queda preparado para la Opcion B (puerto
   completo). Hoy solo atmosphere y projectiles reciben contenido;
   las demas se limpian sin dibujar para no alterar el z-order.
   ============================================================ */
import { Application, Container, Rectangle, Sprite, Texture } from 'pixi.js';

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

/** Contrato minimo que expone el renderer al resto del juego. */
export interface ArenaRenderer {
  readonly kind: 'webgl';
  readonly canvas: HTMLCanvasElement;
  resize(width: number, height: number): void;
  renderAtmosphere(view: AtmosphereView | null): HTMLCanvasElement;
  renderProjectiles(view: ProjectileAtlasView | null): HTMLCanvasElement;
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

  destroy(): void {
    this.app.destroy(true, { children: true });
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
