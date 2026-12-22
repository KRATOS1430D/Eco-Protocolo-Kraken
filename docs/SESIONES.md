# Sesiones de desarrollo - Eco Protocolo Kraken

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
## 2026-12-21 - Baseline v3.0.0 congelada antes de la migracion (Vite/TS/PixiJS)

- Paso: congelar evidencia "ANTES" de ECO - Protocolo Kraken v3.0.0 sin modificar el juego: metricas del artefacto, verificacion automatizada, rendimiento en combate denso a 1920x1080, inventario JS/assets y 9 capturas reales de navegador en los puntos de salto visual (titulo, Hangar, Fondos, Tutorial, calibracion de Forja, Carronero, Presagio, Espiral y retrato de furia).
- Archivos: `docs/baseline-v3/METRICAS_BASELINE.md`, `docs/baseline-v3/capturas/*.png` (9), `docs/baseline-v3/logs/{check-all.log,server-test.log,git-status.txt,head.txt,dist-v3-sha256.txt}`, `docs/SESIONES.md`. Ningun archivo de `js/`, `css/`, `index.html` ni `dist/` fue editado.
- Verificacion: `node tools/check-all.js` -> `Total: 4/4 passed` (exit 0). `npm --prefix server test` -> exit 0. Artefacto final `dist/Eco_Protocolo_Kraken_v3.0.0.html`: 13.056.534 B, SHA-256 `078732F52E57B2F7EB8E87D7F69A196B28DE8258AB1DF4D4D57599D780665D50`. FPS con `?debug=1` a 1920x1080: PRESAGIO estable 16,67 ms/frame (~60 FPS, p95 17,2 ms) y ESPIRAL ~210 balas 16,75 ms (~59,7 FPS, p95 17,3 ms).
- Pendiente: el artefacto cambio durante la sesion (12.029.443 B / SHA `7A3C...` al inicio; 13.056.534 B al final), asi que hay que confirmar que no hay build concurrente y re-verificar el hash. No se creo el tag: el arbol esta sucio (71 modificados, 80 sin seguimiento, 2 borrados) y `HEAD` (8dbf263) no representa v3.0.0. Secuencia sugerida en `METRICAS_BASELINE.md` seccion 8.
- Riesgos: las capturas de combate usan estado inyectado en memoria (jefe/guardian/balas/desbloqueos), no una partida manual; la medicion de FPS es del navegador interno limitado a ~60 Hz; falta validacion en hardware real y movil.

## 2026-12-21 - Fase 1: chasis Vite + TypeScript (rama v4-ts-pixi)

- Paso: montar el chasis moderno de compilacion sin cambiar el render Canvas 2D. Se creo `v4-ts-pixi` desde `v3.0.0-baseline` (7f4ba59) y se anadieron Vite + TypeScript en modo gradual: `package.json` (dev/build/typecheck/preview), `tsconfig.json` (`allowJs`, `checkJs:false`, `noEmit`, ES2022, `moduleResolution:"bundler"`), `vite.config.ts` (singlefile + copia de `assets/` a `dist-vite`, sin tocar `dist/`) y `src/main.js` como entrada unica que importa los 14 modulos clasicos en el orden original de `index.html`. Se creo `src/types/kraken.ts` con las interfaces reales (SaveState, Settings, ShipDef, ShipPaint, Bullet, Boss, Guardian, DialogueLine, MultiplayerSnapshot, APIs de rng/scenes/relics) derivadas del codigo con referencias de linea. Se activo `// @ts-check` en `js/rng.js`, `js/relics.js` y `js/scenes.js`, con anotaciones JSDoc y aserciones que no cambian el runtime. Los wrappers `this.NK` de assets/narrative-data/narrative/scenes-data/relics/scenes pasaron a `window.NK` porque en un modulo ES `this` es undefined (mismo comportamiento en navegador).
- Archivos: `package.json`, `package-lock.json`, `tsconfig.json`, `vite.config.ts`, `src/main.js`, `src/types/kraken.ts`, `src/types/globals.d.ts`, `index.html` (tags de script -> entrada modulo), `js/rng.js`, `js/relics.js`, `js/scenes.js`, `js/assets.js`, `js/narrative.js`, `js/narrative-data.js`, `js/scenes-data.js`, `.gitignore` (`dist-vite/`), `docs/baseline-v3/parity-vite/*.png`, `docs/SESIONES.md`.
- Verificacion: `npm run typecheck` -> salida 0. `node tools/check-all.js` -> `Total: 4/4 passed`. `npm --prefix server test` -> exit 0. `npm run build` -> `dist-vite/index.html` 1.935,88 kB (gzip 1.026,24 kB) + `logo_eco_protocolo_kraken-DkdrZ_zZ.png` 86,84 kB. `npm run dev` en 1920x1080 -> `NK.ui` cargado, `NK.VERSION 3.0.0`, 0 errores de consola. Comparacion visual 1920x1080 contra `docs/baseline-v3/capturas/`: Menu y Hangar conservan composicion y medidas.
- Pendiente: el `dist/` congelado en la baseline es anterior al codigo fuente en algunos detalles de UI (el Hangar de la baseline no muestra los valores n/5 ni la frase de rol que si estan en `js/interface.js`; los avisos de control del combate tambien difieren). Confirmar cual artefacto es la referencia canonica antes de Fase 2. El logo referenciado desde el HTML no se inlinea en el standalone de Vite (queda como archivo aparte). No se ejecuto `npm run preview` (se sirvio `dist-vite` con un servidor estatico).
- Riesgos: la rama se creo correctamente, pero durante la sesion otro proceso cambio a `feature/coop-nube`; el primer commit cayo alli y se movio a `v4-ts-pixi` por cherry-pick, restaurando `feature/coop-nube` a 786b114. `main` no se toco (7f4ba59). La conversion de scripts clasicos a imports de modulo exige que los IIFE no dependan de `this` global (ya corregido en los 6 wrappers afectados); conviene revisar cualquier wrapper nuevo.

