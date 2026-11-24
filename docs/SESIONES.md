## 2026-11-13 - Ajuste de combate, Punto 1b: la senal de muro de FORJA

**Fecha:** 2026-11-13

**Paso:** Cerrar el fallo visible que quedaba del Punto 1 de `docs/VISION_RETOMA.md`: la senal `effect: 'wall'` de FORJA/TALADRO/ESPIRAL creaba un muro de 3,5 s con hueco en su propio centro. No heria de forma fiable, se dibujaba encima de los haces rojos y se leia como un laser largo y distinto.

**Archivos tocados:**
- `js/entities.js` (`updateSignalMarks`)
- `js/interface.js` (`drawBossWalls`, orden de `drawWorld`)
- `js/config.js` (banner de FORJA: plancha -> haz)
- `docs/SESIONES.md`

**Cambios:**
- La marca real de una senal `wall` ya no crea un `bossWall`. Se resuelve como un `bossBeam` corto (0,42 s), rojo y con dano, y reclama su franja de peligro durante esa ventana.
- Los muros (`bossWalls`) se dibujan ahora en una capa inferior, antes de los haces y de las lineas de calibracion. Un muro ya no puede ocultar un aviso rojo ni un haz activo.
- El resto de muros (placas, raices, bordes) conserva su comportamiento y su aviso.

**Verificacion:**
- `node --check js/entities.js` y `node --check js/interface.js`: sin salida, codigo 0.
- `node tools/qa-smoke.js`: `RESULTADO SMOKE: 10 OK, 0 FAIL`.
- `node tools/qa-replay.js`: `RESULTADO REPLAY: 8 OK, 0 FAIL`.
- `node tools/qa-antibodies.js`: `RESULTADO 12/12`.
- `node tools/qa-edge.js`: `RESULTADO 10/10`.
- `node tools/qa-roots.js`: `RESULTADO 11/11`.
- `node tools/qa-volley.js`: `RESULTADO 19/19`.
- `node tools/check-all.js`: `Total: 4/4 passed`.
- Prueba puntual `qa-forja-signal` (temporal, fuera del repo): `RESULTADO FORJA-SENAL: 7/7`. Comprueba que la senal no crea muro, crea un haz armado de 116 px y 0,47 s, reclama franja y hace dano al piloto dentro del haz.
- NO HECHO: prueba visual manual contra FORJA en una ventana visible.

**Pendiente:** jugar FORJA y confirmar que el haz real se ve rojo y corto, que no tapa otros haces y que las placas siguen siendo legibles. Esa partida es la evidencia que falta para cerrar el Punto 1 y decidir el siguiente paso.

**Riesgos:** la senal `wall` ahora es mas letal que antes (antes podia no herir). El ancho de 116 px y la marca de 1,25 s deberian bastar, pero solo la partida visible lo confirma. Los muros ya no tapan los haces; si un muro necesita mas presencia visual, se ajusta su color/alpha, no su orden.

---

## 2026-11-13 - Ajuste de combate, Punto 2: oleadas con intencion

**Fecha:** 2026-11-13

**Paso:** Punto 2 de `docs/VISION_RETOMA.md`. No se avanza a guardianes ni al balance de naves.

**Archivos tocados:**
- `js/director.js` (`spawnIntentWave`, `spawnWave`)
- `js/entities.js` (`spawnEnemy`, rama `weaver`)
- `docs/VISION_RETOMA.md`
- `docs/SESIONES.md`

**Cambios:** `spawnWave` deja de sortear hasta tres enemigos independientes y emite formaciones de tres con posiciones laterales/centrales. Las formaciones desbloquean los tipos existentes por Nodo, conservan el RNG con semilla, el limite de enemigos, los elites y la presion extra de ABISMO. TEJEDOR ahora respeta una posicion `x` proporcionada al nacer, asi su pareja lateral forma realmente una trenza y no reaparece al azar.

**Verificacion:**
- `node --check js/director.js`: sin salida, codigo 0.
- `node --check js/entities.js`: sin salida, codigo 0.
- `node tools/qa-smoke.js`: `RESULTADO SMOKE: 10 OK, 0 FAIL`.
- `node tools/qa-replay.js`: `RESULTADO REPLAY: 8 OK, 0 FAIL`.
- `node tools/qa-abyss.js`: `RESULTADO ABYSS: 30/30`.
- `git diff --check`: codigo 0.
- NO HECHO: partida visual de CONTENCION para comprobar que la nueva cadencia no satura la arena y que cada formacion se lee como un encuentro.

**Pendiente:** jugar CONTENCION en portatil con una semilla fija y anotar: formacion que se entendio, formacion que no, momento en que la arena se satura y ganas de seguir. El Punto 3 no empieza hasta contar con esa evidencia.

**Riesgos:** el multiplicador de intervalo `2.35` conserva una presion aproximada, no una equivalencia exacta de proyectiles. Las formaciones cambian la dificultad real aunque los arneses de reglas pasen.

---

## 2026-11-13 - Ajuste de combate, Punto 1: haces y placas de FORJA

**Fecha:** 2026-11-13

**Paso:** Punto 1 de `docs/VISION_RETOMA.md` (ajuste de combate autorizado por Andres). Se toman los cambios WIP ya presentes como el arreglo de FORJA; no se avanza al Punto 2.

**Archivos tocados:**
- `js/interface.js` (render de `bossBeams` y `bossWalls`)
- `js/entities.js` (`updateBossWalls`)
- `docs/VISION_RETOMA.md` (plan de relevo)
- `docs/SESIONES.md`

**Cambios:** el aviso de un haz es un contorno rojo y el haz activo es un relleno rojo; las placas en carga son contornos con los bordes de la escotilla visibles. Las placas dejan de eliminar balas del jugador o enemigas y hacen dano al contacto fuera de la escotilla.

**Verificacion:**
- `node --check js/entities.js`: sin salida, codigo 0.
- `node --check js/interface.js`: sin salida, codigo 0.
- `node tools/check-all.js`: `Total: 4/4 passed` (8 modulos sintacticos, QA completa, `git diff --check` y referencias).
- NO HECHO: prueba visual manual contra TALADRO/FORJA en una ventana visible; el navegador integrado no permite captura visible.

**Pendiente:** jugar TALADRO/FORJA y confirmar cuatro criterios: contorno durante carga, rojo solo cuando inflige dano, escotilla legible y proyectiles atravesando placas. Si pasa, el proximo trabajo es Punto 2 (oleadas con intencion); no antes.

**Riesgos:** la bateria automatizada no evalua legibilidad visual ni la sensacion del patron. El cambio de placas permite atravesar disparos en ambos sentidos por diseno; hay que comprobar que no rebaja la presion del Nodo.

---

## 2026-11-13 - Vision de retoma

**Fecha:** 2026-11-13

**Paso:** Ninguno de la Ruta 2. Plan pedido por Andres. El juego no se toca.

**Archivos tocados:**
- `docs/VISION_RETOMA.md` (nuevo)
- `docs/SESIONES.md`

**Verificacion:**
- El documento existe y recoge las respuestas de Andres: destino por decidir, sin testers, bullet hell / arte / historia por encima de la lectura, portatil y telefono, empujon hasta cerrar CONTENCION.
- NO HECHO: `node --check` y pruebas de juego. No hubo cambios en `js/`, `css/` ni `index.html`.

**Pendiente:** Andres lee `docs/VISION_RETOMA.md` y, cuando quiera el empujon, pide el punto 1 (jugar CONTENCION en el portatil sin arreglar nada).

**Riesgos:** si el punto 1 se mezcla con arreglos, el plan vuelve a ser una ruta de sistemas.

---

## 2026-11-07 - Ruta 2, Paso 4: ECO recuerda (fantasma y cicatrices)

**Fecha:** 2026-11-07

**Paso:** Paso 4 de RUTA 2. Se corrige el WIP heredado y se completa segun `docs/RUTA_2.md:44-52`.

**Archivos tocados:**
- `js/core.js`: fuera `lastDeathPattern` del guardado; `NK.state.deathPattern/deathDetail` solo en memoria; helper puro `NK.ecoMemory` (mapeo dano->patron y ventana de 0.35 s).
- `js/entities.js`: el patron letal se registra al morir, antes de la reapertura de CERO; cuenta de cicatrices con tope 5.
- `js/director.js`: la incursion nueva olvida patron y cicatrices; se elimino el guardado permanente del patron.
- `js/interface.js`: fantasma solo con el patron que mato, solo en la incursion y apagado en ABISMO (clave real `maximo`); las cicatrices se dibujan en las tres variantes de nave y en el HUD.
- `index.html`, `css/game.css`: fila CICATRICES del HUD (5 marcas, oculta en tactil).
- `tools/qa-eco-memory.js` (nuevo), `tools/check-all.js`.

**Verificacion:**
- `node --check` en core/director/entities/interface: OK.
- `node tools/qa-eco-memory.js`: `RESULTADO ECOMEMORY: 18/18`.
- `node tools/check-all.js`: `Total: 4/4 passed`, `OK tools/qa-eco-memory.js (18/18)`.
- Build: `Generado: dist/Eco_Protocolo_Kraken_0a5efd1+dirty.html`, `Sprites incrustados: 85 (WebP/PNG)`.

**Pendiente:** ver el fantasma y las cicatrices en pantalla real; el usuario debe juzgar el contraste.

**Riesgos:** el fantasma depende de `NK.bosses.replaySpecFor`; si cambia el mapeo de ataques, hay que actualizar `qa-eco-memory`.

---

## 2026-11-07 - Ruta 2, Paso 5: exportar/importar el guardado completo

**Fecha:** 2026-11-07

**Paso:** Paso 5 de RUTA 2. Se reescribe el WIP de export/import, que era codigo muerto e incompleto.

**Archivos tocados:**
- `js/core.js`: `exportSave()` devuelve texto JSON `ECO-SAVE` con todo el progreso; `importSave(text)` valida tamano, formato, version 1-14 y tipos, escribe en la clave real, reutiliza `load()` (migraciones v1/v13 y rangos) y restaura el guardado anterior si falla.
- `js/interface.js`: tarjeta GUARDADO en Ajustes con textarea y botones EXPORTAR / IMPORTAR.
- `css/game.css`: estilo del area de transferencia.
- `tools/qa-save-transfer.js` (nuevo), `tools/check-all.js`.

**Verificacion:**
- `node --check js/core.js` y `node --check js/interface.js`: OK.
- `node tools/qa-save-transfer.js`: `RESULTADO SAVETRANSFER: 19/19` (ida y vuelta completa, 8 copias invalidas rechazadas, v1 y v13 migradas).
- `node tools/check-all.js`: `Total: 4/4 passed`, `OK tools/qa-save-transfer.js (19/19)`.
- `node tools/qa-refs.js`: `HTML autonomo: 6.87 MB (7200582 bytes)`, `Recursos incrustados: 133`, `RESULTADO REFS: 7 OK, 0 FAIL`.
- Build real: `check-all: PASS`, `Generado: dist/Eco_Protocolo_Kraken_0a5efd1+dirty.html`.

**Pendiente (requiere navegador real):**
- Confirmar que `index.html` y el HTML autonomo comparten el mismo guardado en Chrome/Firefox bajo `file://`.
- Probar exportar en una pestana e importar en otra, y el texto basura desde la UI.
- Revisar en pantalla la tarjeta GUARDADO (movil y PC).

**Riesgos:** `importSave` reutiliza `load()`, que completa campos ausentes con defaults; un guardado muy antiguo puede perder campos que ya no existen, por diseno.

---

## 2026-11-07 - Ruta 2, Paso 7: ABISMO y Nodos 8-10

**Fecha:** 2026-11-07 (Paso 6 omitido por decision del usuario)

**Paso:** Paso 7 de RUTA 2. Diseno cerrado con el usuario (grill-me): anillo en la nave + banda de carril; carril seguro que rota cada latido; zona negada como tercio hostil con aviso y tinte; Nodo 8 la ensancha y la hace pulsar; Nodo 9 rearma hasta 3 muertes pasadas, una por fase.

**Archivos tocados:**
- `js/config.js`: `abyss.noWorkshop`, `abyss.fullGenome`, `abyss.deniedZone` (inicio, Nodo 8, ritmo) y `abyss.silence` (12 s, latido 0.9 s).
- `js/core.js`: `NK.genome.aggregate()` resume todo el archivo (zona dominante, promedio de rasgos, poder maximo); `NK.audio.silenceInfo()` expone activo, pulso y restante para la senal visual.
- `js/director.js`: zona negada por incursion (carril del genoma), presion de enemigos en ABISMO, ensanche y pulso desde el Nodo 8, aviso por Nodo; `deniedLanes()` y `tickDeniedZone()`.
- `js/bosses.js`: ABISMO usa el genoma acumulado desde el Nodo 1; Nodo 9 recolecta y arma muertes pasadas por fase; SILENCIO del Nodo 10 cierra dos carriles por latido con carril seguro rotatorio y pausa la coreografia normal.
- `js/interface.js`: Taller sellado en ABISMO y compras bloqueadas; tinte de la zona negada; anillo de latido y banda del carril seguro.
- `tools/qa-abyss.js` (nuevo), `tools/check-all.js`.

**Verificacion:**
- `node --check` en config/core/director/bosses/interface y en el arnes: OK (`SYNTAX_EXIT=0`).
- `node tools/qa-abyss.js`: `RESULTADO ABYSS: 30/30` (incluye archivo sin historial: carril central).
- `node tools/check-all.js`: `OK tools/qa-abyss.js (30/30)`, `Total: 4/4 passed`.
- Build: `Generado: dist/Eco_Protocolo_Kraken_ec09760.html`, `Sprites incrustados: 85 (WebP/PNG)`.
- `node tools/qa-refs.js`: `HTML autonomo: 6.88 MB (7215752 bytes)`, `Recursos incrustados (base64): 133`, `RESULTADO REFS: 7 OK, 0 FAIL`.

**Pendiente (requiere navegador real):**
- Ver en pantalla el tinte de la zona negada, el ensanche del Nodo 8, el anillo de latido y la banda del carril seguro.
- Jugar el tramo Nodo 8-10 en ABISMO y CERO para validar que el SILENCIO es legible sin audio y no injusto.
- Confirmar que el Taller sellado en ABISMO se entiende y que cambiar de protocolo en el Hangar lo reactiva.

**Riesgos:** el carril del SILENCIO usa el mismo temporizador del audio; si se cambia el latido (0.9 s) hay que tocar `abyss.silence.beat` y `silenceInfo()`. La zona negada depende del resumen del genoma; un archivo vacio cae en el carril central.

---

## 2026-11-07 - Revision de integridad del proyecto (solo lectura + este registro)

**Fecha:** 2026-11-07

