# Plan de ruta — Eco · Protocolo Kraken

## Norte del proyecto

Convertir la versión arcade de Navecitas en una campaña autónoma, clara y rejugable: el jugador invade el interior de una IA terraformadora, ECO lo reimprime después de cada muerte y los diez Nodos de KRAKEN responden como órganos de una defensa automática.

## Decisiones que se conservan

- Nombre: **Eco · Protocolo Kraken**.
- Sector 5 es la quinta cámara de terraformación dentro de KRAKEN; KRAKEN actúa a la defensiva y el jugador es el invasor.
- ECO reconstruye al jugador fuera del Protocolo Cero.
- Diez Nodos: Nodo 1 con una fase, Nodos 2–9 con dos y Nodo 10 con tres.
- Amenaza determina cuándo llega un jefe; el score mide puntos y conserva su multiplicador propio.
- Protocolo Cero: una vida, escudo máximo de una carga, sin vidas extra y multiplicador de score ×3.00; sus récords se guardan por separado.
- Las tres naves nuevas AURORA, QUASAR y NOVA se desbloquean tras los Nodos 3, 6 y 9. Se mantienen los desbloqueos ya existentes de TITÁN y ESPECTRO.
- Sin backend, paquetes externos ni solicitudes de red. Texto en español natural y trato de tú.

## Estado actual

### Base de interfaz — implementada, pendiente de prueba de juego

- `index.html` conecta los módulos locales.
- `js/interface.js` implementa controles, ciclo de animación, dibujo pixelado, menú, pausa, HUD, Taller, Códice y Archivo.
- La portada incluye Tutorial opcional con cinco viñetas animadas locales; «Descender ya» inicia la partida directamente. La guía se puede volver a consultar desde el panel.
- El Taller usa la chatarra en mejoras de nivel limitado, kits de una incursión, pinturas de nave y registros de ECO. Las ventajas de estadísticas y los kits no alteran Protocolo Cero.
- Dash de teclado por doble toque de Espacio; Shift deja de activarlo y se mantiene el botón táctil.
- Los jefes 1–6 atacan con más frecuencia y proyectiles más rápidos; las secuencias de carriles se introducen desde la fase 2 del Nodo 4.
- El desgaste de la cámara evoluciona con la campaña y la victoria del Leviatán deja una señal abierta para una posible continuación.
- `css/game.css` mantiene los estilos locales.
- `Eco_Protocolo_Kraken.html` empaqueta HTML, estilos y módulos para jugar desde un solo archivo.
- La versión autónoma no carga fuentes, imágenes ni scripts remotos.
- El monolito legado queda como referencia histórica y no se reemplaza.

### Ajustes de decisiones confirmadas — aplicados, falta jugarlos

- Protocolo Cero ya marca ×3.00 y mantiene su récord en la entrada `cero`.
- AURORA, QUASAR y NOVA ya se desbloquean en Nodos 3, 6 y 9; los desbloqueos existentes de TITÁN y ESPECTRO se conservan.
- Los diez jefes tienen siluetas diferenciadas y una marca circular de fase.
- Se amplió la migración local para conservar los récords por dificultad y la nave elegida del monolito.
- Las copias de `proyecto/` y el HTML único ya están sincronizados; falta jugar una pasada para validar economía, controles y nueva cadencia.
- La paleta de abismo índigo, hueso, coral vascular, cobre y bioluminiscencia menta se aplica a portada, campo, naves, enemigos y jefes; el brillo menta se reserva para señales y ECO.
- Los duplicados evolucionan seis poderes y suman unos segundos al tiempo restante; ECO RETARDADO y MICELIO añaden dos poderes nuevos.
- Cinco sinergias explícitas conectan RÁFAGA/TRIPLE, PRISMA/ESPEJO, PERFORANTE/CADENA, ECO/MICELIO y DRON/COLMENA. Cada enlace evoluciona injertos ya existentes una vez por incursión y suma tiempo sin reiniciar contadores.
- Los Nodos 3, 6 y 9 entregan hitos locales: un kit táctico, memoria de ECO, una pintura y una cicatriz ambiental permanente. Se conservan en el guardado; los kits no se aplican en Protocolo Cero.
- El bestiario tiene siete enemigos: QUISTE y AGUJA incorporan una corona radial telegrafiada y un carril de embestida marcado.
- Los diez jefes se mueven según su función y los anillos dejan un corredor de salida dirigido hacia el jugador.
- Cada jefe tiene una variación de sprite por estado: intacto, dañado desde media vida y colapsando durante una derrota de 3,4 s.
- ESPEJO FRACTAL añade una salva de cuatro proyectiles al duplicar ESPEJO; los proyectiles descendentes se limpian al salir de pantalla.
- El Códice incluye retratos de los diez jefes y revela una memoria breve de ECO al derrotar cada Nodo por primera vez.
- SOBRECARGA DE FORJA, RED MICELAR y ECO EN FASE dan una evolución con efecto propio a tres poderes duplicados.

## Fases de trabajo

### 1. Cerrar la base jugable

