# Traspaso de estado — Eco · Protocolo Kraken

Actualizado: 20 de octubre de 2026

## Propósito

Este documento resume el estado real del proyecto para que otro agente pueda continuar sin reconstruir el historial. El juego es una experiencia de naves tipo bullet hell en HTML autónomo, sin backend ni dependencias externas.

## Canon confirmado

- Título: **Eco · Protocolo Kraken**.
- Sector 5: quinta cámara de terraformación de KRAKEN.
- KRAKEN es un organismo defensivo; ECO es una reimpresión/memoria incompleta. El jugador invade la cámara.
- Diez Nodos/jefes: Nodo 1 con una fase; Nodos 2–9 con dos fases; Nodo 10 con tres.
- Protocolo Cero: una vida, escudo máximo de uno, sin vidas extra, TITÁN sin escudo inicial, puntuación ×3.00 y récord separado.
- La Amenaza se mantiene separada de la puntuación.
- Las naves desbloqueables se obtienen en los Nodos 3, 6 y 9.
- Sin red/backend; español natural y cercano.

## Incidencia de VIGÍA (Nodo 1) — Causa raíz aislada y corregida

El usuario reportó que el juego dejaba de responder cuando aparecía VIGÍA y que el sprite mostraba una franja oscura que hacía que el ojo pareciera cuadrado.

### Hallazgos y soluciones aplicadas

1. **Causa del bloqueo (ReferenceError en render):**
   - Al reproducir el ciclo de renderizado en simulación se identificó la excepción exacta que interrumpía el bucle: `ReferenceError: U is not defined` en `drawVigiaAtlasFrame` (`js/interface.js`).
   - La función usaba `U.clamp(...)` para calcular `frameIndex`, pero a diferencia de los otros módulos (`bosses.js`, `core.js`, etc.), `js/interface.js` no tenía declarado `const U = NK.utils;` en su ámbito.
   - Cada vez que VIGÍA aparecía y se intentaba renderizar su atlas, se lanzaba este error de referencia, activando la pausa de seguridad del bucle (`frameFault = true`) y congelando la experiencia.
   - **Solución:** Se declaró `const U = NK.utils;` en `js/interface.js` y `proyecto/js/interface.js`. Se ejecutó una prueba de simulación de 60 fotogramas cubriendo todos los estados (reposo, aviso, disparo, daño y colapso) sin ningún fallo.

2. **Causa de la franja oscura / ojo cuadrado:**
   - `tools/process-sprite-atlases.py` convertía cada hoja a RGB antes de recortar, descartando el canal alfa que algunas hojas PNG ya traían y volviendo opacos píxeles de fondo. Se cambió a RGBA para preservar la transparencia.
   - Se regeneraron las diez hojas finales en `assets/sprites/atlases/` y las celdas en `assets/sprites/frames/`. Se comprobó mediante análisis directo de píxeles que los bordes de celda en `boss-vigia.png` tienen ahora alfa = 0 (100% transparentes).
   - En `js/interface.js`, `drawVigiaAtlasFrame` conserva además una máscara elíptica de seguridad (`c.ellipse()` con radio ajustado a `0.49` y `c.clip()`) para garantizar que la silueta sea perfectamente orgánica.

3. **Compilación y sincronización:**
   - Se actualizó `js/interface.js` y su réplica en `proyecto/js/interface.js`.
   - Se reconstruyó `Eco_Protocolo_Kraken.html` mediante `tools/build-standalone.ps1`. El archivo autónomo contiene ahora el código corregido y los diez atlas integrados en Base64.

### Que queda por hacer

- Probar el juego directamente en el navegador (abriendo `Eco_Protocolo_Kraken.html` o `index.html`) para validar visualmente la fluidez en el dispositivo final y confirmar la estetica del ojo sobre el fondo real.
- Continuar con la integracion progresiva de sprites restantes.

## Estado de arte y sprites

- La portada oficial pixel art (16:9, Kraken colosal cefalopodo y nave invasora con eco translucido) fue entregada por el usuario e integrada en `assets/portada.jpg`, incrustada en Base64 en `Eco_Protocolo_Kraken.html` y sincronizada en `proyecto/assets/`.
- Todo el texto del juego fue completamente saneado a ASCII puro (eliminando tildes, caracteres combinados como notas musicales y simbolos especiales que causaban corrupcion Mojibake al ejecutarse en el navegador). El texto ahora es directo, claro y 100% legible.
- El lenguaje visual acordado es pixel art retro, legible y animado por cuadros.
- Se recibieron hojas para enemigos comunes, resistentes, especiales/desbloqueables, disparos/impactos/objetos y jefes.
- La extraccion y limpieza se hace con `tools/process-sprite-atlases.py`; no usar imagenes generadas como dependencias remotas.
- La hoja de VIGIA tiene 4x4 cuadros con filas de reposo, aviso, ataque y heridas. Los cuadros no deben reproducirse como una animacion lineal de los 16 sprites.

## Compilación y archivos

- `index.html` + `css/game.css` + `js/` son la versión modular.
- `Eco_Protocolo_Kraken.html` es la versión autónoma para jugar y compartir.
- `tools/build-standalone.ps1` incrusta CSS, módulos y atlas en el HTML.
- `assets/sprites/source/` contiene las hojas recibidas; `atlases/` y `frames/` son salidas procesadas.
- `proyecto/` mantiene una copia de módulos/documentación para traspasos.
- El HTML actualizado ronda 4,65 MB, incluye diez atlas y no necesita conexión a internet.
- Se validó la sintaxis de `js/interface.js` con `node --check` y se verificó que el HTML generado no tiene referencias externas. No equivale a una prueba de juego.

## Historial relevante para continuar

- El usuario ha reportado fallos visuales en los sprites de jefes antes; el panel de enciclopedia de jefes fue corregido y el usuario confirmó que quedó bien. Evitar cambiar ese layout sin necesidad.
- Hubo un problema anterior con el tutorial que impedía iniciar el juego; se corrigió para no forzar la navegación al tutorial.
- La tienda, rescate por chatarra, Protocolo Cero, dash con doble toque de Espacio, catálogo/lore, habilidades, rutas y jefes se ampliaron en iteraciones previas. Revisar `docs/TRANSICION_OTRO_AGENTE.txt`, `docs/PLAN_RUTA.md` y `docs/DECISIONES_EXPANSION.md` para detalle.
- Los puntos, neón variable, poderes, patrones especiales y lesiones propias de jefes se acordaron con respaldo del lore. No sustituir nombres/canon sin consultar.

## Prioridad recomendada

1. Reproducir y corregir el bloqueo al aparecer VIGÍA.
2. Validar el recorte alfa y la silueta del ojo en la partida real.
3. Probar que el HTML autónomo y la versión modular inician y llegan al primer jefe.
4. Incorporar la portada nueva cuando el usuario entregue la imagen de Gemini; adaptarla sin añadir dependencias y conservar texto/botones como HTML.
5. Después, continuar integrando los sprites restantes, sin adelantar atlas o estados que no estén listos.

## Instrucción al próximo agente

Empieza leyendo este archivo y `docs/TRANSICION_OTRO_AGENTE.txt`. Antes de modificar balance o canon, conserva las decisiones confirmadas. En la incidencia de VIGÍA, primero reproduce o recoge el error exacto; evita declarar resuelto el bloqueo con solo una compilación estática.