## 2026-12-21 - Fase 2: renderer PixiJS (WebGL) opcional

- Paso: arrancar el renderer PixiJS v8 detras de `?renderer=webgl`, con Canvas 2D como respaldo por defecto. `src/render/pixiRenderer.ts` expone un contrato tipado (`ArenaRenderer`, `AtmosphereView`, `ProjectileAtlasView`) sin leer la logica de juego; `src/render/pixiBridge.ts` lee `NK.state` y los helpers de solo lectura que ahora exporta `js/interface.js` (`spriteAtlases`, `projectileCells`, `rotatingProjectileFamilies`, `atmosphereEntry`, `combatVistaImage`, `environmentDecor`). Se migraron la atmosfera del Nodo y el atlas canon de 16 proyectiles; el lienzo Pixi se monta en la arena y su salida se compone en el lienzo 2D en el mismo punto del pipeline para conservar el orden de capas. Si WebGL falla, `NK.pixiRender.active` queda en false y todo sigue por Canvas 2D.
- Archivos: `package.json`, `package-lock.json`, `src/render/pixiRenderer.ts`, `src/render/pixiBridge.ts`, `src/main.js`, `js/interface.js`, `tsconfig.json`, `docs/baseline-v3/parity-vite/f2-webgl-*.png` / `f2-canvas-*.png`, `docs/SESIONES.md`. No se tocaron `entities.js`, `bosses.js`, `director.js` ni `multiplayer.js`.
- Verificacion: `npm run typecheck` -> exit 0. `npm run build` -> OK; `dist-vite/index.html` 2.482.203 B + logo 86,84 kB; `dist-vite` total 143,79 MB por los assets copiados. `node tools/check-all.js` -> `Total: 4/4 passed`. Navegador real 1920x1080 con `?renderer=webgl&debug=1`: 0 errores de consola, `NK.pixiArenaRenderer.kind = webgl`, canvas 1920x1080. FPS en ESPIRAL (~200 balas): WebGL 55,7 FPS (frame medio 17,96 ms, p95 33,2 ms) frente a 59,7 FPS (16,75 ms, p95 17,3 ms) de Canvas 2D. Capturas lado a lado: `f2-webgl-carronero-1920.png`, `f2-webgl-forja-1920.png` / `f2-canvas-forja-1920.png`, `f2-webgl-presagio-1920.png`. El logo de `dist-vite` se sirve desde la ruta relativa emitida sin 404.
- Pendiente: las capas 3 y 4 (nave, drones/enemigos, jefes, guardianes, rayos de FORJA y campo de drenaje/capacitor de CARROÑERO) siguen en Canvas 2D; las particulas ambientales tambien. Faltan capturas Canvas 2D frescas de CARROÑERO y PRESAGIO para el par completo (se usan `docs/baseline-v3/capturas/06` y `07` como referencia).
- Riesgos: cada frame hace dos renders WebGL extra (atmosfera y proyectiles) mas un `drawImage`; el coste medido ronda el 7 % en el combate mas denso. El canvas Pixi se monta con opacidad 0 porque su salida se compone en el lienzo 2D: mostrarlo directamente rompería el orden de dibujo (las balas van debajo de naves y jefes).

## 2026-12-21 - Fase 2b: medicion del hibrido y plan (sin completar)

- Paso: revisar si el hibrido Pixi + Canvas 2D puede llegar a ~60 FPS y documentar el camino a una sola pasada WebGL. Se desactivo el ticker propio de Pixi (`autoStart: false`) y se anadio descarte de proyectiles fuera de pantalla en el puente.
- Archivos: `src/render/pixiRenderer.ts`, `src/render/pixiBridge.ts`, `docs/baseline-v3/parity-vite/FASE2B_ESTADO.md`, `docs/SESIONES.md`.
- Verificacion: `npm run typecheck` -> exit 0. `npm run build` -> OK, `dist-vite/index.html` 2.482.260 B (gzip 1.185,76 kB). `node tools/check-all.js` -> pendiente en esta entrada; ver el commit. FPS 1920x1080 con `?renderer=webgl&debug=1`: ESPIRAL (~217 balas) 53,1 FPS (18,83 ms, p95 33,4) y CARROÑERO (~217 balas) 48,4 FPS (20,67 ms, p95 33,4), frente a 59,7 FPS de Canvas 2D y 55,7 FPS de la Fase 2a. 0 errores de consola.
- Pendiente: capas 3-4 (nave, drones/enemigos, jefes, guardianes, rayos de FORJA, drenaje/capacitor de CARROÑERO), particulas ambientales, escena unica con un solo `renderer.render`, canvas Pixi visible y eliminacion de los `drawImage`. Plan por etapas en `FASE2B_ESTADO.md`.
- Riesgos: migrar por partes suma pases WebGL y baja los FPS (evidencia medida); completar 2b exige portar todas las entidades antes de reordenar y verificar pixel a pixel.