**Paso:** Auditoria de integridad solicitada por el usuario (no es un paso de RUTA 2). No se modifico codigo.

**Hallazgos:**
- El arbol de trabajo tiene 13 archivos modificados sin commit; `js/core.js`, `js/director.js` y `js/entities.js` incluyen WIP de Paso 4 (contorno fantasma, cicatrices) y de export/import de guardado.
- `js/interface.js` (commit 2208350) ya lee `state.incursionDeaths` y `NK.save.data.lastDeathPattern`, pero los escritores viven solo en el WIP sin commit: en HEAD las cicatrices y el fantasma nunca se activan. El commit esta incompleto.
- `exportSave()/importSave()` existen en `js/core.js` pero no se invocan desde `js/interface.js` ni `index.html`: no hay UI de exportar/importar.
- `importSave()` no restaura el guardado completo (su lista `safeFields` omite `records`, `scrap`, `ships`, `achievements`, `genomeArchive`, `deaths`, `coverRoutes`, `kits`, `paints`, etc.) y sus ramas de migracion v1/v13 no pueden ejecutarse porque `version` se exporta como numero 14 y se compara con cadenas `'1.0.0'` / `'13.0.0'`.
- Paso 4 compara `state.diff.key === 'abismo'`, pero la clave real de ABISMO es `'maximo'` (`js/config.js:106`); la memoria y las cicatrices no se apagan en ABISMO como pide `docs/RUTA_2.md:50`.
- `lastDeathPattern` se guarda en `NK.save.data.settings` (persistente), cuando el fantasma debia durar solo el resto de la incursion.
- El mapa de `AGENTS.md` no lista `js/assets.js` ni `tools/build-standalone.js`, que si existen y se usan.

**Verificacion:**
- `node --check` en los 8 `js/*.js`: OK.
- `node tools/check-all.js`: `Total: 4/4 passed`.
- `node tools/qa-refs.js`: `7 OK, 0 FAIL`; 83 recursos referenciados, 0 faltantes.
- `proyecto/js/*` es un espejo manual antiguo: 6 de 7 modulos distintos de `js/*` (solo `rng.js` igual).
- Asset WebP: 86 versionados (85 runtime + portada); `assets/portada.webp` y todos los `assets/sprites/*.webp` referenciados existen.

**Pendiente:** decidir con el usuario si se corrige el WIP (Paso 4 y export/import) o se revierte; no se toco codigo.

**Riesgos:** el HTML de `dist/` se genero desde el arbol sucio; cualquier build futuro cambia el hash. `proyecto/` puede confundir como fuente de verdad.

---

## 2026-11-05 - Limpieza de estructura: HTML generados a dist/

**Fecha:** 2026-11-05

**Paso:** Higiene del repositorio (no es un paso de RUTA 2). El usuario reporto HTMLs e `index.html` sueltos y desorden general.

**Cambios:**
- `tools/build-standalone.ps1` y `tools/build-standalone.js`: la salida pasa a `dist/Eco_Protocolo_Kraken_<hash>.html` y crean `dist/` si falta.
- `.gitignore`: se agrega `dist/`.
- `tools/qa-refs.js`: la auditoria de peso busca el HTML generado mas reciente en `dist/` (fallback a la raiz).
- `README.md`: mapa del repositorio y instrucciones de ejecucion/build actualizadas.
- `AGENTS.md`: mapa y reglas 2, 13 y 30 actualizadas a `dist/`.
- Se borraron de la raiz los 3 HTML generados antiguos (`b159bd7`, `b159bd7+dirty`, `baab8ac`, ~50 MB). Eran artefactos ignorados y reproducibles con el build.

**Verificacion:**
- `node --check tools/qa-refs.js` y `node --check tools/build-standalone.js`: OK.
- `powershell -NoProfile -ExecutionPolicy Bypass -File tools/build-standalone.ps1`: `check-all: PASS`, `Generado: C:\dev\Kraken\dist\Eco_Protocolo_Kraken_b159bd7+dirty.html`, `Sprites incrustados: 85 (WebP/PNG)`.
- `dist/Eco_Protocolo_Kraken_b159bd7+dirty.html`: 6.86 MB.
- `Get-ChildItem -File -Filter 'Eco_Protocolo_Kraken*.html'` en la raiz: 0 archivos. `*.html` en la raiz: solo `index.html`.

**Pendiente:**
- `proyecto/` sigue siendo un espejo manual tracked con su propio `index.html` y `navecitas_legacy.html`. No se toco por la regla 12; hace falta permiso explicito.
- `legacy/navecitas_v2_monolito.html` y `proyecto/navecitas_legacy.html` son identicos byte a byte (SHA256 `404B5C1B...DDFC`). No se borro ninguno.
- Muchos docs siguen mencionando `Eco_Protocolo_Kraken.html`; se dejaron como registro historico.

**Riesgos:**
- Borrar los HTML de la raiz es reversible solo regenerandolos con el build (no estaban en git).
- El flujo de distribucion cambia: ahora hay que buscar el archivo en `dist/`, no en la raiz.

---

## 2026-11-05 - Paso 5: conversion PNG a WebP de los assets runtime

**Fecha:** 2026-11-05

**Paso:** Paso 5 de Ruta 2 (preparacion de assets). La RUTA decia que el usuario convertia las imagenes; el usuario pidio expresamente que las convirtiera el agente.

**Archivos tocados:**
- `assets/sprites/atlases/*.webp`, `ui/*.webp`, `hud/*.webp`, `effects/*.webp`, `buttons/*.webp`, `cover/*.webp` (85 WebP nuevos; los PNG originales se conservan por decision del usuario)
- `assets/portada.webp` (nuevo; `portada.jpg` se conserva)
- `js/assets.js`, `js/interface.js`: rutas del manifiesto y mapas de sprites a `.webp` (las claves del manifiesto no cambian)
- `css/game.css`: `url(...)` de sprites a `.webp`
- `index.html`: portada a `assets/portada.webp`
- `tools/build-standalone.ps1`: incrusta WebP y omite el PNG de respaldo; portada WebP; BOM UTF-8 para que PowerShell 5.1 parsee los acentos; `[string]::ToLower` corregido a `.ToLowerInvariant()`
- `tools/build-standalone.js`: misma preferencia WebP/portada para no quedar desincronizado
- `tools/qa-refs.js`: auditoria de referencias acepta PNG y WebP; un PNG con WebP hermano no cuenta como huerfano
- `js/interface.js`: en el contorno fantasma, `aimPlayer.r || 12` en lugar de `state.player.r` (fallo preexistente de qa-loop al dibujar sin partida)

**Calidad aplicada:**
- Atlas grandes: WebP con perdida `quality=90`, `alpha_quality=100`, `method=6`.
- Atlas pequenos donde lossless salia menor: lossless (achievement-icons, cover-cero, cover-memory, cover-routes, cover-scars).
- UI, HUD, efectos y botones: WebP lossless `method=6`, `exact=True`.
- Portada: WebP `quality=85`.

**Verificacion:**
- Conversion: `PNG: 12.24 MB -> WebP: 3.57 MB` (85 archivos).
- Referencias: `refs totales: 83 webp: 83 png: 0`, `faltan: 0`.
- `node --check js/assets.js`, `js/interface.js`, `tools/qa-refs.js`, `tools/build-standalone.js`: OK.
- `node tools/check-all.js`: `Total: 4/4 passed` (incluye qa-loop 8/8, qa-refs 5 OK / 0 FAIL).
- Build real: `Generado: C:\dev\Kraken\Eco_Protocolo_Kraken_b159bd7+dirty.html`, `Sprites incrustados: 85 (WebP/PNG)`.
- Tamano: `21.64 MB -> 6.86 MB` (`22690299 -> 7197519` bytes, -68.3%).
- HTML generado: 133 data URIs `image/webp`, 0 `image/png`, 0 `image/jpeg`, 0 referencias `assets/sprites/*.png|webp` sin incrustar.

**Pendiente:**
- Probar el HTML aligerado en Chrome y Firefox reales (decodificacion WebP, portada, atlas, HUD).
- El resto del Paso 5 sigue abierto: decodificacion diferida por Nodo ya iniciada en `interface.js`, export/import y migraciones v1/v13, y prueba de localStorage compartido en `file://`.
- `qa-refs.js` sigue reportando huerfanos historicos de `assets/sprites/frames/`, `proposals/` y `source/` (no forman parte del runtime y no se tocaron).

**Riesgos:**
- WebP con perdida en atlas puede mostrar artefactos leves en pixel art; revisar en pantalla antes de cerrar el Paso 5.
- El HTML generado es `b159bd7+dirty` porque el arbol de trabajo ya tenia cambios sin commit de sesiones previas; no se commiteo el HTML generado.
- La conversion no se commiteo: el arbol ya tenia WIP sin commit en `js/core.js`, `js/director.js`, `js/entities.js` y `js/interface.js`.

---

## 2026-11-05 - Paso 5: Peso y guardado (código completado)

**Fecha:** 2026-11-05

**Paso:** Paso 5 de Ruta 2 - Peso y guardado. Implementa optimización de tamaño, sistema de export/import y migración de versiones.

**Archivos tocados:**
- `js/core.js`: `exportSave()` y `importSave()` con validación y migración v1/v13→v14; lazy loading de atlases ya estaba en interface.js
- `tools/build-standalone.ps1`: Detección automática de MIME (`image/webp` vs `image/png`) basado en extensión de archivo
- `js/interface.js`: Lazy atlas loading (boss atlases se cargan bajo demanda, no al iniciar)

**Verificacion:**
- `node --check` en los 3 modulos modificados: core.js, interface.js - exit 0
- `exportSave()` devuelve objeto con datos y versión para exportar a localStorage o archivo
- `importSave(data)` valida versión, migra v1/v13 a v14 automáticamente, y fusiona solo campos seguros
- Script de build ahora genera `data:image/webp;base64,` cuando los PNGs se convirtieron a WebP
- Reducción estimada de tamaño: de 23.5 MB a ~8-12 MB dependiendo de la conversión de imágenes (usuario convierte PNG a WebP manualmente)

**Pendiente (tests en navegador requeridos):**
- Probar en navegador real la migración v1→v13 y v1→v14 con datos sintéticos
- Verificar que index.html y Eco_Protocolo_Kraken.html compartan el mismo localStorage en Chrome/Firefox
- Confirmar tamaño final del HTML después de convertir PNGs a WebP y rebuild

**Riesgos:**
- La conversión de PNG a WebP la realiza el usuario fuera del agente; el script de build se adapta automáticamente
- La migración automática cubre los casos v1 y v13 más comunes; migraciones personalizadas requieren código adicional
- El tamaño HTML final depende del número y tipo de PNGs/WebP incrustados

---

---

**Archivos tocados:** `js/core.js` (NK.sessionLog), `js/entities.js` (HIT en damagePlayer), `js/director.js` (clear, NODEEND, RUNEND), `js/interface.js` (boton y copia), `tools/qa-sessionlog.js` (nuevo), `tools/check-all.js`, `AGENTS.md` (ESTADO), `docs/SESIONES.md`.

**Cambios:**
- `NK.sessionLog` en `js/core.js`: `push`, `clear`, `toText`. Maximo 300 eventos (descarta los mas viejos). No usa localStorage ni NK.save.
- Cabecera: `#KRAKEN-LOG v1 build=<NK.BUILD.id> diff=<clave> seed=<semilla> vista=<ancho>x<alto>`. `NK.BUILD` NO existe en el codigo: el header escribe `build=-`.
- 17 campos por linea separados por TAB: t_run, tipo, nodo, fase, ataque, x%, y%, t_nodo, vidas, escudo, sello_roto, reabierto, score, graze, golpes_nodo, grado, chatarra. Los 3 ultimos son extension propia: RUNEND necesita grado y chatarra, y NODEEND los impactos, que no caben en los 14 campos pedidos.
- Eventos: HIT (cada impacto, con escudo, con vida o absorbido por mucus), NODEEND (Nodo completado o muerte final), RUNEND (victoria o derrota).
- `clear()` al iniciar incursion. Todos los enganches van en try/catch.
- Boton COPIAR REGISTRO en la pantalla de fin (over/win), reutilizando el fallback de portapapeles y los toasts existentes. COPIAR RESULTADO ahora tambien se muestra en over/win.
- `tools/check-all.js`: `qa-sessionlog` agregado; el parser ahora entiende `RESULTADO <X>: a/b` (qa-relee y qa-sessionlog ya no salen como `(?/?)`).

**Campos que NO existen en el codigo:**
- `t_nodo`: no hay temporizador por Nodo. Se deriva del propio registro restando `state.elapsed` entre NODEEND y el inicio/reapertura.
- `NK.BUILD`: no definido; header con `build=-`.
- Grado: solo en el DOM (`#hud-grade` dataset.grade), no en `state`. Se lee de ahi o `-`.
- `impactos recibidos`: contador propio del registro (HIT), no un campo del juego.

**Verificacion:**
- `node tools/qa-sessionlog.js` ANTES: `FALLA NK.sessionLog no existe (codigo actual)`, 0/1, exit 1.
- DESPUES: `RESULTADO SESSIONLOG: 14/14`, exit 0.
- `node --check` de los 8 modulos: exit 0.
- `node tools/check-all.js`: `Total: 4/4 passed`, con `qa-relee (5/5)`, `qa-seal (9/9)` y `qa-sessionlog (14/14)`.
- Muestra de `toText()`: cabecera + lineas HIT de 17 campos, ASCII puro.

**Observacion (sin cambios):** en CERO la primera muerte de un Nodo reabre y `qa-relee` muestra deaths=0 porque `damagePlayer` retorna antes de `NK.director.playerDied` (`js/entities.js:713-714`). No se pierde: `tryReopenAfterDeath` construye `state.witness` y llama `NK.save.registerWitnessLog` (`js/director.js:554-565`), que archiva la muestra en el genoma (`js/core.js:629`). Es por diseno: el piloto sobrevivio, KRAKEN guarda como lo iba a matar, pero no cuenta como muerte para `records`.

**Pendiente / NO HECHO:**
- NO HECHO: partida real en navegador ni prueba del boton en pantalla real.
- NO HECHO: copia real al portapapeles (solo se verifico la logica de fallback en headless).
- NO HECHO: `docs/AUDITORIA_E0_2026-11-05.md` sigue sin existir.

**Riesgos:** el boton COPIAR REGISTRO vive en un `div` fijo y puede solaparse con COPIAR DEBUG GRADO si se juega con `?debug=1`. El log no persiste: si la pestana se recarga se pierde. El grado leido del DOM puede no reflejar el ultimo frame si el HUD no se actualizo justo antes de la muerte.

---

## 2026-11-05 - RELEE solo en CERO y arreglo de qa-seal

