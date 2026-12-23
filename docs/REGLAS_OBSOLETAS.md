# Reglas y condiciones obsoletas - Eco: Protocolo Kraken

Fecha: 2026-11-27. Repositorio: `C:\dev\Kraken` (HEAD `acd5440` + WIP de Etapa B).
Encargo: reunir en un solo documento todas las reglas antiguas que imponen
condiciones ya obsoletas, citarlas literalmente y decir si todavia sirven.

## Criterio de veredicto

- **NO SIRVE**: la condicion fue sustituida por una decision posterior o es
  falsa frente al codigo real. No debe seguir guiando el trabajo.
- **SIRVE CON MATIZ**: el nucleo de la regla sigue vigente, pero un detalle
  (fecha, commit, cifra, ruta) ya no es correcto.
- **SIRVE**: regla vigente; se lista solo para que no se confunda con las
  obsoletas.
- **NO VERIFICADO**: no hay evidencia suficiente en este repositorio para
  declararla.

Metodo: lectura de `docs/*.md`, `AGENTS.md`, `README.md` y archivos de
configuracion; contraste con `js/config.js`, `js/core.js`, `js/director.js`,
`js/entities.js`, `js/bosses.js`, `tools/check-all.js` y salidas reales de
comandos. No se abrio `dist/*.html`.

---

# A. Reglas de canon y diseno que ya no sirven

| ID | Documento:linea | Condicion literal | Realidad | Veredicto |
|---|---|---|---|---|
| A1 | `docs/PLAN_REBALANCE_Y_DIFICULTADES.md:96` | "\| CERO \| **PROTOCOLO CERO** \| CERO (rehecho) \| 1 \| 1 \| 0,95 \| 1,05 \| 1,10 \| x2,50 \| 0,95 \|" | `config.js:226` -> `score: 3.00`; `AGENTS.md:11` y `ESTADO_ACTUAL.md:10` tambien dicen x3.00 | **NO SIRVE**. Multiplicador sustituido. |
| A2 | `docs/PLAN_REBALANCE_Y_DIFICULTADES.md:98` | "`DIFF_ORDER` pasa a `['contencion', 'cerco', 'cero']`." | `config.js:291` incluye cuatro claves: contencion, cerco, cero y `maximo` (ABISMO) | **NO SIRVE**. Quedo una dificultad corta. |
| A3 | `docs/PLAN_REBALANCE_Y_DIFICULTADES.md:115` | "El Protocolo Cero actual solo sube numeros (1 vida, score x2,5)." | Ya no es solo numeros: `relee:true` (`config.js:232`), anticuerpos (`233-234`), genoma y SELLO | **NO SIRVE**. |
| A4 | `docs/LORE_COMPLETO.txt:44` | "...con acceso conserva dos vidas, escudo maximo dos, rescate normal, **taller** y score x2.00. La capa extra de presion, la adaptacion y el balance fino se ajustaran en etapas posteriores." | `config.js:256-268` -> `abyss.noWorkshop: true`, `fullGenome: true`, `deniedZone`, `guardianAt 0.46`, `bossPressure 1.14`: la presion extra ya esta implementada | **NO SIRVE**. ABISMO no tiene Taller y la presion ya no esta pendiente. |
| A5 | `docs/PLAN_REBALANCE_Y_DIFICULTADES.md:107-109` | "CERO es el protocolo en el que la camara deja de tratar la intrusion como ruido y empieza a tratarla como **dato**." | Sigue siendo cierto como lore, pero el plan que lo acompana (x2,50, 3 dificultades) no | **SIRVE CON MATIZ** como lore; no como regla de balance. |
| A6 | `docs/RUTA_2.md:68` | "el diseno detallado del lado seguro se define CON EL USUARIO antes de implementar; el colapso normal del LEVIATAN debe verlo cualquiera que gane (las variantes terminales quedan como reto)." | `bosses.js:1160-1165,2072-2081` ya implementa carril seguro y SILENCIO; `qa-abyss` 30/30 | **SIRVE CON MATIZ**: la condicion de "definir antes" ya se cumplio. |

# B. Reglas de estado, proceso y QA que ya no sirven

| ID | Documento:linea | Condicion literal | Realidad | Veredicto |
|---|---|---|---|---|
| B1 | `docs/CONTEXTO_CLAUDE_2026-11-05.md:56` | "RUTA 2 (docs/RUTA_2.md) NO HA EMPEZADO: no hay rastro del Paso 1 en docs/SESIONES.md." | Pasos 2, 3, 4, 5 y 7 implementados; arneses `qa-reading`, `qa-antibodies`, `qa-edge`, `qa-roots`, `qa-eco-memory`, `qa-save-transfer`, `qa-abyss` | **NO SIRVE**. |
| B2 | `docs/CORE_BOSSES_PATTERN_AUDIT.md:10-13` | "> Condicion de parada: la ETAPA B (inspeccion del codigo definitivo, correcciones objetivas y QA completo) NO ha comenzado. El agente de ESPIRAL sigue trabajando en `C:\\dev\\Kraken` y sus cambios estan sin commitear. No se debe asumir que ha terminado por ausencia de actividad." | Hay 9 docs nuevos de Etapa B y 7 arneses; la Etapa B se esta ejecutando ahora | **NO SIRVE** como condicion de parada; si sirve como registro historico. |
| B3 | `docs/CORE_BOSSES_PATTERN_AUDIT.md:616` | "La Etapa A termina aqui. No se inicia la Etapa B hasta que el usuario confirme" | El usuario confirmo y pidio ampliarla | **NO SIRVE**. |
| B4 | `docs/CORE_BOSSES_PATTERN_AUDIT.md:493` | "Trabajar en `C:\\dev\\Kraken` solo tras confirmacion; no mezclar worktrees." | El propio documento trabaja en `C:\\dev\\Kraken`; el usuario confirmo la reauditoria alli | **SIRVE CON MATIZ**: la decision de trabajar en `C:\\dev\\Kraken` ya esta tomada; la advertencia de no mezclar worktrees sigue siendo util. |
| B5 | `docs/ESTADO_ACTUAL.md:51` | "node --check en los 8 modulos y node tools/check-all.js: 4/4 PASS (node-syntax, qa-scripts, git-diff-check, qa-refs)." | Salida real: `Total: 3/4 passed`, `FAIL qa-scripts` (qa-sprite-atlases, qa-taladro, qa-espiral) | **NO SIRVE**. |
| B6 | `docs/CONTEXTO_CLAUDE_2026-11-05.md:43` | "El arnes check-all.js pasa 4/4." | Igual que B5: 3/4 | **NO SIRVE**. |
| B7 | `docs/ESTADO_ACTUAL.md:3` | "Fecha: 2026-11-24. Commit de codigo de referencia: 1d3e180." | `git rev-parse --short HEAD` = `acd5440`, con 6 archivos modificados y 30+ sin trackear | **NO SIRVE** como referencia de commit. |
| B8 | `docs/HANDOFF_PRINCIPAL.md:59` | "**Git:** **sin commit**. Ultimo commit: `3b6ea90 chore: quita el sprite de prueba`." | HEAD = `acd5440` | **NO SIRVE**. |
| B9 | `docs/QA_REPORT.md:8-19` | "FASE: 5 - Accesibilidad y mando (casi cerrada; bugs de runtime detectados)" ... "`NK.input.isFiring()` usa `state` no definido; con autoFire=true lanza ReferenceError y rompe el update" ... "El gamepad pisa `state.keys` cada frame" ... "El boton tactil de FOCO sigue siendo hold" ... "`reduceMotion` solo anula shake; `state.flash` no se renderiza" | Fase 5 se cerro y vinieron Fase 7, Ruta 2 y Etapa B; `qa-gamepad.js` quedo fuera por obsoleto, y los demas items estan resueltos o irrelevante | **NO SIRVE** como estado; sirve como historial de bugs ya corregidos. |
| B10 | `docs/PROMPT_BEAM_FASE5_CONTINUACION.md:13-14` | "Completar Fase 5 (Accesibilidad y mando) y cerrarla con evidencia. Fase 3/4 ya esta cerrada y verificada: NO la rehagas. No empieces Fase 6 hasta que Fase 5 este cerrada" | Fase 5, 6 (omitida por decision) y 7 ya pasaron | **NO SIRVE** como secuencia. |
| B11 | `docs/PROMPT_BEAM_FASE5_BUGS.md:12` y `:201` | "No empieces Fase 6 hasta que estos bugs esten" / "No empieces Fase 6 hasta que no queden bloqueadores." | Igual que B10 | **NO SIRVE**. |
| B12 | `docs/CONTEXTO_CLAUDE_2026-11-05.md:54` | "Peso del HTML autonomo: 24.1 MB; objetivo < 8 MB via conversion a WebP (el usuario convierte las imagenes a mano; el agente solo actualiza referencias y build)." | `qa-refs`: HTML 8,92 MB (9.354.153 bytes), ya en WebP | **NO SIRVE** como peso objetivo; la conversion ya se hizo. |
| B13 | `docs/DECISIONES_AUTONOMAS.md:282` | "**HTML autonomo:** `Eco_Protocolo_Kraken.html` (24.1 MB) regenerado en commit `a7b8c4a`. NO COMITEADO." | `dist/Eco_Protocolo_Kraken_v3.0.0.html`, 8,92 MB, HEAD `acd5440` | **NO SIRVE**. |
| B14 | `docs/DECISIONES_AUTONOMAS.md:294` | "HTML 22.7 MB con 85 PNG generado desde feature/assets-inventory" | 8,92 MB y 175 imagenes incrustadas, 114 referenciadas en codigo | **NO SIRVE**. |
| B15 | `docs/CONTEXTO_CLAUDE_2026-11-05.md:33` | "...empaquetan Eco_Protocolo_Kraken.html, hoy 24.1 MB con 85 PNG en base64)... `node tools/check-all.js` es la puerta de salida de todo commit." | Nombre, peso y cantidad son viejos. La puerta de salida sigue siendo check-all, pero hoy da 3/4 | **SIRVE CON MATIZ**. |
| B16 | `docs/PHASE1_LECTURA_CRUZADA.md:14` | "El guardado actual es **version 8**, no 9. La version 9 es la propuesta de esta fase." | `core.js:153,399` -> `version: 14`; migracion en `core.js:291,362,374` | **NO SIRVE**. |
| B17 | `docs/TRANSICION_OTRO_AGENTE.txt:53` | "Llave principal: `navecitas.protocolo_kraken.save.v1` (localStorage; esquema version 8)." | La llave sigue igual; el esquema es v14 | **SIRVE CON MATIZ**. |
| B18 | `docs/QA_REPORT.md:79,84` y `ROADMAP_V3_1.md:52,118,368,472` (entre otros) | "Test: `tools/qa-campaign.html`, bloque \"Balance: documentacion vs codigo\"." / "Abrir http://127.0.0.1:8731/tools/qa-campaign.html" | `tools/qa-campaign.html` **si existe** (60.528 bytes, 24/10/2026). No es una referencia rota | **SIRVE CON MATIZ**: es un arnes historico de navegador; no sustituye a los 48 arneses Node. |
| B19 | `docs/AUDITORIA_E0_2026-11-05.md` referenciado en `docs/GUIA_SPRITES_FASE6.md:1`, `docs/PLAN_SELLO_GUARDIANES_MUSICA.md:1` y `docs/SESIONES.md` (version HEAD) | "> OBSOLETO 2026-11-05: ver docs/AUDITORIA_E0_2026-11-05.md (A10)" | `Test-Path docs\\AUDITORIA_E0_2026-11-05.md` = `False`: el documento referenciado no existe | **NO SIRVE** como puntero; los docs senalados quedan huerfanos. |
| B20 | `docs/ESTADO_ACTUAL.md:62-68` | "## 7. Pendiente (congelado por decision del usuario)" ... "- Estos puntos quedan congelados hasta que el usuario lo pida." | Sigue siendo una decision del usuario; solo se resolvio el punto de vinetas (`:64`) | **SIRVE** salvo el primer bullet, ya resuelto. |

