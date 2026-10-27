# DECISIONES AUTONOMAS - Rama feature/score-grado (2026-10-26)

Documentacion de decisiones tomadas sin confirmacion explicita del usuario, con alternativas y como revertir.

---

## T1: Limpieza y tests reales

**Decision:** Renombrar tests auxiliares a `qa-grade-combos.js` y `qa-record-migration.js`; reescribir `qa-records.js`, `qa-grade.js`, `qa-copy-score.js`, `qa-copy-fallback.js` para ejecutar logica real o documentar limitaciones.

**Alternativas:**
- Mantener tests debiles de referencia (no ejecutan nada real).
- Eliminar tests que no pueden ejecutarse en Node (clipboard, DOM).

**Por que:** Los tests debiles no detectan regresiones. La version "real" de `qa-records.js` ejecuta `recordRun` con mock de `localStorage` y `NK.save`. Los tests de clipboard se documentan como referencia porque no se pueden ejecutar en Node sin DOM.

**Como revertir:**
```bash
git checkout HEAD~1 -- tools/qa-records.js tools/qa-grade.js tools/qa-copy-score.js tools/qa-copy-fallback.js
git rm tools/qa-grade-combos.js tools/qa-record-migration.js
```

---

## T2: Nuevo grado (S/A/B/C/D) basado en score, resistencia, graze

**Decision:** Indice = 0.6*scoreRel + 0.3*resistencia + 0.1*grazeNorm. `scoreRel` = score / scoreRef[dificultad][nodo] (score YA escalado por diff.score en `addScore`). `resistencia` = (vidas + escudos) / (maxVidas + maxEscudos) - igual en CERO (1+1) y otros (vidas+2). `grazeNorm` = min(1, graze/100). Penalizacion sealBroken = -0.15 al indice, impide S. Umbrales: S=0.85, A=0.70, B=0.50, C=0.30. Barra de progreso del SCORE (no del indice total) hacia siguiente grado.

**Alternativas:**
- Usar score crudo sin normalizar (dificultad por multiplicador).
- Incluir tiempo, cadena de kills, nodos completados.
- Hacer barra de progreso del indice total.

**Por que:**
- Score ya escalado por `diff.score` (CONTENCION 0.90, CERCO 1.25, CERO 3.00, ABISMO 2.00).
- Resistencia unificada: CERO (max 1 vida + 1 escudo = 2), otros (max 2 vidas + 2 escudos = 4) -> misma escala 0-1.
- Barra de score es mas comprensible: "cuanto score me falta para el siguiente grado".
- Umbrales PROVISIONALES en `NK.GRADE_CONFIG` para cambiar sin tocar logica.

**Como revertir:**
```bash
# Restaurar calculo antiguo en interface.js (linea ~2383-2400)
# Eliminar NK.GRADE_CONFIG de config.js
# Eliminar hud-grade-progress y debug localStorage
```

**Valores PROVISIONALES para revisar jugando:**
| Parametro | Valor | Nota |
|-----------|-------|------|
| weights.score | 0.6 | Peso principal |
| weights.resistance | 0.3 | Resistencia |
| weights.graze | 0.1 | Graze normalizado |
| sealBrokenPenalty | 0.15 | Penalizacion fija |
| sealBrokenBlocksS | true | Impide grado S |
| thresholds.S | 0.85 | Umbral S |
| thresholds.A | 0.70 | Umbral A |
| thresholds.B | 0.50 | Umbral B |
| thresholds.C | 0.30 | Umbral C |
| grazeMax | 100 | Normalizacion graze |
| scoreRef | array por diff/nodo | Simulados, ajustar con datos reales |

---

## T3: Conversion score -> chatarra

**Decision:** Al terminar partida (win/over), `convertScoreToScrap()` aplica rate 5% con cap 200, minScore 1000. **CERO INCLUIDO** (tiene economia propia ~1300 scrap/run, cap 200 es ~15% proporcional). Interruptor `enabled` en `NK.SCORE_TO_SCRAP`.

**Alternativas:**
- Rate mas alto (10%) con cap mas alto.
- Conversion solo en victoria.
- Sin cap, solo rate.
- Excluir CERO (version inicial).

**Por que:**
- Economia actual: ~1300-1700 chatarra/run (kills, bosses, victoria 100, rescate 160).
- 5% de 300k = 15k -> cap 200 limita a ~11-15% ingreso extra.
- CERO TIENE economia propia (~1300 scrap/run: kills, bosses, victoria). No "sin economia" en sentido absoluto; canon dice "sin rescate, sin Taller" pero chatarra de kills/bosses/victoria SI existe.
- Cap 200 en CERO = ~15% de su ingreso base, proporcion similar a otras dificultades.
- `enabled` permite apagar con un cambio si rompe balance.