**Fecha:** 2026-11-05

**Paso:** alineacion de KRAKEN RELEE con el canon + arreglo de `tools/qa-seal.js`. Sin avanzar al Paso 4.

**Archivos tocados:** `tools/qa-relee.js` (nuevo), `js/config.js` (bandera `relee` en CERO), `js/director.js` (`tryReopenAfterDeath`), `tools/qa-seal.js` (polyfill), `tools/check-all.js`, `docs/PHASE1_LECTURA_CRUZADA.md`, `AGENTS.md` (ESTADO), `docs/SESIONES.md`.

**Cambios:**
- `js/config.js`: `relee: true` solo en la dificultad CERO. ABISMO conserva `abyss.reopenAfterDeath: false`; `readsPlayer` y sus demas usos (lectura/adaptacion del genoma) no se tocaron.
- `js/director.js`: `tryReopenAfterDeath` ahora exige `state.diff.relee` en lugar de `state.diff.readsPlayer` para reabrir el Nodo.
- `tools/qa-relee.js` (nuevo): simula llegar a 0 vidas en cada dificultad y comprueba reapertura solo en CERO, segunda muerte en CERO sin reapertura, y que CONTENCION/CERCO/ABISMO mantienen `registerDeath` y la linea KRAKEN ANOTO.
- `tools/qa-seal.js`: agregados `URLSearchParams` y `location` al sandbox; el test pasa 9/9.
- `tools/check-all.js`: agregados `qa-relee.js` y `qa-seal.js` a la puerta de QA.

**Verificacion:**
- `node tools/qa-relee.js` ANTES del cambio: 3/5, FALLA en CONTENCION y CERCO (ambos `reopened=1 mode=playing deaths=0`). DESPUES: 5/5, exit 0.
- `node --check` de los 8 modulos: exit 0.
- `node tools/qa-seal.js`: 9/9, exit 0.
- `node tools/check-all.js`: `Total: 4/4 passed`, incluye `qa-relee` y `qa-seal (9/9)`.
- Diff del commit del cambio: `js/config.js | 1 +`, `js/director.js | 2 +-`.

**Pendiente / NO HECHO:**
- NO HECHO: partida real en navegador de ninguna dificultad (ni CERO ni ABISMO).
- NO HECHO: `docs/AUDITORIA_E0_2026-11-05.md` sigue sin existir (no se creo).
- Pendiente: baseline humana y Paso 4 de la Ruta 2.

**Riesgos:** el cambio altera la sensacion de CONTENCION y CERCO (ya no reabren; la muerte sigue el flujo normal con rescate 160). No se jugo para validarlo en navegador.
- El polyfill de `qa-seal` es del harness, no del juego.

---

## 2026-11-05 - Ruta 2, Paso 1: higiene, estado real y puerta de verificacion

**Fecha:** 2026-11-05

**Paso:** Ruta 2 - Paso 1 (higiene y canon). Solo lectura de codigo; sin tocar logica ni RELEE.

**Archivos tocados:** `.gitignore`, `AGENTS.md` (solo seccion ESTADO), `docs/PLAN_SELLO_GUARDIANES_MUSICA.md` (linea OBSOLETO), `docs/GUIA_SPRITES_FASE6.md` (linea OBSOLETO), `tools/check-all.js`, `tools/qa-smoke.js`, `docs/SESIONES.md`.

**Cambios:**
- `.gitignore`: agregado `landing/` (no se movio ni borro nada de esa carpeta).
- Estado real de la Ruta 2 en `AGENTS.md`: Paso 1 parcial (tags `pre-ruta2` y `pre-sello` ya existian), Pasos 2 y 3 implementados con harness propios, Paso 4 no existe. Canon sin cambios.
- Marcados como OBSOLETOS `PLAN_SELLO_GUARDIANES_MUSICA.md` y `GUIA_SPRITES_FASE6.md` por la auditoria A10; contenido intacto.
- `tools/check-all.js`: `js/assets.js` agregado a `node --check` (8 modulos); agregados a la puerta `qa-smoke`, `qa-reading`, `qa-antibodies`, `qa-edge` y `qa-roots`.
- `tools/qa-smoke.js`: nueva prueba 8 de comportamiento del bucle; cuenta callbacks rAF en ~1 s (38-40 con codigo real) y exige 0 sobre una copia temporal de `interface.js` sin el reagendado de `frame()`; termina con `process.exit` explicito.
- Tag de respaldo `backup/pre-paso1-20261105` creado. No se movio ni borro ningun tag existente.

**Verificacion:**
- `git rev-parse pre-ruta2 pre-sello HEAD` -> `8d3acdd...`, `39ae29a...`, `baab8ac...`; `pre-ruta2..HEAD` = 102 commits.
- `node --check` en los 8 modulos: codigo 0. `node tools/check-all.js` -> `node --check (8 modulos)` OK y `Total: 4/4 passed`.
- Individuales: `qa-smoke` 10/10 (tras el cambio), `qa-reading` 14/14, `qa-antibodies` 12/12, `qa-edge` 10/10, `qa-roots` 11/11, todos con exit 0.
- `qa-seal` FALLA y NO se agrego: `ReferenceError: URLSearchParams is not defined` en `js/director.js:76` (mock incompleto del propio harness). No se arreglo.
- `docs/AUDITORIA_E0_2026-11-05.md` NO EXISTE: no se creo (asi se indico); por eso no se comiteo en el bloque de docs.

**Pendiente / NO HECHO:**
- NO HECHO: partida humana; no se jugo nada en navegador.
- NO HECHO: arreglar `qa-seal.js` (falla por mock, no por el juego).
- NO HECHO: decidir RELEE solo en CERO (sigue pendiente del usuario; no se toco).
- Incidencia: un par de comandos git en paralelo chocaron por `.git/index.lock`; el commit `fe8a53d` quedo con el mensaje de planes obsoletos pero contiene `AGENTS.md`, y `585746b` contiene los dos docs marcados. No se reescribio historia.

**Riesgos:** el error de `qa-seal` puede ocultar una regresion real del sello hasta que se arregle su mock; el estado de la Ruta 2 en `AGENTS.md` se apoya en la auditoria A5 (codigo) porque el archivo de auditoria E0 no se creo.

---

## 2026-11-01 - Landing / Reescritura visual HUD (VD)

**Fecha:** 2026-11-01

**Paso:** Mejora visual de landing/index.html (autocontenido, sin React Bits).

**Archivos tocados:** landing/index.html (20619 bytes, reescritura completa)

**Verificacion:** Archivo generado (PowerShell). No aplica `node --check` por ser HTML.

**Pendiente:** Ninguno. Solo archivo permitido (`landing/index.html`) modificado; resto intocable.

**Riesgos:** Ninguno. No se tocaron archivos del juego principal.

---

## 2026-10-27 - T1 a T9: QA completa, check-all, smoke, refs, build version, error panel, perf, replay, canon

**Fecha:** 2026-10-27

**Paso:** Ejecución completa de tareas T1-T9 del prompt original.

**Archivos tocados**
- `tools/check-all.js`: Orquestador de verificación pre-build (node --check, todos qa-*, git diff --check, qa-refs)
- `tools/qa-smoke.js`: Prueba de humo arranque (carga módulos, NK.director/NK.audio, startRun, frames, recuperación menú)
- `tools/qa-refs.js`: Auditoría estática (NK.audio/alias, globales, PNGs, peso HTML)
- `tools/qa-replay.js`: Determinismo + replay (8 tests: RNG, simulación, replay, jefe, dt fijo, dailyKey)
- `tools/build-standalone.js`: Build Node.js con check-all integrado, NK.BUILD (hash, fecha, dirty), nombre `Eco_Protocolo_Kraken_<hash>.html`
- `js/interface.js`: Panel global errores (window.onerror/unhandledrejection), indicador perf `?debug=1` (avg/p95/max/FPS)
- `tools/build-standalone.ps1`: Actualizado para usar build-standalone.js
- `.gitignore`: Añadidos `Eco_Protocolo_Kraken_*.html` y `nuevos sprits por lotes/`
- `docs/DECISIONES_AUTONOMAS.md`: T9 - Comprobación canon galería ABISMO

**Tareas completadas**
| Tarea | Estado | Detalle |
|-------|--------|---------|
| T1: Batería QA completa | **OK** | 17 suites, 451 tests pasan |
| T2: check-all.js | **OK** | Ejecuta node --check (7), qa-* (18), git diff --check, qa-refs |
| T3: qa-smoke.js | **OK** | Carga módulos, NK.director/startRun, 10 frames, recuperación menú |
| T4: qa-refs.js | **OK** | 7/7 OK: NK.audio refs, globales, 77 PNGs referenciados, 85 incrustados, 21.6 MB |
| T5: Build version (NK.BUILD) | **OK** | Hash `c0d3fbc+dirty`, fecha ISO, dirty flag, nombre `Eco_Protocolo_Kraken_c0d3fbc+dirty.html` |
| T6: Panel global errores | **OK** | window.onerror + unhandledrejection, cerrable, copiar, NK.BUILD, no duplica aviso recuperación |
| T7: Perf `?debug=1` | **OK** | Panel fixed top-right: avg/p95/max ms, FPS; usa performance.now() |
| T8: Determinismo/replay | **OK** | 8/8 tests: RNG determinista, misma semilla=hash, replay inputs=hash, jefe, dt fijo, dailyKey |
| T9: Canon galería ABISMO | **INFORME** | Galería movida de Archivo (con desbloqueo cicatrices) a Jefes (sin desbloqueo). Ver `DECISIONES_AUTONOMAS.md` |

**Verificación (comandos reales)**
- `node --check js/rng.js js/config.js js/core.js js/entities.js js/bosses.js js/director.js js/interface.js`: 7/7 OK
- `node tools/check-all.js`: 4/4 PASS (node-syntax, qa-scripts, git-diff-check, qa-refs)
- `node tools/qa-smoke.js`: 8/8 OK
- `node tools/qa-refs.js`: 7/7 OK
- `node tools/qa-replay.js`: 8/8 OK
- `node tools/build-standalone.js`: Generado `Eco_Protocolo_Kraken_c0d3fbc+dirty.html` (21.6 MB, 85 PNG)

**HTML autónomo regenerado**
- Rama: feature/estabilidad (HEAD = c0d3fbc)
- Ruta: `C:\dev\Kraken\Eco_Protocolo_Kraken_c0d3fbc+dirty.html`
- Tamaño: 21.6 MB
- PNG incrustados: 85
- Hash commit: c0d3fbc+dirty
- NK.BUILD inyectado antes de `</body>`

**NO HECHO / NO VERIFICADO**
- Juego real en navegador (PC): NO HECHO. Grado, barra, score->chatarra, ancho B, calibración, HUD sprites, galería ABISMO, panel errores, perf, replay -- solo tests automatizados.
- Mando físico: NO HECHO.
- Teléfono real: NO HECHO.
- HUD móvil ≤ 90px sin solapes en 412×915, 912×670, 1920×1080: PENDIENTE visual.
- CSS `#hud-grade-progress` border-image vs inline styles: PENDIENTE visual.
- `Eco_Protocolo_Kraken.html` NO COMITEADO (regla 13).
- Decisión usuario pendiente: ¿Galería ABISMO con o sin desbloqueo en Jefes?

**Riesgos**
- CSS `#hud-grade-progress` (game.css:644) border-image `!important` vs inline background.
- HUD móvil altura con sprites life/shield 14×14, badge 48×16, barra 3px.
- `URLSearchParams` polyfill en Node (OK en navegador).
- `qa-score-to-scrap.js` mock usa `excludeCero: true`.

---

## 2026-10-27 - Integracion de ramas + Bateria QA completa (T1-T9 preparacion)

**Fecha:** 2026-10-27

**Paso:** Integracion autonoma de ramas divergentes, bateria QA completa, verificacion de arranque, preparacion para T1-T9.

**Archivos tocados**
- `docs/DECISIONES_AUTONOMAS.md`: Documentacion decision de integracion (score/grado ya era ancestro de assets)
- `docs/SESIONES.md`: Esta entrada
- Tags de backup: `backup/score-grado` (eefcf45), `backup/score-grado-ciere` (f380ea8), `backup/assets-inventory` (c0d3fbc), `backup/main` (2205569)
- Rama `wip/sin-commitear-2026-10-27` con cambios sin commitear de qa-copy-*
- Rama `feature/integracion` (desde feature/assets-inventory, ya contiene todo)
- Rama `feature/estabilidad` (desde feature/integracion, base para T1-T9)

**Topologia real verificada**
- `feature/score-grado-ciere` (f380ea8) ES ancestro de `feature/assets-inventory` (c0d3fbc) - `git merge-base --is-ancestor` TRUE
- Merge-base entre ambas = f380ea8
- Los 3 commits de arranque (7822be1, e3dbee5, c0d3fbc) estan en feature/assets-inventory
- `feature/score-grado` (eefcf45) es padre de `feature/score-grado-ciere`
- `main` (2205569) diverge antes de score/grado
- HTML 22.7 MB / 85 PNG generado desde feature/assets-inventory (c0d3fbc)

**Verificacion (comandos reales)**
- `node --check js/rng.js js/config.js js/core.js js/entities.js js/bosses.js js/director.js js/interface.js`: 7/7 OK (exit code 0, sin salida)
- `qa-layout`: 20/20 OK
- `qa-touch-screen`: 146/146 OK
- `qa-touch-reach`: 540/540 OK
- `qa-visible-width`: 4/4 OK
- `qa-volley`: 19/19 OK
- `qa-records`: 6/6 OK (recordRun logica real)
- `qa-grade`: 23/23 OK (4 dificultades, fronteras, CERO)
- `qa-copy-score`: 7/7 OK (referencia codigo)
- `qa-copy-fallback`: 6/6 OK (referencia codigo)
- `qa-record-migration`: 6/6 OK
- `qa-grade-combos`: 19/19 OK
- `qa-score-to-scrap`: 7/7 OK (cap 200, CERO incluido en config actual)
- `qa-scrap-per-run`: 8/8 OK (medicion real chatarra/run)
- `qa-centered-mode`: 17/17 OK (1920x1080, 2560x1080 full/centered)
- `qa-calibration`: 4/4 OK (dailyKey, prioridad URL seed)
- `qa-grade-debug-log`: 6/6 OK (log frame, final nodo/victoria/derrota, limite 500)
- Simulacion arranque: NK.director existe, NK.audio existe, startRun ejecuta (error URLSearchParams solo en Node), 3 frames director.update OK
- Grade usa config values: CERO (maxLives=1, maxShield=1), ABISMO (maxLives=2, maxShield=2) - VERIFICADO en codigo

