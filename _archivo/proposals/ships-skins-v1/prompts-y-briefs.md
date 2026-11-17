# Prompts y briefs de arte

## Insignias 4x4

### Prompt preparado para el generador

Este fue el prompt preparado para ManyMotions. El trabajo quedo en `billing_required` y el generador no produjo la imagen. La hoja final se dibujo despues con `generate_badges.py`, sin IA ni creditos; por eso este prompt no es la entrada que produjo el PNG final.

```text
Create one production-ready pixel-art achievement badge sprite sheet for a retro sci-fi shooter called "Eco - Protocolo Kraken". Square 4-by-4 atlas, exactly sixteen individual icons in reading order. Transparent background if supported; otherwise solid pure magenta (#FF00FF) background suitable for chroma-key removal. No text, no lettering, no numerals, no labels, no extra border, no shadow outside icons, no cell dividers. Keep every complete icon centered inside its own equal square cell with generous empty space, identical scale, consistent crisp pixel grid, clean dark indigo outline. Palette: abyss indigo, bone ivory, vascular coral, restrained copper, tiny mint highlights only for critical signals. Matte retro 16-bit pixel-art, compact readable silhouettes, no glossy gradients, no neon glow, no photorealism. Each icon must be distinct and legible when reduced to 32px. Atlas order and motifs:
Row 1: (1) a sealed singularity medal with one mint core; (2) three branching pressure routes converging on a terminal node; (3) a reprint seal cracked once but held together; (4) an intact protective mantle around a small ship silhouette.
Row 2: (5) exposed organic weak-point anatomy with a precise fracture; (6) an unbroken continuous echo chain of linked coral nodes; (7) an empty graft socket framed by two removed tendrils; (8) terminal protocol crest, severe indigo armor over a coral core.
Row 3: (9) singularity seal under three converging pressure marks; (10) anatomy crest with a tiny singularity at its center; (11) flawless chain protected by a small shield; (12) clean purge symbol: coral residue split by a mint blade.
Row 4: (13) maximum-protocol crest with an unbroken ivory shield; (14) nerve-like pressure lines closing around a copper center; (15) fractured maximum-protocol organ with exposed mint fault line; (16) colossal terminal Leviathan eye / organ crest, damaged but defeated, unmistakably an icon not a full scene.
Align precise to a uniform 4x4 grid. No icon may touch or cross its cell boundary. All sixteen icons must be visually unique, not repeated.
```

### Brief aplicado al dibujo local

Dibujar 16 insignias distintas en orden de lectura, en una rejilla 4x4. Cada celda parte de 64x64 px con formas de pixel art y paleta tomada del juego: indigo abismo `#080d1a`, panel `#171e30`, borde `#30364a`, hueso `#e8e2d2`, menta `#78d8c2`, cobre `#d19a62`, coral `#c66c68`, azul `#78869a`. Mantener espacio transparente entre insignias, sin letras ni numeros, contornos duros y lectura a 32 px. Escalar por vecino mas cercano a 1024x1024. Ejecutado por `achievements-v1/generate_badges.py`.

### Brief de rediseño v2 aplicado localmente

Rehacer los simbolos para que representen el criterio concreto de cada logro y se acerquen al lenguaje de los iconos del HUD: siluetas compactas, contorno indigo grueso, bloques de color pixelados y detalles claros a 32 px. Quitar marcos de medalla repetidos. Mantener las 16 celdas, paleta original, transparencia real y escala 64x64 logica. Los simbolos, en orden, son: 1) una sola vida ante una singularidad; 2) tres rutas que convergen; 3) rescate tachado; 4) nave intacta dentro de un campo; 5) organo con diez puntos; 6) cadena de descarga continua; 7) poder temporal rechazado y receptaculo vacio; 8) nucleo blindado del Protocolo Maximo; 9) singularidad bajo tres rutas de presion; 10) diez puntos de jefe junto al sello de Cero; 11) cadena intacta protegida; 12) residuo coral purgado por una descarga menta; 13) nave protegida de un impacto terminal; 14) tres rutas que convergen en el nucleo bajo maxima presion; 15) organo maximo con diez puntos y fractura; 16) ojo del LEVIATAN dentro de un campo intacto. Ejecutado por `achievements-v1/generate_badges_v2.py`.

## Cinco skins de naves

### Brief general aplicado localmente

Crear cinco skins cosmeticas a partir de los PNG originales de TITAN, VEGA, QUASAR, ESPECTRO y AURORA. Mantener exactamente lienzo 160x160, canal alfa, contorno y silueta de cada nave. No agregar armas, piezas, aletas ni volumen fuera del sprite original. Recolorear sombreado y materiales usando la paleta del juego; agregar costuras de 1-2 px solo dentro de la mascara opaca original. Guardar cinco PNG separados y una hoja 5x1 con fondo transparente. Ejecutado por `generate_skins.py` mediante recolor determinista con Pillow; no se envio a ningun generador de IA.

### Briefs por skin

