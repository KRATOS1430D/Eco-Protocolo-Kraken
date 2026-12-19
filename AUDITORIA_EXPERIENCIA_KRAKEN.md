# Auditoría de experiencia y dirección creativa — Eco: Protocolo Kraken

**Alcance:** lectura estática del código, recursos y documentación vigente. No se modificó código de juego ni se ejecutaron pruebas. Este documento es análisis, no aprobación de contenido nuevo.

## Hallazgos principales

El juego ya tiene amplitud sistémica: diez jefes, enemigos comunes, guardianes, rutas, reliquias, memoria, varias escenas musicales y campaña (`runMode === 'campana'`). La sensación de vacío probablemente viene de la jerarquía de presentación: muchos sistemas se manifiestan como variaciones de patrones, sprites y texto HUD, mientras faltan transiciones ambientales y acontecimientos narrativos integrados que comuniquen qué está pasando. Es una hipótesis de experiencia, no comprobable sin sesiones humanas y capturas de juego.

La fuente técnica es el código actual. Informes como `docs/INVENTARIO_RECURSOS.md` y auditorías previas son útiles como catálogo, pero contienen recomendaciones/estados históricos; no deben tomarse como prueba de uso actual.

## 1. Escenarios y fondos

**Existente.** El render de juego y ecosistema está en `js/interface.js` (incluye `drawEcosystemState()`); estado de nodo y tiempo viven en `js/director.js`. `js/assets.js` declara recursos y fallbacks; `assets/sprites/source/generated-atlases/` contiene atlas de terreno, peligros, telegráficos y FX. Hay archivos en `assets/`, `assets/generated-imagery/` y numerosos atlas de combate/jefes. El juego conserva fallback Canvas/CSS para recursos opcionales. La carga de atlas de jefes y skins es bajo demanda en la interfaz. No se comprobó cada recurso visualmente ni se midió el peso/coste de render.

**Diferencias comprobables:** los diez Nodos tienen jefes, paletas, atlas y patrones propios en `js/config.js`/`js/bosses.js`; eso no prueba que el fondo de cada Nodo tenga una identidad espacial distinta. El inventario confirma fondos de portada, pero es histórico y no basta para afirmar qué capas de escenario aparecen en runtime. Hay que seguir desde el ciclo de dibujo de `interface.js` las funciones de fondo y contrastar llamadas con `assets.js` antes de fijar una lista definitiva de recursos usados/no usados.

**Paralaje y rendimiento:** el paralaje debe verificarse en el ciclo de dibujo (delta de tiempo, capas y escalado); el coste principal previsible en Canvas es redibujar muchas primitivas/partículas y escalar atlas, más que las capas estáticas. No se midió FPS, memoria ni móvil; cualquier presupuesto concreto sería inventado. Canvas permite capas con velocidades distintas, gradientes, máscaras, tiles, ruido determinista, siluetas, niebla y geometría orgánica; priorizar dibujo cacheado en canvases fuera de pantalla y límites de partículas.

**Dirección propuesta, pendiente de aprobar:** diferenciar función espacial mediante composición/silueta y movimiento de fondo, además de paleta: 1 acceso sensorial, 2 tejido de alerta, 3 cultivo, 4 conducción, 5 drenaje, 6 cámara de sincronía, 7 forja, 8 sifón, 9 archivo de invasores, 10 cámara terminal de LEVIATAN. Los nombres funcionales son una guía visual apoyada en referencias de rutas y jefes, no canon nuevo ni afirmación de localizaciones ya establecidas. Nodo 10 sigue siendo defensa terminal, no corazón.

## 2. Oleadas y combate