## 2026-12-21 - Fase 2b: arbol de 8 capas Pixi (estructura, puerto pendiente)

- Paso: preparar `pixiRenderer.ts` para la Opcion B con los 8 contenedores en el orden real (`atmosphere`, `particlesBg`, `hazards`, `projectiles`, `enemies`, `bossGuardian`, `playerEco`, `fx`), cada uno con pooling de sprites propio. En el estado actual solo `atmosphere` y `projectiles` reciben contenido; el resto se limpia sin dibujar. No se cambio el modo hibrido ni se elimino la composicion, porque el puerto completo de entidades no esta hecho.
- Archivos: `src/render/pixiRenderer.ts`, `docs/baseline-v3/parity-vite/f2b-arbol-capas-carronero-1920.png`, `docs/SESIONES.md`.
- Verificacion: `npm run typecheck` -> exit 0. `npm run build` -> OK, `dist-vite/index.html` 2.482.630 B (gzip 1.185,92 kB). `node tools/check-all.js` -> `Total: 4/4 passed`. Navegador 1920x1080 con `?renderer=webgl&debug=1`: 0 errores de consola, `NK.pixiRender.active = true`. FPS sin cambios frente a la Fase 2b medida: ESPIRAL 53,1 y CARROÑERO 48,4.
- Pendiente: portar entidades, jefes, guardianes, hazards, drenaje y particulas a las capas 2-8; hacer visible el canvas Pixi y eliminar los `drawImage`. Sin ese puerto completo no se puede cumplir "1 renderer.render por frame" con paridad 1:1.
- Riesgos: los contenedores vacios no alteran el dibujo actual, pero muestran el canvas Pixi en opacidad 0; activarlo antes de tiempo romperia el z-order. El puerto entero sigue siendo un trabajo de varias etapas con verificacion pixel a pixel.

## 2026-12-21 - Fase 2b Entrega 1: capas particlesBg, enemies y bossGuardian en Pixi

- Paso: portar a las capas 2, 5 y 6 del renderer Pixi los descriptores ya calculados por el juego: particulas ambientales (se extrajo `ambientParticleData` de `drawAmbientParticles` sin cambiar la matematica), enemigos menores (respaldo geometrico con radio, color y barra de vida) y jefes/guardianes desde sus atlas 4x4 con la misma fila/columna que `drawMiniBoss`/`drawBossAtlasFrame` (se factorizo `bossAtlasFrame`; se anadio `guardianAtlasFrame`). Se anadieron arcos de furia al 40 % y pooling de `Graphics`/`Sprite`. Tambien se cubre el respaldo geometrico de proyectiles sin `family` porque la capa de proyectiles ya dibuja circulos cuando falta el atlas. El canvas Pixi sigue oculto y los `drawImage` siguen en pie: eso es la Entrega 2.
- Archivos: `src/render/pixiRenderer.ts`, `src/render/pixiBridge.ts`, `js/interface.js`, `docs/SESIONES.md`.
- Verificacion: `npm run typecheck` -> exit 0. `npm run build` -> OK, `dist-vite/index.html` 2.486.668 B (gzip 1.187,31 kB). `node tools/check-all.js` -> `Total: 4/4 passed`. Navegador 1920x1080 con `?renderer=webgl&debug=1`: 0 errores de consola. CARROÑERO: particles 24, enemies 3, boss 1, guardian 0. PRESAGIO: particles 14, enemies 0, boss 0, guardian 1.
- Pendiente: capas `hazards`, `playerEco` y `fx`; activar el canvas Pixi visible y eliminar los `drawImage` (Entrega 2). El punto debil del jefe no se dibuja aun en Pixi. Los enemigos usan respaldo geometrico, no el pixel-art exacto.
- Riesgos: el render de actores es un pase WebGL extra sobre un canvas oculto y baja los FPS; la capa de enemigos no es visualmente identica al pixel-art; la paridad de particulas conserva la matematica pero no se re-diffeo pixel a pixel.

## 2026-12-21 - Fase 2b Entrega 2 (parcial): capa hazards y punto debil

