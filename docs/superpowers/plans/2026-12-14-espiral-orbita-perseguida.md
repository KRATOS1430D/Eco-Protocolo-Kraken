# ESPIRAL "orbita perseguida" - Plan de implementacion

**Goal:** Reemplazar la costura vertical de ESPIRAL por un sector angular que gira, persigue al jugador y se cierra si acampa, manteniendo la ventana del EJE CENTRAL.

**Architecture:** Toda la logica vive en el bloque de costura de `js/bosses.js` (una sola fuente de geometria). El dibujo usa `NK.bosses.seamGeometry()` desde `js/interface.js`. El arnes `tools/qa-espiral.js` se reescribe sobre la nueva API publica.

**Tech Stack:** JS IIFE, Canvas 2D, arnes Node + VM con DOM simulado.

**Spec:** `docs/ESPIRAL_ORBITA_DISENO.md`

## Global Constraints

- Solo ESPIRAL (id 4). No tocar otros jefes, naves, economia, guardado ni `SAVE_VERSION`.
- Texto de juego ASCII; comentarios ASCII.
- La geometria es la unica fuente para emision, dibujo, colision y ventana.
- Justicia: `maxOmega * rRef <= 0.8 * velocidad de la nave mas lenta`.
- Sin asignaciones por frame en el dibujo.

## Review Focus

- Jugador por encima del jefe: `atan2` cerca de +-PI, nunca NaN ni "dentro" falso.
- Jugador en el borde del arco: `theta` no sale de `[-1.2, 1.2]` ni oscila sin control.
- Cerco: `delta` nunca por debajo del minimo ni se queda cerrado para siempre.
- Nudo inverso y curva cerrada durante el cerco: no hay dos fuentes de anchura.
- Movil/390 px: el arco y el sector siguen siendo legibles y alcanzables.

---

### Task 1: Modelo angular y persecucion

**Files:**
- Modify: `js/bosses.js` (bloque COSTURA VIVA)

**Interfaces:**
- Produces: `seam.theta`, `seam.delta`, `seam.omega`, `seam.phi`, `seam.lockTimer`, `seam.closing`, `seam.reopenTimer`.
- Produces: `seamGeometry('real')` -> `{ theta, delta, phi, playerInSeam, aligned, weakOpen, lock, closing, warn, edgeAngle(side), edgePoint(side, radius) }`.

- [ ] **Step 1:** Reemplazar constantes y helpers de geometria por el modelo angular (`seamWrap`, `seamBaseDelta`, `seamPlayerAngle`).
- [ ] **Step 2:** Reescribir `makeSeam` y `seamGeometry` sobre angulos.
- [ ] **Step 3:** Reescribir `updateSeam`: giro base + persecucion con techo, rebote en el arco, nudo inverso, curva cerrada, cerco, reapertura y ventana del nucleo.
- [ ] **Step 4:** `node --check js/bosses.js`.

### Task 2: Emision de cortinas y descarga

**Files:**
- Modify: `js/bosses.js` (`emitSeamCurtains`, `beginSeamReverse`)

- [ ] **Step 1:** Emitir tres balas por borde a lo largo del rayo angular, con `tag: 'costura'`.
- [ ] **Step 2:** Descarga dirigida de tres balas al terminar el cerco.
- [ ] **Step 3:** `node --check js/bosses.js`.

### Task 3: Dibujo

**Files:**
- Modify: `js/interface.js` (`drawSpiralSeam`)

- [ ] **Step 1:** Dos rayos de borde, arco del sector, chevrones de giro, latido del cerco y reticula del nucleo.
- [ ] **Step 2:** `node --check js/interface.js`.

### Task 4: Arnes

**Files:**
- Test: `tools/qa-espiral.js`

- [ ] **Step 1:** Conservar el andamiaje (motor VM, `setupBoss`, `advance`).
- [ ] **Step 2:** Escribir pruebas de geometria, persecucion, techo, arco, justicia, cerco, minimo, reapertura, descarga, ventana, fase 2, nudo inverso, curva cerrada, emision, limpieza, seis naves y determinismo.
- [ ] **Step 3:** Ejecutar `node tools/qa-espiral.js`.

### Task 5: Verificacion y cierre

- [ ] **Step 1:** `node tools/check-all.js`.
- [ ] **Step 2:** Entrada en `docs/SESIONES.md` y commit.
