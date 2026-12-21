/* ============================================================
   Renderer PixiJS (WebGL) aislado de la logica de juego.

   Fase 2: dibuja solo las capas migradas (atmosfera del Nodo y
   atlas de proyectiles). La logica sigue viviendo en js/ y este
   modulo no la lee ni la modifica: recibe una vista ya resuelta.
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

class PixiArenaRenderer implements ArenaRenderer {
  readonly kind = 'webgl' as const;
  private readonly app: Application;
  private readonly layer = new Container();
  private readonly images = new Map<HTMLImageElement, Texture>();
  private readonly families = new Map<string, Texture>();
  private readonly pool: Sprite[] = [];
  private width = 1;
  private height = 1;

  constructor(app: Application) {
    this.app = app;
    app.stage.addChild(this.layer);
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
    this.layer.removeChildren();
    if (view) {
      const sprite = this.takeSprite();
      sprite.texture = this.imageTexture(view.image);
      sprite.position.set(view.x, view.y);
      sprite.width = view.width;
      sprite.height = view.height;
      sprite.alpha = view.alpha;
      sprite.rotation = 0;
      this.layer.addChild(sprite);
    }
    return this.present();
  }

  renderProjectiles(view: ProjectileAtlasView | null): HTMLCanvasElement {
    this.layer.removeChildren();
    if (view) {
      const rotating = new Set(view.rotating);
      const atlas = this.imageTexture(view.image);
      for (const bullet of view.projectiles) {
        const cell = view.cells[bullet.family];
        if (!cell) continue;
        const sprite = this.takeSprite();
        sprite.texture = this.familyTexture(atlas, bullet.family, cell, view);
        sprite.anchor.set(0.5);
        sprite.position.set(bullet.x, bullet.y);
        const size = Math.max(14, bullet.r * 4.2);
        sprite.width = size;
        sprite.height = size;
        sprite.alpha = 1;
        sprite.rotation = rotating.has(bullet.family) ? Math.atan2(bullet.vy, bullet.vx) : 0;
        this.layer.addChild(sprite);
      }
    }
    return this.present();
  }

  destroy(): void {
    this.app.destroy(true, { children: true });
  }

  private present(): HTMLCanvasElement {
    this.app.renderer.render(this.app.stage);
    return this.canvas;
  }

  private takeSprite(): Sprite {
    let index = this.layer.children.length;
    let sprite = this.pool[index];
    if (!sprite) {
      sprite = new Sprite();
      this.pool.push(sprite);
    }
    return sprite;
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
