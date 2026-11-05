# CONTEXTO COMPLETO PARA CLAUDE - Eco - Protocolo Kraken
Fecha: 2026-11-05. HEAD: baab8ac "Velar la galeria ABISMO del Codice hasta maximo_anatomia".

Este documento condensa todo el estado del proyecto. Complementalo con AGENTS.md y docs/RUTA_2.md (ambos actualizados y de confianza). Antes de proponer cambios, verifica contra el CODIGO: los demas docs pueden estar desactualizados; el codigo es la unica verdad.

## 1. QUE ES EL JUEGO

Bullet hell vertical en HTML/JS para un jugador, 100% local y offline, sin backend ni frameworks ni dependencias. Canon invariable:

- KRAKEN es una IA organica defensiva abandonada en una estacion de terraformacion. Los 10 "Nodos" son sus camaras de terraformacion. El jugador es un invasor. ECO es una reimpresion incompleta del piloto original que queda atrapada entre ambos; no es una asistente, es un fantasma fragmentario.
- IDEA CENTRAL: KRAKEN LEE AL JUGADOR. Registra tus habitos de posicion, disparo y poderes en un "genoma" (perfil de comportamiento en js/core.js, NK.genoma), y usa esa informacion para adaptarse: la lectura debe ser LEGIBLE (el jugador entiende que aprendio KRAKEN) y ESPACIAL (castiga donde acampas, no solo sube numeros).
- 10 Nodos, fases de jefe escalonadas, variable "Amenaza" (dificultad dinamica) separada del score.
- Nodo 10 = KRAKEN - LEVIATAN: defensa terminal, NO el corazon del sistema.
- Dificultades: CONTENCION, CERCO, CERO, ABISMO.
- PROTOCOLO CERO: 1 vida, escudo max 1, sin vidas extra ni rescate ni Taller, TITAN sin escudo, multiplicador x3.00, record separado (records.cero). Regla KRAKEN RELEE: la primera muerte en un Nodo no cierra la incursion; KRAKEN lee el patron que te mato y reabre el Nodo con ese patron al frente. Una segunda muerte en el mismo Nodo cierra la incursion.
- PROTOCOLO ABISMO: cuarta dificultad. 2 vidas, escudo max 2, rescate 160, record separado (records.maximo), puerta de desbloqueo maxProtocolUnlocked. Clave interna "maximo" se conserva; el texto visible dice ABISMO. Sentido del lore: KRAKEN abre su archivo completo de invasores y usa todo lo que leyo de ti.
- Rescate normal (CONTENCION y CERCO): 160 de chatarra.
- Meta-progresion ligera: naves, mejoras del Taller, Archivo, Codice, sinergias de poderes. Sin RNG en drops.
- SELLO: estado de integridad de la incursion, no un modo. Toda incursion empieza SELLADA; el primer impacto (aunque lo absorba el escudo) rompe el sello; los logros de no-hit exigen terminar con el sello intacto.
- Textos del juego en espanol natural y cercano, ASCII puro (sin tildes, para evitar mojibake).

## 2. ARQUITECTURA REAL

- index.html: estructura, HUD, Hangar, Archivo, Codice, portada.
- css/game.css: estilos y responsive.
- js/rng.js: RNG determinista (semilla por URL para QA; semilla diaria para calibracion).
- js/config.js: naves, mejoras, jefes, logros, dificultades, GRADE_CONFIG (PROVISIONAL), SCORE_TO_SCRAP, MAX_GAME_WIDTH=1920, NK.assets (manifiesto de recursos con carga tolerante a fallos).
- js/core.js: utilidades, guardado (SAVE_VERSION 14 con migraciones), meta-progresion, audio, estado, genoma.
- js/entities.js: jugador, enemigos, proyectiles, poderes, escudo, oleadas.
- js/bosses.js: 10 Nodos, fases, patrones, relectura, anticuerpos, variantes ABISMO (atlas -max).
- js/director.js: Amenaza, oleadas, Nodos, ciclos, guardianes, muerte, rescate, convertScoreToScrap, startRun, onBossDefeated.
- js/interface.js: portada, Hangar, Archivo (subpaginas ABISMO), Codice, HUD, drawEcosystemState(), gamepad, frame() (reagenda rAF al inicio; frameFault recupera tras 2 s).
- tools/: build-standalone.ps1 y build-standalone.js (empaquetan Eco_Protocolo_Kraken.html, hoy 24.1 MB con 85 PNG en base64), check-all.js y el arnes QA real: qa-loop.js, qa-replay.js, qa-smoke.js, qa-refs.js, qa-archive.js, qa-calibration.js, qa-grade-combos.js, qa-record-migration.js, qa-records.js, qa-score-to-scrap.js, qa-centered-mode.js, qa-copy-score.js, qa-copy-fallback.js. `node tools/check-all.js` es la puerta de salida de todo commit.
- assets/sprites/{ui,buttons,effects,hud,cover,atlases}: PNG integrados via manifiesto. tools/process-assets.js necesita `npm install canvas` para procesamiento real (hoy fallback basico).
- Eco_Protocolo_Kraken.html: el HTML autonomo que el usuario juega. NUNCA se abre, lee ni grep (24 MB de base64); solo se regenera con build-standalone cuando el paso lo pide, y no se comitea.
- landing/: pagina web de publicacion, SIN comitear (no es parte del juego). Hay que decidir que hacer con ella.
- Ya existe docs/PROMPT_CLAUDE_ANALISIS.md con instrucciones para un analisis critico anterior y docs/RESUMEN_PROYECTO_PARA_CLAUDE.md (24/10, desactualizado: cubre hasta antes del arnes QA y los assets).