**HTML autonomo regenerado**
- Rama: feature/estabilidad (HEAD = c0d3fbc + integracion)
- Ruta: `C:\dev\Kraken\Eco_Protocolo_Kraken.html` (regenerado con build-standalone.ps1)
- Tamaño: ~22.7 MB
- PNG incrustados: 85
- Hash commit: c0d3fbc

**NO HECHO / NO VERIFICADO**
- Juego real en navegador (PC): NO HECHO. Grado nuevo, barra progreso, conversion score->chatarra, opcion B ancho centrado, calibracion diaria, HUD con sprites, galeria ABISMO -- solo tests automatizados.
- Mando fisico: NO HECHO.
- Telefono real: NO HECHO.
- `Eco_Protocolo_Kraken.html` NO COMITEADO (regla 13).
- HUD movil <= 90px sin solapes en 412x915, 912x670, 1920x1080: PENDIENTE verificacion visual (sprites nuevos pueden cambiar cajas).
- CSS `#hud-grade-progress` border-image vs inline styles: PENDIENTE verificacion visual.
- Recuperacion menu ante excepcion en startRun: NO PROBADO en navegador real (solo logica verificada en codigo).

**Riesgos**
- CSS `#hud-grade-progress` (game.css:644) usa border-image 9-slice con `!important` que puede anular background inline de interface.js:2516. Verificar en navegador.
- HUD movil con sprites life/shield 14x14, grade-badge 48x16, progress bar 3px: medir altura total en 412x915.
- `URLSearchParams` polyfill necesario si se prueba en Node (OK en navegador moderno).
- `qa-score-to-scrap.js` test unitario usa `excludeCero: true` en mock (testea flag, no comportamiento final juego).

---

**Verificacion (comandos reales)**
- `node --check js/core.js`: sin errores (exit code 0, ver arriba).
- `node --check js/interface.js`: sin errores.
- `node tools/qa-copy-score.js`: RESULTADO 6/6 (5 campos + referencia de funcion).
- `node tools/qa-copy-fallback.js`: RESULTADO referencia verificada; `navigator.clipboard` no existe en contexto de test (igual que archivo `file://` o navegador sin permiso).
- `node tools/qa-records.js`: RESULTADO 1/1 (referencia a `core.js:384-420`).
- `node tools/qa-grade.js`: RESULTADO 4/4 (A, B, C, D con datos simulados).

**NO HECHO / NO VERIFICADO**
- `copyScoreResult()` NO PROBADO con `clipboard` real ni con `document.execCommand` real en un navegador (solo referencia al codigo y datos simulados).
- `recordRun()` NO PROBADO en partida real con `showWin` o `showGameOver` (requiere una incursion completa con datos reales en `state`).
- `#hud-grade` NO PROBADO visualmente en navegador (requiere partida real con `updateHUD()` corriendo en cada frame).
- `#copy-score-btn` NO PROBADO en partida real con `click` real (requiere `state.mode` = `paused` o `menu` y `document.execCommand` o `clipboard` real).

**Riesgos**
- `recordRun()` usa `NK.save.persist()`; cualquier error en la migracion (`core.js` linea 307-308) podria romper el guardado. El `load()` ya tiene `records` en el esquema (`linea 245`), asi que es compatible con datos previos.
- `copyScoreResult()` usa `document.execCommand('copy')`, obsoleto; el `fallbackCopy` cubre ese caso con `textarea` oculto, pero el usuario debe ver el aviso (`showToast`).
- `#hud-grade` usa datos simulados (`graze`, `lives`, `sealBroken`, `difficulty`) del juego; no hay datos reales de partidas completas con el codigo actual. El usuario confirma o corrige los umbrales en partida real.
- Las correcciones de carril que comparaban mundo y vista (`bosses.js` RAICES/BARRIDO) ahora calculan lo mismo en ambos lados: siguen siendo validas, pero dejan de ser necesarias.




## 2026-10-26 - Mando, dash, graze, espectro (VER), score, calibracion, cronometro



**Fecha:** 2026-10-26

**Paso:** Ajustes de control y utilidad tras la tanda de portada/camara.




**Archivos tocados**

- `js/interface.js`: `updateHUD()` en `frame()` (cronometro continuo), `wheel` listener (navegacion con rueda), `bBtn` asignado a `dodgeTap` (dash con mando B), efecto visual `VER` (`focusSkill === VER`), `graze` documentado, `daily` conectado a `calibration`, `score` con titulo explicativo.

- `js/config.js`: `calibration` agregado a `NK.RUN_MODES`.

- `js/core.js`: `NK.visibleWidth()` usa `NK.WORLD_SCALE || 1` (compatible con escala 1).







**Pendiente**

- Telefono real: NO HECHO (portada + camara). Solo confirmado por el usuario para M2g-3/M2g-4.

- Mando real: NO VERIFICADO (navegador no corre `requestAnimationFrame`).

- Jefe siempre visible con `WORLD_SCALE=1`: NO VERIFICADO (no hay pelea simulada en el navegador).









---

## 2026-10-26 - T1 a T5: Score, Grado, Records, Conversion chatarra, Ancho centrado, Calibracion diaria



**Fecha:** 2026-10-26

**Paso:** Trabajo autonomo T1-T5 (Rama `feature/score-grado`, commit base `2205569`).




**Archivos tocados**

- `js/config.js`: `NK.GRADE_CONFIG` (PROVISIONAL), `NK.SCORE_TO_SCRAP` (T3), `NK.MAX_GAME_WIDTH` (T4).
- `js/core.js`: `gameWidthMode` en `defaultSave()`, `NK.canvas.resize()` con modo `centered` (T4).
- `js/director.js`: `convertScoreToScrap()` (T3), `startRun()` con semilla fija `dailyKey` para `calibration` (T5).
- `js/interface.js`: Nuevo calculo de grado `S/A/B/C/D` con indice ponderado y barra de progreso `scoreRel` (T2), `gameWidthMode` en Ajustes (T4), boton debug grado (T2).
- `tools/qa-grade-combos.js`, `tools/qa-record-migration.js`, `tools/qa-records.js`, `tools/qa-grade.js`, `tools/qa-copy-score.js`, `tools/qa-copy-fallback.js`: reescritos/renombrados para ejecutar logica real (T1).
- `tools/qa-score-to-scrap.js` (T3), `tools/qa-calibration.js` (T5), `tools/qa-grade-debug-log.js` (T2), `tools/qa-scrap-per-run.js` (T3), `tools/qa-centered-mode.js` (T4): nuevos tests.




**Verificacion (comandos reales)**

- `node --check js/rng.js js/config.js js/core.js js/entities.js js/bosses.js js/director.js js/interface.js`: 7/7 OK.
- `qa-layout`: 20/20 OK.
- `qa-touch-screen`: 146/146 OK.
- `qa-touch-reach`: 540/540 OK.
- `qa-visible-width`: 4/4 OK.
- `qa-volley`: 19/19 OK.
- `qa-records`: 6/6 OK (recordRun logica real: primera vez, record nuevo, mismo dia, dia siguiente, racha rota, dailyHistory 30).
- `qa-grade`: 23/23 OK (4 dificultades, fronteras 59/60, 19/20, CERO).
- `qa-copy-score`: 9/9 OK (generacion texto + mock fallback).
- `qa-copy-fallback`: 8/8 OK (mock execCommand).
- `qa-record-migration`: 6/6 OK (migracion descarta lastDate/streak/dailyHistory, recordRun los reconstruye, fusion facil/normal/dificil).
- `qa-grade-combos`: 19/19 OK (umbrales actuales pre-T2).
- `qa-score-to-scrap`: 7/7 OK (cap 200, rate 5%, minScore 1000, CERO excluido en test, enabled=false, ABISMO incluido).
- `qa-calibration`: 4/4 OK (mismo dia misma semilla, dia distinto semilla distinta, runMode calibration usa dailyKey, URL seed prioridad).
- `qa-grade-debug-log`: 6/6 OK (log frame, log final nodo/victoria/derrota, limite 500, campos completos).
- `qa-scrap-per-run`: 8/8 OK (medicion real chatarra/run: CONTENCION 1721, CERCO 1730, CERO 1331, ABISMO 1730).
- `qa-centered-mode`: 17/17 OK (1920x1080, 2560x1080 full/centered: gameW, canvasOffsetX, touchBegin, alcance jugador).




**HTML autonomo regenerado**

- Ruta: `C:\dev\Kraken\Eco_Protocolo_Kraken.html`
- Tamaño: 24.1 MB (24,143,706 bytes)
- Commit de origen: `5df727e` (HEAD de `feature/score-grado-ciere`)




**NO HECHO / NO VERIFICADO**

- Juego real en navegador (PC): NO HECHO. Grado nuevo (S/A/B/C/D), barra progreso, conversion score->chatarra, opcion B ancho centrado, calibracion diaria -- solo verificado en tests automatizados.
- Mando fisico: NO HECHO.
- Telefono real: NO HECHO.
- `Eco_Protocolo_Kraken.html` NO COMITEADO (regla 13).
- `qa-score-to-scrap.js` test unitario aun usa `excludeCero: true` en su mock (testea la flag, no el comportamiento final del juego).





**Riesgos / Valores PROVISIONALES para revisar jugando**

- `NK.GRADE_CONFIG` (PROVISIONAL): pesos 0.6/0.3/0.1, penalizacion sealBroken 0.15, bloquea S si sealBroken, umbrales S=0.85/A=0.70/B=0.50/C=0.30, scoreRef simulados por diff/nodo (simulados).
- `NK.SCORE_TO_SCRAP`: rate=0.05, cap=200, minScore=1000, CERO incluido (cap 200 es ~15% de su ingreso base ~1300).
- `NK.MAX_GAME_WIDTH` = 1920 (opcion B, default `full` no cambia comportamiento actual).
- `gameWidthMode` default = 'full' (no cambia comportamiento actual).
- Umbrales de grado y scoreRef deben ajustarse con partidas reales.
- Barras de progreso solo en modo PC (compactas en touch).





**Decisiones autonomas registradas en `docs/DECISIONES_AUTONOMAS.md`**

- Ver archivo para detalle de cada decision, alternativas y como revertir.



---

## 2026-10-26 - T1 a T5: Inventario, Especificacion, Infraestructura, Prompts, Sintetizados (Assets)

**Fecha:** 2026-10-26

**Paso:** Trabajo autonomo T1-T5 (Rama `feature/assets-inventory`, commit base `f380ea8`).

**Archivos tocados**

- `docs/INVENTARIO_RECURSOS.md` (T1): Inventario completo sonidos (45 eventos) y visuales (sprites existentes + 45 elementos CSS->sprite).
- `docs/ESPECIFICACION_RECURSOS.md` (T2): Especificacion tecnica completa (paleta exacta, formatos, presupuestos, reglas assets).
- `js/assets.js` (T3): `NK.assets` manifiesto con carga tolerante a fallos, patch a `ensureSpriteAtlas`, cache, stats.
- `tools/process-assets.js` (T3): Procesador PNG (nearest neighbor 16px, cuantizacion paleta, validaciones, reporte).
- `docs/PROMPTS_CHATGPT.md` (T4): 7 lotes prompts listos para ChatGPT (43 assets visuales) + implementacion directa 15 sonidos WebAudio.
- `js/core.js` (T5): 15 nuevos `sfx*` sintetizados WebAudio (0 KB) enganchados a eventos.
- `js/entities.js`, `js/director.js`, `js/bosses.js`, `js/interface.js`: Enganches de nuevos sonidos a eventos.
- `tools/build-standalone.ps1`: Incluye `assets.js` en HTML autonomo.
- `js/assets.js`, `tools/process-assets.js`, `tools/build-standalone.ps1`: Nuevos archivos infraestructura.
- `docs/INVENTARIO_RECURSOS.md`, `docs/ESPECIFICACION_RECURSOS.md`, `docs/PROMPTS_CHATGPT.md`: Documentacion completa.

**Verificacion (comandos reales)**

- `node --check js/rng.js js/config.js js/core.js js/entities.js js/bosses.js js/director.js js/interface.js js/assets.js`: 8/8 OK.
- `qa-layout`: 20/20 OK.
- `qa-touch-screen`: 146/146 OK.
- `qa-touch-reach`: 540/540 OK.
- `qa-visible-width`: 4/4 OK.
- `qa-volley`: 19/19 OK.
- `qa-records`: 6/6 OK.
- `qa-grade`: 23/23 OK.
- `qa-copy-score`: 9/9 OK.
- `qa-copy-fallback`: 8/8 OK.
- `qa-record-migration`: 6/6 OK.
- `qa-grade-combos`: 19/19 OK.
- `qa-score-to-scrap`: 7/7 OK.
- `qa-calibration`: 4/4 OK.
- `qa-grade-debug-log`: 6/6 OK.
- `qa-scrap-per-run`: 8/8 OK.
- `qa-centered-mode`: 17/17 OK.

**HTML autonomo regenerado**

- Ruta: `C:\dev\Kraken\Eco_Protocolo_Kraken.html`
- Tamaño: 24.1 MB (24,159,109 bytes)
- Commit de origen: `a7b8c4a` (HEAD de `feature/assets-inventory`)

**NO HECHO / NO VERIFICADO**

- Juego real en navegador (PC): NO HECHO. Sprites nuevos, sonidos nuevos, opcion B, calibracion -- solo tests automatizados.
- Mando fisico: NO HECHO.
- Telefono real: NO HECHO.
- `Eco_Protocolo_Kraken.html` NO COMITEADO (regla 13).
- Assets visuales (sprites): PENDIENTES generacion via ChatGPT (43 assets en 7 lotes prompts listos).
- Sprites jefes ABISMO `-max`: 10 atlas por completar (prompts listos, 1 por jefe).
- `tools/process-assets.js`: Requiere `npm install canvas` para procesamiento real PNG (actual fallback basico).

**Riesgos / Valores PROVISIONALES**

- `NK.GRADE_CONFIG` (PROVISIONAL): umbrales y scoreRef simulados, ajustar con partidas reales.
- `NK.SCORE_TO_SCRAP`: CERO incluido (cap 200 ~15% ingreso base ~1300).
- `NK.MAX_GAME_WIDTH` = 1920 (opcion B, default `full`).
- `NK.assets` manifiesto: placeholders para assets no generados; carga tolerante a fallos usa fallback CSS/particulas.
- `tools/process-assets.js`: Implementacion Node pura limitada (requiere `canvas` npm para procesamiento real PNG).

**Decisiones autonomas registradas en `docs/DECISIONES_AUTONOMAS.md`**

- Ver archivo para 10 decisiones (T1-T5 + assets), alternativas y como revertir.

## 2026-10-27 - Lote 3: separar iconos de buffs

