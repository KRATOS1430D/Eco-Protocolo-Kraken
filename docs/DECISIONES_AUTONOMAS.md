# DECISIONES AUTONOMAS - Rama feature/score-grado + feature/assets-inventory (2026-10-26)

Documentacion de decisiones tomadas sin confirmacion explicita del usuario, con alternativas y como revertir.

---

## T1 (Score): Limpieza y tests reales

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

## T2 (Score): Nuevo grado (S/A/B/C/D) basado en score, resistencia, graze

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

## T3 (Score): Conversion score -> chatarra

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

## T4 (Score): Opcion B - Ancho de juego centrado (pantallas grandes)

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

## T5 (Score): Calibracion diaria - semilla fija por fecha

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

## T1 (Assets): Inventario de sonidos y visuales

**Decision:** Documentar exhaustivamente todos los sonidos (45 eventos) y visuales (sprites existentes + 45 elementos CSS/placeholder) en `docs/INVENTARIO_RECURSOS.md` con evidencia archivo/linea, prioridad y justificacion.

**Alternativas:**
- Solo listar lo que falta.
- No documentar lo que ya existe.

**Por que:**
- Base necesaria para planear generacion de assets.
- Identifica gaps criticos (Dash, Graze, PURGA sin sonido; HUD solo CSS).
- Prioriza por impacto/coste.

**Como revertir:**
```bash
git rm docs/INVENTARIO_RECURSOS.md
```

---

## T2 (Assets): Especificacion tecnica de recursos

**Decision:** Documentar en `docs/ESPECIFICACION_RECURSOS.md` el pipeline actual (canvas, paleta exacta, WebAudio), reglas para recursos nuevos (formatos, tamaños, nombres, presupuesto 500 KB), y marcar que sonidos sintetizar vs archivo.

**Alternativas:**
- Solo lista de archivos necesarios.
- Sin especificar paleta exacta.

**Por que:**
- Base tecnica para generar assets coherentes.
- Define presupuesto 500 KB total, formatos, nomenclatura.
- Marca 100% sonidos como sintetizables (WebAudio 0 KB).

**Como revertir:**
```bash
git rm docs/ESPECIFICACION_RECURSOS.md
```

---

## T3 (Assets): Infraestructura NK.assets y procesador

**Decision:** Crear `js/assets.js` con manifiesto `NK.assets` (carga tolerante a fallos, cache, patch a `ensureSpriteAtlas`) y `tools/process-assets.js` (redimension nearest neighbor 16px, cuantizacion paleta, validaciones, reporte).

**Alternativas:**
- Seguir cargando sprites directo sin manifiesto.
- Usar libreria externa para procesamiento.

**Por que:**
- Manifiesto centralizado permite carga tolerante a fallos (fallback CSS/particulas).
- `tools/process-assets.js` automatiza pipeline: redimension nearest neighbor 16px, cuantizacion paleta KRAKEN_INK (16 base + 8 por jefe), validaciones nombre/tamano/peso, reporte JSON.
- Patch a `ensureSpriteAtlas` integra sin romper loader existente.
- Build standalone incluye `assets.js` automaticamente.

**Como revertir:**
```bash
git rm js/assets.js tools/process-assets.js
# Revertir patch en tools/build-standalone.ps1 (añadir assets.js a lista modulos)
```

---

## T4 (Assets): Prompts para ChatGPT

**Decision:** Crear `docs/PROMPTS_CHATGPT.md` con 7 lotes prompts listos (43 assets visuales en lotes 4-6 recursos, estilo coherente por familia) + implementacion directa 15 sonidos WebAudio en `core.js`.

**Alternativas:**
- Un solo prompt gigante.
- Generar assets a mano sin prompts.

**Por que:**
- Lotes pequenos (4-6) aseguran coherencia estilo por familia visual.
- Cada prompt incluye: estilo, paleta exacta hex, tamaño lienzo/rejilla, fondo transparente, NO texto legible, nombres archivo exactos.
- Checklist aceptacion por lote.
- 15 sonidos marcados como sintetizables -> implementacion directa en `core.js` (0 KB).

**Como revertir:**
```bash
git rm docs/PROMPTS_CHATGPT.md
```

---

## T5 (Assets): Sintetizados WebAudio (15 sonidos)

**Decision:** Implementar 15 nuevos `sfx*` en `NK.audio` (`core.js`) enganchados a eventos criticos (dash, graze, PURGA, shield break, FOCO, graze shield/purge, PURGA, shield break, FOCO on/off, rescue, gamepad disconnect, KRAKEN RELEE, bait, PURGA LIMPIA, toasts). 100% WebAudio, 0 KB archivos.

**Alternativas:**
- Generar archivos OGG/WAV para cada sonido.
- No agregar sonidos nuevos.

**Por que:**
- 100% sintetizable con WebAudio actual (`tone` + `noise`), 0 KB.
- Coherencia total con audio existente (mismo motor, misma paleta sonora).
- Eventos criticos sin audio (dash, graze, PURGA) ahora tienen feedback.
- Toasts por tipo (loot/memory/error) con sonido propio.

**Como revertir:**
```bash
# Revertir core.js: eliminar 15 sfx* nuevos
# Revertir enganches en entities.js, director.js, bosses.js, interface.js
```

---

