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

function createHarness() {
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
  for (const file of ['js/rng.js', 'js/config.js', 'js/core.js', 'js/entities.js', 'js/bosses.js', 'js/director.js']) {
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
  assert.equal(v1.hp, 960);
  const v2 = NK.BOSSES.find((b) => b.id === 2);
  assert.equal(v2.move.pattern, 'hive_windows');
  const v4 = NK.BOSSES.find((b) => b.id === 4);
  assert.equal(v4.move.pattern, 'drift');
});

function state_scrap(ctx) {
  return ctx.NK.state.scrapRun;
}

console.log(`\nRESULTADO qa-carronero: ${passed} verificaciones superadas.`);