## 3. ESTADO REAL HOY (sin embellecer)

### Lo hecho y verificado
- Fases 0-6 (nucleo, director, jefes, Hangar/Codice/Archivo, meta-progresion, sprites base) implementadas hace tiempo.
- Fase 7 (QA final sin conexion) cerrada en commits 2205569..9508acd: T1 tests reales, T2 grado por score/resistencia/graze, T3 conversion score->chatarra, T4 modo centrado (MAX_GAME_WIDTH=1920), T5 calibracion diaria, T7 panel de rendimiento, T8 smoke/error panel/build version, T9 canon ABISMO y replay. El arnes check-all.js pasa 4/4.
- Positivo Fase 7: integracion de assets (85 PNG incrustados), galeria de jefes ABISMO en Codice, recuperacion de arranque fallido con mensaje en el Hangar, gamepad, arreglos de audio y de gamepad.
- Correccion critica reciente: el bucle de render quedo muerto (lienzo negro, sin errores) porque 9508acd borro el reagendado de rAF en frame(); restaurado y protegido con tools/qa-loop.js.
- Decisiones de canon aprobadas por el usuario (guardar en cuenta): ABISMO usa siempre el atlas terminal -max; el logro maximo_anatomia ahora abre la pagina ANATOMIA TERMINAL del Archivo; la galeria ABISMO del Codice queda velada hasta obtener maximo_anatomia.

### NO HECHO / NO VERIFICADO (explicito, sin maquillaje)
- NUNCA se ha jugado una campana completa de CERO ni de ABISMO con el codigo actual. Solo el usuario ha probado el juego (telefono y portatil), y no con la version mas reciente.
- Los cambios post-Fase 7 (sprites, sonidos, centrado, calibracion) tienen tests automatizados pero cero juego humano en PC, mando fisico o telefono real.
- El HTML autonomo jugable no es la ultima version del repo: hay que regenerar y recargar sin cache.
- Seis lotes de sprites pendientes de generar (prompts listos en docs/PROMPTS_CHATGPT.md).
- NK.GRADE_CONFIG y NK.SCORE_TO_SCRAP: valores provisionales, sin calibrar con partidas reales.
- Peso del HTML autonomo: 24.1 MB; objetivo < 8 MB via conversion a WebP (el usuario convierte las imagenes a mano; el agente solo actualiza referencias y build).
- La migracion de guardado v1/v13 -> v14 pasa su test sintetico pero no se verifico con guardados reales.
- RUTA 2 (docs/RUTA_2.md) NO HA EMPEZADO: no hay rastro del Paso 1 en docs/SESIONES.md.

## 4. LA RUTA 2: EL PLAN VIGENTE (docs/RUTA_2.md)

Un paso por sesion, cada paso termina con verificacion, commit y reporte. Si no empieza con el Paso 1, no hay que saltar pasos.