- **TITAN - MANTO DE CONTENCION:** casco indigo profundo y blindaje azul pizarra; paneles claros de hueso, costuras de cobre en el modulo central y hombros, senales menta minimas. Comunicar proteccion sellada.
- **VEGA - CASCO SIN FISURAS:** casco limpio de hueso y acero frio, paneles indigo bien definidos, linea de cobre simetrica en las raices alares y motores menta conservados. Sin grietas ni dano.
- **QUASAR - TRAZA DE ECO:** estructura indigo y azul grisaceo, una traza menta fina siguiendo el eje longitudinal, nodos de cobre separados y sin halo externo.
- **ESPECTRO - SILENCIO DE ECO:** estructura de acero indigo y azul apagado, contraste contenido, una unica senal coral pequena en el nucleo. Evitar resplandor y adornos abundantes.
- **AURORA - NERVIO DE CIERRE:** casco de hueso sobre sombras indigo, nervios menta que recorren fuselaje y alas sin salir de su silueta, nucleo de cobre.

## Hojas de jefes para Protocolo Maximo

### Brief aplicado localmente

Partir de cada atlas activo 4x4 de los diez Nodos. Mantener lienzo, canal alfa, silueta y orden de estados; usar sus cuatro filas existentes como latido, aviso/descarga, dano y colapso. Crear una variante terminal con sombras indigo mas profundas, placas hueso/cobre, tejido coral vascular y senales menta. En aviso agregar pinzas de presion discretas alrededor del nucleo; en dano y colapso limitar las fracturas a las placas claras para no rayar el organo ni el espacio transparente. No cambiar la identidad anatomica del jefe ni introducir entidades nuevas. El resultado es una hoja 4x4 por jefe, propuesta local generada por `bosses-max-v1/generate_max_boss_sheets.py`.

Los efectos actuales de energia y explosion ya incluyen orbes, ondas, haces e impactos. No se genero un atlas de proyectiles nuevo; solo se agregara arte de ataque si los patrones Maximos necesitan una senal que los recursos actuales no puedan mostrar con claridad.

## Empaquetado aprobado

Las cinco skins se copiaron sin alterar su arte a `assets/sprites/atlases/ship-skins.png` como hoja 5x1. Las diez hojas Maximas aprobadas se copiaron a `assets/sprites/atlases/boss-*-max.png` como atlas 4x4. Todavia no se cargan desde `js/interface.js`: se activaran cuando el selector de skins y la dificultad superior tengan sus reglas de desbloqueo.

## Efectos de portada por logro

Las primeras pruebas de overlays por logro (`cover-effects-v1`) fueron rechazadas y no se integraran. La esquina de la portada se reserva para el panel fijo de 16 logros; las cicatrices y las marcas de progreso se muestran por separado, segun el guardado.

## Efectos de portada por progreso guardado

### Propuesta v2 aprobada e integrada

Crear marcas pequeñas que sigan la anatomia existente de KRAKEN. La secuencia de previsualizacion muestra: diez cicatrices de Nodo; esas cicatrices mas tres marcas ramificadas de ruta y una memoria del LEVIATAN; finalmente, el nucleo con una senal CERO y el panel completo 16/16. No usar anillos luminosos, tinte global ni trazos largos sobre la portada. Mantener el arte original, la paleta indigo/coral/cobre/hueso/menta y el tercio izquierdo despejado.

Los PNG grandes transparentes y las composiciones 01-03 se conservan en `assets/sprites/proposals/cover-effects-v2/` como referencias. Tras el visto bueno, se empaquetaron sprites pequenos e independientes en `assets/sprites/atlases/cover-scars.png`, `cover-routes.png`, `cover-memory.png` y `cover-cero.png`. `js/interface.js` los compone sobre la portada segun el guardado local; `js/core.js` conserva los tres corredores de presion elegidos. No se usan halos, trazos largos ni tinte global.

## Panel fijo de logros en portada

### Brief integrado

Colocar el panel fijo en la esquina superior izquierda. Mostrar los 16 logros desde el inicio, en 8 columnas por 2 filas. Cada logro pendiente conserva la silueta de su insignia en azul gris; al desbloquearse, aparece a color y se actualiza `LOGROS X/16`. Los iconos de la maqueta pasan de 32 px a 64 px (doble de tamano); el panel permite abrir el apartado `LOGROS` al implementarse. No sembrar una cicatriz por cada insignia ni mover el panel.

La implementacion visual usa `assets/sprites/atlases/achievement-icons.png` y una cuadricula fija 8x2. El guardado local valida los 16 IDs; las siluetas se muestran desde el inicio y las marcas registradas se ven a color. Aun falta implementar el evaluador que concede logros y la pantalla interior `LOGROS`. Las maquetas `portada-maqueta-logros-8x2-00de16.png`, `portada-maqueta-logros-8x2-muestra-03de16.png` y `portada-maqueta-logros-8x2-completa-16de16.png` permanecen como referencias.

### Direccion anterior descartada

El usuario rechazo los atlas `cover-effects-v1` y `cover-events-v1`; conservarlos solo como pruebas y no integrarlos. La secuencia v2 y el panel 8x2 fueron aprobados y sus recursos de runtime ya estan integrados.
## Orden de las insignias

La hoja 4x4 usa el orden 01-16 del catalogo de `docs/PROPUESTA_LOGROS_PROTOCOLO_MAXIMO.md`. La hoja de skins 5x1 y los PNG individuales siguen el orden TITAN, VEGA, QUASAR, ESPECTRO y AURORA.