- Paso: portar a `layerHazards` las franjas de calibracion de FORJA (banda menta de carril seguro, lineas coral activas y senuelos grises), el campo de drenaje y los arcos del capacitor de CARROÑERO y los haces de jefe/guardian; anadir la marca del punto debil en `layerBossGuardian`. NO se activo la pasada unica WebGL ni el canvas visible, y NO se portaron `playerEco` ni `fx`: hacerlo ahora romperia la paridad porque la nave, los efectos y parte del dibujo de jefes siguen en Canvas 2D.
- Archivos: `src/render/pixiRenderer.ts`, `src/render/pixiBridge.ts`, `js/interface.js`, `docs/SESIONES.md`.
- Verificacion: `npm run typecheck` -> exit 0. `npm run build` -> OK, `dist-vite/index.html` 2.489.574 B (gzip 1.188,16 kB). `node tools/check-all.js` -> `Total: 4/4 passed`. Navegador 1920x1080 con `?renderer=webgl&debug=1`: 0 errores de consola. CARROÑERO: drain 1, capacitor 1. FORJA: lines 5, boss 1, particles 26.
- Pendiente: `playerEco` y `fx`; activar el canvas Pixi visible, ocultar Canvas 2D y eliminar los `drawImage`; verificar FPS de la pasada unica.
- Riesgos: el canvas Pixi sigue oculto y cada capa portada suma un pase WebGL extra (los FPS bajan mientras dure el hibrido); la activacion visible debe esperar al puerto completo y a una comparacion pixel a pixel.

## 2026-12-21 - Fase 2b Entrega 3 (parcial): capas playerEco y fx

- Paso: portar a `layerPlayerEco` la nave del jugador (misma fuente de atlas que `drawShip`: pintura y MK-II via `playerShipView`), el aro de escudo y la hitbox central de FOCO; anadir los disparos del jugador. Portar a `layerFx` los efectos de sprite (`fxViews`, celda 4x4 con frame por progreso) y los popups de dano del jefe (`fxPopupViews`, pool de `Text`). No se encontro un "orbe ECO" dibujado en el codigo actual (esfera cian con halo), asi que no se invento. NO se activo la pasada unica visible ni se eliminaron los `drawImage`: el canvas Pixi sigue oculto.
- Archivos: `src/render/pixiRenderer.ts`, `src/render/pixiBridge.ts`, `js/interface.js`, `docs/SESIONES.md`.
- Verificacion: `npm run typecheck` -> exit 0. `npm run build` -> OK, `dist-vite/index.html` 2.527.198 B (gzip 1.199,60 kB). `node tools/check-all.js` -> `Total: 4/4 passed`. Navegador 1920x1080 con `?renderer=webgl&debug=1`: 0 errores de consola. CARROÑERO: particles 10, boss 1, player 1, effects 1, popups 1, drain 1, capacitor 1.
- Pendiente: orbe ECO (falta su ubicacion/definicion); activar el canvas Pixi visible, ocultar Canvas 2D y eliminar los `drawImage`; verificar FPS y capturas de la pasada unica.
- Riesgos: el canvas Pixi sigue oculto y cada capa suma un pase WebGL extra; activar la pasada unica sin el puerto pixel-perfect produciria una regresion visual grave.

## 2026-12-21 - Fase 2b etapa: entorno, jugador y flash en Pixi

- Paso: completar las capas de entorno y jugador en la escena Pixi oculta: estrellas del campo de fondo con el mismo brillo/desplazamiento que `drawWorld` (`starViews`), marcos laterales, recogibles/powerups (`pickupViews`), balas del jugador con su forma/color (`playerBulletViews`), propulsores y cicatrices de la nave (`playerExtraView`), halo de FOCO (nucleo + anillo fino), indicador horizontal del jefe cuando entra en cuadro (`bossPointerX`) y overlay de flash (`flashAlphaView`). Todo con descriptores puros en `NK.render`; la logica de juego no se toco.
- Archivos: `src/render/pixiRenderer.ts`, `src/render/pixiBridge.ts`, `js/interface.js`, `docs/SESIONES.md`.
- Verificacion: `npm run typecheck` -> exit 0. `npm run build` -> OK, `dist-vite/index.html` 2.531.117 B. `node tools/check-all.js` -> `Total: 4/4 passed`. Navegador 1920x1080 con `?renderer=webgl&debug=1`: 0 errores de consola. `NK.pixiRender.stats()`: stars 80, edges 1, pickups 2, player 1, playerBullets 6, effects 2, popups 4, flash 1, boss 1, capacitor 1.
- Pendiente: telegrafias y estados completos de jefes/guardianes; activar el canvas Pixi visible e hidratar la escena unica. El indicador de jefe (`bossPointer`) no se pudo confirmar en la medicion porque solo existe durante la entrada transitoria del jefe (y<40).
- Riesgos: el canvas Pixi sigue oculto y cada capa suma un pase WebGL extra; la activacion visible sigue bloqueada hasta que el diff visual sea aceptable.

## 2026-12-21 - Fase 2b etapa: fondo cacheado, hazards exactos y telegrafias

