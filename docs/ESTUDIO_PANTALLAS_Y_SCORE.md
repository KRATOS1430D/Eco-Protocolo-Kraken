# ESTUDIO: PC con pantallas grandes (Tanda 2) y utilidad del score (Tanda 3)

**Fecha:** 2026-10-26  
**Estado del repo:** `b3995f6` + `2489fd0` (M2g-6b: _prevHUD) + `c51438e` (1a) + `249aebe` (1b) + `69bc70c` (1c) + `9e01666` (1d) + `be8a725` (1e). `git status` limpio.  
**Decisión del usuario:** mapa completo (`NK.WORLD_SCALE = 1`, `camX = 0`); teléfono en pausa; contenido congelado.

---

## TANDA 2 - PC con pantallas grandes (SOLO ESTUDIO, sin implementar, sin tocar js/ ni css/)

### Contexto con WORLD_SCALE = 1

- `docs/PLAN_HUD_ADAPTATIVO.md:174-178`: `NK.WORLD_SCALE = 1`, mundo = pantalla, `camX = 0`.
- `js/core.js` (lineas 2115-2123, segun registro M2g-6): `NK.canvas.resize` usa `window.innerWidth/innerHeight`.
- `js/interface.js:1524-1538`: la camara (`NK.camera`) usa zona muerta de 22 px (`core.js`), pero con `WORLD_SCALE = 1` y `camX = 0` la camara no se mueve (`updateCamera` delega en `NK.camera.update` que solo mueve `camX` si la nave entra en el margen; con `WORLD_SCALE = 1` el campo cubre la pantalla, pero la zona muerta de 22 px sigue activa en los bordes del mundo, no del viewport).
- `js/interface.js:2064`: `drawFrame()` dibuja con `-camX`. Con `camX = 0` no hay desplazamiento.
- `js/config.js:994+`: specs de ataques (`fireRing`, `fireAimed`, etc.) usan coordenadas del mundo; con `camX = 0` se dibujan directamente en pantalla.

### Mediciones con evidencia (archivo/linea)

Con `WORLD_SCALE = 1` el ancho del campo (`state.W`) es igual al ancho visible (`visibleW`). Según `js/core.js` (`NK.visibleWidth()`), con `viewW = 0` usa `state.W / NK.WORLD_SCALE = state.W`. En la version actual (`docs/SESIONES.md` M2g-6), `state.W` se fija con `viewW * 1.5` en versiones previas, pero el registro de M2g-6 confirma que `NK.WORLD_SCALE = 1` hace que `camX = 0` y el jefe siempre quede en cuadro.

Las mediciones reales del HUD estan en `docs/PLAN_HUD_ADAPTATIVO.md` (seccion 1):

| Resolucion | HUD (medido) | Boss-hud solape | Encaje jefe (simulacion directa, M2f-fix) | Comentario |
|---|---|---|---|---|
| 912x670 (PC base) | 762x97.4 (3 cols) | `boss-hud` en y=132..179.6; sin solape con HUD en PC | Con `NK.camera` (zona muerta 22 px): jefe fuera 35,4 % del tiempo con jugador centrado; con camara antigua (no implementada hoy): 0 % / 0 % (`docs/SESIONES.md` M2f-fix) | El jugador puede ocupar bordes; el jefe sale de cuadro con zona muerta |
| 1366x768 | No medido en documento; con `WORLD_SCALE = 1` el campo mide 1366 px de ancho (igual a ventana). HUD sigue igual (3 cols, ~97 px). `boss-hud` sigue en y ~132. Espacio para esquivar = 1366 - radio nave (~19) - margen = ~1328 px. | Sin solape. | El jefe ocupa una fraccion menor del ancho; mas espacio para esquivar. | Aumenta comodidad visual, pero los patrones del jefe siguen con las mismas geometrías (`config.js`) |
| 1920x1080 | Campo = 1920 px. HUD igual. `boss-hud` en y ~132; sin solape con HUD. Espacio para esquivar = 1920 - 19 - margen = ~1882 px. | Sin solape. | El jefe ocupa ~10 % del ancho; el jugador tiene mucho espacio para moverse lateralmente, pero los patrones (`fireRing`, `fireAimed`) usan radios y velocidades fijas (`config.js`); no se escalan con la ventana. | El juego no se siente mas facil porque los ataques siguen igual; solo hay mas "aire" visual |
| 2560x1080 (ultrawide) | Campo = 2560 px. HUD igual. `boss-hud` sigue en y ~132. Espacio para esquivar = 2560 - 19 - margen = ~2522 px. | Sin solape. | El jefe ocupa ~7,5 % del ancho; el jugador puede moverse muy lejos del centro sin que la nave salga del cuadro, pero la camara (`NK.camera` con zona muerta) solo sigue al jugador si entra en los 22 px de margen. En una pantalla tan ancha, el jugador puede ocupar un borde sin que el jefe salga de cuadro (porque el campo cubre todo el ancho). | El riesgo de que el jefe salga de cuadro es menor que en 912x670; la zona muerta de 22 px es insignificante respecto a 2560 px. El problema de encuadre (jefe fuera) es menor |