# C. Reglas de recursos, sprites y build que ya no sirven

| ID | Documento:linea | Condicion literal | Realidad | Veredicto |
|---|---|---|---|---|
| C1 | `AGENTS.md:30` | "- tools/build-standalone.ps1: genera dist/Eco_Protocolo_Kraken_<hash>.html." | `tools/build-standalone.js:39` -> ``const fileName = `Eco_Protocolo_Kraken_v${version}.html` ``; hash/fecha van dentro de `NK.BUILD` | **NO SIRVE** en el nombre; si en la Idea de registrar hash. |
| C2 | `README.md:15` | "- Version autonoma para distribucion: `dist/Eco_Protocolo_Kraken_<hash>.html` (todo integrado en un unico archivo sin dependencias de red)." | Igual que C1 | **NO SIRVE**. |
| C3 | `README.md:22` | "- `dist/`: salida del HTML autonomo (`Eco_Protocolo_Kraken_<hash>.html`). Ignorada por git; se regenera con el build." | Nombre desactualizado; lo demas sigue cierto | **SIRVE CON MATIZ**. |
| C4 | `docs/INVENTARIO_RECURSOS.md:107` | "\| Jefes ABISMO (10) \| `boss-*-max.png` \| 4x4 frames \| Solo 50% implementados? \| ALTA \|" | 10 variantes `-max` estan integradas; `qa-refs` cuenta 114 recursos referenciados y todos existen | **NO SIRVE**. **CERRADO 2026-12-23**: las 10 hojas vigentes son `boss-*-max.webp` de 512x512 (grilla 4x4 de 128 px) y los `boss-*-max.png` duplicados se retiraron. |
| C5 | `docs/GUIA_SPRITES_FASE6.md:1` | "> OBSOLETO 2026-11-05: ver docs/AUDITORIA_E0_2026-11-05.md (A10)" | Marcador correcto, pero el destino no existe (B19). El contenido de la guia sigue intacto | **NO SIRVE** como regla activa; archivar. |
| C6 | `docs/PLAN_SELLO_GUARDIANES_MUSICA.md:1` | "> OBSOLETO 2026-11-05: ver docs/AUDITORIA_E0_2026-11-05.md (A10)" | Igual que C5 | **NO SIRVE** como regla activa; archivar. |
| C7 | `docs/PHASE1_LECTURA_CRUZADA.md:1` | "> OBSOLETO 2026-11-05: RELEE es solo de CERO (ver AGENTS.md)" | El marcador es correcto: `config.js:232` -> `relee:true` solo en cero; `qa-relee` 5/5 | **NO SIRVE** como regla; el contenido posterior si es util como historial. |
| C8 | `docs/ESTADO_ACTUAL.md:18` | "Nombre estable: dist/Eco_Protocolo_Kraken_v3.0.0.html (8,71 MB con los 114 sprites; se regenera tras cada cambio)." | El nombre es correcto; el peso real es 8,92 MB (9.354.153 bytes) y hay 175 imagenes incrustadas | **SIRVE CON MATIZ**. |
| C9 | `docs/ESTADO_ACTUAL.md:28` | "- assets/sprites/atlases: 114 sprites incrustados (85 base + 14 FX + 15 del WIP ya commiteado)." | 114 es el numero de recursos **referenciados en codigo**, no incrustados; hay 63 huerfanos y 175 base64 en el HTML | **NO SIRVE** tal como esta escrita. |
| C10 | `docs/ESTADO_ACTUAL.md:19` | "El nombre NO lleva hash: version, fecha, hash y flag PRUEBA/LIMPIO quedan dentro del HTML en NK.BUILD y se imprimen al construir." | Verificado en `tools/build-standalone.js:34-40` y `scratch/build-carronero-temp.js:139` | **SIRVE**. |
| C11 | `SPRITE_ATLAS_INTEGRATION_REPORT.md:1-5` (raiz) | "Estado: INTEGRACION COMPLETA Y VERIFICADA. Sin commits ni push. Sin regresion." y "Aqui se registraron los cinco atlas" (`:27`) | `universalAtlases`, `spriteAtlasImage`, `drawUniversalAtlasCell` y `UNIVERSAL_ATLAS_GRIDS` tienen 0 coincidencias en `js/`; `git log --all -S'universalAtlases'` no devuelve nada; 3 arneses mueren por ello | **NO SIRVE**. Es la afirmacion mas grave de este listado. |
| C12 | `docs/SPRITE_ATLAS_CELL_MANIFEST.md:5-6` | "Las columnas \"consumidor posible\" son PROPUESTAS documentales: NO se implementaron mecanicas M1-M14. Las familias A-J se usan solo en el visualizador temporal..." | Coincide con el codigo: los atlas existen pero no tienen consumidor en `js/` | **SIRVE**. No confundir con C11. |
| C13 | `docs/GUIA_SPRITES_FASE6.md:33-34` | "El combate las usa solo cuando la dificultad es `maximo` y el logro `maximo_anatomia` esta obtenido" y "Las variantes siguen exigiendo `maximo_anatomia`." | `js/interface.js:975-979` las activa siempre en ABISMO (decision del 2026-10-27, registrada en `ESTADO_ACTUAL.md`) | **NO SIRVE**. **CERRADO 2026-12-23**: no hay gating por `maximo_anatomia`; ABISMO usa su variante terminal. |
| C14 | `docs/DIRECCION_VISUAL_Y_BESTIARIO.md:138` | "El panel interior de logros, las recompensas, el esqueleto jugable de PROTOCOLO ABISMO y su capa de presion/adaptacion ya estan implementados; quedan el balance fino y la QA de combate." | La capa de presion ya esta en `config.js:256-277`; lo que queda es QA manual y decision de balance, no implementacion | **SIRVE CON MATIZ**. |
| C15 | `docs/PROPUESTA_LOGROS_PROTOCOLO_MAXIMO.md:3` | "...el balance fino y la QA de combate siguen pendientes" | Sigue siendo cierto en parte (QA manual pendiente), pero el tono de "propuesta" ya paso a implementacion | **SIRVE CON MATIZ**. |

