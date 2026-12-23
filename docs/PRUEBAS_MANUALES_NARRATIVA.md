# Pruebas manuales de narrativa

Fecha: 2026-12-19. Ámbito: Primeras Impresiones, caja de diálogo, escenas de
llegada, guardianes, finales y Archivo. Se ejecutan a mano en navegador de
escritorio y en móvil real; los arneses automáticos no cubren la lectura visual.

## Escritorio y móvil

1. Cargar el juego y comprobar que no hay errores en consola.
2. Hangar: las 6 naves muestran los nombres nuevos. Tocar cada una: su Primera
   Impresión sale una vez y queda en el Archivo. Recargar: no se repite.
3. Elegir cada impresión de piloto y ver el texto de ECO bajo la selección.
4. Taller: tocar una fila de módulo, mejora, kit, pintura, señuelo y ruido. Cada
   una debe mostrar su Primera Impresión una vez. Con un Nodo con muertes, abrir
   el Taller: la Purga sale una sola vez.
5. Campaña: al entrar un enemigo nuevo en pantalla, la tira debe aparecer,
   avanzar sola, poder saltarse y no tapar los controles táctiles.
6. Pausar con la tira visible: la tira se cierra.
7. Morir con la tira visible: se cierra en game over.
8. VIGÍA: comprobar el orden Primera Impresión → llegada → conversación → intro
   del jefe. Todo saltable y la intro al final.
9. Entrar con 0 muertes y con 2 o más en el mismo Nodo: la variante de
   conversación debe cambiar y no repetirse.
10. Guardián: Primera Impresión + reto + conversación. Al vencerlo: victoria +
    línea de la impresión.
11. Nodo 10: derrota muestra sus líneas; victoria muestra el cómic del final y,
    en CERO, el Sello.
12. Archivo: lo no visto dice "???"; al verlo cambia a título y texto.
13. Móvil: la modal cabe en 94vw, avanza con toque, no tapa los botones, y la
    tira queda por encima de los controles.
14. CERO: sin contramedidas de tienda. ABISMO: Taller sellado y escenas
    saltables.
15. CO-OP: no deben aparecer escenas automáticas.
16. Recargar a mitad: los ids vistos persisten.
17. Exportar e importar el guardado: conserva `firstImpressions` y
    `conversationsSeen`.

## Resultado esperado

- Ninguna escena se repite dentro del mismo perfil.
- Todas las escenas se pueden saltar.
- Ningún diálogo queda por debajo de la portada ni tapa la intro del jefe.
- La tira de enemigos nunca bloquea el combate ni sobrevive a pausa, game over o
  victoria.
