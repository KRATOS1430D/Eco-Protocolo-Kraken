# ECO - PROTOCOLO KRAKEN - guia para el agente

Bullet hell vertical en HTML/JS autonomo. El enemigo es KRAKEN, una IA organica defensiva que lee al jugador, lo recuerda y evoluciona. ECO es una reimpresion incompleta del piloto, no una asistente. El jugador es el invasor.

## CANON INVARIABLE (no se cambia sin permiso explicito del usuario)

- Nombre: Eco - Protocolo Kraken.
- Sector 5 = quinta camara de terraformacion de KRAKEN (IA defensiva abandonada). KRAKEN es organismo defensivo; ECO es reimpresion incompleta; el jugador es invasor.
- Nodo 10 = KRAKEN - LEVIATAN (defensa terminal, NO el corazon del sistema).
- 10 Nodos, fases escalonadas, Amenaza separada del score.
- PROTOCOLO CERO: 1 vida y escudo maximo 1. Sin vidas extra, sin rescate, sin Taller, TITAN sin escudo inicial, multiplicador x3.00, record separado (records.cero). Regla de KRAKEN RELEE: la primera muerte en un Nodo no cierra la incursion; KRAKEN lee el patron que te mato y reabre el Nodo con ese patron al frente. Una segunda muerte en el mismo Nodo cierra la incursion.
- PROTOCOLO ABISMO: cuarta dificultad. 2 vidas, escudo maximo 2, rescate normal 160, record separado (records.maximo), puerta maxProtocolUnlocked. Significado en el lore: KRAKEN abre su archivo de invasores y usa todo lo que ha leido de ti. El nombre interno "maximo" se conserva; el texto visible dice ABISMO.
- Rescate normal (CONTENCION y CERCO): 160 de chatarra.
- Meta-progresion: naves desbloqueadas, mejoras del Taller, Archivo, Codice, sinergias de poderes. Su profundidad es decision de producto revisable con el usuario (ya no se limita a "ligera").
- Politica tecnica (actualizada 2026-12-14 por decision del usuario): se permite backend, red, dependencias externas y frameworks. El build autonomo offline sigue soportado, pero no es obligatorio que toda funcion nueva funcione sin conexion. Toda dependencia o servicio externo se declara en el paso (coste, hosting, licencia y plan de caida).
- Textos del juego en espanol natural y cercano. Sin mojibake: se puede usar tildes y simbolos si la fuente y el build los soportan; si el pipeline no es UTF-8 de punta a punta, se escribe en ASCII.
- SELLO: estado de integridad de la incursion, no un modo. Toda incursion empieza SELLADA; el primer impacto, aunque lo absorba el escudo, rompe el sello; el juego sigue con las reglas normales. Los logros de no-hit exigen terminar con el sello intacto.

## MAPA DE ARCHIVOS

- index.html: estructura, HUD, Hangar, Archivo, portada.
- css/game.css: estilos y responsive.
- js/rng.js: RNG determinista.
- js/config.js: constantes, naves, mejoras, jefes, logros, dificultades, rutas.
- js/core.js: utilidades, guardado (version 14 con migracion), meta-progresion, audio, estado, genoma.
- js/entities.js: jugador, enemigos, proyectiles, poderes, escudo, oleadas.
- js/bosses.js: 10 Nodos, fases, patrones, relectura, anticuerpos.
- js/director.js: Amenaza, oleadas, Nodos, ciclos, guardianes, muerte, rescate.
- js/interface.js: portada, Hangar, Archivo, HUD, drawEcosystemState().
- tools/build-standalone.ps1: genera dist/Eco_Protocolo_Kraken_<hash>.html.
- docs/: handoffs y registros (parte puede estar desactualizada; la verdad es el codigo).

## REGLAS DE TRABAJO (modelo gratuito: contexto y cupo limitados)

