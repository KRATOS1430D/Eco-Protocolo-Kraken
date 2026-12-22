/* ============================================================
   Entrada unica de Fase 1 (Vite).

   Carga los modulos clasicos en el MISMO orden que tenia index.html
   antes de la migracion. Cada archivo sigue siendo un IIFE que cuelga
   su API de window.NK; no se reescribe ninguno en esta fase.
   ============================================================ */
import '../js/rng.js';
import '../js/config.js';
import '../js/narrative-data.js';
import '../js/scenes-data.js';
import '../js/core.js';
import '../js/narrative.js';
import '../js/scenes.js';
import '../js/relics.js';
import '../js/assets.js';
import '../js/ship-fx.js';
import '../js/entities.js';
import '../js/bosses.js';
import '../js/director.js';
import '../js/interface.js';
import '../js/multiplayer.js';
/* Renderer opcional PixiJS: solo actua con ?renderer=webgl. */
import './render/pixiBridge.ts';
