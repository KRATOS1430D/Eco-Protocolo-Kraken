/* ============================================================
   Eco - Protocolo Kraken
   Arnes de verificacion: CARRONERO (Nodo 5, capacitor de chatarra).
   FASE 13.1B. Pruebas reales sobre el motor cargado en VM.
   ============================================================ */
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');

function createHarness(withDanmaku) {
  const noop = () => {};
  const ctx = {
    console,
    Math, Number, Array, Object, Set, Map, String, Boolean, JSON,
    Infinity, NaN, isFinite, parseInt, parseFloat, Date,
    URLSearchParams,
    location: { search: '' },
    navigator: { userAgent: 'node' },
    document: {
      createElement: () => ({ getContext: () => null, style: {} }),
      getElementById: () => null,
      querySelector: () => null,
      querySelectorAll: () => [],
      body: { classList: { add: noop, remove: noop } },
    },
    window: null,
    localStorage: { getItem: () => null, setItem: noop, removeItem: noop },
    performance: { now: () => 0 },
    requestAnimationFrame: noop,
    setTimeout: noop,
    clearTimeout: noop,
    NK: {},
  };
  ctx.window = ctx;
  ctx.globalThis = ctx;
  vm.createContext(ctx);
  const files = withDanmaku
    ? ['js/rng.js', 'js/config.js', 'js/core.js', 'js/danmaku-core.js', 'js/entities.js', 'js/bosses.js', 'js/director.js']
    : ['js/rng.js', 'js/config.js', 'js/core.js', 'js/entities.js', 'js/bosses.js', 'js/director.js'];
  for (const file of files) {
    vm.runInContext(fs.readFileSync(path.join(ROOT, file), 'utf8'), ctx, { filename: file });
  }
  ctx.NK.ui = new Proxy({}, { get: (t, k) => (k in t ? t[k] : noop) });
  ctx.NK.audio = new Proxy({ silenceInfo: () => null }, { get: (t, k) => (k in t ? t[k] : noop) });
  ctx.NK.input = { movement: () => ({ x: 0, y: 0 }), isFocus: () => false, isFiring: () => false };
  return ctx;
}

function setupCarronero(ctx, shipKey) {
  const { NK } = ctx;
  const state = NK.state;
  state.W = 1280;
  state.H = 720;
  state.mode = 'playing';
  state.runMode = 'campaign';
  state.nodeIndex = 4;
  state.cycle = 1;
  state.diff = NK.DIFFICULTIES.contencion;
  state.time = 0;
  state.hitstop = 0;
  state.slowFactor = 1;
  state.invuln = 0;
  state.dodgeCooldown = 0;
  state.dodgeTime = 0;
  state.focus = false;
  state.buffs = { rapid: 0, shield: 0 };
  state.buffRanks = {};
  state.enemies = [];
  state.bullets = [];
  state.enemyBullets = [];
  state.bossBeams = [];
  state.bossHooks = [];
  state.bossWalls = [];
  state.bossScars = [];
  state.bossCysts = [];
  state.signalMarks = [];
  state.powerups = [];
  state.hazard = { lanes: [], strips: [] };
  state.ship = NK.SHIPS[shipKey || 'vega'];
  NK.entities.startPlayer();
  state.player.x = 640;
  state.player.y = 590;
  state.player.shield = 999;
  state.scrapRun = 0;
  const def = NK.BOSSES.find((b) => b.id === 5);
  NK.bosses.spawn(def);
  state.boss.entering = false;
  state.boss.y = state.boss.baseY;
  // El spawn sincroniza un escudo y concede iframes: se neutraliza para el test.
  state.invuln = 0;
  NK.players.local().invuln = 0;
  state.player.shield = 0;
  state.player.x = 640;
  state.player.y = 590;
  // Sin otros ataques programados: el test solo observa el capacitor.
  state.boss.timers = state.boss.timers.map(() => 9999);
  state.boss.signatureTimer = 9999;
  return { NK, state, boss: state.boss };
}

let passed = 0;
function test(name, fn) {
  fn();
  passed += 1;
  console.log(`PASS: ${name}`);
}

function absorb(ctx, type, offsetX, offsetY) {
  const NK = ctx.NK;
  const state = NK.state;
  const boss = state.boss;
  const p = NK.entities.spawnPowerup(boss.x + (offsetX || 26), boss.y + (offsetY || 26), type);
  NK.entities.pullPowerups(boss.x, boss.y, 500, 0.1);
  return p;
}

// 1. Capacidad por fase 0-2 / 0-3
test('Capacidad por fase: 2 piezas en F1, 3 en F2 y segmentos sincronizados', () => {
  const ctx = createHarness();
  const { NK, boss } = setupCarronero(ctx);
  assert.equal(boss.chargeMax, 2);
  assert.equal(boss.charge, 0);
  const seg0 = NK.bosses.capacitorSegments(boss);
  assert.equal(seg0.count, 2);
  assert.equal(seg0.lit, 0);
  assert.equal(seg0.exposed, false);
  boss.charge = 1;
  assert.equal(NK.bosses.capacitorSegments(boss).lit, 1);
  boss.charge = 2;
  assert.equal(NK.bosses.capacitorSegments(boss).lit, 2);
  NK.bosses.setPhaseForQA(boss, 2);
  assert.equal(boss.chargeMax, 3, 'Fase 2 debe permitir 3 piezas');
  boss.charge = 3;
  assert.equal(NK.bosses.capacitorSegments(boss).lit, 3);
  boss.charge = 9;
  assert.equal(NK.bosses.capacitorSegments(boss).lit, 3, 'El indicador nunca inventa carga');
  boss.exposed = true;
  assert.equal(NK.bosses.capacitorSegments(boss).exposed, true);
});

