# Traspaso a Godot - carpeta de trabajo

Proposito: darle a otro agente (o a ti mismo en otra sesion) todo el contexto necesario para hacer un port de Eco - Protocolo Kraken a Godot.

Estado actual: NO se ha empezado el port. Esta carpeta solo contiene el briefing.

Regla de oro: el juego canico sigue siendo el HTML autonomo de la raiz. Esta carpeta es un experimento paralelo. No se reemplaza nada hasta que el usuario lo diga explicitamente.

No abrir, leer, buscar con grep ni editar dist/Eco_Protocolo_Kraken_*.html. Son archivos generados de varios MB.

Orden de lectura:
1. HANDOFF.md - que se quiere, canon, reglas y alcance.
2. MAPA_CODIGO.md - donde vive cada sistema en el JS y su equivalente sugerido en Godot.
3. CRITERIOS_QA.md - como se demuestra que el port es fiel.

El proyecto Godot debe crearse dentro de godot/ (carpeta reservada con .gitkeep). No crearlo en la raz del repo ni dentro de proyecto/.

Antes de escribir codigo, el agente debe confirmar con el usuario:
- Godot 4.x con GDScript (recomendado) o C#.
- Si el objetivo es solo web o tambien movil nativo.
- Si se acepta que la version Godot NO sera un unico HTML offline.