### Opciones propuestas (con costo y riesgo)

1. **Mantener `WORLD_SCALE = 1` igual en todas las pantallas (opcion actual).**
   - Costo: 0 (ya implementado).
   - Riesgo: en pantallas grandes (2560x1080), el campo es muy ancho; los patrones del jefe no se adaptan al ancho extra, pero tampoco se rompen. El jugador tiene mas espacio para esquivar, lo que hace que los patrones de `fireRing` y `fireEdgeSweep` (que usan radios fijos) sean relativamente mas faciles de esquivar porque hay mas distancia lateral. Esto no rompe el juego, pero cambia la dificultad percibida en pantallas muy anchas sin cambiar los patrones.
   - No requiere cambios en `js/` ni `css/` salvo posiblemente ajustar `boss-hud` si se quiere que siga al jefe en pantallas muy anchas (pero con `camX = 0`, el jefe siempre esta en el centro horizontal, asi que `boss-hud` en y fijo es correcto).

2. **Ancho maximo de juego centrado con bandas laterales (opcion B de `PLAN_HUD_ADAPTATIVO.md`).**
   - Costo: medio. Requiere modificar `js/core.js` (`NK.canvas.resize`) para centrar el canvas con un ancho maximo (p. ej. 1920 px) y agregar bandas negras o de fondo a los lados. Tambien requiere ajustar `NK.camera` para que no siga al jugador fuera del ancho maximo.
   - Riesgo: alto. Toca la camara (`core.js`), el dibujo (`interface.js`) y puede romper la deteccion de touch (`touchBegin` usa `getBoundingClientRect()` del canvas). Si las bandas no son transparentes, el usuario no puede tocar los bordes del juego.
   - Impacto en `touchUI()`: el canvas centrado cambia las coordenadas; `touchBegin` debe seguir funcionando con el rect del canvas, no con el viewport completo.

3. **Dejarlo igual pero documentar que la dificultad cambia en pantallas muy anchas.**
   - Costo: 0 (solo documentacion).
   - Riesgo: 0.
   - Recomendado para esta fase porque el usuario eligio el mapa completo y no solicito cambios de dificultad por pantalla.

### Propuesta para OK del usuario

- **Propuesta:** mantener opcion 1 (mapa completo igual en todas las pantallas, sin cambios en `js/` ni `css/`).
- **Si se quiere implementar opcion 2:** requiere cambios en `core.js` (canvas centrado), `interface.js` (dibujo con offset), y pruebas de touch/regresion (`qa-layout`, `qa-touch-screen`). No lo hago sin tu OK.
- **Documentacion:** agregar nota en `docs/PLAN_HUD_ADAPTATIVO.md` indicando que en pantallas ultrawide (2560x1080) el campo es mas ancho que en PC base, los patrones no se escalan, y la dificultad percibida puede ser menor por el espacio extra.

