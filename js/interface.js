/* ============================================================
   Eco - Protocolo Kraken
   Interfaz, controles y representacion en canvas.
   Solo usa el estado y los modulos de juego que ya existen.
   ============================================================ */
(function (NK) {
  'use strict';

  const state = NK.state;
  const U = NK.utils;
  const A = NK.audio;
  const byId = (id) => document.getElementById(id);
  const canvas = byId('game');
  const displayCtx = canvas.getContext('2d', { alpha: false });
  const sceneCanvas = document.createElement('canvas');
  const ctx = sceneCanvas.getContext('2d', { alpha: false });
  const overlay = byId('overlay');
  const atlasOverlay = byId('atlas-overlay');
  const atlasOverlayMount = byId('atlas-overlay-mount');
  const landing = byId('landing-screen');
  const landingArt = byId('landing-art');
  const genomeCover = byId('genome-cover');
  const panel = byId('panel-content');
  let atlasFrame = null;
  let atlasReturnMode = null;
  let atlasReturnFocus = null;

  function closeAtlasOverlay() {
    if (!atlasOverlay || atlasOverlay.hidden) return;
    if (atlasFrame) atlasFrame.remove();
    atlasFrame = null;
    atlasOverlay.hidden = true;
    document.body.classList.remove('atlas-overlay-open');
    if (atlasReturnMode === 'playing' && state.mode === 'paused') state.mode = 'playing';
    atlasReturnMode = null;
    if (atlasReturnFocus && atlasReturnFocus.isConnected && typeof atlasReturnFocus.focus === 'function') atlasReturnFocus.focus();
    atlasReturnFocus = null;
  }

  function openAtlasOverlay() {
    if (!atlasOverlay || !atlasOverlayMount || atlasFrame) return;
    atlasReturnMode = state.mode;
    atlasReturnFocus = document.activeElement;
    if (state.mode === 'playing') state.mode = 'paused';
    atlasOverlay.hidden = false;
    document.body.classList.add('atlas-overlay-open');
    atlasFrame = document.createElement('iframe');
    atlasFrame.className = 'atlas-overlay-frame';
    atlasFrame.title = 'Atlas de KRAKEN';
    atlasFrame.src = 'atlas.html?embed=1';
    atlasOverlayMount.appendChild(atlasFrame);
    window.setTimeout(() => { if (atlasFrame) atlasFrame.focus(); }, 0);
  }

  window.addEventListener('message', (event) => {
    if (!atlasFrame || event.source !== atlasFrame.contentWindow) return;
    if (event.origin !== window.location.origin) return;
    if (event.data && event.data.type === 'eco-atlas-close') closeAtlasOverlay();
  });
  window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && atlasOverlay && !atlasOverlay.hidden) {
      event.preventDefault();
      event.stopImmediatePropagation();
      closeAtlasOverlay();
    }
  });
  const vigiaAtlas = new Image();
  vigiaAtlas.decoding = 'async';
  const SPRITE_ATLASES = {};
  const SPRITE_FILES = {
    common: 'assets/sprites/atlases/common.webp',
    resistant: 'assets/sprites/atlases/resistant.webp',
    special: 'assets/sprites/atlases/special.webp',
    combat: 'assets/sprites/atlases/combat.webp',
    'boss-vigia': 'assets/sprites/atlases/boss-vigia.webp',
    'boss-colmena': 'assets/sprites/atlases/boss-colmena.webp',
    'boss-taladro': 'assets/sprites/atlases/boss-taladro.webp',
    'boss-espiral': 'assets/sprites/atlases/boss-espiral.webp',
    'boss-carronero': 'assets/sprites/atlases/boss-carronero.webp',
    'boss-leviatan': 'assets/sprites/atlases/boss-leviatan.webp',
    'boss-cancerbero': 'assets/sprites/atlases/boss-cancerbero.webp',
    'boss-oraculo': 'assets/sprites/atlases/boss-oraculo.webp',
    'boss-geminis': 'assets/sprites/atlases/boss-geminis.webp',
    'boss-forja': 'assets/sprites/atlases/boss-forja.webp',
    'boss-vigia-max': 'assets/sprites/atlases/boss-vigia-max.webp',
    'boss-colmena-max': 'assets/sprites/atlases/boss-colmena-max.webp',
    'boss-taladro-max': 'assets/sprites/atlases/boss-taladro-max.webp',
    'boss-espiral-max': 'assets/sprites/atlases/boss-espiral-max.webp',
    'boss-carronero-max': 'assets/sprites/atlases/boss-carronero-max.webp',
    'boss-geminis-max': 'assets/sprites/atlases/boss-geminis-max.webp',
    'boss-forja-max': 'assets/sprites/atlases/boss-forja-max.webp',
    'boss-cancerbero-max': 'assets/sprites/atlases/boss-cancerbero-max.webp',
    'boss-oraculo-max': 'assets/sprites/atlases/boss-oraculo-max.webp',
    'boss-leviatan-max': 'assets/sprites/atlases/boss-leviatan-max.webp',
    echoes: 'assets/sprites/atlases/echoes.webp',
    'guardian-alveolo': 'assets/sprites/atlases/guardian-alveolo.webp',
    'guardian-reverso': 'assets/sprites/atlases/guardian-reverso.webp',
    'guardian-sincro': 'assets/sprites/atlases/guardian-sincro.webp',
    'guardian-bastion': 'assets/sprites/atlases/guardian-bastion.webp',
    'guardian-presagio': 'assets/sprites/atlases/guardian-presagio.webp',
    'guardian-vestigial': 'assets/sprites/atlases/guardian-vestigial.webp',
    'guardian-crisol': 'assets/sprites/atlases/guardian-crisol.webp',
    'guardian-antifona': 'assets/sprites/atlases/guardian-antifona.webp',
    ships: 'assets/sprites/atlases/ships.webp',
    'ships-mk2-6': 'assets/ships/ships-mk2-6.webp',
    'ship-skins': 'assets/ships/ship-skins.webp',
    'ships-paint-copper': 'assets/ships/paints/ships-cobre_salvamento.webp',
    'ships-paint-spore': 'assets/ships/paints/ships-espora_eco.webp',
    'ships-paint-bone': 'assets/ships/paints/ships-marfil_ooteca.webp',
    'ships-paint-echoTrace': 'assets/ships/paints/ships-traza_eco.webp',
    'ships-paint-leviathan': 'assets/ships/paints/ships-manto_terminal.webp',
    'ships-mk2-paint-copper': 'assets/ships/paints/ships-mk2-cobre_salvamento.webp',
    'ships-mk2-paint-spore': 'assets/ships/paints/ships-mk2-espora_eco.webp',
    'ships-mk2-paint-bone': 'assets/ships/paints/ships-mk2-marfil_ooteca.webp',
    'ships-mk2-paint-echoTrace': 'assets/ships/paints/ships-mk2-traza_eco.webp',
    'ships-mk2-paint-leviathan': 'assets/ships/paints/ships-mk2-manto_terminal.webp',
    'effects-explosions': 'assets/sprites/atlases/effects-explosions.webp',
    'effects-energy': 'assets/sprites/atlases/effects-energy.webp',
    'effect-purge': 'assets/sprites/effects/purge.webp',
    'effect-graze': 'assets/sprites/effects/graze.webp',
    'effect-dash': 'assets/sprites/effects/dash.webp',
    'effect-emp': 'assets/sprites/effects/emp.webp',
    'effect-seal-break': 'assets/sprites/effects/seal-break.webp',
    'effect-silence-pulse': 'assets/sprites/effects/silence-pulse.webp',
    'effect-coop-rescue': 'assets/sprites/effects/coop-rescue.webp',
    projectiles: 'assets/sprites/projectiles/proyectiles_canon_atlas.webp',
    'ship-vega': 'assets/ships/vega.webp',
    'ship-titan': 'assets/ships/titan.webp',
    'ship-specter': 'assets/ships/specter.webp',
    'ship-aurora': 'assets/ships/aurora.webp',
    'ship-quasar': 'assets/ships/quasar.webp',
    'ship-nova': 'assets/ships/nova.webp',
    'coop-beacon-fallen': 'assets/ships/coop-beacon-fallen.webp',
    'eco-scar-reprint': 'assets/ships/eco-scar-reprint.webp',
    'eco-scar-relee': 'assets/ships/eco-scar-relee.webp',
    'coop-squad-ring': 'assets/ships/coop-squad-ring.webp',
    'ui-seal-intact': 'assets/sprites/ui/seal-intact.webp',
    'ui-seal-broken': 'assets/sprites/ui/seal-broken.webp',
    'ui-kraken-relee': 'assets/sprites/ui/kraken-relee.webp',
    'ui-coop-route': 'assets/sprites/ui/coop-route.webp',
    'ui-proto-contencion': 'assets/sprites/ui/proto-contencion.webp',
    'ui-proto-cerco': 'assets/sprites/ui/proto-cerco.webp',
    'ui-proto-cero': 'assets/sprites/ui/proto-cero.webp',
    'ui-proto-abismo': 'assets/sprites/ui/proto-abismo.webp',
    'ui-coop-host': 'assets/sprites/ui/coop-host.webp',
    'ui-coop-guest': 'assets/sprites/ui/coop-guest.webp',
    'ui-coop-reconnect': 'assets/sprites/ui/coop-reconnect.webp',
    'ui-coop-fallen': 'assets/sprites/ui/coop-fallen.webp',
    'fx-graft-phase': 'assets/sprites/atlases/fx-graft-phase.webp',
    'fx-laser-column': 'assets/sprites/atlases/fx-laser-column.webp',
    'fx-laser-hostile': 'assets/sprites/atlases/fx-laser-hostile.webp',
    'laser-thin': 'assets/sprites/atlases/laser-thin-4f.png',
    'laser-beam-crimson': 'assets/sprites/atlases/laser-beam-crimson-4f.png',
    'laser-wall-hazard': 'assets/sprites/atlases/laser-wall-hazard-4f.png',
    'laser-telegraph-rail': 'assets/sprites/atlases/laser-telegraph-rail-4f.png',
    'laser-scar-thermal': 'assets/sprites/atlases/laser-scar-thermal-4f.png',
    'fx-synergy-badges': 'assets/sprites/atlases/fx-synergy-badges.webp',
    'fx-phase-shockwave': 'assets/sprites/atlases/fx-phase-shockwave.webp',
    'fx-graze-spark': 'assets/sprites/atlases/fx-graze-spark.webp',
    'fx-seal-break': 'assets/sprites/atlases/fx-seal-break.webp',
    'fx-emp-pulse': 'assets/sprites/atlases/fx-emp-pulse.webp',
    'fx-singularity': 'assets/sprites/atlases/fx-singularity.webp',
    'fx-reprint-burst': 'assets/sprites/atlases/fx-reprint-burst.webp',
    'fx-prism-aura': 'assets/sprites/atlases/fx-prism-aura.webp',
    'fx-nacre-shards': 'assets/sprites/atlases/fx-nacre-shards.webp',
    'ui-weakpoint-reticle': 'assets/sprites/atlases/ui-weakpoint-reticle.webp',
    'ui-power-edge-arrow': 'assets/sprites/atlases/ui-power-edge-arrow.webp',
    'ui-contract-stamp': 'assets/sprites/atlases/ui-contract-stamp.webp',
    'ui-mirror-mode-badge': 'assets/sprites/atlases/ui-mirror-mode-badge.webp',
    'fx-mirror-echo': 'assets/sprites/atlases/fx-mirror-echo.webp',
    'fx-mirror-boss-aura': 'assets/sprites/atlases/fx-mirror-boss-aura.webp',
    'fx-fusion-aura': 'assets/sprites/atlases/fx-fusion-aura.webp',
    'ui-genome-helix': 'assets/sprites/atlases/ui-genome-helix.webp',
    'boss-semilla': 'assets/sprites/atlases/boss-semilla.webp',
    'boss-semilla-max': 'assets/sprites/atlases/boss-semilla-max.webp',
    'fx-semilla-open': 'assets/sprites/atlases/fx-semilla-open.webp',
    'ui-node0-intro': 'assets/sprites/atlases/ui-node0-intro.webp',
    'enemy-parasito': 'assets/sprites/atlases/enemy-parasito.webp',
    'fx-parasito-steal': 'assets/sprites/atlases/fx-parasito-steal.webp',
    'fx-parasito-release': 'assets/sprites/atlases/fx-parasito-release.webp',
    'ui-parasito-icon': 'assets/sprites/atlases/ui-parasito-icon.webp',
    'ui-skin-final-badges': 'assets/sprites/atlases/ui-skin-final-badges.webp',
    'ui-node-relics': 'assets/sprites/atlases/ui-node-relics.webp',
    'ui-pilot-imprints': 'assets/sprites/atlases/ui-pilot-imprints.webp',
    'ui-ending-cards': 'assets/sprites/atlases/ui-ending-cards.webp',
    'ui-fusion-icons': 'assets/sprites/atlases/ui-fusion-icons.webp',
    'ui-icons': 'assets/sprites/atlases/ui-icons.webp',
    'ui-powers-1': 'assets/sprites/atlases/ui-powers-1.webp',
    'ui-powers-2': 'assets/sprites/atlases/ui-powers-2.webp',
    'ui-cursor': 'assets/sprites/atlases/ui-cursor.webp',
    'achievement-icons': 'assets/sprites/atlases/achievement-icons.webp',
    'cover-scars': 'assets/sprites/atlases/cover-scars.webp',
    'cover-routes': 'assets/sprites/atlases/cover-routes.webp',
    'cover-memory': 'assets/sprites/atlases/cover-memory.webp',
    'cover-cero': 'assets/sprites/atlases/cover-cero.webp',
    'cover-nodes': 'assets/sprites/atlases/cover-nodes.webp',
    'cover-leviathan': 'assets/sprites/atlases/cover-leviathan.webp',
    'cover-routes-anim': 'assets/sprites/atlases/cover-routes-anim.webp',
    'hazards-destructible': 'assets/sprites/atlases/hazards-destructible.webp',
    'terrain-hazards': 'assets/sprites/atlases/terrain-hazards.webp',
    'bullets-fx': 'assets/sprites/atlases/bullets-fx.webp',
    'boss-organs-fx': 'assets/sprites/atlases/boss-organs-fx.webp',
    'fx-telegraphs': 'assets/sprites/atlases/fx-telegraphs.webp',
  };
  /* Atlas canon de proyectiles (8x2 celdas de 32 px). Solo dibujo: el hitbox
     sigue siendo b.r. La rotacion se aplica a las familias direccionales. */
  const PROJECTILE_CELLS = {
    aguja_presagio: { col: 0, row: 0 },
    hex_colmena: { col: 1, row: 0 },
    escoria_forja: { col: 2, row: 0 },
    esquirla_cancerbero: { col: 3, row: 0 },
    capsula_geminis_coral: { col: 4, row: 0 },
    capsula_geminis_cyan: { col: 5, row: 0 },
    anillo_reverso: { col: 6, row: 0 },
    dardo_vigia: { col: 7, row: 0 },
    orbe_oraculo: { col: 0, row: 1 },
    pulso_crisol: { col: 1, row: 1 },
    malla_antifona: { col: 2, row: 1 },
    barrera_bastion: { col: 3, row: 1 },
    perseguidor_leviatan: { col: 4, row: 1 },
    capsula_fragmento: { col: 5, row: 1 },
    espora_alveolo: { col: 6, row: 1 },
    drenaje_carronero: { col: 7, row: 1 },
  };
  const PROJECTILE_ROTATING = new Set([
    'aguja_presagio', 'dardo_vigia', 'esquirla_cancerbero', 'pulso_crisol',
    'perseguidor_leviatan', 'capsula_geminis_coral', 'capsula_geminis_cyan', 'capsula_fragmento',
  ]);
  /* Cache offscreen 100 % procedural de las 16 familias canon de proyectiles
     (64x64 px para nitidez en DPR 2-3). Se genera una sola vez por paleta
     (base vs. ABISMO) y en combate solo dibuja con drawImage (0 alocaciones). */
  const PROJECTILE_CACHE_SIZE = 64;
  const projectileCache = { base: null, abismo: null };

  function renderProjectileFamily(family, abyss) {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const S = PROJECTILE_CACHE_SIZE;
    const H = S / 2;
    const cnv = document.createElement('canvas');
    cnv.width = S;
    cnv.height = S;
    const g = cnv.getContext('2d');
    if (!g) return null;

    const rim = abyss ? '#0b0710' : '#080d1a';
    const core = '#e8e2d2';
    const mint = abyss ? '#6be8dc' : '#78d8c2';
    const mintDeep = abyss ? '#247e78' : '#35796e';
    const amber = abyss ? '#e57a50' : '#d19a62';
    const amberDeep = abyss ? '#8a351e' : '#7d522a';
    const coral = abyss ? '#e03a4e' : '#c66c68';
    const coralDeep = abyss ? '#7a1222' : '#a84e58';
    const steel = abyss ? '#a63a4c' : '#8b9aa8';

    g.save();
    g.translate(H, H);
    g.lineJoin = 'round';
    g.lineCap = 'round';

    const drawCore = (rx, ry, ox) => {
      g.fillStyle = core;
      g.beginPath();
      if (ry && ry !== rx) {
        g.ellipse(ox || 0, 0, rx, ry, 0, 0, Math.PI * 2);
      } else {
        g.arc(ox || 0, 0, rx, 0, Math.PI * 2);
      }
      g.fill();
    };

    switch (family) {
      case 'aguja_presagio': {
        g.fillStyle = amber;
        g.strokeStyle = rim;
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(26, 0);
        g.lineTo(-4, -9);
        g.lineTo(-24, 0);
        g.lineTo(-4, 9);
        g.closePath();
        g.fill(); g.stroke();
        drawCore(11, 3.2, 4);
        break;
      }
      case 'hex_colmena': {
        g.fillStyle = steel;
        g.strokeStyle = rim;
        g.lineWidth = 3.2;
        g.beginPath();
        for (let i = 0; i < 6; i++) {
          const a = (i * Math.PI) / 3;
          const px = Math.cos(a) * 20;
          const py = Math.sin(a) * 20;
          if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
        }
        g.closePath();
        g.fill(); g.stroke();
        g.strokeStyle = abyss ? coral : mint;
        g.lineWidth = 2.2;
        g.beginPath();
        for (let i = 0; i < 6; i++) {
          const a = (i * Math.PI) / 3;
          const px = Math.cos(a) * 12;
          const py = Math.sin(a) * 12;
          if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
        }
        g.closePath();
        g.stroke();
        drawCore(6.5);
        break;
      }
      case 'escoria_forja': {
        g.fillStyle = amberDeep;
        g.strokeStyle = rim;
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(20, -4); g.lineTo(8, -18); g.lineTo(-14, -14);
        g.lineTo(-21, 3); g.lineTo(-9, 18); g.lineTo(13, 14);
        g.closePath();
        g.fill(); g.stroke();
        g.fillStyle = amber;
        g.beginPath();
        g.arc(0, 0, 11, 0, Math.PI * 2);
        g.fill();
        drawCore(6.2);
        break;
      }
      case 'esquirla_cancerbero': {
        g.fillStyle = coral;
        g.strokeStyle = rim;
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(24, 0);
        g.lineTo(-12, -16);
        g.lineTo(-4, 0);
        g.lineTo(-12, 16);
        g.closePath();
        g.fill(); g.stroke();
        drawCore(8, 3.8, 4);
        break;
      }
      case 'capsula_geminis_coral': {
        // Silueta alargada con aletas traseras en coral/carmesi y barra central
        g.fillStyle = coralDeep;
        g.strokeStyle = rim;
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(23, 0);
        g.lineTo(10, -11);
        g.lineTo(-18, -15);
        g.lineTo(-12, -6);
        g.lineTo(-22, 0);
        g.lineTo(-12, 6);
        g.lineTo(-18, 15);
        g.lineTo(10, 11);
        g.closePath();
        g.fill(); g.stroke();
        g.fillStyle = coral;
        g.beginPath();
        g.ellipse(1, 0, 14, 7.5, 0, 0, Math.PI * 2);
        g.fill();
        drawCore(9.5, 3.4, 2);
        break;
      }
      case 'capsula_geminis_cyan': {
        // Silueta romboidal/cristalina con doble arco cian/menta y nucleo diamante
        g.fillStyle = mintDeep;
        g.strokeStyle = rim;
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(22, 0);
        g.lineTo(2, -18);
        g.lineTo(-16, -9);
        g.lineTo(-20, 0);
        g.lineTo(-16, 9);
        g.lineTo(2, 18);
        g.closePath();
        g.fill(); g.stroke();
        g.strokeStyle = mint;
        g.lineWidth = 3;
        g.beginPath();
        g.arc(0, 0, 12, -Math.PI * 0.72, -Math.PI * 0.18);
        g.stroke();
        g.beginPath();
        g.arc(0, 0, 12, Math.PI * 0.18, Math.PI * 0.72);
        g.stroke();
        g.fillStyle = core;
        g.beginPath();
        g.moveTo(9, 0); g.lineTo(0, -6.5); g.lineTo(-9, 0); g.lineTo(0, 6.5);
        g.closePath();
        g.fill();
        break;
      }
      case 'anillo_reverso': {
        g.strokeStyle = rim;
        g.lineWidth = 9;
        g.beginPath(); g.arc(0, 0, 16, 0, Math.PI * 2); g.stroke();
        g.strokeStyle = abyss ? coral : mint;
        g.lineWidth = 4.5;
        g.beginPath(); g.arc(0, 0, 16, 0.25, Math.PI - 0.25); g.stroke();
        g.beginPath(); g.arc(0, 0, 16, Math.PI + 0.25, Math.PI * 2 - 0.25); g.stroke();
        drawCore(6.5);
        break;
      }
      case 'dardo_vigia': {
        g.fillStyle = amber;
        g.strokeStyle = rim;
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(25, 0);
        g.lineTo(2, -11);
        g.lineTo(-19, -7);
        g.lineTo(-13, 0);
        g.lineTo(-19, 7);
        g.lineTo(2, 11);
        g.closePath();
        g.fill(); g.stroke();
        drawCore(7.5, 4.2, 5);
        break;
      }
      case 'orbe_oraculo': {
        g.fillStyle = abyss ? coralDeep : '#33445e';
        g.strokeStyle = rim;
        g.lineWidth = 3;
        g.beginPath(); g.arc(0, 0, 18, 0, Math.PI * 2); g.fill(); g.stroke();
        g.strokeStyle = abyss ? coral : mint;
        g.lineWidth = 2.6;
        g.beginPath(); g.arc(0, 0, 13, 0, Math.PI * 2); g.stroke();
        drawCore(7.5);
        break;
      }
      case 'pulso_crisol': {
        g.fillStyle = amber;
        g.strokeStyle = rim;
        g.lineWidth = 3;
        g.beginPath();
        g.arc(-4, 0, 20, -1.15, 1.15);
        g.arc(-11, 0, 15, 1.05, -1.05, true);
        g.closePath();
        g.fill(); g.stroke();
        drawCore(6.5, 8.5, 8);
        break;
      }
      case 'malla_antifona': {
        g.fillStyle = abyss ? coralDeep : mintDeep;
        g.strokeStyle = rim;
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(0, -20); g.lineTo(20, 0); g.lineTo(0, 20); g.lineTo(-20, 0);
        g.closePath();
        g.fill(); g.stroke();
        g.strokeStyle = abyss ? coral : mint;
        g.lineWidth = 2.4;
        g.beginPath();
        g.moveTo(-13, 0); g.lineTo(13, 0);
        g.moveTo(0, -13); g.lineTo(0, 13);
        g.stroke();
        drawCore(6.4);
        break;
      }
      case 'barrera_bastion': {
        g.fillStyle = steel;
        g.strokeStyle = rim;
        g.lineWidth = 3.2;
        g.beginPath();
        for (let i = 0; i < 8; i++) {
          const a = (i * Math.PI) / 4 + Math.PI / 8;
          const px = Math.cos(a) * 19;
          const py = Math.sin(a) * 19;
          if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
        }
        g.closePath();
        g.fill(); g.stroke();
        g.strokeStyle = amber;
        g.lineWidth = 2.4;
        g.strokeRect(-9, -9, 18, 18);
        drawCore(6.2);
        break;
      }
      case 'perseguidor_leviatan': {
        g.fillStyle = coral;
        g.strokeStyle = rim;
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(25, 0);
        g.lineTo(3, -15);
        g.lineTo(-6, -7);
        g.lineTo(-22, -11);
        g.lineTo(-14, 0);
        g.lineTo(-22, 11);
        g.lineTo(-6, 7);
        g.lineTo(3, 15);
        g.closePath();
        g.fill(); g.stroke();
        drawCore(7.2, 4.2, 5);
        break;
      }
      case 'capsula_fragmento': {
        g.fillStyle = coral;
        g.strokeStyle = rim;
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(21, 0);
        g.lineTo(-8, -14);
        g.lineTo(-18, -5);
        g.lineTo(-12, 0);
        g.lineTo(-18, 5);
        g.lineTo(-8, 14);
        g.closePath();
        g.fill(); g.stroke();
        drawCore(6.8, 4.5, 2);
        break;
      }
      case 'espora_alveolo': {
        g.fillStyle = abyss ? coral : mint;
        g.strokeStyle = rim;
        g.lineWidth = 3;
        for (let i = 0; i < 3; i++) {
          const a = (i * Math.PI * 2) / 3 - Math.PI / 2;
          g.beginPath();
          g.arc(Math.cos(a) * 9, Math.sin(a) * 9, 10, 0, Math.PI * 2);
          g.fill(); g.stroke();
        }
        drawCore(7.2);
        break;
      }
      case 'drenaje_carronero': {
        g.strokeStyle = rim;
        g.lineWidth = 8.5;
        g.beginPath(); g.arc(0, 0, 16, 0, Math.PI * 2); g.stroke();
        g.strokeStyle = amber;
        g.lineWidth = 4;
        g.beginPath(); g.arc(0, 0, 16, 0, Math.PI * 2); g.stroke();
        g.fillStyle = amber;
        for (let i = 0; i < 4; i++) {
          const a = (i * Math.PI) / 2;
          g.beginPath();
          g.arc(Math.cos(a) * 12, Math.sin(a) * 12, 3.6, 0, Math.PI * 2);
          g.fill();
        }
        drawCore(6.8);
        break;
      }
      case '_homing': {
        g.fillStyle = coral;
        g.strokeStyle = rim;
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(22, 0); g.lineTo(-10, -12); g.lineTo(-5, 0); g.lineTo(-10, 12);
        g.closePath();
        g.fill(); g.stroke();
        drawCore(6.5, 3.5, 3);
        break;
      }
      case '_tone3': {
        g.fillStyle = coral;
        g.strokeStyle = rim;
        g.lineWidth = 3;
        g.beginPath(); g.arc(0, 0, 16, 0, Math.PI * 2); g.fill(); g.stroke();
        drawCore(7.2);
        break;
      }
      case '_tone2': {
        g.fillStyle = abyss ? coral : mint;
        g.strokeStyle = rim;
        g.lineWidth = 3;
        g.beginPath(); g.arc(0, 0, 16, 0, Math.PI * 2); g.fill(); g.stroke();
        drawCore(7.2);
        break;
      }
      default: {
        g.fillStyle = amber;
        g.strokeStyle = rim;
        g.lineWidth = 3;
        g.beginPath(); g.arc(0, 0, 15, 0, Math.PI * 2); g.fill(); g.stroke();
        drawCore(7.5);
        break;
      }
    }

    g.restore();
    return cnv;
  }

  function ensureProjectileCache(abyss) {
    const key = abyss ? 'abismo' : 'base';
    if (projectileCache[key]) return projectileCache[key];
    const bank = {};
    const names = Object.keys(PROJECTILE_CELLS);
    for (let i = 0; i < names.length; i++) {
      bank[names[i]] = renderProjectileFamily(names[i], !!abyss);
    }
    bank._tone1 = renderProjectileFamily('_tone1', !!abyss);
    bank._tone2 = renderProjectileFamily('_tone2', !!abyss);
    bank._tone3 = renderProjectileFamily('_tone3', !!abyss);
    bank._homing = renderProjectileFamily('_homing', !!abyss);
    projectileCache[key] = bank;
    return bank;
  }

  function getProjectileSprite(b, abyss) {
    const bank = ensureProjectileCache(abyss);
    if (b.family && bank[b.family]) return bank[b.family];
    if (b.homing) return bank._homing;
    if (b.tone === 3) return bank._tone3;
    if (b.tone === 2) return bank._tone2;
    return bank._tone1;
  }
  /* Rutas literales de las naves: el build autonomo solo puede incrustar
     rutas que aparecen completas en el codigo. */
  const SHIP_IMAGE_FILES = {
    vega: 'assets/ships/vega.webp',
    titan: 'assets/ships/titan.webp',
    specter: 'assets/ships/specter.webp',
    aurora: 'assets/ships/aurora.webp',
    quasar: 'assets/ships/quasar.webp',
    nova: 'assets/ships/nova.webp',
  };
  const SPRITE_STRIP_FRAMES = { 'effect-purge': 8, 'effect-graze': 3, 'effect-dash': 4, 'effect-emp': 6,
    'effect-seal-break': 6, 'effect-silence-pulse': 6, 'effect-coop-rescue': 6,
    'fx-graze-spark': 3, 'fx-emp-pulse': 4, 'fx-seal-break': 4, 'fx-phase-shockwave': 4,
    'fx-laser-column': 4, 'fx-laser-hostile': 4,
    'laser-thin': 4, 'laser-beam-crimson': 4, 'laser-wall-hazard': 4,
    'laser-telegraph-rail': 4, 'laser-scar-thermal': 4,
    'fx-singularity': 6, 'fx-reprint-burst': 4, 'fx-prism-aura': 4, 'fx-nacre-shards': 4,
    'fx-graft-phase': 2, 'ui-weakpoint-reticle': 2, 'ui-power-edge-arrow': 4, 'ui-contract-stamp': 2,
    'ui-mirror-mode-badge': 2, 'fx-mirror-echo': 4, 'fx-mirror-boss-aura': 4, 'fx-fusion-aura': 4,
    'fx-semilla-open': 4, 'fx-parasito-steal': 4, 'fx-parasito-release': 4,
    'ui-skin-final-badges': 5, 'ui-fusion-icons': 5, 'ui-ending-cards': 5 };

  /* Biblioteca global de sprites (FASE 10.2): cinco atlas universales de 4x2
     o 4x4 celdas de 64 px, cargados bajo demanda y dibujados con
     drawUniversalAtlasCell. No sustituyen a SPRITE_ATLASES ni a drawAtlasCell. */
  const UNIVERSAL_ATLAS_GRIDS = {
    'hazards-destructible': [4, 4],
    'terrain-hazards': [4, 2],
    'bullets-fx': [4, 4],
    'boss-organs-fx': [4, 2],
    'fx-telegraphs': [4, 2],
  };
  const UNIVERSAL_ATLAS_KEYS = Object.keys(UNIVERSAL_ATLAS_GRIDS);
  const UNIVERSAL_ATLAS_CELL = 64;

  /* Resplandor pre-dibujado una sola vez: se reutiliza con 'lighter' en balas
     y explosiones. Sin shadowBlur y sin archivos nuevos. */
  let glowSprite = null;
  function getGlowSprite() {
    if (glowSprite !== null) return glowSprite;
    if (typeof document === 'undefined' || !document.createElement) { glowSprite = false; return null; }
    try {
      const size = (NK.JUICE && NK.JUICE.glowSize) || 32;
      const cnv = document.createElement('canvas');
      cnv.width = size; cnv.height = size;
      const g = cnv.getContext('2d');
      if (!g) { glowSprite = false; return null; }
      const half = size / 2;
      const grad = g.createRadialGradient(half, half, 0, half, half, half);
      grad.addColorStop(0, 'rgba(232,226,210,0.95)');
      grad.addColorStop(0.35, 'rgba(120,216,194,0.45)');
      grad.addColorStop(1, 'rgba(120,216,194,0)');
      g.fillStyle = grad;
      g.fillRect(0, 0, size, size);
      glowSprite = cnv;
    } catch (error) { glowSprite = false; }
    return glowSprite || null;
  }
  /* Todos los glows se acumulan y se dibujan en un unico bloque con
     'lighter': el modo de composicion se cambia una sola vez por frame. */
  const glowQueue = Array.from({ length: 512 }, () => ({ x: 0, y: 0, w: 0, h: 0, a: 0, rot: 0 }));
  let glowCount = 0;
  function queueGlow(x, y, size, alpha, stretch, angle) {
    if (glowCount >= glowQueue.length) return;
    const g = glowQueue[glowCount++];
    g.x = x; g.y = y;
    g.w = size * (stretch || 1);
    g.h = size;
    g.a = alpha == null ? 0.5 : alpha;
    g.rot = angle || 0;
  }
  function flushGlow(c) {
    if (glowCount <= 0) return;
    const sprite = getGlowSprite();
    const count = glowCount;
    glowCount = 0;
    if (!sprite) return;
    c.save();
    c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < count; i++) {
      const g = glowQueue[i];
      c.save();
      c.translate(g.x, g.y);
      if (g.rot) c.rotate(g.rot);
      c.globalAlpha = g.a;
      c.drawImage(sprite, -g.w / 2, -g.h / 2, g.w, g.h);
      c.restore();
    }
    c.restore();
  }
  function glowQuality(stateRef) {
    const full = (NK.JUICE && NK.JUICE.particleCap) || 520;
    return (stateRef.particleCap || full) >= full ? 1 : 0.5;
  }
  const HUD_SPRITES = {
    life: 'assets/sprites/ui/life.webp',
    shield: 'assets/sprites/ui/shield.webp',
    grades: {
      s: 'assets/sprites/ui/grade-s.webp', a: 'assets/sprites/ui/grade-a.webp',
      b: 'assets/sprites/ui/grade-b.webp', c: 'assets/sprites/ui/grade-c.webp', d: 'assets/sprites/ui/grade-d.webp',
    },
    buffs: {
      rapid: 'assets/sprites/ui/buff-rapid.webp', triple: 'assets/sprites/ui/buff-triple.webp',
      shield: 'assets/sprites/ui/buff-shield.webp', life: 'assets/sprites/ui/buff-life.webp',
      emp: 'assets/sprites/ui/buff-emp.webp', repair: 'assets/sprites/ui/buff-repair.webp',
      prism: 'assets/sprites/ui/buff-prism.webp', pierce: 'assets/sprites/ui/buff-pierce.webp',
      chain: 'assets/sprites/ui/buff-chain.webp', magnet: 'assets/sprites/ui/buff-magnet.webp',
      overdrive: 'assets/sprites/ui/buff-overdrive.webp', homing: 'assets/sprites/ui/buff-homing.webp',
      slow: 'assets/sprites/ui/buff-slow.webp', singularity: 'assets/sprites/ui/buff-singularity.webp',
      echo: 'assets/sprites/ui/buff-echo.webp',
    },
  };
  function trackSpriteImage(image, path) {
    image.__krakenDecoded = false;
    image.__krakenReadyCallbacks = [];
    let decoding = false;
    const notifyReady = () => {
      image.__krakenDecoded = true;
      const callbacks = image.__krakenReadyCallbacks.splice(0);
      callbacks.forEach((callback) => callback());
    };
    const settle = () => {
      if (decoding || !image.complete) return;
      decoding = true;
      if (!image.naturalWidth || typeof image.decode !== 'function') { notifyReady(); return; }
      Promise.resolve().then(() => image.decode()).catch(() => {}).then(notifyReady);
    };
    image.addEventListener('load', settle);
    image.addEventListener('error', settle);
    image.src = path;
    if (image.complete) settle();
  }
  function whenSpriteDecoded(image, callback) {
    if (!image || image.__krakenDecoded !== false) { callback(); return; }
    image.__krakenReadyCallbacks.push(callback);
  }
  const LAZY_SPRITE_ATLASES = new Set(Object.keys(SPRITE_FILES).filter((key) => key === 'ship-skins' || key.endsWith('-max') || key.includes('boss-') && !key.includes('hud') && !key.includes('ui') && !key.includes('cover') && !key.includes('effects') && !key.includes('achievement') && !key.includes('grade') && !key.includes('buff') && !key.includes('echo') && !key.includes('ui-powers') && !key.includes('ui-icons') && !key.includes('ui-cursor')));
  UNIVERSAL_ATLAS_KEYS.forEach((key) => LAZY_SPRITE_ATLASES.add(key));
  LAZY_SPRITE_ATLASES.add('ui-node-relics');
  LAZY_SPRITE_ATLASES.add('ui-pilot-imprints');
  // Cascos MK-II y pinturas completas: se cargan solo cuando se equipan o se
  // miran en el Hangar.
  ['ships-mk2-6', 'ship-skins'].forEach((key) => LAZY_SPRITE_ATLASES.add(key));
  Object.keys(SPRITE_FILES).filter((key) => key.indexOf('ships-paint-') === 0 || key.indexOf('ships-mk2-paint-') === 0).forEach((key) => LAZY_SPRITE_ATLASES.add(key));
// Boss atlases se cargan bajo demanda para reducir memoria inicial (Paso 5)
// Solo se decodifican cuando se necesita un jefe, no al iniciar el juego.
  function ensureSpriteAtlas(key) {
    LAZY_SPRITE_ATLASES.delete(key);
    if (SPRITE_ATLASES[key]) return SPRITE_ATLASES[key];
    const path = SPRITE_FILES[key];
    if (!path) return null;
    const image = new Image();
    image.decoding = 'async';
    trackSpriteImage(image, path);
    SPRITE_ATLASES[key] = image;
    return image;
  }
  // Un atlas se puede dibujar cuando termino de cargar y decodificar.
  function isAtlasDrawable(image) {
    return !!(image && image.complete && image.naturalWidth && image.__krakenDecoded !== false);
  }
  Object.entries(SPRITE_FILES).forEach(([key, path]) => {
    if (LAZY_SPRITE_ATLASES.has(key)) { SPRITE_ATLASES[key] = null; return; }
    const image = key === 'boss-vigia' ? vigiaAtlas : new Image();
    image.decoding = 'async';
    trackSpriteImage(image, path);
    SPRITE_ATLASES[key] = image;
  });

  /* Lectura de un atlas universal por clave (cache SPRITE_ATLASES). */
  function spriteAtlasImage(key) {
    return ensureSpriteAtlas(key);
  }

  /* Dibuja una celda de 64 px de un atlas universal. Valida la clave y el
     indice; si algo no cuadra devuelve false y no toca el canvas. */
  function drawUniversalAtlasCell(c, key, col, row, x, y, size, alpha, rotation) {
    if (!c) return false;
    const grid = UNIVERSAL_ATLAS_GRIDS[key];
    if (!grid) return false;
    if (!Number.isInteger(col) || !Number.isInteger(row)) return false;
    if (col < 0 || row < 0 || col >= grid[0] || row >= grid[1]) return false;
    const atlas = ensureSpriteAtlas(key);
    if (!atlas || !atlas.complete || !atlas.naturalWidth || atlas.__krakenDecoded === false) return false;
    const cell = UNIVERSAL_ATLAS_CELL;
    const drawSize = size == null ? cell : size;
    const drawAlpha = alpha == null ? 1 : alpha;
    const angle = rotation || 0;
    c.save();
    c.imageSmoothingEnabled = false;
    c.globalAlpha = drawAlpha;
    if (angle) {
      c.translate(x + drawSize / 2, y + drawSize / 2);
      c.rotate(angle);
      c.drawImage(atlas, col * cell, row * cell, cell, cell,
        -drawSize / 2, -drawSize / 2, drawSize, drawSize);
    } else {
      c.drawImage(atlas, col * cell, row * cell, cell, cell, x, y, drawSize, drawSize);
    }
    c.restore();
    return true;
  }
  /* ---------- kit modular de laseres (sin estiramiento) ---------- */
  /* Cada atlas nuevo es una tira horizontal de 4 fotogramas de 64 px de alto.
     El dibujo usa 3 cortes en X (borde, centro repetible, borde) y repite el
     fotograma en Y a escala 1:1. Nunca se escala el pixel. */
  const LASER_ATLAS_KEYS = {
    thin: 'laser-thin',
    beam: 'laser-beam-crimson',
    wall: 'laser-wall-hazard',
    rail: 'laser-telegraph-rail',
    scar: 'laser-scar-thermal',
  };
  const LASER_CAP_WIDTH = { thin: 4, beam: 8, wall: 16, rail: 4, scar: 8 };

  function reduceMotionOn() {
    return !!(NK.save && NK.save.data && NK.save.data.settings && NK.save.data.settings.reduceMotion);
  }
  function highContrastOn() {
    return !!(NK.save && NK.save.data && NK.save.data.settings && NK.save.data.settings.highContrast);
  }
  function reducedFlashOn() {
    if (reduceMotionOn()) return true;
    const s = NK.save && NK.save.data && NK.save.data.settings;
    if (s && s.flashIntensity === 'reduced') return true;
    try {
      return !!(typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    } catch (e) { return false; }
  }
  let lastTauriTitle = '';
  function syncTauriWindowTitle(silenceActive) {
    try {
      const tauri = typeof window !== 'undefined' ? window.__TAURI__ : null;
      if (!tauri) return;
      const playing = state && state.mode === 'playing';
      let next = 'Eco - Protocolo Kraken';
      if (playing && silenceActive) next = 'Eco - Protocolo Kraken · SILENCIO';
      else if (playing && state.diff && state.diff.key === 'maximo') next = 'Eco - Protocolo Kraken · ABISMO';
      if (next === lastTauriTitle) return;
      lastTauriTitle = next;
      const win = (tauri.window && typeof tauri.window.getCurrentWindow === 'function' && tauri.window.getCurrentWindow())
        || (tauri.webviewWindow && typeof tauri.webviewWindow.getCurrentWebviewWindow === 'function' && tauri.webviewWindow.getCurrentWebviewWindow());
      if (win && typeof win.setTitle === 'function') {
        const res = win.setTitle(next);
        if (res && typeof res.catch === 'function') res.catch(() => {});
      }
    } catch (e) { /* no-op en navegador/PWA */ }
  }
  function laserAtlas(family) {
    return ensureSpriteAtlas(LASER_ATLAS_KEYS[family] || LASER_ATLAS_KEYS.beam);
  }
  function laserFamilyForWidth(width) {
    return width > 100 ? 'wall' : 'beam';
  }
  function laserFrame(time, span, reduceMotion) {
    if (reduceMotion) return 1;
    return Math.max(0, Math.min(3, Math.floor((time / Math.max(.01, span)) * 4)));
  }

  /* Dibuja una tira vertical de atlas en 3 cortes horizontales y repeticion
     vertical exacta. Si el ancho no es multiplo del centro, se recorta. */
  function drawTiledBeam3Slice(c, atlas, frame, x, y, width, height, capW) {
    if (!atlas || !atlas.complete || !atlas.naturalWidth || atlas.__krakenDecoded === false) return false;
    if (!(width > 0) || !(height > 0)) return false;
    const frameW = Math.floor(atlas.naturalWidth / 4);
    const frameH = atlas.naturalHeight;
    if (frameW <= 0 || frameH <= 0) return false;
    const sx = Math.max(0, Math.min(3, frame | 0)) * frameW;
    const cap = Math.max(1, Math.min(Math.floor(capW || 4), Math.floor(frameW / 2), Math.floor(width / 2) || 1));
    const middleW = Math.max(1, frameW - cap * 2);
    c.save();
    c.imageSmoothingEnabled = false;
    c.beginPath();
    c.rect(x, y, width, height);
    c.clip();
    for (let ty = y; ty < y + height; ty += frameH) {
      const rowsH = Math.min(frameH, y + height - ty);
      c.drawImage(atlas, sx, 0, cap, rowsH, x, ty, cap, rowsH);
      for (let tx = x + cap; tx < x + width - cap; tx += middleW) {
        const colW = Math.min(middleW, x + width - cap - tx);
        if (colW <= 0) break;
        c.drawImage(atlas, sx + cap, 0, colW, rowsH, tx, ty, colW, rowsH);
      }
      c.drawImage(atlas, sx + frameW - cap, 0, cap, rowsH,
        x + width - cap, ty, cap, rowsH);
    }
    c.restore();
    return true;
  }

  /* Telegrafia: rail limpio en los dos bordes exactos de la hitbox. */
  function drawLaserRails(c, x, width, frame, alpha, height, highContrast) {
    const atlas = laserAtlas('rail');
    if (!atlas || !atlas.complete || !atlas.naturalWidth || atlas.__krakenDecoded === false) return false;
    const railW = Math.min(16, Math.max(2, width));
    c.save();
    c.globalAlpha = alpha;
    drawTiledBeam3Slice(c, atlas, frame, x, 0, railW, height, 4);
    if (width > railW) drawTiledBeam3Slice(c, atlas, frame, x + width - railW, 0, railW, height, 4);
    if (highContrast) {
      c.globalAlpha = Math.min(1, alpha + .2);
      c.fillStyle = '#ffffff';
      c.fillRect(x, 0, 1, height);
      c.fillRect(x + Math.max(0, width - 1), 0, 1, height);
    }
    c.restore();
    return true;
  }

  function drawBossBeamSprite(c, beam, st, alphaScale) {
    const reduce = reduceMotionOn();
    const contrast = highContrastOn();
    const active = beam.time >= beam.charge && beam.time <= beam.charge + beam.active;
    const tail = beam.time > beam.charge + beam.active;
    const left = beam.x - beam.width / 2;
    const scale = alphaScale == null ? 1 : alphaScale;
    if (!active && !tail) {
      const frame = laserFrame(beam.time, Math.max(.05, beam.charge), reduce);
      if (!drawLaserRails(c, left, beam.width, frame, .78 * scale, st.H, contrast)) {
        c.save(); c.globalAlpha = .85 * scale; c.strokeStyle = '#a84e58'; c.lineWidth = 2;
        c.strokeRect(left + 1, 0, Math.max(1, beam.width - 2), st.H); c.restore();
      }
      return;
    }
    // Cola de 0,08 s: el mismo haz activo se apaga. Nunca vuelve al contorno.
    const fade = tail ? Math.max(0, 1 - (beam.time - beam.charge - beam.active) / 0.08) : 1;
    const family = laserFamilyForWidth(beam.width);
    const frame = reduce ? 2 : laserFrame(beam.time - beam.charge, beam.active, false);
    c.save();
    c.globalAlpha = .9 * fade * scale;
    const drawn = drawTiledBeam3Slice(c, laserAtlas(family), frame, left, 0, beam.width, st.H, LASER_CAP_WIDTH[family]);
    if (!drawn) {
      c.fillStyle = '#a84e58';
      c.fillRect(left, 0, beam.width, st.H);
    }
    if (active) {
      c.globalAlpha = .92 * fade * scale;
      c.fillStyle = '#fff8ea';
      c.fillRect(beam.x - 1, 0, 2, st.H);
    }
    if (contrast) {
      c.globalAlpha = fade * scale;
      c.strokeStyle = '#ffffff'; c.lineWidth = 1;
      c.strokeRect(left + .5, .5, Math.max(1, beam.width - 1), st.H - 1);
    }
    c.restore();
  }

  const ENEMY_ATLAS_ROWS = {
    grunt: ['common', 0], shooter: ['common', 1], weaver: ['common', 2], kamikaze: ['common', 3],
    tank: ['resistant', 0], cyst: ['resistant', 1], needle: ['resistant', 2], mantle: ['resistant', 3],
    mimic: ['special', 0], valve: ['special', 1], lens: ['special', 2], ootheca: ['special', 3], recycler: ['special', 4],
    vestigial: ['guardian-vestigial', 0],
    parasite: ['enemy-parasito', 0],
  };
  /* Filas reales de cada atlas: el guardian es una tira de 4 x 1, no de 4 x 4. */
  const ENEMY_ATLAS_ROWS_COUNT = {
    common: 4, resistant: 4, special: 5, 'guardian-vestigial': 4, 'enemy-parasito': 4,
  };
  // Atlas de guardianes: 4 columnas (frames) x 4 filas (estados).
  // fila 0 latido, 1 aviso, 2 descarga, 3 colapso.
  const GUARDIAN_ATLAS = {
    alveolo: 'guardian-alveolo',
    reverso: 'guardian-reverso',
    sincro: 'guardian-sincro',
    bastion: 'guardian-bastion',
    presagio: 'guardian-presagio',
    vestigial: 'guardian-vestigial',
    crisol: 'guardian-crisol',
    antifona: 'guardian-antifona',
  };
  let activeTab = 'jugar';
  let tutorialMode = 'kbd';
  let fondosPreviewNode = 0;
  let activeArchivePage = 'overview';
  let activeBossAtlasTab = 'base';
  let settingsReturnView = 'jugar';
  let settingsOpen = false;
  // Confirmacion en el propio panel antes de abandonar la incursion.
  let confirmReturn = false;
  let confirmReturnView = 'pause';
  let hangarPreviewToken = 0;
  let hangarViewMode = '2d';
  let bannerTimer = 0;
  let lastSpaceTap = -Infinity;
  let scoreAnimFrame = 0;
  let scoreShown = 0;
  // Caja de dialogo narrativa: modal (pausa) o tira (no bloquea el combate).
  let dialogueState = null;
  let dialoguePrevMode = null;
  let dialogueTimer = 0;
  let dialogueBound = false;
  let dialogueReturnFocus = null;

  // Primer descenso: los controles aparecen en contexto, una sola vez.
  const onboardingHint = byId('onboarding-hint');
  const onboardingKey = byId('onboarding-hint-key');
  const onboardingText = byId('onboarding-hint-text');
  const onboarding = { active: false, step: 0, current: 0, hideAt: 0, token: 0 };

  /* Modo de interfaz (touch/PC). La deteccion pura vive en NK.layout
     (js/core.js); aqui solo se lee el entorno y se aplica al documento. */
  function inputEnv() {
    const match = window.matchMedia ? window.matchMedia.bind(window) : null;
    return {
      coarse: !!(match && match('(pointer: coarse)').matches),
      hoverNone: !!(match && match('(hover: none)').matches),
      touchPoints: Math.max(0, Number(navigator.maxTouchPoints) || 0),
    };
  }
  function currentUiMode() {
    const applied = document.documentElement.dataset.uiMode;
    if (applied === 'touch' || applied === 'pc') return applied;
    return NK.layout.resolve(NK.save.data.settings.uiMode, inputEnv());
  }
  function applyUiMode() {
    const mode = NK.layout.resolve(NK.save.data.settings.uiMode, inputEnv());
    document.documentElement.dataset.uiMode = mode;
    // En tactil Auto-disparo empieza activado la primera vez; luego manda el ajuste.
    if (mode === 'touch' && NK.save && NK.save.ensureTouchAutoFireDefault) NK.save.ensureTouchAutoFireDefault();
    return mode;
  }
  function watchUiMode() {
    if (!window.matchMedia) return;
    const onChange = () => {
      if (state.mode === 'playing') return;
      applyUiMode();
    };
    ['(pointer: coarse)', '(hover: none)'].forEach((query) => {
      const media = window.matchMedia(query);
      if (media.addEventListener) media.addEventListener('change', onChange);
      else if (media.addListener) media.addListener(onChange);
    });
  }
  const touchUI = () => currentUiMode() === 'touch';
  let touchHintTimer = 0;
  let touchHintToken = 0;
  function hideTouchHint() {
    touchHintToken += 1;
    if (touchHintTimer) { clearTimeout(touchHintTimer); touchHintTimer = 0; }
    const hint = byId('touch-hint');
    if (hint) hint.hidden = true;
  }
  function showTouchHint() {
    if (!touchUI()) { hideTouchHint(); return; }
    const hint = byId('touch-hint');
    if (!hint) return;
    hint.hidden = false;
    const token = ++touchHintToken;
    if (touchHintTimer) clearTimeout(touchHintTimer);
    touchHintTimer = window.setTimeout(() => {
      if (token === touchHintToken) { hint.hidden = true; touchHintTimer = 0; }
    }, 6000);
  }



  function hideOnboardingHint() {
    if (!onboardingHint) return;
    onboarding.hideAt = 0;
    onboarding.current = 0;
    onboardingHint.classList.remove('show');
    const token = ++onboarding.token;
    setTimeout(() => { if (token === onboarding.token) onboardingHint.hidden = true; }, 260);
  }

  function beginOnboarding() {
    if (onboardingHint) {
      onboardingHint.classList.remove('show');
      onboardingHint.hidden = true;
    }
    onboarding.active = !NK.save.data.settings.onboardingSeen;
    onboarding.step = 0;
    onboarding.current = 0;
    onboarding.hideAt = 0;
    if (onboarding.active) NK.save.saveSetting('onboardingSeen', true);
  }

  function showOnboardingHint(key, text, duration) {
    if (!onboardingHint) return;
    onboardingKey.textContent = key;
    onboardingText.textContent = text;
    onboardingHint.hidden = false;
    const token = ++onboarding.token;
    requestAnimationFrame(() => { if (token === onboarding.token) onboardingHint.classList.add('show'); });
    onboarding.current = token;
    onboarding.hideAt = performance.now() + (duration || 5600);
  }

  function tickOnboarding() {
    if (!onboarding.active) return;
    if (state.mode !== 'playing') {
      if (onboarding.current) {
        if (onboarding.step > 0) onboarding.step -= 1;
        hideOnboardingHint();
      }
      return;
    }
    const now = performance.now();
    if (onboarding.current && now >= onboarding.hideAt) hideOnboardingHint();
    if (onboarding.current) return;
    const enemies = Array.isArray(state.enemies) ? state.enemies.length : 0;
    const bossTell = state.boss && state.boss.tellTimer > 0;
    const touch = touchUI();
    if (onboarding.step === 0 && state.time > 1.1) {
      onboarding.step = 1;
      showOnboardingHint(touch ? 'ARRASTRA' : 'WASD / FLECHAS', 'MUEVETE');
    } else if (onboarding.step === 1 && (enemies > 0 || state.time > 3.5)) {
      onboarding.step = 2;
      showOnboardingHint(touch ? 'TOCA' : 'ESPACIO / Z', 'DISPARA');
    } else if (onboarding.step === 2 && (state.time > 11 || enemies >= 3)) {
      onboarding.step = 3;
      showOnboardingHint(touch ? 'EVADIR' : 'DOBLE ESPACIO',
        touch ? 'BOTON INFERIOR - TE HACE INTANGIBLE' : 'EVADE Y DESPEJA PROYECTILES');
    } else if (onboarding.step === 3 && state.time > 14) {
      onboarding.step = 4;
      showOnboardingHint(touch ? 'FOCO' : 'MAYUS',
        touch ? 'BOTON IZQUIERDA - ROZAR CUENTA DOBLE' : 'CONCENTRATE - ROZAR CUENTA DOBLE');
    } else if (onboarding.step === 4 && bossTell) {
      onboarding.step = 5;
      showOnboardingHint('AVISO', 'EL HUECO MENTA ES LA SALIDA', 5000);
    } else if (onboarding.step === 5 && !bossTell) {
      onboarding.active = false;
    }
  }

  const escapeHtml = (value) => String(value == null ? '' : value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  const clearChildren = (el) => { if (!el) return; if (typeof el.replaceChildren === 'function') el.replaceChildren(); else el.innerHTML = ''; };
  const pad2 = (n) => String(n).padStart(2, '0');
  const format = (n) => NK.utils.formatNumber(n);

  /* ---------------- render ---------------- */
  /* Las claves de NK.NODE_BACKGROUNDS 1..10 son los Nodos 1..10; state.nodeIndex
     es 0-based. El prologo (semilla) y la victoria usan la clave 0 por defecto. */
  function nodeBackgroundKey(nodeIndex) {
    if (state.seedEncounter) return 0;
    const total = (NK.BOSSES && NK.BOSSES.length) || 10;
    const index = Number(nodeIndex);
    if (!Number.isFinite(index) || index < 0) return 0;
    return Math.max(1, Math.min(total, Math.floor(index) + 1));
  }
  function nodeBackgroundFor(nodeIndex, key) {
    const map = NK.NODE_BACKGROUNDS || {};
    const resolved = key != null ? key : nodeBackgroundKey(nodeIndex);
    return map[resolved] || map[nodeIndex] || NK.NODE_BACKGROUND_DEFAULT || {};
  }
  function environmentSettings() {
    const settings = (NK.save && NK.save.data && NK.save.data.settings) || {};
    const decoration = settings.decoration === 'reducido' || settings.decoration === 'apagado' ? settings.decoration : 'completo';
    return {
      decoration,
      reduceMotion: !!settings.reduceMotion,
      highContrast: !!settings.highContrast,
    };
  }
  /* Decorado efectivo: el ajuste del jugador se combina con la degradacion
     automatica de rendimiento (state.particleCap reducido en trackJuicePerf).
     - reducido: sin particulas ambientales; franjas y relieve de textura al 50%.
     - apagado: sin franjas laterales ni particulas. */
  function environmentDecor(st) {
    const prefs = environmentSettings();
    const cap = (NK.JUICE && NK.JUICE.particleCap) || 520;
    const autoReduced = (st && st.particleCap ? st.particleCap : cap) < cap;
    const reduced = prefs.decoration === 'reducido' || (prefs.decoration === 'completo' && autoReduced);
    const off = prefs.decoration === 'apagado';
    const contrastScale = prefs.highContrast ? .55 : 1;
    return {
      decoration: prefs.decoration,
      reduceMotion: prefs.reduceMotion,
      highContrast: prefs.highContrast,
      reduced,
      off,
      edges: !off,
      particles: !off && !reduced,
      edgeScale: (reduced ? .5 : 1) * contrastScale,
      textureScale: prefs.highContrast ? .65 : 1,
      textureEdgeScale: reduced ? .5 : 1,
      particleAlphaScale: (off || reduced ? 0 : 1) * contrastScale,
    };
  }
  function ambientHash(i, seed) {
    const x = Math.sin((i + 1) * 127.1 + seed * 311.7) * 43758.5453;
    return x - Math.floor(x);
  }
  function nodeTransitionFade(st) {
    if (!st || !(st.bgFadeEnd > 0) || st.time >= st.bgFadeEnd) return 1;
    return Math.max(0, Math.min(1, (st.time - (st.bgFadeStart || 0)) / 1.2));
  }
  function resetNodeEnvironment() {
    state.bgNodeIndex = -1;
    state.bgNodeKey = null;
    state.bgFadeStart = 0;
    state.bgFadeEnd = 0;
    state.bgFadeCanvas = null;
    state.envEvent = null;
    state.envEventNode = null;
    state.bossPhaseRef = null;
    state.bossPhaseLast = 0;
    state.bossPulseStart = -999;
    state.phasePulse = 0;
  }

  function buildBackground() {
    const st = state;
    if (!st.bgCanvas) return;
    const nodeKey = nodeBackgroundKey(st.nodeIndex);
    const prevKey = st.bgNodeKey;
    // Fundido breve (~1.2 s) al cambiar de Nodo: se conserva el fondo anterior
    // en un lienzo auxiliar y se desvanece sobre el nuevo.
    if (prevKey != null && prevKey !== nodeKey && st.bgCanvas.width > 1 && st.bgCanvas.height > 1
      && typeof document !== 'undefined' && document.createElement) {
      if (!st.bgFadeCanvas) st.bgFadeCanvas = document.createElement('canvas');
      st.bgFadeCanvas.width = Math.max(1, st.W);
      st.bgFadeCanvas.height = Math.max(1, st.H);
      const fadeCtx = st.bgFadeCanvas.getContext('2d');
      if (fadeCtx) {
        fadeCtx.clearRect(0, 0, st.W, st.H);
        fadeCtx.drawImage(st.bgCanvas, 0, 0, st.W, st.H);
        st.bgFadeStart = st.time || 0;
        st.bgFadeEnd = st.bgFadeStart + 1.2;
      }
    }
    st.bgNodeIndex = st.nodeIndex;
    st.bgNodeKey = nodeKey;
    const nodeBg = nodeBackgroundFor(st.nodeIndex, nodeKey);
    const scarCount = Math.min(3, NK.save.data.milestones.length);
    st.bgCanvas.width = Math.max(1, st.W);
    st.bgCanvas.height = Math.max(1, st.H);
    const g = st.bgCanvas.getContext('2d');
    const base = g.createLinearGradient(0, 0, 0, st.H);
    base.addColorStop(0, nodeBg.base || '#111728');
    base.addColorStop(.52, nodeBg.baseMid || '#080d1a');
    base.addColorStop(1, nodeBg.baseEnd || '#09090e');
    g.fillStyle = base;
    g.fillRect(0, 0, st.W, st.H);
    const glow = g.createRadialGradient(st.W * .5, st.H * .4, 0, st.W * .5, st.H * .4, Math.max(st.W, st.H) * .72);
    glow.addColorStop(0, scarCount >= 3 ? 'rgba(198,108,104,.13)' : scarCount >= 2 ? 'rgba(209,154,98,.12)' : scarCount >= 1 ? 'rgba(120,216,194,.11)' : 'rgba(120,216,194,.085)');
    glow.addColorStop(.55, 'rgba(55,62,89,.10)');
    glow.addColorStop(1, 'rgba(5,4,8,.56)');
    g.fillStyle = glow;
    g.fillRect(0, 0, st.W, st.H);
    g.strokeStyle = 'rgba(116,130,157,.045)';
    g.lineWidth = Math.max(1, st.W / 1200);
    for (let i = 0; i < 7; i++) {
      const x = (i / 6) * st.W;
      g.beginPath(); g.moveTo(x, 0);
      g.bezierCurveTo(x + Math.sin(i * 2) * 80, st.H * .3, x - Math.cos(i) * 90, st.H * .7, x + Math.sin(i * 1.7) * 55, st.H);
      g.stroke();
    }
    // Nebulosas pre-renderizadas en su propio lienzo: se desplazan muy despacio
    // sin volver a calcular degradados en cada frame.
    const J = NK.JUICE || {};
    if (typeof document !== 'undefined' && document.createElement) {
      if (!st.nebulaCanvas) st.nebulaCanvas = document.createElement('canvas');
      st.nebulaCanvas.width = Math.max(1, st.W);
      st.nebulaCanvas.height = Math.max(2, st.H * 2);
      const ng = st.nebulaCanvas.getContext('2d');
      if (ng) {
        ng.clearRect(0, 0, st.nebulaCanvas.width, st.nebulaCanvas.height);
        const nebulaCount = J.nebulaCount || 4;
        for (let i = 0; i < nebulaCount; i++) {
          const x = st.W * (0.18 + 0.64 * ((i * .37) % 1));
          const y = st.H * (0.25 + 1.2 * ((i * .29) % 1));
          const r = Math.max(st.W, st.H) * (0.16 + 0.05 * i);
          const rgb = nodeBg.nebula || (i % 2 ? '198,108,104' : '120,216,194');
          const nebulaAlpha = nodeBg.nebulaAlpha != null ? nodeBg.nebulaAlpha : (J.nebulaAlpha || .06);
          const grad = ng.createRadialGradient(x, y, 0, x, y, r);
          grad.addColorStop(0, 'rgba(' + rgb + ',' + nebulaAlpha + ')');
          grad.addColorStop(1, 'rgba(' + rgb + ',0)');
          ng.fillStyle = grad;
          ng.fillRect(x - r, y - r, r * 2, r * 2);
        }
      }
    }
    if (scarCount) {
      // Cada hito abre una cicatriz vascular permanente en el fondo del sector.
      g.strokeStyle = scarCount >= 3 ? 'rgba(198,108,104,.12)' : 'rgba(209,154,98,.11)';
      g.lineWidth = Math.max(2, st.W / 560);
      for (let i = 0; i < scarCount; i++) {
        const y = st.H * (.22 + i * .18);
        g.beginPath();
        g.moveTo(st.W * .12, y);
        g.bezierCurveTo(st.W * .34, y + 22 + i * 7, st.W * .62, y - 26 - i * 5, st.W * .9, y + 10);
        g.stroke();
      }
    }
  }

  const nodeTextureCache = new Map();
  function nodeTextureSource(key) {
    const src = NK.NODE_TEXTURE_SOURCES && NK.NODE_TEXTURE_SOURCES[key];
    if (!src) return null;
    if (!nodeTextureCache.has(key)) {
      const img = new Image();
      img.decoding = 'async';
      img.src = src;
      nodeTextureCache.set(key, img);
    }
    const img = nodeTextureCache.get(key);
    return img && img.complete && img.naturalWidth ? img : null;
  }
  function nodeTexturePattern(c, key, tint) {
    const img = nodeTextureSource(key);
    if (!img) return null;
    if (!tint) return c.createPattern(img, 'repeat');
    const cacheKey = key + '|' + tint;
    if (nodeTextureCache.has(cacheKey)) return c.createPattern(nodeTextureCache.get(cacheKey), 'repeat');
    const cv = document.createElement('canvas');
    cv.width = img.naturalWidth;
    cv.height = img.naturalHeight;
    const g = cv.getContext('2d');
    g.drawImage(img, 0, 0);
    g.globalCompositeOperation = 'source-atop';
    g.fillStyle = tint;
    g.fillRect(0, 0, cv.width, cv.height);
    nodeTextureCache.set(cacheKey, cv);
    return c.createPattern(cv, 'repeat');
  }
  function drawNodeTexture(c, st, nodeBg) {
    if (!nodeBg || !nodeBg.texture || !(nodeBg.textureAlpha > 0)) return;
    const pattern = nodeTexturePattern(c, nodeBg.texture, nodeBg.textureTint);
    if (!pattern) return;
    const decor = environmentDecor(st);
    const alpha = Math.max(0, Math.min(.08, Number(nodeBg.textureAlpha) || 0)) * decor.textureScale * nodeTransitionFade(st);
    if (!(alpha > 0)) return;
    const speed = Number(nodeBg.textureSpeed) || 1;
    // Desplazamiento vertical de 22-38 px/s multiplicado por la velocidad del Nodo.
    const baseScroll = Math.max(22, Math.min(38, Number(nodeBg.textureScroll) || 28));
    const motionScale = decor.reduceMotion ? 0 : 1;
    const oy = ((st.time * baseScroll * speed * motionScale) % 256 + 256) % 256;
    c.save();
    c.globalAlpha = alpha;
    c.translate(0, oy);
    c.fillStyle = pattern;
    c.fillRect(0, -oy, st.W, st.H);
    // El relieve de textura sube en los bordes laterales sin tocar el centro.
    const boost = Math.max(0, Number(nodeBg.textureEdgeBoost) || 0) * decor.textureEdgeScale;
    if (boost > 0) {
      const edgeW = Math.max(36, Math.min(96, st.W * (Number(nodeBg.edgeWidthFrac) || .14)));
      const bandW = Math.min(st.W * .3, edgeW * 1.8);
      const bands = 3;
      for (const side of [0, 1]) {
        for (let i = 0; i < bands; i++) {
          const w = bandW * (1 - i / bands);
          const x = side === 0 ? 0 : st.W - w;
          const extra = alpha * boost * (.18 + i * .16);
          c.globalAlpha = Math.min(.15, alpha + extra);
          c.fillRect(x, -oy, w, st.H);
        }
      }
    }
    c.restore();
  }

  const nodeEdgeCache = new Map();
  function nodeEdgeSource(key) {
    const src = key && NK.NODE_EDGE_SOURCES && NK.NODE_EDGE_SOURCES[key];
    if (!src) return null;
    if (!nodeEdgeCache.has(key)) {
      const img = new Image();
      img.decoding = 'async';
      img.src = src;
      nodeEdgeCache.set(key, img);
    }
    const img = nodeEdgeCache.get(key);
    return img && img.complete && img.naturalWidth ? img : null;
  }
  /* Pulso lateral breve al cambiar de fase del jefe. Se detecta en la interfaz
     comparando boss.phase; no modifica la simulacion de js/bosses.js. */
  function updateBossPhasePulse(st) {
    const boss = st.boss;
    if (!boss) {
      st.bossPhaseRef = null;
      st.bossPhaseLast = 0;
      return 0;
    }
    if (st.bossPhaseRef !== boss) {
      st.bossPhaseRef = boss;
      st.bossPhaseLast = Number(boss.phase) || 1;
      st.bossPulseStart = -999;
      return 0;
    }
    const phase = Number(boss.phase) || 1;
    if (phase !== st.bossPhaseLast) {
      if (phase > st.bossPhaseLast) st.bossPulseStart = st.time;
      st.bossPhaseLast = phase;
    }
    const age = st.time - (Number(st.bossPulseStart) || -999);
    const duration = 1.0;
    if (age >= 0 && age < duration) return Math.sin((age / duration) * Math.PI);
    return 0;
  }
  function drawEdgeColumn(c, img, x, width, height, scroll, alpha, mirror) {
    if (!img) return;
    const segH = Math.max(1, width * (img.naturalHeight / Math.max(1, img.naturalWidth)));
    c.save();
    c.globalAlpha = alpha;
    c.translate(mirror ? x + width : x, 0);
    if (mirror) c.scale(-1, 1);
    let y = -(scroll % segH);
    if (y > 0) y -= segH;
    while (y < height) {
      c.drawImage(img, 0, 0, img.naturalWidth, img.naturalHeight, 0, y, width, segH + 1);
      y += segH;
    }
    c.restore();
  }
  function drawEdgeFallback(c, st, side, width, alpha, nodeBg) {
    const rgb = nodeBg.nebula || '120,216,194';
    const grad = side === 0
      ? c.createLinearGradient(0, 0, width, 0)
      : c.createLinearGradient(st.W, 0, st.W - width, 0);
    grad.addColorStop(0, 'rgba(' + rgb + ',' + (alpha * .16).toFixed(3) + ')');
    grad.addColorStop(1, 'rgba(' + rgb + ',0)');
    c.save();
    c.fillStyle = grad;
    c.fillRect(side === 0 ? 0 : st.W - width, 0, width, st.H);
    c.restore();
  }
  function drawPhasePulse(c, st, nodeBg, decor, edgeW, pulse) {
    if (!(pulse > 0) || decor.reduceMotion || !decor.edges) return;
    const rgb = nodeBg.nebula || '120,216,194';
    const strength = pulse * (decor.highContrast ? .55 : 1) * (decor.reduced ? .6 : 1);
    if (!(strength > 0)) return;
    const width = Math.min(st.W * .3, Math.max(edgeW * 1.6, 56));
    c.save();
    for (const side of [0, 1]) {
      const grad = side === 0
        ? c.createLinearGradient(0, 0, width, 0)
        : c.createLinearGradient(st.W, 0, st.W - width, 0);
      grad.addColorStop(0, 'rgba(' + rgb + ',' + (.22 * strength).toFixed(3) + ')');
      grad.addColorStop(.55, 'rgba(' + rgb + ',' + (.08 * strength).toFixed(3) + ')');
      grad.addColorStop(1, 'rgba(' + rgb + ',0)');
      c.fillStyle = grad;
      c.fillRect(side === 0 ? 0 : st.W - width, 0, width, st.H);
    }
    c.restore();
  }
  function drawNodeEdges(c, st, nodeBg, pulse) {
    if (!nodeBg) return;
    const decor = environmentDecor(st);
    if (!decor.edges || !nodeBg.edge) return;
    const baseAlpha = Math.max(0, Math.min(1, Number(nodeBg.edgeAlpha) || 0));
    if (!(baseAlpha > 0)) return;
    const edgeW = Math.round(Math.max(36, Math.min(96, st.W * (Number(nodeBg.edgeWidthFrac) || .14))));
    if (edgeW <= 0) return;
    // Parpadeo de VIGIA: solo ~0,14 s cada ~3,8 s, congelado en reducir movimiento.
    const blinkOn = !!nodeBg.edgeBlink && !decor.reduceMotion && ((st.time % 3.8) < .14);
    let leftKey = null;
    let rightKey = null;
    if (typeof nodeBg.edge === 'string') { leftKey = rightKey = nodeBg.edge; }
    else if (nodeBg.edge && typeof nodeBg.edge === 'object') {
      leftKey = nodeBg.edge.left || nodeBg.edge.right || null;
      rightKey = nodeBg.edge.right || nodeBg.edge.left || null;
    }
    if (blinkOn) { leftKey = nodeBg.edgeBlink; rightKey = nodeBg.edgeBlink; }
    const srcLeft = nodeEdgeSource(leftKey);
    const srcRight = nodeEdgeSource(rightKey);
    const speed = Number(nodeBg.edgeScroll) || 48;
    const nodeSpeed = Math.max(.5, Number(nodeBg.starSpeed) || 1);
    const motionScale = decor.reduceMotion ? 0 : 1;
    const segH = edgeW * 4;
    const scrollPx = ((st.time * speed * nodeSpeed * motionScale) % segH + segH) % segH;
    const alphaBase = Math.max(0, Math.min(.86, baseAlpha * decor.edgeScale * (1 + (pulse || 0) * .22) * nodeTransitionFade(st)));
    c.save();
    c.imageSmoothingEnabled = false;
    if (srcLeft) drawEdgeColumn(c, srcLeft, 0, edgeW, st.H, scrollPx, alphaBase, false);
    else drawEdgeFallback(c, st, 0, edgeW, alphaBase, nodeBg);
    if (srcRight) drawEdgeColumn(c, srcRight, st.W - edgeW, edgeW, st.H, scrollPx, alphaBase, true);
    else drawEdgeFallback(c, st, 1, edgeW, alphaBase, nodeBg);
    c.restore();
    drawPhasePulse(c, st, nodeBg, decor, edgeW, pulse || 0);
  }

  /* Atmosfera de combate: telon de la vista del Nodo a opacidad 0.06-0.10 con
     deriva vertical lenta. Se dibuja bajo balas y naves; nunca tapa nada. */
  const combatVistaCache = new Map();
  function atmosphereEntry(nodeKey) {
    const atmo = NK.ATMOSFERA_COMBATE;
    return atmo && atmo.nodes ? atmo.nodes[nodeKey] : null;
  }
  function atmosphereParticlePreset(entry) {
    if (!entry) return null;
    const type = String(entry.particleType || '');
    const shape = /ember|spark|bronze/.test(type) ? 'ember'
      : /grit|ash|flake/.test(type) ? 'flake'
      : /streak|spiral/.test(type) ? 'streak' : 'mote';
    return {
      count: Math.max(0, Number(entry.density) || 0),
      color: entry.particleColor || '#78d8c2',
      alpha: .12,
      size: 1.6,
      speed: Number(entry.speed) || 10,
      drift: Math.max(2, (Number(entry.speed) || 10) * .35),
      dir: -1,
      shape,
    };
  }
  function combatVistaImage(nodeKey) {
    if (!atmosphereEntry(nodeKey)) return null;
    if (!combatVistaCache.has(nodeKey)) {
      const vista = VISTA_NODES && VISTA_NODES[nodeKey];
      if (!vista) return null;
      const image = new Image();
      image.decoding = 'async';
      image.src = vistaAsset(nodeKey, 'bg');
      combatVistaCache.set(nodeKey, image);
    }
    return combatVistaCache.get(nodeKey);
  }
  function drawCombatAtmosphere(c, st, nodeKey) {
    if (!atmosphereEntry(nodeKey)) return;
    const image = combatVistaImage(nodeKey);
    if (!image || !image.complete || !image.naturalWidth) return;
    const decor = environmentDecor(st);
    if (decor.off || decor.reduced) return;
    const atmo = NK.ATMOSFERA_COMBATE;
    const alpha = Math.max(.06, Math.min(.10, Number(atmo.opacity) || .08)) * (decor.textureScale || 1);
    const driftSpeed = (Number(atmo.scrollSpeedPxPerSec) || 12) * .25;
    const drift = ((st.time || 0) * driftSpeed) % Math.max(1, st.H * .08);
    const scale = Math.max(st.W / image.naturalWidth, st.H / image.naturalHeight) * 1.08;
    const dw = image.naturalWidth * scale;
    const dh = image.naturalHeight * scale;
    c.save();
    c.globalAlpha = alpha;
    c.drawImage(image, (st.W - dw) / 2, (st.H - dh) / 2 - drift, dw, dh);
    c.restore();
  }

  /* Pulsos de radar del co-op: anillos discontinuos que se expanden y
     desvanecen en 1.2 s, dibujados bajo balas y naves. */
  function drawTelemetryPulses(c, st) {
    const mpClient = NK.multiplayer && NK.multiplayer.client;
    const pulses = mpClient && mpClient.telemetryPulses;
    if (!Array.isArray(pulses) || !pulses.length) return;
    const now = Number(st.time) || 0;
    for (const pulse of pulses) {
      const duration = pulse.duration || 1.2;
      const age = (now - pulse.born) / duration;
      if (!(age >= 0 && age < 1)) continue;
      const color = pulse.kind === 'safe' ? '#78d8c2' : '#a84e58';
      const radius = 20 + age * 240;
      c.save();
      c.globalAlpha = (1 - age) * .55;
      c.strokeStyle = color;
      c.lineWidth = 2;
      c.setLineDash([6, 10]);
      c.beginPath(); c.arc(pulse.x, pulse.y, radius, 0, Math.PI * 2); c.stroke();
      c.globalAlpha *= .55;
      c.beginPath(); c.arc(pulse.x, pulse.y, radius * .72, 0, Math.PI * 2); c.stroke();
      c.setLineDash([]);
      c.globalAlpha = (1 - age) * .8;
      c.fillStyle = color;
      c.beginPath(); c.arc(pulse.x, pulse.y, 3, 0, Math.PI * 2); c.fill();
      c.restore();
    }
  }

  /* Estela de bengala: dos trazos largos tras la tobera, en coral (alerta) o
     bronce (seguro). Es solo dibujo: no toca hitboxes ni proyectiles. */
  function drawPilotWake(c, player) {
    if (!player) return;
    const mpClient = NK.multiplayer && NK.multiplayer.client;
    const trails = mpClient && mpClient.wakeTrails;
    if (!trails || typeof trails.get !== 'function') return;
    const local = NK.players && NK.players.local ? NK.players.local() : null;
    const id = player.id || (local === player ? local.id : null) || (player === state.player && local ? local.id : null);
    const wake = id ? trails.get(id) : null;
    if (!wake) return;
    const remain = Math.max(0, Math.min(1, (wake.until - NK.utils.now()) / 600));
    if (remain <= 0) return;
    const color = wake.kind === 'safe' ? '#d19a62' : '#a84e58';
    const baseY = player.y + (player.r || 14) * .75;
    const length = (player.r || 14) * (2.6 + 3.4 * remain);
    c.save();
    c.globalAlpha = .22 + .38 * remain;
    c.strokeStyle = color;
    c.lineCap = 'round';
    c.lineWidth = Math.max(2, (player.r || 14) * .28);
    c.beginPath();
    c.moveTo(player.x - 4, baseY); c.lineTo(player.x - 2, baseY + length);
    c.moveTo(player.x + 4, baseY); c.lineTo(player.x + 2, baseY + length);
    c.stroke();
    c.globalAlpha *= .45;
    c.lineWidth *= 2.2;
    c.stroke();
    c.restore();
  }

  /* Colores de FX por pintura: menta, bronce o coral. */
  const FX_PAINT_COLORS = {
    standard: '#78d8c2', copper: '#d19a62', spore: '#78d8c2',
    bone: '#d19a62', echoTrace: '#a84e58', leviathan: '#a84e58',
  };

  function paintFxColor() {
    const key = NK.save && NK.save.data && NK.save.data.settings ? NK.save.data.settings.paint : 'standard';
    return FX_PAINT_COLORS[key] || '#78d8c2';
  }

  function pilotLowHull(player) {
    const lives = Number.isFinite(Number(player && player.lives)) ? Number(player.lives) : (Number(NK.state.lives) || 0);
    const shield = Number(player && player.shield) || 0;
    return lives <= 1 && shield <= 0;
  }

  /* FX universales pixel art sobre cualquier nave: pluma de 3 frames, dash de
     4 frames, chispas/brasas/humo a bajo casco, luces de punta de ala.
     No modifica posicion, hitbox ni fisica.
     Cuando exista assets/effects/ship_fx_sheet.png, sustituir estos rects por
     las celdas del atlas (3 plumas / 4 dash / 3 chispas) con el mismo anclaje. */
  function drawPilotFx(c, player, paintColor) {
    if (!c || !player) return;
    const t = Number(NK.state.time) || 0;
    const r = Number(player.r) || 14;
    const color = paintColor || '#78d8c2';
    const low = pilotLowHull(player);
    const frame = Math.floor(t * 12) % 3;
    const plume = [8, 14, 20][frame];
    const baseY = player.y + r * .78;
    c.save();
    // Pluma de 3 frames.
    c.fillStyle = color;
    c.fillRect(Math.round(player.x - 6), Math.round(baseY), 3, plume);
    c.fillRect(Math.round(player.x + 3), Math.round(baseY), 3, plume);
    c.fillStyle = '#e8e2d2'; c.globalAlpha = .72;
    c.fillRect(Math.round(player.x - 1), Math.round(baseY), 2, Math.max(4, plume - 4));
    c.globalAlpha = 1;
    // Dash: ignite -> expand -> disperse -> fade.
    const dodge = Number(player.dodgeTime) || 0;
    if (dodge > 0) {
      const phase = Math.min(3, Math.floor((.24 - dodge) / .06));
      c.globalAlpha = .8 - phase * .17;
      c.strokeStyle = color;
      c.lineWidth = 2;
      c.strokeRect(Math.round(player.x - 16 - phase * 6), Math.round(player.y - 12 - phase * 4), 32 + phase * 12, 24 + phase * 8);
      c.globalAlpha = 1;
    }
    // Casco bajo: chispas, brasas coral, humo oscuro y micro-fuego.
    if (low) {
      for (let i = 0; i < 3; i++) {
        const sx = player.x + Math.sin(t * 17 + i * 2.1) * (r * .7);
        const sy = player.y + Math.cos(t * 13 + i * 1.7) * (r * .55);
        c.fillStyle = i === 1 ? '#a84e58' : '#d19a62';
        c.fillRect(Math.round(sx), Math.round(sy), 2, 2);
      }
      c.globalAlpha = .35;
      c.fillStyle = '#302733';
      c.beginPath(); c.arc(player.x + Math.sin(t * 5) * 3, player.y - r * .9, 5 + Math.sin(t * 2) * 2, 0, Math.PI * 2); c.fill();
      c.globalAlpha = .75;
      c.fillStyle = '#a84e58';
      c.fillRect(Math.round(player.x + Math.cos(t * 9) * 4), Math.round(player.y - r * 1.15), 2, 4);
      c.globalAlpha = 1;
    }
    // Luces de punta de ala: menta si hay evasion; coral si el casco esta bajo.
    if (Math.sin(t * 9) > 0) {
      c.fillStyle = low ? '#a84e58' : '#78d8c2';
      c.fillRect(Math.round(player.x - r - 3), Math.round(player.y - 2), 3, 3);
      c.fillRect(Math.round(player.x + r), Math.round(player.y - 2), 3, 3);
    }
    c.restore();
  }

  /* Cuerpo de la nave con banking visual (0.92x al desplazarse en horizontal). */
  function drawPilotShip(c, player, color, color2, scale, model) {
    if (!player) return;
    const banking = Math.abs(Number(player.vx) || 0) > 20;
    drawPilotFx(c, player, color);
    c.save();
    c.translate(player.x, player.y);
    if (banking) c.scale(.92, 1);
    drawShip(0, 0, player.r || 14, color, color2, 0, scale || 1, model, c);
    c.restore();
  }


  function drawAmbientParticles(c, st, nodeBg, nodeKey) {
    if (!nodeBg) return;
    const preset = atmosphereParticlePreset(atmosphereEntry(nodeKey))
      || (nodeBg.particles && NK.NODE_AMBIENT_PRESETS ? NK.NODE_AMBIENT_PRESETS[nodeBg.particles] : null);
    if (!preset) return;
    const decor = environmentDecor(st);
    if (!decor.particles || decor.off || decor.reduced) return;
    const alphaBase = (Number(preset.alpha) || .1) * decor.particleAlphaScale * nodeTransitionFade(st);
    if (!(alphaBase > 0)) return;
    const count = Math.max(0, Math.min(36, Math.round(Number(preset.count) || 0)));
    const motion = decor.reduceMotion ? .2 : 1;
    const nodeSpeed = Math.max(.5, Number(nodeBg.starSpeed) || 1);
    const speed = (Number(preset.speed) || 8) * motion * nodeSpeed;
    const drift = (Number(preset.drift) || 4) * motion;
    const dir = preset.dir < 0 ? -1 : 1;
    const W = st.W;
    const H = st.H;
    const t = st.time;
    const key = nodeKey || 1;
    c.save();
    for (let i = 0; i < count; i++) {
      const h1 = ambientHash(i, 1.7 + key * .37);
      const h2 = ambientHash(i, 5.3 + key * .53);
      const h3 = ambientHash(i, 9.1 + key * .19);
      const y = ((h2 * H + t * speed * dir) % H + H) % H;
      const x = ((h1 * W + Math.sin(t * .27 * motion + i * 1.9) * drift) % W + W) % W;
      const twinkle = decor.reduceMotion ? .85 : (.62 + .38 * Math.sin(t * (1.1 + h3) + i * 2.3));
      const a = alphaBase * twinkle;
      if (a <= .01) continue;
      const size = Math.max(.8, (Number(preset.size) || 1.4) * (.75 + h3 * .5));
      c.globalAlpha = a;
      c.fillStyle = preset.color || '#78d8c2';
      if (preset.shape === 'streak') {
        c.fillRect(x, y, Math.max(1, size * .55), size * 4.5);
      } else if (preset.shape === 'flake') {
        c.fillRect(x, y, size, size);
        c.globalAlpha = a * .55;
        c.fillRect(x - size * .45, y + size * .25, size * .9, Math.max(.7, size * .35));
      } else if (preset.shape === 'ember') {
        c.fillRect(x, y, size, size);
        c.globalAlpha = a * .35;
        c.fillRect(x - size, y, size, size);
        c.fillRect(x + size, y, size * .5, size);
      } else {
        c.beginPath();
        c.arc(x, y, size * .55, 0, Math.PI * 2);
        c.fill();
      }
    }
    c.restore();
  }

  /* Profundidades del sector: 1 evento cada 18-35 s, muy oscuro y bajo balas.
     Usa el tiempo de render y hashes deterministas, nunca NK.rng. */
  function environmentEventFor(st, nodeKey) {
    if (!st.envEvent || st.envEventNode !== nodeKey) {
      const base = st.time || 0;
      const first = 18 + ((nodeKey * 7 + 4) % 18);
      st.envEventNode = nodeKey;
      st.envEvent = { index: 0, start: base + first, duration: 5.6, next: 0 };
      st.envEvent.next = st.envEvent.start + 18 + ((nodeKey * 5 + 3) % 18);
    }
    const ev = st.envEvent;
    while (st.time >= ev.next) {
      ev.index += 1;
      ev.start = ev.next;
      ev.next = ev.start + 18 + ((ev.index * 11 + nodeKey * 5 + 3) % 18);
      ev.duration = 5.2 + ((ev.index * 3 + nodeKey) % 3) * .4;
    }
    return (st.time >= ev.start && st.time < ev.start + ev.duration) ? ev : null;
  }
  function drawEnvironmentEvent(c, st, nodeBg, nodeKey) {
    // En ABISMO los recuerdos se apagan: KRAKEN usa todo lo leido, no ecos.
    if (st.difficulty === 'maximo' || (st.diff && st.diff.key === 'maximo')) return;
    const ev = environmentEventFor(st, nodeKey);
    if (!ev) return;
    const decor = environmentDecor(st);
    const p = Math.max(0, Math.min(1, (st.time - ev.start) / ev.duration));
    const envelope = Math.sin(p * Math.PI);
    const alphaScale = envelope * (decor.highContrast ? .5 : 1);
    if (!(alphaScale > .01)) return;
    const W = st.W;
    const H = st.H;
    const flicker = decor.reduceMotion ? 1 : (.9 + .1 * Math.sin(st.time * .8 + ev.index));
    const baseAlpha = .14 * alphaScale * flicker * nodeTransitionFade(st);
    c.save();
    c.imageSmoothingEnabled = false;
    if (nodeKey === 5) {
      // Nodo 5 CARRONERO: casco olvidado de un piloto anterior.
      const atlas = ensureSpriteAtlas('ui-pilot-imprints');
      if (atlas && atlas.complete && atlas.naturalWidth && atlas.__krakenDecoded !== false) {
        const imprints = NK.PILOT_IMPRINTS ? Object.values(NK.PILOT_IMPRINTS) : [];
        const selected = imprints.length ? imprints[ev.index % imprints.length] : null;
        const col = Math.max(0, Math.min(3, selected && selected.frame != null ? Number(selected.frame) || 0 : 0));
        const size = Math.max(48, Math.min(92, W * .16));
        const side = ev.index % 2 === 0 ? 0 : 1;
        const drift = decor.reduceMotion ? 0 : Math.sin(st.time * .18 + ev.index) * 5;
        const x = side === 0 ? W * .07 : W - W * .07 - size;
        const y = H * .62 + (decor.reduceMotion ? 0 : Math.sin(st.time * .25 + ev.index) * 6);
        drawAtlasCell(c, atlas, 4, 1, col, 0, x + drift, y, size, size, baseAlpha * 1.15);
      }
    } else if (nodeKey === 9) {
      // Nodo 9 ORACULO: helices genomicas tenues en las esquinas.
      const atlas = ensureSpriteAtlas('ui-genome-helix');
      if (atlas && atlas.complete && atlas.naturalWidth && atlas.__krakenDecoded !== false) {
        const size = Math.max(40, Math.min(72, W * .12));
        const margin = Math.max(10, Math.min(24, W * .04));
        const corners = [
          { col: 0, x: margin, y: margin },
          { col: 1, x: W - margin - size, y: H - margin - size },
        ];
        if (ev.index % 2) corners.push({ col: 1, x: W - margin - size, y: margin });
        corners.forEach((corner, i) => {
          const drift = decor.reduceMotion ? 0 : Math.sin(st.time * .3 + i * 1.7) * 3;
          drawAtlasCell(c, atlas, 2, 1, corner.col, 0, corner.x, corner.y + drift, size, size, baseAlpha * .95);
        });
      }
    } else {
      // Reliquias desbloqueadas como fosiles lejanos en los margenes.
      const unlocked = (NK.save && NK.save.data && Array.isArray(NK.save.data.relics)) ? NK.save.data.relics : [];
      const relics = unlocked.filter((key) => NK.RELICS && NK.RELICS[key]);
      if (!relics.length) { c.restore(); return; }
      const atlas = ensureSpriteAtlas('ui-node-relics');
      if (!atlas || !atlas.complete || !atlas.naturalWidth || atlas.__krakenDecoded === false) { c.restore(); return; }
      const count = Math.min(3, relics.length);
      const size = Math.max(34, Math.min(64, W * .095));
      for (let i = 0; i < count; i++) {
        const key = relics[(ev.index * 3 + i * 2 + nodeKey) % relics.length];
        const def = NK.RELICS[key];
        const frame = Math.max(0, Math.min(9, Number(def.frame) || 0));
        const hx = ambientHash(ev.index * 5 + i, 2.3 + nodeKey * .41);
        const hy = ambientHash(ev.index * 5 + i, 7.9 + nodeKey * .29);
        const side = hx > .5 ? 1 : 0;
        const x = side === 0 ? W * (.05 + .13 * hx) : W * (.95 - .13 * (hx - .5) * 2);
        const y = H * (.14 + .7 * hy);
        const driftY = decor.reduceMotion ? 0 : Math.sin(st.time * .22 + i * 2.1) * 4;
        drawAtlasCell(c, atlas, 10, 1, frame, 0, x, y - size / 2 + driftY, size, size, baseAlpha * (.9 - i * .1));
      }
    }
    c.restore();
  }

  function makeStars() {
    const layers = (NK.JUICE && NK.JUICE.parallaxLayers) || [];
    state.stars = [];
    for (let layer = 0; layer < layers.length; layer++) {
      const cfg = layers[layer];
      const count = Math.round(Math.min(cfg.count, (state.W * state.H) / 15000 * (layer + 1)));
      for (let i = 0; i < count; i++) {
        state.stars.push({
          layer: layer,
          x: Math.random() * state.W,
          y: Math.random() * state.H,
          z: cfg.size * U.rand(.8, 1.2),
          phase: Math.random() * Math.PI * 2,
          alpha: cfg.alpha,
          speed: cfg.speed,
          color: cfg.color,
        });
      }
    }
  }

  function polygonPath(c, x, y, radius, sides, rotation) {
    c.beginPath();
    for (let i = 0; i < sides; i++) {
      const a = rotation + i * Math.PI * 2 / sides;
      const px = x + Math.cos(a) * radius;
      const py = y + Math.sin(a) * radius;
      if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
    }
    c.closePath();
  }

  function drawShipScars(c, r, count) {
    if (!count) return;
    c.save();
    c.globalAlpha = .62;
    c.lineWidth = Math.max(1, r * .06);
    c.strokeStyle = '#c66c68';
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 - Math.PI / (2 * count);
      const sx = Math.cos(angle) * r * .78;
      const sy = Math.sin(angle) * r * .78;
      c.beginPath();
      c.moveTo(sx - r * .11, sy - r * .11);
      c.lineTo(sx + r * .11, sy + r * .11);
      c.stroke();
    }
    c.restore();
  }

  function drawShip(x, y, r, color, color2, rotation, scale, model, targetContext, zoom) {
    const c = targetContext || ctx;
    // Modo ABISMO: memoria apagada (la clave interna de ABISMO es 'maximo').
    const isAbismo = maxBossVariantActive();
    // Cicatrices de nave (Paso 4: ECO recuerda) - hasta 5 marcas por muerte en la incursion.
    // Solo visibles fuera de ABISMO y nunca se guardan.
    const scarCount = (!isAbismo && state.incursionDeaths > 0) ? Math.min(5, Number(state.incursionDeaths)) : 0;
    const shipFrame = SHIP_ATLAS_INDEX[model];
    if (shipFrame !== undefined && SPRITE_ATLASES.ships && isAtlasDrawable(SPRITE_ATLASES.ships)) {
      // Escala entera en pixeles de dispositivo: el pixel art nunca se estira
      // a fracciones. zoom = 1 en partida, 2 en el Hangar.
      const dpr = (state && state.DPR) || 1;
      const integerScale = Math.max(1, Math.round(dpr * (zoom || 1)));
      const size = SHIP_CELL * integerScale / dpr;
      // El casco completo sustituye el tinte: cada combinacion (MK-II, pintura)
      // tiene su propia hoja de 72 px por celda.
      const source = shipFrameSource(model, shipPaintKey(), shipIsMk2(model));
      const atlas = ensureSpriteAtlas(source.key);
      const usable = atlas && isAtlasDrawable(atlas);
      c.save();
      c.translate(x, y);
      c.rotate(rotation || 0);
      c.imageSmoothingEnabled = false;
      c.shadowColor = color;
      c.shadowBlur = 7;
      // Mientras la hoja de la pintura carga se usa el casco base: nunca un hueco.
      if (usable) c.drawImage(atlas, source.sx, source.sy, SHIP_CELL, SHIP_CELL, -size / 2, -size / 2, size, size);
      else if (SPRITE_ATLASES.ships && isAtlasDrawable(SPRITE_ATLASES.ships)) {
        const fallback = SHIP_ATLAS_INDEX[model];
        c.drawImage(SPRITE_ATLASES.ships, (fallback % 3) * SHIP_CELL, Math.floor(fallback / 3) * SHIP_CELL, SHIP_CELL, SHIP_CELL, -size / 2, -size / 2, size, size);
      }
      // Las cicatrices acompañan el tamaño visible del sprite, no la hitbox.
      drawShipScars(c, Math.max(r, shipVisualRadius(model) * size / SHIP_CELL), scarCount);
      c.restore();
      return;
    }
    const silhouettes = {
      vega: [[0,-1.35],[.78,.56],[.35,.8],[0,.5],[-.35,.8],[-.78,.56]],
      titan: [[-.96,-.18],[-.76,-.74],[-.22,-.62],[0,-1.18],[.22,-.62],[.76,-.74],[.96,-.18],[.74,.58],[.3,.75],[0,.48],[-.3,.75],[-.74,.58]],
      specter: [[0,-1.48],[.27,-.38],[.7,.02],[.42,.55],[0,.82],[-.42,.55],[-.7,.02],[-.27,-.38]],
      aurora: [[0,-1.12],[.3,-.42],[1,.14],[.8,.5],[.26,.34],[0,.78],[-.26,.34],[-.8,.5],[-1,.14],[-.3,-.42]],
      quasar: [[-.84,-.34],[-.62,-.68],[-.35,-.68],[-.35,-1.18],[-.1,-1.18],[.1,-1.18],[.35,-1.18],[.35,-.68],[.62,-.68],[.84,-.34],[.72,.58],[.28,.76],[0,.52],[-.28,.76],[-.72,.58]],
      nova: [[0,-1.48],[.2,-.58],[.7,-.35],[.98,.3],[.52,.12],[.3,.76],[0,.52],[-.3,.76],[-.52,.12],[-.98,.3],[-.7,-.35],[-.2,-.58]],
    };
    const points = silhouettes[model] || silhouettes.vega;
    c.save();
    c.translate(x, y);
    c.rotate(rotation || 0);
    c.scale(scale || 1, scale || 1);
    c.shadowColor = color;
    c.shadowBlur = 8;
    c.fillStyle = color2 || color;
    c.beginPath();
    points.forEach((point, index) => { if (!index) c.moveTo(point[0] * r, point[1] * r); else c.lineTo(point[0] * r, point[1] * r); });
    c.closePath();
    c.fill();
    c.lineWidth = Math.max(1.5, r * .07);
    c.strokeStyle = color;
    c.stroke();
    c.shadowBlur = 0;
    c.fillStyle = '#111728';
    c.fillRect(-r * .2, -r * .52, r * .4, r * .47);
    c.fillStyle = '#e8e2d2';
    c.fillRect(-r * .09, -r * .43, r * .18, r * .34);
    c.fillStyle = '#78d8c2';
    c.fillRect(-r * .045, -r * .32, r * .09, r * .2);
    c.fillStyle = color;
    c.fillRect(-r * .04, -r * .88, r * .08, r * .25);
    c.fillRect(-r * .72, r * .2, r * .22, r * .12);
    c.fillRect(r * .5, r * .2, r * .22, r * .12);
    if (model === 'titan' || model === 'quasar') {
      c.fillRect(-r * .64, r * .12, r * .2, r * .36);
      c.fillRect(r * .44, r * .12, r * .2, r * .36);
      c.fillStyle = '#e8e2d2'; c.fillRect(-r * .55, r * .2, r * .04, r * .18); c.fillRect(r * .51, r * .2, r * .04, r * .18);
    }
    if (model === 'aurora') {
      c.fillStyle = '#111728'; c.fillRect(-r * .92, r * .02, r * .24, r * .36); c.fillRect(r * .68, r * .02, r * .24, r * .36);
      c.fillStyle = '#78d8c2'; c.fillRect(-r * .85, r * .13, r * .12, r * .2); c.fillRect(r * .73, r * .13, r * .12, r * .2);
    }
    if (model === 'specter') {
      c.fillStyle = '#e8e2d2'; c.fillRect(-r * .38, -r * .08, r * .18, r * .08); c.fillRect(r * .2, -r * .08, r * .18, r * .08);
    }
    if (model === 'quasar') {
      c.fillStyle = '#111728'; c.fillRect(-r * .13, -r * 1.18, r * .26, r * .42);
      c.fillStyle = '#d19a62'; c.fillRect(-r * .07, -r * 1.13, r * .14, r * .34);
    }
    if (model === 'nova') {
      c.fillStyle = '#e8e2d2'; c.fillRect(-r * .58, r * .13, r * .12, r * .2); c.fillRect(r * .46, r * .13, r * .12, r * .2);
      c.fillStyle = '#78d8c2'; c.fillRect(-r * .08, r * .43, r * .16, r * .28);
    }
    c.globalAlpha = .8;
    c.fillRect(-r * .12, r * .58, r * .24, r * .32);
    drawShipScars(c, r, scarCount);
    c.restore();
  }

  const ENEMY_PIXELS = {
    grunt: ['..1...1..', '...111...', '.1.222.1.', '11.222.11', '1.22222.1', '.1.222.1.', '..11.11..', '...1.1...', '....1....'],
    shooter: ['...111...', '..12221..', '.1123211.', '1.12221.1', '..12221..', '..1.2.1..', '.1..2..1.', '1...2...1', '....2....'],
    weaver: ['1.......1', '.1.....1.', '..1...1..', '...121...', '..12221..', '...121...', '..1...1..', '.1.....1.', '1.......1'],
    kamikaze: ['....1....', '...121...', '..12221..', '.1222221.', '112222211', '..12221..', '..1.2.1..', '.1..2..1.', '....2....'],
    tank: ['..11111..', '.1222221.', '112333321', '122333322', '123333321', '122333322', '112323321', '.1122211.', '..1...1..'],
      cyst: ['....111....', '..11...11..', '.1.1222.1..', '11.12222.11', '1..12222..1', '1.112221.11', '11..222..11', '.1..111..1.', '..11...11..', '...11111...'],
    needle: ['....1....', '...121...', '..12221..', '..12221..', '.1.222.1.', '.1.222.1.', '..1.2.1..', '..1.2.1..', '..1...1..'],
    mantle: ['...111...', '..12221..', '.1222221.', '112333221', '122333322', '112323221', '.1122211.', '..1...1..', '.1.....1.'],
    mimic: ['....1....', '..11111..', '.1222221.', '112232211', '122222221', '.1122211.', '..12221..', '..1...1..', '.1.....1.'],
    valve: ['...1.1...', '..12121..', '.1222221.', '112232211', '122333221', '.1222221.', '..12221..', '..1.1.1..', '.1.....1.'],
    lens: ['....1....', '..11111..', '.1222221.', '112323211', '122333221', '.1222221.', '..12221..', '...121...', '...1.1...'],
    ootheca: ['...111...', '..12221..', '.1222221.', '112333221', '123333321', '112333221', '.1122211.', '..1...1..', '.1.1.1.1.'],
    recycler: ['..11111..', '.1222221.', '112333321', '123323321', '123333321', '112333321', '.1122211.', '..1.2.1..', '.1.....1.'],
  };

  function drawAtlasCell(c, atlas, columns, rows, col, row, x, y, width, height, alpha) {
    if (!atlas || !atlas.complete || !atlas.naturalWidth || atlas.__krakenDecoded === false) return false;
    const frameW = atlas.naturalWidth / columns, frameH = atlas.naturalHeight / rows;
    c.save(); c.imageSmoothingEnabled = false;
    if (alpha != null) c.globalAlpha *= alpha;
    c.drawImage(atlas, col * frameW, row * frameH, frameW, frameH, x, y, width, height);
    c.restore();
    return true;
  }

  function drawSpriteEffect(c, fx) {
    const atlas = SPRITE_ATLASES[fx.atlas];
    if (!atlas || !atlas.complete || !atlas.naturalWidth || atlas.__krakenDecoded === false) return;
    const progress = Math.min(1, fx.age / fx.maxLife);
    const frame = Math.min(3, Math.floor(progress * 4));
    const fade = progress > .78 ? Math.max(0, 1 - (progress - .78) / .22) : 1;
    if (fx.atlas === 'effects-explosions') queueGlow(fx.x, fx.y, fx.size * 0.9, 0.32 * fade * glowQuality(state));
    c.save();
    c.globalAlpha = fade;
    c.translate(fx.x, fx.y);
    if (fx.rotation) c.rotate(fx.rotation);
    const stripFrames = SPRITE_STRIP_FRAMES[fx.atlas];
    if ((fx.atlas === 'fx-laser-column' || fx.atlas === 'fx-laser-hostile') && stripFrames) {
      // La columna es 32x128: conservar la proporcion en vez de estirarla.
      const stripFrame = Math.min(stripFrames - 1, Math.floor(progress * stripFrames));
      const frameW = atlas.naturalWidth / stripFrames;
      const h = fx.size;
      const w = h * frameW / atlas.naturalHeight;
      c.imageSmoothingEnabled = false;
      c.drawImage(atlas, stripFrame * frameW, 0, frameW, atlas.naturalHeight, -w / 2, -h / 2, w, h);
      c.restore();
      return;
    }
    if (stripFrames) {
      const stripFrame = Math.min(stripFrames - 1, Math.floor(progress * stripFrames));
      const frameW = atlas.naturalWidth / stripFrames;
      c.imageSmoothingEnabled = false;
      c.drawImage(atlas, stripFrame * frameW, 0, frameW, atlas.naturalHeight, -fx.size / 2, -fx.size / 2, fx.size, fx.size);
    } else {
      drawAtlasCell(c, atlas, 4, 4, frame, fx.row, -fx.size / 2, -fx.size / 2, fx.size, fx.size);
    }
    c.restore();
  }

  function drawPixelEnemy(c, type, r, hull, flash, phase, pose) {
    const mapping = ENEMY_ATLAS_ROWS[type];
    if (mapping) {
      const image = SPRITE_ATLASES[mapping[0]];
      const rows = ENEMY_ATLAS_ROWS_COUNT[mapping[0]] || 4;
      let column;
      if (type === 'vestigial') {
        // Atlas 4 x 1: 0 latido, 1 aviso, 2 descarga, 3 colapso
        column = typeof pose === 'number' ? Math.max(0, Math.min(3, pose | 0)) : (flash ? 3 : 0);
      } else {
        column = flash ? 3 : pose === 'attack' ? 2 : pose === 'move' ? (Math.floor(phase / 5) % 2) : 0;
      }
      const size = r * (type === 'needle' ? 2.35 : type === 'mantle' ? 2.5 : type === 'vestigial' ? 2.3 : 2.25);
      if (drawAtlasCell(c, image, 4, rows, column, mapping[1], -size / 2, -size / 2, size, size)) return;
    }
    const rows = ENEMY_PIXELS[type] || ENEMY_PIXELS.grunt;
    const cols = rows[0].length;
    const cell = Math.max(1, Math.round(r * 2 / Math.max(rows.length, cols)));
    const colors = flash ? ['#fff', '#fff', '#fff', '#fff'] : ['transparent', hull, '#78d8c2', '#e8e2d2'];
    const left = -Math.floor(cols * cell / 2);
    const top = -Math.floor(rows.length * cell / 2);
    // El contorno oscuro separa el organo del fondo; los brillos por celda
    // conservan la lectura pixelada incluso cuando el canvas se escala.
    for (let row = 0; row < rows.length; row++) {
      for (let col = 0; col < rows[row].length; col++) {
        const ink = Number(rows[row][col]);
        if (!ink) continue;
        const x = left + col * cell;
        const y = top + row * cell;
        if (!flash) {
          c.fillStyle = '#11111a';
          c.fillRect(x - 1, y - 1, cell + 2, cell + 2);
        }
        c.fillStyle = ink === 2 && phase % 2 ? '#e8e2d2' : colors[ink];
        c.fillRect(x, y, cell, cell);
        if (!flash && ink === 1 && cell >= 3) {
          c.fillStyle = '#ffffff'; c.globalAlpha = .13;
          c.fillRect(x + 1, y + 1, cell - 2, 1);
          c.globalAlpha = 1;
        }
      }
    }
    if (!flash) {
      // La pulsacion identifica el tejido activo; cada organismo mantiene su propia silueta.
      const pulse = .72 + .28 * Math.sin(phase * .8);
      c.globalAlpha = .55 + pulse * .35;
      c.fillStyle = type === 'cyst' || type === 'ootheca' || type === 'mimic' ? '#e8e2d2' : '#78d8c2';
      c.fillRect(-Math.max(1, Math.floor(cell / 2)), -Math.max(1, Math.floor(cell / 2)), Math.max(2, cell), Math.max(2, cell));
      c.globalAlpha = 1;
      if (type === 'tank' || type === 'recycler' || type === 'mantle') {
        c.fillStyle = '#d19a62';
        const glint = (phase % 4) < 2 ? 1 : -1;
        c.fillRect(glint * Math.floor(r * .48), -Math.floor(r * .18), Math.max(2, Math.floor(cell * .65)), Math.max(2, Math.floor(cell * .65)));
      }
    }
  }

  function drawEnemy(enemy) {
    const c = ctx;
    const cfg = NK.ENEMY_TYPES[enemy.type] || {};
    const color = enemy.elite ? '#d19a62' : (cfg.color || '#78869a');
    const r = enemy.r;
    c.save();
    c.translate(enemy.x, enemy.y);
    const phase = Math.floor((enemy.t || 0) * 6);
    c.rotate((enemy.rot || 0) + Math.sin(phase / 6) * .08);
    const activePose = enemy.flash > 0 ? 'damaged' : (enemy.windup > 0 || enemy.charge > 0 ? 'attack' : 'move');
    drawPixelEnemy(c, enemy.type, r, color, enemy.flash > 0, phase, activePose);
    c.restore();
    if (state.markedTargetUid === enemy.uid && state.buffs.sentry > 0) {
      c.save(); c.strokeStyle = '#d1b878'; c.globalAlpha = .76; c.lineWidth = 1.5;
      c.beginPath(); c.arc(enemy.x, enemy.y, r + 7 + Math.sin(phase) * 2, 0, Math.PI * 2); c.stroke();
      c.fillStyle = '#d1b878'; c.fillRect(Math.round(enemy.x - 2), Math.round(enemy.y - r - 14), 4, 4); c.restore();
    }
    if (enemy.type === 'cyst' && enemy.charge > 0) {
      c.save(); c.globalAlpha = .35 + .35 * Math.sin(phase * .8); c.strokeStyle = '#a84e58'; c.lineWidth = 2;
      c.beginPath(); c.arc(enemy.x, enemy.y, r + 8 + (1 - enemy.charge / .58) * 10, 0, Math.PI * 2); c.stroke(); c.restore();
    }
    if (enemy.type === 'needle' && enemy.windup > 0) {
      c.save(); c.globalAlpha = .3 + .25 * Math.sin(phase); c.strokeStyle = '#78d8c2'; c.lineWidth = 2; c.setLineDash([5, 7]);
      c.beginPath(); c.moveTo(enemy.x, enemy.y); c.lineTo(enemy.lockX, enemy.lockY || state.H * .7); c.stroke(); c.setLineDash([]);
      c.fillRect(Math.round(enemy.lockX - 3), Math.round((enemy.lockY || state.H * .7) - 3), 6, 6); c.restore();
    }
    if ((enemy.type === 'shooter' || enemy.type === 'tank' || enemy.type === 'lens' || enemy.type === 'mimic' || enemy.type === 'grunt' || enemy.type === 'weaver') && enemy.windup > 0) {
      const aimColor = enemy.type === 'lens' ? '#d1b878' : enemy.type === 'mimic' ? '#b8a58a' : enemy.type === 'tank' ? '#d19a62' : enemy.type === 'grunt' ? '#78869a' : enemy.type === 'weaver' ? '#c8bda9' : '#c66c68';
      c.save(); c.globalAlpha = .42; c.strokeStyle = aimColor; c.lineWidth = 1.5; c.setLineDash([3, 6]);
      c.beginPath(); c.moveTo(enemy.x, enemy.y + enemy.r); c.lineTo(enemy.aimX, enemy.aimY); c.stroke(); c.restore();
    }
    if ((enemy.type === 'mantle' || enemy.type === 'valve' || enemy.type === 'recycler') && enemy.charge > 0) {
      const chargeMax = enemy.type === 'mantle' ? .72 : enemy.type === 'valve' ? .56 : .64;
      const color = enemy.type === 'mantle' ? '#83b9a5' : enemy.type === 'valve' ? '#78c8bb' : '#c49b72';
      c.save(); c.globalAlpha = .3 + .48 * (1 - enemy.charge / chargeMax); c.strokeStyle = color; c.lineWidth = 2;
      c.beginPath(); c.arc(enemy.x, enemy.y, r + 5 + (1 - enemy.charge / chargeMax) * 12, 0, Math.PI * 2); c.stroke(); c.restore();
    }
    if (enemy.type === 'ootheca' && enemy.fire < .8) {
      c.save(); c.globalAlpha = .28 + .35 * Math.sin(phase); c.strokeStyle = '#a9b887'; c.lineWidth = 2;
      c.beginPath(); c.ellipse(enemy.x, enemy.y + r * .55, r * (.35 + (.8 - enemy.fire) * .35), r * .22, 0, 0, Math.PI * 2); c.stroke(); c.restore();
    }
    if (enemy.maxHp > 1 && enemy.hp < enemy.maxHp) {
      c.fillStyle = '#e8e2d222'; c.fillRect(enemy.x - r, enemy.y - r - 8, r * 2, 3);
      c.fillStyle = color; c.fillRect(enemy.x - r, enemy.y - r - 8, r * 2 * Math.max(0, enemy.hp / enemy.maxHp), 3);
    }
    if (enemy.routeSac) {
      const progress = enemy.maxFire > 0 ? U.clamp(1 - (enemy.fire / enemy.maxFire), 0, 1) : 0;
      c.save();
      c.globalAlpha = 0.5 + 0.25 * Math.sin(phase);
      c.strokeStyle = '#c66c68';
      c.lineWidth = 2.5;
      c.beginPath();
      c.arc(enemy.x, enemy.y, r + 10 + Math.sin(phase) * 2, 0, Math.PI * 2);
      c.stroke();
      c.restore();
      const barW = r * 2 + 8;
      const barH = 4;
      const bx = enemy.x - barW / 2;
      const by = enemy.y - r - 16;
      c.fillStyle = '#e8e2d222';
      c.fillRect(bx, by, barW, barH);
      c.fillStyle = '#c66c68';
      c.fillRect(bx, by, barW * progress, barH);
    }
  }

  // Fundido de colapso: en PRESAGIO y ANTÍFONA el arte de la fila 3 no se apaga
  // por sí solo, así que la opacidad baja por frame hasta ~0.15. No se toca el
  // atlas: solo cómo se dibuja.
  const COLLAPSE_FADE_KEYS = { 'guardian-presagio': true, 'guardian-antifona': true };
  const COLLAPSE_FADE = [.72, .5, .3, .15];

  // El atlas del guardian ya trae los cuatro estados en filas y cuatro frames
  // de animacion en columnas. Devuelve true si pudo dibujarlo.
  function drawGuardianAtlas(key, c, x, y, size, row, col, alpha) {
    const atlasKey = GUARDIAN_ATLAS[key];
    if (!atlasKey) return false;
    const atlas = SPRITE_ATLASES[atlasKey];
    if (!atlas || !atlas.complete || !atlas.naturalWidth || atlas.__krakenDecoded === false) return false;
    let face = alpha === undefined || alpha === null ? 1 : alpha;
    if (row === 3 && COLLAPSE_FADE_KEYS[atlasKey]) face *= COLLAPSE_FADE[Math.max(0, Math.min(3, col | 0))];
    return drawAtlasCell(c, atlas, 4, 4, col, row, x - size / 2, y - size / 2, size, size, face);
  }

  function guardianStateRow(mini) {
    const health = mini.hp / Math.max(1, mini.maxHp);
    if (mini.flash > 0 || health <= .35) return 3; // colapso / dano
    if (mini.tellTimer > 0) return 1; // aviso
    if (mini.attackFlashTimer > 0 || mini.duetPending > 0) return 2; // descarga
    return 0; // latido
  }

  function drawMiniBoss(mini) {
    if (!mini) return;
    const c = ctx, def = mini.def, r = mini.r;
    const fury = !!mini.enraged;
    const tellDuration = Math.max(.01, mini.tellDuration || .82);
    const tellPattern = mini.tellPattern || def.pattern;
    c.save(); c.translate(Math.round(mini.x), Math.round(mini.y));
    const pulse = .65 + .28 * Math.sin(mini.t * (fury ? 7 : 4.2));
    c.globalAlpha = mini.flash > 0 ? 1 : .36 + pulse * .42;
    c.strokeStyle = fury ? '#c66c68' : def.color; c.lineWidth = fury ? 3 : 2; c.setLineDash([4, 5]);
    c.beginPath(); c.arc(0, 0, r + 7 + (mini.tellTimer > 0 ? (1 - mini.tellTimer / tellDuration) * 8 : 0) + (fury ? 3 : 0), 0, Math.PI * 2); c.stroke(); c.setLineDash([]);
    c.globalAlpha = 1;
    // Cada guardian usa su atlas 4 x 4: fila = estado, columna = frame animado.
    const stateRow = guardianStateRow(mini);
    const atlasCol = Math.floor(mini.t * 7) % 4;
    const atlasSize = r * 2.75;
    const atlasDrawn = drawGuardianAtlas(def.key, c, 0, 0, atlasSize, stateRow, atlasCol);
    if (atlasDrawn) {
      if (mini.flash > 0) {
        // Refuerzo del impacto sin perder la silueta del atlas.
        c.save();
        c.globalCompositeOperation = 'lighter';
        drawGuardianAtlas(def.key, c, 0, 0, atlasSize, stateRow, atlasCol, .5);
        c.restore();
      }
    } else {
      const fallbackPose = def.sprite === 'vestigial'
        ? (mini.tellTimer > 0 ? 1 : mini.attackFlashTimer > 0 ? 2 : 0)
        : (mini.tellTimer > 0 ? 'attack' : 'move');
      drawPixelEnemy(c, def.sprite, r, mini.flash > 0 ? '#fff' : def.color, mini.flash > 0, Math.floor(mini.t * 7), fallbackPose);
    }
    c.restore();
    if (fury) {
      // Furia (40 % de vida): dos arcos rojos en contrarrotacion, ademas del
      // cambio de cadencia. Se lee como estado, no como daño acumulado.
      c.save();
      c.strokeStyle = '#c66c68'; c.lineWidth = 2; c.globalAlpha = .60;
      const a = mini.t * 2.4;
      c.beginPath(); c.arc(mini.x, mini.y, r + 13, a, a + Math.PI * .55); c.stroke();
      c.beginPath(); c.arc(mini.x, mini.y, r + 13, a + Math.PI, a + Math.PI * 1.55); c.stroke();
      c.restore();
    }
    if (!mini.danmaku && (mini.tellTimer > 0 || mini.duetPending > 0)) {
      const progress = mini.tellTimer > 0
        ? 1 - mini.tellTimer / tellDuration
        : 1 - mini.duetPending / 0.55;
      c.save(); c.globalAlpha = .28 + .44 * Math.sin(progress * Math.PI); c.strokeStyle = fury ? '#c66c68' : def.color; c.lineWidth = fury ? 3 : 2; c.setLineDash([5, 6]);
      if (tellPattern === 'gate') { c.beginPath(); c.moveTo(mini.tellX, mini.y + mini.r); c.lineTo(mini.tellX, state.H); c.stroke(); c.setLineDash([]); c.strokeRect(mini.tellX - 26, state.H * .68, 52, 7); }
      else if (tellPattern === 'predict') { c.beginPath(); c.moveTo(mini.x, mini.y + mini.r); c.lineTo(mini.tellX, mini.tellY); c.stroke(); c.setLineDash([]); c.strokeRect(mini.tellX - 8, mini.tellY - 8, 16, 16); }
      else if (tellPattern === 'duet') {
        // Linea horizontal con el hueco marcado en menta.
        const count = mini.duetCount || 11;
        const gap = mini.duetGap === undefined ? 5 : mini.duetGap;
        const gapWidth = mini.duetGapWidth || 2;
        const step = (state.W - 40) / (count - 1);
        c.beginPath(); c.moveTo(20, mini.y); c.lineTo(20 + step * (count - 1), mini.y); c.stroke();
        c.setLineDash([]);
        c.fillStyle = '#78d8c2';
        c.globalAlpha = .55 + .35 * Math.sin(progress * Math.PI);
        c.fillRect(20 + step * gap - 2, mini.y - 7, step * gapWidth + 4, 14);
        c.globalAlpha = 1;
      }
      else if (tellPattern === 'hatch') {
        const angle = mini.hatchGapAngle || 0;
        c.setLineDash([]); c.strokeStyle = '#78d8c2'; c.lineWidth = 4;
        c.beginPath(); c.arc(mini.x, mini.y, r + 19, angle - .16, angle + .16); c.stroke();
      }
      else if (tellPattern === 'spiral') {
        const angle = mini.rotation + Math.PI;
        const gx = mini.x + Math.cos(angle) * (r + 20), gy = mini.y + Math.sin(angle) * (r + 20);
        c.setLineDash([]); c.strokeStyle = mini.activeVariant === 'clockwise' ? '#d19a62' : '#78d8c2';
        c.beginPath(); c.arc(mini.x, mini.y, r + 15, angle - .18, angle + .18); c.stroke();
        c.beginPath(); c.arc(gx, gy, 4, 0, Math.PI * 2); c.fillStyle = c.strokeStyle; c.fill();
      }
      else if (tellPattern === 'vestigial') {
        const lens = mini.activeVariant === 'lens';
        c.setLineDash([]); c.globalAlpha = .75;
        c.strokeStyle = lens ? '#d19a62' : '#78d8c2'; c.lineWidth = 3;
        c.strokeRect(mini.x - r - 25, mini.y - 8, 12, 16);
        c.strokeStyle = lens ? '#78d8c2' : '#d19a62';
        c.strokeRect(mini.x + r + 13, mini.y - 8, 12, 16);
        c.globalAlpha = 1;
      }
      else if (tellPattern === 'net') {
        // RED: dos aros en contrarrotacion; el hueco se cierra con el aviso.
        c.setLineDash([]); c.lineWidth = 3;
        c.strokeStyle = mini.activeVariant === 'close' ? '#c66c68' : '#78d8c2';
        for (let k = 0; k < 2; k++) {
          const a = mini.t * (k ? -1.8 : 1.8) + progress * Math.PI;
          c.beginPath(); c.arc(mini.x, mini.y, r + 16 + k * 6, a, a + Math.PI * 1.15); c.stroke();
        }
      }
      else if (tellPattern === 'swarm') {
        // ENJAMBRE: tres arcos rapidos que giran al reves del proyectil.
        c.setLineDash([]); c.lineWidth = 2;
        c.strokeStyle = mini.activeVariant === 'fast' ? '#c66c68' : '#78d8c2';
        for (let k = 0; k < 3; k++) {
          const a = -mini.t * 3.0 + k * Math.PI * 2 / 3;
          c.beginPath(); c.arc(mini.x, mini.y, r + 14 + k * 4, a, a + .55); c.stroke();
        }
      }
      else if (tellPattern === 'lance') {
        // LANZA: linea de intencion hasta el punto leido y mira en el destino.
        c.strokeStyle = '#d19a62'; c.lineWidth = 2; c.setLineDash([4, 5]);
        c.beginPath(); c.moveTo(mini.x, mini.y + r); c.lineTo(mini.tellX, mini.tellY); c.stroke();
        c.setLineDash([]);
        c.strokeRect(mini.tellX - 6, mini.tellY - 6, 12, 12);
      }
      else if (tellPattern === 'pulse') {
        // ONDA: frente que crece con un hueco orientado al piloto.
        const target = NK.players && NK.players.target ? NK.players.target()
          : (Array.isArray(state.player) ? state.player[0] : state.player);
        const gap = target ? Math.atan2(target.y - mini.y, target.x - mini.x) : Math.PI / 2;
        const radius = r + 14 + progress * 26;
        c.setLineDash([]); c.lineWidth = 4;
        c.strokeStyle = mini.activeVariant === 'tight' ? '#c66c68' : '#78d8c2';
        c.beginPath(); c.arc(mini.x, mini.y, radius, gap + .35, gap + Math.PI * 2 - .35); c.stroke();
      }
      else { c.setLineDash([]); c.beginPath(); c.arc(mini.x, mini.y, r + 15 + progress * 8, 0, Math.PI * 2); c.stroke(); }
      c.restore();
    }
    c.fillStyle = '#111728'; c.fillRect(mini.x - r, mini.y - r - 10, r * 2, 3);
    c.fillStyle = def.color; c.fillRect(mini.x - r, mini.y - r - 10, r * 2 * Math.max(0, mini.hp / mini.maxHp), 3);
  }

  function drawEchoProjection(actor) {
    if (!actor) return;
    const c = ctx, x = Math.round(actor.x), y = Math.round(actor.y);
    c.save(); c.globalAlpha = actor.alpha || .65; c.fillStyle = actor.key === 'last-signal' ? '#d19a62' : '#78d8c2';
    // La reimpresion conserva una ruta y el pulso de fuego, no la silueta de la nave.
    c.fillRect(x - 2, y - 12, 4, 4); c.fillRect(x - 6, y - 7, 12, 4);
    c.fillRect(x - 10, y - 2, 5, 4); c.fillRect(x + 5, y - 2, 5, 4);
    c.fillRect(x - 4, y + 2, 8, 4); c.fillRect(x - 2, y + 7, 4, 3);
    c.globalAlpha *= .56; c.strokeStyle = c.fillStyle; c.lineWidth = 1; c.setLineDash([3, 5]);
    c.beginPath(); c.arc(x, y, 19 + Math.sin(state.time * 7) * 2, 0, Math.PI * 2); c.stroke(); c.setLineDash([]);
    if (actor.firing) { c.fillRect(x - 1, y - 21, 2, 5); c.fillRect(x - 4, y - 27, 2, 4); c.fillRect(x + 3, y - 25, 2, 4); }
    c.restore();
  }

  // Cada fila expresa un estado, no una tira que deba reproducirse completa:
  // reposo, aviso, descarga y dano progresivo. Plantilla para futuros atlas.
  // Filas reales de la hoja de VIGIA, verificadas contra el PNG 640x640:
  // 0 latido, 1 aviso/descarga (columnas 0-1 y 2-3), 2 dano y 3 colapso.
  const BOSS_ATLAS_LAYOUTS = {
    vigia: { columns: 4, rows: { idle: 0, warning: 1, attack: 1, damaged: 2, collapse: 3 }, idleFps: 2.1 },
  };
  const BOSS_ATLAS_KEYS = { 0: 'boss-semilla', 2: 'boss-colmena', 3: 'boss-taladro', 4: 'boss-espiral', 5: 'boss-carronero', 6: 'boss-geminis', 7: 'boss-forja', 8: 'boss-cancerbero', 9: 'boss-oraculo', 10: 'boss-leviatan' };
  const MAX_BOSS_ATLAS_KEYS = { 0: 'boss-semilla-max', 1: 'boss-vigia-max', 2: 'boss-colmena-max', 3: 'boss-taladro-max', 4: 'boss-espiral-max', 5: 'boss-carronero-max', 6: 'boss-geminis-max', 7: 'boss-forja-max', 8: 'boss-cancerbero-max', 9: 'boss-oraculo-max', 10: 'boss-leviatan-max' };
  const SHIP_ATLAS_INDEX = { vega: 0, titan: 1, specter: 2, aurora: 3, quasar: 4, nova: 5 };
  // Pixel art 1:1: celda de 72 px, 3 columnas x 2 filas (ships.png 216x144).
  const SHIP_CELL = 72;
  // Las libreas de hito ya existen a 72 px (5 celdas de 72 = 360x72) junto con
  // los cascos MK-II y las pinturas completas.
  const SHIP_SKINS_ENABLED = true;
  // Pinturas de casco completas: clave de NK.SCRAP_PAINTS -> nombre de archivo.
  const SHIP_PAINT_FILES = {
    copper: 'cobre_salvamento',
    spore: 'espora_eco',
    bone: 'marfil_ooteca',
    echoTrace: 'traza_eco',
    leviathan: 'manto_terminal',
  };
  // Tamano visible del arte dentro de la celda (para que los anillos no queden
  // dentro de la silueta). El radio es la mitad del lado mayor.
  const SHIP_VISUAL_SIZES = {
    vega: [46, 50], titan: [58, 68], specter: [36, 66],
    aurora: [52, 46], quasar: [30, 65], nova: [44, 37],
  };
  function shipVisualRadius(model) {
    const size = SHIP_VISUAL_SIZES[model];
    return size ? Math.max(size[0], size[1]) / 2 : 0;
  }
  function shipPaintKey() {
    return (NK.save && NK.save.data && NK.save.data.settings && NK.save.data.settings.paint) || 'standard';
  }
  // ¿La nave viste casco MK-II? Las 5 libreas de hito cubren 5 naves; NOVA no
  // tiene celda en la tira, asi que usa la rejilla MK-II cuando hay una librea
  // equipada en cualquier nave.
  function shipIsMk2(model) {
    if (!SHIP_SKINS_ENABLED) return false;
    if (!NK.save || !NK.save.data) return false;
    if (NK.save.equippedShipSkin && NK.save.equippedShipSkin(model)) return true;
    if (model !== 'nova') return false;
    const skins = NK.save.data.settings && NK.save.data.settings.shipSkins;
    return !!(skins && Object.keys(skins).some((key) => skins[key]));
  }
  // Fuente del cuadro: atlas elegido por (MK-II, pintura) y coordenadas de celda.
  function shipFrameSource(model, paintKey, mk2) {
    const frame = SHIP_ATLAS_INDEX[model];
    const paintFile = SHIP_PAINT_FILES[paintKey] || null;
    const grid = (key) => ({ key, sx: (frame % 3) * SHIP_CELL, sy: Math.floor(frame / 3) * SHIP_CELL });
    // Las claves de atlas usan la clave de NK.SCRAP_PAINTS (spore, bone...);
    // el nombre de archivo (espora_eco, marfil_ooteca...) solo vive en la ruta.
    if (!mk2) return paintFile ? grid('ships-paint-' + paintKey) : grid('ships');
    if (paintFile) return grid('ships-mk2-paint-' + paintKey);
    // Casco MK-II con la pintura de servicio: la tira de hito si la nave tiene
    // celda; si no (NOVA), la rejilla 3x2.
    const skin = NK.save && NK.save.equippedShipSkin ? NK.save.equippedShipSkin(model) : null;
    // El trofeo maestro no tiene celda en la tira de 5 libreas: usa la rejilla.
    if (skin && !skin.master) return { key: 'ship-skins', sx: skin.frame * SHIP_CELL, sy: 0 };
    return grid('ships-mk2-6');
  }
  const ECHO_ATLAS_ROWS = { drift: 0, volley: 1, 'last-signal': 2 };

  // En PROTOCOLO ABISMO los diez Nodos usan siempre su variante terminal
  // (-max). Decision del 2026-10-27: el logro maximo_anatomia queda como
  // registro de la anatomia completa, no como puerta del arte.
  function maxBossVariantActive() {
    return !!(state.diff && state.diff.key === 'maximo');
  }

  function drawBossAtlasFrame(boss, c, radius) {
    const useMaxVariant = !!boss.forceMaxAtlas || maxBossVariantActive();
    const key = useMaxVariant ? MAX_BOSS_ATLAS_KEYS[boss.def.id] : BOSS_ATLAS_KEYS[boss.def.id];
    if (!key) return false;
    let atlas = ensureSpriteAtlas(key);
    if ((!atlas || !atlas.complete || !atlas.naturalWidth || atlas.__krakenDecoded === false) && useMaxVariant) {
      atlas = ensureSpriteAtlas(BOSS_ATLAS_KEYS[boss.def.id]);
    }
    if (!atlas || !atlas.complete || !atlas.naturalWidth || atlas.__krakenDecoded === false) return false;
    const health = boss.hp / Math.max(1, boss.maxHp);
    let row = 0, col = Math.floor(boss.t * 2.2) % 4;
    if (boss.dying > 0 || boss.spritePose === 'collapse') {
      row = 3;
      const progress = NK.utils.clamp(1 - boss.dying / NK.BOSS_DEFEAT_DELAY, 0, .999);
      col = Math.floor(progress * 4);
      if (useMaxVariant && !boss.forceMaxAtlas && boss.def.id === 10 && !NK.save.hasAchievement('leviatan_sin_margen')) col = Math.min(2, col);
    } else if (boss.tellTimer > 0 && boss.tellSpec) {
      row = 1;
      const duration = Math.max(.01, boss.tellDuration || boss.tellTimer);
      col = Math.floor(NK.utils.clamp(1 - boss.tellTimer / duration, 0, .999) * 2);
    } else if (boss.spriteAttackTimer > 0 || boss.spritePose === 'attack') {
      // Fila 2 = ataque / sobrecarga abisal (las 4 columnas son frames).
      row = 2;
      const duration = Math.max(.01, boss.spriteAttackDuration || .48);
      col = Math.floor(NK.utils.clamp(1 - boss.spriteAttackTimer / duration, 0, .999) * 4);
    } else if (health <= .5 || boss.partBroken || boss.spritePose === 'damaged') {
      row = 2;
      col = NK.utils.clamp(Math.floor((.5 - Math.min(.5, health)) * 8), 0, 3);
    }
    const width = radius * (boss.def.id === 10 ? 3.4 : boss.def.id === 4 ? 2.85 : 2.65);
    const height = radius * (boss.def.id === 10 ? 3.0 : 2.55);
    return drawAtlasCell(c, atlas, 4, 4, col, row, -width / 2, -height / 2, width, height);
  }

  function drawVigiaAtlasFrame(boss, c, radius) {
    const useMaxVariant = !!boss.forceMaxAtlas || maxBossVariantActive();
    let atlas = useMaxVariant ? ensureSpriteAtlas('boss-vigia-max') : ensureSpriteAtlas('boss-vigia');
    if ((!atlas || !atlas.complete || !atlas.naturalWidth || atlas.__krakenDecoded === false) && useMaxVariant) atlas = ensureSpriteAtlas('boss-vigia');
    if (!atlas || !atlas.complete || !atlas.naturalWidth || atlas.__krakenDecoded === false) return null;
    const layout = BOSS_ATLAS_LAYOUTS.vigia;
    const pose = boss.spritePose;
    const health = boss.hp / Math.max(1, boss.maxHp);
    const hurt = health <= .5 || boss.partBroken;
    let stateName = 'idle', frame = Math.floor(boss.t * layout.idleFps) % layout.columns;

    // Las filas del atlas siguen el mismo contrato que los demas jefes:
    // latido, aviso/descarga, dano y colapso.
    if (pose === 'collapse' || boss.dying > 0) {
      stateName = 'collapse';
      const progress = NK.utils.clamp(1 - Math.max(0, boss.dying || 0) / NK.BOSS_DEFEAT_DELAY, 0, .999);
      frame = Math.floor(progress * layout.columns);
    } else if (pose === 'warning' || (boss.tellTimer > 0 && boss.tellSpec)) {
      stateName = 'warning';
      const duration = Math.max(.01, boss.tellDuration || boss.tellTimer || .95);
      frame = Math.floor(NK.utils.clamp(1 - boss.tellTimer / duration, 0, .999) * 2);
    } else if (pose === 'attack' || boss.spriteAttackTimer > 0) {
      stateName = 'attack';
      const duration = Math.max(.01, boss.spriteAttackDuration || .48);
      frame = 2 + Math.floor(NK.utils.clamp(1 - boss.spriteAttackTimer / duration, 0, .999) * 2);
    } else if (pose === 'damaged' || hurt) {
      // Las heridas quedan estables y cambian solo al cruzar otro tramo de vida.
      stateName = 'damaged';
      frame = health <= .125 ? 3 : health <= .25 ? 2 : health <= .375 ? 1 : 0;
    }
    const row = layout.rows[stateName];
    const frameWidth = atlas.naturalWidth / layout.columns;
    const frameHeight = atlas.naturalHeight / 4;
    const frameIndex = U.clamp(Math.floor(Number.isFinite(frame) ? frame : 0), 0, layout.columns - 1);
    // VIGIA es un organo ocular casi circular. Mantener una caja de dibujo
    // rectangular dejaba asomar los bordes oscuros de la celda y lo hacia
    // parecer un bloque; la mascara conserva el contorno redondo del sprite.
    const width = Math.round(radius * 2.66);
    const height = width;
    c.save();
    c.imageSmoothingEnabled = false;
    c.shadowBlur = 0;
    if (boss.flash > 0) c.filter = 'brightness(1.35)';
    c.beginPath(); c.ellipse(0, 0, width * .48, height * .48, 0, 0, Math.PI * 2); c.clip();
    c.drawImage(atlas, frameIndex * frameWidth, row * frameHeight, frameWidth, frameHeight,
      Math.round(-width / 2), Math.round(-height / 2), width, height);
    c.restore();
    return { damagedFrame: stateName === 'damaged', hurt, stateName, frame };
  }

  // Puntos de desprendimiento exclusivos para la animacion de derrota.
  const BOSS_SPRITE_DAMAGE = {
    1: { chips: [[-.48,-.28],[.42,.24],[-.12,.48]] },
    2: { chips: [[-.44,.38],[.18,-.48],[.56,-.1]] },
    3: { chips: [[-.28,.52],[.42,-.32],[-.52,.02]] },
    4: { chips: [[-.62,-.34],[.52,.42],[.1,-.56]] },
    5: { chips: [[-.52,.48],[.62,-.38],[-.08,-.58]] },
    6: { chips: [[-.66,.35],[.58,-.34],[.02,.52]] },
    7: { chips: [[-.5,.52],[.46,.5],[.1,-.62]] },
    8: { chips: [[-.58,-.42],[.62,.42],[-.02,.54]] },
    9: { chips: [[-.58,.42],[.52,-.48],[.2,.55]] },
    10: { chips: [[-.42,.48],[.48,-.4],[.02,-.6]] },
  };

  function ecosystemAnatomyShape(vector) {
    if (!Array.isArray(vector) || vector.length !== 12
      || !vector.every((value) => Number.isFinite(value) && value >= 0 && value <= 255)) return null;
    const seed = (vector[6] * 13 + vector[7] * 7 + vector[8] * 3 + vector[9] * 11) % 255;
    return {
      lobes: 3 + (vector[1] % 5),
      fractures: 1 + (vector[8] % 3),
      glands: Math.min(5, vector[5]),
      scale: 0.66 + vector[2] / 255 * 0.2,
      angle: seed / 255 * Math.PI * 2,
      ink: vector[4] >= 180 ? '#d19a62' : '#78d8c2',
    };
  }

  function drawEcosystemState(boss, palette, radius, targetContext) {
    if (!boss || !boss.genomeVector) return false;
    const shape = ecosystemAnatomyShape(boss.genomeVector);
    if (!shape) return false;
    const c = targetContext || ctx;
    const v = boss.genomeVector;
    const pulse = 0.5 + 0.5 * Math.sin((boss.t || 0) * 1.7 + shape.angle);
    c.save();
    c.globalAlpha = 0.34 + pulse * 0.12;
    c.lineWidth = Math.max(1.5, radius * 0.025);
    c.strokeStyle = shape.ink;
    c.fillStyle = palette.core2 || shape.ink;
    c.beginPath();
    for (let i = 0; i < shape.lobes * 2; i++) {
      const angle = shape.angle + i * Math.PI / shape.lobes;
      const byte = v[(i + 2) % v.length];
      const reach = radius * shape.scale * (i % 2 ? 0.72 : 0.9 + byte / 255 * 0.12);
      const x = Math.cos(angle) * reach;
      const y = Math.sin(angle) * reach * 0.76;
      if (!i) c.moveTo(x, y); else c.lineTo(x, y);
    }
    c.closePath();
    c.stroke();
    c.globalAlpha = 0.14 + pulse * 0.05;
    c.fill();

    c.globalAlpha = 0.5;
    c.lineWidth = Math.max(2, radius * 0.035);
    for (let i = 0; i < shape.fractures; i++) {
      const angle = shape.angle + (i + 0.5) * Math.PI * 2 / shape.fractures;
      const inner = radius * (0.2 + (v[(i + 8) % v.length] % 30) / 100);
      const outer = radius * 0.66;
      c.beginPath();
      c.moveTo(Math.cos(angle) * inner, Math.sin(angle) * inner * 0.76);
      c.lineTo(Math.cos(angle + 0.11) * outer * 0.72, Math.sin(angle + 0.11) * outer * 0.62);
      c.lineTo(Math.cos(angle - 0.04) * outer, Math.sin(angle - 0.04) * outer * 0.76);
      c.stroke();
    }

    c.fillStyle = shape.ink;
    c.globalAlpha = 0.78;
    for (let i = 0; i < shape.glands; i++) {
      const angle = shape.angle + i * Math.PI * 2 / Math.max(1, shape.glands);
      c.beginPath();
      c.arc(Math.cos(angle) * radius * 0.47, Math.sin(angle) * radius * 0.36,
        Math.max(2, radius * 0.035), 0, Math.PI * 2);
      c.fill();
    }
    const savedMemories = NK.save && NK.save.data && NK.save.data.leviathanMemories;
    if (boss.def && boss.def.id === 10 && (state.leviathanMemory || (Array.isArray(savedMemories) && savedMemories.length))) {
      c.globalAlpha = 0.22 + pulse * 0.14;
      c.strokeStyle = '#78d8c2';
      c.lineWidth = Math.max(3, radius * 0.045);
      c.beginPath(); c.ellipse(0, -radius * 0.05, radius * 1.28, radius * 0.94, 0, 0, Math.PI * 2); c.stroke();
    }
    c.restore();
    return true;
  }

  function paintGenomeCover(targetContext, width, height, vector) {
    // La huella se conserva para exportar, pero no se pinta encima del pozo.
    return false;
    const scars = Math.min(10, Math.max(0, Number(save.stats && save.stats.bossesKilled) || 0));
    targetContext.globalAlpha = 0.55;
    targetContext.strokeStyle = '#c66c68';
    targetContext.lineWidth = Math.max(2, radius * 0.035);
    for (let i = 0; i < scars; i++) {
      const angle = (vector[8] / 255) * Math.PI * 2 + i * Math.PI * 2 / Math.max(1, scars);
      const inner = radius * (0.74 + (i % 3) * 0.035);
      const outer = radius * (0.94 + (i % 2) * 0.035);
      targetContext.beginPath();
      targetContext.moveTo(Math.cos(angle) * inner, Math.sin(angle) * inner * 0.74);
      targetContext.lineTo(Math.cos(angle + 0.045) * (inner + outer) * 0.5, Math.sin(angle + 0.045) * (inner + outer) * 0.37);
      targetContext.lineTo(Math.cos(angle - 0.02) * outer, Math.sin(angle - 0.02) * outer * 0.74);
      targetContext.stroke();
    }
    targetContext.restore();
    return true;
  }

  let ecosystemCoverCanvas = null;
  let ecosystemCoverSourceReady = false;
  let ecosystemCoverLoadPending = false;
  let ecosystemCoverLastKey = '';
  const coverSpriteWaiting = new Set();
  let achievementCoverSignature = '';

  function refreshAchievementCover() {
    const grid = byId('achievement-grid');
    const count = byId('achievement-count');
    if (!grid || !count) return false;
    const ids = Array.isArray(NK.ACHIEVEMENT_IDS) ? NK.ACHIEVEMENT_IDS : [];
    const saved = NK.save && NK.save.data && Array.isArray(NK.save.data.achievements) ? NK.save.data.achievements : [];
    const unlocked = new Set(saved.filter((key) => ids.includes(key)));
    const signature = ids.join('|') + ':' + Array.from(unlocked).sort().join('|');
    if (signature === achievementCoverSignature) return false;
    achievementCoverSignature = signature;
    const unlockedList = ids.map((id, index) => ({ id, index })).filter((item) => unlocked.has(item.id));
    if (unlockedList.length) {
      grid.innerHTML = unlockedList.map(({ index }) => {
        const column = index % 4;
        const row = Math.floor(index / 4);
        const x = (column / 3) * 100;
        const y = (row / 3) * 100;
        return '<span class="achievement-cover-slot unlocked" role="listitem" aria-label="LOGRO ' + pad2(index + 1) + ' DESBLOQUEADO" style="--badge-x:' + x + '%;--badge-y:' + y + '%"></span>';
      }).join('');
    } else {
      grid.innerHTML = '<span class="achievement-cover-empty">Sin insignias archivadas · Ver 16 retos en Archivo</span>';
    }
    count.textContent = pad2(unlocked.size) + '/' + pad2(ids.length);
    grid.setAttribute('aria-label', 'Insignias: ' + unlocked.size + ' de ' + ids.length + ' desbloqueadas');
    return true;
  }

  function ecosystemCoverData() {
    const save = NK.save && NK.save.data ? NK.save.data : {};
    const bosses = Array.isArray(save.bosses) ? save.bosses.filter((id) => Number.isInteger(Number(id)) && Number(id) >= 1 && Number(id) <= 10).map(Number) : [];
    const memories = Array.isArray(save.leviathanMemories) ? save.leviathanMemories : [];
    const endings = Array.isArray(save.endings) ? save.endings : [];
    const history = Array.isArray(state.routeHistory) ? state.routeHistory : [];
    const savedRoutes = Array.isArray(save.coverRoutes) ? save.coverRoutes : [];
    const routeIds = ['incubator', 'magnetic-field', 'optic-tunnel'];
    const pressureRoutes = Array.from(new Set(savedRoutes.concat(history.map((entry) => entry && entry.route)).filter((key) => routeIds.includes(key))));
    const zeroComplete = endings.includes('cero');
    return {
      bosses: Array.from(new Set(bosses)).sort((a, b) => a - b),
      pressureRoutes,
      hasLeviathanMemory: memories.length > 0,
      zeroComplete,
      key: JSON.stringify([bosses, pressureRoutes, memories, zeroComplete]),
    };
  }

  function coverSpriteReady(key) {
    const image = SPRITE_ATLASES[key];
    if (!image || image.__krakenDecoded === true) return !!(image && image.naturalWidth);
    if (!coverSpriteWaiting.has(key)) {
      coverSpriteWaiting.add(key);
      whenSpriteDecoded(image, () => {
        coverSpriteWaiting.delete(key);
        ecosystemCoverLastKey = '';
        applyEcosystemCover();
      });
    }
    return false;
  }

  function drawCoverCell(target, key, index, columns, rows, x, y, width, height) {
    const image = SPRITE_ATLASES[key];
    if (!image || !image.naturalWidth) return false;
    const cellWidth = image.naturalWidth / columns;
    const cellHeight = image.naturalHeight / rows;
    const column = index % columns;
    const row = Math.floor(index / columns);
    target.drawImage(image, column * cellWidth, row * cellHeight, cellWidth, cellHeight, x, y, width, height);
    return true;
  }

  const COVER_NODE_SPOTS = {
    1: { x: 202, y: 66, w: 22, h: 22, shadow: 'bottom' },
    2: { x: 184, y: 112, w: 22, h: 22, shadow: 'left' },
    3: { x: 248, y: 42, w: 22, h: 22, shadow: 'top' },
    4: { x: 326, y: 56, w: 22, h: 22, shadow: 'bottom' },
    5: { x: 362, y: 92, w: 24, h: 24, shadow: 'right' },
    6: { x: 342, y: 124, w: 24, h: 24, shadow: 'right' },
    7: { x: 314, y: 164, w: 24, h: 24, shadow: 'bottom' },
    8: { x: 200, y: 156, w: 24, h: 24, shadow: 'bottom' },
    9: { x: 214, y: 124, w: 22, h: 22, shadow: 'left' },
    10: { x: 248, y: 178, w: 44, h: 32, shadow: 'bottom' },
  };
  const COVER_ROUTE_SPOTS = {
    incubator: { row: 0, x: 192, y: 86, w: 20, h: 20 },
    'magnetic-field': { row: 1, x: 302, y: 38, w: 20, h: 20 },
    'optic-tunnel': { row: 2, x: 344, y: 154, w: 20, h: 20 },
  };
  let coverAnimFrame = 0;
  let coverAnimLastStep = -1;

  function isAbismoCoverActive() {
    return !!(NK.save && NK.save.data && NK.save.data.maxProtocolUnlocked && NK.save.data.settings && NK.save.data.settings.difficulty === 'maximo');
  }

  function drawCoverOcclusion(target, x, y, w, h, anchor) {
    target.save();
    target.fillStyle = 'rgba(8, 13, 26, 0.56)';
    const cx = Math.round(x + w / 2);
    const cy = Math.round(y + h / 2);
    target.beginPath();
    if (anchor === 'top') target.ellipse(cx, y + 3, Math.max(4, w * 0.42), 4, 0, 0, Math.PI * 2);
    else if (anchor === 'left') target.ellipse(x + 3, cy, 4, Math.max(4, h * 0.42), 0, 0, Math.PI * 2);
    else if (anchor === 'right') target.ellipse(x + w - 3, cy, 4, Math.max(4, h * 0.42), 0, 0, Math.PI * 2);
    else target.ellipse(cx, y + h - 3, Math.max(4, w * 0.44), 4, 0, 0, Math.PI * 2);
    target.fill();
    target.restore();
  }

  function renderPixelEcosystemCover(data, isAbismo, animFrame) {
    const canvas = byId('cover-ecosystem');
    if (!canvas || typeof canvas.getContext !== 'function') return false;
    const W = 418, H = 235;
    if (canvas.width !== W) canvas.width = W;
    if (canvas.height !== H) canvas.height = H;
    const c = canvas.getContext('2d');
    if (!c) return false;
    c.imageSmoothingEnabled = false;
    c.clearRect(0, 0, W, H);

    const hasState = data.bosses.length || data.pressureRoutes.length || data.hasLeviathanMemory || data.zeroComplete || isAbismo;
    if (!hasState) return false;

    const frameIdx = ((animFrame || 0) % 4 + 4) % 4;
    const nodesReady = coverSpriteReady('cover-nodes');
    const leviReady = coverSpriteReady('cover-leviathan');
    const routesReady = coverSpriteReady('cover-routes-anim');
    const stampReady = coverSpriteReady('ui-contract-stamp');

    // 1) 10 Nodos derrotados: sprites pixel art animados (4 frames) incrustados en las cavidades del pozo.
    data.bosses.forEach((id) => {
      const spot = COVER_NODE_SPOTS[id];
      if (!spot) return;
      drawCoverOcclusion(c, spot.x, spot.y, spot.w, spot.h, spot.shadow);
      const stagger = (frameIdx + (id % 4)) % 4;
      if (id === 10) {
        if (leviReady) drawCoverCell(c, 'cover-leviathan', stagger, 4, 1, spot.x, spot.y, spot.w, spot.h);
      } else if (nodesReady) {
        const cellIndex = (id - 1) * 4 + stagger;
        drawCoverCell(c, 'cover-nodes', cellIndex, 4, 9, spot.x, spot.y, spot.w, spot.h);
      }
    });

    // 2) Rutas de presion: grietas y conductos animados integrados en los muros del pozo.
    if (routesReady) {
      data.pressureRoutes.forEach((routeId, idx) => {
        const spot = COVER_ROUTE_SPOTS[routeId];
        if (!spot) return;
        drawCoverOcclusion(c, spot.x, spot.y, spot.w, spot.h, 'bottom');
        const stagger = (frameIdx + idx) % 4;
        drawCoverCell(c, 'cover-routes-anim', spot.row * 4 + stagger, 4, 3, spot.x, spot.y, spot.w, spot.h);
      });
    }

    // 3) Memoria del Leviatan: pulso tenue en el fondo si aun no aparece Nodo 10 completo.
    if (data.hasLeviathanMemory && !data.bosses.includes(10) && leviReady) {
      c.save();
      c.globalAlpha = 0.42;
      drawCoverCell(c, 'cover-leviathan', frameIdx, 4, 1, 248, 178, 44, 32);
      c.restore();
    }

    // 4) Final CERO / ABISMO: sello real de contrato en esquina superior derecha sin tapar la nave.
    if (data.zeroComplete || isAbismo) {
      if (stampReady) {
        const sx = 378, sy = 14, sw = 28, sh = 28;
        drawCoverOcclusion(c, sx, sy, sw, sh, 'bottom');
        const stampCell = data.zeroComplete ? 0 : 1;
        drawCoverCell(c, 'ui-contract-stamp', stampCell, 2, 1, sx, sy, sw, sh);
      }
    }
    return true;
  }

  function updateCoverEcosystemAnimation(now) {
    if (!landing || landing.hidden) return;
    const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const step = reduced ? 0 : Math.floor((now || 0) / 200) % 4;
    if (step === coverAnimLastStep) return;
    coverAnimLastStep = step;
    coverAnimFrame = step;
    renderPixelEcosystemCover(ecosystemCoverData(), isAbismoCoverActive(), coverAnimFrame);
  }

  function applyEcosystemCover() {
    const data = ecosystemCoverData();
    const abismoCover = isAbismoCoverActive();
    const sourceUrl = abismoCover ? 'assets/portada-fondo-abismo.webp' : 'assets/portada-fondo.webp';
    const coverBgLayer = byId('layer-bg');
    if (coverBgLayer) coverBgLayer.style.backgroundImage = 'url("' + sourceUrl + '")';
    if (landingArt && landingArt._ecosystemBaseSource !== sourceUrl) {
      landingArt.src = sourceUrl;
      landingArt._ecosystemBaseSource = sourceUrl;
    }
    const cacheKey = sourceUrl + ':' + data.key;
    if (cacheKey === ecosystemCoverLastKey) return false;
    ecosystemCoverLastKey = cacheKey;
    return renderPixelEcosystemCover(data, abismoCover, coverAnimFrame);
  }

  function drawGenomeCover() {
    applyEcosystemCover();
    refreshAchievementCover();
    if (!genomeCover) return false;
    const rect = genomeCover.getBoundingClientRect();
    const width = Math.max(1, rect.width || window.innerWidth);
    const height = Math.max(1, rect.height || window.innerHeight);
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    genomeCover.width = Math.round(width * ratio);
    genomeCover.height = Math.round(height * ratio);
    const c = genomeCover.getContext('2d');
    c.setTransform(ratio, 0, 0, ratio, 0, 0);
    c.clearRect(0, 0, width, height);
    return paintGenomeCover(c, width, height, NK.genome && NK.genome.current ? NK.genome.current() : null);
  }

  function downloadGenomeCover() {
    if (!landingArt || !landingArt.complete || !landingArt.naturalWidth) {
      ui.showToast('PORTADA TODAVIA NO ESTA LISTA', 'memory');
      return;
    }
    const vector = NK.genome && NK.genome.current ? NK.genome.current() : null;
    if (!vector) { ui.showToast('AUN NO HAY HUELLA PARA EXPORTAR', 'memory'); return; }
    const width = landingArt.naturalWidth, height = landingArt.naturalHeight;
    const output = document.createElement('canvas');
    output.width = width; output.height = height;
    const c = output.getContext('2d');
    c.drawImage(landingArt, 0, 0, width, height);
    paintGenomeCover(c, width, height, vector);
    const link = document.createElement('a');
    link.download = 'eco-protocolo-kraken-portada.png';
    link.href = output.toDataURL('image/png');
    link.click();
    ui.showToast('PORTADA DE ECO EXPORTADA', 'memory');
  }

  function genomeTransferMarkup() {
    const archive = NK.save.data.genomeArchive || {};
    const vector = NK.genome && NK.genome.current ? NK.genome.current() : null;
    const text = NK.genome && NK.genome.exportText ? NK.genome.exportText() : '';
    const runs = Array.isArray(archive.runs) ? archive.runs.length : 0;
    const activeLabel = archive.active && archive.active.imported ? 'HUELLA EXTERNA ACTIVA' : 'MEMORIA LOCAL';
    const zoneLabels = ['ARRIBA IZQUIERDA', 'ARRIBA CENTRO', 'ARRIBA DERECHA', 'CENTRO IZQUIERDA', 'CENTRO', 'CENTRO DERECHA', 'ABAJO IZQUIERDA', 'ABAJO CENTRO', 'ABAJO DERECHA'];
    const profile = vector ? zoneLabels[vector[1]] : 'SIN REGISTRO';
    return '<section class="genome-transfer"><div class="section-head"><div><h2>Genoma de invasor</h2><p>Tu huella de juego: cópiala o importa otra.</p></div><span class="tag">' + activeLabel + '</span></div>' +
      '<div class="genome-summary"><span>INCURSIONES ARCHIVADAS</span><strong>' + format(archive.summary && archive.summary.total || 0) + '</strong><span>ZONA DOMINANTE - ' + profile + '</span></div>' +
      '<label class="genome-label" for="genome-export-code">HUELLA PARA COPIAR Y PEGAR</label><div class="genome-code-row"><input id="genome-export-code" class="genome-code" type="text" readonly value="' + escapeHtml(text) + '" placeholder="Completa una incursión para crear tu huella"><button class="secondary-button" data-action="copy-genome" ' + (text ? '' : 'disabled') + '>Copiar</button></div>' +
      '<label class="genome-label" for="genome-import-code">IMPORTAR HUELLA</label><textarea id="genome-import-code" class="genome-code genome-import" rows="2" maxlength="40" spellcheck="false" placeholder="Pega aqui un codigo ECO1 valido"></textarea><div class="genome-actions"><button class="primary-button" data-action="import-genome">Importar al Archivo</button><button class="secondary-button" data-action="download-genome-cover" ' + (text ? '' : 'disabled') + '>Exportar portada PNG</button><span class="genome-count">ULTIMAS ' + runs + ' / 12 MUESTRAS</span></div></section>';
  }

  function drawBossHalfState(boss, p, r, c) {
    // Cada umbral muestra una lesion propia del organo, legible tambien en el Codice.
    c.save(); c.shadowBlur = 0; c.lineCap = 'square'; c.lineJoin = 'miter';
    const flicker = .72 + .28 * Math.sin(boss.t * 12);
    if (boss.def.shape === 'eye') {
      c.strokeStyle = '#a84e58'; c.lineWidth = Math.max(2, r * .035);
      for (const side of [-1, 1]) {
        c.beginPath(); c.moveTo(side * r * .95, -r * .25); c.lineTo(side * r * .72, -r * .16); c.lineTo(side * r * .55, -r * .3); c.stroke();
        c.beginPath(); c.moveTo(side * r * .8, r * .2); c.lineTo(side * r * .62, r * .1); c.lineTo(side * r * .48, r * .29); c.stroke();
      }
      c.fillStyle = '#a84e58'; c.fillRect(-r * .035, -r * .48, r * .07, r * .18);
    } else if (boss.def.shape === 'hive') {
      c.globalAlpha = .42; c.fillStyle = '#e8e2d2'; c.beginPath(); c.ellipse(0, 0, r * .82, r * .92, 0, 0, Math.PI * 2); c.fill(); c.globalAlpha = 1;
      c.strokeStyle = '#e8e2d2'; c.lineWidth = Math.max(2, r * .045);
      for (let i = 0; i < 7; i++) { const a = i * Math.PI * 2 / 7 - Math.PI / 2; c.beginPath(); c.arc(Math.cos(a) * r * .53, Math.sin(a) * r * .56, r * .17, 0, Math.PI * 2); c.stroke(); }
      c.fillStyle = p.core2; c.beginPath(); c.arc(0, 0, r * .24, 0, Math.PI * 2); c.fill();
    } else if (boss.def.shape === 'drill') {
      c.fillStyle = p.dark; c.fillRect(-r * .2, r * .58, r * .4, r * .24);
      c.fillStyle = p.hull2; c.beginPath(); c.moveTo(-r * .64, r * .18); c.lineTo(-r * .06, r * .86); c.lineTo(-r * .46, r * .96); c.closePath(); c.fill();
      c.beginPath(); c.moveTo(r * .64, r * .18); c.lineTo(r * .08, r * .84); c.lineTo(r * .5, r * .91); c.closePath(); c.fill();
      c.fillStyle = '#fff2c4'; c.shadowColor = '#fff2c4'; c.shadowBlur = 10; c.fillRect(-r * .12, r * .59, r * .24, r * .17);
    } else if (boss.def.shape === 'spiral') {
      c.strokeStyle = p.dark; c.lineWidth = r * .2; c.beginPath(); c.moveTo(-r * .12, -r * .12); c.lineTo(-r * .68, -r * .46); c.stroke();
      c.strokeStyle = p.hull2; c.lineWidth = r * .15; c.beginPath(); c.moveTo(r * .14, r * .05); c.bezierCurveTo(r * .52, r * .24, r * .68, r * .72, r * 1.02, r * .68); c.stroke();
      c.fillStyle = p.hull; c.fillRect(-r * .84, -r * .62, r * .19, r * .19); c.fillRect(-r * .67, -r * .74, r * .16, r * .16);
      c.fillStyle = p.core; c.beginPath(); c.arc(0, 0, r * .24, 0, Math.PI * 2); c.fill();
    } else if (boss.def.shape === 'scavenger') {
      c.strokeStyle = p.dark; c.lineWidth = r * .17; c.beginPath(); c.ellipse(0, 0, r * 1.38, r * 1.08, boss.t * .2, .16, 2.35); c.stroke();
      c.beginPath(); c.ellipse(0, 0, r * 1.38, r * 1.08, boss.t * .2, 3.15, 5.1); c.stroke();
      c.fillStyle = p.hull2; c.fillRect(r * .92, -r * .64, r * .26, r * .2); c.fillRect(r * 1.2, r * .34, r * .22, r * .18); c.fillRect(-r * 1.28, -r * .04, r * .2, r * .22);
      c.fillStyle = p.core; c.fillRect(r * .98, -r * .59, r * .1, r * .1);
    } else if (boss.def.shape === 'twin') {
      c.fillStyle = '#171722'; c.beginPath(); c.arc(-r * .62, 0, r * .38, 0, Math.PI * 2); c.fill();
      c.fillStyle = p.dark; c.beginPath(); c.arc(-r * .62, 0, r * .13, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#fff2c4'; c.shadowColor = '#fff2c4'; c.shadowBlur = 12; c.beginPath(); c.arc(r * .62, 0, r * .28 * flicker, 0, Math.PI * 2); c.fill();
      c.fillStyle = p.core2; c.beginPath(); c.arc(r * .62, 0, r * .12, 0, Math.PI * 2); c.fill();
    } else if (boss.def.shape === 'forge') {
      c.fillStyle = p.dark; c.fillRect(-r * .22, -r * .2, r * .44, r * .4);
      c.fillStyle = '#fff2c4'; c.shadowColor = '#fff2c4'; c.shadowBlur = 14; c.beginPath(); c.arc(0, 0, r * .27 * flicker, 0, Math.PI * 2); c.fill();
      c.strokeStyle = p.hull2; c.lineWidth = r * .11; c.beginPath(); c.moveTo(-r * .52, -r * .64); c.lineTo(-r * .26, -r * .26); c.moveTo(r * .46, -r * .65); c.lineTo(r * .27, -r * .24); c.moveTo(-r * .62, r * .46); c.lineTo(-r * .28, r * .22); c.stroke();
    } else if (boss.def.shape === 'hound') {
      c.fillStyle = p.dark; c.fillRect(-r * .9, r * .12, r * .57, r * .32);
      c.fillStyle = p.hull2; c.beginPath(); c.moveTo(-r * .34, r * .16); c.lineTo(r * .12, r * .3); c.lineTo(-r * .26, r * .53); c.closePath(); c.fill();
      c.fillStyle = p.dark; c.beginPath(); c.arc(r * .3, -r * .08, r * .1, 0, Math.PI * 2); c.fill();
      c.fillStyle = p.core; c.beginPath(); c.arc(-r * .3, -r * .08, r * .11, 0, Math.PI * 2); c.fill();
    } else if (boss.def.shape === 'oracle') {
      c.strokeStyle = p.dark; c.lineWidth = r * .14; c.beginPath(); c.ellipse(r * .14, -r * .08, r * 1.1, r * .78, -.16, .25, 2.2); c.stroke();
      c.strokeStyle = p.accent; c.lineWidth = Math.max(3, r * .045); c.beginPath(); c.ellipse(-r * .12, r * .1, r * 1.28, r * .88, .2, 3.35, 5.45); c.stroke();
      c.fillStyle = p.core; c.beginPath(); c.arc(0, 0, r * .36, 0, Math.PI * 2); c.fill();
      c.fillStyle = p.dark; c.beginPath(); c.ellipse(r * .04, 0, r * .11, r * .26, -.18, 0, Math.PI * 2); c.fill();
    } else if (boss.def.shape === 'leviathan') {
      c.strokeStyle = p.dark; c.lineWidth = r * .18; c.lineCap = 'round';
      c.beginPath(); c.moveTo(-r * .48, r * .25); c.bezierCurveTo(-r * 1.05, r * .55, -r * 1.3, r * 1.12, -r * 1.65, r * .82); c.stroke();
      c.beginPath(); c.moveTo(r * .48, r * .25); c.bezierCurveTo(r * 1.05, r * .55, r * 1.3, r * 1.12, r * 1.65, r * .82); c.stroke();
      c.fillStyle = p.wing; c.beginPath(); c.moveTo(-r * .42, -r * .5); c.lineTo(-r * .12, -r * .68); c.lineTo(-r * .04, -r * .34); c.lineTo(-r * .28, -r * .22); c.closePath(); c.fill();
      c.beginPath(); c.moveTo(r * .4, -r * .52); c.lineTo(r * .12, -r * .67); c.lineTo(r * .05, -r * .34); c.lineTo(r * .28, -r * .2); c.closePath(); c.fill();
      c.strokeStyle = p.hull2; c.lineWidth = Math.max(3, r * .045); c.beginPath(); c.moveTo(-r * .06, -r * .58); c.lineTo(r * .02, -r * .35); c.lineTo(-r * .03, -r * .12); c.stroke();
      c.fillStyle = '#fff2c4'; c.shadowColor = '#fff2c4'; c.shadowBlur = 14; c.beginPath(); c.ellipse(0, -r * .05, r * .26, r * .2, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = p.core2; c.fillRect(-r * .06, -r * .2, r * .12, r * .3);
      c.fillStyle = p.hull2; c.fillRect(r * 1.18, r * .62, r * .2, r * .16); c.fillRect(r * 1.48, r * .48, r * .16, r * .16);
    } else {
      c.fillStyle = p.core; c.globalAlpha = flicker; c.fillRect(-r * .15, -r * .1, r * .3, r * .28);
    }
    c.restore();
  }

  function drawBossStateSprite(boss, palette, radius, deathProgress, targetContext, atlasDamageHandled) {
    const c = targetContext || ctx;
    if (atlasDamageHandled) return;
    const sprite = BOSS_SPRITE_DAMAGE[boss.def.id] || BOSS_SPRITE_DAMAGE[10];
    const damaged = deathProgress > 0 || boss.partBroken || boss.hp / boss.maxHp <= .5;
    if (!damaged) return;
    if (!atlasDamageHandled) drawBossHalfState(boss, palette, radius, c);
    if (deathProgress <= 0) return;
    const fade = Math.max(0, 1 - deathProgress);
    c.save(); c.globalAlpha = fade;
    for (let i = 0; i < sprite.chips.length; i++) {
      const point = sprite.chips[i];
      const seed = boss.def.id * 1.37 + i * 2.11;
      const travel = radius * (.18 + deathProgress * 1.35);
      const x = point[0] * radius + Math.cos(seed) * travel;
      const y = point[1] * radius + Math.sin(seed) * travel - deathProgress * radius * .28;
      const size = Math.max(4, Math.round(radius * (.11 - deathProgress * .025)));
      c.fillStyle = i % 2 ? palette.accent : palette.hull2;
      c.fillRect(Math.round(x), Math.round(y), size, size);
      c.fillStyle = palette.core;
      c.fillRect(Math.round(x + size * .25), Math.round(y + size * .25), Math.max(2, size * .35), Math.max(2, size * .35));
    }
    c.restore();
  }

  /* Gesto cinematografico de entrada (~2 s) unico por Nodo, sin danar al piloto. */
  function drawBossEntranceFx(c, boss) {
    if (!boss || !boss.entering || !boss.def) return;
    const dur = boss.entryDuration || 2.0;
    const p = Math.max(0, Math.min(1, (boss.entryTimer || 0) / dur));
    const fade = Math.sin(p * Math.PI);
    if (fade <= 0.01) return;
    const reduced = !!(NK.save && NK.save.data && NK.save.data.settings && NK.save.data.settings.reduceMotion);
    const accent = (boss.def.palette && boss.def.palette.accent) || '#c66c68';
    const core = (boss.def.palette && boss.def.palette.core) || '#e8e2d2';
    const gesture = boss.entryGesture || boss.def.shape || 'eye';
    const W = state.W;
    const H = state.H;
    const cx = boss.x;
    const cy = Math.max(40, boss.y);

    c.save();
    // Banda atmosferica sutil superior (identidad del organo al abrir la camara).
    const topGrad = c.createLinearGradient(0, 0, 0, H * 0.42);
    topGrad.addColorStop(0, accent);
    topGrad.addColorStop(1, 'rgba(8,13,26,0)');
    c.globalAlpha = (reduced ? 0.10 : 0.20) * fade;
    c.fillStyle = topGrad;
    c.fillRect(0, 0, W, H * 0.42);

    c.globalAlpha = (reduced ? 0.35 : 0.65) * fade;
    c.strokeStyle = accent;
    c.lineWidth = 2;

    if (gesture === 'eye') {
      const scanY = H * (0.14 + 0.24 * p);
      c.beginPath(); c.moveTo(0, scanY); c.lineTo(W, scanY); c.stroke();
      const rad = 110 * (1.35 - 0.5 * p);
      c.beginPath(); c.arc(cx, cy, rad, 0, Math.PI * 2); c.stroke();
      c.beginPath(); c.moveTo(cx - rad - 24, cy); c.lineTo(cx + rad + 24, cy); c.stroke();
    } else if (gesture === 'hive') {
      for (let i = 0; i < 3; i++) {
        const r = 46 + i * 38 + p * 26;
        c.beginPath();
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * Math.PI * 2 + (reduced ? 0 : p * 0.4);
          const hx = cx + Math.cos(a) * r;
          const hy = cy + Math.sin(a) * r;
          if (k === 0) c.moveTo(hx, hy); else c.lineTo(hx, hy);
        }
        c.closePath(); c.stroke();
      }
    } else if (gesture === 'drill') {
      const spread = 24 + (1 - p) * 44;
      c.beginPath();
      c.moveTo(cx - spread, 0); c.lineTo(cx - spread * 0.4, H * 0.72);
      c.moveTo(cx + spread, 0); c.lineTo(cx + spread * 0.4, H * 0.72);
      c.stroke();
    } else if (gesture === 'spiral') {
      const rot = reduced ? 0 : p * Math.PI * 2.2;
      for (let a = 0; a < 2; a++) {
        c.beginPath();
        c.arc(cx, cy, 52 + p * 68, rot + a * Math.PI, rot + a * Math.PI + Math.PI * 0.75);
        c.stroke();
      }
    } else if (gesture === 'scavenger') {
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.3;
        const outer = 165 * (1 - p * 0.45);
        const inner = 54;
        c.beginPath();
        c.moveTo(cx + Math.cos(a) * outer, cy + Math.sin(a) * outer);
        c.lineTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
        c.stroke();
      }
    } else if (gesture === 'twin') {
      const sep = 95 * (1 - p * 0.55);
      c.strokeStyle = '#c66c68';
      c.beginPath(); c.arc(cx - sep, cy, 42 + p * 16, 0, Math.PI * 2); c.stroke();
      c.strokeStyle = '#78d8c2';
      c.beginPath(); c.arc(cx + sep, cy, 42 + p * 16, 0, Math.PI * 2); c.stroke();
    } else if (gesture === 'forge') {
      const bandY = cy + 28;
      c.fillStyle = accent;
      c.globalAlpha = (reduced ? 0.12 : 0.24) * fade;
      c.fillRect(0, bandY - 12, W, 24);
      c.globalAlpha = (reduced ? 0.4 : 0.7) * fade;
      c.beginPath(); c.moveTo(0, bandY); c.lineTo(W, bandY); c.stroke();
    } else if (gesture === 'hound') {
      for (let lane = -1; lane <= 1; lane++) {
        const lx = cx + lane * (W * 0.22);
        c.beginPath(); c.moveTo(lx, 0); c.lineTo(lx, H * (0.28 + 0.45 * p)); c.stroke();
      }
    } else if (gesture === 'oracle') {
      const px = state.player ? state.player.x : W / 2;
      const py = state.player ? state.player.y : H * 0.78;
      c.setLineDash([6, 6]);
      c.beginPath(); c.moveTo(cx, cy); c.lineTo(px, py); c.stroke();
      c.setLineDash([]);
      c.beginPath(); c.arc(px, py, 34 * (1.4 - 0.5 * p), 0, Math.PI * 2); c.stroke();
    } else if (gesture === 'leviathan') {
      // Defensa terminal: doble onda concentrica + marco de inmersion.
      c.strokeStyle = core;
      c.lineWidth = 3;
      c.beginPath(); c.arc(cx, cy, 60 + p * 170, 0, Math.PI * 2); c.stroke();
      c.strokeStyle = accent;
      c.lineWidth = 2;
      c.beginPath(); c.arc(cx, cy, 30 + p * 115, 0, Math.PI * 2); c.stroke();
    }
    c.restore();
  }

  function drawBoss(boss, targetContext) {
    if (!boss || typeof boss.x !== 'number' || typeof boss.y !== 'number') return;
    const c = targetContext || ctx;
    const def = boss.def;
    const p = Object.assign({
      hull: '#524550', hull2: '#c66c68', hull3: '#30364a', dark: '#111728',
      wing: '#302733', accent: '#78d8c2', core: '#e8e2d2', core2: '#78d8c2',
    }, def.palette || {});
    const r = boss.r;
    const frame = Math.floor(boss.t * 8) / 8;
    const pulse = 1 + Math.sin(frame * 2) * .025;
    const deathProgress = boss.dying > 0 ? NK.utils.clamp(1 - boss.dying / NK.BOSS_DEFEAT_DELAY, 0, 1) : 0;
    c.save();
    c.translate(boss.x, boss.y);
    if (deathProgress > 0) {
      c.rotate((boss.def.id % 2 ? 1 : -1) * deathProgress * .28);
      c.scale(pulse * (1 - deathProgress * .24), pulse * (1 - deathProgress * .24));
      c.globalAlpha = Math.max(.035, 1 - Math.max(0, deathProgress - .12) / .88);
    } else c.scale(pulse, pulse);
    const hitGlow = NK.utils.clamp((boss.flash || 0) / .08, 0, 1);
    // Aura de la descarga purgada: el organo esta descargandose y se nota.
    if (boss.aura) {
      const pulse = .5 + .5 * Math.sin(boss.t * 4.2);
      c.save();
      c.globalAlpha = .55 + pulse * .35;
      const aura = c.createRadialGradient(0, 0, r * .45, 0, 0, r * 2);
      aura.addColorStop(0, 'rgba(198,68,64,' + (0.16 + pulse * 0.16) + ')');
      aura.addColorStop(.55, 'rgba(168,50,60,' + (0.07 + pulse * 0.08) + ')');
      aura.addColorStop(1, 'rgba(120,30,44,0)');
      c.fillStyle = aura;
      c.beginPath();
      c.arc(0, 0, r * 2, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = 'rgba(198,68,64,' + (0.25 + pulse * 0.3) + ')';
      c.lineWidth = 2;
      c.beginPath();
      c.arc(0, 0, r * 1.12, 0, Math.PI * 2);
      c.stroke();
      c.restore();
    }
    c.shadowColor = hitGlow > 0 ? '#ffffff' : (p.core || '#78d8c2');
    c.shadowBlur = 4 + hitGlow * 10;
    c.fillStyle = boss.flash > 0 ? '#fff' : (p.dark || '#111728');
    // MODO ESPEJO: el organo lleva el aura de la huella que leyo.
    if (boss.mirrorAura) {
      const mirrorAtlas = SPRITE_ATLASES['fx-mirror-boss-aura'];
      if (mirrorAtlas && mirrorAtlas.complete && mirrorAtlas.naturalWidth && mirrorAtlas.__krakenDecoded !== false) {
        c.save();
        c.globalAlpha = .55 + .2 * Math.sin(boss.t * 3.4);
        const mw = r * 3.6;
        drawAtlasCell(c, mirrorAtlas, 4, 1, Math.floor(boss.t * 3) % 4, 0, -mw / 2, -mw / 2, mw, mw);
        c.restore();
      }
    }
    let atlasDamageHandled = false;
    const generatedAtlasDrawn = drawBossAtlasFrame(boss, c, r);
    if (generatedAtlasDrawn) {
      atlasDamageHandled = true;
    } else if (def.shape === 'eye') {
      const atlasFrame = drawVigiaAtlasFrame(boss, c, r);
      if (atlasFrame) atlasDamageHandled = atlasFrame.damagedFrame;
      else {
        c.beginPath(); c.ellipse(0, 0, r * 1.32, r * .78, 0, 0, Math.PI * 2); c.fill();
        c.strokeStyle = p.hull2; c.lineWidth = Math.max(5, r * .14); c.stroke();
        c.shadowBlur = 5; c.fillStyle = p.core || '#d19a62'; c.beginPath(); c.arc(0, 0, r * .48, 0, Math.PI * 2); c.fill();
        c.fillStyle = p.dark; c.beginPath(); c.arc(0, 0, r * .2, 0, Math.PI * 2); c.fill();
      }
    } else if (def.shape === 'hive') {
      // Reina ooteca: saco organico central, placas de celdas y larvas visibles.
      c.fillStyle = p.hull3; c.beginPath(); c.ellipse(0, 0, r * .78, r * .94, 0, 0, Math.PI * 2); c.fill();
      c.strokeStyle = p.hull2; c.lineWidth = Math.max(4, r * .1); c.beginPath(); c.ellipse(0, 0, r * .7, r * .86, 0, .18, Math.PI * 1.84); c.stroke();
      c.fillStyle = p.hull; c.beginPath(); c.ellipse(0, 0, r * .5, r * .67, 0, 0, Math.PI * 2); c.fill();
      for (let i = 0; i < 7; i++) {
        const a = i * Math.PI * 2 / 7 - Math.PI / 2 + frame * .025;
        const x = Math.cos(a) * r * .42, y = Math.sin(a) * r * .51;
        c.fillStyle = i % 2 ? p.hull2 : p.wing; c.beginPath(); c.ellipse(x, y, r * .14, r * .19, a, 0, Math.PI * 2); c.fill();
        c.fillStyle = p.core2; c.fillRect(x - r * .035, y - r * .035, r * .07, r * .07);
      }
      c.fillStyle = p.core; c.shadowColor = p.core2; c.shadowBlur = 6; c.beginPath(); c.ellipse(0, 0, r * .25, r * .34, 0, 0, Math.PI * 2); c.fill();
    } else if (def.shape === 'drill') {
      c.rotate(frame * .22);
      c.fillStyle = p.hull; polygonPath(c, 0, -r * .12, r * .78, 8, Math.PI / 8); c.fill();
      c.fillStyle = p.hull2; c.beginPath(); c.moveTo(-r * .66, r * .18); c.lineTo(0, r * 1.28); c.lineTo(r * .66, r * .18); c.closePath(); c.fill();
      c.strokeStyle = p.accent; c.lineWidth = Math.max(3, r * .09);
      c.beginPath(); c.moveTo(-r * .56, r * .2); c.lineTo(0, r * .92); c.lineTo(r * .56, r * .2); c.stroke();
      c.fillStyle = p.core; c.beginPath(); c.arc(0, -r * .2, r * .25, 0, Math.PI * 2); c.fill();
    } else if (def.shape === 'spiral') {
      const half = boss.partBroken || boss.hp / boss.maxHp <= .5 || boss.dying > 0;
      for (let arm = 0; arm < 3; arm++) {
        if (half && arm === 1) continue;
        c.save(); c.rotate(frame * (arm % 2 ? -.22 : .22) + arm * Math.PI * 2 / 3);
        c.strokeStyle = arm === 1 ? p.hull2 : p.hull; c.lineWidth = r * .18; c.lineCap = 'round';
        c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(r * .6, -r * .15, r * .9, -r * .9, r * 1.18, -r * .35); c.stroke();
        c.fillStyle = p.accent; c.beginPath(); c.arc(r * 1.1, -r * .36, r * .14, 0, Math.PI * 2); c.fill(); c.restore();
      }
      c.fillStyle = p.dark; c.beginPath(); c.arc(0, 0, r * .46, 0, Math.PI * 2); c.fill();
      c.fillStyle = p.core; c.beginPath(); c.arc(0, 0, r * .26, 0, Math.PI * 2); c.fill();
    } else if (def.shape === 'scavenger') {
      c.fillStyle = p.hull; polygonPath(c, 0, 0, r * .82, 8, Math.PI / 8); c.fill();
      c.strokeStyle = p.hull2; c.lineWidth = r * .12;
      for (const side of [-1, 1]) {
        c.beginPath(); c.moveTo(side * r * .5, -r * .16); c.lineTo(side * r * 1.05, -r * .5); c.lineTo(side * r * 1.18, r * .25); c.stroke();
        c.fillStyle = p.accent; c.beginPath(); c.arc(side * r * 1.12, r * .24, r * .12, 0, Math.PI * 2); c.fill();
      }
      c.strokeStyle = p.core + '99'; c.lineWidth = 2; c.beginPath(); c.ellipse(0, 0, r * 1.38, r * 1.08, frame * .25, 0, Math.PI * 2); c.stroke();
      c.fillStyle = p.core; c.beginPath(); c.arc(0, 0, r * .28, 0, Math.PI * 2); c.fill();
    } else if (def.shape === 'twin') {
      c.strokeStyle = p.hull2; c.lineWidth = r * .22; c.beginPath(); c.moveTo(-r * .55, 0); c.lineTo(r * .55, 0); c.stroke();
      for (const side of [-1, 1]) {
        const y = Math.sin(frame * 2 + side) * r * .12;
        c.fillStyle = p.hull; c.beginPath(); c.arc(side * r * .62, y, r * .53, 0, Math.PI * 2); c.fill();
        c.strokeStyle = p.accent; c.lineWidth = 3; c.beginPath(); c.arc(side * r * .62, y, r * .4, 0, Math.PI * 2); c.stroke();
        c.fillStyle = p.core; c.beginPath(); c.arc(side * r * .62, y, r * .2, 0, Math.PI * 2); c.fill();
      }
      c.fillStyle = p.core2; c.beginPath(); c.arc(0, 0, r * .13, 0, Math.PI * 2); c.fill();
    } else if (def.shape === 'forge') {
      c.fillStyle = p.hull; c.fillRect(-r * .78, -r * .67, r * 1.56, r * 1.34);
      c.fillStyle = p.dark; c.fillRect(-r * .57, -r * .43, r * 1.14, r * .86);
      c.strokeStyle = p.hull2; c.lineWidth = r * .14;
      for (let i = -1; i <= 1; i++) { c.beginPath(); c.moveTo(i * r * .45, -r * .76); c.lineTo(i * r * .45, r * .76); c.stroke(); }
      c.fillStyle = p.core; c.shadowColor = p.core; c.shadowBlur = 6; c.beginPath(); c.arc(0, 0, r * .28, 0, Math.PI * 2); c.fill();
      c.fillStyle = p.accent; c.fillRect(-r * .22, r * .82, r * .44, r * .2);
    } else if (def.shape === 'hound') {
      c.fillStyle = p.hull; c.beginPath(); c.moveTo(-r * .84, -r * .34); c.lineTo(-r * .45, -r * .82); c.lineTo(-r * .1, -r * .5); c.lineTo(r * .43, -r * .64); c.lineTo(r * .9, -r * .2); c.lineTo(r * .54, r * .12); c.lineTo(r * .95, r * .62); c.lineTo(r * .24, r * .46); c.lineTo(0, r * .88); c.lineTo(-r * .2, r * .46); c.lineTo(-r * .92, r * .62); c.lineTo(-r * .52, r * .06); c.closePath(); c.fill();
      c.strokeStyle = p.hull2; c.lineWidth = 4; c.stroke();
      c.fillStyle = p.core; for (const side of [-1, 1]) { c.beginPath(); c.arc(side * r * .3, -r * .08, r * .11, 0, Math.PI * 2); c.fill(); }
      c.strokeStyle = p.accent; c.lineWidth = 2; c.beginPath(); c.moveTo(-r * .22, r * .25); c.lineTo(0, r * .42); c.lineTo(r * .22, r * .25); c.stroke();
    } else if (def.shape === 'oracle') {
      c.strokeStyle = p.hull2; c.lineWidth = r * .13; c.beginPath(); c.ellipse(0, 0, r * 1.1, r * .64, 0, 0, Math.PI * 2); c.stroke();
      c.strokeStyle = p.accent; c.lineWidth = 3;
      for (let i = 0; i < 4; i++) { const a = frame * .18 + i * Math.PI / 2; c.beginPath(); c.arc(0, 0, r * (1.22 + i * .08), a, a + Math.PI * .62); c.stroke(); }
      c.fillStyle = p.dark; c.beginPath(); c.ellipse(0, 0, r * .63, r * .42, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = p.core; c.shadowColor = p.core; c.shadowBlur = 6; c.beginPath(); c.arc(0, 0, r * .31, 0, Math.PI * 2); c.fill();
      c.fillStyle = p.dark; c.beginPath(); c.arc(0, 0, r * .12, 0, Math.PI * 2); c.fill();
    } else if (def.shape === 'leviathan') {
      // Silueta cefalopoda colosal: manto blindado y tentaculos que enmarcan el nucleo.
      c.strokeStyle = p.hull3; c.lineWidth = r * .2; c.lineCap = 'round';
      for (let i = 0; i < 8; i++) {
        const side = i < 4 ? -1 : 1, row = i % 4;
        const startX = side * r * (.34 + row * .1), startY = r * (.18 + row * .06);
        const endX = side * r * (1.02 + (row % 2) * .28), endY = r * (.62 + row * .2);
        c.beginPath(); c.moveTo(startX, startY); c.bezierCurveTo(side * r * .65, r * (.72 + row * .06), side * r * .9, -r * (.18 - row * .08), endX, endY); c.stroke();
        c.strokeStyle = p.hull2; c.lineWidth = Math.max(2, r * .035);
        for (let sucker = 0; sucker < 4; sucker++) { const t = .32 + sucker * .14; c.beginPath(); c.arc(side * r * (.42 + t * .55), r * (.3 + row * .09 + Math.sin(t * 5 + frame) * .08), r * .045, 0, Math.PI * 2); c.stroke(); }
        c.strokeStyle = p.hull3; c.lineWidth = r * .2;
      }
      c.fillStyle = p.hull; c.beginPath(); c.moveTo(-r * .7, -r * .05); c.lineTo(-r * .55, -r * .67); c.lineTo(-r * .22, -r * .96); c.lineTo(r * .22, -r * .96); c.lineTo(r * .55, -r * .67); c.lineTo(r * .7, -r * .05); c.lineTo(r * .48, r * .43); c.lineTo(0, r * .63); c.lineTo(-r * .48, r * .43); c.closePath(); c.fill();
      c.strokeStyle = p.hull2; c.lineWidth = Math.max(4, r * .09); c.stroke();
      c.fillStyle = p.wing; for (let i = -1; i <= 1; i++) { c.beginPath(); c.moveTo(i * r * .3, -r * .72); c.lineTo(i * r * .22, -r * .28); c.lineTo(i * r * .38, r * .04); c.lineTo(i * r * .5, -r * .36); c.closePath(); c.fill(); }
      c.fillStyle = p.dark; c.beginPath(); c.ellipse(0, -r * .05, r * .4, r * .32, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = p.core; c.shadowColor = p.core; c.shadowBlur = 9; c.beginPath(); c.ellipse(0, -r * .05, r * .24, r * .18, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = p.core2; c.beginPath(); c.ellipse(0, -r * .05, r * .08, r * .15, 0, 0, Math.PI * 2); c.fill();
    } else {
      const sides = def.shape === 'serpent' ? 8 : 10;
      polygonPath(c, 0, 0, r, sides, -Math.PI / 2 + frame * .07);
      c.fillStyle = p.hull || '#78d8c2'; c.fill();
      c.lineWidth = 5; c.strokeStyle = p.hull2 || '#c66c68'; c.stroke();
      c.shadowBlur = 8; c.fillStyle = p.dark || '#080d1a';
      polygonPath(c, 0, 0, r * .72, sides, Math.PI / sides + frame * -.1); c.fill();
      c.fillStyle = p.core || '#e8e2d2'; c.beginPath(); c.arc(0, 0, r * .28, 0, Math.PI * 2); c.fill();
      c.fillStyle = p.core2 || '#fff'; c.beginPath(); c.arc(0, 0, r * .11, 0, Math.PI * 2); c.fill();
    }
    drawEcosystemState(boss, p, r, c);
    // KRAKEN RELEE: marca en el suelo el lado por el que sueles esquivar.
    if (boss.habitShot && state.dodgeHabit && deathProgress <= 0) {
      const side = state.dodgeHabit;
      const mx = state.W / 2 + side * state.W * .28;
      const my = state.H - 84;
      c.save();
      c.globalAlpha = .32 + .18 * Math.sin(boss.t * 6);
      c.strokeStyle = '#78d8c2';
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(mx - side * 9, my - 7);
      c.lineTo(mx + side * 5, my);
      c.lineTo(mx - side * 9, my + 7);
      c.stroke();
      c.restore();
    }
    if (boss.weakPoint && deathProgress <= 0) {
      const wx = boss.weakPoint.x * r, wy = boss.weakPoint.y * r;
      const size = Math.max(4, r * .12);
      const bright = boss.weakFlash > 0;
      c.save(); c.globalAlpha = bright ? .95 : .72;
      c.lineWidth = Math.max(2, r * .035);
      if (boss.partBroken) {
        c.strokeStyle = p.hull2 || '#c66c68';
        c.beginPath(); c.moveTo(wx - size, wy - size); c.lineTo(wx + size, wy + size); c.moveTo(wx + size, wy - size); c.lineTo(wx - size, wy + size); c.stroke();
        c.fillStyle = p.accent || '#78d8c2';
        c.fillRect(Math.round(wx - size * 1.5), Math.round(wy + size * .8), Math.max(3, size * .45), Math.max(3, size * .45));
      } else {
        c.strokeStyle = bright ? '#fff2c4' : (p.accent || '#78d8c2');
        c.fillStyle = bright ? '#fff2c4' : (p.core2 || '#78d8c2');
        c.strokeRect(Math.round(wx - size), Math.round(wy - size), Math.round(size * 2), Math.round(size * 2));
        c.fillRect(Math.round(wx - size * .25), Math.round(wy - size * .25), Math.max(3, Math.round(size * .5)), Math.max(3, Math.round(size * .5)));
      }
      c.restore();
    }
    // Fantasma del patron que mato al piloto (Paso 4: ECO recuerda).
    // Solo memoria de la incursion actual; ABISMO queda sin memoria.
    const deathPattern = state.deathPattern ? String(state.deathPattern) : null;
    const reduceMotion = !!(NK.save && NK.save.data && NK.save.data.settings && NK.save.data.settings.reduceMotion);
    const currentTell = boss.tellType || (boss.tellSpec && boss.tellSpec.type) || null;
    const ghostShow = !!(NK.ecoMemory && NK.ecoMemory.ghostActive({
      diffKey: state.diff && state.diff.key,
      pattern: deathPattern,
      patternDetail: state.deathDetail,
      tellType: currentTell,
      tellTimer: boss.tellTimer,
      mode: state.mode,
    }));
    if (ghostShow && deathProgress <= 0) {
      const ghostColor = deathPattern === 'contacto' ? '#c66c68'
        : (currentTell && currentTell.indexOf('beam') === 0 ? '#78d8c2' : '#ffb90f');
      c.save();
      c.globalAlpha = reduceMotion ? .16 : .11 + .07 * Math.sin(boss.t * 9);
      c.strokeStyle = ghostColor;
      c.fillStyle = ghostColor;
      c.lineWidth = Math.max(1, r * .02);
      const aimGhost = state.player || { x: boss.x, y: boss.y, r: 12 };
      if (currentTell === 'beam' || currentTell === 'beam_calibration') {
        const spec = boss.tellSpec || {};
        const laneX = Number.isFinite(spec.atX) ? spec.atX
          : Number.isFinite(boss.signatureTargetX) ? boss.signatureTargetX : aimGhost.x;
        const half = Math.max(6, r * .16);
        const top = boss.y + r * .5;
        const bottom = state.H || 0;
        c.fillRect(laneX - half, top, half * 2, Math.max(0, bottom - top));
      } else {
        const pulse = reduceMotion ? 0 : .08 * Math.sin(boss.t * 9);
        c.beginPath();
        c.arc(aimGhost.x, aimGhost.y, (aimGhost.r || 12) * (1.35 + pulse), 0, Math.PI * 2);
        c.stroke();
      }
      c.restore();
    }
    if (boss.tellTimer > 0 && boss.tellSpec && deathProgress <= 0) {
      const tellDuration = boss.tellDuration || .72;
      const progress = 1 - boss.tellTimer / tellDuration;
      const alpha = .24 + .34 * Math.sin(progress * Math.PI);
      c.save(); c.globalAlpha = alpha; c.strokeStyle = p.accent || '#78d8c2';
      c.fillStyle = p.accent || '#78d8c2'; c.lineWidth = Math.max(2, r * .025);
      if (boss.tellSpec.genomeAntibody) {
        c.globalAlpha = 0.95;
        c.fillStyle = '#78d8c2';
        c.font = 'bold 10px Cascadia Mono, Consolas, monospace';
        c.textAlign = 'center'; c.textBaseline = 'top';
        c.fillText('KRAKEN ADAPTA', 0, r * 1.16);
      }
      const tell = boss.tellType || boss.tellSpec.type;
      // El aviso puede dibujarse fuera de una partida (galeria del Codice): sin
      // jugador, la referencia es el propio organo. Si no, el Codice lanzaba
      // "Cannot read properties of null (reading 'x')" y la pose quedaba en blanco.
      const aimPlayer = state.player || { x: boss.x, y: boss.y };
      if (tell === 'signature') {
        const lane = (boss.signatureTargetX || aimPlayer.x) - boss.x;
        c.globalAlpha = .3 + .42 * Math.sin(progress * Math.PI);
        c.strokeStyle = boss.signatureColor || p.accent || '#78d8c2';
        c.fillStyle = boss.signatureColor || p.accent || '#78d8c2';
        c.lineWidth = Math.max(3, r * .045);
        const id = boss.def.id;
        if (id === 1 || id === 7) {
          const spacing = id === 1 ? 82 : 96;
          const width = id === 1 ? 42 : 52;
          for (const offset of [-spacing, 0, spacing]) {
            c.globalAlpha = .22 + .48 * (offset === 0 ? 1 - progress : Math.abs(offset) === spacing ? .62 : .35);
            c.fillRect(lane + offset - width / 2, r * .72, width, Math.max(0, state.H - boss.y));
          }
        } else if (id === 3 || id === 8 || id === 9) {
          c.beginPath(); c.moveTo(0, r * .55); c.lineTo(lane, Math.max(r * 1.8, aimPlayer.y - boss.y)); c.stroke();
          c.beginPath(); c.arc(lane, aimPlayer.y - boss.y, Math.max(11, r * .16), 0, Math.PI * 2); c.stroke();
        } else if (id === 5) {
          c.globalAlpha = .16 + .12 * Math.sin(progress * Math.PI * 2);
          c.setLineDash([7, 8]);
          c.beginPath(); c.arc(0, 0, Math.min(state.W, state.H) * .42, 0, Math.PI * 2); c.stroke();
          c.beginPath(); c.arc(0, 0, Math.min(state.W, state.H) * .32, 0, Math.PI * 2); c.stroke();
          c.setLineDash([]);
          c.beginPath(); c.moveTo(0, r * .3); c.lineTo(lane, aimPlayer.y - boss.y); c.stroke();
        } else if (id === 10) {
          const safeLane = boss.memoryPattern && boss.phase === 3
            ? boss.memoryPattern.lanes[boss.memoryPattern.step % boss.memoryPattern.lanes.length]
            : boss.lanePatternStep % 3;
          for (let laneIndex = 0; laneIndex < 3; laneIndex++) {
            const x = (laneIndex + .5) * state.W / 3 - boss.x;
            c.globalAlpha = laneIndex === safeLane ? .12 : .48;
            c.fillRect(x - state.W / 6, r * .65, state.W / 3, Math.max(0, state.H - boss.y));
          }
        } else {
          c.beginPath(); c.arc(0, 0, r * (1.15 + progress * .35), 0, Math.PI * 2); c.stroke();
          c.beginPath(); c.arc(0, 0, r * (1.32 + progress * .22), 0, Math.PI * 2); c.stroke();
        }
        c.globalAlpha = .95;
        c.font = 'bold 11px Cascadia Mono, Consolas, monospace';
        c.textAlign = 'center'; c.textBaseline = 'bottom';
        c.fillText(boss.signatureName || 'ATAQUE FIRMA', 0, -r * .9);
      } else if (tell === 'beam') {
        // La columna ya esta decidida al empezar el aviso: se dibuja donde va.
        const plannedX = boss.tellSpec && Number.isFinite(boss.tellSpec.plannedX) ? boss.tellSpec.plannedX - boss.x : 0;
        c.beginPath(); c.moveTo(plannedX, r * .78); c.lineTo(plannedX, Math.max(r * 1.8, state.H - boss.y)); c.stroke();
        c.fillRect(plannedX - r * .12, r * .72, r * .24, r * .12);
      } else if (tell === 'aimed' || tell === 'predict' || tell === 'homing' || tell === 'volley') {
        const target = (tell === 'volley' && boss.tellSpec && boss.tellSpec.frozenX != null)
          ? { x: boss.tellSpec.frozenX, y: boss.tellSpec.frozenY }
          : state.player;
        if (target) {
          c.beginPath(); c.moveTo(0, r * .55); c.lineTo(target.x - boss.x, target.y - boss.y); c.stroke();
          c.beginPath(); c.arc(target.x - boss.x, target.y - boss.y, Math.max(8, r * .13), 0, Math.PI * 2); c.stroke();
        }
      } else if (tell === 'archivo' && boss.tellSpec && Array.isArray(boss.tellSpec.points)) {
        const size = Math.max(6, r * .11);
        for (const point of boss.tellSpec.points) {
          const px = point.x - boss.x;
          const py = point.y - boss.y;
          c.beginPath();
          c.moveTo(px - size, py); c.lineTo(px + size, py);
          c.moveTo(px, py - size); c.lineTo(px, py + size);
          c.stroke();
          c.beginPath(); c.arc(px, py, size * (1.1 + progress * .5), 0, Math.PI * 2); c.stroke();
        }
      } else if (tell === 'ring' || tell === 'spiral') {
        c.beginPath(); c.arc(0, 0, r * (1.2 + progress * .45), 0, Math.PI * 2); c.stroke();
      } else if (tell === 'minions') {
        for (const side of [-1, 1]) { c.fillRect(side * r * .9 - r * .07, r * .7, r * .14, r * .14); }
      } else {
        c.strokeRect(-r * .92, -r * .92, r * 1.84, r * 1.84);
      }
      c.restore();
    }
    if (boss.drainTimer > 0 && deathProgress <= 0 && boss.def.id === 5) {
      const pulse = .5 + .5 * Math.sin(boss.t * 7);
      // MISMA fuente que la atraccion: el radio real del campo. No se reduce
      // para que quepa; el viewport lo recorta naturalmente.
      const radius = NK.bosses.carroneroFieldRadius(boss);
      c.save(); c.globalAlpha = .12 + pulse * .09; c.strokeStyle = p.accent || '#d19a62';
      c.lineWidth = 2; c.setLineDash([8, 9]);
      c.beginPath(); c.arc(0, 0, radius, 0, Math.PI * 2); c.stroke();
      c.beginPath(); c.arc(0, 0, radius * (.72 + pulse * .06), 0, Math.PI * 2); c.stroke();
      c.setLineDash([]); c.restore();
    }
    // CAPACITOR DE CHATARRA: anillo de segmentos. Lee el estado real del jefe;
    // nunca mantiene una carga visual independiente.
    if (boss.def.id === 5 && deathProgress <= 0 && NK.bosses.capacitorSegments) {
      const seg = NK.bosses.capacitorSegments(boss);
      if (seg.count > 0) {
        const segR = r * 1.42;
        const warn = seg.exposed ? (.5 + .5 * Math.sin(boss.t * 12)) : 0;
        const step = Math.PI * 2 / seg.count;
        c.save();
        c.lineWidth = Math.max(3, r * .09);
        c.lineCap = 'round';
        for (let i = 0; i < seg.count; i++) {
          const mid = -Math.PI / 2 + i * step + step / 2;
          const a0 = mid - step * .34;
          const a1 = mid + step * .34;
          const lit = i < seg.lit;
          c.globalAlpha = lit ? .95 : .22;
          c.strokeStyle = lit ? (warn > .5 ? '#ffffff' : (p.core2 || '#78d8c2')) : (p.dark || '#111728');
          c.beginPath(); c.arc(0, 0, segR, a0, a1); c.stroke();
        }
        c.restore();
      }
    }
    // Aviso de descarga: traza EXACTAMENTE la geometria que se disparara,
    // incluidos los bordes del pasillo seguro y el objetivo congelado.
    if (boss.def.id === 5 && boss.exposed && boss.dischargeGeometry && deathProgress <= 0) {
      const geo = boss.dischargeGeometry;
      const progress = 1 - Math.max(0, boss.dischargeWindup) / 1.2;
      const oy = 30 * boss.scale;
      const len = 620;
      c.save();
      c.globalAlpha = .26 + progress * .42;
      c.strokeStyle = '#d19a62'; c.lineWidth = 2; c.setLineDash([6, 8]);
      for (let i = 0; i < geo.angles.length; i++) {
        const a = geo.angles[i];
        c.beginPath(); c.moveTo(0, oy);
        c.lineTo(Math.cos(a) * len, oy + Math.sin(a) * len); c.stroke();
      }
      c.setLineDash([3, 6]); c.strokeStyle = '#78d8c2'; c.lineWidth = 3;
      for (let i = 0; i < 2; i++) {
        const a = geo.baseAngle + (i ? 1 : -1) * geo.safeAngle;
        c.beginPath(); c.moveTo(0, oy);
        c.lineTo(Math.cos(a) * len, oy + Math.sin(a) * len); c.stroke();
      }
      c.setLineDash([]);
      const tx = geo.targetX - boss.x;
      const ty = geo.targetY - boss.y;
      c.beginPath(); c.arc(tx, ty, 14 + (1 - progress) * 10, 0, Math.PI * 2); c.stroke();
      c.restore();
    }
    if (boss.transition > 0 && boss.transitionMax > 0) {
      const pulse = 1 - boss.transition / boss.transitionMax;
      c.save(); c.globalAlpha = (1 - pulse) * .55; c.strokeStyle = p.core || '#e8e2d2';
      c.lineWidth = Math.max(2, r * .035); c.beginPath(); c.arc(0, 0, r * (1.1 + pulse * .95), 0, Math.PI * 2); c.stroke();
      c.restore();
    }
    drawBossStateSprite(boss, p, r, deathProgress, c, atlasDamageHandled);
    c.shadowBlur = 0;
    if (hitGlow > 0) {
      c.save();
      c.globalAlpha = hitGlow * .58;
      c.strokeStyle = '#ffffff';
      c.lineWidth = Math.max(2, Math.round(r * .035));
      c.beginPath(); c.arc(0, 0, r * (.2 + (1 - hitGlow) * .12), 0, Math.PI * 2); c.stroke();
      c.fillStyle = '#ffffff';
      const pixel = Math.max(3, Math.round(r * .065));
      c.fillRect(-pixel * 1.5, -pixel * .5, pixel, pixel);
      c.fillRect(pixel * .5, pixel * .25, pixel, pixel);
      c.restore();
    }
    c.globalAlpha = .62;
    const marks = 12;
    const lit = Math.ceil(marks * boss.phase / boss.phases);
    c.fillStyle = p.core2 || '#78d8c2';
    for (let i = 0; i < marks && deathProgress < .28; i++) {
      if (i >= lit) continue;
      const a = frame * .025 + i / marks * Math.PI * 2;
      c.fillRect(Math.round(Math.cos(a) * r * 1.34 - 2), Math.round(Math.sin(a) * r * 1.02 - 2), 4, 4);
    }
    c.globalAlpha = 1;
    c.restore();
    if (!targetContext && boss.damagePopups && boss.damagePopups.length) {
      c.save(); c.textAlign = 'center'; c.textBaseline = 'middle';
      c.font = 'bold 13px Cascadia Mono, Consolas, monospace';
      for (const popup of boss.damagePopups) {
        const alpha = Math.max(0, popup.life / popup.maxLife);
        const x = boss.x + popup.x;
        const y = boss.y - r * .82 + popup.y - (1 - alpha) * 18;
        c.globalAlpha = alpha;
        c.lineWidth = 3; c.strokeStyle = '#111728'; c.strokeText(String(popup.value), x, y);
        c.fillStyle = popup.weak ? '#fff2c4' : '#e8e2d2'; c.fillText(String(popup.value), x, y);
        if (popup.weak) { c.fillStyle = '#d19a62'; c.fillRect(Math.round(x + 9), Math.round(y - 2), 3, 3); }
      }
      c.restore();
    }
  }

  // Ventana de reaccion antes de que dispare el laser de calibracion.
  const CALIBRATION_MARK = 0.45;

  /* La camara recorre el mundo (T5). La implementacion vive en NK.camera
     (js/core.js) para que las pruebas ejecuten la misma funcion que el juego:
     zona muerta de 22 px, el piloto se mueve 1:1 dentro del encuadre. */
  function updateCamera(dt) {
    NK.camera.update(dt);
  }

  /* El organo puede quedar fuera del encuadre si el piloto se va al borde
     contrario. Una flecha en el borde de la pantalla lo senala: nunca se
     ataca a ciegas. */
  function drawSynergyCine(c, w, h) {
    const cine = state.synergyCine;
    if (!cine) return;
    const now = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
    if (now >= cine.until) { state.synergyCine = null; return; }
    const a = Math.min(1, (cine.until - now) / 400);
    c.save();
    c.globalAlpha = a;
    c.fillStyle = 'rgba(8,13,26,.62)';
    c.fillRect(0, 0, w, h);
    const bw = 256, bh = 128;
    const bx = w / 2 - bw / 2, by = h * 0.38 - bh / 2;
    c.strokeStyle = '#78d8c2'; c.lineWidth = 2;
    c.strokeRect(bx, by, bw, bh);
    c.fillStyle = '#e8e2d2';
    c.font = 'bold 14px Cascadia Mono, Consolas, monospace';
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('SINERGIA - ' + cine.name, w / 2, by + bh * 0.55);
    c.restore();
  }

  function drawBossPointer(c, w, h) {
    const st = state;
    const boss = st.boss;
    if (!boss || !st.bossActive) return;
    const sx = boss.x - (st.camX || 0);
    if (sx > 44 && sx < w - 44) return;
    const left = sx <= 44;
    const x = left ? 30 : w - 30;
    const y = U.clamp(boss.y, 96, h - 96);
    c.save();
    c.globalAlpha = .78;
    c.fillStyle = '#d19a62';
    c.beginPath();
    c.moveTo(x + (left ? 15 : -15), y);
    c.lineTo(x + (left ? -11 : 11), y - 12);
    c.lineTo(x + (left ? -11 : 11), y + 12);
    c.closePath();
    c.fill();
    c.globalAlpha = .5;
    c.strokeStyle = '#ad7150';
    c.lineWidth = 1.5;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + (left ? -22 : 22), y);
    c.stroke();
    c.restore();
  }

  /* Modo diagnostico tactil (?debug=1): dibuja en pantalla donde cae el dedo,
     el objetivo de la nave y los limites reales del mundo. No altera la
     simulacion; sirve para hacer capturas desde el telefono. */
  const touchDebugQuery = /(?:^|[?&])debug=1(?:&|$)/.test(location.search || '');
  let touchDebugOn = touchDebugQuery;
  // Permite encenderlo desde consola o desde una prueba sin recargar.
  NK.debugTouch = { set(on) { touchDebugOn = !!on; }, get() { return touchDebugOn; } };

  function drawTouchDebug(c, w, h) {
    if (!touchDebugOn) return;
    const st = state;
    const p = st.player;
    const t = st.touch || {};
    const camX = st.camX || 0;
    const left = 22 - camX;
    const right = st.W - 22 - camX;
    const top = 68;
    const bottom = st.H - 26;
    c.save();
    c.lineWidth = 1;
    c.setLineDash([5, 4]);
    c.strokeStyle = 'rgba(214,92,86,.85)';
    c.strokeRect(left + .5, top + .5, Math.max(0, right - left) - 1, Math.max(0, bottom - top) - 1);
    c.setLineDash([]);
    const cross = (x, y, color, label) => {
      if (!Number.isFinite(x) || !Number.isFinite(y)) return;
      c.strokeStyle = color;
      c.beginPath();
      c.moveTo(x - 7, y); c.lineTo(x + 7, y);
      c.moveTo(x, y - 7); c.lineTo(x, y + 7);
      c.stroke();
      c.fillStyle = color;
      c.font = '10px monospace';
      c.fillText(label, Math.min(w - 60, Math.max(2, x + 9)), Math.max(70, Math.min(h - 6, y - 9)));
    };
    const fingerX = Number(t.x);
    const fingerY = Number(t.y);
    const hasFinger = Number.isFinite(fingerX) && Number.isFinite(fingerY);
    cross(fingerX, fingerY, '#f0b46a', 'DEDO');
    if (p) cross(p.x - camX, p.y, '#e8e2d2', 'NAVE');
    if (Number.isFinite(t.targetX) && Number.isFinite(t.targetY)) cross(t.targetX - camX, t.targetY, '#78d8c2', 'OBJ');
    const hasTarget = Number.isFinite(t.targetX) && Number.isFinite(t.targetY);
    const rect = canvas.getBoundingClientRect();
    const lines = [
      'DEBUG TOQUE  ?debug=1',
      'VISTA ' + Math.round(st.viewW) + 'x' + Math.round(st.viewH) + '  MUNDO ' + Math.round(st.W) + 'x' + Math.round(st.H),
      'DPR ' + (st.DPR || 1) + '  CANVAS ' + Math.round(rect.width) + 'x' + Math.round(rect.height) + ' en ' + Math.round(rect.left) + ',' + Math.round(rect.top),
      'CAMX ' + Math.round(camX),
      'DEDO ' + (hasFinger ? 'pant ' + Math.round(fingerX) + ',' + Math.round(fingerY) + '  mundo ' + Math.round(fingerX + camX) + ',' + Math.round(fingerY) : 'sin toque') + '  ACTIVO ' + (t.active ? 'SI' : 'NO'),
      'OBJ ' + (hasTarget ? Math.round(t.targetX) + ',' + Math.round(t.targetY) + '  pant ' + Math.round(t.targetX - camX) : '-') + '  ACTIVO ' + (t.active ? 'SI' : 'NO'),
      'NAVE ' + (p ? Math.round(p.x) + ',' + Math.round(p.y) + '  pant ' + Math.round(p.x - camX) : '-'),
      'LIM X 22..' + Math.round(st.W - 22) + '  pant ' + Math.round(left) + '..' + Math.round(right),
      'LIM Y 68..' + Math.round(st.H - 26)
    ];
    c.font = '10px monospace';
    const lineH = 12;
    const boxW = Math.min(260, w - 16);
    const boxH = 10 + lines.length * lineH;
    const boxX = 8;
    const boxY = Math.max(8, Math.min(h - boxH - 8, 168));
    c.fillStyle = 'rgba(4,10,18,.82)';
    c.fillRect(boxX, boxY, boxW, boxH);
    c.strokeStyle = 'rgba(120,216,194,.5)';
    c.strokeRect(boxX + .5, boxY + .5, boxW - 1, boxH - 1);
    c.fillStyle = '#e8e2d2';
    for (let i = 0; i < lines.length; i++) c.fillText(lines[i], boxX + 6, boxY + 15 + i * lineH);
    c.restore();
  }

  /* Los muros son la capa mas baja del peligro: se pintan antes de los haces
     y de las lineas de calibracion para que nunca oculten un aviso rojo. */
  /* COSTURA VIVA (ESPIRAL): dos guias discontinuas sobre los bordes reales.
     Sin triangulo y sin relleno: el pasillo es el hueco entre las corrientes. */
  function drawSpiralSeam(c, st) {
    const boss = st.boss;
    if (!boss || !boss.def || boss.def.id !== 4 || !boss.spiralSeam) return;
    const g = NK.bosses && NK.bosses.seamGeometry ? NK.bosses.seamGeometry('real') : null;
    if (!g) return;
    const seam = boss.spiralSeam.real;
    const warning = g.warn;
    const phase2 = boss.phase >= 2;
    const reach = Math.max(st.W, st.H) * 1.15;
    const rr = Math.min(st.W, st.H) * 0.30;
    c.save();
    c.lineWidth = 2;
    c.globalAlpha = 0.82;
    c.strokeStyle = warning ? '#d19a62' : (phase2 ? '#c66c68' : '#78d8c2');
    for (const side of [-1, 1]) {
      const a = g.edgeAngle(side);
      const tipX = boss.x + Math.sin(a) * reach;
      const tipY = boss.y + Math.cos(a) * reach;
      // El brazo se curva en el sentido del giro: se lee como espiral, no como rayo.
      const ctrlA = a + seam.dir * 0.15;
      c.beginPath();
      c.moveTo(boss.x + Math.sin(a) * 10, boss.y + Math.cos(a) * 10);
      c.quadraticCurveTo(boss.x + Math.sin(ctrlA) * reach * 0.55, boss.y + Math.cos(ctrlA) * reach * 0.55, tipX, tipY);
      c.stroke();
    }
    // Arco del sector: el hueco se lee como abanico, no como dos lineas.
    c.globalAlpha = 0.22;
    c.beginPath();
    c.arc(boss.x, boss.y, rr, Math.PI / 2 - (g.theta + g.delta), Math.PI / 2 - (g.theta - g.delta));
    c.stroke();
    // Chevrones: sentido real de giro en el arco.
    c.globalAlpha = 0.6;
    c.lineWidth = 2;
    for (const frac of [0.25, 0.5, 0.75]) {
      const a = g.theta - g.delta + 2 * g.delta * frac;
      const px = boss.x + Math.sin(a) * rr;
      const py = boss.y + Math.cos(a) * rr;
      const spin = Math.sign(seam.omega) || seam.dir;
      const tx = spin * Math.cos(a);
      const ty = -spin * Math.sin(a);
      const nx = -ty, ny = tx;
      c.beginPath();
      c.moveTo(px - tx * 8 + nx * 5, py - ty * 8 + ny * 5);
      c.lineTo(px, py);
      c.lineTo(px - tx * 8 - nx * 5, py - ty * 8 - ny * 5);
      c.stroke();
    }
    // Latido del cerco: el borde se cierra sobre ti.
    if (g.closing || g.lock > 0) {
      c.globalAlpha = g.closing ? 0.55 + 0.35 * Math.sin(st.time * 18) : 0.35;
      c.strokeStyle = '#d19a62';
      c.lineWidth = 3;
      c.beginPath();
      c.arc(boss.x, boss.y, rr * (1 - 0.25 * (g.closing ? 1 : g.lock)), Math.PI / 2 - (g.theta + g.delta), Math.PI / 2 - (g.theta - g.delta));
      c.stroke();
    }
    c.restore();
    // El nucleo brilla solo cuando la costura esta en el eje y el piloto dentro.
    if (g.weakOpen) {
      drawUniversalAtlasCell(c, 'fx-telegraphs', 0, 0, boss.x - 32, boss.y - 32, 64, 0.9, 0);
    }
  }

  function drawBossWalls(c, st) {
    for (const w of st.bossWalls) {
      if (w.kind === 'edge') {
        const isActive = w.active;
        const side = w.side || 'left';
        const frame = reduceMotionOn() ? 2 : Math.floor(st.time * 8) % 4;
        const contrast = highContrastOn();
        c.save();
        if (!isActive) {
          // Aviso: rail limpio en el borde interior exacto (0.6 s).
          const railAlpha = reduceMotionOn() ? .65 : .55 + .2 * Math.abs(Math.sin(st.time * 6));
          c.globalAlpha = railAlpha;
          if (side === 'bottom') {
            c.translate(0, st.H); c.rotate(-Math.PI / 2);
            drawTiledBeam3Slice(c, laserAtlas('rail'), frame, 0, 0, w.width, st.W, 4);
            if (contrast) { c.fillStyle = '#ffffff'; c.fillRect(0, 0, 1, st.W); c.fillRect(w.width - 1, 0, 1, st.W); }
          } else {
            drawLaserRails(c, side === 'left' ? 0 : st.W - w.width, w.width, frame, railAlpha, st.H, contrast);
          }
        } else {
          // Cortina activa (1.4 s, 18 % exterior del ancho visible).
          let drawn;
          if (side === 'bottom') {
            c.translate(0, st.H); c.rotate(-Math.PI / 2);
            drawn = drawTiledBeam3Slice(c, laserAtlas('wall'), frame, 0, 0, w.width, st.W, 16);
          } else {
            drawn = drawTiledBeam3Slice(c, laserAtlas('wall'), frame,
              side === 'left' ? 0 : st.W - w.width, 0, w.width, st.H, 16);
          }
          if (!drawn) {
            c.globalAlpha = 0.55;
            c.fillStyle = '#a84e58';
            if (side === 'left') c.fillRect(0, 0, w.width, st.H);
            else if (side === 'right') c.fillRect(st.W - w.width, 0, w.width, st.H);
            else c.fillRect(0, st.H - w.width, st.W, w.width);
          }
        }
        c.restore();
        continue;
      }
      if (w.kind === 'root') {
        // La raiz crece desde el borde hacia dentro; activa ocupa el carril.
        const total = Number(w.hatchTotal) || 1;
        const grow = w.active ? 1 : Math.max(0, Math.min(1, 1 - w.hatch / total));
        const height = st.H * grow;
        const y0 = w.fromBottom ? st.H - height : 0;
        const left = w.x - w.width / 2 + 3;
        const width = Math.max(4, w.width - 6);
        const frame = reduceMotionOn() ? 2 : Math.floor(st.time * 8) % 4;
        c.save();
        if (height > 0) {
          c.globalAlpha = w.active ? .8 : .35 + grow * .25;
          const drawn = drawTiledBeam3Slice(c, laserAtlas('wall'), frame, left, y0, width, height, 16);
          if (!drawn) { c.fillStyle = '#a84e58'; c.fillRect(left, y0, width, height); }
        }
        c.globalAlpha = .55 + grow * .3;
        c.strokeStyle = highContrastOn() ? '#ffffff' : '#e8e2d2';
        c.lineWidth = 1;
        c.beginPath();
        c.moveTo(left, y0); c.lineTo(left, y0 + height);
        c.moveTo(left + width, y0); c.lineTo(left + width, y0 + height);
        c.stroke();
        c.globalAlpha = Math.min(1, (w.active ? 0.55 : 0.2 + grow * 0.25) + 0.25);
        c.fillStyle = '#d19a62';
        c.fillRect(w.x - 2, y0, 4, height);
        c.beginPath();
        c.arc(w.x, w.fromBottom ? st.H - height : height, 5, 0, Math.PI * 2);
        c.fill();
        c.restore();
        continue;
      }
      const active = w.active;
      const left = w.x - w.width / 2;
      const right = left + w.width;
      // El hueco dibujado es el mismo que usa la colision (entities.js:2932).
      const gapLeft = w.gapX - w.width / 4;
      const gapRight = w.gapX + w.width / 4;
      const bandL = Math.max(0, gapLeft - left);
      const bandR = Math.max(0, right - gapRight);
      const frame = reduceMotionOn() ? 2 : Math.floor(st.time * 8) % 4;
      const contrast = highContrastOn();
      c.save();
      if (active) {
        c.globalAlpha = .8;
        const drawnL = drawTiledBeam3Slice(c, laserAtlas('wall'), frame, left, 0, bandL, st.H, 16);
        const drawnR = drawTiledBeam3Slice(c, laserAtlas('wall'), frame, gapRight, 0, bandR, st.H, 16);
        if (!drawnL || !drawnR) {
          c.fillStyle = '#c66c68';
          c.fillRect(left, 0, bandL, st.H);
          c.fillRect(gapRight, 0, bandR, st.H);
        }
      } else {
        // Aviso: railes en los bordes exactos de cada banda de dano.
        if (bandL > 0) drawLaserRails(c, left, bandL, frame, .8, st.H, contrast);
        if (bandR > 0) drawLaserRails(c, gapRight, bandR, frame, .8, st.H, contrast);
      }
      if (contrast) {
        c.globalAlpha = .9; c.strokeStyle = '#ffffff'; c.lineWidth = 1;
        c.strokeRect(left + .5, .5, Math.max(1, w.width - 1), st.H - 1);
        c.beginPath();
        c.moveTo(gapLeft, 0); c.lineTo(gapLeft, st.H);
        c.moveTo(gapRight, 0); c.lineTo(gapRight, st.H);
        c.stroke();
      }
      c.restore();
    }
  }

  function drawMultiplayerAuthority(c, st) {
    if (!st.multiplayerActive) return;
    const boss = st.boss ? null : (st.mpBoss || st.mpGuardian);
    if (boss) {
      const radius = 76;
      c.save();
      c.translate(boss.x, boss.y);
      c.globalAlpha = .9;
      c.fillStyle = boss.phase >= 3 ? '#c66c68' : '#78d8c2';
      c.shadowColor = c.fillStyle; c.shadowBlur = 20;
      c.beginPath(); c.arc(0, 0, radius, 0, Math.PI * 2); c.fill();
      c.shadowBlur = 0; c.fillStyle = '#111728';
      c.beginPath(); c.arc(0, 0, radius * .62, 0, Math.PI * 2); c.fill();
      c.strokeStyle = '#e8e2d2'; c.lineWidth = 3;
      c.beginPath(); c.arc(0, 0, radius * .44, 0, Math.PI * 2); c.stroke();
      c.restore();
      const ratio = Math.max(0, Math.min(1, boss.hp / Math.max(1, boss.maxHp)));
      c.fillStyle = 'rgba(17,23,40,.85)'; c.fillRect(boss.x - 120, boss.y - 108, 240, 8);
      c.fillStyle = boss.phase >= 3 ? '#c66c68' : '#78d8c2'; c.fillRect(boss.x - 120, boss.y - 108, 240 * ratio, 8);
      c.fillStyle = '#e8e2d2'; c.font = '11px Cascadia Mono, Consolas, monospace'; c.textAlign = 'center';
      c.fillText((boss.name || (st.mpBoss ? 'JEFE' : 'GUARDIÁN')) + ' / FASE ' + boss.phase, boss.x, boss.y - 118);
    }
    for (const hazard of st.mpHazards || []) {
      if (hazard.kind !== 'lane') continue;
      const laneW = st.W / 3;
      const x = Math.max(0, Math.min(2, hazard.lane || 0)) * laneW;
      c.save(); c.globalAlpha = hazard.state === 'active' ? .28 : .12;
      c.fillStyle = '#c66c68'; c.fillRect(x, 0, laneW, st.H);
      c.strokeStyle = '#e8e2d2'; c.setLineDash([8, 8]); c.strokeRect(x + 2, 2, laneW - 4, st.H - 4); c.setLineDash([]); c.restore();
    }
  }

  function drawWorld() {
    const st = state;
    const c = ctx;
    const nodeKey = nodeBackgroundKey(st.nodeIndex);
    if (st.bgNodeIndex !== st.nodeIndex || st.bgNodeKey !== nodeKey) buildBackground();
    if (st.bgCanvas) c.drawImage(st.bgCanvas, 0, 0, st.W, st.H);
    if (st.mode === 'playing' || st.mode === 'paused') drawCombatAtmosphere(c, st, nodeKey);
    if (st.bgFadeCanvas && st.bgFadeEnd > 0 && st.time < st.bgFadeEnd) {
      const fade = Math.max(0, Math.min(1, 1 - (st.time - st.bgFadeStart) / 1.2));
      if (fade > 0) {
        c.save();
        c.globalAlpha = fade;
        c.drawImage(st.bgFadeCanvas, 0, 0, st.W, st.H);
        c.restore();
      }
    }
    const nodeBg = nodeBackgroundFor(st.nodeIndex, nodeKey);
    drawNodeTexture(c, st, nodeBg);
    const nodeBoost = nodeBg.starSpeed || 1;
    const nebulaBoost = nodeBoost * (nodeBg.nebulaSpeed || 1);
    if (st.nebulaCanvas && glowQuality(st) > .5) {
      const drift = (st.time * ((NK.JUICE && NK.JUICE.nebulaSpeed) || 2) * nebulaBoost) % st.H;
      c.drawImage(st.nebulaCanvas, 0, -drift, st.W, st.H * 2);
      c.drawImage(st.nebulaCanvas, 0, st.H - drift, st.W, st.H * 2);
    }
    for (const star of st.stars) {
      const a = star.alpha * (nodeBg.starAlpha || 1) * (.55 + .45 * (.5 + .5 * Math.sin(st.time * (1 + star.z) + star.phase)));
      c.globalAlpha = a;
      c.fillStyle = star.color;
      const sy = (star.y + st.time * star.speed * nodeBoost) % st.H;
      c.fillRect(star.x, sy, star.z, star.z);
    }
    c.globalAlpha = 1;

    // Fondo reactivo modular, siempre bajo proyectiles, naves y avisos.
    if (NK.BGReactive && typeof NK.BGReactive.draw === 'function') NK.BGReactive.draw(c, st);

    // Decorado de profundidad: franjas laterales, pulso de fase, particulas
    // ambientales y recuerdos, siempre debajo de balas, naves y avisos.
    st.phasePulse = updateBossPhasePulse(st);
    drawNodeEdges(c, st, nodeBg, st.phasePulse);
    drawAmbientParticles(c, st, nodeBg, nodeKey);
    drawEnvironmentEvent(c, st, nodeBg, nodeKey);

    // Paso 7: ZONA NEGADA de ABISMO. El tercio que el genoma marca como tuyo
    // queda hostil; desde el Nodo 8 se enciende un segundo carril por pulsos.
    const denied = st.deniedZone;
    if (denied && denied.active && st.mode === 'playing') {
      const lanes = NK.director && typeof NK.director.deniedLanes === 'function'
        ? NK.director.deniedLanes() : [denied.lane];
      const laneW = st.W / 3;
      const pulse = .5 + .5 * Math.sin(st.time * 3.1);
      c.save();
      for (const lane of lanes) {
        const lx = Math.max(0, Math.min(2, Number(lane) || 0)) * laneW;
        c.fillStyle = 'rgba(198,108,104,' + (0.05 + 0.05 * pulse).toFixed(3) + ')';
        c.fillRect(lx, 0, laneW, st.H);
        c.strokeStyle = 'rgba(198,108,104,' + (0.16 + 0.12 * pulse).toFixed(3) + ')';
        c.lineWidth = 1.5;
        c.beginPath(); c.moveTo(lx, 0); c.lineTo(lx, st.H); c.stroke();
        c.beginPath(); c.moveTo(lx + laneW, 0); c.lineTo(lx + laneW, st.H); c.stroke();
      }
      c.restore();
    }

    // Un cometa cruza la camara de vez en cuando: es la senal de otro sector
    // pasando por el hueco de terraformacion. Va por detras de la quinta camara.
    const cometCycle = 24;
    const cometT = st.time % cometCycle;
    if (cometT < 3.4) {
      const p = cometT / 3.4;
      const cx = -180 + p * (st.W + 360);
      const cy = st.H * (0.22 + 0.3 * Math.sin(p * 2.1)) - 40;
      const len = 150 * (1 - p * 0.35);
      c.save();
      c.globalAlpha = Math.sin(p * Math.PI) * 0.55;
      const tail = c.createLinearGradient(cx, cy, cx - len, cy + len * 0.32);
      tail.addColorStop(0, 'rgba(232,226,210,.9)');
      tail.addColorStop(0.35, 'rgba(198,108,104,.35)');
      tail.addColorStop(1, 'rgba(120,216,194,0)');
      c.strokeStyle = tail;
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(cx, cy);
      c.lineTo(cx - len, cy + len * 0.32);
      c.stroke();
      c.globalAlpha = Math.sin(p * Math.PI) * 0.9;
      c.fillStyle = '#e8e2d2';
      c.fillRect(cx - 2, cy - 2, 4, 4);
      c.restore();
    }

    // Las paredes de la quinta camara muestran el desgaste acumulado de la incursion.
    const chamberWear = Math.max(0, Math.min(1, (st.nodeIndex || 0) / (NK.BOSSES.length - 1)));
    if (chamberWear > 0) {
      c.save(); c.globalAlpha = .05 + chamberWear * .15; c.strokeStyle = chamberWear > .58 ? '#a84e58' : '#49364b'; c.lineWidth = 2 + chamberWear * 2; c.lineCap = 'square';
      for (const side of [-1, 1]) {
        const edge = side < 0 ? 14 : st.W - 14;
        c.beginPath(); c.moveTo(edge, st.H * .16); c.lineTo(edge + side * 22, st.H * .24); c.lineTo(edge + side * 15, st.H * .35); c.lineTo(edge + side * 38, st.H * .43); c.stroke();
        c.beginPath(); c.moveTo(edge, st.H * .62); c.lineTo(edge + side * 18, st.H * .69); c.lineTo(edge + side * 11, st.H * .81); c.lineTo(edge + side * 31, st.H * .9); c.stroke();
        if (chamberWear > .35) { c.fillStyle = '#78d8c2'; c.globalAlpha = .06 + chamberWear * .08; c.fillRect(edge + side * 24, Math.round(st.H * .44), 3, 3); c.fillRect(edge + side * 18, Math.round(st.H * .72), 3, 3); c.globalAlpha = .05 + chamberWear * .15; }
      }
      c.restore();
    }

    for (const beam of st.beams) {
      const progress = beam.life / beam.maxLife;
      c.save(); c.globalAlpha = .15 + progress * .45; c.fillStyle = beam.color || '#78d8c2';
      c.fillRect(beam.x - beam.width / 2, 0, beam.width, st.H); c.restore();
    }
    drawBossWalls(c, st);
    drawSpiralSeam(c, st);
    // Cicatrices termicas: mismo dato que hace dano, ahora visible.
    for (const scar of st.bossScars) {
      if (scar.cooling && ((st.time * 24) | 0) % 2) continue;
      const total = Math.max(.01, scar.until - scar.born);
      const progress = Math.max(0, Math.min(.999, (st.time - scar.born) / total));
      const frame = reduceMotionOn() ? 1 : Math.min(3, Math.floor(progress * 4));
      const x = scar.x - scar.halfWidth;
      const width = Math.max(2, scar.halfWidth * 2);
      c.save();
      c.globalAlpha = scar.cooling ? .32 : .85 - progress * .45;
      const drawn = drawTiledBeam3Slice(c, laserAtlas('scar'), frame, x, 0, width, st.H, 8);
      if (!drawn) {
        c.globalAlpha = .25;
        c.fillStyle = progress > .6 ? '#7a6a62' : '#a84e58';
        c.fillRect(x, 0, width, st.H);
      }
      if (highContrastOn()) {
        c.globalAlpha = .9; c.strokeStyle = '#ffffff'; c.lineWidth = 1;
        c.strokeRect(x + .5, .5, width - 1, st.H - 1);
      }
      c.restore();
    }
    for (const beam of st.bossBeams) drawBossBeamSprite(c, beam, st, 1);
    // CALIBRACION: primero las zonas seguras (menta translucida), luego las
    // lineas. El color codifica la funcion: menta = seguro, coral = dispara,
    // gris discontinuo = senuelo.
    for (const line of st.calibrationLines) {
      if (line.willFire || line.time >= line.charge) continue;
      const safeAngle = Math.atan2(line.endY - line.y, line.endX - line.x);
      c.save();
      c.translate(line.x, line.y);
      c.rotate(safeAngle - Math.PI / 2);
      const bandWidth = Math.max(66, line.width * 5);
      const gradient = c.createLinearGradient(0, 0, 0, line.length);
      gradient.addColorStop(0, 'rgba(120,216,194,0)');
      gradient.addColorStop(.22, 'rgba(120,216,194,.14)');
      gradient.addColorStop(.82, 'rgba(120,216,194,.24)');
      gradient.addColorStop(1, 'rgba(120,216,194,.05)');
      c.fillStyle = gradient;
      c.fillRect(-bandWidth / 2, 0, bandWidth, line.length);
      // Bordes discontinuos: la zona segura se lee como un carril, no como un
      // resplandor accidental. En alto contraste se refuerza con patron y etiqueta.
      const hc = highContrastOn();
      c.globalAlpha = hc ? .92 : .30;
      c.strokeStyle = hc ? '#e8e2d2' : '#78d8c2';
      c.lineWidth = hc ? 2.5 : 1.5;
      c.setLineDash(hc ? [10, 6] : [7, 9]);
      c.beginPath();
      c.moveTo(-bandWidth / 2, 0); c.lineTo(-bandWidth / 2, line.length);
      c.moveTo(bandWidth / 2, 0); c.lineTo(bandWidth / 2, line.length);
      c.stroke();
      if (hc) {
        c.globalAlpha = .24;
        c.lineWidth = 1;
        c.setLineDash([4, 14]);
        c.beginPath();
        for (let hy = 24; hy < line.length - 12; hy += 44) {
          c.moveTo(-bandWidth / 2 + 6, hy); c.lineTo(bandWidth / 2 - 6, hy - 14);
        }
        c.stroke();
      }
      c.setLineDash([]);
      const cy = Math.min(line.length - 26, (state.H || 720) * .72);
      c.globalAlpha = hc ? 1 : .85;
      c.strokeStyle = hc ? '#e8e2d2' : '#78d8c2';
      c.lineWidth = 3;
      c.beginPath(); c.moveTo(-12, cy + 10); c.lineTo(0, cy); c.lineTo(12, cy + 10); c.stroke();
      if (hc) {
        c.fillStyle = 'rgba(8,13,26,.88)';
        c.fillRect(-34, cy + 14, 68, 18);
      }
      c.font = 'bold 11px Cascadia Mono, Consolas, monospace';
      c.textAlign = 'center';
      c.fillStyle = hc ? '#78d8c2' : '#78d8c2';
      c.fillText('SEGURO', 0, cy + 28);
      c.restore();
    }
    for (const line of st.calibrationLines) {
      const charging = line.time < line.charge;
      const firing = line.time >= line.charge && line.time <= line.charge + line.active && line.willFire;
      const progress = line.time / line.life;
      // La linea real se separa del disparo: 0,45 s de ventana real.
      const marked = charging && line.willFire && (line.charge - line.time) <= CALIBRATION_MARK;
      const reduce = reduceMotionOn();
      const reduceFlash = reducedFlashOn();
      const frame = reduce ? 1 : Math.min(3, Math.floor(line.time / 0.07) % 4);
      const blink = reduceFlash ? .45 : Math.abs(Math.sin(line.time * (marked ? 34 : 10)));
      const alpha = firing ? .95
        : marked ? .70 + .28 * blink
        : charging ? (line.willFire ? .40 + .20 * blink : .12)
        : Math.max(0, 1 - progress) * .22;
      const angle = Math.atan2(line.endY - line.y, line.endX - line.x);
      c.save();
      c.translate(line.x, line.y);
      c.rotate(angle - Math.PI / 2); // el eje Y local sigue la linea
      c.globalAlpha = alpha;
      if (!line.willFire) {
        // Senuelo: discontinuo y apagado, nunca confundible con el disparo.
        c.setLineDash([5, 9]);
        c.strokeStyle = '#6f8791';
        c.lineWidth = 1.5;
        c.beginPath(); c.moveTo(0, 0); c.lineTo(0, line.length); c.stroke();
        c.setLineDash([]);
      } else {
        const drawn = drawTiledBeam3Slice(c, laserAtlas('thin'), frame,
          -line.width / 2, 0, line.width, line.length, 4);
        if (!drawn) {
          c.strokeStyle = firing || marked ? '#ff5a5a' : '#c66c68';
          c.lineWidth = firing ? line.width + 3 : marked ? 7 : 2.5;
          c.beginPath(); c.moveTo(0, 0); c.lineTo(0, line.length); c.stroke();
        }
        // Tinte coral desde el inicio del aviso: la linea peligrosa nunca se
        // confunde con la menta segura. Al final de la carga parpadea rapido.
        c.globalAlpha = firing ? .62 : marked ? .34 + .34 * blink : .16 + .10 * blink;
        c.fillStyle = '#ff5a5a';
        c.fillRect(-line.width * .5, 0, line.width, line.length);
      }
      if (highContrastOn()) {
        c.globalAlpha = alpha;
        c.strokeStyle = '#ffffff'; c.lineWidth = 1.5;
        c.strokeRect(-line.width / 2 + .5, .5, Math.max(1, line.width - 1), line.length - 1);
        if (line.willFire && charging) {
          c.setLineDash([]);
          c.globalAlpha = .95;
          const dy = Math.min(line.length - 26, (state.H || 720) * .64);
          c.fillStyle = 'rgba(8,13,26,.9)';
          c.fillRect(-34, dy - 12, 68, 18);
          c.strokeStyle = '#a84e58';
          c.lineWidth = 1.5;
          c.strokeRect(-34, dy - 12, 68, 18);
          c.fillStyle = '#e8e2d2';
          c.font = 'bold 10px Cascadia Mono, Consolas, monospace';
          c.textAlign = 'center';
          c.fillText('PELIGRO', 0, dy + 1);
        }
      }
      c.restore();
      if (charging && line.willFire) {
        // Nodo que viaja: lectura del aviso sin tapar la linea.
        const t = (line.time % line.charge) / line.charge;
        c.save();
        c.globalAlpha = .7;
        c.fillStyle = '#ff5a5a';
        c.beginPath();
        c.arc(line.x + Math.cos(line.angle) * line.length * t,
          line.y + Math.sin(line.angle) * line.length * t, 4, 0, Math.PI * 2);
        c.fill();
        c.restore();
      }
    }
    for (const mark of st.signalMarks) {
      // La marca real pasa a cobre en el ultimo instante: ese es el aviso.
      const left = mark.warn - mark.t;
      const real = mark.real;
      const imminent = real && left <= 0.45;
      c.save();
      c.globalAlpha = imminent ? .9 : .42;
      c.strokeStyle = imminent ? '#ad7150' : '#9ca9b4';
      c.lineWidth = imminent ? 3 : 1.5;
      c.setLineDash(imminent ? [] : [6, 6]);
      c.beginPath();
      c.ellipse(mark.x, mark.y, mark.r, mark.r * 0.42, 0, 0, Math.PI * 2);
      c.stroke();
      c.setLineDash([]);
      if (imminent) {
        c.globalAlpha = .5;
        c.fillStyle = '#c66c68';
        c.beginPath();
        c.ellipse(mark.x, mark.y, mark.r * .5, mark.r * .21, 0, 0, Math.PI * 2);
        c.fill();
      }
      c.restore();
    }
    for (const cyst of st.bossCysts) {
      if (!cyst.alive) continue;
      // El panel se contrae mientras espera: la eclosion se lee sin texto.
      const total = cyst.hatchTotal || 3.0;
      const left = Math.max(0, cyst.hatch);
      const tension = 1 - left / total;
      const pulse = Math.abs(Math.sin(st.time * (3 + tension * 7))) * (0.12 + tension * 0.22);
      const radius = cyst.r * (1 - tension * 0.34) + pulse * 6;
      c.save();
      c.translate(cyst.x, cyst.y);
      c.globalAlpha = 0.7 + tension * 0.3;
      c.fillStyle = tension > .72 ? '#e8e2d2' : '#c66c68';
      c.beginPath();
      c.arc(0, 0, radius, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = '#ad7150';
      c.lineWidth = 2;
      c.stroke();
      c.beginPath();
      c.arc(0, 0, radius * 0.42, 0, Math.PI * 2);
      c.fillStyle = tension > .85 ? '#c66c68' : '#e8e2d2';
      c.fill();
      c.restore();
    }
    for (const rock of st.bossRocks) {
      // Rocas de escoria: atlas hazards-destructible, fila 0.
      // col 0 intacta, col 2 critica (aviso 0.4 s), col 3 destruida.
      const size = rock.r * 2;
      const cell = rock.destroyed ? 3 : (rock.expiring ? 2 : 0);
      const drawn = drawUniversalAtlasCell(c, 'hazards-destructible', cell, 0,
        rock.x - size / 2, rock.y - size / 2, size, rock.expiring ? 1 : 0.95, 0);
      if (drawn) continue;
      c.save();
      c.translate(rock.x, rock.y);
      c.globalAlpha = 0.9;
      c.fillStyle = rock.expiring ? '#c66c68' : '#ad7150';
      c.beginPath();
      c.arc(0, 0, rock.r, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = '#e8e2d2';
      c.lineWidth = 1;
      c.stroke();
      c.restore();
    }
    for (const h of st.bossHooks) {
      c.save();
      c.globalAlpha = h.active ? 0.9 : 0.45;
      c.strokeStyle = h.active ? '#d19a62' : '#a99a68';
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(h.x, h.y);
      c.lineTo(h.active ? h.tx : h.x, h.active ? h.ty : h.y);
      c.stroke();
      c.beginPath();
      c.arc(h.x, h.y, h.r, 0, Math.PI * 2);
      c.fillStyle = h.active ? '#d19a62' : '#a99a68';
      c.fill();
      c.restore();
    }
    for (const t of st.bossTentacles) {
      const warning = t.t < 0;
      const progress = Math.min(1, Math.max(0, t.t) / 2.5);
      const side = t.side;
      const x = side < 0 ? 40 : st.W - 40;
      const y = st.H * 0.3 + Math.sin(progress * Math.PI) * 60;
      const radius = 110 * (1 - progress * 0.4);
      c.save();
      c.translate(x, y);
      c.rotate(st.time * 2);
      c.globalAlpha = warning ? 0.3 + 0.2 * Math.sin(st.time * 12) : 0.6;
      c.strokeStyle = '#c66c68';
      c.lineWidth = warning ? 4 : 6;
      if (warning) c.setLineDash([10, 8]);
      c.beginPath();
      c.ellipse(0, 0, radius, radius * 0.5, 0, 0, Math.PI * 2);
      c.stroke();
      c.setLineDash([]);
      c.restore();
    }
    for (const wave of st.shockwaves) {
      const alpha = Math.max(0, wave.life / wave.maxLife);
      c.save(); c.globalAlpha = alpha; c.strokeStyle = wave.color || '#78d8c2'; c.lineWidth = 3 * alpha + 1;
      c.beginPath(); c.arc(wave.x, wave.y, wave.r || wave.radius || 0, 0, Math.PI * 2); c.stroke(); c.restore();
    }
    for (const sing of st.singularities) {
      c.save(); c.translate(sing.x, sing.y); c.rotate(st.time * 1.3);
      c.strokeStyle = '#bc675899'; c.lineWidth = 2; c.shadowColor = '#bc6758'; c.shadowBlur = 8;
      c.beginPath(); c.ellipse(0, 0, sing.radius, sing.radius * .45, 0, 0, Math.PI * 2); c.stroke();
      c.rotate(Math.PI / 2); c.beginPath(); c.ellipse(0, 0, sing.radius * .74, sing.radius * .35, 0, 0, Math.PI * 2); c.stroke();
      c.fillStyle = '#080d1a'; c.beginPath(); c.arc(0, 0, Math.max(5, sing.radius * .18), 0, Math.PI * 2); c.fill(); c.restore();
    }
    for (const arc of st.arcs) {
      c.save(); c.globalAlpha = Math.max(0, arc.life / arc.maxLife); c.strokeStyle = arc.color; c.lineWidth = 2;
      c.beginPath(); c.moveTo(arc.x1, arc.y1); c.lineTo(arc.x2, arc.y2); c.stroke(); c.restore();
    }
    const combatAtlas = SPRITE_ATLASES.combat;
    const powerOrder = NK.POWERUP_ORDER || [];
    for (const power of st.powerups) {
      if (power.relicKey && NK.RELICS && NK.RELICS[power.relicKey]) {
        const relic = NK.RELICS[power.relicKey];
        const relicAtlas = ensureSpriteAtlas('ui-node-relics');
        c.save(); c.translate(Math.round(power.x), Math.round(power.y + Math.sin(power.t * 3) * 2));
        c.fillStyle = 'rgba(8,13,26,.82)'; c.beginPath(); c.arc(0, 0, 21, 0, Math.PI * 2); c.fill();
        c.strokeStyle = relic.color; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, 20, 0, Math.PI * 2); c.stroke();
        if (!drawAtlasCell(c, relicAtlas, 10, 1, relic.frame, 0, -18, -18, 36, 36)) {
          c.fillStyle = relic.color; c.font = 'bold 14px Cascadia Mono, Consolas, monospace'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(relic.boss), 0, 1);
        }
        c.restore();
        continue;
      }
      const def = NK.POWERUPS[power.type] || {};
      const color = def.color || '#78d8c2';
      c.save(); c.translate(Math.round(power.x), Math.round(power.y + Math.sin(power.t * 3) * 2));
      // Base: capsula dorada para injertos de jefe, circulo oscuro si no.
      if (power.graft && drawAtlasCell(c, SPRITE_ATLASES['fx-graft-phase'], 2, 1,
          Math.floor((power.t || 0) * 2.5) % 2, 0, -16, -16, 32, 32)) {
        // la capsula ya incluye su propio fondo
      } else {
        c.fillStyle = 'rgba(8,13,26,.62)';
        c.beginPath(); c.arc(0, 0, 16, 0, Math.PI * 2); c.fill();
      }
      const index = power.unstableGraft ? -1 : powerOrder.indexOf(power.type);
      let iconAtlas = null, iconCol = 0, iconRow = 0;
      if (index >= 0 && index < 16) {
        iconAtlas = SPRITE_ATLASES['ui-powers-1'];
        iconCol = index % 4;
        iconRow = Math.floor(index / 4);
      } else if (index >= 16) {
        iconAtlas = SPRITE_ATLASES['ui-powers-2'];
        const local = index - 16;
        iconCol = local % 4;
        iconRow = Math.floor(local / 4);
      }
      let drawn = !power.unstableGraft && drawAtlasCell(c, iconAtlas, 4, 4, iconCol, iconRow, -16, -16, 32, 32);
      if (!drawn && !power.unstableGraft) {
        const pickupCell = power.type === 'life' || power.type === 'repair' ? 1 : power.type === 'drone' || power.type === 'brood' ? 3 : 2;
        drawn = drawAtlasCell(c, combatAtlas, 4, 4, pickupCell, 3, -14, -14, 28, 28);
      }
      if (!drawn) {
        c.fillStyle = '#171e30'; c.fillRect(-9, -6, 18, 12); c.fillRect(-6, -9, 12, 18);
        c.fillStyle = color; c.fillRect(-7, -5, 14, 10); c.fillRect(-5, -7, 10, 14);
        c.fillStyle = '#111728'; c.fillRect(-4, -4, 8, 8);
        c.fillStyle = '#e8e2d2'; c.font = 'bold 8px Cascadia Mono, Consolas, monospace'; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText(String(def.glyph || '?').slice(0, 1), 0, 1);
      }
      c.restore();
    }
    // Flecha de borde hacia el injerto mas cercano cuando esta lejos de la nave.
    if (st.player && st.powerups && st.powerups.length) {
      let nearest = null, bestD2 = Infinity;
      for (const p of st.powerups) {
        const d2 = U.dist2(st.player.x, st.player.y, p.x, p.y);
        if (d2 < bestD2) { bestD2 = d2; nearest = p; }
      }
      if (nearest && bestD2 > 260 * 260) {
        const dx = nearest.x - st.player.x, dy = nearest.y - st.player.y;
        const dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : (dy > 0 ? 2 : 0);
        const ax = dir === 1 ? st.W - 36 : dir === 3 ? 10 : st.W / 2 - 12;
        const ay = dir === 0 ? 46 : dir === 2 ? st.H - 36 : st.H / 2 - 12;
        drawAtlasCell(c, SPRITE_ATLASES['ui-power-edge-arrow'], 4, 1, dir, 0, ax, ay, 24, 24, .95);
      }
    }
    const hc = document.body && document.body.classList && typeof document.body.classList.contains === 'function' && document.body.classList.contains('high-contrast');
    const a11y = (NK.save && NK.save.data && NK.save.data.settings) || {};
    const cbMode = !!a11y.colorblind;
    const isAbyss = !!(st.diff && st.diff.key === 'maximo');
    const enemyAlpha = Math.max(.35, Math.min(1, Number(a11y.enemyBulletOpacity) || 1));
    drawTelemetryPulses(c, st);
    for (const b of st.enemyBullets) {
      c.save();
      c.globalAlpha *= enemyAlpha;
      c.fillStyle = cbMode ? (b.homing ? '#ff8a1f' : '#ffc233') : (b.color || (b.tone === 3 ? '#c66c68' : b.tone === 2 ? '#78d8c2' : '#e8e2d2'));
      const size = b.r || 4;
      const speed = Math.hypot(b.vx || 0, b.vy || 0);
      const q = glowQuality(st);
      const stretch = 1 + ((NK.JUICE && NK.JUICE.trailStretch) || 2.2) * Math.min(1, speed / 260) * q;
      queueGlow(b.x - (b.vx || 0) * .012, b.y - (b.vy || 0) * .012, size * 5,
        ((NK.JUICE && NK.JUICE.trailAlpha) || .30) * q, stretch, Math.atan2(b.vy || 0, b.vx || 0));
      // Alto contraste: aro blanco para distinguir la bala del fondo.
      if (hc) {
        c.strokeStyle = '#ffffff';
        c.lineWidth = 1.6;
        c.beginPath();
        c.arc(b.x, b.y, size + 1.5, 0, Math.PI * 2);
        c.stroke();
      }
      // CAPSULA: el aviso crece mientras corre splitAt; el aro marca el tiempo.
      if (b.capsule) {
        const total = Math.max(.01, b.splitTotal || b.splitAt || 1.1);
        const charge = 1 - Math.max(0, b.splitAt || 0) / total;
        c.save();
        c.strokeStyle = '#e8e2d2'; c.lineWidth = 1.8;
        c.globalAlpha = .45 + .35 * Math.sin(charge * Math.PI);
        c.beginPath(); c.arc(b.x, b.y, size + 4 + charge * 6, 0, Math.PI * 2); c.stroke();
        c.globalAlpha = .85; c.strokeStyle = '#c8bda9';
        c.beginPath(); c.arc(b.x, b.y, size + 2, -Math.PI / 2, -Math.PI / 2 + charge * Math.PI * 2); c.stroke();
        c.restore();
      }
      // FOCO: los proyectiles cercanos se iluminan. Concentrarse es mirar de cerca.
      if (st.focus && st.player) {
        const fd = Math.hypot(b.x - st.player.x, b.y - st.player.y);
        if (fd < 160) {
          c.save();
          c.globalAlpha = .55 * (1 - fd / 160);
          c.strokeStyle = '#d19a62';
          c.lineWidth = 1.4;
          c.beginPath();
          c.arc(b.x, b.y, size * 2, 0, Math.PI * 2);
          c.stroke();
          c.restore();
        }
      }
      // Estela: un proyectil rapido se lee como una linea, no como un punto.
      if (speed > 300) {
        const k = Math.min(.05, 18 / speed);
        c.save();
        c.globalAlpha = .3;
        c.strokeStyle = cbMode ? '#ffc233' : (b.color || (b.tone === 3 ? '#c66c68' : b.tone === 2 ? '#78d8c2' : '#e8e2d2'));
        c.lineWidth = Math.max(1.5, size * .65);
        c.beginPath();
        c.moveTo(b.x, b.y);
        c.lineTo(b.x - (b.vx || 0) * k, b.y - (b.vy || 0) * k);
        c.stroke();
        c.restore();
      }
      const procSprite = getProjectileSprite(b, isAbyss);
      if (procSprite) {
        // Dibujo procedural desde cache offscreen (0 alocaciones/frame); hitbox = b.r.
        const psize = Math.max(14, size * 4.2);
        c.translate(b.x, b.y);
        if (b.homing || (b.family && PROJECTILE_ROTATING.has(b.family))) {
          c.rotate(Math.atan2(b.vy || 0, b.vx || 0));
        }
        c.drawImage(procSprite, -psize / 2, -psize / 2, psize, psize);
      } else if (b.homing) {
        c.translate(b.x, b.y); c.rotate(Math.atan2(b.vy, b.vx));
        c.fillRect(-size * 1.5, -size * .65, size * 3, size * 1.3);
      } else {
        c.fillRect(Math.round(b.x - size), Math.round(b.y - size), Math.ceil(size * 2), Math.ceil(size * 2));
      }
      // Nucleo legible del danmaku core (refuerzo sobre daltonismo o balas core).
      if (b.core && cbMode) {
        c.fillStyle = '#fff1c9';
        c.beginPath();
        c.arc(0, 0, Math.max(1.2, size * 0.44), 0, Math.PI * 2);
        c.fill();
      }
      c.restore();
    }
    for (const b of st.bullets) {
      const playerCell = b.homing ? 3 : b.pierce > 0 ? 2 : b.wide ? 1 : 0;
      const size = Math.max(12, (b.r || 3) * 4.2);
      const q = glowQuality(st);
      const bspeed = Math.hypot(b.vx || 0, b.vy || 0);
      const bstretch = 1 + ((NK.JUICE && NK.JUICE.trailStretch) || 2.2) * Math.min(1, bspeed / 420) * q;
      queueGlow(b.x - (b.vx || 0) * .016, b.y - (b.vy || 0) * .016, size * 1.6,
        ((NK.JUICE && NK.JUICE.trailAlpha) || .30) * q, bstretch, Math.atan2(b.vy || 0, b.vx || 0));
      if (combatAtlas.complete && combatAtlas.naturalWidth) {
        c.save(); c.translate(b.x, b.y); c.rotate(Math.atan2(b.vy, b.vx));
        drawAtlasCell(c, combatAtlas, 4, 4, playerCell, 0, -size / 2, -size / 2, size, size); c.restore();
      } else {
        c.save(); c.fillStyle = b.color || (st.ship ? st.ship.color : '#78d8c2'); c.shadowColor = c.fillStyle; c.shadowBlur = 8;
        c.beginPath(); c.ellipse(b.x, b.y, Math.max(2, b.r || 3), Math.max(4, (b.r || 3) * 2), 0, 0, Math.PI * 2); c.fill(); c.restore();
      }
    }
    if (st.effects) for (const fx of st.effects) if (fx.layer === 'back') drawSpriteEffect(c, fx);
    for (const enemy of st.enemies) drawEnemy(enemy);
    drawMiniBoss(st.miniboss);
    drawEchoProjection(st.echoActor);
    if (st.boss && st.boss.entering) drawBossEntranceFx(c, st.boss);
    drawBoss(st.boss);
    if (st.miniboss && st.miniboss.danmaku && NK.DanmakuCore) {
      NK.DanmakuCore.drawTelegraphs(c, st.miniboss.danmaku.telegraphs, NK.DanmakuCore.tint(!!(st.diff && st.diff.key === 'maximo')));
    }
    if (st.boss && st.boss.danmaku && NK.DanmakuCore) {
      NK.DanmakuCore.drawTelegraphs(c, st.boss.danmaku.telegraphs, NK.DanmakuCore.tint(!!(st.diff && st.diff.key === 'maximo')));
    }
    if (st.boss && st.boss.danmaku && st.boss.danmaku.cancerbero && st.boss.danmaku.turrets) {
      const dm = st.boss.danmaku;
      const abyss = !!(st.diff && st.diff.key === 'maximo');
      const turrets = dm.turrets;
      const tw = 16;
      const th = 22;
      c.save();
      for (let i = 0; i < 3; i++) {
        const t = turrets[i];
        c.fillStyle = t.cooling && !t.lit ? (abyss ? '#2b1622' : '#1b2436') : (abyss ? '#5f2745' : '#2e3e5c');
        c.fillRect(t.x - tw * 0.5, t.y - th * 0.5, tw, th);
        c.strokeStyle = abyss ? '#8a8f98' : '#9aa4b2';
        c.lineWidth = 1.5;
        c.strokeRect(t.x - tw * 0.5, t.y - th * 0.5, tw, th);
        if (t.lit) {
          c.fillStyle = '#e8e2d2';
          c.fillRect(t.x - 2, t.y - th * 0.35, 4, th * 0.7);
        }
      }
      c.restore();
    }
    if (st.boss && st.boss.danmaku && st.boss.danmaku.oraculo) {
      const dm = st.boss.danmaku;
      const abyss = !!(st.diff && st.diff.key === 'maximo');
      const ox = dm.origin.x;
      const oy = dm.origin.y;
      c.save();
      c.strokeStyle = abyss ? '#8e1f3a' : '#78d8c2';
      c.fillStyle = '#e8e2d2';
      c.lineWidth = 1.8;
      c.font = 'bold 11px Cascadia Mono, Consolas, monospace';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      if (dm.marker && dm.marker.active) {
        const mx = dm.marker.x;
        const my = dm.marker.y;
        c.beginPath(); c.moveTo(ox, oy); c.lineTo(mx, my); c.globalAlpha = 0.25; c.stroke();
        c.globalAlpha = 0.9;
        c.beginPath();
        if (dm.marker.mode === -1) {
          c.moveTo(mx, my - 13); c.lineTo(mx + 13, my); c.lineTo(mx, my + 13); c.lineTo(mx - 13, my); c.closePath();
        } else {
          c.arc(mx, my, 12, 0, Math.PI * 2);
        }
        c.stroke();
      }
      if (dm.sigPoints) {
        for (let i = 0; i < 3; i++) {
          const pt = dm.sigPoints[i];
          if (!pt.active) continue;
          c.beginPath(); c.moveTo(ox, oy); c.lineTo(pt.x, pt.y); c.globalAlpha = 0.22; c.stroke();
          c.globalAlpha = 0.95;
          c.beginPath();
          if (pt.mode === -1) {
            c.moveTo(pt.x, pt.y - 14); c.lineTo(pt.x + 14, pt.y); c.lineTo(pt.x, pt.y + 14); c.lineTo(pt.x - 14, pt.y); c.closePath();
          } else {
            c.arc(pt.x, pt.y, 13, 0, Math.PI * 2);
          }
          c.stroke();
          c.fillText(pt.label, pt.x, pt.y);
        }
      }
      c.restore();
    }
    // FORJA: el haz hiere en toda la altura, tambien detras del sprite. Se
    // repinta encima del organo para que nunca parezca decorativo.
    if (st.boss && st.boss.def && st.boss.def.id === 7) {
      for (const beam of st.bossBeams) {
        const active = beam.time >= beam.charge && beam.time <= beam.charge + beam.active;
        if (!active) continue;
        drawBossBeamSprite(c, beam, st, .38);
        c.save();
        c.globalAlpha = .9;
        c.fillStyle = '#fff8ea';
        c.fillRect(beam.x - 1, 0, 2, st.H);
        c.restore();
      }
    }
    drawMultiplayerAuthority(c, st);
    if (st.boss && st.boss.weakPoint && !st.boss.partBroken) {
      const part = st.boss.weakPoint;
      const wx = st.boss.x + part.x * st.boss.r;
      const wy = st.boss.y + part.y * st.boss.r;
      const rs = Math.max(28, part.radius * st.boss.r * 2);
      drawAtlasCell(c, SPRITE_ATLASES['ui-weakpoint-reticle'], 2, 1,
        Math.floor(st.time * 4) % 2, 0, wx - rs / 2, wy - rs / 2, rs, rs, .9);
    }
    if (st.buffs.decoy > 0) {
      for (const echo of [st.decoy, st.decoyTwin]) {
        if (!echo || echo.life <= 0) continue;
        c.save(); c.globalAlpha = .25 + .2 * Math.sin(st.time * 12); c.strokeStyle = '#b8a58a'; c.setLineDash([4, 5]); c.lineWidth = 2;
        c.beginPath(); c.arc(echo.x, echo.y, 23, 0, Math.PI * 2); c.stroke(); c.setLineDash([]);
        drawShip(echo.x, echo.y, st.player ? st.player.r : 14, '#b8a58a', '#b8a58a', 0, .7, st.ship.key); c.restore();
      }
    }
    for (const part of st.particles) {
      if (!part.active) continue;
      const alpha = Math.max(0, part.life / part.max);
      c.save();
      if (part.kind === 1) {
        c.globalAlpha = alpha;
        c.translate(part.x, part.y); c.rotate(part.rot || 0);
        c.fillStyle = part.color;
        c.fillRect(-part.size, -part.size * 0.5, part.size * 2, part.size);
      } else {
        c.globalAlpha = part.kind === 2 ? alpha * 0.5 : alpha;
        if (part.flashFrames > 0) {
          queueGlow(part.x, part.y, part.size * 5, 0.55 * alpha * glowQuality(st));
        }
        if (part.spriteCell != null && drawAtlasCell(c, combatAtlas, 4, 4, part.spriteCell, 2, part.x - part.size * 2, part.y - part.size * 2, part.size * 4, part.size * 4)) {
          // Destello pixelado de impacto.
        } else {
          c.fillStyle = part.color; c.beginPath(); c.arc(part.x, part.y, Math.max(.6, part.size), 0, Math.PI * 2); c.fill();
        }
      }
      c.restore();
    }
    if (st.effects) for (const fx of st.effects) if (fx.layer !== 'back') drawSpriteEffect(c, fx);
    for (const text of st.texts) {
      const alpha = Math.max(0, text.life / text.max);
      c.save(); c.globalAlpha = alpha; c.textAlign = 'center'; c.textBaseline = 'middle';
      if (text.kind === 'score') {
        const age = text.age || 0;
        const pop = 1 + .32 * Math.max(0, 1 - age / .24);
        c.translate(text.x, text.y); c.scale(pop, pop);
        const value = Number(String(text.text).replace(/\D/g, ''));
        c.font = 'bold ' + (value >= 1000 ? 25 : value >= 250 ? 22 : 20) + 'px Cascadia Mono, Consolas, monospace';
        c.lineWidth = 5; c.lineJoin = 'round'; c.strokeStyle = 'rgba(5,8,18,.96)'; c.strokeText(text.text, 0, 1);
        c.shadowColor = text.color || '#35f6ff'; c.shadowBlur = 18;
        c.fillStyle = text.color || '#35f6ff'; c.fillText(text.text, 0, 1);
        c.shadowBlur = 4; c.fillStyle = '#ffffff'; c.globalAlpha *= .74; c.fillText(text.text, 0, 0);
      } else {
        c.fillStyle = text.color || '#e8e2d2'; c.font = '11px Cascadia Mono, Consolas, monospace'; c.fillText(text.text, text.x, text.y);
      }
      c.restore();
    }
    if (st.player && Array.isArray(st.player) && st.player.length > 1 && (st.mode === 'playing' || st.mode === 'paused')) {
      const squadRing = SPRITE_ATLASES['coop-squad-ring'];
      const fallenBeacon = SPRITE_ATLASES['coop-beacon-fallen'];
      for (const remote of st.player.slice(1)) {
        if (!remote) continue;
        if (remote.alive === false) {
          if (fallenBeacon && fallenBeacon.complete && fallenBeacon.naturalWidth && fallenBeacon.__krakenDecoded !== false) {
            c.save(); c.globalAlpha = .72 + .22 * Math.sin(st.time * 6);
            c.drawImage(fallenBeacon, remote.x - 20, remote.y - 20, 40, 40);
            c.restore();
          }
          continue;
        }
        if (squadRing && squadRing.complete && squadRing.naturalWidth && squadRing.__krakenDecoded !== false) {
          c.save(); c.globalAlpha = .42;
          c.drawImage(squadRing, remote.x - 24, remote.y - 24, 48, 48);
          c.restore();
        }
        const remoteShip = NK.SHIPS[remote.shipKey] || NK.SHIPS.vega;
        drawPilotWake(c, remote);
        drawPilotShip(c, remote, remoteShip.color || '#78d8c2', remoteShip.color2 || '#d19a62', remoteShip.scale || .86, remoteShip.key);
        if (remote.shield > 0) {
          c.save(); c.strokeStyle = '#78d8c2'; c.globalAlpha = .55; c.lineWidth = 1.5;
          c.beginPath(); c.arc(remote.x, remote.y, (remote.r || 14) + 8, 0, Math.PI * 2); c.stroke(); c.restore();
        }
      }
    }
    if (st.player && (st.mode === 'playing' || st.mode === 'paused')) {
      if (st.multiplayerActive && st.player.alive === false) {
        const fallenBeacon = SPRITE_ATLASES['coop-beacon-fallen'];
        if (fallenBeacon && fallenBeacon.complete && fallenBeacon.naturalWidth && fallenBeacon.__krakenDecoded !== false) {
          c.save(); c.globalAlpha = .72 + .22 * Math.sin(st.time * 6);
          c.drawImage(fallenBeacon, st.player.x - 20, st.player.y - 20, 40, 40);
          c.restore();
        }
      } else {
      c.save();
      if (st.invuln > 0 && Math.floor(st.time * 16) % 2 === 0) c.globalAlpha = .45;
      // Los anillos rodean el arte visible de la nave, no solo la hitbox.
      const ringBase = Math.max(st.player.r, shipVisualRadius(st.shipKey || (st.ship && st.ship.key)));
      if (st.player.shield > 0) {
        c.strokeStyle = st.diff && st.diff.oneLife ? '#d19a62' : '#78d8c2'; c.lineWidth = 2;
        c.globalAlpha *= .7; c.shadowColor = c.strokeStyle; c.shadowBlur = 13;
        c.beginPath(); c.arc(st.player.x, st.player.y, ringBase + 10, 0, Math.PI * 2); c.stroke();
      }
      if (st.buffs.mucus > 0 && st.mucusCooldown <= 0) {
        c.strokeStyle = '#83b9a5'; c.lineWidth = 2; c.globalAlpha *= .72;
        c.beginPath(); c.arc(st.player.x, st.player.y, ringBase + 16, 0, Math.PI * 2); c.stroke();
      }
      const maxLives = (st.diff && st.diff.lives) || 4;
      if (st.lives < maxLives) {
        const stage = st.lives <= maxLives - 2 ? 3 : 2;
        c.save();
        c.strokeStyle = stage === 3 ? '#a84e58' : '#d19a62';
        c.lineWidth = 1.6;
        c.globalAlpha = .55;
        const r = st.player.r + 4;
        c.beginPath();
        c.moveTo(st.player.x - r, st.player.y - r * .3);
        c.lineTo(st.player.x - r * .2, st.player.y + r * .1);
        c.lineTo(st.player.x + r * .3, st.player.y - r * .5);
        c.stroke();
        if (stage === 3) {
          c.beginPath();
          c.moveTo(st.player.x + r, st.player.y + r * .4);
          c.lineTo(st.player.x + r * .2, st.player.y - r * .1);
          c.stroke();
        }
        c.restore();
      }
      if (st.buffs.prism > 0) {
        const auraSize = (st.player.r + 30) * 2;
        if (!drawAtlasCell(c, SPRITE_ATLASES['fx-prism-aura'], 4, 1,
            Math.floor(st.time * 8) % 4, 0, st.player.x - auraSize / 2, st.player.y - auraSize / 2, auraSize, auraSize, .85)) {
          c.strokeStyle = '#e8e2d2'; c.lineWidth = 1.5; c.globalAlpha *= .7;
          c.beginPath(); c.arc(st.player.x, st.player.y, st.player.r + 24, 0, Math.PI * 2); c.stroke();
        }
      }
      if (st.buffs.nacre > 0 && st.nacreCharges > 0) {
        const nacreSize = (st.player.r + 26) * 2;
        if (!drawAtlasCell(c, SPRITE_ATLASES['fx-nacre-shards'], 4, 1,
            Math.floor(st.time * 8) % 4, 0, st.player.x - nacreSize / 2, st.player.y - nacreSize / 2, nacreSize, nacreSize, .9)) {
          c.fillStyle = '#d4d1c4';
          for (let plate = 0; plate < st.nacreCharges; plate++) {
            const angle = st.time * 2.2 + plate * Math.PI * 2 / Math.max(3, st.nacreCharges);
            c.fillRect(Math.round(st.player.x + Math.cos(angle) * (st.player.r + 20) - 3), Math.round(st.player.y + Math.sin(angle) * (st.player.r + 20) - 3), 6, 6);
          }
        }
      }
      if (st.focus) {
        // El anillo de concentracion: mientras esta activo, la nave lee distinto.
        c.save();
        const focusSize = (st.player.r + 28) * 2;
        const focusAtlas = SPRITE_ATLASES['ui-cursor'];
        c.globalAlpha = .5 + Math.sin(st.time * 6) * .12;
        // Mira de FOCO: corchetes del atlas de cursores; si no cargo, anillo.
        if (!drawAtlasCell(c, focusAtlas, 4, 4, 1, 0, st.player.x - focusSize / 2, st.player.y - focusSize / 2, focusSize, focusSize)) {
          c.strokeStyle = '#d19a62';
          c.lineWidth = 1.6;
          c.beginPath();
          c.arc(st.player.x, st.player.y, st.player.r + 13 + Math.sin(st.time * 3) * 1.5, 0, Math.PI * 2);
          c.stroke();
        }
        // El punto blanco es el impacto real: mismo radio que la colision
        // (playerCoreHitRadius), mas pequeno en FOCO. Graze usa el radio
        // exterior de la nave y no se toca.
        const core = NK.entities.playerCoreHitRadius
          ? NK.entities.playerCoreHitRadius(st.player)
          : Math.max(2, st.player.r - 2);
        c.globalAlpha = .9;
        c.fillStyle = '#ffffff';
        c.beginPath();
        c.arc(st.player.x, st.player.y, core, 0, Math.PI * 2);
        c.fill();
        c.globalAlpha = .45;
        c.strokeStyle = '#d19a62';
        c.lineWidth = 1;
        c.beginPath();
        c.arc(st.player.x, st.player.y, core, 0, Math.PI * 2);
        c.stroke();
        c.restore();
      }
      // Paso 7: SILENCIO del LEVIATAN. Equivalente visual del audio apagado:
      // un anillo que se cierra una vez por latido y la banda del carril abierto.
      const silence = (st.boss && st.boss.def && st.boss.def.id === 10 && st.boss.phase === 3
        && NK.audio && typeof NK.audio.silenceInfo === 'function') ? NK.audio.silenceInfo() : null;
      syncTauriWindowTitle(!!(silence && silence.active));
      if (silence && silence.active) {
        c.save();
        if (st.boss && Number.isFinite(st.boss.silenceSafeLane)) {
          const laneW = st.W / 3;
          const sx = st.boss.silenceSafeLane * laneW;
          const hc = highContrastOn();
          const bandPulse = reducedFlashOn() ? .5 : (.5 + .5 * Math.sin(st.time * 5));
          c.fillStyle = 'rgba(120,216,194,' + (hc ? 0.14 : (0.05 + 0.04 * bandPulse)).toFixed(3) + ')';
          c.fillRect(sx, 0, laneW, st.H);
          c.strokeStyle = hc ? '#e8e2d2' : 'rgba(120,216,194,.34)';
          c.lineWidth = hc ? 2.5 : 1.5;
          if (hc) c.setLineDash([12, 8]);
          c.beginPath(); c.moveTo(sx, 0); c.lineTo(sx, st.H); c.stroke();
          c.beginPath(); c.moveTo(sx + laneW, 0); c.lineTo(sx + laneW, st.H); c.stroke();
          c.setLineDash([]);
          if (hc) {
            const lx = sx + laneW / 2;
            const ly = Math.min(st.H - 44, (st.H || 720) * 0.22);
            c.fillStyle = 'rgba(8,13,26,.88)';
            c.fillRect(lx - 42, ly - 12, 84, 20);
            c.fillStyle = '#78d8c2';
            c.font = 'bold 11px Cascadia Mono, Consolas, monospace';
            c.textAlign = 'center';
            c.fillText('▲ SEGURO', lx, ly + 2);
          }
        }
        const beat = Math.max(0, Math.min(1, Number(silence.beat) || 0));
        const radius = (st.player.r + 6) + (1 - beat) * 44;
        c.globalAlpha = 0.18 + 0.62 * beat;
        c.strokeStyle = '#d19a62';
        c.lineWidth = 2;
        c.beginPath(); c.arc(st.player.x, st.player.y, radius, 0, Math.PI * 2); c.stroke();
        c.globalAlpha = 0.10 + 0.25 * beat;
        c.strokeStyle = '#e8e2d2';
        c.beginPath(); c.arc(st.player.x, st.player.y, radius * 0.72, 0, Math.PI * 2); c.stroke();
        c.restore();
      }
      // FUSIONES TEMPORALES: aura de la ultima combinacion activa.
      if (st.activeFusions && st.activeFusions.length) {
        const fusionAtlas = SPRITE_ATLASES['fx-fusion-aura'];
        if (fusionAtlas && fusionAtlas.complete && fusionAtlas.naturalWidth && fusionAtlas.__krakenDecoded !== false) {
          c.save();
          c.globalAlpha = .45 + .2 * Math.sin(st.time * 6);
          const fw = st.player.r * 6.5;
          drawAtlasCell(c, fusionAtlas, 4, 1, Math.floor(st.time * 4) % 4, 0,
            st.player.x - fw / 2, st.player.y - fw / 2, fw, fw);
          c.restore();
        }
      }
      drawPilotWake(c, st.player);
      if (NK.shipFx) NK.shipFx.drawBehind(c, st);
      drawPilotShip(c, st.player, st.ship.color, st.ship.color2, st.ship.scale || 1, st.ship.key);
      if (NK.shipFx) NK.shipFx.drawFront(c, st);
      c.restore();
      }
    }
    // Un solo cambio de composite para todos los resplandores del frame.
    flushGlow(c);
    drawCoopLobby();
  }

  /* Bahía de despegue: rejilla táctica, nave local con pluma y dash, pilotos
     remotos atracados y pulsos de telemetría. Solo dibujo. */
  function drawCoopLobby() {
    const canvas = typeof document !== 'undefined' ? document.getElementById('coop-lobby') : null;
    if (!canvas || typeof canvas.getContext !== 'function') return;
    const c = canvas.getContext('2d');
    if (!c) return;
    const W = canvas.width, H = canvas.height;
    c.imageSmoothingEnabled = false;
    c.clearRect(0, 0, W, H);
    c.fillStyle = '#080d1a'; c.fillRect(0, 0, W, H);
    c.strokeStyle = 'rgba(46,62,92,.75)'; c.lineWidth = 1;
    for (let x = 0; x <= W; x += 48) { c.beginPath(); c.moveTo(x + .5, 0); c.lineTo(x + .5, H); c.stroke(); }
    for (let y = 0; y <= H; y += 40) { c.beginPath(); c.moveTo(0, y + .5); c.lineTo(W, y + .5); c.stroke(); }
    c.strokeStyle = 'rgba(120,216,194,.30)'; c.setLineDash([8, 10]);
    c.strokeRect(16.5, 16.5, W - 33, H - 33); c.setLineDash([]);
    const mp = NK.multiplayer && NK.multiplayer.client;
    if (!mp || !mp.waiting) {
      c.fillStyle = '#9ca9b4'; c.font = '12px Cascadia Mono, Consolas, monospace'; c.textAlign = 'center';
      c.fillText('BAHÍA EN ESPERA DE CONEXIÓN', W / 2, H / 2);
      return;
    }
    const keys = NK.state.keys || {};
    const left = keys.ArrowLeft || keys.KeyA, right = keys.ArrowRight || keys.KeyD;
    const up = keys.ArrowUp || keys.KeyW, down = keys.ArrowDown || keys.KeyS;
    const dx = (right ? 1 : 0) - (left ? 1 : 0);
    const dy = (down ? 1 : 0) - (up ? 1 : 0);
    mp.lobby.x = Math.max(.08, Math.min(.92, mp.lobby.x + dx * 3.4 / W));
    mp.lobby.y = Math.max(.14, Math.min(.86, mp.lobby.y + dy * 3.4 / H));
    if (mp.lobby.dash > 0) mp.lobby.dash -= 1;
    drawTelemetryPulses(c, NK.state);
    const paint = (NK.SCRAP_PAINTS && NK.SCRAP_PAINTS[NK.save.data.settings.paint])
      || (NK.SCRAP_PAINTS && NK.SCRAP_PAINTS.standard) || { color: '#78d8c2', color2: '#d19a62' };
    const others = (mp.roomPlayers || []).filter((entry) => entry && entry.id !== mp.playerId).slice(0, 3);
    others.forEach((entry, index) => {
      const ox = W * (.22 + index * .28), oy = H * .26;
      c.save(); c.globalAlpha = .55;
      drawShip(ox, oy, 11, paint.color, paint.color2, 0, .8, entry.ship || 'vega', c, 1);
      c.globalAlpha = .8; c.fillStyle = entry.ready ? '#78d8c2' : '#9ca9b4';
      c.font = '10px Cascadia Mono, Consolas, monospace'; c.textAlign = 'center';
      c.fillText((entry.displayName || 'PILOTO') + (entry.ready ? ' · LISTO' : ' · ESPERA'), ox, oy + 28);
      c.restore();
    });
    const x = mp.lobby.x * W, y = mp.lobby.y * H;
    const frame = Math.floor((NK.state.time || 0) * 12) % 3;
    const plume = [9, 15, 22][frame];
    c.save();
    c.fillStyle = paint.color; c.fillRect(x - 6, y + 13, 4, plume);
    c.fillStyle = paint.color2; c.fillRect(x + 2, y + 13, 4, plume);
    c.fillStyle = '#e8e2d2'; c.globalAlpha = .8; c.fillRect(x - 2, y + 13, 4, Math.max(4, plume - 5));
    c.restore();
    if (mp.lobby.dash > 0) {
      const phase = Math.min(3, Math.floor((12 - mp.lobby.dash) / 3));
      c.save(); c.globalAlpha = .75 - phase * .16; c.strokeStyle = paint.color; c.lineWidth = 2;
      c.beginPath(); c.arc(x, y, 16 + phase * 9, 0, Math.PI * 2); c.stroke(); c.restore();
    }
    c.save();
    c.translate(x, y);
    c.scale(dx ? .92 : 1, 1);
    drawShip(0, 0, 14, paint.color, paint.color2, 0, 1, NK.save.data.settings.ship, c, 1.4);
    c.restore();
    if (Math.sin((NK.state.time || 0) * 8) > 0) {
      c.fillStyle = '#78d8c2';
      c.fillRect(x - 17, y - 2, 3, 3);
      c.fillRect(x + 14, y - 2, 3, 3);
    }
  }

  function drawFrame() {
    if (!state.ctx) return;
    tickOnboarding();
    // Renderizar a resolucion completa del lienzo evita que las formas se fundan
    // en pantallas grandes; el escalado por nearest-neighbour conserva los pixeles.
    const pixelStep = 1;
    // El lienzo es la pantalla; el mundo es mas ancho y la camara lo recorre.
    const sceneWidth = Math.max(160, Math.ceil((state.viewW || state.W) / pixelStep));
    const sceneHeight = Math.max(160, Math.ceil((state.viewH || state.H) / pixelStep));
    if (sceneCanvas.width !== sceneWidth || sceneCanvas.height !== sceneHeight) {
      sceneCanvas.width = sceneWidth;
      sceneCanvas.height = sceneHeight;
    }
    const c = ctx;
    c.imageSmoothingEnabled = false;
    // El mundo se dibuja a escala 1:1 y mide lo mismo que la pantalla: no hay
    // scroll horizontal (camX = 0) y el jefe siempre queda en cuadro. El
    // transform se conserva para que subir WORLD_SCALE vuelva a activar la
    // camara sin tocar el dibujo.
    const worldScale = 1;
    const worldHeightScale = sceneHeight / state.H;
    c.setTransform(worldScale, 0, 0, worldHeightScale, -(state.camX || 0) * worldScale, 0);
    const reduceMotion = !!(NK.save && NK.save.data && NK.save.data.settings && NK.save.data.settings.reduceMotion);
    const shakeCfg = (NK.save && NK.save.data && NK.save.data.settings) || {};
    const shakeOff = reduceMotion || shakeCfg.flashIntensity === 'reduced';
    const shake = (!shakeOff && state.shake > 0) ? NK.utils.rand(-state.shake, state.shake) : 0;
    c.save(); c.translate(shake / worldScale, shake / worldScale); drawWorld(); c.restore();
    // El aviso de "el organo esta fuera de cuadro" va en coordenadas de pantalla.
    c.setTransform(1, 0, 0, 1, 0, 0);
    drawBossPointer(c, sceneWidth, sceneHeight);
    drawSynergyCine(c, sceneWidth, sceneHeight);
    drawTouchDebug(c, sceneWidth, sceneHeight);
    displayCtx.imageSmoothingEnabled = false;
    displayCtx.setTransform(1, 0, 0, 1, 0, 0);
    displayCtx.clearRect(0, 0, canvas.width, canvas.height);
    displayCtx.drawImage(sceneCanvas, 0, 0, canvas.width, canvas.height);
    // flash ya expresa impactos y transiciones en la simulacion. Se dibuja al
    // final para que no altere colisiones ni lectura de los avisos. Reducir
    // movimiento tambien suprime este destello de pantalla completa.
    if (!reducedFlashOn() && state.flash > 0) {
      displayCtx.save();
      displayCtx.globalAlpha = Math.min(.32, state.flash * .32);
      displayCtx.fillStyle = '#e8e2d2';
      displayCtx.fillRect(0, 0, canvas.width, canvas.height);
      displayCtx.restore();
    }
    // FOCO del ESTILETE (VER): halo de vision espectral cuando el foco esta activo.
    if (state.focus && state.ship && state.ship.focusSkill === 'VER' && state.player) {
      const dpr = state.DPR || 1;
      displayCtx.save();
      displayCtx.scale(dpr, dpr);
      const px = state.player.x;
      const py = state.player.y;
      const r = 120 * (state.focus ? 1.3 : 1);
      const grad = displayCtx.createRadialGradient(px, py, 0, px, py, r);
      grad.addColorStop(0, 'rgba(120,216,194,.32)');
      grad.addColorStop(0.5, 'rgba(78,136,150,.12)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      displayCtx.fillStyle = grad;
      displayCtx.beginPath();
      displayCtx.arc(px, py, r, 0, Math.PI * 2);
      displayCtx.fill();
      displayCtx.restore();
    }
  }

  NK.render = { buildBackground, makeStars, resetNodeEnvironment };

  /* ---------------- interfaz ---------------- */
  function animateScoreDisplay(target) {
    const element = byId('hud-score');
    if (!element) return;
    const value = Math.max(0, Math.floor(target));
    if (element.dataset.targetScore === String(value)) return;
    element.dataset.targetScore = String(value);
    // Un nuevo descenso comienza en cero; evita que el HUD cuente hacia atras
    // desde la puntuacion de la incursion anterior.
    if (value < scoreShown) {
      if (scoreAnimFrame) cancelAnimationFrame(scoreAnimFrame);
      scoreAnimFrame = 0;
      scoreShown = value;
      element.textContent = NK.utils.formatScore(value);
      return;
    }
    if (scoreAnimFrame) cancelAnimationFrame(scoreAnimFrame);
    const from = scoreShown;
    const started = performance.now();
    element.classList.remove('score-pulse'); void element.offsetWidth; element.classList.add('score-pulse');
    const frame = (now) => {
      const p = Math.min(1, (now - started) / 330);
      const eased = 1 - Math.pow(1 - p, 3);
      scoreShown = Math.round(from + (value - from) * eased);
      element.textContent = NK.utils.formatScore(scoreShown);
      if (p < 1) scoreAnimFrame = requestAnimationFrame(frame);
      else { scoreShown = value; scoreAnimFrame = 0; element.textContent = NK.utils.formatScore(value); }
    };
    scoreAnimFrame = requestAnimationFrame(frame);
  }

  /* ---------------- caja de dialogo narrativa ---------------- */
  function dialogueEls() {
    return {
      layer: byId('dialogue'),
      box: byId('dialogue-box'),
      speaker: byId('dialogue-speaker'),
      text: byId('dialogue-text'),
      progress: byId('dialogue-progress'),
      next: byId('dialogue-next'),
      skip: byId('dialogue-skip'),
      portrait: byId('dialogue-portrait'),
      image: byId('dialogue-image'),
    };
  }

  function clearDialogueTimer() {
    if (dialogueTimer) { window.clearTimeout(dialogueTimer); dialogueTimer = 0; }
  }

  /* Retratos de hablante en combate (assets/portraits/speakers, 19 WebP).
     Las rutas van literales para que el build autonomo pueda incrustarlas. */
  const SPEAKER_PORTRAITS = {
    eco: 'assets/portraits/speakers/eco.webp',
    impresion: 'assets/portraits/speakers/impresion.webp',
    vigia: 'assets/portraits/speakers/vigia.webp',
    colmena: 'assets/portraits/speakers/colmena.webp',
    taladro: 'assets/portraits/speakers/taladro.webp',
    espiral: 'assets/portraits/speakers/espiral.webp',
    carronero: 'assets/portraits/speakers/carronero.webp',
    geminis: 'assets/portraits/speakers/geminis.webp',
    forja: 'assets/portraits/speakers/forja.webp',
    cancerbero: 'assets/portraits/speakers/cancerbero.webp',
    oraculo: 'assets/portraits/speakers/oraculo.webp',
    leviatan: 'assets/portraits/speakers/leviatan.webp',
    alveolo: 'assets/portraits/speakers/alveolo.webp',
    reverso: 'assets/portraits/speakers/reverso.webp',
    vestigial: 'assets/portraits/speakers/vestigial.webp',
    sincro: 'assets/portraits/speakers/sincro.webp',
    crisol: 'assets/portraits/speakers/crisol.webp',
    bastion: 'assets/portraits/speakers/bastion.webp',
    antifona: 'assets/portraits/speakers/antifona.webp',
    presagio: 'assets/portraits/speakers/presagio.webp',
  };

  /* Variantes de furia / Fase 2: existen para los organos, guardianes y ECO;
     si falta, se cae al retrato normal. */
  const SPEAKER_FURY_PORTRAITS = {
    eco: 'assets/portraits/speakers/eco_furia.webp',
    vigia: 'assets/portraits/speakers/vigia_furia.webp',
    taladro: 'assets/portraits/speakers/taladro_furia.webp',
    espiral: 'assets/portraits/speakers/espiral_furia.webp',
    leviatan: 'assets/portraits/speakers/leviatan_furia.webp',
    alveolo: 'assets/portraits/speakers/alveolo_furia.webp',
    antifona: 'assets/portraits/speakers/antifona_furia.webp',
    bastion: 'assets/portraits/speakers/bastion_furia.webp',
    cancerbero: 'assets/portraits/speakers/cancerbero_furia.webp',
    carronero: 'assets/portraits/speakers/carronero_furia.webp',
    colmena: 'assets/portraits/speakers/colmena_furia.webp',
    crisol: 'assets/portraits/speakers/crisol_furia.webp',
    forja: 'assets/portraits/speakers/forja_furia.webp',
    geminis: 'assets/portraits/speakers/geminis_furia.webp',
    oraculo: 'assets/portraits/speakers/oraculo_furia.webp',
    presagio: 'assets/portraits/speakers/presagio_furia.webp',
    reverso: 'assets/portraits/speakers/reverso_furia.webp',
    sincro: 'assets/portraits/speakers/sincro_furia.webp',
    vestigial: 'assets/portraits/speakers/vestigial_furia.webp',
  };

  function speakerPortraitFor(key, fury) {
    if (!key) return '';
    // En PROTOCOLO ABISMO el retrato es siempre la variante roja de furia,
    // desde la fase 1 (KRAKEN ya ha leido al piloto).
    const abismo = NK.state && NK.state.diff && NK.state.diff.key === 'maximo';
    if ((fury || abismo) && SPEAKER_FURY_PORTRAITS[key]) return SPEAKER_FURY_PORTRAITS[key];
    return SPEAKER_PORTRAITS[key] || '';
  }

  function speakerPortraitKey(speaker) {
    const normalized = String(speaker || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim();
    if (!normalized) return '';
    // Nombres compuestos ("KRAKEN - LEVIATÁN") se resuelven por token.
    const tokens = normalized.split(/[^a-z0-9]+/).filter(Boolean);
    for (const key of Object.keys(SPEAKER_PORTRAITS)) {
      if (tokens.includes(key)) return key;
    }
    return '';
  }

  function renderDialogueLine() {
    if (!dialogueState) return;
    const els = dialogueEls();
    const line = dialogueState.lines[dialogueState.index];
    if (!line) return;
    // Los rótulos de voz de Géminis son de lectura: en pantalla solo GÉMINIS.
    const speaker = line.speaker;
    if (els.speaker) els.speaker.textContent = speaker;
    if (els.text) {
      els.text.textContent = line.text;
      els.text.classList.toggle('dialogue-italic', !!line.italic);
    }
    if (els.progress) els.progress.textContent = (dialogueState.index + 1) + ' / ' + dialogueState.lines.length;
    if (els.next) els.next.textContent = dialogueState.index + 1 >= dialogueState.lines.length ? 'CERRAR' : 'SIGUIENTE';
    // Voz narrativa sintetizada: un blip corto por linea, con timbre distinto
    // para piloto, ECO y jefe/guardian. Respeta sfxVolume y muted.
    if (NK.audio && NK.audio.sfxVoiceBlip) NK.audio.sfxVoiceBlip(line.speaker);
    if (els.portrait) {
      // La protagonista conserva su retrato p01-p25; si no hay, se usa el
      // retrato de hablante (ECO, jefes y guardianes).
      const pilotSrc = line.portrait && NK.scenes ? NK.scenes.portraitUrl(line.portrait, window.innerWidth < 760) : '';
      const speakerKey = pilotSrc ? '' : speakerPortraitKey(line.speaker);
      // Furia del guardian o Fase 2+ del jefe: variante si existe, si no la normal.
      const fury = !!(state.miniboss && state.miniboss.enraged) || !!(state.mpGuardian && state.mpGuardian.enraged) || !!(state.boss && Number(state.boss.phase) >= 2);
      const portraitSrc = pilotSrc || speakerPortraitFor(speakerKey, fury);
      if (portraitSrc) {
        els.portrait.src = portraitSrc;
        els.portrait.hidden = false;
        els.portrait.classList.toggle('speaker-portrait', !pilotSrc);
      } else {
        els.portrait.hidden = true;
        els.portrait.removeAttribute('src');
        els.portrait.classList.remove('speaker-portrait');
      }
      if (els.box) els.box.classList.toggle('no-portrait', !portraitSrc);
    }
    if (els.image) {
      // Ilustracion opcional de la linea (por ejemplo, armadura de caidos).
      const imageSrc = line.image && NK.scenes ? NK.scenes.url(line.image, window.innerWidth < 760) : '';
      if (imageSrc) { els.image.src = imageSrc; els.image.hidden = false; if (NK.scenes.preload) NK.scenes.preload(line.image); }
      else { els.image.hidden = true; els.image.removeAttribute('src'); }
    }
    if (els.layer) els.layer.dataset.speaker = String(line.speaker || '').toLowerCase();
    clearDialogueTimer();
    // La tira avanza sola para no bloquear el combate; la modal espera.
    if (dialogueState.mode === 'strip') dialogueTimer = window.setTimeout(advanceDialogue, 2800);
  }

  function advanceDialogue() {
    if (!dialogueState) return;
    dialogueState.index += 1;
    if (dialogueState.index >= dialogueState.lines.length) { closeDialogue(); return; }
    renderDialogueLine();
  }

  function closeDialogue() {
    if (!dialogueState) return;
    const done = dialogueState.onClose;
    clearDialogueTimer();
    dialogueState = null;
    const els = dialogueEls();
    if (els.layer) { els.layer.hidden = true; els.layer.classList.remove('strip', 'modal'); }
    if (dialoguePrevMode === 'playing' && state.mode === 'paused') state.mode = 'playing';
    dialoguePrevMode = null;
    if (dialogueReturnFocus && dialogueReturnFocus.isConnected && typeof dialogueReturnFocus.focus === 'function') dialogueReturnFocus.focus();
    dialogueReturnFocus = null;
    if (typeof done === 'function') done();
  }

  function closeStripDialogue() {
    if (dialogueState && dialogueState.mode === 'strip') closeDialogue();
  }

  function openDialogue(payload) {
    if (!payload || !Array.isArray(payload.lines) || !payload.lines.length) return false;
    if (dialogueState) return false;
    bindDialogue();
    dialogueState = {
      id: String(payload.id || ''),
      kind: String(payload.kind || 'dialogue'),
      mode: payload.mode === 'strip' ? 'strip' : 'modal',
      lines: payload.lines,
      index: 0,
      onClose: payload.onClose,
    };
    dialoguePrevMode = state.mode;
    dialogueReturnFocus = document.activeElement;
    if (dialogueState.mode === 'modal' && state.mode === 'playing') state.mode = 'paused';
    const els = dialogueEls();
    if (els.layer) {
      els.layer.hidden = false;
      els.layer.classList.toggle('strip', dialogueState.mode === 'strip');
      els.layer.classList.toggle('modal', dialogueState.mode === 'modal');
    }
    if (els.box) els.box.setAttribute('aria-modal', dialogueState.mode === 'modal' ? 'true' : 'false');
    renderDialogueLine();
    if (dialogueState.mode === 'modal' && els.next) window.setTimeout(() => { if (els.next.isConnected) els.next.focus(); }, 0);
    return true;
  }

  function bindDialogue() {
    if (dialogueBound) return;
    const els = dialogueEls();
    if (!els.layer || !els.box) return;
    dialogueBound = true;
    if (els.next) els.next.addEventListener('click', (event) => { event.stopPropagation(); advanceDialogue(); });
    if (els.skip) els.skip.addEventListener('click', (event) => { event.stopPropagation(); closeDialogue(); });
    els.box.addEventListener('click', (event) => {
      if (event.target.closest('button')) return;
      advanceDialogue();
    });
    document.addEventListener('keydown', (event) => {
      if (!dialogueState || dialogueState.mode !== 'modal') return;
      if (event.key === 'Tab') {
        const focusables = Array.from(els.box.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')).filter((el) => !el.disabled);
        if (focusables.length) {
          const first = focusables[0], last = focusables[focusables.length - 1];
          if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
          else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
        }
      } else if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); closeDialogue(); }
      else if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); event.stopPropagation(); advanceDialogue(); }
    }, true);
  }

  /* ---------------- visor de escenas ----------------
     Reutilizable: recibe paneles [{ image, lines, label, portrait }] y los
     reproduce uno a uno sobre el mismo componente. No depende de la cola
     narrativa; esta la usa a traves de NK.narrative. */
  let sceneState = null;
  let sceneBound = false;
  let scenePrevMode = null;
  let sceneReturnFocus = null;
  let sceneFadeTimer = 0;

  function sceneEls() {
    return {
      layer: byId('scene-viewer'),
      stage: byId('scene-stage'),
      frame: byId('scene-frame'),
      image: byId('scene-image'),
      label: byId('scene-label'),
      progress: byId('scene-progress'),
      lines: byId('scene-lines'),
      portrait: byId('scene-portrait'),
      next: byId('scene-next'),
      skip: byId('scene-skip'),
      comicBar: byId('comic-topbar'),
      comicLabel: byId('comic-label'),
      comicProgress: byId('comic-progress'),
      comicBoard: byId('scene-comic-board'),
      comicActions: byId('comic-actions'),
      comicNext: byId('comic-next'),
      comicSkip: byId('comic-skip'),
    };
  }

  function buildComicBoard(els) {
    if (!els.comicBoard || !sceneState) return;
    clearChildren(els.comicBoard);
    els.comicBoard.dataset.count = String(sceneState.panels.length);
    sceneState.panels.forEach((p, idx) => {
      const slot = document.createElement('div');
      slot.className = 'comic-slot slot-' + (idx + 1);
      slot.dataset.index = String(idx);
      const inner = document.createElement('div');
      inner.className = 'comic-slot-inner';
      const img = document.createElement('img');
      img.className = 'comic-slot-img';
      img.alt = '';
      img.decoding = 'async';
      if (p.focus) img.style.objectPosition = p.focus;
      const src = p.image && NK.scenes ? NK.scenes.url(p.image, sceneState.half) : '';
      if (src) img.src = src;
      inner.appendChild(img);
      slot.appendChild(inner);
      els.comicBoard.appendChild(slot);
    });
  }

  function syncComicBoard(els) {
    if (!sceneState || !sceneState.comic || !els.comicBoard) return;
    const isPage = sceneState.phase === 'page';
    if (els.layer) {
      els.layer.classList.add('is-comic');
      els.layer.classList.toggle('is-comic-page', isPage);
    }
    if (els.comicBoard) {
      els.comicBoard.hidden = false;
      const slots = els.comicBoard.querySelectorAll('.comic-slot');
      slots.forEach((slot) => {
        const idx = Number(slot.dataset.index);
        const revealed = isPage || idx < sceneState.index;
        slot.classList.toggle('is-revealed', revealed);
        slot.classList.toggle('is-active', !isPage && idx === sceneState.index);
      });
    }
    if (els.comicBar) els.comicBar.hidden = !isPage;
    if (els.comicActions) els.comicActions.hidden = !isPage;
    if (els.frame) els.frame.hidden = isPage;
    if (isPage) {
      const title = (sceneState.panels[0] && sceneState.panels[0].label) ? String(sceneState.panels[0].label).replace(/\s*\d+\s*\/\s*\d+\s*$/, '') : 'ESCENA';
      if (els.comicLabel) els.comicLabel.textContent = title || 'ESCENA';
      if (els.comicProgress) els.comicProgress.textContent = sceneState.panels.length + ' / ' + sceneState.panels.length + ' · PÁGINA COMPLETA';
      if (els.comicNext) els.comicNext.textContent = 'CONTINUAR';
    }
  }

  function sceneUseHalf() {
    try { return window.innerWidth < 760; } catch (e) { return false; }
  }

  function renderScenePanel() {
    if (!sceneState) return;
    const panel = sceneState.panels[sceneState.index];
    if (!panel) return;
    const els = sceneEls();
    const imageId = panel.image;
    const src = imageId && NK.scenes ? NK.scenes.url(imageId, sceneState.half) : '';
    if (els.image) {
      els.image.onerror = () => {
        if (els.layer) els.layer.classList.add('no-image');
        // Si la escena no tiene texto y el arte no carga, no se queda en un panel vacio.
        const panelNow = sceneState && sceneState.panels[sceneState.index];
        if (panelNow && (!panelNow.lines || !panelNow.lines.length)) window.setTimeout(() => { if (sceneState) advanceScene(); }, 30);
      };
      els.image.onload = () => { if (els.layer) els.layer.classList.remove('no-image'); };
      if (src) { els.image.src = src; els.image.alt = ''; }
      else if (els.layer) els.layer.classList.add('no-image');
    }
    if (els.label) els.label.textContent = panel.label || '';
    if (els.progress) els.progress.textContent = (sceneState.index + 1) + ' / ' + sceneState.panels.length;
    if (els.lines) {
      clearChildren(els.lines);
      (panel.lines || []).forEach((line) => {
        const p = document.createElement('p');
        if (line.italic) p.className = 'scene-italic';
        if (line.speaker) {
          const b = document.createElement('b');
          b.textContent = line.speaker;
          p.appendChild(b);
        }
        p.appendChild(document.createTextNode(line.text || ''));
        els.lines.appendChild(p);
      });
    }
    if (els.portrait) {
      const portraitSrc = panel.portrait && NK.scenes ? NK.scenes.portraitUrl(panel.portrait, sceneState.half) : '';
      if (portraitSrc) { els.portrait.src = portraitSrc; els.portrait.hidden = false; }
      else { els.portrait.hidden = true; els.portrait.removeAttribute('src'); }
    }
    if (els.next) els.next.textContent = (sceneState.comic || sceneState.index + 1 < sceneState.panels.length) ? 'CONTINUAR' : 'CERRAR';
    if (sceneState.comic) syncComicBoard(els);
    if (imageId && NK.scenes) {
      NK.scenes.markSeen(imageId);
      const following = sceneState.panels[sceneState.index + 1];
      if (following && following.image) NK.scenes.preload(following.image);
    }
  }

  function advanceScene() {
    if (!sceneState) return;
    const els = sceneEls();
    if (sceneState.comic && sceneState.phase === 'page') { closeSceneViewer(); return; }
    const isLast = sceneState.index + 1 >= sceneState.panels.length;
    if (isLast && !sceneState.comic) { closeSceneViewer(); return; }
    const reduce = NK.scenes ? NK.scenes.reducedMotion() : false;
    if (sceneFadeTimer) { window.clearTimeout(sceneFadeTimer); sceneFadeTimer = 0; }
    const applyNext = () => {
      if (!sceneState) return;
      if (isLast && sceneState.comic) {
        sceneState.phase = 'page';
        syncComicBoard(els);
        if (els.layer) els.layer.classList.remove('fading', 'settling');
        if (els.comicNext) window.setTimeout(() => { if (els.comicNext.isConnected) els.comicNext.focus(); }, 0);
        return;
      }
      sceneState.index += 1;
      renderScenePanel();
      if (els.layer) els.layer.classList.remove('fading', 'settling');
    };
    if (reduce || !els.layer) {
      applyNext();
      return;
    }
    els.layer.classList.add(sceneState.comic ? 'settling' : 'fading');
    sceneFadeTimer = window.setTimeout(() => {
      sceneFadeTimer = 0;
      applyNext();
    }, sceneState.comic ? 220 : 150);
  }

  function closeSceneViewer() {
    if (!sceneState) return;
    const done = sceneState.onClose;
    if (sceneFadeTimer) { window.clearTimeout(sceneFadeTimer); sceneFadeTimer = 0; }
    sceneState = null;
    const els = sceneEls();
    if (els.layer) { els.layer.hidden = true; els.layer.classList.remove('fading', 'settling', 'no-image', 'is-comic', 'is-comic-page'); }
    if (els.frame) els.frame.hidden = false;
    if (els.comicBoard) { els.comicBoard.hidden = true; clearChildren(els.comicBoard); }
    if (els.comicBar) els.comicBar.hidden = true;
    if (els.comicActions) els.comicActions.hidden = true;
    if (scenePrevMode === 'playing' && state.mode === 'paused') state.mode = 'playing';
    scenePrevMode = null;
    if (sceneReturnFocus && sceneReturnFocus.isConnected && typeof sceneReturnFocus.focus === 'function') sceneReturnFocus.focus();
    sceneReturnFocus = null;
    if (typeof done === 'function') done();
  }

  function openSceneViewer(payload) {
    if (!payload || !Array.isArray(payload.panels) || !payload.panels.length) return false;
    if (sceneState) return false;
    bindSceneViewer();
    sceneState = {
      id: String(payload.id || payload.panels[0].image || 'scene'),
      panels: payload.panels,
      index: 0,
      comic: !!payload.comic,
      phase: 'panel',
      half: payload.half !== undefined ? !!payload.half : sceneUseHalf(),
      onClose: payload.onClose,
    };
    scenePrevMode = state.mode;
    sceneReturnFocus = document.activeElement;
    if (state.mode === 'playing') state.mode = 'paused';
    const els = sceneEls();
    if (els.layer) els.layer.hidden = false;
    if (sceneState.comic) buildComicBoard(els);
    else {
      if (els.layer) els.layer.classList.remove('is-comic', 'is-comic-page');
      if (els.frame) els.frame.hidden = false;
      if (els.comicBoard) els.comicBoard.hidden = true;
      if (els.comicBar) els.comicBar.hidden = true;
      if (els.comicActions) els.comicActions.hidden = true;
    }
    renderScenePanel();
    if (els.next) window.setTimeout(() => { if (els.next.isConnected) els.next.focus(); }, 0);
    return true;
  }

  function sceneOpen() { return !!sceneState; }

  function bindSceneViewer() {
    if (sceneBound) return;
    const els = sceneEls();
    if (!els.layer) return;
    sceneBound = true;
    if (els.next) els.next.addEventListener('click', (event) => { event.stopPropagation(); advanceScene(); });
    if (els.skip) els.skip.addEventListener('click', (event) => { event.stopPropagation(); closeSceneViewer(); });
    if (els.comicNext) els.comicNext.addEventListener('click', (event) => { event.stopPropagation(); advanceScene(); });
    if (els.comicSkip) els.comicSkip.addEventListener('click', (event) => { event.stopPropagation(); closeSceneViewer(); });
    els.layer.addEventListener('click', (event) => {
      if (event.target.closest('button')) return;
      if (sceneState && sceneState.comic && sceneState.phase === 'page') return;
      advanceScene();
    });
    document.addEventListener('keydown', (event) => {
      if (!sceneState) return;
      if (event.key === 'Tab') {
        const focusables = Array.from(els.layer.querySelectorAll('button')).filter((el) => !el.disabled);
        if (focusables.length) {
          const first = focusables[0], last = focusables[focusables.length - 1];
          if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
          else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
        }
      } else if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); closeSceneViewer(); }
      else if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); event.stopPropagation(); advanceScene(); }
    }, true);
  }

  const ui = {
    onResize() {},
    applyUiMode,
    currentMode: currentUiMode,
    refreshAchievementCover() { refreshAchievementCover(); },
    syncVolume() {
      const input = byId('volume');
      const readout = byId('volume-readout');
      if (input) input.value = String(NK.save.data.settings.volume);
      if (readout) readout.textContent = Math.round(NK.save.data.settings.volume * 100) + '%';
      const mi = byId('volume-music');
      const mr = byId('volume-music-readout');
      if (mi) mi.value = String(typeof NK.save.data.settings.musicVolume === 'number' ? NK.save.data.settings.musicVolume : 1);
      if (mr) mr.textContent = Math.round((typeof NK.save.data.settings.musicVolume === 'number' ? NK.save.data.settings.musicVolume : 1) * 100) + '%';
      const si = byId('volume-sfx');
      const sr = byId('volume-sfx-readout');
      if (si) si.value = String(typeof NK.save.data.settings.sfxVolume === 'number' ? NK.save.data.settings.sfxVolume : 1);
      if (sr) sr.textContent = Math.round((typeof NK.save.data.settings.sfxVolume === 'number' ? NK.save.data.settings.sfxVolume : 1) * 100) + '%';
    },
    syncSoundButton() {
      const label = NK.audio.muted ? 'MUTE' : 'AUDIO';
      const aria = NK.audio.muted ? 'Activar sonido' : 'Silenciar sonido';
      const button = byId('sound-button');
      if (button) {
        button.textContent = label;
        button.classList.toggle('muted', NK.audio.muted);
        button.setAttribute('aria-label', aria);
      }
      const landing = byId('landing-audio');
      if (landing) {
        landing.textContent = label;
        landing.classList.toggle('muted', NK.audio.muted);
        landing.setAttribute('aria-label', aria);
      }
      const hint = byId('landing-signal-hint');
      if (hint) {
        const live = !!(NK.audio.ctx && NK.audio.ctx.state === 'running');
        hint.textContent = live ? 'SEÑAL ACTIVA - LA CÁMARA TE ESCUCHA' : 'HAZ UN CLIC PARA ACTIVAR LA SEÑAL';
        hint.classList.toggle('live', live);
      }
    },
    setOverlay(view) {
      if (view == null) { overlay.hidden = true; return; }
      overlay.hidden = false;
      activeTab = 'jugar';
      renderScreen(view);
    },
    setLanding(show) {
      landing.hidden = !show;
    },
    showHUD(show) {
      byId('hud').hidden = !show;
      byId('pause-button').hidden = !show;
      byId('dodge-button').hidden = !show;
      const focusButton = byId('focus-button');
      if (focusButton) focusButton.hidden = !show;
      const ecoPulseBtn = byId('eco-pulse-button');
      if (ecoPulseBtn) ecoPulseBtn.hidden = !show;
      // Radar táctil: solo en co-op.
      const radarVisible = !!(show && state.multiplayerActive);
      const radarAlert = byId('radar-alert-button');
      const radarSafe = byId('radar-safe-button');
      if (radarAlert) radarAlert.hidden = !radarVisible;
      if (radarSafe) radarSafe.hidden = !radarVisible;
      const pcKeys = byId('pc-keys');
      if (pcKeys) pcKeys.hidden = !show;
      if (show) showTouchHint();
      else hideTouchHint();
    },
    setScoreNeon(color) {
      const score = byId('hud-score');
      if (score) score.style.setProperty('--score-neon', color || '#fff45c');
    },
    updateScoreChain(kills, multiplier, timer) {
      const chain = byId('hud-score-chain');
      const label = byId('hud-score-chain-label');
      const fill = byId('hud-score-chain-fill');
      if (!chain || !label || !fill) return;
      if (!kills || timer <= 0) { chain.hidden = true; return; }
      const tier = multiplier >= 1.7 ? '#78d8c2' : multiplier >= 1.4 ? '#d19a62' : '#e8e2d2';
      chain.hidden = false;
      chain.dataset.tier = multiplier >= 1.7 ? 'high' : multiplier >= 1.4 ? 'mid' : 'low';
      chain.style.setProperty('--chain-color', tier);
      label.textContent = 'ECO - RUTA ' + String(kills).padStart(2, '0') + ' - x' + multiplier.toFixed(2).replace('.', ',');
      fill.style.width = Math.max(0, Math.min(100, timer / 3.2 * 100)) + '%';
    },
    updateHUD() {
      const st = state;
      const pilotPortrait = byId('hud-pilot-imprint');
      if (pilotPortrait) {
        const imprint = NK.PILOT_IMPRINTS[st.pilotImprint || (NK.save.data.settings && NK.save.data.settings.pilotImprint) || 'base'] || NK.PILOT_IMPRINTS.base;
        pilotPortrait.style.backgroundPosition = '-' + (imprint.frame * 24) + 'px 0';
        pilotPortrait.title = imprint.name;
        pilotPortrait.setAttribute('aria-label', imprint.name);
      }
      const prev = this._prevHUD || {};
      const scoreVal = st.score || 0;
      const timeVal = Math.max(0, Math.floor(st.elapsed || 0));
      const grazeVal = st.graze || 0;
      const focusVal = !!st.focus;
      const nodeVal = st.nodeIndex || 0;
      const livesVal = st.lives || 0;
      const relicSig = (st.activeRelics || []).join('|');
      if (prev.score === scoreVal && prev.time === timeVal && prev.graze === grazeVal && prev.focus === focusVal && prev.node === nodeVal && prev.lives === livesVal && prev.relics === relicSig) return;
      this._prevHUD = { score: scoreVal, time: timeVal, graze: grazeVal, focus: focusVal, node: nodeVal, lives: livesVal, relics: relicSig };
      const relicHud = byId('hud-relics');
      if (relicHud) {
        const keys = Array.isArray(st.activeRelics) ? st.activeRelics : [];
        relicHud.hidden = keys.length === 0;
        relicHud.innerHTML = keys.map((key) => {
          const relic = NK.RELICS && NK.RELICS[key];
          return relic ? '<span class="hud-relic-icon" title="' + escapeHtml(relic.name + ' - ' + relic.effect) + '" aria-label="' + escapeHtml(relic.name) + '" style="--relic-x:-' + (relic.frame * 24) + 'px"></span>' : '';
        }).join('');
      }
      animateScoreDisplay(st.score || 0);
      byId('hud-cycle').textContent = 'CICLO ' + pad2(st.cycle || 1) + (st.gamepad && st.gamepad.connected ? ' ● MANDO' : '');
    const seal = byId('hud-seal');
    if (seal) {
      seal.hidden = false;
      const sealIcon = st.sealBroken ? 'assets/sprites/ui/seal-broken.webp' : 'assets/sprites/ui/seal-intact.webp';
      seal.innerHTML = '<img class="hud-seal-icon" src="' + sealIcon + '" alt="" width="14" height="14"> ' + (st.sealBroken ? 'SELLO ROTO' : 'SELLO INTACTO');
      seal.classList.toggle('broken', !!st.sealBroken);
    }
    const scoreMeta = byId('hud-score');
    if (scoreMeta && st.score > 0) {
      scoreMeta.setAttribute('title', 'PUNTOS: contribuyen al registro diario y al archivo de KRAKEN');
    }
    const graze = byId('hud-graze');
    if (graze) {
      const count = st.graze || 0;
      graze.textContent = 'GRAZE ' + count;
      // GRAZE: pasar rozando un proyectil sin que te toque. Suma puntos, aumenta
      // el multiplicador (hasta x2.5 cada 20 roces), carga escudo (cada 60) y
      // activa PURGA (cada 200 roces borra todos los proyectiles enemigos).
      const mult = byId('hud-graze-mult');
      if (mult) {
        const value = Math.min(2.5, (1 + Math.floor(count / 20) * .1) * (st.focus ? 1.3 : 1));
        mult.textContent = 'x' + value.toFixed(1).replace('.', ',');
        mult.style.color = st.focus ? '#d19a62' : (count >= 60 ? '#78d8c2' : '#9ca9b4');
      }
    }
    const focusTag = byId('hud-focus');
    if (focusTag) {
      focusTag.classList.toggle('on', !!st.focus);
      const skill = st.ship && st.ship.focusSkill ? st.ship.focusSkill : '';
      focusTag.textContent = st.focus ? ('FOCO ' + skill) : 'FOCO';
      const focusButton = byId('focus-button');
      if (focusButton) focusButton.classList.toggle('on', !!st.focus);
    }
    const ecoPulseBtn = byId('eco-pulse-button');
    if (ecoPulseBtn) {
      const charge = Math.floor(Math.max(0, Math.min(100, Number(st.ecoCharge) || 0)));
      const purging = (Number(st.ecoPurgeTimer) || 0) > 0;
      const stateKey = (purging || charge >= 100) ? 'purge' : charge >= 50 ? 'shield' : 'charging';
      if (ecoPulseBtn.dataset.state !== stateKey) ecoPulseBtn.dataset.state = stateKey;
      const span = ecoPulseBtn.querySelector('span');
      const small = ecoPulseBtn.querySelector('small');
      if (span) {
        span.textContent = purging
          ? ((st.coopPurgeLinked ? 'PURGA SYNC ' : 'PURGA ') + st.ecoPurgeTimer.toFixed(1) + 's')
          : stateKey === 'purge' ? 'PURGA 100%'
          : stateKey === 'shield' ? ('ESCUDO ' + charge + '%')
          : ('ECO ' + charge + '%');
      }
      if (small) {
        const partnerReady = !!(st.multiplayerActive && st.coopPartnerEcoReady && !purging);
        small.textContent = partnerReady
          ? 'ENLACE LISTO'
          : stateKey === 'purge' ? 'E · PURGA'
          : stateKey === 'shield' ? 'E · ESCUDO'
          : 'E';
      }
    }
    const timer = byId('hud-timer');
    if (timer) {
      const total = Math.max(0, Math.floor(st.elapsed || 0));
      const mm = Math.floor(total / 60);
      const ss = total % 60;
      timer.textContent = (mm < 10 ? '0' : '') + mm + ':' + (ss < 10 ? '0' : '') + ss;
    }
    const btn = byId('copy-score-btn');
    if (btn) btn.hidden = !(st.mode === 'over' || st.mode === 'win');
    const logBtn = byId('copy-session-log-btn');
    if (logBtn) logBtn.hidden = !(st.mode === 'over' || st.mode === 'win');
    const seedBtn = byId('copy-seed-link-btn');
    if (seedBtn) seedBtn.hidden = !(st.mode === 'over' || st.mode === 'win');

    // NUEVO GRADO (T2): Indice = 0.6*scoreRel + 0.3*resistencia + 0.1*grazeNorm
    // scoreRel = score / scoreRef[difficulty][node] (score YA escalado por diff.score en addScore)
    // resistencia = (vidas + escudos) / (maxVidas + maxEscudos) - igual en CERO (1+1) y otros (vidas+2)
    // grazeNorm = Math.min(1, graze / 100)
    // sealBroken: -0.15 al indice, impide S si true
    // Umbrales en NK.GRADE_CONFIG.thresholds (PROVISIONAL)
    // Barra de progreso del SCORE hacia siguiente grado (no del indice total)
    const gc = NK.GRADE_CONFIG || { enabled: false };
    let grade = 'D';
    let gradeIndex = 0;
    let scoreRel = 0;
    let resistance = 0;
    let grazeNorm = 0;
    let nextGradeThreshold = 0;
    let scoreProgress = 0; // 0-1 hacia siguiente grado basado solo en scoreRel

    if (gc.enabled && st.lives > 0) {
      const difficulty = (NK.save && NK.save.data && NK.save.data.settings && NK.save.data.settings.difficulty) || 'contencion';
      const diff = NK.DIFFICULTIES[difficulty] || NK.DIFFICULTIES.contencion;
      const maxLives = diff.oneLife ? 1 : (diff.lives || 2); // vidas iniciales segun dificultad
      const maxShield = diff.maxShield || 2;

      // Resistencia: (vidas actuales + escudos actuales) / (maxVidas + maxEscudos)
      const curLives = Math.max(0, st.lives || 0);
      const curShield = (st.player && typeof st.player.shield === 'number') ? st.player.shield : 0;
      resistance = (curLives + curShield) / (maxLives + maxShield);

      // Score relativo: score / referencia para este nodo y dificultad
      const nodeIdx = Math.min((st.nodeIndex || 0), NK.BOSSES.length - 1);
      const scoreRefArr = gc.scoreRef && gc.scoreRef[difficulty] ? gc.scoreRef[difficulty] : [];
      const scoreRef = scoreRefArr[nodeIdx] || scoreRefArr[scoreRefArr.length - 1] || 100000;
      scoreRel = Math.min(2, (st.score || 0) / scoreRef); // cap 2x para no inflar

      // Graze normalizado
      grazeNorm = Math.min(1, (st.graze || 0) / (gc.grazeMax || 100));

      // Indice combinado
      const w = gc.weights || { score: 0.6, resistance: 0.3, graze: 0.1 };
      gradeIndex = w.score * scoreRel + w.resistance * resistance + w.graze * grazeNorm;

      // Penalizacion por sello roto
      if (st.sealBroken) {
        gradeIndex = Math.max(0, gradeIndex - (gc.sealBrokenPenalty || 0.15));
      }

      // Determinar grado por umbrales
      const th = gc.thresholds || { S: 0.85, A: 0.70, B: 0.50, C: 0.30, D: 0 };
      if (gradeIndex >= th.S && !(st.sealBroken && gc.sealBrokenBlocksS)) grade = 'S';
      else if (gradeIndex >= th.A) grade = 'A';
      else if (gradeIndex >= th.B) grade = 'B';
      else if (gradeIndex >= th.C) grade = 'C';
      else grade = 'D';

      // Progreso del SCORE hacia siguiente grado (para barra HUD)
      // Buscar el umbral de scoreRel que corresponde al siguiente grado
      const gradeOrder = ['D', 'C', 'B', 'A', 'S'];
      const currentIdx = gradeOrder.indexOf(grade);
      if (currentIdx < gradeOrder.length - 1) {
        const nextGrade = gradeOrder[currentIdx + 1];
        const nextTh = th[nextGrade];
        // Invertir: que scoreRel hace falta para llegar al siguiente umbral
        // gradeIndex = w.score*scoreRel + w.resistance*resistance + w.graze*grazeNorm
        // scoreRelNeeded = (nextTh - w.resistance*resistance - w.graze*grazeNorm) / w.score
        const neededScoreRel = Math.max(0, (nextTh - w.resistance * resistance - w.graze * grazeNorm) / w.score);
        if (neededScoreRel > 0) {
          scoreProgress = Math.min(1, scoreRel / neededScoreRel);
        } else {
          scoreProgress = 1;
        }
        nextGradeThreshold = neededScoreRel * scoreRef;
      }
    } else if (st.lives === 0) {
      grade = 'D';
    } else {
      // Fallback al sistema antiguo si GC deshabilitado
      const difficulty = (NK.save && NK.save.data && NK.save.data.settings && NK.save.data.settings.difficulty) || 'contencion';
      const maxLives = (difficulty === 'cero') ? 1 : 2;
      grade = (!st.sealBroken && st.lives >= maxLives && (st.graze || 0) >= 60) ? 'A' : ((st.graze || 0) >= 20 && st.lives >= 1) ? 'B' : 'C';
    }

    // Elemento GRADO
    let gradeEl = byId('hud-grade');
    if (!gradeEl) {
      gradeEl = document.createElement('span');
      gradeEl.id = 'hud-grade';
      gradeEl.style.cssText = 'font-size:10px;color:#78d8c2;margin-left:6px;letter-spacing:1px;';
      byId('hud-cycle').parentNode.appendChild(gradeEl);
    }
    const gradeFile = HUD_SPRITES.grades[grade.toLowerCase()];
    gradeEl.dataset.grade = grade;
    gradeEl.setAttribute('aria-label', 'GRADO ' + grade);
    gradeEl.innerHTML = '<span class="grade-label">GRADO</span><img class="grade-badge" src="' + gradeFile + '" alt="">';

    // Barra de progreso del SCORE hacia siguiente grado (solo en modo PC, compacto en touch)
    if (gc.enabled && st.lives > 0 && grade !== 'S' && grade !== 'D') {
      let progressEl = byId('hud-grade-progress');
      const isTouch = currentUiMode() === 'touch';
      if (!progressEl) {
        progressEl = document.createElement('div');
        progressEl.id = 'hud-grade-progress';
        progressEl.style.cssText = 'height:3px;margin-top:2px;background:rgba(120,216,194,.15);border-radius:2px;overflow:hidden;' + (isTouch ? 'max-width:60px;' : 'max-width:100px;');
        const fill = document.createElement('i');
        fill.style.cssText = 'display:block;height:100%;width:0%;background:linear-gradient(90deg,#78d8c2,#35f6ff);transition:width .3s ease;';
        progressEl.appendChild(fill);
        gradeEl.parentNode.insertBefore(progressEl, gradeEl.nextSibling);
      }
      const fill = progressEl.querySelector('i');
      if (fill) fill.style.width = Math.round(scoreProgress * 100) + '%';
      progressEl.hidden = false;
    } else {
      const progressEl = byId('hud-grade-progress');
      if (progressEl) progressEl.hidden = true;
    }

    // Debug: guardar registro en localStorage (clave aparte, NO en NK.save)
    // Se guarda en dos momentos: (1) cada frame en modo playing, (2) al terminar nodo/partida via NK.gradeDebugLog()
    if (gc.enabled && gc.debugKey && st.mode === 'playing' && st.lives > 0) {
      try {
        const debugData = {
          t: Date.now(),
          diff: (NK.save && NK.save.data && NK.save.data.settings && NK.save.data.settings.difficulty) || 'contencion',
          route: (NK.save && NK.save.data && NK.save.data.settings && NK.save.data.settings.runMode) || 'campana',
          node: (st.nodeIndex || 0) + 1,
          score: st.score || 0,
          lives: st.lives || 0,
          maxLives: (NK.DIFFICULTIES[(NK.save && NK.save.data && NK.save.data.settings && NK.save.data.settings.difficulty) || 'contencion'] || NK.DIFFICULTIES.contencion).oneLife ? 1 : (NK.DIFFICULTIES[(NK.save && NK.save.data && NK.save.data.settings && NK.save.data.settings.difficulty) || 'contencion'] || NK.DIFFICULTIES.contencion).lives || 2,
          shield: (st.player && typeof st.player.shield === 'number') ? st.player.shield : 0,
          maxShield: (NK.DIFFICULTIES[(NK.save && NK.save.data && NK.save.data.settings && NK.save.data.settings.difficulty) || 'contencion'] || NK.DIFFICULTIES.contencion).maxShield || 2,
          graze: st.graze || 0,
          sealBroken: !!st.sealBroken,
          elapsed: st.elapsed || 0,
          grade: grade,
          index: gradeIndex,
          scoreRel: scoreRel,
          resistance: resistance,
          grazeNorm: grazeNorm,
          scrapConverted: state.lastRun && typeof state.lastRun.scoreScrap === 'number' ? state.lastRun.scoreScrap : 0,
          isFrameLog: true,
        };
        const arr = JSON.parse(localStorage.getItem(gc.debugKey) || '[]');
        arr.push(debugData);
        if (arr.length > 500) arr.splice(0, arr.length - 500);
        localStorage.setItem(gc.debugKey, JSON.stringify(arr));
      } catch (e) { /* ignorar errores de storage */ }
    }
      byId('hud-node').textContent = (currentUiMode() === 'touch' ? 'NODO ' : 'SECTOR 5 - NODO ') + pad2(Math.min(NK.BOSSES.length, (st.nodeIndex || 0) + 1));
      byId('hud-difficulty').textContent = st.diff ? st.diff.label : 'CONTENCIÓN';
      const genomeArchive = NK.save.data.genomeArchive || {};
      const memoryLabel = byId('hud-memory-label');
      const memoryFill = byId('hud-memory-fill');
      if (memoryLabel && memoryFill) {
        const total = Math.max(0, Number(genomeArchive.summary && genomeArchive.summary.total) || 0);
        memoryLabel.textContent = 'MEMORIA ECO ' + String(Math.min(12, total)).padStart(2, '0') + '/12';
        memoryFill.style.width = Math.min(100, total / 12 * 100) + '%';
      }
      const scarRow = byId('hud-scars');
      if (scarRow) {
        const scarCount = (st.diff && st.diff.key === 'maximo')
          ? 0
          : Math.min(5, Math.max(0, Number(st.incursionDeaths) || 0));
        scarRow.hidden = scarCount <= 0;
        const marks = scarRow.querySelectorAll('i');
        for (let i = 0; i < marks.length; i++) marks[i].classList.toggle('on', i < scarCount);
      }
      const lives = byId('hud-lives');
      clearChildren(lives);
      for (let i = 0; i < Math.max(1, st.lifeSlots || st.lives || 1); i++) {
        const pip = document.createElement('img');
        pip.className = 'life-pip' + (i >= st.lives ? ' off' : '');
        pip.src = HUD_SPRITES.life;
        pip.alt = '';
        lives.appendChild(pip);
      }
      byId('hud-shield').innerHTML = '<img class="hud-shield-icon" src="' + HUD_SPRITES.shield + '" alt=""> ESCUDO ' + (st.player ? st.player.shield : 0) + '/' + (st.maxShield || 0);
      byId('hud-scrap').textContent = 'CHATARRA ' + format(NK.save.data.scrap);
      this.updateDodge();
      const activeBuffs = Object.entries(st.buffs || {}).filter((entry) => entry[1] > 0).map((entry) => {
        const def = NK.POWERUPS[entry[0]] || {};
        const rank = st.buffRanks && st.buffRanks[entry[0]] || 0;
        const name = entry[0] === 'triple' && rank >= 2 ? 'QUINTUPLE' :
          entry[0] === 'drone' && rank >= 2 ? 'ENJAMBRE' :
          entry[0] === 'prism' && rank >= 2 ? 'PRISMA AMPLIO' :
          entry[0] === 'pierce' && rank >= 2 ? 'PERFORANTE II' :
          entry[0] === 'chain' && rank >= 2 ? 'CADENA AMPLIADA' :
          entry[0] === 'mirror' && rank >= 2 ? 'ESPEJO FRACTAL' :
          entry[0] === 'overdrive' && rank >= 2 ? 'SOBRECARGA DE FORJA' :
          entry[0] === 'echo' && rank >= 2 ? 'ECO EN FASE' :
          entry[0] === 'mycelium' && rank >= 2 ? 'RED MICELAR' :
          entry[0] === 'mucus' && rank >= 2 ? 'VELO REFORZADO' :
          entry[0] === 'decoy' && rank >= 2 ? 'ECO DOBLE' :
          entry[0] === 'branchia' && rank >= 2 ? 'IMPULSO BRANQUIAL II' :
          entry[0] === 'thread' && rank >= 2 ? 'TELARANA VIVA' :
          entry[0] === 'nacre' && rank >= 2 ? 'NACAR FRACTAL' :
          entry[0] === 'sentry' && rank >= 2 ? 'VIGIA EN FASE' :
          entry[0] === 'brood' && rank >= 2 ? 'ECLOSION RAPIDA' :
          entry[0] === 'synapse' && rank >= 2 ? 'RECICLAJE SINAPTICO II' : (def.name || entry[0]);
        const seconds = Math.ceil(entry[1]);
        const label = name + ' - ' + seconds + 's';
        const detail = entry[0] === 'unstable' ? ' (+25% cadencia, -15% movimiento)' : '';
        const buffSprite = HUD_SPRITES.buffs[entry[0]];
        return {
          key: entry[0],
          label,
          html: '<span class="buff-chip" title="' + escapeHtml(label + detail) + '" aria-label="' + escapeHtml(label + detail) + '">' + (buffSprite ? '<img src="' + buffSprite + '" alt="">' : '') + escapeHtml(name) + ' - ' + seconds + 's</span>',
        };
      });
      const buffLayout = currentUiMode() === 'touch'
        ? NK.layout.compactBuffs(activeBuffs.slice().sort((a, b) => Number(b.key === 'unstable') - Number(a.key === 'unstable')), 2)
        : { visible: activeBuffs, hidden: [] };
      let buffsHtml = '';
      const activeSynergies = Array.isArray(st.activeSynergies) ? st.activeSynergies : [];
      for (const skey of activeSynergies) {
        const sidx = NK.POWER_SYNERGIES.findIndex((s) => s.key === skey);
        if (sidx < 0) continue;
        const sdef = NK.POWER_SYNERGIES[sidx];
        buffsHtml += '<span class="buff-chip" title="' + escapeHtml(sdef.name) + '" style="display:inline-block;width:20px;height:20px;padding:0;background-image:url(assets/sprites/atlases/fx-synergy-badges.webp);background-size:100px 20px;background-position:-' + (sidx * 20) + 'px 0;background-repeat:no-repeat;"></span>';
      }
      const activeFusions = Array.isArray(st.activeFusions) ? st.activeFusions : [];
      for (const fkey of activeFusions) {
        const fidx = (NK.TEMPORAL_FUSIONS || []).findIndex((f) => f.key === fkey);
        if (fidx < 0) continue;
        const fdef = NK.TEMPORAL_FUSIONS[fidx];
        const left = Math.ceil((st.fusions && st.fusions[fkey]) || 0);
        buffsHtml += '<span class="buff-chip" title="' + escapeHtml(fdef.name + ' - ' + left + 's') + '" style="display:inline-block;width:20px;height:20px;padding:0;background-image:url(assets/sprites/atlases/ui-fusion-icons.webp);background-size:160px 32px;background-position:-' + (fidx * 32) + 'px 0;background-repeat:no-repeat;"></span>';
      }
      buffsHtml += buffLayout.visible.map((entry) => entry.html).join('');
      if (buffLayout.hidden.length) {
        const hiddenLabel = buffLayout.hidden.map((entry) => entry.label).join(', ');
        buffsHtml += '<span class="buff-chip buff-more" title="' + escapeHtml(hiddenLabel) + '" aria-label="' + escapeHtml('Buffs ocultos: ' + hiddenLabel) + '">+' + buffLayout.hidden.length + '</span>';
      }
      // Sello de contrato cumplido/roto, superpuesto durante 1.6 s.
      const stampNow2 = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
      let stampEl = byId('contract-stamp');
      if (st.contractStamp && stampNow2 < st.contractStamp.until) {
        if (!stampEl) {
          stampEl = document.createElement('div');
          stampEl.id = 'contract-stamp';
          stampEl.style.cssText = 'position:fixed;left:50%;top:17%;transform:translate(-50%,-50%);width:96px;height:96px;pointer-events:none;z-index:60;background-repeat:no-repeat;';
          document.body.appendChild(stampEl);
        }
        stampEl.style.display = 'block';
        stampEl.style.opacity = String(Math.min(1, Math.max(0, (st.contractStamp.until - stampNow2) / 400)));
        stampEl.style.backgroundImage = 'url(assets/sprites/atlases/ui-contract-stamp.webp)';
        stampEl.style.backgroundSize = '192px 96px';
        stampEl.style.backgroundPosition = '-' + (st.contractStamp.index * 96) + 'px 0';
      } else if (stampEl) {
        stampEl.style.display = 'none';
      }
      byId('buffs').innerHTML = buffsHtml;
    },
    updateDodge() {
      const dodge = byId('dodge-button');
      const ready = Math.max(0, state.dodgeCooldown || 0);
      dodge.classList.toggle('cooling', ready > 0);
      dodge.style.setProperty('--cooldown', Math.min(100, ready / 2.7 * 100) + '%');
      dodge.setAttribute('aria-label', ready > 0 ? 'Descarga de presión: ' + ready.toFixed(1) + ' segundos' : 'Descarga de presión disponible');
    },
    updateThreat() {
      const index = Math.min(state.nodeIndex || 0, NK.BOSSES.length - 1);
      if (state.runMode === 'recitados') {
        const recital = state.recital;
        const total = NK.RECITADOS.reduce((sum, entry) => sum + entry.movements.length, 0);
        const track = state.boss && state.boss.recitalTrack;
        const within = track
          ? (track.salvoIndex + (track.phase === 'recovery' ? 1 : 0)) / track.movement.salvos.length
          : 0;
        const progress = recital
          ? Math.min(total, (recital.completedMovements || 0) + within) / total
          : 0;
        const moveCount = recital && NK.RECITADOS[recital.index]
          ? NK.RECITADOS[recital.index].movements.length : 3;
        const move = recital ? Math.min(moveCount, recital.moveIndex + 1) : 1;
        const step = recital ? recital.index + 1 : 1;
        byId('threat-fill').style.width = (progress * 100) + '%';
        byId('threat-label').textContent = 'RECITAL ' + pad2(step) + ' / ' + pad2(NK.RECITADOS.length)
          + '  MOV ' + move + ' / ' + moveCount;
        return;
      }
      if (state.runMode === 'descarga') {
        // En descarga la barra es la cadena: un organo tras otro, sin descanso.
        const step = Math.min(index + 1, NK.BOSSES.length);
        byId('threat-fill').style.width = (step / NK.BOSSES.length * 100) + '%';
        const hits = state.chainHits || 0;
        const tier = NK.CHAIN_TIERS[state.chainTier] || NK.CHAIN_TIERS.contenida;
        byId('threat-label').textContent = 'CADENA ' + (step < 10 ? '0' : '') + step + ' / 10'
          + (tier.aura ? '  IMPACTOS ' + hits : '');
        return;
      }
      const threshold = NK.director.thresholdFor(index);
      const current = Math.max(0, state.threat || 0);
      byId('threat-fill').style.width = Math.min(100, current / threshold * 100) + '%';
      byId('threat-label').textContent = Math.floor(current) + ' / ' + threshold;
    },
    hideThreat(hide) { document.querySelector('.hud-campaign').hidden = !!hide; },
    updateCamera,
    showFarewell(name) {
      const banner = document.getElementById('farewell');
      if (!banner) return;
      banner.textContent = name;
      banner.hidden = false;
    },
    hideFarewell() {
      const banner = byId('farewell');
      if (banner) banner.hidden = true;
    },
    showBossBar(boss) { byId('boss-hud').hidden = false; document.documentElement.dataset.boss = '1'; this.updateBossBar(boss); },
    showMiniBossBar(mini) { byId('boss-hud').hidden = false; document.documentElement.dataset.boss = '1'; this.updateMiniBossBar(mini); },
    updateMiniBossBar(mini) {
      if (!mini) return;
      byId('boss-name').textContent = 'GUARDIÁN - ' + mini.def.name;
      byId('boss-phase').textContent = 'PATRÓN DE CÁMARA';
      const readEl = byId('boss-read');
      if (readEl) readEl.textContent = '';
      byId('boss-fill').style.width = Math.max(0, mini.hp / mini.maxHp * 100) + '%';
      byId('boss-fill').style.background = mini.def.color;
    },
    hideBossBar() { byId('boss-hud').hidden = true; document.documentElement.dataset.boss = '0'; const readEl = byId('boss-read'); if (readEl) readEl.textContent = ''; },
    updateBossBar(boss) {
      if (!boss) return;
      byId('boss-fill').style.background = '';
      byId('boss-name').textContent = 'NODO ' + pad2(boss.def.id) + ' - ' + boss.def.name;
      byId('boss-phase').textContent = 'FASE ' + boss.phase + '/' + boss.phases;
      byId('boss-fill').style.width = Math.max(0, boss.hp / boss.maxHp * 100) + '%';
      const readEl = byId('boss-read');
      if (readEl) {
        const zoneLabels = ['ARRIBA IZQ', 'ARRIBA', 'ARRIBA DER', 'CENTRO IZQ', 'CENTRO', 'CENTRO DER', 'ABAJO IZQ', 'ABAJO', 'ABAJO DER'];
        const vector = (NK.genome && typeof NK.genome.current === 'function') ? NK.genome.current() : null;
        readEl.textContent = vector ? ('LECTURA: ' + zoneLabels[vector[1]]) : 'LECTURA: SIN REGISTRO';
      }
      if (state.runMode === 'recitados' && state.recital) {
        const recital = state.recital;
        const entry = NK.RECITADOS[recital.index];
        const movement = entry && entry.movements[recital.moveIndex];
        const track = boss.recitalTrack;
        const complete = track
          ? (track.salvoIndex + (track.phase === 'recovery' ? 1 : 0)) / track.movement.salvos.length
          : recital.transitioning ? 1 : 0;
        byId('boss-name').textContent = 'RECITADO - ' + boss.def.name;
        byId('boss-phase').textContent = movement
          ? 'MOV ' + (recital.moveIndex + 1) + '/3 - ' + movement.name
          : 'PARTITURA';
        byId('boss-fill').style.width = Math.max(0, Math.min(100, complete * 100)) + '%';
      }
    },
    showBossIntro(def, line) {
      this.hideBossIntro();
      const cues = {
        0: 'ORIGEN DETECTADO', 1: 'LENTE ACTIVA', 2: 'PANAL ABIERTO', 3: 'PERFORACIÓN',
        4: 'TORBELLINO EN FASE', 5: 'SUCCIÓN DE RESTOS', 6: 'NÚCLEO DUAL', 7: 'PULSO TÉRMICO',
        8: 'CARRILES DE CAZA', 9: 'RETÍCULA PREDICTIVA', 10: 'DEFENSA TERMINAL',
      };
      const accent = (def && def.palette && def.palette.accent) || '#c66c68';
      const node = document.createElement('div');
      node.className = 'boss-intro';
      node.style.borderColor = accent;
      node.style.pointerEvents = 'none';
      const nodeLabel = def.id === 0 ? 'PRÓLOGO - LA SEMILLA' : 'NODO ' + pad2(def.id);
      const cue = cues[def.id] || 'CONTACTO HOSTIL';
      node.innerHTML = '<span style="color:' + escapeHtml(accent) + '">' + nodeLabel + ' · ' + cue + '</span><strong>' + escapeHtml(def.name) + '</strong><p>' + escapeHtml(line || def.intro) + '</p>';
      document.body.appendChild(node);
      window.setTimeout(() => node.classList.add('visible'), 20);
      window.setTimeout(() => { if (node.isConnected) node.classList.remove('visible'); }, 1950);
      window.setTimeout(() => node.remove(), 2350);
    },
    hideBossIntro() { document.querySelectorAll('.boss-intro').forEach((node) => node.remove()); },
    showBanner(text, ms) {
      const el = byId('banner');
      el.textContent = text;
      el.classList.add('show');
      window.clearTimeout(bannerTimer);
      bannerTimer = window.setTimeout(() => el.classList.remove('show'), Number(ms) || 1800);
    },
    showToast(text, type, ms) {
      const toast = document.createElement('div');
      toast.className = 'toast ' + (type || '');
      toast.textContent = text;
      byId('toasts').appendChild(toast);
      window.setTimeout(() => toast.remove(), Number(ms) || 3900);
      // Sonidos por tipo de toast
      if (type === 'loot') A.sfxToastLoot();
      else if (type === 'memory') A.sfxToastMemory();
      else if (type === 'error') A.sfxToastError();
    },
    openDialogue,
    speakerPortraitKey,
    speakerPortraits: SPEAKER_PORTRAITS,
    speakerFuryPortraits: SPEAKER_FURY_PORTRAITS,
    speakerPortraitFor,
    closeDialogue,
    openSceneViewer,
    closeSceneViewer,
    sceneOpen,
    /* La lectura de KRAKEN se queda un poco mas en pantalla que un aviso. */
    showKrakenNote(text) {
      if (text) this.showToast(text, 'memory', 6500);
    },
    refreshWorld() { buildBackground(); },
    refreshCoop() { if (activeTab === 'coop' && !overlay.hidden) renderScreen('coop'); },
    showModChoice(choices, def) {
      if (!panel || !overlay || !Array.isArray(choices) || !choices.length) return false;
      overlay.hidden = false;
      renderScreen('mod-choice', { choices, def });
      return true;
    },
    showPressLuckChoice(info) {
      if (!panel || !overlay || !info) return false;
      overlay.hidden = false;
      renderScreen('press-luck', info);
      return true;
    },
    showGameOver(run) { if (NK.narrative && NK.narrative.resetDialogue) NK.narrative.resetDialogue(); else closeStripDialogue(); if (!state.multiplayerActive && !state.multiplayerSession) { if (NK.save && typeof NK.save.recordRun === 'function') NK.save.recordRun(); } overlay.hidden = false; renderScreen('over', run); const lb = document.getElementById('copy-session-log-btn'); if (lb) lb.hidden = false; const sb = document.getElementById('copy-seed-link-btn'); if (sb) sb.hidden = false; },
    showWin(run) { if (NK.narrative && NK.narrative.resetDialogue) NK.narrative.resetDialogue(); else closeStripDialogue(); if (!state.multiplayerActive && !state.multiplayerSession) { if (NK.save && typeof NK.save.recordRun === 'function') NK.save.recordRun(); } overlay.hidden = false; renderScreen('win', run); const lb = document.getElementById('copy-session-log-btn'); if (lb) lb.hidden = false; const sb = document.getElementById('copy-seed-link-btn'); if (sb) sb.hidden = false; },
    copyRunLink() {
      let full = '';
      try {
        const seed = (NK.rng && typeof NK.rng.getSeed === 'function') ? NK.rng.getSeed() : '';
        const ship = (NK.save && NK.save.data && NK.save.data.settings && NK.save.data.settings.ship) || state.shipKey || 'vega';
        const difficulty = (NK.save && NK.save.data && NK.save.data.settings && NK.save.data.settings.difficulty) || state.difficulty || 'contencion';
        const mode = (NK.save && NK.save.data && NK.save.data.settings && NK.save.data.settings.runMode) || state.runMode || 'campana';
        const params = new URLSearchParams();
        params.set('seed', String(seed));
        params.set('ship', ship);
        params.set('difficulty', difficulty);
        params.set('mode', mode);
        let base = '';
        try { base = (typeof location !== 'undefined' && location.origin && location.protocol !== 'file:') ? (location.origin + location.pathname) : ((typeof location !== 'undefined' && location.href) ? location.href.split('?')[0] : ''); } catch (e) { base = ''; }
        full = base + '?' + params.toString();
      } catch (e) { full = ''; }

      const fallbackCopy = (text) => {
        let ok = false;
        try {
          const ta = document.createElement('textarea');
          ta.value = text;
          ta.setAttribute('readonly', '');
          ta.style.position = 'fixed';
          ta.style.left = '-9999px';
          document.body.appendChild(ta);
          ta.focus();
          ta.select();
          ok = (typeof document.execCommand === 'function') && document.execCommand('copy');
          document.body.removeChild(ta);
        } catch (e) { ok = false; }
        if (ok) { try { ui.showToast('ENLACE COPIADO', 'memory'); } catch (e) {} return; }
        try {
          const prev = document.getElementById('copy-link-fallback');
          if (prev) prev.remove();
          const box = document.createElement('div');
          box.id = 'copy-link-fallback';
          box.style.cssText = 'position:fixed;bottom:12px;left:12px;right:12px;z-index:9999;background:#11191f;border:1px solid #78c9c1;padding:8px;border-radius:4px;color:#d9e2e6;font:12px monospace;';
          const label = document.createElement('div');
          label.textContent = 'Copia el enlace manualmente:';
          const input = document.createElement('input');
          input.type = 'text';
          input.value = text;
          input.readOnly = true;
          input.style.cssText = 'width:100%;margin-top:4px;';
          box.appendChild(label);
          box.appendChild(input);
          document.body.appendChild(box);
          input.focus();
          input.select();
        } catch (e) { /* ignore */ }
        try { ui.showToast('ENLACE VISIBLE PARA COPIAR', 'memory'); } catch (e) {}
      };

      let copied = false;
      try {
        if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
          const pr = navigator.clipboard.writeText(full);
          if (pr && typeof pr.then === 'function') {
            pr.then(function () { try { ui.showToast('ENLACE COPIADO', 'memory'); } catch (e) {} }, function () { fallbackCopy(full); });
            return;
          }
          copied = true;
        }
      } catch (e) { copied = false; }
      if (copied) { try { ui.showToast('ENLACE COPIADO', 'memory'); } catch (e) {} }
      else { fallbackCopy(full); }
    },
    copyScoreResult() {
      const st = state;
      try {
        const score = st.score || 0;
        const nodeIndex = st.nodeIndex || 0;
        const difficulty = (NK.save && NK.save.data && NK.save.data.settings && NK.save.data.settings.difficulty) || 'contencion';
        const runMode = (NK.save && NK.save.data && NK.save.data.settings && NK.save.data.settings.runMode) || 'campana';
        const seed = (NK.rng && typeof NK.rng.getSeed === 'function') ? NK.rng.getSeed() : '';
        const graze = st.graze || 0;
        const sealBroken = !!st.sealBroken;
        const text = 'SCORE: ' + score + ' | NODO: ' + nodeIndex + ' | RUTA: ' + String(difficulty).toUpperCase() + ' | MODO: ' + String(runMode) + ' | SEMILLA: ' + String(seed) + ' | GRAZE: ' + graze + ' | SELLO: ' + (sealBroken ? 'ROTO' : 'INTACTO');
        let copied = false;
        try {
          if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
            const pr = navigator.clipboard.writeText(text);
            if (pr && typeof pr.then === 'function') {
              pr.then(function () { try { ui.showToast('RESULTADO COPIADO', 'memory'); } catch (e) {} }, function () {
                const ta = document.createElement('textarea');
                ta.value = text; ta.style.position = 'fixed'; ta.style.left = '-9999px';
                document.body.appendChild(ta); ta.focus(); ta.select();
                const ok = (typeof document.execCommand === 'function') && document.execCommand('copy');
                document.body.removeChild(ta);
                try { ui.showToast(ok ? 'RESULTADO COPIADO' : 'RESULTADO VISIBLE PARA COPIAR', 'memory'); } catch (e2) {}
              });
              return;
            }
            copied = true;
          }
        } catch (e) { copied = false; }
        if (copied) { try { ui.showToast('RESULTADO COPIADO', 'memory'); } catch (e) {} }
        else {
          const ta = document.createElement('textarea');
          ta.value = text; ta.style.position = 'fixed'; ta.style.left = '-9999px';
          document.body.appendChild(ta); ta.focus(); ta.select();
          const ok = (typeof document.execCommand === 'function') && document.execCommand('copy');
          document.body.removeChild(ta);
          try { ui.showToast(ok ? 'RESULTADO COPIADO' : 'RESULTADO VISIBLE PARA COPIAR', 'memory'); } catch (e) {}
        }
      } catch (err) { try { ui.showToast('ERROR AL COPIAR RESULTADO', 'memory'); } catch (e2) {} }
    },
    copySessionLog() {
      try {
        const text = (NK.sessionLog && typeof NK.sessionLog.toText === 'function') ? NK.sessionLog.toText() : '';
        if (!text) { try { ui.showToast('REGISTRO VACIO', 'memory'); } catch (e) {} return; }
        const fallbackLog = () => {
          try {
            const ta = document.createElement('textarea');
            ta.value = text; ta.style.position = 'fixed'; ta.style.left = '-9999px';
            document.body.appendChild(ta); ta.focus(); ta.select();
            const ok = (typeof document.execCommand === 'function') && document.execCommand('copy');
            document.body.removeChild(ta);
            try { ui.showToast(ok ? 'REGISTRO COPIADO' : 'REGISTRO VISIBLE PARA COPIAR', 'memory'); } catch (e) {}
          } catch (e) { try { ui.showToast('ERROR AL COPIAR REGISTRO', 'memory'); } catch (e2) {} }
        };
        let copied = false;
        try {
          if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
            const pr = navigator.clipboard.writeText(text);
            if (pr && typeof pr.then === 'function') {
              pr.then(function () { try { ui.showToast('REGISTRO COPIADO', 'memory'); } catch (e) {} }, fallbackLog);
              return;
            }
            copied = true;
          }
        } catch (e) { copied = false; }
        if (copied) { try { ui.showToast('REGISTRO COPIADO', 'memory'); } catch (e) {} }
        else fallbackLog();
      } catch (err) { try { ui.showToast('ERROR AL COPIAR REGISTRO', 'memory'); } catch (e2) {} }
    },
    showRouteChoice(route) { overlay.hidden = false; ui.showHUD(false); renderScreen('route', route); },
    showRelicChoice(key, options) { overlay.hidden = false; ui.showHUD(false); renderScreen('relic-choice', { key, guest: !!(options && options.guest) }); },
    closeRelicChoice() { overlay.hidden = true; ui.showHUD(true); },
    refreshMeta() { if (!overlay.hidden) renderScreen(activeTab); },
  };
  ui.clearRenderFault = clearRenderFault;
  ui.resetNodeEnvironment = resetNodeEnvironment;
  ui.drawEcosystemState = drawEcosystemState;
  const RUN_CARD_URL = 'https://kratos1430d.github.io/Eco-Protocolo-Kraken/';
  let runCardLastRun = null;
  let runCardBound = false;
  let runCardReturnFocus = null;

  function clampCardText(value, maxLen) {
    const clean = String(value == null ? '' : value).replace(/\s+/g, ' ').trim();
    if (!maxLen || clean.length <= maxLen) return clean;
    return clean.slice(0, Math.max(1, maxLen - 1)).trimEnd() + '…';
  }

  function formatCardTime(seconds) {
    const total = Math.max(0, Math.floor(Number(seconds) || 0));
    if (!total) return '';
    const hrs = Math.floor(total / 3600);
    const mins = Math.floor((total % 3600) / 60);
    const secs = total % 60;
    if (hrs > 0) return String(hrs).padStart(2, '0') + ':' + String(mins).padStart(2, '0') + ':' + String(secs).padStart(2, '0');
    return String(mins).padStart(2, '0') + ':' + String(secs).padStart(2, '0');
  }

  function formatCardScore(value) {
    const n = Math.max(0, Math.floor(Number(value) || 0));
    if (NK.utils && typeof NK.utils.formatScore === 'function') return String(NK.utils.formatScore(n));
    return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  }

  function resolveCardMode(run) {
    const key = String((run && run.difficultyKey) || (state.diff && state.diff.key) || state.difficulty || '').toLowerCase();
    const label = String((run && run.difficulty) || (state.diff && state.diff.label) || '').toLowerCase();
    if (key === 'maximo' || label.includes('abismo')) return { id: 'abismo', label: 'ABISMO' };
    if (key === 'cero' || label.includes('cero')) return { id: 'cero', label: 'CERO' };
    if (key === 'cerco' || label.includes('cerco')) return { id: 'cerco', label: 'CERCO' };
    if (key === 'contencion' || label.includes('contenc')) return { id: 'contencion', label: 'CONTENCIÓN' };
    return { id: 'normal', label: 'NORMAL' };
  }

  function buildRunCardData(run) {
    const src = run || state.lastRun || {};
    const mode = resolveCardMode(src);
    const victory = !!src.victory;
    const rawNode = Number(src.node != null ? src.node : state.nodeIndex);
    const node = Number.isFinite(rawNode) ? Math.max(0, Math.min(99, Math.round(rawNode))) : 0;
    const rawCycle = Number(src.cycle != null ? src.cycle : state.cycle);
    const cycle = Number.isFinite(rawCycle) ? Math.max(1, Math.min(99, Math.round(rawCycle))) : 1;
    const score = Math.max(0, Math.floor(Number(src.score != null ? src.score : state.score) || 0));
    const ship = clampCardText(src.ship || (state.ship && state.ship.name) || 'ECO-05', 22);
    const elapsedSec = src.elapsed != null ? Number(src.elapsed) : Number(state.elapsed || 0);
    const sealBroken = src.sealBroken != null ? !!src.sealBroken : !!state.sealBroken;
    // Diagnostico real de KRAKEN basado en la sesion actual (sin inventar datos).
    let diagnosisLine = '';
    try {
      const s = NK.sessionLog && typeof NK.sessionLog.summary === 'function' ? NK.sessionLog.summary() : null;
      if (s && s.hits > 0) {
        const parts = [];
        if (s.side && s.side !== 'centro' && s.sidePct >= 50) parts.push(s.sidePct + '% de impactos por la ' + s.side);
        if (s.topAttack) parts.push('fuente: ' + String(s.topAttack).replace(/[_:-]+/g, ' '));
        if (s.worstNode) parts.push('Nodo ' + String(s.worstNode.node).padStart(2, '0') + ' (' + s.worstNode.hits + ' imp.)');
        diagnosisLine = parts.length ? parts.join(' · ') : (s.hits + (s.hits === 1 ? ' impacto registrado.' : ' impactos registrados.'));
      } else if (!sealBroken && victory) {
        diagnosisLine = 'SELLO intacto · Cero impactos registrados por KRAKEN.';
      }
    } catch (e) { /* sin resumen */ }
    if (!diagnosisLine) {
      const note = src.krakenNote || state.krakenNote || (NK.reading && typeof NK.reading.lineNow === 'function' ? NK.reading.lineNow() : '');
      diagnosisLine = note ? String(note) : (victory ? 'Lectura archivada en el Sector 5.' : 'KRAKEN conserva tu patrón para el próximo descenso.');
    }
    let shareCode = '';
    if (state.weekly && NK.weekly && typeof NK.weekly.codeFor === 'function') {
      const weeklyBest = src.weeklyBest != null ? src.weeklyBest : score;
      shareCode = NK.weekly.codeFor(state.weekly.key, weeklyBest);
    } else if (state.devDanmaku && state.devDanmaku.architect && state.devDanmaku.code) {
      shareCode = String(state.devDanmaku.code);
    }
    return {
      victory,
      ship,
      mode: mode.id,
      modeLabel: mode.label,
      node: String(node).padStart(2, '0'),
      cycle: String(cycle).padStart(2, '0'),
      score,
      scoreText: formatCardScore(score),
      timeText: formatCardTime(elapsedSec),
      sealBroken,
      sealLabel: sealBroken ? 'ROTO' : 'INTACTO',
      endingName: clampCardText(src.endingName || '', 30),
      diagnosisLine: clampCardText(diagnosisLine, 92),
      shareCode: clampCardText(shareCode, 32),
    };
  }

  function buildRunCardShareText(run) {
    const d = buildRunCardData(run);
    const lead = d.victory ? 'Incursión completada en Sector 5.' : 'Señal caída en Sector 5.';
    const parts = [
      lead,
      'ECO - Protocolo Kraken',
      'Modo: ' + d.modeLabel,
      'Nave: ' + d.ship,
      'Nodo ' + d.node,
      'Score: ' + d.scoreText,
      'SELLO: ' + d.sealLabel,
    ];
    if (d.timeText) parts.push('Tiempo: ' + d.timeText);
    if (d.diagnosisLine) parts.push('KRAKEN: ' + d.diagnosisLine);
    if (d.shareCode) parts.push('Código: ' + d.shareCode);
    return parts.join(' | ') + '\n' + RUN_CARD_URL;
  }

  function fitCardText(ctx, text, maxWidth, fontBuilder, startSize, minSize) {
    let size = startSize;
    while (size > minSize) {
      ctx.font = fontBuilder(size);
      if (ctx.measureText(text).width <= maxWidth) break;
      size -= 2;
    }
    ctx.font = fontBuilder(size);
    let out = text;
    if (ctx.measureText(out).width > maxWidth) {
      while (out.length > 1 && ctx.measureText(out + '…').width > maxWidth) out = out.slice(0, -1);
      out = out.trimEnd() + '…';
    }
    return { text: out, size };
  }

  function cardRoundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function renderRunCard(canvas, run) {
    if (!canvas || typeof canvas.getContext !== 'function') return null;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    const W = 1080;
    const H = 1080;
    canvas.width = W;
    canvas.height = H;
    const d = buildRunCardData(run);

    const isCero = d.mode === 'cero';
    const isAbismo = d.mode === 'abismo';
    const palette = isAbismo
      ? { bgTop: '#1b070e', bgBot: '#08050a', panel: '#14080f', accent: '#a84e58', secondary: '#d19a62', text: '#e8e2d2', muted: '#b99da0', line: 'rgba(168,78,88,.48)' }
      : isCero
        ? { bgTop: '#060911', bgBot: '#03050a', panel: '#0b101b', accent: '#e8e2d2', secondary: '#78d8c2', text: '#e8e2d2', muted: '#99a8b2', line: 'rgba(232,226,210,.38)' }
        : { bgTop: '#111728', bgBot: '#080d1a', panel: '#111728', accent: '#78d8c2', secondary: '#d19a62', text: '#e8e2d2', muted: '#9fb0ba', line: 'rgba(120,216,194,.36)' };

    // Fondo principal (100% vectorial, nunca contamina el canvas).
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, palette.bgTop);
    bg.addColorStop(1, palette.bgBot);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Atmosfera sutil por variante.
    const glow = ctx.createRadialGradient(W * 0.5, isCero ? H * 0.34 : H * 0.22, 40, W * 0.5, H * 0.3, 620);
    glow.addColorStop(0, isAbismo ? 'rgba(168,78,88,.30)' : isCero ? 'rgba(120,216,194,.12)' : 'rgba(120,216,194,.18)');
    glow.addColorStop(1, 'rgba(8,13,26,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    // Detalle geometrico de fondo (reticula/grietas).
    ctx.save();
    ctx.strokeStyle = isAbismo ? 'rgba(168,78,88,.14)' : isCero ? 'rgba(232,226,210,.08)' : 'rgba(120,216,194,.08)';
    ctx.lineWidth = isCero ? 1 : 1.5;
    if (isCero) {
      // CERO: lineas tensas minimalistas.
      ctx.beginPath();
      ctx.moveTo(64, 152); ctx.lineTo(W - 64, 152);
      ctx.moveTo(64, H - 152); ctx.lineTo(W - 64, H - 152);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(120,216,194,.16)';
      ctx.beginPath();
      ctx.arc(W - 140, 220, 74, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(W - 230, 220); ctx.lineTo(W - 50, 220);
      ctx.moveTo(W - 140, 130); ctx.lineTo(W - 140, 310);
      ctx.stroke();
    } else if (isAbismo) {
      // ABISMO: fisuras diagonales carmesi.
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 210); ctx.lineTo(290, 90); ctx.lineTo(540, 175); ctx.lineTo(840, 62); ctx.lineTo(W, 145);
      ctx.moveTo(0, 860); ctx.lineTo(310, 760); ctx.lineTo(620, 895); ctx.lineTo(W, 740);
      ctx.stroke();
    } else {
      for (let i = 1; i <= 5; i++) {
        ctx.beginPath();
        ctx.moveTo(64, i * 180);
        ctx.lineTo(W - 64, i * 180);
        ctx.stroke();
      }
    }
    ctx.restore();

    // Marco principal.
    ctx.strokeStyle = palette.line;
    ctx.lineWidth = isCero ? 2 : 3;
    cardRoundRect(ctx, 44, 44, W - 88, H - 88, isCero ? 10 : 26);
    ctx.stroke();

    // Escuadras de esquina.
    ctx.strokeStyle = palette.accent;
    ctx.lineWidth = isCero ? 4 : 6;
    const corner = 34;
    const drawCorner = (x, y, dx, dy) => {
      ctx.beginPath();
      ctx.moveTo(x + dx * corner, y);
      ctx.lineTo(x, y);
      ctx.lineTo(x, y + dy * corner);
      ctx.stroke();
    };
    drawCorner(44, 44, 1, 1);
    drawCorner(W - 44, 44, -1, 1);
    drawCorner(44, H - 44, 1, -1);
    drawCorner(W - 44, H - 44, -1, -1);

    // Cabecera.
    ctx.textBaseline = 'top';
    ctx.fillStyle = palette.accent;
    ctx.font = '700 22px "Cascadia Mono", Consolas, monospace';
    ctx.fillText('SECTOR 5  //  REGISTRO DE INCURSIÓN', 88, 92);

    // Pastilla de modo (CERO / ABISMO / CERCO / CONTENCION / NORMAL).
    const modeBadge = isCero ? 'PROTOCOLO CERO' : isAbismo ? 'PROTOCOLO ABISMO' : d.modeLabel;
    ctx.font = '700 22px "Cascadia Mono", Consolas, monospace';
    const badgeW = Math.min(340, ctx.measureText(modeBadge).width + 44);
    const badgeX = W - 88 - badgeW;
    ctx.fillStyle = isAbismo ? 'rgba(168,78,88,.24)' : isCero ? 'rgba(232,226,210,.10)' : 'rgba(120,216,194,.16)';
    cardRoundRect(ctx, badgeX, 82, badgeW, 50, isCero ? 6 : 25);
    ctx.fill();
    ctx.strokeStyle = palette.accent;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = palette.accent;
    ctx.textAlign = 'center';
    ctx.fillText(modeBadge, badgeX + badgeW / 2, 95);
    ctx.textAlign = 'left';

    // Titulo de resultado.
    const statusTitle = d.victory ? (d.endingName || 'INCURSIÓN COMPLETADA') : 'SEÑAL INTERRUMPIDA';
    const fittedTitle = fitCardText(ctx, statusTitle.toUpperCase(), W - 176, (sz) => '800 ' + sz + 'px system-ui, -apple-system, "Segoe UI", sans-serif', 56, 32);
    ctx.fillStyle = palette.text;
    ctx.fillText(fittedTitle.text, 88, 166);

    // Bloque de puntuacion hero.
    ctx.fillStyle = palette.panel;
    cardRoundRect(ctx, 88, 250, W - 176, 184, isCero ? 8 : 20);
    ctx.fill();
    ctx.strokeStyle = palette.line;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = palette.muted;
    ctx.font = '700 20px "Cascadia Mono", Consolas, monospace';
    ctx.fillText('PUNTUACIÓN', 124, 278);

    const fittedScore = fitCardText(ctx, d.scoreText, W - 248, (sz) => '800 ' + sz + 'px "Cascadia Mono", Consolas, monospace', 98, 48);
    ctx.fillStyle = d.victory ? palette.secondary : palette.accent;
    ctx.fillText(fittedScore.text, 124, 316);

    // Cuadricula de metricas (2x2).
    const cells = [
      { label: 'NAVE', value: d.ship, color: palette.text },
      { label: 'NODO ALCANZADO', value: 'NODO ' + d.node + (d.cycle !== '01' ? ' · C' + d.cycle : ''), color: palette.text },
      { label: 'SELLO', value: d.sealLabel, color: d.sealBroken ? '#a84e58' : '#78d8c2' },
      { label: 'TIEMPO SOBREVIVIDO', value: d.timeText || '--:--', color: d.timeText ? palette.secondary : palette.muted },
    ];
    const gap = 20;
    const cellW = (W - 176 - gap) / 2;
    const cellH = 128;
    const startY = 456;
    cells.forEach((cell, i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const cx = 88 + col * (cellW + gap);
      const cy = startY + row * (cellH + gap);
      ctx.fillStyle = palette.panel;
      cardRoundRect(ctx, cx, cy, cellW, cellH, isCero ? 6 : 16);
      ctx.fill();
      ctx.strokeStyle = (cell.label === 'SELLO')
        ? (d.sealBroken ? 'rgba(168,78,88,.68)' : 'rgba(120,216,194,.62)')
        : palette.line;
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = palette.muted;
      ctx.font = '700 18px "Cascadia Mono", Consolas, monospace';
      ctx.fillText(cell.label, cx + 26, cy + 22);

      const fv = fitCardText(ctx, cell.value, cellW - 52, (sz) => '800 ' + sz + 'px "Cascadia Mono", Consolas, monospace', 40, 22);
      ctx.fillStyle = cell.color;
      ctx.fillText(fv.text, cx + 26, cy + 60);
    });

    // Bloque de Diagnostico de KRAKEN + codigo compartible (semanal / Arquitecto).
    const diagY = startY + (cellH * 2) + gap + 22;
    const diagH = 132;
    ctx.fillStyle = isAbismo ? 'rgba(168,78,88,.14)' : 'rgba(120,216,194,.08)';
    cardRoundRect(ctx, 88, diagY, W - 176, diagH, isCero ? 6 : 16);
    ctx.fill();
    ctx.strokeStyle = palette.accent;
    ctx.lineWidth = 1.8;
    ctx.stroke();

    ctx.fillStyle = palette.accent;
    ctx.font = '700 18px "Cascadia Mono", Consolas, monospace';
    ctx.fillText('DIAGNÓSTICO DE KRAKEN', 114, diagY + 22);

    if (d.shareCode) {
      ctx.fillStyle = palette.secondary;
      ctx.textAlign = 'right';
      ctx.font = '700 18px "Cascadia Mono", Consolas, monospace';
      ctx.fillText('CÓDIGO · ' + d.shareCode, W - 114, diagY + 22);
      ctx.textAlign = 'left';
    }

    const fittedDiag = fitCardText(ctx, d.diagnosisLine || 'Lectura archivada en el Sector 5.', W - 228, (sz) => '600 ' + sz + 'px system-ui, -apple-system, "Segoe UI", sans-serif', 28, 18);
    ctx.fillStyle = palette.text;
    ctx.fillText(fittedDiag.text, 114, diagY + 64);

    // Pie de pagina con marca + URL publica.
    const footY = H - 144;
    ctx.strokeStyle = palette.line;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(88, footY - 22);
    ctx.lineTo(W - 88, footY - 22);
    ctx.stroke();

    // Emblema vectorial "E".
    ctx.fillStyle = isAbismo ? 'rgba(168,78,88,.22)' : 'rgba(120,216,194,.16)';
    cardRoundRect(ctx, 88, footY + 4, 68, 68, isCero ? 8 : 16);
    ctx.fill();
    ctx.strokeStyle = palette.accent;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = palette.accent;
    ctx.font = '800 40px "Cascadia Mono", Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('E', 122, footY + 19);
    ctx.textAlign = 'left';

    ctx.fillStyle = palette.text;
    ctx.font = '800 28px system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.fillText('ECO - PROTOCOLO KRAKEN', 176, footY + 8);
    ctx.fillStyle = palette.muted;
    ctx.font = '500 20px "Cascadia Mono", Consolas, monospace';
    const fittedUrl = fitCardText(ctx, RUN_CARD_URL, W - 264, (sz) => '500 ' + sz + 'px "Cascadia Mono", Consolas, monospace', 20, 14);
    ctx.fillText(fittedUrl.text, 176, footY + 46);

    return d;
  }

  function runCardBlob(canvas) {
    return new Promise((resolve) => {
      if (canvas && typeof canvas.toBlob === 'function') {
        try {
          canvas.toBlob((blob) => resolve(blob || null), 'image/png');
          return;
        } catch (e) { /* fallback */ }
      }
      resolve(null);
    });
  }

  function downloadRunCardPng(canvas, data) {
    const fileName = 'eco-kraken-nodo-' + (data ? data.node : '00') + '.png';
    return runCardBlob(canvas).then((blob) => {
      let url = '';
      try {
        url = blob ? URL.createObjectURL(blob) : (canvas && canvas.toDataURL ? canvas.toDataURL('image/png') : '');
      } catch (e) { return false; }
      if (!url) return false;
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      if (blob) window.setTimeout(() => { try { URL.revokeObjectURL(url); } catch (e) {} }, 1500);
      if (ui && ui.showToast) ui.showToast('TARJETA PNG DESCARGADA', 'memory');
      return true;
    });
  }

  function shareRunCard(canvas, data) {
    const text = buildRunCardShareText(runCardLastRun);
    const fileName = 'eco-kraken-nodo-' + (data ? data.node : '00') + '.png';
    return runCardBlob(canvas).then((blob) => {
      if (blob && typeof File === 'function' && navigator && typeof navigator.canShare === 'function' && typeof navigator.share === 'function') {
        const file = new File([blob], fileName, { type: 'image/png' });
        let canShareFiles = false;
        try { canShareFiles = navigator.canShare({ files: [file] }); } catch (e) { canShareFiles = false; }
        if (canShareFiles) {
          return navigator.share({ title: 'Eco - Protocolo Kraken', text, files: [file] })
            .then(() => { if (ui && ui.showToast) ui.showToast('INCURSIÓN COMPARTIDA', 'memory'); return true; })
            .catch(() => false);
        }
      }
      return downloadRunCardPng(canvas, data);
    });
  }

  function copyRunCardText() {
    const text = buildRunCardShareText(runCardLastRun);
    const fallback = () => {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.cssText = 'position:fixed;left:-9999px;top:0';
        document.body.appendChild(ta);
        ta.select();
        const ok = document.execCommand && document.execCommand('copy');
        ta.remove();
        if (ui && ui.showToast) ui.showToast(ok ? 'TEXTO COPIADO' : 'NO SE PUDO COPIAR', 'memory');
        return !!ok;
      } catch (e) {
        if (ui && ui.showToast) ui.showToast('NO SE PUDO COPIAR', 'memory');
        return false;
      }
    };
    if (navigator && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      return navigator.clipboard.writeText(text)
        .then(() => { if (ui && ui.showToast) ui.showToast('TEXTO COPIADO', 'memory'); return true; })
        .catch(() => fallback());
    }
    return Promise.resolve(fallback());
  }

  function closeRunCardModal() {
    const modal = byId('run-card-modal');
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    if (runCardReturnFocus && runCardReturnFocus.isConnected && typeof runCardReturnFocus.focus === 'function') {
      runCardReturnFocus.focus();
    }
    runCardReturnFocus = null;
  }

  function bindRunCardModal() {
    if (runCardBound) return;
    const modal = byId('run-card-modal');
    if (!modal) return;
    runCardBound = true;
    const closeBtn = byId('run-card-close');
    const shareBtn = byId('run-card-share');
    const dlBtn = byId('run-card-download');
    const copyBtn = byId('run-card-copy');
    const canvas = byId('run-card-canvas');
    if (closeBtn) closeBtn.addEventListener('click', closeRunCardModal);
    if (shareBtn) shareBtn.addEventListener('click', () => { shareRunCard(canvas, buildRunCardData(runCardLastRun)); });
    if (dlBtn) dlBtn.addEventListener('click', () => { downloadRunCardPng(canvas, buildRunCardData(runCardLastRun)); });
    if (copyBtn) copyBtn.addEventListener('click', () => { copyRunCardText(); });
    modal.addEventListener('click', (event) => {
      if (event.target === modal) closeRunCardModal();
    });
    document.addEventListener('keydown', (event) => {
      if (!modal || modal.hidden) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        closeRunCardModal();
      } else if (event.key === 'Tab') {
        const focusables = Array.from(modal.querySelectorAll('button')).filter((el) => !el.disabled);
        if (focusables.length) {
          const first = focusables[0], last = focusables[focusables.length - 1];
          if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
          else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
        }
      }
    }, true);
  }

  function openRunCardModal(run) {
    const modal = byId('run-card-modal');
    const canvas = byId('run-card-canvas');
    if (!modal || !canvas) return false;
    bindRunCardModal();
    runCardLastRun = run || state.lastRun || {
      score: Math.floor(state.score || 0),
      node: state.nodeIndex || 0,
      cycle: state.cycle || 1,
      victory: false,
      ship: state.ship && state.ship.name,
      difficulty: state.diff && state.diff.label,
      difficultyKey: state.diff && state.diff.key,
      elapsed: Math.round(state.elapsed || 0),
      sealBroken: !!state.sealBroken,
    };
    runCardReturnFocus = document.activeElement;
    modal.hidden = false;
    const draw = () => {
      if (modal.hidden) return;
      renderRunCard(canvas, runCardLastRun);
    };
    const fontsReady = (typeof document !== 'undefined' && document.fonts && document.fonts.ready)
      ? document.fonts.ready
      : null;
    if (fontsReady && typeof fontsReady.then === 'function') {
      fontsReady.then(draw, draw);
    } else {
      draw();
    }
    const shareBtn = byId('run-card-share');
    if (shareBtn) window.setTimeout(() => { if (shareBtn.isConnected && !modal.hidden) shareBtn.focus(); }, 0);
    return true;
  }

  ui.openRunCardModal = openRunCardModal;
  ui.closeRunCardModal = closeRunCardModal;
  ui.renderRunCard = renderRunCard;
  ui.buildRunCardData = buildRunCardData;
  ui.buildRunCardShareText = buildRunCardShareText;

  /* ---------------- Modo Arquitecto (reto aislado compartible) ---------------- */
  const ARCHITECT_URL_BASE = 'https://kratos1430d.github.io/Eco-Protocolo-Kraken/';
  let archBound = false;
  let archReturnFocus = null;

  function sanitizeArchSeed(raw) {
    return String(raw == null ? '' : raw).replace(/[^A-Za-z0-9_-]/g, '').slice(0, 20);
  }

  function encodeArchitectCode(cfg) {
    const c = cfg || {};
    const bossId = Math.max(1, Math.min(10, Math.round(Number(c.bossId) || 1)));
    const diffChar = c.abyss ? 'A' : 'N';
    const phaseChar = Number(c.phase) === 2 ? '2' : '1';
    const sealChar = c.sealBroken ? '0' : '1';
    const seed = sanitizeArchSeed(c.seed);
    return 'ARCH-' + String(bossId).padStart(2, '0') + '-' + diffChar + '-' + phaseChar + '-' + sealChar + (seed ? '-' + seed.toUpperCase() : '');
  }

  function decodeArchitectCode(raw) {
    if (typeof raw !== 'string') return null;
    const clean = raw.trim().toUpperCase();
    const m = clean.match(/^ARCH-(\d{2})-([NA])-([12])-([01])(?:-([A-Z0-9_-]{1,20}))?$/);
    if (!m) return null;
    const bossId = Number(m[1]);
    if (!Number.isInteger(bossId) || bossId < 1 || bossId > 10) return null;
    return {
      bossId,
      abyss: m[2] === 'A',
      phase: Number(m[3]) === 2 ? 2 : 1,
      sealBroken: m[4] === '0',
      seed: m[5] || '',
    };
  }

  function archReadForm() {
    const bossEl = byId('arch-boss');
    const diffEl = byId('arch-diff');
    const phaseEl = byId('arch-phase');
    const sealEl = byId('arch-seal');
    const seedEl = byId('arch-seed');
    return {
      bossId: bossEl ? Number(bossEl.value) || 1 : 1,
      abyss: !!(diffEl && diffEl.value === 'abismo'),
      phase: phaseEl && Number(phaseEl.value) === 2 ? 2 : 1,
      sealBroken: !!(sealEl && sealEl.value === '0'),
      seed: seedEl ? sanitizeArchSeed(seedEl.value) : '',
    };
  }

  function archApplyForm(cfg) {
    const bossEl = byId('arch-boss');
    const diffEl = byId('arch-diff');
    const phaseEl = byId('arch-phase');
    const sealEl = byId('arch-seal');
    const seedEl = byId('arch-seed');
    if (bossEl) bossEl.value = String(Math.max(1, Math.min(10, Number(cfg.bossId) || 1)));
    if (diffEl) diffEl.value = cfg.abyss ? 'abismo' : 'normal';
    if (phaseEl) phaseEl.value = Number(cfg.phase) === 2 ? '2' : '1';
    if (sealEl) sealEl.value = cfg.sealBroken ? '0' : '1';
    if (seedEl) seedEl.value = sanitizeArchSeed(cfg.seed);
  }

  function archSetStatus(text, tone) {
    const el = byId('arch-status');
    if (!el) return;
    el.textContent = text;
    el.className = 'run-card-note' + (tone ? ' is-' + tone : '');
  }

  function archSyncCode() {
    const codeEl = byId('arch-code');
    if (codeEl) codeEl.value = encodeArchitectCode(archReadForm());
  }

  function copyArchitectText(text, okMsg) {
    const fallback = () => {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.cssText = 'position:fixed;left:-9999px;top:0';
        document.body.appendChild(ta);
        ta.select();
        const ok = document.execCommand && document.execCommand('copy');
        ta.remove();
        if (ui && ui.showToast) ui.showToast(ok ? okMsg : 'NO SE PUDO COPIAR', 'memory');
        archSetStatus(ok ? okMsg : 'No se pudo copiar automáticamente.', ok ? 'ok' : 'error');
      } catch (e) {
        archSetStatus('No se pudo copiar automáticamente.', 'error');
      }
    };
    if (navigator && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      navigator.clipboard.writeText(text)
        .then(() => {
          if (ui && ui.showToast) ui.showToast(okMsg, 'memory');
          archSetStatus(okMsg, 'ok');
        })
        .catch(() => fallback());
    } else fallback();
  }

  function closeArchitectModal() {
    const modal = byId('architect-modal');
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    if (archReturnFocus && archReturnFocus.isConnected && typeof archReturnFocus.focus === 'function') archReturnFocus.focus();
    archReturnFocus = null;
  }

  function bindArchitectModal() {
    if (archBound) return;
    const modal = byId('architect-modal');
    if (!modal) return;
    archBound = true;
    const bossEl = byId('arch-boss');
    if (bossEl && !bossEl.options.length && Array.isArray(NK.BOSSES)) {
      NK.BOSSES.forEach((b) => {
        const opt = document.createElement('option');
        opt.value = String(b.id);
        opt.textContent = 'NODO ' + pad2(b.id) + ' - ' + b.name;
        bossEl.appendChild(opt);
      });
    }
    ['arch-boss', 'arch-diff', 'arch-phase', 'arch-seal', 'arch-seed'].forEach((id) => {
      const el = byId(id);
      if (el) el.addEventListener('change', () => { archSyncCode(); archSetStatus('Código actualizado.', ''); });
      if (id === 'arch-seed' && el) el.addEventListener('input', archSyncCode);
    });
    const closeBtn = byId('arch-close');
    const loadBtn = byId('arch-load');
    const launchBtn = byId('arch-launch');
    const copyCodeBtn = byId('arch-copy-code');
    const copyLinkBtn = byId('arch-copy-link');
    if (closeBtn) closeBtn.addEventListener('click', closeArchitectModal);
    if (loadBtn) loadBtn.addEventListener('click', () => {
      const codeEl = byId('arch-code');
      const parsed = decodeArchitectCode(codeEl ? codeEl.value : '');
      if (!parsed) {
        archSetStatus('Código inválido. Usa formato ARCH-01-N-1-1[-SEMILLA].', 'error');
        return;
      }
      archApplyForm(parsed);
      archSyncCode();
      archSetStatus('Código cargado correctamente.', 'ok');
    });
    if (launchBtn) launchBtn.addEventListener('click', () => {
      const cfg = archReadForm();
      closeArchitectModal();
      if (NK.director && typeof NK.director.startRun === 'function') {
        NK.director.startRun({
          devBoss: cfg.bossId,
          devAbyss: cfg.abyss,
          devPhase: cfg.phase,
          devSealBroken: cfg.sealBroken,
          devSeed: cfg.seed,
          devArchitect: true,
        });
      }
    });
    if (copyCodeBtn) copyCodeBtn.addEventListener('click', () => {
      const code = encodeArchitectCode(archReadForm());
      copyArchitectText(code, 'CÓDIGO ARQUITECTO COPIADO');
    });
    if (copyLinkBtn) copyLinkBtn.addEventListener('click', () => {
      const code = encodeArchitectCode(archReadForm());
      copyArchitectText(ARCHITECT_URL_BASE + '?arch=' + encodeURIComponent(code), 'ENLACE DE RETO COPIADO');
    });
    modal.addEventListener('click', (event) => {
      if (event.target === modal) closeArchitectModal();
    });
    document.addEventListener('keydown', (event) => {
      if (!modal || modal.hidden) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        closeArchitectModal();
      } else if (event.key === 'Tab') {
        const focusables = Array.from(modal.querySelectorAll('button, select, input')).filter((el) => !el.disabled);
        if (focusables.length) {
          const first = focusables[0], last = focusables[focusables.length - 1];
          if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
          else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
        }
      }
    }, true);
  }

  function openArchitectModal(prefillCfg) {
    const modal = byId('architect-modal');
    if (!modal) return false;
    bindArchitectModal();
    if (prefillCfg) archApplyForm(prefillCfg);
    archSyncCode();
    archSetStatus(prefillCfg ? 'Reto cargado desde enlace.' : 'Edita los parámetros o pega un código ARCH-…', prefillCfg ? 'ok' : '');
    archReturnFocus = document.activeElement;
    modal.hidden = false;
    const bossEl = byId('arch-boss');
    if (bossEl) window.setTimeout(() => { if (bossEl.isConnected && !modal.hidden) bossEl.focus(); }, 0);
    return true;
  }

  ui.openArchitectModal = openArchitectModal;
  ui.closeArchitectModal = closeArchitectModal;
  ui.encodeArchitectCode = encodeArchitectCode;
  ui.decodeArchitectCode = decodeArchitectCode;
  ui.drawSpiralSeam = drawSpiralSeam;
  ui.ecosystemAnatomyShape = ecosystemAnatomyShape;
  ui.universalAtlases = { keys: UNIVERSAL_ATLAS_KEYS, grids: UNIVERSAL_ATLAS_GRIDS };
  ui.spriteAtlasImage = spriteAtlasImage;
  ui.drawUniversalAtlasCell = drawUniversalAtlasCell;
  ui.laserKit = { atlases: LASER_ATLAS_KEYS, caps: LASER_CAP_WIDTH, drawTiledBeam3Slice, drawLaserRails, drawBossBeamSprite };
  NK.ui = ui;

  // Boton dinamico para copiar resultado de la partida (idea 5, tanda 3)
  (function initCopyButton() {
    if (document.getElementById('copy-score-btn')) return;
    const btn = document.createElement('button');
    btn.id = 'copy-score-btn';
    btn.textContent = 'COPIAR RESULTADO (SCORE + RUTA + SEMILLA)';
    btn.style.cssText = 'position:fixed;bottom:12px;right:12px;z-index:120;padding:8px 12px;font-size:11px;background:#1a1a1a;color:#e8e2d2;border:1px solid #78d8c2;border-radius:4px;cursor:pointer;font-family:inherit;opacity:.9;';
    btn.hidden = true;
    btn.addEventListener('click', function () {
      try { ui.copyScoreResult(); } catch (e) { try { ui.showToast('ERROR AL COPIAR RESULTADO', 'memory'); } catch (e2) {} }
    });
    document.body.appendChild(btn);
  })();

  // Boton para copiar el registro de sesion (solo memoria)
  (function initSessionLogButton() {
    if (document.getElementById('copy-session-log-btn')) return;
    const btn = document.createElement('button');
    btn.id = 'copy-session-log-btn';
    btn.textContent = 'COPIAR REGISTRO';
    btn.style.cssText = 'position:fixed;bottom:50px;right:12px;z-index:120;padding:8px 12px;font-size:11px;background:#1a1a1a;color:#e8e2d2;border:1px solid #78c9c1;border-radius:4px;cursor:pointer;font-family:inherit;opacity:.9;';
    btn.hidden = true;
    btn.addEventListener('click', function () {
      try { ui.copySessionLog(); } catch (e) { try { ui.showToast('ERROR AL COPIAR REGISTRO', 'memory'); } catch (e2) {} }
    });
    document.body.appendChild(btn);
  })();
  // Boton para copiar un enlace con la semilla de la incursion (compartir reto).
  (function initSeedLinkButton() {
    if (document.getElementById('copy-seed-link-btn')) return;
    const btn = document.createElement('button');
    btn.id = 'copy-seed-link-btn';
    btn.textContent = 'COPIAR ENLACE CON SEMILLA';
    btn.style.cssText = 'position:fixed;bottom:96px;right:12px;z-index:120;padding:8px 12px;font-size:11px;background:#1a1a1a;color:#e8e2d2;border:1px solid #d19a62;border-radius:4px;cursor:pointer;font-family:inherit;opacity:.9;';
    btn.hidden = true;
    btn.addEventListener('click', function () {
      try {
        const seed = (NK.rng && typeof NK.rng.getSeed === 'function') ? NK.rng.getSeed() : '';
        const base = String(location.href).split('?')[0].split('#')[0];
        const url = base + '?seed=' + encodeURIComponent(seed);
        if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
          navigator.clipboard.writeText(url).then(function () { try { ui.showToast('ENLACE COPIADO', 'loot'); } catch (e) {} }, function () { try { ui.showToast('COPIA MANUAL: ' + url, 'memory'); } catch (e) {} });
        } else {
          try { ui.showToast('COPIA MANUAL: ' + url, 'memory'); } catch (e) {}
        }
      } catch (e) {}
    });
    document.body.appendChild(btn);
  })();
  (function initGradeDebugButton() {
    const isDebug = (typeof location !== 'undefined' && location.search && location.search.includes('debug=1')) || (typeof NK !== 'undefined' && NK.debugGrade);
    if (!isDebug) return;
    if (document.getElementById('copy-grade-debug-btn')) return;
    const btn = document.createElement('button');
    btn.id = 'copy-grade-debug-btn';
    btn.textContent = 'COPIAR DEBUG GRADO (JSON)';
    btn.style.cssText = 'position:fixed;bottom:50px;right:12px;z-index:120;display:block;padding:8px 12px;font-size:11px;background:#1a1a1a;color:#78d8c2;border:1px solid #78d8c2;border-radius:4px;cursor:pointer;font-family:inherit;opacity:.9;';
    btn.addEventListener('click', function () {
      try {
        const gc = NK.GRADE_CONFIG || {};
        const key = gc.debugKey || 'kraken_grade_debug';
        const data = JSON.parse(localStorage.getItem(key) || '[]');
        const text = JSON.stringify(data, null, 2);
        const ta = document.createElement('textarea');
        ta.value = text; ta.style.position = 'fixed'; ta.style.left = '-9999px';
        document.body.appendChild(ta); ta.focus(); ta.select();
        const ok = (typeof document.execCommand === 'function') && document.execCommand('copy');
        document.body.removeChild(ta);
        try { ui.showToast(ok ? 'DEBUG GRADO COPIADO (' + data.length + ' entradas)' : 'DEBUG GRADO VISIBLE PARA COPIAR', 'memory'); } catch (e) {}
      } catch (e) { try { ui.showToast('ERROR AL COPIAR DEBUG', 'memory'); } catch (e2) {} }
    });
    document.body.appendChild(btn);
  })();

  // API publica para log al final de nodo/partida
  NK.gradeDebugLog = function(data) {
    const gc = NK.GRADE_CONFIG || {};
    const key = gc.debugKey || 'kraken_grade_debug';
    if (!gc.enabled || !key) return;
    try {
      const diff = (NK.save && NK.save.data && NK.save.data.settings && NK.save.data.settings.difficulty) || 'contencion';
      const route = (NK.save && NK.save.data && NK.save.data.settings && NK.save.data.settings.runMode) || 'campana';
      const diffObj = NK.DIFFICULTIES[diff] || NK.DIFFICULTIES.contencion;
      const maxLives = diffObj.oneLife ? 1 : (diffObj.lives || 2);
      const maxShield = diffObj.maxShield || 2;
      const entry = {
        t: Date.now(),
        diff: diff,
        route: route,
        node: (data && data.node !== undefined) ? data.node : (state.nodeIndex || 0) + 1,
        score: (data && data.score) || state.score || 0,
        lives: (data && data.lives !== undefined) ? data.lives : state.lives || 0,
        maxLives: maxLives,
        shield: (data && data.shield !== undefined) ? data.shield : (state.player && typeof state.player.shield === 'number') ? state.player.shield : 0,
        maxShield: maxShield,
        graze: (data && data.graze) || state.graze || 0,
        sealBroken: (data && data.sealBroken !== undefined) ? data.sealBroken : !!state.sealBroken,
        elapsed: (data && data.elapsed) || state.elapsed || 0,
        grade: data && data.grade ? data.grade : (byId('hud-grade') ? byId('hud-grade').dataset.grade || '?' : '?'),
        scrapConverted: (data && data.scrapConverted !== undefined) ? data.scrapConverted : (state.lastRun && typeof state.lastRun.scoreScrap === 'number' ? state.lastRun.scoreScrap : 0),
        isFrameLog: false,
        endOfNode: !!data && !!data.endOfNode,
        victory: !!data && !!data.victory,
      };
      const arr = JSON.parse(localStorage.getItem(key) || '[]');
      arr.push(entry);
      if (arr.length > 500) arr.splice(0, arr.length - 500);
      localStorage.setItem(key, JSON.stringify(arr));
    } catch (e) { /* ignorar errores de storage */ }
  };

  function setSetting(key, value) {
    if (hasSavedRun() && ['ship', 'kit', 'weapon', 'pilotImprint'].includes(key)) {
      if (NK.audio && NK.audio.sfxError) NK.audio.sfxError();
      return false;
    }
    NK.save.saveSetting(key, value);
    renderScreen(activeTab);
    return true;
  }

  const CHECKPOINT_LOCK_MESSAGE = 'Partida en curso guardada — continúa o descártala para cambiar nave/arma o comprar mejoras.';
  function hasSavedRun() {
    return !!(NK.checkpoint && typeof NK.checkpoint.hasActive === 'function' && NK.checkpoint.hasActive());
  }
  function applyCheckpointLoadoutLock(view) {
    if (!hasSavedRun() || !['jugar', 'hangar', 'taller'].includes(view)) return;
    const selector = view === 'jugar'
      ? '[data-pilot-imprint],#difficulty,#run-mode,#chain-tier,#kraken-contract'
      : '[data-ship],[data-equip-ship-skin],[data-equip-paint],[data-equip-kit],[data-fabricate],[data-scrap-upgrade],[data-buy-kit],[data-buy-paint],[data-buy-log],[data-buy-countermeasure]';
    panel.querySelectorAll(selector).forEach((control) => { control.disabled = true; control.setAttribute('aria-disabled', 'true'); });
    if (!panel.querySelector('.checkpoint-lock-notice')) {
      const notice = document.createElement('p');
      notice.className = 'checkpoint-lock-notice';
      notice.setAttribute('role', 'status');
      notice.textContent = CHECKPOINT_LOCK_MESSAGE;
      const head = panel.querySelector('.section-head');
      panel.insertBefore(notice, head && head.nextSibling ? head.nextSibling : panel.firstChild);
    }
  }

  function drawHangarPreview() {
    const preview = panel.querySelector('.ship-preview');
    if (!preview) return;
    const token = ++hangarPreviewToken;
    const ship = NK.SHIPS[NK.save.data.settings.ship] || NK.SHIPS.vega;
    const paint = NK.SCRAP_PAINTS[NK.save.data.settings.paint] || NK.SCRAP_PAINTS.standard;
    const c = preview.getContext('2d');
    if (!c) return;
    c.imageSmoothingEnabled = false;
    c.clearRect(0, 0, preview.width, preview.height);
    c.fillStyle = '#0d1421'; c.fillRect(0, 0, preview.width, preview.height);
    c.strokeStyle = '#273449'; c.lineWidth = 1;
    for (let y = 14; y < preview.height; y += 18) { c.beginPath(); c.moveTo(0, y); c.lineTo(preview.width, y); c.stroke(); }
    c.globalAlpha = .45; c.fillStyle = paint.color;
    c.fillRect(18, 19, 3, 3); c.fillRect(205, 39, 3, 3); c.fillRect(45, 82, 2, 2); c.globalAlpha = 1;
    c.strokeStyle = paint.color2; c.globalAlpha = .55; c.lineWidth = 2;
    c.beginPath(); c.ellipse(preview.width / 2, 80, 61, 25, 0, .15, Math.PI * 1.8); c.stroke(); c.globalAlpha = 1;
    drawShip(preview.width / 2, 80, 25, paint.color, paint.color2, 0, ship.scale || 1, ship.key, c, 2);
    c.fillStyle = paint.color; c.globalAlpha = .7;
    c.fillRect(preview.width / 2 - 3, 114, 2, 8); c.fillRect(preview.width / 2 + 1, 114, 2, 8);
    c.globalAlpha = 1;
    const shipAtlas = SPRITE_ATLASES.ships;
    const source = shipFrameSource(ship.key, shipPaintKey(), shipIsMk2(ship.key));
    const shownAtlas = ensureSpriteAtlas(source.key);
    [shipAtlas, shownAtlas].forEach((atlas) => {
      if (atlas && atlas.__krakenDecoded === false) whenSpriteDecoded(atlas, () => {
        if (token === hangarPreviewToken && panel.contains(preview) && atlas.naturalWidth) drawHangarPreview();
      });
    });
  }

  /* Visor 3D opcional del Hangar: solo naves con modelo 3D y solo al pedirlo.
     Si Three.js, WebGL o el GLB fallan, se vuelve al sprite 2D sin avisar. */
  function hangar3dEnabled() {
    const shipKey = NK.SHIPS[NK.save.data.settings.ship] ? NK.save.data.settings.ship : 'vega';
    return !!(NK.hangar3d && hangarViewMode === '3d' && NK.hangar3d.hasModel(shipKey));
  }

  function showHangar2D() {
    hangarViewMode = '2d';
    if (NK.hangar3d) NK.hangar3d.dispose();
    const wrap = panel.querySelector('.hangar-preview-wrap');
    if (!wrap) return;
    wrap.classList.remove('view-3d');
    wrap.querySelectorAll('[data-hangar-view]').forEach((button) => {
      const active = button.dataset.hangarView === '2d';
      button.classList.toggle('active', active);
      button.setAttribute('aria-pressed', String(active));
    });
    drawHangarPreview();
  }

  function syncHangar3D() {
    const stage = panel.querySelector('.hangar-3d-stage');
    if (!stage || !hangar3dEnabled()) return;
    const shipKey = NK.SHIPS[NK.save.data.settings.ship] ? NK.save.data.settings.ship : 'vega';
    NK.hangar3d.mount(stage, { shipKey }).then((ok) => {
      if (!ok && stage.isConnected && hangar3dEnabled()) showHangar2D();
    }).catch(() => {
      if (stage.isConnected && hangar3dEnabled()) showHangar2D();
    });
  }

  /* Insignias por desenlace: los cinco frames de ui-skin-final-badges.webp
     se muestran apagados hasta que el Archivo registra ese final. */
  function finalSkinBadgesMarkup() {
    const endings = NK.save.data.endings || [];
    const cells = (NK.FINAL_SKINS || []).map((key, index) => {
      const earned = endings.includes(key);
      const skin = NK.FINAL_SKIN_BY_ENDING && NK.FINAL_SKIN_BY_ENDING[key];
      const label = (NK.ENDINGS[key] && NK.ENDINGS[key].name) || (key === 'cero' ? 'PROTOCOLO CERO' : key.toUpperCase());
      return '<span class="buff-chip" title="' + escapeHtml(label + (skin ? ' - ' + skin.name : '') + (earned ? ' - DESBLOQUEADA' : ' - PENDIENTE')) + '" aria-label="' + escapeHtml(label) + '" style="display:inline-block;width:32px;height:32px;padding:0;opacity:' + (earned ? '1' : '.28') + ';background-image:url(assets/sprites/atlases/ui-skin-final-badges.webp);background-size:160px 32px;background-position:-' + (index * 32) + 'px 0;background-repeat:no-repeat;"></span>';
    }).join('');
    return '<div class="ship-paints" role="list" aria-label="Libreas por desenlace">' + cells + '</div>';
  }

  /* Panel Hangar dedicado: rejilla de 6 naves, vista previa ampliada,
     selector Base/MK-II y las 6 pinturas de casco. */
  function hangarMarkup() {
    const save = NK.save.data;
    const settings = save.settings;
    const shipKey = NK.SHIPS[settings.ship] ? settings.ship : 'vega';
    const ship = NK.SHIPS[shipKey];
    const paint = NK.SCRAP_PAINTS[settings.paint] || NK.SCRAP_PAINTS.standard;
    const equippedSkin = NK.save.equippedShipSkin ? NK.save.equippedShipSkin(shipKey) : null;
    const shipCards = NK.SHIP_ORDER.map((key) => {
      const def = NK.SHIPS[key];
      const unlocked = NK.save.hasShip(key);
      const unlockNode = Object.keys(NK.SHIP_UNLOCK_NODE || {}).find((node) => NK.SHIP_UNLOCK_NODE[node] === key);
      return '<button type="button" class="hangar-ship' + (key === shipKey ? ' active' : '') + '" data-ship="' + key + '" ' + (unlocked ? '' : 'disabled') + '>'
        + '<img src="' + (SHIP_IMAGE_FILES[key] || SHIP_IMAGE_FILES.vega) + '" alt="" class="hangar-ship-img">'
        + '<b>' + (unlocked ? escapeHtml(def.name) : 'BLOQUEADA') + '</b>'
        + '<small>' + (unlocked ? escapeHtml(def.role) : 'Nodo ' + (unlockNode || '?')) + '</small></button>';
    }).join('');
    const mk2Skin = shipKey === 'nova'
      ? (NK.SHIP_SKIN_REWARDS || []).find((entry) => entry.master && entry.ship === 'nova')
      : (NK.SHIP_SKIN_REWARDS || []).find((entry) => entry.ship === shipKey && !entry.master);
    const mk2Unlocked = !!(mk2Skin && NK.save.hasShipSkin(mk2Skin.id));
    const mk2Equipped = !!(mk2Skin && equippedSkin && equippedSkin.id === mk2Skin.id);
    const mk2Achievement = mk2Skin && mk2Skin.achievement ? NK.ACHIEVEMENTS.find((entry) => entry.id === mk2Skin.achievement) : null;
    const mk2Requirement = !mk2Skin
      ? 'Esta nave no tiene casco MK-II.'
      : mk2Skin.master
        ? 'NOVA MK-II: requiere las otras cinco libreas MK-II.'
        : 'Requiere: ' + (mk2Achievement ? mk2Achievement.name : 'logro de dominio') + '.';
    const variantMarkup = '<div class="variant-selector ' + (mk2Unlocked ? 'unlocked' : 'locked') + '">'
      + '<div class="variant-head"><span class="eyebrow">CASCO</span><strong>' + (mk2Equipped ? 'MK-II EQUIPADA' : 'BASE EQUIPADA') + '</strong></div>'
      + '<div class="variant-options">'
      + '<button type="button" class="variant-pick' + (!mk2Equipped ? ' active' : '') + '" data-equip-ship-skin="standard" ' + (!mk2Equipped ? 'disabled' : '') + '>Base</button>'
      + '<button type="button" class="variant-pick' + (mk2Equipped ? ' active' : '') + '" data-equip-ship-skin="' + (mk2Skin ? mk2Skin.id : 'standard') + '" ' + (!mk2Unlocked || mk2Equipped ? 'disabled' : '') + '>MK-II</button>'
      + '</div><p class="variant-req">' + escapeHtml(mk2Requirement) + '</p></div>';
    const paintOrder = ['standard', 'copper', 'spore', 'bone', 'echoTrace', 'leviathan'].filter((key) => NK.SCRAP_PAINTS[key]);
    const paintSamples = paintOrder.map((key) => {
      const def = NK.SCRAP_PAINTS[key];
      const owned = key === 'standard' || save.paints.includes(key);
      const selected = settings.paint === key;
      const hint = owned ? (selected ? 'EQUIPADA' : 'DISPONIBLE')
        : (def.scoreGate ? 'Archivo ' + NK.utils.formatScore(def.scoreGate) : 'Taller de ECO');
      return '<button type="button" class="paint-sample' + (selected ? ' active' : '') + (owned ? '' : ' locked') + '" '
        + (owned ? 'data-equip-paint="' + key + '"' : 'disabled')
        + ' title="' + escapeHtml(def.name + ' - ' + hint) + '"><i style="--paint-main:' + def.color + ';--paint-shadow:' + def.color2 + '"></i><span>' + escapeHtml(def.name) + '</span><small>' + escapeHtml(hint) + '</small></button>';
    }).join('');
    const stats = ship.stats || [3, 3, 3];
    const view3dAvailable = !!(NK.hangar3d && NK.hangar3d.hasModel(shipKey));
    const viewMode = view3dAvailable ? hangarViewMode : '2d';
    const viewSwitch = view3dAvailable
      ? '<div class="hangar-view-switch" role="group" aria-label="Vista de ' + escapeHtml(ship.name) + '">'
        + '<button type="button" class="' + (viewMode === '2d' ? 'active' : '') + '" data-hangar-view="2d" aria-pressed="' + (viewMode === '2d') + '">2D</button>'
        + '<button type="button" class="' + (viewMode === '3d' ? 'active' : '') + '" data-hangar-view="3d" aria-pressed="' + (viewMode === '3d') + '">3D</button>'
        + '</div>'
      : '';
    return tabsMarkup()
      + '<div class="section-head"><div><span class="eyebrow">HANGAR - FLOTA DE ECO</span><h2>Naves, cascos y pinturas</h2><p>Elige nave, casco MK-II y acabado. La seleccion se guarda al instante.</p></div><span class="tag">' + escapeHtml(ship.name) + '</span></div>'
      + '<div class="hangar-layout">'
      +   '<div class="hangar-left"><div class="hangar-ships">' + shipCards + '</div>'
      +     '<div class="hangar-preview-wrap' + (viewMode === '3d' ? ' view-3d' : '') + '">' + viewSwitch
      +     '<canvas class="ship-preview" width="240" height="160" aria-label="Previsualizacion de ' + escapeHtml(ship.name) + '"></canvas>'
      +     (view3dAvailable ? '<div class="hangar-3d-stage" data-ready="0"><span class="hangar-3d-loading">CARGANDO 3D</span></div>' : '')
      +     '<div class="hangar-equipped"><span class="status-label done">EQUIPADA</span><b>' + escapeHtml(ship.name) + '</b><small>' + escapeHtml(equippedSkin ? equippedSkin.name : paint.name) + '</small></div></div></div>'
      +   '<div class="hangar-right">' + variantMarkup
      +     '<div class="paint-samples">' + paintSamples + '</div>'
      +     '<div class="ship-stats ship-stats-wide">' + ['VEL', 'CAD', 'AGU'].map((label, i) => '<div class="stat"><span class="stat-label">' + label + ' <b>' + stats[i] + '/5</b></span><div class="stat-bar"><i style="width:' + Math.min(100, stats[i] * 20) + '%"></i></div></div>').join('') + '</div>'
      +     '<p class="hangar-role">' + escapeHtml(ship.role) + ' · ' + escapeHtml(ship.desc) + '</p>'
      +     '<p class="variant-req">El acabado y el casco se aplican a la nave equipada. Las libreas por desenlace se consultan en el Codice.</p>'
      +   '</div>'
      + '</div>';
  }


  function menuMarkup() {
    const save = NK.save.data;
    const settings = save.settings;
    const shipKey = NK.SHIPS[settings.ship] ? settings.ship : 'vega';
    const ship = NK.SHIPS[shipKey];
    const paint = NK.SCRAP_PAINTS[settings.paint] || NK.SCRAP_PAINTS.standard;
    const skin = NK.save.equippedShipSkin ? NK.save.equippedShipSkin(shipKey) : null;
    const diff = NK.DIFFICULTIES[settings.difficulty] || NK.DIFFICULTIES.contencion;
    const runMode = NK.RUN_MODES[settings.runMode] || NK.RUN_MODES.campana;
    const chainTier = NK.CHAIN_TIERS[settings.chainTier] || NK.CHAIN_TIERS.contenida;
    const record = NK.save.record(diff.key);
    const difficultyOptions = NK.DIFF_ORDER.map((key) => {
      const item = NK.DIFFICULTIES[key];
      const locked = key === 'maximo' && !NK.save.data.maxProtocolUnlocked;
      return '<option value="' + key + '" ' + (key === diff.key ? 'selected' : '') + (locked ? ' disabled' : '') + '>' + escapeHtml(item.label) + (locked ? ' - BLOQUEADO' : '') + '</option>';
    }).join('');
    const imprintButtons = Object.values(NK.PILOT_IMPRINTS).map((imprint) => {
      const active = settings.pilotImprint === imprint.key;
      return '<button type="button" class="imprint-pick compact' + (active ? ' active' : '') + '" data-pilot-imprint="' + imprint.key + '" aria-pressed="' + active + '" title="' + escapeHtml(imprint.desc) + '"><span class="imprint-portrait" style="--imprint-x:-' + (imprint.frame * 48) + 'px"></span><b>' + escapeHtml(imprint.name.replace('Impresión ', '')) + '</b></button>';
    }).join('');
    const hasCheckpoint = hasSavedRun();
    const week = NK.weekly ? NK.weekly.info() : null;
    const weekBoss = week && NK.BOSSES[week.node - 1] ? NK.BOSSES[week.node - 1].name : '';
    const weekRec = week && NK.save.data.weekly ? NK.save.data.weekly[week.key] : null;
    const weekBest = weekRec ? Number(weekRec.score) || 0 : 0;
    const weeklyEntry = week
      ? '<div class="menu-weekly"><div class="menu-weekly-copy"><span class="eyebrow">INVASIÓN SEMANAL · ' + escapeHtml(week.key) + '</span><strong>NODO ' + pad2(week.node) + (weekBoss ? ' - ' + escapeHtml(weekBoss) : '') + '</strong><span class="menu-weekly-meta">SEMILLA ' + escapeHtml(week.seedLabel) + ' · MEJOR MARCA: ' + (weekBest > 0 ? NK.utils.formatScore(weekBest) : 'SIN MARCA') + '</span></div><button type="button" class="primary-button" data-action="start-weekly">JUGAR LA SEMANAL</button></div>'
      : '';
    const weeklyPast = week && NK.save.data.weekly
      ? Object.keys(NK.save.data.weekly).filter((key) => key !== week.key).sort().reverse()
        .map((key) => {
          const info = NK.weekly.info(key);
          if (info.key !== key) return '';
          const rec = NK.save.data.weekly[key] || {};
          const boss = NK.BOSSES[info.node - 1] ? NK.BOSSES[info.node - 1].name : '';
          return '<div class="menu-weekly-row"><div class="menu-weekly-row-copy"><strong>' + escapeHtml(key) + ' · NODO ' + pad2(info.node) + (boss ? ' - ' + escapeHtml(boss) : '') + '</strong><span>SEMILLA ' + escapeHtml(info.seedLabel) + ' · MEJOR MARCA: ' + NK.utils.formatScore(rec.score) + '</span></div><button type="button" class="secondary-button" data-action="start-weekly" data-week="' + escapeHtml(key) + '">REPETIR</button></div>';
        }).join('')
      : '';
    const weeklyHistory = week
      ? '<div class="menu-weekly-history"><span class="field-label">SEMANAS PASADAS</span>' + (weeklyPast || '<p class="menu-weekly-empty">Aún no hay semanas anteriores. Cada semana guarda aquí tu mejor marca.</p>') + '</div>'
      : '';
    const nav = [
      ...(hasCheckpoint ? [['Continuar partida', 'primary-button', 'data-action="continue-run"']] : []),
      ['Nueva partida', hasCheckpoint ? 'secondary-button' : 'primary-button', 'data-action="start"'],
      ['Hangar', 'secondary-button', 'data-tab="hangar"'],
      ['Fondos', 'secondary-button', 'data-tab="fondos"'],
      ['Tutorial', 'secondary-button', 'data-tab="tutorial"'],
      ['Arquitecto', 'secondary-button', 'data-action="open-architect"'],
      ['Taller', 'secondary-button', 'data-tab="taller"'],
      ['Jefes', 'secondary-button', 'data-tab="codice"'],
      ['Enemigos', 'secondary-button', 'data-tab="bestiario"'],
      ['Logros', 'secondary-button', 'data-tab="logros"'],
      ['Archivo', 'secondary-button', 'data-tab="archivo"'],
      ['Ajustes', 'secondary-button', 'data-action="open-settings"'],
    ].map(([label, cls, attr]) => '<button type="button" class="' + cls + '" ' + attr + '>' + label + '</button>').join('');
    return '<div class="menu-brand"><img class="menu-logo" src="assets/ui/logo_eco_protocolo_kraken.png" alt="ECO - Protocolo Kraken"></div>' +
      '<div class="menu-ship-summary"><img class="menu-ship-sprite" src="' + (SHIP_IMAGE_FILES[shipKey] || SHIP_IMAGE_FILES.vega) + '" alt=""><div class="menu-ship-copy"><span class="eyebrow">NAVE EQUIPADA</span><strong>' + escapeHtml(ship.name) + '</strong><span class="menu-ship-paint"><i style="background:' + paint.color + '"></i>' + escapeHtml(skin ? skin.name : paint.name) + '</span></div><button type="button" class="secondary-button" data-tab="hangar">Cambiar en Hangar</button></div>' +
      weeklyEntry +
      weeklyHistory +
      '<div class="menu-config">' +
        '<div class="menu-config-main"><label><span class="field-label">Protocolo de dificultad</span><select class="select-control" id="difficulty">' + difficultyOptions + '</select></label><p class="menu-hint" id="difficulty-desc">' + escapeHtml(diff.desc) + '</p>' +
        '<label><span class="field-label">Contrato de KRAKEN</span><select class="select-control" id="kraken-contract">' + Object.keys(NK.KRAKEN_CONTRACTS).map((key) => '<option value="' + key + '">' + escapeHtml(NK.KRAKEN_CONTRACTS[key].name) + '</option>').join('') + '</select></label><p class="menu-hint" id="kraken-contract-desc">' + escapeHtml(NK.KRAKEN_CONTRACTS.none.desc) + '</p></div>' +
        '<div class="menu-config-side"><label><span class="field-label">Modo</span><select class="select-control" id="run-mode">' + Object.keys(NK.RUN_MODES).map((key) => '<option value="' + key + '" ' + (key === runMode.key ? 'selected' : '') + '>' + escapeHtml(NK.RUN_MODES[key].label) + '</option>').join('') + '</select></label><label><span class="field-label">Descarga</span><select class="select-control" id="chain-tier">' + Object.keys(NK.CHAIN_TIERS).map((key) => '<option value="' + key + '" ' + (key === chainTier.key ? 'selected' : '') + '>' + escapeHtml(NK.CHAIN_TIERS[key].label) + '</option>').join('') + '</select></label><div class="record-card compact"><div><span>RECORD - ' + escapeHtml(diff.label) + '</span><strong>' + NK.utils.formatScore(record.bestScore) + '</strong></div><span>NODO ' + pad2(record.bestNode) + '</span></div></div>' +
      '</div>' +
      '<div class="menu-imprint"><span class="field-label">Impresión de piloto</span><div class="imprint-grid compact">' + imprintButtons + '</div></div>' +
      '<div class="menu-nav">' + nav + '</div>';
  }

  function settingsMarkup() {
    const save = NK.save.data.settings;
    const musicVolume = typeof save.musicVolume === 'number' ? save.musicVolume : 1;
    const sfxVolume = typeof save.sfxVolume === 'number' ? save.sfxVolume : 1;
    const uiPref = NK.layout.MODES.indexOf(save.uiMode) >= 0 ? save.uiMode : 'auto';
    const uiLabels = { auto: 'Auto', touch: 'Movil', pc: 'PC' };
    const uiDescriptions = {
      auto: 'Auto detecta el dispositivo. El cambio se aplica al salir de la incursion o al pausar.',
      touch: 'Movil: HUD compacto, arrastre y botones FOCO / EVADIR.',
      pc: 'PC: HUD completo, teclado y leyenda de teclas.',
    };
    const gwPref = save.gameWidthMode || 'full';
    const gwLabels = { full: 'Completo', centered: 'Centrado' };
    const gwDescriptions = {
      full: 'Mapa completo: el juego ocupa todo el ancho de la ventana. En pantallas ultra-anchas el jefe es mas pequeno pero hay mas espacio para esquivar.',
      centered: 'Ancho maximo centrado (1920px): el juego se centra con bandas laterales. El jefe mantiene su tamano relativo y la dificultad no cambia con la pantalla.',
    };
    const layoutPresetPref = (NK.save && NK.save.data && NK.save.data.settings && NK.save.data.settings.layoutPreset) || 'auto';
    const layoutPresetLabels = NK.layout.PRESET_LABELS || { auto: 'Auto', phone: 'Telefono', pc: 'PC', wide: 'Amplio' };
    const layoutPresetDescriptions = {
      auto: 'El lienzo sigue el tamano de la ventana (comportamiento actual).',
      phone: 'Resolucion fija 390x900: telefono vertical, con bandas laterales si la ventana es mas ancha.',
      pc: 'Resolucion fija 1024x768: escritorio estandar.',
      wide: 'Resolucion fija 1920x1080: pantalla amplia o mando.',
    };
    const decorPref = ['completo', 'reducido', 'apagado'].includes(save.decoration) ? save.decoration : 'completo';
    const decorLabels = { completo: 'Completo', reducido: 'Reducido', apagado: 'Apagado' };
    const decorDescriptions = {
      completo: 'Texturas, franjas laterales, pulso de fase y partículas ambientales. Si el rendimiento cae, se reduce solo durante la incursión.',
      reducido: 'Quita las partículas ambientales y suaviza a la mitad las franjas y el relieve de los bordes.',
      apagado: 'Desactiva franjas laterales y partículas ambientales; conserva el fondo, las estrellas y la textura tenue.',
    };
    const controlLines = currentUiMode() === 'touch'
      ? 'MOVER - ARRASTRA &nbsp; DISPARAR - AUTO (AJUSTES) O AL ARRASTRAR<br>FOCO - BOTON FOCO &nbsp; EVADIR - BOTON EVADIR &nbsp; PAUSA - BOTON PAUSA'
      : 'MOVER - FLECHAS / WASD &nbsp; DISPARAR - ESPACIO / Z<br>EVADIR - DOBLE ESPACIO - PAUSA - ESC / P - SILENCIO - M';
    return '<div class="section-head"><div><span class="eyebrow">ECO - AJUSTES DE SEÑAL</span><h2>Audio y accesibilidad</h2><p>Los cambios se guardan en este dispositivo.</p></div><span class="tag">CONFIGURACION</span></div>' +
      '<h3 class="settings-section">Interfaz y pantalla</h3>' +
      '<div class="settings-card"><span class="field-label">Interfaz</span><div class="ship-select-row ui-mode-row" role="group" aria-label="Modo de interfaz">' +
      NK.layout.MODES.map((key) => '<button type="button" class="ship-pick' + (uiPref === key ? ' active' : '') + '" data-ui-mode="' + key + '" aria-pressed="' + (uiPref === key ? 'true' : 'false') + '">' + uiLabels[key] + '</button>').join('') +
      '</div><p class="ship-desc">' + uiDescriptions[uiPref] + '</p><p class="control-note" id="ui-mode-controls">' + controlLines + '</p></div>' +
      '<div class="settings-card"><span class="field-label">Ancho de juego</span><div class="ship-select-row ui-mode-row" role="group" aria-label="Ancho de juego">' +
      Object.keys(gwLabels).map((key) => '<button type="button" class="ship-pick' + (gwPref === key ? ' active' : '') + '" data-game-width-mode="' + key + '" aria-pressed="' + (gwPref === key ? 'true' : 'false') + '">' + gwLabels[key] + '</button>').join('') +
      '</div><p class="ship-desc">' + gwDescriptions[gwPref] + '</p></div>' +
      '<div class="settings-card"><span class="field-label">Resolucion fija</span><div class="ship-select-row ui-mode-row" role="group" aria-label="Resolucion fija">' +
      Object.keys(layoutPresetLabels).map((key) => '<button type="button" class="ship-pick' + (layoutPresetPref === key ? ' active' : '') + '" data-layout-preset="' + key + '" aria-pressed="' + (layoutPresetPref === key ? 'true' : 'false') + '">' + layoutPresetLabels[key] + '</button>').join('') +
      '</div><p class="ship-desc">' + layoutPresetDescriptions[layoutPresetPref] + '</p></div>' +
      '<h3 class="settings-section">Visual y entorno</h3>' +
      '<div class="settings-card"><span class="field-label">Decorado de entorno</span><div class="ship-select-row ui-mode-row" role="group" aria-label="Decorado de entorno">' +
      Object.keys(decorLabels).map((key) => '<button type="button" class="ship-pick' + (decorPref === key ? ' active' : '') + '" data-decoration="' + key + '" aria-pressed="' + (decorPref === key ? 'true' : 'false') + '">' + decorLabels[key] + '</button>').join('') +
      '</div><p class="ship-desc">' + decorDescriptions[decorPref] + '</p></div>' +
      (isDevMode()
        ? '<div class="settings-card"><span class="field-label">Desbloqueos de desarrollo</span><div class="ship-select-row ui-mode-row" role="group" aria-label="Desbloqueo Abismo">' +
          '<button type="button" class="ship-pick' + (NK.save.data.maxProtocolUnlocked ? ' active' : '') + '" data-unlock-abismo aria-pressed="' + (NK.save.data.maxProtocolUnlocked ? 'true' : 'false') + '">' + (NK.save.data.maxProtocolUnlocked ? 'ABISMO DESBLOQUEADO' : 'DESBLOQUEAR ABISMO') + '</button>' +
          '</div><p class="ship-desc">Activa ABISMO sin logros. La galeria esta en Jefes.</p></div>'
        : '') +
      '<h3 class="settings-section">Audio y accesibilidad</h3>' +
      '<div class="settings-card"><label><span class="field-label">Volumen general</span><div class="range-row"><input class="range-control" id="volume" type="range" min="0" max="1" step="0.05" value="' + save.volume + '"><span class="range-value" id="volume-readout">' + Math.round(save.volume * 100) + '%</span></div></label>' +
      '<label><span class="field-label">Volumen de musica</span><div class="range-row"><input class="range-control" id="volume-music" type="range" min="0" max="1" step="0.05" value="' + musicVolume + '"><span class="range-value" id="volume-music-readout">' + Math.round(musicVolume * 100) + '%</span></div></label>' +
      '<label><span class="field-label">Volumen de efectos</span><div class="range-row"><input class="range-control" id="volume-sfx" type="range" min="0" max="1" step="0.05" value="' + sfxVolume + '"><span class="range-value" id="volume-sfx-readout">' + Math.round(sfxVolume * 100) + '%</span></div></label>' +
      '<label><span class="field-label">Reducir movimiento</span><input class="check-control" id="reduce-motion" type="checkbox" ' + (save.reduceMotion ? 'checked' : '') + '></label>' +
      '<label><span class="field-label">Alto contraste</span><input class="check-control" id="high-contrast" type="checkbox" ' + (save.highContrast ? 'checked' : '') + '></label>' +
      '<label><span class="field-label">Parpadeo y glitch</span><select class="select-control" id="flash-intensity"><option value="normal"' + (save.flashIntensity !== 'reduced' ? ' selected' : '') + '>Normal</option><option value="reduced"' + (save.flashIntensity === 'reduced' ? ' selected' : '') + '>Reducido</option></select></label>' +
      '<label><span class="field-label">Opacidad de balas enemigas</span><select class="select-control" id="enemy-bullet-opacity"><option value="1"' + ((save.enemyBulletOpacity || 1) >= .9 ? ' selected' : '') + '>100%</option><option value="0.75"' + ((save.enemyBulletOpacity || 1) < .9 && (save.enemyBulletOpacity || 1) >= .6 ? ' selected' : '') + '>75%</option><option value="0.5"' + ((save.enemyBulletOpacity || 1) < .6 ? ' selected' : '') + '>50%</option></select></label>' +
      '<label><span class="field-label">Paleta para daltonismo</span><input class="check-control" id="colorblind-mode" type="checkbox" ' + (save.colorblind ? 'checked' : '') + '></label>' +
      '<p class="ship-desc">Daltonismo pinta las balas enemigas en ámbar con núcleo claro. El parpadeo reducido también anula la sacudida de pantalla.</p>' +
      '<label><span class="field-label">FOCO por toggle</span><input class="check-control" id="focus-toggle" type="checkbox" ' + (save.focusToggle ? 'checked' : '') + '></label>' +
      '<label><span class="field-label">Auto-disparo</span><input class="check-control" id="auto-fire" type="checkbox" ' + (save.autoFire ? 'checked' : '') + '></label>' +
      '<p class="ship-desc">En táctil empieza activado. Si lo desmarcas, disparas al tocar o arrastrar.</p>' +
      '<div class="control-note">MOVER - FLECHAS / WASD &nbsp; DISPARAR - ESPACIO / Z<br>EVADIR - DOBLE ESPACIO - PAUSA - ESC / P - SILENCIO - M</div></div>' +
      '<h3 class="settings-section">Sistemas</h3>' +
      '<div class="settings-card"><span class="field-label">Sistemas nuevos</span>' +
        '<div class="ship-select-row ui-mode-row" role="group" aria-label="Sistemas nuevos">' +
          '<span class="buff-chip" title="MODO ESPEJO" style="display:inline-block;width:32px;height:32px;padding:0;background-image:url(assets/sprites/atlases/ui-mirror-mode-badge.webp);background-size:128px 64px;background-position:-' + ((NK.save.data.endings || []).length ? 0 : 64) + 'px 0;background-repeat:no-repeat;"></span>' +
          '<label><span class="field-label">MODO ESPEJO</span><input class="check-control" id="mirror-mode" type="checkbox" ' + (save.mirrorMode ? 'checked' : '') + ' ' + ((NK.save.data.endings || []).length ? '' : 'disabled') + '></label>' +
          '<label><span class="field-label">PRÓLOGO - LA SEMILLA</span><input class="check-control" id="seed-prologue" type="checkbox" ' + (save.seedPrologue ? 'checked' : '') + '></label>' +
        '</div><p class="ship-desc">' + ((NK.save.data.endings || []).length
          ? 'MODO ESPEJO usa tu última huella y muerte como patrones extra del jefe. El PRÓLOGO añade un encuentro fuera del índice de la campaña.'
          : 'Consigue un desenlace para habilitar MODO ESPEJO. El PRÓLOGO se puede activar desde el primer descenso.') + '</p></div>' +
      '<h3 class="settings-section">Guardado y respaldo</h3>' +
      '<div class="settings-card"><span class="field-label">Guardado</span><p class="ship-desc">Exporta o importa una copia completa. No sale de este dispositivo.</p>' +
      '<textarea class="save-transfer" id="save-transfer-code" rows="3" spellcheck="false" autocomplete="off" placeholder="Pega aqui una copia del guardado"></textarea>' +
      '<div class="action-row"><button type="button" class="secondary-button" data-action="save-export">Exportar guardado</button><button type="button" class="secondary-button" data-action="save-import">Importar guardado</button></div>' +
      '<p class="ship-desc" id="save-transfer-status">La copia no sale de este dispositivo.</p></div>' +
      '<div class="action-row"><button class="primary-button" data-action="back-settings">' + (settingsReturnView === 'pause' ? 'Volver a la pausa' : 'Volver al Hangar') + '</button><button class="secondary-button" data-action="landing">Volver a la portada</button></div>';
  }

  /* Paso 7: ABISMO no deja preparar el Taller. La comprobacion usa la
     dificultad elegida en el Hangar (clave interna 'maximo'). */
  function abismoSelected() {
    return !!(NK.save && NK.save.data && NK.save.data.settings && NK.save.data.settings.difficulty === 'maximo');
  }

  function workshopMarkup() {
    const save = NK.save.data;
    if (abismoSelected()) {
      return tabsMarkup()
        + '<div class="section-head"><div><h2>Taller de ECO</h2><p>KRAKEN ya leyó tu huella: entras con el equipo actual.</p></div><span class="status-label locked">SELLADO</span></div>'
        + '<div class="settings-card"><p class="ship-desc">Cambia de protocolo para modificar el equipo.</p></div>';
    }
    const modules = NK.BOSS_MODULES.map((key) => {
      const def = NK.POWERUPS[key];
      const known = NK.save.hasBlueprint(key);
      const built = NK.save.hasModule(key);
      const canBuy = known && !built && save.scrap >= (def.cost || 999);
      const desc = key === 'mirror' ? 'Dispara hacia atrás durante 10 s. El duplicado abre cuatro puntas y suma 3 s.'
        : key === 'overdrive' ? 'Aumenta daño y cadencia durante 8 s. El duplicado libera placas de FORJA y suma 2,5 s.'
          : def.desc;
      const action = built ? '<span class="status-label done">EQUIPADO</span>' : !known ? '<span class="status-label locked">PLANO SIN RECUPERAR</span>' : '<button class="secondary-button small-button" data-fabricate="' + key + '" ' + (canBuy ? '' : 'disabled') + '>Fabricar</button>';
      return '<div class="module-row" data-impression-id="shop:blueprint:' + key + '"><div><h3>' + escapeHtml(def.name) + '</h3><p>' + escapeHtml(desc) + '</p></div><span class="module-cost">' + (known && !built ? format(def.cost) + ' chatarra' : '') + '</span>' + action + '</div>';
    }).join('');
    const upgrades = Object.keys(NK.SCRAP_UPGRADES).map((key) => {
      const def = NK.SCRAP_UPGRADES[key], level = save.upgrades[key] || 0, cost = def.costs[level];
      const action = cost === undefined ? '<span class="status-label done">COMPLETO</span>' : '<button class="secondary-button small-button" data-scrap-upgrade="' + key + '" ' + (save.scrap >= cost ? '' : 'disabled') + '>Mejorar</button>';
      const desc = String(def.desc || '').replace(/\s*No se aplica en Protocolo Cero\.?/i, '');
      return '<div class="module-row" data-impression-id="shop:upgrade:' + key + '"><div><h3>' + escapeHtml(def.name) + ' - ' + level + '/' + def.costs.length + '</h3><p>' + escapeHtml(desc) + ' - ' + escapeHtml(def.effect) + '</p></div><span class="module-cost">' + (cost === undefined ? 'MAX.' : format(cost) + ' chatarra') + '</span>' + action + '</div>';
    }).join('');
    const kits = Object.keys(NK.SCRAP_KITS).map((key) => {
      const def = NK.SCRAP_KITS[key], count = save.kits[key] || 0, selected = save.settings.kit === key;
      const action = count ? '<button class="secondary-button small-button" data-equip-kit="' + key + '">' + (selected ? 'Preparado' : 'Preparar') + ' - ' + count + '</button>' : '<button class="secondary-button small-button" data-buy-kit="' + key + '" ' + (save.scrap >= def.cost ? '' : 'disabled') + '>Imprimir</button>';
      return '<div class="module-row" data-impression-id="shop:kit:' + key + '"><div><h3>' + escapeHtml(def.name) + '</h3><p>' + escapeHtml(def.desc) + '</p></div><span class="module-cost">' + (count ? 'STOCK ' + count : format(def.cost) + ' chatarra') + '</span>' + action + '</div>';
    }).join('');
    const paints = Object.keys(NK.SCRAP_PAINTS).map((key) => {
      const def = NK.SCRAP_PAINTS[key], owned = save.paints.includes(key), selected = save.settings.paint === key;
      const desc = key === 'standard' ? 'Casco original de la flota.' : def.desc;
      const action = owned ? (selected ? '<span class="status-label done">EN USO</span>' : '<button class="secondary-button small-button" data-equip-paint="' + key + '">Equipar</button>') : def.scoreGate ? '<span class="status-label locked">REGISTRO DE VUELO</span>' : '<button class="secondary-button small-button" data-buy-paint="' + key + '" ' + (save.scrap >= def.cost ? '' : 'disabled') + '>Recuperar</button>';
      const costLabel = owned ? '' : def.scoreGate ? format(def.scoreGate) + ' puntos' : format(def.cost) + ' chatarra';
      return '<div class="module-row" data-impression-id="shop:paint:' + key + '"><div><h3><i class="paint-chip" style="--paint:' + def.color + '"></i>' + escapeHtml(def.name) + '</h3><p>' + escapeHtml(desc) + '</p></div><span class="module-cost">' + costLabel + '</span>' + action + '</div>';
    }).join('');
    const logs = NK.ECO_LOGS.map((log) => {
      const owned = save.loreLogs.includes(log.key);
      const available = !log.requiresBoss || save.bosses.includes(log.requiresBoss);
      const note = owned ? escapeHtml(log.text) : available ? 'Recuperable con chatarra.' : 'Derrota el Nodo ' + log.requiresBoss + ' para revelar este registro.';
      return '<div class="module-row"><div><h3>' + escapeHtml(log.name) + '</h3><p>' + note + '</p></div><span class="module-cost">' + (owned ? '' : available ? format(log.cost) + ' chatarra' : '') + '</span>' + (owned ? '<span class="status-label done">LEIDO</span>' : !available ? '<span class="status-label locked">BLOQUEADO</span>' : '<button class="secondary-button small-button" data-buy-log="' + log.key + '" ' + (save.scrap >= log.cost ? '' : 'disabled') + '>Recuperar</button>') + '</div>';
    }).join('');
    const __cm = NK.COUNTERMEASURES;
    const __canCM = NK.save.canUseCountermeasures();
    let __cmMarkup = '';
    if (!__canCM) {
      __cmMarkup = '<h3 class="workshop-section">CONTRAMEDIDAS DE ECO</h3><div class="control-note">PROTOCOLO CERO - LA CÁMARA NO SE PUEDE ENGAÑAR</div>';
    } else {
      const __purgeCost = __cm.purge.cost;
      const __deaths = Object.keys(save.deaths || {}).filter(function (nodeKey) {
        return /^nodo-\d+$/.test(nodeKey);
      }).sort(function (a, b) {
        return Number(a.replace('nodo-', '')) - Number(b.replace('nodo-', ''));
      });
      const __purgeRows = __deaths.length ? __deaths.map(function (nodeKey) {
        const rec = save.deaths[nodeKey];
        const causeName = (NK.WITNESS_CAUSES[rec.attack] && NK.WITNESS_CAUSES[rec.attack].name) || rec.attack;
        const num = Number(nodeKey.replace('nodo-', '')) || 0;
        const dis = save.scrap >= __purgeCost ? '' : 'disabled';
        return '<div class="module-row" data-impression-id="shop:counter:purge"><div><h3>NODO ' + pad2(num) + ' - ' + escapeHtml(causeName) + '</h3></div><span class="module-cost">' + format(__purgeCost) + ' chatarra</span><button class="secondary-button small-button" data-buy-countermeasure="purge" data-node="' + nodeKey + '" ' + dis + '>Purgar</button></div>';
      }).join('') : '<div class="empty-state">No hay muestras que purgar.</div>';
      // Decision del 19 dic: la primera vez que se ve cualquier fila de Purga
      // se muestra su Primera Impresión (una sola entrada para toda la función).
      if (__deaths.length && NK.firstImpressions) window.setTimeout(function () { NK.firstImpressions.trigger('shop:counter:purge'); }, 0);
      const __baitCost = __cm.bait.cost;
      const __baitPrepared = !!(save.countermeasures && save.countermeasures.bait);
      const __baitAction = __baitPrepared ? '<span class="status-label done">PREPARADO</span>' : '<button class="secondary-button small-button" data-buy-countermeasure="bait" ' + (save.scrap >= __baitCost ? '' : 'disabled') + '>Comprar</button>';
      const __blindCost = __cm.blind.cost;
      const __blindNode = save.countermeasures && save.countermeasures.blindNode;
      const __blindPrepared = __blindNode ? ('PREPARADO - NODO ' + pad2(Number(__blindNode.replace('nodo-', '')))) : null;
      const __bossOpts = NK.BOSSES.map(function (b) { return '<option value="nodo-' + b.id + '"' + (__blindNode === 'nodo-' + b.id ? ' selected' : '') + '>NODO ' + pad2(b.id) + ' - ' + escapeHtml(b.name) + '</option>'; }).join('');
      const __blindAction = __blindNode ? '<span class="status-label done">' + __blindPrepared + '</span>' : '<select id="blind-node">' + __bossOpts + '</select><button class="secondary-button small-button" data-buy-countermeasure="blind" ' + (save.scrap >= __blindCost ? '' : 'disabled') + '>Preparar</button>';
      __cmMarkup = '<h3 class="workshop-section">CONTRAMEDIDAS DE ECO</h3>' +
        '<h3 class="workshop-section">PURGA DE MUESTRA</h3>' + __purgeRows +
        '<div class="module-row" data-impression-id="shop:counter:bait"><div><h3>' + escapeHtml(__cm.bait.label) + '</h3><p>' + escapeHtml(__cm.bait.desc) + '</p></div><span class="module-cost">' + format(__baitCost) + ' chatarra</span>' + __baitAction + '</div>' +
        '<div class="module-row" data-impression-id="shop:counter:blind"><div><h3>' + escapeHtml(__cm.blind.label) + '</h3><p>' + escapeHtml(__cm.blind.desc) + '</p></div>' + __blindAction + '<span class="module-cost">' + format(__blindCost) + ' chatarra</span></div>';
    }
    return tabsMarkup() + '<div class="section-head"><div><h2>Taller de ECO</h2><p>Planos, mejoras y equipo para la próxima incursión.</p></div><span class="tag">' + format(save.scrap) + ' CHATARRA</span></div><h3 class="workshop-section">PLANOS DE NODO</h3>' + (modules || '<div class="empty-state">Aún no hay módulos registrados en el Taller.</div>') + '<h3 class="workshop-section">MEJORAS PERMANENTES - EXCEPTO EN PROTOCOLO CERO</h3>' + upgrades + '<h3 class="workshop-section">PREPARAR INCURSIÓN - NO DISPONIBLE EN CERO</h3><div class="control-note">Preparado: ' + (save.settings.kit === 'none' ? 'ninguno' : escapeHtml(NK.SCRAP_KITS[save.settings.kit].name)) + '. Se consume al iniciar una incursión compatible.</div>' + kits + __cmMarkup + '<h3 class="workshop-section">PINTURAS DE CASCO</h3>' + paints + '<h3 class="workshop-section">REGISTROS PERDIDOS DE ECO</h3>' + logs;
  }

  function codexMarkup() {
    // La galeria de variantes terminales es la recompensa visible de
    // ABISMO: ANATOMIA ABIERTA: hasta obtenerlo, la pestana queda velada.
    const terminalUnlocked = !!(NK.save && NK.save.hasAchievement && NK.save.hasAchievement('maximo_anatomia'));
    const atlasTabs = '<nav class="boss-atlas-nav" role="tablist" aria-label="Atlas de jefes">' +
      '<button type="button" role="tab" class="boss-atlas-tab ' + (activeBossAtlasTab === 'base' ? 'active' : '') + '" data-boss-atlas-tab="base" aria-selected="' + (activeBossAtlasTab === 'base') + '"><span>JEFES</span><small>FORMA BASE</small></button>' +
      '<button type="button" role="tab" class="boss-atlas-tab ' + (terminalUnlocked ? '' : 'locked ') + (activeBossAtlasTab === 'abismo' ? 'active' : '') + '" data-boss-atlas-tab="abismo" aria-selected="' + (activeBossAtlasTab === 'abismo') + '"><span>ABISMO</span><small>' + (terminalUnlocked ? 'VARIANTES' : 'BLOQUEADA') + '</small></button>' +
      '</nav>';
    if (activeBossAtlasTab === 'abismo') {
      if (!terminalUnlocked) {
        return tabsMarkup() + atlasTabs + archiveLockedPage('Jefes de ABISMO', 'Rompe la pieza débil de los diez jefes en una campaña de PROTOCOLO ABISMO y gana.');
      }
      const variantRows = NK.BOSSES.map((boss) => {
        const lore = NK.ABYSS_BOSS_TEXT && NK.ABYSS_BOSS_TEXT[boss.shape];
        const poses = [['latido', 'LATIDO'], ['herida', '50% - HERIDA'], ['quiebre', 'AVISO / ATAQUE'], ['colapso', 'COLAPSO']]
          .map((pose) => '<div><canvas class="boss-preview-canvas" width="120" height="100" data-boss-preview="' + boss.id + '" data-boss-preview-max="true" data-pose="' + pose[0] + '" aria-label="' + escapeHtml('ABISMO - ' + boss.name + ' - ' + pose[1]) + '"></canvas><small>' + pose[1] + '</small></div>')
          .join('');
        const memory = NK.bossMemory && NK.bossMemory.get(boss.shape);
        const factual = memory && (memory.abyssWins || memory.abyssDeaths)
          ? '<p class="boss-run-memory abismo">ABISMO - Derrotas: ' + memory.abyssDeaths + ' · Victorias: ' + memory.abyssWins + '</p>' : '';
        return '<article class="boss-codex-card boss-codex-abismo"><div class="boss-codex-model"><div class="boss-codex-portraits">' + poses + '</div><span>VARIANTE ABISMO - NODO ' + pad2(boss.id) + '</span></div><div class="boss-codex-copy"><h3>' + pad2(boss.id) + ' - ' + escapeHtml(boss.name) + '</h3><p>' + escapeHtml(lore ? lore.lore : 'Atlas visual de PROTOCOLO ABISMO.') + '</p><p class="memory-line">KRAKEN RECUERDA - ' + escapeHtml(lore ? lore.memory : '') + '</p>' + factual + '</div><span class="status-label done">ATLAS</span></article>';
      }).join('');
      return tabsMarkup() + atlasTabs + '<div class="section-head"><div><h2>Jefes de ABISMO</h2><p>Las cuatro poses de cada variante del atlas de los diez Nodos.</p></div><span class="tag">' + NK.BOSSES.length + ' JEFES</span></div><div class="boss-codex-grid boss-codex-abismo-grid">' + variantRows + '</div>';
    }
    const unlocked = new Set(NK.save.data.codex);
    const rows = NK.BOSSES.map((boss) => {
      const known = unlocked.has(boss.id);
      const weakPoint = NK.BOSS_WEAKPOINTS[boss.id];
      const memory = NK.bossMemory && NK.bossMemory.get(boss.shape);
      const factual = memory && (memory.wins || memory.deaths || memory.abyssWins || memory.abyssDeaths)
        ? '<div class="boss-run-memory"><span>BASE - Derrotas: ' + memory.deaths + ' · Victorias: ' + memory.wins + '</span><span class="abismo">ABISMO - Derrotas: ' + memory.abyssDeaths + ' · Victorias: ' + memory.abyssWins + '</span></div>' : '';
      const weakCopy = weakPoint ? '<div class="control-note"><b>PUNTO DEBIL - ' + escapeHtml(weakPoint.name) + '</b><br>' + escapeHtml(weakPoint.desc) + (weakPoint.effect ? '<br>PIEZA ROTA - ' + escapeHtml(weakPoint.effect) : '') + '</div>' : '';
      const content = known ? '<h3>' + pad2(boss.id) + ' - ' + escapeHtml(boss.name) + '</h3><p>' + escapeHtml(boss.lore) + '</p><p class="memory-line">ECO RECUERDA - ' + escapeHtml(boss.memory) + '</p><div class="control-note">' + escapeHtml(boss.title) + ' - ' + boss.phases + (boss.phases === 1 ? ' FASE' : ' FASES') + ' - PLANO: ' + escapeHtml(NK.POWERUPS[boss.module].name) + '</div>' : '<h3>' + pad2(boss.id) + ' - FIRMA SIN LEER</h3><p>La silueta está registrada. Neutraliza este órgano para recuperar su historia y su plano.</p><div class="control-note">' + boss.phases + (boss.phases === 1 ? ' FASE' : ' FASES') + ' - ARCHIVO BLOQUEADO</div>';
      const poses = [['latido', 'LATIDO'], ['herida', '50% - HERIDA'], ['quiebre', 'AVISO / ATAQUE'], ['colapso', 'COLAPSO']].map((pose) => '<div><canvas class="boss-preview-canvas" width="120" height="100" data-boss-preview="' + boss.id + '" data-pose="' + pose[0] + '" aria-label="' + escapeHtml(boss.name + ' - ' + pose[1]) + '"></canvas><small>' + pose[1] + '</small></div>').join('');
      // Ficha ilustrada del jefe (registro canon), solo cuando ya se leyo.
      const registroId = 'boss-' + boss.shape + '-registro';
      const registro = known && NK.scenes && NK.scenes.isReady(registroId)
        ? '<img class="boss-codex-scene" src="' + NK.scenes.url(registroId, true) + '" alt="" loading="lazy">'
        : '';
      return '<article class="boss-codex-card' + (known ? '' : ' locked') + '"><div class="boss-codex-model">' + registro + '<div class="boss-codex-portraits">' + poses + '</div><span>' + escapeHtml(boss.sigil) + ' - NODO ' + pad2(boss.id) + '</span></div><div class="boss-codex-copy">' + content + factual + weakCopy + '</div><span class="status-label ' + (known ? 'done' : 'locked') + '">' + (known ? 'REGISTRADO' : 'SIN LEER') + '</span></article>';
    }).join('');
    // Lo que KRAKEN sabe de ti: el acumulado del genoma, con su anticuerpo.
    const reading = NK.reading ? NK.reading.accumulated() : { samples: 0, total: 0, traits: [] };
    const liveReading = NK.reading ? NK.reading.liveLine() : '';
    const readingRows = reading.traits.map((trait) => '<div class="module-row milestone-row"><div><h3>' + escapeHtml(trait.label.toUpperCase()) + '</h3><p>ANTICUERPO: ' + escapeHtml(trait.antibodyLabel.toUpperCase()) + ' - ANOTADO EN ' + trait.count + ' DE ' + reading.samples + ' INCURSIONES LEIDAS</p></div><span class="status-label done">ANOTADO</span></div>').join('');
    const readingBlock = '<h3 class="workshop-section">LO QUE KRAKEN SABE DE TI</h3><div class="control-note">' + (liveReading ? 'ESTA INCURSION - ' + escapeHtml(liveReading) : 'KRAKEN te lee desde el primer Nodo; desde el Nodo 4 los anticuerpos salen de esta incursion. Aqui queda el acumulado.') + '</div><div class="milestone-list">' + (readingRows || '<div class="empty-state">Todavia no hay lecturas. KRAKEN anota tus dos rasgos mas fuertes al morir o al reabrir un Nodo.</div>') + '</div>';
    const anomalyUnlocked = NK.anomalies ? NK.anomalies.unlockedList() : [];
    const anomalyCatalog = Array.isArray(NK.ANOMALY_CATALOG) ? NK.ANOMALY_CATALOG : [];
    const anomalyBlock = anomalyCatalog.length
      ? '<div class="section-head" style="margin-top:18px;"><div><span class="eyebrow" style="color:#d19a62;">ANOMALÍAS DE REGISTRO · CÁPSULAS ÁMBAR</span><h3>Registros anómalos (' + anomalyUnlocked.length + ' / ' + anomalyCatalog.length + ')</h3></div></div><div class="boss-codex-grid">'
        + anomalyCatalog.map((a) => {
          const open = anomalyUnlocked.includes(a.id);
          return '<article class="boss-codex-card" style="border-color:' + (open ? 'rgba(209,154,98,.65)' : 'rgba(232,226,210,.15)') + ';"><div class="boss-codex-copy"><h4 style="color:' + (open ? '#d19a62' : '#7d8b96') + ';">' + escapeHtml(open ? a.name : 'ANOMALÍA SIN DESCIFRAR') + '</h4><p>' + escapeHtml(open ? a.text : 'Vence a un jefe o guardián con maestría para encontrar esta cápsula ámbar.') + '</p></div></article>';
        }).join('') + '</div>'
      : '';
    return tabsMarkup() + atlasTabs + '<div class="section-head"><div><h2>Codice del Sector 5</h2><p>Cuatro registros separados: latido, herida al 50%, aviso y ataque, y colapso. Cada cuadro aparece bajo su condicion real; las lesiones avanzan por tramos de vida y la muerte conserva su propia animacion.</p></div><span class="tag">' + unlocked.size + ' / ' + NK.BOSSES.length + '</span></div>' + readingBlock + '<div class="boss-codex-grid">' + rows + '</div>' + anomalyBlock;
  }

  let bossCodexFrame = 0;
  function animateBossCodex() {
    if (bossCodexFrame) cancelAnimationFrame(bossCodexFrame);
    if (!panel.querySelector('.boss-preview-canvas')) { bossCodexFrame = 0; return; }
    // Dibuja desde el primer cuadro con las formas de respaldo; cada atlas
    // sustituye su forma en cuanto termina de cargar, sin bloquear los demas.
    animateBossCodexFrame();
  }

  function animateBossCodexFrame() {
    const canvases = panel.querySelectorAll('.boss-preview-canvas');
    if (!canvases.length) { bossCodexFrame = 0; return; }
    const now = performance.now() / 1000;
    canvases.forEach((portrait) => {
      const def = NK.BOSSES[Number(portrait.dataset.bossPreview) - 1];
      if (!def) return;
      let c = portrait.getContext('2d');
      const pose = portrait.dataset.pose;
      const t = now + def.id * .37;
      const cycle = (t % 3.6) / 3.6;
      const dying = pose === 'colapso' ? Math.max(.02, NK.BOSS_DEFEAT_DELAY * (1 - cycle)) : 0;
      c.imageSmoothingEnabled = false;
      c.fillStyle = '#111728'; c.fillRect(0, 0, portrait.width, portrait.height);
      const radius = 27;
      const boss = {
        def, x: portrait.width / 2 + Math.sin(t * .8) * 1.4,
        y: 48 + Math.sin(t * .8) * 1.1, r: radius, scale: .25,
        forceMaxAtlas: portrait.dataset.bossPreviewMax === 'true',
        genomeVector: NK.genome && NK.genome.current ? NK.genome.current() : null,
        t, hp: pose === 'herida' || pose === 'quiebre' || pose === 'colapso' ? def.hp * .48 : def.hp,
        maxHp: def.hp, phase: cycle > .55 ? Math.min(def.phases, 2) : 1,
        phases: def.phases, flash: pose === 'herida' && cycle > .54 ? .045 : 0,
        spritePose: pose === 'latido' ? 'idle' : pose === 'herida' ? 'damaged' : pose === 'quiebre' ? (cycle < .56 ? 'warning' : 'attack') : 'collapse',
        tellTimer: pose === 'quiebre' && cycle < .56 ? .95 * (1 - cycle / .56) : 0,
        tellDuration: .95,
        tellSpec: pose === 'quiebre' && cycle < .56 ? { type: 'signature' } : null,
        spriteAttackTimer: pose === 'quiebre' && cycle >= .56 ? .48 * (1 - (cycle - .56) / .44) : 0,
        spriteAttackDuration: .48,
        dying, transition: 0,
      };
      c.save(); c.translate(0, 3);
      try {
        drawBoss(boss, c);
        c.restore();
        delete portrait.dataset.drawFault;
      } catch (error) {
        // Reiniciar este lienzo suelta cualquier clip/save interno que haya
        // quedado abierto y evita que una ficha corte las siguientes.
        portrait.width = portrait.width;
        c = portrait.getContext('2d');
        c.fillStyle = '#111728'; c.fillRect(0, 0, portrait.width, portrait.height);
        c.strokeStyle = (def.palette && def.palette.hull2) || '#c66c68'; c.lineWidth = 4;
        c.beginPath(); c.arc(portrait.width / 2, 48, 22, 0, Math.PI * 2); c.stroke();
        c.fillStyle = (def.palette && def.palette.core) || '#e8e2d2';
        c.fillRect(portrait.width / 2 - 5, 43, 10, 10);
        if (!portrait.dataset.drawFault) {
          portrait.dataset.drawFault = '1';
          console.error('No se pudo dibujar el estado ' + pose + ' del Nodo ' + def.id + ':', error);
        }
        return;
      }
      if (pose === 'latido') {
        // Un pulso lento conserva el reposo sin suplantar la senal de ataque.
        const pulse = (t * .42) % 1;
        const p = def.palette || {};
        c.save(); c.globalAlpha = .4 - pulse * .22; c.strokeStyle = p.accent || '#78d8c2'; c.lineWidth = 2;
        c.beginPath(); c.arc(portrait.width / 2, 48, radius + 5 + pulse * 7, 0, Math.PI * 2); c.stroke(); c.restore();
      }
    });
    bossCodexFrame = requestAnimationFrame(animateBossCodexFrame);
  }

  function enemySpriteSvg(type) {
    return '<canvas class="bestiary-atlas-preview" width="72" height="72" data-enemy-sprite="' + escapeHtml(type) + '" aria-label="Sprite de ' + escapeHtml((NK.ENEMY_TYPES[type] || {}).name || type) + '"></canvas>';
  }

  const BESTIARY_CATS = [
    { key: 'all', label: 'TODOS' },
    { key: 'common', label: 'COMUNES' },
    { key: 'resistant', label: 'RESISTENTES' },
    { key: 'special', label: 'ESPECIALES' },
  ];
  let bestiaryFilter = 'all';
  let bestiarySelected = null;
  let bestiaryView = 'idle';

  function bestiaryMarkup() {
    const roles = {
      grunt: 'Zángano: baja ondulando en bandada; desde el Nodo 2 dispara un tiro dirigido.',
      shooter: 'Pólipo sensor: fija una ruta y dispara tras un aviso.',
      weaver: 'Tejedor: serpentea y corta trayectorias.',
      kamikaze: 'Linfocito de choque: se lanza a tu posición.',
      tank: 'Blindado: lento y resistente; dispara tres tiros dirigidos.',
      cyst: 'Quiste: se hincha y suelta una corona radial.',
      needle: 'Aguja: marca un carril y embiste.',
      mantle: 'Manto: se repliega y lanza una salva radial lenta.',
      mimic: 'Mímica: flota en arcos y dispara donde estás; no copia formas.',
      valve: 'Válvula: carga y abre una descarga en abanico.',
      lens: 'Lente: predice tu posición y dispara una ráfaga.',
      ootheca: 'Ooteca: flota; libera crías si no la destruyes.',
      recycler: 'Reciclador: tritura restos y los expulsa en corona.',
      parasite: 'Parásito de ECO: te roba un poder activo y huye; si cae, lo devuelve.',
    };
    const CATEGORY_OF = { common: 'common', resistant: 'resistant', special: 'special', 'enemy-parasito': 'special' };
    const categoryOf = (key) => CATEGORY_OF[(ENEMY_ATLAS_ROWS[key] || [])[0]] || 'common';
    const allKeys = Object.keys(NK.ENEMY_TYPES);
    const counts = { all: allKeys.length, common: 0, resistant: 0, special: 0 };
    allKeys.forEach((key) => { counts[categoryOf(key)] += 1; });
    const maxHp = Math.max(1, ...allKeys.map((key) => NK.ENEMY_TYPES[key].hp || 1));
    const filterBar = '<div class="bestiary-filters" role="group" aria-label="Filtrar enemigos">'
      + BESTIARY_CATS.map((cat) => '<button type="button" class="bestiary-filter' + (bestiaryFilter === cat.key ? ' active' : '') + '" data-bestiary-filter="' + cat.key + '" aria-pressed="' + (bestiaryFilter === cat.key ? 'true' : 'false') + '">' + cat.label + ' <b>' + (counts[cat.key] || 0) + '</b></button>').join('')
      + '</div>';
    const cards = allKeys.filter((key) => bestiaryFilter === 'all' || categoryOf(key) === bestiaryFilter).map((key) => {
      const enemy = NK.ENEMY_TYPES[key];
      const threat = Math.max(0, Math.min(5, enemy.threat || 0));
      return '<article class="bestiary-tile" role="button" tabindex="0" data-bestiary-open="' + key + '" aria-label="Abrir ficha de ' + escapeHtml(enemy.name) + '">'
        + '<div class="bestiary-portrait">' + enemySpriteSvg(key) + '</div>'
        + '<div class="bestiary-tile-info"><h3>' + escapeHtml(enemy.name) + '</h3>'
        + '<span class="bestiary-node">NODO ' + pad2(enemy.unlockNode + 1) + '</span>'
        + '<span class="bestiary-threat" aria-label="Amenaza ' + threat + ' de 5">' + Array.from({ length: 5 }, (_, i) => '<i class="' + (i < threat ? 'on' : '') + '"></i>').join('') + '</span>'
        + '<span class="bestiary-armor" aria-hidden="true"><i style="width:' + Math.round((enemy.hp / maxHp) * 100) + '%"></i></span>'
        + '</div></article>';
    }).join('');
    const selected = bestiarySelected && NK.ENEMY_TYPES[bestiarySelected] ? NK.ENEMY_TYPES[bestiarySelected] : null;
    const modal = selected ? '<div class="bestiary-modal" id="bestiary-modal">'
      + '<div class="bestiary-modal-backdrop" data-bestiary-close></div>'
      + '<article class="bestiary-sheet" role="dialog" aria-modal="true" aria-labelledby="bestiary-sheet-title">'
      + '<button class="bestiary-sheet-close" type="button" data-bestiary-close aria-label="Cerrar">×</button>'
      + '<div class="bestiary-sheet-art"><canvas id="bestiary-sheet-canvas" width="192" height="192" aria-label="Sprite de ' + escapeHtml(selected.name) + '"></canvas>'
      + '<div class="bestiary-view-tabs">' + [['idle', 'IDLE'], ['attack', 'ATAQUE'], ['damage', 'DAÑO']].map(([viewKey, viewLabel]) => '<button type="button" class="bestiary-view' + (bestiaryView === viewKey ? ' active' : '') + '" data-bestiary-view="' + viewKey + '">' + viewLabel + '</button>').join('') + '</div></div>'
      + '<div class="bestiary-sheet-body"><span class="bestiary-sheet-kind">' + escapeHtml(bestiarySelected === 'parasite' ? 'PARÁSITO' : categoryOf(bestiarySelected).toUpperCase()) + ' · FIRMA ' + escapeHtml(selected.key.toUpperCase()) + '</span>'
      + '<h2 id="bestiary-sheet-title">' + escapeHtml(selected.name) + '</h2>'
      + '<p class="bestiary-sheet-desc">' + escapeHtml(roles[bestiarySelected] || '') + '</p>'
      + '<div class="bestiary-badges"><span class="bestiary-badge armor">BLINDAJE <b>' + selected.hp + '</b></span><span class="bestiary-badge threat">AMENAZA <b>+' + selected.threat + '</b></span><span class="bestiary-badge node">DESDE NODO <b>' + pad2(selected.unlockNode + 1) + '</b></span></div>'
      + '</div></article></div>' : '';
    const affinityNames = { mantle: 'MANTO NACARADO', mimic: 'MÍMICA', valve: 'VÁLVULA BRANQUIAL', weaver: 'TEJEDOR', lens: 'LENTE VIGÍA', ootheca: 'OOTECA', recycler: 'RECICLADOR' };
    const organs = NK.POWERUP_ORDER.filter((key) => NK.POWERUPS[key].dropOnly).map((key) => {
      const power = NK.POWERUPS[key];
      return '<div class="module-row organ-power-row"><div><h3>' + escapeHtml(power.name) + '</h3><p>' + escapeHtml(power.desc) + '</p></div><span class="module-cost">NODO ' + pad2(power.unlockNode) + '</span><span class="status-label done">' + escapeHtml(affinityNames[power.affinity] || 'ORGANO') + '</span></div>';
    }).join('');
    const synergies = NK.POWER_SYNERGIES.map((entry) => '<div class="module-row synergy-row"><div><h3>' + escapeHtml(entry.name) + '</h3><p>' + escapeHtml(entry.pair.map((key) => NK.POWERUPS[key].name).join(' + ')) + ' - ' + escapeHtml(entry.text) + '</p></div><span class="status-label done">ECO</span></div>').join('');
    return tabsMarkup() + '<div class="section-head"><div><h2>Bestiario de contención</h2><p>Firmas de defensa de KRAKEN.</p></div><span class="tag">' + Object.keys(NK.ENEMY_TYPES).length + ' FIRMAS</span></div>' + filterBar + '<div class="bestiary-grid bestiary-gallery">' + cards + '</div><div class="section-head organic-head"><div><h2>Injertos de ECO</h2><p>Caen de la firma que los origino. Repetirlos los evoluciona.</p></div><span class="tag">' + NK.POWERUP_ORDER.filter((key) => NK.POWERUPS[key].dropOnly).length + ' INJERTOS</span></div><div class="organic-power-list">' + organs + '</div><div class="section-head organic-head"><div><h2>Sinergias de reimpresión</h2><p>Recoge ambos injertos en la misma incursión.</p></div><span class="tag">' + NK.POWER_SYNERGIES.length + ' ENLACES</span></div><div class="synergy-list">' + synergies + '</div>' + modal;
  }

  let bestiarySpriteFrame = 0;
  function animateBestiarySprites() {
    if (bestiarySpriteFrame) cancelAnimationFrame(bestiarySpriteFrame);
    const canvases = panel.querySelectorAll('.bestiary-atlas-preview');
    if (!canvases.length) { bestiarySpriteFrame = 0; return; }
    const now = performance.now() / 1000;
    canvases.forEach((preview) => {
      const type = preview.dataset.enemySprite, mapping = ENEMY_ATLAS_ROWS[type];
      const c = preview.getContext('2d'); c.clearRect(0, 0, preview.width, preview.height);
      if (!mapping) return;
      c.fillStyle = '#111728'; c.fillRect(0, 0, preview.width, preview.height);
      const frame = Math.floor(now * 2.2) % 2;
      drawAtlasCell(c, SPRITE_ATLASES[mapping[0]], 4, mapping[0] === 'special' ? 5 : 4, frame, mapping[1], 4, 4, 64, 64);
    });
    bestiarySpriteFrame = requestAnimationFrame(animateBestiarySprites);
  }

  let bestiaryModalFrame = 0;
  function animateBestiaryModal() {
    if (bestiaryModalFrame) cancelAnimationFrame(bestiaryModalFrame);
    const sheet = document.getElementById('bestiary-sheet-canvas');
    const mapping = bestiarySelected ? ENEMY_ATLAS_ROWS[bestiarySelected] : null;
    if (!sheet || !mapping) { bestiaryModalFrame = 0; return; }
    const rows = ENEMY_ATLAS_ROWS_COUNT[mapping[0]] || 4;
    const c = sheet.getContext('2d');
    const now = performance.now() / 1000;
    const col = bestiaryView === 'attack' ? 2 : bestiaryView === 'damage' ? 3 : (Math.floor(now * 4) % 2);
    c.clearRect(0, 0, sheet.width, sheet.height);
    c.fillStyle = '#080d1a'; c.fillRect(0, 0, sheet.width, sheet.height);
    drawAtlasCell(c, SPRITE_ATLASES[mapping[0]], 4, rows, col, mapping[1], 8, 8, sheet.width - 16, sheet.height - 16);
    bestiaryModalFrame = requestAnimationFrame(animateBestiaryModal);
  }

  function bindBestiary() {
    if (!panel) return;
    if (!panel.dataset.bestiaryBound) {
      panel.dataset.bestiaryBound = '1';
      panel.addEventListener('click', (event) => {
        const target = event.target;
        const filter = target.closest && target.closest('[data-bestiary-filter]');
        if (filter) { bestiaryFilter = filter.dataset.bestiaryFilter; renderScreen('bestiario'); return; }
        const open = target.closest && target.closest('[data-bestiary-open]');
        if (open) { bestiarySelected = open.dataset.bestiaryOpen; bestiaryView = 'idle'; renderScreen('bestiario'); return; }
        const view = target.closest && target.closest('[data-bestiary-view]');
        if (view) { bestiaryView = view.dataset.bestiaryView; renderScreen('bestiario'); return; }
        if (target.closest && target.closest('[data-bestiary-close]')) { bestiarySelected = null; renderScreen('bestiario'); }
      });
      window.addEventListener('keydown', (event) => {
        if (event.key !== 'Escape' || !bestiarySelected) return;
        bestiarySelected = null;
        if (activeTab === 'bestiario') renderScreen('bestiario');
      });
    }
    animateBestiaryModal();
  }

  function encounterPortraits(kind, key, labels) {
    return '<div class="boss-codex-portraits">' + labels.map((label, index) => '<div><canvas class="encounter-preview-canvas" width="72" height="64" data-encounter-kind="' + kind + '" data-encounter-key="' + key + '" data-encounter-pose="' + index + '" aria-label="' + escapeHtml(key + ' - ' + label) + '"></canvas><small>' + label + '</small></div>').join('') + '</div>';
  }

  function encountersMarkup() {
    const knownMinis = new Set(NK.save.data.minibosses || []);
    const knownEchoes = new Set(NK.save.data.echoes || []);
    const miniRows = NK.MINIBOSSES.map((def) => {
      const known = knownMinis.has(def.key);
      const copy = known
        ? '<h3>' + escapeHtml(def.name + ' - ' + def.title) + '</h3><p>' + escapeHtml(def.lore) + '</p><p class="memory-line">ECO RECUERDA - ' + escapeHtml(def.memory) + '</p><div class="control-note">SEÑAL - ' + escapeHtml(def.tell) + '<br>ANTES DEL NODO ' + pad2(def.targetBoss) + ' - RECOMPENSA: 55 CHATARRA Y RAFAGA</div>'
        : '<h3>' + escapeHtml(def.name) + ' - GUARDIÁN SIN LEER</h3><p>La silueta está en el registro de cámara. Alcanza el 58% de amenaza del sector y despeja la oleada para encontrarlo antes del Nodo ' + pad2(def.targetBoss) + '.</p><div class="control-note">PATRÓN REGISTRADO - NEUTRALIZA EL ÓRGANO PARA RECUPERAR SU LORE</div>';
      const activoId = 'guardian-' + def.key + '-activo';
      const activo = known && NK.scenes && NK.scenes.isReady(activoId)
        ? '<img class="boss-codex-scene" src="' + NK.scenes.url(activoId, true) + '" alt="" loading="lazy">'
        : '';
      return '<article class="boss-codex-card encounter-card' + (known ? '' : ' locked') + '"><div class="boss-codex-model">' + activo + encounterPortraits('mini', def.key, ['LATIDO', 'AVISO', 'DESCARGA', 'COLAPSO']) + '<span>GUARDIÁN - ANTES DEL NODO ' + pad2(def.targetBoss) + '</span></div><div class="boss-codex-copy">' + copy + '</div><span class="status-label ' + (known ? 'done' : 'locked') + '">' + (known ? 'REGISTRADO' : 'SIN LEER') + '</span></article>';
    }).join('');
    const echoRows = NK.ECHO_RECORDS.map((record) => {
      const known = knownEchoes.has(record.key);
      const copy = known
        ? '<h3>' + escapeHtml(record.name + ' - ' + record.title) + '</h3><p>' + escapeHtml(record.lore) + '</p><p class="memory-line">ECO RECUERDA - ' + escapeHtml(record.memory) + '</p><div class="control-note">REIMPRESIÓN BREVE - DESPUÉS DEL NODO ' + pad2(record.node) + ' - SOLO CON UNA DERIVA PREVIA GUARDADA</div>'
        : '<h3>' + escapeHtml(record.name.toUpperCase()) + ' - ECO SIN REIMPRESIÓN</h3><p>La cámara no conserva todavía una trayectoria anterior. Completa una incursión y vuelve: ECO reproducirá una secuencia de movimiento guardada en este dispositivo.</p><div class="control-note">SEÑAL PREVISTA - DESPUÉS DEL NODO ' + pad2(record.node) + '</div>';
      return '<article class="boss-codex-card encounter-card' + (known ? '' : ' locked') + '"><div class="boss-codex-model">' + encounterPortraits('echo', record.key, ['DERIVA', 'SALVA', 'RUIDO', 'DISOLUCIÓN']) + '<span>REIMPRESIÓN - NODO ' + pad2(record.node) + '</span></div><div class="boss-codex-copy">' + copy + '</div><span class="status-label ' + (known ? 'done' : 'locked') + '">' + (known ? 'REIMPRESO' : 'SIN SEÑAL') + '</span></article>';
    }).join('');
    const found = knownMinis.size + knownEchoes.size;
    return tabsMarkup() + '<div class="section-head"><div><h2>Memoria de campo</h2><p>Ocho guardianes de cámara anticipan los Nodos. Tres ecos reimprimen, sin cuerpo ni daño, una trayectoria de una incursión anterior. Cada ficha conserva el retrato, la señal y el recuerdo de ECO.</p></div><span class="tag">' + found + ' / ' + (NK.MINIBOSSES.length + NK.ECHO_RECORDS.length) + '</span></div><div class="boss-codex-grid encounter-codex-grid">' + miniRows + echoRows + '</div>';
  }

  let encounterCodexFrame = 0;
  function animateEncounterCodex() {
    if (encounterCodexFrame) cancelAnimationFrame(encounterCodexFrame);
    const canvases = panel.querySelectorAll('.encounter-preview-canvas');
    if (!canvases.length) { encounterCodexFrame = 0; return; }
    const now = performance.now() / 1000;
    canvases.forEach((portrait) => {
      const c = portrait.getContext('2d');
      const kind = portrait.dataset.encounterKind, key = portrait.dataset.encounterKey;
      const pose = Number(portrait.dataset.encounterPose), t = now + pose * .61 + key.length * .2;
      c.imageSmoothingEnabled = false; c.fillStyle = '#111728'; c.fillRect(0, 0, portrait.width, portrait.height);
      if (kind === 'mini') {
        const def = NK.MINIBOSSES.find((entry) => entry.key === key);
        if (!def) return;
        const collapse = pose === 3 ? Math.max(.18, .82 - ((t % 2.8) / 2.8) * .64) : 1;
        c.save(); c.translate(36, 29 + Math.sin(t * 2.4) * 1.5); c.globalAlpha = collapse;
        // El guardian ya trae sus cuatro poses en el atlas: latido, aviso, descarga y colapso.
        const codexDrawn = drawGuardianAtlas(def.key, c, 0, 0, 46, Math.max(0, Math.min(3, pose)), Math.floor(t * 6) % 4);
        if (!codexDrawn) {
          const codexPose = def.sprite === 'vestigial' ? pose : undefined;
          drawPixelEnemy(c, def.sprite, 18, def.color, pose === 2 && Math.sin(t * 16) > .75, Math.floor(t * 6), codexPose);
        }
        c.globalAlpha = .7; c.strokeStyle = def.color; c.lineWidth = 1.5;
        if (pose === 1) { c.setLineDash([3, 4]); c.beginPath(); c.arc(0, 0, 23 + Math.sin(t * 4) * 2, 0, Math.PI * 2); c.stroke(); c.setLineDash([]); }
        else if (pose === 2) { c.beginPath(); c.arc(0, 0, 25 + (t % 1) * 8, 0, Math.PI * 2); c.stroke(); }
        else if (pose === 3) { c.fillRect(-24, -18, 3, 3); c.fillRect(19, 10, 3, 3); c.fillRect(-8, 23, 2, 2); }
        else { c.beginPath(); c.arc(0, 0, 21 + Math.sin(t * 3) * 2, 0, Math.PI * 2); c.stroke(); }
        c.restore();
      } else {
        const record = NK.ECHO_RECORDS.find((entry) => entry.key === key);
        if (!record) return;
        const echoRow = ECHO_ATLAS_ROWS[record.key];
        const echoAtlas = SPRITE_ATLASES.echoes;
        if (echoAtlas && echoAtlas.complete && echoRow !== undefined) {
          const echoAlpha = pose === 3 ? .3 + .18 * (1 + Math.sin(t * 6)) : .9;
          c.save(); c.globalAlpha = echoAlpha;
          if (drawAtlasCell(c, echoAtlas, 4, 3, pose, echoRow, 4, 0, 64, 64, null)) { c.restore(); return; }
          c.restore();
        }
        const alpha = pose === 3 ? .2 + .42 * (1 + Math.sin(t * 6)) : .62;
        c.save(); c.translate(36 + Math.sin(t * 1.4) * 2, 30 + Math.sin(t * 2.2) * 2); c.globalAlpha = alpha;
        c.fillStyle = record.key === 'last-signal' ? '#d19a62' : '#78d8c2';
        c.fillRect(-2, -13, 4, 4); c.fillRect(-6, -8, 12, 4); c.fillRect(-10, -3, 5, 4); c.fillRect(5, -3, 5, 4); c.fillRect(-4, 1, 8, 4); c.fillRect(-2, 6, 4, 3);
        if (pose === 1) { c.fillRect(-1, -22, 2, 6); c.fillRect(-5, -27, 2, 4); c.fillRect(3, -26, 2, 4); }
        c.globalAlpha *= .55; c.strokeStyle = c.fillStyle; c.setLineDash([2, 4]); c.beginPath(); c.arc(0, 0, 20 + Math.sin(t * 5) * 3, 0, Math.PI * 2); c.stroke(); c.setLineDash([]);
        if (pose === 2 || pose === 3) { c.fillRect(-25, -18, 3, 2); c.fillRect(20, 12, 2, 2); c.fillRect(-12, 22, 2, 2); }
        c.restore();
      }
    });
    encounterCodexFrame = requestAnimationFrame(animateEncounterCodex);
  }

  function achievementMarkup() {
    const catalog = Array.isArray(NK.ACHIEVEMENTS) ? NK.ACHIEVEMENTS : [];
    const save = NK.save && NK.save.data ? NK.save.data : {};
    const unlocked = new Set(Array.isArray(save.achievements) ? save.achievements : []);
    const endingCount = Array.isArray(save.endings) ? save.endings.length : 0;
    const maxReady = !!save.maxProtocolUnlocked;
    const cards = catalog.map((entry, index) => {
      const isUnlocked = unlocked.has(entry.id);
      const skinReward = (NK.SHIP_SKIN_REWARDS || []).find((skin) => skin.achievement === entry.id);
      const rewardLocation = skinReward
        ? (isUnlocked && NK.save.hasShipSkin(skinReward.id) ? 'HANGAR' : 'LIBREA')
        : entry.id === 'maximo_anatomia'
          ? 'ARCHIVO'
          : entry.id === 'leviatan_sin_margen'
            ? 'ARCHIVO'
            : isUnlocked && ['protocolo_maximo', 'tres_rutas_presion', 'anatomia_completa', 'cero_anatomia'].includes(entry.id)
              ? 'ARCHIVO'
              : '';
      const column = index % 4;
      const row = Math.floor(index / 4);
      const x = (column / 3) * 100;
      const y = (row / 3) * 100;
      return '<article class="achievement-entry ' + (isUnlocked ? 'unlocked' : 'locked') + '" role="listitem">' +
        '<span class="achievement-entry-icon" aria-hidden="true" style="--badge-x:' + x + '%;--badge-y:' + y + '%"></span>' +
        '<div class="achievement-entry-copy"><span class="eyebrow">' + pad2(index + 1) + '</span><h3>' + escapeHtml(entry.name) + '</h3><p>' + escapeHtml(entry.condition) + '</p><small>OBTIENES: ' + escapeHtml(entry.reward) + (rewardLocation ? ' · ' + escapeHtml(rewardLocation) : '') + '</small></div>' +
        '<span class="achievement-entry-state ' + (isUnlocked ? 'done' : 'locked') + '">' + (isUnlocked ? 'OBTENIDO' : 'PENDIENTE') + '</span>' +
        '</article>';
    }).join('');
    return tabsMarkup() +
      '<div class="section-head"><div><span class="eyebrow">RETOS DE DOMINIO</span><h2>Logros</h2><p>Completa retos para abrir registros y conseguir recompensas.</p></div><span class="tag">' + unlocked.size + ' / ' + catalog.length + '</span></div>' +
      '<section class="maximum-unlock-card"><div><span class="eyebrow">PROTOCOLO ABISMO</span><strong>' + (maxReady ? 'DESBLOQUEADO' : 'EN ESPERA') + '</strong><p>Requiere registrar cualquier final de la campaña.</p></div><div class="maximum-unlock-progress"><span>FINALES · ' + Math.min(endingCount, 1) + '/1</span></div></section>' +
      '<div class="achievement-entry-grid" role="list" aria-label="Catalogo de logros">' + (cards || '<div class="empty-state">El catalogo de logros no esta disponible.</div>') + '</div>' +
      '<p class="control-note">Las insignias quedan en portada y Archivo. Las libreas son cosmeticas y se equipan en el Hangar. ABISMO usa las variantes terminales de los diez Nodos.</p>';
  }

  function archivePageUnlocks(save) {
    const earned = new Set(Array.isArray(save.achievements) ? save.achievements : []);
    return {
      pressure: earned.has('tres_rutas_presion'),
      scars: ['anatomia_completa', 'cero_anatomia', 'maximo_anatomia'].some((id) => earned.has(id)),
      terminal: earned.has('maximo_anatomia'),
      protocols: earned.has('protocolo_maximo'),
    };
  }

  function archivePagesMarkup(unlocks) {
    const pages = [
      { id: 'overview', name: 'RESUMEN', open: true },
      { id: 'diary', name: 'DIARIO', open: true },
      { id: 'pressure', name: 'MAPA DE PRESION', open: unlocks.pressure },
      { id: 'scars', name: 'ATLAS DE CICATRICES', open: unlocks.scars },
      { id: 'terminal', name: 'ANATOMIA TERMINAL', open: unlocks.terminal },
      { id: 'protocols', name: 'REGISTRO DE PROTOCOLOS', open: unlocks.protocols },
    ];
    return '<nav class="archive-page-nav" aria-label="Paginas del Archivo">' + pages.map((page) =>
      '<button type="button" class="archive-page-button ' + (page.open ? 'open' : 'locked') + (activeArchivePage === page.id ? ' active' : '') + '" data-archive-page="' + page.id + '"' + (activeArchivePage === page.id ? ' aria-current="page"' : '') + '><span>' + page.name + '</span><small>' + (page.open ? 'ABIERTA' : 'BLOQUEADA') + '</small></button>'
    ).join('') + '</nav>';
  }

  function archiveLockedPage(title, condition) {
    return '<div class="archive-page-locked"><span class="eyebrow">REGISTRO VELADO</span><h2>' + title + '</h2><p>' + condition + '</p><button type="button" class="secondary-button" data-tab="logros">Consultar logros</button></div>';
  }

  function archivePressurePage(save) {
    const routes = [
      { id: 'incubator', name: 'NERVIO INCUBADOR', room: 'CÁMARA DE ECLOSIÓN' },
      { id: 'magnetic-field', name: 'CAMPO MAGNÉTICO', room: 'CINTURON DE RESTOS' },
      { id: 'optic-tunnel', name: 'TUNEL OPTICO', room: 'CONDUCTO RETINAL' },
    ];
    const recorded = new Set(Array.isArray(save.coverRoutes) ? save.coverRoutes : []);
    const cards = routes.map((route, index) => {
      const x = (index / 2) * 100;
      const found = recorded.has(route.id);
      return '<article class="archive-route-record ' + (found ? 'found' : 'pending') + '"><span class="archive-route-mark" aria-hidden="true" style="--route-x:' + x + '%"></span><div><span class="eyebrow">' + route.room + '</span><h3>' + route.name + '</h3><p>' + (found ? 'Ruta registrada.' : 'Sin registrar.') + '</p></div><span class="status-label ' + (found ? 'done' : 'locked') + '">' + (found ? 'REGISTRADA' : 'SIN REGISTRO') + '</span></article>';
    }).join('');
    return '<div class="section-head"><div><span class="eyebrow">ARCHIVO DE TRAYECTORIAS</span><h2>Mapa de presión</h2><p>Tres corredores donde KRAKEN sube el riesgo.</p></div><span class="tag">' + recorded.size + ' / 3 RUTAS</span></div><div class="archive-route-grid" role="list">' + cards + '</div>';
  }

  function archiveScarsPage(save) {
    const defeated = new Set((Array.isArray(save.bosses) ? save.bosses : []).map(Number));
    const cards = NK.BOSSES.map((boss, index) => {
      const column = index % 5;
      const row = Math.floor(index / 5);
      const x = (column / 4) * 100;
      const y = row * 100;
      const found = defeated.has(Number(boss.id));
      return '<article class="archive-scar-record ' + (found ? 'found' : 'pending') + '"><span class="archive-scar-mark" aria-hidden="true" style="--scar-x:' + x + '%;--scar-y:' + y + '%"></span><div><span class="eyebrow">NODO ' + pad2(boss.id) + '</span><h3>' + escapeHtml(boss.name) + '</h3><p>' + (found ? 'Cicatriz archivada.' : 'Vence el Nodo.') + '</p></div><span class="status-label ' + (found ? 'done' : 'locked') + '">' + (found ? 'ARCHIVADA' : 'VELADA') + '</span></article>';
    }).join('');
    return '<div class="section-head"><div><span class="eyebrow">ANATOMÍA DE KRAKEN</span><h2>Atlas de cicatrices</h2><p>Diez órganos, diez cicatrices.</p></div><span class="tag">' + defeated.size + ' / ' + NK.BOSSES.length + ' NODOS</span></div><div class="archive-scar-grid" role="list">' + cards + '</div>';
  }

  function archiveProtocolsPage(save) {
    const record = save.records && save.records.maximo ? save.records.maximo : { bestScore: 0, bestNode: 0, bestCycle: 1 };
    // El atlas -max se usa en todo PROTOCOLO ABISMO (decision 2026-10-27); el
    // logro maximo_anatomia queda como registro de la anatomia de los diez Nodos.
    const leviathanCollapseUnlocked = Array.isArray(save.achievements) && save.achievements.includes('leviatan_sin_margen');
    const variants = NK.BOSSES.map((boss) => {
      // La misma tabla que usa el combate evita que el Archivo y el juego
      // muestren hojas distintas si cambia el orden de los Nodos.
      const atlas = SPRITE_FILES[MAX_BOSS_ATLAS_KEYS[boss.id]] || '';
      const copy = boss.id === 10 && leviathanCollapseUnlocked
        ? 'Variante terminal y colapso especial archivados.'
        : 'Variante terminal activa en PROTOCOLO ABISMO.';
      return '<article class="archive-protocol-boss variant-active"><span aria-hidden="true" class="archive-protocol-sprite" style="background-image:url(\'' + atlas + '\')"></span><div><span class="eyebrow">NODO ' + pad2(boss.id) + '</span><h3>' + escapeHtml(boss.name) + '</h3><p>' + copy + '</p></div></article>';
    }).join('');
    return '<div class="section-head"><div><span class="eyebrow">DEFENSA TERMINAL</span><h2>Registro de protocolos</h2><p>Respuestas visuales de ABISMO.</p></div><span class="tag">VARIANTES ACTIVAS</span></div><div class="module-row archive-protocol-record"><div><h3>MEJOR DESCENSO</h3><p>Nodo ' + pad2(record.bestNode) + ' - Ciclo ' + pad2(record.bestCycle) + '</p></div><strong class="mono">' + NK.utils.formatScore(record.bestScore) + '</strong></div><div class="archive-protocol-grid" role="list">' + variants + '</div>';
  }

  function archiveTerminalPage(save) {
    const record = save.records && save.records.maximo ? save.records.maximo : { bestScore: 0, bestNode: 0, bestCycle: 1 };
    // Anatomia terminal: el registro que abre ABISMO: ANATOMIA ABIERTA. Cada
    // ficha muestra el organo con su atlas terminal y la pieza que se rompio.
    const cards = NK.BOSSES.map((boss) => {
      const weak = NK.BOSS_WEAKPOINTS[boss.id] || {};
      const atlas = SPRITE_FILES[MAX_BOSS_ATLAS_KEYS[boss.id]] || '';
      const effect = weak.effect ? '<span class="control-note">PIEZA ROTA - ' + escapeHtml(weak.effect) + '</span>' : '';
      return '<article class="archive-protocol-boss variant-active"><span aria-hidden="true" class="archive-protocol-sprite" style="background-image:url(\'' + atlas + '\')"></span><div><span class="eyebrow">NODO ' + pad2(boss.id) + ' - ' + escapeHtml(weak.name || 'PUNTO DEBIL') + '</span><h3>' + escapeHtml(boss.name) + '</h3><p>' + escapeHtml(weak.desc || '') + '</p>' + effect + '</div></article>';
    }).join('');
    return '<div class="section-head"><div><span class="eyebrow">REGISTRO DE LA CÁMARA</span><h2>Anatomia terminal</h2><p>Puntos debiles que KRAKEN cerro en ABISMO.</p></div><span class="tag">' + NK.BOSSES.length + ' / ' + NK.BOSSES.length + ' PIEZAS</span></div><div class="module-row archive-protocol-record"><div><h3>LECTURA COMPLETA</h3><p>Nodo ' + pad2(record.bestNode) + ' - Ciclo ' + pad2(record.bestCycle) + '</p></div><strong class="mono">' + NK.utils.formatScore(record.bestScore) + '</strong></div><div class="archive-protocol-grid" role="list">' + cards + '</div>';
  }

  function archiveDiaryPage(save) {
    const records = save.records || {};
    const rows = [];
    Object.keys(records).forEach(function (key) {
      const rec = records[key] || {};
      const hist = Array.isArray(rec.dailyHistory) ? rec.dailyHistory : [];
      hist.forEach(function (h) { rows.push({ key: key, h: h }); });
    });
    rows.sort(function (a, b) { return String(b.h.date).localeCompare(String(a.h.date)); });
    const list = rows.slice(0, 20);
    const entries = list.length ? list.map(function (r) {
      const h = r.h;
      const diff = String(h.difficulty || r.key || '').toUpperCase();
      return '<div class="module-row"><div><span class="eyebrow">' + escapeHtml(h.date || '-') + ' - ' + escapeHtml(diff) + '</span><h3>NODO ' + pad2(h.node || 0) + '</h3><p>' + (h.sealBroken ? 'SELLO ROTO' : 'SELLO INTACTO') + '</p></div><strong class="mono">' + NK.utils.formatScore(h.score || 0) + '</strong></div>';
    }).join('') : '<p class="ship-desc">Aun no hay incursiones en el diario.</p>';
    return '<div class="section-head"><div><span class="eyebrow">REGISTRO DE INCURSIONES</span><h2>Diario</h2><p>Ultimas incursiones guardadas.</p></div><span class="tag">' + list.length + ' ENTRADAS</span></div><div class="module-row archive-protocol-record"><div><h3>KRAKEN ANOTA</h3><p>Cada incursion queda en su archivo.</p></div></div>' + entries;
  }

  function archiveSubpageMarkup(save, unlocks) {
    if (activeArchivePage === 'overview') return '';
    if (activeArchivePage === 'diary') return archiveDiaryPage(save);
    if (activeArchivePage === 'pressure') {
      return unlocks.pressure
        ? archivePressurePage(save)
        : archiveLockedPage('Mapa de presión', 'Elige las tres rutas y gana.');
    }
    if (activeArchivePage === 'scars') {
      return unlocks.scars
        ? archiveScarsPage(save)
        : archiveLockedPage('Atlas de cicatrices', 'Rompe los diez puntos debiles.');
    }
    if (activeArchivePage === 'terminal') {
      return unlocks.terminal
        ? archiveTerminalPage(save)
        : archiveLockedPage('Anatomia terminal', 'Rompe las diez piezas en ABISMO.');
    }
    if (activeArchivePage === 'protocols') {
      return unlocks.protocols
        ? archiveProtocolsPage(save)
        : archiveLockedPage('Registro de protocolos', 'Vence ABISMO.');
    }
    activeArchivePage = 'overview';
    return '';
  }

  function dialogueLinesMarkup(lines) {
    return (lines || []).map((line) => '<p class="archive-dialogue-line"><b>' + escapeHtml(line.speaker + (line.voice ? ' · ' + line.voice : '')) + ':</b> ' + escapeHtml(line.text) + '</p>').join('');
  }

  function firstImpressionsArchive(save) {
    const entries = NK.firstImpressions ? NK.firstImpressions.list() : [];
    const seen = entries.filter((entry) => entry.seen).length;
    const body = entries.map((entry) => '<details class="archive-entry"><summary><span>' + (entry.seen ? escapeHtml(entry.title) : '???') + '</span><small>' + (entry.seen ? 'VISTO' : 'SIN REGISTRAR') + '</small></summary>'
      + (entry.seen ? dialogueLinesMarkup(entry.lines) : '<p class="archive-section-note">Se registra al verlo por primera vez.</p>')
      + '</details>').join('');
    return { count: seen + '/' + entries.length, body };
  }

  function conversationsArchive() {
    const rows = NK.conversations ? NK.conversations.list() : [];
    const seen = rows.filter((row) => row.seen).length;
    const body = rows.map((row) => '<div class="module-row milestone-row"><div><h3>' + (row.seen ? escapeHtml(row.title) : '???') + '</h3><p>' + (row.seen ? escapeHtml(row.entry) + ' · ' + (row.variant === 'repeat' ? 'Tras caídas previas' : 'Primera llegada') : 'Se registra al llegar por primera vez.') + '</p></div><span class="status-label ' + (row.seen ? 'done' : 'locked') + '">' + (row.seen ? 'VISTA' : 'SIN REGISTRAR') + '</span></div>').join('');
    return { count: seen + '/' + rows.length, body };
  }

  function archiveMarkup() {
    const save = NK.save.data;
    const unlocks = archivePageUnlocks(save);
    const pageNav = archivePagesMarkup(unlocks);
    if (activeArchivePage !== 'overview') return tabsMarkup() + pageNav + archiveSubpageMarkup(save, unlocks);
    const rows = NK.DIFF_ORDER.filter((key) => key !== 'maximo' || !!save.maxProtocolUnlocked).map((key) => {
      const rec = NK.save.record(key);
      return '<div class="module-row"><div><h3>' + escapeHtml(NK.DIFFICULTIES[key].label) + '</h3><p>Nodo ' + pad2(rec.bestNode) + ' · Ciclo ' + pad2(rec.bestCycle) + '</p></div><strong class="mono">' + NK.utils.formatScore(rec.bestScore) + '</strong></div>';
    }).join('');
    const logs = NK.ECO_LOGS.filter((log) => save.loreLogs.includes(log.key)).map((log) => '<div class="module-row"><div><h3>' + escapeHtml(log.name) + '</h3><p>' + escapeHtml(log.text) + '</p></div></div>').join('');
    // Muestras testigo: el registro forense de como cayo cada Nodo en Cero.
    const witnessNames = {
      contacto: 'CONTACTO CON EL ÓRGANO', haz: 'HAZ DE PERFORACIÓN', calibracion: 'LÁSER DE CALIBRACIÓN',
      misil: 'MISIL DE RASTREO', proyectil: 'DISPARO DIRIGIDO', esquirla: 'ESCORIA DEL TALADRO',
      muro: 'MURO DE PLACAS', tentaculo: 'CIERRE DE TENTACULOS', quiste: 'ECLOSION DE PANAL',
    };
    const witnesses = NK.BOSSES.map((boss) => {
      const key = 'nodo-' + boss.id;
      const record = NK.save.witnessRecord(key);
      if (!record) {
        return '<div class="module-row milestone-row"><div><h3>NODO ' + pad2(boss.id) + '</h3></div><span class="status-label locked">VELADA</span></div>';
      }
      const cause = witnessNames[record.attack] || 'PATRON DESCONOCIDO';
      return '<div class="module-row milestone-row"><div><h3>NODO ' + pad2(boss.id) + '</h3><p>' + escapeHtml(cause) + ' · Ciclo ' + pad2(record.cycle) + ' · ' + record.kills + ' caida(s)</p></div><span class="status-label done">ABIERTA</span></div>';
    }).join('');
    const readingRows = NK.BOSSES.map((boss) => {
      const profile = NK.save.readingProfile('nodo-' + boss.id);
      const hasDeath = !!(profile && profile.death);
      const causeName = (profile && profile.attack && NK.WITNESS_CAUSES[profile.attack] && NK.WITNESS_CAUSES[profile.attack].name) || (profile && profile.attack) || 'SIN REGISTRO';
      const habitText = hasDeath ? (profile.habit < 0 ? 'IZQUIERDA' : (profile.habit > 0 ? 'DERECHA' : 'NEUTRO')) : 'SIN LECTURA';
      const relectura = hasDeath ? String(profile.death.attack || 'contacto').toUpperCase() : 'SIN RELECTURA';
      const sample = profile && profile.witnessUnlocked ? 'ABIERTA' : 'CERRADA';
      const focus = profile ? (Number(profile.focusTime) || 0).toFixed(1) : '0.0';
      return '<div class="module-row milestone-row"><div><h3>NODO ' + pad2(boss.id) + ' · ' + escapeHtml(boss.name) + '</h3><p>Causa: ' + escapeHtml(hasDeath ? causeName : 'Sin registro') + ' · Tendencia: ' + habitText + '</p><small class="archive-detail-line">Foco: ' + focus + ' s · Relectura: ' + escapeHtml(hasDeath ? relectura : 'Sin relectura') + ' · Muestra: ' + sample + '</small></div><span class="status-label ' + (hasDeath ? 'done' : 'locked') + '">' + (hasDeath ? 'LEÍDO' : 'VELADO') + '</span></div>';
    }).join('');
    // Registro forense: la sesion de ECO sobre cada caida, con su causa.
    const forensicEntries = (Array.isArray(save.witnessLog) ? save.witnessLog : []).toReversed();
    const forensicAdvice = Array.from(new Map(forensicEntries.map((entry) => {
      const cause = NK.WITNESS_CAUSES[entry.cause] || NK.WITNESS_CAUSES.contacto;
      return [cause.name, cause];
    })).values()).map((cause) => '<div class="module-row"><div><h3>' + escapeHtml(cause.name) + '</h3><p>' + escapeHtml(cause.advice) + '</p></div></div>').join('');
    const forensicRows = forensicEntries.map((entry) => {
      const cause = NK.WITNESS_CAUSES[entry.cause] || NK.WITNESS_CAUSES.contacto;
      const habit = entry.habit ? (entry.habit < 0 ? 'esquiva a la izquierda' : 'esquiva a la derecha') : 'sin evasión registrada';
      return '<div class="module-row milestone-row"><div><h3>' + escapeHtml(cause.name) + '</h3><p>' + escapeHtml(habit) + '</p></div><span class="status-label done">NODO ' + pad2(entry.node + 1) + ' · CICLO ' + pad2(entry.cycle) + '</span></div>';
    });
    const visibleForensic = forensicRows.slice(0, 5).join('');
    const olderForensic = forensicRows.slice(5).join('');
    const forensic = (visibleForensic ? '<div class="archive-advice-list"><h4>CONSEJOS POR ATAQUE</h4>' + forensicAdvice + '</div>' + visibleForensic : '') + (olderForensic ? '<details class="archive-inline-foldout"><summary>Ver ' + (forensicEntries.length - 5) + ' registros anteriores</summary>' + olderForensic + '</details>' : '');
    const sealCero = (save.milestones || []).includes('cero') || (save.endings || []).includes('cero');
    const sealMarkup = sealCero ? '<div class="seal-cero"><span class="seal-icon">O</span><div><h3>SELLO DE PROTOCOLO CERO</h3><p>' + escapeHtml(NK.SEAL_CERO_TEXT || 'Completaste CERO sin rescate. ECO apaga su núcleo de reimpresión y deja esta señal en tu Archivo.') + '</p></div></div>' : '';
    const endingCount = (Array.isArray(save.endings) ? save.endings : []).filter((key) => NK.ENDINGS[key]).length;
    const milestones = NK.MILESTONES.map((entry) => {
      const known = save.milestones.includes(entry.key);
      const reward = known ? NK.SCRAP_KITS[entry.tool].name + ' · ' + NK.ECO_LOGS.find((log) => log.key === entry.log).name + ' · ' + NK.SCRAP_PAINTS[entry.paint].name + ' · cicatriz permanente' : '';
      return '<div class="module-row milestone-row"><div><h3>' + (known ? escapeHtml(entry.name) : 'NODO ' + pad2(entry.node) + ' · HITO VELADO') + '</h3>' + (known ? '<p>' + escapeHtml(entry.text) + '</p><span class="milestone-reward">' + escapeHtml(reward) + '</span>' : '') + '</div><span class="status-label ' + (known ? 'done' : 'locked') + '">' + (known ? 'RECUPERADO' : 'PENDIENTE') + '</span></div>';
    }).join('');
    const leviathanMemories = NK.LEVIATHAN_MEMORIES.map((entry) => {
      const known = save.leviathanMemories.includes(entry.key);
      return '<div class="module-row milestone-row"><div><h3>' + (known ? escapeHtml(entry.name) : 'LECTURA VELADA') + '</h3>' + (known ? '<p>' + escapeHtml(entry.lore) + '</p>' : '') + '</div><span class="status-label ' + (known ? 'done' : 'locked') + '">' + (known ? 'REGISTRADO' : 'VELADO') + '</span></div>';
    }).join('');
    const endings = Object.keys(NK.ENDINGS).map((key) => {
      const ending = NK.ENDINGS[key], known = save.endings.includes(key);
      const condition = key === 'repair' ? 'Elige la mayoría de rutas protegidas en una incursión.' : key === 'breach' ? 'Elige al menos dos rutas de presión en una incursión.' : '';
      return '<div class="module-row milestone-row"><div><h3>' + (known ? escapeHtml(ending.name) : 'DESENLACE SIN SEÑAL') + '</h3>' + (known ? '<p>' + escapeHtml(ending.lore) + '</p>' : condition ? '<p>' + escapeHtml(condition) + '</p>' : '') + '</div><span class="status-label ' + (known ? 'done' : 'locked') + '">' + (known ? 'VIVIDO' : 'VELADO') + '</span></div>';
    }).join('');
    const relicList = (NK.RELIC_ORDER || []).map((key) => {
      const relic = NK.RELICS[key], found = (save.relics || []).includes(key);
      if (!relic) return '';
      return '<article class="archive-relic ' + (found ? 'found' : 'locked') + '"><span class="relic-choice-sprite" style="--relic-x:-' + (relic.frame * 48) + 'px"></span><div><b>' + (found ? escapeHtml(relic.name) : 'RELIQUIA · NODO ' + pad2(relic.boss)) + '</b>' + (found ? '<small>' + escapeHtml(relic.effect) + '</small>' : '') + '</div><span class="status-label ' + (found ? 'done' : 'locked') + '">' + (found ? 'REGISTRADA' : 'VELADA') + '</span></article>';
    }).join('');
    const relicArchive = '<p class="archive-section-note">Recoge el objeto que deja cada jefe para registrar su reliquia.</p><div class="archive-relic-grid">' + relicList + '</div>';
     const listeningThemes = [
       { key: 'portada', name: 'PORTADA - ABISMO', line: 'ECO: el abismo antes de entrar.' },
       { key: 'hangar', name: 'HANGAR - FLOTA', line: 'ECO: la flota espera.' },
       { key: 'combate', name: 'COMBATE - CORROSIÓN', line: 'ECO: la cámara te persigue.' },
       { key: 'jefe-1', name: 'NODO 1 - VIGÍA', line: 'ECO: casi silencio, una nota alta.' },
       { key: 'jefe-2', name: 'NODO 2 - COLMENA', line: 'ECO: dieciseisavas densas.' },
       { key: 'jefe-3', name: 'NODO 3 - TALADRO', line: 'ECO: ostinato descendente.' },
       { key: 'jefe-4', name: 'NODO 4 - ESPIRAL', line: 'ECO: la frase rota un grado.' },
       { key: 'jefe-5', name: 'NODO 5 - CARROÑERO', line: 'ECO: motivo entrecortado.' },
       { key: 'jefe-6', name: 'NODO 6 - GÉMINIS', line: 'ECO: la misma frase dos veces.' },
       { key: 'jefe-7', name: 'NODO 7 - FORJA', line: 'ECO: golpes en el tiempo fuerte.' },
       { key: 'jefe-8', name: 'NODO 8 - CANCERBERO', line: 'ECO: el bajo sube.' },
       { key: 'jefe-9', name: 'NODO 9 - ORÁCULO', line: 'ECO: la frase un paso antes.' },
       { key: 'jefe-10', name: 'NODO 10 - LEVIATÁN', line: 'ECO: todo a la vez.' },
       { key: 'final-repair', name: 'FINAL - REPARACIÓN', line: 'ECO: la cámara vuelve a respirar.' },
       { key: 'final-breach', name: 'FINAL - RUPTURA', line: 'ECO: una señal atraviesa el manto.' },
       { key: 'final-echo', name: 'FINAL - ECO', line: 'ECO: elige esperar.' },
       { key: 'final-discharge', name: 'FINAL - DESCARGA', line: 'ECO: la cámara se vacía.' },
     ];
     const listeningUnlocked = (key) => {
       if (key === 'portada' || key === 'hangar' || key === 'combate') return true;
       if (key.indexOf('jefe-') === 0) { const id = parseInt(key.split('-')[1], 10); return (save.bosses || []).includes(id); }
       if (key.indexOf('final-') === 0) { return (save.endings || []).includes(key.replace('final-', '')); }
       return false;
     };
     const listeningRoomHtml = '<div class="milestone-list">' + listeningThemes.map((theme) => {
       const unlocked = listeningUnlocked(theme.key);
       return '<div class="module-row milestone-row"><div><h3>' + escapeHtml(theme.name) + '</h3><p>' + escapeHtml(theme.line) + '</p></div>' + (unlocked ? '<button class="secondary-button" data-play-theme="' + theme.key + '">REPRODUCIR</button>' : '<span class="status-label locked">VELADO</span>') + '</div>';
     }).join('') + '</div>';
    const archiveFold = (title, count, content) => '<details class="archive-foldout"><summary>' + title + '<span>' + count + '</span></summary><div class="archive-foldout-body">' + content + '</div></details>';
    const impressionsArchive = firstImpressionsArchive(save);
    const conversations = conversationsArchive();
    let historyActiveCount = 0;
    const krakenHistoryRows = NK.BOSSES.map((boss) => {
      const mem = NK.bossMemory && typeof NK.bossMemory.get === 'function' ? NK.bossMemory.get(boss.shape) : null;
      const wins = mem ? ((mem.wins || 0) + (mem.abyssWins || 0)) : 0;
      const deaths = mem ? ((mem.deaths || 0) + (mem.abyssDeaths || 0)) : 0;
      const attempts = wins + deaths;
      if (attempts > 0) historyActiveCount += 1;
      const lastRes = mem && mem.lastResult ? (mem.lastResult === 'win' ? 'VICTORIA' : 'DERROTA') : 'SIN REGISTRO';
      const lastMode = mem && mem.lastMode === 'maximo' ? ' · ABISMO' : '';
      const lastShip = mem && mem.lastShip ? ' · ' + String(mem.lastShip).toUpperCase() : '';
      return '<div class="module-row milestone-row"><div><h3>NODO ' + pad2(boss.id) + ' · ' + escapeHtml(boss.name) + '</h3>' +
        '<p>Intentos: ' + attempts + ' · Victorias: ' + wins + ' · Derrotas: ' + deaths + '</p>' +
        '<small class="archive-detail-line">Último: ' + escapeHtml(lastRes + lastMode + lastShip) + '</small></div>' +
        '<span class="status-label ' + (attempts > 0 ? 'done' : 'locked') + '">' + (attempts > 0 ? 'NODO ' + pad2(boss.id) : 'VELADO') + '</span></div>';
    }).join('');
    const archiveSections = archiveFold('Historial de KRAKEN', historyActiveCount + '/' + NK.BOSSES.length, '<p class="archive-section-note">Telemetría local por jefe (intentos, victorias, derrotas y último registro).</p><div class="milestone-list">' + krakenHistoryRows + '</div>') +
      archiveFold('Reliquias de los Nodos', (save.relics || []).length + '/' + (NK.RELIC_ORDER || []).length, relicArchive) +
      archiveFold('Hitos de la cámara', save.milestones.length + '/' + NK.MILESTONES.length, '<p class="archive-section-note">Derrota cada Nodo para recuperar su hito.</p><div class="milestone-list">' + sealMarkup + milestones + '</div>') +
      archiveFold('Memorias del LEVIATÁN', save.leviathanMemories.length + '/' + NK.LEVIATHAN_MEMORIES.length, '<p class="archive-section-note">El LEVIATÁN responde a tus rutas y a los órganos que abriste.</p><div class="milestone-list">' + leviathanMemories + '</div>') +
      archiveFold('Lectura de KRAKEN', NK.BOSSES.length + ' nodos', '<div class="milestone-list">' + (readingRows || '<div class="empty-state">Aun no hay lecturas.</div>') + '</div>') +
      archiveFold('Registro forense de ECO', forensicEntries.length + ' registros', '<p class="archive-section-note">Las caídas recientes aparecen primero.</p><div class="milestone-list">' + (forensic || '<div class="empty-state">Aún no hay caídas registradas.</div>') + '</div>') +
      archiveFold('Muestras testigo', Object.keys(save.witnesses || {}).length + '/' + NK.BOSSES.length, '<p class="archive-section-note">La muestra se guarda al caer ante un Nodo.</p><div class="milestone-list">' + witnesses + '</div>') +
      archiveFold('Desenlaces vividos', endingCount + '/' + Object.keys(NK.ENDINGS).length, '<p class="archive-section-note">Los dos finales del LEVIATAN requieren sus 3 memorias y el registro del Taller.</p><div class="milestone-list">' + endings + '</div>') +
      archiveFold('Memorias recuperadas', save.loreLogs.length + '/' + NK.ECO_LOGS.length, logs || '<div class="empty-state">Recupera fragmentos en el Taller de ECO.</div>') +
      archiveFold('Primeras impresiones', impressionsArchive.count, impressionsArchive.body || '<div class="empty-state">Sin registros todavía.</div>') +
      archiveFold('Conversaciones de la campaña', conversations.count, conversations.body || '<div class="empty-state">Sin registros todavía.</div>') +
      archiveFold('Sala de escucha', listeningThemes.filter((t) => listeningUnlocked(t.key)).length + '/' + listeningThemes.length, listeningRoomHtml);
    return tabsMarkup() + pageNav + '<div class="section-head"><div><h2>Archivo de incursiones</h2><p>Récords, huellas y recuerdos de tus incursiones.</p></div></div>' + genomeTransferMarkup() + '<div class="stats-grid"><div class="stat-box"><strong>' + format(save.stats.runs) + '</strong><span>INCURSIONES</span></div><div class="stat-box"><strong>' + format(save.stats.victories) + '</strong><span>VICTORIAS</span></div><div class="stat-box"><strong>' + format(save.stats.bossesKilled) + '</strong><span>NODOS RECUPERADOS</span></div><div class="stat-box"><strong>' + format(save.stats.scrapEarned) + '</strong><span>CHATARRA OBTENIDA</span></div></div>' + rows + '<div class="archive-sections">' + archiveSections + '</div>';
  }

  const VISTA_BIOMES = {
    1: 'Membrana ocular', 2: 'Panal de cría', 3: 'Conducto de presión', 4: 'Geometría viva',
    5: 'Foso de chatarra', 6: 'Cámara doble', 7: 'Yunque de placas', 8: 'Jauría de señales',
    9: 'Pupila predictiva', 10: 'Manto terminal',
  };

  function fondosMarkup() {
    const settings = NK.save.data.settings;
    const fixed = Math.max(0, Math.min(10, Number(settings.fixedVista) || 0));
    const auto = Math.max(1, Math.min(10, (Number(state.nodeIndex) || 0) + 1));
    const preview = fondosPreviewNode || fixed || auto;
    const cards = Object.keys(VISTA_NODES).map(Number).map((node) => {
      const boss = NK.BOSSES[node - 1];
      const active = node === preview;
      const pinned = node === fixed;
      return '<button type="button" class="vista-card' + (active ? ' preview' : '') + (pinned ? ' fixed' : '') + '" data-vista-preview="' + node + '">'
        + '<img src="' + VISTA_NODES[node].bg + '" alt="" loading="lazy">'
        + '<span class="vista-card-title">NODO ' + pad2(node) + ' · ' + escapeHtml(boss ? boss.name : '') + '</span>'
        + '<small>' + escapeHtml(VISTA_BIOMES[node] || '') + '</small>'
        + (pinned ? '<b class="vista-pin">FIJADO</b>' : '')
        + '</button>';
    }).join('');
    return tabsMarkup()
      + '<div class="section-head"><div><span class="eyebrow">FONDOS - GALERIA DE VISTAS</span><h2>Elige el telón de la cámara</h2><p>Previsualiza en vivo y fija tu favorito, o deja que el menú siga tu progreso.</p></div><span class="tag">' + (fixed ? 'FIJADO - NODO ' + pad2(fixed) : 'AUTOMATICO') + '</span></div>'
      + '<div class="vista-toolbar"><button type="button" class="primary-button" data-vista-fix="' + preview + '">Fijar en menú</button><button type="button" class="secondary-button" data-vista-auto>Automático según nodo</button><span class="vista-toolbar-note">' + (fixed ? 'Fijado: Nodo ' + pad2(fixed) : 'Ahora: Nodo ' + pad2(preview) + ' (automático)') + '</span></div>'
      + '<div class="vista-grid">' + cards + '</div>';
  }

  function tutorialMarkup() {
    const modes = [
      { key: 'kbd', label: 'Teclado / Ratón' },
      { key: 'gamepad', label: 'Mando' },
      { key: 'touch', label: 'Táctil' },
    ];
    const controls = {
      kbd: [['WASD / Flechas', 'Mover'], ['ESPACIO / Z', 'Disparar (mantener)'], ['MAYÚS', 'Foco'], ['ESPACIO ×2', 'Evadir (doble toque)'], ['P', 'Pausa'], ['M', 'Silencio']],
      gamepad: [['Stick / D-pad', 'Mover'], ['A', 'Disparar'], ['B', 'Evadir'], ['FOCO / Gatillo', 'Foco'], ['START', 'Pausa']],
      touch: [['Arrastrar', 'Mover y disparar'], ['FOCO', 'Botón foco'], ['EVADIR', 'Botón evadir'], ['PAUSA', 'Botón pausa']],
    };
    const controlCards = (controls[tutorialMode] || controls.kbd)
      .map(([key, label]) => '<div class="control-badge"><b>' + escapeHtml(key) + '</b><span>' + escapeHtml(label) + '</span></div>').join('');
    const mechanics = [
      { title: 'Foco y hitbox', text: 'En FOCO la nave se concentra: el núcleo de colisión se encoge y esquivas con precisión.', sample: '<div class="mechanic-sample hitbox-sample"><i class="hull"></i><i class="core"></i></div>' },
      { title: 'Evadir (Dash)', text: 'Doble toque de evasión: invulnerabilidad corta, despeja balas cercanas y entra en recarga.', sample: '<div class="mechanic-sample dash-sample"><i></i><b>INVULN</b><small>RECARGA</small></div>' },
      { title: 'Graze', text: 'Roza balas sin tocarlas: sube el multiplicador, carga la purga y suma chatarra.', sample: '<div class="mechanic-sample graze-sample"><i></i><i></i><b>x1.8</b></div>' },
      { title: 'Sello intacto', text: 'Termina sin recibir un solo golpe y conserva el SELLO: los logros de no-hit lo exigen.', sample: '<div class="mechanic-sample seal-sample">SELLO INTACTO</div>' },
      { title: 'Lectura de peligros', text: 'Menta = zona segura. Coral = línea que dispara. Gris discontinuo = señuelo.', sample: '<div class="mechanic-sample danger-sample"><i class="safe"></i><i class="active"></i><i class="decoy"></i><span><b>SEGURO</b><b>ACTIVA</b><b>SEÑUELO</b></span></div>' },
      { title: 'Guardianes y Furia', text: 'Al 40 % de vida el guardián enfurece: cambia el ritmo, acelera y muestra su retrato de furia.', sample: '<div class="mechanic-sample fury-sample"><img src="' + SPEAKER_FURY_PORTRAITS.reverso + '" alt=""><b>FURIA AL 40 %</b></div>' },
    ];
    const cards = mechanics.map((m, i) => '<article class="tutorial-card mechanic-card"><span class="tutorial-index">' + String(i + 1).padStart(2, '0') + '</span><div class="mechanic-visual">' + m.sample + '</div><div class="tutorial-copy"><h3>' + m.title + '</h3><p>' + m.text + '</p></div></article>').join('');
    return tabsMarkup()
      + '<div class="section-head"><div><span class="eyebrow">TUTORIAL - GUIA VISUAL</span><h2>Controles y mecánicas</h2><p>Elige tu dispositivo; cada tarjeta es una lectura corta.</p></div><span class="tag">ECO - GUIA</span></div>'
      + '<div class="tutorial-modes">' + modes.map((m) => '<button type="button" class="tab-button' + (tutorialMode === m.key ? ' active' : '') + '" data-tutorial-mode="' + m.key + '">' + m.label + '</button>').join('') + '</div>'
      + '<div class="control-badges">' + controlCards + '</div>'
      + '<div class="tutorial-grid">' + cards + '</div>'
      + '<div class="tutorial-cta"><button type="button" class="primary-button" data-action="daily">Practicar en Calibración</button><button type="button" class="secondary-button" data-action="start">Iniciar incursión</button></div>';
  }


  function tabsMarkup() {
    return '<nav class="tabs" aria-label="Secciones del archivo"><button class="tab-button' + (activeTab === 'jugar' ? ' active' : '') + '" data-tab="jugar">Menú</button><button class="tab-button' + (activeTab === 'hangar' ? ' active' : '') + '" data-tab="hangar">Hangar</button><button type="button" class="tab-button atlas-tab" data-open-atlas>Atlas</button><button class="tab-button' + (activeTab === 'fondos' ? ' active' : '') + '" data-tab="fondos">Fondos</button><button class="tab-button' + (activeTab === 'tutorial' ? ' active' : '') + '" data-tab="tutorial">Tutorial</button><button class="tab-button' + (activeTab === 'taller' ? ' active' : '') + '" data-tab="taller">Taller</button><button class="tab-button' + (activeTab === 'codice' ? ' active' : '') + '" data-tab="codice">Jefes</button><button class="tab-button' + (activeTab === 'bestiario' ? ' active' : '') + '" data-tab="bestiario">Enemigos</button><button class="tab-button' + (activeTab === 'ecos' ? ' active' : '') + '" data-tab="ecos">Ecos</button><button class="tab-button' + (activeTab === 'logros' ? ' active' : '') + '" data-tab="logros">Logros</button><button class="tab-button' + (activeTab === 'archivo' ? ' active' : '') + '" data-tab="archivo">Archivo</button></nav>';
  }

  /* ---------------- muestra testigo: forense de la muerte ---------------- */
  function witnessCause(witness) {
    const cause = witness && NK.WITNESS_CAUSES[witness.cause];
    return cause || NK.WITNESS_CAUSES.contacto;
  }

  function witnessReading(witness) {
    const cause = witnessCause(witness);
    const lines = [cause.reading, cause.advice];
    if (witness && witness.habit && witness.habitRun >= 1.6) {
      lines.push('Esquivaste de forma consistente hacia ' + (witness.habit < 0 ? 'la izquierda' : 'la derecha') + '. KRAKEN ya tiene esa medida.');
    }
    return lines;
  }

  function witnessMarkup(witness) {
    if (!witness || !witness.frames || witness.frames.length < 2) return '';
    const cause = witnessCause(witness);
    const reading = witnessReading(witness).map((line) => '<p>' + escapeHtml(line) + '</p>').join('');
    return '<article class="witness-card"><div class="witness-head"><span class="eyebrow">MUESTRA TESTIGO - REGISTRO FORENSE DE ECO</span><h3>' + escapeHtml(cause.name) + '</h3></div><canvas class="witness-canvas" id="witness-canvas" width="320" height="130" aria-label="Diagrama de la trayectoria del piloto durante los ultimos 2,5 segundos"></canvas><div class="witness-copy">' + reading + '<span class="control-note">NODO ' + pad2(witness.node + 1) + ' - CICLO ' + pad2(witness.cycle) + ' - CAUSA: ' + escapeHtml(cause.name) + '</span></div></article>';
  }

  function drawWitnessCanvas() {
    const canvas = byId('witness-canvas');
    const witness = state.witness;
    if (!canvas || !witness) return;
    const c = canvas.getContext('2d');
    const w = canvas.width, h = canvas.height;
    c.clearRect(0, 0, w, h);
    c.fillStyle = 'rgba(8,13,26,.72)';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = 'rgba(143,210,219,.22)';
    c.lineWidth = 1;
    c.strokeRect(.5, .5, w - 1, h - 1);
    // Rejilla de referencia: la arena del Sector 5 en proporcion.
    c.strokeStyle = 'rgba(143,210,219,.10)';
    for (let i = 1; i < 4; i++) {
      c.beginPath(); c.moveTo(Math.round(w * i / 4) + .5, 0); c.lineTo(Math.round(w * i / 4) + .5, h); c.stroke();
      c.beginPath(); c.moveTo(0, Math.round(h * i / 4) + .5); c.lineTo(w, Math.round(h * i / 4) + .5); c.stroke();
    }
    const frames = witness.frames;
    // Amenazas cercanas: puntos coral de la presion que ya estaba ahi.
    c.fillStyle = '#c66c68';
    for (const frame of frames) {
      if (!frame[3]) continue;
      c.globalAlpha = Math.min(.55, frame[3] * .12);
      c.fillRect(Math.round(frame[1] / 1000 * w) - 1, Math.round(frame[2] / 1000 * h) - 1, 3, 3);
    }
    c.globalAlpha = 1;
    // Trayectoria: la ruta que llevo el piloto hasta el final.
    c.strokeStyle = '#78d8c2';
    c.lineWidth = 1;
    c.setLineDash([3, 3]);
    c.beginPath();
    for (let i = 0; i < frames.length; i++) {
      const x = frames[i][1] / 1000 * w;
      const y = frames[i][2] / 1000 * h;
      if (i === 0) c.moveTo(x, y); else c.lineTo(x, y);
    }
    c.stroke();
    c.setLineDash([]);
    // Punto final: donde cayo.
    const last = frames[frames.length - 1];
    const lx = last[1] / 1000 * w;
    const ly = last[2] / 1000 * h;
    c.strokeStyle = '#c66c68';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(lx - 5, ly - 5); c.lineTo(lx + 5, ly + 5);
    c.moveTo(lx + 5, ly - 5); c.lineTo(lx - 5, ly + 5);
    c.stroke();
    c.fillStyle = 'rgba(120,216,194,.75)';
    c.font = '8px Cascadia Mono, Consolas, monospace';
    c.fillText('MUESTRA 2,5 s', 6, 11);
  }

  /* Resultado co-op: el invitado no toca su guardado ni la economia local; el
     anfitrion decide el rescate compartido y ambos vuelven a la sala al salir. */
  function coopResultMarkup(kind, run) {
    const victory = kind === 'win';
    const data = run || { score: state.score, node: state.nodeIndex, cycle: state.cycle, scrap: state.runScrap, victory };
    const diffLabel = data.difficulty || (state.diff && state.diff.label) || '';
    const ending = victory && NK.ENDINGS && NK.ENDINGS[data.ending] ? NK.ENDINGS[data.ending] : null;
    const oneLife = !!(state.diff && state.diff.oneLife);
    const rescueAvailable = !victory && !oneLife && !state.rescueUsed;
    const isHost = state.multiplayerRole !== 'guest';
    let rescueCard = '';
    if (!victory) {
      if (oneLife) rescueCard = '<div class="control-note">PROTOCOLO CERO - ECO no puede reimprimir una vida ni ofrecer rescate.</div>';
      else if (!rescueAvailable) rescueCard = '<div class="control-note">El rescate de esta incursion ya fue utilizado.</div>';
      else if (isHost) {
        const cantAfford = NK.save.data.scrap < NK.RESCUE_COST;
        rescueCard = '<article class="rescue-card"><div><span class="eyebrow">ECO - REIMPRESIÓN COMPARTIDA</span><h3>Una oportunidad para el grupo</h3><p>Cuesta ' + format(NK.RESCUE_COST) + ' de tu chatarra guardada. Devuelve a todos los pilotos con 1 vida, 1 escudo y 2,2 s de invulnerabilidad; despeja los proyectiles y conserva esta incursion. Solo una vez.</p></div><button class="primary-button" data-action="rescue" ' + (cantAfford ? 'disabled' : '') + '>Reimprimir al grupo - ' + format(NK.RESCUE_COST) + ' chatarra</button>' + (cantAfford ? '<small>Te faltan ' + format(NK.RESCUE_COST - NK.save.data.scrap) + ' de chatarra.</small>' : '') + '</article>';
      }
      else rescueCard = '<div class="control-note">El anfitrion decide si el grupo se reimprime.</div>';
    }
    return '<div class="section-head"><div><span class="eyebrow">' + (victory ? 'SEÑAL DE ECO - RECUPERACIÓN COMPLETA' : 'SEÑAL INTERRUMPIDA - CO-OP') + '</span><h2>' + (ending ? escapeHtml(ending.name) : victory ? 'El sector respira' : 'La señal se apagó') + '</h2><p>Resultado compartido de la incursión co-op.</p></div><span class="tag">' + escapeHtml(diffLabel) + '</span></div><div class="result-score">' + NK.utils.formatScore(data.score || 0) + '</div><div class="result-sub">PUNTOS DEL GRUPO &nbsp;-&nbsp; NODO ' + pad2(data.node || 0) + ' &nbsp;-&nbsp; CICLO ' + pad2(data.cycle || 1) + '</div>' + rescueCard + '<div class="action-row"><button class="primary-button" data-action="leave-coop">Salir de la sala</button><button class="secondary-button" data-action="share-run-card">Compartir incursión</button></div>';
  }

  function lecturaBlockMarkup() {
    try {
      if (!NK.sessionLog || typeof NK.sessionLog.summary !== 'function') return '';
      const s = NK.sessionLog.summary();
      if (!s || !s.hits) return '';
      const lines = ['Te alcanzaron ' + s.hits + (s.hits === 1 ? ' vez.' : ' veces.')];
      if (s.topAttack) lines.push('La fuente que más te golpeó fue «' + String(s.topAttack).replace(/[_:-]+/g, ' ') + '».');
      if (s.side && s.side !== 'centro' && s.sidePct >= 50) lines.push('Recibiste más golpes en el lado ' + s.side + ' (' + s.sidePct + '%).');
      if (s.worstNode) lines.push('El Nodo que más te castigó fue el ' + pad2(s.worstNode.node) + ' (' + s.worstNode.hits + (s.worstNode.hits === 1 ? ' impacto).' : ' impactos).'));
      return '<div class="kraken-note reading-report"><span class="eyebrow">LECTURA DE KRAKEN</span><p>KRAKEN tomó nota de esta incursión para su próxima lectura.</p><ul>' + lines.map((l) => '<li>' + escapeHtml(l) + '</li>').join('') + '</ul></div>';
    } catch (e) { return ''; }
  }

  function resultMarkup(kind, run) {
    const victory = kind === 'win';
    const data = run || { score: state.score, node: state.nodeIndex, cycle: state.cycle, scrap: state.runScrap, victory };
    const ending = victory && NK.ENDINGS[data.ending] ? NK.ENDINGS[data.ending] : null;
    const endingKey = victory && data.ending === 'cero' ? 'cero' : null;
    const endingName = ending ? ending.name : endingKey ? 'PROTOCOLO CERO - NERVIO DE CIERRE' : null;
    const endingLore = ending ? ending.lore : endingKey ? 'ECO apaga su núcleo de reimpresión y deja una señal permanente en el archivo.' : null;
    const rescueAvailable = !victory && !state.diff.oneLife && !state.rescueUsed && state.runMode !== 'descarga';
    const rescueCard = rescueAvailable
      ? '<article class="rescue-card"><div><span class="eyebrow">ECO - REIMPRESIÓN DE EMERGENCIA</span><h3>Una oportunidad para volver</h3><p>Cuesta ' + format(NK.RESCUE_COST) + ' de tu chatarra guardada. ECO te devuelve con 1 vida, 1 escudo y 2,2 s de invulnerabilidad; despeja los proyectiles y conserva esta incursion. Solo una vez.</p></div><button class="primary-button" data-action="rescue" ' + (NK.save.data.scrap < NK.RESCUE_COST ? 'disabled' : '') + '>Reimprimir - ' + format(NK.RESCUE_COST) + ' chatarra</button>' + (NK.save.data.scrap < NK.RESCUE_COST ? '<small>Te faltan ' + format(NK.RESCUE_COST - NK.save.data.scrap) + ' de chatarra.</small>' : '') + '</article>'
      : !victory ? '<div class="control-note">' + (state.diff.oneLife ? 'PROTOCOLO CERO - ECO no puede reimprimir una vida ni ofrecer rescate.' : 'El rescate de esta incursion ya fue utilizado.') + '</div>' : '';
    const soCloseBlock = (!victory && data.bossId && Number.isFinite(data.bossProgressPct))
      ? '<div class="so-close-card" style="margin:10px 0 12px;padding:10px 12px;border:1px solid rgba(120,216,194,.28);background:rgba(8,13,26,.72);border-radius:6px;">'
        + '<div style="display:flex;justify-content:space-between;gap:8px;font-size:12px;letter-spacing:.06em;margin-bottom:6px;">'
        + '<span style="color:#78d8c2;font-weight:700;">PROGRESO · ' + escapeHtml(data.bossName || ('NODO ' + pad2(data.bossId))) + '</span>'
        + '<span style="color:#e8e2d2;">ESTE INTENTO <b>' + data.bossProgressPct + '%</b> · MEJOR <b>' + Math.max(data.bossProgressPct, Number(data.bestBossProgressPct) || 0) + '%</b></span>'
        + '</div>'
        + '<div style="position:relative;height:8px;background:rgba(232,226,210,.14);border-radius:4px;overflow:visible;">'
        + '<div style="height:100%;width:' + data.bossProgressPct + '%;background:#78d8c2;border-radius:4px;"></div>'
        + '<span title="Intento actual" style="position:absolute;top:-3px;left:' + data.bossProgressPct + '%;width:3px;height:14px;background:#e8e2d2;transform:translateX(-50%);border-radius:1px;"></span>'
        + '<span title="Mejor marca" style="position:absolute;top:-4px;left:' + Math.max(data.bossProgressPct, Number(data.bestBossProgressPct) || 0) + '%;width:3px;height:16px;background:#d19a62;transform:translateX(-50%);border-radius:1px;"></span>'
        + '</div></div>'
      : '';
    const actionRow = '<div class="action-row">'
      + (!victory ? '<button class="primary-button" data-action="retry-instant">Reintentar (R)</button><button class="secondary-button" data-action="start">Nueva incursión&nbsp; ></button>' : '<button class="primary-button" data-action="start">Nueva incursión&nbsp; ></button>')
      + (victory ? '<button class="secondary-button" data-action="descend">Descender al siguiente ciclo</button>' : '')
      + '<button class="secondary-button" data-action="share-run-card">Compartir incursión</button><button class="secondary-button" data-action="copy-link">Copiar enlace</button><button class="secondary-button" data-tab="taller">Revisar Taller</button><button class="secondary-button" data-action="menu">Menu principal</button></div>';
    const witnessBlock = victory ? '' : witnessMarkup(state.witness);
    const krakenNote = victory ? '' : (state.krakenNote || (NK.reading ? NK.reading.lineNow() : ''));
    const krakenNoteBlock = krakenNote
      ? '<div class="kraken-note"><span class="eyebrow">LECTURA DE LA CÁMARA</span><p>' + escapeHtml(krakenNote) + '</p></div>'
      : '';
    const recitalLine = state.runMode === 'recitados' && state.recital
      ? '<br>RECITADOS SUPERADOS: ' + (state.recital.done || 0) + ' / ' + NK.RECITADOS.length
        + ' - LIMPIOS: ' + (state.recital.cleanCount || 0)
      : '';
    const scoreScrapLine = (data.scoreScrap || 0) > 0
      ? '<br>DE SCORE: +' + format(data.scoreScrap) + ' chatarra (' + Math.round((data.scoreScrap / Math.max(1, data.scrap)) * 100) + '%)'
      : '';
    const endingsCount = (NK.save.data.endings || []).length;
    // Vinetta del desenlace: la pantalla de victoria antes solo mostraba texto.
    let endingCardMarkup = '';
    if (ending || endingKey) {
      const idx = (NK.FINAL_SKINS || []).indexOf(data.ending);
      if (idx >= 0) {
        endingCardMarkup = '<div class="ending-card" role="img" aria-label="' + escapeHtml(endingName) + '" style="background-image:url(assets/sprites/atlases/ui-ending-cards.webp);background-size:960px 192px;background-position:-' + (idx * 192) + 'px 0;"></div>';
      }
    }
    // Comic de final: solo texto. El arte todavia no existe.
    let endingComicMarkup = '';
    if (victory && data.ending && NK.ENDING_COMICS && NK.ENDING_COMICS[data.ending]) {
      const comic = NK.ENDING_COMICS[data.ending];
      endingComicMarkup = '<details class="ending-comic" open><summary>' + escapeHtml('CÓMIC DE FINAL - ' + comic.title) + '</summary>'
        + comic.panels.map((p) => '<div class="ending-panel"><span class="eyebrow">' + escapeHtml(p.label) + '</span>'
          + (p.caption ? '<p class="ending-caption">' + escapeHtml(p.caption) + '</p>' : '')
          + (p.dialogue ? '<p class="ending-dialogue">' + escapeHtml(p.dialogue) + '</p>' : '')
          + '</div>').join('')
        + '</details>';
    }
    const systemsMarkup = '<div class="settings-card" style="position:relative;overflow:hidden;' + (victory ? 'background-image:url(assets/sprites/atlases/ui-node0-intro.webp);background-repeat:no-repeat;background-position:right center;background-size:160px 80px;' : '') + '"><span class="eyebrow">SISTEMAS DE LA CÁMARA</span>' +
      '<div class="action-row"><button type="button" class="secondary-button" data-action="activate-mirror" ' + (endingsCount ? '' : 'disabled') + '>' + (NK.save.data.settings.mirrorMode ? 'DESACTIVAR MODO ESPEJO' : 'ACTIVAR MODO ESPEJO') + '</button>' +
      '<button type="button" class="secondary-button" data-action="toggle-seed">' + (NK.save.data.settings.seedPrologue ? 'DESACTIVAR PRÓLOGO' : 'ACTIVAR PRÓLOGO - LA SEMILLA') + '</button></div>' +
      '<p class="ship-desc">' + (endingsCount ? 'MODO ESPEJO: KRAKEN usara tu ultima huella y muerte como patrones extra.' : 'Consigue un desenlace para desbloquear MODO ESPEJO.') + ' El PRÓLOGO es un encuentro fuera del índice de la campaña.</p>' + finalSkinBadgesMarkup() + '</div>';
    const weeklyBest = data.weeklyBest != null ? data.weeklyBest : data.score;
    const weeklyCode = state.weekly && NK.weekly && NK.weekly.codeFor ? NK.weekly.codeFor(state.weekly.key, weeklyBest) : '';
    const lecturaBlock = lecturaBlockMarkup();
    const weeklyBlock = state.weekly
      ? '<div class="kraken-note weekly-result"><span class="eyebrow">INVASIÓN SEMANAL - ' + escapeHtml(state.weekly.key) + ' - NODO ' + pad2(state.weekly.node) + ' - SEMILLA ' + escapeHtml(state.weekly.seed) + '</span><p>' + (data.weeklyNewBest ? 'NUEVA MEJOR MARCA DE LA SEMANA: ' : 'MEJOR MARCA DE LA SEMANA: ') + NK.utils.formatScore(weeklyBest) + '</p>' + (weeklyCode ? '<p class="weekly-code-line">CÓDIGO SEMANAL: <code>' + escapeHtml(weeklyCode) + '</code><button type="button" class="secondary-button" data-action="copy-weekly-code">COPIAR CÓDIGO</button></p>' : '') + '</div>'
      : '';
    return '<div class="section-head"><div><span class="eyebrow">' + (victory ? 'SEÑAL DE ECO - RECUPERACIÓN COMPLETA' : 'SEÑAL INTERRUMPIDA - SECTOR 5') + '</span><h2>' + (endingName ? escapeHtml(endingName) : victory ? 'El sector respira' : 'La señal se apagó') + '</h2><p>' + (endingLore ? escapeHtml(endingLore) : victory ? escapeHtml(NK.LORE.victory) : 'KRAKEN conserva el sector por ahora. ECO guarda lo que alcanzaste.') + '</p></div><span class="tag">' + escapeHtml(data.difficulty || state.diff.label) + '</span></div><div class="result-score">' + NK.utils.formatScore(data.score) + '</div><div class="result-sub">PUNTOS TOTALES &nbsp;-&nbsp; NODO ' + pad2(data.node) + ' &nbsp;-&nbsp; CICLO ' + pad2(data.cycle) + '<br>CHATARRA RECUPERADA: ' + format(data.scrap) + ' &nbsp;-&nbsp; NAVE: ' + escapeHtml(data.ship || state.ship.name) + recitalLine + scoreScrapLine + '</div>' + soCloseBlock + lecturaBlock + weeklyBlock + endingCardMarkup + endingComicMarkup + (ending ? '<div class="ending-stamp">' + escapeHtml(ending.title) + '</div>' : endingKey ? '<div class="ending-stamp">PROTOCOLO CERO - NERVIO DE CIERRE</div>' : '') + (state.lastRecordBeat ? '<span class="result-badge">NUEVO RECORD PERSONAL</span>' : '') + krakenNoteBlock + witnessBlock + rescueCard + systemsMarkup + actionRow;
  }

  function confirmLandingMarkup() {
    return '<div class="section-head"><div><span class="eyebrow">ECO - CONFIRMACION</span><h2>Volver a la portada</h2><p>Se perdera la partida actual. KRAKEN conserva lo que ya leyó: logros, récords y ajustes siguen guardados.</p></div><span class="tag">SALIR DE LA INCURSION</span></div>' +
      '<div class="settings-card"><p class="ship-desc">Si sales ahora, el record de esta incursion no se actualiza.</p><div class="action-row"><button class="primary-button" data-action="landing-confirm">Volver a la portada</button><button class="secondary-button" data-action="landing-cancel">Seguir jugando</button></div></div>';
  }

  /* ---------------- vistas panoramicas de menu ---------------- */
  /* Solo se listan las versiones @half: el build autonomo las incrusta y en
     escritorio de desarrollo se deriva la version completa quitando @half. */
  const VISTA_NODES = {
    1: { bg: 'assets/vistas/node-01-vigia/bg@half.webp', fg: 'assets/vistas/node-01-vigia/fg@half.webp', bgFull: 'assets/vistas/node-01-vigia/bg.webp', fgFull: 'assets/vistas/node-01-vigia/fg.webp' },
    2: { bg: 'assets/vistas/node-02-colmena/bg@half.webp', fg: 'assets/vistas/node-02-colmena/fg@half.webp', bgFull: 'assets/vistas/node-02-colmena/bg.webp', fgFull: 'assets/vistas/node-02-colmena/fg.webp' },
    3: { bg: 'assets/vistas/node-03-taladro/bg@half.webp', fg: 'assets/vistas/node-03-taladro/fg@half.webp', bgFull: 'assets/vistas/node-03-taladro/bg.webp', fgFull: 'assets/vistas/node-03-taladro/fg.webp' },
    4: { bg: 'assets/vistas/node-04-espiral/bg@half.webp', fg: 'assets/vistas/node-04-espiral/fg@half.webp', bgFull: 'assets/vistas/node-04-espiral/bg.webp', fgFull: 'assets/vistas/node-04-espiral/fg.webp' },
    5: { bg: 'assets/vistas/node-05-carronero/bg@half.webp', fg: 'assets/vistas/node-05-carronero/fg@half.webp', bgFull: 'assets/vistas/node-05-carronero/bg.webp', fgFull: 'assets/vistas/node-05-carronero/fg.webp' },
    6: { bg: 'assets/vistas/node-06-geminis/bg@half.webp', fg: 'assets/vistas/node-06-geminis/fg@half.webp', bgFull: 'assets/vistas/node-06-geminis/bg.webp', fgFull: 'assets/vistas/node-06-geminis/fg.webp' },
    7: { bg: 'assets/vistas/node-07-forja/bg@half.webp', fg: 'assets/vistas/node-07-forja/fg@half.webp', bgFull: 'assets/vistas/node-07-forja/bg.webp', fgFull: 'assets/vistas/node-07-forja/fg.webp' },
    8: { bg: 'assets/vistas/node-08-cancerbero/bg@half.webp', fg: 'assets/vistas/node-08-cancerbero/fg@half.webp', bgFull: 'assets/vistas/node-08-cancerbero/bg.webp', fgFull: 'assets/vistas/node-08-cancerbero/fg.webp' },
    9: { bg: 'assets/vistas/node-09-oraculo/bg@half.webp', fg: 'assets/vistas/node-09-oraculo/fg@half.webp', bgFull: 'assets/vistas/node-09-oraculo/bg.webp', fgFull: 'assets/vistas/node-09-oraculo/fg.webp' },
    10: { bg: 'assets/vistas/node-10-leviatan/bg@half.webp', fg: 'assets/vistas/node-10-leviatan/fg@half.webp', bgFull: 'assets/vistas/node-10-leviatan/bg.webp', fgFull: 'assets/vistas/node-10-leviatan/fg.webp' },
  };
  /* En escritorio se usa el arte completo (1344x756); @half queda para movil
     pequeno. Ambas rutas son literales para que el build incruste las dos. */
  function vistaAsset(node, kind) {
    const entry = VISTA_NODES[node] || VISTA_NODES[1];
    const half = entry[kind];
    const full = entry[kind + 'Full'];
    return (typeof window !== 'undefined' && window.innerWidth < 760) ? half : (full || half);
  }
  const VISTA_RUN_VIEWS = new Set(['pause', 'over', 'win', 'route', 'relic-choice', 'rescue']);

  const menuBackdrop = (() => {
    const root = byId('world-backdrop');
    if (!root) return { setView() {}, update() {} };
    const depths = {
      bg: { root: byId('world-backdrop-bg'), layers: [], active: 0, url: '', token: 0 },
      fg: { root: byId('world-backdrop-fg'), layers: [], active: 0, url: '', token: 0 },
    };
    for (const key of ['bg', 'fg']) {
      const node = depths[key].root;
      depths[key].layers = node ? Array.from(node.querySelectorAll('.world-backdrop-layer')) : [];
    }
    const clamp = (value) => Math.max(-1, Math.min(1, value));
    const nodeKey = () => Math.max(1, Math.min(10, (Number(state.nodeIndex) || 0) + 1));
    function vistaUrl(node, kind) { return vistaAsset(node, kind); }
    function setDepthImage(key, url) {
      const depth = depths[key];
      if (!depth || !depth.layers.length || depth.url === url) return;
      depth.url = url;
      const token = ++depth.token;
      const next = depth.layers[1 - depth.active];
      const previous = depth.layers[depth.active];
      if (!next) return;
      const image = new Image();
      image.decoding = 'async';
      image.onload = () => {
        if (depth.token !== token) return;
        next.style.backgroundImage = 'url("' + url + '")';
        next.classList.add('is-active');
        if (previous) previous.classList.remove('is-active');
        depth.active = 1 - depth.active;
      };
      image.src = url;
    }
    let visible = false;
    let currentNode = 0;
    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;
    let gyroBase = null;
    function show(node) {
      const key = Math.max(1, Math.min(10, Math.round(node) || 1));
      if (key === currentNode) return;
      currentNode = key;
      setDepthImage('bg', vistaUrl(key, 'bg'));
      setDepthImage('fg', vistaUrl(key, 'fg'));
    }
    window.addEventListener('pointermove', (event) => {
      if (!visible) return;
      targetX = clamp((event.clientX / Math.max(1, window.innerWidth)) * 2 - 1);
      targetY = clamp((event.clientY / Math.max(1, window.innerHeight)) * 2 - 1);
    }, { passive: true });
    window.addEventListener('pointerleave', () => { targetX = 0; targetY = 0; });
    window.addEventListener('deviceorientation', (event) => {
      if (!visible || event.gamma == null || event.beta == null) return;
      if (!gyroBase) gyroBase = { gamma: event.gamma, beta: event.beta };
      targetX = clamp((event.gamma - gyroBase.gamma) / 35);
      targetY = clamp((event.beta - gyroBase.beta) / 35);
    }, { passive: true });
    return {
      setView(on, node) {
        const wasVisible = visible;
        visible = !!on;
        if (!visible) return;
        if (!wasVisible) {
          currentX = 0; currentY = 0; targetX = 0; targetY = 0; gyroBase = null;
        }
        show(node || nodeKey());
      },
      update() {
        if (!visible) return;
        currentX += (targetX - currentX) * .08;
        currentY += (targetY - currentY) * .08;
        const width = Math.max(1, window.innerWidth);
        const height = Math.max(1, window.innerHeight);
        // 0.08x / 0.20x del desplazamiento máximo desde el centro de pantalla.
        if (depths.bg.root) depths.bg.root.style.transform = 'translate3d(' + (currentX * width * .5 * .08).toFixed(2) + 'px,' + (currentY * height * .5 * .08).toFixed(2) + 'px,0)';
        if (depths.fg.root) depths.fg.root.style.transform = 'translate3d(' + (currentX * width * .5 * .20).toFixed(2) + 'px,' + (currentY * height * .5 * .20).toFixed(2) + 'px,0)';
      },
    };
  })();

  function isMenuBackdropView(view) {
    if (!overlay || overlay.hidden) return false;
    if (landing && !landing.hidden) return false;
    if (state.mode !== 'menu') return false;
    return !VISTA_RUN_VIEWS.has(view);
  }

  /* Sala de Espera / Bahía de Despegue: vuelo libre, listos por piloto y
     emotes de cultura gamer (solo antes de iniciar la incursión). */
  function coopLobbyMarkup() {
    const mp = NK.multiplayer && NK.multiplayer.client;
    const waiting = !!(mp && mp.waiting);
    const emotes = NK.multiplayer && NK.multiplayer.emoteCatalog ? NK.multiplayer.emoteCatalog() : [];
    const emoteButtons = emotes.map((entry) => '<button type="button" class="mp-emote-btn" data-action="coop-emote" data-emote="' + entry.id + '" ' + (waiting ? '' : 'disabled') + '>' + escapeHtml(entry.text) + '</button>').join('');
    return '<div class="coop-lobby-wrap"><div class="coop-lobby-head"><span class="eyebrow">BAHÍA DE DESPEGUE</span><h3>' + (waiting ? 'EN ESPERA' : 'CONECTA UNA SALA') + '</h3><p>' + (waiting ? 'Vuela libre, prueba propulsores, dash y radar. La incursión empieza cuando el anfitrión la lanza.' : 'Crea o únete a una sala para entrar a la bahía.') + '</p></div>'
      + '<div class="coop-lobby-grid"><canvas id="coop-lobby" width="640" height="240" aria-label="Bahía de despegue co-op"></canvas>'
      + '<aside class="mp-lobby-side"><div class="mp-ready-head"><span class="eyebrow">ESCUADRÓN</span><button type="button" class="secondary-button" data-action="coop-ready" ' + (waiting ? '' : 'disabled') + '>ESTOY LISTO</button></div><div data-mp-ready-list class="mp-ready-list"></div>'
      + '<div class="mp-emote-grid">' + emoteButtons + '</div><div data-mp-emotes class="mp-emote-feed"></div></aside></div>'
      + '<div class="mp-lobby-help"><span><b>WASD/Flechas</b> volar</span><span><b>ESPACIO</b> dash</span><span><b>Q</b> alerta</span><span><b>MAYÚS+Q</b> seguro</span><button type="button" class="secondary-button" data-action="lobby-dash">DASH</button></div></div>';
  }

  function renderScreen(view, run) {
    if (!VISTA_RUN_VIEWS.has(view) && (state.mode === 'playing' || state.mode === 'paused')
      && NK.checkpoint && typeof NK.checkpoint.save === 'function') NK.checkpoint.save('leave');
    if (NK.hangar3d) NK.hangar3d.dispose();
    if (view !== 'hangar') hangarViewMode = '2d';
    else {
      const selectedShip = NK.SHIPS[NK.save.data.settings.ship] ? NK.save.data.settings.ship : 'vega';
      if (!(NK.hangar3d && NK.hangar3d.hasModel(selectedShip))) hangarViewMode = '2d';
    }
    const menuWorld = isMenuBackdropView(view);
    overlay.classList.toggle('world-view', menuWorld);
    if (view !== 'fondos') fondosPreviewNode = 0;
    const autoVista = Math.max(1, Math.min(10, (Number(state.nodeIndex) || 0) + 1));
    const fixedVista = Math.max(0, Math.min(10, Number(NK.save.data.settings.fixedVista) || 0));
    menuBackdrop.setView(menuWorld, fondosPreviewNode || fixedVista || autoVista);
    byId('panel-shell').classList.toggle('title-shell', view === 'jugar');
    overlay.classList.toggle('title-overlay', view === 'jugar');
    if (view === 'win' || view === 'over') {
      panel.innerHTML = state.multiplayerActive ? coopResultMarkup(view, run) : resultMarkup(view, run);
      // El lienzo se dibuja en el acto: no depende de un cuadro de animacion,
      // asi que el registro forense aparece completo aunque la ventana pierda
      // el foco en ese instante.
      if (view === 'over') drawWitnessCanvas();
      return;
    }
    if (view === 'pause') {
      settingsOpen = false;
      if (confirmReturn && confirmReturnView === 'pause') { panel.innerHTML = confirmLandingMarkup(); return; }
      const genomeArchive = NK.save.data.genomeArchive || {};
      const memoryTotal = Math.min(12, Math.max(0, Number(genomeArchive.summary && genomeArchive.summary.total) || 0));
      panel.innerHTML = '<div class="section-head"><div><span class="eyebrow">INCURSIÓN EN PAUSA</span><h2>La señal espera</h2><p>Respira. KRAKEN también está escuchando.</p></div><span class="tag">NODO ' + pad2(state.nodeIndex + 1) + '</span></div><div class="pause-readout"><span>MEMORIA ECO <b>' + pad2(memoryTotal) + ' / 12</b></span><span>FOCO <b>MAYUS / BOTON</b></span></div><div class="action-row"><button class="primary-button" data-action="resume">Continuar incursión</button><button class="secondary-button" data-action="open-settings">Ajustes</button><button class="secondary-button" data-action="landing">Volver a la portada</button><button class="secondary-button" data-action="atlas-open">Atlas</button><button class="secondary-button" data-action="menu">Abandonar al menú</button></div>';
      return;
    }
    if (view === 'press-luck') {
      const info = run || {};
      const pot = Math.floor(Number(info.pot) || 0);
      const banked = Math.floor(Number(info.banked) || 0);
      const mult = Number(info.mult) || 1;
      const nextName = info.nextBoss ? info.nextBoss.name : 'SIGUIENTE ÓRGANO';
      panel.innerHTML = '<div class="section-head"><div><span class="eyebrow">BOSS RUSH · RIESGO Y RECOMPENSA</span><h2>Bote en riesgo: ' + format(pot) + '</h2><p>Asegurado: ' + format(banked) + ' · Multiplicador actual: x' + mult.toFixed(1) + ' · Siguiente: ' + escapeHtml(nextName) + '</p></div><span class="tag">x' + mult.toFixed(1) + '</span></div>'
        + '<div class="action-row"><button type="button" class="primary-button" data-action="press-luck-bank">Asegurar Registro (guarda bote y repara casco)</button><button type="button" class="secondary-button" data-action="press-luck-push">Forzar Profundidad (+50% multiplicador, sin reparar)</button></div>';
      return;
    }
    if (view === 'mod-choice') {
      const choices = (run && run.choices) || state.pendingModChoices || [];
      const abyss = !!(state.diff && state.diff.key === 'maximo');
      const equipped = Array.isArray(state.runMods) ? state.runMods : [];
      const full = equipped.length >= 5;
      const slotsHtml = equipped.length
        ? '<div class="mod-slots-bar">' + equipped.map((m, idx) => {
          const def = NK.runMods && NK.runMods.getMod(m.id);
          const label = (def ? def.name : m.id) + (m.level >= 2 ? ' II' : '');
          return '<span class="mod-slot-pill">#' + (idx + 1) + ' ' + escapeHtml(label) + '</span>';
        }).join('') + '</div>'
        : '<div class="mod-slots-bar"><span class="mod-slot-pill">0 / 5 ranuras ocupadas</span></div>';
      const cardsHtml = choices.map((c) => {
        const badges = [];
        if (c.evolve) badges.push('EVOLUCIÓN NIV. II');
        if (c.affinity) badges.push('AFINIDAD NAVE');
        if (c.synergy) badges.push('SINERGIA: ' + c.synergy.name.toUpperCase());
        const tagsHtml = '<div class="mod-tags">' + c.tags.map((t) => '<span class="mod-tag">' + escapeHtml(t) + '</span>').join('') + '</div>';
        const replaceHtml = (full && !c.evolve)
          ? '<div class="action-row">' + equipped.map((m, idx) => {
            const def = NK.runMods && NK.runMods.getMod(m.id);
            return '<button type="button" class="secondary-button" data-action="mod-replace" data-mod="' + escapeHtml(c.id) + '" data-slot="' + idx + '">Reemplazar #' + (idx + 1) + ' (' + escapeHtml(def ? def.name : m.id) + ')</button>';
          }).join('') + '</div>'
          : '';
        return '<div class="mod-choice-card' + (c.corrupt ? ' corrupt' : '') + '">'
          + tagsHtml
          + '<strong>' + escapeHtml(c.name) + '</strong>'
          + (badges.length ? '<span class="mod-badge">' + escapeHtml(badges.join(' · ')) + '</span>' : '')
          + '<small>' + escapeHtml(c.desc) + '</small>'
          + (c.costDesc ? '<small class="mod-cost">' + escapeHtml(c.costDesc) + '</small>' : '')
          + ((full && !c.evolve)
            ? replaceHtml
            : '<button type="button" class="primary-button" data-action="mod-pick" data-mod="' + escapeHtml(c.id) + '">' + (c.evolve ? 'Evolucionar a Niv. II' : 'Instalar adaptación') + '</button>')
          + '</div>';
      }).join('');
      panel.innerHTML = '<div class="section-head"><div><span class="eyebrow">' + (abyss ? 'PROTOCOLO ABISMO · ADAPTACIÓN CORRUPTA' : 'ADAPTACIONES DE ECO · PROTOCOLO RECUPERADO') + '</span><h2>' + (abyss ? 'Elige una fractura (1 de 3)' : 'Elige una adaptación (1 de 3)') + '</h2><p>' + (abyss ? 'Cada pieza incompleta ofrece potencia a cambio de un coste real.' : 'Máximo 5 ranuras activas. Las etiquetas repetidas activan sinergias.') + '</p></div><span class="tag">' + equipped.length + ' / 5</span></div>' + slotsHtml + '<div class="mod-choice-grid">' + cardsHtml + '</div><div class="action-row"><button type="button" class="secondary-button" data-action="mod-discard">Descartar y continuar</button></div>';
      return;
    }
    if (view === 'descend-choice') {
      const count = Array.isArray(state.runMods) ? state.runMods.length : 0;
      panel.innerHTML = '<div class="section-head"><div><span class="eyebrow">SIGUIENTE CICLO · CONTINUIDAD DE BUILD</span><h2>¿Conservar tus Adaptaciones de ECO?</h2><p>Tienes ' + count + ' adaptación(es) activa(s). Puedes descender conservando tu build actual o reconstruirla desde cero.</p></div><span class="tag">CICLO ' + pad2((state.cycle || 1) + 1) + '</span></div><div class="action-row"><button type="button" class="primary-button" data-action="descend-keep">Conservar build anterior (hasta 5 módulos)</button><button type="button" class="secondary-button" data-action="descend-fresh">Reconstruir build desde cero</button></div>';
      return;
    }
    if (view === 'relic-choice') {
      const incoming = NK.RELICS && NK.RELICS[run && run.key];
      const activeKeys = Array.isArray(state.activeRelics) ? state.activeRelics : [];
      if (!incoming) { clearChildren(panel); return; }
      const cards = activeKeys.map((key, index) => {
        const relic = NK.RELICS[key];
        if (!relic) return '';
        return '<button type="button" class="relic-choice-card" data-relic-choice="' + index + '"><span class="relic-choice-sprite" style="--relic-x:-' + (relic.frame * 48) + 'px"></span><b>REEMPLAZAR ' + (index + 1) + '</b><strong>' + escapeHtml(relic.name) + '</strong><small>' + escapeHtml(relic.effect) + '</small></button>';
      }).join('');
      const incomingSprite = '<span class="relic-choice-sprite incoming" style="--relic-x:-' + (incoming.frame * 48) + 'px"></span>';
      panel.innerHTML = '<div class="section-head"><div><span class="eyebrow">RELIQUIA DE NODO - REGISTRO ARCHIVADO</span><h2>Dos espacios ocupados</h2><p>Elige cual de tus reliquias activas sustituir por ' + escapeHtml(incoming.name) + '. El Archivo ya registro esta pieza.</p></div><span class="tag">' + escapeHtml(incoming.name) + '</span></div><div class="relic-incoming">' + incomingSprite + '<div><b>' + escapeHtml(incoming.name) + '</b><small>' + escapeHtml(incoming.effect) + '</small></div></div><div class="relic-choice-grid">' + cards + '</div><div class="action-row"><button type="button" class="secondary-button" data-relic-choice="discard">Conservar las dos y descartar la nueva</button></div>' + (run && run.guest ? '<p class="control-note">La eleccion de cualquier piloto se aplica a todo el equipo.</p>' : '');
      return;
    }
    if (view === 'route') {
      const gate = run || state.pendingRoute;
      if (!gate) { clearChildren(panel); return; }
      panel.innerHTML = '<div class="section-head"><div><span class="eyebrow">ECO - ELECCION DE RUTA - NODO ' + pad2(gate.nodeId) + ' > ' + pad2(gate.nextNode) + '</span><h2>' + escapeHtml(gate.title) + '</h2><p>' + escapeHtml(gate.intro) + '</p></div><span class="tag">SEÑAL ESTABLE</span></div><div class="route-options"><article class="route-card route-safe"><span class="eyebrow">' + escapeHtml(gate.safe.room) + '</span><h3>' + escapeHtml(gate.safe.name) + '</h3><p>' + escapeHtml(gate.safe.detail) + '</p><div class="route-reward">' + escapeHtml(gate.safe.reward) + '</div><button class="primary-button" data-route="safe">Tomar ruta protegida&nbsp; ></button></article><article class="route-card route-risk"><span class="eyebrow">' + escapeHtml(gate.risk.room) + '</span><h3>' + escapeHtml(gate.risk.name) + '</h3><p>' + escapeHtml(gate.risk.detail) + '</p><div class="route-reward">' + escapeHtml(gate.risk.reward) + '</div><button class="secondary-button" data-route="risk">Entrar al corredor activo&nbsp; ></button></article></div><div class="control-note">La eleccion afecta el trayecto hasta el siguiente Nodo. ECO registra la ruta; la incursion continua al elegir.</div>';
      return;
    }
    if (view === 'ajustes') {
      settingsOpen = true;
      if (confirmReturn && confirmReturnView === 'ajustes') { panel.innerHTML = confirmLandingMarkup(); return; }
      panel.innerHTML = settingsMarkup(); ui.syncSoundButton(); return;
    }
    if (view === 'jugar') { panel.innerHTML = menuMarkup(); drawHangarPreview(); ui.syncVolume(); ui.syncSoundButton(); drawGenomeCover(); }
    if (view === 'hangar') { panel.innerHTML = hangarMarkup(); drawHangarPreview(); syncHangar3D(); ui.syncVolume(); ui.syncSoundButton(); }
    if (view === 'fondos') { panel.innerHTML = fondosMarkup(); }
    if (view === 'coop') {
      const defaultRelay = (NK.multiplayer && NK.multiplayer.defaultRelayUrl) || 'ws://127.0.0.1:8787';
      if (NK.multiplayer && NK.multiplayer.warmRelay) NK.multiplayer.warmRelay(defaultRelay);
      panel.innerHTML = '<div class="section-head"><div><span class="eyebrow">MULTIJUGADOR</span><h2>CO-OP (2–4 pilotos)</h2><p>La sala comparte una campaña y sincroniza el avance del grupo.</p></div><span class="tag">SEÑAL DE RED</span></div><div class="menu-grid"><div class="settings-card"><label><span class="field-label">Dificultad</span><select class="select-control" id="coop-difficulty">' + NK.DIFF_ORDER.map((key) => '<option value="' + key + '" ' + (key === NK.save.data.settings.difficulty ? 'selected' : '') + '>' + escapeHtml(NK.DIFFICULTIES[key].label) + '</option>').join('') + '</select></label><label><span class="field-label">Nave</span><select class="select-control" id="coop-ship">' + NK.SHIP_ORDER.filter((key) => NK.save.hasShip(key)).map((key) => '<option value="' + key + '" ' + (key === NK.save.data.settings.ship ? 'selected' : '') + '>' + escapeHtml(NK.SHIPS[key].name) + '</option>').join('') + '</select></label><label><span class="field-label">Máximo de pilotos</span><select class="select-control" id="coop-max-players">' + [2,3,4].map((count) => '<option>' + count + '</option>').join('') + '</select></label><label><span class="field-label">Servidor</span><input class="select-control" id="coop-server" value="' + defaultRelay + '"></label><p class="ship-desc">En Render gratis, el primer arranque tras inactividad tarda 30-50 s.</p><p class="ship-desc">RADAR EN COMBATE: Q alerta · MAYÚS+Q seguro.</p><div class="action-row"><button class="primary-button" data-action="coop-host">Crear sala (Anfitrión)</button><button class="secondary-button" data-action="coop-join">Unirse con código</button><button class="secondary-button" data-action="coop-start">Iniciar incursión</button><button class="danger-button" data-action="leave-coop">Salir</button></div></div><div class="settings-card"><label><span class="field-label">Código de sala</span><input class="select-control" id="coop-code" maxlength="6" placeholder="CODIGO"></label><p data-mp-status>Desconectado</p><p data-mp-campaign>Esperando sala</p><div data-mp-group>Sin pilotos conectados</div><div class="mp-room-tools"><span data-mp-ping class="mp-ping" data-tone="unknown">PING --</span><button class="secondary-button" data-action="coop-copy">Copiar código</button><button class="secondary-button" data-action="coop-copy-link">Copiar enlace de invitación</button></div></div></div>' + coopLobbyMarkup() + '<div class="action-row"><button class="secondary-button" data-action="coop-back">Volver a la portada</button></div>';
      if (NK.multiplayer && typeof NK.multiplayer.syncLobbyUI === 'function') NK.multiplayer.syncLobbyUI();
    }
    if (view === 'tutorial') panel.innerHTML = tutorialMarkup();
    if (view === 'taller') panel.innerHTML = workshopMarkup();
    if (view === 'codice') { panel.innerHTML = codexMarkup(); animateBossCodex(); }
    if (view === 'bestiario') { panel.innerHTML = bestiaryMarkup(); animateBestiarySprites(); bindBestiary(); }
    if (view === 'ecos') { panel.innerHTML = encountersMarkup(); animateEncounterCodex(); }
    if (view === 'logros') panel.innerHTML = achievementMarkup();
    if (view === 'archivo') panel.innerHTML = archiveMarkup();
    applyCheckpointLoadoutLock(view);
  }

  function openMenu(tab) {
    if ((state.mode === 'playing' || state.mode === 'paused') && NK.checkpoint && NK.checkpoint.save) NK.checkpoint.save('leave');
    if (NK.narrative && NK.narrative.resetDialogue) NK.narrative.resetDialogue(); else closeStripDialogue();
    if (NK.audio && NK.audio.musicScene) NK.audio.musicScene('hangar');
    state.mode = 'menu';
    applyUiMode();
    settingsOpen = false;
    confirmReturn = false;
    activeTab = tab || 'jugar';
    overlay.hidden = false;
    ui.showHUD(false);
    ui.hideBossBar(); ui.hideBossIntro(); ui.hideThreat(false);
    // Restaura el telon normal del menu: tras una derrota el fondo de combate
    // quedaba grabado detras de la interfaz del Hangar.
    state.nodeIndex = 0;
    state.bgNodeIndex = -1;
    state.bgNodeKey = null;
    state.flash = 0;
    state.shake = 0;
    if (NK.render && NK.render.resetNodeEnvironment) NK.render.resetNodeEnvironment();
    if (NK.render && NK.render.buildBackground) NK.render.buildBackground();
    renderScreen(activeTab);
  }

  // Limpia los avisos que viven fuera del HUD. Sin esto, los toasts y los
  // chips de la incursion abandonada seguirian en pantalla al volver.
  function clearRunOverlays() {
    clearChildren(byId('toasts'));
    clearChildren(byId('buffs'));
    const banner = byId('banner');
    if (banner) banner.classList.remove('show');
    window.clearTimeout(bannerTimer);
    bannerTimer = 0;
    if (scoreAnimFrame) cancelAnimationFrame(scoreAnimFrame);
    scoreAnimFrame = 0;
  }

  // Vuelta limpia a la portada: se abandona la incursion, no el progreso meta.
  // NK.save no se toca; logros, records, chatarra y ajustes ya estan guardados.
  function returnToLanding() {
    if ((state.mode === 'playing' || state.mode === 'paused') && NK.checkpoint && NK.checkpoint.save) NK.checkpoint.save('leave');
    confirmReturn = false;
    state.mode = 'menu';
    state.focusTouch = false;
    state.dodgeTap = false;
    state.focusToggleLatch = false;
    lastSpaceTap = -Infinity;
    state.keys = Object.create(null);
    hideOnboardingHint();
    ui.showHUD(false);
    ui.hideBossBar(); ui.hideBossIntro(); ui.hideThreat(false);
    clearRunOverlays();
    if (NK.hangar3d) NK.hangar3d.dispose();
    hangarViewMode = '2d';
    overlay.hidden = true;
    landing.hidden = false;
    // El panel queda vacio: no debe conservar la confirmacion ni la pausa
    // anterior detras de la portada.
    clearChildren(panel);
    activeTab = 'jugar';
    if (document.activeElement && panel.contains(document.activeElement)) document.activeElement.blur();
    if (NK.audio && NK.audio.focusMusic) NK.audio.focusMusic(false);
    if (NK.audio && NK.audio.musicScene) NK.audio.musicScene('portada');
    refreshAchievementCover();
    drawGenomeCover();
    ui.syncSoundButton();
  }

  function startRun(options) {
    const opts = options || {};
    const devStart = !!(opts.devBoss || opts.devRush || opts.devAbyss || opts.dev);
    if (!devStart && hasSavedRun()) {
      const accepted = typeof window.confirm === 'function'
        && window.confirm('Hay una partida en curso guardada. ¿Descartarla e iniciar una nueva?');
      if (!accepted) return false;
      if (NK.checkpoint && NK.checkpoint.clear) NK.checkpoint.clear();
    }
    // Cierra las dos capas de menu antes de inicializar audio y simulacion.
    // Asi el estado visual cambia en el mismo gesto que inicia la incursion.
    if (NK.hangar3d) NK.hangar3d.dispose();
    hangarViewMode = '2d';
    overlay.hidden = true;
    landing.hidden = true;
    // Una incursion nueva siempre parte de un lienzo sano.
    clearRenderFault();
    try {
      if (NK.audio && NK.audio.musicScene) NK.audio.musicScene('combate');
      if (opts.guided && !NK.save.data.settings.tutorialSeen) NK.save.saveSetting('tutorialSeen', true);
      NK.audio.ensure();
      // Estado de audio visible: contexto, mute guardado y escena musical.
      if (NK.audio && NK.audio.diagnose) {
        const diag = NK.audio.diagnose();
        console.info('[AUDIO] inicio de partida', diag);
        if (diag.muted && NK.ui && NK.ui.showToast) NK.ui.showToast('AUDIO SILENCIADO - PULSA AUDIO PARA ACTIVARLO', 'memory');
      }
      NK.director.startRun(opts);
      resetNodeEnvironment();
      // El contrato es un pacto de una sola incursion: se lee y se limpia.
      const contractSel = document.getElementById('kraken-contract');
      const chosenContract = contractSel ? contractSel.value : 'none';
      if (NK.state) NK.state.contract = chosenContract;
      if (contractSel) {
        contractSel.value = 'none';
        const contractDesc = document.getElementById('kraken-contract-desc');
        if (contractDesc && NK.KRAKEN_CONTRACTS) contractDesc.textContent = NK.KRAKEN_CONTRACTS.none.desc;
      }
      if (!opts.devRush && !opts.devBoss) beginOnboarding();
      ui.showHUD(true);
      ui.updateHUD(); ui.updateThreat();
      if (chosenContract && chosenContract !== 'none' && NK.KRAKEN_CONTRACTS && NK.KRAKEN_CONTRACTS[chosenContract]) {
        ui.showToast('CONTRATO - ' + NK.KRAKEN_CONTRACTS[chosenContract].name, 'memory');
      }
      if (opts.guided) ui.showToast('ECO: la amenaza llama a los Nodos; el score registra tus puntos.', 'memory');
    } catch (error) {
      console.error('No se pudo iniciar la incursion:', error);
      state.mode = 'menu';
      activeTab = 'jugar';
      overlay.hidden = false;
      landing.hidden = true;
      try {
        if (NK.audio && NK.audio.musicScene) NK.audio.musicScene('hangar');
        ui.showHUD(false);
        ui.hideBossBar(); ui.hideBossIntro(); ui.hideThreat(false);
        renderScreen('jugar');
        ui.showToast('NO SE PUDO INICIAR LA INCURSION. ERROR: ' + String(error && error.message || error), 'memory');
      } catch (recoveryError) {
        console.error('No se pudo restaurar el menu despues del fallo:', recoveryError);
      }
    }
  }

  function isDevMode() {
    if (typeof location === 'undefined') return false;
    try { return new URLSearchParams(location.search || '').get('dev') === '1'; } catch (e) { return false; }
  }

  /* Barra de pruebas: solo existe con ?dev=1 (o ?bossrush=danmaku).
     Lanza los cuatro jefes con HUD, fases y audio reales sin tocar el guardado. */
  function installDevDanmakuBar() {
    if (typeof document === 'undefined' || typeof location === 'undefined') return;
    let params;
    try { params = new URLSearchParams(location.search || ''); } catch (e) { return; }
    if (params.get('dev') !== '1' && params.get('bossrush') !== 'danmaku') return;
    if (document.getElementById('dev-danmaku-bar')) return;
    let abyss = params.get('difficulty') === 'maximo';
    const bar = document.createElement('div');
    bar.id = 'dev-danmaku-bar';
    bar.style.cssText = 'position:fixed;top:calc(10px + env(safe-area-inset-top));right:10px;left:auto;bottom:auto;transform:none;z-index:9998;display:flex;gap:6px;align-items:center;flex-wrap:wrap;justify-content:center;max-width:calc(100vw - 20px);padding:5px 8px;background:rgba(8,13,26,.86);border:1px solid #78d8c2;border-radius:6px;font:11px Cascadia Mono,Consolas,monospace;color:#e8e2d2;pointer-events:auto;';
    const makeButton = (label, onClick, title) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = label;
      if (title) b.title = title;
      b.style.cssText = 'padding:3px 7px;background:#111728;border:1px solid #302733;border-radius:4px;color:#e8e2d2;font:inherit;cursor:pointer;';
      b.addEventListener('click', () => {
        if (NK.audio && NK.audio.sfxClick) NK.audio.sfxClick();
        onClick();
      });
      bar.appendChild(b);
      return b;
    };
    const tag = document.createElement('span');
    tag.textContent = 'DEV';
    tag.style.cssText = 'color:#78d8c2;font-weight:bold;letter-spacing:.08em;';
    bar.appendChild(tag);
    makeButton('Boss Rush (4 nuevos)', () => startRun({ devRush: true, devAbyss: abyss }), 'VIGIA -> ESPIRAL -> GEMINIS -> FORJA');
    for (const id of [1, 4, 6, 7]) {
      const def = NK.BOSSES.find((b) => b.id === id);
      makeButton((id < 10 ? '0' : '') + id, () => startRun({ devBoss: id, devAbyss: abyss }), def ? def.name : 'Nodo ' + id);
    }
    const toggle = makeButton(abyss ? 'PROTOCOLO ABISMO' : 'Normal', () => {
      abyss = !abyss;
      toggle.textContent = abyss ? 'PROTOCOLO ABISMO' : 'Normal';
      toggle.style.borderColor = abyss ? '#8e1f3a' : '#302733';
      toggle.style.color = abyss ? '#f5efe1' : '#e8e2d2';
    }, 'Alterna la dificultad de la prueba');
    toggle.style.borderColor = abyss ? '#8e1f3a' : '#302733';
    document.body.appendChild(bar);
  }

  function pauseRun() {
    if (state.mode !== 'playing') return;
    if (NK.narrative && NK.narrative.resetDialogue) NK.narrative.resetDialogue(); else closeStripDialogue();
    state.mode = 'paused';
    applyUiMode();
    state.focusToggleLatch = false;
    if (NK.audio && NK.audio.focusMusic) NK.audio.focusMusic(false);
    overlay.hidden = false;
    ui.showHUD(false);
    renderScreen('pause');
    // En co-op, el invitado debe saber que la pausa la pidio el anfitrion.
    if (NK.multiplayer && NK.multiplayer.hostPause) NK.multiplayer.hostPause(true, 'host-menu');
  }

  function resumeRun() {
    if (state.mode !== 'paused') return;
    state.mode = 'playing';
    overlay.hidden = true;
    ui.showHUD(true);
    // El relay devuelve room.resuming (1.5 s) antes de reanudar a ambos.
    if (NK.multiplayer && NK.multiplayer.hostPause) NK.multiplayer.hostPause(false, 'host-resume');
  }

  /* Vuelo tactil en la Bahía: arrastrar sobre el canvas mueve la nave. */
  const moveLobbyFromPointer = (event) => {
    const canvas = event.target && event.target.closest ? event.target.closest('#coop-lobby') : null;
    const c = NK.multiplayer && NK.multiplayer.client;
    if (!canvas || !c || !c.waiting) return;
    const rect = canvas.getBoundingClientRect();
    c.lobby.x = Math.max(.08, Math.min(.92, (event.clientX - rect.left) / Math.max(1, rect.width)));
    c.lobby.y = Math.max(.14, Math.min(.86, (event.clientY - rect.top) / Math.max(1, rect.height)));
  };
  panel.addEventListener('pointermove', moveLobbyFromPointer);
  panel.addEventListener('pointerdown', moveLobbyFromPointer);

  panel.addEventListener('click', (event) => {
    if (event.target.closest('[data-open-atlas]')) { event.preventDefault(); openAtlasOverlay(); return; }
    if (hasSavedRun() && event.target.closest('[data-ship],[data-pilot-imprint],[data-equip-ship-skin],[data-equip-paint],[data-equip-kit],[data-fabricate],[data-scrap-upgrade],[data-buy-kit],[data-buy-paint],[data-buy-log],[data-buy-countermeasure]')) {
      event.preventDefault();
      if (NK.audio && NK.audio.sfxError) NK.audio.sfxError();
      return;
    }
    const relicChoice = event.target.closest('[data-relic-choice]');
    if (relicChoice) {
      const selected = relicChoice.dataset.relicChoice;
      if (state.multiplayerActive && state.multiplayerRole === 'guest') {
        if (NK.multiplayer && NK.multiplayer.chooseRelic) NK.multiplayer.chooseRelic(selected === 'discard' ? 'discard' : Number(selected));
      } else if (NK.relics) NK.relics.choose(selected === 'discard' ? 'discard' : Number(selected));
      return;
    }
    const route = event.target.closest('[data-route]');
    if (route) { if (!NK.director.chooseRoute(route.dataset.route)) NK.audio.sfxError(); return; }
    const uiModeButton = event.target.closest('button[data-ui-mode]');
    if (uiModeButton) {
      const mode = uiModeButton.dataset.uiMode;
      if (NK.layout.MODES.indexOf(mode) < 0) return;
      if (state.mode === 'playing') return;
      NK.save.saveSetting('uiMode', mode);
      applyUiMode();
      renderScreen('ajustes');
      return;
    }
    const gwButton = event.target.closest('button[data-game-width-mode]');
    if (gwButton) {
      const mode = gwButton.dataset.gameWidthMode;
      if (!['full', 'centered'].includes(mode)) return;
      if (state.mode === 'playing') return;
      NK.save.saveSetting('gameWidthMode', mode);
      // Recalcular canvas inmediatamente
      if (NK.canvas && NK.canvas.resize) NK.canvas.resize();
      renderScreen('ajustes');
      return;
    }
    const presetButton = event.target.closest('button[data-layout-preset]');
    if (presetButton) {
      const mode = presetButton.dataset.layoutPreset;
      if (!Object.prototype.hasOwnProperty.call(NK.layout.PRESETS || {}, mode)) return;
      NK.save.saveSetting('layoutPreset', mode);
      if (NK.canvas && NK.canvas.resize) NK.canvas.resize();
      renderScreen('ajustes');
      return;
    }
    const decorButton = event.target.closest('button[data-decoration]');
    if (decorButton) {
      const mode = decorButton.dataset.decoration;
      if (!['completo', 'reducido', 'apagado'].includes(mode)) return;
      NK.save.saveSetting('decoration', mode);
      renderScreen('ajustes');
      return;
    }
    const unlockAbismo = event.target.closest('button[data-unlock-abismo]');
    if (unlockAbismo) {
      if (!isDevMode() || state.mode === 'playing') return;
      NK.save.data.maxProtocolUnlocked = true;
      NK.save.persist();
      ui.showToast('PROTOCOLO ABISMO DESBLOQUEADO', 'loot');
      renderScreen('ajustes');
      return;
    }
    const archivePage = event.target.closest('[data-archive-page]');
    if (archivePage) { activeArchivePage = archivePage.dataset.archivePage; renderScreen('archivo'); return; }
    const bossAtlasTab = event.target.closest('[data-boss-atlas-tab]');
    if (bossAtlasTab) { activeBossAtlasTab = bossAtlasTab.dataset.bossAtlasTab; activeTab = 'codice'; renderScreen('codice'); return; }
    const playTheme = event.target.closest('[data-play-theme]');
    if (playTheme) { if (NK.audio && NK.audio.playTheme) NK.audio.playTheme(playTheme.dataset.playTheme); return; }
    const tab = event.target.closest('[data-tab]');
    if (tab) { if (activeTab === 'archivo' && tab.dataset.tab !== 'archivo' && NK.audio && NK.audio.stopTheme) NK.audio.stopTheme(); activeTab = tab.dataset.tab; renderScreen(activeTab); return; }
    const tutorialTab = event.target.closest('[data-tutorial-mode]');
    if (tutorialTab) { tutorialMode = tutorialTab.dataset.tutorialMode; renderScreen('tutorial'); return; }
    const vistaPreview = event.target.closest('[data-vista-preview]');
    if (vistaPreview) { fondosPreviewNode = Number(vistaPreview.dataset.vistaPreview) || 0; renderScreen('fondos'); return; }
    const vistaFix = event.target.closest('[data-vista-fix]');
    if (vistaFix) { fondosPreviewNode = Number(vistaFix.dataset.vistaFix) || 0; setSetting('fixedVista', fondosPreviewNode); return; }
    const vistaAuto = event.target.closest('[data-vista-auto]');
    if (vistaAuto) { fondosPreviewNode = 0; setSetting('fixedVista', 0); return; }
    const hangarView = event.target.closest('[data-hangar-view]');
    if (hangarView) {
      const mode = hangarView.dataset.hangarView;
      if ((mode === '2d' || mode === '3d') && mode !== hangarViewMode) {
        hangarViewMode = mode;
        renderScreen('hangar');
      }
      return;
    }
    const ship = event.target.closest('[data-ship]');
    if (ship && NK.save.hasShip(ship.dataset.ship)) { setSetting('ship', ship.dataset.ship); return; }
    const imprint = event.target.closest('[data-pilot-imprint]');
    if (imprint && NK.PILOT_IMPRINTS[imprint.dataset.pilotImprint]) { setSetting('pilotImprint', imprint.dataset.pilotImprint); return; }
    const shipSkin = event.target.closest('[data-equip-ship-skin]');
    if (shipSkin) {
      if (NK.save.equipShipSkin(shipSkin.dataset.equipShipSkin)) { NK.audio.sfxBuy(); renderScreen(activeTab); }
      else NK.audio.sfxError();
      return;
    }
    // Taller sellado en ABISMO: aunque un boton antiguo siguiera en el DOM,
    // ninguna compra ni fabricacion se ejecuta.
    if (abismoSelected() && event.target.closest('[data-fabricate],[data-scrap-upgrade],[data-buy-kit],[data-buy-paint],[data-buy-log],[data-buy-countermeasure]')) {
      if (NK.audio && NK.audio.sfxError) NK.audio.sfxError();
      return;
    }
    const fab = event.target.closest('[data-fabricate]');
    if (fab) {
      if (NK.save.fabricate(fab.dataset.fabricate)) { NK.audio.sfxBuy(); renderScreen(activeTab); }
      else NK.audio.sfxError();
      return;
    }
    const upgrade = event.target.closest('[data-scrap-upgrade]');
    if (upgrade) { if (NK.save.buyScrapUpgrade(upgrade.dataset.scrapUpgrade)) { NK.audio.sfxBuy(); renderScreen(activeTab); } else NK.audio.sfxError(); return; }
    const buyKit = event.target.closest('[data-buy-kit]');
    if (buyKit) { const key = buyKit.dataset.buyKit; if (NK.save.buyKit(key)) { NK.save.saveSetting('kit', key); NK.audio.sfxBuy(); renderScreen(activeTab); } else NK.audio.sfxError(); return; }
    const equipKit = event.target.closest('[data-equip-kit]');
    if (equipKit) { const key = equipKit.dataset.equipKit; NK.save.saveSetting('kit', NK.save.data.settings.kit === key ? 'none' : key); renderScreen(activeTab); return; }
    const buyPaint = event.target.closest('[data-buy-paint]');
    if (buyPaint) { const key = buyPaint.dataset.buyPaint; if (NK.save.buyPaint(key)) { NK.save.equipPaint(key); if (NK.save.equippedShipSkin(NK.save.data.settings.ship)) NK.save.equipShipSkin('standard'); NK.audio.sfxBuy(); renderScreen(activeTab); } else NK.audio.sfxError(); return; }
    const equipPaint = event.target.closest('[data-equip-paint]');
    if (equipPaint) {
      const key = equipPaint.dataset.equipPaint;
      NK.save.equipPaint(key);
      // Elegir una pintura devuelve la nave actual a su acabado original.
      // Las libreas equipadas en otras naves no se tocan.
      if (NK.save.equippedShipSkin(NK.save.data.settings.ship)) NK.save.equipShipSkin('standard');
      renderScreen(activeTab);
      return;
    }
    const buyLog = event.target.closest('[data-buy-log]');
    if (buyLog) { if (NK.save.buyLoreLog(buyLog.dataset.buyLog)) { NK.audio.sfxBuy(); renderScreen(activeTab); } else NK.audio.sfxError(); return; }
    const buyCM = event.target.closest('[data-buy-countermeasure]');
    if (buyCM) {
      const kind = buyCM.dataset.buyCountermeasure;
      let nodeKey = buyCM.dataset.node || null;
      if (kind === 'blind') { const sel = byId('blind-node'); nodeKey = sel ? sel.value : null; }
      if (NK.save.buyCountermeasure(kind, nodeKey)) { NK.audio.sfxBuy(); renderScreen(activeTab); }
      else NK.audio.sfxError();
      return;
    }
    const action = event.target.closest('[data-action]');
    if (!action) return;
    switch (action.dataset.action) {
      case 'save-export': {
        if (state.mode === 'playing') break;
        const out = byId('save-transfer-code');
        if (out) { out.value = NK.save.exportSave(); out.focus(); if (out.select) out.select(); }
        const status = byId('save-transfer-status');
        if (status) status.textContent = 'Copia generada. Seleccionala y guardala donde quieras.';
        ui.showToast('COPIA DE GUARDADO GENERADA', 'loot');
        break;
      }
      case 'save-import': {
        if (state.mode === 'playing') break;
        const field = byId('save-transfer-code');
        if (NK.save.importSave(field ? field.value : '')) {
          ui.showToast('GUARDADO IMPORTADO', 'loot');
          renderScreen('ajustes');
        }
        break;
      }
      case 'open-settings': settingsReturnView = state.mode === 'paused' ? 'pause' : 'jugar'; renderScreen('ajustes'); break;
      case 'back-settings': settingsOpen = false; renderScreen(settingsReturnView); break;
      case 'start': event.preventDefault(); startRun(); break;
      case 'retry-instant':
        event.preventDefault();
        if (NK.director && NK.director.retryInstant && NK.director.retryInstant()) {
          clearRunOverlays();
          overlay.hidden = true;
          landing.hidden = true;
          ui.showHUD(true);
          ui.updateHUD();
        }
        break;
      case 'continue-run':
        if (NK.checkpoint && NK.checkpoint.resume && NK.checkpoint.resume()) {
          overlay.hidden = true; landing.hidden = true; ui.showHUD(true); ui.updateHUD();
        } else if (NK.audio && NK.audio.sfxError) NK.audio.sfxError();
        break;
      case 'atlas-open': openAtlasOverlay(); break;
      case 'start-guided': startRun({ confirmed: true, guided: true }); break;
      case 'skip-tutorial': startRun({ confirmed: true }); break;
      case 'resume': resumeRun(); break;
      case 'rescue': if (NK.director.rescueRun()) { overlay.hidden = true; ui.showHUD(true); } else NK.audio.sfxError(); break;
      case 'leave-coop': {
        if (NK.multiplayer && typeof NK.multiplayer.stop === 'function') NK.multiplayer.stop();
        openMenu('jugar');
        break;
      }
      case 'coop-host': {
        const val = (id, fallback) => byId(id) ? byId(id).value : fallback;
        NK.multiplayer.startHost({ difficulty: val('coop-difficulty', 'contencion'), ship: val('coop-ship', 'vega'), maxPlayers: Number(val('coop-max-players', 4)), server: val('coop-server', (NK.multiplayer && NK.multiplayer.defaultRelayUrl) || 'ws://127.0.0.1:8787') });
        break;
      }
      case 'coop-join': {
        const val = (id, fallback) => byId(id) ? byId(id).value : fallback;
        NK.multiplayer.join(val('coop-code', ''), { difficulty: val('coop-difficulty', 'contencion'), ship: val('coop-ship', 'vega'), server: val('coop-server', (NK.multiplayer && NK.multiplayer.defaultRelayUrl) || 'ws://127.0.0.1:8787') });
        break;
      }
      case 'coop-start': if (NK.multiplayer && NK.multiplayer.client && NK.multiplayer.client.socket) NK.multiplayer.client.socket.send(JSON.stringify({ v: 1, type: 'room.ready', id: 'ui-ready', room: NK.multiplayer.client.room, playerId: NK.multiplayer.client.playerId, clientTick: 0, payload: { ready: true } })); break;
      case 'coop-copy': {
        const code = NK.multiplayer && NK.multiplayer.client && NK.multiplayer.client.room;
        if (!code) { ui.showToast('CREA O UNETE A UNA SALA PRIMERO', 'memory'); break; }
        if (navigator.clipboard) navigator.clipboard.writeText(code).then(() => ui.showToast('CODIGO COPIADO', 'loot'));
        else ui.showToast('CODIGO: ' + code, 'loot');
        break;
      }
      case 'coop-copy-link': {
        const code = (NK.multiplayer && NK.multiplayer.client && NK.multiplayer.client.room) || val('coop-code', '');
        const relay = val('coop-server', (NK.multiplayer && NK.multiplayer.defaultRelayUrl) || 'ws://127.0.0.1:8787');
        const link = NK.multiplayer && NK.multiplayer.inviteUrl ? NK.multiplayer.inviteUrl(code, relay) : '';
        if (!link) { ui.showToast('No se pudo construir el enlace', 'error'); break; }
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(link).then(() => ui.showToast('Enlace copiado', 'loot'), () => ui.showToast('COPIA MANUAL: ' + link, 'memory'));
        else ui.showToast('COPIA MANUAL: ' + link, 'memory');
        break;
      }
      case 'coop-ready': {
        const c = NK.multiplayer && NK.multiplayer.client;
        if (!c || !c.socket || c.socket.readyState !== 1) { ui.showToast('Conecta una sala primero', 'memory'); break; }
        const me = (c.roomPlayers || []).find((p) => p && p.id === c.playerId);
        const next = !(me && me.ready);
        c.socket.send(JSON.stringify({ v: 1, type: 'room.ready', id: 'ui-ready-' + Date.now(), room: c.room, playerId: c.playerId, clientTick: 0, payload: { ready: next } }));
        // Reflejo inmediato; el roster del relay confirma o corrige despues.
        if (me) me.ready = next;
        if (NK.multiplayer.syncLobbyUI) NK.multiplayer.syncLobbyUI();
        break;
      }
      case 'coop-emote': {
        const c = NK.multiplayer && NK.multiplayer.client;
        const emote = event.target.closest('[data-emote]');
        if (!c || !c.waiting) { ui.showToast('Los emotes solo están en la Sala de Espera', 'memory'); break; }
        const lobbyCanvas = byId('coop-lobby');
        const x = lobbyCanvas ? c.lobby.x * lobbyCanvas.width : 0;
        const y = lobbyCanvas ? c.lobby.y * lobbyCanvas.height : 0;
        if (emote && NK.multiplayer.sendTelemetry) NK.multiplayer.sendTelemetry('emote', x, y, { emote: emote.dataset.emote });
        break;
      }
      case 'lobby-dash': {
        const c = NK.multiplayer && NK.multiplayer.client;
        if (c && c.waiting) c.lobby.dash = 12;
        break;
      }
      case 'coop-back': if (NK.multiplayer && typeof NK.multiplayer.stop === 'function') NK.multiplayer.stop(); overlay.hidden = true; landing.hidden = false; break;
      case 'menu': openMenu('jugar'); break;
      case 'landing': {
        confirmReturnView = settingsOpen ? 'ajustes' : 'pause';
        if (confirmReturnView === 'ajustes' && settingsReturnView !== 'pause') { returnToLanding(); break; }
        confirmReturn = true;
        renderScreen(confirmReturnView);
        break;
      }
      case 'landing-confirm': returnToLanding(); break;
      case 'landing-cancel': { const backView = confirmReturnView; confirmReturn = false; renderScreen(backView); break; }
      case 'descend':
        NK.audio.ensure();
        if (Array.isArray(state.runMods) && state.runMods.length > 0) {
          overlay.hidden = false;
          renderScreen('descend-choice');
        } else {
          NK.director.descend({ keepBuild: false });
          overlay.hidden = true;
          ui.showHUD(true);
        }
        break;
      case 'descend-keep':
        NK.audio.ensure();
        NK.director.descend({ keepBuild: true });
        overlay.hidden = true;
        ui.showHUD(true);
        break;
      case 'descend-fresh':
        NK.audio.ensure();
        NK.director.descend({ keepBuild: false });
        overlay.hidden = true;
        ui.showHUD(true);
        break;
      case 'mod-pick':
        if (NK.director && NK.director.chooseRunMod(action.dataset.mod)) {
          overlay.hidden = true;
          ui.showHUD(true);
        }
        break;
      case 'mod-replace':
        if (NK.director && NK.director.chooseRunMod(action.dataset.mod, Number(action.dataset.slot))) {
          overlay.hidden = true;
          ui.showHUD(true);
        }
        break;
      case 'mod-discard':
        if (NK.director && NK.director.chooseRunMod('discard')) {
          overlay.hidden = true;
          ui.showHUD(true);
        }
        break;
      case 'press-luck-bank':
        if (NK.director && NK.director.resolvePressLuck('bank')) {
          overlay.hidden = true;
          ui.showHUD(true);
        }
        break;
      case 'press-luck-push':
        if (NK.director && NK.director.resolvePressLuck('push')) {
          overlay.hidden = true;
          ui.showHUD(true);
        }
        break;
      case 'daily': event.preventDefault(); startRun({ mode: 'calibration', daily: true }); break;
      case 'start-weekly': startRun({ weekly: action.dataset.week || true }); break;
      case 'copy-weekly-code': {
        const code = state.weekly && state.lastRun && NK.weekly && NK.weekly.codeFor
          ? NK.weekly.codeFor(state.weekly.key, state.lastRun.weeklyBest != null ? state.lastRun.weeklyBest : state.lastRun.score) : '';
        if (!code) { ui.showToast('NO HAY CÓDIGO SEMANAL', 'memory'); break; }
        const fallback = () => {
          try {
            const ta = document.createElement('textarea');
            ta.value = code;
            ta.style.cssText = 'position:fixed;left:-9999px;top:0';
            document.body.appendChild(ta);
            ta.select();
            const ok = document.execCommand && document.execCommand('copy');
            ta.remove();
            ui.showToast(ok ? 'CÓDIGO SEMANAL COPIADO' : 'COPIA MANUAL: ' + code, 'memory');
          } catch (e) { ui.showToast('COPIA MANUAL: ' + code, 'memory'); }
        };
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(code).then(() => ui.showToast('CÓDIGO SEMANAL COPIADO', 'memory'), fallback);
        else fallback();
        break;
      }
      case 'copy-genome': {
        const code = NK.genome && NK.genome.exportText ? NK.genome.exportText() : '';
        const input = byId('genome-export-code');
        if (!code) { ui.showToast('AUN NO HAY HUELLA PARA COPIAR', 'memory'); break; }
        const copyFallback = () => { if (input) { input.focus(); input.select(); document.execCommand('copy'); } ui.showToast('HUELLA LISTA PARA COPIAR', 'memory'); };
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(code).then(() => ui.showToast('HUELLA COPIADA', 'memory'), copyFallback);
        else copyFallback();
        break;
      }
      case 'import-genome': {
        const input = byId('genome-import-code');
        const result = NK.genome && NK.genome.importText ? NK.genome.importText(input ? input.value : '') : { ok: false };
        if (!result.ok) { ui.showToast('HUELLA INVALIDA - ARCHIVO SIN CAMBIOS', 'memory'); break; }
        drawGenomeCover();
        ui.showToast('HUELLA IMPORTADA - KRAKEN ADAPTA', 'memory');
        renderScreen('archivo');
        break;
      }
      case 'download-genome-cover': downloadGenomeCover(); break;
  case 'copy-link': if (NK.ui && typeof NK.ui.copyRunLink === 'function') NK.ui.copyRunLink(); break;
      case 'share-run-card': if (NK.ui && typeof NK.ui.openRunCardModal === 'function') NK.ui.openRunCardModal(state.lastRun); break;
      case 'open-architect': if (NK.ui && typeof NK.ui.openArchitectModal === 'function') NK.ui.openArchitectModal(); break;
      case 'activate-mirror': {
        if (!(NK.save.data.endings || []).length) break;
        const next = !NK.save.data.settings.mirrorMode;
        NK.save.saveSetting('mirrorMode', next);
        action.textContent = next ? 'DESACTIVAR MODO ESPEJO' : 'ACTIVAR MODO ESPEJO';
        ui.showToast(next ? 'MODO ESPEJO ACTIVADO' : 'MODO ESPEJO DESACTIVADO', 'memory');
        break;
      }
      case 'toggle-seed': {
        const next = !NK.save.data.settings.seedPrologue;
        NK.save.saveSetting('seedPrologue', next);
        action.textContent = next ? 'DESACTIVAR PRÓLOGO' : 'ACTIVAR PRÓLOGO - LA SEMILLA';
        ui.showToast(next ? 'PRÓLOGO - LA SEMILLA ACTIVADO' : 'PRÓLOGO DESACTIVADO', 'memory');
        break;
      }
    }
  });

  panel.addEventListener('change', (event) => {
    if (event.target.id === 'difficulty') setSetting('difficulty', event.target.value);
    if (event.target.id === 'kraken-contract') {
      const c = NK.KRAKEN_CONTRACTS[event.target.value];
      const d = document.getElementById('kraken-contract-desc');
      if (d && c) d.textContent = c.desc;
    }
    if (event.target.id === 'run-mode') setSetting('runMode', event.target.value);
    if (event.target.id === 'chain-tier') setSetting('chainTier', event.target.value);
    if (event.target.id === 'volume') NK.audio.setVolume(event.target.value, true);
    if (event.target.id === 'volume-music') NK.audio.setMusicVolume(event.target.value, true);
    if (event.target.id === 'volume-sfx') NK.audio.setSfxVolume(event.target.value, true);
    if (event.target.id === 'reduce-motion') NK.save.saveSetting('reduceMotion', event.target.checked);
    if (event.target.id === 'high-contrast') { NK.save.saveSetting('highContrast', event.target.checked); if (event.target.checked) document.body.classList.add('high-contrast'); else document.body.classList.remove('high-contrast'); }
    if (event.target.id === 'flash-intensity') NK.save.saveSetting('flashIntensity', event.target.value === 'reduced' ? 'reduced' : 'normal');
    if (event.target.id === 'enemy-bullet-opacity') NK.save.saveSetting('enemyBulletOpacity', Math.max(.35, Math.min(1, Number(event.target.value) || 1)));
    if (event.target.id === 'colorblind-mode') NK.save.saveSetting('colorblind', event.target.checked);
    if (event.target.id === 'focus-toggle') NK.save.saveSetting('focusToggle', event.target.checked);
    if (event.target.id === 'auto-fire') NK.save.setAutoFire(event.target.checked);
    if (event.target.id === 'mirror-mode') {
      if ((NK.save.data.endings || []).length || !event.target.checked) {
        NK.save.saveSetting('mirrorMode', event.target.checked);
        ui.showToast(event.target.checked ? 'MODO ESPEJO ACTIVADO' : 'MODO ESPEJO DESACTIVADO', 'memory');
      } else event.target.checked = false;
    }
    if (event.target.id === 'seed-prologue') {
      NK.save.saveSetting('seedPrologue', event.target.checked);
      ui.showToast(event.target.checked ? 'PRÓLOGO - LA SEMILLA ACTIVADO' : 'PRÓLOGO DESACTIVADO', 'memory');
    }
  });
  panel.addEventListener('input', (event) => {
    const id = event.target.id;
    const volume = Number(event.target.value);
    if (id === 'volume') NK.audio.setVolume(volume, false);
    else if (id === 'volume-music') NK.audio.setMusicVolume(volume, false);
    else if (id === 'volume-sfx') NK.audio.setSfxVolume(volume, false);
    else return;
    const readout = byId(id + '-readout');
    if (readout) readout.textContent = Math.round(volume * 100) + '%';
  });
  byId('sound-button').addEventListener('click', () => NK.audio.toggleMute());
  byId('pause-button').addEventListener('click', pauseRun);
  byId('dodge-button').addEventListener('pointerdown', (event) => {
    event.preventDefault();
    if (state.mode !== 'playing') return;
    NK.audio.ensure();
    state.dodgeTap = true;
  });
  /* Radar táctil del co-op: alerta (coral) y seguro (menta). */
  const sendRadar = (kind) => {
    if (state.mode !== 'playing' || !state.multiplayerActive || !NK.multiplayer || !NK.multiplayer.sendTelemetry) return;
    const pilot = NK.players && NK.players.local ? NK.players.local() : state.player;
    if (pilot) NK.multiplayer.sendTelemetry(kind, pilot.x, pilot.y);
  };
  const radarAlertButton = byId('radar-alert-button');
  const radarSafeButton = byId('radar-safe-button');
  if (radarAlertButton) radarAlertButton.addEventListener('pointerdown', (event) => { event.preventDefault(); sendRadar('alert'); });
  if (radarSafeButton) radarSafeButton.addEventListener('pointerdown', (event) => { event.preventDefault(); sendRadar('safe'); });
  byId('landing-play').addEventListener('click', () => { NK.audio.ensure(); NK.audio.sfxClick(); startRun(); });
  byId('landing-options').addEventListener('click', () => { NK.audio.ensure(); NK.audio.sfxClick(); landing.hidden = true; openMenu('jugar'); });
  byId('landing-tutorial').addEventListener('click', () => { NK.audio.ensure(); NK.audio.sfxClick(); landing.hidden = true; openMenu('tutorial'); });
  byId('landing-atlas').addEventListener('click', (event) => { event.preventDefault(); NK.audio.ensure(); NK.audio.sfxClick(); openAtlasOverlay(); });
  byId('landing-multiplayer').addEventListener('click', () => { NK.audio.ensure(); NK.audio.sfxClick(); landing.hidden = true; openMenu('coop'); });
  const landingAudio = byId('landing-audio');
  if (landingAudio) {
    landingAudio.addEventListener('click', () => {
      NK.audio.ensure();
      NK.audio.toggleMute();
      if (!NK.audio.muted) NK.audio.sfxClick();
      ui.syncSoundButton();
    });
  }

  /* Modo de entrada activo: decide si el foco de navegacion se dibuja.
     pointer = raton/rueda/tactil; kbd = teclado; gamepad = mando con
     movimiento real por encima del deadzone. */
  function setInputMode(mode) {
    if (mode !== 'pointer' && mode !== 'kbd' && mode !== 'gamepad') return;
    const changed = document.body.dataset.inputMode !== mode;
    document.body.dataset.inputMode = mode;
    if (mode === 'pointer' && changed) {
      const active = document.activeElement;
      if (!active) return;
      // No se desenfoca un input/select mientras se escribe o elige.
      if (/^(INPUT|SELECT|TEXTAREA)$/.test(active.tagName || '') || active.isContentEditable) return;
      const nav = active.closest ? active.closest('button, a') : null;
      if (nav) nav.blur();
    }
  }
  document.body.dataset.inputMode = 'pointer';
  window.addEventListener('pointermove', () => setInputMode('pointer'), { passive: true });
  window.addEventListener('pointerdown', () => setInputMode('pointer'), { passive: true });
  // La rueda nunca mueve el foco: el panel se desplaza con el scroll nativo.
  document.addEventListener('wheel', () => setInputMode('pointer'), { passive: true });

  window.addEventListener('keydown', (event) => {
    const key = event.code;
    const target = event.target;
    const typing = !!(target && (/^(INPUT|SELECT|TEXTAREA)$/.test(target.tagName || '') || target.isContentEditable));
    const lobbyActive = !!(NK.multiplayer && NK.multiplayer.lobbyActive && NK.multiplayer.lobbyActive());
    if (!typing && ['Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Enter', 'Space'].includes(key)) setInputMode('kbd');
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(key)) event.preventDefault();
    if (key === 'Escape' || key === 'KeyP') {
      if (event.repeat) return;
      // Si hay una escena, dialogo modal o el Atlas abiertos, P/Escape no pueden
      // despausar la simulacion por debajo del modal.
      if (sceneState || (dialogueState && dialogueState.mode === 'modal') || (atlasOverlay && !atlasOverlay.hidden)) return;
      // Escape cancela la confirmacion; nunca reanuda la partida por accidente.
      if (confirmReturn) { const backView = confirmReturnView; confirmReturn = false; renderScreen(backView); return; }
      if (state.mode === 'playing' && !(state.multiplayerActive && state.multiplayerRole === 'guest')) pauseRun();
      else if (state.mode === 'paused' && settingsOpen) renderScreen('pause');
      else if (state.mode === 'paused') resumeRun();
      return;
    }
    // Reintento instantaneo (R): solo escucha cuando la pantalla de derrota esta activa.
    if (!typing && !event.repeat && key === 'KeyR' && state.mode === 'over' && !overlay.hidden && landing.hidden && !state.multiplayerActive) {
      if (NK.director && NK.director.retryInstant && NK.director.retryInstant()) {
        clearRunOverlays();
        overlay.hidden = true;
        landing.hidden = true;
        ui.showHUD(true);
        ui.updateHUD();
        event.preventDefault();
      }
      return;
    }
    // Flechas en menus: misma navegacion que el mando, solo con teclado.
    if (!typing && !event.repeat && state.mode !== 'playing' && !overlay.hidden && landing.hidden && !lobbyActive
      && ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(key)) {
      moveMenuFocus((key === 'ArrowDown' || key === 'ArrowRight') ? 1 : -1);
    }
    if (!event.repeat && (key === 'ShiftLeft' || key === 'ShiftRight' || key === 'KeyX') && NK.save && NK.save.data && NK.save.data.settings && NK.save.data.settings.focusToggle) {
      toggleFocusLatch();
      event.preventDefault();
      return;
    }
    // Pulso ECO contextual (tecla E): <50% nada, 50-99% Escudo de Contencion, 100% Purga.
    if (!typing && !event.repeat && key === 'KeyE' && state.mode === 'playing') {
      if (NK.entities && NK.entities.triggerEcoPulse) {
        NK.entities.triggerEcoPulse(1.0);
        event.preventDefault();
      }
      return;
    }
    // Pulso de radar en co-op: Q = alerta, MAYÚS+Q = seguro.
    if (!event.repeat && key === 'KeyQ' && (state.mode === 'playing' || lobbyActive) && (state.multiplayerActive || lobbyActive)
      && NK.multiplayer && NK.multiplayer.sendTelemetry) {
      const mpClient = NK.multiplayer.client;
      const lobbyCanvas = byId('coop-lobby');
      if (lobbyActive && mpClient && lobbyCanvas) {
        NK.multiplayer.sendTelemetry(event.shiftKey ? 'safe' : 'alert', mpClient.lobby.x * lobbyCanvas.width, mpClient.lobby.y * lobbyCanvas.height);
      } else {
        const pilot = NK.players && NK.players.local ? NK.players.local() : state.player;
        if (pilot) NK.multiplayer.sendTelemetry(event.shiftKey ? 'safe' : 'alert', pilot.x, pilot.y);
      }
      return;
    }
    state.keys[key] = true;
    if (lobbyActive && key === 'Space' && !event.repeat && NK.multiplayer.client) NK.multiplayer.client.lobby.dash = 12;
    if (!event.repeat && key === 'Space' && state.mode === 'playing') {
      const now = NK.utils.now();
      if (now - lastSpaceTap <= 285) { state.dodgeTap = true; lastSpaceTap = -Infinity; }
      else lastSpaceTap = now;
    }
    if (state.mode === 'playing' && (key === 'KeyM')) NK.audio.toggleMute();
    if (!typing && !event.repeat && state.mode === 'menu' && key === 'Enter' && activeTab === 'jugar' && landing.hidden) {
      const focused = document.activeElement;
      const onInteractive = !!(focused && panel.contains(focused) && /^(BUTTON|A|INPUT|SELECT|TEXTAREA)$/.test(focused.tagName || ''));
      if (!onInteractive) startRun();
    }
  });
  window.addEventListener('keyup', (event) => { state.keys[event.code] = false; });
  window.addEventListener('blur', () => {
    state.keys = Object.create(null);
    state.dodgeTap = false;
    lastSpaceTap = -Infinity;
    if (state.mode === 'playing' && !(state.multiplayerActive && state.multiplayerRole === 'guest')) pauseRun();
  });
  canvas.addEventListener('pointerdown', (event) => {
    if (state.mode !== 'playing') return;
    NK.audio.ensure();
    const rect = canvas.getBoundingClientRect();
    if (NK.input && NK.input.touchBegin) NK.input.touchBegin(event.clientX - rect.left, event.clientY - rect.top);
    if (canvas.setPointerCapture) canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', (event) => {
    if (!state.touch.active) return;
    const rect = canvas.getBoundingClientRect();
    if (NK.input && NK.input.touchMove) NK.input.touchMove(event.clientX - rect.left, event.clientY - rect.top);
    hideTouchHint();
  });
  const releasePointer = () => { if (NK.input && NK.input.touchEnd) NK.input.touchEnd(); };
  // Boton de FOCO para tactil: se mantiene pulsado mientras se concentra.
  const focusButton = byId('focus-button');
  function focusToggleEnabled() {
    return !!(NK.save && NK.save.data && NK.save.data.settings && NK.save.data.settings.focusToggle);
  }
  function toggleFocusLatch() {
    state.focusToggleLatch = !state.focusToggleLatch;
    if (NK.audio && NK.audio.focusMusic) NK.audio.focusMusic(state.focusToggleLatch);
    if (NK.ui && NK.ui.updateHUD) NK.ui.updateHUD();
  }
  if (focusButton) {
    // En tactil un toque alterna FOCO (una mano, sin mantener pulsado).
    // El ajuste "FOCO por toggle" y el hold de escritorio siguen igual.
    const focusOn = (event) => {
      event.preventDefault();
      if (state.mode !== 'playing') return;
      const changed = NK.input && NK.input.focusPress
        ? NK.input.focusPress(currentUiMode() === 'touch', focusToggleEnabled())
        : false;
      if (changed) {
        if (NK.audio && NK.audio.focusMusic) NK.audio.focusMusic(state.focusToggleLatch);
        if (NK.ui && NK.ui.updateHUD) NK.ui.updateHUD();
      }
    };
    const focusOff = () => {
      if (NK.input && NK.input.focusRelease) NK.input.focusRelease(currentUiMode() === 'touch', focusToggleEnabled());
    };
    focusButton.addEventListener('pointerdown', focusOn);
    focusButton.addEventListener('pointerup', focusOff);
    focusButton.addEventListener('pointercancel', focusOff);
    focusButton.addEventListener('pointerleave', focusOff);
  }
  const ecoPulseButton = byId('eco-pulse-button');
  if (ecoPulseButton) {
    ecoPulseButton.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      if (state.mode !== 'playing') return;
      if (NK.entities && NK.entities.triggerEcoPulse) NK.entities.triggerEcoPulse(1.0);
    });
  }
  canvas.addEventListener('pointerup', releasePointer);
  canvas.addEventListener('pointercancel', releasePointer);
  canvas.addEventListener('lostpointercapture', releasePointer);
  let viewportLayoutTimer = 0;
  function refreshViewportLayout() {
    if (viewportLayoutTimer) clearTimeout(viewportLayoutTimer);
    viewportLayoutTimer = window.setTimeout(() => {
      viewportLayoutTimer = 0;
      if (state.mode !== 'playing') applyUiMode();
      NK.canvas.resize();
      drawGenomeCover();
    }, 80);
  }
  window.addEventListener('resize', refreshViewportLayout);
  window.addEventListener('orientationchange', refreshViewportLayout);
  if (window.visualViewport && window.visualViewport.addEventListener) {
    window.visualViewport.addEventListener('resize', refreshViewportLayout);
  }

  let gamepadIndex = null;
  function deadzone(v) { return Math.abs(v) < 0.22 ? 0 : v; }
  function gamepadPressed(gp, index) { return !!(gp.buttons[index] && gp.buttons[index].pressed); }
  function mapGamepad(gp, index) {
    const rawLx = gp.axes[0] || 0;
    const rawLy = gp.axes[1] || 0;
    const r = Math.hypot(rawLx, rawLy);
    let lx = 0, ly = 0;
    if (r >= 0.15) {
      const scale = r < 0.2 ? (r - 0.15) / 0.05 : 1;
      lx = (rawLx / r) * scale;
      ly = (rawLy / r) * scale;
    }
    const left = lx < 0 || gamepadPressed(gp, 14);
    const right = lx > 0 || gamepadPressed(gp, 15);
    const up = ly < 0 || gamepadPressed(gp, 12);
    const down = ly > 0 || gamepadPressed(gp, 13);
    return { connected: true, index, left, right, up, down, fire: gamepadPressed(gp, 0) || gamepadPressed(gp, 5), focus: gamepadPressed(gp, 4) || gamepadPressed(gp, 2) };
  }
  // Helper sin efectos para el arnes y para conservar el mapeo comprobable.
  ui.mapGamepad = mapGamepad;
  function clearGamepad() {
    gamepadIndex = null;
    state.gamepad = { connected: false, index: null, left: false, right: false, up: false, down: false, fire: false, focus: false };
    state._gpStartPrev = false;
    state._gpAPrev = false;
    state._gpBPrev = false;
    state._gpNavPrev = false;
    state._gpFocusPrev = false;
  }
  function menuControls() {
    return Array.from(panel.querySelectorAll('button:not([disabled]), select:not([disabled]), input:not([disabled])'));
  }
  function moveMenuFocus(direction) {
    const controls = menuControls();
    if (!controls.length) return;
    const current = controls.indexOf(document.activeElement);
    const next = current < 0 ? (direction > 0 ? 0 : controls.length - 1) : (current + direction + controls.length) % controls.length;
    controls[next].focus();
  }
  function activateMenuControl() {
    const control = document.activeElement;
    if (control && panel.contains(control) && typeof control.click === 'function') { control.click(); return; }
    if (state.mode === 'menu' && activeTab === 'jugar') startRun();
    else moveMenuFocus(1);
  }
  function updateGamepad() {
    try {
      const gps = (typeof navigator !== 'undefined' && navigator.getGamepads) ? navigator.getGamepads() : [];
      if (gamepadIndex !== null && (!gps || !gps[gamepadIndex] || gps[gamepadIndex].connected === false)) clearGamepad();
      if (gamepadIndex === null && gps) {
        for (let i = 0; i < gps.length; i++) {
          if (gps[i] && gps[i].connected !== false) { gamepadIndex = i; break; }
        }
      }
      if (gamepadIndex === null) return;
      const gp = gps[gamepadIndex];
      if (!gp || gp.connected === false) return;
      const mapped = mapGamepad(gp, gamepadIndex);
      const aBtn = gamepadPressed(gp, 0);
      const bBtn = gamepadPressed(gp, 1);
      const startBtn = gamepadPressed(gp, 9);
      // Entrada real: stick fuera del deadzone de menu o boton/d-pad pulsado.
      const rawX = gp.axes[0] || 0;
      const rawY = gp.axes[1] || 0;
      const stickActive = Math.abs(rawX) > 0.28 || Math.abs(rawY) > 0.28;
      const dpadActive = gamepadPressed(gp, 12) || gamepadPressed(gp, 13) || gamepadPressed(gp, 14) || gamepadPressed(gp, 15);
      const realNav = stickActive || dpadActive;
      const menuDir = (rawY > .28 || gamepadPressed(gp, 13)) ? 1
        : (rawY < -.28 || gamepadPressed(gp, 12)) ? -1
        : (rawX > .28 || gamepadPressed(gp, 15)) ? 1
        : (rawX < -.28 || gamepadPressed(gp, 14)) ? -1 : 0;
      if (realNav || aBtn || bBtn || startBtn || mapped.focus) setInputMode('gamepad');
      state.gamepad = mapped;
      // La navegacion de mando sirve en cualquier panel abierto, no solo en el
      // Hangar: pausa, ajustes, confirmacion, resultados y eleccion de ruta.
      const overlayOpen = !overlay.hidden && landing.hidden;
      if (state.mode !== 'playing' && overlayOpen && document.body.dataset.inputMode === 'gamepad') {
        if (realNav && !state._gpNavPrev) moveMenuFocus(menuDir || 1);
        if (aBtn && !state._gpAPrev) activateMenuControl();
        if (bBtn && !state._gpBPrev) {
          if (confirmReturn) { const backView = confirmReturnView; confirmReturn = false; renderScreen(backView); }
          else if (state.mode === 'paused') { if (settingsOpen) renderScreen('pause'); else resumeRun(); }
          else if (state.mode !== 'route') openMenu('jugar');
        }
      } else if (state.mode === 'playing') {
        // Boton de FOCO del mando (`buttons[4]`, `mapped.focus`): activa foco.
        if (mapped.focus && !state._gpFocusPrev && focusToggleEnabled()) toggleFocusLatch();
        // Dash con el boton B del mando; focus sigue con Shift/X o boton focus.
        if (bBtn && !state._gpBPrev) {
          state.dodgeTap = true;
          NK.audio.ensure();
        }
      }
      state._gpNavPrev = realNav;
      state._gpAPrev = aBtn;
      state._gpBPrev = bBtn;
      state._gpFocusPrev = mapped.focus;
      if (startBtn && !state._gpStartPrev) {
        if (sceneState || (dialogueState && dialogueState.mode === 'modal') || (atlasOverlay && !atlasOverlay.hidden)) {
          /* no despausar por debajo de un modal activo */
        } else if (state.mode === 'playing' && !(state.multiplayerActive && state.multiplayerRole === 'guest')) pauseRun();
        else if (state.mode === 'paused') resumeRun();
      }
      state._gpStartPrev = startBtn;
    } catch (e) { /* ignore */ }
  }
  window.addEventListener('gamepadconnected', (e) => {
    gamepadIndex = e.gamepad.index;
    state.gamepad = mapGamepad(e.gamepad, gamepadIndex);
    if (NK.ui) NK.ui.showToast('MANDO CONECTADO', 'memory');
  });
  window.addEventListener('gamepaddisconnected', (e) => { if (gamepadIndex === e.gamepad.index) { clearGamepad(); if (state.mode === 'playing') { pauseRun(); A.sfxGamepadDisconnect(); if (NK.ui) NK.ui.showToast('MANDO DESCONECTADO - PARTIDA PAUSADA. CONECTA DE NUEVO PARA CONTINUAR.', 'memory'); } } });
  let previous = NK.utils.now();
  let frameFault = false;
  let faultRetry = 0;
  const juiceWindow = (NK.JUICE && NK.JUICE.perfWindow) || 60;
  const frameSamples = new Float32Array(juiceWindow);
  let frameSampleCount = 0;
  function trackJuicePerf(rawDt) {
    frameSamples[frameSampleCount % juiceWindow] = rawDt * 1000;
    frameSampleCount += 1;
    if (frameSampleCount < juiceWindow) return;
    frameSampleCount = 0;
    let sum = 0;
    for (let i = 0; i < juiceWindow; i++) sum += frameSamples[i];
    const avg = sum / juiceWindow;
    const cap = (NK.JUICE && NK.JUICE.particleCap) || 520;
    const threshold = (NK.JUICE && NK.JUICE.slowFrameThresholdMs) || 20;
    const margin = (NK.JUICE && NK.JUICE.restoreMarginMs) || 3;
    if (avg > threshold && state.particleCap === cap) state.particleCap = Math.floor(cap / 2);
    else if (avg < threshold - margin && state.particleCap !== cap) state.particleCap = cap;
  }
  // Parallax de la portada. Un solo bucle: se actualiza desde frame(), que ya
  // existe. Movimiento suavizado y proporcional al tamano del stage (sin px fijos).
  const coverParallax = (function initLandingParallax() {
    const stage = byId('stage');
    const bgLayer = byId('layer-bg');
    const midLayer = byId('layer-mid');
    const tiltButton = byId('tilt-permission');
    const still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!stage || !bgLayer || !midLayer || still) return { update() {} };

    // Amplitud en fraccion del viewport visible (no del stage recortado).
    // Subir estos valores hace el efecto mas evidente sin tocar el suavizado.
    const AMP = {
      bg: [0.016, 0.020],
      mid: [0.035, 0.043],
      tilt: 4
    };
    let tx = 0, ty = 0, cx = 0, cy = 0;
    let width = 1, height = 1;
    let baseGamma = null, baseBeta = null;
    const clamp = (v) => Math.max(-1, Math.min(1, v));

    function measure() {
      width = landing.clientWidth || window.innerWidth || 1;
      height = landing.clientHeight || window.innerHeight || 1;
    }
    function setTargetFromPoint(clientX, clientY) {
      const rect = stage.getBoundingClientRect();
      tx = clamp(((clientX - rect.left) / rect.width) * 2 - 1);
      ty = clamp(((clientY - rect.top) / rect.height) * 2 - 1);
    }
    measure();
    window.addEventListener('resize', measure);

    // Desktop: posicion relativa al centro del stage.
    landing.addEventListener('mousemove', (e) => setTargetFromPoint(e.clientX, e.clientY));
    landing.addEventListener('mouseleave', () => { tx = 0; ty = 0; });

    // Fallback tactil: arrastrar como si fuera el mouse.
    let dragOrigin = null;
    landing.addEventListener('touchstart', (e) => {
      if (!e.touches.length) return;
      dragOrigin = { x: e.touches[0].clientX, y: e.touches[0].clientY, tx, ty };
    }, { passive: true });
    landing.addEventListener('touchmove', (e) => {
      if (!dragOrigin || !e.touches.length) return;
      const rect = stage.getBoundingClientRect();
      tx = clamp(dragOrigin.tx + (e.touches[0].clientX - dragOrigin.x) / (rect.width * 0.5));
      ty = clamp(dragOrigin.ty + (e.touches[0].clientY - dragOrigin.y) / (rect.height * 0.5));
      e.preventDefault();
    }, { passive: false });
    landing.addEventListener('touchend', () => { dragOrigin = null; }, { passive: true });

    // Gyroscope: gamma = eje x, beta = eje y, siempre contra una lectura base.
    function onOrientation(e) {
      if (e.gamma == null || e.beta == null) return;
      if (baseGamma === null) { baseGamma = e.gamma; baseBeta = e.beta; }
      tx = clamp((e.gamma - baseGamma) / 35);
      ty = clamp((e.beta - baseBeta) / 35);
    }
    function attachGyro() {
      window.addEventListener('deviceorientation', onOrientation);
      if (tiltButton) tiltButton.hidden = true;
    }
    const ua = navigator.userAgent || '';
    const isIOS = /iPad|iPhone|iPod/.test(ua) || (ua.includes('Macintosh') && navigator.maxTouchPoints > 1);
    if (typeof DeviceOrientationEvent !== 'undefined') {
      if (isIOS && typeof DeviceOrientationEvent.requestPermission === 'function') {
        // iOS 13+ exige permiso detras de un gesto del usuario.
        if (tiltButton) {
          tiltButton.hidden = false;
          tiltButton.addEventListener('click', () => {
            DeviceOrientationEvent.requestPermission().then((answer) => {
              if (answer === 'granted') attachGyro();
            }).catch(() => {});
          });
        }
      } else {
        // Android y escritorio no piden permiso; el boton no se muestra.
        attachGyro();
      }
    }

    return {
      update() {
        if (landing.hidden) return;
        cx += (tx - cx) * 0.08;
        cy += (ty - cy) * 0.08;
        const bgX = (cx * width * AMP.bg[0]).toFixed(2), bgY = (cy * height * AMP.bg[1]).toFixed(2);
        const midX = (cx * width * AMP.mid[0]).toFixed(2), midY = (cy * height * AMP.mid[1]).toFixed(2);
        bgLayer.style.transform = 'translate3d(' + bgX + 'px,' + bgY + 'px,0)';
        midLayer.style.transform = 'translate3d(' + midX + 'px,' + midY + 'px,0)';
      }
    };
  })();

  const FIXED_STEP = 1 / 60;
  let simAccum = 0;

  function frame(now) {
    // Una excepcion de dibujo no debe detener el requestAnimationFrame y dejar
    // el juego totalmente bloqueado. En ese caso detenemos la simulacion y
    // dejamos abierto el panel de pausa para que el jugador pueda recuperarse.
    window.requestAnimationFrame(frame);
    coverParallax.update();
    menuBackdrop.update();
    if (landing && !landing.hidden) updateCoverEcosystemAnimation(now);
    // --- T7: Medicion de rendimiento (?debug=1) ---
    const perfDebug = /(?:^|[?&])debug=1(?:&|$)/.test(location.search || '');
    if (perfDebug) {
      if (!window.__krakenPerf) window.__krakenPerf = { times: [], last: now, panel: null };
      const perf = window.__krakenPerf;
      const dt = now - perf.last;
      if (dt > 0 && dt < 200) perf.times.push(dt);
      if (perf.times.length > 1000) perf.times.shift();
      perf.last = now;
      if (!perf.panel) {
        perf.panel = document.createElement('div');
        perf.panel.id = 'perf-panel';
        perf.panel.style.cssText = 'position:fixed;z-index:9998;top:12px;right:12px;min-width:180px;padding:8px 10px;background:rgba(17,23,40,.92);border:1px solid #78d8c2;border-radius:6px;font:10px var(--mono);color:#78d8c2;pointer-events:none;line-height:1.5;';
        document.body.appendChild(perf.panel);
      }
      if (perf.times.length >= 10) {
        const sorted = perf.times.toSorted((a,b)=>a-b);
        const avg = (sorted.reduce((a,b)=>a+b,0)/sorted.length).toFixed(2);
        const p95 = sorted[Math.floor(sorted.length*0.95)].toFixed(2);
        const max = sorted[sorted.length-1].toFixed(2);
        perf.panel.textContent = 'Frame: avg ' + avg + 'ms | p95 ' + p95 + 'ms | max ' + max + 'ms | FPS: ' + (1000/avg).toFixed(1);
      }
    }
    if (frameFault) {
      // Un fallo puntual no puede matar la partida: se reintenta cada dos
      // segundos y, sobre todo, una incursion nueva limpia el estado.
      faultRetry -= .016;
      if (faultRetry <= 0) { faultRetry = 2; frameFault = false; }
      return;
    }
    const rawDt = Math.min(.04, Math.max(0, (now - previous) / 1000));
    previous = now;
    trackJuicePerf(rawDt);
    let dt = rawDt;
    if (state.hitstop > 0) {
      dt *= (NK.JUICE && NK.JUICE.hitstopScale) || 0.05;
      state.hitstop = Math.max(0, state.hitstop - rawDt);
    }
    if (state.bossDeathSlow > 0) {
      dt *= (NK.JUICE && NK.JUICE.bossDeathSlowScale) || 0.4;
      state.bossDeathSlow = Math.max(0, state.bossDeathSlow - rawDt);
    }
    try {
      if (state.mode !== 'paused') state.time += dt;
      if (state.bossCadenceTimer > 0) state.bossCadenceTimer = Math.max(0, state.bossCadenceTimer - dt);
      updateGamepad();
      if (state.mode === 'playing') {
        simAccum = Math.min(simAccum + dt, FIXED_STEP * 4);
        while (simAccum >= FIXED_STEP) {
          if (state.multiplayerActive && NK.multiplayer && NK.multiplayer.update) NK.multiplayer.update(FIXED_STEP);
          NK.director.update(FIXED_STEP);
          ui.updateDodge();
          simAccum -= FIXED_STEP;
          if (state.mode !== 'playing') { simAccum = 0; break; }
        }
      } else {
        simAccum = 0;
      }
      // El anfitrion tambien sincroniza ruta, derrota y victoria fuera de 'playing'.
      if (state.multiplayerActive && NK.multiplayer && NK.multiplayer.afterSimulation) NK.multiplayer.afterSimulation(dt);
      ui.updateHUD();
      updateCamera(dt);
      drawFrame();
    } catch (error) {
      frameFault = true;
      faultRetry = 2;
      console.error('La senal de renderizado se interrumpio:', error);
      if (state.mode === 'playing' && !(state.multiplayerActive && state.multiplayerRole === 'guest')) pauseRun();
      ui.showToast('La señal se interrumpió; la partida quedó pausada. Vuelve a descender para continuar.', 'memory');
    }
  }
  // Una incursion nueva limpia el fallo de render: el jugador nunca se queda
  // pegado en un estado del que no puede salir.
  function clearRenderFault() { frameFault = false; faultRetry = 0; }

  NK.save.load();
  document.addEventListener('click', (event) => {
    const row = event.target.closest('[data-impression-id]');
    if (row && NK.firstImpressions) NK.firstImpressions.trigger(row.dataset.impressionId);
  });
  applyUiMode();
  watchUiMode();
  drawGenomeCover();
  (function ensureHighContrastStyle() {
    if (!document.getElementById('high-contrast-style')) {
      const st = document.createElement('style');
      st.id = 'high-contrast-style';
      st.textContent = 'body.high-contrast { filter: contrast(1.35) saturate(1.2); } body.high-contrast .hud, body.high-contrast .panel { text-shadow: 0 0 2px #000; }';
      document.head.appendChild(st);
    }
    if (NK.save.data.settings.highContrast) document.body.classList.add('high-contrast');
    else document.body.classList.remove('high-contrast');
  })();
  NK.audio.setVolume(NK.save.data.settings.volume, false);
  NK.canvas.init();
  // El favicon reutiliza el logo que ya vive en el documento: un solo blob en el build.
  (function syncFaviconFromLogo() {
    const link = document.getElementById('favicon');
    const logo = document.querySelector('.landing-logo');
    const logoSrc = logo ? String(logo.currentSrc || logo.src || '') : '';
    if (!link || !logoSrc || !logoSrc.startsWith('data:')) return;
    link.setAttribute('href', logoSrc);
  })();
  ui.syncSoundButton();
  ui.updateHUD();
  // Enlace de invitacion directo: ?room=XXXX abre el panel co-op con el
  // codigo precargado y el foco listo para unirse.
  const inviteRoom = NK.multiplayer && NK.multiplayer.roomCodeFromQuery
    ? NK.multiplayer.roomCodeFromQuery(window.location.search || '') : '';
  if (inviteRoom) {
    landing.hidden = true;
    openMenu('coop');
    const inviteInput = document.getElementById('coop-code');
    if (inviteInput) { inviteInput.value = inviteRoom; inviteInput.focus(); }
  } else {
    openMenu('jugar');
  }
  installDevDanmakuBar();
  // Invasión semanal por URL: ?weekly=1 arranca directo en el Nodo de la semana.
  (function weeklyFromUrl() {
    let raw = null;
    try { raw = new URLSearchParams(location.search || '').get('weekly'); } catch (e) { return; }
    if (raw !== '1' || !NK.director || typeof NK.director.startRun !== 'function') return;
    try { NK.director.startRun({ weekly: true }); } catch (e) { /* no romper la carga */ }
  })();
  // Reto de Modo Arquitecto por URL: ?arch=ARCH-07-A-2-1-SEMILLA
  (function architectFromUrl() {
    if (!NK.ui || typeof NK.ui.decodeArchitectCode !== 'function') return;
    let raw = '';
    try { raw = new URLSearchParams(location.search || '').get('arch') || ''; } catch (e) { return; }
    if (!raw) return;
    const parsed = NK.ui.decodeArchitectCode(raw);
    if (!parsed) return; // codigo invalido: se ignora sin romper nada
    if (typeof NK.ui.openArchitectModal === 'function') NK.ui.openArchitectModal(parsed);
  })();
  // Depuracion: ?scene=<id> previsualiza escenas sin jugar. Admite varios ids
  // separados por coma; ?scene=opening muestra la apertura completa.
  (function sceneDebugFromUrl() {
    if (!NK.scenes || !NK.scenes.play) return;
    let ids = [];
    try { ids = (new URLSearchParams(location.search).get('scene') || '').split(',').map((value) => value.trim()).filter(Boolean); } catch (e) { return; }
    if (!ids.length) return;
    const endingKeys = { repair: true, breach: true, echo: true, discharge: true };
    let panels = [];
    let isComic = false;
    ids.forEach((id) => {
      if (id === 'opening') { panels = panels.concat(NK.scenes.openingPanels() || []); isComic = true; return; }
      if (endingKeys[id] && typeof NK.scenes.endingPanels === 'function') {
        panels = panels.concat(NK.scenes.endingPanels(id) || []);
        isComic = true;
        return;
      }
      if (!NK.scenes.isReady(id)) return;
      panels.push(NK.scenes.panel(id, [], { label: id.toUpperCase() }));
    });
    if (panels.length) NK.scenes.play(panels, { id: ids.length === 1 && isComic ? 'scene:' + ids[0] : 'debug', comic: ids.length === 1 && isComic });
  })();
  // La portada suena desde el principio; el navegador solo deja sonar la musica
  // tras el primer gesto, asi que se desbloquea en la primera interaccion.
  if (NK.audio && NK.audio.musicScene) NK.audio.musicScene('portada');
  const unlockAudio = () => {
    const ok = NK.audio && NK.audio.unlockAudio ? NK.audio.unlockAudio() : false;
    ui.syncSoundButton();
    // Si el navegador aun no dejo el contexto en 'running', el proximo gesto
    // vuelve a intentarlo en vez de quedarse mudo para siempre.
    if (ok) {
      window.removeEventListener('pointerdown', unlockAudio);
      window.removeEventListener('keydown', unlockAudio);
    }
  };
  window.addEventListener('pointerdown', unlockAudio);
  window.addEventListener('keydown', unlockAudio);
  // La senal se apaga en cuanto dejas de mirar la partida.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) NK.audio.suspendForBackground();
    else NK.audio.resumeFromBackground();
    if (NK.multiplayer && NK.multiplayer.setVisibility) NK.multiplayer.setVisibility(document.hidden);
  });
  window.addEventListener('blur', () => NK.audio.suspendForBackground());
  window.addEventListener('focus', () => NK.audio.resumeFromBackground());
  window.addEventListener('pagehide', () => NK.audio.stopEverything());

  // --- T6: Panel global de errores (window.onerror + unhandledrejection) ---
  const errorPanel = document.createElement('div');
  errorPanel.id = 'global-error-panel';
  errorPanel.hidden = true;
  errorPanel.style.cssText = 'position:fixed;z-index:9999;bottom:12px;right:12px;max-width:420px;padding:10px 12px;background:rgba(17,23,40,.95);border:1px solid #c66c68;border-radius:8px;font:11px var(--mono);color:#e8e2d2;box-shadow:0 4px 24px rgba(0,0,0,.6);pointer-events:auto;';
  errorPanel.innerHTML = '<div id="error-msg" style="margin-bottom:6px;word-break:break-word;"></div><div style="display:flex;gap:6px;justify-content:flex-end;"><button id="error-copy" style="padding:4px 10px;background:#302733;border:1px solid #78d8c2;border-radius:4px;color:#78d8c2;cursor:pointer;font:inherit;">Copiar</button><button id="error-close" style="padding:4px 10px;background:#302733;border:1px solid #9ca9b4;border-radius:4px;color:#9ca9b4;cursor:pointer;font:inherit;">Cerrar</button></div>';
  document.body.appendChild(errorPanel);
  const errorMsgEl = byId('error-msg');
  byId('error-close').addEventListener('click', () => { errorPanel.hidden = true; });
  byId('error-copy').addEventListener('click', () => {
    const text = errorMsgEl.textContent;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => ui.showToast('ERROR COPIADO', 'loot'));
    } else {
      const ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); ui.showToast('ERROR COPIADO', 'loot'); } catch (e) {}
      ta.remove();
    }
  });
  function showGlobalError(msg, file, line, col, err) {
    const build = (NK.BUILD && NK.BUILD.id) ? ' | Build: ' + NK.BUILD.id : '';
    const loc = file ? ' | ' + file + (line ? ':' + line : '') + (col ? ':' + col : '') : '';
    errorMsgEl.textContent = String(msg || err && err.message || 'Error desconocido') + loc + build;
    errorPanel.hidden = false;
  }
  window.addEventListener('error', (e) => {
    // No duplicar el aviso de recuperacion del menu (ya existe en startRun try/catch)
    if (e.filename && e.filename.includes('interface.js') && e.message && e.message.includes('NO SE PUDO INICIAR')) return;
    showGlobalError(e.message, e.filename, e.lineno, e.colno, e.error);
    return false; // permitir propagacion
  });
  window.addEventListener('unhandledrejection', (e) => {
    showGlobalError('Promise rechazada: ' + (e.reason && e.reason.message || String(e.reason)), '', 0, 0, e.reason);
    e.preventDefault(); // evitar log en consola
  });
  // Test: forzar error con ?test-error=1
  if (/(?:^|[?&])test-error=1(?:&|$)/.test(location.search)) {
    setTimeout(() => { throw new Error('Test error panel global'); }, 1000);
  }

  window.requestAnimationFrame(frame);
})(window.NK);