`director.js:spawnWave()` usa temporizador con variación aleatoria (base decreciente por nodo, modificador de dificultad, ruta y ciclo), llama `entities.spawnRandomEnemy()` y añade posibilidades extra en nodos avanzados/ABISMO. `onEnemyKilled()` suma Amenaza según enemigo y multiplicador; `thresholdFor()` y `checkBossTrigger()` gobiernan miniboss/jefe. La Amenaza es progreso hacia el encuentro, no score. Hay cooldowns y temporizadores al terminar encuentros, pero no una gramática explícita de descanso/pico descrita por oleada.

Por tanto, el flujo regular depende bastante del selector procedural; los jefes, guardianes y sus patrones sí usan composiciones controladas. `config.js` define patrones con tiempos de aviso, pausas, tipos, conteos y velocidades. Las rutas modifican presión de aparición. No equivale a oleadas totalmente diseñadas manualmente.

**Oportunidad:** intercalar bloques autorados cortos (señal → amenaza legible → respuesta → respiro) y usar lo procedural para variar dentro de límites. Diseñar por intención espacial y roles simultáneos, con tope de proyectiles y ventanas limpias; la intensidad puede subir por cambio de objetivo/espacio, no solo densidad. Dependencias: `director.js`, configuración y QA de oleadas/presión.

## 3. Enemigos

Inventario confirmado por `config.js` y `entities.js`: grunt, shooter, weaver, kamikaze, tank, cyst y needle; además existen guardianes/minibosses definidos en configuración. La identidad funcional se deduce de movimiento/ataque en `entities.js`; nombres y colores no garantizan lectura suficiente en combate. Para no inventar detalles, la matriz definitiva de cada ataque, aparición por nodo, animación y sonido requiere cotejar cada definición y cada rama de `updateEnemy`/`drawEnemy`.

Los sprites se sirven desde atlas common/resistant/special y recursos declarados en `assets.js`; existen atlas y efectos en `assets/sprites/atlases/` y `assets/sprites/source/generated-atlases/`. El audio se sintetiza en `core.js` mediante WebAudio; no se encontró evidencia en este análisis de una señal sonora única por enemigo. Esto debe distinguirse de los sonidos generales de disparo/impacto.

**Lectura de diseño:** roles mecánicos distintos pueden confundirse si comparten escala, contraste, telegráfico y sonido. Primero mejorar silueta, anticipación, animación de ataque y prioridad cromática de los siete tipos existentes; medir con captura reducida/escala móvil antes de añadir enemigos.

## 4. Jefes

`director.js:checkBossTrigger()` enseña la presentación (`ui.showBossIntro`) y llama a `bosses.spawn()`. Umbrales de Amenaza y guardianes preceden al jefe; hay cooldowns. `interface.js` contiene la presentación visual, barras y atlas. `bosses.js` gestiona entrada, fases y patrones. Hay atlas base para los diez jefes y atlas `-max` declarados para variantes ABISMO. La duración exacta y diferencias de entrada deben extraerse de los temporizadores concretos por jefe; no se afirma una duración uniforme sin medir el código/ejecución. La música usa escenas sintetizadas en `core.js`; la llamada de cambio de escena se observa en director, pero no se verificó una composición de entrada individual para cada jefe.

**Propuesta:** introducción breve y consistente en duración, pero singular en gesto: una función anatómica del jefe altera fondo/sonido, nombre y una señal de peligro; devolver control antes del primer patrón dañino y preservar el tell. No añadir pantallas largas que interrumpan el bullet hell. VIGÍA debe servir de prototipo de legibilidad y puesta en escena.

## 5. Campaña y narrativa

Hay modo de campaña (`campana`) en `director.js`, progreso de diez nodos, rutas y decisiones en nodos 3/6/9, desbloqueos y guardado en `core.js`; el estado de portada, hangar, archivo y HUD reside en `interface.js`. Guardado actual indicado por la guía: versión 14 con migración. Los records incluyen claves separadas para CERO y ABISMO (`records.cero`, `records.maximo`); ABISMO es nombre visible y `maximo` interno. No proponer cambio de esquema sin revisar `core.js` y pruebas de migración.

