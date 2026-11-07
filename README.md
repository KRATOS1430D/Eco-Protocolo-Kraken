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
  - Version autonoma para distribucion: `dist/Eco_Protocolo_Kraken_<hash>.html` (todo integrado en un unico archivo sin dependencias de red).

## Mapa del repositorio

- `index.html`, `css/` y `js/`: version modular del juego. Es la fuente de verdad; aqui se edita.
- `assets/sprites/atlases|ui|hud|effects|buttons|cover`: recursos que consume el juego. Cada PNG conserva un `.webp` hermano y el build incrusta el WebP.
- `assets/sprites/source|proposals|frames`: arte fuente, propuestas y fotogramas de trabajo. No se incrustan en el build.
- `dist/`: salida del HTML autonomo (`Eco_Protocolo_Kraken_<hash>.html`). Ignorada por git; se regenera con el build.
- `tools/`: build, QA y scripts de procesamiento de sprites.
- `docs/`: planes, handoffs y registro de sesiones. Si un doc contradice al codigo, manda el codigo.
- `landing/`: web de presentacion independiente del juego (ignorada por git).
- `legacy/` y `proyecto/`: material historico. `proyecto/` es un espejo manual; no se edita a mano.
- `nuevos sprits por lotes/`: arte crudo por lotes (ignorado por git).

## Como ejecutar
1. Abrir `index.html` (version modular) directamente en un navegador moderno, o servirlo con `python -m http.server 8731`.
2. Para generar la version autonoma, ejecutar `powershell -ExecutionPolicy Bypass -File tools/build-standalone.ps1` y abrir el archivo creado en `dist/`.
3. Controles:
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
