/* ============================================================
   Tipos compartidos de ECO - Protocolo Kraken (Fase 1, Vite + TS).

   Cada interfaz se deriva del codigo existente; las referencias
   `js/archivo.js:linea` indican de donde salen los campos. No se
   anaden campos que el juego no cree ya en tiempo de ejecucion.
   ============================================================ */

/** Ajustes persistentes del jugador. Ver `defaultSave()` en `js/core.js:192`. */
export interface Settings {
  volume: number;
  muted: boolean;
  ship: string;
  difficulty: string;
  runMode: string;
  mirrorMode: boolean;
  seedPrologue: boolean;
  sealMode: string;
  chainTier: string;
  tutorialSeen: boolean;
  kit: string;
  paint: string;
  /** Casco/librea equipada por nave (clave de nave -> id de skin o ''). */
  shipSkins: Record<string, string>;
  musicVolume: number;
  sfxVolume: number;
  reduceMotion: boolean;
  highContrast: boolean;
  decoration: string;
  focusToggle: boolean;
  pilotImprint: string;
  autoFire: boolean;
  /** 0 = automatico segun el Nodo; 1..10 = fondo fijado en el menu. */
  fixedVista: number;
  uiMode: string;
  gameWidthMode: string;
  layoutPreset: string;
}

/** Record por dificultad. Ver `defaultSave()` en `js/core.js:159`. */
export interface SaveRecord {
  bestScore: number;
  bestNode: number;
  bestCycle: number;
}

/** Archivo persistente (SAVE_VERSION 14). Ver `defaultSave()` en `js/core.js:156`. */
export interface SaveState {
  version: number;
  scrap: number;
  ships: string[];
  blueprints: string[];
  modules: string[];
  bosses: number[];
  relics: string[];
  codex: string[];
  minibosses: string[];
  echoes: string[];
  milestones: string[];
  leviathanMemories: string[];
  endings: string[];
  coverRoutes: string[];
  achievements: string[];
  maxProtocolUnlocked: boolean;
  /** Traza de eco archivada; su forma no esta tipada aun en el codigo fuente. */
  echoTrace: unknown;
  genomeArchive: {
    runs: unknown[];
    active: unknown;
    summary: { total: number; victories: number; zones: number[]; causes: Record<string, number> };
  };
  deaths: Record<string, unknown>;
  witnesses: Record<string, unknown>;
  witnessLog: unknown[];
  countermeasures: { bait: boolean; blindNode: number | null };
  loreLogs: string[];
  firstImpressions: string[];
  conversationsSeen: string[];
  scenesSeen: Record<string, boolean>;
  upgrades: { cadence: number; navigation: number; salvage: number };
  kits: { volley: number; prism: number };
  paints: string[];
  records: Record<string, SaveRecord>;
  settings: Settings;
  stats: { runs: number; victories: number; bossesKilled: number; scrapEarned: number; scoreArchive: number };
}

/** Definicion de nave. Ver `NK.SHIPS` en `js/config.js:439`. */
export interface ShipDef {
  key: string;
  name: string;
  role: string;
  unlockNode: number;
  color: string;
  color2: string;
  glow: string;
  engine: string;
  engine2: string;
  speed: number;
  fire: number;
  damage: number;
  radius: number;
  lifeMod: number;
  power: number;
  wing: number;
  scale: number;
  grazeWindow: number;
  focusShrink: number;
  focusSkill: string;
  passive: string;
  desc: string;
  /** [VEL, CAD, AGU] */
  stats: [number, number, number];
}

/** Pintura de casco. Ver `NK.SCRAP_PAINTS` en `js/config.js:423`. */
export interface ShipPaint {
  name: string;
  desc: string;
  cost: number;
  color: string;
  color2: string;
  /** Se desbloquea al alcanzar esta puntuacion de Archivo. */
  scoreGate?: number;
  /** Jefe que debe estar registrado para desbloquearla. */
  requiresBoss?: number;
}

/** Proyectil de jugador o de enemigo. Campos observados en `js/entities.js` y `js/bosses.js`. */
export interface Bullet {
  x: number;
  y: number;
  vx?: number;
  vy?: number;
  r?: number;
  damage?: number;
  color?: string;
  tone?: number;
  /** Familia de sprite del atlas de proyectiles. */
  family?: string;
  capsule?: boolean;
  capacitor?: boolean;
  tag?: string;
  splitAt?: number;
  splitTotal?: number;
  splitCount?: number;
  splitArc?: number;
  splitSpeed?: number;
  splitMode?: string;
  splitBase?: number;
  delay?: number;
  hitTargets?: unknown;
  relicEcho?: boolean;
  aux?: boolean;
}