- PASO 1 - Higiene y canon: alinear textos con el canon CERO (buscar "vidas extra", "sin rescate", "RELEE", "reapertura" en docs/ y codigo); reportar SIN cambiar como funciona hoy la reapertura RELEE (jefe conserva vida? que recupera el jugador?); agrupar en commits separados el trabajo suelto; crear etiqueta git pre-ruta2.
- PASO 2 - La lectura debe verse: al morir, mensaje "KRAKEN ANOTO: ..." con los dos rasgos mas fuertes del genoma y el anticuerpo que generan; pagina del Codice "Lo que KRAKEN sabe de ti"; lectura en vivo durante Nodos 1-3 aplicada desde el Nodo 4.
- PASO 3 - Anticuerpos espaciales: reemplazar el vocabulario generico (ring/aimed/homing) por anticuerpos atados al habito del jugador: vives en una zona -> raices que sellan ese carril (aviso: raiz que crece 1 s antes); pegado a bordes -> barrido de borde (contorno previo); disparas sin parar -> rafaga que castiga la quietud (latido previo); siempre el mismo poder -> pulso que lo contrarresta (destello previo). Intensidad: CONTENCION solo muestra el texto; CERCO 1 anticuerpo; CERO 1 + reapertura; ABISMO hasta 3 + zona negada. Equidad: siempre un camino seguro del ancho de la nave; ningun anticuerpo sella mas de un carril a la vez; BOSS_MIN_TELL intacto. Verificacion con harness por jefe y anticuerpo.
- PASO 4 - ECO recuerda: tras morir por un patron P, el resto de la incursion P muestra un contorno fantasma 0.35 s antes del aviso normal; hasta 5 cicatrices cosmeticas en la nave y el HUD por muerte (no se guardan); memoria apagada en ABISMO; respetar la opcion "reducir movimiento" (contorno estatico).
- PASO 5 - Peso y guardado: el usuario convierte los PNG a WebP a mano antes de este paso; el agente actualiza referencias, MIME y build; decodificar los atlas de cada Nodo al llegar a el (lazy); exportar/importar el GUARDADO COMPLETO (logros, records, Taller, genoma, registro de muertes) con validacion estricta; comprobar si index.html y el HTML autonomo comparten localStorage en file:// (Chrome y Firefox); probar migraciones v1 y v13 sinteticas.
- PASO 6 - Prueba con 3 amigos (la hace el USUARIO): entregar el HTML aligerado, mirar sin explicar, preguntar que leyo KRAKEN de ti; con eso se deciden el multiplicador de ABISMO (hoy x2.00), el recorte global de velocidad de jefes (-20%) y que anticuerpos se quedan.
- PASO 7 - Abismo y Nodos 8-10: ABISMO = ser leido (Taller deshabilitado, KRAKEN arranca con el genoma acumulado completo, ECO sin memoria, zona negada con aviso previo); Nodo 8 intensifica la zona negada; Nodo 9 reintroduce tus muertes pasadas como patrones en secuencia; Nodo 10 fase final: SILENCIO de 10-15 s sin musica, solo latido y casco, con senal visual equivalente obligatoria (anillo de latido) para quien juega sin sonido; el diseno detallado del lado seguro se define CON EL USUARIO antes de implementar; el colapso normal del LEVIATAN debe verlo cualquiera que gane (las variantes terminales quedan como reto).
- PASO 8 (opcional) - Revision de audio sin reescribir: arranque tras gesto del usuario (movil), tono del organo segun el habito dominante del genoma, ducking en avisos de jefe, volumen/mute persistente, reservar el Silencio del Nodo 10, que el audio no engorde el HTML.

## 5. PLANES EN PARALELO SIN CERRAR (pueden estar desplazados)

Estos documentos existen pero NO son verdad automatica; verifica contra el codigo antes de tratarlos como actuales:
- ROADMAP_V3_1.md, PLAN_REBALANCE_Y_DIFICULTADES.md, PLAN_SELLO_GUARDIANES_MUSICA.md, PLAN_HUD_MUSICA_MAPA.md, PLAN_HUD_ADAPTATIVO.md, PLAN_AUDIO_TEMAS_DESCARGA.md: planes escritos que el trabajo real (Fase 7 + assets + RUTA 2) desplazo o dejo a medio hacer.
- HANDOFF_PRINCIPAL.md (23/10) y HANDOFF_RECOMPENSAS_ABISMO.md: estado historico por fase.
- QA_REPORT.md y PROMPT_BEAM_FASE5_DEUDA.md: QA antiguo sin terminar; la parte moderna del arnes esta en tools/.
- AUDITORIA_GRADO_RECORDS.md, ESTUDIO_PANTALLAS_Y_SCORE.md, CALIBRACION_DANMAKU.md: estudios y valores con los que se calibro lo T1-T4.
- DIRECCION_VISUAL_Y_BESTIARIO.md, GUIA_SPRITES_FASE6.md, guias_sprites/, PROMPTS_CHATGPT.md, PROMPTS_SPRITES_PENDIENTES.md, PROMPT_OTRO_AGENTE_SPRITES.md, RELEVO_ARTE_ACTUAL_2026-10-24.md: arte y bestiario.
- AVANCES_Y_EXPANSION_DEL_LORE.md, LORE_COMPLETO.txt, PROPUESTA_ECOSISTEMA_VIVO.md, PROPUESTA_RECITADOS_V2.md, NOMBRES_PROPUESTOS.txt: lore y propuestas de expansion sin cerrar.
- TRASPASO_ESTADO_ACTUAL_2026-10-20.md, TRANSICION_OTRO_AGENTE.txt, PHASE1_LECTURA_CRUZADA.md, PHASE2_RUTAS_ANATOMIA.md, REVISION_FASE1.md: handoffs entre agentes.
- DECISIONES_AUTONOMAS.md y DECISIONES_EXPANSION.md: decisiones tomadas por agentes sin preguntar, con alternativas y como revertir. LEER antes de proponer cambios.
- SESIONES.md (y el antiguo REGISTRO_SESIONES.md): el diario de sesiones con verificacion. 36 KB, la fibra del proyecto.
- uncommitted-changes-2026-10-27.patch: parche historico de esa fecha. Y HOY hay docs/SESIONES.md modificado y landing/ sin comitear.
- PROMPT_CLAUDE_ANALISIS.md + RESUMEN_PROYECTO_PARA_CLAUDE.md: la primera pasada critica de Claude en octubre (24/10). Valida el aprendizaje pero esta desactualizada respecto al arnes QA y assets.