## Resumen de commits (rama feature/assets-inventory)

| Commit | Tarea | Archivos principales |
|--------|-------|---------------------|
| `8344a22` | T1: inventario | docs/INVENTARIO_RECURSOS.md |
| `5c053f7` | T2: especificacion | docs/ESPECIFICACION_RECURSOS.md |
| `7dcf146` | T3: infraestructura | js/assets.js, tools/process-assets.js, tools/build-standalone.ps1 |
| `9ddf9e2` | T4: prompts | docs/PROMPTS_CHATGPT.md |
| `78af71a` | T5: sintetizados | js/core.js, js/entities.js, js/director.js, js/bosses.js, js/interface.js |
| `a7b8c4a` | fix build | tools/build-standalone.ps1 |

**HEAD actual:** `a7b8c4a` (rama `feature/assets-inventory`)

**HTML autonomo:** `Eco_Protocolo_Kraken.html` (24.1 MB) regenerado en commit `a7b8c4a`. NO COMITEADO.

---

## INTEGRACION RAMAS (2026-10-27)

**Decision:** La rama `feature/assets-inventory` (c0d3fbc) YA CONTENIA todo el trabajo de `feature/score-grado-ciere` (f380ea8) como ancestros. No fue necesario merge: la topologia revela que los commits de score/grado (T1-T5: 20f0908, c92ac02, b53ac1d, 1b8b609, 5df727e, eefcf45, f380ea8) son ancestros directos de los commits de assets (8344a22...c0d3fbc). La rama `feature/integracion` creada desde `feature/assets-inventory` y `feature/estabilidad` desde esa, ya tienen todo integrado.

**Verificacion topologia:**
- `git merge-base --is-ancestor f380ea8 c0d3fbc` -> TRUE (score/grado es ancestro de assets)
- `git merge-base feature/assets-inventory feature/score-grado-ciere` = f380ea8
- Los 3 commits de arranque (7822be1, e3dbee5, c0d3fbc) estan en feature/assets-inventory
- HTML 22.7 MB con 85 PNG generado desde feature/assets-inventory

**Como revertir (si fuera necesario separar):**
```bash
# feature/assets-inventory contiene ambos trabajos; para separar:
git checkout feature/assets-inventory
git checkout -b solo-assets 8344a22  # volver al primer commit de assets
# O usar git rebase -i para reordenar
```

**Riesgos identificados:**
- CSS `#hud-grade-progress` (linea 644 game.css) usa border-image 9-slice con `!important` que puede chocar con estilos inline de interface.js (linea 2516). Verificar visualmente en navegador.
- HUD movil con sprites nuevos (life 14x14, shield 14x14, grade-badge 48x16, progress bar 3px) debe medir <= 90px sin solapes en 412x915. Pendiente verificacion visual.
- `URLSearchParams` no definido en Node causa error en startRun simulado (OK en navegador real).

---

## T9 - Comprobación de Canon: Galería ABISMO (2026-10-27)

**Hallazgo:** La galería ABISMO se movió del **Archivo** (con desbloqueo por cicatrices) a la pestaña **Jefes** (sin desbloqueo visible).

**Evidencia del código:**

1. **Commit `e9e9dff` (2026-10-27)**: Añadió pestaña ABISMO **dentro del Archivo** (`archiveScarsPage`, js/interface.js:3413-3430). SESIONES.md: "La galeria queda abierta **sin cambiar el desbloqueo de variantes durante el combate**".

2. **Commit `7822be1` (2026-10-27)**: Movió galería a pantalla **Jefes** (`codexMarkup`, js/interface.js:3138-3165). SESIONES.md: "la galeria previa estaba dentro de `archiveScarsPage()` y **dependia del desbloqueo de cicatrices**. La segunda pestaña ABISMO ahora esta en la pantalla Jefes".

3. **`archiveProtocolsPage` (js/interface.js:3462-3475)** conserva lógica de desbloqueo:
   ```javascript
   const variantsUnlocked = save.achievements.includes('maximo_anatomia');
   const leviathanCollapseUnlocked = save.achievements.includes('leviatan_sin_margen');
   ```

**Canon (AGENTS.md):**
- "PROTOCOLO ABISMO... **Significado en el lore: KRAKEN abre su archivo de invasores y usa todo lo que ha leido de ti**."
- `maxProtocolUnlocked` es la "puerta" para acceder a ABISMO.

**Conclusión:**
- **Antes**: Galería ABISMO en Archivo → requería desbloquear cicatrices (derrotar jefes)
- **Ahora**: Galería ABISMO en pestaña Jefes → **sin desbloqueo**, visible desde el inicio
- El cambio fue intencional (commit `7822be1` lo documenta), pero el desbloqueo por logros (`maximo_anatomia`, `leviatan_sin_margen`) se eliminó de la vista pública aunque sigue en `archiveProtocolsPage` para el Registro de Protocolos.
- Según el lore ("KRAKEN abre su archivo de invasores"), tendría sentido que la galería ABISMO reflejara lo aprendido (requiriendo progreso), pero la decisión de moverla a Jefes sin desbloqueo fue explícita.

**Decisión requerida del usuario:** ¿Mantener galería ABISMO accesible sin desbloqueo en Jefes, o restaurar requisito de desbloqueo (cicatrices/logros)?