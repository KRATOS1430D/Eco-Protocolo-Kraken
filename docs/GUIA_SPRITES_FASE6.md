> OBSOLETO 2026-11-05: ver docs/AUDITORIA_E0_2026-11-05.md (A10)

# Guia visual de Fase 6 - Portada, insignias y Protocolo Cero

Actualizado: 2026-10-24

## Portada dinamica integrada

`js/interface.js` compone la portada con Canvas y PNG locales. La imagen base `assets/portada.jpg` no se modifica. Las capas activas son:

- `cover-scars.png`: atlas 5x2; cada celda corresponde al Nodo del mismo numero y solo se dibuja si `save.bosses` lo registra como derrotado.
- `cover-routes.png`: atlas 3x1; cada marca aparece al elegir `incubator`, `magnetic-field` u `optic-tunnel`. `js/core.js` conserva esos hallazgos en `save.coverRoutes`.
- `cover-memory.png`: postimagen pequena del nucleo cuando ECO guarda memoria del LEVIATAN.
- `cover-cero.png`: senal local sobre el nucleo solo si `save.endings` contiene `cero`. `final-discharge` no activa esta marca.

No hay halos Canvas, fracturas aleatorias ni tinte global. Las marcas se ubican sobre la silueta de KRAKEN y el guardado local es su fuente. La portada vuelve a calcularse al entrar al menu.

## Panel de insignias

La portada muestra las 16 insignias aprobadas en una cuadricula fija de 8 columnas por 2 filas, arriba a la izquierda. El PNG activo es `assets/sprites/atlases/achievement-icons.png`, hoja 4x4 con 16 celdas de 256 px. En escritorio cada marca ocupa cerca de 64 px; en movil la cuadricula se reduce para caber sin cambiar de forma.

El guardado incluye `achievements`, validado contra los 16 IDs del catalogo. Al ganar una incursion, el evaluador revisa modo, dificultad, rutas, impactos, poderes recogidos, puntos debiles rotos y continuidad de la cadena de score; solo entonces persiste los logros aplicables. Las pendientes aparecen como siluetas y las obtenidas a color. `maxProtocolUnlocked` se guarda cuando el jugador gana CERCO y suma tres logros de dominio; CERO no es requisito.

El apartado interior `LOGROS` esta integrado en el Hangar y en la navegacion del Archivo. Presenta las 16 fichas con condicion, estado persistente, sprite aprobado y recompensa prevista. Tambien indica el progreso de CERCO y los tres logros requeridos para PROTOCOLO ABISMO.

## Marca persistente de Cero

`js/director.js` agrega `cero` a `save.endings` al ganar una incursion bajo ese protocolo. Se conserva la regla de una vida, escudo maximo uno, sin vidas extra ni rescate, TITAN sin escudo inicial, multiplicador x3.00 y record separado. El rescate normal sigue costando 160.

## Arte de recompensas integrado

- Las cinco skins de TITAN, VEGA, QUASAR, ESPECTRO y AURORA estan empaquetadas como `assets/sprites/atlases/ship-skins.png` (5x1) y ya se eligen en el Hangar. Cada librea se desbloquea con su logro, se guarda por nave en `shipSkins`, se equipa solo en su nave y se puede devolver al acabado original con `ORIGINAL` sin borrar las libreas de las demas naves.
- Las diez hojas de PROTOCOLO ABISMO estan empaquetadas como `assets/sprites/atlases/boss-*-max.png` (4x4). El combate las usa solo cuando la dificultad es `maximo` y el logro `maximo_anatomia` esta obtenido; VIGIA tiene su propia ruta de dibujo y el colapso terminal del LEVIATAN queda limitado si falta `leviatan_sin_margen`. El Archivo muestra las diez con el mismo mapeo.
- `maximo` ya esta en `NK.DIFF_ORDER` y se ofrece en el Hangar como `PROTOCOLO ABISMO`. La opcion queda deshabilitada como `BLOQUEADO` sin `maxProtocolUnlocked`; con acceso, arranca con dos vidas, escudo maximo 2, rescate normal, score x2.00 y record separado. Las variantes siguen exigiendo `maximo_anatomia`.
- La capa de presion/adaptacion de Abismo vive en `NK.DIFFICULTIES.maximo.abyss`: guardianes al 46 %, oleada extra desde el Nodo 2, escudo a 38 s, sin recarga al entrar al jefe, cadencia x1.14, sin reapertura de Cero, hasta tres anticuerpos y segunda lectura al 18 % de vida. Los avisos de cada ataque no se acortan.
- El constructor del HTML autonomo incrusta las libreas y las hojas terminales como datos locales, sin rutas relativas durante el juego.
- No se creo otro atlas de proyectiles: `effects-energy.png` y `effects-explosions.png` ya contienen haces, orbes, ondas e impactos.
- Las hojas `cover-effects-v1` y `cover-events-v1` fueron rechazadas y no se usan. Las composiciones grandes de `cover-effects-v2` son referencias; el runtime usa sus marcas empaquetadas como sprites pequenos.

## Archivos de esta entrega

- `index.html`, `css/game.css`: panel fijo de 16 insignias y control de librea adaptable.
- `js/interface.js`: composicion PNG de portada, pantalla `LOGROS`, paginas del Archivo, selector de libreas y variantes terminales de jefe.
- `js/core.js`: valida rutas archivadas, IDs de logros y libreas por nave en el guardado local.
- `js/director.js`: registra la ruta de presion elegida para la portada.
- `assets/sprites/atlases/`: insignias, capas de portada, cinco skins y diez variantes Maximas.
- `Eco_Protocolo_Kraken.html`: version autonoma regenerada desde los modulos.

## Verificacion y pendientes

Verificados `node --check` en los modulos tocados; harness Node de guardado, migracion, desbloqueo, equipamiento y restauracion de libreas (19/19); harness estatico de atlas, gating y mapeo de recompensas (17/17); harness del esqueleto de Abismo (23/23); harness de presion/adaptacion de Abismo (18/18); compilacion del HTML autonomo y apertura sin recursos locales. En navegador local se revisaron el Hangar bloqueado y desbloqueado, el arranque de `maximo` con score 2.00, el record separado, el fallback a `cerco` sin acceso, y la navegacion a escritorio, 390 px y 320 px. En movil se corrigio el recorte del panel del Hangar para que el selector de dificultad sea alcanzable con desplazamiento vertical. La capa de Abismo se comprobo con VIGIA a presion 1.14 y con la segunda lectura forzada al 17 % de vida; CERO siguio arrancando con una vida, un escudo y sin `abyss`. No se probo el combate de las diez variantes terminales ni una partida completa en esta sesion.

Siguiente etapa: jugar Abismo completo para ajustar guardianes, oleada extra, escudo y segunda lectura; probar en combate las diez variantes y el colapso del LEVIATAN; revisar el rendimiento en movil. Mantener Protocolo Cero aislado y sus reglas sin cambios.