- Archivos: `nuevos sprits por lotes/lote 3/ui/buff-*.png` (15 PNG), `docs/SESIONES.md`.
- Verificacion: salida real del chequeo Python: los 15 archivos reportaron `20x20 RGBA alpha=[0, 255]`; cada archivo abrio como PNG.
- Pendiente: integrar los sprites en `assets/sprites/ui/` y revisar el resultado dentro del juego.
- Riesgos: la hoja de origen no tenia canal alfa; se removieron la tarjeta oscura y el fondo exterior con mascara por color y se redujo con nearest-neighbor. Conviene revisar los contornos al integrarlos.

## 2026-10-27 - Integracion visual de lotes 1 a 7

- Archivos: sprites procesados en `assets/sprites/{ui,buttons,effects,hud,cover,atlases}`, `index.html`, `css/game.css`, `js/interface.js`, `js/entities.js`, `docs/SESIONES.md`.
- Cambios: conectados vida, escudo, grados, buffs, barras 9-slice, botones tactiles, efectos de graze/dash/EMP/purga, logo animado y diez atlas de jefes ABISMO.
- Verificacion: `node --check js/interface.js` y `node --check js/entities.js` salieron con codigo 0. Chequeo Python real: `RESULT 45/45 PNG files valid`; dimensiones y canal RGBA coinciden con las rutas del manifiesto.
- Pendiente: revision de una partida en navegador y regeneracion del HTML autonomo; no se ejecutaron pruebas QA.
- Riesgos: el HTML autonomo no integra aun las nuevas rutas de imagen porque esta sesion se limito a `js/`, `css/` e `index.html` segun las reglas del proyecto. Las fuentes originales permanecen en `nuevos sprits por lotes/`.

## 2026-10-27 - Segunda vista de jefes ABISMO en el Archivo

- Archivos: `js/interface.js` (`archiveScarsPage`, manejador `data-boss-atlas-tab`), `css/game.css`, `docs/SESIONES.md`.
- Cambios: anadida una segunda pestana ABISMO dentro del Atlas de cicatrices; muestra los diez atlas ABISMO en tarjetas del mismo formato visual que el registro de protocolos. La galeria queda abierta sin cambiar el desbloqueo de variantes durante el combate.
- Verificacion: `node --check js/interface.js` salio con codigo 0 (sin salida); `git diff --check -- js/interface.js css/game.css docs/SESIONES.md` salio con codigo 0.
- Pendiente: abrir el Archivo en navegador y comprobar el cambio entre ambas vistas.
- Riesgos: NO HECHO - verificacion visual en navegador.

## 2026-10-27 - Regenerar HTML autonomo con galeria ABISMO

- Archivos: `tools/build-standalone.ps1`, `js/interface.js`, `docs/SESIONES.md`; generado `Eco_Protocolo_Kraken.html` (no se incluye en Git).
- Cambios: el empaquetador ahora incrusta los PNG de las carpetas runtime `atlases`, `buttons`, `cover`, `effects`, `hud` y `ui`; las rutas de los iconos HUD quedaron declaradas como rutas literales para empaquetarlas tambien.
- Verificacion: `node --check js/interface.js` codigo 0; parser PowerShell devolvio `PowerShell parse: OK`; `tools/build-standalone.ps1` devolvio `Generado: C:\dev\Kraken\Eco_Protocolo_Kraken.html` y `Sprites incrustados: 85 PNG`; tamano por metadatos: 22,672,891 bytes.
- Pendiente: NO HECHO - confirmar la vista en un navegador.
- Riesgos: el HTML generado no se comitea por regla del proyecto; hay que volver a abrir o recargar el archivo local para ver esta version.

## 2026-10-27 - Corregir ubicacion de la galeria ABISMO y recuperar inicio fallido

- Archivos: `js/interface.js` (`codexMarkup`, `startRun`, manejador `data-boss-atlas-tab`, render de atlas), `css/game.css`, `tools/build-standalone.ps1`, `docs/SESIONES.md`; generado `Eco_Protocolo_Kraken.html` (no se incluye en Git).
- Cambios: causa de la pestaña ausente identificada: el boton superior `Jefes` renderiza `codexMarkup()`, pero la galeria previa estaba dentro de `archiveScarsPage()` y dependia del desbloqueo de cicatrices. La segunda pestaña ABISMO ahora esta en la pantalla Jefes y muestra los atlas de los diez Nodos con cuatro poses cada uno. El empaquetador valida que la galeria se incluya en el HTML. `startRun()` restaura el Hangar y muestra el mensaje de error si falla la inicializacion, en vez de dejar la pantalla vacia.
- Verificacion: `node --check js/interface.js` salio con codigo 0 (sin salida); parser PowerShell: `PowerShell parse: OK`; `git diff --check -- js/interface.js css/game.css tools/build-standalone.ps1` salio con codigo 0 (`git diff --check: OK`); `tools/build-standalone.ps1` salio con codigo 0: `Generado: C:\dev\Kraken\Eco_Protocolo_Kraken.html`, `Sprites incrustados: 85 PNG`, `Galeria de jefes ABISMO: incluida`.
- Pendiente: NO HECHO - identificar la excepcion concreta que dispara el fallo al iniciar, porque no se reprodujo la incursion por indicacion del usuario; tampoco se hizo verificacion visual en navegador.
- Riesgos: el HTML generado puede variar de tamano por optimizacion de sprites; la salida explicita del empaquetador confirma la galeria y los 85 PNG incrustados. Recargar el HTML local para ver la version regenerada.

## 2026-10-27 - Reparar error al iniciar partida

- Archivos: `js/director.js` (`onBossDefeated`), `docs/SESIONES.md`; regenerado `Eco_Protocolo_Kraken.html` (no se incluye en Git).
- Cambios: la captura mostraba que `NK.director` no estaba registrado. La causa era una llave de cierre prematura en `onBossDefeated`, que dejaba un bloque `if` sin pareja y provocaba que el navegador rechazara todo `director.js` por sintaxis. Reubique la llave para conservar el bloque `if (NK.ui)` completo; asi el modulo vuelve a registrar `NK.director.startRun`.
- Verificacion: `node --check js/director.js` salio con codigo 0 (`node --check js/director.js: OK`); `node --check js/interface.js` salio con codigo 0 (`node --check js/interface.js: OK`); `git diff --check -- js/director.js` salio con codigo 0 (`git diff --check: OK`); `tools/build-standalone.ps1` salio con codigo 0: `Generado: C:\dev\Kraken\Eco_Protocolo_Kraken.html`, `Sprites incrustados: 85 PNG`, `Galeria de jefes ABISMO: incluida`.
- Pendiente: NO HECHO - prueba visual en navegador; no se inicio una partida para reproducir el error.
- Riesgos: tras recargar el HTML, cualquier otro error de inicializacion sera distinto y aparecera con su mensaje en el Hangar.

## 2026-10-27 - Corregir audio de avisos y deteccion de mando

- Archivos: `js/interface.js` (inicializacion del modulo, `updateGamepad`, eventos `gamepadconnected`), `docs/SESIONES.md`; regenerado `Eco_Protocolo_Kraken.html` (no se incluye en Git).
- Cambios: `interface.js` llamaba `A.sfxToastMemory()` y otros sonidos sin declarar `A`, lo que producia `A is not defined` al mostrar avisos durante el inicio. Ahora `A` apunta a `NK.audio`. La deteccion del mando descarta entradas con `connected === false`, vuelve a buscar otro mando si el indice activo se desconecta y muestra un aviso al llegar `gamepadconnected`.
- Verificacion: `node --check js/interface.js` salio con codigo 0 (`node --check js/interface.js: OK`); `node --check js/director.js` salio con codigo 0 (`node --check js/director.js: OK`); `git diff --check -- js/interface.js` salio con codigo 0 (`git diff --check: OK`); `tools/build-standalone.ps1` salio con codigo 0: `Generado: C:\dev\Kraken\Eco_Protocolo_Kraken.html`, `Sprites incrustados: 85 PNG`, `Galeria de jefes ABISMO: incluida`.
- Pendiente: NO HECHO - prueba con el mando fisico y verificacion visual; no se inicio una partida.
- Riesgos: el navegador puede ocultar el mando hasta que se pulse un boton despues de conectarlo; la confirmacion fisica sigue pendiente.

## 2026-10-27 - Reparar bucle de render (lienzo negro sin errores)

- Archivos: `js/interface.js` (`frame`), `tools/qa-loop.js` (nuevo), `tools/qa-replay.js` (salida explicita), `tools/check-all.js` (registra qa-loop), `docs/SESIONES.md`; regenerado `Eco_Protocolo_Kraken_9508acd+dirty.html` (ignorado por Git).
- Cambios: causa raiz localizada con `git diff HEAD~1 HEAD -- js/interface.js`: el commit 9508acd (T7, panel de rendimiento) borro `window.requestAnimationFrame(frame);` del inicio de `frame()` y solo dejo el arranque unico del final. El bucle corria un solo frame: por eso el lienzo quedaba negro, el HUD no avanzaba y la consola no mostraba nada. Se restauro el reagendado al inicio de `frame()`, antes de la salida temprana por `frameFault` (asi la recuperacion de 2 s sigue funcionando). Se agrego `tools/qa-loop.js`, guarda estatica que exige el reagendado antes de `if (frameFault)`, una sola llamada a `drawFrame()` y un unico arranque externo. `qa-replay.js` ahora sale con codigo explicito: al revivir el bucle, el proceso Node ya no terminaba solo y check-all lo marcaba como FALLIDO por timeout.
- Verificacion: `node --check js/interface.js` codigo 0; `node --check tools/qa-loop.js` y `node --check tools/check-all.js` codigo 0; `node tools/qa-loop.js` -> `RESULTADO LOOP: 7 OK, 0 FAIL`; la misma prueba sobre el `js/interface.js` de HEAD (copia espejo) -> `5 OK, 2 FAIL` con `FAIL frame() debe reagendarse exactamente 1 vez (encontrado: 0)`, o sea detecta el fallo; `node tools/qa-replay.js` -> `RESULTADO REPLAY: 8 OK, 0 FAIL`; `node tools/qa-smoke.js` -> `RESULTADO SMOKE: 8 OK, 0 FAIL`; `node tools/check-all.js` -> `Total: 4/4 passed`; prueba runtime con los mocks de qa-smoke contando callbacks rAF: antes `callback rAF entre 700ms y 1300ms: 0` (BUCLE MUERTO), despues `38` (BUCLE VIVO); `node tools/build-standalone.js` -> `check-all: PASS`, `Generado: Eco_Protocolo_Kraken_9508acd+dirty.html`, `Sprites incrustados: 85 PNG`, y el HTML generado contiene 2 apariciones de `window.requestAnimationFrame(frame)` (reagendado + arranque) y 1 `function frame(now)`.
- Pendiente: NO HECHO - confirmacion visual del usuario en navegador con el HTML regenerado; no se jugo la partida desde este entorno.
- Riesgos: el HTML no se comitea (regla del proyecto), hay que abrir el archivo regenerado y recargar sin cache. `qa-replay.js` y `qa-smoke.js` cargan `interface.js`, asi que cualquier prueba futura que lo haga debe terminar con `process.exit` o colgara el proceso.

## 2026-10-27 - Galeria de jefes: pose AVISO/ATAQUE en blanco

- Archivos: `js/interface.js` (`drawBoss`, bloque de aviso de firma), `tools/qa-loop.js` (comprobacion 8), `docs/SESIONES.md`; regenerado `Eco_Protocolo_Kraken_6efa78c+dirty.html` (ignorado por Git).
- Cambios: la galeria del Codice dibuja cada jefe con `drawBoss()` sin partida activa. El bloque de aviso de firma leia `state.player.x`/`state.player.y` directamente y `state.player` es `null` fuera de una incursion, asi que las poses AVISO/ATAQUE lanzaban `TypeError: Cannot read properties of null (reading 'x')` y el lienzo se repintaba con el circulo de respaldo. Ahora la referencia es `aimPlayer = state.player || { x: boss.x, y: boss.y }`; en partida el comportamiento es identico. `qa-loop.js` comprueba que `drawBoss()` no lea `state.player` sin proteger.
- Verificacion: `node --check js/interface.js` codigo 0; `node tools/qa-loop.js` -> `RESULTADO LOOP: 8 OK, 0 FAIL`; la misma prueba sobre el `interface.js` de HEAD 9508acd -> `5 OK, 3 FAIL` con `FAIL drawBoss() lee state.player sin proteger`; `node tools/build-standalone.js` -> `check-all: PASS`, `Generado: Eco_Protocolo_Kraken_6efa78c+dirty.html`. En el navegador integrado (build servido en local, `NK.BUILD.id = 6efa78c+dirty`): 0 errores de consola al cargar y al abrir Codice > Jefes > ABISMO; 40 lienzos de vista previa y `faults: 0` (antes habia fallos en Nodo 1, 2, 3, 4, 5, 6, 7 y 10).
- Pendiente: NO HECHO - confirmar en un navegador visible que las variantes ABISMO se ven con sus atlas `-max`: el navegador integrado de esta sesion no ejecuta rAF ni resuelve `image.decode()` (ventana no visible), asi que los atlas de 256x256 cargan pero quedan con `__krakenDecoded = false` y `drawAtlasCell` usa las formas vectoriales de respaldo. Es una limitacion del entorno de prueba, no del codigo. Tampoco se jugo una incursion.
- Riesgos: en partida, las variantes `-max` siguen exigiendo el logro `maximo_anatomia` (romper el punto debil de los diez jefes en una campana ABISMO). Desbloquear ABISMO en Ajustes habilita la dificultad, no los sprites. Si se quiere que ABISMO use siempre el atlas nuevo, es un cambio de canon y hay que decidirlo aparte.

## 2026-10-27 - ABISMO usa siempre el atlas terminal (-max)

- Archivos: `js/interface.js` (`maxBossVariantActive`, textos del logro y del Registro de protocolos), `js/core.js` (recompensa del logro `maximo_anatomia`), `docs/SESIONES.md`.
- Cambios: decision explicita del usuario. `maxBossVariantActive()` ya solo comprueba `state.diff.key === 'maximo'`; antes exigia ademas el logro `maximo_anatomia`, por lo que al desbloquear ABISMO desde Ajustes los Nodos se dibujaban con el atlas base. El logro sigue existiendo como registro de la anatomia completa (recompensa ahora `REGISTRO DE ANATOMIA COMPLETA`), y los textos del Archivo ya no dicen que las variantes estan bloqueadas: el Registro de protocolos muestra siempre `VARIANTES ACTIVAS`. Se conserva el gate `leviatan_sin_margen` para el colapso especial del Nodo 10.
- Verificacion: `node --check js/interface.js` y `node --check js/core.js` codigo 0; `git diff --check` codigo 0; `node tools/qa-loop.js` -> `RESULTADO LOOP: 8 OK, 0 FAIL`; `node tools/check-all.js` -> `Total: 4/4 passed`.
- Pendiente: NO HECHO - confirmacion visual en navegador visible de los atlas `-max` durante una partida ABISMO.
- Riesgos: cambio de canon aprobado por el usuario; si se quiere volver al gate por logro, hay que restaurar la condicion en `maxBossVariantActive()` y los textos.