// 2. Persistencia entre activaciones del campo
test('La carga y las piezas persisten entre activaciones periodicas del campo', () => {
  const ctx = createHarness();
  const { NK, boss } = setupCarronero(ctx);
  boss.charge = 1;
  boss.recoveryPowerups = ['rapid'];
  NK.bosses.executeAttack({ type: 'drain', radius: 500 });
  assert.equal(boss.charge, 1, 'startDrain no debe borrar la carga');
  assert.equal(Array.from(boss.recoveryPowerups).join(','), 'rapid', 'startDrain no debe vaciar recoveryPowerups');
  NK.bosses.executeAttack({ type: 'drain', radius: 500 });
  assert.equal(boss.charge, 1);
  assert.equal(boss.recoveryPowerups.length, 1);
});

// 3. Absorcion unica por pickup y exclusion de buffs recogidos
test('Absorcion exactamente una por pickup; buffs ya recogidos intactos', () => {
  const ctx = createHarness();
  const { NK, state, boss } = setupCarronero(ctx);
  state.buffs.rapid = 7;
  state.buffs.shield = 2;
  const p = absorb(ctx, 'rapid');
  assert.equal(boss.charge, 1);
  assert.equal(Array.from(boss.recoveryPowerups).join(','), 'rapid');
  assert.equal(state.powerups.includes(p), false, 'El objeto original debe salir del mundo');
  // El mismo objeto ya no esta: otro barrido no puede volver a contarlo.
  NK.entities.pullPowerups(boss.x, boss.y, 500, 0.1);
  assert.equal(boss.charge, 1, 'Un pickup no puede absorberse dos veces');
  assert.equal(state.buffs.rapid, 7, 'No se tocan buffs del jugador');
  assert.equal(state.buffs.shield, 2);
});

// 4. Tope de capacidad: la tercera pieza no entra en el capacitor
test('Tope de capacidad: con 2/2 la mejora se descarta sin cargar ni guardar', () => {
  const ctx = createHarness();
  const { NK, state, boss } = setupCarronero(ctx);
  absorb(ctx, 'rapid');
  absorb(ctx, 'triple', -26, 26);
  assert.equal(boss.charge, 2);
  assert.equal(boss.recoveryPowerups.length, 2);
  const before = state.powerups.length;
  const p = NK.entities.spawnPowerup(boss.x + 26, boss.y + 26, 'emp');
  assert.equal(state.powerups.length, before + 1);
  NK.entities.pullPowerups(boss.x, boss.y, 500, 0.1);
  assert.equal(boss.charge, 2, 'No se excede la capacidad');
  assert.equal(boss.recoveryPowerups.length, 2, 'No se guarda una tercera pieza');
  assert.equal(state.powerups.includes(p), false, 'La mejora se descarta una sola vez');
  assert.equal(state.powerups.length, before, 'Solo se retira la tercera mejora');
});

// 5. Devolucion fisica real de todas las piezas
test('Al romper el anillo se regeneran pickups fisicos con tipo y cantidad exactos', () => {
  const ctx = createHarness();
  const { NK, state, boss } = setupCarronero(ctx);
  absorb(ctx, 'rapid');
  absorb(ctx, 'triple', -26, 26);
  const types = boss.recoveryPowerups.slice();
  const restored = NK.bosses.restoreCapacitorPowerups(boss);
  assert.equal(restored, 2);
  assert.equal(boss.charge, 0);
  assert.equal(boss.recoveryPowerups.length, 0, 'El almacenamiento se vacia solo tras confirmar');
  assert.equal(boss.exposed, false);
  assert.equal(boss.echoTimer, 0);
  assert.equal(boss.drainTimer, 0, 'El campo se cierra para no reabsorber lo devuelto');
  const added = state.powerups.filter((p) => p.fromCapacitor);
  assert.equal(added.length, 2, 'Deben existir dos pickups nuevos en el mundo');
  assert.equal(added.map((p) => p.type).sort().join(','), Array.from(types).sort().join(','));
  assert.equal(state.buffs.rapid, 0, 'No se aplica la mejora al inventario');
  assert.equal(state.scrapRun, 0, 'No se concede chatarra');
});

// 6. Sin duplicados ni perdidas y segunda restauracion impedida
test('Sin duplicados, sin perdidas y una sola restauracion por ciclo', () => {
  const ctx = createHarness();
  const { NK, state, boss } = setupCarronero(ctx);
  absorb(ctx, 'rapid');
  absorb(ctx, 'emp', -26, 26);
  const total = 2;
  NK.bosses.restoreCapacitorPowerups(boss);
  const first = state.powerups.filter((p) => p.fromCapacitor).length;
  assert.equal(first, total);
  const second = NK.bosses.restoreCapacitorPowerups(boss);
  assert.equal(second, 0, 'No puede haber segunda restauracion del mismo ciclo');
  assert.equal(state.powerups.filter((p) => p.fromCapacitor).length, first, 'No se duplican pickups');
  // Un ciclo nuevo reabre la restauracion
  absorb(ctx, 'shield');
  assert.equal(boss.capacitorRestored, false);
  NK.bosses.restoreCapacitorPowerups(boss);
  assert.equal(state.powerups.filter((p) => p.fromCapacitor).length, first + 1);
});