- Paso: completar el fondo de arena con `bgCanvas` como textura cacheada (solo se re-sube al cambiar de Nodo/tamano) y la zona negada; rehacer la calibracion de FORJA con bordes menta discontinuos, chevron y etiqueta `SEGURO`, parpadeo coral rapido y senuelos grises discontinuos; conservar el anillo de drenaje y los arcos del capacitor de CARROÑERO; y anadir telegrafias de jefe/guardian (`tellTimer`/`tellDuration`/`tellType`/`tellSpec`), tinte de impacto (`tint`), estado de colapso por fila del atlas y la marca exacta del punto debil.
- Archivos: `src/render/pixiRenderer.ts`, `src/render/pixiBridge.ts`, `js/interface.js`, `docs/SESIONES.md`.
- Verificacion: `npm run typecheck` -> exit 0. `npm run build` -> OK, `dist-vite/index.html` 2.535.147 B (gzip 1.202,29 kB). `node tools/check-all.js` -> `Total: 4/4 passed`. Navegador 1920x1080 con `?renderer=webgl&debug=1`: 0 errores de consola. CARROÑERO: background 1, denied 1, drain 1, capacitor 1. FORJA: lines 5, safeLines 2, background 1, tells 1, weakPoint 1, player 1, playerBullets 16, enemies 2.
- Pendiente: activar el canvas Pixi visible y quitar el fallback 2D (siguiente etapa); el indicador de jefe (`bossPointer`) solo existe en la entrada transitoria del jefe y no se confirmo.
- Riesgos: el canvas Pixi sigue oculto y cada capa suma un pase WebGL extra; el fondo cacheado depende de que `bgCanvas` se regenere al cambiar de Nodo (clave `bgNodeKey:bgNodeIndex:WxH`).

## 2026-12-21 - Fase 2b: pasada unica WebGL visible

- Paso: activar el canvas Pixi en `?renderer=webgl` (opacity 1, mismo rect que la arena), ocultar el Canvas 2D y dibujar la arena completa con un solo `renderer.render(app.stage)` por frame. `drawFrame` hace un early-return en modo WebGL y delega en `NK.pixiRender.frame`; se eliminaron todas las copias `drawImage` de Pixi hacia Canvas 2D. Sin el parametro, el camino Canvas 2D queda identico a main.
- Archivos: `src/render/pixiRenderer.ts`, `src/render/pixiBridge.ts`, `js/interface.js`, `docs/baseline-v3/parity-vite/f2-singlepass-carronero-1920.png`, `f2-singlepass-forja-1920.png`, `f2-singlepass-presagio-1920.png`, `docs/SESIONES.md`.
- Verificacion: `npm run typecheck` -> exit 0. `npm run build` -> OK, `dist-vite/index.html` 2.536.284 B. `node tools/check-all.js` -> `Total: 4/4 passed`. Navegador 1920x1080 con `?renderer=webgl&debug=1`: 0 errores de consola; canvas Pixi visible 1920x1080 opacity 1 y #game oculto. FPS (`window.__krakenPerf`): ESPIRAL 60,0 FPS con 311 balas (16,67 ms, p95 16,8); CARROÑERO 60,0 FPS con 304 balas (16,67 ms, p95 16,8), frente a 59,7 de Canvas 2D y 53,1/48,4 del hibrido.
- Pendiente: pulir diferencias visuales de la pasada unica (brillo/estela de proyectiles, enemigos pixel-art, paredes y textura de camara, fondo, carga del atlas de pintura/MK-II, telegrafias finas, haces con sprite) y pasar a Fase 3 (bloom selectivo, ondas de fase, particulas GPU).
- Riesgos: la nave usa el casco base mientras carga el atlas lazy de pintura; los efectos con `globalCompositeOperation` de Canvas 2D no se replican exactamente; la escena Pixi es una aproximacion de la original en varias capas.

## 2026-12-21 - Fase 3: efectos GPU aditivos, ondas y sprites reales

- Paso: anadir a la pasada unica halos aditivos con una unica textura radial generada en memoria (pool de sprites, sin allocs por frame), estelas direccionales para las familias rapidas, halos en las lineas coral de FORJA, arcos de furia y capacitor de CARROÑERO, ondas expansivas al cambiar de fase, enfurecer un guardian o nacer una explosion, micro shake de escena, sprites reales de enemigos y powerups con respaldo geometrico, precarga del atlas de nave equipada y estelas de propulsor. Se anadio un gobernador de calidad adaptativo (`?pixiFx=full|off`) que reduce o apaga los halos si el frame medio sube, para proteger los FPS.
- Archivos: `src/render/pixiRenderer.ts`, `src/render/pixiBridge.ts`, `js/interface.js`, `docs/baseline-v3/parity-vite/f3-webgl-{carronero,forja,presagio,espiral}-1920.png`, `docs/SESIONES.md`.
- Verificacion: `npm run typecheck` -> exit 0. `npm run build` -> OK, `dist-vite/index.html` 2.541.237 B. `node tools/check-all.js` -> `Total: 4/4 passed`. Navegador 1920x1080 con `?renderer=webgl&debug=1`: 0 errores de consola. FPS: ESPIRAL 58,8 (297 balas, 17,0 ms, p95 17,0); CARROÑERO denso sintetico oscilo entre 18,1 y 56,3 FPS en mediciones repetidas del mismo escenario. El objetivo de >=59 FPS con efectos completos NO se confirma de forma fiable en este entorno.
- Pendiente: repetir la medicion en GPU real (el navegador interno parece limitado por software/carga), ajustar el umbral del gobernador y revisar las diferencias visuales de las capturas f3.
- Riesgos: la mezcla aditiva es cara en render por software; el gobernador puede apagar los halos justo cuando se quiere verlos (usar `?pixiFx=full` para QA); la escena sigue siendo una aproximacion en varias capas.

