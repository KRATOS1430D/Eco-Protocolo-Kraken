# Propuesta: logros y PROTOCOLO ABISMO

Estado: catalogo de 16 logros, evaluacion persistente, pantalla interior, paginas desbloqueables del Archivo y recompensas visuales conectadas. Las cinco libreas se equipan por nave y las diez variantes de jefe se usan en combate cuando la dificultad es `maximo` y existe el logro correspondiente. PROTOCOLO ABISMO ya se ofrece como cuarta dificultad, con acceso por `maxProtocolUnlocked`, record separado, score x2.00 y su capa de presion/adaptacion implementada; el balance fino y la QA de combate siguen pendientes.

## Objetivo

Dar reconocimiento persistente a 16 retos de dominio, mostrarlo en la portada y en un apartado del juego, y entregar recompensas visuales o paginas nuevas del Archivo. Mas adelante se anadira un protocolo de dificultad superior a los actuales. Protocolo Cero mantiene sus reglas y record independientes.

## Estado actual del proyecto

- Las dificultades actuales son CONTENCION, CERCO, PROTOCOLO CERO y PROTOCOLO ABISMO. ABISMO aparece bloqueado hasta ganar `maxProtocolUnlocked`.
- El guardado local conserva hitos, rutas, finales, records, naves, pinturas, los 16 IDs de logros y el indicador persistente `maxProtocolUnlocked`.
- Las pinturas actuales se aplican a la flota en general. Una recompensa exclusiva de VEGA, TITAN u otra nave requiere vincular la pintura con una nave concreta.
- La telemetria por incursion ya cuenta rutas, rescates, impactos, poderes recogidos, golpes durante cada jefe, puntos debiles rotos e interrupciones de cadena de score.
- Los diez Nodos existentes bastan para la dificultad nueva. Las variantes de sprite seran estados alternativos de esos mismos jefes.

## Presentacion

### Portada

El panel visual ya esta integrado arriba a la izquierda, fijo en una cuadricula 8x2. Muestra los 16 logros desde la primera partida; los pendientes son siluetas apagadas y los obtenidos aparecen a color con el contador `LOGROS X/16`. No agrega marcas por insignia al fondo.

### Menu del juego

`LOGROS` ya esta accesible desde el Hangar y la navegacion interna. Las 16 fichas muestran nombre, condicion, estado, insignia y recompensa; el encabezado muestra el conteo y el progreso para abrir PROTOCOLO ABISMO. Las cinco libreas se desbloquean con su logro, se equipan solo en su nave desde el Hangar y se guardan por nave; `ORIGINAL` devuelve esa nave a su pintura sin borrar las libreas de las demas.

### Apartados que se desbloquean

- `ATLAS DE CICATRICES`: implementado; se abre con un logro de anatomia completa y muestra las marcas de los diez Nodos derrotados.
- `REGISTRO DE PROTOCOLOS`: implementado; se abre al vencer PROTOCOLO ABISMO y muestra su record y las variantes visuales de los diez jefes.
- `MAPA DE PRESION`: implementado; se abre al completar una campana con las tres rutas de presion y muestra sus sprites archivados.

## Catalogo aprobado

Los criterios de campana significan completar los diez Nodos y ganar; no cuentan una derrota ni una salida anticipada.

