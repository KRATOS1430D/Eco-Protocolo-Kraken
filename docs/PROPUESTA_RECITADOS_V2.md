# Propuesta de rediseño: Camara de Recitados

## Lectura del modo actual

`NK.RECITADOS` define ocho encuentros. Cada uno entrega un solo `attack`, que el jefe repite con un intervalo fijo durante un temporizador. El jefe no recibe dano y el jugador sobrevive. Por eso el modo actual mide aguante frente a una repeticion, pero no llega a presentar una partitura de ataques ni una prueba de lectura mas larga.

El cierre ahora avanza una sola vez, conserva el progreso y marca los impactos reales. El siguiente trabajo es de diseño y ritmo, no de reparacion del bloqueo.

## Objetivos

- Que cada organo tenga una secuencia propia, reconocible y mas exigente que su ataque aislado.
- Que sobrevivir requiera leer cambios y tomar decisiones de movimiento, no esperar una sola ventana segura.
- Mantener avisos visibles antes de los peligros y dejar rutas de salida razonables.
- Conservar la regla del modo: el jefe no se mata; se sobrevive a su recitado. El roce sigue premiando el dominio.
- No alterar Protocolo Cero, el balance de la campana ni el canon de los diez Nodos.
- No usar aleatoriedad que convierta una secuencia aprendible en una combinacion injusta.

## Opciones

### A. Partitura de tres movimientos — recomendada

Cada uno de los ocho recitados se escribe como una secuencia fija de tres movimientos: apertura, cruce y cierre. Cada movimiento puede encadenar dos patrones existentes con un breve aviso y una pausa legible. El organo cambia de posicion o de ritmo entre movimientos cuando el patron ya lo soporte. Los ocho encuentros mantienen identidades distintas y el orden se presenta claramente en el HUD.

La dificultad crece entre movimientos: primero se lee la regla, despues se combina con una segunda amenaza y al final se exige cambiar de carril o de ritmo. La recompensa se paga al terminar la secuencia completa. Un impacto reduce la recompensa de limpio, y el roce aumenta el score. Duracion objetivo: 35-50 segundos por organo, ajustada a la cantidad de salvas, no a un temporizador que siga corriendo cuando no ocurre nada.

**Ventajas:** aporta una prueba nueva, control autoral, dificultad escalonada y espacio para que cada jefe conserve su lenguaje.

**Costo:** hay que componer y probar 24 movimientos en total; algunos pueden reutilizar ataques existentes, pero las combinaciones y avisos deben quedar definidos por organo.

### B. Supervivencia de fases completas

Cada organo ejecuta sus fases normales, pero se vuelve invulnerable y el jugador sobrevive la secuencia completa. Se usan sus ataques actuales y sus cambios de fase, con duracion ajustada para que el reto no dependa de destruirlo.

**Ventajas:** reutiliza el repertorio completo de los jefes y hace que cada identidad mecanica aparezca de inmediato.

**Riesgos:** las fases normales pueden ser largas, densas o depender de vida del jefe; trasladarlas tal cual podria dar una mezcla menos controlable. Puede sentirse como ocho jefes normales con invulnerabilidad, justo la sensacion que se quiere evitar.

### C. Recitado que recuerda al piloto

Cada encuentro combina su secuencia fija con una respuesta de KRAKEN al habito guardado del piloto, por ejemplo ocupar mucho la zona inferior o permanecer cerca de un borde. La respuesta se anuncia antes y siempre deja una salida.

**Ventajas:** conecta el modo con la memoria de ECO y hace que una misma pieza pida respuestas distintas a pilotos distintos.

**Riesgos:** depende de calibrar la huella/genoma y puede sentirse injusto si la memoria cambia demasiado el patron. Conviene como ampliacion posterior, no como base del rediseño.

## Recomendacion

Implementar primero la opcion A. Mantener las ocho identidades actuales; cada una recibe tres movimientos escritos a mano, avisos y pausas propios. La intensidad se ajusta por movimiento y dificultad seleccionada, no por aumentar vida del jefe. La opcion C puede incorporarse despues como una variante visible y acotada, una vez probado el equilibrio fijo.

## Alcance propuesto para implementar A

1. Cambiar los datos de `NK.RECITADOS` para describir movimientos, avisos, pausas y recompensas de secuencia.
2. Actualizar `startRecital()` y `updateRecital()` para ejecutar los movimientos y cerrar al terminar la partitura, no por repetir un unico ataque hasta agotar un reloj.
3. Actualizar el HUD para mostrar organo, movimiento actual y avance; mantener accesible el aviso del ataque siguiente.
4. Verificar secuencias limpias y con impactos, avance automatico entre los ocho organos, pausa, derrota y victoria.

## Decision e implementacion

El usuario aprobo la opcion A. Se conserva el orden actual de los ocho organos; `RED Y LENTE` se renombra a `MAPA DEL TALADRO` porque corresponde al Nodo 3. La implementacion compone tres movimientos por organo, con 49 salvas telegrafiadas en total, pausas que despejan los peligros anteriores y avance por eventos, sin temporizador global. Calibraciones, placas y escoria usan trazos fijados para poder aprender la partitura; no se invocan enemigos de apoyo. El escudo se conserva entre organos, sin recarga de jefe. El harness verifica los 24 movimientos y queda pendiente el recorrido visual en navegador.