La historia existente está repartida entre textos de rutas, mensajes de ECO, Archivo/Códice, eventos y nombres/descripciones en configuración; docs `LORE_COMPLETO.txt`, `AVANCES_Y_EXPANSION_DEL_LORE.md` y `docs/README.md` ayudan a distinguir canon de propuestas. Se establece: Sector 5 es la quinta cámara de terraformación, KRAKEN defensa abandonada, ECO reimpresión incompleta y jugador invasor; LEVIATAN es defensa terminal. No completar vacíos sobre origen, personalidad biográfica de pilotos o pasado individual de las seis naves: revisar `SHIPS`, textos del Archivo y assets existentes y registrar cada dato literal antes de escribir escenas.

**Campaña principal:** fortalecer su presentación y eventos entre nodos es compatible con el progreso actual; hacer secundarios desbloqueables puede alterar onboarding, navegación, records y guardado. Es decisión de producto. En v14, añadir flags requeriría migración idempotente, defaults, compatibilidad con partidas antiguas y pruebas v13/v14; no se recomienda hasta aprobar estructura y reglas de desbloqueo.

## 6. Dirección artística y recursos

La base pixelada está respaldada por sprites/atlas, escalado nearest-neighbor y CSS; hay ilustraciones de jefes y arte generado en `assets/generated-imagery/` y material archivado. Verificar licencia, dimensiones, uso y atribución antes de reutilizar material archivado o propuestas. Híbrido coherente: ilustración de alto detalle reservada a umbrales narrativos; limitarla a paleta y formas dominantes del sprite correspondiente; usar grano/textura común, marcos y tipografía compartidos; regresar al pixel art por transición deliberada, no por mezcla simultánea en HUD.

Recursos nuevos de mayor valor serían ilustraciones/event frames para acontecimientos aprobados y fondos por capas. Dependencia de producción artística, integración/resolución y posible incremento del standalone. No hay estimación de coste/hosting porque no se propone servicio externo.

## 7. Ritmo y retroalimentación

Movimiento, disparo, dash, escudo y colisiones están principalmente en `entities.js`; director controla ciclos y transición; `core.js` contiene audio; interfaz dibuja feedback. Hay señales HUD de vidas/escudo/FOCO, Amenaza, jefe, memoria, reliquias y cicatrices en `index.html`/`interface.js`. Existe feedback sistémico extenso, pero su jerarquía visual y mezcla en pantalla requieren observación real. No se midió aceleración, latencia, intensidad sonora, densidad máxima ni contraste en móvil.

Mejoras de bajo riesgo conceptual: reforzar anticipación y confirmación de impacto con efectos cortos y localizados, priorizar al jugador y telegráficos, despejar pantalla tras oleada y modular música por estado con ducking de avisos. Mantener opción de movimiento reducido y silencio visual equivalente para señales sonoras. Evitar partículas persistentes y flashes que oculten hitboxes.

## 8. Prioridades