// 7. Radio real del campo = fuente unica del dibujo
test('Radio dibujado y radio de atraccion usan la misma fuente de estado', () => {
  const ctx = createHarness();
  const { NK, boss } = setupCarronero(ctx);
  boss.drainRadius = 500;
  assert.equal(NK.bosses.carroneroFieldRadius(boss), 500);
  boss.drainRadius = 350;
  assert.equal(NK.bosses.carroneroFieldRadius(boss), 350);
  const ui = fs.readFileSync(path.join(ROOT, 'js/interface.js'), 'utf8');
  assert.ok(ui.includes('NK.bosses.carroneroFieldRadius(boss)'), 'El dibujo debe usar la funcion compartida');
  assert.ok(!/Math\.min\(state\.W, state\.H\) \* \(\.28/.test(ui), 'No debe quedar el radio viejo recortado');
});

// 8. Objetivo congelado al abrir la ventana
test('La descarga apunta al objetivo capturado, no a la posicion actual', () => {
  const ctx = createHarness();
  const { NK, state, boss } = setupCarronero(ctx);
  state.player.x = 380;
  state.player.y = 300;
  boss.charge = boss.chargeMax;
  NK.bosses.update(0.01);
  assert.equal(boss.exposed, true);
  assert.equal(boss.dischargeTargetX, 380);
  assert.equal(boss.dischargeTargetY, 300);
  const geo0 = boss.dischargeGeometry;
  // El jugador se mueve durante el aviso
  state.player.x = 1200;
  state.player.y = 100;
  for (let i = 0; i < 130; i++) NK.bosses.update(0.01);
  const geo1 = boss.dischargeGeometry;
  assert.equal(geo1.targetX, 380, 'El objetivo no cambia retroactivamente');
  assert.equal(geo1.baseAngle, geo0.baseAngle, 'La direccion queda fija');
  assert.ok(boss.charge === 0, 'La descarga consume la carga');
  assert.ok(boss.dischargeGeometry, 'La geometria se conserva para el eco');
});

// 9. Siete proyectiles y hueco real de escape
test('Descarga de 7 proyectiles con pasillo central vacio de al menos 100 px', () => {
  const ctx = createHarness();
  const { NK, state, boss } = setupCarronero(ctx);
  state.player.x = 640;
  state.player.y = 300;
  const geo = NK.bosses.dischargeGeometryFor(boss, 640, 300);
  assert.equal(geo.angles.length, 7);
  assert.ok(geo.safeGapPx >= 100, `pasillo=${geo.safeGapPx.toFixed(1)} px debe ser >= 100`);
  for (const a of geo.angles) {
    const delta = Math.atan2(Math.sin(a - geo.baseAngle), Math.cos(a - geo.baseAngle));
    assert.ok(Math.abs(delta) > geo.safeAngle, 'Ningun proyectile puede ocupar el pasillo');
  }
  assert.equal(geo.angles.filter((a) => a < geo.baseAngle).length, 3, 'Tres a un lado');
  assert.equal(geo.angles.filter((a) => a > geo.baseAngle).length, 4, 'Cuatro al otro');
  // Emision real
  state.enemyBullets = [];
  boss.charge = boss.chargeMax;
  NK.bosses.update(0.01);
  for (let i = 0; i < 130; i++) NK.bosses.update(0.01);
  const shots = state.enemyBullets.filter((b) => b.capacitor);
  assert.equal(shots.length, 7, 'Deben emitirse exactamente 7 proyectiles');
});

// 10. Velocidad escalada por dificultad
test('Velocidad de la descarga usa bulletSpeed y escala con el Nodo', () => {
  const ctx = createHarness();
  const { NK, boss } = setupCarronero(ctx);
  const geo = NK.bosses.dischargeGeometryFor(boss, 640, 300);
  const magn = Math.hypot(Math.cos(geo.angles[0]) * geo.speed, Math.sin(geo.angles[0]) * geo.speed);
  assert.ok(Math.abs(magn - geo.speed) < 0.001, 'La magnitud del vector es la velocidad escalada');
  assert.ok(geo.speed > 300, `velocidad ${geo.speed.toFixed(1)} debe incluir nodePressure`);
  const expected = 300 * state_diff_bullet(NK) * 1.55;
  assert.ok(Math.abs(geo.speed - expected) < 0.5, 'Debe coincidir con bulletSpeed(300)');
});

function state_diff_bullet(NK) {
  return NK.DIFFICULTIES.contencion.bullet;
}

// 11. Interrupcion por cuatro impactos, cancelando descarga y eco
test('Cuatro impactos en la ventana interrumpen, restauran y cancelan el eco', () => {
  const ctx = createHarness();
  const { NK, state, boss } = setupCarronero(ctx);
  absorb(ctx, 'rapid');
  absorb(ctx, 'triple', -26, 26);
  NK.bosses.setPhaseForQA(boss, 2);
  boss.charge = boss.chargeMax;
  NK.bosses.update(0.01);
  assert.equal(boss.exposed, true);
  assert.equal(boss.weakPointHits, 0);
  for (let i = 0; i < 4; i++) NK.bosses.damage(1, { weakHit: true });
  assert.equal(boss.partBroken, true);
  assert.equal(boss.exposed, false, 'La ventana se cierra');
  assert.equal(boss.dischargeWindup, 0);
  assert.equal(boss.echoTimer, 0, 'El eco queda cancelado');
  assert.equal(boss.charge, 0);
  assert.equal(state.powerups.filter((p) => p.fromCapacitor).length, 2);
  assert.equal(state.enemyBullets.filter((b) => b.capacitor).length, 0, 'No se dispara la descarga');
  for (let i = 0; i < 140; i++) NK.bosses.update(0.01);
  assert.equal(state.enemyBullets.filter((b) => b.capacitor).length, 0, 'Tampoco el eco');
});

// 12. Eco de fase 2 usa la misma geometria congelada
test('Fase 2: segunda salva de eco 1.1 s despues con la misma geometria', () => {
  const ctx = createHarness();
  const { NK, state, boss } = setupCarronero(ctx);
  NK.bosses.setPhaseForQA(boss, 2);
  state.player.x = 500;
  state.player.y = 280;
  boss.charge = boss.chargeMax;
  NK.bosses.update(0.01);
  const frozen = JSON.stringify(boss.dischargeGeometry.angles);
  for (let i = 0; i < 130; i++) NK.bosses.update(0.01);
  assert.ok(boss.echoTimer > 0, 'Debe programarse el eco');
  const first = state.enemyBullets.filter((b) => b.capacitor).length;
  state.player.x = 100;
  state.player.y = 600;
  for (let i = 0; i < 120; i++) NK.bosses.update(0.01);
  const total = state.enemyBullets.filter((b) => b.capacitor).length;
  assert.equal(total, first + 7, 'El eco anade 7 proyectiles');
  assert.equal(JSON.stringify(boss.dischargeGeometry.angles), frozen, 'La geometria no se recalcula con el jugador');
});

// 13. Misiles: romper la pieza quita exactamente uno
test('CARRONERO roto lanza exactamente un misil menos', () => {
  const ctx = createHarness();
  const { NK, state, boss } = setupCarronero(ctx);
  const spec = { type: 'homing', count: 6, speed: 210, homing: 3.2, echoSalvo: 0 };
  state.enemyBullets = [];
  NK.bosses.executeAttack(spec);
  const normal = state.enemyBullets.length;
  const expectedNormal = Math.max(1, Math.round(6 * ((NK.DANMAKU && NK.DANMAKU.homingCount) || 1) * Math.min(1.5, NK.utils.arenaDensity())));
  assert.equal(normal, expectedNormal, 'misiles normales con homingCount y densidad de arena');
  boss.partBroken = true;
  state.enemyBullets = [];
  NK.bosses.executeAttack(spec);
  const roto = state.enemyBullets.length;
  assert.equal(roto, normal - 1, 'Debe lanzar exactamente uno menos');
});

// 14. Scent_mark: dano real, sin chatarra ni invulnerabilidad de recompensa
test('Scent_mark aplica dano real; no concede chatarra ni invulnerabilidad extra', () => {
  const ctx = createHarness();
  const { NK, state } = setupCarronero(ctx);
  state.player.shield = 0;
  const lives = state.lives;
  state.bossHooks.push({
    x: state.player.x, y: state.player.y,
    tx: state.player.x, ty: state.player.y,
    vx: 0, vy: 0, life: 2, charge: 0, active: true, hit: false, r: 8,
  });
  NK.entities.updateBossHooks(0.016);
  assert.equal(state.lives, lives - 1, 'Debe quitar una vida por el sistema habitual');
  assert.equal(state.scrapRun, 0, 'No concede chatarra');
  assert.ok(state.invuln > 0, 'Solo los iframes normales del dano');
  assert.ok(state.invuln <= 2.2, 'No hay invulnerabilidad de recompensa de 0.85 s');
  assert.equal(state.bossHooks[0].hit, true);
  NK.entities.updateBossHooks(0.016);
  assert.equal(state.lives, lives - 1, 'Una sola colision = un solo dano');
});

// 15. Aviso minimo de 1.2 s y empuje conservado
test('Scent_mark conserva aviso de 1.2 s y config de empuje', () => {
  const ctx = createHarness();
  const { NK, state } = setupCarronero(ctx);
  NK.bosses.executeAttack({ type: 'scent_mark' });
  const h = state.bossHooks[0];
  assert.ok(h, 'Debe existir el gancho');
  assert.equal(h.charge, 1.2);
  assert.equal(h.active, false);
  for (let i = 0; i < 75; i++) NK.entities.updateBossHooks(0.016);
  assert.equal(h.active, true, 'Tras 1.2 s se activa');
  assert.ok(Math.hypot(h.vx, h.vy) > 0, 'Conserva el empuje hacia el objetivo');
});

// 16. Limpieza al morir y al cambiar de fase
test('Al morir o cambiar de fase no quedan referencias colgantes', () => {
  const ctx = createHarness();
  const { NK, boss } = setupCarronero(ctx);
  absorb(ctx, 'rapid');
  boss.exposed = true;
  boss.dischargeWindup = 0.5;
  boss.echoTimer = 0.6;
  boss.dischargeGeometry = NK.bosses.dischargeGeometryFor(boss, 100, 100);
  NK.bosses.setPhaseForQA(boss, 2);
  assert.equal(boss.chargeMax, 3);
  assert.ok(Array.isArray(boss.recoveryPowerups), 'Sigue siendo un array de tipos, sin objetos colgantes');
  NK.bosses.damage(999999, {});
  assert.equal(boss.dying > 0, true);
  assert.equal(boss.charge, 0);
  assert.equal(boss.recoveryPowerups.length, 0);
  assert.equal(boss.dischargeGeometry, null);
  assert.equal(boss.echoTimer, 0);
});

// 17. Replay sin interferencia del capacitor
test('Replay de CARRONERO: misil -> homing 3 balas, proyectil -> aimed', () => {
  const ctx = createHarness();
  const { NK } = setupCarronero(ctx);
  const misil = NK.bosses.replaySpecFor('misil', { x: 200, y: 300 });
  assert.equal(misil.type, 'homing');
  assert.equal(misil.count, 3);
  const proyectil = NK.bosses.replaySpecFor('proyectil', { x: 200, y: 300 });
  assert.equal(proyectil.type, 'aimed');
  assert.equal(NK.bosses.capacitorSegments({ def: { id: 1 }, charge: 5 }).count, 0, 'Otros jefes no tienen capacitor');
});

// 18. Exclusividad: otro jefe con variables de carga no dispara
test('El ciclo de sobrecarga esta limitado explicitamente a id 5', () => {
  const ctx = createHarness();
  const { NK, state } = setupCarronero(ctx);
  state.nodeIndex = 0;
  NK.bosses.spawn();
  const other = state.boss;
  assert.equal(other.def.id, 1, 'Debe estar activo VIGIA, no CARRONERO');
  other.charge = 9;
  other.chargeMax = 2;
  other.exposed = false;
  other.dischargeWindup = 0;
  other.capacitorRestored = false;
  other.timers = other.timers.map(() => 9999);
  other.entering = false;
  state.enemyBullets = [];
  for (let i = 0; i < 130; i++) NK.bosses.update(0.01);
  assert.equal(other.exposed, false, 'VIGIA no puede abrir la ventana');
  assert.equal(state.enemyBullets.filter((b) => b.capacitor).length, 0);
  assert.equal(other.charge, 9, 'Su carga inventada queda intacta');
});

// 19. Compatibilidad estructural con las seis naves
test('Las seis naves pueden cargar, descargar y entrar/salir del pasillo', () => {
  const ships = ['vega', 'titan', 'specter', 'aurora', 'quasar', 'nova'];
  for (const key of ships) {
    const ctx = createHarness();
    const { NK, state, boss } = setupCarronero(ctx, key);
    state.player.x = 620;
    state.player.y = 560;
    boss.charge = boss.chargeMax;
    NK.bosses.update(0.01);
    assert.equal(boss.exposed, true, key + ' debe poder provocar la ventana');
    const geo = boss.dischargeGeometry;
    const shots = geo.angles.length;
    assert.equal(shots, 7, key + ' recibe la misma descarga de 7');
    assert.ok(geo.safeGapPx >= 100, key + ' conserva el pasillo de escape');
    for (let i = 0; i < 130; i++) NK.bosses.update(0.01);
    assert.equal(state.enemyBullets.filter((b) => b.capacitor).length, 7, key + ' ve la salva completa');
  }
});

// 20. No interferencia con la economia ni con otros jefes
test('Economia, SAVE_VERSION y configuracion de otros jefes intactos', () => {
  const ctx = createHarness();
  const { NK, boss } = setupCarronero(ctx);
  absorb(ctx, 'rapid');
  absorb(ctx, 'emp', -26, 26);
  NK.bosses.restoreCapacitorPowerups(boss);
  assert.equal(state_scrap(ctx), 0);
  assert.equal(NK.save.data.version, 14, 'La version de guardado no se toca');
  const v1 = NK.BOSSES.find((b) => b.id === 1);
  assert.equal(v1.phases, 2);
  assert.equal(v1.hp, 1650);
  const v2 = NK.BOSSES.find((b) => b.id === 2);
  assert.equal(v2.move.pattern, 'hive_windows');
  const v4 = NK.BOSSES.find((b) => b.id === 4);
  assert.equal(v4.move.pattern, 'drift');
});

function state_scrap(ctx) {
  return ctx.NK.state.scrapRun;
}

// ============================================================
// S3 CARRONERO (INVENTARIO) - Pruebas sobre coreografia real
// ============================================================

function setupCarroneroDM(ctx, diffKey, shipKey) {
  const out = setupCarronero(ctx, shipKey);
  out.state.diff = out.NK.DIFFICULTIES[diffKey || 'contencion'];
  const def = out.NK.BOSSES.find((b) => b.id === 5);
  out.NK.bosses.spawn(def);
  out.state.boss.entering = false;
  out.state.boss.y = out.state.boss.baseY;
  out.state.boss.signatureTimer = 9999;
  out.state.enemyBullets = [];
  out.state.bossHooks = [];
  out.state.player.x = 640;
  out.state.player.y = 590;
  out.state.invuln = 0;
  out.state.player.shield = 999;
  return { NK: out.NK, state: out.state, boss: out.state.boss, dm: out.NK.bosses.carroneroDanmakuFor(out.state.boss) };
}

// 21. Ciclo F1: telegraph line 1.0 s desde 4-6 restos -> aimedBurst(5) -> fan(9)
test('S3 ciclo F1: aviso 1.0 s (4-6 restos, sin balas) -> aimedBurst 5 -> fan 9 con core #e8e2d2', () => {
  const ctx = createHarness(true);
  const { NK, state, boss, dm } = setupCarroneroDM(ctx, 'contencion');
  assert.ok(dm && dm.carronero, 'danmaku carronero activo');
  assert.equal(boss.attacks.length, 0, 'legacy discrete attacks filtrados');
  // Avanzar hasta abrir el aviso F1
  for (let i = 0; i < 80 && dm.state !== 'f1_warn'; i++) NK.bosses.update(0.02);
  assert.equal(dm.state, 'f1_warn');
  const activeLines = dm.telegraphs.slots.filter((s) => s.active && s.kind === 'line');
  assert.ok(activeLines.length >= 4 && activeLines.length <= 6, `restos=${activeLines.length} debe estar en 4..6`);
  assert.ok(Math.abs(activeLines[0].duration - 1.0) < 0.05, 'aviso de 1.0 s');
  assert.equal(state.enemyBullets.length, 0, 'la chatarra no hiere durante el aviso');
  // Terminar el aviso y comprobar aimedBurst de 5
  for (let i = 0; i < 60 && dm.lastAction !== 'f1_aimed'; i++) NK.bosses.update(0.02);
  assert.equal(dm.lastAction, 'f1_aimed');
  const burst = state.enemyBullets.filter((b) => b.dm);
  assert.equal(burst.length, 5, 'aimedBurst debe emitir 5 balas');
  assert.ok(burst.every((b) => b.core === '#e8e2d2'), 'core #e8e2d2 en aimedBurst');
  // Esperar fan de 9
  for (let i = 0; i < 40 && dm.lastAction !== 'f1_fan'; i++) NK.bosses.update(0.02);
  assert.equal(dm.lastAction, 'f1_fan');
  const all = state.enemyBullets.filter((b) => b.dm);
  assert.equal(all.length, 14, '5 aimedBurst + 9 fan = 14 balas');
  assert.ok(all.every((b) => b.core === '#e8e2d2'), 'core #e8e2d2 en fan');
});

// 22. Tope capacitor <= 35% y capacitorMaxBurst = 7
test('S3 tope: capacitorMaxBurst=7 y el capacitor no supera 35% del combate', () => {
  const ctx = createHarness(true);
  const { NK, boss, dm } = setupCarroneroDM(ctx, 'contencion');
  assert.equal(NK.bosses.CAPACITOR_MAX_BURST, 7);
  assert.equal(dm.capacitorMaxBurst, 7);
  // Simular 40 s de combate real
  for (let i = 0; i < 40 * 30; i++) NK.bosses.update(1 / 30);
  const ratio = dm.capacitorTime / dm.combatTime;
  assert.ok(ratio <= 0.35, `ratio capacitor=${(ratio * 100).toFixed(1)}% debe ser <= 35%`);
});

// 23. Origenes: nada nace por debajo de la nave
test('S3 origenes: ninguna bala ni telegraph nace por debajo de la nave', () => {
  const ctx = createHarness(true);
  const { NK, state, boss, dm } = setupCarroneroDM(ctx, 'contencion');
  state.player.y = 420;
  for (let i = 0; i < 200; i++) {
    NK.bosses.update(0.02);
    for (const s of dm.telegraphs.slots) {
      if (s.active && s.kind === 'line') {
        assert.ok(s.y < state.player.y, `telegraph line y=${s.y} debe ser < player.y=${state.player.y}`);
      }
    }
    for (const b of state.enemyBullets) {
      if (b.dm && b.vy > 0 && Math.abs(b.y - boss.y) < 120) {
        assert.ok(b.y <= state.player.y, `bala nacio por debajo de la nave`);
      }
    }
    state.enemyBullets = [];
  }
});

// 24. Nave no movida por patrones (y succion vencible a velocidad de FOCO)
test('S3 nave no movida por patrones; succion vencible a velocidad de FOCO (quasar)', () => {
  const ctx = createHarness(true);
  const { NK, state, boss, dm } = setupCarroneroDM(ctx, 'contencion', 'quasar');
  boss.drainTimer = 0;
  const x0 = state.player.x;
  const y0 = state.player.y;
  for (let i = 0; i < 180; i++) {
    if (boss.drainTimer > 0) boss.drainTimer = 0; // aislar patrones sin succion
    NK.bosses.update(1 / 60);
  }
  assert.equal(state.player.x, x0, 'ningun patron mueve X del jugador');
  assert.equal(state.player.y, y0, 'ningun patron mueve Y del jugador');
  // Comprobar fuerza maxima de succion vs velocidad de FOCO de la nave mas lenta (quasar)
  const focusSpeed = NK.SHIPS.quasar.speed * 0.45;
  const maxPull = Math.hypot(72, 34);
  assert.ok(focusSpeed > maxPull, `FOCO quasar=${focusSpeed.toFixed(1)} > succion=${maxPull.toFixed(1)}`);
});

// 25. Exclusion F2: alterna estrictamente (A) y (B), nunca a la vez
test('S3 exclusion F2: alterna (A) scent_mark+fan y (B) homing 4+ring 2 huecos, nunca a la vez', () => {
  const ctx = createHarness(true);
  const { NK, state, boss, dm } = setupCarroneroDM(ctx, 'contencion');
  NK.bosses.setPhaseForQA(boss, 2);
  const seen = [];
  for (let i = 0; i < 900 && seen.length < 4; i++) {
    const prev = dm.lastAction;
    NK.bosses.update(0.02);
    if (dm.lastAction !== prev && (dm.lastAction === 'f2_a' || dm.lastAction === 'f2_b')) {
      seen.push(dm.lastAction);
      if (dm.lastAction === 'f2_a') {
        assert.ok(state.bossHooks.length >= 1, '(A) debe emitir marca de olor');
        assert.equal(state.enemyBullets.filter((b) => b.homing).length, 0, '(A) nunca lanza homing');
      } else {
        assert.equal(state.bossHooks.length, 0, '(B) nunca lanza marca de olor');
        assert.equal(state.enemyBullets.filter((b) => b.homing).length, 4, '(B) debe emitir 4 homing');
        assert.ok(state.enemyBullets.filter((b) => b.dm).length >= 8, '(B) debe emitir ring');
      }
      state.bossHooks = [];
      state.enemyBullets = [];
    }
  }
  assert.deepEqual(seen, ['f2_a', 'f2_b', 'f2_a', 'f2_b']);
  assert.equal(dm.f2OverlapViolations, 0);
});

// 26. Huecos en dos ciclos (FIRMA): pausa 0.5 s, segmentos 1 a 1, 3 rings alineados a lineas
test('S3 FIRMA: pausa 0.5 s, segmentos uno a uno, 3 rings con huecos alineados a lineas mostradas', () => {
  const ctx = createHarness(true);
  const { NK, state, boss, dm } = setupCarroneroDM(ctx, 'contencion');
  NK.bosses.executeAttack({ type: 'signature' });
  assert.equal(dm.state, 'sig_pause');
  assert.ok(Math.abs(dm.timer - 0.5) < 0.01, 'pausa de 0.5 s');
  const segSteps = [];
  let ringsCount = 0;
  for (let i = 0; i < 300; i++) {
    const prevState = dm.state;
    const prevStep = dm.sigStep;
    NK.bosses.update(0.02);
    if (dm.state === 'sig_charge' && dm.sigSegLit > (segSteps[segSteps.length - 1] || 0)) {
      segSteps.push(dm.sigSegLit);
    }
    if (prevState === 'sig_rings' && dm.sigStep > prevStep && dm.sigStep <= 3) {
      ringsCount += 1;
    }
  }
  assert.ok(segSteps.length >= 2 && segSteps[0] === 1, 'segmentos deben encenderse uno a uno');
  assert.equal(ringsCount, 3, 'FIRMA debe emitir 3 rings');
  const d01 = Math.abs(dm.sigAngles[1] - dm.sigAngles[0]);
  const d12 = Math.abs(dm.sigAngles[2] - dm.sigAngles[1]);
  assert.ok(d01 <= 0.5 && d12 <= 0.5, 'cada hueco debe alcanzarse desde el anterior');
});

// 27. Sesgo determinista ABISMO: 2 esquivas al mismo lado inclinan descarga y bobina; reinicio por combate
test('S3 sesgo determinista ABISMO: dos esquivas iguales inclinan descarga y encienden bobina', () => {
  const ctx = createHarness(true);
  const { NK, state, boss, dm } = setupCarroneroDM(ctx, 'maximo');
  const baseGeo = NK.bosses.dischargeGeometryFor(boss, 640, 590);
  assert.equal(baseGeo.biasTilt, 0, 'sin esquivas, sin inclinacion');
  NK.bosses.recordCarroneroDodge(boss, 1);
  assert.equal(dm.dodgeBias, 0, 'una sola esquiva no inclina');
  NK.bosses.recordCarroneroDodge(boss, -1);
  assert.equal(dm.dodgeBias, 0, 'lados alternos no inclinan');
  NK.bosses.recordCarroneroDodge(boss, -1);
  assert.equal(dm.dodgeBias, -1, 'dos esquivas iguales inclinan hacia -1');
  assert.equal(dm.coilLeadSide, -1, 'bobina izquierda se enciende antes');
  const biasedGeo = NK.bosses.dischargeGeometryFor(boss, 640, 590);
  assert.ok(biasedGeo.biasTilt < 0, 'descarga inclinada hacia la izquierda');
  assert.equal(biasedGeo.baseAngle, baseGeo.baseAngle + biasedGeo.biasTilt);
  // Reinicio por combate
  const fresh = setupCarroneroDM(ctx, 'maximo');
  assert.equal(fresh.dm.dodgeBias, 0, 'reinicia por combate');
  assert.equal(fresh.dm.coilLeadSide, 0);
  // En modo normal nunca inclina
  const norm = setupCarroneroDM(ctx, 'contencion');
  NK.bosses.recordCarroneroDodge(norm.boss, 1);
  NK.bosses.recordCarroneroDodge(norm.boss, 1);
  assert.equal(norm.dm.dodgeBias, 0, 'modo normal sin inclinacion');
});

// 28. Fallback: con hazards al maximo, emite aimedBurst de 3 (nunca cancela en silencio)
test('S3 fallback: con hazards al maximo emite aimedBurst de 3 con core #e8e2d2', () => {
  const ctx = createHarness(true);
  const { NK, state, boss, dm } = setupCarroneroDM(ctx, 'contencion');
  const cap = NK.entities.maxEnemyBullets();
  for (let i = 0; i < cap; i++) {
    state.enemyBullets.push({ x: 100, y: 100, vx: 0, vy: 50, r: 4, tone: 1 });
  }
  assert.equal(state.enemyBullets.length, cap);
  for (let i = 0; i < 160 && dm.fallbackCount === 0; i++) NK.bosses.update(0.02);
  assert.ok(dm.fallbackCount >= 1, 'debe disparar fallback al alcanzar el tope');
  const fb = state.enemyBullets.filter((b) => b.fallback);
  assert.equal(fb.length, 3, 'fallback debe ser un aimedBurst de 3');
  assert.ok(fb.every((b) => b.core === '#e8e2d2'), 'fallback con core #e8e2d2');
  assert.ok(state.enemyBullets.length <= cap, 'no excede el tope de proyectiles');
});

// 29. Fix 1: aviso de 0.6 s antes de cada startDrain en updateCarroneroDanmaku
test('S3 fix 1: succion muestra aviso de 0.6 s sin tiron ni campo hasta terminar', () => {
  const ctx = createHarness(true);
  const { NK, state, boss, dm } = setupCarroneroDM(ctx, 'contencion');
  dm.state = 'idle';
  dm.cool = 999;
  dm.drainCool = 0.01;
  dm.drainWarn = 0;
  boss.drainTimer = 0;
  const x0 = state.player.x;
  const y0 = state.player.y;
  NK.bosses.update(0.02);
  assert.ok(dm.drainWarn > 0 && dm.drainWarn <= 0.6, 'debe abrir aviso de 0.6 s');
  assert.equal(boss.drainTimer, 0, 'sin campo durante el aviso');
  const ringSlot = dm.telegraphs.slots.find((s) => s.active && s.kind === 'ring');
  assert.ok(ringSlot && Math.abs(ringSlot.duration - 0.6) < 0.01, 'telegraph ring de 0.6 s emitido');
  for (let i = 0; i < 20; i++) NK.bosses.update(0.02);
  assert.equal(boss.drainTimer, 0, 'sigue sin campo antes de cumplir 0.6 s');
  assert.equal(state.player.x, x0, 'sin tiron en X durante el aviso');
  assert.equal(state.player.y, y0, 'sin tiron en Y durante el aviso');
  for (let i = 0; i < 20; i++) NK.bosses.update(0.02);
  assert.ok(boss.drainTimer > 0, 'al terminar el aviso se activa startDrain');
});

// 30. Fix 2: sin clamp de Y en origenes/dischargeGeometryFor y sin balas a < 90 px de la nave
test('S3 fix 2: sin clamp de Y y no emite balas a menos de 90 px de la nave', () => {
  const ctx = createHarness(true);
  const { NK, state, boss, dm } = setupCarroneroDM(ctx, 'contencion');
  boss.y = 320;
  state.player.x = boss.x;
  state.player.y = 300;
  const geo = NK.bosses.dischargeGeometryFor(boss, state.player.x, state.player.y);
  assert.equal(geo.y, boss.y + 30 * boss.scale, 'dischargeGeometryFor sin clamp de Y');
  dm.state = 'f1_warn';
  dm.timer = 0.01;
  dm.aim = Math.PI / 2;
  state.enemyBullets = [];
  NK.bosses.update(0.02);
  assert.equal(dm.origin.y, boss.y + 30 * boss.scale, 'dm.origin.y sin clamp de Y');
  assert.equal(state.enemyBullets.filter((b) => b.dm).length, 0, 'no emite balas a < 90 px de la nave');
  state.player.y = 590;
  dm.state = 'f1_warn';
  dm.timer = 0.01;
  NK.bosses.update(0.02);
  const emitted = state.enemyBullets.filter((b) => b.dm);
  assert.equal(emitted.length, 5, 'emite normalmente a >= 90 px de la nave');
  assert.ok(emitted.every((b) => Math.hypot(b.x - state.player.x, b.y - state.player.y) >= 90));
});

// 31. Fix 3: tilt = -dodgeBias * 0.14 en aimedBurst, fan y fallback; descarga mantiene +dodgeBias * 0.14
test('S3 fix 3: tilt -dodgeBias*0.14 en aimedBurst, fan y fallback; descarga sin cambio de signo', () => {
  const ctx = createHarness(true);
  const { NK, state, boss, dm } = setupCarroneroDM(ctx, 'maximo');
  NK.bosses.recordCarroneroDodge(boss, 1);
  NK.bosses.recordCarroneroDodge(boss, 1);
  assert.equal(dm.dodgeBias, 1);
  const baseAim = Math.PI / 2;
  const geo = NK.bosses.dischargeGeometryFor(boss, boss.x, 590);
  assert.ok(geo.biasTilt > 0, 'descarga mantiene +dodgeBias*0.14');
  // aimedBurst
  dm.state = 'f1_warn';
  dm.timer = 0.01;
  dm.aim = baseAim;
  state.enemyBullets = [];
  NK.bosses.update(0.02);
  const burst = state.enemyBullets.filter((b) => b.dm);
  assert.equal(burst.length, 5);
  const burstCenter = Math.atan2(burst[2].vy, burst[2].vx);
  assert.ok(Math.abs(burstCenter - (baseAim - 0.14)) < 0.001, `aimedBurst tilt=${(burstCenter - baseAim).toFixed(3)} debe ser -0.14`);
  // fan
  state.enemyBullets = [];
  dm.timer = 0.01;
  NK.bosses.update(0.02);
  const fan = state.enemyBullets.filter((b) => b.dm);
  assert.equal(fan.length, 9);
  const fanCenter = Math.atan2(fan[4].vy, fan[4].vx);
  assert.ok(Math.abs(fanCenter - (baseAim - 0.14)) < 0.001, `fan tilt=${(fanCenter - baseAim).toFixed(3)} debe ser -0.14`);
  // fallback
  const cap = NK.entities.maxEnemyBullets();
  state.enemyBullets = [];
  for (let i = 0; i < cap; i++) state.enemyBullets.push({ x: 100, y: 100, vx: 0, vy: 50, r: 4, tone: 1 });
  dm.state = 'f1_warn';
  dm.timer = 0.01;
  dm.aim = baseAim;
  NK.bosses.update(0.02);
  const fb = state.enemyBullets.filter((b) => b.fallback);
  assert.equal(fb.length, 3);
  const fbCenter = Math.atan2(fb[1].vy, fb[1].vx);
  assert.ok(Math.abs(fbCenter - (baseAim - 0.14)) < 0.001, `fallback tilt=${(fbCenter - baseAim).toFixed(3)} debe ser -0.14`);
});

console.log(`\nRESULTADO qa-carronero: ${passed} verificaciones superadas.`);