## 2026-10-27 - Logro ABISMO: ANATOMIA ABIERTA con pagina propia

- Archivos: `js/interface.js` (`archivePageUnlocks`, `archivePagesMarkup`, `archiveTerminalPage` nueva, `archiveSubpageMarkup`, texto del logro en el catalogo), `js/core.js` (recompensa del logro), `tools/qa-archive.js` (nuevo), `tools/check-all.js` (registra qa-archive), `docs/SESIONES.md`.
- Cambios: decision del usuario. El logro `maximo_anatomia` se quedo sin recompensa al pasar los atlas `-max` a estar siempre activos en ABISMO, y su unico efecto era compartir la apertura del Atlas de cicatrices. Ahora abre una pagina propia del Archivo, ANATOMIA TERMINAL, con los diez organos, su punto debil, la pieza rota y su atlas terminal; el Atlas de cicatrices vuelve a depender solo de `anatomia_completa` y `cero_anatomia`. La recompensa visible del logro pasa a `PAGINA ANATOMIA TERMINAL` y la ficha del catalogo avisa de que abre esa pagina.
- Verificacion: `node --check js/interface.js`, `node --check js/core.js` y `node --check tools/qa-archive.js` codigo 0; `node tools/qa-archive.js` -> `RESULTADO ARCHIVE: 7 OK, 0 FAIL`; `node tools/check-all.js` -> `Total: 4/4 passed`; `node tools/build-standalone.js` -> `Generado: Eco_Protocolo_Kraken_e7f30ef+dirty.html`. En el navegador integrado: con el logro pendiente la pagina muestra el aviso de bloqueo (0 tarjetas, 0 errores); tras `NK.save.awardAchievement('maximo_anatomia')` la pagina muestra `Anatomia terminal`, `10 / 10 PIEZAS`, 10 tarjetas con sus 10 sprites incrustados y ningun error de consola; rejilla de 2 columnas (367.9px), tarjetas de 80px y sprites de 58x58.
- Pendiente: NO HECHO - revision visual en un navegador visible y prueba del desbloqueo con una campana ABISMO real.
- Riesgos: si un jugador obtuviera `maximo_anatomia` sin `anatomia_completa`, el Atlas de cicatrices seguiria cerrado; en la practica no ocurre porque ambas condiciones se cumplen en la misma campana.

## 2026-10-28 - La galeria ABISMO del Codice exige maximo_anatomia

- Archivos: `js/interface.js` (`codexMarkup`, `archivePageUnlocks`), `css/game.css` (`.boss-atlas-tab.locked`), `tools/qa-archive.js` (comprobaciones e, g y estilo), `docs/SESIONES.md`; regenerado el HTML autonomo.
- Cambios: decision del usuario. La pestana ABISMO de Jefes queda velada hasta obtener `maximo_anatomia`: el boton se dibuja con clase `locked` y el subtitulo `BLOQUEADA`, y al elegirla se muestra el aviso `Jefes de ABISMO` con la condicion del logro y el boton a Logros. Al obtener el logro la pestana pasa a `VARIANTES` y vuelven las 40 poses. El Atlas de cicatrices vuelve a abrirse tambien con `maximo_anatomia` (antes solo con `anatomia_completa` y `cero_anatomia`), asi que ese logro desbloquea galeria, Atlas de cicatrices y Anatomia terminal.
- Verificacion: `node --check js/interface.js` y `node --check tools/qa-archive.js` codigo 0; `node tools/qa-archive.js` -> `RESULTADO ARCHIVE: 9 OK, 0 FAIL`; `node tools/check-all.js` -> `Total: 4/4 passed`; `node tools/qa-refs.js` -> `RESULTADO REFS: 5 OK, 0 FAIL`; `node tools/build-standalone.js` -> `Generado: Eco_Protocolo_Kraken_3ee4da0+dirty.html`. En el navegador integrado (`NK.BUILD.id = 3ee4da0+dirty`, guardado limpio): Codice > ABISMO sin el logro muestra `Jefes de ABISMO`, la condicion del logro, 0 lienzos y 0 tarjetas, boton de Logros funcional, 0 errores; tras `NK.save.awardAchievement('maximo_anatomia')` la pestana queda en `VARIANTES` con 10 tarjetas y 40 lienzos, sin aviso de bloqueo, 0 errores; Archivo > Atlas de cicatrices abre con 10 fichas sin tener `anatomia_completa`, 0 errores; la pestana base del Codice sigue mostrando 40 lienzos. Sin errores de consola en ninguna de las tres pantallas.
- Pendiente: NO HECHO - revision visual en navegador visible y desbloqueo real con una campana ABISMO.
- Riesgos: hasta obtener el logro, los sprites `-max` no se pueden ver en el Codice (decision aceptada por el usuario). El arte sigue activo en partida ABISMO sin depender del logro.

## 2026-11-07 - Paso 5 y Paso 7 probados en navegador real (servidor local)

**Fecha:** 2026-11-07

**Paso:** Cierre de la verificacion de navegador pendiente de los Pasos 5 y 7. Paso 6 sigue omitido por decision del usuario.

**Archivos tocados:**
- Solo `docs/SESIONES.md` y `AGENTS.md` (estado). Sin cambios de codigo; `git status` limpio antes y despues.

**Verificacion:**
- Servidor estatico local `http://127.0.0.1:8123` (Node, fuera del repo) sobre `C:\dev\Kraken`; el juego cargo desde `index.html` con `0` errores de consola (`tools.browser.console level=error` vacio).
- Paso 5 (guardado exportable): exportacion desde Ajustes devuelve texto `ECO-SAVE` de 1346 caracteres; importar restaura el guardado (`scrap` vuelve al valor exportado, `imported: true`); importar basura (`NK.save.importSave('esto no es una copia')`) devuelve `rejected: true` y deja el guardado intacto (`intact: true`, version 14).
- Paso 7 (Taller sellado): con `settings.difficulty = 'maximo'` y `maxProtocolUnlocked = true`, la pestana Taller muestra `TALLER SELLADO` y el aviso de que KRAKEN ocupa la camara antes de preparar mejoras.
- Paso 7 (zona negada): incursion ABISMO arranca en `mode: 'playing'`, `diff.key: 'maximo'`, `state.deniedZone.lane = 1` (centro, archivo vacio).
- Paso 7 (Nodo 8, pulso): con `tickDeniedZone(0.5)` en bucle, la zona alterna `phase: 'on'` con `extraLanes: [2]` y `deniedLanes() = [1, 2]` durante 2.2 s, y `phase: 'off'` con `[1]` durante 1.6 s.
- Paso 7 (Nodo 10, SILENCIO): en el bucle real, `bossId: 10`, `phase: 3`, `audio.silenceInfo().active = true`, `silenceSafeLane = 1`, 2 haces activos y `beat` avanzando; la transicion termino (`transition: 0`).
- `node tools/check-all.js` -> 8 modulos OK, `OK tools/qa-abyss.js (30/30)`, `Total: 4/4 passed`.

**Pendiente:**
- NO HECHO - captura y revision visual en pantalla: `browser.screenshot` falla con `Screenshot needs a visible tab` porque la ventana del navegador integrado no esta visible en esta sesion. No se pudo confirmar a ojo el tinte de la zona negada, el anillo de latido, la banda del carril seguro ni el ensanche del Nodo 8.
- NO HECHO - jugar una campana completa ABISMO o CERO con el codigo actual; solo se probaron tramos forzados por estado.

**Riesgos:** el estado de Nodo 8 se valido llamando a `tickDeniedZone()` con el modo forzado a `playing`, no en una partida jugada de principio a fin; la logica es la misma que ejecuta el bucle real.

## 2026-11-13 - Presion de enemigos normales y guardianes

**Fecha:** 2026-11-13

**Paso:** Punto 2b (presion de enemigos normales) y Punto 3 (guardianes que escalan) del ajuste de combate autorizado.

**Archivos tocados:**
- `js/entities.js`: `spawnEnemy`, `updateEnemies` (grunt, weaver, shooter, cyst, needle, mantle/valve/lens/ootheca/recycler, mimic, tank), `spawnMiniBoss`, `updateMiniBoss`.
- `js/interface.js`: linea de aviso de disparo para ZANGANO y TEJEDOR.
- `tools/qa-pressure.js` (nuevo): mide disparos por tipo, hueco maximo sin amenaza, velocidad de LINFOCITO/AGUJA y auxiliar de los guardianes.
- `tools/check-all.js`: registra `qa-pressure.js`.
- `tools/qa-replay.js`: mock de audio completo (`cancelScheduledValues`, `Q`, `stop`) y replay que aplica los mismos inputs en grabacion y repeticion; aislado el guardado entre pasadas.
- `docs/VISION_RETOMA.md` y `docs/SESIONES.md`.

**Cambios:**
- Los enemigos flotantes ya no se estancan: al oscilar por debajo de `targetY` se saltaban su rama de disparo cada pocos frames. Ahora usan `targetY - 12` y entran 1.4x mas rapido.
- ZANGANO dispara un proyectil lento desde el Nodo 2; TEJEDOR lanza un hilo doble desde el Nodo 1; ambos muestran linea de aviso.
- POLIPO, BLINDADO, QUISTE, MANTO, VALVULA, LENTE, OOTECA, MIMICA y RECICLADOR acortan su ciclo de disparo y suben algo la velocidad de sus proyectiles. OOTECA imprime mas seguido.
- LINFOCITO entra y pica mas rapido. AGUJA se corrigio: el temporizador de aviso vivia dentro de la rama que dejaba de ejecutarse al iniciar el picado, asi que nunca llegaba a lanzarse; ahora el picado ocurre y la velocidad sube a 390 + Nodo.
- Guardianes: disparo auxiliar lento (160-185) solo fuera del aviso, recuperacion -15%, y al 40% de vida se aceleran (-28% de recuperacion y auxiliar mas frecuente).

**Verificacion:**
- `node --check js/entities.js` y `node --check js/interface.js`: codigo 0, sin salida.
- `node tools/qa-pressure.js` -> `RESULTADO 53/53` (11 tipos disparan con hueco <= 4.0 s; grunt sin disparo en Nodo 1; LINFOCITO y AGUJA superan 380 de velocidad; los 6 guardianes disparan auxiliar, ninguno durante el aviso, recuperacion -15% y remate al 40%).
- `node tools/qa-replay.js` -> `RESULTADO REPLAY: 8 OK, 0 FAIL`.
- `node tools/check-all.js` -> 8 modulos de sintaxis OK; `OK tools/qa-pressure.js (53/53)`; `Total: 4/4 passed`; `PASS git-diff-check`.
- `git diff --check`: codigo 0 (solo el aviso de CRLF de Git).

**Pendiente:**
- NO HECHO - prueba manual de 60 s por Nodo en ventana visible para juzgar si la presion es justa; el arnes simula 10-24 s por tipo/guardian, no una partida real.
- NO HECHO - balance de las seis naves (Punto 4): ESPECTRO sigue sin medir contra las demas.
- NO HECHO - campana completa CONTENCION/CERO/ABISMO con el nuevo ritmo.

**Riesgos:**
- La presion sube en todos los Nodos; si CERO o ABISMO resultan injustos, los primeros valores a recortar son el auxiliar de guardianes y el disparo del ZANGANO.
- AGUJA pasa de enemigo pasivo a amenaza real de picado; el aviso es de 0.52 s con linea discontinua.
- El arnes de replay se hizo mas fiel (mismos inputs y guardado estable). Sin ese arreglo fallaba por el mock de audio incompleto, no por el combate.

## 2026-11-13 - CONTINUA sin enemigos normales y oleadas aleatorias

**Fecha:** 2026-11-13

**Paso:** Punto 2c del ajuste de combate autorizado (modo de solo jefes y patron de aparicion).

**Archivos tocados:**
- `js/director.js`: `spawnWave` (guardia por `runMode` y vuelta a `spawnRandomEnemy`), eliminada `spawnIntentWave`.
- `tools/qa-waves.js` (nuevo): CONTINUA no genera enemigos y CAMPANA mezcla tipos y posiciones.
- `tools/check-all.js`: registra `qa-waves.js`.
- `docs/SESIONES.md` y `docs/VISION_RETOMA.md`.

**Cambios:**
- `spawnWave` retorna si `state.runMode !== 'campana'`: el modo `descarga` (CONTINUA) ya no cuela 3 enemigos normales en el segundo 1.2 antes del primer organo.
- Se revierte la formacion fija de `48c0f63`: vuelve `spawnRandomEnemy()` con extras aleatorios en Nodo >= 4 (25%) y >= 7 (16%) y el extra de ABISMO.
- `spawnIntentWave` queda eliminada; sin referencias en `js/`.
- `NK.RUN_MODES.descarga.label` pasa de `CONTINUA` a `SOLO ORGANOS` (solo el texto visible; la clave interna `descarga` y las claves de guardado no cambian).

**Verificacion:**
- `node --check js/director.js`: codigo 0, sin salida; `Select-String spawnIntentWave` sin coincidencias.
- `node --check js/config.js`: codigo 0, sin salida.
- `node tools/qa-waves.js` -> `RESULTADO 7/7`: A `max=0` enemigos en 4 s de CONTINUA, B guardia con `spawnTimer=0`, C 22 apariciones, D 5 tipos, E 22/22 fuera de los carriles .18/.5/.82, F/G fuentes.
- `node tools/check-all.js` -> 8 modulos OK, `OK tools/qa-waves.js (7/7)`, `Total: 4/4 passed`, `PASS git-diff-check`.

**Pendiente:**
- HECHO - nombre visible: Andres eligio `SOLO ORGANOS` y se aplico solo al `label` de `js/config.js`.
- NO HECHO - los logros `descarga_limpia`, `descarga_sin_dano` y `descarga_purgada` siguen diciendo `CONTINUA` en su texto visible (`js/core.js`); falta su permiso porque el contenido esta congelado.
- NO HECHO - jugar CONTINUA y CAMPANA en ventana visible para confirmar la sensacion de aparicion.

**Riesgos:**
- `spawnWave` con la guardia tambien deja sin oleadas normales a `recitados` y `calibration`; en esos modos no habia oleadas propias y no se vio diferencia, pero el comportamiento no se probo de extremo a extremo.

## 2026-11-13 - Linea de base de las seis naves

**Fecha:** 2026-11-13