## 6. DECISIONES ABIERTAS QUE DEPENDEN MEN DEL USUARIO (no inventes respuesta)

1. RELEE en reapertura: hoy hay una conducta concreta en el codigo; RUTA 2 Paso 1 pide reportarla sin cambiar (jefe conserva vida? que recupera el jugador?). Hay que canonizar la respuesta.
2. Multiplicador de ABISMO: hoy x2.00; el canon dice que debe quedar por encima de CERO (x3.00) o explicarse en el Hangar. Lo decide el juego humano (Paso 6).
3. Recorte de velocidad de jefes (-20% global): donde y como escala por Nodo; lo decide el juego humano (Paso 6).
4. Zona negada de ABISMO (Paso 7) y el lado seguro en el SILENCIO del Nodo 10: son conversaciones de diseno con el usuario antes de tocar codigo.
5. Guardado index.html vs HTML autonomo en file://: puede divergir por navegador; se reporta en el Paso 5.
6. CERO vs ABISMO: si solo cambia numeracion no crea identidad; la respuesta propuesta es "ser leido" (genoma completo, ECO sin memoria, zona negada) frente a CERO (1 vida, reapertura RELEE).
7. landing/: decide si es un proyecto aparte o parte del repo.
8. Contenido congelado: no proponer nuevas dificultades, logros, jefes, skins ni naves; el bloqueo es regla del proyecto.

## 7. RIESGOS QUE DEBES SABER ANTES DE PROPONER NADA

- El juego no ha sido probado humanamente con la version actual: cualquier propuesta de balance que dependa de "como se siente" tiene base falsa hoy. Ese es el problema raiz.
- El peso del HTML autonomo (24.1 MB) y la decodificacion de todos los atlas al inicio pueden pegar en maquinas lentas y movil.
- Audio en movil: puede arrancar mal si la incursion empieza sin un gesto previo del usuario (revisar "arranque tras gesto", Paso 8).
- La migracion de guardado esta probada sinteticamente, no con guardados reales de un jugador con horas encima: cualquier cambio de claves (records.*, maximo) o de version sin migracion rompe partidas en el mundo.
- La carga de assets es tolerante a fallos (fallback CSS/particulas): un asset mal referenciado NO rompe el juego, se pierde silenciosamente; cuidado al auditar el manifiesto NK.assets.
- El proceso de sprites depende de herramientas externas (ChatGPT, npm canvas): los lotes pendientes son manualizados, no automatizados.

## 8. COMO TRABAJAR CON ESTE CONTEXTO

1. Lee AGENTS.md primero (canon, reglas, mapa de archivos, formato de reporte). No tomes decisiones contrarias sin preguntar.
2. RUTA 2 es el plan oficial: cualquier nuevo plan debe justificar por que cambia el orden de sus pasos o los sustituye.
3. No propongas reescribir el proyecto; no a�adas contenido canon nuevo; no toques el guardado sin migracion; no edites Eco_Protocolo_Kraken.html (archivo generado) ni proyecto/ (espejo manual).
4. Distingue siempre entre "implementado", "verificado con el arnes (salida real de comando)" y "solo planeado".
5. El acceso al codigo es directo en el repo (js/*.js, css/, index.html, tools/); no necesitas mas contexto que este documento + AGENTS.md + RUTA_2.md + lo que leas del codigo.
6. El idioma de docs es espanol libre; el texto visible del juego es ASCII puro sin tildes. Respeta esa particion.
7. Tus entregas utiles: hallazgos criticos, prioridad impact/riesgo, y una decision concreta de diseno que yo (el usuario) tenga que tomar, no una lista wish de features.
8. Lo mas valioso que puedes aportar hoy: un plan que resuelva EN ORDEN (a) validar la sensacion del juego con una campana real, (b) desbloquear RUTA 2 Paso 1, (c) decidir las 4 preguntas abiertas del bloque 6 con datos, y (d) mantener el peso del HTML bajo control. No propongas avanzar identidad (PASO 2-4, PASO 7) antes de tener la partida basica verificada por un humano.