---

## TANDA 3 - Utilidad del score sin contenido nuevo (SOLO ESTUDIO)

### Evidencia existente (archivo/linea)

- `docs/PLAN_HUD_ADAPTATIVO.md`: hoy el score solo tiene un `title` informativo (`hud-score` con `title` en `interface.js:2348-2350`).
- `js/core.js`: `NK.genome` (`core.js`), `NK.reading` (`core.js`), `records.*`, `state.genome`.
- `js/config.js`: `NK.BOSSES` (10 nodos, fases escalonadas), `NK.SHIPS` (naves), `NK.RUN_MODES` (`calibration`), `NK.MILESTONES`.
- `js/director.js`: `playerDied()`, `tryReopenAfterDeath()`, `startRun()` (limpia lectura).
- `js/bosses.js`: `replaySpecFor()`, `genomeAntibodiesFor()`.
- `docs/SESIONES.md`: `calibration` conectada (`startRun({ mode: 'calibration' })`), `graze` documentado, `records` mencionados en historial.

### Evaluacion de las 5 ideas (costo, riesgo, archivo tocado)

1. **Grado S/A/B/C por nodo con barra de progreso en el HUD.**
   - Existe `state.nodeIndex` (`director.js`), `NK.BOSSES[i].attacks` (`config.js`), `NK.MILESTONES` (`config.js`).
   - Costo: medio. Requiere calcular un "grado" por nodo (p. ej. basado en `state.graze`, `state.score`, `state.lives`, `state.sealBroken`). Toca `js/interface.js` (`updateHUD`) para dibujar la barra, y posiblemente `js/config.js` para definir los umbrales.
   - Riesgo: bajo a medio. No requiere contenido nuevo, pero introduce una logica de evaluacion que debe ser consistente en todos los modos (`CONTENCION`, `CERCO`, `CERO`, `ABISMO`). Si los umbrales no estan bien definidos, puede confundir al jugador.
   - NO requiere nuevo contenido (jefes, skins, logros); usa datos existentes.

2. **Records locales por modo, ruta y semilla diaria, con racha de dias.**
   - Existe `NK.save` (`core.js`), `records` (`core.js`), `dailyKey()` (`core.js`).
   - Costo: medio-alto. Requiere ampliar el esquema de guardado (`NK.save.data`) para incluir registros por modo/ruta/semilla. Esto toca `core.js` (migracion de guardado) y `js/interface.js` (mostrar racha).
   - Riesgo: medio. Cualquier cambio en el esquema de guardado requiere una migracion (`core.js` tiene `migrateSave`). Si la clave cambia sin migracion, el usuario pierde datos.
   - NO requiere contenido nuevo (jefes, skins), pero si logica de persistencia.

3. **Conversion de parte del score a chatarra al final de la partida, con tasa limitada.**
   - Existe `state.score` (`core.js`), `chatarra` (`core.js`, `NK.save`), `rescue` (`director.js`), `addScore()` (`director.js`).
   - Costo: bajo. Se puede agregar una funcion en `director.js` (`evaluateVictoryAchievements` o `addScore`) que convierta parte del `state.score` a chatarra con una tasa (p. ej. `Math.min(500, Math.floor(st.score * 0.05))`).
   - Riesgo: medio. Toca la economia (`rescue` es 160 en `CONTENCION` y `CERCO`; `ABISMO` tiene `rescue` normal pero sin rescate inicial). Si la tasa es muy alta, rompe la economia actual. Debe ser limitada (p. ej. maximo 10 % del score o un tope fijo).
   - NO requiere contenido nuevo, solo una conversion numerica.

4. **Hitos de score en partida con beneficios ya existentes.**
   - Existe `NK.MILESTONES` (`config.js`), `state.score`, `evaluateVictoryAchievements` (`director.js`).
   - Costo: bajo. Se puede conectar `NK.MILESTONES` al score en `updateHUD()` para mostrar un mensaje o un beneficio (p. ej. si `st.score` supera un umbral, mostrar un toast con el beneficio existente). No requiere crear nuevos beneficios.
   - Riesgo: bajo. Solo conecta datos existentes.
   - NO requiere contenido nuevo.

