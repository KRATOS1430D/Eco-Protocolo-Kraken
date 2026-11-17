# Criterios de QA del port

## Semillas de referencia

Usar siempre estas tres semillas en ambos motores: 424242, 1, 999999.

Con cada semilla comparar:
- Orden de Nodos y tiempos de aparicion de oleadas.
- Patrones de ataque elegidos por el jefe y orden de fases.
- Posiciones de balas en los primeros 10 segundos de cada fase.
- Resultado de KRAKEN RELEE en CERO tras primera y segunda muerte del mismo Nodo.
- Zona dominante del genoma y anticuerpos aplicados.
- Estado final del guardado (records, milestones, deps, genomeArchive) tras la misma secuencia de eventos.

## Dificultades a cubrir

CONTENCION, CERCO, CERO y ABISMO. Contratos: ninguno, PIEL DESNUDA, A OJO, AYUNO DE INJERTOS, QUIETO QUE TE VEO, KRAKEN SE ABURRE.

## Cosas que no deben aparecer

- Logros, jefes, enemigos, dificultades, skins ni textos nuevos.
- Tildes o simbolos no ASCII en los textos visibles.
- Backend, red, llamadas HTTP ni dependencias externas.
- Cambios en vidas, escudo, rescate, multiplicadores ni records.

## Juice a revisar visualmente

- Hitstop: 50 ms al matar tanque o elite, 80 ms al morir jefe; dt de juego x0.05.
- Muerte de jefe: cadenas de 8-16 chispas cada 0.12-0.24 s, cámara lenta x0.4 por 0.5 s, explosion grande al final.
- Capas de explosion: flash 2 frames, anillo, escombros con gravedad/rotacion, humo ~1 s.
- Parallax: estrellas 12/40/90 px/s, nebulosas 2 px/s, boost por Nodo 0.05.
- Estelas: glow estirado con trailAlpha 0.30; calidad baja reduce glow, nebulosas, estelas y propulsores.
- Audio: explosion en 3 capas, tope 8 voces, prioridad alta para jefe/explosion, baja para disparos y efectos menores.

## Rendimiento

- Medir FPS con el panel ?debug=1 en el HTML y con el overlays de Godot en el port.
- Comprobar que el port no empeora los frames lentos en viewport movil.
- Revisar que no haya creacion de objetos por frame en balas, estelas ni particulas.

## Evidencia

Cada punto debe ir acompanado de salida real de comando, captura o volcado de estado. No escribir "verificado" sin evidencia.