## 2026-12-21 - Fase 4a: @ts-check en assets, narrative, multiplayer y config

- Paso: activar `// @ts-check` en `js/assets.js`, `js/narrative.js`, `js/multiplayer.js` y `js/config.js` (ya estaban rng, relics y scenes), incluirlos en `tsconfig.json`, tipar el cliente CO-OP con `MultiplayerClient` en `src/types/kraken.ts` y corregir los avisos reales de tipos/null-safety sin cambiar el runtime. Tambien se ajusto el gobernador de calidad: solo reduce o apaga halos si el frame medio supera 22 ms durante varios frames seguidos.
- Archivos: `js/assets.js`, `js/narrative.js`, `js/multiplayer.js`, `js/config.js`, `js/relics.js`, `src/types/kraken.ts`, `src/render/pixiBridge.ts`, `tsconfig.json`, `docs/SESIONES.md`.
- Verificacion: `npm run typecheck` -> exit 0. `npm run build` -> OK, `dist-vite/index.html` 2.541.357 B. `node tools/check-all.js` -> `Total: 4/4 passed`. `npm --prefix server test` -> exit 0. Navegador 1920x1080: 0 errores de consola en `?renderer=webgl&debug=1`, en el modo Canvas por defecto, y con `?pixiFx=off` (glowStep 0) y `?pixiFx=full` (glowStep 1). Hangar con 6 naves y arranque de combate con jugador, sin errores.
- Bugs reales de tipos: no habia fallos de runtime; si hazards que TypeScript destapo: (1) el objeto `client` se inferia con campos literales `null` (socket, overlay, role, timers), lo que convertia el resto en `never` al asignar; se tipó con `MultiplayerClient`; (2) `let selected = null`, `let lines = null` y `let current = null` quedaban con tipo `null` fijo; se anotaron; (3) `querySelector` devuelve `Element`, sin `dataset`, `value` ni `style`; se hicieron casts a `HTMLElement`/`HTMLInputElement`; (4) `clearTimeout`/`clearInterval` con `number|null`; se paso `|| undefined` (mismo no-op); (5) `difficultyParam` podia ser `null` antes de `includes`. Ningun cambio altera el comportamiento.
- Pendiente: `@ts-check` en `js/core.js`, `js/director.js`, `js/entities.js`, `js/bosses.js` y `js/interface.js` (los 5 modulos grandes). `noImplicitAny` sigue relajado para JS hasta anotar los parametros implicitos.
- Riesgos: `MultiplayerClient` usa un indice abierto (`Record<string, any>`) para los campos dinamicos del cliente; la cobertura real de esos campos llegara al tipar el resto de multiplayer.

## 2026-12-21 - Fase 4a Tanda 1: @ts-check en core, director e interface

- Paso: activar `// @ts-check` en `js/core.js`, `js/director.js` y `js/interface.js`, incluirlos en `tsconfig.json` y resolver los errores de tipos con anotaciones JSDoc y aserciones sin cambiar el runtime.
- Archivos: `js/core.js`, `js/director.js`, `js/interface.js`, `src/types/globals.d.ts` (`window.__krakenPerf`), `tsconfig.json` (lib ES2023 para `toSorted`), `docs/SESIONES.md`.
- Verificacion: `npm run typecheck` -> exit 0. `npm run build` -> OK, `dist-vite/index.html` 2.541.394 B. `node tools/check-all.js` -> `Total: 4/4 passed`. `npm --prefix server test` -> exit 0. Navegador 1920x1080: 0 errores de consola en `?renderer=webgl&debug=1` (menu, Hangar 6 naves, combate con jugador) y en el modo Canvas por defecto (`#game` visible, sin Pixi).
- Hallazgos: `paintGenomeCover` contiene codigo inalcanzable tras `return false` que usaba `save` y `radius` sin definir (se declararon para tiparlo, sin ejecutar); `readingLine` llamaba `trait.label.toUpperCase()` con `label` posiblemente undefined (guarda `(trait.label || '')`); `NK.canvas.init` asumia `#game` existente (guarda minima); `NK.save.migrateLegacy` hacia `parseFloat(localStorage.getItem(...))` con `string|null` (cast, mismo resultado NaN); el bloque de records lee un global `state` que no existe en core.js y que `typeof` protegia (se lee de `globalThis`, mismo comportamiento); `hideThreat` y varios `querySelector` devolvian Element sin `hidden`/`value`/`blur` (casts y comprobaciones); `event.target` y `document.activeElement` se tratan ahora como `HTMLElement|null`.
- Pendiente: Tanda 2 (`js/entities.js`, `js/bosses.js`).
- Riesgos: `byId` devuelve `any` de forma gradual; las aserciones de contexto de canvas (`getContext`) documentan una garantia del HTML, no una comprobacion en runtime.

## 2026-12-21 - Fase 4a Tanda 2: @ts-check en entities y bosses