1. Mantener un único punto de entrada modular (`index.html`) y una edición autónoma generada para distribución.
2. Conectar movimiento, disparo, pausa, sonido, dificultad y táctil con los módulos existentes.
3. Mostrar score y Amenaza como indicadores separados.
4. Revisar que cada botón de meta-progresión esté conectado a las funciones de guardado ya disponibles.
5. Probar inicio, derrota, victoria, continuidad de ciclo y recarga del archivo local.

**Criterio de salida:** se puede completar una incursión de principio a fin; las partidas se pausan correctamente; el guardado resiste datos ausentes o corruptos; la edición autónoma funciona sin red.

### 2. Congelar reglas y balance

1. Aplicar exactamente los valores confirmados de Cero y los desbloqueos.
2. Revisar umbrales de Amenaza, densidad de oleadas, velocidad y daño de proyectiles, vida de jefes y tiempo total por Nodo.
3. Comparar las cuatro dificultades; Cero debe premiar la precisión sin volverse una obligación para conseguir progreso.
4. Ajustar después de observar partidas, no por intuición aislada.

**Criterio de salida:** todas las dificultades permiten aprender patrones; ningún Nodo exige una mejora concreta; Cero mantiene récord propio y no concede vidas extra.

### 3. Dar identidad al bestiario

1. Conservar la lectura biológica y mecánica de los siete enemigos actuales.
2. Diferenciar la silueta de los diez jefes por órgano, función y patrón de ataque.
3. Marcar las transiciones de fase con cambios de color, armadura o ritmo que el jugador pueda leer.
4. Mantener telegráficos claros antes de haces, cargas y ataques dirigidos.
5. Hacer crecer la densidad de patrones por etapas y ofrecer una evasión limitada que abra espacio entre proyectiles.

**Criterio de salida:** por la silueta y el telegráfico se puede anticipar qué tipo de peligro presenta cada enemigo; los patrones densos siempre conservan una salida legible.

### 4. Cerrar meta-progresión y continuidad

1. Revisar los veinte poderes actuales, sus categorías y costes antes de añadir más.
2. Hacer que cada Nodo entregue un plano que se pueda fabricar y usar en incursiones posteriores.
3. Evitar que la chatarra o la mejora permanente rompan el modo Cero.
4. Documentar la llave de guardado, el esquema y la migración desde las llaves antiguas.

**Criterio de salida:** el jugador entiende qué desbloqueó, cómo fabricarlo y por qué el progreso no sustituye la habilidad.

### 5. Preparar distribución

1. Mantener fuentes legibles en `js/` y `css/`; sincronizar `proyecto/` desde esas fuentes.
2. Regenerar la página autónoma después de cada cambio de código.
3. Revisar ejecución local, ausencia de solicitudes de red y comportamiento en escritorio y móvil.
4. Actualizar esta ruta y el archivo de transición al cerrar cada fase.

**Criterio de salida:** la carpeta modular sirve para editar; el HTML único sirve para compartir y jugar sin instalación.

## Orden inmediato

1. Jugar los patrones de carriles de los Nodos 4–10; revisar que el aviso, la ruta abierta y la pausa de otras salvas se lean bien.
2. Probar una pasada completa en escritorio y revisar la evasión táctil en móvil.
3. Anotar fallos de estabilidad, ritmo y lectura de ataques antes de ajustar balance.
4. Comparar dificultad y progreso de chatarra en varias partidas; después retocar oleadas y jefes.

La expansión del avance y de la historia se desarrolla en `docs/AVANCES_Y_EXPANSION_DEL_LORE.md`; sus ideas siguen siendo propuestas y conservan los diez Nodos canónicos.

## Siguiente paso de expansión

**Completado:** la última fase del Leviatán responde a las rutas escogidas y a las piezas rotas en Nodos anteriores. Según predominen rutas seguras, rutas de presión o partes dañadas, cambia el orden de sus salidas seguras. Cada cierre se anuncia antes y mantiene un carril abierto. ECO archiva una de tres lecturas tras vencerlo.

**Completado:** rescate opcional tras una derrota por 160 de chatarra guardada: una vez por incursión, devuelve una vida y un escudo, despeja proyectiles y concede 3,2 segundos de invulnerabilidad. No está disponible en Protocolo Cero.

**Completado:** tres desenlaces. La ruta protegida favorece la restauración; dos o más rutas de presión provocan la ruptura; el desenlace secreto requiere los tres recuerdos del LEVIATÁN y el registro opcional de su silencio. Se archivan en local.

El trabajo siguiente es jugar la campaña para verificar el precio fijado en 160 y revisar que cada rescate restaure correctamente un combate de jefe o guardián; verificar también todas las rutas a los desenlaces y las reglas intactas de Protocolo Cero.

## Riesgos que requieren atención

- El proyecto tiene copias duplicadas de código; los cambios deben salir de `js/` y `css/` y después sincronizarse.
- El HTML legado no es la fuente de verdad para las reglas nuevas.
- El juego aún necesita una pasada en navegador para confirmar controles, legibilidad y balance; una lectura estática no demuestra eso.
- No sumar más mejoras o enemigos hasta cerrar la experiencia actual y observar dónde se repite el combate.