# D. Condiciones de Etapa B que ya no coinciden con el motor

Estas no son "reglas viejas" por fecha, sino afirmaciones de estado que el
codigo actual desmiente. Se incluyen porque condicionan el trabajo posterior.

| ID | Documento:linea | Condicion literal | Realidad | Veredicto |
|---|---|---|---|---|
| D1 | `docs/CORE_BOSSES_PATTERN_AUDIT.md:453` | "\| X8 \| No tocar `SAVE_VERSION`, canon ni HTML oficial \| `AGENTS.md`; encargo \| `git diff` y revision \| PENDIENTE \|" | Sigue siendo una restriccion valida; lo obsoleto es el estado "PENDIENTE" | **SIRVE CON MATIZ**. |
| D2 | `docs/ESPIRAL_CORREDOR_12_5.md:37-42` | "- js/bosses.js: bloque M4 reescrito (seamParams, seamRef, seamPhaseAt, seamCenterAt, seamHalfAt, makeSeam, initSeam, seamGeometry, updateSeam, emitSeamCurtains) ... - tools/qa-espiral.js: arnes reescrito, 26 pruebas." | `seamGeometry`/`updateSeam`/`drawSpiralSeam` tienen 0 coincidencias en `js/`; `spiralSeam` solo aparece en 3 resets de `director.js`; `qa-espiral` falla en setup | **NO SIRVE**. |
| D3 | `TALADRO_IMPLEMENTATION_REPORT.md:14-25` (raiz) | "`js/bosses.js` / `fireBeam` ... `hazardAllowsStrip` + `hazardAllowsStripAt`; `beam.scarSpawned` y `stripRef`" y "`js/entities.js` / `spawnShards`, `destroyRock`, `damageRock`, `blastRocks`, `updateBossRocks` \| HP, temporizador, estado critico ... esquirlas con gracia 0.18 s" | `bossScars` solo en 3 resets de `director.js` (`184,508,1072`); `hazardAllowsStrip` si existe (4 usos), pero `hazardAllowsStripAt`, `scarSpawned`, `stripRef`, `damageRock` y `spawnShards` tienen 0 coincidencias en `js/`; `qa-taladro` falla en setup | **NO SIRVE** (M1/M2 incompletos). |
| D4 | `docs/ESPIRAL_PLAYTEST_REDESIGN.md:9-11` | "**No se intenta defender la implementacion porque los QA pasen.** Las pruebas automaticas solo demuestran que el codigo hace lo que se escribio, no que la experiencia sea buena." | Principio sigue vigente y es especialmente relevante ahora que 6 de 7 arneses de Etapa B fallan | **SIRVE**. |
| D5 | `docs/CARRONERO_IMPLEMENTATION_REPORT.md:1-6` | "Estado: Correccion completada, QA 20/20, compilacion temporal observada en navegador. Pendiente: prueba manual del usuario (NO realizada en esta fase)." | `qa-carronero` 20/20 verificado; el `git diff` de `bosses.js` confirma el capacitor | **SIRVE**. |
| D6 | `docs/CARRONERO_IMPLEMENTATION_REPORT.md:174` | "(3,0.0, hash acd5440+dirty, 121 sprites incrustados)" | `qa-refs` cuenta 175 base64 y 114 referenciados; el hash es correcto | **SIRVE CON MATIZ**. |

# E. Reglas que SI siguen vigentes (no eliminar por parecer viejas)

- `AGENTS.md:11-17` canon: CERO x3.00 y RELEE solo ahi; ABISMO 2 vidas/2
  escudos, rescate 160, records separados; SELLO roto por el primer impacto.
  Contrastado con `config.js:215-268` y `AGENTS.md:69-70`.
- `AGENTS.md:9` "Contenido congelado: no agregues dificultades, skins, logros
  ni jefes nuevos." Salvo la excepcion registrada en `ESTADO_ACTUAL.md:12`
  (Nodo 0, parasito y libreas, autorizada por el usuario).
- `AGENTS.md:15` offline, sin dependencias; `AGENTS.md:16` texto ASCII.
- `AGENTS.md:46` "Nunca toques proyecto/ (espejo manual) salvo que el paso lo
  pida." Sigue vigente.
- `docs/PHASE1_LECTURA_CRUZADA.md:49` "- No tocar `NK.RESCUE_COST` (160) ni
  `NK.DIFFICULTIES.cero.score` (3.00)." Sigue vigente y coincide con el canon.
- `docs/HANDOFF_PRINCIPAL.md:165-166` "No commit. Mantener todo sin commitear
  salvo pedido explicito" y "No tocar los cambios previos del original".
  Sigue vigente en esta sesion (no se hicieron commits).
- `docs/godot-traspaso/README.md:7` "Regla de oro: el juego canico sigue siendo
  el HTML autonomo de la raiz. Esta carpeta es un experimento paralelo. No se
  reemplaza nada hasta que el usuario lo diga explicitamente." Sigue vigente.

---

# F. Hallazgos adicionales del contraste cruzado

Evidencia base ejecutada en esta sesion: `HEAD=acd5440`, rama
`feature/colmena-redesign`, `git status` = 43 entradas (7 modificadas + 36 sin
seguimiento); `node tools/check-all.js` = `Total: 3/4 passed` con
`FAIL qa-scripts`; `qa-refs` = 114 referencias, 175 recursos base64, HTML
`Eco_Protocolo_Kraken_v3.0.0.html` de 8,92 MB (9.354.153 bytes) fechado 24/11;
`tools/qa-campaign.html` existe y esta versionado (60.528 bytes, 1.221 lineas);
`landing/` y `proyecto/` no existen; ningun puerto 8000/8731/8732/8733/8765
esta escuchando.