| Celda | ID | Nombre | Condicion | Recompensa propuesta |
|---|---|---|---|---|
| 01 | `cero_campana` | UNA SOLA IMPRESION | Ganar una campana completa en PROTOCOLO CERO. | Insignia CERO permanente en portada y Archivo. |
| 02 | `tres_rutas_presion` | PRESION HASTA EL FINAL | Elegir las tres rutas de presion de una campana y ganar. | Abrir `MAPA DE PRESION`; la portada conserva las fracturas. |
| 03 | `cerco_sin_rescate` | SIN REIMPRESION | Ganar una campana en CERCO sin usar rescate. | Skin exclusiva TITAN: `MANTO DE CONTENCION`. |
| 04 | `manto_intacto` | MANTO INTACTO | Ganar una campana en CERCO sin recibir impactos. | Skin exclusiva VEGA: `CASCO SIN FISURAS`. |
| 05 | `anatomia_completa` | ANATOMIA ABIERTA | Romper el punto debil de cada uno de los diez jefes en una misma campana y ganar. | Abrir `ATLAS DE CICATRICES`. |
| 06 | `descarga_limpia` | DESCARGA LIMPIA | Completar DESCARGA CONTINUA sin interrumpir una cadena de score activa. | Skin exclusiva QUASAR: `TRAZA DE ECO`. |
| 07 | `sin_injertos` | SIN INJERTOS | Ganar una campana en CERCO sin recoger poderes temporales. | Skin exclusiva ESPECTRO: `SILENCIO DE ECO`. |
| 08 | `protocolo_maximo` | PROTOCOLO ABISMO | Ganar una campana en la nueva dificultad. | Abrir `REGISTRO DE PROTOCOLOS`. |
| 09 | `cero_presion_total` | CERO BAJO PRESION | Ganar una campana en CERO tras elegir las tres rutas de presion. | Variante de insignia CERO y marco de portada. |
| 10 | `cero_anatomia` | CERO: ANATOMIA ABIERTA | Romper el punto debil de los diez jefes en una campana CERO y ganar. | Paginas CERO dentro del `ATLAS DE CICATRICES`. |
| 11 | `descarga_sin_dano` | DESCARGA SIN RASGUNOS | Completar DESCARGA CONTINUA sin recibir impactos. | Insignia de cadena intacta para el Archivo. |
| 12 | `descarga_purgada` | PURGA PERFECTA | Completar DESCARGA en PURGADA sin interrumpir una cadena de score activa. | Efecto de entrada exclusivo en la portada. |
| 13 | `maximo_sin_dano` | ABISMO: INTACTO | Ganar PROTOCOLO ABISMO sin recibir impactos. | Marco de insignia de rango terminal. |
| 14 | `maximo_presion_total` | ABISMO BAJO PRESION | Ganar en PROTOCOLO ABISMO tras elegir las tres rutas de presion. | Variante de skin para AURORA: `NERVIO DE CIERRE`. |
| 15 | `maximo_anatomia` | ABISMO: ANATOMIA ABIERTA | Romper el punto debil de los diez jefes en una campana de PROTOCOLO ABISMO y ganar. | Abrir las variantes terminales de los diez jefes en el atlas. |
| 16 | `leviatan_sin_margen` | LEVIATAN SIN MARGEN | Derrotar al LEVIATAN en PROTOCOLO ABISMO sin recibir impactos durante ese combate. | Insignia terminal y una variante visual de colapso del LEVIATAN. |

Los 16 nombres y condiciones de esta tabla son el contrato del evaluador. `DESCARGA LIMPIA` y `PURGA PERFECTA` exigen conservar una cadena de score activa; `DESCARGA SIN RASGUNOS` mide impactos y es una condicion independiente. Los retos de PROTOCOLO ABISMO ya tienen codigo de evaluacion, arte conectado y una dificultad seleccionable con su capa de presion/adaptacion; el balance se ajustara con partidas reales.

## Mapa de recompensas

- **Insignias:** resumen en portada y ficha permanente en `LOGROS`; nunca alteran estadisticas de combate.
- **Skins exclusivas:** implementadas para TITAN, VEGA, QUASAR, ESPECTRO y AURORA. Se equipan solo en su nave, no cambian rendimiento y se guardan por nave en `shipSkins`.
- **Apartados del Archivo:** las tres paginas ya aparecen como cerradas o abiertas segun sus condiciones y reutilizan los atlas aprobados.
- **Sprites especiales:** las diez hojas `boss-*-max.png` usan la paleta abismo indigo, hueso, coral vascular, cobre y menta. El combate las elige solo con dificultad `maximo` y logro `maximo_anatomia`; el colapso terminal del LEVIATAN exige ademas `leviatan_sin_margen`.

## Especificacion artistica propuesta

### Insignias