**Como revertir:**
```bash
# En config.js: NK.SCORE_TO_SCRAP.enabled = false
# O eliminar NK.SCORE_TO_SCRAP y convertScoreToScrap() de director.js
```

**Valores PROVISIONALES para revisar jugando:**
| Parametro | Valor | Nota |
|-----------|-------|------|
| rate | 0.05 | 5% del score |
| cap | 200 | Maximo chatarra por conversion |
| minScore | 1000 | Umbral minimo |
| excludeCero | false | CERO INCLUIDO (cap 200 = ~15% de ~1300 base) |
| enabled | true | Interruptor |

**Medicion real (qa-scrap-per-run.js):**
| Dificultad | runScrap | score | scoreScrap | total |
|------------|----------|-------|------------|-------|
| CONTENCION | 1521 | 215k | 200 | 1721 |
| CERCO | 1530 | 299k | 200 | 1730 |
| CERO | 1331 | 718k | 200* | 1531* |
| ABISMO | 1530 | 479k | 200 | 1730 |
* Con excludeCero=false (config actual). Promedio ~1628 scrap/partida. Ratio conversion/runScrap max 13.1%.

---

## T4: Opcion B - Ancho de juego centrado (pantallas grandes)

**Decision:** Ajuste `gameWidthMode` en settings (`full`/`centered`). Default `full` (mapa completo, comportamiento actual). `centered`: ancho maximo 1920px centrado con bandas laterales, canvas via `marginLeft/Right`, touch via `getBoundingClientRect()` (ya lo usa). No sube version de guardado.

**Alternativas:**
- `WORLD_SCALE` > 1 con camara (comportamiento anterior).
- Escalar patrones de jefe con ancho de pantalla.
- Opcion solo en Ajustes, no guardada.

**Por que:**
- Usuario decidio "mapa completo" (opcion A) como default.
- Opcion B opcional, no cambia comportamiento si no se activa.
- `getBoundingClientRect` ya usado en `touchBegin` -> touch funciona en canvas centrado.
- Bandas laterales via CSS margin, no toca coordenadas de juego.

**Como revertir:**
```bash
# En config.js: eliminar NK.MAX_GAME_WIDTH
# En core.js: NK.canvas.resize() volver a version anterior (sin isCentered)
# En interface.js: eliminar boton gameWidth-mode de settingsMarkup y handler
# En core.js defaultSave: eliminar gameWidthMode
```

**Riesgos:**
- En `centered`, `window.innerWidth` > 1920: bandas laterales no clickeables (canvas centrado).
- Touch en bandas: `getBoundingClientRect` descuenta offset -> touch funciona en area de juego.
- Jefe mas pequeno relativo en pantallas ultra-anchas (comportamiento actual en `full`).

**Tests nuevos (qa-centered-mode.js):**
- 1920x1080 full/centered: gameW, canvasOffsetX, touchBegin, alcance jugador OK
- 2560x1080 full/centered: gameW=1920/2560, offset 320/0, touchBegin, alcance OK
- 1600x900 centered: se comporta como full (no supera MAX_GAME_WIDTH)

---

## T5: Calibracion diaria - semilla fija por fecha

**Decision:** `startRun({mode: 'calibration', daily: true})` usa `NK.core.dailyKey()` (YYYY-MM-DD) como semilla RNG. Prioridad: URL `?seed=` > dailyKey. `runMode` se determina ANTES de logica de semilla.

**Alternativas:**
- Semilla aleatoria cada vez.
- Semilla fija por usuario (guardada).
- Semilla por nodo.

**Por que:**
- Calibracion diaria = misma semilla para todos los jugadores ese dia -> comparables.
- URL seed permite probar casos especificos / compartir.
- `dailyKey` ya existe en `core.js` para records diarios.

**Como revertir:**
```bash
# En director.js: eliminar bloque T5 (lineas ~71-75)
# O NK.RUN_MODES.calibration quitar dailyKey logic
```

---

## Resumen de commits en esta rama

| Commit | Tarea | Archivos principales |
|--------|-------|---------------------|
| `20f0908` | T1: tests reales | tools/qa-*.js (6 archivos) |
| `c92ac02` | T2: nuevo grado | js/config.js (GRADE_CONFIG), js/interface.js (updateHUD) |
| `b53ac1d` | T3: score->scrap | js/config.js (SCORE_TO_SCRAP), js/director.js, js/interface.js |
| `1b8b609` | T4: ancho centrado | js/core.js (resize), js/config.js (MAX_GAME_WIDTH), js/interface.js (settings) |
| `eefcf45` | T5: calibracion | js/director.js (startRun), tools/qa-calibration.js |
| `5df727e` | T4 tests | tools/qa-centered-mode.js |

**HEAD actual:** `5df727e` (rama `feature/score-grado-ciere`)

**HTML autonomo:** `Eco_Protocolo_Kraken.html` (24.1 MB) regenerado en commit `5df727e`. NO COMITEADO.