| ID | Documento:linea | Condicion literal | Realidad | Veredicto |
|---|---|---|---|---|
| F01 | `README.md:6` | "**ECO** es la IA de la nave que reconstruye al piloto tras cada caida." | Canon `AGENTS.md:3,8`: "ECO es una reimpresion incompleta del piloto, no una asistente" | **NO SIRVE**: contradice el canon. |
| F02 | `docs/CONTEXTO_CLAUDE_2026-11-05.md:2` | "Fecha: 2026-11-05. HEAD: baab8ac ..." | HEAD `acd5440` | **NO SIRVE** como HEAD. |
| F03 | `CONTEXTO_CLAUDE:36` | "landing/: pagina web de publicacion, SIN comitear (no es parte del juego). Hay que decidir que hacer con ella." | `landing/` no existe | **NO SIRVE**. |
| F04 | `CONTEXTO_CLAUDE:82` | "SESIONES.md (...) 36 KB, la fibra del proyecto." | `docs/SESIONES.md` = 5.368 bytes; `-1265` lineas en el WIP | **NO SIRVE**. |
| F05 | `CONTEXTO_CLAUDE:115` | "No propongas avanzar identidad (PASO 2-4, PASO 7) antes de tener la partida basica verificada por un humano." | Pasos 2-4 y 7 implementados (`AGENTS.md:68`) | **NO SIRVE**. |
| F06 | `CONTEXTO_CLAUDE:51` | "El HTML autonomo jugable no es la ultima version del repo: hay que regenerar y recargar sin cache." | `dist/` del 24/11, WIP posterior | **SIRVE**. |
| F07 | `docs/QA_REPORT.md:15` | "BUILD: Eco_Protocolo_Kraken.html regenerado; sin recursos externos" | Nombre real `v3.0.0.html` | **NO SIRVE**. |
| F08 | `QA_REPORT:16` | "PROYECTO/: sincronizado; hashes raiz = proyecto/js/ (7/7)" | `proyecto/` no existe | **NO SIRVE**. |
| F09 | `QA_REPORT:162` | "BUILD AUTONOMO: Eco_Protocolo_Kraken.html regenerado (11.781 KB)" | 9.354.153 bytes (8,92 MB) | **NO SIRVE**. |
| F10 | `QA_REPORT:220-226` | "- [ ] Ajustes persisten y migran. ... - [ ] Pausa al perder foco." | Fase 5 cerrada; bugs corregidos (`core.js:2454-2456,2504-2513`) | **NO SIRVE** como pendiente. |
| F11 | `QA_REPORT:47,98,121,158,184,274` | "SEEDS PROBADAS: pendiente (424242, 1, 999999)" / "- [ ] Campaña completa con 424242, 1 y 999999." | Sigue pendiente (`AGENTS.md:67-68`, `VISION_RETOMA:20`) | **SIRVE**. |
| F12 | `docs/ROADMAP_V3_1.md:34` | "`proyecto/` es una copia de entrega; se sincroniza después de cada cambio." | No existe; `AGENTS.md:46` prohíbe tocarlo | **NO SIRVE**. |
| F13 | `ROADMAP_V3_1:40,398` | "No commitear sin autorización del usuario." | `AGENTS.md:4` exige commit por paso; la orden concreta de esta tarea vuelve a prohibir commits | **SIRVE CON MATIZ**: regla contextual, no global. |
| F14 | `ROADMAP_V3_1:389` | "Crear un worktree o rama de trabajo. No trabajar sobre la copia principal si hay cambios sin commitear." | Todo el trabajo real ocurre en `C:\dev\Kraken` con 43 entradas WIP | **NO SIRVE**. |
| F15 | `ROADMAP_V3_1:363-374` | "5. Regenerar `Eco_Protocolo_Kraken.html`. 6. Sincronizar `proyecto/`." | build con otro nombre; espejo inexistente | **NO SIRVE**. |
| F16 | `docs/HANDOFF_PRINCIPAL.md:23-28` | "Original / entrega: `C:\Users\...\Navecitas_Protocolo_Kraken - copia`" / "El original es la fuente de verdad." | Repo real `C:\dev\Kraken` | **NO SIRVE**. |
| F17 | `HANDOFF_PRINCIPAL:25-26,122,131` | "Servidor de la original: `http://127.0.0.1:8733/`" / "Servidor de la copia: `http://127.0.0.1:8732/`" | Ningun puerto escucha; `ESTADO_ACTUAL:17` usa 8000 | **SIRVE CON MATIZ** como历史. |
| F18 | `HANDOFF_PRINCIPAL:61` | "**No limpiar, no resetear, no hacer `git add` ni `git commit`.**" | Coincide con la orden actual de no commitear; contradice `AGENTS.md:4` | **SIRVE CON MATIZ**. |
| F19 | `HANDOFF_PRINCIPAL:133-141` | "### 6.3 Build y sync (solo en la original)" / "No copiar el standalone ni el `proyecto/` de la copia de trabajo" | `proyecto/` no existe | **NO SIRVE**. |
| F20 | `HANDOFF_PRINCIPAL:145` | "`Eco_Protocolo_Kraken.html` existe, pesa ~12 MB y no tiene `<script src=...>`" | 8,92 MB y nombre `v3.0.0.html` | **NO SIRVE**. |
| F21 | `docs/RELEVO_ARTE_ACTUAL_2026-10-24.md:23` | "El PNG incrustado en el HTML autonomo coincide byte por byte con `assets/sprites/atlases/ships.png`." | El build incrusta WebP (175 recursos base64) | **NO SIRVE**. |
| F22 | `RELEVO_ARTE:39` | "El antiguo `docs/HANDOFF_PRINCIPAL.md` conserva una instantanea fechada 2026-10-23 y contiene detalles que pueden estar obsoletos." | Confirmado por F16-F20 | **SIRVE**. |
| F23 | `docs/TRASPASO_ESTADO_ACTUAL_2026-10-20.md:61` | "`proyecto/` mantiene una copia de módulos/documentación para traspasos." | No existe | **NO SIRVE**. |
| F24 | `TRASPASO:62` | "El HTML actualizado ronda 4,65 MB, incluye diez atlas y no necesita conexión a internet." | 8,92 MB | **NO SIRVE**. |
| F25 | `TRASPASO:74` | "1. Reproducir y corregir el bloqueo al aparecer VIGÍA." | Incidencia cerrada (`interface.js:10 const U = NK.utils`) | **NO SIRVE**. |
| F26 | `TRASPASO:15` | "Protocolo Cero: una vida, escudo máximo de uno, sin vidas extra, TITÁN sin escudo inicial, puntuación ×3.00 y récord separado." | Coincide canon | **SIRVE**. |
| F27 | `docs/REGISTRO_SESIONES.md:3` | "No cerrar Fase 5 ni iniciar Paso 3 hasta completar esa validacion." | Fase 5 cerrada y Paso 3 implementado | **NO SIRVE**. |
| F28 | `REGISTRO_SESIONES:27-34` | "Sin commit por preferencia previa del usuario; detenerse aqui." | Sustituido por `SESIONES.md` y por commits hasta `acd5440` | **NO SIRVE**. |
| F29 | `docs/RESUMEN_PROYECTO_PARA_CLAUDE.md:3,5` | "Fecha: 2026-10-24" / "Ruta: C:/Users/ANDRES ESTEBAN/OneDrive/... - copia" | 2026-11-27 y `C:\dev\Kraken` | **NO SIRVE**. |
| F30 | `RESUMEN_PROYECTO:187` | "Standalone: 7 scripts inline, 52 PNG en data URI, sin rutas locales." | 175 recursos base64 | **NO SIRVE**. |
| F31 | `RESUMEN_PROYECTO:143` | "Los jefes se desplazan un 20 % mas lento en todos los modos para mejorar legibilidad y punteria." | `bosses.js:1978-1980` usa `move.speed * 0.8` | **SIRVE**. |
| F32 | `docs/PROMPT_CLAUDE_ANALISIS.md:3` | "Lee primero el archivo `docs/RESUMEN_PROYECTO_PARA_CLAUDE.md`. Ese archivo es el resumen del proyecto y de todo lo implementado hasta ahora." | El propio `CONTEXTO_CLAUDE:84` lo llama desactualizado | **NO SIRVE**. |
| F33 | `PROMPT_CLAUDE_ANALISIS:25,32` | "No asumas que el resumen es correcto; verificalo contra el codigo si hace falta." / "Mantén el canon: sin backend, sin red, sin dependencias, sin frameworks, HTML autonomo." | Coinciden `AGENTS.md:15` y el codigo | **SIRVE**. |
| F34 | `docs/PROMPT_BEAM_FASE5_BUGS.md:3,7` | "Usar en una sesion nueva, en la carpeta original, con `opencode/beam-free` variante `high`" y ruta OneDrive | Modelo actual `hy4-flash Free`; repo `C:\dev\Kraken` | **NO SIRVE**. |
| F35 | `PROMPT_BEAM_*:26-35` (BUGS) | "Harness: 49 OK - 0 fallos - 0 avisos" / "Standalone Eco_Protocolo_Kraken.html: 12.078.534 bytes" / "ultimo commit 3b6ea90" / "Auto-fire esta roto" | 3/4, 8,92 MB, HEAD `acd5440`, `isFiring` corregido | **NO SIRVE**. |
| F36 | `PROMPT_BEAM_*:136,140` + `DEUDA:147,150` + `CONTINUACION:117,119` | "Build standalone y sync_proyecto.py; 0 recursos externos; hashes 7/7." / "No editar a mano Eco_Protocolo_Kraken.html ni proyecto/: usar los scripts." | `proyecto/` no existe; el principio de no editar el HTML generado sigue vigente | **SIRVE CON MATIZ**. |
| F37 | `docs/CORE_BOSSES_PATTERN_AUDIT.md:43` | "34 entradas: 7 modificadas + 27 sin seguimiento." | 43 entradas: 7 modificadas + 36 sin seguimiento | **NO SIRVE**. |
| F38 | `CORE_BOSSES_PATTERN_AUDIT:46` | "`git diff --stat` en `C:\dev\Kraken`: 7 archivos, 922 inserciones y 134 borrados." | `7 files changed, 383 insertions(+), 1265 deletions(-)` | **NO SIRVE**. |
| F39 | `CORE_BOSSES_PATTERN_AUDIT:471-472` | "`qa-taladro 29/29`, `qa-boss-economy 28/28`, `qa-sprite-atlases 11/11`, `check-all 4/4`" | El propio doc:478 lo declara historial; hoy esos arneses fallan y check-all da 3/4 | **NO SIRVE** como estado actual. |
| F40 | `CORE_BOSSES_PATTERN_AUDIT:603` | "no se ha jugado una campana completa con el codigo actual" | Sigue pendiente | **SIRVE**. |
| F41 | `docs/ESPIRAL_IMPLEMENTATION_REPORT.md:113`, `ESPIRAL_COSTURA_IMPLEMENTATION_REPORT.md:141`, `ESPIRAL_CORREDOR_12_5.md:50-51` | "node tools/check-all.js exit=0 \| Total: 4/4 passed" | Salidas fechadas 26/11; hoy 3/4 | **SIRVE CON MATIZ** como历史. |
| F42 | `ESPIRAL_DESIGN_AUDIT.md:42` | "`docs/SESIONES.md` (historial de diseno e implementacion de VIGIA, COLMENA y TALADRO)." | `CORE_BOSSES_PATTERN_AUDIT:489` dice lo contrario; SESIONES actual 5.368 bytes | **NO SIRVE**. |
| F43 | `docs/VISION_RETOMA.md:18` | "La Ruta 2 ya esta construida ... El Paso 8 (audio) es opcional y no esta hecho." | Commits `4f1d16e` y `6896450` cierran el Paso 8 | **NO SIRVE**. |
| F44 | `VISION_RETOMA:20` | "Nadie ha cerrado CONTENCION, CERCO, CERO ni ABISMO con este codigo." | Sigue pendiente (`AGENTS.md:67-68`) | **SIRVE**. |
| F45 | `VISION_RETOMA:107,110` | "`tools/check-all.js` (4/4)" | check-all hoy 3/4; `qa-pressure` 53/53 y `qa-waves` 7/7 siguen en verde | **SIRVE CON MATIZ**. |
| F46 | `README.md:25,26` | "`landing/`: web de presentacion independiente del juego" / "`legacy/` y `proyecto/`: material historico." | Ninguno de los tres directorios existe | **NO SIRVE**. |
| F47 | `README.md:30,42` | "servirlo con `python -m http.server 8731`" | Sugerencia no canon; hoy no hay servidor y `ESTADO_ACTUAL:17` usa 8000 | **SIRVE CON MATIZ**. |
| F48 | `AGENTS.md:67` | "Fase 7 (QA final sin conexion) en progreso. Nunca se ha jugado una campana completa de CERO ni de ABISMO..." | `CONTEXTO_CLAUDE:43` daba Fase 7 cerrada; `ESTADO_ACTUAL:66` la deja pendiente. La campana sigue sin jugarse | **SIRVE CON MATIZ**. |
| F49 | `AGENTS.md:68` | "Paso actual de la Ruta 2 (estado 2026-11-07) ... Paso 6 ... queda omitido por decision del usuario." | Fecha desactualizada; contenido confirmado por `VISION_RETOMA:11` | **SIRVE CON MATIZ**. |
| F50 | `docs/CARRONERO_IMPLEMENTATION_REPORT.md:158` | "check-all \| 3/4 (node-syntax PASS, git-diff PASS, qa-refs PASS, qa-scripts FAIL) \| 1 \| Fallo por 3 arneses preexistentes" | Coincide exactamente con la salida real de hoy | **SIRVE**. |
| F51 | `docs/ESPECIFICACION_RECURSOS.md:21` | "1. **Atlas PNG** en `assets/sprites/atlases/*.png` (base64 en HTML autonomo)" | El build incrusta WebP; `README.md:20` "Cada PNG conserva un `.webp` hermano y el build incrusta el WebP"; 175 recursos base64 | **NO SIRVE** como formato incrustado. |
| F52 | `docs/ESPECIFICACION_RECURSOS.md:143` | "\| Sprites \| PNG \| Transparente, cuantizado paleta 16 colores (base) + por jefe, nearest neighbor, multiplo 16px \|" | Formato de entrega es WebP lossless; los PNG son fuente, no lo que se incrusta | **SIRVE CON MATIZ** como fuente; no como formato de build. |

