# Eco - Protocolo Kraken - estado actual

Fecha: 2026-11-24. Commit de referencia: 9489ea0. HTML: dist/Eco_Protocolo_Kraken_v3.0.0.html (7,79 MB, 99 sprites, galeria ABISMO incluida). El nombre del HTML es estable (version del juego); hash, fecha y flag de prueba siguen dentro del HTML en NK.BUILD.
 Este archivo es el resumen vigente. Los documentos antiguos de docs/ pueden estar desactualizados; la verdad es el codigo.

## 1. Que es

Bullet hell vertical, autonomo y offline. El jugador es un invasor en el Sector 5, la quinta camara de terraformacion de KRAKEN, una IA organica defensiva abandonada. ECO es una reimpresion incompleta del piloto, no una asistente. KRAKEN lee al jugador, lo recuerda y evoluciona.

Canon invariable: 10 Nodos con fases; Nodo 10 = LEVIATAN (defensa terminal, no el corazon del sistema); Amenaza separada del score; PROTOCOLO CERO (1 vida, escudo 1, sin rescate ni Taller, TITAN sin escudo, x3.00, KRAKEN RELEE solo ahi, records.cero); PROTOCOLO ABISMO (2 vidas, escudo 2, rescate 160, records.maximo, puerta maxProtocolUnlocked); rescate normal 160; SELLO roto por el primer impacto aunque lo absorba el escudo; CONTENCION y CERCO no reabren el Nodo tras la muerte. Texto en espanol ASCII sin tildes. Sin backend, red, dependencias ni frameworks.

## 2. Stack y distribucion

- Canvas 2D puro, JS (IIFEs), sin motor, sin bundler, sin npm, 0 dependencias.
- Desarrollo: servidor estatico local (python -m http.server 8000) con index.html + js/ + css/ + assets/.
- Distribucion: un unico HTML autocontenido generado por tools/build-standalone.ps1, con CSS, JS y los sprites incrustados en base64. Funciona con file:// sin conexion.
- El build actual incrusta 99 sprites (85 anteriores + 14 atlas nuevos de FX) e incluye la galeria de jefes ABISMO.
- dist/ esta en .gitignore y no se commitea.

## 3. Archivos principales

- index.html: estructura, HUD, portada, paneles.
- css/game.css: estilos, responsive, alto contraste, reencuadre vertical de portada.
- js/rng.js: RNG determinista con semilla.
- js/config.js: constantes, naves, jefes, mejoras, dificultades, contratos, NK.JUICE y NK.JUICE.sfxr.sounds (46 sonidos).
- js/core.js: guardado v14 con migracion, meta-progresion, audio WebAudio, input, genoma, registro de sesion.
- js/assets.js: manifiesto de sprites y carga tolerante.
- js/entities.js: jugador, enemigos, balas, poderes, escudo, pool de particulas.
- js/bosses.js: 10 Nodos, fases, patrones, relectura, anticuerpos, Archivo Vivo.
- js/director.js: Amenaza, oleadas, Nodos, muerte, rescate, CERO y ABISMO.
- js/interface.js: portada, Hangar, Archivo, Codice, Diario, HUD, bucle, render, parallax, glow y FX.
- tools/: build-standalone.ps1, check-all.js y ~38 arneses QA.
- _archivo/: arte historico movido, no borrado.
- docs/godot-traspaso/: handoff para un port a Godot 4 (no iniciado).

## 4. Sistemas implementados

- 10 jefes con fases, puntos debiles, despedidas y relectura; COLMENA nerfeado; auto-aim sutil en combates de jefe.
- 4 dificultades, 6 naves, mejoras del Taller, sinergias de poderes, logros, Codice y Bestiario.
- Semilla compartible por URL (?seed=), semilla diaria, Diario, medidor de lectura del genoma.
- Contratos de KRAKEN: 6 opciones, pacto de una incursion, premio en chatarra, solo se pierde el premio.
- Archivo Vivo: KRAKEN reimprime el ultimo vuelo grabado (witnessLog.frames); se apaga con RUIDO DE ECO.
- Guardado v14 con migracion, export/import completo, copia de registro de sesion sin persistencia.
- Alto contraste real; textos de UI distill.
- Rueda del raton: en paneles con contenido desplazable (Codice, Bestiario, Archivo, tutoriales) la rueda desplaza la lista; solo mueve el foco entre controles cuando no hay nada que desplazar.
- Portada con parallax de profundidad (mouse, gyro y drag), tres capas y recomposicion vertical para telefonos.