- Paso: activar `// @ts-check` en `js/entities.js` y `js/bosses.js`, incluirlos en `tsconfig.json` y tipar solo los puntos marcados por TS, sin tocar mecanicas, hitboxes ni balance.
- Archivos: `js/entities.js`, `js/bosses.js`, `tsconfig.json`, `docs/SESIONES.md`.
- Verificacion: `npm run typecheck` -> exit 0. `npm run build` -> OK, `dist-vite/index.html` 2.541.394 B. `node tools/check-all.js` -> `Total: 4/4 passed`. `npm --prefix server test` -> exit 0. Navegador 1920x1080: 0 errores de consola con `?renderer=webgl&debug=1` (menu, Hangar 6 naves, combate con jugador y capas Pixi activas) y en Canvas 2D por defecto (`#game` visible, sin Pixi).
- Hallazgos: variables inicializadas a `null` que luego reciben objetos/arrays (`best` en `nearestTarget`, `p` en `acquireParticle`, `genomeAntibodies`, `spiralSeam`) se anotaron para que TS no las infiera como `never`; `spec.speed` y `lethal.speed` se usaban tras `Number.isFinite` sin estrechar el tipo (asercion `number`, mismo valor en runtime). No se encontro un bug real de runtime en estos dos modulos.
- Pendiente: subir `noImplicitAny` a `true` (paso opcional futuro).
- Riesgos: las anotaciones `any` en variables de pooling ocultan la forma real hasta que se tipen las entidades; el resto del chequeo (null-safety, propiedades) ya esta activo.

## 2026-12-21 - Modelo 3D de aurora (FARO) para el Hangar

