/* ============================================================
   ECO - Protocolo Kraken
   FX de la nave del jugador desde assets/effects/ship_fx_sheet.png.
   Hoja 384x128 RGBA: rejilla 12x4 de celdas 32x32, sin padding.
     fila 0 propulsores (3 frames x 3 paletas: menta, bronce, coral)
     fila 1 dash / evasion (4 frames x 3 paletas)
     fila 2 dano (0-2 chispas, 3 brasa, 4 humo, 5 micro-fuego)
     fila 3 luz de ala (0-1 menta lista, 2-3 coral casco bajo)
   Si la imagen no ha cargado, no dibuja nada: el render procedural
   de la nave sigue intacto.
   ============================================================ */
(function (NK) {
  'use strict';

  const KEY = 'effects/ship-fx-sheet.png';
  const CELL = 32;

  // Columna inicial de cada paleta en las filas 0 y 1.
  const THRUSTER_COL = { mint: 0, bronze: 3, coral: 6 };
  const DASH_COL = { mint: 0, bronze: 4, coral: 8 };

  // Offset de toberas por nave, en unidades del radio de hitbox.
  const THRUSTERS = {
    vega: [[-0.34, 0.95], [0.34, 0.95]],
    titan: [[-0.62, 0.78], [0.62, 0.78], [-0.26, 1.02], [0.26, 1.02]],
    specter: [[0, 1.02]],
    aurora: [[-0.52, 0.72], [0.52, 0.72]],
    quasar: [[-0.30, 0.98], [0.30, 0.98]],
    nova: [[-0.32, 1.00], [0.32, 1.00]],
  };
  const DEFAULT_THRUSTERS = [[0, 1.0]];

  // Luces de ala por nave, en unidades del radio de hitbox.
  const WINGS = {
    vega: [[-0.66, 0.10], [0.66, 0.10]],
    titan: [[-0.88, -0.10], [0.88, -0.10]],
    specter: [[-0.46, 0.06], [0.46, 0.06]],
    aurora: [[-0.82, 0.10], [0.82, 0.10]],
    quasar: [[-0.62, -0.10], [0.62, -0.10]],
    nova: [[-0.72, 0.10], [0.72, 0.10]],
  };
  const DEFAULT_WINGS = [[-0.36, 0], [0.36, 0]];

  let image = null;
  let lastTime = -1;
  let dashClock = 0;
  let damageClock = 0;
  let prevInvuln = 0;

  function ensureImage() {
    if (image) return image;
    if (!NK.assets || typeof NK.assets.get !== 'function') return null;
    const cached = NK.assets.get(KEY);
    if (cached && cached.width) { image = cached; return image; }
    if (typeof NK.assets.load === 'function') {
      NK.assets.load(KEY).then((img) => {
        if (img && img.width) image = img;
      }).catch(() => { /* fallback procedural */ });
    }
    return null;
  }

  function localPlayer(st) {
    const p = st && st.player;
    return Array.isArray(p) ? p[0] : p;
  }

  function paintKey() {
    const settings = NK.save && NK.save.data && NK.save.data.settings;
    return (settings && settings.paint) || 'standard';
  }

  /* Paleta de propulsores/dash: coral manda si el casco esta critico o la
     pintura es de LEVIATAN; bronce para cascos pesados o cobre; menta por
     defecto y para las pinturas de espora/traza. */
  function paletteFor(shipKey, lowHull) {
    if (lowHull) return 'coral';
    const paint = paintKey();
    if (paint === 'leviathan') return 'coral';
    if (paint === 'copper') return 'bronze';
    if (paint === 'spore' || paint === 'echoTrace') return 'mint';
    if (shipKey === 'titan' || shipKey === 'quasar') return 'bronze';
    return 'mint';
  }

  function cellSize(st, factor) {
    const dpr = (st && Number(st.DPR)) || 1;
    const integerScale = Math.max(1, Math.round(dpr));
    return CELL * integerScale / dpr * (factor || 1);
  }

  function drawCell(c, col, row, x, y, size, rotation, alpha) {
    if (!image) return;
    c.save();
    c.globalAlpha = alpha == null ? 1 : alpha;
    c.translate(x, y);
    if (rotation) c.rotate(rotation);
    c.imageSmoothingEnabled = false;
    c.drawImage(image, col * CELL, row * CELL, CELL, CELL,
      -size / 2, -size / 2, size, size);
    c.restore();
  }

  function tick(st, p) {
    const t = Number(st && st.time) || 0;
    const dt = lastTime < 0 ? 0 : Math.min(0.1, Math.max(0, t - lastTime));
    lastTime = t;

    const inv = Number(p && p.invuln) || 0;
    // Subida brusca de invulnerabilidad = impacto de escudo (1.2), casco
    // (2.2) o reaparicion. El dash (.52) queda fuera a proposito.
    if (inv >= 1 && inv > prevInvuln + 0.25) damageClock = 0.55;
    prevInvuln = inv;

    const dashing = p && (Number(p.dodgeTime) > 0
      || (inv > 0 && Number(st && st.dodgeCooldown) > 1));
    dashClock = dashing ? dashClock + dt : 0;
    if (damageClock > 0) damageClock = Math.max(0, damageClock - dt);
  }

  /* Capa trasera: propulsores, estela de dash y dano sutil. */
  function drawBehind(c, st) {
    const p = localPlayer(st);
    if (!p || p.alive === false) return;
    if (!ensureImage()) return;
    tick(st, p);

    const r = Number(p.r) || 14;
    const shipKey = (st.ship && st.ship.key) || p.shipKey || 'vega';
    const lowHull = Number(p.lives) <= 1;
    const palette = paletteFor(shipKey, lowHull);
    const size = cellSize(st, 1);
    const t = Number(st.time) || 0;

    const plumeFrame = Math.floor(t * 12) % 3;
    const thrusters = THRUSTERS[shipKey] || DEFAULT_THRUSTERS;
    for (const [ox, oy] of thrusters) {
      drawCell(c, THRUSTER_COL[palette] + plumeFrame, 0,
        p.x + ox * r, p.y + oy * r, size, 0, .9);
    }

    if (dashClock > 0) {
      const frame = Math.min(3, Math.floor(dashClock / 0.055));
      // Ojo: un 0 es una direccion valida (dash horizontal). El viejo
      // `|| -1` convertia dodgeY=0 en -1 y giraba el dash 45 grados.
      const dashDx = Number.isFinite(Number(p.dodgeX)) ? Number(p.dodgeX) : 0;
      const dashDy = Number.isFinite(Number(p.dodgeY)) ? Number(p.dodgeY) : -1;
      const ang = Math.atan2(dashDy, dashDx);
      // El arte de dash apunta a la derecha: rotarlo al angulo del movimiento
      // ya alinea la punta con el morro. Se dibuja detras de la nave, a lo
      // largo de la direccion contraria, para que no quede tapado por el casco.
      const back = r * 1.5;
      drawCell(c, DASH_COL[palette] + frame, 1,
        p.x - Math.cos(ang) * back, p.y - Math.sin(ang) * back, size, ang, .8);
    }

    if (damageClock > 0) {
      const frame = Math.min(2, Math.floor((0.55 - damageClock) / 0.12));
      drawCell(c, frame, 2, p.x, p.y - r * .3, size, 0, .95);
    }

    if (lowHull) {
      const pulse = .40 + .22 * Math.sin(t * 7);
      drawCell(c, 3, 2, p.x, p.y - r * .1, size * .5, 0, pulse);
      drawCell(c, 4, 2, p.x + r * .22, p.y - r * .5, size * .5, 0, pulse * .6);
      drawCell(c, 5, 2, p.x - r * .22, p.y - r * .45, size * .5, 0, pulse * .55);
    }
  }

  /* Capa frontal: luces de ala. Menta cuando el dash esta listo,
     coral cuando el casco esta bajo. */
  function drawFront(c, st) {
    const p = localPlayer(st);
    if (!p || p.alive === false || !image) return;
    const r = Number(p.r) || 14;
    const lowHull = Number(p.lives) <= 1;
    const ready = Number(st.dodgeCooldown) <= 0;
    if (!lowHull && !ready) return;

    const t = Number(st.time) || 0;
    const frame = Math.floor(t * 6) % 2;
    const size = cellSize(st, .5);
    const shipKey = (st.ship && st.ship.key) || p.shipKey || 'vega';
    const wings = WINGS[shipKey] || DEFAULT_WINGS;
    for (const [ox, oy] of wings) {
      if (lowHull) drawCell(c, 2 + frame, 3, p.x + ox * r, p.y + oy * r, size, 0, .8);
      else drawCell(c, frame, 3, p.x + ox * r, p.y + oy * r, size, 0, .62);
    }
  }

  NK.shipFx = {
    KEY,
    drawBehind,
    drawFront,
    paletteFor,
    ensureImage,
    ready: () => !!image,
  };

  // Precarga temprana; si falla, el juego sigue con la nave procedural.
  ensureImage();
})(window.NK);
