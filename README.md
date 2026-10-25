# Eco - Protocolo Kraken

Videojuego shoot 'em up / bullet hell retro autonomo desarrollado en HTML5 Canvas y JavaScript vanilla, sin dependencias externas ni backend.

## Descripcion
En **Eco - Protocolo Kraken**, el jugador asume el rol de un intruso que desciende en la quinta camara de terraformacion (Sector 5). **KRAKEN** es un organismo defensivo automatizado compuesto por 10 Nodos organicos que responden con patrones telegrafiados, mientras que **ECO** es la IA de la nave que reconstruye al piloto tras cada caida.

## Modos de Juego y Caracteristicas
- **Campaña de 10 Nodos:** Jefes escalonados con patrones de ataque biologicos, advertencias legibles y fases evolutivas.
- **Protocolo Cero:** Modo de dificultad maxima (1 vida, maximo 1 escudo, sin vidas extra, puntuacion x3.0 y records independientes).
- **Meta-progresion ligera:** Desbloqueo de naves en Nodos 3, 6 y 9 (Vega, Titan, Espectro, Aurora, Quasar, Nova), mejoras en el Taller y registro de memoria en el Archivo.
- **Sistemas de juego:** Bifurcaciones de ruta, guardianes de camara, sinergias de poderes, rescate por chatarra y multiples desenlaces.
- **Formato dual:**
  - Version modular de desarrollo: `index.html` + `css/` + `js/`
  - Version autonoma para distribucion: `Eco_Protocolo_Kraken.html` (todo integrado en un unico archivo sin dependencias de red).

## Como ejecutar
1. Abrir `index.html` (version modular) o `Eco_Protocolo_Kraken.html` (version autonoma) directamente en cualquier navegador web moderno.
2. Controles:
   - **Mover:** WASD / Flechas de direccion
   - **Disparar:** Barra espaciadora / Z
   - **Evasion (Dash):** Doble pulsacion de Barra espaciadora
   - **Pausa:** Boton en pantalla o tecla P
   - **Movil:** Controles tactiles integrados en pantalla.

## QA y reproducibilidad
- **RNG con semilla:** `js/rng.js` expone `NK.rng` (`setSeed`, `getSeed`, `random`, `range`, `int`, `pick`, `chance`). La semilla se puede fijar con `?seed=12345` para reproducir la secuencia de decisiones de juego.
- **Arnes de reglas:** con el proyecto servido en local, abrir `tools/qa-campaign.html`. El iframe carga `index.html?seed=424242` y ejecuta pruebas de rescate, Protocolo Cero, rutas, desenlaces, guardado y contenido. Al terminar restaura `localStorage`.
- **Servidor local sugerido:** `python -m http.server 8731` desde la raiz del proyecto.
- **Nota de calibracion:** el arnes avisa si `NK.RESCUE_COST` o el multiplicador de Cero no coinciden con la documentacion actual (hoy: rescate 160; Cero x3.00). Revisar si el cambio de balance es intencional antes de tocar codigo o docs.