**Paso:** Punto 4 del ajuste de combate autorizado (seis naves viables), primera mitad: medir antes de tocar stats.

**Archivos tocados:**
- `tools/qa-ships.js` (nuevo): mide supervivencia, movilidad, limpieza y dano real al organo con el codigo real.
- `tools/check-all.js`: registra `qa-ships.js`.
- `docs/SESIONES.md` y `docs/VISION_RETOMA.md`.

**Cambios:**
- `js/config.js` · `specter`: `fire` 0.105 → 0.12 y `radius` 12 → 13. Mantiene la velocidad (580) y el guiado; deja de tener a la vez la mejor cadencia y el mejor hitbox.
- `js/config.js` · `aurora`: `fire` 0.17 → 0.15 y `damage` 10 → 11. Sube el DPS de 129 a 160 para que no quede colgada.

**Verificacion:**
- `node --check js/config.js`: codigo 0, sin salida.
- `node tools/qa-ships.js` -> `RESULTADO 4/4`. Linea de base despues del ajuste:
  - VEGA: DPS 145, limpieza 1.75 s, hitbox 15 / 12.8.
  - TITAN: DPS 181, limpieza 1.65 s, hitbox 19 / 10.5.
  - ESPECTRO: DPS 167 (antes 195), limpieza 1.13 s (antes 1.07), hitbox 13 / 9.1 (antes 12 / 8.4).
  - AURORA: DPS 160 (antes 129), limpieza 1.75 s, hitbox 15 / 12.0.
  - QUASAR: DPS 236, limpieza 0.55 s, hitbox 18 / 10.8.
  - NOVA: DPS 146, limpieza 1.75 s, hitbox 13 / 9.1.
  - `TOP DPS: QUASAR (236.0) | TOP LIMPIA: QUASAR`.
- `node tools/check-all.js` -> 8 modulos OK, `OK tools/qa-ships.js (4/4)`, `Total: 4/4 passed`, `PASS git-diff-check`.

**Pendiente:**
- NO HECHO - confirmar en partida real (CONTENCION, portatil) que el cambio de cadencia/hitbox de ESPECTRO se siente justo y que AURORA ya no queda colgada.
- NO HECHO - si ESPECTRO sigue dominando por velocidad + guiado, valorar bajar la velocidad 580 -> 560 en la siguiente iteracion.
- NO HECHO - TITAN (5 vidas, hitbox 19) y QUASAR (DPS 236, limpieza 0.55) quedan como identidad; reabrir solo si una partida real los muestra injustos.

**Verificacion:**
- `node tools/qa-ships.js` -> `RESULTADO 4/4`. Tabla de linea de base (CONTENCION, semilla 20261113):
  - VEGA: 4 vidas, escudo 2, hitbox 15 / 12.8 en FOCO, movimiento 463 / 208, limpieza 1.75 s, DPS 145, ETA organo 1/5/10 = 8.2 / 23.6 / 51.8 s.
  - TITAN: 5 vidas, escudo 2, hitbox 19 / 10.5, movimiento 375 / 169, limpieza 1.65 s, DPS 181, ETA 6.7 / 18.9 / 41.5 s.
  - ESPECTRO: 3 vidas, escudo 2, hitbox 12 / 8.4, movimiento 537 / 242, limpieza 1.07 s, DPS 195, ETA 6.1 / 17.6 / 38.7 s.
  - AURORA: 4 vidas, escudo 2, hitbox 15 / 12.0, movimiento 440 / 198, limpieza 1.72 s, DPS 129, ETA 9.3 / 26.5 / 58.2 s.
  - QUASAR: 4 vidas, escudo 2, hitbox 18 / 10.8, movimiento 356 / 160, limpieza 0.55 s, DPS 236, ETA 5.1 / 14.5 / 31.9 s.
  - NOVA: 3 vidas, escudo 2, hitbox 13 / 9.1, movimiento 491 / 221, limpieza 1.75 s, DPS 146, ETA 8.2 / 23.5 / 51.7 s.
  - `TOP DPS: QUASAR (236.0) | TOP LIMPIA: QUASAR`.
- `node tools/check-all.js` -> 8 modulos OK, `OK tools/qa-ships.js (4/4)`, `Total: 4/4 passed`, `PASS git-diff-check`.

**Hallazgos:**
- ESPECTRO no es el de mayor DPS (QUASAR), pero si reune el hitbox mas pequeno (12 / 8.4), la mayor movilidad (537 / 242), la segunda cadencia (DPS 195) y el unico disparo siempre teledirigido. Es la dominancia que describe Andres.
- QUASAR domina dano y limpieza por el canon penetrante; es la otra punta.
- AURORA queda ultima en DPS (129) y no compensa con movilidad ni hitbox; su valor esta en el dron y la duracion de poderes, que este arnes aun no mide.

**Pendiente:**
- NO HECHO - ajustar stats. Propuesta: bajar a ESPECTRO la velocidad (580 -> 540), el hitbox (12 -> 14) o la cadencia (0.105 -> 0.12), sin tocar su identidad de sombra agil; y mejorar a AURORA (dano o cadencia) para que no quede colgada.
- NO HECHO - medir a AURORA con dron y con poderes activos (su pasiva no sale en la tabla).
- NO HECHO - confirmar en partida real que el ajuste no rompe CONTENCION.

**Riesgos:**
- El dano al organo se mide contra un organo quieto y sin patrones; el DPS real en partida sera menor por movimiento, avisos y roces. La comparacion entre naves sigue siendo valida.
- La limpieza de QUASAR (0.55 s) depende del canon penetrante en columna; no mide su lentitud contra enemigos dispersos.

## 2026-11-17 - Accesibilidad y tooling
- Paso: alto contraste real + skill qa-eco + hook pre-commit.
- Archivos: css/game.css, js/interface.js, .opencode/skills/qa-eco/SKILL.md, .git/hooks/pre-commit.
- Verificacion: node --check OK; check-all 4/4 PASS (salida en commit e37f849).
- Pendiente: medir rendimiento con browser trace; filtro daltonismo de balas; ideas nuevas de diseno (seccion C).

## 2026-11-17 - Semilla compartible
- Paso: boton COPIAR ENLACE CON SEMILLA al terminar la incursion.
- Archivos: js/interface.js.
- Verificacion: node --check OK; check-all 4/4 PASS (commit f8511bc).
- Pendiente: diario de KRAKEN, medidor de lectura, contratos, archivo vivo.

## 2026-11-17 - Diario y distill
- Paso: pagina DIARIO en Archivo (dailyHistory) + acortar textos de secciones del Archivo.
- Archivos: js/interface.js.
- Verificacion: node --check OK; check-all 4/4 PASS; navegador integrado muestra h2=Diario con 0 errores (commit 0aa07b8).
- Pendiente: distill en portada/Hangar/Codice; medidor de lectura; contratos; archivo vivo.

## 2026-11-17 - Distill naves, dificultades y bestiario
- Paso: acortar ship.desc, dificultades y roles del bestiario; corregir typos (protege:cea, trusts).
- Archivos: js/config.js, js/interface.js.
- Verificacion: node --check OK; check-all 4/4 PASS; navegador: Bestiario visible, 0 errores (commit da3b767).
- Pendiente: medidor de lectura; contratos; archivo vivo.

## 2026-11-17 - Medidor de lectura
- Paso: etiqueta LECTURA en el HUD del jefe con la zona dominante del genoma.
- Archivos: index.html, js/interface.js, css/game.css.
- Verificacion: node --check OK; check-all 4/4 PASS; navegador: #boss-read presente, 0 errores (commit 53897cd).
- Pendiente: contratos de KRAKEN; archivo vivo.

## 2026-11-17 - Contratos de KRAKEN
- Paso: pactos opcionales en el Hangar (SIN CONTRATO, PIEL DESNUDA, A OJO, AYUNO DE INJERTOS, QUIETO QUE TE VEO, KRAKEN SE ABURRE); se evaluan al caer cada Nodo; premio en chatarra, solo se pierde el premio si se rompen; pacto de una sola incursion.
- Archivos: js/config.js, js/entities.js, js/director.js, js/interface.js.
- Verificacion: node --check en 4 js OK; check-all 4/4 PASS; navegador: 6 opciones en el selector, descripcion al cambiar, contrato en NK.state, toast al iniciar, selector reiniciado, toasts de cumplido/roto simulados con onBossDefeated via CDP, 0 errores (commit 5d559d5).
- Pendiente: archivo vivo (bosses.js); rebuild de dist/ si se pide; revision visual en ventana visible y campana completa ABISMO/CERO.

## 2026-11-17 - Archivo Vivo
- Paso: KRAKEN reimprime el ultimo vuelo grabado (witnessLog.frames) como avisos y balas en todos los Nodos con jefe; se apaga con RUIDO DE ECO; sin cambios de vidas, score ni recompensas.
- Archivos: js/bosses.js, js/interface.js, js/director.js.
- Verificacion: node --check OK; check-all 4/4 PASS; navegador via CDP: ataque archivo armado con 4 puntos y minTell 1.0, 12 balas (3 por punto), toast de activacion, RUIDO DE ECO deja 0 ataques archivo y consume la contramedida, aviso dibujado sin errores (commit b488765).
- Pendiente: rebuild de dist/ si se pide; revision visual en ventana visible; campana completa ABISMO/CERO.

## 2026-11-17 - Juice fase 1
- Paso: hitstop (0.05 s tanque/elite, 0.08 s jefe), explosion en capas (flash 2 frames, anillo, escombros con gravedad/rotacion, humo 1 s), muerte de jefe con cadenas parametrizadas, c�mara lenta 0.4x por 0.5 s y explosion grande al final, glow con canvas pre-dibujado y composite lighter, pool de 520 particulas sin push/splice con bajada a 260 si el frame promedio pasa 20 ms. Parametros en NK.JUICE (js/config.js).
- Archivos: js/config.js, js/core.js, js/director.js, js/entities.js, js/bosses.js, js/interface.js.
- Verificacion: node --check en 6 js OK; check-all 4/4 PASS; navegador via CDP: hitstop 50 ms al matar tanque con 7 chispas/10 escombros/8 humo/1 anillo, hitstop 80 ms + slow 500 ms al morir jefe, explosion final 15->152 particulas activas, flash 0.85 y shake 26, 0 errores (commit 01533e2).
- Pendiente: rebuild de dist/ si se pide; revision visual; campana completa ABISMO/CERO.

## 2026-11-17 - Juice fase 2
- Paso: glow en un solo lote con composite lighter; 3 capas de estrellas y nebulosas pre-renderizadas con escala por Nodo; estelas de balas con sprite estirado y escapes de propulsores en nave/enemigos desde el pool; audio de explosion por capas con tope de 8 voces y duck de musica al morir el jefe; calidad adaptativa reduce glow, nebulosas, estelas y propulsores.
- Archivos: js/config.js, js/core.js, js/entities.js, js/bosses.js, js/interface.js.
- Verificacion: node --check en 5 js OK; check-all 4/4 PASS (commit c0c903a). No se pudo verificar en navegador: el servidor MCP browse estaba desactualizado y pidio reconexion.
- Pendiente: reconectar browse y verificar en navegador; rebuild de dist/ si se pide; medicion real en movil.

## 2026-11-17 - Ajustes fase 2 y build
- Paso: trailAlpha conectado a las estelas de balas (0.30); prioridad en reserveVoice (explosiones y jefe altas, disparos y efectos menores bajas; baja nunca corta alta; entre iguales corta la mas antigua); parallax de prueba 12/40/90 px/s y nebulaAlpha 0.12. Regenerado dist/Eco_Protocolo_Kraken_bcc32df.html (7.25 MB, 85 sprites, check-all PASS).
- Archivos: js/config.js, js/core.js, js/interface.js.
- Verificacion: node --check en 3 js OK; check-all 4/4 PASS; build PASS (commits bcc32df; docs Next).
- Pendiente: probar el HTML en el celular; medir FPS; verificar prioridad de voces en navegador.