/** Definicion de organo/jefe. Ver `NK.BOSSES` en `js/config.js` (p. ej. `:1476`). */
export interface BossDefinition {
  id: number;
  name: string;
  sigil: string;
  shape: string;
  size: number;
  title?: string;
  lore?: string;
  memory?: string;
  intro?: string;
  hp: number;
  phases: number;
  module?: string;
  twin?: boolean;
  palette?: Record<string, string>;
  move?: Record<string, unknown>;
  attacks?: unknown;
}

/** Jefe en combate. Campos creados en `spawn()` de `js/bosses.js:859`. */
export interface Boss {
  def: BossDefinition;
  x: number;
  y: number;
  baseY: number;
  scale: number;
  r: number;
  maxHp: number;
  hp: number;
  phase: number;
  phases: number;
  entering: boolean;
  transition: number;
  dying: number;
  deathTick: number;
  flash: number;
  t: number;
  attacks: unknown[];
  timers: unknown[];
  drainTimer: number;
  tellTimer: number;
  tellSpec: unknown;
  charge: number;
  chargeMax: number;
  exposed: boolean;
  partBroken: boolean;
  weakPoint: unknown;
  weakPointHits: number;
  recoveryPowerups: string[];
  genomeVector: number[];
  genomeZone: number;
  genomeAntibodies: unknown[];
  spiralSeam: unknown;
  pressure: number;
  aura: boolean;
}

/** Definicion de guardian/miniboss. Ver `NK.MINIBOSSES` en `js/config.js:1334`. */
export interface GuardianDefinition {
  key: string;
  name: string;
  title: string;
  targetBoss: number;
  sprite: string;
  color: string;
  hp: number;
  sequence: unknown[];
  radius: number;
  pattern: string;
  lore?: string;
  memory?: string;
  tell?: string;
}

/** Guardian en combate. Campos creados en `spawnMiniBoss()` de `js/entities.js:1157`. */
export interface Guardian {
  def: GuardianDefinition;
  x: number;
  y: number;
  targetY: number;
  r: number;
  hp: number;
  maxHp: number;
  t: number;
  flash: number;
  entering: boolean;
  attackTimer: number;
  tellTimer: number;
  tellX: number;
  tellY: number;
  tellDuration: number;
  tellPattern: string;
  activePattern: string | null;
  activeVariant: string | null;
  currentStep: unknown;
  sequenceIndex: number;
  attackFlashTimer: number;
  hatchGapAngle: number;
  rotation: number;
  duetStep: number;
  duetPending: number;
  duetGap: number;
  duetPhase: number;
  vestigialWindow: number;
  auxTimer: number;
  enraged: boolean;
}

/** Linea de dialogo. Ver `renderDialogueLine()` en `js/interface.js:4036`. */
export interface DialogueLine {
  speaker?: string;
  text: string;
  italic?: boolean;
  /** Referencia de retrato de la protagonista (p01-p25). */
  portrait?: string | number;
  /** Ilustracion opcional de la linea. */
  image?: string;
}

/** Piloto dentro de un snapshot de CO-OP. Ver `applySnapshot()` en `js/multiplayer.js:621`. */
export interface MultiplayerPlayerSnapshot {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  shield: number;
  lives: number;
  invuln?: number;
  alive: boolean;
  ship?: string;
}

/** Snapshot autoritativo del anfitrion. Ver `js/multiplayer.js:899`. */
export interface MultiplayerSnapshot {
  serverTick: number;
  buildId: string;
  node: number;
  nodeName: string;
  phase: number;
  campaignPhase: 'boss' | 'guardian' | 'waves';
  wave: number;
  wavesTotal: number;
  sealBroken: boolean;
  rescueUsed: boolean;
  difficulty: string;
  mode: string;
  route: unknown;
  activeRelics: string[];
  pendingRelicKey: string | null;
  relicVictoryPending: boolean;
  relicVictoryTimer: number;
  relicArchive: string[];
  lastRun: unknown;
  coopNodeDeaths: Record<string, number>;
  scoreShared: number;
  players: MultiplayerPlayerSnapshot[];
  boss: unknown;
  guardian: unknown;
  enemies: unknown[];
  enemyBullets: unknown[];
  playerBullets: unknown[];
  hazards: unknown[];
  hazardStrips: unknown[];
  items: unknown[];
  powerups: unknown[];
  bossBeams: unknown[];
  calibrationLines: unknown[];
  bossCysts: unknown[];
  signalMarks: unknown[];
  bossRocks: unknown[];
  bossHooks: unknown[];
  bossWalls: unknown[];
  bossTentacles: unknown[];
  bossReverseSpiral: unknown;
  bossScars: unknown[];
}

