# Eco - Protocolo Kraken - estado actual

Fecha: 2026-11-17. Commit de referencia: 792e4ef.
Este archivo es el resumen vigente.Los documentos antiguos de docs/ pueden estar desactualizados; la verdad es el codigo.

## 1. Que es

Bullet hell vertical, autonomo y offline. El jugador es un invasor en el Sector 5, la quinta camara de terraformacion de KRAKEN, una IA organica defensiva abandonada. ECO es una reimpresion incompleta del piloto, no una asistente. KRAKEN lee al jugador, lo recuerda y evoluciona.

Canon invariable: 10 Nodos con fases; Nodo 10 = LEVIATAN (defensa terminal, no el corazon del sistema); Amenaza separada del score; PROTOCOLO CERO (1 vida, escudo 1, sin rescate ni Taller, TITAN sin escudo, x3.00, KRAKEN RELEE solo ahi, records.cero); PROTOCOLO ABISMO (2 vidas, escudo 2, rescate 160, records.maximo, puerta maxProtocolUnlocked); rescate normal 160; SELLO roto por el primer impacto aunque lo absorba el escudo. Texto en espanol ASCII sin tildes. Sin backend, red, dependencias ni frameworks.

## 2. Stack y distribucion

- Canvas 2D puro, JS (IIFEs), NK.VERSION 3.0.0. Sin motor, sin bundler, sin npm, 0 dependencias.
- Desarrollo: servidor estatico local (python -m http.server 8000) con index.html + js/ + css/ + assets/.
- Distribucion: un unico HTML autocontenido generado por tools/build-standalone.ps1, con CSS, JS y 85 sprites incrustados en base64. Funciona con file:// sin conexion.
- HTML actual: dist/Eco_Protocolo_Kraken_792e4ef.html (6,92 MB). Solo ese; los anteriores se borraron. dist/ esta en .gitignore.
- Sin app movil nativa: se juega en navegador de escritorio o celular.

## 3. Archivos principales

- index.html: estructura, HUD, portada, paneles.
- css/game.css: estilos, responsive, high-contrast, boss-read.
- js/rng.js: RNG determinista con semilla.
- js/config.js: constantes, naves, jefes, mejoras, dificultades, contratos y NK.JUICE.
- js/core.js: guardado v14 con migracion, meta-progresion, audio WebAudio, input, resize, genoma, archivo forense.
- js/assets.js: manifiesto de sprites y carga tolerante.
- js/entities.js: jugador, enemigos, balas, poderes, escudo, pool de particulas.
- js/bosses.js: 10 Nodos, fases, patrones, relectura, anticuerpos, Archivo Vivo.
- js/director.js: Amenaza, oleadas, Nodos, muerte, rescate, CERO y ABISMO.
- js/interface.js: portada, Hangar, Archivo, Codice, Diario, HUD, bucle, render, parallax.
- tools/: build-standalone.ps1, check-all.js y ~35 arneses QA.
- _archivo/: arte historico (proposals, lotes, landing, portadas viejas) movido, no borrado.
- docs/godot-traspaso/: handoff para un port a Godot 4.

## 4. Sistemas implementados

- 10 jefes con fases, puntos debiles, despedidas y relectura; COLMENA nerfeado; auto-aim sutil encombates de jefe.
- 4 dificultades, 6 naves, mejoras del Taller, sinergias de poderes, logros, Codice y Bestiario.
- Semilla compartible por URL (?seed=), semilla diaria, Diario (dailyHistory), medidor de lectura del genoma en el HUD.
- Contratos de KRAKEN: 6 opciones (PIEL DESNUDA, A OJO, AYUNO DE INJERTOS, QUIETO QUE TE VEO, KRAKEN SE ABURRE, SIN CONTRATO), pacto de una incursion, premio en chatarra, solo se pierde el premio.
- Archivo Vivo: KRAKEN reimprime el ultimo vuelo grabado (witnessLog.frames) como avisos y balas; se apaga con RUIDO DE ECO.
- Guardado version 14 con migracion, export/import completo, copia de registro de sesion sin persistencia.
- Alto contraste real; textos de UI distill.

## 5. Juice y audio

Todos los parametros en NK.JUICE (js/config.js):
- Hitstop 50 ms al matar tanque/elite y 80 ms al morir jefe; dt de juego x0.05.
- Explosion en capas: flash 2 frames, anillo, escombros con gravedad y rotacion, humo ~1 s; pool de 520 particulas que baja a 260 si el frame promedio supera 20 ms.
- Muerte de jefe: cadenas de 8-16 chispas cada 0.12-0.24 s, camara lenta x0.4 por 0.5 s, explosion grande al final.
- Glow pre-dibujado en canvas 32x32, dibujado en un solo lote con globalCompositeOperation='lighter'; sin shadowBlur.
- Parallax de 3 estrellas (12/40/90 px/s), nebulosas pre-renderizadas a 2 px/s, boost por Nodo 0.05, nebulaAlpha 0.12, trailAlpha 0.30.
- Propulsores y estelas desde el pool; calidad adaptativa reduce glow, nebulosas, estelas y propulsores.
- Audio WebAudio sin archivos: generador tipo sfxr con 46 sonidos, perfil organico-oscuro (barridos descendentes, ruido filtrado, sub-oscilador), tope de 8 voces con prioridad (jefe/explosion altas, disparos/efectos bajas), duck de musica al morir el jefe.

## 6. Verificacion

- node --check en los 8 modulos y node tools/check-all.js: 4/4 PASS (node-syntax, qa-scripts, git-diff-check, qa-refs).
- Pre-commit hook ejecuta node --check y check-all.
- Verificaciones en navegador con browse/browser/playwright: 0 errores de consola, 30 peticiones OK, 3 capas de estrellas, sfxr activo, ctx running, parametros de fase 2 correctos.
- build-standalone.ps1: check-all PASS, 85 sprites, galeria ABISMO incluida.

## 7. Pendiente

- Escuchar los SFX redisenados y afinar en NK.JUICE.sfxr.sounds.
- Probar el HTML en el celular y medir FPS con ?debug=1.
- Campana completa de ABISMO y CERO.
- Revision visual en ventana visible (ya hay MCPs de navegador disponibles).
- Godot: decidir GDScript o C#, web o tiendas, y si sustituye al HTML offline. El port no ha empezado.
- Opcional: versionar tools/qa-sfxr.js y meterlo en check-all.
