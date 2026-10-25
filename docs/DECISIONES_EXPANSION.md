# Expansión elegida · Sector 5

Este documento fija las elecciones de diseño dadas para la siguiente etapa de **Eco · Protocolo Kraken**. Mantiene el canon de KRAKEN como sistema defensivo, ECO como reimpresión y al jugador como intruso. Las funciones nuevas deben poder jugarse sin red ni dependencias.

## Elecciones del jugador

1. Adaptación de KRAKEN: activar la opción B de la propuesta. La respuesta del organismo debe sentirse aprendida durante la incursión y poder leerse antes de que castigue al jugador.
2. Partes de jefe: opción D. Añadir daño visible y consecuencias de combate en partes concretas, con una diferencia clara por órgano.
3. Cámaras: opción D. Alterar el escenario de forma legible mientras progresa el asalto; cada cambio debe tener causa en la terraformación de KRAKEN.
4. Rutas: combinar B y D. Ofrecer bifurcaciones que cambien tanto el peligro como la recompensa, explicadas como rutas de mantenimiento, drenaje o incubación.
5. Sinergias: opción D, con un conjunto amplio. Diseñar combinaciones entre poderes ya existentes y los nuevos injertos, con nombres y señales visuales propias de ECO.
6. Ecos de descensos: opción D. Hacer visible en la incursión el rastro de una expedición anterior, como reimpresión imperfecta y no como clon literal del jugador.
7. Minijefes: opción D. Intercalar órganos de defensa menores que preparen o anticipen el patrón del Nodo principal.
8. Rescate: opción D. Cuando una incursión se pierda, abrir una decisión de recuperación con coste y beneficio visibles.
9. Memoria del Leviatán: opción D. El jefe final debe responder a los Nodos derrotados antes, con cambios visuales y de patrón que representen la memoria del organismo.
10. Finales: opción D. Preparar desenlaces alternativos que dependan de señales, registros y decisiones de ruta; no alterar las reglas de Protocolo Cero.
11. Recompensas: combinar las cuatro propuestas. Vincular la recompensa de un logro importante con una herramienta, una entrada de archivo, una variación cosmética y un cambio en el mundo.
12. Momentos de jefe: opción D. Dar a cada jefe animaciones propias que hagan legibles su ataque, lesión, ruptura y derrota.

## Lo implementado en esta pasada

En la tercera fase, el LEVIATÁN reimprime un patrón de carriles según la incursión: predominio de rutas seguras crea la **Memoria de Refugio**; más rutas de presión crea la **Memoria de Presión**; romper partes de dos o más Nodos anteriores crea la **Memoria de Fractura**. La tercera opción tiene prioridad sobre las rutas. Cada variante cambia el orden de las salidas seguras, anuncia el carril antes de cerrar y mantiene el mismo número de zonas bloqueadas. Al derrotarlo, ECO archiva la lectura en el Archivo. No modifica Protocolo Cero ni añade un ataque sin aviso.

Tras una derrota fuera de Protocolo Cero, ECO ofrece una única reimpresión opcional por incursión. Cuesta 160 de chatarra guardada, devuelve una vida y un escudo, limpia proyectiles y haces, y concede 3,2 segundos de invulnerabilidad para reanudar el combate en el mismo Nodo. La opción no aparece en Cero ni concede una vida permanente.

La campaña reconoce tres desenlaces: mayoría de rutas protegidas conduce a **Restauración**; dos o más rutas de presión abren **Ruptura**; tener los tres recuerdos del LEVIATÁN y el registro «Cuando calle el Leviatán» permite **ECO elige esperar**. Los resultados se guardan en el Archivo. El tercer desenlace pide varias incursiones y un registro opcional; no se exige para completar una victoria normal.

El Códice anima a los diez jefes en cuatro lecturas: **latido**, **herida al 50%**, **quiebre** y **colapso**. Las fichas ahora van en una sola columna, con los cuatro estados agrupados y la descripción debajo, sin barra de desplazamiento horizontal.

En combate, cada ataque anuncia su forma durante 0,48 segundos antes de ejecutarse: una línea para rayos, una trayectoria marcada para disparos dirigidos, un anillo creciente para patrones radiales y marcas para invocaciones. VIGÍA, COLMENA y TALADRO muestran además su núcleo vulnerable; acertarlo amplifica el daño y produce una señal breve. La transición de fase también tiene una onda visible. Se mantiene la derrota prolongada y el destello al recibir daño.