- Un PNG 4x4 con 16 celdas, una por logro, en el orden 01-16 de la tabla. Cada sprite debe tener una silueta propia y seguir siendo reconocible reducido en la portada.
- Tamano: 1024x1024 px, celdas de 256 px; cada icono se dibuja en una rejilla logica de 64x64 y se escala por vecino mas cercano. PNG con transparencia alfa real, sin rejilla, texto, numeros, rotulos ni marcos de celda.
- Pixel art cenital, contorno indigo limpio, masa principal de hueso/cobre/coral y menta reservada para senales criticas. Sin neon, degradados brillantes ni elementos ajenos al canon.
- Motivos por fila en v2: (01-04) una vida CERO, tres rutas, rescate tachado, nave intacta; (05-08) diez puntos anatomicos, descarga continua, poder rechazado, nucleo Abismo; (09-12) CERO bajo presion, anatomia CERO, cadena intacta, purga; (13-16) nave intacta en Abismo, rutas Abismo, organo con diez fracturas, LEVIATAN dentro de un campo intacto.

### Skins de naves

Preparar cinco sprites alternativos: TITAN `MANTO DE CONTENCION`, VEGA `CASCO SIN FISURAS`, QUASAR `TRAZA DE ECO`, ESPECTRO `SILENCIO DE ECO` y AURORA `NERVIO DE CIERRE`. Cada skin debe conservar la silueta y escala de su nave original; solo cambia placas, costuras, material y acentos de paleta. No se crean naves nuevas.

### Jefes en PROTOCOLO ABISMO

Las diez hojas cubren los Nodos actuales y mantienen identificable cada organo. Las variantes comunican una respuesta terminal de KRAKEN mediante placas, costuras y heridas visuales. Cada hoja conserva los cuatro grupos de estado: latido, aviso/descarga, dano y colapso. VIGIA usa su propia ruta de dibujo; el resto comparte `drawBossAtlasFrame`.

## PROTOCOLO ABISMO: limites de diseno

- Es una cuarta dificultad llamada PROTOCOLO ABISMO, con record separado y score x2.00. Se desbloquea al ganar CERCO y obtener tres logros entre `tres_rutas_presion`, `cerco_sin_rescate`, `manto_intacto`, `anatomia_completa`, `descarga_limpia`, `sin_injertos`, `descarga_sin_dano` y `descarga_purgada`. PROTOCOLO CERO no es requisito.
- PROTOCOLO CERO permanece intacto: una vida, escudo maximo uno, sin vidas extra ni rescate, TITAN sin escudo inicial, multiplicador x3.00 y sin mejoras del Taller.
- PROTOCOLO ABISMO eleva la presion con patrones mas rapidos, menos recuperacion y secuencias de fase propias para los Nodos existentes. Implementado: guardianes al 46 %, oleada extra desde el Nodo 2, escudo a 38 s, sin recarga al entrar al jefe, cadencia x1.14, sin reapertura de Cero y adaptacion de hasta tres anticuerpos con segunda lectura al 18 %.
- Cada ataque conserva una senal previa y una salida legible. La dificultad viene de ejecutar bien bajo presion, no de ataques invisibles.
- No agrega jefes, naves, armas ni biomas. Las skins son cosmeticas.

## Datos y recompensas

- Implementado: lista local validada de IDs obtenidos, contadores temporales por incursion para impactos, poderes recogidos, impactos por jefe, puntos debiles rotos e interrupciones de cadena, y evaluacion solo al ganar.
- Implementado: indicador persistente de desbloqueo de PROTOCOLO ABISMO segun record de CERCO y tres logros de dominio; record interno separado en `records.maximo`.
- Implementado: seleccion jugable de PROTOCOLO ABISMO con opcion bloqueada sin acceso, dos vidas, escudo maximo 2, rescate normal de 160, taller habilitado y score x2.00. `saveSetting` y `startRun` rechazan o degradan `maximo` sin `maxProtocolUnlocked`.
- Implementado: recompensas cosmeticas vinculadas a su nave, separadas de las pinturas globales existentes, con migracion de guardados y validacion estricta.
- Implementado: variantes de jefe y colapso del LEVIATAN conectados al arte, con reserva del atlas base si una hoja terminal no carga.
- Implementado: capa extra de presion/adaptacion en `js/config.js`, `js/director.js`, `js/bosses.js` y `js/entities.js`, solo para `maximo`.
- Pendiente: balance fino con partidas reales y QA de combate con las variantes terminales.
- Mantener las condiciones resistentes a partidas invalidas o guardados antiguos. Sin backend ni servicios externos.