---

# G. Reglas de recursos, audio y build (escaneo final)

Evidencia adicional ejecutada: 83 atlas WebP y 52 PNG en `assets/sprites/atlases`;
11 variantes `boss-*-max.webp`; `SPRITE_FILES` tiene 79 referencias (75 a
`/atlases/`); `universalAtlases`, `spriteAtlasImage`, `drawUniversalAtlasCell` y
`UNIVERSAL_ATLAS_GRIDS` = **0 coincidencias** en `js/`, y `git log --all -S`
tampoco las encuentra; `assets/portada.jpg -> False`, `portada.webp -> True`;
`assets/sprites/proposals`, `legacy/`, `proyecto/` y
`nuevos sprits por lotes/` -> `False`; `MUSIC_SCENES` = 19 escenas
(`core.js:976-1158`); `NK.WORLD_SCALE = 1` (`config.js:15`).

| ID | Documento:linea | Condicion literal | Realidad | Veredicto |
|---|---|---|---|---|
| G01 | `sync_proyecto.py:17` | "Copy-Item 'assets/sprites/atlases/*.png' 'proyecto/assets/sprites/atlases/' -Force" | El espejo recibiria solo PNG; el runtime y ambos builds usan WebP. Ademas `proyecto/` no existe | **NO SIRVE**. |
| G02 | `sync_proyecto.py:24-25` | "if (Test-Path 'assets/portada.jpg') { Copy-Item 'assets/portada.jpg' ... }" | `portada.jpg` no existe; la portada real es `portada.webp` + 3 capas WebP | **NO SIRVE**: la portada nunca se sincroniza. |
| G03 | `sync_proyecto.py:6-9` | "proyecto/assets/sprites/source" ... "proyecto/assets/sprites/atlases" | Crea directorios en un espejo inexistente, en tension con `AGENTS.md:46` | **NO SIRVE** como operacion activa. |
| G04 | `README.md:21` | "`assets/sprites/source|proposals|frames`: arte fuente, propuestas y fotogramas de trabajo." | `frames` existe; `proposals` no | **SIRVE CON MATIZ**. |
| G05 | `README.md:27` | "`nuevos sprits por lotes/`: arte crudo por lotes (ignorado por git)." | Directorio inexistente | **NO SIRVE**. |
| G06 | `tools/build-standalone.js:77-79`, `.ps1:66-68` | "Falta uno o más atlas; se esperaban diez hojas locales." | 83 WebP / 75 referencias de atlas; la cifra "diez" es historica (el umbral sigue pasando) | **SIRVE CON MATIZ**. |
| G07 | `docs/INVENTARIO_RECURSOS.md:3-4` | "**Fecha:** 2026-10-26" / "**Commit base:** f380ea8" | HEAD `acd5440` | **NO SIRVE** como referencia de estado. |
| G08 | `INVENTARIO_RECURSOS:91` | "### Estado actual: Sprites en atlas PNG (base64 en HTML autonomo)" | Runtime y build usan WebP | **NO SIRVE**. |
| G09 | `INVENTARIO_RECURSOS:92` | "- **Atlas cargados:** 48 atlases en `interface.js:23-68`" | 79 referencias, bloque `25-105` | **NO SIRVE**. |
| G10 | `INVENTARIO_RECURSOS:102` | "\| Naves (6) \| `ships.png` \| 3x3 frames 160x160 \| OK \| BAJA \|" | `ships.webp`, grilla 3x2 (`interface.js:521,972`) | **NO SIRVE**. |
| G11 | `INVENTARIO_RECURSOS:105,157` | "\| Guardianes (6) \| `guardian-*.png` \| 4x1 frames (no 4x4) \|" / "Estandarizar a 4x4 o documentar" | `interface.js:247,860,882` dibujan 4x4. Queda un comentario rezagado en `interface.js:243` ("tira de 4 x 1") | **NO SIRVE**; deuda en el propio codigo. |
| G12 | `INVENTARIO_RECURSOS:113` | "\| Logros \| `achievement-icons.png` \| ? \| Verificar 12+ iconos \|" | `achievement-icons.webp` y 16 insignias | **SIRVE CON MATIZ**. |
| G13 | `INVENTARIO_RECURSOS:114` | "\| Portada/Cicatrices \| `cover-scars.png`, `cover-routes.png`, `cover-memory.png`, `cover-cero.png` \|" | `interface.js:101-104` usa `.webp` | **NO SIRVE** en el formato. |
| G14 | `INVENTARIO_RECURSOS:120-136,170-184` | "Sprite corazon/piloto 12x12px ... **ALTA**" / "Esquiva/Dash ... Sintetizado ... **CRITICO** ... FALTA" | Existen `ui/life.webp`, `ui/dodge.webp`, `ui/focus.webp`, `buttons/touch-*.webp`, `effects/dash.webp`, `effects/graze.webp`, `effects/emp.webp`, `effects/purge.webp` | **NO SIRVE** como lista de pendientes. |
| G15 | `INVENTARIO_RECURSOS:158` | "\| Jefes ABISMO \| Solo algunos tienen `-max` atlas \| Completar 10 jefes ABISMO \|" | 11 variantes `-max.webp` y 11 claves en `MAX_BOSS_ATLAS_KEYS` (`interface.js:971`) | **NO SIRVE**. |
| G16 | `INVENTARIO_RECURSOS:159` | "\| Naves \| 3 frames animacion (0,1,2) - frame 2 rara vez usado \|" | Hoja 3x2 estatica, `SHIP_ATLAS_INDEX` 0-5 | **NO SIRVE**. |
| G17 | `INVENTARIO_RECURSOS:279` | "- Base64 embebido en HTML autonomo (24MB)" | 9.354.153 bytes (8,92 MB) | **NO SIRVE**. |
| G18 | `INVENTARIO_RECURSOS:292-298` | "- **Sprites:** ~300 KB (PNG cuantizado paleta 16 colores, nearest neighbor)" | Formato de entrega WebP; PNG es solo fuente/respaldo | **SIRVE CON MATIZ** en la paleta, no en el formato. |
| G19 | `docs/ESPECIFICACION_RECURSOS.md:27` | "**Excepcion:** Guardianes son 4x1 (ver `interface.js:118`)" | 4x4 en `interface.js:247,860,882` | **NO SIRVE**. |
| G20 | `ESPECIFICACION_RECURSOS:24-25` | "4. **Lazy load** para `ship-skins` y `*-max` (jefes ABISMO)" | `LAZY_SPRITE_ATLASES` (`interface.js:216`) incluye ademas `boss-*`, `fx-*`, `ui-*` | **SIRVE CON MATIZ**. |
| G21 | `ESPECIFICACION_RECURSOS:189` | "\| Jefes ABISMO (completar) \| ~150 KB \| 5 atlas x 30KB \|" | 11 variantes integradas | **NO SIRVE**. |
| G22 | `ESPECIFICACION_RECURSOS:272` | "img.src = `assets/sprites/atlases/${key}.png`;" | `SPRITE_FILES` usa `.webp` | **NO SIRVE**. |
| G23 | `ESPECIFICACION_RECURSOS:281-284` | "- Embebe `assets/sprites/atlases/*.png` como base64 en HTML" / "Verifica peso total < 500 KB sprites" | El build incrusta WebP; el HTML completo pesa 9,35 MB | **NO SIRVE**. |
| G24 | `ESPECIFICACION_RECURSOS:286` | "### `tools/process-assets.js` (nuevo)" | El fichero ya existe y no es nuevo | **SIRVE CON MATIZ**. |
| G25 | `ESPECIFICACION_RECURSOS:294` | "// 5. Genera atlas 4x4 (o 4x1 guardianes)" | Guardianes 4x4 | **NO SIRVE**. |
| G26 | `docs/GUIA_SPRITES_FASE6.md:9` | "`js/interface.js` compone la portada con Canvas y PNG locales. La imagen base `assets/portada.jpg` no se modifica." | `portada.jpg` no existe; `portada.webp` + capas WebP | **NO SIRVE**. |
| G27 | `GUIA_SPRITES_FASE6:47` | "- `Eco_Protocolo_Kraken.html`: version autonoma regenerada desde los modulos." | `dist/Eco_Protocolo_Kraken_v3.0.0.html` | **NO SIRVE**. |
| G28 | `docs/PLAN_SELLO_GUARDIANES_MUSICA.md:20` | "`fireCalibration` elige con `Math.random()` que lineas disparan." | `bosses.js:1475-1490`: "Sin azar: el ciclo ... es fijo por jefe"; fallback `NK.rng.random()` | **NO SIRVE**. |
| G29 | `PLAN_SELLO...:52` | "Modificador explicito, disponible en **Protocolo Cero** y en **DESCARGA PURGADA**." | No hay `NK.SEAL_MODES` ni `state.sealed`; hay `state.sealBroken` y `NK.CHAIN_TIERS.purgada` como cosas distintas | **NO SIRVE** en la forma. |
| G30 | `PLAN_SELLO...:56` | "- Un **impacto rompe el sello**: la incursion termina en el acto." | Canon `AGENTS.md:17`: "el juego sigue con las reglas normales"; `sealBroken` solo penaliza el grado | **NO SIRVE**: contradice el canon. |
| G31 | `PLAN_SELLO...:59` | "Puntuacion **x2** sobre la del modo: Cero x3 pasa a x6, Purgada x3 a x6." | `config.js:226` Cero `score: 3.00`, sin multiplicador de sello | **NO SIRVE**. |
| G32 | `PLAN_SELLO...:69-73` | "\| Corredor minimo libre \| 110 px \| **135 px** \|" / "\| Aviso de los ataques \| ... \| **+0,15 s** \|" | No hay consulta a `state.sealed`; `BOSS_MIN_TELL` es tabla fija (`bosses.js:21-31`) | **NO SIRVE**. |
| G33 | `PLAN_SELLO...:234` | "Tres incursiones por modo (CONTENCION, CERCO, CERO) y tres con SELLO." | Cuatro dificultades (`config.js:237` = ABISMO) | **NO SIRVE**. |
| G34 | `PLAN_SELLO...:347-415` | "Opcion nueva en el menu: **CAMARA DE RECITADOS**. No toca la campana ni sus records." | `config.js:744-746` ya tiene `RUN_MODES.recitados` con ese label; `director.js:457-550` | **SIRVE CON MATIZ**: ya no es propuesta. |
| G35 | `PLAN_SELLO...:222-228` (T5) | "Ancho de mundo x1,5..." | `config.js:15 NK.WORLD_SCALE = 1`; sin evidencia de camara horizontal x1,5 | **INDETERMINADA / aparentemente no implementada**. |
| G36 | `docs/PLAN_AUDIO_TEMAS_DESCARGA.md:52-53` | "Hoy el cambio de tema es un corte seco: la escena anterior sigue sonando mientras la nueva arranca." | `core.js:1591-1601` buses por escena con crossfade de 1,4 s; filtro en `:1613-1631` | **NO SIRVE**. |
| G37 | `PLAN_AUDIO...:144` | "Se juega en cualquiera de las tres dificultades." | Cuatro (`config.js:237`) | **NO SIRVE**. |
| G38 | `PLAN_AUDIO...:197-204` | "Los tres finales de la campana no se tocan." | Cuatro finales, incluido `discharge` (`config.js:761`) | **NO SIRVE**. |
| G39 | `PLAN_AUDIO...:183-187` | Tabla T3/T4/T5/T6/T7 como trabajo pendiente | T3-T6 ejecutados; T7 (camara horizontal +50 %) sin evidencia | **NO SIRVE** salvo T7, **INDETERMINADA**. |
| G40 | `docs/DIRECCION_VISUAL_Y_BESTIARIO.md:126` | "...su atlas activo es `assets/sprites/atlases/ships.png`, una cuadrícula 3x2..." | `ships.webp`; grilla 3x2 correcta | **SIRVE CON MATIZ**. |
| G41 | `DIRECCION_VISUAL:134` | "Las capas de portada tambien estan integradas como PNG compactos: `cover-scars.png`..." | `interface.js:101-104` usa `.webp` | **NO SIRVE** en el formato. |
| G42 | `DIRECCION_VISUAL:136` | "las variantes se activan con `maximo_anatomia` en PROTOCOLO ABISMO" | `interface.js:975-980`: solo `diff.key === 'maximo'`; 11 variantes | **NO SIRVE** (ya cubierto en C13). |
| G43 | `docs/PROMPTS_SPRITES_PENDIENTES.md:30-34` | "1. `resistant.png`: es el unico sprite **en partida** con texto incrustado." / "2. Ecos: solo Codice, pero hoy son rectangulos." | `resistant.webp`, `echoes.webp` + `ECHO_ATLAS_ROWS` (`interface.js:973,4049`) | **NO SIRVE** como trabajo pendiente. |
| G44 | `PROMPTS_SPRITES_PENDIENTES:48,150,196` | "**Uso:** reemplaza `assets/sprites/atlases/resistant.png`." / "...la celda de ESPECTRO en `ships.png`." / "...el atlas `ships.png` se rehace completo." | Rutas y estado viejos | **NO SIRVE**. |
| G45 | `docs/PROMPT_OTRO_AGENTE_SPRITES.md:3,6,37,43,69,82` | "`assets/portada.jpg`: actualizado con propuesta" / "Usa `assets/portada.jpg` como base." / "El archivo `assets/portada.jpg` NO debe ser reemplazado" | `portada.jpg` no existe; portada WebP + 3 capas | **NO SIRVE**. |
| G46 | `PROMPT_OTRO_AGENTE_SPRITES:10` | "sin reemplazar los 11 integrados actuales: VIGIA, COLMENA, TALADRO, ESPIRAL, CARROÑERO, GEMINIS, FORJA, CANCERBERO, ORACULO, LEVIATAN + 6 guardianes" | La propia enumeracion da 16; hoy 11 bases + 11 `-max` + 6 guardianes y 83 WebP | **NO SIRVE** en la cifra; sigue vigente el "visto bueno del usuario". |
| G47 | `PROMPT_OTRO_AGENTE_SPRITES:54-60,84` | "`assets/sprites/proposals/bosses-v3/`, `.../guardians-v1/`, `.../ships-enemies-v1/`: propuestas sin integrar." | Los tres directorios no existen | **NO SIRVE**. |
| G48 | `PROMPT_OTRO_AGENTE_SPRITES:81` | "Directorio de trabajo: `$env:USERPROFILE\OneDrive\... - copia`." | Repo real `C:\dev\Kraken`, HEAD `acd5440` | **NO SIRVE**. |
| G49 | `docs/SPRITE_ATLAS_CELL_MANIFEST.md:114` | "- Los 56 sprites se extraen directamente del atlas con `NK.ui.drawUniversalAtlasCell`; no se registran como imagenes independientes." | `drawUniversalAtlasCell` = 0 coincidencias en `js/`; por eso falla `qa-sprite-atlases.js:310-321` | **NO SIRVE / afirmacion falsa** (contrasta con `:5-6`, que si es honesta). |
| G50 | `TALADRO_IMPLEMENTATION_SPEC.md:32`, `TALADRO_IMPLEMENTATION_REPORT.md:26` | Citaciones al mismo helper `drawUniversalAtlasCell` | 0 coincidencias en `js/` | **NO SIRVE**. |
| G51 | `docs/RELEVO_ARTE_ACTUAL_2026-10-24.md:8` | "La hoja fuente aprobada se conserva en `assets/sprites/proposals/ships-enemies-v1/ships-3x2-v2.png`." | `proposals/` y ese archivo no existen | **NO SIRVE**. |
| G52 | `RELEVO_ARTE:15` | "`tools/process-sprite-atlases.py` ya define el atlas 3x2." | El script existe, pero la fuente que cita ya no esta | **SIRVE CON MATIZ**. |