/** Cliente CO-OP local. Campos verificados en `js/multiplayer.js:12`. */
export interface MultiplayerClient {
  socket: WebSocket | null;
  room: string | null;
  playerId: string | null;
  resumeToken: string | null;
  role: 'host' | 'guest' | null;
  buildId: string;
  sequence: number;
  inputSequence: number;
  clientTick: number;
  active: boolean;
  reconnectTimer: number | null;
  overlay: HTMLElement | null;
  targets: Map<string, any>;
  serverTick: number;
  serverTickAtMs: number;
  rttMs: number;
  pingTimer: number | null;
  hostTick: number;
  hostAccumulator: number;
  lastSnapshotSentAt: number;
  remotePlayerIds: Set<string>;
  roomPlayers: any[];
  maxPlayers: number;
  difficulty: string;
  statusText: string;
  statusTone: string;
  visibilityPaused: boolean;
  presentedPhase: string | null;
  presentedRoute: string | null;
  audioScene: string | null;
  audioPhase: number;
  audioSilence: boolean;
  guardianTell: boolean;
  guardianId: string | null;
  lastBossPhase: number | null;
  countdownRemaining: number;
  countdownTotal: number;
  countdownEl: HTMLElement | null;
  pauseNotice: HTMLElement | null;
  lastFullRequestAt: number;
  silenceBeat: number;
}

/* ---------------- APIs de los modulos tipados en Fase 1 ---------------- */

/** API publica de `js/rng.js:112`. */
export interface RngApi {
  random(): number;
  range(a: number, b: number): number;
  int(a: number, b: number): number;
  pick<T>(list: T[]): T | undefined;
  chance(p: number): boolean;
  setSeed(value: number | string): number;
  getSeed(): number;
  hashSeed(value: number | string): number;
  dailySeed(): number;
}

/** Entrada del manifiesto de escenas (`assets/scenes/manifest.json`). */
export interface ScenesManifestEntry {
  file: string;
  half?: string;
  status: string;
}

/** Manifiesto de escenas y retratos que consume `js/scenes.js:11`. */
export interface ScenesManifest {
  base?: string;
  scenes: Record<string, ScenesManifestEntry>;
  portraits: Record<string, ScenesManifestEntry>;
}

/** Panel de escena. Ver `panel()` en `js/scenes.js:92`. */
export interface ScenePanel {
  image: string;
  lines: DialogueLine[];
  label?: string;
  portrait?: string | number;
  [extra: string]: unknown;
}

/** API publica de `js/scenes.js:146`. */
export interface ScenesApi {
  manifest: ScenesManifest;
  entry(id: string): ScenesManifestEntry | null;
  status(id: string): string;
  isReady(id: string): boolean;
  url(id: string, half?: boolean): string;
  preload(id: string): HTMLImageElement | null;
  cached(id: string): HTMLImageElement | null;
  seen(id: string): boolean;
  markSeen(id: string): boolean;
  firstTime(id: string): boolean;
  panel(image: string, lines?: DialogueLine[], extra?: Record<string, unknown>): ScenePanel;
  endingPanels(endingKey: string): ScenePanel[] | null;
  openingPanels(): ScenePanel[] | null;
  play(panels: ScenePanel[], opts?: { onClose?: () => void; half?: boolean; id?: string }): boolean;
  portraitUrl(ref: string | number, half?: boolean): string;
  portraitList(): ScenesManifestEntry[];
  portraitEntry(ref: string | number | null | undefined): ScenesManifestEntry | null;
  reducedMotion(): boolean;
}

/** API publica de `js/relics.js:143`. */
export interface RelicsApi {
  maxActive: number;
  terminalWindow: number;
  active(): string[];
  has(key: string): boolean;
  strength(key: string, value: number): number;
  collect(key: string): boolean;
  choose(replaceIndex: number | 'discard'): boolean;
  spawnDrop(nodeId: number, x: number, y: number): unknown;
  beginTerminalWindow(): boolean;
  onGraze(amount: number): void;
  onPowerupCollected(): void;
  clearDashLane(player: unknown): void;
  powerDurationMultiplier(): number;
  focusSpeedMultiplier(): number;
  grazeMultiplier(focus: boolean): number;
  pierceBonus(): number;
  recordShotVolley(firstShot: number): void;
  warningBonus(): number;
}