## Decisiones acordadas

1. Dificultad superior: `PROTOCOLO ABISMO`.
2. Desbloqueo: ganar CERCO y obtener tres logros de dominio de la lista anterior; no exige CERO.
3. Los 16 nombres y criterios de la tabla quedan acordados. Los criterios de PROTOCOLO ABISMO ya se pueden evaluar con la dificultad seleccionable; su balance se ajustara con partidas reales.
4. Las cinco skins y sus naves receptoras estan aprobadas e implementadas; el equipamiento por nave, la persistencia y la vuelta al acabado original ya funcionan.

La hoja de insignias v1 se conserva para comparacion; la hoja v2, con simbolos directos para cada reto, esta aprobada e integrada como `assets/sprites/atlases/achievement-icons.png`. Las cinco skins estan empaquetadas en `assets/sprites/atlases/ship-skins.png` y las diez variantes 4x4 en `assets/sprites/atlases/boss-*-max.png`; ambas familias ya estan conectadas al juego. El esqueleto jugable de Abismo y su capa de presion/adaptacion ya existen; queda el balance con partidas reales y la QA de combate de las variantes. Las capas grandes `cover-effects-v1` y `cover-events-v1` fueron rechazadas. Las propuestas v2 de portada fueron aprobadas; se empaquetaron como marcas PNG compactas en `assets/sprites/atlases/cover-*.png`. El panel fijo 8x2 ya esta en el codigo, inicia en `00/16` y colorea una insignia segun su ID guardado. Los briefs y prompts estan en `assets/sprites/proposals/ships-skins-v1/prompts-y-briefs.md`.

## Inventario de imagenes para el resto del arte

- **Arte aprobado:** insignias v2, cinco skins y diez hojas de jefes para PROTOCOLO ABISMO empaquetadas en `assets/sprites/atlases/`; las skins ya se desbloquean y equipan, y las variantes de jefe ya se seleccionan por dificultad y logro. El esqueleto de Abismo y su capa de presion/adaptacion ya son jugables; falta el balance con partidas reales y la QA de combate.
- **Portada:** panel fijo 8x2 integrado con estado de silueta/color desde el guardado. Las cicatrices, rutas, memoria del LEVIATAN y marca local de CERO usan sprites compactos aprobados; CERO no aplica tinte global. Los atlas `cover-effects-v1` y `cover-events-v1` quedan descartados; no usar sus overlays.
- **Proyectiles/avisos:** no se genero otra hoja; `effects-energy.png` y `effects-explosions.png` ya contienen orbes, haces, ondas e impactos. Reusar esos recursos y producir senales nuevas solo si las mecanicas finales lo exigen para ser legibles.
- **Progreso de KRAKEN:** los sprites locales se muestran con datos persistentes (`bosses`, `coverRoutes`, memorias y final `cero`). Las tres paginas del Archivo usan esas huellas y los atlas aprobados.
- **No crear:** biomas, naves, armas ni jefes nuevos. Se conserva el canon del proyecto.

## Secuencia de trabajo

1. Implementados: evaluacion persistente, pantalla `LOGROS`, paginas del Archivo, cinco libreas equipables, diez variantes de jefe conectadas al arte, esqueleto jugable de PROTOCOLO ABISMO con acceso, record y score x2.00, y su capa de presion/adaptacion.
2. Siguiente: jugar Abismo completo y ajustar el balance de guardianes, oleada extra, escudo y segunda lectura.
3. Despues: probar en combate las diez variantes y el colapso del LEVIATAN, y ajustar su lectura.
4. Probar logros, recompensas, guardados anteriores y distribucion autonoma sin conexion.