## Cuadro de cifras obsoletas

| Cifra | Documentos | Realidad verificada | Veredicto |
|---|---|---|---|
| 85 PNG | `DECISIONES_AUTONOMAS:294`, `CONTEXTO_CLAUDE:33,44` | 79 referencias en `SPRITE_FILES`, 83 WebP en `atlases/` | **NO SIRVE** |
| 99 sprites | `ESTADO_ACTUAL:55` | Hito historico | **CON MATIZ** |
| 114 sprites "incrustados" | `ESTADO_ACTUAL:18,28,55` | 114 es el numero de recursos **referenciados** (`qa-refs`); en `SPRITE_FILES` hay 79 refs / 75 atlas | **NO SIRVE** tal como esta escrito en `:28` |
| 175 base64 | `qa-refs` ejecutado en esta sesion | Confirmado por salida real del arnes | **SIRVE** |
| "Solo 50% implementados" | `INVENTARIO_RECURSOS:107` | 11 `boss-*-max.webp` + 11 claves | **NO SIRVE** |
| PNG como formato activo | `INVENTARIO:91`, `ESPECIFICACION:21,272,282`, `GUIA:9,20`, `RELEVO:7,23`, `DIRECCION:122,126,132,134,136`, `README:20` | Runtime, cargador y build usan WebP | **NO SIRVE** |
| `-max` supeditado a logro | `GUIA:33-34`, `DIRECCION:136` | `interface.js:975-980` solo mira la dificultad | **NO SIRVE** |
| Build con hash | `AGENTS:30`, `README:15,22` | `Eco_Protocolo_Kraken_v3.0.0.html`, 9.354.153 bytes | **NO SIRVE** |
| Sync a `proyecto/` | `sync_proyecto.py:6-9,17,24-27`, `README:26`, `AGENTS:46` | `proyecto/` no existe; la operacion copia solo PNG y no copia portada | **NO SIRVE** la operacion / **SIRVE** la prohibicion |
| Tres dificultades / tres finales | `PLAN_SELLO:234`, `PLAN_AUDIO:144,197`, `PROMPT_BEAM_*` | Cuatro dificultades y cuatro finales | **NO SIRVE** |