## 5. Juice, FX y audio

Todos los parametros en NK.JUICE (js/config.js):
- Hitstop, explosiones en capas, camara lenta al morir el jefe, glow por lote, pool de particulas y calidad adaptativa.
- Parallax de 3 capas, nebulosas, estelas, propulsores y duck de musica.
- FX con sprites (commit 8c33ca7): onda de cambio de fase, columna laser, rotura de sello, reimpresion de poderes, singularidad, pulso EMP, chispa de graze, capsula de injerto, aura PRISMA, placas NACAR, reticula de punto debil, flecha de borde hacia injertos, sello de contrato e insignias de sinergia. Incluye una cinematica de sinergia de 1,2 s; el sello de contrato se desplazo arriba para no taparla.
- Audio WebAudio sin archivos: generador tipo sfxr con 46 sonidos de perfil organico-oscuro (barridos descendentes, ruido filtrado, sub-oscilador), tope de 8 voces con prioridad y duck de musica.
- Paso 8 de la Ruta 2 cerrado: el mute se guarda en settings.muted y sobrevive a la recarga; el aviso de jefe baja la musica una vez (antes solo se bajaba al morir); el centro tonal de los temas de jefe se desplaza -5..+5 semitonos segun la zona dominante y el rasgo dominante del genoma, calculado al entrar en el tema para que no oscile a mitad de la escena. Portada, hangar y finales no se transponen. Sin historial de genoma no hay desplazamiento.

## 6. Verificacion

- node --check en los 8 modulos y node tools/check-all.js: 4/4 PASS (node-syntax, qa-scripts, git-diff-check, qa-refs). check-all incluye ahora tools/qa-sfxr.js (7/7), tools/qa-campaign.js (103/103) y tools/qa-audio-review.js (9/9).
- Paso 8 verificado ademas en navegador: ctx running tras el gesto, genoma de prueba con zona 8 y rasgo borde daba shift +2 y transpose +2 en jefe-1, mute persistente tras recarga con master a 0, 0 errores de consola. Audio sin archivos: 0 archivos de sonido en assets/, ~39 KB de codigo de audio dentro de core.js.
- Pre-commit hook ejecuta node --check y check-all.
- Campanas completas de 10 Nodos simuladas a nivel de director para CONTENCION, CERO y ABISMO: 103/103 PASS, tres bifurcaciones resueltas, records propios y victoria final en Nodo 10. CERO: rescate denegado, relectura abre el Nodo una vez y la segunda muerte lo cierra. ABISMO: sin relectura y Taller deshabilitado.
- Campana en navegador real con render y UI activos: 10 Nodos, pantalla de victoria, 0 errores de consola desde que index.html apunta al favicon local.
- FX verificados con Playwright: 14 atlas nuevos cargan sin 404, sinergia y sello sin solapamiento, 0 errores de juego.
- Revision en ventana visible: portada con parallax sin deformacion y 0 errores de consola.

## 7. Pendiente

- Escuchar los 46 FX: generado tools/sfx-audicion.wav (23,5 s) con tools/sfx-audicion-orden.txt. El agente no puede oir; el usuario debe escucharlo y decir si algo molesta. Afinar en NK.JUICE.sfxr.sounds.
- Probar el HTML en el celular y medir FPS con ?debug=1 (excluido de esta tanda por decision del usuario).
- Godot: decidir GDScript o C#, web o tiendas, y si sustituye al HTML offline. El port no ha empezado (excluido de esta tanda).
- Los cambios concurrentes en index.html (favicon) y js/bosses.js (drops de injertos) fueron revisados y commiteados en d0329f8 por decision del usuario; solo se ajusto la indentacion de un bloque.
- dist/ regenerado con nombre legible: un solo HTML, Eco_Protocolo_Kraken_v3.0.0.html, 7,79 MB. Los builds con hash y +dirty anteriores se borraron. Ambos generadores (ps1 y js) producen el mismo nombre.
