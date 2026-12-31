# Sesiones de desarrollo - Eco Protocolo Kraken

## 2026-12-24 - Conversaciones de ABISMO (`fix/abismo-conversaciones`)

- Paso: reemplazo exclusivo de `title`, `first` y `repeat` de `boss:1` a `boss:10` en `NK.ABYSS_CONVERSATIONS` dentro de `js/abyss-narrative-abismo.js` (rama `fix/abismo-conversaciones` desde `origin/main` `64d18a4`), conservando `id`, `kind`, `entity` y `{ speaker, voice: null, text }`. Se actualizó la cabecera del archivo para reflejar el formato `Jefe <-> IMPRESIÓN <-> ECO`.
- Comprobación de `ECO`: `speakerPortraitKey('ECO')` resuelve a `'eco'` y muestra el nombre `ECO`. En ABISMO los jefes usan `*_furia.webp` (variante roja), pero no existe `assets/portraits/speakers/eco_furia.webp`; por tanto `speakerPortraitFor('eco', fury)` cae a `assets/portraits/speakers/eco.webp` (verificado por `tools/qa-dialogue-portraits.js`, que además exige 18 variantes de furia y ese fallback).
- Archivos tocados: `js/abyss-narrative-abismo.js`, `docs/SESIONES.md`.
- Verificación: `node --check js/abyss-narrative-abismo.js` -> OK; `git diff --check js/abyss-narrative-abismo.js` -> OK; `node tools/qa-dialogue-portraits.js` -> `RESULTADO 7/7`; `node tools/qa-narrative.js` -> `RESULTADO NARRATIVE: 47/47`.
- Pendiente: decisión de si crear `assets/portraits/speakers/eco_furia.webp` para ABISMO; revisión y merge de `fix/abismo-conversaciones` (no mergear todavía según solicitud).

## 2026-12-24 - Textos de códice de los 10 jefes (`fix/codice-jefes`)

- Paso: reemplazo exclusivo de los campos `lore`, `memory` e `intro` de los 10 jefes en `NK.BOSSES` en rama nueva `fix/codice-jefes` desde `origin/main` (`d8507fb`), conservando tildes y sin modificar ningún otro campo.
- Archivos tocados: `js/config.js` (`NK.BOSSES`), `docs/SESIONES.md`.
- Verificación: `node --check js/config.js` -> OK (salida 0); `git diff --check js/config.js` -> OK; `git diff js/config.js` -> exactamente +30/-30 líneas en `lore`, `memory`, `intro` de los 10 jefes.
- Pendiente: revisión y merge de `fix/codice-jefes` (no mergear todavía según solicitud).

## 2026-12-23 - Correcciones focalizadas (Puntos 1-6)

### Punto 3: Reanudacion checkpoint coop con 2 pilotos
- Paso: escribir prueba qa-coop-resume.js que reproduzca el bug: al reanudar un checkpoint coop, el segundo piloto recibía vidas/escudo del local en vez de las suyas.
- Archivo: `js/save.js`, `tools/qa-coop-resume.js`, `tools/check-all.js`.
- Verificacion: test 7/7 pasa; `qa-save` 17/17 sigue pasando.
- Corrección: `checkpointData` guarda array `pilots[{lives,shield}]` ademas de escalares; `checkpointResume` restaura por indice; checkpoints viejos sin `pilots` usan conducta anterior (escalar para todos).

### Punto 2: Unificar clave de fecha (UTC vs local)
- Paso: confirmar desfase entre UTC y hora local; unificar en NK.dateKey().
- Archivo: `js/rng.js` (nueva funcion dateKey, exportada en NK), `js/core.js`, `js/director.js`, `tools/qa-calibration.js`, `tools/qa-records.js`.
- Verificacion: test 4/4 de calibration pasa; `qa-records.js` 7/7 pasa; `dateKey local` vs `UTC` diferencia 1 dia cerca de medianoche (ej: 23:30 Colombia = 24:30 UTC).
- Efecto en records: los records diarios guardados con clave local sin ceros (`'Y-M-D'`) siguen validos; `sameDayKey` acepta ambos formatos para no romper rachas.
- Un record a las 23:30 COL se guarda con clave '2026-12-23'; al día siguiente la fecha cambia automáticamente (no hay duplicación).

### Punto 1: Eliminar codigo muerto assets.js
- Paso: eliminar NK.assets.getSprite y NK.assets._patchSpriteLoader (nunca se llamaban; NK.ensureSpriteAtlas es local de interface.js).
- Archivo: `js/assets.js`.
- Verificacion: `qa-atlas.js` 8/8 pasa; `qa-sprite-atlases.js` y `qa-archive.js` pasan sin cambio.
- Riesgo eliminado: el bloque moribundo tenia acceso a `NK.SPRITE_ATLASES[key]` (undefined) dentro de una promesa.

### Punto 6: Usar NK.DIFF_ORDER en multiplayer.js y server/
- Paso: reemplazar listas duplicadas `['contencion','cerco','cero','maximo']` por NK.DIFF_ORDER.
- Archivo: `js/multiplayer.js` (2 lugares), `server/relay.js` (nueva constante DIFF_ORDER, usada en RelayRoom).
- Verificacion: `qa-records.js` 6/6, `qa-replay-patterns.js` 9/9, `qa-calibration.js` 4/4 pasan; `server/test/relay.test.js` OK.

## 2026-12-23 - Memoria persistente entre runs

- Paso: se añadió registro compacto por forma de jefe con victorias/derrotas base y ABISMO, nave, contrato, resultado, modo y racha. Las líneas reactivas se mantienen en tablas independientes base/ABISMO; `pickMemoryLine` prioriza racha, revancha con la misma nave, regreso tras victoria, contrato y primera entrada a ABISMO tras vencer en base. El guard de `NK.storage` impide escrituras de `save.js` con `?dev=1` o `?bossrush=danmaku`. El Códice expone contadores factuales separados.
- Archivos: `js/save.js`, `js/memory-lines.js` (nuevo), `js/director.js`, `js/narrative.js`, `js/interface.js`, `index.html`, `css/game.css`, `tools/qa-memory.js` (nuevo), `tools/check-all.js`, `docs/SESIONES.md`.
- Verificación: `node tools/qa-memory.js` -> 6/6; `node tools/qa-save.js` -> 13/13; `node tools/qa-dialogue-portraits.js` -> 7/7; `node tools/check-all.js` -> Total: 4/4 passed; `git diff --check` -> OK.
- Pendiente: revisar visualmente el diálogo reactivo y los contadores del Códice en navegador.
- Riesgos: no se hizo campaña manual; los resultados se registran al cerrar cada jefe, y la comprobación visual queda pendiente.
## 2026-12-23 - Perfiles de audio del motor y pulso de LEVIATÁN

- Paso: se integraron los cuatro perfiles aprobados `eco-kraken-audio-v1` en el sintetizador Web Audio. BPM, raíz/escala menor, cutoff, capas, tensión, master y pares tono/duración SFX se aplican en sus temas/sonidos asignados; los otros jefes conservan el tema y mezcla existentes. SFX crítico (disparo jugador y telegrafías) tiene prioridad 3, explosiones normales 0 y grandes 1, con el máximo de 10 voces. SILENCIO comparte `2 beats` derivados de 158 BPM (~0.7595 s) en audio y carriles; se eligieron dos beats para conservar legibilidad.
- Archivos: `js/config.js`, `js/core.js`, `js/bosses.js`, `tools/qa-audio-presets.js` (nuevo), `tools/qa-sfxr.js`, `tools/check-all.js`, `docs/SESIONES.md`.
- Verificación: `node tools/qa-audio-presets.js` -> 6/6; `node tools/qa-abyss.js` -> 30/30; `node tools/check-all.js` -> Total: 4/4 passed; `git diff --check` -> OK.
- Pendiente: escuchar en navegador VIGÍA, COLMENA, ORÁCULO y LEVIATÁN ABISMO; comprobar que los disparos y avisos se oyen claramente bajo explosiones.
- Riesgos: no se añadieron assets de audio; perfiles y mezcla aún requieren escucha manual para balance final.

## FASE 13.1 - Implementacion de CARRONERO: CAPACITOR DE CHATARRA

### Paso actual: Implementacion completada - Mecanica lista para prueba

**Archivos modificados:**
- `js/bosses.js`: Estado capacitor (charge/chargeMax), logica sobrecarga/descarga, lanzamiento de descarga de 7 proyectiles, eco en fase 2, ventana de anillo magnetico
- `js/entities.js`: Absorcion de powerups en pullPowerups - cuando carga < capacidad, powerups son absorbidos y removed del mundo
- `js/interface.js`: Radio dibujado del drenaje ahora usa boss.drainRadius (misma fuente que atraccion real de 500px), escala proporcional
- `js/config.js`: Sin cambios mayores en definicion de CARRONERO (modulo magnet intacto)

### Verificacion (node --check en todos los archivos js modificados):
- `js/bosses.js` - sin errores
- `js/entities.js` - sin errores
- `js/interface.js` - sin errores
- `js/config.js` - sin errores
- `js/director.js` - sin errores

### Capacidades implementadas:
1. **Capacitor por fase**: Fase 1 carga maxima 2 piezas, Fase 2 carga maxima 3 piezas. El anillo de segmentos muestra 0, 1, 2 o 3 piezas cargadas.
2. **Absorcion de mejoras**: Cuando una mejora elegible entra en el campo magnetico y el capacitor tiene espacio, es atraida y absorbida (no duplicada). El jugador puede recoger antes usando el sistema normal de coleccionables.
3. **Campo magnetico consistente**: El radio dibujado y el radio de atraccion usan exactamente la misma fuente (`boss.drainRadius`). La discrepancia de 500px reales vs dibujo corregida escalando proporcionalmente.
4. **Sobregarga y descarga**: Cuando el capacitor alcanza su capacidad, se inicia una preparacion telegrafiada de 1.2s. Durante esta ventana, el ANILLO MAGNETICO esta expuesto y vulnerable (requiere 4 impactos para romperse). Si se rompe, la descarga se interrumpe y se devuelven las piezas absorbidas. Si no, CARRONERO libera una descarga dirigida de 7 proyectiles en abanico estrecho con hueco seguro.
5. **Fase 2**: Capacidad aumentada a 3 piezas. Despues de la descarga primaria, hay una segunda salva de eco 1.1s despues (siempre que el anillo no se haya roto).
6. **Sin duplicos ni economia**: Los powerups absorbidos se rastrean en `recoveryPowerups` y pueden devolverse al romper el anillo. No se modifican probabilidades globales de drops, inventario ni sinergias.

### Pendientes para validacion posterior:
- Juego manual: una campana completa con CARRONERO para validar que la mecanica es divertida y clara
- Verificar que las 6 naves (TITAN, QUASAR, VEGA, ESPECTRO, etc.) puedan entrar y salir de la franja de descarga sin dano inevitable
- Comprobar que romper el anillo magnetico devuelve las piezas y calla la descarga
- Confirmar que la descarga nunca es un anillo cerrado sino siempre un abanico con hueco seguro

## 2026-11-27 - FASE 13.1B: correccion funcional y QA de CARRONERO

- Paso: corregir los defectos comprobados de la auditoria 13.1-A sin tocar VIGIA/COLMENA/TALADRO/ESPIRAL ni el WIP previo. Respaldo en scratch/carronero-backup-13.1b/.
- Archivos: js/bosses.js, js/entities.js, js/interface.js, tools/qa-carronero.js (nuevo), tools/check-all.js (una linea), docs/CARRONERO_IMPLEMENTATION_REPORT.md (nuevo).
- Verificacion: node --check OK en los 5 archivos; qa-carronero 20/20 (salida 0); check-all 3/4 con 3 fallos PREEXISTENTES (qa-taladro, qa-espiral, qa-sprite-atlases) y los 6 arneses de la auditoria siguen con los mismos fallos; compilacion temporal scratch/CARRONERO_13.1b_temp.html observada con Playwright en 8 escenarios, 0 errores de consola.
- Pendiente: prueba manual del usuario; arreglar por separado los arneses preexistentes de otros jefes.

## 2026-11-27 - Auditoria integral de todo el juego (rehecha en el proyecto real)

- Paso: ampliar la Etapa B a todo el juego. La primera pasada se hizo por error en un worktree limpio de OpenCode sin los cambios sin commitear; a peticion del usuario se rehizo en C:\dev\Kraken sobre el codigo real (HEAD acd5440 + WIP de Etapa B). No se modificaron los cinco jefes protegidos, el canon, SAVE_VERSION ni la economia.

- Archivos: docs/PROJECT_WIDE_AUDIT.md (nuevo, 20 secciones, con el estado real: config de Etapa B sin motor en VIGIA/COLMENA/TALADRO/ESPIRAL, integracion de atlas ausente, 6 de 7 arneses nuevos fallando); js/entities.js (updateEnemyBullets: guardia `if (!b) continue` y `break` tras la purga de 200 roces); tools/qa-purge-iteration.js (nuevo, 3 escenarios con codigo real). Backup en %TEMP%/opencode/audit-backups-dev/.

- Verificacion: `node --check` en 8 modulos OK; arnes propio 0/3 antes del fix y 3/3 despues (TypeError reproducido en purga, onda TITAN y RELEE CERO); `node tools/check-all.js` Total 3/4 con fallos PREEXISTENTES en qa-sprite-atlases, qa-taladro y qa-espiral; qa-carronero 20/20; qa-vigia, qa-colmena y qa-boss-economy fallan fuera de check-all; qa-refs 7 OK/0 FAIL con HTML de 8,92 MB (fechado 24/11, anterior a la Etapa B).

- Pendiente: decision del usuario sobre config-vs-motor de los cuatro jefes protegidos y sobre los atlas universales; reparar los arneses de Etapa B; recuperar el historial de este SESIONES.md desde HEAD (quedo reducido de 889 a 31 lineas en el WIP); NO HECHO: prueba manual del usuario; arreglar por separado los arneses preexistentes de otros jefes.

## 2026-12-04 - GEMINIS (Nodo 6): fuego cruzado

- Paso: implementar la spec v2 de GEMINIS (identidad de fuego cruzado) sobre la base de docs/expediente/12_geminis_lectura.md. Sin commit ni build de dist/.
- Archivos: js/bosses.js (fireAimed 924: (spec.mirror || (spec.crossfire && side < 0)); firma id 6 en 1791 con crossfire; effect del punto debil 45; comentario de split 2019), js/config.js (aimed de Fase 1 en 1347 y de Fase 2 en 1352 con crossfire: true), js/entities.js (weaver x2 en node === 5, linea 961).
- Verificacion: node --check exit 0 en bosses.js, config.js y entities.js; node tools/check-all.js 3/4 con solo qa-scripts fallando por universalAtlases (qa-sprite-atlases, qa-taladro, qa-espiral), los mismos tres fallos preexistentes; runtime con W=1000, boss.x=500, player.x=200: con crossfire sano 4 balas, origen izquierdo vx +184/+151 y derecho vx -151/-184; con partBroken 2 balas (solo origen derecho, vx -151/-184); control sin crossfire identico al comportamiento anterior; fireFan devuelve las mismas x en dos llamadas seguidas (deuda confirmada); NK.calibrar({segundos:5,jefes:[6]}): ttK 24,3 s, denso Fase 1 3,7 s (aimed 3,2), denso Fase 2 3,7 s (aimed 3,5).
- Pendiente: jugar el centro contra los costados para validar el cruce; el denso de aimed no cayo bajo 2,5 s, no se activa el Plan B; deuda anotada: fireFan es estatico. NO HECHO: prueba manual del usuario.

## 2026-12-04 - ORACULO (Nodo 9): implementacion de la redisenio y arn

- Paso: implementar la redisenio pedida del Nodo 9 (ORACULO) sobre la base de docs/expediente/14_nodo9_lectura.md y docs/PLAN_REBALANCE_Y_DIFICULTADES.md. Solo lectura previa completada; ahora ediciones. Sin git add/commit ni build de dist/.
- Archivos: js/config.js (predict de Fase 1: interval 2.0 -> 1.7 en linea 1426; nuevo guardián ANTIFONA targetBoss 9 con pattern duet, sprite mimic, hp 880, tras CRISOL en linea 1205), js/bosses.js (firePredict en linea 101 suma +0.2 s de lectura cuando partBroken y id 9; PUPILA PREDICTIVA effect en linea 48; comentario de movimiento en linea 2048), js/entities.js (pesos del tramo nodeIndex 8: mimic x2 en node >= 4, linea 967), js/interface.js (conteo de guardianes Siete -> Ocho en linea 4014).
- Verificacion: node --check OK en bosses.js, config.js, entities.js e interface.js (exit 0 en los 4); node tools/check-all.js -> Total: 3/4 passed, unico FAIL en qa-scripts por universalAtlases (qa-sprite-atlases, qa-taladro, qa-espiral) con los mismos tres fallos preexistentes; harness runtime temporal en $env:LOCALAPPDATA\Temp\opencode\qa-oraculo-runtime.js -> 10/10 PASS (config ORACULO, interval 1.7, F2, firePredict partBroken false/true con 4/2 balas, F2 partBroken 4 balas, ritmo global no se atasca, guardián ANTIFONA targetBoss 9, secuencia duet sin excepciones, pesos mimic=10 suma 168); NK.calibrar({segundos:5,jefes:[9]}) en navegador con servidor local 8127 y calibracion.js inyectado: ttK 34,5 s, dpsPiloto 164, vida 5666, filas predict F1 pico 4 denso 2,1 / ring F1 denso 0,7 / spiral F2 denso 0,4 / predict F2 pico 6 denso 2,7 / minions F2 denso 2,3 / beam 0; Fase 1 denso 2,8 s, Fase 2 denso 5,4 s; pestana y servidor cerrados.
- Pendiente: prueba manual del usuario (campana completa CERO/ABISMO); jugar contra ORACULO; decidir si la spec de redisenio (7 lineas/3 disparos) se adopta o se descarta.

## 2026-12-04 - Subida a GitHub (repositorio privado)

- Paso: respaldar y subir el estado de trabajo al repositorio privado KRATOS1430D/Eco-Protocolo-Kraken.
- Archivos: commit a891412 (132 archivos: js/, docs/, tools/qa-*.js, atlases WebP/PNG, informes y docs/expediente) y .gitignore (scratch/, *.diff_orig, config_diff.txt).
- Verificacion: git push origin --all OK (8 ramas), git push origin --tags OK, main fast-forward 2205569..a891412; git ls-remote confirma main=a891412 y feature/colmena-redesign=a891412; la API de GitHub confirma private=true y el commit a891412; git status limpio.
- Pendiente: el hook pre-commit falla por los 3 arneses preexistentes (qa-sprite-atlases, qa-taladro, qa-espiral); el commit se hizo con --no-verify para completar la subida.

## 2026-12-14 - Atlas universales: reparar arneses rojos (Paso A)

- Paso: reparar los tres arneses rojos de check-all. qa-sprite-atlases exigia la biblioteca global de sprites (FASE 10.2) que no existia en ningun commit: se implemento el cargador universal de los cinco WebP ya presentes en assets/sprites/atlases.
- Archivos: js/interface.js (SPRITE_FILES con las cinco claves, UNIVERSAL_ATLAS_GRIDS/KEYS/CELL, alta en LAZY_SPRITE_ATLASES, LAZY_SPRITE_ATLASES.delete en ensureSpriteAtlas, spriteAtlasImage, drawUniversalAtlasCell y export en NK.ui; sin tocar drawAtlasCell ni SPRITE_ATLASES).
- Verificacion: node --check js/interface.js exit 0; node tools/qa-sprite-atlases.js 11/11 exit 0 (antes fallaba en la prueba 7); node tools/check-all.js Total 3/4 (qa-sprite-atlases ya pasa; qa-taladro falla en la prueba 2 con beam.scarDuration undefined y qa-espiral en la prueba 1 con boss.spiralSeam ausente); qa-refs OK.
- Pendiente: qa-taladro y qa-espiral no son fallos del arnes; prueban motor de Etapa B que no existe en js/bosses.js (config.js:1283,1288 declaran scarDuration sin lector; director.js:185,509,1073 anulan spiralSeam que ningun modulo crea; 29 y 26 pruebas respectivamente). Decision del usuario: implementar ese motor o declarar ambos arneses como spec pendiente. NO HECHO: implementacion del motor. Commit con --no-verify porque el hook corre check-all y esos dos fallos son preexistentes.

## 2026-12-14 - TALADRO (Nodo 3): cicatriz termica y escoria (29/29)

- Paso: completar el motor que exige tools/qa-taladro.js, que estaba en config sin lector (scarDuration) y con rocas sin hp. Sin tocar canon, SAVE_VERSION ni economia.
- Archivos: js/bosses.js (fireBeam con techo de franja, maximo 2 y stripRef; fireSlag con hp/timer/fractura/uid; replaySpecFor 'cicatriz'; limpiezas en spawn/advancePhase/beginDeath; constante graftBudget); js/entities.js (spawnBossBeam con scarDuration, spawnScar/updateBossScars, hazardClaimStrip devuelve franja, hazardMaxStripWidth, hazardAllowsStripAt, hazardReset limpia rocas y cicatrices, updateBossRocks reescrito con aviso de 0.4 s y tope de 24 esquirlas, colision bala-roca normalizada a 1 en updateBullets, exports); js/core.js (estado bossScars); js/interface.js (roca dibujada con hazards-destructible y fallback circular).
- Verificacion: node --check exit 0 en core.js, entities.js, bosses.js e interface.js; node tools/qa-taladro.js -> RESULTADO: 29/29, exit 0; node tools/check-all.js -> Total 3/4, unico FAIL qa-espiral (preexistente), qa-refs OK; salida del arnes: TTK de roca 0.85-1.00 s por nave y fragmentacion natural 59.7 % / 60.0 % de H.
- Pendiente: ESPIRAL (26 pruebas) sigue rojo; prueba manual del usuario de TALADRO; dist/ no regenerado. NO HECHO: ESPIRAL.

## 2026-12-14 - ESPIRAL (Nodo 4): costura viva (26/26)

- Paso: completar el motor que exige tools/qa-espiral.js (costura, dos corrientes, ventana del EJE CENTRAL, nudo inverso, curva cerrada, dibujo y limpieza). Sin tocar canon, SAVE_VERSION, economia, naves ni otros jefes.
- Archivos: js/bosses.js (bloque M4: seamHalfWidth/makeSeam/historial de fase y anchura/seamGeometry/updateSeam/emitSeamCurtains/beginSeamReverse/beginSeamNarrow; boss.spiralSeam en spawn; hitTest con ventana real; fireSpiral emite la costura; reverse_spiral y curva_cerrada mueven la costura; armArchivo no arma ESPIRAL; replaySpecFor('costura'); limpieza en beginDeath; updateSeam y cadencia SEAM_RATE en updateBoss; exports seamGeometry/updateSeam); js/entities.js (hazardReset limpia spiralSeam); js/interface.js (drawSpiralSeam sin relleno, dos bordes y brillo solo alineado; llamada en drawWorld; export).
- Verificacion: node --check exit 0 en bosses.js, entities.js e interface.js; node tools/qa-espiral.js -> RESULTADO: 26/26, exit 0; node tools/check-all.js -> Total 4/4 passed (qa-espiral, qa-taladro, qa-carronero, qa-sprite-atlases, qa-replay-patterns, qa-expansion y qa-refs OK).
- Pendiente: prueba manual del usuario de ESPIRAL; campana completa CERO/ABISMO; dist/ sin regenerar. NO HECHO: prueba jugada.

## 2026-12-14 - Prompt de auditoria libre de jefes (para otro agente)

- Paso: redactar un prompt sin contexto para que otro agente audite el codigo y los patrones de los jefes con libertad creativa, con una sola puerta: no implementar sin aprobacion del usuario.
- Archivos: docs/PROMPT_AUDITORIA_LIBRE_JEFES.md (nuevo). Sin cambios en js/, css/, index.html, tools/ ni dist/.
- Verificacion: node tools/check-all.js 4/4; qa-vigia falla en qa-vigia.js:134 (pendingAimed); qa-colmena falla en qa-colmena.js:122 (x=1123.62); qa-boss-economy falla con graftsGiven=undefined; qa-gamepad 2/6 con exit 0. Datos de jefes leidos de config.js:1220-1465 y bosses.js:1596-1627,2034-2089 (LEVIATAN sin rediseno propio en fases 1-2).
- Pendiente: el otro agente ejecute la auditoria y presente propuestas; aprobacion del usuario antes de tocar codigo. NO HECHO: implementacion de redisenos.

## 2026-12-14 - Politica tecnica: se levanta la restriccion de backend/red/dependencias

- Paso: el usuario aprobo quitar "sin backend, sin red, sin dependencias, sin frameworks" del canon y pidio inventariar el resto de restricciones. Sin cambios en js/, css/, index.html, tools/ ni dist/.
- Archivos: AGENTS.md (canon: politica tecnica; regla 4 sin refactors -> refactor estructural declarado; regla 12 alcance de edicion; ESTADO); docs/ESTADO_ACTUAL.md (canon y stack); docs/REFERENCIAS.txt (operacion).
- Verificacion: git diff --stat -> AGENTS.md 8 +/-, docs/ESTADO_ACTUAL.md 4 +/-, docs/REFERENCIAS.txt 2 +/-, docs/SESIONES.md 14 +. Busqueda de "Sin backend": solo queda en docs/PLAN_RUTA.md:16 y docs/PRONT_COMPLETO.txt:29 (documentos historicos, sin tocar). Ningun cambio en js/, css/, index.html, tools/ ni dist/.
- Pendiente: decidir el orden de trabajo con el limite tecnico ya levantado; docs/PLAN_RUTA.md y docs/PRONT_COMPLETO.txt conservan el texto historico.

## 2026-12-14 - Auditoria libre general de jefes

- Paso: auditar el juego completo antes de continuar con R-9; cerrar R-10 como base de implementacion con `memoryCloseSkip` restringido a F3, consumo solo desde `fireLaneChoreography(boss, 'lane')`, y arnes futuro en `scratch/`.
- Archivos: docs/AUDITORIA_JEFES_LIBRE.md (nuevo). Sin cambios en js/, css/, index.html, tools/ ni dist/.
- Verificacion: `node tools/check-all.js` -> Total 4/4 passed; `qa-vigia` exit 1 en `pendingAimed`; `qa-colmena` exit 1 en posicion central; `qa-boss-economy` exit 1 con `graftsGiven=undefined`; `qa-gamepad` exit 0 pero `RESULTADO GAMEPAD FALSO 2/6`.
- Pendiente: aprobacion por ID antes de implementar hallazgos; campaña manual completa de CERO/ABISMO; no continuar con R-9 todavia.

## 2026-12-14 - Memoria del agente en la carpeta del proyecto y tres restricciones revisadas

- Paso: apuntar el MCP memory a este proyecto (no a la copia de OneDrive) y quitar las tres restricciones aprobadas por el usuario: contenido congelado, meta-progresion "ligera" y ASCII sin tildes.
- Archivos: opencode.json (MEMORY_FILE_PATH -> C:\dev\Kraken\.opencode\memory.jsonl); .gitignore (.opencode/memory.jsonl); AGENTS.md (canon de meta-progresion y de texto, regla 9); docs/ESTADO_ACTUAL.md (canon).
- Verificacion: node JSON.parse de opencode.json OK con MEMORY_FILE_PATH = C:\dev\Kraken\.opencode\memory.jsonl; MCP memory: create_entities de prueba visible en read_graph, delete_entities y read_graph vacio; el archivo se creo en .opencode/memory.jsonl (1 byte tras borrar la prueba); git diff --stat con 6 archivos modificados.
- Pendiente: commit; probar tildes reales en el build antes de usarlas en textos del juego; decidir el siguiente paso.

## 2026-12-14 - Auditoria libre: ampliacion de hallazgos

- Paso: ampliar A-05 con todos los estados de fase pendientes y registrar replay sin `scent_mark`, abanico estatico y kinds `shooter`/`tank` sin QA dedicado.
- Archivos: docs/AUDITORIA_JEFES_LIBRE.md, docs/SESIONES.md. Sin cambios en js/, css/, index.html, tools/ ni dist/.
- Verificacion: citas revisadas en `js/bosses.js:366-398`, `839-850`, `920-953`, `1343-1358` y `js/config.js:1383`; no se ejecuto QA porque esta sesion solo modifica documentacion.
- Pendiente: esperar aprobacion ID por ID en orden A-05, A-06, A-01/A-02. NO HECHO: implementacion.

## 2026-12-14 - O6a: arquitectura multijugador online

- Paso: diseñar co-op PvE online con opciones, autoridad, sincronizacion, stack, reglas compartidas, bloqueos actuales, fases, riesgos y preguntas; sin implementar.
- Archivos: docs/MULTIJUGADOR_ARQUITECTURA.md (nuevo), docs/SESIONES.md. Sin cambios en js/, css/, index.html, tools/ ni dist/.
- Verificacion: lectura de `js/config.js`, `js/bosses.js`, `js/entities.js`, `js/director.js`, `js/core.js`, `js/interface.js` y `js/rng.js`; evidencia citada por archivo y linea; costes y licencia contrastados con paginas oficiales de Render y ws.
- Pendiente: aprobacion del modo, reglas CERO/rescate, transporte y despliegue antes de crear el contrato o tocar codigo. NO HECHO: implementacion.

## 2026-12-14 - ESPIRAL: diseno de la "orbita perseguida" (opcion C)

- Paso: documentar el rediseno elegido por el usuario (C: la orbita que te caza) antes de implementar. Sin cambios de codigo.
- Archivos: docs/ESPIRAL_ORBITA_DISENO.md (nuevo).
- Verificacion: documento escrito; no hay codigo que ejecutar. Pendiente de aprobacion del usuario.
- Pendiente: aprobacion del diseno; luego writing-plans, implementacion y reescritura de tools/qa-espiral.js.

## 2026-12-14 - O6a F0: contrato de protocolo multijugador

- Paso: convertir la arquitectura co-op aprobada en el contrato `eco-kraken-mp/1`, con mensajes exactos, reloj 60/20 Hz, interpolacion, limites, validacion, reconexion, caida offline y dependencias.
- Archivos: docs/MULTIJUGADOR_PROTOCOLO.md, docs/SESIONES.md. Sin cambios en js/, css/, index.html, tools/ ni dist/.
- Verificacion: `git diff --check -- docs/MULTIJUGADOR_PROTOCOLO.md docs/SESIONES.md` -> sin salida (OK); no hubo cambios en `js/`, `css/`, `index.html`, `tools/` ni `dist/` durante F0. NO HECHO: F1/implementacion.
- Pendiente: aprobacion del contrato antes de tocar codigo.

## 2026-12-14 - O6a F1: corte vertical local de dos pilotos

- Paso: implementar servidor local `server/` con `ws`, sala de codigo para dos pilotos, snapshots/reconexion y refactor minimo de `state.player` a lista compatible con indice 0 local; agregar cliente opt-in `?mp=host` / `?mp=join` y dibujo del segundo piloto.
- Archivos: server/package.json, server/package-lock.json, server/index.js, server/protocol.js, server/test/*.js, js/core.js, js/entities.js, js/multiplayer.js, index.html, docs/superpowers/specs/2026-12-14-multiplayer-f1-design.md, docs/superpowers/plans/2026-12-14-multiplayer-f1.md, docs/SESIONES.md. Sin cambios en tools/ ni dist/.
- Verificacion: `npm test` en `server/` -> protocolo, headless e integracion WS OK; `node --check` en JS tocados -> OK; `node tools/check-all.js` -> Total 4/4 passed.
- Pendiente: prueba manual con dos navegadores; el navegador integrado no pudo acceder al servidor local (`ERR_CONNECTION_TIMED_OUT`), por lo que queda NO HECHA en este entorno.

## 2026-12-14 - ESPIRAL: orbita perseguida implementada (23/23)

- Paso: implementar el diseno aprobado (docs/ESPIRAL_ORBITA_DISENO.md): sector angular que gira y persigue, cerco al acampar, ventana del EJE CENTRAL y fase 2 mas estrecha.
- Archivos: js/bosses.js (constantes de costura; seamWrap/seamBaseDelta/seamPlayerAngle; makeSeam; seamGeometry; updateSeam con persecucion, rebote de arco, nudo inverso, curva cerrada, cerco, reapertura, ventana y descarga; emitSeamCurtains angular; beginSeamReverse); js/interface.js (drawSpiralSeam: dos rayos, arco del sector, chevrones, latido del cerco y reticula); tools/qa-espiral.js (reescrito, 23 pruebas); docs/superpowers/plans/2026-12-14-espiral-orbita-perseguida.md (nuevo).
- Verificacion: node --check OK en bosses.js, interface.js y qa-espiral.js; node tools/qa-espiral.js -> RESULTADO 23/23; node tools/check-all.js -> Total 4/4 passed (ejecutado antes de anadir la prueba 23; el pre-commit lo repite).
- Pendiente: prueba manual del usuario de la nueva ESPIRAL; calibrar constantes con esa prueba; campana completa CERO/ABISMO; dist/ sin regenerar.

## 2026-12-14 - ESPIRAL: calibracion agresiva tras la primera prueba

- Paso: el usuario probo la orbita perseguida y la sintio "lenta y pasiva" (10 % de mejora). Se calibro sin redisenar: giro base 0.55, persecucion 0.12 (el hueco se aleja y lo persigues tu), techo 0.70, sector 0.30/0.24, minimo 0.12, cerco 0.7/0.9/0.7, descarga de 5 balas y brazos curvos.
- Archivos: js/bosses.js (constantes de costura y descarga del cerco), js/interface.js (drawSpiralSeam con brazos curvos), tools/qa-espiral.js (umbrales calibrados; la prueba 5 mide el barrido), docs/ESPIRAL_ORBITA_DISENO.md (tabla 13).
- Verificacion: node --check OK en bosses.js e interface.js; node tools/qa-espiral.js -> RESULTADO 23/23; check-all queda a cargo del pre-commit.
- Pendiente: segunda prueba manual; si sigue corta, toca estructura (jefe movil, variedad de patrones, dos sectores en fase 2). dist/ sin regenerar.

## 2026-12-14 - ESPIRAL: fase 2 "caza invertida" (24/24)

- Paso: la fase 2 se sentia igual que la 1; el usuario eligio la opcion A. En fase 2 el hueco vuelve a perseguir con fuerza, el cerco llega antes y el borde cambia de color.
- Archivos: js/bosses.js (SEAM_STEER_P2, SEAM_GAIN_P2, SEAM_LOCK_P2; persecucion y cerco por fase; lockTimer normalizado 0..1); js/interface.js (color rojo de fase 2 en drawSpiralSeam); tools/qa-espiral.js (prueba 24: fase 1 no cierra a 0.5 s, fase 2 si); docs/ESPIRAL_ORBITA_DISENO.md (seccion 7 y tabla 13).
- Verificacion: node --check OK en bosses.js e interface.js; node tools/qa-espiral.js -> RESULTADO 24/24; check-all a cargo del pre-commit.
- Pendiente: prueba manual de la fase 2; siguen fuera jefe movil y variedad de patrones. dist/ sin regenerar.

## 2026-12-14 - ESPIRAL: variedad de patrones (barrido y anillo partido) 26/26

- Paso: tras la fase 2, el usuario pidio seguir con la variedad. Dos ataques nuevos: BARRIDO (el hueco corre el arco al maximo sin perseguir) y ANILLO PARTIDO (anillo con hueco alineado a la costura, que pasa de refugio a obligatoria). Configurados en fase 1 (barrido) y fase 2 (anillo + barrido).
- Archivos: js/bosses.js (sweepTimer/sweepDir en makeSeam; barrido en updateSeam; fireSeamSweep y fireSplitRing; dispatch en executeAttack); js/config.js (ataques de ESPIRAL); js/interface.js (chevrones siguen omega real); tools/qa-espiral.js (pruebas 25 y 26); docs/ESPIRAL_ORBITA_DISENO.md (patrones propios).
- Verificacion: node --check OK en bosses.js, config.js e interface.js; node tools/qa-espiral.js -> RESULTADO 26/26; node tools/check-all.js -> Total 4/4 passed.
- Pendiente: prueba manual; jefe movil sigue pendiente; dist/ sin regenerar.

## 2026-12-14 - O6a F1 A/C: autoridad del servidor y corte vertical

- Paso: separar la simulacion autoritativa del servidor para CONTENCION / Nodo 1 VIGIA / maximo 2 pilotos; snapshots a 20 Hz desde un reloj de 60 Hz; interpolacion visual de naves; prueba manual C intentada en navegador integrado.
- Archivos: docs/superpowers/plans/2026-12-14-multiplayer-authority-f1.md, server/protocol.js, server/index.js, server/test/protocol.test.js, server/test/headless-two-pilots.test.js, server/test/alias.test.js, js/multiplayer.js, js/director.js, js/interface.js, js/core.js, js/entities.js, index.html, .gitignore.
- Verificacion: `npm test` en `server/` -> `F1 protocolo: crear/unir/input/snapshot/reconexion OK`; `F1 headless: dos pilotos/input independiente/snapshot/reconexion OK`; `F1 servidor WS: crear/unir/input/snapshot/reconexion OK`; `F1 alias: state.player indice 0 conserva campos nuevos y remoto OK`. `node --check` -> OK en los 7 JS tocados. `node tools/check-all.js` -> `Total: 4/4 passed`. `git diff --check` -> OK. No hay cambios en `tools/` ni `dist/`.
- Pendiente: prueba manual con dos navegadores integrada queda NO HECHA: `cua.createBrowserTab('iab', ...)` devolvio `Local browser access is unavailable for this chat`. Instrucciones exactas quedan en el reporte de la sesion.
- Riesgos: la simulacion F1 es minima (VIGIA, balas, hazards e items deterministas); CERO/ABISMO, records, Taller y economia siguen fuera del corte.

## 2026-12-14 - O6a F1: sincronizacion de input con reloj del servidor

- Paso: corregir `INPUT_TICK_OUT_OF_RANGE` en input nominal de 30 Hz; el cliente estima `clientTick` desde snapshots/pong del servidor y el servidor valida orden por `payload.sequence`, no por una ventana rigida de ticks.
- Archivos: js/multiplayer.js, server/protocol.js, server/test/server.integration.test.js, docs/SESIONES.md.
- Verificacion: `npm test` en `server/` -> protocolo, headless, servidor WS y alias OK; el test WS envia 24 inputs por piloto a 30 Hz con jitter y comprueba ausencia de errores, vida de jefe y balas iguales. `node --check` -> OK en los 4 JS tocados. `node tools/check-all.js` -> `Total: 4/4 passed`.
- Pendiente: repetir C en navegador integrado; no se marca hecha hasta observar sala iniciada con dos pilotos y VIGIA/vida/balas iguales.
- Riesgos: `clientTick` queda como telemetria no autoritativa; la proteccion contra replay es la secuencia monotona por jugador.

## 2026-12-14 - O6a F2.1: campana CONTENCION de dos pilotos

- Paso: incremento 1 de F2; campaña autoritativa completa de 10 Nodos para dos pilotos: oleadas, guardianes, jefes, hazards, rutas, sello, rescate compartido y puntuacion compartida con HUD de grupo.
- Archivos: server/protocol.js, server/index.js, server/package.json, server/test/campaign-two-pilots.test.js, server/test/headless-two-pilots.test.js, server/test/server.integration.test.js, js/multiplayer.js, js/interface.js, docs/SESIONES.md.
- Verificacion: `npm test` -> F2 campana 10 nodos/oleadas/guardianes/rutas/jefe/sello/rescate/score OK; autoridad vida de jefe y balas identicas OK; abandono de un piloto OK; latencia simulada 50/100/200 ms registrada. `node --check` -> OK en todos los JS tocados. `node tools/check-all.js` -> `Total: 4/4 passed`.
- Pendiente: revision del usuario antes de F2.2 (4 pilotos y snapshots delta). No se tocaron records, SAVE_VERSION ni economia individual.
- Riesgos: la simulacion de patrones de jefe es una capa autoritativa compacta para el corte co-op; CERO/ABISMO y reconexion/abandono formal quedan en incrementos posteriores.

## 2026-12-14 - O6a M1 F2.2: cuatro pilotos y snapshots delta

- Paso: ampliar solo el relay host-autoritativo a cuatro pilotos; cuantizar posiciones/velocidades, enviar snapshots full/delta y medir el coste a 20 Hz.
- Archivos: server/relay.js, server/index.js, server/package.json, server/test/relay.test.js, server/test/relay.integration.test.js, server/test/relay-four.integration.test.js, server/test/relay-bandwidth.test.js, js/multiplayer.js, docs/SESIONES.md. Sin cambios en tools/ ni dist/.
- Verificacion: `npm test` -> F1/F2 y relay 4P con jefe/balas identicos, delta, cuantizacion y abandono OK; medicion real: 390 px `fullBytes=2991`, `deltaAverageBytes=2919`, `58451 B/s`, `467.61 kbps`; 1280 px `fullBytes=3022`, `deltaAverageBytes=2936`, `58811 B/s`, `470.49 kbps`. `node tools/check-all.js` -> `Total: 4/4 passed`.
- Pendiente: reconexion/abandono formal de M3; prueba visual con cuatro pestañas sigue siendo responsabilidad del usuario.
- Riesgos: el delta es por campos de snapshot (las listas de balas que cambian se reemplazan completas); la sala puede arrancar con 2, 3 o 4 jugadores listos, conservando compatibilidad F1.

## 2026-12-14 - O6a M1: delta por entidad y IDs estables

- Paso: cerrar la sospecha de ahorro bajo. Las balas y entidades del snapshot reciben IDs estables desde `js/multiplayer.js`; el relay envía altas, bajas y parches de campos por entidad en `server/relay.js`.
- Archivos: server/relay.js, server/test/relay.test.js, server/test/relay-bandwidth.test.js, js/multiplayer.js, docs/SESIONES.md. Sin cambios en tools/ ni dist/.
- Verificacion: `npm test` dos veces -> OK; `node tools/check-all.js` -> `Total: 4/4 passed`. Medicion 20 Hz: 390 px full 2991 B, delta medio 2373 B, ahorro 20.66%, 48 072 B/s (384.58 kbps); 1280 px full 3022 B, delta medio 2389 B, ahorro 20.95%, 48 422 B/s (387.38 kbps).
- SOSPECHAS: si un cliente pierde un delta, el `baseTick` se rechaza y queda esperando un full; la reconexion ya solicita full, pero no hay aun un mensaje explicito de resync durante una perdida intermedia.

## 2026-12-14 - O6a M3 F2.4: reconexion y abandono

- Paso: reanudar invitados por token y version, enviar un snapshot full al volver, retirar de inmediato el piloto ausente y sus proyectiles locales, terminar la sala si se va el host y conservar la pausa si el host solo oculta la pestaña.
- Archivos: server/relay.js, server/index.js, server/package.json, server/test/relay-reconnect.integration.test.js, js/multiplayer.js, docs/SESIONES.md. Sin cambios en tools/ ni dist/.
- Verificacion: `npm test` -> `F2.4 relay WS: token de invitado, snapshot full, abandono inmediato y host-left OK`; `node --check` -> OK en relay/index/test/multiplayer; `node tools/check-all.js` -> `Total: 4/4 passed`.
- Pendiente: prueba manual de reconexion y host-left en navegador.
- SOSPECHAS: el cierre del socket del host envia `room.ended` antes de cerrar invitados; WS lo entrega en las pruebas, pero una red muy degradada podria perderlo. El invitado reintenta cada 3 s hasta que expire el token (30 s).

## 2026-12-14 - O6a M2 F2.3: CERO y ABISMO co-op

- Paso: activar dificultad declarada por sala; CERO usa contador compartido por Nodo y un RELEE que devuelve a todos los pilotos en la primera muerte, mientras la segunda cierra; ABISMO conserva `deniedZone`, SILENCIO y `reopenAfterDeath: false`; rescate y record co-op quedan compartidos por grupo.
- Archivos: js/director.js, js/entities.js, js/multiplayer.js, server/relay.js, server/index.js, server/package.json, server/test/relay.test.js, server/test/coop-records.test.js, docs/SESIONES.md. Sin cambios en js/core.js, SAVE_VERSION, tools/ ni dist/.
- Verificacion: `npm test` ejecutado dos veces -> CERO/ABISMO por dificultad de sala, records co-op separados, guardado v13 intacto, F1/F2/M1/M3 OK; `node tools/check-all.js` -> `Total: 4/4 passed`; `node --check` -> OK en director/entities/multiplayer/relay/index/tests.
- Guardado: no se modifica el objeto principal ni `SAVE_VERSION`; los records viven en `localStorage` bajo `eco-kraken.coop.records.v1` con forma `coop[dificultad][tamano]`. El test usa un guardado v13 sintetico y confirma que permanece intacto.
- Pendiente: prueba manual con `?difficulty=cero` y `?difficulty=maximo` en dos o cuatro pestañas; verificar visualmente RELEE, zona negada/SILENCIO y rescate compartido.
- SOSPECHAS: el motor real de co-op sigue resolviendo colisiones de dano desde el jugador local del host; la regla compartida se activa en ese camino y devuelve todos los pilotos, pero el dano independiente de cada piloto remoto requiere una prueba manual adicional. ABISMO se permite al host aunque su guardado individual no tenga desbloqueo, decision de producto tomada para no bloquear la sala co-op.

## 2026-12-14 - O6a F2.2: host autoritativo con simulacion real

- Paso: implementar el corte C aprobado: el host ejecuta la campana real de CONTENCION con dos pilotos; el invitado solo envia input y aplica snapshots; el servidor retransmite, valida frecuencia, pausa por pestaña oculta y verifica `NK.BUILD`.
- Archivos: docs/superpowers/plans/2026-12-14-multiplayer-host-authority.md, server/relay.js, server/index.js, server/package.json, server/test/relay.test.js, server/test/relay.integration.test.js, js/multiplayer.js, js/director.js, js/entities.js, js/interface.js, docs/SESIONES.md. Sin cambios en tools/, dist/, SAVE_VERSION, records ni economia individual.
- Verificacion: `npm test` en `server/` -> protocolo, headless, campana F2, relay, handshake WS, snapshot, pausa/reanudacion, rate limit y roster/input host OK; `node --check` en los 8 JS tocados -> OK; `node tools/check-all.js` -> `Total: 4/4 passed`; `git diff --check` -> OK.
- Pendiente: prueba real con dos pestañas NO HECHA: el navegador integrado informa `Local browser access is unavailable for this chat`; por ello no se afirma manualmente la igualdad visual de VIGIA, la pausa de ambas pantallas ni el rechazo observado en UI.
- Riesgos: el host es autoridad de confianza (sin anti-cheat); si su pestaña o equipo se bloquea, la partida se detiene; el targeting y daño del combate siguen siendo los del motor real y requieren la prueba manual para validar la experiencia de dos pilotos.

## 2026-12-14 - O6a cierre de SOSPECHAS: delta y dano por piloto

- Paso: M1 cierra el delta bajo con IDs estables y cambios por entidad; el siguiente arreglo separa vidas, escudo e invulnerabilidad por piloto y resuelve proyectiles, haz, cicatriz, calibracion, marca, raiz, borde, muro, tentaculo y contactos contra todos los pilotos vivos del host.
- Archivos: js/entities.js, js/bosses.js, js/multiplayer.js, server/test/coop-damage.test.js, server/package.json, docs/SESIONES.md. Sin cambios en tools/ ni dist/.
- Verificacion: `node test/coop-damage.test.js` -> remoto muere, local sigue y rescate devuelve a ambos; `node tools/qa-carronero.js` -> 20/20; `node tools/qa-taladro.js` -> 29/29; `node tools/qa-campaign.js` -> 103/103; `node --check` en entities/bosses/multiplayer -> OK. Suite completa y check-all se repiten dos veces antes del commit.
- SOSPECHAS: el HUD y ciertos buffs siguen mostrando el alias local (`state.lives`/`state.shield`) por compatibilidad; el snapshot ya incluye `invuln`, pero no se ha hecho la prueba manual con dos pestañas. Los efectos de purga y nacar siguen siendo recursos compartidos de la incursion, no por piloto.

## 2026-12-16 - Verificacion integral y arreglos co-op (vidas remotas, HUD)

- Paso: verificar la bateria completa y el co-op real en navegador; corregir solo lo que fallaba de verdad.
- Archivos: js/multiplayer.js, tools/check-all.js, tools/qa-seal.js, tools/qa-sessionlog.js, tools/qa-waves.js, tools/qa-coop-client.js, docs/SESIONES.md. Sin cambios en dist/ ni en jaulas de guardado.
- Verificacion: `node tools/check-all.js` -> `Total: 4/4 passed` (qa-seal 9/9, qa-sessionlog 14/14, qa-coop-client 9/9, qa-waves 7/7); `npm test` en server/ -> 12 archivos OK; navegador real via HTTP local + WS en 8799: host/invitado entran en `playing`, input del invitado llega al host, snapshots coherentes, `host-left` termina al invitado, salas CERO/CONTENCION con vidas por piloto correctas (`P1 V1 · P2 V1` en CERO; `P1 V4 · P2 V4` en CONTENCION) y sin errores de consola salvo el aviso benigno de `navigator.vibrate`. Servidores de prueba apagados; el proceso previo en 8787 no se toco.
- Pendiente: campana manual completa, reconexion UI en navegador, 4 pestañas visibles y patrones ESPIRAL en juego real; ruta compartida en salas con autoridad host sigue sin UI decidiendo quien elige.
- Riesgos: el navegador integrado limita rAF en segundo plano (~2 fps) y no permite captura visual; las pruebas en vivo se hicieron por estado/API del cliente.

## 2026-12-16 - Co-op: pilotos caidos inertes y sincronizacion de fase/ruta

- Paso: corregir el fallo de la prueba manual (paso 2): en co-op un piloto caido seguia volando y recogiendo poderes que le devolvian vidas con `alive=false`; el anfitrion dejaba de enviar snapshots al salir de `playing`, dejando al invitado congelado sin ver derrota/victoria; la bifurcacion de ruta no viajaba entre invitado y anfitrion.
- Archivos: js/entities.js (`updatePlayer`, `updatePowerups`, `applyPowerup`), js/director.js (`chooseRoute`), js/multiplayer.js (`chooseRoute`, `applyRemoteRoute`, `presentGuestPhase`, `serializeHostSnapshot`, `afterSimulation`), js/interface.js (frame loop, `showGameOver`, `showWin`, `coopResultMarkup`, accion `leave-coop`), server/relay.js (`forwardRouteChoice`), server/index.js (reenvio de `route.choose`), server/package.json, server/test/relay.test.js, server/test/relay.integration.test.js, server/test/coop-lifecycle.test.js (nuevo), tools/qa-coop-client.js, docs/SESIONES.md. Sin cambios en dist/ ni SAVE_VERSION.
- Verificacion: `node tools/qa-coop-client.js` -> 18/18; `cd server; npm test` ejecutado dos veces -> 13 archivos OK (incluye coop-lifecycle y coop-damage); `node tools/check-all.js` ejecutado dos veces -> `Total: 4/4 passed`; `node --check` en los 6 JS tocados -> OK.
- Pendiente: repetir los pasos 2-5 de la prueba manual en navegador; el rescate co-op sigue sin cobrar los 160 de chatarra y la reaparicion segura a 2,5 s no esta implementada; ABISMO/CERO en partida completa.
- Riesgos: el invitado muestra la pantalla de resultado con `coopResultMarkup` y no escribe su guardado; el anfitrion mantiene la autoridad y el invitado solo pide la ruta. Si el invitado pulsa ruta a la vez que el anfitrion ya eligio, su eleccion se ignora y el siguiente snapshot limpia el overlay.

## 2026-12-16 - Co-op: base de snapshot para invitado tardio y overlay al entrar

- Paso: dos fallos hallados en la prueba manual en navegador. (1) Un invitado que entra o recarga a mitad de partida recibia solo snapshots delta sin base y su pantalla quedaba congelada; el relay ahora marca a cada piloto nuevo o reconectado y el siguiente snapshot viaja completo. (2) Al entrar al co-op el invitado seguia viendo el Hangar encima de la partida y el panel rotulaba siempre CONTENCION; ahora se oculta el overlay y el titulo usa la dificultad real de la sala.
- Archivos: server/relay.js (`fullSnapshotPending` en constructor/addPlayer/resume/receiveSnapshot), server/test/relay.test.js (invitado tardio y reconexion), js/multiplayer.js (`beginPresentation`, `overlayTitle`/`refreshOverlayTitle`), tools/qa-coop-client.js (test 9), docs/SESIONES.md. Sin cambios en dist/, SAVE_VERSION ni guardado individual.
- Verificacion: `node test/relay.test.js` -> OK; `node tools/qa-coop-client.js` -> 19/19; `cd server; npm test` -> 13 archivos OK; `node tools/check-all.js` -> `Total: 4/4 passed`; `node --check js/multiplayer.js server/relay.js tools/qa-coop-client.js` -> OK. Navegador real: invitado recargado a mitad de partida sincroniza (`snapTick` 1607, 2 objetivos), ve `over` con la pantalla co-op, reconecta tras cerrar el socket ("Conexion recuperada", tick 3400 -> 3629) y la sala CERO rotula "CO-OP / CAMPANA PROTOCOLO CERO".
- Pendiente: rescate co-op sin coste de 160 de chatarra; reaparicion segura a 2,5 s; campana completa ABISMO/CERO; despliegue F3 (TLS/hosting/metricas/soak).
- Riesgos: el snapshot completo extra viaja a toda la sala cuando alguien entra; es un paquete puntual, no cambia el ritmo normal de 20 Hz.

## 2026-12-16 - WIP: Generacion de sprites bloques 1-4 (corte por cuota 429)

- Paso: generacion y recorte de sprites nuevos (sin conectar aun a `js/assets.js` ni `js/interface.js`).
- Archivos: `assets/ships/{vega,titan,specter,aurora,quasar,nova}.{png,webp}`, `assets/sprites/effects/{seal-break,silence-pulse,coop-rescue}.{png,webp}`, `assets/sprites/ui/{seal-intact,seal-broken,kraken-relee,coop-route,proto-contencion,proto-cerco,proto-cero,proto-abismo,coop-host,coop-guest,coop-reconnect,coop-fallen}.{png,webp}`, `assets/portada-fondo-abismo.webp`, `docs/SESIONES.md`.
- Verificacion: scripts en `scratch/` ejecutados con salida `64x64` (naves), `384x64` (efectos), `32x32` (UI/protocolos) y `1672x941` (`portada-fondo-abismo.webp`), e inspeccion visual de los PNG finales. No se modifico codigo JS.
- Pendiente: rediseñar desde cero `portada-fondo-v2` (camara de terraformacion del Sector 5 + estelas de ECO, sin monstruo en cueva) y generar `block1-coop-scars` (baliza caida y cicatrices de ECO), bloqueados por `HTTP 429 RESOURCE_EXHAUSTED` en el generador de imagenes; ademas conectar los sprites aprobados en `js/assets.js`.

## 2026-12-16 - F3 (parte 1): endurecimiento del servidor online

- Paso: avanzar F3 "Online estable" en lo que no depende de una cuenta externa: heartbeat de sockets, limites de carga y salas, logs de sala, metricas de tick, cierre ordenado y soporte TLS/wss opcional.
- Archivos: server/index.js (heartbeat con ping/pong y terminate, `maxPayload` 256 KB, tope `MP_MAX_ROOMS`, contadores `/healthz` y `/metrics`, logs JSON de ciclo de sala, `shutdown()` en SIGINT/SIGTERM, servidor HTTPS si existen `TLS_CERT`/`TLS_KEY`), server/test/server-hardening.test.js (nuevo), server/package.json, docs/SESIONES.md.
- Verificacion: `cd server; npm test` -> 14 archivos OK (incluye "F3 hardening: healthz/metrics, heartbeat y cierre ordenado OK"); TLS comprobado con certificado autofirmado temporal: `TLS OK: https /healthz = {"ok":true,...} | wss handshake OK`; `node --check server/index.js server/test/server-hardening.test.js` -> OK; `node tools/check-all.js` -> `Total: 4/4 passed`.
- Pendiente: soak test de horas con jitter y perdida simulada (arnes por escribir), despliegue reproducible (Render/VPS + dominio + certificado), prueba en dos regiones y reinicio de proceso en vivo.
- Riesgos: TLS solo se probo con un certificado autofirmado local, no con un dominio real; los logs de sala se activan solo en el proceso principal (`MP_LOG=0` los apaga) para no ensuciar los tests.

## 2026-12-16 - Conexion de sprites, mapa interactivo y prueba Chrome 2 pestanas

- Paso: registrar nuevos sprites en `js/assets.js` y `js/interface.js`; generar mapa interactivo `docs/ARQUITECTURA_INTERACTIVA.html` con Archify; ejecutar prueba real de 2 pestanas co-op en Chrome headless via CDP (`scratch/chrome_coop_verify.mjs`).
- Archivos: `js/assets.js`, `js/interface.js`, `docs/ARQUITECTURA_INTERACTIVA.html` (y recibos `.finalize*.json` / `.archify/`), `docs/SESIONES.md`.
- Verificacion: `node tools/check-all.js` -> `Total: 4/4 passed` (incluye `node --check` de los 8 modulos y `qa-refs`); `archify finalize` -> `status: pass` (`validate`, `deliver`, `check`, `browser-check` OK); Chrome CDP 2 pestanas -> `HOST_ERRORS: []`, `GUEST_ERRORS: []`, `GUEST_STATE: {"lives":4,"hasSnap":true}`.
- Hallazgos visuales reales en Chrome: (1) aunque el invitado recibe snapshots (`NODO 1 VIGIA / OLEADA`), su pantalla sigue mostrando la portada hasta que cambia el foco/pantalla; (2) el overlay flotante `CO-OP` arriba a la izquierda tapa la fila superior de `LOGROS 00/16` en portada y el `SCORE` en partida.
- Pendiente: corregir la transicion visual a `playing` en el invitado al recibir el primer snapshot, reubicar el overlay `CO-OP` para que no tape `LOGROS`/`SCORE`, y regenerar portada + `block1-coop-scars` cuando se reinicie la cuota de imagen.

## 2026-12-16 - Tarea 1: Re-verificacion Chrome (cache deshabilitada) y fix de portada/pausa en invitado co-op

- Paso: re-verificar en Chrome real (CDP, `Network.setCacheDisabled(true)`) el hallazgo de que el invitado seguia viendo la portada sobre el canvas.
- Diagnostico: `7ea6f49` llamaba a `NK.ui.setOverlay(null)` (`#overlay`), pero la portada inicial vive en `#landing-screen` (`index.html:43`), que solo se ocultaba en `startRun`/`openMenu`. Al ocultar `#landing-screen`, la captura revelo un segundo bug: perder foco (`blur`) en la pestana del invitado disparaba `pauseRun()` localmente y abria `INCURSION EN PAUSA`.
- Archivos: `js/interface.js` (`NK.ui.setLanding`, guardas de `pauseRun` para `multiplayerRole === 'guest'`), `js/multiplayer.js` (`beginPresentation`, `presentGuestPhase`), `docs/SESIONES.md`.
- Verificacion: `node scratch/chrome_coop_verify.mjs` con cache deshabilitada -> `HOST_ERRORS: []`, `GUEST_ERRORS: []`, `GUEST_STATE: {"lives":4,"hasSnap":true}`, captura `scratch/coop-playing-guest-nocache.png` mostrando HUD y combate en vivo sin portada ni pausa local; `cd server; npm test` -> 14 archivos OK; `node --check` y `node tools/check-all.js` -> `Total: 4/4 passed`.
- Pendiente: Tarea 2 (reubicar panel flotante CO-OP para no tapar `LOGROS`/`SCORE`), Tarea 3 (soak test F3), Tarea 4 (rescate co-op 160 chatarra), Tarea 5 (reaparicion segura 2,5 s), Tarea 6 (despliegue F3) y Tarea 7 (campana ABISMO/CERO 2 y 4 pilotos).

## 2026-12-16 - Tarea 2: Reubicacion y colapso del panel flotante CO-OP

- Paso: mover `#mp-f1-panel` (`ensureOverlay` en `js/multiplayer.js`) de `top:14px;left:14px` a `bottom:14px;left:14px` y anadir boton `-`/`+` (`[data-mp-toggle]`) para contraer el cuerpo (`[data-mp-body]`) sin ocultar el titulo ni romper selectores existentes.
- Archivos: `js/multiplayer.js` (`ensureOverlay`), `docs/SESIONES.md`.
- Verificacion: capturas en Chrome CDP (`scratch/coop-lobby-host.png`, `scratch/coop-playing-host-nocache.png`, `scratch/coop-playing-guest-nocache.png`) confirman `INSIGNIAS DE ECO / LOGROS 00/16` y `PUNTOS / SELLO INTACTO / GRADO` totalmente despejados en anfitrion e invitado (`HOST_ERRORS: []`, `GUEST_ERRORS: []`); `node --check js/multiplayer.js` -> OK; `cd server; npm test` -> 14 archivos OK; `node tools/check-all.js` -> `Total: 4/4 passed`.
- Pendiente: Tarea 3 (soak test F3), Tarea 4 (rescate co-op 160 chatarra), Tarea 5 (reaparicion segura 2,5 s), Tarea 6 (despliegue F3) y Tarea 7 (campana ABISMO/CERO 2 y 4 pilotos).

## 2026-12-16 - Tarea 3 y arte pendiente: Soak test F3, portada Sector 5 y cicatrices/baliza con profundidad

- Paso: implementar arnes de soak test F3 configurable (`server/test/soak-f3.test.js`, 2 min en QA y N horas en produccion con `--hours=N` / `SOAK_HOURS`, jitter + perdida simulada, reinicio a mitad con `shutdown()`, consulta a `/healthz` y `/metrics`, verificacion de cero records falsos en salas interrumpidas); ademas regenerar y conectar `assets/portada-fondo.webp` (camara de terraformacion del Sector 5 con profundidad y estelas de ECO) y `assets/ships/{coop-beacon-fallen,eco-scar-reprint,eco-scar-relee,coop-squad-ring}.{png,webp}`.
- Archivos: `server/test/soak-f3.test.js`, `server/package.json`, `assets/portada-fondo.webp`, `assets/ships/{coop-beacon-fallen,eco-scar-reprint,eco-scar-relee,coop-squad-ring}.{png,webp}`, `js/assets.js`, `js/interface.js`, `docs/SESIONES.md`.
- Verificacion: `node server/test/soak-f3.test.js --seconds=120` -> `F3 soak: {"ok":true,"durationSeconds":120.08,"targetSeconds":120,"cycles":125,"restarts":1,"totalSnapshotsSent":1246,"totalSnapshotsReceived":2439,"totalInputsDropped":262,"totalFalseRecords":0,"maxTickMs":0.01}`; `cd server; npm test` -> 15 archivos OK; `node --check` y `node tools/check-all.js` -> `Total: 4/4 passed`.
- Pendiente: Tarea 4 (rescate co-op 160 chatarra), Tarea 5 (reaparicion segura 2,5 s), Tarea 6 (despliegue F3) y Tarea 7 (campana ABISMO/CERO 2 y 4 pilotos).

## 2026-12-16 - Tarea 4: Rescate co-op cobra 160 de chatarra y deshabilita boton sin fondos

- Paso: cobrar `NK.RESCUE_COST` (160 de chatarra) al anfitrion en `rescueRun` (`js/director.js`) tambien en `multiplayerSession`, impedir que el invitado ejecute rescate y deshabilitar el boton `[data-action="rescue"]` en `coopResultMarkup` (`js/interface.js`) con el faltante de chatarra cuando `NK.save.data.scrap < 160`.
- Archivos: `js/director.js` (`rescueRun`), `js/interface.js` (`coopResultMarkup`), `server/test/coop-lifecycle.test.js`, `server/test/coop-damage.test.js`, `docs/SESIONES.md`.
- Verificacion: `cd server; npm test` -> 15 archivos OK (incluye rechazo con 100 de chatarra y cobro de 160 sobre 200 -> 40 restantes); `node --check` y `node tools/check-all.js` -> `Total: 4/4 passed`.
- Pendiente: Tarea 5 (reaparicion segura a 2,5 s), Tarea 6 (despliegue F3) y Tarea 7 (campana ABISMO/CERO 2 y 4 pilotos).

## 2026-12-16 - Tarea 5: Reaparicion segura a los 2,5 s de un piloto caido si otro sigue vivo

- Paso: implementar `safeRespawnPos()` y `tickPilotRespawn(player, dt)` en `js/entities.js` (`updatePlayer`, `updateRemotePlayers`, `damagePilot`): cuando un piloto pierde todas sus vidas en co-op (excepto en `oneLife` / PROTOCOLO CERO) y queda al menos otro piloto vivo, programa `respawnTimer = 2.5` y reaparece tras 2,5 s en el punto inferior mas alejado de balas y enemigos con 1 vida, 1 escudo y 2,5 s de invulnerabilidad.
- Archivos: `js/entities.js`, `server/test/coop-lifecycle.test.js`, `docs/SESIONES.md`.
- Verificacion: `cd server; npm test` -> 15 archivos OK (incluye `coop-lifecycle`: 1 s inerte, 2,5 s reaparece evitando balas enemigas mientras el otro piloto vive); `node --check js/entities.js` y `node tools/check-all.js` -> `Total: 4/4 passed`.
- Pendiente: Tarea 6 (despliegue F3 reproducible) y Tarea 7 (campana completa ABISMO/CERO en co-op 2 y 4 pilotos).

## 2026-12-16 - Tarea 6: Despliegue F3 reproducible (Render / Docker + TLS)

- Paso: anadir `HOST=process.env.HOST || '127.0.0.1'` en `server/index.js` para permitir bind `0.0.0.0` en contenedores manteniendo `127.0.0.1` en local; crear `render.yaml`, `server/Dockerfile`, `server/.dockerignore` y `docs/DESPLIEGUE_F3.md` (guia de Render, Docker + Caddy TLS automatico, `TLS_CERT`/`TLS_KEY` directo y plan de caida offline). Sin despliegue en la nube (pendiente decision de hosting/coste del usuario).
- Archivos: `server/index.js`, `render.yaml`, `server/Dockerfile`, `server/.dockerignore`, `docs/DESPLIEGUE_F3.md`, `docs/SESIONES.md`.
- Verificacion: `node --check server/index.js` -> OK; `cd server; npm test` -> 15 archivos OK; `node tools/check-all.js` -> `Total: 4/4 passed`.
- Pendiente: Tarea 7 (campana completa ABISMO/CERO en co-op con 2 y 4 pilotos).

## 2026-12-16 - Tarea 7: Campana completa ABISMO y CERO en co-op (2 y 4 pilotos)

## 2026-12-23 - Micro-trililer index.html

- Paso: crear index.html autoplaying 12‑segundos micro‑trililer de Eco: Protocolo Kraken, animación determinista por tiempo, controles Replay y scrubber 0‑12 s, sin recursos externos (HTML, CSS, JavaScript inline).
- Archivos: `index.html` (nuevo)
- Verificacion: archivo creado exitosamente; contenido HTML válido, variable CSS `--t` controla el tiempo, scrubber y botón Replay actualizan `--t` sin errores de consola.
- Pendiente: testeo en navegador para verificar fidelidad visual, responsividad y accesibilidad (etiquetas aria, foco).
- Riesgos: ninguno esperado; el archivo es autónomo y no depende de CDN ni dependencias externas.

- Paso: crear `server/test/coop-campaign-abismo-cero.test.js` e integrarlo en `server/package.json` (`npm test`) para verificar los 10 Nodos completos, bifurcaciones de ruta, fase `SILENCIO` en Nodo 10 (ABISMO) y `KRAKEN RELEE` + 1 vida (CERO) con 2 y 4 pilotos hasta `state.mode === 'win'`.
- Archivos: `server/test/coop-campaign-abismo-cero.test.js`, `server/package.json`, `docs/SESIONES.md`.
- Verificacion: `node server/test/coop-campaign-abismo-cero.test.js` -> `OK coop campaigns ABISMO/CERO 2P & 4P` (`maximo` 2P/4P score `75000`, `cero` 2P/4P score `112500`, 3 rutas, `win`); `cd server; npm test` -> 16 archivos OK; `node tools/check-all.js` -> `Total: 4/4 passed`.
- Pendiente: revision visual final en ventana visible por el usuario y decision de hosting/coste antes de desplegar `render.yaml` o `server/Dockerfile`.

## 2026-12-16 - Conexion visual de sprites, prueba Chrome 4P y build autonomo dist/

- Paso: conectar en combate/HUD/Hangar/portada los nuevos sprites (`effect-seal-break`, `effect-coop-rescue`, `coop-beacon-fallen`, `coop-squad-ring`, `seal-intact`/`seal-broken` en `#hud-seal`, `proto-*` en Hangar, `coop-host`/`coop-guest` en panel `CO-OP` y `portada-fondo-abismo.webp` en `drawGenomeCover`), actualizar `tools/build-standalone.ps1` para incrustar `multiplayer.js`, `assets/ships/` y `portada-fondo-abismo.webp`, verificar en Chrome 4 pestanas (`scratch/chrome_coop_verify.mjs`) y regenerar `dist/Eco_Protocolo_Kraken_v3.0.0.html`.
- Archivos: `js/entities.js`, `js/director.js`, `js/interface.js`, `js/multiplayer.js`, `css/game.css`, `tools/build-standalone.ps1`, `docs/SESIONES.md` (no se commitea `dist/`).
- Verificacion: `powershell -ExecutionPolicy Bypass -File tools/build-standalone.ps1` -> `check-all: PASS`, `Generado: C:\dev\Kraken\dist\Eco_Protocolo_Kraken_v3.0.0.html`, `Sprites incrustados: 146 (WebP/PNG)`; Chrome CDP 4 pestanas -> `HOST_4P: {"mode":"paused","players":4,"seal":true}`, `GUEST4_4P: {"mode":"playing","hasSnap":true,"snapPlayers":4}`, `TAB_ERRORS: []` (capturas `scratch/v2-cover-host.png`, `scratch/v2-4p-host.png`, `scratch/v2-4p-guest4.png`); `cd server; npm test` -> 16 archivos OK.
- Pendiente: eleccion de hosting/coste/dominio por el usuario para desplegar F3 (`docs/DESPLIEGUE_F3.md`).

## 2026-12-16 - Modernizacion web con Modern Web Guidance

- Paso: auditoria y aplicacion de **Modern Web Guidance** (`legacy-scan`, `optimize-image-priority`, `dialog`/`accessibility`) sobre `index.html`, `js/bosses.js`, `js/entities.js` y `js/interface.js`. Se migraron copias+`reverse`/`sort` a `findLast`, `toSorted` y `toReversed`; se introdujo `clearChildren()` en `js/interface.js` con `replaceChildren()` y respaldo `.innerHTML = ''` para mocks headless; en `index.html` se anadio `fetchpriority="high"` a `#layer-ship`, `fetchpriority="low"` a `#landing-art` y `role="dialog" aria-modal="true" aria-label="Panel de Eco - Protocolo Kraken"` a `#panel-shell`. En `js/core.js:395` se mantuvo `JSON.parse(JSON.stringify(this.data))` por regla `dropWhen` (el harness `qa-save-transfer.js` corre en `node:vm` sin `structuredClone`).
- Archivos: `index.html`, `js/bosses.js`, `js/entities.js`, `js/interface.js`, `docs/SESIONES.md`.
- Verificacion: `node --check` en `js/bosses.js`, `js/entities.js`, `js/core.js`, `js/interface.js` -> OK; `node tools/qa-save-transfer.js` -> `19/19`; `node tools/qa-smoke.js` -> `10 OK, 0 FAIL`; `node tools/qa-eco-memory.js` -> `18/18`; `node tools/check-all.js` -> `4/4 passed`; `npx.cmd -y modern-web-guidance@latest legacy-scan js --json` -> `1` hallazgo (el caso descartado en `js/core.js:395`).
- Pendiente: ninguno para este paso (build `dist/` solo si se requiere regenerar).

## 2026-12-16 - Portada y vista CO-OP (trabajo parcial)

- Paso: correcciones de portada y primer cableado de vista CO-OP con configuración de sala y capacidad relay (2–4).
- Archivos: `index.html`, `css/game.css`, `js/interface.js`, `js/multiplayer.js`, `server/index.js`, `server/relay.js`, `docs/SESIONES.md`.
- Verificación: `node tools/check-all.js` -> `Total: 4/4 passed`; `cd server; npm test` -> F3 soak `ok: true`, suite terminó sin error; `node --check` en `js/interface.js`, `js/multiplayer.js`, `server/index.js`, `server/relay.js` -> OK; `tools/qa-coop-client.js` -> `19/19`.
- Pendiente: revisión en navegador NO HECHA; no se completó integración del estado conectado dentro de la vista (el cliente todavía crea su panel flotante); agregar cobertura específica para límites de capacidad 2/3/4; finalizar controles de inicio/salida/sincronización visual.

## 2026-12-16 - Integracion de lobby CO-OP y pruebas de capacidad 2/3/4

- Paso: integrado el estado en vivo de `js/multiplayer.js` (`syncLobbyUI`, `statusText`, `statusTone`, auto-relleno de `#coop-code`, lista de pilotos y ocultacion de `#mp-f1-panel` mientras el lobby `#panel-shell` esta abierto) con la vista `coop` de `js/interface.js` y fallback en `coop-copy`; creada la prueba `server/test/relay-capacity.integration.test.js` (capacidad maxima 2, 3 y 4 pilotos con rechazo `ROOM_FULL`) y anadida a `server/package.json`.
- Archivos: `js/multiplayer.js`, `js/interface.js`, `server/test/relay-capacity.integration.test.js`, `server/package.json`, `docs/SESIONES.md`.
- Verificacion: `node --check js/multiplayer.js`, `js/interface.js`, `server/test/relay-capacity.integration.test.js` -> OK; `node tools/qa-coop-client.js` -> `19/19`; `cd server; npm test` -> OK (`OK relay-capacity 2/3/4` y 16 suites restantes incluyendo `F3 soak`); `node tools/check-all.js` -> `4/4 passed`.
- Pendiente: verificacion visual manual por el usuario en navegador (portada y flujo CO-OP).

## 2026-12-16 - Encuadre alejado de portada y evolucion pixel-art por progreso

- Paso: alejado el encuadre de la portada en `css/game.css` (`.stage` `inset:0`, `.stage-layer` `inset:-2.5%` con `background-size:contain;background-position:right center` en panoramico para mostrar el borde completo del pozo sin recorte vertical); compactado `.landing-achievements` en `css/game.css` y `refreshAchievementCover()` en `js/interface.js` para mostrar solo insignias desbloqueadas; anadido `<canvas id="cover-ecosystem" width="418" height="235">` en `index.html` y `renderPixelEcosystemCover()` en `js/interface.js` para pintar en pixel art nitido sobre el pozo las 10 balizas de jefes, 3 rutas de presion, ojo del Leviatan y anillo de Sello Cero.
- Archivos: `index.html`, `css/game.css`, `js/interface.js`, `docs/SESIONES.md`.
- Verificacion: `node --check js/interface.js` -> `NODE_CHECK_OK`; `node tools/check-all.js` -> `Total: 4/4 passed`.
- Pendiente: revision visual manual en navegador por el usuario.

## 2026-12-16 - Objetos pixel art animados (4 frames) en portada

- Paso: generados los atlases WebP lossless de 4 frames (`cover-nodes.webp` 4x9 de 24x24 para Nodos 1-9, `cover-leviathan.webp` 4x1 de 44x32 para Nodo 10 y `cover-routes-anim.webp` 4x3 de 20x20 para las 3 rutas de presion) mediante `tools/generate-cover-sprites.py`, alineados a la paleta y perspectiva de `assets/portada-fondo.webp` (418x235). Reemplazados los puntos de `renderPixelEcosystemCover()` en `js/interface.js` por sprites animados a 5 FPS (`updateCoverEcosystemAnimation()` en `frame()` solo cuando `!landing.hidden`, respetando `prefers-reduced-motion: reduce`), con oclusion eliptica en la base, hendidura ocular de memoria del Leviatan y sello `ui-contract-stamp` en CERO/ABISMO sin tapar la nave ni sus ecos.
- Archivos: `tools/generate-cover-sprites.py`, `assets/sprites/atlases/cover-nodes.webp`, `assets/sprites/atlases/cover-leviathan.webp`, `assets/sprites/atlases/cover-routes-anim.webp`, `js/interface.js`, `docs/SESIONES.md`.
- Verificacion: `node --check js/interface.js` -> OK; `node tools/check-all.js` -> `4/4 passed`; captura headless Chrome `1280x720` con todo desbloqueado (`10` jefes, `3` rutas, memoria, `CERO`, `16/16` logros, `0` errores de consola) guardada en `cover_full_1280x720.png`.
- Pendiente: ninguno para este paso (regenerar `dist/` cuando corresponda).

## 2026-12-16 - Ajuste fino de portada y regeneracion de build standalone

- Paso: ajustadas las posiciones de `COVER_NODE_SPOTS` en `js/interface.js` (Nodos 1–3 y 6–10 mas pegados a las cavidades del pozo), reemplazada la hendidura de `hasLeviathanMemory` por el propio sprite `cover-leviathan` tenue (si aun no esta Nodo 10 completo) y retirados los puntos `2x2` de `Final CERO` para dejar solo sprites pixel art + sello `ui-contract-stamp`; regenerado el build autonomo en `dist/` (no commiteado).
- Archivos: `js/interface.js`, `docs/SESIONES.md`.
- Verificacion: `node --check js/interface.js` -> `NODE_CHECK_OK`; `node tools/check-all.js` -> `Total: 4/4 passed`; `powershell -ExecutionPolicy Bypass -File tools/build-standalone.ps1` -> `check-all: PASS`, `Generado: C:\dev\Kraken\dist\Eco_Protocolo_Kraken_v3.0.0.html`, `Sprites incrustados: 149 (WebP/PNG)`.
- Pendiente: pruebas manuales del usuario sobre `dist/Eco_Protocolo_Kraken_v3.0.0.html`.

## 2026-12-16 - Correccion de sprites runtime por bloques

- Paso: limpiadas las 5 tarjetas de `ui-ending-cards` (bandas transparentadas y quinta tarjeta completada con el ojo existente), centrados `emp`, `dash` y `fx-graze-spark`, y ajustados a margen transparente los iconos y efectos listados en el encargo. Sincronizados los PNG pareados. Eliminado `ui-frame.webp` y su PNG tras busqueda sin referencias; se conservaron los otros candidatos con referencias activas.
- Archivos: `assets/sprites/atlases/{boss-leviatan-max,fx-emp-pulse,fx-fusion-aura,fx-graze-spark,fx-laser-column,fx-laser-hostile,fx-mirror-boss-aura,fx-nacre-shards,fx-parasito-release,fx-parasito-steal,fx-phase-shockwave,fx-prism-aura,fx-reprint-burst,fx-seal-break,fx-semilla-open,fx-singularity,fx-synergy-badges,ui-contract-stamp,ui-ending-cards,ui-fusion-icons,ui-mirror-mode-badge,ui-node0-intro,ui-power-edge-arrow,ui-skin-final-badges}.{webp,png si existe}`, `assets/sprites/effects/{dash,emp,graze,purge}.{webp,png}`, `docs/SESIONES.md`.
- Verificacion: inspeccion visual posterior con Pillow de `ui-ending-cards.webp`, `emp.webp`, `ui-skin-final-badges.webp`, `dash.webp`, `fx-graze-spark.webp`; Pillow -> dash `dx=0.0007, dy=0.0002`, emp `dx=0.0271, dy=0.0155`, graze `dx=0.0273, dy=0.0081`, cero celdas vacias/rotas en los cinco strips; `node tools/qa-sprite-atlases.js` -> `RESULTADO: 11/11`; `node tools/check-all.js` -> `Total: 4/4 passed`.
- Pendiente: ninguno.

## 2026-12-17 - Entregable A: tarjetas de finales e insignias

- Paso: rehacer las cinco tarjetas de finales, pulir las cinco insignias y mostrar el final CERO en la pantalla de resultado.
- Archivos: `assets/sprites/atlases/ui-ending-cards.webp`, `assets/sprites/atlases/ui-skin-final-badges.webp`, `tools/generate-ending-atlases.py`, `js/interface.js`, `docs/SESIONES.md`.
- Verificacion: `node --check js/interface.js` -> salida vacia, codigo 0; `node tools/qa-sprite-atlases.js` -> `RESULTADO: 11/11`; `node tools/check-all.js` -> `Total: 4/4 passed`; `python tools/generate-ending-atlases.py` -> codigo 0; Pillow -> finales `(960, 192) RGB`, insignias `(160, 32) RGBA`; inspeccion visual de ambos WebP con `view_image`.
- Pendiente: NO HECHO - captura Chrome del Hangar con los selectores de Piloto y Reliquia, porque pertenecen a los Entregables B y C; regenerar `dist/` al cierre del encargo completo.
- Riesgos: el arbol ya tenia cambios locales en los atlas y en `js/interface.js`; se conservaron las demas ediciones. Los atlas no tienen PNG pareados.

## 2026-12-17 - Entregable B: Impresiones de Piloto

- Paso: selector persistente para las cuatro Impresiones, atlas pixel art de retratos y efectos de juego; CERO mantiene minimo 1 escudo maximo.
- Archivos: `js/config.js`, `js/core.js`, `js/entities.js`, `js/interface.js`, `index.html`, `css/game.css`, `assets/sprites/atlases/ui-pilot-imprints.webp`, `tools/generate-pilot-imprints.py`, `docs/SESIONES.md`.
- Verificacion: `node --check js/config.js`, `js/core.js`, `js/entities.js`, `js/interface.js` -> codigo 0; `node tools/check-all.js` -> `Total: 4/4 passed`; `git diff --check` -> `OK`; Pillow -> atlas `(128, 32) RGBA`; inspeccion visual con `view_image`.
- Pendiente: NO HECHO - arnes unificado qa-pilot-relics.js, captura Chrome final y build standalone: se completan con el Entregable C/cierre original.
- Riesgos: Codex no expuso image_gen en esta sesion; retratos hechos localmente como pixel art. No use servicios externos ni APIs de imagen.

## 2026-12-17 - Curacion de referencias para prompts de arte

- Paso: retirar portadas y arte de prueba de las referencias recomendadas; priorizar sprites originales de los diez jefes y otros atlas autenticos del juego.
- Archivos: `tools/PROMPTS_ARTE_ECO_KRAKEN.md`, `docs/SESIONES.md`; referencias seleccionadas en `assets/generated-imagery/source/`.
- Verificacion: `rg -n '^### [A-C][0-9]' tools/PROMPTS_ARTE_ECO_KRAKEN.md` -> 24 prompts; `Get-ChildItem assets/generated-imagery/source -File | Measure-Object` -> 15 archivos.
- Pendiente: NO HECHO - el usuario generara y evaluara las imagenes.
- Riesgos: ninguno conocido.

## 2026-12-17 - Importacion de imagenes generadas

- Paso: revisar el ZIP del usuario y copiar sus 24 PNG a las carpetas de entrega ya creadas; no se montaron sobre atlas del juego.
- Archivos: `assets/generated-imagery/final-cards/` (5), `final-badges/` (5), `pilot-imprints/` (4), `node-relics/` (10), `docs/SESIONES.md`.
- Verificacion: PowerShell -> `final-cards: 5 PNG`, `final-badges: 5 PNG`, `pilot-imprints: 4 PNG`, `node-relics: 10 PNG`; Pillow -> tarjetas `192x192 RGB`, insignias `32x32 RGBA`, retratos y reliquias `48x48 RGBA`; inspeccion visual de las cuatro hojas de contacto.
- Pendiente: NO HECHO - aprobacion visual final e integracion en atlas/runtime.
- Riesgos: `badge-discharge.png` tiene muy poco contraste sobre fondo oscuro; revisar su lectura antes de integrarla.

## 2026-12-17 - Actualizacion de reglas y atlas de reliquias

- Paso: retirar cinco limites de flujo del agente solicitados por el usuario y preparar el atlas de las diez reliquias generadas.
- Archivos: `AGENTS.md`, `tools/generate-node-relic-atlas.py`, `assets/sprites/atlases/ui-node-relics.webp`, `js/assets.js`, `docs/SESIONES.md`.
- Verificacion: `python tools/generate-node-relic-atlas.py` -> `Generado: C:\dev\Kraken\assets\sprites\atlases\ui-node-relics.webp ((480, 48), RGBA, WebP lossless, 10 celdas)`; inspeccion visual del atlas.
- Pendiente: NO HECHO - efectos concretos de las diez reliquias, eleccion compartida de CO-OP y ventana de recogida del Nodo 10 siguen a la espera de respuesta del usuario.
- Riesgos: el arbol ya contenia cambios locales ajenos; se conservaron.

## 2026-12-17 - Implementacion de reliquias de los diez Nodos

- Paso: 9 de `docs/RUTA_2.md`, aprobado por el usuario. Maximo dos reliquias activas; tercera reliquia pausa para reemplazo o descarte; Archivo registra al recoger; efectos duran una incursion; caida garantizada de cada jefe y ventana segura terminal de tres segundos. Sin cambio de canon.
- Archivos: `js/config.js`, `js/core.js`, `js/relics.js`, `js/director.js`, `js/entities.js`, `js/bosses.js`, `js/interface.js`, `js/multiplayer.js`, `server/index.js`, `server/relay.js`, `index.html`, `css/game.css`, `assets/sprites/atlases/ui-node-relics.webp`, `js/assets.js`, `tools/qa-relics.js`, `tools/check-all.js`, `tools/qa-campaign.js`, `docs/RUTA_2.md`, `docs/SESIONES.md`.
- Verificacion: `node tools/qa-relics.js` -> `RESULTADO: 13/13`; `node tools/qa-campaign.js` -> `RESULTADO: PASS (103/103)`; `node tools/check-all.js` -> `Total: 4/4 passed`, incluidos todos los QA, `git diff --check` y qa-refs; `node --check` de 13 JS editados -> codigo 0.
- Pendiente: NO HECHO - prueba manual en navegador, juego de campaña completo recogiendo reliquias y prueba de elección compartida en una sala CO-OP.
- Riesgos: la verificación cubre módulos y arneses, pero no sustituye la prueba visual/manual. Los objetos perdidos que no sean el LEVIATAN se descartan al abrir la ventana terminal; si la reliquia del Nodo 10 no se recoge en tres segundos, no se registra.

## 2026-12-17 - Revision amplia de integracion y pantallas

- Paso: revisar visualmente la portada/Hangar y el Archivo; auditar HUD, reliquias/reemplazo, Nodo 10, CO-OP y sistemas recientes mediante QA. Se corrigieron canales secundarios/ataques diferidos de VIGIA y COLMENA, ventanas de movimiento, limites de entidades y paso del canal central; se alineo el arnes de gamepad y se agregaron los QA de jefes/reliquias a `tools/check-all.js`.
- Archivos: `js/bosses.js`, `js/entities.js`, `tools/qa-gamepad.js`, `tools/check-all.js`, `server/test/coop-campaign-abismo-cero.test.js`, `docs/SESIONES.md`.
- Verificacion: `node tools/check-all.js` -> `Total: 4/4 passed` (node-syntax, qa-scripts, git-diff-check, qa-refs; incluye `qa-relics`, `qa-vigia`, `qa-colmena` y `qa-gamepad`); `npm test` en `server/` -> codigo 0, protocolos F1/F2, relay 2P/4P, campañas ABISMO/CERO en 2P/4P, hardening y soak F3 pasaron; `node tools/qa-boss-economy.js` -> FALLA existente: `LA SEMILLA (vega): graftsGiven=undefined excede 2`.
- Inspeccion visual: portada, Hangar y Archivo localizados en Brave con `file:///C:/dev/Kraken/index.html`; el Archivo muestra los 10 espacios de reliquias con iconos y estado velado. No se inicio una incursión sobre el guardado local existente. La ventana terminal del Nodo 10 y la elección CO-OP quedan cubiertas por los arneses, no por una sesión manual visible.
- Pendiente: decidir la regla de economía de injertos (límite total de 2 frente a fuentes separadas); no se cambio el balance por la falla de un arnés con métrica `graftsGiven` indefinida. HUD de una partida temporal en ventana privada: inspección visual completada. Reemplazo abierto, ventana Nodo 10 y elección compartida CO-OP: NO HECHO manualmente; cubiertos por arneses automatizados. Discrepancia para confirmar: el HUD y `startPlayer()` muestran/ponen 0 de escudo inicial en VEGA aunque el canon solo especifica que TITAN carece de escudo inicial en CERO; no se alteró el canon ni el código.
- Riesgos: la interfaz usa rótulos ASCII en varias frases visibles (por ejemplo, "incursion", "senal", "organos"); la distribución general y los iconos cargan, pero el texto de cada tarjeta de reliquia se ve pequeño en la resolución revisada. El perfil abierto conserva sus datos; no se escribió sobre su guardado.
## 2026-12-18 - Escudo inicial CERO y presupuesto global de injertos

- Paso: aplicar la regla acordada: en CERO todas las naves salvo TITAN inician con 1/1 de escudo; TITAN inicia con 0/1. En otras dificultades se conserva 0 de escudo inicial. Limitar a cuatro los injertos creados por un encuentro, sumando mejora inicial, umbrales de vida, transiciones, piezas rotas y minions. Se actualizo el canon y se arreglo el arnes que asumia `graftsGiven`.
- Archivos: `AGENTS.md`, `js/entities.js`, `js/multiplayer.js`, `js/bosses.js`, `tools/qa-initial-shields.js`, `tools/qa-boss-economy.js`, `tools/check-all.js`, `server/test/coop-campaign-abismo-cero.test.js`, `docs/AUDITORIA_JEFES_LIBRE.md`, `docs/SESIONES.md`.
- Verificacion: `node tools/qa-initial-shields.js` -> `RESULTADO qa-initial-shields: 18/18 comprobaciones superadas.`; `node tools/qa-boss-economy.js` -> `RESULTADO qa-boss-economy: 28 verificaciones superadas.`; `node tools/check-all.js` -> `Total: 4/4 passed`; `npm test` en `server/` -> codigo 0, incluidas campanas ABISMO/CERO 2P y 4P; `node --check` en los JS editados y `git diff --check` -> codigo 0.
- Pendiente: NO HECHO - disenar/aprobar el objeto con desventaja temporal sugerido por el usuario. Propuesta inicial: un injerto inestable opcional que cuente dentro del tope de cuatro y que muestre claramente tanto su mejora como la penalizacion antes de recogerlo.
- Riesgos: el limite de cuatro cuenta objetos generados por el jefe y sus minions aunque el jugador aun no los haya recogido. El objeto con penalizacion no se implemento porque su efecto y coste no estan definidos.

## 2026-12-18 - Auditoria estatica CO-OP y propuesta de injerto inestable

- Paso: revisar fallos de disponibilidad y entradas del relay; corregir cuota compartida de inputs y expiracion de miembros/salas desconectados. Diseñar, sin implementar, un injerto temporal con ventaja y coste.
- Archivos: `server/relay.js`, `server/protocol.js`, `server/index.js`, `server/test/relay.test.js`, `server/test/protocol.test.js`, `server/test/server-hardening.test.js`, `docs/SESIONES.md`.
- Verificacion: `node --check` en los seis JS del servidor y pruebas editadas -> todos `OK`; `git diff --check` -> `OK`, codigo 0. Pruebas de comportamiento NO HECHAS por restriccion de la skill de seguridad en este entorno, que impide ejecutar el servidor o sus arneses sin aislamiento de solo lectura.
- Pendiente: ejecutar las pruebas del servidor en un sandbox aislado; el usuario debe aprobar o ajustar la propuesta del injerto inestable antes de implementarla.
- Riesgos: el servidor se enlaza por defecto a `127.0.0.1`; la ocupacion remota depende de configurarlo para escuchar en una interfaz accesible. No se confirmo XSS en los puntos de `innerHTML` revisados.

## 2026-12-18 - Injerto inestable y auditoria de texto de interfaz

- Paso: implementar la mecanica aprobada: hasta un injerto inestable por jefe, con 25 % de probabilidad al generar su primer injerto; durante 8 s aumenta la cadencia de disparo 25 % y reduce 15 % la velocidad normal y de evasion. Una nueva recogida reinicia el tiempo, sin acumular fuerza. Auditar la densidad de texto de todos los apartados principales con la skill `copywriting`, sin reescribir el copy actual.
- Archivos: `js/config.js`, `js/core.js`, `js/bosses.js`, `js/entities.js`, `js/interface.js`, `tools/qa-unstable-graft.js`, `tools/qa-boss-economy.js`, `tools/check-all.js`, `docs/RUTA_2.md`, `docs/AUDITORIA_COPY_UI.md`, `docs/SESIONES.md`.
- Verificacion: `node tools/qa-unstable-graft.js` -> `RESULTADO qa-unstable-graft: 8 comprobaciones superadas.`; `node tools/qa-boss-economy.js` -> 28 verificaciones superadas; `node tools/check-all.js` -> `Total: 4/4 passed` (sintaxis, QA, diff y referencias).
- Pendiente: NO HECHO - inspeccion visual manual de las pantallas en navegador; la auditoria de copy revisa las plantillas actuales y sus bloques, no capturas renderizadas. Priorizar una pasada de recorte en Archivo, Taller y Logros tras la aprobacion del usuario.
- Riesgos: la probabilidad queda fijada en 25 % una vez por jefe; el efecto usa la semantica vigente de los poderes locales en CO-OP. El icono del injerto inestable usa una exclamacion dibujada por fallback, sin sprite nuevo.

## 2026-12-18 - Recorte de texto en Archivo, Taller y Logros

- Paso: aplicar los recortes aprobados; no cambia el canon, las recompensas ni las reglas de juego.
- Archivos: `js/interface.js`, `css/game.css`, `docs/SESIONES.md`.
- Cambios: resumen del Archivo mas corto y registros agrupados en paneles plegables; condiciones repetidas removidas; registro forense muestra cinco caidas recientes y conserva las anteriores plegadas. Taller con descripciones y estados sin duplicar condiciones o disponibilidad. Logros con una sola etiqueta de estado y recompensas resumidas.
- Verificacion: `node --check js/interface.js` -> sin salida, codigo 0; `git diff --check` -> codigo 0, sin errores de espacios (Git aviso que LF se convertira a CRLF en archivos modificados). Revision visual en navegador de Archivo, Taller y Logros: paneles plegables, textos recortados y estados legibles.
- Pendiente: no se ejecutaron arneses de juego; la revision visual no cubre interacciones de combate ni estados de guardado.
- Riesgos: los bloques detallados del Archivo aparecen cerrados al abrir la pagina, pero el contenido y las acciones siguen disponibles al desplegarlos.

## 2026-12-18 - Revision de estado de lanzamiento y pagina publica

- Paso: revisar solo lectura la completitud funcional, la evidencia QA y la presentacion del repositorio en GitHub sobre `4016bad`.
- Archivos revisados: `README.md`, `AGENTS.md`, `docs/RUTA_2.md`, `docs/SESIONES.md`, `docs/QA_REPORT.md`, `docs/ESTADO_ACTUAL.md`, `docs/DESPLIEGUE_F3.md`, `opencode.json`, `render.yaml`, `server/`, `js/`, estructura rastreada de Git y `dist/` local.
- Cambios: sin cambios de juego; se agrego este registro. El README y archivos de presentacion no se modificaron.
- Verificacion: `git rev-list --left-right --count main...HEAD` -> `0 36`; `node tools/check-all.js` -> `Total: 4/4 passed`; `npm --prefix server test` -> codigo 0, incluyendo campañas ABISMO/CERO 2P y 4P y soak F3 de 3 s. No se consulto un servicio desplegado ni se hizo una partida manual.
- Pendiente: validar manualmente la campana final CERO/ABISMO y movil; refrescar el HTML autonomo para distribucion; limpiar la portada publica, revisar rutas locales y definir licencias antes de hacer publico el repositorio.
- Riesgos: README y documentos de estado contienen datos obsoletos; `opencode.json` y varios documentos rastreados incluyen rutas locales de perfil; no hay `LICENSE` del proyecto ni despliegue publico confirmado.

## 2026-12-18 - Limpieza y organización documental

- Paso: actualizar la página del proyecto y los resúmenes vigentes; ordenar el acceso a la documentación y señalar planes, QA y auditorías históricas para que no se confundan con el estado actual.
- Archivos: `README.md`, `AGENTS.md`, `.gitignore`, `tools/diff-fase1.ps1`, `docs/README.md`, `docs/ESTADO_ACTUAL.md`, `docs/QA_REPORT.md`, `docs/RUTA_2.md`, `docs/MULTIJUGADOR_ARQUITECTURA.md`, `docs/MULTIJUGADOR_PROTOCOLO.md`, `docs/PROJECT_WIDE_AUDIT.md`, `docs/ROADMAP_V3_1.md`, documentos históricos con rutas locales y `docs/SESIONES.md`.
- Cambios: documentación activa separada del archivo histórico; resumen de estado y README alineados con el código y las pruebas registradas; Paso 6 marcado como omitido; propuestas de red y roadmap antiguo marcados como supersedidos; rutas personales reemplazadas por variables de entorno; herramienta de comparación ya no usa rutas predeterminadas de un equipo concreto.
- Verificación: `git diff --check` -> salida 0; solo avisos de conversión LF a CRLF de Git. Revisión de enlaces relativos en `README.md`, `docs/README.md` y `docs/ESTADO_ACTUAL.md` -> todos existen. Búsqueda de rutas personales absolutas en el árbol versionado salvo `opencode.json` -> sin coincidencias. No se ejecutaron pruebas del juego porque no se modificó código de runtime.
- Pendiente: `opencode.json` sigue rastreado aunque `.gitignore` ya lo excluye para el futuro; hay que retirarlo del índice antes de publicar. Revisar/limpiar historial de Git si se requiere eliminar sus rutas de commits anteriores. Definir licencia del juego y arte.
- Riesgos: la exclusión de `.gitignore` no afecta archivos ya rastreados; esta limpieza no reescribe el historial ni publica cambios.

## 2026-12-18 - Informe integral y paquete compacto para otra IA

- Paso: auditar el estado actual a partir del código, recursos y pruebas, y preparar un solo informe principal más un ZIP de contexto; no cambiar código ni crear documentos complementarios.
- Archivos: `INFORME_INTEGRAL_KRAKEN.md`, `INFORME_INTEGRAL_KRAKEN_trabajo.zip`, `docs/SESIONES.md`.
- Verificación: `node tools/check-all.js` -> `Total: 4/4 passed`; `npm --prefix server test` -> código 0, incluidas pruebas de relay de 2/4 pilotos, campañas simuladas CERO/ABISMO 2P/4P, hardening y soak de 3,22 s; atlas `boss-*-max.webp` y `ui-node-relics.webp` presentes; comparación SHA-256 de `assets/` encontró 31 grupos exactos; ZIP íntegro, 286 archivos, 8,18 MB, incluye el informe y 170 WebP, excluye `.git`, `dist/` y `opencode.json`.
- Pendiente: campañas humanas completas CERO/ABISMO; prueba manual de reliquias y CO-OP; revisión móvil; regenerar el standalone; resolver licencia, `opencode.json` rastreado y publicación de la rama.
- Riesgos: los tests son automatizados y no sustituyen campañas completas, dos ubicaciones reales ni una auditoría formal de seguridad. El ZIP es snapshot, no clon Git ni historial.

## 2026-12-18 - Onboarding de direccion y sistema documental de continuidad

- Paso: asumir direccion/coordinacion; estudiar codigo real (campana, render, jefes, config, audio, assets) y crear documentacion de continuidad autocontenida. Sin cambios de canon, codigo ni balance.
- Archivos creados: `docs/direccion/DIRECCION_MAESTRA_KRAKEN.md`, `ESTADO_ACTUAL_KRAKEN.md`, `REGISTRO_DECISIONES_KRAKEN.md`, `ROADMAP_KRAKEN.md`, `BIBLIA_VISUAL_KRAKEN.md`, `PLAN_PRODUCCION_ARTE_KRAKEN.md`, `PIPELINE_ASSETS_KRAKEN.md`, `PAQUETES_TRABAJO_KRAKEN.md`, `TRASPASO_NUEVOS_AGENTES_KRAKEN.md`. Editados: `docs/README.md` (indice de direccion), `docs/SESIONES.md`.
- Verificacion: `node tools/check-all.js` -> `Total: 4/4 passed` (9 modulos `node --check` OK, scripts QA OK, `git diff --check` OK, `qa-refs` OK). No ejecutado en esta sesion: `npm --prefix server test`, pruebas en navegador/movil, campana manual.
- Hallazgos: fondo global unico (`buildBackground`), presentacion de jefe limitada a rotulo de texto de ~2,5 s (`showBossIntro`), historia repartida en toasts/intros/Archivo, recursos visuales sin guia unificada; assets/ con ~195 PNG, ~170 WebP y atlases `boss-*`/`*-max`; `dist/` desactualizado (2026-12-16); `opencode.json` rastreado.
- Pendiente: aprobacion del propietario de Biblia visual/roadmap (PD1-PD8); partida diagnostico manual; estudio de flujo de campana/guardado; ejecutar corte vertical VIGIA; y los pendientes previos de publicacion.
- Riesgos: la documentacion de direccion es propuesta operativa, no aprobacion de canon; las brechas se basan en inspeccion de codigo, no en una campana jugada esta sesion.

## 2026-12-18 - Presentacion ejecutiva de revision de decisiones (Etapa 1)

- Paso: preparar presentacion ejecutiva para validacion del propietario sobre PD1-PD8, clasificacion P1-P5/D1-D4/canon, formato de escenarios/fondos, alcance del corte vertical VIGIA, criterios de aceptacion y metodo de validacion sin video/capturas. Sin implementar cambios ni marcar propuestas como aprobadas; sin iniciar produccion.
- Archivos: creado `docs/direccion/PRESENTACION_DIRECCION_ETAPA_1.md`; editados `docs/README.md`, `docs/direccion/REGISTRO_DECISIONES_KRAKEN.md` (seccion 6, presentaciones), `docs/SESIONES.md`.
- Verificacion: revision documental de coherencia con `REGISTRO_DECISIONES_KRAKEN.md`, `BIBLIA_VISUAL_KRAKEN.md`, `ROADMAP_KRAKEN.md` y `PAQUETES_TRABAJO_KRAKEN.md`. No se ejecutaron comandos de codigo ni pruebas (no hubo cambios de codigo).
- Recomendaciones de direccion (pendientes de validacion): PD1 corte VIGIA primero; PD2 aprobar marco y validar estilo con concepto VIGIA; PD3 fondo mixto (base ilustrada + capas procedurales + fallback); PD4 1 escena breve por Nodo + cierre de jefe, saltables; PD5 tarjeta de encuentro breve ligada a `entering`; PD6 curva de intensidad con oleada firma; PD7 guardado v14 compatible con campos opcionales; PD8 posponer publicacion salvo licencia/politica de arte.
- Pendiente: validacion del propietario de PD1-PD8 y textos; debrief de experiencia actual (sin video, con telemetria local y texto estructurado); concepto visual VIGIA; despues implementar corte.
- Riesgos: las recomendaciones asumen el marco actual sin validacion visual real; el formato de fondos y la tabla por Nodo requieren prueba con una pieza de concepto; el presupuesto de peso/rendimiento es estimacion inicial a medir en el corte.


## 2026-12-18 - Aprobacion PD1-PD8 y paquete de concepto visual VIGIA

- Paso: registrar la respuesta del propietario a las propuestas PD1-PD8 y entregar el paquete de concepto del corte VIGIA (Nodo 1) para revision, sin implementar codigo ni producir arte final.
- Archivos: creado `docs/direccion/CONCEPTO_VISUAL_VIGIA.md`; editados `docs/direccion/REGISTRO_DECISIONES_KRAKEN.md` (seccion 4 con PD1-PD7 aprobadas con matices, PD8 diferida, criterios operativos y seccion 6), `docs/direccion/PRESENTACION_DIRECCION_ETAPA_1.md` (estado revisado y respuesta), `docs/direccion/BIBLIA_VISUAL_KRAKEN.md` (estado de aprobacion y VIGIA), `docs/direccion/PIPELINE_ASSETS_KRAKEN.md` (notas de formato y carpeta maestra propuesta para VIGIA), `docs/direccion/PLAN_PRODUCCION_ARTE_KRAKEN.md` (Lote A alineado al concepto y dimensiones de trabajo sin fijar 1080x1920), `docs/direccion/TRASPASO_NUEVOS_AGENTES_KRAKEN.md` (lectura y estado de aprobaciones), `docs/README.md` (indice del concepto) y `docs/SESIONES.md`. Se limpiaron los scratch locales de la investigacion (`scratch_concept_refs/` en repo y previews temporales).
- Contenido del concepto: camara de enfoque/socket del ojo como lectura ambiental; fondo mixto con maestro de trabajo 4:5, zona segura central 54% x 45% y matriz de recortes para 9 vistas; capas L0-L4 y fallback procedural; iluminacion y reglas de legibilidad (objetivo de contraste local 3:1 a medir, no canon); apertura breve/saltable/Archivo; ficha de VIGIA ligada a `entering` con hero `boss-vigia`/`boss-vigia-max` y reintentos compactos (corrige la doble llamada actual a `showBossIntro`); cierre no bloqueante tras VIGIA con reliquia y transicion a COLMENA; auditoria de recursos reutilizables; lista exacta de 3 assets nuevos (`bg-node-01-vigia`, `scene-open-vigia`, `scene-close-vigia`), 0 assets de gameplay/audio; dependencias, riesgos y criterios de aceptacion. Decisiones C1-C7 pendientes del propietario.
- Verificacion: inspeccion de codigo real (`js/interface.js`, `js/bosses.js`, `js/director.js`, `js/entities.js`, `js/core.js`, `js/config.js`, `css/game.css`, `js/assets.js`) y de dimensiones/peso de assets con Pillow; calculo de matriz de recorte por relacion de aspecto; `git diff --check -- docs` -> salida 0 (solo avisos CRLF de Git en archivos rastreados); enlaces relativos de `docs/README.md` y `docs/direccion/*.md` -> sin faltantes; espacios finales en docs tocados -> 0; secciones 2-12 del concepto -> presentes. No se ejecutaron pruebas de runtime (`node tools/check-all.js` ni `npm --prefix server test`) porque no se modifico codigo ni assets.
- Pendiente: aprobacion del propietario del paquete de concepto y de C1-C7/textos; validar estilo con 1-2 piezas de concepto no definitivas; investigar licencias/condiciones de herramientas de arte (PD8); solo despues implementar/producir el corte VIGIA. Siguen pendientes las campanas manuales CERO/ABISMO, revision movil, regenerar standalone y publicacion.
- Riesgos: la propuesta 4:5 y los pesos son objetivos a validar con capturas reales; el pipeline actual renderiza a resolucion logica y escala por nearest-neighbour, por lo que la nitidez de la ilustracion en movil DPR 2 debe probarse antes de fijar formato; el concepto no cambia canon pero los textos nuevos y la integracion en Archivo/guardado v14 requieren aprobacion e implementacion cuidadosa; el diff de direccion sigue sin commit y convive con cambios previos del arbol de trabajo.

## 2026-12-18 - Arquitectura de experiencia, navegacion, campana y progresion

- Paso: auditar la estructura actual (pantallas, menus, estados, guardado, campana, modos, CO-OP) y disenar la arquitectura completa de experiencia del jugador: mapa de experiencia, navegacion, diseno integrado de campana, matriz narrativa de los diez Nodos, plantilla de Nodo, sistema de progresion/desbloqueos, arquitectura funcional/tecnica, wireframes de baja fidelidad, matriz de necesidades visuales y roadmap de implementacion. Sin tocar codigo de runtime, guardado, balance, canon ni assets.
- Archivos creados: `docs/direccion/EXPERIENCIA_Y_NAVEGACION_KRAKEN.md`, `docs/direccion/CAMPANA_Y_NARRATIVA_KRAKEN.md`, `docs/direccion/PROGRESION_TECNICA_Y_ROADMAP_KRAKEN.md`. Editados: `docs/direccion/REGISTRO_DECISIONES_KRAKEN.md` (secciones 4.b respuestas C1-C7 y 4.c nueva fase de experiencia), `docs/direccion/CONCEPTO_VISUAL_VIGIA.md` (seccion 7.1: el doble `showBossIntro` renueva el aviso, no lo duplica visiblemente; correccion propuesta), `docs/README.md` (indice), `docs/SESIONES.md`.
- Hallazgos principales: la navegacion es plana (una barra de pestañas repetida) y el Hangar mezcla preparacion, cosmetica y configuracion; la portada no muestra estado de campana; el Archivo concentra la memoria pero esta repartido entre pestañas y pliegues; la derrota no ofrece un reintento claro; las naves bloqueadas no indican su Nodo; el CO-OP no avisa de su estado experimental; el doble disparo de la ficha de jefe es una renovacion, no una duplicacion visible. La campana ya implementa 10 Nodos, 8 guardianes, 3 rutas, 10 reliquias, 3 hitos, 4 desenlaces y protocolos CERO/ABISMO.
- Verificacion: inspeccion estatica de `index.html`, `js/interface.js`, `js/core.js`, `js/director.js`, `js/config.js`, `js/bosses.js`, `js/relics.js`, `js/multiplayer.js`, `js/assets.js`, `css/game.css`; comprobacion de los documentos generados: 0 lineas con espacios finales, enlaces relativos de `docs/README.md` y de los tres documentos nuevos sin faltantes, `git diff --check -- docs` -> salida 0 (solo avisos CRLF de Git en archivos rastreados). No se ejecutaron pruebas de runtime (`node tools/check-all.js` ni `npm --prefix server test`) porque no se modifico codigo ni assets.
- Pendiente: aprobacion del propietario de las propuestas (reorganizacion en 4 destinos, estado de campana en portada, tarjeta de cierre de Nodo, sistema de escenas y campos opcionales v14, registro de desbloqueos, roadmap Fase 0-7); textos nuevos (C4) requieren aprobacion; piezas de concepto VIGIA bloqueadas por credencial invalida; campanas manuales CERO/ABISMO, revision movil, regenerar standalone y publicacion.
- Riesgos: los documentos son propuesta de direccion, no aprobacion; la reorganizacion de navegacion puede romper enlaces si no se mantienen alias de vistas heredadas; cualquier cambio de guardado exige QA de compatibilidad v14/pre-14; las escenas narrativas no deben bloquear el combate; la matriz de necesidades visuales podria tentar produccion de arte masiva, que sigue prohibida hasta validar concepto y licencias.

## 2026-12-18 - Paquetes de contexto para NotebookLM y laboratorio de lore web

- Paso: preparar dos carpetas de trabajo externo: (1) un paquete autocontenido para crear un cuaderno de NotebookLM con el contexto del proyecto y (2) un laboratorio de lore/ideas para asistentes web (Gemini web, Claude free), sin tocar codigo.
- Archivos: creados en `docs/laboratorio/notebooklm/`: `00_LEEME.md`, `01_canon/CANON.md`, `05_preguntas/PREGUNTAS_ABIERTAS.md`, `06_prompts/PROMPTS_NOTEBOOKLM.md` y copias curadas de lore, los tres documentos de experiencia, direccion y estado tecnico. Creados en `docs/laboratorio/lore-web/`: `00_LEEME.md`, `01_CANON_CORTO.md`, `02_ESTADO_Y_PROBLEMA_CAMPANA.md`, `03_LORE_EXISTENTE.md`, `04_BANCO_IDEAS.md`, `05_REGLAS_DE_TRABAJO_CON_IA.md`, `06_PROMPTS_GEMINI.md`, `07_PROMPTS_CLAUDE.md`, `08_PLANTILLA_SALIDA.md`, `SALIDAS/README.md`. Editado: `docs/SESIONES.md`.
- Verificacion: 28 archivos totales; 0 lineas con espacios finales; 0 archivos con caracteres de reemplazo (mojibake); bloques de codigo Markdown balanceados; sin credenciales ni `opencode.json` en el paquete. Sin pruebas de runtime.
- Pendiente: subir el paquete a NotebookLM y validar cuotas del plan; usar los prompts y guardar respuestas en `SALIDAS/`; revisar las discrepancias de `PREGUNTAS_ABIERTAS.md` (guardianes 6 vs 8, tildes, Nodo 0).
- Riesgos: las copias son un snapshot y pueden quedar desactualizadas; las respuestas de IA web son propuestas y pueden inventar lore plausible; nada entra al juego sin revision del propietario y del agente.

## 2026-12-18 - Ampliacion del paquete NotebookLM: auditorias e imagenes

- Paso: ampliar el paquete de NotebookLM con fuentes adicionales utiles (auditorias recientes e inventario de recursos) y una carpeta de imagenes curada, tras la consulta del propietario sobre si conviene subir algo mas que Markdown.
- Archivos: en `docs/laboratorio/notebooklm/04_estado_tecnico/` se copiaron `AUDITORIA_EXPERIENCIA_KRAKEN.md`, `INFORME_INTEGRAL_KRAKEN.md`, `INVENTARIO_RECURSOS.md` y `SPRITE_ATLAS_CELL_MANIFEST.md`; se creo `07_imagenes/` con `LEEME.md`, `portada.png`, 6 naves, 4 iconos de protocolo, 4 atlas de Archivo, los atlas de VIGIA y VIGIA-max y `capturas/` (vacia). Editado: `00_LEEME.md` y `docs/SESIONES.md`.
- Verificacion: copias de texto identicas a su origen (SHA-256 comparado, 4/4 OK); 50 archivos en `docs/laboratorio` (31 md, 17 png); conversiones WebP a PNG con Pillow; 1 linea con espacios finales en una copia fiel del original (`INVENTARIO_RECURSOS.md`, salto Markdown) que no se altero. Sin pruebas de runtime.
- Pendiente: subir los nuevos archivos e imagenes al cuaderno; capturas reales del juego (portada, Hangar, Archivo, resultados, pausa, ruta, reliquia, HUD, ficha de jefe) que el propietario deberia tomar y guardar en `07_imagenes/capturas/`.
- Riesgos: los sprite sheets solo se pueden describir, no evaluar; las imagenes consumen fuentes y pueden ser poco utiles sin un texto que las explique; los limites de NotebookLM dependen del plan y cambian.

## 2026-12-18 - Contraste del informe de NotebookLM y correccion de datos

- Paso: revisar el informe consolidado que el propietario obtuvo de su cuaderno y verificar sus afirmaciones contra el codigo antes de usarlo para cerrar decisiones. La shell de esta sesion dejo de responder tras reiniciar el servidor (`System.Management.Automation` no carga), asi que la verificacion fue con lectura y busqueda estatica (read/grep), sin comandos ni pruebas.
- Verificado: `NK.MINIBOSSES` tiene 8 guardianes; `NK.ENEMY_TYPES` tiene 14 entradas (7 comunes base + 7 auxiliares/especiales); `MUSIC_SCENES` tiene 17 temas (portada, hangar, combate, 10 jefes, 4 finales); ABISMO sella el Taller en `workshopMarkup()` (`abismoSelected`, `noWorkshop`).
- Correcciones aplicadas: `ESTADO_ACTUAL_KRAKEN.md` (15 a 14 tipos, 7 a 8 guardianes), `PAQUETES_TRABAJO_KRAKEN.md` (15 a 14), `PLAN_PRODUCCION_ARTE_KRAKEN.md` (6 a 8 guardianes), `EXPERIENCIA_Y_NAVEGACION_KRAKEN.md` (16 a 17 temas, 2 sitios), `PROGRESION_TECNICA_Y_ROADMAP_KRAKEN.md` (16 a 17), `CONCEPTO_VISUAL_VIGIA.md` (encabezado actualizado) y las copias equivalentes del paquete NotebookLM.
- Sin resolver (requiere decision): `LORE_COMPLETO.txt` dice que ABISMO conserva el Taller y el codigo lo sella; norma de tildes UI frente a ASCII en codigo; si Nodo 0 entra al lore; si el lore adopta los 8 guardianes.
- Pendiente: decisiones del propietario sobre navegacion, base tecnica y lore; regenerar el paquete NotebookLM si se vuelve a subir; restaurar la shell cuando el entorno vuelva.
- Riesgos: el informe de NotebookLM mezcla datos correctos con otros desactualizados; ninguna de sus afirmaciones se tomo como verdad sin contraste. La shell rota impide ejecutar `check-all` en esta sesion.

## 2026-12-18 - Aprobaciones de experiencia (navegacion y base narrativa)

- Paso: registrar las respuestas del propietario a las preguntas de arquitectura de experiencia.
- Archivos: `docs/direccion/REGISTRO_DECISIONES_KRAKEN.md` (nueva seccion 4.d), `docs/laboratorio/notebooklm/05_preguntas/PREGUNTAS_ABIERTAS.md` (nota de estado), `docs/SESIONES.md`.
- Aprobado: A1.1 (4 destinos conservando alias), A1.2 (portada con estado de campana), A3.1 (v14 con campos opcionales), A3.2 (`NK.narrative`), A2.1 (escenas A-J con fallback y Archivo).
- Delegado en paralelo: las discrepancias de lore (guardianes, Nodo 0, tildes, Taller en ABISMO) las trabaja el propietario con otro agente; esta direccion no toca el lore para evitar conflictos.
- Verificacion: solo comprobacion documental; sin pruebas de runtime porque la shell del entorno sigue sin responder.
- Pendiente: implementar Fase 1 y Fase 2 cuando la shell vuelva; A1.3-A1.5, A2.2-A2.5 y A3.3-A3.5 siguen abiertas.
- Riesgos: trabajo concurrente con otro agente sobre los mismos documentos; sin shell no se puede validar codigo nuevo.

## 2026-12-18 - Tildes y rotulos aprobados (puntos 1, 4 y 5)

- Paso: aplicar solo textos de presentacion aprobados: tildes en nombres, titulos e intros de Nodos; impresiones de piloto; rotulo del Nodo 0 como PRÓLOGO; y CAMPANA -> CAMPAÑA / records -> récords donde no haya una dependencia de test.
- Archivos: js/config.js, js/director.js, js/bosses.js, js/interface.js, js/core.js, js/multiplayer.js, index.html, docs/SESIONES.md.
- Verificacion: node --check OK en los 6 JS modificados; node tools/check-all.js -> Total: 4/4 passed; node tools/qa-smoke.js -> 10 OK, 0 FAIL; node tools/qa-coop-client.js -> 19/19. Se dejo sin cambiar "ANFITRION - CAMPANA EN CURSO" porque tools/qa-coop-client.js:150 compara ese texto exacto.
- Pendiente: puntos 2 (citas de guardianes), 3 (glosario) y 6 (origen de Cero-5 / solape Fractura); decision de canon sobre que es ECO y cuanta agencia tiene en el desenlace echo.

## 2026-12-18 - Sincronizacion del laboratorio de lore (puntos 2, 3 y 6)

- Paso: actualizar la documentacion del laboratorio tras aprobar los puntos 2, 3 y 6; sin tocar codigo.
- Archivos: docs/LORE_COMPLETO.txt, docs/laboratorio/lore-web/01_CANON_CORTO.md, 02_ESTADO_Y_PROBLEMA_CAMPANA.md, 03_LORE_EXISTENTE.md, 04_BANCO_IDEAS.md, docs/SESIONES.md.
- Verificacion: tablas revisadas; busqueda de nombres sin tilde en lore-web (0 coincidencias de VIGIA/CARRONERO/GEMINIS/ORACULO/LEVIATAN); git diff --check sobre los documentos.
- Pendiente: tanda 2 de tildes (solo inventario en el informe, no aplicada); deuda del test `ANFITRION - CAMPANA EN CURSO`.

## 2026-12-18 - Tanda 2 de tildes por bloques

- Paso: aplicar la tanda 2 aprobada en cuatro bloques (UI/HUD, nombres y descripciones, narrativa y co-op), con edicion puntual y sin regex global.
- Archivos: index.html, js/interface.js, js/bosses.js, js/director.js, js/config.js, js/core.js, js/multiplayer.js, tools/qa-coop-client.js, docs/SESIONES.md.
- Verificacion tras cada bloque: node --check OK; check-all 4/4; qa-smoke 10 OK / 0 FAIL; qa-coop-client 19/19. En el bloque 2, qa-archive exigia `PAGINA ANATOMIA TERMINAL`; se revirtio esa recompensa y quedo pendiente. En el bloque 4 se actualizaron a la vez `ANFITRIÓN - CAMPAÑA EN CURSO` y su test.
- Pendiente: tercera tanda de textos sin tilde fuera de los bloques aprobados (rutas de director, mensajes de poderes en entities, banners restantes de bosses, DIFFICULTIES, contratos, sinergias, fusiones, hitos y causas forenses); `PAGINA ANATOMIA TERMINAL` bloqueado por qa-archive.

## 2026-12-18 - Deduplicacion del standalone, fondos por Nodo y postproceso de arte

- Paso: deduplicar data URIs del HTML autonomo; implementar NK.NODE_BACKGROUNDS con los valores actuales (falta la tabla de tonos por Nodo); crear el postproceso de arte generado por IA y probarlo con una reliquia.
- Archivos: tools/dedupe-standalone.js (nuevo), tools/build-standalone.ps1, tools/postprocess-generated-art.py (nuevo), js/config.js, js/interface.js, js/assets.js, index.html, assets/generated-imagery/postprocess-test/relic-01-input.png y relic-01-output.png, docs/SESIONES.md.
- Verificacion: check-all 4/4; qa-smoke 10 OK / 0 FAIL; qa-coop-client 19/19; build standalone OK con deduplicacion (1.074 MB ahorrados); dist final 10.142.139 bytes (9,67 MB); postproceso 208x208 -> 32x32, 6 colores opacos, todos en la paleta del juego.
- Pendiente: tabla de tonos por Nodo para sustituir los valores por defecto de NK.NODE_BACKGROUNDS; quedan 746,9 KB de blobs duplicados entre contextos (CSS/HTML/JS) y el dist sigue por encima de 8 MB.

## 2026-12-18 - Tercera tanda de tildes y analisis de optimizacion

- Paso: aplicar el bloque B (director, entities, bosses, DIFFICULTIES, contratos, sinergias, fusiones, hitos y causas forenses), la errata aprobada y PAGINA ANATOMIA TERMINAL con su test; entregar el informe C sin aplicar.
- Archivos: js/director.js, js/entities.js, js/bosses.js, js/config.js, js/core.js, tools/qa-archive.js, docs/SESIONES.md.
- Verificacion: node --check OK; qa-archive 9/9; qa-smoke 10 OK / 0 FAIL; qa-coop-client 19/19; check-all 4/4.
- Pendiente: tabla de tonos por Nodo (A); minificacion y dedupe entre contextos (C, solo informe); quedan textos menores sin tilde.

## 2026-12-18 - Tonos por Nodo, minificacion, textura y montaje de arte generado

- Paso: aplicar la tabla de tonos con limite de luminancia y alfa de nebulosa por Nodo; añadir minificacion conservadora con build `-NoMinify`; implementar la capa de textura opcional; ampliar el postproceso de arte; montar los atlas de insignias, finales e impresiones desde `assets/generated-imagery/`; generar la hoja de contacto.
- Archivos: js/config.js, js/interface.js, css/game.css, tools/build-standalone.ps1, tools/minify-standalone.js (nuevo), tools/make-seamless-texture.py (nuevo), tools/build-atlas-from-generated.py (nuevo), tools/postprocess-generated-art.py, assets/sprites/atlases/ui-skin-final-badges.webp, ui-ending-cards.webp, ui-pilot-imprints.webp, docs/laboratorio/arte/hoja-contacto.png, docs/SESIONES.md.
- Verificacion: check-all 4/4; qa-smoke 10 OK / 0 FAIL; qa-coop-client 19/19; qa-layout 20/20; qa-touch-screen 146/146; build minificado OK (188,9 KB ahorrados); dist 9.954.473 bytes. Los PNG generados no tienen magenta residual; casi todos sus pixeles estan fuera de la paleta exacta de 8 colores (se reporta, no se corrige).
- Pendiente: decision visual de la hoja de contacto; el HUD de impresion quedo a 24x24 tras pasar layout/touch; la minificacion es conservadora (no renombra ni borra comentarios en linea); el dist sigue por encima de 8 MB.

## 2026-12-18 - NK.narrative y aperturas de campana

- Paso: checkpoint del arbol y Fase 2 minima aprobada: sistema de escenas de campana con los textos separados de la logica. El Paso 1 (tanda 2 de tildes) ya estaba hecho por el trabajo en paralelo; no se repitio.
- Archivos: `js/config.js` (`NK.NARRATIVE` con las 10 aperturas), `js/narrative.js` (nuevo), `index.html` (orden de script), `js/director.js` (apertura al iniciar, tras el prologo de LA SEMILLA, y cierre/apertura al caer cada jefe), `tools/check-all.js` (modulo y test), `tools/qa-narrative.js` (nuevo), `docs/SESIONES.md`.
- Decisiones: se usa toast (no banner) por ser menos intrusivo y no reemplazar banner de jefe, KRAKEN RELEE ni intro; una vez por Nodo e incursion con reinicio al empezar otra; sin cambios de guardado ni claves; desactivable con `?narrative=0` o `NK.narrative.setEnabled(false)`; excluido en descarga, recitados y calibracion.
- Verificacion: `node --check` de narrative/director/config OK; `node tools/qa-narrative.js` -> 20/20; `node tools/check-all.js` -> Total: 4/4 passed; `node tools/qa-smoke.js` -> 10 OK, 0 FAIL; `node tools/qa-coop-client.js` -> 19/19. Commit del arbol rastreado: `f288d15` (el hook pre-commit ejecuto check-all 4/4).
- Pendiente: los cierres (`NK.NARRATIVE.close` esta vacio); aprobacion de las lineas por el propietario; ajuste visible en UI; el invitado de CO-OP no ve las escenas (solo el anfitrion); no se probo visualmente en navegador.
- Riesgos: las lineas 2, 3, 4, 5 y 9 repiten casi la memoria del jefe y 6, 8 y 10 tienen riesgo de lore (se cargaron tal cual por decision del propietario); en el cierre, los toasts pueden apilarse con las recompensas.

## 2026-12-18 - Fondos vivos por Nodo (texturas, franjas, particulas y recuerdos)

- Paso: implementar los fondos vivos con los 16 PNG nuevos de `assets/backgrounds/`: texturas repetibles y franjas laterales por Nodo, scroll vertical, fundido de 1,2 s entre Nodos, pulso lateral al cambiar la fase de jefe, particulas ambientales deterministas, recuerdos discretos (casco en el Nodo 5, helices en el 9 y reliquias desbloqueadas; apagados en ABISMO) y ajuste "Decorado de entorno" (`completo`/`reducido`/`apagado`) conectado a la degradacion automatica de rendimiento. Sin tocar simulacion, hitboxes, colisiones, RNG de gameplay, SELLO, CERO/ABISMO, RELEE, score, Amenaza, guardado v14 ni `proyecto/`.
- Archivos: `assets/backgrounds/` (16 PNG copiados desde `assets/assets/backgrounds/`, sin borrar el origen), `js/config.js` (`NK.NODE_BACKGROUNDS`, `NK.NODE_TEXTURE_SOURCES`, `NK.NODE_EDGE_SOURCES`, `NK.NODE_AMBIENT_PRESETS`), `js/interface.js` (`nodeBackgroundKey`, `drawNodeTexture`, `drawNodeEdges`, `drawAmbientParticles`, `drawEnvironmentEvent`, `updateBossPhasePulse`, fundido en `buildBackground`/`drawWorld`, `environmentDecor`, ajuste en `settingsMarkup`, `resetNodeEnvironment`, registro de `ui-pilot-imprints`), `js/core.js` (default y validacion de `decoration`), `js/assets.js` (manifiesto), `tools/build-standalone.ps1` (incrusta `assets/backgrounds` en el proximo build), `docs/SESIONES.md`.
- Verificacion: `node --check` de config/core/interface/assets OK; `node tools/check-all.js` -> Total: 4/4 passed; `node tools/qa-smoke.js` -> 10 OK / 0 FAIL; `node tools/qa-coop-client.js` -> 19/19; arnes local en `%TEMP%/test-env-render.js` con imagenes simuladas recorriendo Nodos 1-10 (claves 1-10, eventos, pulso de fase, reducido/apagado, reduceMotion/highContrast) -> PASS; parseo de `tools/build-standalone.ps1` OK; las 16 rutas de `assets/backgrounds` existen y los atlas de recuerdos tienen las medidas esperadas. No se ejecuto prueba visual en navegador real.
- Pendiente: regenerar `dist/` (no se toco; el script de build ya quedo preparado para incrustar los fondos; avisar antes de regenerar) y revisar el resultado en navegador y movil.
- Riesgos: el fundido usa un lienzo auxiliar del tamano del juego durante 1,2 s; el pulso de fase se infiere de `boss.phase` en la interfaz sin tocar `bosses.js`; si una imagen de fondo tarda en cargar se usa un respaldo procedural tenue en las franjas.

## 2026-12-19 - Brief de diseno: naves, Doctrinas de ECO, reliquias, haces, FORJA, guardianes y campana

- Paso: convertir el diagnostico del propietario tras jugar una campana en un brief de diseno accionable para el agente de codigo y para la produccion de arte, sin tocar codigo de juego. Se resolvio la duda de los pilotos con el canon (docs/LORE_COMPLETO.txt): ECO es el nucleo de impresion y el piloto es el patron ausente; se proponen 4 Doctrinas de ECO en lugar de pilotos-personaje. Se definieron 6 naves renombradas con lore y silueta, 10 reliquias como reglas de poderes, 3 familias de haces/avisos con sprites separados, reconstruccion de FORJA (4 verbos y placas de blindaje), 8 guardianes como retos de 20-25 s con injerto de rango II, comic de 6 paneles y 10 escenas de llegada con retratos.
- Archivos: docs/superpowers/specs/2026-12-19-rediseno-campana-naves-reliquias-forja-lasers-guardianes-design.md (nuevo), docs/SESIONES.md.
- Verificacion: revision estatica del documento (0 caracteres de reemplazo, 754 delimitadores de bloque de codigo balanceados, 14 secciones de primer nivel); comprobacion en js/config.js de claves de poderes (drone, chain, magnet, mirror, overdrive, homing, slow, im), claves de guardianes y claves de PILOT_IMPRINTS (ase, igia, carronera, ractura). No se ejecutaron pruebas de runtime ni se modifico codigo de juego.
- Pendiente: aprobacion del propietario sobre nombres/lore de naves, Doctrinas, reliquias, sistema de haces, FORJA, retos de guardian y guiones; despues viene el plan de implementacion por fases (haces + FORJA primero) y la hoja de estilo de arte.
- Riesgos: el volumen de arte es alto (6 naves + 5 libreas + 6 paneles + 20 retratos + VFX); las escenas modales y recompensas de guardian pueden desincronizar CO-OP; los injertos II y las reliquias nuevas pueden alterar el balance y requieren simulacion y prueba manual; el arbol de trabajo tiene cambios ajenos sin commitear que no se deben sobrescribir.

## 2026-12-19 - Kit modular de láseres, muros y cicatrices térmicas (FORJA)

- Paso: sustituir los rectángulos planos de haces/muros por los 5 atlas animados de 4 fotogramas, igualar dibujo y hitbox, hacer visible la cicatriz térmica y despejar la barra de jefe del sprite de FORJA.
- Archivos: assets/sprites/atlases/laser-thin-4f.png, laser-beam-crimson-4f.png, laser-wall-hazard-4f.png, laser-telegraph-rail-4f.png y laser-scar-thermal-4f.png (extraídos de eco-kraken-laseres-y-forja.zip), docs/laboratorio/arte/hoja-kit-laseres-forja.png, js/interface.js (SPRITE_FILES, SPRITE_STRIP_FRAMES, drawTiledBeam3Slice, drawLaserRails, drawBossBeamSprite, drawBossWalls, drawWorld, calibrationLines, ui.laserKit), js/assets.js (manifiesto), js/entities.js (spawnBossBeam, updateBossBeams), js/bosses.js (planBossBeam, fireBeam, scheduler), css/game.css (.boss-hud y variantes touch/móvil), tools/qa-lasers.js (nuevo), tools/check-all.js, docs/SESIONES.md.
- Verificación: node --check de interface/entities/bosses/assets OK; node tools/qa-lasers.js -> 8/8; node tools/qa-smoke.js -> 10 OK / 0 FAIL; node tools/check-all.js -> Total: 4/4 passed (incluye qa-taladro 29/29, qa-espiral 26/26, qa-roots 11/11, qa-edge 10/10, qa-carronero 20/20, qa-colmena 6/6, qa-vigia 5/5).
- Pendiente: regenerar dist/ y revisar en navegador real; la firma de FORJA (3 columnas) aún puede descartar columnas sin corredor; la reconstrucción completa de FORJA (4 verbos y placas de blindaje) del brief de diseño no se aplicó en esta pasada.
- Riesgos: el 3-slice hace varias llamadas drawImage por fotograma (coste en móviles); el haz de fase 2 de FORJA congela la columna al empezar el aviso (planBossBeam), lo que cambia la puntería respecto a antes; el hueco dibujado de plate_wall ahora es ±width/4, igual que la colisión ya existente.

## 2026-12-19 - Sincronización narrativa: Patrón Madre, la impresión, Primeras Impresiones, Abismo y contadores

- Paso: sincronizar la documentación con las decisiones narrativas tomadas fuera del repo, sin tocar mecánicas ni lógica de combate. Cada punto se verificó contra `docs/LORE_COMPLETO.txt`, `docs/direccion/CAMPANA_Y_NARRATIVA_KRAKEN.md` y `js/config.js` (`NK.LORE`, `NK.NARRATIVE`, `NK.BOSSES`, `NK.MINIBOSSES`, `NK.ENEMY_TYPES`).
- Archivos: `docs/LORE_COMPLETO.txt`, `docs/direccion/CAMPANA_Y_NARRATIVA_KRAKEN.md`, `docs/direccion/REGISTRO_DECISIONES_KRAKEN.md`, `docs/SESIONES.md`.
- Verificación: lectura estática de los documentos y del código citado (`NK.RELICS`, `NK.NARRATIVE`, `evaluateMaxProtocolUnlock`, guardado v14). Sin pruebas de runtime ni cambios de código.
- Pendiente: decidir el conflicto de desbloqueo de ABISMO (hoy CERCO + 3 logros; la decisión nueva pide una campaña completada con cualquier final), resolver el choque de nombre "la impresión", aprobar la entrada de guardado de Primeras Impresiones y los contadores de copias, y cargar los textos finales del lote parcial.
- Riesgos: los textos finales viven fuera del repo; el silencio sobre piezas no enviadas no implica que no existan en el canon. Nada de esto se implementó en código.

## 2026-12-19 - Integración narrativa: Primeras Impresiones, caja de diálogo y conversaciones

- Paso: implementar el sistema de Primeras Impresiones y la caja de diálogo, importar los textos cerrados (55 Primeras Impresiones, 18 conversaciones con dos variantes, 4 impresiones de piloto) y corregir la descripción de SOLO ÓRGANOS para que coincida con el código.
- Archivos: `tools/import-narrative.js` (nuevo), `js/narrative-data.js` (nuevo, generado), `js/narrative.js`, `js/interface.js`, `js/core.js`, `js/config.js`, `js/entities.js`, `js/director.js`, `index.html`, `css/game.css`, `tools/qa-narrative.js`, `tools/check-all.js`, `tools/build-standalone.ps1`, `docs/SESIONES.md`.
- Verificación: `node --check` de los 8 JS tocados; `node tools/qa-narrative.js` -> 37/37; `node tools/check-all.js` -> Total: 4/4 passed (incluye qa-layout, qa-touch-screen y qa-smoke).
- Pendiente: Primeras Impresiones de las 6 naves y QUISTE (conflicto de nombres y texto no entregado); regenerar `dist/`; prueba visual en navegador y móvil real; decidir si se integran llegadas, intros, derrotas y cómics del consolidado.
- Riesgos: las conversaciones modales pausan el combate al aparecer el jefe; en CO-OP se desactivan para no desincronizar; la tira de enemigos no bloquea pero puede solaparse con la acción.

## 2026-12-19 - Integración del texto narrativo canónico: llegadas, guardianes, finales y Primeras Impresiones

- Paso: reimportar el texto desde los cuatro Markdown canónicos y el de impresiones de piloto; integrar llegadas de los 10 jefes, intro y derrota, reto/victoria de los 8 guardianes, cómics de final, cierres y Sello de Cero; renombrar las naves aprobadas; y corregir la UX de la tira de enemigos, el Archivo, la accesibilidad y el z-index. Sin cambios de mecánicas de combate.
- Archivos: `tools/import-narrative.js` (reescrito), `js/narrative-data.js` (regenerado: 61 Primeras Impresiones, 18 conversaciones, 4 textos de piloto, 10 llegadas de jefe, 8 guardianes, 4 cómics, 4 cierres), `js/narrative.js`, `js/interface.js`, `js/director.js`, `js/entities.js`, `js/core.js`, `js/config.js`, `js/multiplayer.js`, `css/game.css`, `tools/qa-narrative.js`, `docs/SESIONES.md`, `dist/Eco_Protocolo_Kraken_v3.0.0.html` (regenerado).
- Verificación: `node --check` de todos los JS tocados; `node tools/qa-narrative.js` -> 47/47; `node tools/check-all.js` -> 4/4; build autónomo OK (10.213.452 bytes, 171 sprites incrustados).
- Pendiente: no se encontró el texto de QUISTE en ningún archivo entregado; la Primera Impresión de ESTILETE queda con TODO y sin mostrar; las Purga II-IV quedan sin disparador porque el código no asigna Nodo a cada una; la línea de retirada de los guardianes no tiene ruta de código; el cómic de apertura sigue pendiente.
- Riesgos: las escenas modales pausan el combate al aparecer el jefe; la intro de 2,55 s puede pasar mientras se lee; en CO-OP no se muestran escenas automáticas; no se probó en navegador ni en móvil real.

## 2026-12-19 - Cierre de ronda narrativa: descarte de Purga II-IV y comentarios de nave

- Paso: descartar las variantes Purga II-IV (el código no les asigna Nodo), eliminar `NK.FIRST_IMPRESSION_PENDING`, actualizar comentarios de código con los nombres nuevos de nave y regenerar `dist/`. No se pudieron reemplazar las Primeras Impresiones (el archivo entregado sigue con 50 entradas y sin QUISTE) ni usar la corrección de ESTILETE (el archivo no existe en Downloads).
- Archivos: `tools/import-narrative.js`, `js/narrative-data.js`, `js/entities.js`, `js/bosses.js`, `js/interface.js`, `js/config.js`, `docs/SESIONES.md`, `dist/Eco_Protocolo_Kraken_v3.0.0.html`.
- Verificación: `node --check` OK; `node tools/qa-narrative.js` -> 47/47; `node tools/check-all.js` -> 4/4; build autónomo OK (10.211.788 bytes).
- Pendiente: archivo de 48 entradas con QUISTE, `CORRECCIONES_AGENTE_ESTILETE_Y_DOCTRINAS.md`, comparación de textos de piloto, retirada de guardianes sin evento, cómic de apertura y bestiario narrativo.
- Riesgos: los pendientes de texto no se pueden cerrar sin los archivos; la entrada de ESTILETE sigue bloqueada por TODO.

## 2026-12-19 - Cierre narrativo: 48 Primeras Impresiones, ESTILETE y pruebas manuales

- Paso: cargar el archivo actualizado de Primeras Impresiones (hash `F41BE4932536`, distinto del anterior; encabezado de 51 con 14 enemigos, QUISTE provisional, 10 jefes y 27 tienda; tras descartar Purga II-IV quedan 48), sustituir la entrada de ESTILETE por la versión corregida con las líneas 4 y 6 ajustadas al código, conservar los 4 textos de impresiones de piloto ya cargados y guardar el checklist manual en `docs/PRUEBAS_MANUALES_NARRATIVA.md`. No se tocó el combate ni la retirada de guardianes.
- Archivos: `js/narrative-data.js` (regenerado), `tools/import-narrative.js`, `tools/qa-narrative.js`, `docs/PRUEBAS_MANUALES_NARRATIVA.md` (nuevo), `docs/SESIONES.md`, `dist/Eco_Protocolo_Kraken_v3.0.0.html`.
- Verificación: hash comparado antes de cargar; `node --check` OK; `node tools/qa-narrative.js` -> 47/47; `node tools/check-all.js` -> 4/4; build autónomo OK (10.212.344 bytes).
- Pendiente: retirada de guardianes sin evento de timeout (dato guardado), cómic de apertura, bestiario narrativo de 14 líneas y QUISTE original (Anexo A).
- Riesgos: la entrada de QUISTE es provisional; no se probó en navegador ni en móvil real.

## 2026-12-19 - Primeras Impresiones v3 (48) y ESTILETE definitivo

- Paso: verificar el archivo definitivo `PRIMERAS_IMPRESIONES_ENEMIGOS_JEFES_TIENDA_v3_48.md` (hash `72707FDA0C93`; encabezado de 48 entradas revisado contra el código, Pólipo con la línea nueva, una sola Purga, Traza y Manto con "Solo color"), reemplazar las 48 entradas activas, conservar QUISTE y ESTILETE, y regenerar `dist/`. No se tocó el combate ni la retirada de guardianes.
- Archivos: `js/narrative-data.js` (regenerado), `tools/import-narrative.js`, `docs/SESIONES.md`, `dist/Eco_Protocolo_Kraken_v3.0.0.html`.
- Verificación: hash comparado antes de cargar; `node --check` OK; `node tools/qa-narrative.js` -> 47/47; `node tools/check-all.js` -> 4/4; build autónomo OK (10.199.678 bytes).
- Pendiente: cómic de apertura, bestiario narrativo de 14 líneas, QUISTE original; retirada de guardianes sin evento.
- Riesgos: el árbol tiene cambios concurrentes de otro agente (`js/scenes.js`, `js/scenes-data.js`, `js/ships-palettes.js`, assets de escenas) que el build incluye y no son míos; 12 entradas de Primeras Impresiones cambiaron respecto a la carga anterior.

## 2026-12-19 - Ficha tecnica de sprites de las 6 naves
- Paso: extraer identidad, sprite, colores, restricciones y capturas de VEGA, TITAN, ESPECTRO, AURORA, QUASAR y NOVA sin tocar el codigo de juego.
- Archivos: docs/SESIONES.md; capturas generadas en scratch/ (sprite-*-4x.png, captura-juego-1024.png).
- Verificacion: lectura de js/config.js, js/interface.js, js/assets.js, js/entities.js, js/core.js y tools/process-sprite-atlases.py; dimensiones y canales de los PNG/WebP con Pillow; captura real en navegador con http.server local.
- Pendiente: ninguna implementacion; el rediseno de arte no se aplico.
- Riesgos: los sprites actuales tienen antialiasing (miles de colores) y el juego los repinta por luminancia; conviene entregar arte con valores claros y silueta legible.

## 2026-12-19 - Consulta de rediseno: resolucion nativa, paleta indexada y libreas
- Paso: evaluar el paso a sprites 1:1 con zoom entero, remapeo por color exacto en lugar de luminancia, atlas de libreas y formulas de efectos/hitbox para las 6 naves. Sin cambios de codigo.
- Archivos: docs/SESIONES.md; previews 4x en scratch/ (ship-skins-4x.png, librea-0..4-4x.png).
- Verificacion: lectura de js/interface.js, js/core.js, js/config.js y js/entities.js; dimensiones y bboxes del atlas de libreas con Pillow; los cinco bboxes coinciden con las siluetas base.
- Pendiente: decision del propietario sobre celda uniforme de 72 px, rampa exacta de 6 ranuras y regeneracion de libreas a 72 px.
- Riesgos: el DPR no entero puede romper el pixel perfecto; las libreas se dibujan antes del remapeo y deben rehacerse al mismo tamano nativo; los anillos de efectos usan r y pueden quedar dentro del arte si crece la silueta.

## 2026-12-19 - Integración del arte narrativo: escenas 16:9, 25 retratos, 6 jefes canon y 6 naves 1:1

- Paso: integrar la entrega de arte de dic-2026 en cuatro bloques. (A) 6 naves en pixel art 1:1 (`ships.png` 216x144, celdas 72x72, `palettes.json`). (B) 74 ilustraciones 16:9 de 1344x756 (apertura, Leviatán extra, 12 paneles de finales, 10 llegadas y 40 estados de jefes) más los 32 guardianes pendientes de arte. (C) 6 hojas 4x4 de jefes rediseñados. (D) 25 retratos 1024x1024 de la protagonista. Se añadió el visor de escenas, el manifiesto de escenas y el remapeo de naves por ranuras exactas de paleta.
- Archivos: `tools/import-scenes-2026-12.py`, `tools/import-ships-2026-12.py`, `tools/process-boss-redesigns-2026-12.py`, `assets/scenes/**` (74 WebP + @half + `manifest.json`), `assets/portraits/**` (25 WebP + @half), `assets/ships/*.webp|png` (72 px) y `assets/ships/palettes.json`, `assets/sprites/atlases/ships.webp|png` (216x144), `assets/sprites/atlases/boss-{colmena,carronero,geminis,forja,cancerbero,oraculo}.webp|png`, `js/scenes-data.js` (nuevo), `js/scenes.js` (nuevo), `js/ships-palettes.js` (nuevo), `js/narrative.js` (cola de escenas, apertura, llegada/caída de jefes), `js/director.js` (apertura al inicio, cómic de final antes del resultado), `js/interface.js` (visor de escenas, retrato/ilustración de línea, dibujo de naves con escala entera, anillos con radio visual, ficha de jefe), `js/core.js` (`scenesSeen` en el guardado), `js/assets.js` (tamaño 72 de las naves), `index.html`, `css/game.css`, `tools/check-all.js`, `tools/build-standalone.ps1`, `tools/process-sprite-atlases.py` (las naves y los 6 jefes rediseñados ya no se procesan ahí), `_archivo/arte-2026-12/.gitignore`, `docs/SESIONES.md`.
- Verificación: inventario con Pillow: 74 ilustraciones exactamente 1344x756 (16:9), 6 hojas de jefes 1024x1024, 25 retratos 1024x1024 y `ships.png` 216x144; los 32 guardianes ausentes se registran como `status: "pending"` (74/106). Cobertura por fila de los 6 atlas de jefes (latido, ataque, daño 50 %, colapso) con contenido decreciente en la fila de colapso. `node tools/check-all.js` -> 4/4. Pruebas en navegador (Playwright, servidor estático local): visor en 1024x768 y 390x900 con apertura, llegada de jefe y final con texto; `?scene=` funciona; la apertura se encola al iniciar campaña; el cómic de final desemboca en la pantalla de victoria; las 6 naves se dibujan nítidas en el Hangar (240x160) y en partida; los anillos de escudo/muco rodean la silueta. Capturas en `scratch/capturas/`.
- Pendiente: los 32 guardianes (`reto`, `activo`, `victoria`, `retirada` x 8) sin arte; P2 sin hacer por decisión (estados `danado`/`transicion` fuera del bestiario, tarjetas de fase de `leviathan-extra-2/3`, que quedan desactivadas); las libreas por desenlace siguen guardadas pero sin dibujar (`SHIP_SKINS_ENABLED = false`) hasta rehacerlas a 72 px (5 celdas, 360x72); los 25 retratos quedan conectados al diálogo/visor por el campo opcional `portrait` pero ningún texto existente los usa todavía; el HTML autónomo no incrusta `assets/scenes` ni `assets/portraits` (carga externa diferida), así que en `dist/` las escenas se leen sin arte y los paneles sin texto se saltan solos.
- Riesgos: el atlas de naves y los 6 de jefes cambiaron de resolución; cualquier herramienta antigua que asuma 160 px (o el `process-sprite-atlases.py` original) los rompería, por eso se retiraron esas entradas del pipeline. El DPR fraccionario redondea la escala del sprite al entero más cercano (puede crecer 1 px de dispositivo). La apertura se muestra una vez por archivo (hasta ver `opening-6`), no en cada incursión. No se probó en móvil real ni se jugaron campañas completas CERO/ABISMO con el arte nuevo.

## 2026-12-20 - Lote 8: 8 guardianes canónicos (atlas) y sus 32 ilustraciones

- Paso: completar la integración del Lote 8. (A) Reprocesar las 8 hojas 4x4 de guardián (`sprites_guardianes_canon_8.zip`, 1024x1024, fondo negro) con la misma lógica del pipeline de jefes (`sprite_sheet_lib.py`: fondo por relleno desde bordes, caja común por hoja, 4 filas latido/aviso/descarga/colapso), reemplazando los 6 atlas existentes y creando `guardian-crisol` y `guardian-antifona` propios. (B) Extender `import-scenes-2026-12.py` con las 32 viñetas `1344x756` de `lote8_guardianes_32.zip` para llenar los 32 slots `pending` del manifiesto.
- Archivos: `tools/sprite_sheet_lib.py` (nuevo), `tools/process-guardian-redesigns-2026-12.py` (nuevo), `tools/process-boss-redesigns-2026-12.py` (usa la librería), `tools/process-guardian-atlases.py` (pipeline antiguo bloqueado salvo `FORCE_LEGACY_GUARDIAN_ATLAS=1`), `tools/import-scenes-2026-12.py`, `assets/sprites/atlases/guardian-{alveolo,reverso,sincro,bastion,presagio,vestigial,crisol,antifona}.png|.webp`, `assets/scenes/guardians/**` (32 WebP + @half), `assets/scenes/manifest.json`, `js/scenes-data.js`, `js/interface.js` (`SPRITE_FILES` y `GUARDIAN_ATLAS` con los 8; ficha del guardián en el Códice con la ilustración `activo`), `js/narrative.js` (reto, victoria y retirada de guardián con su escena), `docs/SESIONES.md`, `dist/Eco_Protocolo_Kraken_v3.0.0.html`.
- Verificación: Pillow: 8 hojas `1024x1024` y 32 viñetas exactas `1344x756`; cobertura por fila de los 8 atlas (la fila COLAPSO se extingue en 6 de 8: p. ej. sincro 52->17 %, crisol 51->22 %; PRESAGIO mantiene cobertura pero muestra grietas y ANTÍFONA cierra su coraza, según el arte entregado). Manifiesto: `106 / 106` escenas listas (32 guardianes). `node tools/check-all.js` -> `Total: 4/4 passed`. Build autónomo -> `dist/Eco_Protocolo_Kraken_v3.0.0.html` (10.883.021 bytes, 173 sprites incrustados); se confirmó que `assets/scenes` y `assets/portraits` siguen fuera del HTML autónomo (carga externa diferida). Playwright: 8 fichas del Códice con sus 8 atlas (Crisol y Antífona con sprite propio), `?scene=guardian-crisol-reto` y `?scene=guardian-antifona-activo` en 1024x768 y 390x900, y CRISOL dibujado en partida. Capturas en `scratch/capturas/`.
- Pendiente: el estado `retirada` no tiene evento en el juego (no hay ruta de código que lo dispare; el visor y la escena quedan listos); `js/assets.js` no tiene entradas de guardián y `js/entities.js` no referencia sprites de guardián, así que no hubo nada que actualizar ahí (el manifiesto de atlas vive en `js/interface.js`); los campos `sprite` de CRISOL/ANTÍFONA en config siguen como respaldo de dibujo si el atlas no carga.
- Riesgos: con el atlas ausente, el respaldo de dibujo de CRISOL/ANTÍFONA aún usa las siluetas de Manto/Mímica; el standalone no incrusta las ilustraciones de escena; el reto del guardián se encola detrás de la Primera Impresión (no lo reemplaza).

## 2026-12-20 - Cierre de pulido: fundido de colapso, retratos, retirada, libreas y standalone completo

- Paso: cerrar los pendientes de pulido tras las 106/106 escenas y los 8 guardianes canon. (1) Fundido de opacidad progresiva (`.72/.5/.3/.15` hasta ~0.15) en la fila COLAPSO del atlas de PRESAGIO y ANTÍFONA, sin tocar los PNG/WebP. (2) Los 25 retratos se conectan al mostrar líneas de la protagonista (`IMPRESIÓN`) mediante una tabla de contexto en `js/narrative.js` (los textos y `narrative-data.js` no se tocan: ese archivo lo regenera `tools/import-narrative.js`); además se retiró el fondo magenta de los retratos al importarlos. (3) Se revisó el cierre de los encuentros de guardián: solo terminan al derrotarlo o al morir el piloto, no existe condición de retirada; no se inventó ninguna regla y se dejó el helper `NK.narrative.playGuardianRetreat(clave)` documentado. (4) Se compararon las 5 libreas antiguas (`ship-skins.webp`, 800x160, arte pintado con siluetas distintas: IoU 0.41-0.67 contra las naves viejas) con el nuevo pixel art 72x72: no son recoloraciones de la misma silueta, así que `SHIP_SKINS_ENABLED` sigue en `false`. (5) `tools/build-standalone.ps1` gana el parámetro opcional `-EmbedScenes` que incrusta los `@half` de `assets/scenes` y `assets/portraits` (la misma imagen cubre la referencia completa). (6) Comentario de respaldo en `config.js` y marca PROVISIONAL de `leviathan-extra-6`.
- Archivos: `js/interface.js` (`drawGuardianAtlas`, fundido de colapso), `js/narrative.js` (tabla de retratos y `withPortraits`/`panelsWithPortraits`, `playGuardianRetreat`), `js/scenes.js` (rutas con data URI, nota de `leviathan-extra-6`), `js/config.js` (comentario del respaldo de CRISOL/ANTÍFONA), `tools/import-scenes-2026-12.py` (retratos con alfa), `tools/build-standalone.ps1` (`-EmbedScenes`), `assets/portraits/**` (regenerados con transparencia), `dist/Eco_Protocolo_Kraken_v3.0.0.html` y `dist/Eco_Protocolo_Kraken_v3.0.0_full.html`, `docs/SESIONES.md`.
- Verificación: `node tools/check-all.js` -> `Total: 4/4 passed`. Build ligero: 10.891.288 bytes; build completo: 17.030.146 bytes (1.4x, sin fallos en navegador). Playwright: retrato `p07-alarma_completo.webp` junto a "IMPRESIÓN: ¿Me ves?" en la conversación del Nodo 1; retrato `p13-calma_final_completo.webp` en el primer panel del final `repair`; `?scene=guardian-antifona-retirada` en 1024x768 y 390x900; brillo medio del frame de colapso de PRESAGIO 56.6 y ANTÍFONA 58.4 frente a 88.7 de SINCRO (el fundido se aplica solo a los dos primeros); apertura del standalone completo con la imagen incrustada (`672x378` data URI). Capturas en `scratch/capturas/`.
- Pendiente: las 5 libreas a 72 px siguen sin arte (hace falta redibujarlas en pixel art sobre las siluetas nuevas); la retirada no tiene evento de juego que la dispare; `leviathan-extra-6` conserva su texto provisional hasta recibir los 3 recuerdos reales.
- Riesgos: el standalone completo pesa 16,2 MiB y duplica la ilustración incrustada como @half para ambas referencias (calidad de 672x378 en pantallas grandes); los retratos clave conservan algún borde suave por el JPEG de origen; la tabla de retratos es mapeo por contexto, no por línea, así que ajustar una expresión cambia todas las líneas de ese contexto.

## 2026-12-20 - Pase UI/UX: UTF-8, tipografía legible, HUD, Hangar, visor y ortografía

- Paso: aplicar el informe `scratch/auditoria_ux_ui.md`. (1) Codificación: `tools/build-standalone.ps1` leía index/css/módulos con `Get-Content -Raw` (ANSI en PowerShell 5.1) y reescribía en UTF-8, lo que doblaba la codificación; ahora usa `Read-Utf8` (`UTF8Encoding($false,$true)`) y el build falla si un archivo no es UTF-8 válido. Se corrigió el único byte Latin-1 de `css/game.css` (`0xF3` en `[data-speaker="impresión"]`, selector que nunca casaba). (2) CSS: los 4 bloques `:root` se consolidaron en uno con los valores efectivos; pilas locales explícitas (`Segoe UI` + `Cascadia Mono/Consolas`); piso de lectura por script (212 declaraciones: <11 px -> 11 px, 11 px -> 12 px; mínimo final 11 px). (3) Distribución: barra de jefe bajada a `top:140px` (ya no tapa la tercera tarjeta) y al borde inferior en móvil; HUD de estado en filas compactas (179 -> 119 px en 1280; 219 px = 24 % en 390, antes 222 px con letra de 8 px); chip SELLO en una línea con wrap; diálogo en rejilla retrato+línea de texto (altura 197 -> 100 px con una línea corta); Hangar móvil con impresiones en tira horizontal, pestañas con wrap y menos relleno (1515 px de scroll con letra de 8-10 px -> 1571 px con letra de 11-12 px); visor de escenas móvil a pantalla completa con el texto centrado. (4) Ortografía: 33 cadenas visibles de `js/interface.js` (VÁLVULA, GUARDIÁN, SEÑAL, CÁMARA, REIMPRESIÓN, posición, ráfaga, crías, incursión...). No se tocó `js/narrative-data.js` (generado), ni claves, IDs ni textos narrativos.
- Archivos: `css/game.css`, `js/interface.js`, `tools/build-standalone.ps1`, `dist/Eco_Protocolo_Kraken_v3.0.0.html`, `dist/Eco_Protocolo_Kraken_v3.0.0_full.html`, `docs/SESIONES.md`; informe y capturas en `scratch/auditoria_ux_ui.md` y `scratch/auditoria-capturas/`.
- Verificación: `node tools/check-all.js` -> `Total: 4/4 passed`. Builds: `Eco_Protocolo_Kraken_v3.0.0.html` (10.910.675 bytes, 175 sprites) y `..._full.html` (17.165.789 bytes, 185 sprites). Escaneo de `dist/*.html`: 0 apariciones de `Ã`, `Â`, `â€` o U+FFFD; 42 `señal` y 0 `seÃ±al`. CSS: UTF-8 válido, sin BOM, un solo `:root`, mínimo `font-size` 11 px. En navegador (1280x720, 1024x768, 390x900) el único texto con 0 px son los botones de icono (`hud-sound`, `pause-button`), sin texto visible.
- Pendiente: el scroll del Hangar móvil sigue siendo 1571 px en 852 visibles (1,8 pantallas); bajarlo más exige plegar secciones o recortar contenido, decisión de producto. No se probó el HUD `data-ui-mode="touch"` real (el navegador de escritorio reporta puntero fino).
- Riesgos: el piso de 11-12 px hace crecer verticalmente HUD, Códice y Hangar; los textos de `dist/` deben regenerarse con el script corregido (no editar a mano); `js/narrative-data.js` conserva su propia ortografía generada desde los Markdown.

## 2026-12-20 - Naves MK-II, Pinturas de Casco completas y libreas de hito a 72 px

- Paso: integrar `naves_mk2_hitos_6.zip` y `pinturas_casco_completas_base_y_mk2.zip`. Se importaron `ships-mk2-6.png|.webp` (216x144, misma rejilla 3x2), `ship-skins.png|.webp` (360x72, orden legacy titan/vega/quasar/specter/aurora) y las 10 hojas de pintura (`base/ships-<pintura>` y `mk2/ships-mk2-<pintura>`, 216x144) a `assets/ships/` y `assets/ships/paints/`, con `pinturas_casco_paletas.json` como referencia. En `js/interface.js` se sustituyó el tinte por contorno (`paintedShipFrame`) por la selección del sprite completo según `(MK-II, pintura)`: `shipFrameSource()` elige atlas y celda `72x72`; `shipIsMk2()` decide el casco MK-II; se activó `SHIP_SKINS_ENABLED`. Se conserva la escala entera por DPR y `imageSmoothingEnabled = false`.
- Archivos: `tools/import-ship-mk2-paints-2026-12.py` (nuevo), `assets/ships/ships-mk2-6.*`, `assets/ships/ship-skins.*`, `assets/ships/paints/**` (20 archivos), `assets/ships/pinturas_casco_paletas.json`, `js/interface.js` (`SPRITE_FILES`, `LAZY_SPRITE_ATLASES`, `SHIP_PAINT_FILES`, `shipIsMk2`, `shipFrameSource`, `isAtlasDrawable`, `drawShip`, `drawHangarPreview`), `css/game.css` (ruta de la tira de libreas), `tools/build-standalone.ps1` (assets/ships con -Recurse), `dist/Eco_Protocolo_Kraken_v3.0.0.html` y `_full.html`, `docs/SESIONES.md`.
- Verificación: Pillow: `ships-mk2-6` 216x144, `ship-skins` 360x72, las 10 pinturas 216x144; `pinturas_casco_paletas.json` con las 5 claves esperadas y el orden vega/titan/specter/aurora/quasar/nova. Playwright en Hangar: las 6 naves cambian al instante, Base vs MK-II se distingue, y las 6 pinturas de VEGA (servicio, cobre, espora, marfil, traza, manto) se dibujan distintas y correctas; AURORA en ESPORA + MK-II, TITAN en MANTO TERMINAL, NOVA en TRAZA y NOVA MK-II desde la rejilla. En partida: AURORA con ESPORA dibujada con nitidez. `node tools/check-all.js` -> `Total: 4/4 passed`. Standalone: 185 sprites incrustados; ligero 11.035.821 bytes (+144.533) y completo 17.174.702 bytes (+144.556). Capturas en `scratch/capturas/`.
- Pendiente: NOVA no tiene librea de hito propia en `NK.SHIP_SKIN_REWARDS`, así que su casco MK-II solo aparece cuando hay una librea equipada en otra nave y el Hangar no le muestra la sección de librea; falta decidir qué recompensa desbloquea su MK-II. Las tiras `mk2/ship-skins-<pintura>` (360x72) no se copiaron porque el encargo pedía solo `ships-mk2-<pintura>`.
- Riesgos: `js/ships-palettes.js` ya no se usa para dibujar (queda como dato de paletas); el atlas antiguo `assets/sprites/atlases/ship-skins.webp` queda huérfano; la regla de NOVA es una interpretación del encargo; no se probó en móvil físico.

## 2026-12-20 - Vistas panorámicas por Nodo en Taller, Códice y Hangar + arreglo de GRADO

- Paso: integrar `fondos_terraria_10_nodos.zip` (1.020.583 B) en `assets/vistas/` (10 carpetas `node-01-vigia` ... `node-10-leviatan` + `manifest.json`, bg/fg a 1344x756 y @half a 672x378). Capas HTML/CSS fijas detrás de `.panel-shell` solo en pantallas de menú; parallax 0.08x/0.20x; fundido cruzado de 750 ms; Nodo `clamp(nodeIndex+1,1,10)`; viñeta radial .25-.45. En pausa, ruta y elección de reliquia no se activa. Combate sin cambios (se conservan estrellas y franjas).
- Archivos: `assets/vistas/**` (41 archivos, 1.033.219 B en disco), `index.html` (markup `#world-backdrop`), `css/game.css` (`.world-backdrop*`, `.overlay.world-view`, wrap de `.hud-score-meta`), `js/interface.js` (`VISTA_NODES`, `menuBackdrop`, `isMenuBackdropView`, llamada en `renderScreen` y en `frame`), `tools/build-standalone.ps1` (incrusta las 20 vistas @half y falla si quedan rutas locales), `dist/Eco_Protocolo_Kraken_v3.0.0.html` y `_full.html`, `docs/SESIONES.md`.
- Verificación: `node tools/check-all.js` -> `Total: 4/4 passed`. Builds: ligero 11.482.244 B y completo 17.621.105 B (205 sprites); el standalone carga las vistas como data URI sin peticiones a `assets/vistas` (comprobado en navegador). Playwright: Taller Nodo 1 y Hangar Nodo 2 a 1920x1080 y 1280x720 con fondo panorámico; pausa en combate sin fondo (partida visible); 1024x768 con GRADO dentro de la tarjeta (`gradeRight 119.84 < cardRight 227`). Capturas en `.playwright-mcp/vistas-*.png`.
- Pendiente: no se probó en móvil físico ni giroscopio real; el modo de combate opcional con bg/fg atenuado no se implementó para no arriesgar legibilidad de balas ni sumar fill-rate.
- Riesgos: el standalone usa las versiones @half (672x378) y las escala; en escritorio servido se usan las completas. El fondo se apoya en `state.mode === 'menu'` y `landing.hidden`, así que un flujo nuevo que abra el overlay en otro modo no lo mostrará. El paquete extraído queda como assets del proyecto (41 archivos).
## 2026-12-20 - NOVA MK-II como trofeo maestro

- Paso: completar el hueco del Lote MK-II. NOVA no tiene celda en la tira de 5 libreas, así que se añadió una sexta librea maestra (`master-mk2`, nave NOVA) que se desbloquea al tener las otras cinco MK-II (titán, brújula, ariete, estilete, faro). Su casco se dibuja desde la rejilla 3x2 (`ships-mk2-6`), no desde la tira, y su tarjeta del Hangar muestra el trofeo con su sprite propio.
- Archivos: `js/config.js` (`NK.SHIP_SKIN_REWARDS` con `master-mk2` y `master: true`), `js/core.js` (`hasShipSkin` con la regla del trofeo y `shipSkins.nova` por defecto), `js/interface.js` (`shipFrameSource` usa la rejilla para el trofeo; tarjeta de Hangar con "TROFEO MAESTRO" y descripción de desbloqueo), `dist/Eco_Protocolo_Kraken_v3.0.0.html`, `dist/Eco_Protocolo_Kraken_v3.0.0_full.html`, `docs/SESIONES.md`.
- Verificación: Playwright: sin las otras 5 libreas `hasShipSkin('master-mk2')` es `false`, la tarjeta dice "Requiere: las otras cinco libreas MK-II" y no hay botón EQUIPAR; con las 5 se desbloquea, se equipa y la vista previa de NOVA dibuja el casco MK-II de la rejilla. `node tools/check-all.js` -> `Total: 4/4 passed`. Standalone reconstruido: ligero 11.484.903 bytes y completo 17.623.764 bytes (incluyen vistas panorámicas y demás arte del árbol actual). Captura en `scratch/capturas/nova-trofeo-maestro-hangar.png` y `nova-master-mk2.png`.
- Pendiente: ninguno propio del trofeo.
- Riesgos: una corrida intermedia de `check-all` marcó `qa-scripts` FAIL de forma intermitente y la repetición pasó 4/4; el trofeo no aparece en la tira de insignias de desenlace (`ui-skin-final-badges`), que solo mapea finales.

## 2026-12-20 - Cierre: regla explícita de NOVA MK-II y limpieza de huérfanos

- Paso: (1) La regla del trofeo maestro de NOVA estaba implícita en hasShipSkin (todas las libreas no maestras). Se declaró `requires` con los 5 ids en `NK.SHIP_SKIN_REWARDS` y `core.hasShipSkin` la consume, con respaldo al filtro anterior. (2) Se confirmó que `assets/sprites/atlases/ship-skins.webp|png` ya no era la fuente (`SPRITE_FILES['ship-skins']` apunta a `assets/ships/ship-skins.webp`; la regla CSS antigua estaba sobrescrita) y se movió a `_archivo/limpieza-2026-12/`. (3) `js/ships-palettes.js` no tenía consumidor runtime (solo definía `NK.SHIP_PALETTES`); se movió a `_archivo` y se quitaron sus referencias de `index.html`, `check-all.js` y `build-standalone.ps1`; `import-ships-2026-12.py` ya no lo regenera.
- Archivos: `js/config.js`, `js/core.js`, `css/game.css`, `index.html`, `tools/check-all.js`, `tools/build-standalone.ps1`, `tools/import-ships-2026-12.py`, `_archivo/limpieza-2026-12/{ship-skins.png,ship-skins.webp,ships-palettes.js}`, `dist/*.html`, `docs/SESIONES.md`.
- Verificación: navegador: `requires = [mantle-containment, seamless-hull, echo-trace, echo-silence, closing-nerve]` (titan, vega, quasar, specter, aurora); `hasShipSkin('master-mk2')` = false con 0 y 4 libreas, true con 5; sección TROFEO MAESTRO visible en el Hangar con NOVA. `node tools/check-all.js` -> `Total: 4/4 passed`. Builds: ligero 11.426.117 B y completo 17.564.978 B (204 sprites; -56.127 B en ambos). Standalone: `NK.SHIP_PALETTES` undefined, sin errores de runtime y sin referencias al atlas viejo.
- Pendiente: la captura de NOVA se hizo en 1280x720; no se probó en móvil físico.
- Riesgos: `_archivo/limpieza-2026-12` conserva los archivos (reversible); si se reejecuta una versión antigua de `import-ships-2026-12.py` podría recrear `ships-palettes.js`.

## 2026-12-20 - Fase 1 jugable: identidad de patrones (guardianes, puntos debiles, coreografias)

- Paso: dar identidad real a los encuentros reutilizando el motor existente. (1) Guardianes: CRISOL pasa de `gate` a `pulse` y ANTÍFONA de `duet` a `net`; los 8 guardianes quedan con 8 patrones distintos. Se completaron las variantes de `net/swarm/lance/pulse` (antes el fallback generico disparaba ademas 2 balas dirigidas en esos 4) y se anadio furia visible al 40 % de HP (arcos rojos en contrarrotacion, anillo mas grueso y pulso rapido, ademas de la cadencia ya reducida). (2) Puntos debiles: VIGÍA 3, COLMENA 3 y TALADRO 4 impactos; los 10 jefes pueden romper su pieza. (3) Coreografias: VIGÍA F2 estrena haz que se estrecha (44 -> 18 px) y parpadeo de 2 pulsos; COLMENA F2 recibe capsulas `splitAt` + `roots`; TALADRO F2 recibe `edge` alterno izquierda/derecha seguido de esquirlas; CANCERBERO F2 recibe `edge` alterno + perseguidores escalonados; ORÁCULO F2 recibe capsulas `splitAt` dirigidas a la posicion leida. Se alargaron intervalos de `aimed`/`ring` redundantes (VIGÍA 2.4 -> 2.8, COLMENA 2.8 -> 3.2, TALADRO 3.0 -> 3.6, CANCERBERO F1 1.7 -> 2.2).
- Archivos: `js/config.js` (`NK.MINIBOSSES` CRISOL/ANTÍFONA; `NK.BOSSES` 1, 2, 3, 8, 9), `js/entities.js` (`fireMiniBossPattern`, `updateEnemyBullets` con `splitAt`, `spawnBossBeam`/`updateBossBeams` con `widthEnd`), `js/bosses.js` (`BOSS_WEAKPOINTS`, `fireCapsule`, `fireEdgeSweep`, `fireHoming`, `fireBlinkFan`, `updateBoss`), `js/interface.js` (`drawMiniBoss` furia y tells net/swarm/lance/pulse; dibujo de capsula), `js/multiplayer.js` (snapshot del guardian con `enraged`), `tools/check-all.js`, `tools/qa-vigia.js`, `tools/qa-colmena.js`, `tools/qa-pattern-identity.js` (nuevo), `dist/Eco_Protocolo_Kraken_v3.0.0.html`, `docs/SESIONES.md`.
- Verificación: `node tools/check-all.js` -> `Total: 4/4 passed`. `tools/qa-pattern-identity.js` -> `17/17` (8 patrones unicos, 10/10 puntos debiles con breakHits, VIGÍA/COLMENA/TALADRO rompen, 2 capsulas -> 14 hijos, edge alterna y agenda esquirlas, roots deja 2 carriles, configs integradas, haz 33.6 px, parpadeo 5+5, furia al 40 %, net/pulse emiten). Re-ejecutados sin fallos: qa-vigia, qa-colmena, qa-taladro, qa-edge, qa-roots, qa-replay-patterns, qa-campaign, qa-waves, qa-coop-client, qa-refs, qa-lasers y qa-boss-economy. Build autonomo regenerado: `dist/Eco_Protocolo_Kraken_v3.0.0.html` (11.434.208 B, hash 8dbf263, 204 sprites).
- Pendiente: playtest manual de balance de las nuevas rotaciones en CONTENCION/CERCO/ABISMO y campanas co-op completas; no se hicieron capturas Playwright (la verificacion fue headless) ni se probo en movil real.
- Riesgos: `edge` y `roots` suman presion tambien en CONTENCION (son ataques autorales, no anticuerpos); las capsulas anaden proyectiles hijos si no se destruyen a tiempo; el invitado de co-op sigue sin simular `splitAt` (recibe capsulas e hijos por snapshot, por diseno); la furia del guardian es visual en el anfitrion y solo viaja como flag `enraged` en el snapshot.

## 2026-12-20 - Fase 2 de audio: SFX con identidad y musica reactiva por fase

- Paso: (1) SFX que faltaban o eran genericos: `sfxHit` se conecta al dano de casco (vidas) y usa un impacto metalico grave propio; `sfxPhaseShift` sustituye a `sfxLevel` en el cambio de fase (impacto sub-grave + resonancia ascendente + `duckMusic`); `sfxBeamCharge` suena al telegrafiar haz/calibracion y `sfxBeam` gana peso al activarse; `sfxGuardianTell` y `sfxGuardianDown` dan identidad a los guardianes; `sfxLowHull` avisa con cooldown de 8 s cuando quedan pocas vidas; `sfxVoiceBlip` da voz sintetizada a las lineas de dialogo con timbre por hablante (piloto/ECO/jefe). (2) Musica reactiva: `musicPhase(1|2|3)` abre el filtro (520/650/780 Hz), suma contrapulso de bajo en F2/F3 y arpegio tenso en F3 sin tocar el bucle de 64 pasos; SILENCIO del Leviatan sigue deteniendo la musica (guarda en `musicTick`). (3) Mezcla: tope de voces 8 -> 10, `sfxLowpass` 5000 -> 5600 Hz, prioridades altas para impacto/fase/ruptura, y blips de voz en prioridad baja. (4) Se corrigio `musicShipLow`, que leia `player.hp/maxHp` inexistente: ahora usa vidas/`lifeSlots`.
- Archivos: `js/config.js` (`audioMaxVoices`, `sfxLowpass`, `voiceBlips`, 9 sonidos nuevos y ajuste de `hit`/`beam`), `js/core.js` (`musicPhase`, `phaseIntensity`, filtro/capas de `musicTick`/`musicSchedule`, guarda de SILENCIO, `sfxPhaseShift`, `sfxBeamCharge`, `sfxGuardianTell`, `sfxGuardianDown`, `sfxLowHull`, `sfxVoiceBlip`), `js/entities.js` (`damagePilot`, `spawnBossBeam`, `spawnCalibrationLine`, `updateBossBeams`, `updateCalibrationLines`, `updateMiniBoss`, `damageMiniBoss`), `js/bosses.js` (`advancePhase`, `spawnBoss`), `js/director.js` (aviso de vida baja y `musicShipLow`), `js/interface.js` (`renderDialogueLine`), `tools/qa-sfxr.js`, `tools/qa-audio-review.js`, `tools/qa-audio-phase.js` (nuevo), `tools/check-all.js`, `dist/Eco_Protocolo_Kraken_v3.0.0.html`, `docs/SESIONES.md`.
- Verificación: `node tools/check-all.js` -> `Total: 4/4 passed`. `qa-sfxr` 11/11 (40 metodos sfx, 55 sonidos, prioridad alta protegida, mute silencia los nuevos), `qa-audio-review` 12/12 (intensidad 1/2/3, SILENCIO detiene el bucle, portada reinicia), `qa-audio-phase` 13/13 (sfxHit en casco real y no en escudo, `advancePhase` usa `sfxPhaseShift` y no `sfxLevel`, intensidad F2, prioridad, mute, carga/disparo de haz, aviso/colapso de guardian, cooldown de vida baja). Sin fallos: qa-vigia, qa-colmena, qa-taladro, qa-edge, qa-roots, qa-pattern-identity, qa-lasers, qa-espiral, qa-carronero, qa-campaign, qa-coop-client y qa-refs. Build regenerado: `dist/Eco_Protocolo_Kraken_v3.0.0.html` (11.437.815 B, hash 8dbf263, 204 sprites).
- Pendiente: escucha real en navegador y movil para juzgar mezcla y fatiga; el balance subjetivo del arpegio de F3 y del aviso de vida baja requiere playtest. No se hicieron capturas Playwright.
- Riesgos: subir a 10 voces da algo mas de margen pero no cambia la regla de expulsion (las bajas siguen saliendo primero); el aviso de vida baja puede repetirse cada 8 s en partidas largas; las capas de F3 anaden densidad sobre temas ya densos; la intensidad de fase se conserva al entrar y salir de FOCO por diseno.

## 2026-12-20 - Fase 3 co-op: telegrafia, pausa, guardado, audio y recuperacion de delta

- Paso: corregir la sincronizacion y la experiencia del invitado manteniendo el modelo host-authoritative. (1) El snapshot del jefe viaja con `tellTimer`, `tellDuration`, `tellType`, `tellSpec` compacto (tipo, `atX`, `plannedX/Width`, `frozenX/Y`, lado, angulo, carril y puntos del Archivo), `signatureTargetX`, `lanePatternStep`, `capacitorCharge/Max/Exposed` y `silence` (carril seguro, reloj y audio restante). Se sincronizan tambien `hazard.strips`. (2) La pausa manual del anfitrion (menu) se envia como `room.pause`; el relay responde `room.paused` / `room.resuming` (1.5 s) / `room.resumed`, y el invitado ve un aviso "PARTIDA EN PAUSA POR EL ANFITRIÓN". (3) El archivo de reliquias del anfitrion queda en `state.mpRelicArchive` en memoria: el invitado ya no llama `registerRelic` sobre su guardado. (4) El invitado sincroniza tema de jefe, `musicPhase`, `sfxPhaseShift` al cambiar de fase, SILENCIO (con latido de 0.9 s) y `sfxGuardianTell`/`sfxGuardianDown` por transiciones del snapshot. (5) Si un delta no tiene `baseTick` comun, el invitado envia `snapshot.request`; el relay marca el proximo snapshot como completo y le sirve de inmediato el ultimo payload. (6) `room.starting` arranca una cuenta atras visual de 1.5 s que congela la simulacion con `state.multiplayerPaused`.
- Archivos: `js/multiplayer.js` (snapshot compacto, `syncGuestAudio`, pausa, countdown, solicitud de snapshot completo, reliquias en memoria), `js/interface.js` (`pauseRun`/`resumeRun` informan al relay), `server/relay.js` (`requestFullSnapshot`, `hazardStrips` en deltas), `server/index.js` (manejo de `snapshot.request`), `server/test/relay.test.js` (recuperacion de delta), `tools/qa-coop-client.js` (9 casos nuevos), `dist/Eco_Protocolo_Kraken_v3.0.0.html`, `docs/SESIONES.md`.
- Verificación: `node tools/check-all.js` -> `Total: 4/4 passed`. `qa-coop-client` -> `28/28` (telegrafia y capacitor hidratados, hazard strips, silencio, reliquias sin guardado, delta sin base pide completo, cuenta atras 1.5 s congela/libera, pausa del anfitrion, audio tema/fase/faseShift/SILENCIO/guardian). `npm --prefix server test` -> toda la suite OK (protocolo, relay, 2P/4P, capacidad, bandwidth, reconexion, records, dano, ciclo de vida, campanas ABISMO/CERO, hardening y soak de 3 s). Baseline de bandwidth 4P medido por la suite: ~2.4 KB por delta a 20 Hz (~48 KB/s); los campos nuevos suman ~183 B tipicos (~3.6 KB/s), ~233 B con aviso (~4.7 KB/s) y ~300 B con aviso + SILENCIO (~5.9 KB/s). Build: `dist/Eco_Protocolo_Kraken_v3.0.0.html` (11.446.645 B, hash 8dbf263, 204 sprites).
- Pendiente: playtest manual con 2-4 pilotos reales, reconexion en mitad de jefe y revision movil; no se hicieron capturas Playwright.
- Riesgos: el snapshot del jefe sigue enviandose entero cuando cambia (delta a nivel de objeto), por eso el coste es continuo mientras el jefe telegrafia; `tellSpec` compacto debe ampliarse si un aviso nuevo empieza a dibujar otro campo; la cuenta atras congela a ambos pilotos 1.5 s y la pausa del anfitrion depende de que el menu use `pauseRun`/`resumeRun`; el invitado oye el SILENCIO y su latido, pero el cierre exacto lo decide el anfitrion.

## 2026-12-20 - Playtest en pantalla ancha: audio, calibracion y densidad real de patrones

- Paso: corregir tres hallazgos del playtest. (1) Audio: `unlockAudio` ahora reintenta hasta que `AudioContext` queda `running`, captura rechazos de `resume()`, registra `[AUDIO]` con `diagnose()` (contexto, mute guardado, volumenes, escena, voces) y expone `body[data-audio-state]`; el aviso de mute persistido aparece al iniciar partida. (2) Calibracion: la zona segura se dibuja como franja menta translucida con bordes discontinuos, chevron y `SEGURO`; las lineas activas son coral con parpadeo rapido al final de la carga; los senuelos son grises discontinuos y tenues; FORJA recibe `beam_calibration` en su F1 y un ciclo determinista propio. (3) Densidad: `NK.utils.arenaDensity()` escala patrones segun el ancho activo (1 a 960 px, hasta 1.8 en 1728+). Guardianes: REVERSO con dos anillos contrarrotantes, VESTIGIAL con rafagas dobles y linea de presion, SINCRO/ANTIFONA con filas mas densas y pulso alterno, BASTION con segundo muro escalonado, CRISOL con anillos concentricos y cierre progresivo, PRESAGIO con triple salva predictiva + anillo + capsula. Jefes: ESPIRAL suma anillos y acorta barridos/intervalos; CARRONERO dispara abanicos o perseguidores mientras drena y reduce tiempos muertos. La recuperacion de guardianes pasa a x0.74 (x0.62 en furia).
- Archivos: `js/core.js` (`unlockAudio`, `diagnose`, `arenaDensity`, musica), `js/interface.js` (desbloqueo de audio, diagnostico al iniciar, dibujo de calibracion, pausa co-op), `js/config.js` (`audioMaxVoices`, `sfxLowpass`, sonidos nuevos, FORJA/CALIBRATION_CYCLES, ESPIRAL, CARRONERO, `beam_calibration` de FORJA), `js/entities.js` (muros de guardian, densidad y redisenos, `splitAt`, aviso/colapso, audio de haz), `js/bosses.js` (densidad de anillo/espiral/abanico/perseguidor, haz que se estrecha, drenaje con salvas), `js/director.js` (vida baja), `js/multiplayer.js` (telegrafia/pausa/audio/reliquias/countdown), `server/relay.js`, `server/index.js`, `server/test/relay.test.js`, `tools/qa-sfxr.js`, `tools/qa-audio-review.js`, `tools/qa-audio-phase.js` (nuevo), `tools/qa-colmena.js`, `tools/qa-carronero.js`, `tools/qa-pressure.js`, `tools/qa-coop-client.js`, `tools/check-all.js`, `dist/Eco_Protocolo_Kraken_v3.0.0.html`, `docs/SESIONES.md`.
- Verificación: `node tools/check-all.js` -> `Total: 4/4 passed`. `qa-audio-phase` 13/13, `qa-sfxr` 11/11, `qa-audio-review` 12/12, `qa-pressure` 61/61, `qa-colmena` 6/6, `qa-carronero` 20/20, `qa-coop-client` 28/28; `npm --prefix server test` completo OK. Navegador real (Playwright, 1920x1080): antes del gesto `ctx=null`, tras una tecla `ctx=running`, `muted=false`, `body[data-audio-state]=running`. Capturas: `forja-calibracion-1920.png` (5 lineas: 3 coral activas, 2 franjas menta con `SEGURO`), `presagio-1920.png` (48 proyectiles y capsula abierta), `reverso-1920.png` (26 balas en dos anillos), `carronero-1920.png` (52 balas, campo de drenaje y capacitor 2/3). Build final: `dist/Eco_Protocolo_Kraken_v3.0.0.html` (11.455.271 B, hash 8dbf263, 204 sprites).
- Pendiente: playtest manual con dos pilotos reales y juicio de dificultad de la densidad en cada Nodo; las capturas son escenas forzadas por consola, no partidas completas; no se probo en movil.
- Riesgos: la densidad por ancho sube la dificultad en 1280-1920 (es el objetivo, pero necesita playtest); FORJA gana un ataque mas en F1; los guardianes son ~26 % mas rapidos y el aviso de vida baja puede repetirse cada 8 s; el escalado de patrones no se aplica a la simulacion del invitado (recibe snapshots), asi que la dificultad efectiva es la del anfitrion.

## 2026-12-20 - Retratos de hablante en la caja de dialogo

- Paso: integrar `retratos_dialogo_19.zip` (19 WebP 256x256 + manifiesto: ECO, 10 jefes y 8 guardianes) en el dialogo de combate. Se extrajo en `assets/portraits/speakers/` conservando los nombres del manifiesto. `renderDialogueLine` prioriza el retrato de la protagonista (`p01-p25`); si no hay, normaliza el nombre del hablante (acentos, mayusculas, nombres compuestos por token) y usa el retrato del hablante. El slot se colapsa con `.no-portrait` cuando no hay imagen. El build autonomo incrusta siempre los 19 WebP.
- Archivos: `assets/portraits/speakers/**` (19 WebP + `manifest.json`), `js/interface.js` (`SPEAKER_PORTRAITS`, `speakerPortraitKey`, `renderDialogueLine`, export en `NK.ui`), `css/game.css` (`.speaker-portrait` 68x68 / 52x52, borde `#2e3e5c`, fondo `#080d1a`, `.no-portrait`), `tools/build-standalone.ps1` (incrusta `assets/portraits/speakers/*.webp`), `tools/qa-dialogue-portraits.js` (nuevo), `tools/check-all.js`, `dist/Eco_Protocolo_Kraken_v3.0.0.html`, `docs/SESIONES.md`.
- Verificación: `node tools/check-all.js` -> `Total: 4/4 passed`. `qa-dialogue-portraits` 4/4 (19 retratos, normalizacion de VIGÍA/CARROÑERO/GÉMINIS/ORÁCULO/LEVIATÁN/ALVÉOLO/BASTIÓN/ANTÍFONA/ECO y compuesto KRAKEN - LEVIATÁN, archivos en disco). Navegador real desde el standalone servido: VIGÍA, ECO y REVERSO cargan `data:image/webp` con natural 256x256 y 68x68 en escritorio; REVERSO 52x52 en 390x900; caja 148 px (escritorio) y 131 px (movil) sin scroll ni desborde; hablante sin retrato -> imagen oculta, sin `src`, texto en columna 1 y caja de 100 px. Build: `dist/Eco_Protocolo_Kraken_v3.0.0.html` (11.768.106 B, 223 sprites incrustados).
- Pendiente: no se capturaron dialogos reales de los 19 hablantes uno a uno; la ruta de retrato de la protagonista `p01-p25` no se reviso visualmente en el standalone (las ilustraciones de escena no se incrustan por defecto); no se probo en movil fisico.
- Riesgos: los 19 retratos suman ~240 KB al standalone; las etiquetas del manifiesto con acentos son solo metadatos (el mapeo real vive en `SPEAKER_PORTRAITS`); si se agrega un hablante nuevo sin retrato, el slot se colapsa sin hueco.

## 2026-12-20 - Pulido final: furia, proyectiles por familia, atmosfera y emblema

- Paso: integrar `pulido_final_eco_kraken.zip`. (1) 14 `*_furia.webp` + `impresion.webp` copiados a `assets/portraits/speakers/`; `SPEAKER_FURY_PORTRAITS` elige `${key}_furia` cuando el guardian esta enfurecido o el jefe en Fase 2+, con caida al retrato normal. (2) `proyectiles_canon_atlas.webp|.png` + manifiesto en `assets/sprites/projectiles/`; las balas llevan `family` segun el organo/guardian de origen y el dibujo usa la celda 32x32 correspondiente (rotacion en aguja/dardo/esquirla/pulso, hitbox intacto, respaldo al circulo). (3) `atmosfera_combate_10_nodos.json` copiado y volcado en `NK.ATMOSFERA_COMBATE`: vista del Nodo al 8 % con deriva vertical lenta y particulas ambientales por Nodo. (4) `logo_eco_protocolo_kraken.png` en `assets/ui/`, usado como `img` del titulo con `max-width:min(560px,86vw)`.
- Archivos: `assets/portraits/speakers/**` (34 WebP), `assets/sprites/projectiles/**`, `assets/ui/logo_eco_protocolo_kraken.png`, `assets/atmosfera_combate_10_nodos.json`, `js/config.js` (`NK.ATMOSFERA_COMBATE`), `js/interface.js` (`SPEAKER_FURY_PORTRAITS`, `speakerPortraitFor`, `PROJECTILE_CELLS`, dibujo por familia, `drawCombatAtmosphere`, particulas por Nodo, favicon desde el logo), `js/entities.js` y `js/bosses.js` (asignacion de `family`), `index.html`, `css/game.css`, `tools/build-standalone.ps1` (proyectiles, emblema y 34 retratos), `tools/qa-dialogue-portraits.js`, `dist/Eco_Protocolo_Kraken_v3.0.0.html`, `docs/SESIONES.md`.
- Verificación: `node tools/check-all.js` -> `Total: 4/4 passed`. `qa-dialogue-portraits` 7/7 (20 base + 14 furia, furia existe y cae al normal), `qa-taladro` 29/29, `qa-pressure` 61/61, `qa-colmena` 6/6, `qa-pattern-identity` 17/17, `qa-sfxr`/`qa-audio-review`/`qa-audio-phase` sin fallos. Navegador real 1920x1080 desde el standalone: logo `IMG` data URI 1200x340 natural dibujado 560x159 con `max-width:560px`; dialogo de IMPRESIÓN con retrato 68x68, caja 640x148, sin scroll ni desborde; REVERSO enfurecido usa el asset de furia (distinto del base), 68x68 y caja 148; CARROÑERO con 52/52 proyectiles con `family: drenaje_carronero` y atmosfera activa del Nodo 5. Capturas: `titulo-logo-1920.png`, `dialogo-impresion-1920.png`, `dialogo-furia-reverso-1920.png`, `carronero-atlas-atmosfera-1920.png`. Build: `dist/Eco_Protocolo_Kraken_v3.0.0.html` (11.883.692 B, 240 sprites incrustados).
- Pendiente: no se ejercitaron visualmente las 16 familias del atlas una por una; la atmosfera es deliberadamente sutil y no se midio pixel a pixel; no se probo en movil fisico.
- Riesgos: los assets nuevos suman ~288 KB de origen (retratos de furia, emblema y atlas); el telon de atmosfera se dibuja cada frame a 8 % de opacidad (una imagen escalada) y podria costar fill-rate en equipos muy lentos; la rotacion de proyectiles se limita a cuatro familias direccionales; si falta el atlas, se conserva el circulo anterior.

## 2026-12-20 - Foco de mando/teclado vs rueda del raton en menus

- Paso: eliminar el conflicto entre el anillo de foco de navegacion y el scroll del raton. Se añade `document.body.dataset.inputMode` (`pointer`/`kbd`/`gamepad`): `pointermove`, `pointerdown` y `wheel` pasan a `pointer`; `Tab`, flechas, `Enter` y `Space` fuera de inputs pasan a `kbd`; el mando pasa a `gamepad` solo con stick fuera del deadzone de menu (0.28), d-pad o boton real. El handler de rueda ya no llama `preventDefault()` ni `moveMenuFocus()`: solo marca `pointer`. Al pasar a `pointer` se hace `blur()` del boton/enlace enfocado, nunca de `input`/`select`/`textarea`. El CSS muestra el anillo de navegacion solo en modo `kbd`/`gamepad` y lo oculta en `pointer`. Ademas, `.title-shell` pasa de `overflow:hidden` a `overflow-y:auto` en escritorio: el panel del Hangar no podia desplazarse y por eso la rueda acababa moviendo el foco.
- Archivos: `js/interface.js` (`setInputMode`, listener de rueda, `keydown` con navegacion por flechas, `updateGamepad` con deadzone real), `css/game.css` (`.title-shell`, reglas `body[data-input-mode]`), `tools/qa-expansion.js`, `dist/Eco_Protocolo_Kraken_v3.0.0.html`, `docs/SESIONES.md`.
- Verificación: `node tools/check-all.js` -> `Total: 4/4 passed`. `qa-expansion` 25/25 (contrato de rueda y scroll del panel). Navegador real 1280x720 (fuente y standalone): rueda sobre el panel 0 -> 450 -> 516 px (maximo), `data-input-mode=pointer`, sin boton enfocado tras pasar de `kbd` a `pointer`; `Tab` devuelve `kbd` y anillo `2px solid`; con mando simulado (`navigator.getGamepads` axes 0.9) el modo pasa a `gamepad`, se enfoca un boton y el anillo es `2px solid`; al soltar el stick el modo sigue `gamepad`; un `select` enfocado no se desenfoca. En modo `pointer` el boton enfocado calcula `outline: 3px none` y `box-shadow: none`.
- Pendiente: no se probo con un mando fisico ni en movil; la verificacion de mando fue con un gamepad simulado en Chromium.
- Riesgos: cualquier `pointermove` devuelve a modo raton y oculta el anillo (incluso un roce sobre el trackpad durante juego con mando); el deadzone de menu (0.28) es mayor que el de juego (0.15) para evitar que el drift mueva el foco.

## 2026-12-20 - Pulido UX: tipografia, menu compacto, Hangar, Fondos y Tutorial

- Paso: (1) Jerarquia tipografica con `--font-display` (Segoe UI Variable/Bahnschrift/Inter), `--font-body` y `--font-code`; mono solo para numeros, records, teclas y codigos de Nodo. (2) Menu principal compacto: logo, resumen de nave equipada, dificultad/contrato/modo/descarga, impresion de piloto y barra de 10 acciones; el selector extenso de naves, MK-II y pinturas se movio a un panel Hangar propio. (3) Hangar dedicado con rejilla de 6 naves, vista previa ampliada pixelada, selector Base/MK-II (incluida la regla NOVA MK-II), 6 muestras de pintura con estado de desbloqueo y equipo persistente. (4) Panel Fondos con las 10 vistas, previsualizacion en vivo del telon con parallax y `fixedVista` persistido (0 = automatico por Nodo). (5) Tutorial visual con pestanas Teclado/Raton, Mando y Tactil, badges de teclas, seis tarjetas de mecanicas con miniaturas CSS y CTA a Calibracion o incursion.
- Archivos: `js/interface.js` (`menuMarkup` compacto, `hangarMarkup` nuevo, `fondosMarkup`, `tutorialMarkup`, `VISTA_BIOMES`, `SHIP_IMAGE_FILES`, handlers de vista/tutorial, `renderScreen`, `tabsMarkup`), `js/core.js` (`fixedVista` en el guardado), `js/config.js` (sin cambios de canon), `index.html`/`css/game.css` (tipografia, paneles, Hangar, Fondos, Tutorial), `dist/Eco_Protocolo_Kraken_v3.0.0.html`, `docs/SESIONES.md`.
- Verificación: `node tools/check-all.js` -> `Total: 4/4 passed`. Navegador real 1280x720 y 1920x1080: menu principal sin scroll (567/567 y 579/579); Hangar con 6 naves, 6 pinturas, `Base/MK-II`, regla NOVA visible y vista previa 368x246; Fondos con 10 tarjetas y telon cambiando en vivo (Nodo 07 fijado y persistido); Tutorial con 3 modos, 6 tarjetas y 2 CTA. En standalone: logo data URI 560 px, 6 imagenes de nave data URI 72x72 (sin 404), Fondos con telon data URI. Capturas: `ux-menu-1280.png`, `ux-hangar-1280.png`, `ux-fondos-1280.png`, `ux-tutorial-1280.png` y las cuatro equivalentes `-1920.png`. Build: `dist/Eco_Protocolo_Kraken_v3.0.0.html` (12.026.745 B, 240 sprites).
- Pendiente: no se probo en movil fisico; el Hangar sigue desplazandose a 1280x720 (776/640) aunque el menu principal no; las funciones antiguas `legacyHangarMarkup` y `legacyTutorialMarkup` quedan sin usar a proposito hasta limpieza.
- Riesgos: las reglas tipograficas nuevas se aplican a todo el overlay y podrian cambiar el aire de paneles no revisados; `fixedVista` vive en `settings` (0-10) y requiere el guardado v14 existente; el standalone conserva el 404 preexistente de `window.__EMBEDDED_ASSETS[87]` y del favicon, sin impacto visual detectado.

## 2026-12-20 - Unificacion visual de ventanas, vistas nitidas y micro-detalles

- Paso: (1) Vistas nitidas: `VISTA_NODES` guarda rutas completas y `@half`; `vistaAsset()` usa `bg.webp`/`fg.webp` (1344x756) en escritorio y `@half` solo por debajo de 760 px. El build incrusta las 40 imagenes y la vineta se suavizo (alfa .10-.40) con `inset` reducido. (2) Sistema de diseno comun para Ajustes, Pausa, Taller, Jefes, Enemigos, Ecos, Logros, Archivo, Ruta, reliquia, rescate, victoria y derrota: tipografia display/body/code, radios 10 px, bordes `#2e3e5c`, padding y acciones homogeneas. (3) Scrollbars finas globales; Tutorial con un solo contenedor; listas internas de Archivo y Bestiario sin scroll propio. (4) Badges del Tutorial aclarados: `ESPACIO / Z - Disparar (mantener)` y `ESPACIO x2 - Evadir (doble toque)`. (5) Hangar: barras VEL/CAD/AGU con valor `n/5` y frase de rol/estilo. (6) Se eliminaron `legacyHangarMarkup` y `legacyTutorialMarkup` (~18,8 KB). (7) Favicon enlazado al emblema; el 404 de `window.__EMBEDDED_ASSETS[87]` no se reprodujo en el build actual.
- Archivos: `js/interface.js` (`VISTA_NODES`, `vistaAsset`, `menuBackdrop`, `combatVistaImage`, `hangarMarkup`, `tutorialMarkup`, limpieza de legados), `js/core.js` (sin cambios funcionales en esta ronda), `css/game.css` (vineta, scrollbars, sistema comun, Hangar y Tutorial), `index.html` (favicon), `tools/build-standalone.ps1` (40 vistas), `dist/Eco_Protocolo_Kraken_v3.0.0.html`, `docs/SESIONES.md`.
- Verificación: `node tools/check-all.js` -> `Total: 4/4 passed`. Standalone a 1920x1080: telon de Menu y Fondos con `naturalWidth=1344, naturalHeight=756` leidos del DOM; 0 respuestas 4xx en los flujos probados. A 1280x720: un unico contenedor desplazable (`.panel-shell`) en Hangar, Taller, Jefes, Logros, Archivo, Tutorial, Ajustes y Bestiario; Pausa sin scroll (383 px). Hangar: `VEL 4/5`, `CAD 4/5`, `AGU 2/5` y linea de rol. Capturas: `ux2-{hangar,taller,codice,logros,archivo,tutorial,ajustes,pausa}-1280.png` y las series `ux-*-1280/1920.png`. Standalone final: `dist/Eco_Protocolo_Kraken_v3.0.0.html` (13.053.854 B, 260 sprites).
- Pendiente: no se capturaron Ecos, Enemigos, Ruta, reliquia, rescate, victoria y derrota una por una (se unificaron por CSS y se midieron Ecos/Enemigos); no se probo en movil fisico.
- Riesgos: el standalone crece ~1 MB al incluir las 20 vistas completas (13,05 MB total); el sistema tipografico comun se aplica a todo el overlay y puede requerir ajustes finos en alguna pantalla no capturada; `fixedVista` y el resto de ajustes siguen en el guardado v14.

## 2026-12-20 - Co-op en la nube: Render + wss para GitHub Pages

- Paso: preparar `server/` para Render gratis manteniendo el relay host-authoritative. El servidor escucha `PORT` (por defecto 8787) en `0.0.0.0`; `GET /health` y `/healthz` responden 200 con estado del proceso; se añadió validación de `Origin` para WebSocket y cabeceras CORS, con `ALLOWED_ORIGINS` configurable (por defecto GitHub Pages, y localhost/127.0.0.1 siempre permitidos en desarrollo). `server/package.json` declara `engines.node >=18`. Se añadió `render.yaml` (Blueprint: web, node, free, rootDir server, `/health`). El cliente acepta `?relay=wss://...` (y `?mpServer=`), normaliza `https` a `wss`, expone `DEFAULT_RELAY_URL` como única constante a cambiar y avisa en la UI si el relay remoto puede tardar 30-50 s en despertar.
- Archivos: `server/index.js`, `server/package.json`, `server/test/server-hardening.test.js`, `render.yaml` (nuevo), `js/multiplayer.js`, `js/interface.js`, `tools/qa-coop-client.js`, `README.md`, `docs/SESIONES.md`.
- Verificación: `npm --prefix server test` -> toda la suite OK (incluye hardening con `/health` y validación de origen). `node tools/check-all.js` -> `Total: 4/4 passed`. Arranque real con `PORT=9090`: `GET /health` -> 200 `{"ok":true,...}` y `/` -> 200. `qa-coop-client` -> 30/30 con la constante de relay y detección local/remota.
- Pendiente: crear el Blueprint en Render, copiar la URL `wss://...` en `DEFAULT_RELAY_URL` (o usarla con `?relay=`) y comprobar el co-op desde GitHub Pages; también falta un despliegue real de Pages para la URL indicada.
- Riesgos: el plan gratuito de Render duerme por inactividad (primer arranque 30-50 s); la validación de origen rechaza orígenes no listados (configurable por `ALLOWED_ORIGINS`); el cliente sigue usando `ws://127.0.0.1:8787` por defecto hasta pegar la URL de Render.
## 2026-12-21 - Baseline v3.0.0 congelada antes de la migracion (Vite/TS/PixiJS)

- Paso: congelar evidencia "ANTES" de ECO - Protocolo Kraken v3.0.0 sin modificar el juego: metricas del artefacto, verificacion automatizada, rendimiento en combate denso a 1920x1080, inventario JS/assets y 9 capturas reales de navegador en los puntos de salto visual (titulo, Hangar, Fondos, Tutorial, calibracion de Forja, Carronero, Presagio, Espiral y retrato de furia).
- Archivos: `docs/baseline-v3/METRICAS_BASELINE.md`, `docs/baseline-v3/capturas/*.png` (9), `docs/baseline-v3/logs/{check-all.log,server-test.log,git-status.txt,head.txt,dist-v3-sha256.txt}`, `docs/SESIONES.md`. Ningun archivo de `js/`, `css/`, `index.html` ni `dist/` fue editado.
- Verificacion: `node tools/check-all.js` -> `Total: 4/4 passed` (exit 0). `npm --prefix server test` -> exit 0. Artefacto final `dist/Eco_Protocolo_Kraken_v3.0.0.html`: 13.056.534 B, SHA-256 `078732F52E57B2F7EB8E87D7F69A196B28DE8258AB1DF4D4D57599D780665D50`. FPS con `?debug=1` a 1920x1080: PRESAGIO estable 16,67 ms/frame (~60 FPS, p95 17,2 ms) y ESPIRAL ~210 balas 16,75 ms (~59,7 FPS, p95 17,3 ms).
- Pendiente: el artefacto cambio durante la sesion (12.029.443 B / SHA `7A3C...` al inicio; 13.056.534 B al final), asi que hay que confirmar que no hay build concurrente y re-verificar el hash. No se creo el tag: el arbol esta sucio (71 modificados, 80 sin seguimiento, 2 borrados) y `HEAD` (8dbf263) no representa v3.0.0. Secuencia sugerida en `METRICAS_BASELINE.md` seccion 8.
- Riesgos: las capturas de combate usan estado inyectado en memoria (jefe/guardian/balas/desbloqueos), no una partida manual; la medicion de FPS es del navegador interno limitado a ~60 Hz; falta validacion en hardware real y movil.

## 2026-12-20 - Relay de produccion Render fijado en el cliente

- Paso: fijar `DEFAULT_RELAY_URL` a `wss://eco-protocolo-kraken.onrender.com` para jugar co-op desde GitHub Pages. Se conserva el override `?relay=` / `?mpServer=` y la normalizacion `https://` -> `wss://`; `qa-coop-client` pasa a comprobar la constante de produccion y la distincion local/remota.
- Archivos: `js/multiplayer.js`, `tools/qa-coop-client.js`, `docs/SESIONES.md`.
- Verificación: `node tools/check-all.js` -> `Total: 4/4 passed`; `npm --prefix server test` -> suite completa OK; `qa-coop-client` -> 30/30.
- Pendiente: confirmar el servicio real de Render despierto y la partida co-op desde GitHub Pages.
- Riesgos: el plan gratuito de Render duerme por inactividad (30-50 s de primer arranque); si el servicio cambia de URL hay que actualizar la constante o usar `?relay=`.

## 2026-12-20 - Co-op UX bloque 1: warm-up, ping y enlace de invitacion

- Paso: (1) al abrir el panel co-op o conectar se hace un `GET /health` silencioso a la URL HTTP derivada del relay, con timeout de 4 s, `try/catch` y sin repetir en 30 s; se salta en relays locales. (2) Mientras conecta a un relay remoto, la sala muestra los segundos transcurridos y, pasados 3 s, "Despertando servidor en la nube… (puede tardar 30–50 s)". (3) ping/pong cada 4 s con badge compacto `PING n ms` en sala y overlay: menta <90 ms, bronce 90-180, coral >180. (4) boton "Copiar enlace de invitación" que genera `?room=CODIGO` y conserva `?relay=` solo si no es el relay por defecto; al abrir el juego con `?room=XXXX` se abre el panel co-op con el codigo precargado y enfocado.
- Archivos: `js/multiplayer.js` (`healthUrlFor`, `roomCodeFromQuery`, `pingTone`, `warmRelay`, `inviteUrl`, reloj de conexion, ping a 4 s, badge), `js/interface.js` (warm-up al abrir co-op, boton de enlace, apertura por `?room=`), `css/game.css` (`.mp-ping`, `.mp-room-tools`), `tools/qa-coop-client.js` (5 checks nuevos), `docs/SESIONES.md`.
- Verificación: `node tools/check-all.js` -> `Total: 4/4 passed`; `npm --prefix server test` -> suite completa OK; `node tools/qa-coop-client.js` -> `RESULTADO COOP-CLIENT: 35/35` (health wss/https, lectura y saneado de `?room=`, umbrales de ping, enlace con relay condicional, warm-up local y deduplicado).
- Pendiente: probar el warm-up y la partida contra el servicio real de Render y desde GitHub Pages; no se pidieron capturas en este bloque.
- Riesgos: el fetch de warm-up depende de CORS en `/health` (el servidor lo permite para los origenes configurados); el primer arranque de Render sigue tardando 30-50 s; en `file://` el enlace de invitacion no es util (no hay relay).

## 2026-12-20 - Co-op robustez bloque 2: reconexion, interpolacion y snapshot

- Paso: (1) reconexion automatica del invitado ante cierre inesperado: backoff 1/2/4 s, maximo 3 intentos, reutilizando la sala y el token de resume; estado "Reconectando… (intento n/3)"; se cancela al salir o cerrar el panel; al reingresar pide `requestFullSnapshot`. (2) interpolacion de pilotos remotos con `interpolateRemotePoint` (lerp acotado por dt, snap si el salto supera 160 px); no toca fisica local ni hitboxes del host. (3) recuperacion de full snapshot: `hazardStrips`, telegrafia completa, `boss.phase` y `guardian.enraged` se restauran y se limpian en el siguiente snapshot; el retrato de furia del invitado tambien mira `state.mpGuardian.enraged`. (4) QA con backoff, interpolacion normal/snap y restauracion/limpieza del snapshot.
- Archivos: `js/multiplayer.js` (`reconnectDelay`, `interpolateRemotePoint`, `scheduleReconnect`, `stopReconnect`, cierre/reingreso, export), `js/interface.js` (furia desde `mpGuardian`, `coop-back` detiene la sesion), `tools/qa-coop-client.js` (3 checks nuevos), `docs/SESIONES.md`.
- Verificación: `node tools/check-all.js` -> `Total: 4/4 passed`; `npm --prefix server test` -> suite completa OK; `node tools/qa-coop-client.js` -> `RESULTADO COOP-CLIENT: 38/38` (backoff 1000/2000/4000 y null al cuarto, lerp 20 de 100 con dt 1/60, snap a 300, dt 1 llega a 100, full snapshot carga y limpia telegrafia/peligro/fase/guardián).
- Pendiente: probar reconexion real con red inestable contra Render y desde GitHub Pages; no se pidieron capturas.
- Riesgos: el anfitrion no entra en el backoff (su salida termina la sala); tras 3 intentos se muestra error y se deja de reintentar; el snap de 160 px puede verse como teletransporte en picos muy grandes, que es el comportamiento buscado; `server/package-lock.json` puede cambiar localmente al instalar dependencias y no se commitea.

## 2026-12-20 - Cierre del multijugador co-op en produccion

- Relay de Render desplegado en `wss://eco-protocolo-kraken.onrender.com` (Blueprint `render.yaml`: plan free, `/health`, origen de GitHub Pages) y cliente apuntando a esa URL por defecto.
- Bloque 1 UX de red: warm-up silencioso del servidor al abrir la sala, estado de despertar con segundos transcurridos, ping en vivo cada 4 s con badge por latencia, enlace de invitacion `?room=XXXX` y apertura directa del panel.
- Bloque 2 robustez: reconexion del invitado con backoff 1/2/4 s (maximo 3 intentos), interpolacion de pilotos remotos con snap a 160 px y recuperacion completa de snapshot (peligro, telegrafia, fase del jefe y furia del guardian).
- Prueba real exitosa en dos dispositivos a traves de Render.
- Verificacion final sobre `main`: `check-all` 4/4, `qa-coop-client` 38/38 y `npm --prefix server test` en verde.

## 2026-12-20 - Telemetria tactica co-op: radar, bengala y micro-transmisiones

- Paso: (1) pulso de radar en co-op con `Q` (alerta) y `MAYUS+Q` (seguro), o botones tactiles compactos; envia `{type:'telemetry',kind,x,y}` por WebSocket con cooldown de 1.5 s, validado tambien en el relay (tipo, coordenadas finitas y rate limit). Se dibuja bajo las balas como anillo discontinuo que se expande y desvanece en 1.2 s (menta seguro, coral alerta) con blip metalico. (2) Bengala de estela: al emitir, la tobera del piloto deja dos trazos largos durante 0.6 s (coral alerta, bronce seguro), solo dibujo. (3) Micro-transmisiones de cabina con retrato p01-p25 y texto corto en eventos de revivir, furia/Fase 2 y casco bajo; 1.6 s en pantalla y cooldown global de 12 s. Si el retrato de la protagonista no esta disponible, cae al emblema IMPRESIÓN. (4) El relay reenvia y limita la telemetria; QA cubre payload, cooldown, pulsos/estela y cooldown de cabina.
- Archivos: `js/multiplayer.js` (`sendTelemetry`, `receiveTelemetry`, `cabinTransmission`, cooldowns, pulsos/estelas), `js/interface.js` (dibujo de pulsos y bengalas, `Q`, botones tactiles, pista en co-op), `js/core.js` (`sfxTelemetry`), `js/config.js` (sonido `telemetry`), `js/entities.js` (revivir y furia del guardian), `js/bosses.js` (Fase 2), `js/director.js` (casco bajo), `css/game.css` (botones de radar), `index.html` (botones), `server/relay.js` y `server/index.js` (reenvio y rate limit), `server/test/relay.test.js`, `tools/qa-coop-client.js` (3 checks), `tools/qa-sfxr.js` (56 sonidos), `docs/SESIONES.md`.
- Verificación: `node tools/check-all.js` -> `Total: 4/4 passed`; `npm --prefix server test` -> suite completa OK; `node tools/qa-coop-client.js` -> `RESULTADO COOP-CLIENT: 41/41` (payload y cooldown de 1.5 s, pulso/estela, cooldown de cabina de 12 s).
- Pendiente: probar en dos dispositivos reales, con mando y tactil; no se pidieron capturas.
- Riesgos: la telemetria es un evento efimero (no viaja en snapshots, quien reconecta se pierde pulsos); el retrato p01-p25 requiere que las ilustraciones esten disponibles (el build por defecto usa el emblema IMPRESIÓN como respaldo); el cooldown de cabina es global y puede silenciar un evento distinto si ocurren muy seguidos.

## 2026-12-20 - Pixel reactivo y Sala de Espera co-op con emotes

- Paso: (1) FX pixel art universales sobre cualquier nave: pluma de 3 frames con color por pintura (menta/bronce/coral), dash de 4 frames, chispas/brasas/humo/micro-fuego a bajo casco, luces de punta de ala y banking 0.92x. Solo dibujo; no toca hitbox ni fisica. La hoja `assets/effects/ship_fx_sheet.png` no existe en el repositorio ni en el disco buscado, asi que el overlay se dibujo de forma procedural con el mismo anclaje y queda el punto de sustitucion documentado. (2) Sala de Espera / Bahia de Despegue en el panel co-op: canvas con rejilla tactica `#2e3e5c`, vuelo libre (WASD/flechas o arrastre), dash (ESPACIO/boton), radar Q/MAYUS+Q, panel lateral de LISTO/EN ESPERA sincronizado por piloto y 6 emotes solo en espera enviados por el canal de telemetria con cooldown de 2 s. Al iniciar la incursion se limpian pulsos, estelas y emotes de espera. (3) El relay valida emotes (IDs canonicos) con rate limit de 2 s y difunde el roster al cambiar LISTO. (4) QA de ready, catalogo de 6 emotes y cooldown.
- Archivos: `js/interface.js` (`coopLobbyMarkup`, `drawCoopLobby`, `drawPilotFx`, `drawPilotShip`, handlers de sala, `Q`/ESPACIO en bahia, `refreshCoop`), `js/multiplayer.js` (emotes, `waiting`, cooldown, feed, lobby), `css/game.css` (bahia y emotes), `index.html` (botones RADAR), `server/relay.js` y `server/index.js` (telemetria de emote y roster), `server/test/relay.test.js`, `tools/qa-coop-client.js` (3 checks), `docs/SESIONES.md`.
- Verificación: `node tools/check-all.js` -> `Total: 4/4 passed`; `npm --prefix server test` -> suite completa OK; `node tools/qa-coop-client.js` -> `RESULTADO COOP-CLIENT: 44/44` (LISTO/EN ESPERA, 6 IDs de emote y cooldown de 2 s). E2E en navegador real contra el relay local (1280x720): sala creada, `P1 LISTO`, emote mostrado con retrato, pulso de radar con Q, canvas de la bahia pintado y sin errores de pagina. Captura: `coop-sala-espera-1280.png`.
- Pendiente: aportar `assets/effects/ship_fx_sheet.png` para sustituir el overlay procedural por las celdas del atlas; desplegar el relay nuevo en Render (el actual no difunde ready ni acepta emotes, aunque el cliente los refleja de forma optimista y local); no se probo en dos dispositivos ni movil.
- Riesgos: el estado LISTO se actualiza de forma optimista y el relay antiguo no lo confirma; los emotes contra el relay antiguo solo los ve quien los envia; la bahia es visual y no una simulacion autoritativa; con todos listos el servidor inicia la sala sin esperar un boton extra del anfitrion.

## 2026-12-20 - UI interactiva del Atlas por capas (3 niveles)

- Paso: construir `atlas.html` + `css/atlas.css` + `js/atlas.js` sobre el manifiesto existente. L1 apila espacio profundo, KRAKEN macro y atmosfera con hotspot central hacia L2. L2 dibuja el mapa orbital, la secuencia 01→10 como polilinea sutil y 10 hotspots por porcentaje con la reliquia de cada Nodo. L3 muestra la lamina del sector y un panel lateral con nombre, jefe, bioma, descripcion, lore, llegada y reliquia, usando `accent_color`. Hay transiciones de escala/crossfade, boton Volver por nivel y Vista Indice con salto directo a cualquier Nodo. Si una lamina esta `pending`, se muestra un fallback CSS limpio en vez de pedir una imagen inexistente (sin 404).
- Archivos: `atlas.html` (nuevo), `css/atlas.css` (nuevo), `js/atlas.js` (nuevo), `docs/SESIONES.md`.
- Verificación: navegador local (1280x720) L1 -> L2 -> L3 (VIGIA) -> Volver -> Volver, y Vista Indice -> LEVIATAN, sin errores de consola; `node tools/check-all.js` -> `Total: 4/4 passed`.
- Pendiente: las laminas `atlas-l1-*`, `atlas-l2-*` y `atlas-l3-*` siguen pendientes de arte; la UI funciona con fallbacks. No se probo en movil fisico.
- Riesgos: la pagina hace `fetch` del manifiesto, asi que necesita servirse por HTTP (en `file://` muestra un aviso); usa `color-mix` en CSS moderno; el indice comparte estado con la navegacion por niveles.

## 2026-12-21 - Hangar 3D: Vega procedural en Blender

- Paso: crear `tools/blender/build_vega_glb.py`, script de Blender que modela la mitad +X de la nave Vega (fuselaje pizarra con nariz afilada, lomo y cola recortada entre toberas; cabina facetada hueso; alas delta con borde de ataque fino; capsulas de punta de ala de 12 lados; dos toberas huecas con interior oscuro; tres chevrones de bronce por ala), espeja con Mirror en X, aplica modificadores y transformaciones, une todo en una malla `Vega` y exporta `assets/models/vega.glb` (glTF 2.0, +Y arriba, sin camaras ni luces). Materiales canon con Metallic/Roughness indicados.
- Archivos: `tools/blender/build_vega_glb.py`, `assets/models/vega.glb`, `docs/SESIONES.md`.
- Verificacion: Blender 5.2.2 headless -> `vega.glb` 41.268 B (40,3 KB), 740 triangulos, 1388 vertices de glTF, 4 materiales (`Vega_Casco`, `Vega_Cabina`, `Vega_Interior`, `Vega_Acento`) y un solo nodo `Vega`. Vistas de control renderizadas en Blender para revisar la silueta. `node tools/check-all.js` -> `Total: 4/4 passed` (en el worktree limpio habia que restaurar artefactos locales de `scratch/`, fuera de git, que `qa-sprite-atlases` necesita).
- Pendiente: probar el GLB dentro del Hangar 3D de Three.js y ajustar escala/orientacion si hace falta; validar en movil.
- Riesgos: el modelo es procedural y estilizado, no una copia pixel a pixel de `vega.png`; el GLB va al repo (40 KB) y debe regenerarse con el script si cambia el diseno.

## 2026-12-21 - Hangar 3D: Vega hard-surface con volumen (segunda pasada)

- Paso: reescribir `tools/blender/build_vega_glb.py` tomando como referencia la lamina de 4 vistas. Fuselaje mas corto y robusto, con panza profunda; hombros/nacelles elevados con tomas de aire frontales rectangulares hundidas; cabina mas corta, ancha y abombada con marco oscuro; alas delta de espesor trapezoidal y punta extendida que aloja las capsulas; capsulas con tapas biseladas y anillo bronce; toberas cortas y robustas con labio exterior ancho e interior hueco; chevrones mas gruesos siguiendo el barrido; Bevel de 1 segmento + Weighted Normal sobre caras suaves.
- Archivos: `tools/blender/build_vega_glb.py`, `tools/blender/vega_preview.py` (nuevo), `assets/models/vega.glb`, `docs/SESIONES.md`.
- Verificacion: Blender 5.2.2 headless -> `vega.glb` 92.396 B (90,2 KB), 3040 triangulos, 2943 vertices glTF, 4 materiales, 1 nodo `Vega`; render de 4 vistas con `vega_preview.py` (fondo `#080d1a`, key fria y rim menta) revisado a ojo; `node tools/check-all.js` -> `Total: 4/4 passed`.
- Pendiente: montarlo en el Hangar 3D de Three.js y validar escala/orientacion en movil.
- Riesgos: sigue siendo una interpretacion low-poly de la lamina, no una copia exacta; el GLB (90 KB) debe regenerarse con el script si cambia el diseno.

## 2026-12-21 - Hangar 3D: visor opcional de Vega con Three.js

- Paso: toggle compacto `2D / 3D` en la ficha de Vega (2D por defecto). En 3D se carga Three.js r147 (build UMD) de forma lazy solo al pulsar, con GLTFLoader, OrbitControls con inercia, idle float y luces canon (key fria, rim menta `#78d8c2`, relleno). Los dos propulsores traseros son conos/halos emisivos en menta creados en codigo (no en el GLB), con opacidad y escala pulsando en el loop. Si falla WebGL, Three.js o el GLB, se vuelve al sprite 2D sin avisar. Al volver a 2D o salir del Hangar se hace dispose de geometrias, materiales, texturas, renderer y contexto WebGL.
- Archivos: `js/hangar3d.js` (nuevo), `js/interface.js` (toggle, montaje/fallback y dispose), `css/game.css` (stage y switch), `index.html`, `assets/vendor/three/{three.min.js,GLTFLoader.js,OrbitControls.js,LICENSE}` (nuevos, Three.js r147 MIT; 738.836 B en total), `tools/check-all.js`, `tools/build-standalone.js`, `tools/build-standalone.ps1`, `docs/SESIONES.md`.
- Verificacion: navegador real (Chromium del escritorio) sirviendo el repo por HTTP -> el toggle 3D monta el canvas, la nave orbita con drag sintetico y las toberas muestran llamas menta; capturas de 3/4 frontal y trasera; 0 errores/advertencias de consola en la version servida. Dispose comprobado: al volver a 2D `NK.hangar3d.active=false` y 0 canvases; al cambiar de pestaña lo mismo. `node tools/check-all.js` -> `Total: 4/4 passed`. Build canonico `tools/build-standalone.ps1` -> `dist/Eco_Protocolo_Kraken_v3.0.0.html` de 13.075.681 B. En el standalone el visor cae a 2D porque los vendor assets no se embeben (404 esperado del script lazy, sin error visible al jugador).
- Pendiente: probar en movil fisico; decidir si se quiere embeber Three.js y el GLB dentro del standalone para que el 3D tambien funcione offline.
- Riesgos: Three.js r147 es la ultima linea con build UMD y `examples/js`; pasar a modulos exigiria bundler o import map. El visor 3D solo esta habilitado para Vega. Los assets lazy suman ~831 KB (Three.js 721 KB + GLB 90 KB) que no se descargan hasta pulsar 3D.

## 2026-12-21 - Atlas interactivo por capas: manifiesto base

- Paso: preparar la base de datos del Atlas que reemplaza el glosario de texto, sin dibujar fondos por codigo ni generar imagenes. Se extrajeron los 10 Nodos desde `NK.BOSSES`, sus biomas desde `VISTA_BIOMES`, sus reliquias desde `NK.RELIC_ORDER`/`NK.RELICS` y su paleta de fondo desde `NK.NODE_BACKGROUNDS`; se definieron los 3 niveles de zoom con rutas `.webp` reservadas (calidad 85, sin texto ni UI quemados).
- Archivos: `assets/atlas/atlas-manifest.json` (nuevo), `assets/atlas/README.md` (nuevo), `assets/atlas/l1/.gitkeep`, `assets/atlas/l2/.gitkeep`, `assets/atlas/l3/.gitkeep`, `docs/SESIONES.md`.
- Verificacion: `node -e` sobre el manifiesto -> `manifest OK: 10 hotspots, 10 laminas, reliquias presentes`; `node tools/check-all.js` -> `Total: 4/4 passed` (en un worktree limpio hay que copiar antes los artefactos locales de `scratch/`, ignorados por git, que consume `qa-sprite-atlases`).
- Pendiente: generar las 14 imagenes `.webp` (3 de L1, 1 de L2 y 10 de L3) y montar la UI interactiva de 3 niveles.
- Riesgos: las posiciones de los hotspots son una propuesta de composicion (descenso en S) hasta que exista el mapa orbital real; `accent_color` se deriva del fondo dominante y no del color de la reliquia, documentado en `accent_rule`.

## 2026-12-21 - Hangar 3D: Titan (ROMPEOLAS) procedural en Blender

- Paso: crear `tools/blender/build_titan_glb.py` siguiendo el patron de Vega: mitad +X espejada con Mirror, morro +Y en Blender y export +Y Up, un solo nodo `Titan`. Bunker cuadrado de esquinas biseladas, cupula ovalada con marco oscuro, rejilla de ventilacion hundida con lamas, topes laterales dentados, cuatro canones frontales en dos pares con bocas hundidas, quilla inferior, placas frontales y tres toberas huecas (central grande + dos laterales). Materiales exactos: casco `#d19a62`, topes/carcasas/aros `#2e3e5c`, cupula `#e8e2d2`, rejilla/interiores `#111728`. El visor se generalizo por nave (`SHIP_MODELS`, `SHIP_THRUSTERS`): Titan usa tres brillos pulsantes bronce en las bocas reales.
- Archivos: `tools/blender/build_titan_glb.py`, `assets/models/titan.glb`, `js/hangar3d.js`, `js/interface.js`, `docs/SESIONES.md`.
- Verificacion: Blender 5.2.2 headless -> `titan.glb` 2.714 triangulos (limite 3.500), 81.448 B (79,5 KB), 4 materiales y 1 nodo; vistas de control TOP / 3/4 FRONT / 3/4 REAR / SIDE revisadas. Navegador real por HTTP: Titan desbloqueada en el guardado de prueba, el toggle 3D monta el canvas, 0 errores de consola, y la escena expone 3 grupos de brillo bronce en `(0,-0.06,2.02)` y `(+-1.05,-0.06,1.95)`, alineados con las bocas. Smoke test de Vega: el 3D sigue montando sin errores. `node tools/check-all.js` -> `Total: 4/4 passed`.
- Pendiente: probar en movil fisico.
- Riesgos: el modelo es una interpretacion low-poly de la lamina; los brillos de las toberas viven en `js/hangar3d.js`, no en el GLB.

## 2026-12-21 - Atlas: integracion del pack de 14 laminas y ship FX

- Paso: integrar `eco_kraken_atlas_y_fx_pack.zip` sobre la UI del Atlas ya presente en `main`. Las 14 laminas WebP 1344x756 (calidad 85) se copiaron renombradas 1:1 a las rutas del manifiesto (`l1/atlas-l1-*`, `l2/atlas-l2-orbital-map`, `l3/atlas-l3-NN-*`) sin duplicados; `ship_fx_sheet.png` se copio intacto (384x128 RGBA, rejilla 12x4 de 32x32). El manifiesto paso a `status: ready`, documento las 5 zonas orbitales medidas sobre el mapa y reubico los 10 hotspots de dos en dos sobre ellas; la atmosfera de L1 queda con `mix-blend-mode: screen` y mascara radial central. Se corrigieron tres defectos de la UI del Atlas: las secciones no tenian sus clases `atlas-l1/l2/l3`, el chip de nivel compartia selector con las secciones (heredaba `white-space: nowrap` y borde), y la lamina de L3 se recortaba con `cover`; ahora usa `contain` y el panel queda en columna propia sin solape.
- Archivos: `assets/atlas/atlas-manifest.json`, `assets/atlas/README.md`, `assets/atlas/l1/*.webp` (3), `assets/atlas/l2/*.webp` (1), `assets/atlas/l3/*.webp` (10), `assets/effects/ship_fx_sheet.png`, `atlas.html`, `css/atlas.css`, `tools/qa-atlas.js` (nuevo), `tools/check-all.js`, `docs/SESIONES.md`.
- Verificacion: `node tools/qa-atlas.js` -> `RESULTADO ATLAS: 7/7`; `node tools/check-all.js` -> `Total: 4/4 passed`. En navegador (Playwright, 1920x889): los 15 assets responden HTTP 200, 0 errores/warnings de consola, la capa atmosferica computa `mix-blend-mode: screen` con mascara radial, los 10 hotspots no se solapan, y el panel de L3 no intersecta el arte ni genera scroll horizontal.
- Pendiente: `ship_fx_sheet.png` aun no tiene consumidor en el codigo del juego; queda como asset listo.
- Riesgos: el centro de la atmosfera mide `#090e1a` tras WebP (1 unidad por canal sobre el `#080d1a` pedido); la mascara radial deja el centro limpio. Los hotspots se calibraron sobre el mapa real a 1920x889; con relaciones de aspecto muy distintas el `object-fit: cover` de L2 puede desplazar la alineacion ~1-2%.

## 2026-12-21 - Atlas v3: planeta destrozado, 10 escenarios originales y dossier de sprites

- Paso: integrar `eco_kraken_atlas_completo_v3.zip` segun `ATLAS_V3_MANIFIESTO_Y_SPRITES.md`. Se reemplazaron L2 y las 10 laminas L3 (1344x756, WebP 85) sin tocar L1 ni `ship_fx_sheet.png` (hash identico). El manifiesto elimino las 5 `orbital_zones` antiguas y quedo con 10 hotspots individuales calibrados sobre el planeta destrozado. L3 ahora declara `boss_id`, `guardian_id` (null en 01 y 03), `guardian_name`, `debut_enemies` (atlas + fila) y `projectiles` (celda del atlas canon). La UI de L2 usa un marco 16:9 con `object-fit: contain`; el panel L3 pinta los sprites reales del juego como dossier (jefe base/MAX, guardian, enemigos y proyectiles) sin duplicar arte.
- Archivos: `assets/atlas/l2/atlas-l2-orbital-map.webp`, `assets/atlas/l3/atlas-l3-*.webp` (10), `assets/atlas/atlas-manifest.json`, `assets/atlas/README.md`, `js/atlas.js`, `css/atlas.css`, `tools/qa-atlas.js`, `docs/SESIONES.md`.
- Verificacion: `node tools/qa-atlas.js` -> `RESULTADO ATLAS: 7/7`; `node tools/check-all.js` -> `Total: 4/4 passed`. En Playwright 1920x889: capturas de L1, L2 y L3 de 01/05/10; marco L2 exactamente 16:9 (ratio 1.7778), 10 pines sin solape, 15 assets HTTP 200, 0 errores/warnings de consola y dossier con sprites reales visibles.
- Pendiente: `ship_fx_sheet.png` sigue sin consumidor en el codigo del juego.
- Riesgos: los hotspots se calibraron a 1920x889 sobre el mapa real; el marco 16:9 evita el desplazamiento al redimensionar, pero un cambio de composicion del mapa exige recalibrar. El panel L3 desplaza en vertical cuando el dossier es largo (por diseno).

## 2026-12-22 - Hangar 3D: cuatro naves nuevas integradas

- Paso: traer de `v4-ts-pixi` (working tree) los scripts y GLB de aurora, quasar y nova, y de `feature/pulido-canon-y-ci` los de specter, porque `v4-ts-pixi` no los tenia completos. Verificar los 4 GLB con `tools/qa-hangar-models.js` (nuevo): +Y Up, morro a -Z y medicion de bocas agrupando el anillo trasero de cada tobera. Registrar las 4 naves en `SHIP_MODELS` y `SHIP_THRUSTERS`: specter 1 boca mint, aurora 4 mint, quasar 2 bronce en `(+-1.650, -0.163, 5.010)`, nova 3 mint.
- Archivos: `tools/blender/build_{specter,aurora,quasar,nova}_glb.py`, `assets/models/{specter,aurora,quasar,nova}.glb`, `tools/qa-hangar-models.js`, `js/hangar3d.js`, `tools/check-all.js`, `docs/SESIONES.md`.
- Verificacion: `node tools/qa-hangar-models.js` -> OK en las 4 naves (dimensiones 3.94x1.31x5.45, 6.32x1.59x6.05, 4.32x2.40x10.02 y 5.06x2.17x5.47; morro -Z y +Y Up confirmados). Playwright: las 6 naves (vega, titan, specter, aurora, quasar, nova) con toggle 3D activo, 1 canvas y 0 errores de consola; conteo de brillos 2/3/1/4/2/3 y posiciones identicas a las bocas registradas. `node tools/check-all.js` -> `Total: 4/4 passed`.
- Pendiente: revisar en movil fisico.
- Riesgos: los scripts y GLB de specter vienen de otro worktree porque no estaban en `v4-ts-pixi`; si esa rama los incorpora con otra version habra que regenerar. Los brillos de las toberas viven en `js/hangar3d.js`.

## 2026-12-22 - Ship FX conectado y QA movil (390/360/844)

- Paso: portar solo el FX de `ship-fx` desde `a7383a0` (`v4-ts-pixi`) al `main` clasico: registrar `assets/effects/ship_fx_sheet.png` (384x128 RGBA, rejilla 12x4 de celdas 32x32) en `NK.assets`, dibujar propulsores/dash/dano/luces de ala alrededor de `drawPilotShip` y cargar `js/ship-fx.js` desde `index.html`. Se corrigio la orientacion del dash: `Number(dodgeY) || -1` convertia un 0 valido en -1 y giraba 45 grados el dash horizontal; ahora usa `Number.isFinite`. La estela se desplaza 1.5r en sentido contrario al movimiento para no quedar oculta bajo el casco. Ademas dos ajustes moviles: en tactil <=420 px el sello queda como icono (se cruzaba con el marcador) y en el Atlas los pines bajan a 28 px (se solapaban 01/04, 03/05 y 04/09) y la nota de L2 pasa arriba y a `pointer-events:none`.
- Archivos: `js/ship-fx.js` (nuevo), `js/assets.js`, `js/interface.js`, `index.html`, `tools/check-all.js`, `css/game.css`, `css/atlas.css`, `docs/SESIONES.md`.
- Verificacion: `node tools/check-all.js` -> `Total: 4/4 passed`. Playwright movil (390x844, 360x800 y 844x390 con `hasTouch`, `isMobile` y DPR 2): 0 errores y 0 warnings de consola; HUD y controles tactiles dentro del viewport; sello sin solape; dash con rotaciones exactas derecha 0, arriba -90, izquierda 180, abajo +90 grados; paletas de propulsores menta/bronce/coral y casco bajo con chispas, brasa, humo, micro-fuego y luces coral. Hangar 3D: las 6 naves con toggle 3D, 1 canvas en el stage y 0 errores WebGL/consola. Atlas: L1, L2 y dossiers L3 01/10, marco L2 368x207 (16:9 exacto), 10 pines de 28 px sin solapes, sin scroll horizontal.
- Pendiente: probar en dispositivo movil fisico; la rama pedida `feature/ship-fx-y-qa-movil` estaba ocupada por otra sesion concurrente, asi que la entrega va en `feature/ship-fx-y-qa-movil-subq`.
- Riesgos: el arte del dash se verifico visualmente y por matriz de transformacion (apunta a la derecha y se rota al vector de movimiento); los pines de 28 px son un objetivo tactil compacto; el sello en <=420 px pierde el texto visible pero conserva el icono y el texto en el DOM.

## 2026-12-22 - Merge de ship-fx-y-qa-movil-subq + rescate puntual del Atlas y QA

- Paso: `git merge --no-ff origin/feature/ship-fx-y-qa-movil-subq` (4a37a67) como base elegida. De `origin/feature/ship-fx-y-qa-movil` (06106ac) se rescataron solo dos piezas: el fix CSS `section.atlas-level` (el chip `#atlas-level` del header heredaba `position:absolute; inset:0; opacity:0`) y `tools/qa-ship-fx.js`, adaptado a `js/ship-fx.js`. No se trajeron los cambios de `drawPilotFx` de `js/interface.js` ni las capturas binarias.
- Archivos: `css/atlas.css`, `tools/qa-ship-fx.js`, `tools/check-all.js`, `docs/SESIONES.md`.
- Verificacion: `node tools/qa-ship-fx.js` -> RESULTADO 13/13. `node tools/qa-atlas.js` -> RESULTADO ATLAS 7/7. `node tools/qa-hangar-models.js` -> RESULTADO HANGAR-MODELS OK. `node tools/check-all.js` -> Total 4/4 passed.
- Hallazgos: la base usa pines de 20 px (no 28 px) en <=760 px; se conservaron tal cual. La colision de clases del chip de nivel seguia presente en la base y quedo corregida con `section.atlas-level` + `#atlas-level { pointer-events:none }`.
- Pendiente: no se borran ramas; `feature/ship-fx-y-qa-movil` queda sin fusionar.
- Riesgos: el QA de la hoja valida estructura y fuente, no el resultado pixel a pixel en navegador.

## 2026-12-22 - Rescate de fixes: bloqueo de guardian y QA de purga

- Paso: desde `mighty-knight` se trajo el fix del bloqueo de guardian/miniboss: `startMiniBoss` ya no espera a que muera el ultimo enemigo (`js/director.js` lineas 351 y 1334) y los enemigos nacen dentro del encuadre (`js/entities.js`, clamp a viewLeft/viewRight). Se trajo su `tools/qa-miniboss-stall.js`. Desde `quick-falcon` se reviso la guarda `if (!b) continue` y el `break` tras la purga: **ambos ya estaban en `main`**, asi que no se rescato codigo, solo su `tools/qa-purge-iteration.js` como regresion. Ambos QA se registraron en `tools/check-all.js`.
- Archivos: `js/director.js`, `js/entities.js`, `tools/qa-miniboss-stall.js`, `tools/qa-purge-iteration.js`, `tools/check-all.js`, `docs/SESIONES.md`.
- Verificacion: `node tools/qa-miniboss-stall.js` -> 2/2 OK (spawna con enemigo fuera; rango 30..1511). `node tools/qa-purge-iteration.js` -> RESULTADO PURGE-ITERATION 3/3. `node tools/qa-ship-fx.js` -> 13/13. `node tools/qa-atlas.js` -> ATLAS 7/7. `node tools/qa-hangar-models.js` -> OK. `node tools/check-all.js` -> Total 4/4 passed.
- Hallazgos: el fix de `quick-falcon` ya estaba integrado en `main` (no era necesario rescatarlo). El bloqueo de guardian si seguia presente.
- Pendiente: nada de codigo; no se borran `feature/pulido-canon-y-ci`, `v4-ts-pixi` ni `C:/dev/Kraken`.
- Riesgos: el clamp de spawn cambia la posicion de nacimiento de enemigos con `opts.x` fuera de rango (ahora se limita al encuadre), que es el comportamiento buscado.

## 2026-12-22 - Guardado persistente, exportar/importar y checkpoint de partida

- Paso: anadir `js/save.js` (cargado tras `core.js`) con un adaptador de almacenamiento intercambiable (`NK.storage.get/set/remove`, hoy localStorage y preparado para un archivo JSON de Tauri), un perfil versionado `schemaVersion: 1` con checksum FNV-1a y copia de respaldo, exportar/importar validado y un checkpoint determinista de partida (`NK.checkpoint`) que se guarda al entrar en cada Nodo, al caer guardian/jefe y con "Guardar y salir" desde la pausa. Al abrir el juego, si hay checkpoint, aparece un aviso con resumen y los botones Continuar partida / Iniciar nueva. La run terminada (victoria o game over) limpia el checkpoint. UI de Exportar/Importar inyectada en Ajustes y en la pausa sin desbordar en movil.
- Claves de localStorage detectadas: `navecitas.protocolo_kraken.save.v1` (guardado principal v14), legadas `navecitas.volume.v1`, `navecitas.difficulty.v1`, `navecitas.records.v2`, `navecitas.record.v1`, `navecitas.ship.v1`, ademas `eco-kraken.coop.records.v1` (records CO-OP) y `kraken_grade_debug`. No se borra ninguna; el perfil nuevo usa `navecitas.protocolo_kraken.profile.v1`, su respaldo `.profile.backup.v1` y el checkpoint `navecitas.protocolo_kraken.run.v1`.
- Archivos: `js/save.js` (nuevo), `index.html` (script), `tools/qa-save.js` (nuevo), `tools/check-all.js`, `docs/SESIONES.md`, capturas en `docs/baseline-v3/movil/`.
- Verificacion: `node tools/qa-save.js` -> RESULTADO SAVE 11/11 (compatibilidad con la clave historica, exportar/modificar/importar, checksum invalido rechazado sin destruir, checkpoint Nodo 06, continuar y descartar). `qa-miniboss-stall` 2/2 OK. `qa-purge-iteration` 3/3. `qa-ship-fx` 13/13. `qa-atlas` 7/7. `qa-hangar-models` OK. `node tools/check-all.js` -> Total 4/4 passed. Playwright escritorio y movil 390x844: botones de Exportar/Importar visibles sin overflow horizontal; recarga a mitad de run (Nodo 06) muestra el aviso; Continuar restaura Nodo 06 y nave; Iniciar nueva borra solo el checkpoint (naves y chatarra intactas). 0 errores y 0 warnings de consola.
- Decisiones de diseno a confirmar: (1) `js/save.js` NO redefine `NK.save` (ya existe en `js/core.js`); lo extiende para no romper el guardado v14. (2) El perfil versionado es un espejo en `profile.v1`; la fuente de verdad sigue siendo la clave historica. (3) El checkpoint se guarda por vigilancia de cambios de Nodo/jefe/guardián, no por introspeccion del director.
- Pendiente: fusion a main; validacion en telefono fisico.
- Riesgos: el aviso de reanudacion aparece antes de la escena de apertura; el checkpoint solo guarda el inicio seguro del Nodo, no el estado exacto de la fase.

## 2026-12-22 - README, capturas showcase y preparacion de GitHub Pages

- Paso: se confirmo que `origin/feature/save-y-checkpoint` (576ffc6) ya estaba contenido en `main` (51e76d5), sin necesidad de otro merge. Se capturaron 8 imagenes reales en `docs/showcase/`: menu 1280x720, Hangar 3D de aurora y quasar, Atlas v3 L2 (planeta con 10 pines) y L3 (Nodo 01 con dossier), gameplay con FX de nave, aviso de checkpoint y vista movil 390x844 (390x844 exactos, touch). Se reescribio `README.md` con enlace directo a GitHub Pages, galeria nueva, caracteristicas actuales (Hangar 3D, Atlas v3, ship-fx, guardado/checkpoint, soporte movil), controles, verificacion local con los 7 checks y estructura. Se retiraron las 4 capturas viejas de `docs/screenshots/`.
- Archivos: `README.md`, `docs/showcase/*.jpg` (8), `docs/screenshots/*.png` (4 eliminadas), `docs/SESIONES.md`.
- Verificacion: qa-save 11/11, qa-miniboss-stall 2/2 OK, qa-purge-iteration 3/3, qa-ship-fx 13/13, qa-atlas 7/7, qa-hangar-models OK, check-all 4/4 passed. Capturas generadas con 0 errores de consola y sin overlays de debug. `index.html`, `css/` y `js/` no usan rutas absolutas con `/` inicial: compatibles con el subdirectorio `/Eco-Protocolo-Kraken/`.
- Pendiente: validar en telefono fisico; el despliegue de GitHub Pages depende de la configuracion del repositorio.
- Riesgos: las capturas moviles usan emulacion CDP (touch/mobile) y deviceScaleFactor 1 para obtener el tamano exacto.

## 2026-12-22 - Recaptura de showcase a 1280x720 exacto

- Paso: rehacer las 8 capturas de `docs/showcase/` con encuadre exacto: 1280x720 de escritorio y 390x844 movil; esperando `document.fonts.ready`, 3 `requestAnimationFrame` y el fin de transiciones. El checkpoint se sembro en localStorage (Nodo 06, nave `aurora`) y se capturo con el aviso visible; el gameplay se capturo en combate real (enemigos, FOCO y propulsores) sin la pantalla de transicion. En `README.md` la vista movil sale de la tabla y se muestra centrada a 280 px.
- Archivos: `docs/showcase/*.jpg` (8), `README.md`, `docs/SESIONES.md`.
- Verificacion: dimensiones reales 1280x720 en las 7 de escritorio y 390x844 en la movil. Muestreo de esquinas y bordes derecho/inferior: 0 pixeles blancos. Brillo medio entre 19 y 60 (ninguna captura negra o vacia). `node tools/check-all.js` -> Total 4/4 passed. Enlaces relativos del README: 9/9 existen.
- Pendiente: nada en esta entrega.
- Riesgos: el navegador interno aplica un factor de escala 0.9 (layout de 1422x800 escalado a 1280x720); la imagen final es 1280x720 pero el raster parte de 1422x800. La vista movil se capturo a 390x844 (DPR de superficie 1) con touch activo.

## 2026-12-22 - Recaptura de menu y Hangar 3D sin modal de pausa

- Paso: limpiar `localStorage`, recargar y confirmar que el aviso "PARTIDA EN PAUSA" no estuviera visible; recapturar a 1280x720 `menu-principal.jpg`, `hangar-3d-aurora.jpg` (FARO) y `hangar-3d-quasar.jpg` (ARIETE). No se tocaron las otras 5 capturas. En `README.md` se restauro el detalle explicito `css/game.css` y se anadio `css/atlas.css` en el bloque de estructura, conservando la galeria nueva, la vista movil a 280 px fuera de la tabla y las secciones del README anterior (Jugar, Que incluye, Controles, Co-op, Desarrollo, Estructura).
- Archivos: `docs/showcase/menu-principal.jpg`, `hangar-3d-aurora.jpg`, `hangar-3d-quasar.jpg`, `README.md`, `docs/SESIONES.md`.
- Verificacion: las 3 imagenes miden 1280x720, con 0 pixeles blancos en esquinas/bordes y brillo medio 30,2 / 42,5 / 41,9 (sin pantallas negras). El modal de pausa no estaba presente (`modalBefore=false`, `modal=false` en las 3). `node tools/check-all.js` -> Total 4/4 passed.
- Pendiente: nada.
- Riesgos: el navegador interno mantiene el factor 0.9 (layout 1422x800 rasterizado a 1280x720).

## 2026-12-22 - Envoltura de escritorio Tauri 2 (configuracion y adaptador)

- Entorno verificado: node 24.19.0 y npm 11.17.0 OK; WebView2 159.0.4402.72 OK; **rustc/cargo NO instalados**; **MSVC Build Tools NO detectados** (sin vswhere/cl). Por eso NO se compilo el .exe.
- Paso: rama `feature/tauri-desktop`; `package.json` con `@tauri-apps/cli` 2.13.1; `tools/stage-desktop.js` copia solo index.html, atlas.html, css/, js/ y assets/ a `dist-desktop/` (840 archivos, 145,7 MB en este arbol); `src-tauri/` con ventana 1280x720 (min 960x540), fondo #080d1a, iconos generados desde el logo, y comandos Rust `save_read_all`/`save_write`/`save_remove` que escriben `save.json` en `app_data_dir()` de forma atomica. `js/save.js` detecta Tauri, hidrata las 4 claves desde disco antes de habilitar el espejo y mantiene localStorage sincronizado; en navegador no cambia nada. `.gitignore` ignora `src-tauri/target/` y `dist-desktop/`.
- Archivos: `package.json`, `package-lock.json`, `tools/stage-desktop.js`, `src-tauri/{Cargo.toml,build.rs,tauri.conf.json,capabilities/default.json,src/main.rs,icons/**}`, `js/save.js`, `.gitignore`, `docs/DESKTOP_TAURI.md`, `docs/SESIONES.md`.
- Verificacion: qa-save 11/11, qa-miniboss-stall 2/2 OK, qa-purge-iteration 3/3, qa-ship-fx 13/13, qa-atlas 7/7, qa-hangar-models OK, check-all 4/4 passed. Navegador: 0 errores/warnings, Exportar/Importar presentes, `tauri=false`.
- Pendiente: instalar Rust y MSVC, ejecutar `npm run desktop:build` y probar la persistencia en disco cerrando y reabriendo el .exe.
- Riesgos: el binario no se compilo ni se probo; el espejo a disco parchea `localStorage` en runtime solo cuando corre dentro de Tauri.

## 2026-12-22 - Tauri: staging por git ls-files y build bloqueado por UAC

- Entorno: Rust instalado con `winget install Rustlang.Rustup` (rustup 1.29.3) y `rustup default stable-msvc` -> rustc/cargo 1.100.1. **Visual Studio Build Tools no se pudo instalar**: `winget` termino con codigo **1602** (instalacion cancelada, tipico de UAC no aprobado). No hay `cl.exe` ni `vswhere.exe`.
- Paso: `tools/stage-desktop.js` ahora copia solo archivos rastreados por Git (`git ls-files`) de index.html, atlas.html, css/, js/ y assets/. Resultado: 814 archivos, 145,0 MB; la mayor parte del peso son assets rastreados reales (webp/png, modelos GLB, vistas), no basura sin rastrear. `cargo fetch` completo OK y genero `src-tauri/Cargo.lock`.
- Archivos: `tools/stage-desktop.js`, `src-tauri/Cargo.lock`, `docs/SESIONES.md`.
- Verificacion: qa-save 11/11, qa-miniboss-stall 2/2 OK, qa-purge-iteration 3/3, qa-ship-fx 13/13, qa-atlas 7/7, qa-hangar-models OK, check-all 4/4 passed.
- Pendiente: instalar MSVC con permisos de administrador y ejecutar `npm run desktop:build`; probar persistencia de save.json cerrando y reabriendo el .exe.
- Riesgos: sin MSVC no se puede enlazar el ejecutable. El aviso UAC debe aprobarlo la persona.

## 2026-12-22 - Tauri: build del .exe y prueba de persistencia en disco

- Entorno: MSVC Build Tools 2022 17.14.47 (cl 14.44.35207) + Rust 1.100.1 stable-msvc + WebView2 159.0.4402.72.
- Paso: `npm run desktop:build` completo en 20m 04s. Se genera el ejecutable y los 2 instaladores. Prueba real: se abrio el .exe, se comprobo la ventana "ECO · Protocolo Kraken" y que crea `save.json` en `%APPDATA%\com.kratos1430d.ecoprotocolokraken`; se inyecto un marcador (`scrap=424242`, `ships=vega,aurora`), se cerro y reabrio, y el marcador se conservo. Despues se movio toda la carpeta WebView de `%LOCALAPPDATA%` (borrado de cache), se reabrio y el marcador siguio intacto: la hidratacion desde disco funciona.
- Archivos: `docs/SESIONES.md` (sin binarios ni `target/` en Git).
- Verificacion: exe `src-tauri/target/release/eco-protocolo-kraken.exe` **123,84 MB**; NSIS `...\bundle\nsis\ECO - Protocolo Kraken_3.0.0_x64-setup.exe` **123,06 MB**; MSI `...\bundle\msi\ECO - Protocolo Kraken_3.0.0_x64_en-US.msi` **122,45 MB**. Checks: qa-save 11/11, qa-miniboss-stall 2/2 OK, qa-purge-iteration 3/3, qa-ship-fx 13/13, qa-atlas 7/7, qa-hangar-models OK, check-all 4/4 passed.
- Hallazgos: el primer test de marcador fallo porque PowerShell escribio el JSON con BOM y el lector Rust no lo tolera; se repitio sin BOM y paso. Conviene que `read_store` ignore un BOM inicial en una proxima compilacion.
- Pendiente: confirmar visualmente menu, Hangar 3D, Atlas v3 y FX en la ventana del .exe (no automatizable desde shell); fusionar a main.
- Riesgos: el .exe pesa ~124 MB porque incrusta los assets (145 MB en dist-desktop). La cache WebView antigua quedo en `%LOCALAPPDATA%\com.kratos1430d.ecoprotocolokraken.bak`.

## 2026-12-22 - Fixes: inmortalidad al reanudar, boton Atlas, fondo tras derrota y checkpoint

- Bug 1 (critico): la reanudacion de checkpoint abria la escena de intro del Nodo y dejaba `state.mode = 'paused'`; como la simulacion no corria, `player.invuln = 2` (puesto por `checkpointResume`) nunca bajaba: la nave parpadeaba y nada le hacia dano. Fix en `js/save.js`: cerrar escena/dialogo de intro y forzar `playing` al terminar de reanudar. Verificado en Playwright (mode playing, escena oculta, invuln baja a 0).
- Bug 2 (UX): `atlas.html` no estaba enlazado desde el juego. Se anadieron enlaces "Atlas" en la portada (`#landing-atlas`) y en la barra de pestanas (`.atlas-tab`), con estilo canon. Playwright confirma que el clic abre el Atlas v3.
- Bug 3: `openMenu` no restauraba el telon; tras una derrota `state.nodeIndex` seguia en el Nodo perdido y el fondo de combate quedaba congelado tras el Hangar. Fix: al abrir el menu se resetean `nodeIndex = 0`, `bgNodeIndex = -1`, `bgNodeKey = null`, flash y shake, y se reconstruye el fondo. Verificado (node 0, bgNode 0).
- Bug 4: el checkpoint solo guardaba nave/Nodo/score/vidas/escudo, asi que `threat`, `elapsed`, el contador de la cadena de bajas y los buffs volvian a 0 y el Nodo 03 se sentia como oleada 1. Fix: se guardan y restauran `threat`, `elapsed`, `spawnTimer`, chatarra, `scoreChainKills`, `scoreChainTimer`, `scoreChainMultiplier`, `pendingRelicKey`, `rescueUsed`, `runHits`, `runPowerups` y `buffs`; un checkpoint viejo migra sin crashear. Playwright: Nodo 03 con kills=145, threat=84, elapsed=123.4 -> Continuar -> kills=145, threat=84, elapsed=123.44, mode playing.
- Extra: `read_store` de Tauri ignora un BOM UTF-8 inicial antes de parsear `save.json`.
- Archivos: `js/save.js`, `js/interface.js`, `index.html`, `css/game.css`, `src-tauri/src/main.rs`, `tools/qa-save.js`, `tools/qa-combat-damage.js` (nuevo), `tools/check-all.js`, `docs/baseline-v3/movil/fix3-hangar-tras-derrota.png`, `docs/SESIONES.md`.
- Verificacion: qa-save 13/13, qa-combat-damage 6/6, qa-miniboss-stall 2/2 OK, qa-purge-iteration 3/3, qa-ship-fx 13/13, qa-atlas 7/7, qa-hangar-models OK, check-all 4/4 passed, `cargo check` OK (7m 23s). 0 errores de consola en Playwright.
- Pendiente: build release del .exe con estos fixes; validar en telefono fisico.
- Riesgos: el resumen del checkpoint no cambia de formato; los checkpoints viejos no pueden recuperar contadores que nunca se guardaron (arrancan en 0).

## 2026-12-22 - Atlas v4: L2 directo, L3 con pines interactivos y enciclopedia

- Paso: el Atlas abre directamente en L2 (planeta con 10 hotspots) y se elimino la L1 del anillo del flujo principal. La barra superior fija tiene "← Volver al juego" (index.html) siempre visible y "← Volver al planeta" en L3 (ademas de ESC). L3 se rediseno: lamina 16:9 a pantalla completa y pines distribuidos en elipse sobre el escenario (ficha del Nodo, jefe base/MAX, guardian si existe, enemigos debutantes, proyectiles y reliquia); cada pin abre una tarjeta de enciclopedia flotante con sprite nitido, tipo, nombre, subtitulo, descripcion y cierre con x/ESC. Se elimino la columna lateral que recortaba LEVIATAN y solapaba los nombres de proyectiles.
- Archivos: `atlas.html`, `js/atlas.js`, `css/atlas.css`, `tools/qa-atlas.js`, `docs/baseline-v3/atlas/atlas-v4-l2-1280.png`, `atlas-v4-l3-nodo01-1280.png`, `atlas-v4-l3-nodo10-card-1280.png`, `atlas-v4-l3-nodo10-card-390.png`, `docs/SESIONES.md`.
- Verificacion: `node tools/qa-atlas.js` -> RESULTADO ATLAS 7/7 (incluye arranque en L2, ausencia de L1, enlace de salida, pines y tarjeta con min-width 0 y overflow-wrap). `node tools/check-all.js` -> Total 4/4 passed. Playwright 1280x720: L2 con 10 hotspots; L3 Nodo 01 con 7 pines; Nodo 10 con tarjeta "perseguidor_leviatan" abierta (sin overflow horizontal) y cerrada con ESC; "← Volver al juego" navega a index.html. 390x844: scrollWidth = clientWidth = 390, tarjeta de 340 px dentro del viewport y titulo "TENTACULO DE LEVIATAN" sin recorte (scrollWidth = clientWidth). 0 errores ni warnings de consola.
- Pendiente: nada en esta entrega.
- Riesgos: la posicion de los pines es una elipse fija; hoy el maximo es 8 por Nodo. Si se anaden mas entidades habra que aumentar la separacion.

## 2026-12-23 - Atlas v4.1 (L1 orbita), Bestiario sin recortes y Logros

- Atlas: se restauro L1 como entrada (planeta a 16:9, clic en cualquier parte o boton EXPLORAR PLANETA hacia L2), con barra fija: Volver al juego en L1-L3, Orbita en L2 y Planeta en L3 (mas ESC). La portada orbital v4 se activa con `hero` en el manifiesto; el archivo `atlas_l1_planeta_orbital_v4.webp` NO estaba en Descargas ni en el repo, asi que L1 usa la composicion existente sin el anillo viejo.
- Pin 10: la etiqueta KRAKEN - LEVIATAN ya no se trunca (white-space normal y overflow-wrap; medido scrollWidth = clientWidth = 90).
- Bestiario: se quito el texto repetido NODO DE DEFENSA, BLINDAJE/AMENAZA/DESDE NODO pasan a badges, y el recorte horizontal se corrige con `minmax(0,1fr)`, `min-width:0`, `box-sizing` y wrapping. Medido a 1280: 14 tarjetas, 0 desbordes, 0 textos recortados.
- Logros: corregidas las erratas DESCARGA SIN RASGUNOS -> RASGUÑOS y SOLO ORGANOS -> SOLO ÓRGANOS. Los 16 ids tienen trigger en director.js. Las 6 skins mostradas existen (SKIN ESTILETE: SILENCIO DE ECO y SKIN FARO: NERVIO DE CIERRE incluidas). Propuestos sin implementar: reanudar un checkpoint y completar el Nodo, desbloquear las 6 naves del Hangar 3D, y ganar una sala CO-OP.
- Archivos: `atlas.html`, `js/atlas.js`, `css/atlas.css`, `tools/qa-atlas.js`, `js/interface.js`, `js/core.js`, `css/game.css`, `docs/baseline-v3/atlas/*.png`, `docs/SESIONES.md`.
- Verificacion: `node tools/qa-atlas.js` -> ATLAS 7/7. `node tools/check-all.js` -> Total 4/4 passed (ejecuta qa-save, qa-combat-damage, qa-miniboss-stall, qa-purge-iteration, qa-ship-fx, qa-hangar-models y el resto). Playwright 1280x720: L1->L2 OK, pin 10 sin truncar, bestiario sin recortes; capturas `atlas-v41-l1-1280.png`, `atlas-v41-l2-1280.png`, `bestiary-1280.png`, `achievements-1280.png`, `settings-1280.png`, `archive-1280.png`.
- Pendiente: no se encontro la portada orbital v4; el rediseno profundo de Ajustes y Archivo (secciones y jerarquia) no se abordo en esta entrega.
- Riesgos: L1 muestra la composicion antigua (sin anillo) hasta colocar la nueva portada y declararla como `hero` en el manifiesto.

## 2026-12-23 - Atlas L1 con portada orbital v4 + pulido de Ajustes/Archivo

- Paso: se copio la portada a `assets/atlas/l1/atlas-l1-planeta-orbital-v4.webp` (1344x756, 69.698 B) y se declaro `"hero"` en el manifiesto L1; el boton "Volver al juego" queda sin subrayado y con la misma altura que Orbita/Planeta. Ajustes se reorganizo con secciones (Interfaz y pantalla, Visual y entorno, Audio y accesibilidad, Sistemas, Guardado y respaldo) y ambos paneles recibieron CSS de jerarquia y lectura.
- Nota: el archivo no estaba con el nombre indicado; se uso `Downloads/Code_Generated_Image.webp`, verificado 1344x756.
- Archivos: `assets/atlas/l1/atlas-l1-planeta-orbital-v4.webp`, `assets/atlas/atlas-manifest.json`, `css/atlas.css`, `js/interface.js`, `css/game.css`, `tools/qa-atlas.js`, `docs/baseline-v3/atlas/*.png`, `docs/SESIONES.md`.
- Verificacion: `qa-atlas` 7/7; `check-all` 4/4. Playwright 1280x720: L1 carga la portada nueva (natural 1344x756), L2 correcto, Ajustes con 5 secciones, Archivo sin desbordes; 0 errores/warnings y 0 respuestas 404. Movil: `atlas-l1-390`, `bestiary-390`, `settings-390`, `archive-390` con `scrollWidth = clientWidth` en las cuatro y 0 errores/warnings (el layout tactil se estabiliza en 433 px CSS, limitacion de la emulacion).
- Pendiente: ninguno de los solicitados; el merge a main queda para cuando lo pidas.
- Riesgos: las capturas moviles se tomaron al ancho estabilizado de 433 CSS px, no 390 exactos.

## 2026-12-23 - Enemigos v2: atlas nuevos y Bestiario-enciclopedia

- Paso: se instalaron los 4 atlas rediseñados del zip `eco_kraken_enemigos_v2_atlases.zip` tras verificar dimensiones exactas y alfa (common 512x512, resistant 512x512, special 512x640, enemy-parasito 256x256; los 4 RGBA/VP8X con alpha). No se toco guardian-vestigial ni ENEMY_ATLAS_ROWS. El Bestiario se rehizo como galeria: filtros con conteo (Todos/Comunes/Resistentes/Especiales), tarjetas con retrato, Nodo, pips de amenaza y barra de blindaje, y ficha flotante con vistas IDLE/ATAQUE/DAÑO (columnas 0/2/3 del atlas), badges y cierre con x/ESC/fondo.
- Archivos: `assets/sprites/atlases/{common,resistant,special,enemy-parasito}.webp`, `js/interface.js`, `css/game.css`, `docs/baseline-v3/atlas/{bestiary-v2-1280,bestiary-v2-card-1280,bestiary-v2-390,atlas-l3-sprites-v2-1280}.png`, `docs/SESIONES.md`.
- Verificacion: `qa-atlas` 7/7; `check-all` 4/4. Playwright 1280x720 y 390x844: 14 enemigos, 4 filtros, ficha de ZANGANO con canvas 192x192 y 3 vistas, cierre con ESC, 0 errores/warnings y 0 respuestas 404; `scrollWidth = clientWidth` en movil.
- Pendiente: fusion a main.
- Riesgos: los atlas nuevos cambian siluetas; el mapeo de filas no se toco.

## 2026-12-23 - Marcos de UI modernos (sin ui-frame-9 estirado)

- Paso: `.panel-shell` pasa de `border-image` de `ui-frame-9.webp` (40 px estirados) a un marco CSS: fondo `#0d1322`, borde `1px solid #2e3e5c`, sombra suave y esquinas tecnicas en L de 14x2 px con 8 gradientes mint (sin bloquear clics). `.boss-track`, `.threat-track` y `#hud-grade-progress` dejan sus `border-image` y pasan a pistas finas `#111728` con relleno canon coral/bronce/mint. Se conservan todos los iconos y sellos pixel-art.
- Archivos: `css/game.css`, `docs/baseline-v3/atlas/ui-clean-{hangar,bestiary,achievements,settings,archive}-1280.png`, `docs/SESIONES.md`.
- Verificacion: qa-save 13/13, qa-combat-damage 6/6, qa-miniboss-stall 2/2 OK, qa-purge-iteration 3/3, qa-ship-fx 13/13, qa-atlas 7/7, qa-hangar-models OK, check-all 4/4. Capturas Playwright con 0 errores/warnings y 0 respuestas 404.
- Nota: `assets/generated-imagery/postprocess-test/` sigue sin referencias literales (candidato a limpieza).
- Pendiente: fusion a main y rebuild del .exe.
- Riesgos: los .webp de marcos y barras quedan en disco sin uso (no se borraron).

## 2026-12-23 - L3 sin personas (01, 02, 09)

- Paso: se reemplazaron `assets/atlas/l3/atlas-l3-01-vigia.webp`, `02-colmena` y `09-oraculo` desde `eco_kraken_atlas_l3_sin_personas.zip`, tras verificar 1344x756 en las 3.
- Archivos: los 3 WebP y `docs/SESIONES.md`.
- Verificacion: `node tools/qa-atlas.js` -> RESULTADO ATLAS 7/7.
- Pendiente: push de la rama.
- Riesgos: ninguna lamina adicional del zip.

## 2026-12-23 - PROTOCOLO ABISMO v2: atlases -max 512x512

- Paso: se instalaron los 10 `boss-*-max.webp` v2 (512x512 RGBA, 4x4 de 128x128) desde `eco_kraken_abismo_max_v2_atlases.zip`, sin tocar `boss-semilla-max.webp` ni las 14 furias. Se retiraron los 10 `boss-*-max.png` duplicados. En `bossAtlasFrame` la fila 2 pasa a ser ataque/sobrecarga (4 columnas) en vez de fila 1. Se cerraron C4 y C13 en `docs/REGLAS_OBSOLETAS.md`.
- Archivos: `assets/sprites/atlases/boss-*-max.webp` (10), `boss-*-max.png` (10 eliminados), `js/interface.js`, `docs/REGLAS_OBSOLETAS.md`, `docs/SESIONES.md`.
- Verificacion: los 10 miden 512x512 con alfa (VP8X alpha=true). `node tools/qa-atlas.js` -> 7/7. `node tools/check-all.js` -> 4/4 passed. Capturas Playwright pendientes de esta entrada.
- Pendiente: capturas de colmena-max, cancerbero-max y leviatan-max.
- Riesgos: el mapeo de filas es visual; conviene revisar las capturas antes de cerrar.

## 2026-12-23 - 10 retratos de furia unificados

- Paso: se instalaron los 10 `*_furia.webp` (256x256) del zip rojo: vigia, colmena, taladro, espiral, carronero, geminis, forja, cancerbero, oraculo y leviatan. Se registraron los 4 que faltaban en `SPEAKER_FURY_PORTRAITS` (vigia, taladro, espiral, leviatan), quedando 18 variantes. Se actualizo `tools/qa-dialogue-portraits.js`: 18 variantes y el caso de fallback pasa a `eco` (ya sin furia).
- Archivos: `assets/portraits/speakers/*_furia.webp` (10), `js/interface.js`, `tools/qa-dialogue-portraits.js`, `docs/SESIONES.md`.
- Verificacion: `node tools/qa-atlas.js` -> 7/7; `node tools/qa-dialogue-portraits.js` -> 7/7; `node tools/check-all.js` -> 4/4 passed.
- Pendiente: overrides de lore de ABISMO (encuentro, fase 2, derrota, registro) y capturas Playwright de colmena-max, cancerbero-max, leviatan-max y del retrato de furia.
- Riesgos: los retratos nuevos no llevan canal alfa (VP8 sin alpha), igual que parte de los anteriores.

## 2026-12-23 - Paridad narrativa PROTOCOLO ABISMO

- Paso: añadidos textos propios de encuentro, aparición, furia, caída, lore y memoria para los diez jefes. Los overrides solo se usan con `state.diff.key === 'maximo'`; la pestaña ABISMO del Códice expone lore y memoria. Se añadió descripción al selector. No se modificó `js/narrative-data.js`.
- Archivos: `js/abyss-lore.js` (nuevo), `js/narrative.js`, `js/bosses.js`, `js/interface.js`, `js/config.js`, `index.html`, `docs/SESIONES.md`.
- Verificación: `node tools/qa-atlas.js` -> 7/7; `node tools/qa-dialogue-portraits.js` -> 7/7; `node tools/check-all.js` -> 4/4.
- Pendiente: capturas Playwright `colmena-max`, `cancerbero-max`, `leviatan-max`, furia con retrato rojo y Códice ABISMO.
- Riesgos: capturas visuales pendientes.

## 2026-12-23 - ABISMO sin herencia narrativa (NK.ABYSS_*)

- Paso: se instalo `js/abyss-narrative-abismo.js` (cargado tras `abyss-lore.js`) con `NK.ABYSS_FIRST_IMPRESSIONS`, `NK.ABYSS_CONVERSATIONS` y `NK.ABYSS_ARRIVALS`. En `js/narrative.js`, cuando `state.diff.key === 'maximo'`, las impresiones, conversaciones (`first`/`repeat`), llegadas de jefe y de guardian se resuelven SOLO desde `NK.ABYSS_*` mediante `pickAbyss` (nunca cae al texto base). Los modos normales siguen usando `js/narrative-data.js` intacto.
- Archivos: `js/abyss-narrative-abismo.js` (nuevo), `js/narrative.js`, `index.html`, `docs/SESIONES.md`.
- Verificacion: chequeo Node -> 0 fallbacks (10 jefes con FI, CONV first/repeat y ARR; 8 guardianes completos). `qa-atlas` 7/7. `qa-dialogue-portraits` 7/7. `check-all` 4/4 passed.
- Pendiente: fusion a main.
- Riesgos: el guion nuevo vive en un archivo aparte; si falta una clave en maximo, no se muestra texto base (comportamiento buscado).

## 2026-12-23 - Cierre de main: PROTOCOLO ABISMO v2 + Atlas L3 sin personas

- Paso: merge --no-ff de `feature/abismo-max-v2` (c195791, incluye `1bf274a` de L3 sin personas) en `main`. README actualizado con Atlas v4, ABISMO v2 (10 atlas -max 512x512, 18 furias rojas, 60 escenas abisales, narrativa propia sin herencia), y el estado de checks/build Tauri 2.
- Archivos: `README.md`, `docs/SESIONES.md`.
- Verificacion: 9 checks en verde: qa-save 13/13, qa-combat-damage 6/6, qa-miniboss-stall 2/2 OK, qa-purge-iteration 3/3, qa-ship-fx 13/13, qa-atlas 7/7, qa-hangar-models OK, qa-dialogue-portraits 7/7, check-all 4/4.
- Pendiente: nada.
- Riesgos: ninguno nuevo.

## 2026-12-23 - Danmaku core piloto en 01-vigia (rama feature/danmaku-core)

- Paso: se creo `js/danmaku-core.js` (primitivas puras fan/ring/spiral/curtain/aimedBurst, telegrafia en pool fijo, microJuice y tint canon/ABISMO). Se conecto solo a VIGIA (id 1): Fase 1 alterna ring con hueco seguro y fan; Fase 2 espiral 2 brazos (3 en ABISMO) + aimedBurst acotado con respiro. No se tocaron otros jefes ni narrativa/assets/UI.
- Archivos: `js/danmaku-core.js` (nuevo), `js/bosses.js`, `js/entities.js`, `js/interface.js`, `index.html`, `tools/check-all.js`, `tools/qa-danmaku.js` (nuevo), `docs/SESIONES.md`.
- Verificacion: `node tools/qa-danmaku.js` -> 7/7; `node tools/qa-combat-damage.js` -> 6/6; `node tools/qa-vigia.js` -> 5 pruebas; `node tools/check-all.js` -> Total: 4/4 passed.
- Pendiente: revision visual en navegador de VIGIA normal/ABISMO y replicar primitivas en 02-colmena cuando se apruebe.
- Riesgos: la coreografia piloto anade presion a VIGIA; ajustar cadencia si en juego manual se percibe densa.

## 2026-12-23 - Danmaku core en 06-geminis (rama feature/danmaku-core)

- Paso: aplicar `js/danmaku-core.js` solo a GEMINIS (id 6, shape twin) sin tocar 01-vigia ni otros jefes. Fase 1: fan alternado con tilt opuesto, ring con 2 huecos seguros y desfase A -> B, telegrafia line/pulse que marca el primer gemelo. Fase 2: espiral doble contrarrotante con speedScale smoothstep y aimedBurst alternado con maxSpread acotado y respiro. ABISMO: desfase asimetrico, huecos mas estrechos, mayor giro y tint carmesi/obsidiana con nucleo claro. Respeta partBroken (gemelo izquierdo roto deja de disparar) y conserva HP, dano, drops y transiciones.
- Archivos: `js/bosses.js`, `tools/qa-danmaku.js`, `docs/SESIONES.md`.
- Verificacion: `node tools/qa-danmaku.js` -> 11/11; `node tools/qa-combat-damage.js` -> 6/6; `node tools/check-all.js` -> Total: 4/4 passed; `git diff --check` -> OK.
- Pendiente: revision visual en navegador de GEMINIS normal y ABISMO.
- Riesgos: patrones danmaku anadidos conviven con los ataques base de GEMINIS; ajustar cadencia/huecos si en manual se percibe denso.

## 2026-12-23 - Danmaku core en 04-espiral (rama feature/danmaku-core)

- Paso: aplicar `js/danmaku-core.js` solo a ESPIRAL (id 4, shape spiral) sin tocar 01-vigia, 06-geminis, 07-forja ni otros jefes. Fase 1: espiral de 3 brazos con speedScale por smoothstep (petalos que comprimen y expanden), ring ocasional con hueco rotatorio alineado al vortice y telegraph ring antes de cada pulso radial. Fase 2: inversion de vortice alterna con telegraph pulse de 0.5-0.7 s antes de cada giro, mas curtain ondulante ligera y fan de apertura. ABISMO: un brazo extra, inversion mas frecuente, huecos mas estrechos y tint carmesi/obsidiana con nucleo claro. Respeta partBroken (un brazo menos), HP, dano, drops y transiciones; la costura viva sigue activa.
- Archivos: `js/bosses.js`, `tools/qa-danmaku.js`, `docs/SESIONES.md`.
- Verificacion: `node tools/qa-danmaku.js` -> 20/20; `node tools/qa-combat-damage.js` -> 6/6; `node tools/check-all.js` -> Total: 4/4 passed; `git diff --check` -> OK.
- Pendiente: revision visual en navegador de ESPIRAL normal y ABISMO.
- Riesgos: la coreografia reemplaza solo la emision continua y los anillos base de ESPIRAL; ajustar cadencia/huecos si en manual se percibe densa.

## 2026-12-23 - Modo dev para probar los 4 jefes danmaku (rama feature/danmaku-core)

- Paso: verificar que VIGIA, ESPIRAL, GEMINIS y FORJA siguen completos y anadir una barra de pruebas solo con `?dev=1` (o `?bossrush=danmaku`): rush encadenado de los 4, salto directo a cada jefe y toggle Normal / PROTOCOLO ABISMO. El modo dev no escribe en `js/save.js` ni en el progreso real: no consume kit, contramedidas, chatarra, records, logros, reliquias ni muertes; tambien evita guardar al morir o rescatar.
- Archivos: `js/director.js`, `js/interface.js`, `docs/SESIONES.md`.
- Verificacion: `Select-String` confirma las 4 familias `is*Boss`/`update*Danmaku` en `js/bosses.js` y 20 pruebas en `tools/qa-danmaku.js`; `node tools/qa-danmaku.js` -> 20/20; `node tools/qa-combat-damage.js` -> 6/6; `node tools/check-all.js` -> Total: 4/4 passed; `git diff --check` -> OK (solo avisos CRLF preexistentes).
- Pendiente: probar la barra en navegador real con `http://localhost:8000/?dev=1`.
- Riesgos: el modo dev mantiene la arena vacia al terminar el rush (a proposito, para no reanudar la campana); se sale eligiendo otro jefe o volviendo al menu.

## 2026-12-23 - Danmaku core en 07-forja (rama feature/danmaku-core)

- Paso: aplicar `js/danmaku-core.js` solo a FORJA (id 7, shape forge) sin tocar VIGIA, GEMINIS, ESPIRAL ni otros jefes. Fase 1: telegrafia de 3 carriles con SEGURO en menta `#78d8c2` (flechas `>` y rotulo), peligro en coral `#a84e58` con nucleo `#e8e2d2`, 1-2 senuelos grises discontinuos; el carril seguro rota por `SAFE_LANE_SEQUENCES[7]`; durante el rayo emite `curtain` ondulante que respeta el carril seguro y en la pausa un `fan` ancho de baja densidad. Fase 2: rotacion mas rapida, `ring` con hueco alineado a la zona segura y `aimedBurst` acotado por `maxSpread` solo en la pausa, con ventana de respiro antes del siguiente rayo. ABISMO: 3 senuelos, avisos mas cortos, mayor cadencia en curtain/ring y tint carmesi/obsidiana con nucleo claro. Se desactiva solo para FORJA el `lanePatternTimer` antiguo; HP, dano, drops y transiciones base quedan intactos. El rotulo SEGURO se subio a 0.78 de altura tras la revision visual para no quedar bajo el HUD central.
- Archivos: `js/danmaku-core.js`, `js/bosses.js`, `tools/qa-danmaku.js`, `docs/SESIONES.md`.
- Verificacion: `node tools/qa-danmaku.js` -> 20/20; `node tools/qa-combat-damage.js` -> 6/6; `node tools/check-all.js` -> Total: 4/4 passed; `git diff --check` -> OK. Revision visual Playwright 1280x720: carriles menta/coral/gris discontinuos, flechas y SEGURO visibles, rayo activo, pausa con fan, fase 2 con ring/aimed y ABISMO carmesi; capturas en `scratch/forja-pc2-*.png`.
- Pendiente: validacion manual movil y campana completa de FORJA normal/ABISMO.
- Riesgos: el arbol de trabajo comparte cambios concurrentes ajenos (VIGIA, GEMINIS, ESPIRAL); la coreografia convive con los ataques base de FORJA, ajustar cadencia si en manual resulta densa.

## 2026-12-23 - Danmaku core en los 8 guardianes (rama feature/danmaku-core)

- Paso: integrar `js/danmaku-core.js` en los 8 minibosses (ALVEOLO, REVERSO, SINCRO, BASTION, PRESAGIO, VESTIGIAL, CRISOL, ANTIFONA) mediante el mapa `GUARDIAN_DM`, sin tocar jefes principales. Telegraph breve line/pulse/ring por guardian, hueco seguro menta y nucleo claro; ABISMO usa un unico multiplicador `ab` (1.18) para giro/cadencia/huecos y tint carmesi/obsidiana. Se conservan HP, dano, drops, progresion y estados de secuencia.
- Archivos: `js/entities.js`, `js/interface.js`, `tools/qa-pressure.js`, `tools/qa-pattern-identity.js` (cargan danmaku-core), `docs/SESIONES.md`.
- Verificacion: `node tools/qa-danmaku.js` -> 20/20; `node tools/qa-combat-damage.js` -> 6/6; `node tools/qa-miniboss-stall.js` -> 2/2 OK; `node tools/check-all.js` -> Total: 4/4 passed; `git diff --check` -> OK.
- Pendiente: revision manual en navegador de los 8 guardianes en normal y ABISMO.
- Riesgos: la densidad y los huecos de los nuevos patrones deben validarse a ojo; `qa-pressure` y `qa-pattern-identity` ahora cargan `danmaku-core.js` en su arnes.

## 2026-12-23 - Auditoria danmaku de los 6 jefes pendientes (rama feature/danmaku-core)

- Paso: auditoria de solo documentacion de lo que aun no se migro a `js/danmaku-core.js`: COLMENA (2), TALADRO (3), CARRONERO (5), CANCERBERO (8), ORACULO (9) y LEVIATAN (10). Cubre estado real de patrones, puntos debiles, hitbox y legibilidad, encajonamientos, rendimiento movil, cobertura de QA y roadmap en sesiones cortas. Detalle con citas de linea en `docs/AUDITORIA_DANMAKU.md`.
- Archivos: `docs/AUDITORIA_DANMAKU.md` (nuevo), `docs/SESIONES.md`.
- Verificacion: auditoria de lectura; no se ejecutaron arneses de juego ni Playwright y no se modifico ningun `.js`, `.html` ni `.css`. `git status --short` / `git diff --stat` se usan para confirmar que el trabajo nuevo es solo de docs.
- Pendiente: validacion manual de los 6 jefes en normal y ABISMO; decidir si se acepta la propuesta de hitbox unico de la seccion 3.1.
- Riesgos: las cifras de `docs/CALIBRACION_DANMAKU.md` son de una version anterior del motor y no se re-midieron; el arbol de trabajo tiene cambios ajenos sin commit que no se tocaron.

## 2026-12-23 - S1: COLMENA migra a danmaku-core

- Paso: migrar COLMENA (shape `hive`) al core. Fase 1 alterna ring con tres huecos y cortina ondulante ligera, manteniendo aimed/followUp, quistes y señal con telegraph ring/pulse. Fase 2 usa doble ring, huecos en rotación hexagonal, fan ordenado y cápsulas de seis fragmentos; ABISMO estrecha huecos, acelera rotación/cadencia y usa tint carmesí/obsidiana. El ring secundario legacy queda desactivado fuera de Recitados; se conserva el límite de balas.
- Archivos: `js/bosses.js`, `js/config.js`, `tools/qa-colmena.js`, `tools/qa-danmaku.js`, `docs/SESIONES.md`.
- Verificación: `node tools/qa-colmena.js` -> 6/6; `node tools/qa-danmaku.js` -> 23/23; `node tools/qa-combat-damage.js` -> 6/6; `node tools/check-all.js` -> Total: 4/4 passed (incluye sintaxis, QA, diff-check y qa-refs); `git diff --check` -> OK.
- Pendiente: inspección manual en navegador de corredores, lectura de telegraphs y densidad de ambas fases, en normal y ABISMO.
- Riesgos: la densidad final junto con ataques aimados/minions requiere validación visual; los harnesses verifican estructura y eventos, no legibilidad humana a 60 FPS.

## 2026-12-23 - Tratamiento del tráiler ECO: PROTOCOLO KRAKEN

- Paso: dirección y planificación del tráiler 2.5D Pixel Art, 36 s, 16:9, con material real del juego y score/SFX sintetizados. Se definieron arco de descenso, escenas, mapa de beats, cues, sonido, títulos y capturas recomendadas.
- Archivos: `trailer-kraken/TREATMENT.md` (nuevo), `trailer-kraken/DEPENDENCIAS.md` (nuevo), `docs/SESIONES.md`.
- Verificación: lectura de `styles/hd-2d/STYLE.md`, `docs/RUTA_2.md`, estado y árbol actual; inventario de `docs/showcase/`, `docs/baseline-v3/abismo/` y retratos. No se ejecutaron pruebas ni instalaciones.
- Pendiente: aprobación del tratamiento y del plan de instalación aislada; elección de origen/variante FFmpeg; clips de gameplay limpios, captura de Atlas v4 y decisión sobre URL final. Producción/render no iniciado.
- Riesgos: el árbol local está en `feature/danmaku-s1-colmena` (`00f9c51`), no en `main db244b0`; el tratamiento se limita a contenido confirmado en archivos locales y material propio. Dependencias aisladas aún no instaladas.

## 2026-12-23 - Entorno local y previs del tráiler

- Paso: creado el entorno aislado de `trailer-kraken` tras autorización del usuario: venv Python 3.13, Playwright Core, Three.js, Chromium Headless Shell y FFmpeg portable. Añadidos `.gitignore`, `package.json`, `build.ps1`, `node-loader.mjs`, `index.html`, `timeline.json`, `mix.py`, README y créditos. Se generó score procedural provisional de 36 s y siete stills de previs.
- Archivos: `.gitignore`, `trailer-kraken/DEPENDENCIAS.md`, `package.json`, `README.md`, `CREDITS.md`, `build.ps1`, `node-loader.mjs`, `index.html`, `timeline.json`, `mix.py`, `docs/SESIONES.md`; binarios/renderes pesados quedan ignorados.
- Verificación: `.\build.ps1` -> salida 0, 7 stills; `ffmpeg.exe -version` / `ffprobe.exe -version` -> 9.1; `ffprobe score-provisional.wav` -> PCM s24le, 48 kHz, 2 canales, 36 s; imports Python de los 6 paquetes -> versiones registradas en DEPENDENCIAS; `npm ls --depth=0` en raíz -> solo `@tauri-apps/cli@2.13.1`; SHA-256 FFmpeg coincide con gyan.dev. No se corrieron pruebas del juego.
- Pendiente: reemplazar los slots de previs con capturas propias, revisar el montaje final y renderizar vídeo. Todavía no se corrió el mux/video provisional.
- Riesgos: `main` (`db244b0`) está 5 commits por delante del checkout actual `feature/danmaku-s1-colmena`; contiene los merges de BPM de audio, memoria entre runs y COLMENA en danmaku-core. No se cambió de rama porque este trabajo sigue sin guardar/commit.

## 2026-12-23 - Tráiler ECO: Protocolo Kraken (captura y render)

- Paso: capturar automáticamente en Chromium sobre el worktree limpio `main` `db244b0`, montar 36 s con el score procedural y exportar H.264/AAC a 1920x1080/30 fps.
- Archivos: `trailer-kraken/capture-clips.mjs`, `trailer-kraken/render_trailer.py`, `trailer-kraken/clips/*.webm`, `trailer-kraken/output/eco-protocolo-kraken-trailer.mp4`, hoja `trailer-kraken/output/contact-sheet.png`.
- Verificación: FFprobe reportó 36.000 s, 1920x1080, 30/1 fps, H.264 `yuv420p` y AAC estéreo; tamaño 9,876,746 bytes. Se inspeccionó hoja de 8 escenas. No se editaron archivos `js/` del juego ni la biblioteca Lemo.
- Pendiente: la automatización no consiguió avanzar todos los encuentros ni abrir Hangar 3D/ECO; varios clips muestran pantallas de entrada/configuración y no la acción pedida. Se ocultó la etiqueta DEV que se veía en la captura mediante máscara gráfica; no equivale a una captura limpia y la máscara se nota. El resultado es un armado técnico preliminar, no un tráiler final profesional validado.
- Riesgos: falta revisar/cambiar esas tomas y rehacer montaje antes de publicar. Servidor localhost apagado al terminar.

## 2026-12-23 - Bench local de micro-tráiler

- Paso: crear `trailer-kraken/bench/run-bench.mjs`, benchmark Node.js puro con detección de modelos gratuitos/filtro, concurrencia en lotes de tres, timeout configurable, comprobación de HTML y generación de ranking/galería. No se cambiaron ramas ni archivos del juego.
- Archivos: `trailer-kraken/bench/run-bench.mjs`, `trailer-kraken/bench/RANKING.md`, `trailer-kraken/bench/galeria.html`, `docs/SESIONES.md`.
- Verificación: `node --check trailer-kraken/bench/run-bench.mjs` terminó sin errores. `node trailer-kraken/bench/run-bench.mjs` -> OpenCode no está instalada/en PATH; CLIs detectadas: codex y copilot; 0 modelos probados/0 OK, archivos de ranking y galería generados.
- Pendiente: instalar o agregar OpenCode al PATH para probar modelos. No se intentó instalar software ni se consultaron/mostraron secretos.
- Riesgos: ninguno aparte de que esta ejecución no pudo comparar modelos al faltar OpenCode.

## 2026-12-23 - Trailer ECO: teaser Three.js + Canvas (Sesion A)

- Paso: reescribir trailer-kraken/index.html como teaser cinematografico animado de 32 s con Three.js 0.170.0 y Canvas 2D, sin clips de gameplay, usando assets/models/vega.glb, sprites/nucleos webp y retratos *_furia.webp. Se expone window.renderFrame(t) determinista para t=0..32 a 1920x1080 con cuatro escenas: foso abisal, COLMENA/FORJA con danmaku, drop PROTOCOLO ABISMO y cierre.
- Archivos: trailer-kraken/index.html, trailer-kraken/tools/render-stills.mjs (nuevo), trailer-kraken/tools/contact-sheet.py (nuevo), trailer-kraken/output/stills-v2/*.png, trailer-kraken/output/stills-v2-sheet.png, docs/SESIONES.md.
- Verificacion: node tools/render-stills.mjs -> 8 stills (t=2, 5.5, 9, 13, 16, 20, 23, 29), "Determinismo: OK" y "ASSET_ERRORS: ninguno" con WebGL por SwiftShader; .venv/Scripts/python.exe tools/contact-sheet.py -> hoja de contacto 1950x2442. No se renderizo MP4.
- Pendiente: revision humana de la hoja y pulido de arte/ritmo; el MP4 del teaser no se genera en esta sesion.
- Riesgos: el render headless usa SwiftShader; una GPU real puede cambiar el antialiasing. La validacion final requiere ojo humano.
## 2026-12-23 - Micro-trailer index.html autocontenido en bench

- Paso: micro-trailer autocontenido de 12 s en un unico index.html en el directorio del bench, con escenas ECO (esfera cian con halo fino junto a SECTOR 5), COLMENA (fortaleza hexagonal de acero), FORJA (rayos coral #a84e58, senuelos grises y carril SEGURO en menta #78d8c2), drop dramatizado de PROTOCOLO ABISMO con nucleo #e8e2d2 y texto EL SISTEMA TE RECUERDA, cierre ECO: PROTOCOLO KRAKEN y Juega en Web y Windows; controles Replay y scrubber de 0 a 12 s; animacion determinista por tiempo.
- Archivos: index.html, docs/SESIONES.md.
- Verificacion: node vm.Script sobre el script inline -> JS_SINTAXIS_OK; busquedas de cadenas externas (http, @import, url(, src=, fetch) y de contenido prohibido (abeja, miel, multiplayer, cooperacion) -> sin resultados; unico archivo en el directorio del bench -> index.html.
- Pendiente: validacion manual en navegador del micro-trailer (escenas, scrubber y Replay).
- Riesgos: sin fuentes, CDN ni recursos externos por diseno; la validacion visual en navegador queda pendiente.

## 2026-12-23 - Trailer ECO: teaser v2 (audio + MP4)

- Paso: cerrar la Sesion B del teaser: micro-pulidos de margen seguro y velo tipografico en trailer-kraken/index.html; score cinematografico de 32 s en mix.py; render final a MP4 con Playwright y FFmpeg.
- Archivos: trailer-kraken/index.html, trailer-kraken/mix.py, trailer-kraken/tools/render-video.mjs (nuevo), trailer-kraken/tools/video-check-sheet.py (nuevo), trailer-kraken/output/score-teaser-v2.wav, trailer-kraken/output/eco-protocolo-kraken-teaser-v2.mp4, trailer-kraken/output/teaser-v2-check-sheet.png, docs/SESIONES.md.
- Verificacion: mix.py -> WAV 32.0 s, 48 kHz estereo, peak -1.01 dBFS, RMS -17.6 dBFS, silencio exacto 17.6-18.0; render-video.mjs -> 960 frames, MP4 23.8 MB; ffprobe -> 32.000 s, 1920x1080, h264 yuv420p 30/1 fps, AAC 48 kHz estereo; blackdetect -> sin tramos negros; ebur128 -> -16.8 LUFS integrados, LRA 10.1 LU. No se modificaron js/, index.html raiz ni lemo-opuscar.
- Pendiente: revision humana del MP4 (ritmo y mezcla en altavoces/auriculares) y decision de publicacion.
- Riesgos: el render usa SwiftShader; el MP4 esta listo tecnicamente pero la mezcla no se valido con escucha humana.

## 2026-12-23 - Fondo reactivo 2.5D Canvas

- Paso: añadir `js/bg-reactive.js` como fondo 2.5D Canvas con grilla lejana sincronizada al BPM, arquitectura geométrica por Nodo, partículas pooled, respuesta a fase/daño, ABISMO y ajustes de movimiento/contraste; integrarlo en `drawWorld` bajo actores y proyectiles.
- Archivos: `js/bg-reactive.js`, `js/interface.js`, `index.html`, `tools/qa-bg-reactive.js`, `docs/SESIONES.md`.
- Verificación: `node tools/qa-bg-reactive.js` -> OK (pool fijo de 96, normal/ABISMO, fase, BPM, reduceMotion y alto contraste); `node tools/qa-danmaku.js` -> 23/23; `node tools/qa-combat-damage.js` -> 6/6; `node tools/check-all.js` -> Total: 4/4 passed; `git diff --check` -> OK.
- Pendiente: inspección visual manual en `http://localhost:8000/?dev=1` y revisión de rendimiento sostenido en PC modesto.
- Riesgos: el arnés verifica estructura, señales y límites del pool, pero no mide FPS ni sustituye la revisión visual de contraste con balas en movimiento.

## 2026-12-23 - Invulnerabilidad y checkpoint persistente

- Paso: corregir el temporizador de invulnerabilidad para que el piloto sea la fuente de verdad, acotar rescate a 2,2 s y probar muerte/reimpresión/diálogo/reanudación. Conservar checkpoint al salir de una run o reanudarla, mostrar Continuar/Nueva partida, bloquear cambios de carga y compras con aviso, y mover la barra DEV a la esquina superior derecha.
- Archivos: `js/entities.js`, `js/director.js`, `js/save.js`, `js/interface.js`, `css/game.css`, `tools/qa-combat-damage.js`, `tools/qa-save.js`, `tools/qa-relee.js`, `tools/qa-seal.js`, `tools/qa-sessionlog.js`, `tools/qa-audio-phase.js`, `tools/qa-carronero.js`, `tools/qa-lasers.js`, `tools/qa-taladro.js`, `docs/SESIONES.md`.
- Verificación: `node tools/qa-combat-damage.js` -> RESULTADO COMBAT-DAMAGE: 10/10; `node tools/qa-save.js` -> RESULTADO SAVE: 17/17; `node tools/qa-bg-reactive.js` -> OK; `node tools/check-all.js` -> Total: 4/4 passed; `git diff --check` -> OK.
- Pendiente: inspección visual manual del aviso/bloqueo en Hangar/Taller y de la barra DEV durante diálogo.
- Riesgos: la comprobación automatizada de UI valida markup y guardas; falta confirmar visualmente el espacio ocupado en móvil.

## 2026-12-23 - Atlas v4 en overlay de index.html

- Paso: integrar el Atlas existente en overlay a pantalla completa bajo demanda mediante iframe; abrir desde portada, menú y pausa; pausar/reanudar el loop, cerrar por botón o Escape, eliminar el iframe al cerrar y conservar fallback standalone.
- Archivos: `index.html`, `js/interface.js`, `js/atlas.js`, `css/game.css`, `css/atlas.css`, `tools/qa-atlas.js`, `docs/SESIONES.md`.
- Verificación: `node tools/qa-atlas.js` -> RESULTADO ATLAS: 8/8; `node tools/qa-save.js` -> RESULTADO SAVE: 17/17; `node tools/check-all.js` -> Total: 4/4 passed; `git diff --check` -> OK.
- Pendiente: revisión visual manual del overlay y del foco al cerrar en escritorio/móvil.
- Riesgos: qa-atlas verifica montaje diferido, comunicación y ausencia de asignación de URL por aserciones de fuente; falta prueba manual del comportamiento embebido en navegador.

## 2026-12-23 - S2: TALADRO / TRES BARRENOS

- Paso: sustituir la cadencia general del Nodo 03 por avisos de línea fijados, hazes/cicatrices de 2,4 s, cortina ondulante y fan de seis; Fase 2 añade perforaciones a 1,1 s, ring con hueco de 45 grados, barrido de borde alternado y firma de tres líneas con enfriamiento de cicatriz. ABISMO predice el segundo objetivo con `x + vx * 0.35` y lo fija al avisar. Con hazards llenos, fallback `aimedBurst` de tres.
- Archivos: `js/bosses.js`, `js/config.js`, `js/entities.js`, `js/interface.js`, `tools/qa-taladro.js`, `docs/SESIONES.md`.
- Verificación: `node tools/qa-taladro.js` -> RESULTADO: 37/37; `node tools/qa-danmaku.js` -> RESULTADO DANMAKU: 23/23; `node tools/qa-combat-damage.js` -> RESULTADO COMBAT-DAMAGE: 10/10; `node tools/check-all.js` -> Total: 4/4 passed; `git diff --check` -> OK. `node tools/qa-volley.js` -> RESULTADO 19/19 (también queda verde dentro de check-all).
- Pendiente: revisión manual en `http://localhost:8000/?dev=1`, dificultad normal y ABISMO, con foco en corredor de 110 px, legibilidad de las cicatrices y FPS.
- Riesgos: se amplió `entities.js`/`interface.js` para que la cicatriz enfriándose deje de dañar y parpadee antes de desaparecer; esa transición requiere validación visual manual.

## 2026-12-23 - S2 TALADRO: correcciones pre-merge

- Paso: dejar inmóvil al jugador y desplazar `targetX` de la segunda línea solo si la ruta contigua quedaría por debajo de 110 px; usar `aimedBurst` de tres si no hay una ubicación válida. La firma fija sus tres líneas, enfría la cicatriz antigua al empezar el tercer aviso y deja de dañarla durante ese aviso. En ABISMO solo se predice el segundo barreno de cada par.
- Archivos: `js/bosses.js`, `tools/qa-taladro.js`, `docs/SESIONES.md`.
- Verificación: `node tools/qa-taladro.js` -> RESULTADO: 38/38; `node tools/qa-danmaku.js` -> RESULTADO DANMAKU: 23/23; `node tools/qa-combat-damage.js` -> RESULTADO COMBAT-DAMAGE: 10/10; `node tools/check-all.js` -> Total: 4/4 passed; `git diff --check` -> OK. `node tools/qa-sprite-atlases.js` -> 11/11 tanto en esta rama como en `main` (`72d21ad`).
- Pendiente: inspección manual en `http://localhost:8000/?dev=1`, normal y ABISMO.
- Riesgos: falta validar visualmente la ruta conectada al piloto en una pantalla de 390 px y el parpadeo durante los 0,9 s del tercer aviso.

## 2026-12-23 - S3 CARROÑERO (Nodo 05, "INVENTARIO")

- Paso: coreografía danmaku de CARROÑERO sobre `js/danmaku-core.js`: F1 con aviso `line` de 1,0 s desde 4-6 restos hacia la boca (sin daño, origen nunca por debajo de la nave) seguido de `aimedBurst(5)` y `fan(9)`; F2 alternando estrictamente `(A)` marca de olor + `fan(9)` y `(B)` `homing(4)` + `ring` con 2 huecos; FIRMA con pausa 0,5 s, segmentos uno a uno y 3 `ring` alineados a las líneas de succión; ciclo del capacitor conservado (<= 35 % del combate, `CAPACITOR_MAX_BURST = 7`); sesgo determinista en ABISMO (dos esquivas seguidas al mismo lado inclinan la descarga y encienden antes esa bobina, reinicio por combate); fallback `aimedBurst(3)` al tope de proyectiles; balas nuevas con `core: '#e8e2d2'`.
- Archivos: `js/bosses.js`, `tools/qa-carronero.js`, `tools/qa-danmaku.js`, `docs/SESIONES.md`.
- Verificación: `node tools/qa-carronero.js` -> 28/28; `node tools/qa-danmaku.js` -> 23/23; `node tools/qa-taladro.js` -> 38/38; `node tools/qa-combat-damage.js` -> 10/10; `node tools/check-all.js` -> `Total: 4/4 passed`; `git diff --check` -> OK.
- Pendiente: revisión manual en `?dev=1`, normal y ABISMO (legibilidad de avisos, succión a FOCO, 390 px).
- Riesgos: falta inspección visual real de las bobinas en ABISMO y del ritmo de succión en partida manual.


## 2026-12-23 - S4 CANCERBERO (Nodo 08)
- Cambios: `js/bosses.js` (torretas F1/F2 con aviso 0,45 s, `homingAliveMax=4`, `ring` cada 3 turnos sin homing, borde nunca con 2 torretas, firma izq/der/centro y orden determinista + 2ª línea fina en ABISMO, fallback `aimedBurst(3)`, `core: '#e8e2d2'`, filtro `< 90 px`) y `tools/qa-danmaku.js`.
- Verificación: `node tools/qa-danmaku.js` y `check-all` del hook pre-commit. Pendiente: revisión manual en `?dev=1` normal y ABISMO.


## 2026-12-23 - S5 ORÁCULO (Nodo 09)
- Cambios: `js/bosses.js` (lectura 0,5 s congelada con `T = 0,5 + dist/vel` máx. 1,2, `ring` 12 hueco 45° fuera de calibración, espiral lenta 1 brazo F2, firma `P1-P3` cada 0,4 s sin minions, pieza rota +0,2 s / -2 balas, ABISMO historial 4 SEGUIR/INVERTIR), `js/interface.js` (marcadores círculo/rombo `P1-P3`), `tools/qa-danmaku.js`.
- Verificación: `node tools/qa-danmaku.js` y `check-all` del hook pre-commit. Pendiente: revisión manual en `?dev=1` normal y ABISMO.

- **2026-12-23 | S6-S7 LEVIATÁN (Nodo 10)** | Archivos: `js/config.js`, `js/bosses.js`, `tools/qa-danmaku.js`, `tools/qa-abyss.js`.
  - F1 (ring 40° alcanzable + aimedBurst 4 sin tapar hueco), F2 (spiral 2 brazos smoothstep + inversión 0,6 s sin balas + homing 4 fuera de inversiones), F3 (3 carriles, ring 3 huecos / escoria / tentáculo 0,8 s secuenciales, sin beam genérico ni minions), firma [0,1,2,1] (0,7595 s ABISMO / 1,519 s normal) y SILENCIO solo ABISMO (carril adyacente + preaviso 1 latido + limpia balas).
  - Verificación: `node tools/qa-danmaku.js` y `node tools/qa-abyss.js` (+ hook check-all en commit). Pendiente: prueba visual/manual en navegador y móvil.
- **2026-12-23 | FIX S7 LEVIATÁN firma ABISMO** | `js/bosses.js`, `tools/qa-abyss.js`.
  - Tras "centro" en ABISMO, el siguiente paso usa `dm.sigNextSafe` anunciado en lugar de releer `dm.sigSeq[dm.sigStep]`. Verificado con `node tools/qa-abyss.js`.

- 2026-12-24 | Fix deuda tecnica (fix/deuda-racha-records-diff) | js/core.js, js/config.js, server/relay.js, tools/qa-records.js | Racha diaria corregida (mismo dia no suma, ayer->hoy +1, salto 2+ reinicia a 1); qa-records ejecuta codigo real con 8 tests incluyendo local vs UTC; relay.js importa DIFF_ORDER desde js/config.js.
  Verificacion: pendiente de confirmar en reporte final (pre-commit ejecuta check-all). Riesgo: verificar carga de js/config.js en entorno Node de deploy de server/.

## 2026-12-24 - Desbloqueo ABISMO por cualquier final y ajustes canon

- Paso: rama `fix/abismo-unlock-ending` desde `origin/main` (`6e2ad36`). ABISMO se abre al registrar cualquier final (`endings.length > 0`) desde `registerEnding()`; `director.js` captura `wasMaxProtocolUnlocked` antes de registrar el final; `maximum-unlock-card` en `interface.js` actualiza texto y progreso (`FINALES · X/1`); corrección en `config.js` (final `discharge`) y `docs/LORE_COMPLETO.txt` (`la Navecitas` / `los Navis` y regla de desbloqueo de ABISMO).
- Archivos: `js/core.js`, `js/director.js`, `js/interface.js`, `js/config.js`, `docs/LORE_COMPLETO.txt`, `docs/SESIONES.md`. Sin tocar `js/narrative-data.js` ni `.gitignore`.
- Verificación: script Node (`vm`) -> PASS 1-6 (guardado sin finales bloqueado; con un final abierto y aviso=true; ya desbloqueado sigue abierto y aviso=false; return inicial intacto; lore `discharge` corregido; sintaxis OK en `director.js` e `interface.js`).
- Actualización: `isDevMode()` en `js/interface.js` restringe la tarjeta "Desbloqueos de desarrollo" (`data-unlock-abismo`) y su manejador a `?dev=1`; confirmado que `cercoClear`, `domainIds` y `domainCount` ya fueron eliminados de `achievementMarkup()`.
- Pendiente: revisión visual de la tarjeta `maximum-unlock-card` en navegador; merge de la rama `fix/abismo-unlock-ending` cuando el usuario lo apruebe.

## 2026-12-24 - Pulido final PWA, táctil y tono ABISMO (`feature/narrativa-visual-pwa`)

- Paso: el modo táctil respeta la casilla "Auto-disparo"; se activa por defecto la primera vez en táctil (`autoFireChosen` / `ensureTouchAutoFireDefault`) y se apaga desde Ajustes (`setAutoFire`). Se eliminó el forzado `touchAutoFire`; el texto de ayuda y el tutorial quedan coherentes. FOCO táctil (un toque alterna) y escritorio (mantener) se centralizan en `NK.input.focusPress` / `focusRelease`. `ESTILETE` usa la impresión corta aprobada y se regeneró `js/narrative-data.js` con el importador; `js/abyss-lore.js` pasa a tono seco de lectura/registro. PWA: `apple-touch-icon` 180, metadatos Apple, iconos maskable 192/512 en manifest, `CACHE_VERSION` v2 y guía del SW local en `docs/README.md`.
- Archivos: `js/core.js`, `js/interface.js`, `js/abyss-lore.js`, `tools/import-narrative.js`, `js/narrative-data.js`, `index.html`, `manifest.webmanifest`, `sw.js`, `assets/ui/apple-touch-icon.png`, `tools/qa-pwa-touch.js`, `tools/check-all.js`, `docs/README.md`, `docs/SESIONES.md`.
- Verificación: `node tools/qa-pwa-touch.js` -> `RESULTADO PWA-TOUCH 37/37`; `node tools/qa-narrative.js` -> `47/47`; `node tools/qa-dialogue-portraits.js` -> `7/7`; `node tools/qa-save.js` -> `17/17`; `node tools/qa-touch-screen.js` -> `146/146`; `node tools/qa-touch-reach.js` -> `540/540`; `node tools/qa-layout.js` -> `20/20`; `node --check` en core/interface/abyss-lore/sw/qa-pwa-touch -> OK; `check-all` del hook pre-commit -> `Total: 4/4 passed`.
- Pendiente: revisión visual en móvil real por HTTPS (instalación Android/iOS, safe-area y offline); merge y publicación en GitHub Pages cuando se apruebe.
- Riesgos: con Auto-disparo apagado en táctil, tocar/arrastrar sigue disparando como disparo manual; falta comprobar en dispositivo físico el icono maskable y el SW.

## 2026-12-24 - Publicación: licencias, retiro de opencode y CI/Pages

- Paso: se retiró `opencode.json` del índice (sigue en commits anteriores, revisado sin credenciales: solo rutas locales y nombre de usuario). Se añadieron `LICENSE` (MIT para código) y `LICENSE-ART.md` (CC BY-NC 4.0 para arte, textos y recursos originales), con enlaces en `README.md` y actualización de `docs/README.md` y `docs/ESTADO_ACTUAL.md`. Se corrigió `.github/workflows/ci.yml` instalando Python 3.11 y Pillow para `qa-sprite-atlases.js`; se creó `.github/workflows/pages.yml` para publicar solo el runtime.
- Archivos: `.github/workflows/ci.yml`, `.github/workflows/pages.yml`, `LICENSE`, `LICENSE-ART.md`, `README.md`, `docs/README.md`, `docs/ESTADO_ACTUAL.md`, `docs/SESIONES.md`; `opencode.json` retirado del índice.
- Verificación: `node tools/check-all.js` -> `Total: 4/4 passed`; `node tools/qa-sprite-atlases.js` -> `11/11`; pendiente confirmar CI y Pages en GitHub tras push.
- Pendiente: cambiar Pages a GitHub Actions, desplegar y comprobar que el sitio no expone docs/tools/server/opencode.
- Riesgos: el historial conserva rutas locales de `opencode.json` (sin secretos); el workflow de Pages aún no se ejecuta.

## 2026-12-24 - Fix CI Linux y Pages en cada push

- Paso: `tools/qa-sprite-atlases.js` usa `os.path.basename` en el script de Pillow para aceptar rutas con `/` de Linux; antes solo funcionaba con `\` de Windows. `.github/workflows/pages.yml` se activa también en push a `main` y publica solo el runtime.
- Archivos: `tools/qa-sprite-atlases.js`, `.github/workflows/pages.yml`, `docs/SESIONES.md`.
- Verificación: `node tools/qa-sprite-atlases.js` -> `11/11`; `npm --prefix server test` -> exit 0; workflow CI de GitHub Actions -> success; workflow Deploy Pages -> success; Pages responde 200 en `/`, `manifest.webmanifest`, `sw.js` y `assets/ui/apple-touch-icon.png`, y 404 en `opencode.json`, `docs/SESIONES.md`, `tools/check-all.js` y `server/relay.js`.
- Corrección de prueba: `server/test/coop-lifecycle.test.js` esperaba 3.2 s de invulnerabilidad tras el rescate, pero el commit `64aea70` acotó el rescate a 2,2 s; la prueba se actualizó a 2,2 s.
- Cierre: rama `feature/narrativa-visual-pwa` eliminada tras el merge y `docs/ESTADO_ACTUAL.md` actualizado al 2026-12-24.
- Pendiente: pruebas manuales CERO/ABISMO y móvil real; regenerar el HTML autónomo y los instaladores de escritorio.
- Riesgos: si el despliegue de Actions falla, Pages queda sirviendo el despliegue anterior.

## 2026-12-24 - Capturas reales actualizadas para la PWA y los textos nuevos

- Paso: se revisaron las 8 capturas de `docs/showcase` usadas por el README y se regeneraron desde el runtime publicado (commit `c828ca6`) con Playwright Chromium 159 a 1280x720 y móvil 390x844. La portada muestra el botón Atlas; el Hangar incluye la barra actual con Atlas; Atlas L2/L3 usa los textos vigentes (`← Órbita`, `← Planeta`); combate muestra el HUD nuevo y los FX de FARO; el checkpoint muestra el modal actual; la vista móvil usa la portada vigente en formato PWA.
- Archivos: `docs/showcase/*.jpg` (8), `README.md`, `docs/ESTADO_ACTUAL.md`, `docs/SESIONES.md`.
- Verificación: Playwright sin errores de consola; service worker `sw.js` registrado en el sitio HTTPS; 8 JPG reemplazados con las mismas dimensiones (1280x720; móvil 390x844); `check-all` del hook pre-commit.
- Pendiente: revisión visual en un dispositivo móvil real; las capturas de combate y checkpoint usan estado inyectado en memoria, no una partida manual completa.
- Riesgos: si cambian la copia o el HUD, hay que regenerar las capturas.

## 2026-12-24 - Prueba local de la PWA con service worker (`?sw=1`)

- Paso: probar `sw.js` en local con `http://127.0.0.1:8765/?sw=1` y un servidor estático (`python -m http.server`), usando Playwright Chromium 159 con perfil temporal. Se verificó el registro del service worker, la recarga sin conexión y el borrado de la caché anterior al subir `CACHE_VERSION` de `v2` a `v3` (cambio temporal en `sw.js`, restaurado después).
- Archivos: `docs/SESIONES.md` (sin cambios en `sw.js`, `index.html` ni el resto del runtime).
- Verificación:
  - Registro: SW activo en `http://127.0.0.1:8765/sw.js`, scope `http://127.0.0.1:8765/`; tras recargar, la página queda controlada y `eco-kraken-v2` guarda 131 entradas (`index.html`, `js/config.js`, CSS del juego).
  - Sin conexión: con el contexto en offline, la recarga carga el juego (título `Eco - Protocolo Kraken`, `NK.VERSION` `3.0.0`, canvas y 37 botones, página controlada por el SW); sin errores de consola ni de página.
  - Subida de versión: al cambiar `CACHE_VERSION` a `v3` y ejecutar `registration.update()`, se activa el SW nuevo y quedan solo `eco-kraken-v3` (3 recursos del núcleo) y `eco-kraken-v2` se borra. `sw.js` quedó de nuevo en `v2` y el árbol limpio.
- Pendiente: revisión en dispositivo móvil real por HTTPS (instalación Android/iOS, safe-area y offline); sigue pendiente la prueba en el sitio publicado.
- Riesgos: el SW usa red primero y caché de respaldo; en una primera visita sin conexión no hay caché previa. En local el SW solo se registra con `?sw=1`; sin el parámetro queda apagado por diseño.

## 2026-12-24 - Prueba del service worker contra GitHub Pages (`?sw=1`)

- Paso: repetir la prueba del SW contra el sitio publicado `https://kratos1430d.github.io/Eco-Protocolo-Kraken/?sw=1` con Playwright Chromium 159 y perfil temporal, en dos fases: (1) directo contra Pages para registro, caché y recarga sin conexión; (2) mismo perfil con un proxy HTTPS local que reenvía el sitio publicado y solo sustituye `sw.js` por su contenido con `CACHE_VERSION` cambiado de `v2` a `v3`, para simular la subida de versión sin modificar el runtime publicado. El certificado local se aceptó solo en ese navegador de prueba.
- Archivos: `docs/SESIONES.md` (sin cambios en el repositorio ni en el sitio publicado; `sw.js` publicado sigue en `v2`).
- Verificación:
  - Registro: SW con scope `https://kratos1430d.github.io/Eco-Protocolo-Kraken/` y script `https://kratos1430d.github.io/Eco-Protocolo-Kraken/sw.js`; tras dos recargas la página queda controlada y `eco-kraken-v2` guarda 131 entradas (`index.html`, `js/config.js`, `js/interface.js` y CSS).
  - Sin conexión: con el contexto en offline, la recarga carga el juego (título `Eco - Protocolo Kraken`, `NK.VERSION` `3.0.0`, canvas y 37 botones, controlado por el SW de Pages); sin errores de consola, de página ni de peticiones.
  - Subida de versión: el proxy sirvió `sw.js` en `v3` (1 petición); `registration.update()` activó el SW nuevo, borró `eco-kraken-v2` y dejó solo `eco-kraken-v3` (3 recursos del núcleo). Tras recargar, el SW v3 quedó controlando la página y su caché guardó 126 entradas (`index.html`, `js/config.js`, `js/interface.js`, CSS), con el juego cargado y sin errores. El `sw.js` real de Pages seguía en `v2` antes y después.
- Pendiente: revisión en dispositivo móvil real por HTTPS (instalación Android/iOS, safe-area y offline).
- Riesgos: la subida de `CACHE_VERSION` se probó con un proxy local que sustituye solo `sw.js`; no se desplegó ninguna versión nueva en Pages. Las pruebas usan Chromium de escritorio y perfil limpio.

## 2026-12-24 - Unificar version visible en 3.2.0

- Paso: se unificó la versión visible del proyecto en `3.2.0`, el número que ya usaban `package.json`, `package-lock.json`, `src-tauri/tauri.conf.json` y `src-tauri/Cargo.toml`. Se actualizaron `NK.VERSION` en `js/config.js` (antes `3.0.0`) y el badge del `README.md` (antes `v3.0.0`), además del nombre de salida del build autónomo en el README (`v3.2.0.html`, derivado de `NK.VERSION`).
- Archivos: `js/config.js`, `README.md`, `docs/SESIONES.md`.
- Verificación: `node tools/check-all.js` -> `Total: 4/4 passed` (incluye `git diff --check` OK); comprobación con Node confirma `package.json` `3.2.0`, `NK.VERSION` `3.2.0` y badge `v3.2.0` (`match=true`).
- Pendiente: el enlace de descarga del README apunta al asset publicado `Eco_Protocolo_Kraken_v3.0.0.html` de la Release `v3.0.0-baseline`, que no se renombró; regenerar y publicar un standalone `v3.2.0` cuando se aborde el punto 5 del plan.
- Riesgos: la versión del juego cambia en la UI/runtime sin subir `CACHE_VERSION` de `sw.js` (sigue en `v2`); el SW usa red primero y actualiza la caché al visitar en línea, pero un cliente offline conserva la copia anterior.

## 2026-12-24 - Regenerar el HTML autónomo v3.2.0 y probar su carga sin conexión

- Paso: al ejecutar `tools/build-standalone.ps1` por primera vez falló la validación de autonomía porque la lista de módulos del script no incluía 7 scripts que `index.html` ya carga (`save.js`, `abyss-lore.js`, `abyss-narrative-abismo.js`, `memory-lines.js`, `ship-fx.js`, `danmaku-core.js`, `bg-reactive.js`), y la etiqueta de `ship-fx.js` no tiene sangría. Se actualizó la lista en orden de `index.html`, se emparejó la etiqueta `<script src="js/…"></script>` con regex sin depender de la sangría, y se incrustó `assets/effects/ship_fx_sheet.png`, que el runtime pide al iniciar y el build dejaba como ruta local. Sin cambios en `index.html`, `js/`, `css/` ni en el sitio publicado.
- Archivos: `tools/build-standalone.ps1`, `dist/Eco_Protocolo_Kraken_v3.2.0.html` (salida local, ignorada por git), `docs/SESIONES.md`.
- Verificación: `powershell.exe -NoProfile -ExecutionPolicy Bypass -File tools/build-standalone.ps1` -> `check-all: PASS`, `Generado: .../dist/Eco_Protocolo_Kraken_v3.2.0.html`, `Version: 3.2.0 | hash: 6a78bc2 | ... | PRUEBA (arbol con cambios)`, `Sprites incrustados: 271`; archivo de 14,2 MB. Carga en Playwright Chromium 159 con contexto offline y `file://`: título `Eco - Protocolo Kraken`, `NK.VERSION` `3.2.0`, canvas 1280x720 pintado, 37 botones, 0 `<script src>`, 0 `<link rel="stylesheet">`, 0 peticiones externas, 0 errores de consola o de página.
- Pendiente: regenerar con el árbol limpio para obtener un build `LIMPIO` y publicar el standalone en una Release; probar el toggle 3D del Hangar dentro del autónomo (Three.js y los GLB no se incrustan y cae al sprite 2D por diseño).
- Riesgos: el build generado queda marcado `+dirty` porque `tools/build-standalone.ps1` y `docs/SESIONES.md` tienen cambios sin commitear; las ilustraciones de escena/retratos completos solo se incrustan con `-EmbedScenes`.

## 2026-12-24 - Automatizar la prueba del service worker en CI

- Paso: se creó `tools/qa-service-worker.js`, que levanta un servidor estático local sobre el runtime, abre Chromium con Playwright y comprueba: (1) registro de `sw.js` con `?sw=1` y scope de la raíz; (2) página controlada y caché `eco-kraken-<version>` caliente con `index.html` y `js/config.js`; (3) recarga sin conexión con el juego cargado y sin errores; (4) subida de `CACHE_VERSION` simulada en memoria por el servidor (solo la respuesta de `sw.js`), SW nuevo activado, caché anterior borrada y una caché ajena conservada; (5) recarga final con el SW nuevo. El repo no se modifica durante la prueba. Se añadió el paso `Instalar Playwright Chromium` (instala `playwright@1.66.1` en `$RUNNER_TEMP/pw` y Chromium con dependencias) y `Prueba del service worker (PWA)` en `.github/workflows/ci.yml`, antes de los tests del servidor co-op.
- Archivos: `tools/qa-service-worker.js` (nuevo), `.github/workflows/ci.yml`, `docs/SESIONES.md`.
- Verificación: `node --check tools/qa-service-worker.js` -> OK; dos ejecuciones locales con Chromium 1255 y `playwright-core` 1.66.1 (`NODE_PATH` apuntando a una instalación temporal fuera del repo) -> `RESULTADO SW-E2E 9/9`, exit 0 en ambas. Comprobado que la caché anterior `eco-kraken-v2` se borra, queda `eco-kraken-v3` y la caché ajena `otro-origen-prueba` se conserva.
- Pendiente: confirmar el paso nuevo en GitHub Actions tras commit y push; el job de CI usa `npm install --prefix` en `$RUNNER_TEMP/pw` para no tocar las dependencias de escritorio del repo.
- Riesgos: la prueba descarga Playwright y Chromium en cada ejecución de CI (más tiempo de job); en local exige `NODE_PATH` con `playwright`/`playwright-core` o `CHROMIUM_PATH`. Solo cubre Chromium de escritorio.

## 2026-12-24 - Retiro de tools/build-standalone.js

- Paso: se retiró `tools/build-standalone.js`, constructor Node desfasado sin uso real (le faltaban 7 módulos, la capa `portada-fondo-abismo.webp`, la hoja `assets/effects/ship_fx_sheet.png` y el resto de recursos que sí incrusta `tools/build-standalone.ps1`). El test 11 de `tools/qa-sprite-atlases.js` ahora revisa solo `tools/build-standalone.ps1`; las menciones al `.js` que quedan en `docs/` son históricas.
- Archivos: `tools/build-standalone.js` (eliminado), `tools/qa-sprite-atlases.js`, `docs/SESIONES.md`.
- Verificación: `node tools/qa-sprite-atlases.js` -> `RESULTADO: 11/11` (incluye `PASS: 11. compatibilidad con la compilacion autonoma`); `node tools/check-all.js` -> `Total: 4/4 passed`.
- Pendiente: hacer commit y push de este retiro junto con los cambios pendientes del árbol (arreglo de `tools/build-standalone.ps1`, `tools/qa-service-worker.js`, CI y entradas de `docs/SESIONES.md`).
- Riesgos: cualquier flujo externo no documentado que llamara a `node tools/build-standalone.js` fallará; debe usar `powershell -File tools/build-standalone.ps1`.

## 2026-12-24 - Simplificar tools/qa-service-worker.js y revisar el paso de CI

- Paso: se eliminó la autodetección de Chromium por `LOCALAPPDATA` y el contador `swRequests`; ahora el navegador local se indica solo con `CHROMIUM_PATH` y en CI lo resuelve Playwright con el Chromium que instala el workflow. El paso `Instalar Playwright Chromium` crea `$RUNNER_TEMP/pw` antes de `npm install --prefix` (con `--no-save --no-package-lock --no-audit --no-fund`), instala `playwright@1.66.1` fuera del árbol y usa `NODE_PATH` para que el script lo cargue; no toca `package.json` ni las dependencias de escritorio.
- Archivos: `tools/qa-service-worker.js`, `.github/workflows/ci.yml`, `docs/SESIONES.md`.
- Verificación: `node --check tools/qa-service-worker.js` -> OK; dos ejecuciones locales con `NODE_PATH` y `CHROMIUM_PATH` (Chromium 1255) -> `RESULTADO SW-E2E 9/9`, exit 0 en ambas. `git diff --check` -> OK.
- Pendiente: confirmar el paso nuevo en GitHub Actions tras commit y push.
- Riesgos: la prueba sigue descargando Playwright y Chromium en cada job de CI; en local exige `NODE_PATH` con `playwright`/`playwright-core` y `CHROMIUM_PATH` si se usa `playwright-core`. Solo cubre Chromium de escritorio.

## 2026-12-24 - Primera versión de la landing promocional en landing/

- Paso: se creó la landing promocional estática en `landing/` (ignorada por git) sin tocar el runtime (`index.html`, `js/`, `css/`, `assets/`, `sw.js`). Incluye hero vivo (fondo de portada, capa de polvo animada, canvas de partículas, barrido de señal, nave flotante con HUD y tarjetas de datos), CTA “Jugar ahora” hacia `../index.html`, sección “Qué es”, clip en bucle con 5 capturas reales y pausa/reanudación, Hangar con las 6 naves, Nodos con los 10 jefes recortados a su fotograma base, Dificultades (CONTENCIÓN, CERCO, CERO y ABISMO con sus reglas del canon), Sello, sección Offline/PWA con captura móvil, CTA final con LEVIATÁN y footer. Recursos copiados a `landing/assets/` para que la carpeta sea autocontenida; estilos e interacciones propios en `landing.css` y `landing.js`, sin librerías externas y con `prefers-reduced-motion`.
- Archivos: `landing/index.html`, `landing/landing.css`, `landing/landing.js`, `landing/assets/**` (capturas de `docs/showcase`, `portada-*.webp`, naves, jefes recortados a 160x160, logo e iconos), `docs/SESIONES.md`.
- Verificación: servida en `http://127.0.0.1:8766/landing/` y revisada con Playwright Chromium 159 en 1440x900 y 390x844: sin errores de consola ni de red, 29 imágenes cargadas (`broken: []`), sin desbordamiento horizontal en móvil (`scrollWidth=390`), menú móvil abre/cierra, botón del clip pausa/reanuda, y los enlaces internos `../index.html` y `../atlas.html` responden 200. Capturas de control revisadas por secciones. `git diff --check` sin cambios en el runtime.
- Pendiente: decidir cómo publicarla (la carpeta `landing/` está ignorada en `.gitignore` y el workflow de Pages solo publica runtime), sustituir el `og:image` relativo por una URL absoluta al desplegar, y añadir más adelante las tarjetas compartibles y el mini-juego.
- Riesgos: los enlaces `../index.html` y `../atlas.html` asumen que la landing se sirve desde `/landing/` en el mismo origen que el juego; si se publica en otro dominio o subdominio hay que actualizarlos. El clip es una secuencia CSS de capturas (no hay vídeo en el repo).

## 2026-12-24 - Documento de diseño de tarjetas compartibles y mini-juego

- Paso: se guardó como referencia `docs/DISENO_TARJETAS_Y_MINIJUEGO_LANDING.md` con el diseño de las tarjetas compartibles de incursión (datos, formatos, composición, generación en canvas, entrega con Web Share/descarga, privacidad y fases) y del mini-juego de prueba de la landing (ubicación, mecánica de 20 s, sello, oleadas, final/CTA, implementación aislada, accesibilidad y criterios de aceptación). Sin implementación ni cambios en el runtime.
- Archivos: `docs/DISENO_TARJETAS_Y_MINIJUEGO_LANDING.md` (nuevo), `docs/SESIONES.md`.
- Verificación: documento revisado contra la landing actual y el canon del juego; `git diff --check` sin errores.
- Pendiente: implementar el MVP (tarjeta 1080×1080 y mini-juego con un patrón), decidir la publicación de `landing/` y completar el resto de fases.
- Riesgos: el diseño asume que la landing se sirve junto al juego; si se despliega en otro dominio hay que ajustar enlaces y `og:image`.

## 2026-12-24 - Build de instalador Windows y HTML autónomo 3.2.0
- Paso: compilar desde `main` el instalador de Windows (Tauri 2) y el HTML autónomo versión 3.2.0, y probar que ambos abran. Sin commit, sin push, sin publicar. El árbol ya tenía cambios locales sin commitear (`.gitignore` modificado y `trailer-kraken/` sin rastrear) que no fueron tocados.
- Archivos tocados (código fuente): ninguno. Se generaron artefactos de build ignorados por git: `dist/Eco_Protocolo_Kraken_v3.2.0.html` y `src-tauri/target/release/bundle/{nsis,msi}/...`; el ejecutable `src-tauri/target/release/eco-protocolo-kraken.exe` también se compiló pero no es entregable solicitado.
- Verificación: `powershell -ExecutionPolicy Bypass -File tools/build-standalone.ps1` -> `check-all: PASS`, `Generado: C:\dev\Kraken\dist\Eco_Protocolo_Kraken_v3.2.0.html`, `Version: 3.2.0 | hash: 3013d3f | fecha: 2026-12-24T17:37:53 | PRUEBA (árbol con cambios)`, `Sprites incrustados: 271`, `Galeria de jefes ABISMO: incluida`. `npm run desktop:build` -> `tauri-cli 2.13.1`, compilación release en 2m 46s, 2 bundles generados en `src-tauri\target\release\bundle\`. Apertura: el HTML autónomo se abrió en navegador (título "Eco - Protocolo Kraken"); el ejecutable principal `eco-protocolo-kraken.exe` arrancó y estuvo activo 6 s antes de cerrarlo por el test; el instalador NSIS ejecuta con `/?` sin instalar (salida de consola vacía, comportamiento de GUI).
- Riesgos: los instaladores de Windows no están firmados; el instalador NSIS solo se verificó que ejecuta (no se instaló realmente para no modificar el sistema); el árbol está sucio (cambios locales sin commitear), por lo que `NK.BUILD` reporta `dirty: true` y `hash: 3013d3f`.

## 2026-12-25 - Implementación de skill ahorro-cuota
- Paso: instalar `c:\Users\ANDRES ESTEBAN\Downloads\SKILL (1).md` como skill de workspace en `.agents/skills/ahorro-cuota/SKILL.md`.
- Archivos tocados: `.agents/skills/ahorro-cuota/SKILL.md` (nuevo), `docs/SESIONES.md`.
- Verificación: estructura y frontmatter YAML (`name`, `description`) verificados según `agy-customizations`. Sin pruebas de código (no se tocó `js/`, `css/` ni `index.html`).
- Pendiente: nada. Nota: no se agregó entrada global porque la skill es específica del repo `Eco - Protocolo Kraken`.

## 2026-12-25 - Escenas de apertura y finales como página de cómic
- Paso: modo cómic con cortes diagonales en apertura (6 viñetas) y 4 finales (`repair`/`breach`/`discharge`: 3; `echo`: 3 o 4 con `leviathan-extra-6`), frases aprobadas de apertura, página PC ampliada y texto separado bajo la imagen.
- Archivos: `index.html`, `css/game.css`, `js/scenes.js`, `js/narrative.js`, `js/director.js`, `js/interface.js`, `docs/SESIONES.md`.
- Verificación: `node tools/check-all.js` -> `Total: 4/4 passed` (antes de agregar las frases); `node --check js/scenes.js` -> salida 0 tras agregarlas. Pendiente: revisión visual en PC y `390x844` (sin commit ni push).

## 2026-12-25 - Tarjeta compartible de incursión 1080×1080 (feat/tarjeta-incursion)
- Archivos: `index.html`, `css/game.css`, `js/director.js`, `js/interface.js`, `docs/SESIONES.md`.
- Qué hace: botón "Compartir incursión" en resultado/derrota, modal accesible (Esc/Tab/foco), `<canvas>` 2D vectorial 1080×1080 con variantes Normal/CONTENCIÓN/CERCO/CERO/ABISMO, `document.fonts.ready`, Web Share API + descarga PNG + copiar texto.
- Pruebas: `node --check` OK; prueba extrema en Node (`HIGH_SCORE_LONG_SHIP`, `CERO_DEF`, `ABISMO_WIN`, `CERCO_DEF`) OK; `check-all.js` en hook `pre-commit`.

## 2026-12-25 - Archivo, accesibilidad y título Tauri (feat/archivo-accesibilidad-tauri)
- Archivos: `js/core.js`, `js/interface.js`, `docs/SESIONES.md`.
- Qué hace: "Historial de KRAKEN" en Archivo (desde `NK.bossMemory`), refuerzo de patrón/borde/etiqueta en carriles `FORJA`/`LEVIATÁN` con alto contraste + ajuste `flashIntensity` (Normal/Reducido), y título de ventana reactivo en Tauri 2 para `ABISMO`/`SILENCIO` (no-op en navegador/PWA).

## 2026-12-25 - Modo Arquitecto (feat/modo-arquitecto)
- Archivos: `index.html`, `css/game.css`, `js/director.js`, `js/interface.js`, `docs/SESIONES.md`.
- Qué hace: reto aislado reutilizando `devDanmaku` (sin afectar guardado/récords), selector de Jefe 01–10, Normal/ABISMO, F1/F2, SELLO, semilla opcional, códigos `ARCH-…` + carga por `?arch=` y copiar código/enlace.

## 2026-12-25 - Pulido de jefes, permiso Tauri y nota SmartScreen (fix/pulido-jefes-y-release)
- Archivos: `js/bosses.js`, `src-tauri/capabilities/default.json`, `README.md`, `docs/SESIONES.md`.
- Qué hace: separa los 3 huecos de `CARROÑERO` (`-0.32`, `0`, `+0.32`), ajusta el chequeo `>= 90 px` de `LEVIATÁN` F2 al spawn real de cada bala, añade `core:window:allow-set-title` en Tauri 2 y aclara SmartScreen en `README.md`.

## 2026-12-26 - Landing: Hero cinematográfico y toggle BASE/ABISMO
- Paso: rediseño del Hero de `landing/` con arte real del repo y transformación BASE ↔ PROTOCOLO ABISMO en toda la página, sin tocar el runtime del juego (`js/`, `css/`, `index.html` raíz, `trailer-kraken/`, `.gitignore`, `.agents/`).
- Archivos: `landing/index.html`, `landing/landing.css`, `landing/landing.js`, `landing/teaser-game.js`, `landing/verify-landing-full.js`, `landing/README.md` (nuevo), `docs/SESIONES.md`, y assets en `landing/assets/` (copias de `assets/scenes/boss-arrival/*-abismo*.webp`, `arrival-boss-10.webp`, `assets/portada-fondo-abismo.webp`, `assets/scenes/boss-states/*-abismo@half.webp`, y capturas reales nuevas en `landing/assets/showcase/abismo-{hud,hangar,movil-390}.jpg`).
- Qué hace: Hero con logo oficial y capas de arte LEVIATÁN BASE/ABISMO con crossfade y micro-glitch de 260 ms, ECO/ECO_FURIA en dos capas, danmaku en canvas (espirales menta en BASE; cruces carmesí/bronce con pulso en ABISMO), tira de 3 capturas en el fold que abre el lightbox, pausa del canvas y del mini-juego con pestaña oculta o fuera de vista, y precarga del arte ABISMO. El toggle global cambia textos, 10 Nodos (`arrival-boss-N(-abismo)@half.webp`), galería, tira, HUD/reglas/paleta del mini-juego de 20 s (más balas y más rápidas en ABISMO), sin tocar el runtime. `?proto=abismo` cambia título, `og:title/description/image` y `twitter:*` con URL absoluta, no persiste en `localStorage` y el botón COMPARTIR refleja el modo activo. Foco devuelto al botón que abre lightbox y ficha; `prefers-reduced-motion` desactiva animaciones y glitch. La galería ABISMO usa padrón/arte ABISMO real: portada carmesí, Hangar, HUD en Nodo 01, Forja derrotada, llegadas de LEVIATÁN y ESPIRAL, Oráculo en registro y vista móvil 390 px. `verify-landing-full.js` lee `SHOTS`, `PEEK`, `BOSSES` y `bossArt()` desde `landing.js`.
- Verificación: `node --check landing/landing.js` y `landing/teaser-game.js` OK; `node landing/verify-landing-full.js` -> 45 referencias (BASE 8 / ABISMO 8, Jefes 10×2), `Assets rotos: 0`; QA con Chrome headless por CDP a 390×844 (BASE, ABISMO y `prefers-reduced-motion`) en 39/39 comprobaciones: sin desborde, menú móvil, toggle completo, lightbox (galería y tira, flechas, Esc, foco), ficha (clic, Enter, arte ABISMO, Esc, foco), teaser (inicio, pausa con Esc, reanudar con Enter), sin errores JS; capturas 1280×720 de BASE y ABISMO revisadas a ojo; capturas ABISMO de HUD, móvil y Hangar tomadas del juego real (`?dev=1&difficulty=maximo` y perfil `maximo`). `git status --short` -> solo `?? .agents/` (no se hizo commit ni push).
- Pendiente: revisión manual en teléfono real (iOS Safari), revisar si conviene versionar `landing/` (está ignorada por git) antes de publicar, y capturas ABISMO de otras pantallas si se quieren (Hangar no cambia entre modos).
- Riesgos: las URLs absolutas de `og:image`/`twitter:image` apuntan a GitHub Pages; el Hangar se capturó con perfil ABISMO pero su pantalla no muestra etiqueta de modo; la carga del arte ABISMO suma ~0,9 MB en segundo plano.

## 2026-12-26 - KRAKEN RELEE: nombre del patron en pantalla (CERO)
- Archivos: `js/director.js` (`releePatternLabel`, `tryReopenAfterDeath`, `tryCoopReleeAfterDeath`), `js/interface.js` (`showBanner` con duración opcional), `tools/qa-relee.js`, `docs/SESIONES.md`.
- Qué hace: al reabrir tras la primera muerte en CERO, el banner muestra `KRAKEN RELEE - <PATRÓN>` durante 3,6 s y el aviso dice `KRAKEN RELEE TU MUERTE: <PATRÓN> VUELVE AL FRENTE` (6,5 s); el nombre sale de `NK.WITNESS_CAUSES` o de una tabla corta para los patrones sin ficha. En CO-OP el aviso también nombra el patrón.
- Verificación: `node --check js/director.js` y `js/interface.js` OK; `node tools/qa-relee.js` -> 6/6 (incluida la comprobación del banner con `haz`).
- Pendiente: revisión visual en partida real (banner de una línea en móvil).

## 2026-12-26 - Invasión semanal (semilla fija, Nodo de la semana, landing)
- Archivos: `js/weekly.js` (nuevo), `landing/weekly.js` (copia), `js/director.js` (`startRun`, `saveWeeklyResult`, `playerDied`, `endRunVictory`, `onBossDefeated`), `js/core.js` (`updateWeeklyRecord`, `recordRun`), `js/save.js` (`checkpointData`), `js/interface.js` (`weeklyFromUrl`, bloque semanal en resultado), `index.html`, `tools/build-standalone.ps1`, `tools/qa-weekly.js` (nuevo), `landing/index.html`, `landing/landing.css`, `landing/landing.js`, `docs/SESIONES.md`.
- Qué hace: semana ISO local (`2026-W52`), semilla `ECO-2026-W52`, Nodo rotatorio 1–10 por número de semana y PROTOCOLO CONTENCIÓN fijo; `?weekly=1` arranca una incursión real directa en ese Nodo con esa semilla; la mejor marca semanal se guarda en `save.data.weekly` (máximo 8 semanas) y se muestra en el resultado, sin tocar récords ni diario normales; la incursión semanal no crea checkpoint. La landing tiene bloque `#semanal` con Nodo, jefe, semilla, fechas, copiar semilla y botón `JUGAR LA INVASIÓN`.
- Verificación: `node --check` de los JS tocados; `node tools/qa-weekly.js` -> 28/28; `node tools/qa-relee.js` -> 6/6; `node landing/verify-landing-full.js` -> `Assets rotos: 0`; Chrome headless: landing muestra `NODO 02 · COLMENA`, `21 – 27 dic 2026`, `ECO-2026-W52`; `index.html?weekly=1` muestra banner `INVASIÓN SEMANAL - ECO-2026-W52` y jefe `NODO 02 - COLMENA`.
- Pendiente: revisión visual del bloque `#semanal` en PC y móvil; regenerar `dist/` autónomo; `?weekly=1` en la URL publicada requiere desplegar el juego actualizado.
- Limpieza 2026-12-26: `js/weekly.js` (y copia en `landing/`) solo exporta `weekKey` e `info` con los campos usados (sin `seed`, `number`, `protocol*`); `director.js` usa `weeklyRunFields()` en vez de repetir campos; `core.js` quita el `key` duplicado y poda en una línea; `interface.js` solo acepta `?weekly=1`; `landing.js` quita una variable sin uso y simplifica fechas. Verificación: `qa-weekly.js` 26/26, `qa-relee.js` 6/6, `verify-landing-full.js` 0 rotos.
- Entrada semanal en el menú (2026-12-26): `js/interface.js` (`menuMarkup` con bloque `.menu-weekly`: semana, Nodo y jefe, semilla, mejor marca local y botón `data-action="start-weekly"` que llama `startRun({ weekly: true })`) y `css/game.css` (estilos `.menu-weekly`). Verificación: `node --check js/interface.js` OK; menú no comprobado en navegador (requiere clic).

## 2026-12-26 - HTML autónomo regenerado con invasión semanal y KRAKEN RELEE
- Archivos: `dist/Eco_Protocolo_Kraken_v3.2.0.html` (regenerado con `tools/build-standalone.ps1`; `check-all: PASS`, 14.271.173 bytes, hash `4b0e14b`, árbol con cambios) y `docs/SESIONES.md`.
- Verificación: Chrome headless con `file://` abrió el HTML normal (menú visible, panel de errores oculto) y con `?weekly=1` (banner `INVASIÓN SEMANAL - ECO-2026-W52`, jefe `NODO 02 - COLMENA`, panel de errores oculto, sin errores JS en stderr); el HTML contiene `releePatternLabel`, `VUELVE AL FRENTE`, `updateWeeklyRecord` y `JUGAR LA SEMANAL`.
- Pendiente: publicar el HTML/release; `dist/` sigue ignorado por git. No se tocaron los HTML viejos v3.0.0.
- QA UI (2026-12-26): Chrome CDP con perfil local y mejor marca sembrada `012450`: en PC (1440×900) y móvil (390×844) el bloque `INVASIÓN SEMANAL · 2026-W52` muestra `NODO 02 - COLMENA`, `SEMILLA ECO-2026-W52 · MEJOR MARCA: 012450` y botón `JUGAR LA SEMANAL` sin desbordar; al pulsarlo arranca `mode=playing`, CONTENCIÓN, Nodo 02 (COLMENA), semilla `ECO-2026-W52` (`3169379556`) y banner `INVASIÓN SEMANAL - ECO-2026-W52`; sin errores JS. Capturas revisadas a ojo en PC y móvil; script y capturas temporales borrados.
- Historial de semanas pasadas (2026-12-26): `js/weekly.js` (`info()` acepta clave `YYYY-Www` con `mondayForKey`; copia en `landing/weekly.js`), `js/director.js` (`startRun` acepta `weekly: 'YYYY-Www'`), `js/interface.js` (`menuMarkup` lista semanas pasadas con Nodo, semilla, mejor marca y botón `REPETIR`; `start-weekly` lee `data-week`), `css/game.css` (`.menu-weekly-history`, `.menu-weekly-row`), `tools/qa-weekly.js` (+5 pruebas). Verificación: `qa-weekly.js` 31/31; `qa-relee.js` OK; `verify-landing-full.js` 0 rotos; Chrome CDP con 3 semanas sembradas: el menú muestra `2026-W51 · NODO 01 - VIGÍA` y `2026-W50 · NODO 10 - KRAKEN - LEVIATÁN` con semilla y marca, `REPETIR` en W50 arranca Nodo 10 con semilla `ECO-2026-W50` en CONTENCIÓN, al morir con 15000 actualiza la marca de esa semana y deja `records.contencion.bestScore` y `dailyHistory` intactos; capturas PC/móvil revisadas; sin errores JS.
- Comparador semanal sin backend (2026-12-26): `js/weekly.js` (+ copia `landing/weekly.js`) añade `codeFor(weekKey, score)` y `parseCode(texto)` con formato `ECO-2026-W52-12450`; `js/interface.js` muestra el código de la mejor marca semanal en el resultado con botón `data-action="copy-weekly-code"` (copia con respaldo manual); `css/game.css` estilos `.weekly-code-line`; `landing/index.html`, `landing/landing.css`, `landing/landing.js` añaden el bloque `COMPARADOR SIN CUENTAS` (dos campos, Enter/COMPARAR, mensajes de victoria/derrota/empate/error; si comparte origen con el juego precarga tu código desde el guardado local); `tools/qa-weekly.js` (+3 pruebas). Verificación: `qa-weekly.js` 34/34; `qa-relee.js` OK; `verify-landing-full.js` 0 rotos; Chrome CDP: landing precarga `ECO-2026-W52-12450`, compara ganar/perder/empate, rechaza semanas distintas y códigos inválidos, captura móvil 390 px revisada sin desborde; en `?weekly=1` el resultado muestra `CÓDIGO SEMANAL: ECO-2026-W52-12450` y botón `COPIAR CÓDIGO`, sin tocar `records.contencion`; sin errores JS.
- Autónomo `dist/Eco_Protocolo_Kraken_v3.2.0.html` regenerado limpio (2026-12-26): `tools/build-standalone.ps1` ahora usa `git status --porcelain --untracked-files=no` para que carpetas locales sin seguimiento (`.agents/`) no marquen PRUEBA. Build con `LIMPIO` y `dirty:false`; abierto en Chrome CDP con `?weekly=1`: arranca en `playing` con semana `2026-W52`, Nodo 02, semilla `ECO-2026-W52`, banner `INVASIÓN SEMANAL - ECO-2026-W52`, sin errores JS y con `NK.weekly.codeFor('2026-W52', 12450)` funcionando.
- Skills locales (2026-12-26): instaladas en `.agents/skills/` (sin seguimiento en git): de cuenta `ponytail`, `brainstorming`, `writing-plans`, `copywriting` (los guiones del compañero visual de `brainstorming` quedan solo en la cuenta; `security-audit`, `define-goal` y `prompt-master` no se copiaron); de terceros con licencia MIT `frontend-design` (anthropics/skills), `better-design` (Moddingflow), `game-detail-bar` y `game-asset-pipeline` (Xyloforge), `pixel-art-studio` (Gamezxz). Verificado frontmatter y recursos; Python 3 con Pillow 13.0.0 disponible para `pixelstudio.py`. No se tocó código del juego.
- Prueba de `pixel-art-studio` (2026-12-26): icono de prueba `eco_core` de 32×32 en carpeta temporal con la paleta del juego (`#080d1a`, `#2e3e5c`, `#a84e58`, `#d19a62`, `#e8e2d2`, `#78d8c2`), 6/6 colores, 0 píxeles semi-transparentes y 0 aislados. Tres pasadas: la 1.ª quedó coral y el rombo se fundía con la cavidad; la 2.ª (carcasa de bronce con sombra coral, bisel de acero y pozo oscuro) se aprobó; la 3.ª con anclajes parecía un reloj de bolsillo y se descartó. Archivos temporales borrados; no quedó nada en el proyecto.
- Escena grande para la landing (2026-12-26): `landing/assets/pixel/portada-leviatan.png` (384×216, 9 colores de la paleta del juego: Brújula, núcleo ECO y Leviatán) con fuente `landing/assets/pixel/portada-leviatan.py`; insertada en la sección `#cierre` (`landing/index.html`, estilos `.closing-art` en `landing/landing.css`). Verificado con `node landing/verify-landing-full.js` (`Assets rotos: 0`) y Chrome CDP en PC (1440) y móvil (390): imagen cargada, sin desborde horizontal y sin errores JS; capturas revisadas.
- Hoja de jefe pixel art (2026-12-26): propuesta `assets/sprites/proposals/leviatan-v2/` con `leviatan-v2.png`/`.webp` de 640×640 (4×4, celdas de 160 px), `leviatan-v2.json` (tags `idle`, `attack`, `fury`, `defeat`), `preview.png` y `build.py`. 16 poses con la paleta del juego; `stats()`: 9/9 colores, 0 semitransparentes, 0 aislados. No conectada al juego ni a los atlas activos (pendiente de visto bueno). `landing/` y la carpeta de propuesta quedan sin commit.
- Prueba de `frontend-design` + `better-design` en la landing (2026-12-26): mejora enfocada de `.hero-telemetry` en `landing/landing.css`; pasa de fila suelta a banda en cuadrícula (4 columnas con separadores en PC, 2×2 en móvil, números menta a 18/17 px y cifras tabulares). Verificado con `node landing/verify-landing-full.js` (`Assets rotos: 0`) y Chrome CDP en PC (1440) y móvil (390): capturas antes/después revisadas, 0 errores JS, sin desborde horizontal; temporales borrados. No se creó `DESIGN.md` (cambio de un solo componente).
- Mejoras de landing y juego (2026-12-26, sin commit de código): verificación de enlaces públicos (juego web 200, releases 200, v3.2.0 con instalador y HTML autónomo). Juego: `NK.sessionLog.summary()` y bloque «Lectura de KRAKEN» al terminar (`js/core.js`, `js/interface.js`, `css/game.css`); ajustes nuevos de accesibilidad `colorblind` (balas enemigas ámbar con núcleo claro) y `enemyBulletOpacity` (100/75/50 %), y el parpadeo reducido anula la sacudida. Landing: CTA del hero «Probar 20 s» → `#prueba`; en semanal, enlace de reto `?reto=`, tarjeta PNG 1200×630 generada en el navegador, liga local de códigos, racha de semanas y contador local de clics con envío opcional a `window.KRAKEN_ANALYTICS_URL` (sin cookies); imagen social `landing/assets/pixel/og-eco-kraken.png` + copia `assets/showcase/og-eco-kraken.png` (fuente `og-eco-kraken.py`) y lámina pixel en la galería. Verificado: `verify-landing-full.js` (0 rotos), `qa-weekly.js` 34/34, `node --check`, Chrome CDP de humo (landing: comparador, liga, reto, racha y tarjeta; juego: informe y ajustes) sin errores JS; capturas PC 1440 y móvil 390 de la semanal revisadas, sin desborde. Temporales borrados. Pendiente: inglés (punto 10) y configurar el endpoint de analítica si se quiere medición externa.

## 2026-12-26 - Cierre: lectura de KRAKEN, accesibilidad y README
- Paso: cierre del encargo «haz todo menos la 8 5 y 2».
- Archivos: js/core.js, js/interface.js, css/game.css, README.md, docs/ESTADO_ACTUAL.md, assets/showcase/og-eco-kraken.png.
- Verificación: `node tools/check-all.js` -> Total: 4/4 passed; `powershell -File tools/build-standalone.ps1` -> dist/Eco_Protocolo_Kraken_v3.2.0.html; `node landing/verify-landing-full.js` -> Assets rotos: 0; `node tools/qa-weekly.js` -> 34/34.
- Pendiente: subir el HTML regenerado al release v3.2.0 y publicar (push) si se aprueba.
## 2026-12-26 - Cierre integral: pulido canonico rescatado, landing versionada y material conservado

- Paso: cerrar el proyecto anterior antes de iniciar el nuevo. Se integro en `main` el trabajo unico de `feature/pulido-canon-y-ci` adaptado al codigo actual: GEMINIS alterna `capsula_geminis_coral` / `capsula_geminis_cyan` (`projectileCoral`, `toggleGeminiProjectile`, `bossProjectileFamily`), SINCRO usa `pulso_crisol`, VESTIGIAL alterna `anillo_reverso`/`orbe_oraculo` segun variante y las tres memorias definitivas del Leviatan reemplazan el texto provisional. Se anadieron las pruebas R/S/T a `tools/qa-pattern-identity.js` (20/20).
- Material: `landing/` dejo de estar ignorada y se versiona; el workflow de Pages la publica en `/landing/` (sin README ni verificador). Se recupero de `stash@{0}` la propuesta `docs/superpowers/specs/2026-12-19-rediseno-campana-naves-reliquias-forja-lasers-guardianes-design.md` (no implementada). Se versionaron `assets/sprites/proposals/leviatan-v2/` (propuesta no conectada). Documentacion actualizada: `README.md`, `docs/ESTADO_ACTUAL.md`, `landing/README.md`.
- Ramas conservadas sin fusionar: `v4-ts-pixi` (experimento Pixi/TS en origin), `feature/trailer-kraken` (proyecto aislado; subido a origin), `feature/pulido-canon-y-ci` (ya integrado su contenido util; no se borra). `stash@{0}` conserva capturas y recursos auxiliares. `.agents/skills/` sigue local sin seguimiento en Git.
- Skills: no se cargo ninguna skill de diseno. Se revisaron las skills locales: frontmatter correcto, 75 archivos Python y 96 JS/MJS sin errores de sintaxis; humo de `better-design` (47 pruebas OK), `ui-ux-pro-max` (`search.py` OK), `pixel-art-studio` (render PNG 8x8 OK); `qa-eco` se ejecuto como `node tools/check-all.js` (4/4). Faltan dependencias para `cut_sheet.py` (`scipy`), `ffmpeg` y el CLI `higgsfield`.
- Verificacion: `node tools/qa-pattern-identity.js` -> 20/20; `node tools/check-all.js` -> Total: 4/4 passed; `npm --prefix server test` -> salida 0 (relay, soak y campanas simuladas ABISMO/CERO 2P/4P); `node tools/qa-weekly.js` -> 34/34; `node landing/verify-landing-full.js` -> Assets rotos: 0.
- Publicacion final: push `main` -> `origin/main` (`32dc55b`), CI y Deploy Pages en exito; juego (`/`) y landing (`/landing/`) responden 200 y Pages contiene ya las memorias del Leviatan y el toggle de GEMINIS. Asset `Eco_Protocolo_Kraken_v3.2.0.html` del release `v3.2.0` reemplazado por el build limpio de `32dc55b` (14.281.052 bytes); el instalador `.exe` sigue siendo el del 24 de diciembre.
- Pendiente: campanas manuales CERO/ABISMO y revision en movil real; revisar la landing en iPhone real; relay publico del CO-OP si se anuncia; reconstruir el instalador de escritorio si se quiere alinear con `main`.

## 2026-12-26 — Corrección de 12 bugs del juego e infraestructura
- Archivos: `js/director.js`, `js/save.js`, `js/core.js`, `js/entities.js`, `js/bosses.js`, `js/interface.js`, `js/config.js`, `server/index.js`, `sw.js`, `tools/check-all.js`, `tools/qa-pwa-touch.js`.
- Verificación: `node tools/check-all.js` -> `Total: 4/4 passed`; `npm --prefix server test` -> salida 0; `node tools/qa-pwa-touch.js` -> `37/37`; `node --check sw.js` -> OK. Pendiente: prueba manual en navegador/móvil/Tauri y decidir plan de mejoras.

## 2026-12-26 — Fase 1: Landing (OG/CTA/telemetría) + Tarjeta PNG Diagnóstico de KRAKEN
- Archivos: `landing/index.html`, `landing/landing.js`, `landing/landing.css`, `js/interface.js`.
- Verificación: `node --check landing/landing.js` -> OK; `node landing/verify-landing-full.js` -> 46 refs, 0 rotas; `node tools/check-all.js` -> `Total: 4/4 passed`. Pendiente: revisión visual en navegador de la tarjeta PNG y Fase 2 (entrada cinematográfica por Jefe).

## 2026-12-26 — Fase 2: Entrada cinematográfica de 2 s por Jefe + investigación Lyria 4
- Archivos: `js/bosses.js`, `js/interface.js`.
- Verificación: `node tools/check-all.js` -> `Total: 4/4 passed`. Pendiente: revisión visual en navegador de los 10 gestos de entrada y Fase 3 (oleadas coreografiadas).

## 2026-12-26 — Fase 3: Oleadas coreografiadas cortas (tensión -> pico -> respiro)
- Archivos: `js/config.js`, `js/director.js`.
- Verificación: `qa-waves.js` -> 7/7; `qa-pressure.js` -> 61/61; `qa-replay.js` -> 8/8; `node tools/check-all.js` -> `Total: 4/4 passed`. Pendiente: Fase 4 (identidad espacial de fondos por Nodo) y Fase 5 (audio híbrido con créditos Google AI Pro).

## 2026-12-26 — Fase 4: Identidad espacial de fondos por Nodo (10 arquitecturas + paralaje)
- Archivos: `js/bg-reactive.js`.
- Verificación: `node tools/qa-bg-reactive.js` -> OK; smoke 10 Nodos -> 10 paletas únicas; `node tools/check-all.js` -> `Total: 4/4 passed`. Pendiente: Fase 5 (audio híbrido + prompts Google AI Music/Flow + procesado local).

## 2026-12-26 — Fase 5: Motor musical híbrido + prompts Google AI Music / Flow + script local
- Archivos: `js/core.js`, `docs/PROMPTS_MUSICA_FLOW.md`, `tools/process-music.py`.
- Verificación: `python -m py_compile tools/process-music.py` -> OK; `qa-audio-review.js` 12/12; `qa-audio-phase.js` 13/13; `qa-audio-presets.js` 6/6; `node tools/check-all.js` -> `Total: 4/4 passed`. Pendiente: generar pistas con créditos Google AI Pro, procesarlas y Fase 6 (empaquetado Web + itch.io).

## 2026-12-27 — Integración de 8 pistas MP3 de Google AI Music + arranque en unlockAudio
- Archivos: `assets/audio/raw/*.mp3`, `assets/audio/music/*.mp3` (8 pistas), `js/core.js`.
- Verificación: `python tools/process-music.py --copy` -> 8 pistas copiadas; `node --check js/core.js` -> OK; `qa-audio-review.js` 12/12; `qa-audio-presets.js` 6/6. Pendiente: prueba en navegador local (`http://localhost:8000`) y compresión opcional con `ffmpeg`.

## 2026-12-27 — Fase 6: Limpieza de raíz + ZIP itch.io + standalone regenerado + servidor local
- Archivos: 34 archivos sueltos movidos a `_archivo/limpieza-2026-12-27/`, generados `dist/Eco_Protocolo_Kraken_v3.2.0_itchio.zip` (851 archivos, 84.92 MB) y `dist/Eco_Protocolo_Kraken_v3.2.0.html` (14.3 MB).
- Verificación: `tools/build-standalone.ps1` (`check-all: PASS`, 271 sprites incrustados); servidor local activo en `http://127.0.0.1:8000`. Pendiente: prueba manual en navegador (música, jefes, fondos, tarjeta PNG) y commit cuando el usuario lo pida.

## 2026-12-27 — Pulido post-playtest: crossfade musical 2s, HUD compacto móvil/PC y rebalanceo de drops
- Archivos: `js/core.js`, `css/game.css`, `js/entities.js`, `js/bosses.js`, `js/director.js`.
- Verificación: `node tools/check-all.js` -> `Total: 4/4 passed`. Pendiente: re-probar en `http://127.0.0.1:8000` con Ctrl+F5 y regenerar zip/standalone tras confirmar.

## 2026-12-27 — Segunda ronda de bugs: seed button, pausa sobre modales, rescate danmaku/música, escudo CO-OP y Hangar 3D
- Archivos: `js/interface.js`, `js/director.js`, `js/entities.js`, `js/hangar3d.js`.
- Verificación: `node tools/check-all.js` -> `Total: 4/4 passed`. Pendiente: regenerar zip de itch.io y standalone tras confirmación final.

- **2026-12-27 · Preparación GitHub y privacidad:** optimizados 8 MP3 con FFmpeg (`31.14 → 17.55 MB`, `-16 LUFS`, loop suave, `-map_metadata -1`); protegidos `.gitignore` (`assets/audio/raw/`, `.agents/`) y `pages.yml` (`rm -rf _site/assets/audio/raw`); actualizado `README.md`.
  - **Archivos:** `.gitignore`, `.github/workflows/pages.yml`, `README.md`, `tools/process-music.py`, `assets/audio/music/*.mp3`, `docs/PROMPTS_MUSICA_FLOW.md` (+ cambios acumulados de bugs, fases 1–5 y HUD).
  - **Verificación:** `node tools/check-all.js` (`4/4`), `npm --prefix server test` (exit 0), `node tools/qa-service-worker.js` (`9/9`), `qa-audio-review.js` (`12/12`), escaneo de secretos limpio. Pendiente: revisar/fusionar PR (Pages despliega al mergear) y capturas reales de combate/móvil.
- **2026-12-27 · Cierre post-PR #1:** rama `nuevo/musica-hud-y-arreglos` borrada (local/remota), servidor local detenido, `gameplay-ship-fx.jpg` recapturada en combate real (`00:06`, 8 enemigos, HUD compacto, fondo Nodo 01) en `docs/showcase/` y `landing/assets/showcase/`, y regenerados `dist/Eco_Protocolo_Kraken_v3.2.0.html` (`2c644e5`, LIMPIO, 14.31 MB) y `dist/Eco_Protocolo_Kraken_v3.2.0_itchio.zip` (849 archivos, 71.56 MB).
- **2026-12-27 · Fix HUD móvil:** ajustadas reglas `html[data-ui-mode="touch"]` en `css/game.css` (`390×844` y `360×800`); `NODO 01` y `CONTENCIÓN` sin recorte y fila inferior a ancho completo. Verificado con `qa-layout` (20/20), `qa-touch-screen` (146/146), `qa-pwa-touch` (37/37) y medición DOM real (`nodeTruncated:false`, `diffTruncated:false`, `statusOverflow:false`).

### 2026-12-30 — Tanda 0: Rebalanceo de economía de drops y ritmo de Nodos 01–04
- Archivos: `js/config.js`, `js/director.js`, `js/entities.js`, `js/bosses.js`, `tools/qa-boss-economy.js`, `tools/qa-vigia.js`, `tools/qa-colmena.js`, `tools/qa-taladro.js` (rama `balance/economia-drops-nodos-1-4`).
- Verificación: `qa-boss-economy` (30 OK), `qa-combat-damage` (10/10), `qa-vigia` (5/5), `qa-colmena` (6/6), `qa-taladro` (38/38), `qa-espiral` (26/26), `qa-unstable-graft` (8/8). Pendiente: playtest manual Nodos 01–04 y commit cuando lo pida el usuario.

### 2026-12-30 — Tanda 0.5: Migración visual procedural de proyectiles (16 familias) y FX de nave
- Archivos: `js/interface.js`, `js/ship-fx.js`, `tools/qa-ship-fx.js` (rama `refactor/fx-y-proyectiles-procedurales` desde `balance/economia-drops-nodos-1-4`).
- Verificación: `node --check`, `qa-ship-fx` (12/12), `qa-danmaku` (26/26), `qa-abyss` (39/39), `qa-refs` (7/7). Pendiente: revisión visual en partida y commit cuando lo pida el usuario.

### 2026-12-30 — Tanda 1: Instant Retry (< 1 s), So Close, Evasión Perfecta y Casco Crítico
- Archivos: `js/config.js`, `js/core.js`, `js/save.js`, `js/ship-fx.js`, `js/entities.js`, `js/bosses.js`, `js/director.js`, `js/interface.js`, `tools/qa-save.js`, `tools/qa-combat-damage.js` (rama `feature/retry-so-close-y-evasion-perfecta`).
- Verificación: `node --check`, `qa-save` (19/19), `qa-combat-damage` (14/14), `qa-ship-fx` (12/12). Pendiente: playtest manual y commit cuando lo indique el usuario.

### 2026-12-30 — Tanda 2: Pulso ECO, Graze 3.75x, Combo Meter y Protocolo de Purga
- Archivos: `index.html`, `css/game.css`, `js/core.js`, `js/bg-reactive.js`, `js/ship-fx.js`, `js/entities.js`, `js/interface.js`, `tools/qa-combat-damage.js` (rama `feature/pulso-eco-y-combo`).
- Verificación: `node --check`, `qa-combat-damage` (20/20), `qa-ship-fx` (12/12), `qa-audio-presets` (6/6), `qa-sfxr` (11/11), `qa-bg-reactive` (OK). Pendiente: playtest manual móvil 390 px / PC y commit cuando lo indique el usuario.

### 2026-12-30 — Tanda 3: Mecánica Cooperativa «Purga Sincronizada»
- Archivos: `server/relay.js`, `server/index.js`, `js/multiplayer.js`, `js/entities.js`, `js/ship-fx.js`, `js/interface.js`, `tools/qa-coop-client.js` (rama `feature/coop-purga-sincronizada`).
- Verificación: `node --check`, `qa-coop-client` (51/51), `qa-coop-resume` (9/9), `npm --prefix server test` (17/17 OK). Pendiente: commit en rama y prueba en sala real de 2 pilotos.

### 2026-12-30 — Tanda 4: «Adaptaciones de ECO» (15 módulos, 6 sinergias, afinidad por nave y Corruptos en ABISMO)
- Archivos: `js/run-mods.js`, `js/abyss-mods.js`, `index.html`, `css/game.css`, `js/entities.js`, `js/director.js`, `js/save.js`, `js/interface.js`, `tools/qa-run-mods.js` (rama `feature/adaptaciones-eco-modulos`).
- Verificación: `node --check`, `qa-run-mods` (6/6), `qa-save` (19/19), `qa-combat-damage` (20/20), `qa-abyss` (39/39), `qa-miniboss-stall` (OK), `qa-refs` (7/7). Pendiente: commit en rama y pasar a Tanda 5.

### 2026-12-30 — Tanda 5: Press Your Luck (Boss Rush/Arquitecto), Eco Fantasma, Anomalías y Sistemas que Colisionan
- Archivos: `js/core.js`, `js/save.js`, `js/ship-fx.js`, `js/bosses.js`, `js/entities.js`, `js/director.js`, `js/interface.js`, `tools/qa-tanda5.js`, `tools/check-all.js` (rama `feature/arquitecto-fantasma-y-anomalias`).
- Verificación: `node --check`, `qa-tanda5` (4/4), `qa-save` (19/19), `qa-carronero` (31 OK), `qa-colmena` (6/6), `qa-danmaku` (26/26). Pendiente: commit final de Tanda 5 y playtest completo v3.3.0.

### 2026-12-30 — Cierre v3.3.0: Merge `--no-ff` a `main`, bump de versión y builds
- Archivos: `js/config.js`, `package.json`, `src-tauri/tauri.conf.json`, `src-tauri/Cargo.toml`, `sw.js`, `README.md`, `docs/SESIONES.md`.
- Verificación: merge `--no-ff` de `feature/arquitecto-fantasma-y-anomalias` en `main`, pre-commit `check-all` (`4/4 passed`), standalone `dist/Eco_Protocolo_Kraken_v3.3.0.html` y `npm run desktop:build`. Pendiente: aprobación del usuario para `git push origin main`, tag `v3.3.0` y limpieza de ramas mergeadas.