| Prioridad | Tipo | Acción y resultado | Archivos/dependencias | Dificultad / riesgo | Pruebas necesarias |
|---|---|---|---|---|---|
| A | Diagnóstico | Capturas y perfil de una campaña normal en escritorio/móvil; localizar vacío, caída de FPS y puntos de confusión | runtime, `interface.js`, `director.js` | Baja / bajo | sesiones humanas, FPS y lectura sin sonido |
| B | Mejora | Validar y dar identidad espacial a fondos de los diez nodos con funciones y capas | `interface.js`, `assets.js`, atlas | Media-alta / rendimiento, legibilidad | captura por nodo, benchmark móvil, reducir movimiento |
| B | Mejora | Oleadas autoradas con pausas y picos intencionales, conservando variación procedural acotada | `director.js`, `config.js`, `entities.js` | Media / balance | QA oleadas, semilla repetible, campañas manuales |
| B | Mejora | Diferenciar siete enemigos por silueta, tell, color y sonido | `entities.js`, `config.js`, `core.js`, atlas | Media / telegráficos confusos | matriz de lectura y pruebas de combate |
| B | Mejora | Secuencia de entrada de jefe breve, distintiva y sin daño durante entrega de control | `director.js`, `bosses.js`, `interface.js`, `core.js` | Media / timing | QA por 10 jefes, accesibilidad sin audio |
| C | Contenido aprobado | Acontecimientos narrativos jugables entre nodos con lore ya establecido | `director.js`, `interface.js`, `config.js`, posiblemente `core.js` | Alta / canon y guardado | migración, saltos/reanudar, textos y campaña manual |
| C | Contenido aprobado | Ilustraciones para escenas clave y fondos atmosféricos | assets, `assets.js`, `interface.js`, build | Alta / licencia, tamaño y carga | revisión de licencia, peso, fallback y móvil |
| D | Riesgo | Añadir más enemigos, balas o subsistemas antes de mejorar lectura | múltiples | Bajo valor / saturación | evitar en esta etapa |
| E | Posterior | Reescribir todo el guardado o convertir cada Nodo en nivel narrativo rígido | `core.js`, `director.js`, interfaz | Alta / regresión y pérdida de libertad | solo tras prototipo y decisión de producto |

Las propuestas de contenido nuevo requieren aprobación explícita según `AGENTS.md`. No se recomienda decidir desbloqueos secundarios ni escribir lore faltante en esta auditoría.

## 9. Prototipo de referencia: campaña inicial hasta VIGÍA

**Diseño propuesto, no implementado; requiere aprobación narrativa/artística.** Mantener canon y evitar añadir hechos no establecidos.

1. Portada breve: ECO identifica una reimpresión incompleta y la presencia del invasor; el jugador inicia campaña sin exposición larga.
2. Entrada al Sector 5: una cartela funcional ubica la quinta cámara de terraformación. Escenario con capas de tejido y estructuras de cultivo sugeridas por los elementos ya presentes en ruta; no afirmar historia adicional.
3. Combate tutorializado sin detener el control: grupo pequeño de enemigos de roles distintos, pausa de lectura y segundo encuentro que combina esos roles. Enemigos y números deben calibrarse con `qa-waves.js`; no sumar proyectiles por defecto.
4. Antes de VIGÍA: limpieza de balas, breve cambio musical y anomalía visual de vigilancia. La barra y nombre aparecen sincronizados con su entrada; una señal inequívoca precede al primer ataque.
5. Encuentro: patrones existentes de VIGÍA como foco; acompañantes solo si el patrón conserva rutas seguras y contraste. Alternar presión, ventana de daño y respiro según fases existentes.
6. Cierre: recuperación del control y recompensa ya definida; ECO registra una frase basada únicamente en el resultado observable. Transición hacia el siguiente tramo mediante cambio de escena, dejando la siguiente ruta como pregunta, no como exposición inventada.

**Música/SFX:** reutilizar escenas WebAudio existentes; transición corta desde exploración a jefe y ducking del aviso. Asociar un motivo de VIGÍA solo si el material musical actual permite hacerlo sin componer contenido no aprobado. Señal visual equivalente para avisos.

## Incertidumbres y siguientes decisiones

- El análisis no fue una prueba de juego: sensación de vacío, intensidad y legibilidad deben validarse con jugadores y móvil.
- No se midieron FPS ni memoria; no se puede establecer presupuesto de Canvas todavía.
- El inventario visual/sonoro por enemigo y las duraciones exactas de introducción exigen inspección detallada de cada rama y playback.
- Las funciones narrativas exactas de nodos distintos de lo explícitamente documentado siguen sujetas a canon; las etiquetas visuales de esta propuesta son hipótesis creativas.
- Decisiones antes de implementar: campaña principal y desbloqueos, qué escenas narrativas existen, presupuesto artístico y regla de ilustración/pixel art.