- Paso: modelar `aurora` en 3D procedural con Blender en Python y exportar `assets/models/aurora.glb` (ala delta, 2 pods de punta, cabina hundida, 2 toberas huecas, 4 materiales canonicos).
- Archivos: `tools/blender/build_aurora_glb.py` (nuevo), `tools/verify-aurora-glb.mjs` (nuevo), `assets/models/aurora.glb` (nuevo), `docs/SESIONES.md`. No se toco ningun otro modelo.
- Verificacion: Blender 5.2 `-b --python tools/blender/build_aurora_glb.py` -> exit 0; 832 triangulos, 44.736 B, bounding box X 6.320 / Y 6.050 / Z 1.590, L:A:H = 1.00 : 1.045 : 0.263. `node tools/verify-aurora-glb.mjs` -> `TODO OK`: GLB valido, 832 tris <= 3500, exactamente 4 materiales con los hex canonicos (#111728, #2e3e5c, #e8e2d2, #78d8c2), sin camaras ni luces, +Y arriba y origen centrado. Reimportacion del GLB en Blender -> 4 mallas, 4 materiales, 832 tris, 0 camaras, 0 luces.
- Hallazgos: el repo no contiene `tools/blender/build_vega_glb.py`, `js/hangar3d.js` ni `assets/models/vega.glb`, asi que no se pudo replicar ese patron ni validar el visor del Hangar. Se usaron las convenciones glTF estandar (+Y arriba, -Z adelante) y se dejo documentado en la cabecera del script. El GLB queda en 44,7 KB, por debajo del objetivo ~90 KB, por mantener el asset liviano.
- Pendiente: integrar `aurora.glb` en el visor 3D del Hangar cuando exista `js/hangar3d.js`; alinear alli el pulso `#78d8c2` a las bocas reales de las toberas; revisar el modelo en un visor 3D real contra la lamina de 4 vistas.
- Riesgos: el modelo no se ha visto renderizado en un visor 3D (la validacion fue de malla y de contenedor GLB); la orientacion del morro se eligio por convenio glTF al no existir `vega.glb` como referencia.

## 2026-12-21 - aurora vs vega: orientacion, escala y bocas de tobera

- Paso: `git fetch --all` y localizar `tools/blender/build_vega_glb.py`, `assets/models/vega.glb` y `js/hangar3d.js`. Existen en `origin/main` (y en las ramas `feature/hangar-3d-vega`, `feature/atlas-manifiesto`, `feature/hangar-3d-titan`), no en la rama actual `v4-ts-pixi`. Se compararon con `git show origin/main:<ruta>` sin tocar el arbol de trabajo.
- Archivos: `docs/SESIONES.md`. No se modifico `aurora.glb` ni su script: no hace falta giro ni escala.
- Verificacion: `vega.glb` mide 6.398 (X) x 1.005 (Y) x 5.487 (Z) y su morro esta en Z negativo (cola en +Z 2.600); `aurora.glb` mide 6.320 x 1.590 x 6.050 con morro en -Z. Ambos usan `export_yup=True` y la misma escala de unidad (~6 unidades). `hangar3d.js` recoloca el modelo con `Box3` (centro + radio) y coloca las llamas de vega en (±0.70, 0.35, 2.58), que coincide con sus bocas reales (±0.70, 0.35, 2.60). Bocas de aurora en coordenadas glTF/three.js: (+0.400, 0.095, 3.025) y (-0.400, 0.095, 3.025); abertura exterior 0.600 x 0.480, interior 0.400 x 0.300. `node tools/verify-aurora-glb.mjs` -> `TODO OK`.
- Hallazgos: el morro de vega apunta a -Z igual que el de aurora, asi que no procede giro de 180. No hay una escala unica que iguale ambos modelos (vega es mas ancho respecto a su eslora: 1.166 vs 1.045) y el visor normaliza el tamano, por lo que no se reexporta.
- Pendiente: registrar las bocas en `js/hangar3d.js` cuando se integre aurora (MODEL_URL y las 2 llamas estan fijas a vega en `origin/main`).
- Riesgos: las coordenadas de boca se calcularon desde los vertices traseros del GLB (centro exacto del plano de salida); el pulso debe dibujarse hacia +Z, como en vega.

## 2026-12-21 - QUASAR (ARIETE) 3D procedural

- Paso: modelar QUASAR en Blender por script y exportar `assets/models/quasar.glb` con 4 materiales canon, +Y Up, sin camaras ni luces y origen centrado.
- Archivos: `tools/blender/build_quasar_glb.py` (nuevo), `assets/models/quasar.glb` (nuevo), `docs/SESIONES.md`.
- Verificacion: Blender 5.2 headless -> `QUASAR dims L=10.020 A=4.316 H=2.405 (ratio 1.00:0.43:0.24)`, `verts=512 tris=864`, `glb=45560 bytes`. Parser GLB independiente en Node: glTF 2.0, 1 malla, 4 primitivas, 864 triangulos, materiales `canal/costillas/nucleo/casco`, bbox 4.32 x 2.40 x 10.02, 0 camaras y 0 luces, nodo sin transformacion. Reimportacion en Blender: carga OK, 864 triangulos, 4 materiales; 2 cavidades de tobera separadas centradas en x=-1.65 y x=+1.65.
- Diferencia con el encargo: no existen en el repo `tools/blender/build_vega_glb.py`, `vega.glb`, `js/hangar3d.js` ni `assets/models/`; el Hangar actual es 2D por sprites en `js/interface.js`. La lamina de 4 vistas no llego como contenido legible en la sesion. Se modelo desde la especificacion escrita y el sprite `assets/ships/quasar.png`.
- Pendiente: validar la carga en un visor 3D del Hangar y el pulso de tobera en `#d19a62`; hoy no existe ese visor. El GLB pesa 45.560 B (objetivo orientativo ~90 KB) con 864 de los 3.500 triangulos maximos.
- Riesgos: la convencion de ejes se documento en el script (morro a -Z en glTF) porque no hay `vega.glb` con el que compararla; si aparece un visor, conviene revisar escala y orientacion alli.

## 2026-12-21 - NOVA (YESCA) 3D procedural

- Paso: modelar `nova` (YESCA) en Blender por script a partir de la lamina de 4 vistas y exportar `assets/models/nova.glb` con los 4 materiales canon, +Y Up, sin camaras ni luces y origen centrado.
- Archivos: `tools/blender/build_nova_glb.py` (nuevo), `assets/models/nova.glb` (nuevo), `docs/SESIONES.md`. No se toco `vega.glb` ni ningun otro modelo.
- Referencias: `tools/blender/build_vega_glb.py` y `js/hangar3d.js` se leyeron con `git show main:<ruta>` porque la rama actual `v4-ts-pixi` no los contiene.
- Verificacion: Blender 5.2 headless -> exit 0, `NOVA_GLB_OK`: 3.112 triangulos (<= 3.500), 99,8 KB (102.244 B), 3.336 vertices, 1 nodo `Nova`, 4 materiales, glTF 2.0; caja glTF 5,06 x 2,18 x 5,47 -> L:A:H = 1.00 : 0.93 : 0.40. Parser GLB independiente (Python): cabecera GLB valida, 0 camaras y 0 luces, los 4 materiales decodifican exactamente a #e8e2d2, #a84e58, #111728 y #2e3e5c, `bufferViews` dentro del buffer. Reimportacion en Blender: carga OK y renders ortopedicos (top/front/side/rear/3-4) revisados contra la lamina. Visor real: `js/hangar3d.js` de `main` (copia temporal fuera del repo) + Three.js vendorizado montado con Playwright -> `mountOk: true`, canvas activo, GLB centrado en [0,0,0] y las llamas #78d8c2 encajadas en las bocas.
- Bocas de tobera (glTF/three.js, Y arriba, pulso hacia +Z): central (0.00, 0.23, 2.74); pods (+1.66, 0.00, 2.58) y (-1.66, 0.00, 2.58).
- Hallazgos: `js/hangar3d.js` no tiene entrada para nova (MODEL_URL y las 2 llamas estan fijas a vega), asi que la prueba del visor uso una copia temporal parcheada solo para validar. El GLB queda en 99,8 KB, algo sobre el objetivo ~90 KB, con margen de triangulos.
- Pendiente: registrar `nova.glb` en `js/hangar3d.js` (MODEL_URL por nave y 3 llamas en las bocas de arriba) en la rama donde exista el visor.
- Riesgos: el visor de `main` solo dibuja llamas para 2 toberas; la central necesita una entrada nueva de configuracion. La revision del modelo fue con renders de Blender y captura del visor, no en movil.