Los siete Nodos restantes ya tienen piezas rompibles. ESPIRAL pierde un brazo; CARROÑERO debilita su campo y pierde un misil; GÉMINIS apaga el gemelo izquierdo; FORJA reduce los anillos; CANCERBERO pierde un misil de persecución; ORÁCULO acorta sus abanicos predictivos; y el LEVIATÁN pierde una línea de sus patrones radiales. La pieza necesita varios impactos dirigidos al punto marcado, y el Códice describe dónde apuntar y qué cambia al romperla.

La primera etapa de la expansión ya está en juego: al derrotar los Nodos 2, 5 y 8, ECO presenta dos rutas con riesgo y recompensa visibles. Mantenimiento, drenaje y cámara ciega reducen alrededor de un 9% la frecuencia de las oleadas y entregan 60 de chatarra más una reparación de escudo (o una ráfaga si ya está lleno). Incubación, campo magnético y túnel óptico aumentan alrededor de un 19% la frecuencia de las oleadas y un 6% la velocidad de proyectiles del siguiente Nodo; entregan 120 de chatarra y un pulso EMP inmediato. Protocolo Cero conserva el tope de un escudo y no concede vidas.

La segunda etapa también quedó integrada. Cinco guardianes aparecen antes de los Nodos 2, 4, 6, 8 y 10, al alcanzar el 58% de Amenaza. Cada uno usa un sprite de una firma ya existente, una silueta ampliada, una anticipación propia y un patrón que prepara al jugador para el órgano principal. Al derrotarlos se archiva su historia, entregan 55 de chatarra, puntos y una ráfaga temporal; no conceden vidas. La pestaña **Ecos** reúne sus cuatro retratos animados, el patrón y el recuerdo de ECO en fichas verticales con la misma distribución del Códice de jefes.

ECO registra localmente hasta 240 muestras compactas del movimiento y el fuego de la nave. En descensos posteriores reimprime tres fragmentos de ocho segundos, después de los Nodos 3, 6 y 9. La reimpresión usa una silueta de fragmentos, no copia el casco, no daña ni atrae a las defensas. Sus tres fichas de lore y estados animados también se archivan en **Ecos**. La primera incursión crea el registro; los ecos aparecen en descensos posteriores.

## Orden recomendado de implementación

1. **Completado:** introducir elecciones de ruta tras los Nodos 2, 5 y 8. Cada bifurcación informa su presión y recompensa antes de elegir; el modificador termina al derrotar el siguiente Nodo.
2. **Completado:** incorporar cinco guardianes de cámara y tres ecos de descensos. Los guardianes anticipan patrones; los ecos reproducen una trayectoria local y no interactiva.
3. **Completado:** cinco sinergias de poderes con evoluciones compatibles y una señal visual/textual. Se documentan en la enciclopedia de enemigos; cada una solo se activa una vez por incursión y extiende los injertos sin reiniciar sus contadores.
4. **Completado:** hitos al derrotar los Nodos 3, 6 y 9. Cada paquete entrega un kit táctico, una memoria gratis de ECO y una pintura; además deja una cicatriz ambiental permanente que crece con el avance.
5. **Completado:** memoria adaptativa del Leviatán, rescate opcional tras derrota y tres desenlaces ligados a rutas y registros. El siguiente paso es probar la campaña completa, los pagos de rescate, la elegibilidad de Cero y las condiciones de cada final; luego calibrar dificultad y coste.

## Reglas de diseño

- Cada ataque nuevo debe tener anticipación visual y una ruta de evasión legible.
- Una parte dañable debe cambiar el patrón o abrir una oportunidad; el sprite roto no puede ser solo decorativo.
- Los cambios ambientales no deben tapar las balas ni el área segura.
- Las bifurcaciones describen su riesgo y su recompensa antes de elegir.
- Los ecos no imitan la posición actual en tiempo real: dejan una trayectoria previa que el jugador pueda aprender.
- Las sinergias evolucionan herramientas existentes en vez de multiplicar daño sin límite; cada pareja puede activarse una vez por incursión.
- Los hitos dan recompensas legibles y permanentes. Los kits respetan la exclusión de beneficios de Protocolo Cero; las cicatrices son decorativas y no tapan proyectiles.
- El rescate es único por incursión, muestra el coste antes de elegir y queda desactivado en Protocolo Cero.
- Los desenlaces muestran sus condiciones en el Archivo; la memoria secreta recompensa la exploración persistente y no bloquea la victoria normal.
- La acumulación de dificultad se calibra por nodo y dificultad; no se suma ciegamente a la densidad de los Nodos 7–9.
- Protocolo Cero conserva una vida, escudo máximo uno, ausencia de vidas extra, TITÁN sin escudo inicial, multiplicador x3.0 y récords separados.