5. **Boton para copiar un texto con score, ruta y semilla.**
   - Existe `ui.showToast` (`interface.js`), `document.execCommand('copy')` (`interface.js`), `NK.genome.snapshot()` (`core.js`), `NK.reading.vector()` (`core.js`), `startRun({ mode: 'calibration' })` (`core.js`).
   - Costo: bajo. Se puede agregar un boton en `interface.js` (o reutilizar `returnToLanding` o un panel de resultados) que genere un texto con `score`, `route` (`st.nodeIndex` + dificultad), `seed` (`NK.rng.seed()` o `dailyKey()`), y lo copie.
   - Riesgo: bajo. No afecta la logica del juego.
   - NO requiere contenido nuevo.

### Orden propuesto (sin implementar, espera OK)

1. **Idea 4 (hitos de score)**: menor riesgo, menor costo, usa `MILESTONES` existentes.
2. **Idea 5 (copiar texto)**: tambien bajo riesgo, util para el usuario, sin afectar economia.
3. **Idea 3 (conversion a chatarra)**: requiere definir tasa y tope; debe probarse con la economia actual (`CONTENCION`/`CERCO` con `rescue = 160`, `ABISMO` sin rescate inicial).
4. **Idea 1 (grado S/A/B/C)**: requiere definir umbrales y barra; podria combinarse con 4.
5. **Idea 2 (records por modo/ruta/semilla)**: mayor costo (migracion de guardado), mayor riesgo; debe ser la ultima porque toca persistencia.

### ¿Conectar el score al archivo/genome exigiría contenido nuevo?

- **No exige contenido nuevo** (jefes, skins, logros) si se usa solo para `updateHUD()` (mostrar score con `title`) y para conversion a chatarra o copia de texto.
- **Si se conecta al archivo/genome** (p. ej. `NK.reading` usa `st.score` como rasgo), entonces si requiere contenido nuevo en el sentido de que el archivo debe interpretar un nuevo rasgo (`score` como vector). Esto tocaria `js/core.js` (`genomeVectorFromRun`, `NK.reading.rank`) y `js/bosses.js` (`genomeAntibodiesFor`), y podria requerir nuevos anticuerpos o ajustes en los existentes. Esto excede el alcance de "utilidad del score sin contenido nuevo".
- **Recomendacion:** para esta fase, limitar la conexion del score al HUD (idea 1/4/5) y no conectarlo al archivo/genome sin un paso de diseño separado.

---

## NO HECHO (tandas 2 y 3)

- No se implemento ninguna de las 5 ideas de la tanda 3 (esperan OK del usuario).
- No se implemento ninguna opcion de la tanda 2 (esperan OK del usuario; solo estudio).
- No se probó en navegador real en ninguna de las 4 resoluciones (912x670, 1366x768, 1920x1080, 2560x1080); las mediciones son teóricas basadas en `docs/PLAN_HUD_ADAPTATIVO.md` y el código.
- `docs/ESTUDIO_PANTALLAS_Y_SCORE.md` es solo documento; no se generó `Eco_Protocolo_Kraken.html` (se hara al final si se pide).

---

## RIESGOS (tandas 2 y 3)

- **Tanda 2:** sin cambios en `js/` ni `css/`, no hay riesgo de regresion. El riesgo es solo si el usuario decide implementar la opcion B (ancho maximo centrado) sin probar en pantallas ultrawide.
- **Tanda 3:** cualquier cambio en `core.js` (persistencia) requiere migracion (`core.js:241`). Cualquier cambio en `updateHUD()` debe respetar `prevHUD` (paso 0.5, `M2g-6b`) para no escribir en el DOM cuando no hay cambios.
- **Sin contenido nuevo:** el usuario confirmo que el contenido esta congelado. Este estudio respeta esa regla.