---

# H. Reglas de canon y logros (escaneo final de canon)

| ID | Documento:linea | Condicion literal | Realidad | Veredicto |
|---|---|---|---|---|
| H01 | `AGENTS.md:13` | "Rescate normal (CONTENCION y CERCO): 160 de chatarra." | `rescueRun()` solo se bloquea con `oneLife` (CERO); ABISMO tambien rescata (`director.js:1052`, `config.js:716`) | **SIRVE CON MATIZ**: regla incompleta. |
| H02 | `AGENTS.md:11` | "TITAN sin escudo inicial" | Todas las naves arrancan con `shield: 0` (`entities.js:153`, `config.js:347-369`): no existe escudo inicial por nave | **SIRVE CON MATIZ**: regla vacia en la practica. |
| H03 | `AGENTS.md:43` | "Contenido congelado: no agregues dificultades, skins, logros ni jefes nuevos." | Excepcion autorizada para Nodo 0, parasito y libreas (`ESTADO_ACTUAL.md:12`; `config.js:768,472-476,291`) | **SIRVE CON MATIZ**. |
| H04 | `docs/ESTADO_ACTUAL.md:10` | "KRAKEN RELEE solo ahi" (CERO) | La reapertura es solo CERO (`director.js:577`), pero el patron letal se inyecta al abrir jefe con `readsPlayer`, true en las 4 dificultades (`bosses.js:292-293`, `config.js:189,210,231,253`) | **SIRVE CON MATIZ**. |
| H05 | `ESTADO_ACTUAL.md:36` | "diez jefes con fases, puntos debiles, relectura y anticuerpos" | Nodos 1-3 tienen `breakHits: 0` (`bosses.js:40-42`); solo 4-10 se rompen (`:822-832`) | **SIRVE CON MATIZ**. |
| H06 | `docs/LORE_COMPLETO.txt:50` | "la presion extra y el balance fino siguen pendientes." | Presion activa en `config.js:256-287`, `bosses.js:304-311`, `director.js:1118-1121`; solo queda el balance real | **NO SIRVE** en lo que afirma de presion. |
| H07 | `docs/PLAN_REBALANCE_Y_DIFICULTADES.md:88` | "Se collapsan cuatro modos en tres." | `DIFF_ORDER` tiene 4 (`config.js:291`) | **NO SIRVE**. |
| H08 | `PLAN_REBALANCE:93` | "\| FACIL \| **CONTENCION** \| CONTENCION \| 3 \| 2 \| 1,12 \| 0,92 \| 0,95 \| x0,90 \| 1,15 \|" | `lives: 4` (`config.js:177`) | **NO SIRVE**: CONTENCION tiene 4 vidas. |
| H09 | `PLAN_REBALANCE:151` | "La primera muerte de cada Nodo en Cero **no** consume la unica vida si el patron que te mato ya fue registrado antes:" | Reabre en la primera muerte del Nodo sin exigir registro previo (`director.js:576-585`) | **NO SIRVE**: añade una condicion inexistente. |
| H10 | `PLAN_REBALANCE:157` | "Los enemigos, su cantidad, su velocidad y su vida son **identicos** en CONTENCION y en CERO." | `spawn/speed/hp` 1.12/0.95/0.92 vs 0.95/1.08/1.10 (`config.js:178-183,220-225`) | **NO SIRVE**. |
| H11 | `PLAN_REBALANCE:181` | "`nodePressure` de 1,08 / 1,05 pasa a **1,20** para todos los Nodos." | `nodePressure = 1.55` (`bosses.js:895`) | **NO SIRVE**. |
| H12 | `PLAN_REBALANCE:227` | "El laser de calibracion pasa a ser la **firma**: 5 lineas, 2 disparan, aviso 0,95 s, cada 7,5 s" | VIGIA usa 4 lineas, `charge: 0.90`, `interval: 5.5` (`config.js:1222`) | **NO SIRVE**. |
| H13 | `PLAN_REBALANCE:455` | "Se eliminan FACIL y NORMAL como modos separados. Quedan **CONTENCION**, **CERCO** y **PROTOCOLO CERO**." | Cuarta dificultad `maximo` (`config.js:237-291`) | **NO SIRVE**. |
| H14 | `PLAN_REBALANCE:479` | "No se anaden enemigos nuevos al bestiario de siete." | `NK.ENEMY_TYPES` tiene 14 (`config.js:1118-1164`, parasito en `:1163`) | **NO SIRVE**. |
| H15 | `PLAN_REBALANCE:481` | "No se implementa todavia la Muestra testigo como funcion de forense posterior a la" | Implementada y visible (`core.js:714-725`, `director.js:1025-1035`, `interface.js:4365-4369`) | **NO SIRVE**. |
| H16 | `PLAN_REBALANCE:483` | "No se toca el sistema de rescates, la meta-progresion del Taller ni los finales" | Taller sellado en ABISMO (`interface.js:3763-3766`) y 4 finales con libreas (`config.js:757-762,472-476`) | **NO SIRVE**. |
| H17 | `docs/PROPUESTA_LOGROS_PROTOCOLO_MAXIMO.md:3` | "las diez variantes de jefe se usan en combate cuando la dificultad es `maximo` y existe el logro correspondiente." | `maxBossVariantActive()` solo mira la dificultad; el logro es registro, no puerta (`interface.js:976-980`) | **NO SIRVE**. |
| H18 | `PROPUESTA_LOGROS:7` | "Mas adelante se anadira un protocolo de dificultad superior a los actuales." | ABISMO ya es la cuarta dificultad (`config.js:237-291`) | **NO SIRVE**. |
| H19 | `PROPUESTA_LOGROS:43` | "Romper el punto debil de cada uno de los diez jefes en una misma campana y ganar." | Nodos 1-3 no pueden romperse (`bosses.js:40-42`); el logro `anatomia_completa` exige los 10 (`director.js:876-877`) | **NO SIRVE / condicion imposible**. |
| H20 | `PROPUESTA_LOGROS:44` | "Completar DESCARGA CONTINUA sin interrumpir una cadena de score activa." | El modo se llama `SOLO ORGANOS` (`config.js:748-750`); el ID del logro sigue siendo `descarga_limpia` (`core.js:76`) | **SIRVE CON MATIZ**. |
| H21 | `PROPUESTA_LOGROS:63` | "El combate las elige solo con dificultad `maximo` y logro `maximo_anatomia`" | `interface.js:978-980` ya no exige el logro | **NO SIRVE**. |
| H22 | `PROPUESTA_LOGROS:94` | "dos vidas, escudo maximo 2, rescate normal de 160, taller habilitado y score x2.00." | Vidas/escudo/rescate/score correctos; **Taller sellado** (`interface.js:3763-3766`) | **NO SIRVE** por "taller habilitado". |
| H23 | `docs/HANDOFF_RECOMPENSAS_ABISMO.md:10` | "se usan en combate solo cuando la dificultad activa es `maximo` y el guardado tiene `maximo_anatomia`." | `interface.js:978-980` | **NO SIRVE**. |
| H24 | `HANDOFF_RECOMPENSAS_ABISMO:18` | "`NK.DIFFICULTIES.maximo` usa dos vidas, escudo maximo 2, rescate normal de 160 y taller habilitado." | Taller sellado en la UI (`interface.js:3757-3766`) | **NO SIRVE**. |
| H25 | `HANDOFF_RECOMPENSAS_ABISMO:76` | "`maxBossVariantActive()` exige `state.diff.key === 'maximo'` y `hasAchievement('maximo_anatomia')`." | Solo exige dificultad (`interface.js:978-980`) | **NO SIRVE**. |
| H26 | `docs/DECISIONES_AUTONOMAS.md:27` | "`resistencia` = (vidas + escudos) / (maxVidas + maxEscudos) - igual en CERO (1+1) y otros (vidas+2)." | CONTENCION tiene 4 vidas + 2 escudos; `interface.js:2963-2969` usa `diff.lives` | **NO SIRVE**. |
| H27 | `DECISIONES_AUTONOMAS:36` | "Resistencia unificada: CERO (max 1 vida + 1 escudo = 2), otros (max 2 vidas + 2 escudos = 4) -> misma escala 0-1." | `config.js:177,249` (4 y 2 vidas) | **NO SIRVE**. |
| H28 | `DECISIONES_AUTONOMAS:333` | "**Ahora**: Galería ABISMO en pestaña Jefes → **sin desbloqueo**, visible desde el inicio" | La pestaña vuelve a velarse sin `maximo_anatomia` (`interface.js:3836,3839,3843`) | **NO SIRVE**. |
| H29 | `DECISIONES_AUTONOMAS:334` | "el desbloqueo por logros (`maximo_anatomia`, `leviatan_sin_margen`) se eliminó de la vista pública" | Gating restaurado en `codexMarkup()` (`interface.js:3835-3843`) y `archiveProtocolsPage` (`:4167`) | **NO SIRVE**. |
| H30 | `docs/DECISIONES_EXPANSION.md:26` | "La campaña reconoce tres desenlaces:" | `NK.ENDINGS` tiene cuatro: `repair`, `breach`, `echo`, `discharge` (`config.js:757-761`) | **NO SIRVE**. |
| H31 | `DECISIONES_EXPANSION:36` | "Cinco guardianes aparecen antes de los Nodos 2, 4, 6, 8 y 10, al alcanzar el 58% de Amenaza." | Seis guardianes, con `vestigial` en Nodo 5 (`config.js:1167-1199`, `director.js:329-330`). El 58% sigue vigente | **NO SIRVE** en el numero. |
| H32 | `docs/PHASE2_RUTAS_ANATOMIA.md:209` | "Regenerar `Eco_Protocolo_Kraken.html` y sincronizar `proyecto/`." | Nombre estable en `dist/`; `proyecto/` inexistente y `_archivo/` es el espejo obsoleto | **NO SIRVE**. |
| H33 | `docs/RUTA_2.md:57` | "Contexto: el HTML autonomo pesa 23.5 MB (52 PNG en base64). Objetivo: menos de 8 MB si la conversion lo permite." | 8,92 MB con WebP; objetivo ya cumplido | **NO SIRVE** como contexto. |
| H34 | `RUTA_2.md:68` | "multiplicador de ABISMO (hoy x2.00; debe quedar por encima de CERO o explicarse en el Hangar)" | ABISMO 2.00 < CERO 3.00 (`config.js:248,226`); Paso 6 se omitio por decision del usuario | **SIRVE CON MATIZ**: condicion nunca resuelta. |
| H35 | `RUTA_2.md:76` | "SILENCIO de 10 a 15 s sin musica, solo latido y casco." | `silence: { duration: 12, beat: 0.9 }` (`config.js:279`, `core.js:1765-1809`) | **SIRVE CON MATIZ**. |

