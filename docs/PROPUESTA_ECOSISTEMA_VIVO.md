# PROPUESTA ESTRELLA — "ECO COMO ECOSISTEMA VIVO"

## Qué es exactamente
El archivo local (`localStorage`) ya guarda todo: Nodos derrotados, rutas elegidas, cicatrices, memoria del Leviatán, sellos de Cero. Pero hoy es invisible. La propuesta convierte ese archivo en **la portada viva del juego**.

Cada vez que abres `Eco_Protocolo_Kraken.html` o `index.html`, la portada (`assets/portada.jpg`, ya integrada en Base64) se modifica dinámicamente con Canvas según tu archivo local:
- Nodos derrotados = cicatrices orgánicas visibles en el cefalópodo de KRAKEN.
- Rutas de presión = fracturas en ciertas zonas de la imagen.
- Victoria del Leviatán con memoria guardada = un halo menta sutil alrededor del núcleo expuesto.
- Protocolo Cero completado = variante de color única (indigo más profundo, menta más brillante) que permanece como sello permanente.

Esto no es un modo de juego nuevo. Es una capa visual que activa en todo lo existente: portada, Códice de jefes, HUD (barra de memoria de ECO), y pantalla de resultados.

## Por qué nadie más lo hace
Ningún bullet hell retro convierte su archivo local en narrativa visual. La mayoría usa saves como datos invisibles. Aquí, la memoria del jugador es literalmente el ecosistema del Sector 5. Es accesible (sin backend), artístico (usa la portada existente) y original (ningún SHMUP hace esto).

## Qué archivo lo demuestra
`TRASPASO_COMPLETO_PARA_CLAUDE.md` (sección 8) + esta propuesta + `js/interface.js` (función `drawEcosystemState()` propuesta) y `js/core.js` (lectura del archivo para renderizar la portada dinámica).