1. Un paso por sesion. El plan esta en docs/RUTA_2.md. Lee SOLO el paso que te piden, no todo el documento.
2. NUNCA abras, leas, busques con grep ni edites los HTML generados (dist/Eco_Protocolo_Kraken_*.html). Pesan varios MB de base64 y agotan tu contexto. Son archivos generados: solo se regeneran con tools/build-standalone.ps1 cuando el paso lo pida. Excluyelos de toda busqueda.
3. Antes de editar, localiza la funcion por nombre y lee solo ese rango. No leas archivos grandes completos.
4. Cambios pequenos y reversibles. Un commit por paso con mensaje claro. Evita refactors no relacionados; si un paso necesita un refactor estructural (por ejemplo, pasar de un jugador a varios), declaralo y apruebalo antes de ejecutarlo. No renombres claves de guardado (maximo, records.*) sin migracion.
5. Verifica siempre: `node --check` en cada js/*.js que toques mas la prueba que pide el paso. Pega la salida real del comando en tu reporte. Si no puedes ejecutar algo, dilo. No escribas "verificado" sin evidencia.
6. Si hay limite de peticiones o error del modelo: detente, haz un commit "WIP" con lo hecho y reporta. No reintentes en bucle.
7. Si el codigo real no coincide con esta guia: no inventes. Reporta la diferencia y espera.
8. Si una tarea toca el canon o tienes duda de diseno: pregunta antes de implementar.
9. Contenido nuevo (dificultades, skins, logros, jefes) requiere aprobacion explicita del usuario en el paso; una vez aprobado, se implementa.
10. Entorno: Windows + PowerShell. Pon entre comillas las rutas con espacios.
11. No empieces el paso siguiente sin que el usuario lo pida.
12. Edita el codigo del juego en js/, css/ e index.html. Puedes crear o tocar tools/, docs/, tests/, server/ y archivos de configuracion cuando el paso lo declare. Nunca toques proyecto/ (espejo manual) ni los HTML de dist/ a mano.
13. No commitees los HTML generados de dist/ salvo que el paso lo pida.
14. Si algo del canon contradice el codigo, reporta; no cambies ninguno de los dos.
15. Todo punto del encargo sin evidencia pegada (salida real de un comando o cita de archivo y linea) cuenta como NO HECHO. Escribe "NO HECHO" explicitamente en vez de omitirlo o afirmarlo. No reutilices salidas de sesiones anteriores.

## FORMATO DE REPORTE (siempre)

Cambios (archivo y funcion) / Verificacion (comandos y salida) / Pendiente / Riesgos.
Ademas agrega una entrada a docs/SESIONES.md: fecha, paso, archivos tocados, verificacion, pendiente.

## SKILLS (cargalas solo cuando el paso lo indique)

- grill-me: solo en los Pasos 3a y 7 (diseno). Maximo 5 preguntas, solo sobre decisiones de diseno; no sustituye leer el codigo.
- debugger: Pasos 3, 4 y 7, antes de editar js/bosses.js o js/entities.js. No sustituye el arnes de verificacion que pide el paso.
- impeccable: solo en pasos con interfaz visual (4 cicatrices y HUD, 5 exportar guardado, 7 anillo de latido). Aplicalo solo a lo que el paso nombra; no redisenes el Hangar ni otras pantallas.
- ponytail: puede acortar la prosa, pero el reporte (Cambios / Verificacion con salida de comandos / Pendiente / Riesgos) siempre va completo.
- Si una skill contradice AGENTS.md (canon, reglas de trabajo o alcance del paso), gana AGENTS.md.
- Al empezar cada sesion, di en una linea que skills cargaste.

## ESTADO

Fases 0 a 6 implementadas segun el resumen del usuario; Fase 7 (QA final sin conexion) en progreso. Nunca se ha jugado una campana completa de CERO ni de ABISMO con el codigo actual. Solo el usuario ha probado el juego (telefono y portatil).
Paso actual de la Ruta 2 (estado 2026-11-07): Paso 1 parcial (los tags pre-ruta2 y pre-sello ya existen); Pasos 2 y 3 implementados con harness propios (qa-reading, qa-antibodies, qa-edge, qa-roots); Paso 4 implementado (fantasma del patron letal en memoria de la incursion, apagado en ABISMO; cicatrices en nave y HUD; verificado con qa-eco-memory); Paso 5 implementado (WebP runtime, build en dist, export/import del guardado completo con migracion; verificado con qa-save-transfer); Paso 7 implementado (ABISMO sin Taller y con genoma acumulado; zona negada en el carril dominante que se ensancha y pulsa desde el Nodo 8; Nodo 9 rearma hasta 3 muertes pasadas, una por fase; SILENCIO del Nodo 10 con latido visual, anillo en la nave, banda de carril seguro rotatorio; verificado con qa-abyss). El Paso 6 (prueba con amigos) queda omitido por decision del usuario. Pasos 5 y 7 verificados en navegador integrado con servidor local (sin errores de consola; export/import, Taller sellado, zona negada, pulso del Nodo 8 y SILENCIO del Nodo 10 por estado). Queda pendiente solo la revision visual en una ventana visible (el navegador integrado no permite captura) y jugar una campana completa ABISMO/CERO. El canon de juego no cambia; la politica tecnica se actualizo el 2026-12-14 (backend, red y dependencias permitidos).
KRAKEN RELEE alineado al canon (commit 71ba18f): la reapertura del Nodo tras la primera muerte existe solo en PROTOCOLO CERO (bandera propia relee en js/config.js); CONTENCION, CERCO y ABISMO no reabren. Verificado con tools/qa-relee.js.
Registro de sesion en memoria (commit 9458b8d): NK.sessionLog (js/core.js) con tope de 300 eventos, boton COPIAR REGISTRO en el fin de incursion y cero persistencia (no toca SAVE_VERSION ni localStorage). Verificado con tools/qa-sessionlog.js.
