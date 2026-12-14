# Eco - Protocolo Kraken - estado actual

Fecha: 2026-11-24. Commit de codigo de referencia: 1d3e180.
 Este archivo es el resumen vigente. Los documentos antiguos de docs/ pueden estar desactualizados; la verdad es el codigo.

## 1. Que es

Bullet hell vertical, autonomo y offline. El jugador es un invasor en el Sector 5, la quinta camara de terraformacion de KRAKEN, una IA organica defensiva abandonada. ECO es una reimpresion incompleta del piloto, no una asistente. KRAKEN lee al jugador, lo recuerda y evoluciona.

Canon invariable: diez Nodos con fases; Nodo 10 = LEVIATAN (defensa terminal); Amenaza separada del score; PROTOCOLO CERO (1 vida, escudo 1, sin rescate ni Taller, x3.00, KRAKEN RELEE solo ahi, records.cero); PROTOCOLO ABISMO (2 vidas, escudo 2, rescate 160, records.maximo, puerta maxProtocolUnlocked); rescate normal 160; SELLO roto por el primer impacto aunque lo absorba el escudo. Texto en espanol sin mojibake (tildes permitidas si el build es UTF-8). Politica tecnica (2026-12-14): backend, red, dependencias y frameworks permitidos; el build offline autonomo se conserva.

El 2026-11-24 el usuario autorizo explicitamente ampliar el contenido congelado: Nodo 0, parasito y libreas de desenlace. Esa autorizacion es la excepcion registrada a la regla 9 de AGENTS.md.

## 2. Stack y distribucion

- Canvas 2D puro, JS (IIFEs), sin motor, bundler ni npm; 0 dependencias hoy (desde 2026-12-14 se pueden añadir si el paso las declara).
- Desarrollo: servidor estatico local (python -m http.server 8000).
- Distribucion: un HTML autonomo generado por tools/build-standalone.ps1 o build-standalone.js. Nombre estable: dist/Eco_Protocolo_Kraken_v3.0.0.html (8,71 MB con los 114 sprites; se regenera tras cada cambio).
- El nombre NO lleva hash: version, fecha, hash y flag PRUEBA/LIMPIO quedan dentro del HTML en NK.BUILD y se imprimen al construir.
- dist/ esta en .gitignore. Solo se regenera con los build scripts.

## 3. Archivos principales

- index.html, css/game.css, js/ (8 modulos): el juego.
- js/config.js: constantes, paleta KRAKEN_INK, naves, jefes, dificultades, contratos, NK.JUICE, NK.SEED_BOSS, NK.TEMPORAL_FUSIONS y NK.FINAL_SKINS.
- js/core.js: guardado v14, meta-progresion, audio WebAudio, input, genoma, registro de sesion.
- js/entities.js, js/bosses.js, js/director.js, js/interface.js: jugador, jefes, director y UI/render.
- assets/sprites/atlases: 114 sprites incrustados (85 base + 14 FX + 15 del WIP ya commiteado).
- assets/sprites/source: PNG fuente de los atlas, incluidos los 4 nuevos con nombres ASCII.
- tools/: build, check-all y ~40 arneses QA; ademas el WAV de audicion de SFX.
- _archivo/: arte historico, duplicados y espejo obsoleto, todo movido (nada borrado).
- docs/godot-traspaso/: handoff para un port a Godot 4 (no iniciado, congelado).

## 4. Sistemas implementados

- 10 jefes con fases, puntos debiles, relectura y anticuerpos; cuatro dificultades; seis naves; mejoras, sinergias, logros, Codice, Bestiario, Diario, Archivo y contratos.
- Semilla compartible (?seed=), semilla diaria, medidor de lectura del genoma, export/import de guardado y registro de sesion.
- Portada con parallax (mouse, gyro, drag) y reencuadre vertical.
- Juice: hitstop, explosiones en capas, camara lenta, glow por lote, particulas y calidad adaptativa.
- FX con sprites (16 nuevos en total entre dos tandas): fases, laser, sello, reimpresion, singularidad, EMP, graze, prismas, nacar, capsulas de injerto, reticula, flecha de borde, sello de contrato, insignias, espejo, fusiones, parasito y semilla.
- NODO 0 - LA SEMILLA: prologo opcional fuera del indice de los 10 Nodos. No toca records ni desbloqueos. Se activa en ajustes.
- MODO ESPEJO: disponible tras el primer desenlace. KRAKEN usa la ultima huella del genoma y la muerte mas repetida como patrones extra del organo.
- FUSIONES TEMPORALES: cinco pares distintos de las sinergias. Duracion 6 s, una impresion por incursion.
- ECO-PARASITO: enemigo desde el Nodo 7 (y en el prologo). Roba un injerto al tocar y lo devuelve como capsula dorada al morir.
- LIBREAS POR DESENLACE: cinco libreas ya existentes asignadas a los cinco finales; se desbloquean al registrar el desenlace.
- Rueda del raton: desplaza paneles con scroll propio; solo mueve el foco donde no hay nada que desplazar.
- Audio WebAudio sin archivos: 46 sonidos organico-oscuro con sub-oscilador, tope de 8 voces con prioridad, duck de musica, mute persistente, centro tonal segun genoma y suavizado global de agudos (sfxLowpass 5000 Hz).

## 5. Verificacion

- node --check en los 8 modulos y node tools/check-all.js: 4/4 PASS (node-syntax, qa-scripts, git-diff-check, qa-refs).
- Arneses incluidos: qa-sfxr 8/8, qa-audio-review 9/9, qa-expansion 24/24, qa-campaign 103/103, qa-replay-patterns 9/9, ademas de los arneses historicos.
- Campanas completas simuladas para CONTENCION, CERO y ABISMO con 10 Nodos, tres bifurcaciones, records propios y victoria.
- Navegador real: Nodo 0, modo espejo (2 patrones en VIGIA), fusiones, robo/devolucion del parasito, librea por desenlace, laser columna estrecho y mute persistente. 0 errores de consola.
- Build: check-all PASS, 99 sprites antes del ultimo lote y 114 despues, galeria ABISMO incluida.
- qa-gamepad.js queda fuera de check-all: falla 2/6, es un arnes obsoleto que se ejecuta solo a mano.

## 6. Audio validado

- El usuario escucho tools/sfx-audicion.wav (regenerado con los sonidos suavizados) y confirmo que le convence. El perfil organico-oscuro con el filtro de 5000 Hz queda cerrado.

## 7. Pendiente (congelado por decision del usuario)

- Vinetas de los cinco finales: resueltas. El usuario guardo el JPG, se convirtio a ui-ending-cards.webp (960x192) y se conecto en la pantalla de victoria (4707e43). Solo se muestran las cuatro vinetas narrativas: NK.ENDINGS define repair, breach, echo y discharge; la quinta celda (cero) queda reservada porque CERO es un protocolo, no un desenlace con texto. Las cinco insignias se resolveron antes con el arte historico (13674be).
- Prueba en celular con ?debug=1.
- Campana completa jugada de verdad en ABISMO y CERO.
- Godot: elegir GDScript/C#, web o tiendas, y si sustituye al HTML offline.
- Estos puntos quedan congelados hasta que el usuario lo pida.