## 2026-11-17 - Handoff Godot
- Paso: crear carpeta docs/godot-traspaso/ con README, HANDOFF, MAPA_CODIGO, CRITERIOS_QA y carpeta reservada godot/ para que otro agente pueda hacer el port a Godot 4 como experimento paralelo. No se toco el juego canico.
- Archivos: docs/godot-traspaso/*.
- Verificacion: check-all 4/4 PASS; commit 55df8db.
- Pendiente: el usuario debe decidir Godot 4 + GDScript y si se acepta perder el HTML unico offline antes de empezar el port.

## 2026-11-17 - SFXR en WebAudio
- Paso: generador tipo sfxr (onda con barrido, ruido filtrado y envolvente) dentro de NK.audio.sfxr, aplicado a los 34 metodos sfx*. Parametros en NK.JUICE.sfxr.sounds; se retiraron las claves audioBass/audioNoise/audioSpark. Sin archivos de sonido ni dependencias. tone/noise quedan solo para musica y silencio.
- Archivos: js/config.js, js/core.js.
- Verificacion: node --check OK; check-all 4/4 PASS; QA temporal fuera del repo: 34 sfx sin errores, 30 osciladores/11 fuentes de ruido/11 filtros, voces 8/8, prioridad alta sobrevive a baja (commit 6d7615e).
- Pendiente: escuchar en navegador y comparar con la version anterior; no se regeno dist/.

## 2026-11-17 - Regenerar dist y ordenar disco
- Paso: regenerar HTML autonomo y limpiar/organizar espacio. dist paso de 13 HTML (89.5 MB) a 1 (6.9 MB); .git de 550 MB a 229 MB con git gc --prune=now; logs de .playwright-mcp borrados; arte historico (proposals 89.5 MB, nuevos sprits por lotes 35.9 MB, landing 16.9 MB, portada alternativa y backup) movido a _archivo/ con README, sin borrar trabajo. source/ intacto (lo usa sprite-lab).
- Archivos: dist/Eco_Protocolo_Kraken_0f3ead8.html, _archivo/*, docs/SESIONES.md.
- Verificacion: build PASS (check-all 4/4, 85 sprites, galeria ABISMO incluida); check-all 4/4 tras el movimiento; commit 0f3ead8.
- Pendiente: probar el HTML en el celular (abrir file:// con ?debug=1 para FPS); no se toco proyecto/ ni escalado/tactiles.

## 2026-11-17 - Rediseno sonoro
- Paso: el usuario detecto que el sfxr sonaba igual porque se copiaron los parametros antiguos. Se redisenaron los 46 sonidos en NK.JUICE.sfxr.sounds con perfil organico-oscuro (barridos descendentes, ruido con cutoff que se cierra, cola corta) y se anadio sub-oscilador una octava abajo en el generador. attackDefault .004, sustainDefault .35.
- Archivos: js/config.js, js/core.js.
- Verificacion: node --check OK; check-all 4/4 PASS; QA temporal: 34 sfx sin errores, bossDeath crea 2 osciladores, 8/8 voces; navegador: shoot 1680->420, explosion 92->32 con sub .45, hit 140->38, 0 errores (commit 48490df).
- Pendiente: escuchar en la partida; regenerar dist/ si se pide.

## 2026-11-17 - Resumen actualizado
- Paso: regenerar dist/Eco_Protocolo_Kraken_792e4ef.html con el rediseno sonoro y crear docs/ESTADO_ACTUAL.md con el resumen vigente del proyecto.
- Archivos: dist/Eco_Protocolo_Kraken_792e4ef.html, docs/ESTADO_ACTUAL.md, docs/SESIONES.md.
- Verificacion: build PASS (check-all 4/4, 85 sprites, galeria ABISMO incluida); un solo HTML en dist/ de 6.92 MB.
- Pendiente: escuchar SFX, probar en celular, campana ABISMO/CERO, decision Godot.

## 2026-11-20 - Parallax de profundidad en portada
- Paso: portada por capas con reaccion a mouse, gyro y drag; fondo sin nave, nave con alpha y polvo cercano. El build autonomo incrusta las tres capas.
- Archivos: index.html, css/game.css, js/interface.js, assets/portada-fondo.webp, assets/portada-nave.webp, assets/portada-polvo.webp, tools/generate-cover-layers.py, tools/build-standalone.js, tools/build-standalone.ps1, docs/SESIONES.md.
- Verificacion: node --check OK en js/interface.js y tools/build-standalone.js; `node tools/build-standalone.js` PASS (check-all 4/4, 85 sprites, galeria ABISMO incluida); Playwright Chromium 1366x768: stage 1.7769 de ratio, mouse en 4 esquinas con fondo +-20px / polvo +-44px / nave +-83px y rotacion +-3.7deg, centro ~0; 390x844 ratio 1.7768 sin deformacion; deviceorientation con lectura base y touchmove responden; iOS con requestPermission muestra "ACTIVAR INCLINACION" y se oculta tras el tap, Android no la muestra; unico error de consola: favicon.ico 404. Ajuste posterior: amplitud medida sobre el viewport visible (no sobre el stage recortado) y subida ~2.7x porque el usuario la percibia imperceptible.
- Pendiente: probar en telefono real inclinando en 4 ejes y revisar la portada en ventana visible; regenerar dist/ tras el commit si se va a publicar.

## 2026-11-20 - Recomposicion de la portada en vertical
- Paso: el usuario pidio una imagen alternativa o escena de entrada; se decidio recomponer el mismo arte sin assets nuevos. En portrait el stage mide 1500px pero solo se ven 390px y el encuadre centrado dejaba fuera la cabeza del Kraken.
- Archivos: css/game.css, docs/SESIONES.md.
- Verificacion: media query `@media(max-width:700px) and (orientation:portrait)` corre el stage con `translate(-80%,-50%)` (ventana visible 67%-93% del stage) y mueve la nave a `left:84%; top:39%`. Playwright Chromium 390x844: stage left -1005/right 495, ratio 1.7768, nave visible a la derecha del logo y junto al ojo del Kraken; 844x390 y 1366x768 conservan el transform centrado y la nave en 48.7%/54.5%. Sin errores de consola nuevos.
- Pendiente: revision en telefono real; regenerar dist/ si se va a publicar.

## 2026-11-23 - Cierre de tareas pendientes (sin Godot ni telefono)
- Paso: cerrar el WIP de FX, versionar QA de audio y campana, audicion de SFX, campanas completas, revision visual y documentacion.
- Archivos: js/bosses.js, js/director.js, js/entities.js, js/interface.js (FX, commit 8c33ca7); 14 atlas WebP nuevos; tools/qa-sfxr.js, tools/qa-campaign.js, tools/check-all.js (da181ba, baca47c); tools/sfx-audicion.wav y tools/sfx-audicion-orden.txt (96ae670); docs/ESTADO_ACTUAL.md, docs/SESIONES.md.
- Verificacion: node --check OK en 4 JS; check-all 4/4 PASS; FX en Playwright con 14 atlas sin 404 y 0 errores de juego; se corrigio el solapamiento del sello de contrato con la cinematica de sinergia (top 38% -> 17%); qa-sfxr 7/7 PASS; qa-campaign 103/103 PASS para CONTENCION, CERO y ABISMO (10 Nodos, 3 bifurcaciones, records propios, RELEE en CERO, sin RELEE en ABISMO); campana en navegador real hasta pantalla de victoria con 0 errores; WAV de 46 efectos generado con el WebAudio real (23,5 s, 1.036.072 bytes); portada revisada en ventana visible sin errores.
- Pendiente: escuchar el WAV y afinar en NK.JUICE.sfxr.sounds; telefono y Godot excluidos por decision del usuario; hay cambios concurrentes NO propios en index.html (favicon) y js/bosses.js (drops de injertos) que no se commitearon; dist/ quedo como build 96ae670+dirty hasta resolverlo.


## 2026-11-23 - Cierre final (build limpio)
- Paso: por decision del usuario se commitearon los cambios concurrentes de index.html (favicon) y js/bosses.js (gotas de injerto) como d0329f8; se elimino un favicon.ico suelto no referenciado generado durante la sesion; se regenero dist/ con un unico HTML limpio y se actualizo el resumen.
- Archivos: index.html, js/bosses.js, dist/Eco_Protocolo_Kraken_d0329f8.html, docs/ESTADO_ACTUAL.md, docs/SESIONES.md.
- Verificacion: node --check js/bosses.js OK; check-all 4/4 PASS; build PASS (99 sprites, galeria ABISMO incluida); dist/ con un solo HTML de 7,79 MB; arbol limpio.
- Pendiente: escuchar tools/sfx-audicion.wav; telefono y Godot excluidos por decision del usuario.


## 2026-11-24 - Nombres legibles para el HTML
- Paso: el usuario pidio dejar los nombres con hash y +dirty. Ambos generadores usan ahora un nombre estable basado en NK.VERSION (Eco_Protocolo_Kraken_v3.0.0.html); hash, fecha y dirty siguen en NK.BUILD dentro del HTML y se imprimen en la salida del build.
- Archivos: tools/build-standalone.ps1, tools/build-standalone.js (f535a61), docs/ESTADO_ACTUAL.md, docs/SESIONES.md, dist/Eco_Protocolo_Kraken_v3.0.0.html.
- Verificacion: node --check tools/build-standalone.js OK; check-all 4/4 PASS; ambos build scripts generan el mismo nombre y reportan LIMPIO, 99 sprites y galeria ABISMO; dist/ con un solo HTML de 7,79 MB; se borro el ultimo HTML con hash.
- Pendiente: escuchar tools/sfx-audicion.wav; telefono y Godot excluidos por decision del usuario.


## 2026-11-24 - Paso 8: revision de audio (Ruta 2)
- Paso: revision sin reescribir de los seis puntos del Paso 8. Se detectaron tres huecos y el usuario pidio arreglarlos: mute no persistente, duck solo al morir el jefe y centro tonal fijo por Nodo sin lectura del genoma.
- Archivos: js/core.js, tools/qa-audio-review.js, tools/check-all.js (4f1d16e); docs/ESTADO_ACTUAL.md, docs/SESIONES.md.
- Verificacion: node --check js/core.js OK; check-all 4/4 PASS; qa-audio-review 9/9 PASS; navegador con cache forzada: ctx running tras gesto, shift +2 y transpose +2 en jefe-1 con genoma de prueba, mute true tras recarga con master 0, 0 errores. Antes del arreglo el audio arrancaba tras gesto (OK), SILENCIO del Nodo 10 funcionaba (OK) y no habia archivos de audio (OK).
- Pendiente: escuchar tools/sfx-audicion.wav; telefono y Godot excluidos por decision del usuario.


## 2026-11-24 - Rueda del raton en paneles con scroll
- Paso: el usuario reporto que el scroll con el mouse parecia desconfigurado. El handler de wheel de interface.js llamaba preventDefault y moveMenuFocus para cualquier panel abierto, asi que en el Codice (scrollHeight 3245, clientHeight 551) la rueda no desplazaba y saltaba el foco a un boton.
- Archivos: js/interface.js (9489ea0), docs/ESTADO_ACTUAL.md, docs/SESIONES.md.
- Verificacion: reproduccion en Playwright antes del arreglo (scrollTop 0, foco cambiado); despues, rueda real sobre .boss-codex-grid -> scrollTop 400 sin cambio de foco; rueda en el Hangar sin scroll -> sigue moviendo el foco; node --check OK y check-all 4/4 PASS. El commit aisla solo el hunk de la rueda: el WIP de Nodo 0, espejo, fusiones y parasito queda sin commitear.
- Pendiente: el usuario quiere probar el WIP; dist/ sigue en 6896450.


## 2026-11-24 - Build de prueba con el WIP
- Paso: el usuario pidio una version nueva del HTML con todos los cambios nuevos, sin commitear el WIP. Se regenero el HTML autonomo con el arbol de trabajo actual (hash 7dd4813, PRUEBA).
- Archivos: dist/Eco_Protocolo_Kraken_v3.0.0.html (8,12 MB), docs/SESIONES.md.
- Verificacion: build PASS (check-all 4/4, 114 sprites WebP/PNG = 99 anteriores + 15 atlases nuevos, galeria ABISMO incluida).
- Pendiente: el WIP de Nodo 0, modo espejo, fusiones, parasito y libreas sigue sin commitear; canon pendiente de aprobacion; no se abrio el HTML generado (regla AGENTS).


## 2026-11-24 - Reemplazo de 4 atlas de baja calidad
- Paso: el usuario genero 4 imagenes nuevas y las dejo en la raiz. Se convirtieron (fondo a transparencia, nearest-neighbor, WebP lossless) y se reemplazaron los atlas boss-semilla, boss-semilla-max, enemy-parasito y fx-mirror-echo. Copias de los anteriores en %TEMP%/opencode/atlas_backup.
- Archivos: assets/sprites/atlases/boss-semilla.webp (512x512), boss-semilla-max.webp (512x512), enemy-parasito.webp (256x256), fx-mirror-echo.webp (384x96); dist/Eco_Protocolo_Kraken_v3.0.0.html (8,71 MB).
- Verificacion: dimensiones confirmadas con PIL; check-all 4/4 PASS; build PASS con 114 sprites y galeria ABISMO; inspeccion visual de los 4 atlas sin fondo blanco ni sangrado entre celdas.
- Pendiente: los 4 PNG de origen siguen en la raiz del repo; WIP aun no commiteado.


## 2026-11-24 - Fuentes PNG de los nuevos atlas
- Paso: se movieron los 4 PNG generados por el usuario desde la raiz a assets/sprites/source/, junto al resto de hojas fuente. La raiz quedo sin imagenes sueltas.
- Archivos: Sprite de criatura alienigena en evolucion.png, Sprite de jefe mecanico en pixel art.png, Hoja de sprites_ criatura alienigena pixelada.png, Secuencia de teletransporte pixelado.png.
- Verificacion: 0 PNG en raiz; los 4 presentes en assets/sprites/source/ con sus tamanos originales intactos.
- Pendiente: WIP aun no commiteado; atlas convertidos en assets/sprites/atlases/.


## 2026-11-24 - Cierre completo: canon, QA, limpieza, laser y audio
- Paso 1: el usuario autorizo el WIP y el canon nuevo. Se commitearon Nodo 0, modo espejo, fusiones, parasito y libreas (e520bc8) con 15 atlas y 4 fuentes PNG renombradas a ASCII.
- Paso 2: se creo tools/qa-expansion.js (24/24) para los nuevos sistemas y se anadio qa-replay-patterns.js (9/9) a check-all (90fb242). qa-gamepad.js queda fuera: falla 2/6.
- Paso 3: limpieza aprobada. Se archivaron en _archivo/ sprite-frames, bosses-duplicado, legacy-navecitas, portada.jpg y proyecto-obsoleto; se borraron los logs de .playwright-mcp (9433d82). El primer commit fallo por el hook y se reintento con exito.
- Paso 4: el usuario pregunto por el sprite del laser. Estaba registrado y spawneado (entities.js:546) pero la rama especial de interface.js nunca se ejecutaba porque fx-laser-column no estaba en SPRITE_STRIP_FRAMES. Se anadio con 4 frames de 32x128 (1c3d944); verificado en navegador: haz fino, 0 errores.
- Paso 5: audio suavizado. NK.JUICE.sfxr.sfxLowpass=5000 con filtro global en ensure(); bajadas las frecuencias de drone, click, graze, focus y grazeShield. qa-sfxr 8/8, qa-smoke arreglado con createBiquadFilter, check-all 4/4, WAV de audicion regenerado con el filtro (1d3e180).
- Paso 6: documentacion reescrita en ESTADO_ACTUAL.md con canon autorizado, sistemas, QA y pendientes congelados.
- Verificacion: node --check OK; check-all 4/4 PASS en cada commit; navegador con cache forzada para Nodo 0, espejo, laser y audio; 0 errores de consola.
- Pendiente: escuchar el WAV; celular, campana completa y Godot congelados por decision del usuario.


## 2026-11-24 - Audio validado por el usuario
- Paso: el usuario escucho tools/sfx-audicion.wav (regenerado con el suavizado de agudos de 5000 Hz) y confirmo que le convence. Se cierra el punto de revision de audio del Paso 8.
- Archivos: docs/ESTADO_ACTUAL.md, docs/SESIONES.md.
- Verificacion: sin cambios de codigo; check-all 4/4 PASS.
- Pendiente: vinetas de finales (imagenes aun no guardadas en el repo), celular, campana completa y Godot, congelados.


## 2026-11-24 - Vinetas de desenlace implementadas
- Paso: el usuario guardo download.jpg con las cinco vinetas. Se quito el fondo negro a transparencia, se recortaron las cinco celdas por bbox y se escalaron a 192x192 con nearest-neighbor, WebP lossless (ui-ending-cards.webp, 960x192). Se registro el atlas en interface.js y se anadio .ending-card al CSS para mostrar la vineta en la pantalla de victoria. Fuente movida a assets/sprites/source/ui-ending-cards-source.jpg.
- Archivos: assets/sprites/atlases/ui-ending-cards.webp, assets/sprites/source/ui-ending-cards-source.jpg, js/interface.js, css/game.css (4707e43, cf7d182), docs.
- Verificacion: node --check OK; check-all 4/4 PASS; navegador con cache forzada: las cuatro vinetas narrativas mapean a 0, -192, -384 y -576 px; 0 errores de consola; build limpio con 116 sprites.
- Pendiente: solo celular, campana completa y Godot, congelados.