## Riesgos de canon detectados al contrastar

1. **Taller de ABISMO**: tres documentos (`LORE_COMPLETO:44`, `PROPUESTA_LOGROS:94`,
   `HANDOFF_RECOMPENSAS_ABISMO:18`) lo describen como habilitado mientras la UI
   lo muestra `SELLADO` (`interface.js:3757-3766`, `config.js:267 noWorkshop`).
2. **Logro imposible**: `anatomia_completa` y analogos exigen romper los diez
   puntos debiles, pero los Nodos 1-3 tienen `breakHits: 0`
   (`bosses.js:40-42`) y `director.js:876-877` cuenta diez. No se puede
   conceder con el codigo actual.
3. **Gating de variantes terminales cambiado dos veces** en documentos
   distintos (con logro / sin logro / con logro otra vez). La verdad actual es
   "solo dificultad `maximo`" (`interface.js:975-980`).
4. **CONTENCION con 3 vidas** (`PLAN_REBALANCE:93`, `DECISIONES_AUTONOMAS:36`)
   frente a `lives: 4` real (`config.js:177`).

---

# Resumen operativo

| Accion recomendada | Documentos |
|---|---|
| Marcar como **historico** y dejar de usar como verdad | `CONTEXTO_CLAUDE_2026-11-05.md`, `QA_REPORT.md`, `DECISIONES_AUTONOMAS.md`, `DECISIONES_EXPANSION.md`, `HANDOFF_PRINCIPAL.md`, `HANDOFF_RECOMPENSAS_ABISMO.md`, `PLAN_REBALANCE_Y_DIFICULTADES.md`, `PROPUESTA_LOGROS_PROTOCOLO_MAXIMO.md`, `PHASE1_LECTURA_CRUZADA.md`, `PHASE2_RUTAS_ANATOMIA.md`, `TRANSICION_OTRO_AGENTE.txt`, `REGISTRO_SESIONES.md`, `RESUMEN_PROYECTO_PARA_CLAUDE.md`, `PROMPT_CLAUDE_ANALISIS.md`, `RELEVO_ARTE_ACTUAL_2026-10-24.md`, `TRASPASO_ESTADO_ACTUAL_2026-10-20.md`, `LORE_COMPLETO.txt` (parcial), `RUTA_2.md:57` |
| Actualizar cifras/estado sin borrar el contenido | `ESTADO_ACTUAL.md` (commit, MB, check-all, sprites), `README.md` (ECO, nombre del build, `landing/`, `proyecto/`, `proposals/`, `nuevos sprits por lotes/`), `AGENTS.md` (nombre del build y fecha del estado), `INVENTARIO_RECURSOS.md`, `ESPECIFICACION_RECURSOS.md`, `DIRECCION_VISUAL_Y_BESTIARIO.md`, `ROADMAP_V3_1.md`, `VISION_RETOMA.md` |
| Archivar y crear el destino que falta, o quitar el puntero | `GUIA_SPRITES_FASE6.md`, `PLAN_SELLO_GUARDIANES_MUSICA.md` (referencian `AUDITORIA_E0_2026-11-05.md`, inexistente) |
| Corregir o retirar porque afirman codigo inexistente | `SPRITE_ATLAS_INTEGRATION_REPORT.md`, `SPRITE_ATLAS_CELL_MANIFEST.md:114`, `TALADRO_IMPLEMENTATION_SPEC.md:32`, `TALADRO_IMPLEMENTATION_REPORT.md`, `ESPIRAL_CORREDOR_12_5.md`, `CORE_BOSSES_PATTERN_AUDIT.md` (condicion de parada y conteos del WIP), `PLAN_SELLO_GUARDIANES_MUSICA.md` (SELLO-como-modo, x6), `sync_proyecto.py` (copia solo PNG y portada JPG inexistente) |
| Marcar como trabajo ya ejecutado (no como pendiente) | `PROMPTS_SPRITES_PENDIENTES.md`, `PROMPT_OTRO_AGENTE_SPRITES.md`, `PLAN_AUDIO_TEMAS_DESCARGA.md` (T3-T6), `PLAN_SELLO...` (T9 camara de recitados) |
| Mantener como regla viva | `AGENTS.md` canon y reglas 2-17, `ESTADO_ACTUAL.md:62-68`, `SPRITE_ATLAS_CELL_MANIFEST.md`, `ESPIRAL_PLAYTEST_REDESIGN.md:9-11`, `CARRONERO_IMPLEMENTATION_REPORT.md`, `QA_REPORT.md` (campanas con seeds), `VISION_RETOMA.md:20`, `RESUMEN_PROYECTO_PARA_CLAUDE.md:143` (nerf -20%) |

Nota: ninguno de estos documentos fue modificado por esta auditoria. Este
archivo es un indice de decision, no una sustitucion de los originales.
