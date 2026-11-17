# HANDOFF - Port a Godot

## 1. Que quiere el usuario

El usuario tiene ganas desde hace tiempo de migrar el juego a Godot. Quiere que otro agente pueda leer esta carpeta y hacer TODO el traspaso. Esto es una reescritura completa, no un parche.

Motor objetivo: Godot 4.x, 2D, GDScript por defecto. C# solo si el usuario lo confirma.

## 2. Decision previa obligatoria

El juego actual es un unico HTML autocontenido que funciona sin conexion y sin servidor. Godot exporta a web como varios archivos (html + wasm + datos + js) y normalmente necesita servidor. Por tanto:

- La version Godot NO podra conservar la propiedad "un solo HTML offline".
- Recomendacion: mantener el HTML como version canica de distribucion y tratar Godot como port paralelo.
- Si el usuario quiere que Godot sustituya al HTML, esa decision cambia el canon y debe aprobarse explicitamente antes de tocar nada.

No se debe cambiar canon sin permiso explicito del usuario.

## 3. Canon que debe conservarse exacto

- Nombre: Eco - Protocolo Kraken.
- Sector 5: quinta camara de terraformacion de KRAKEN, IA organica defensiva abandonada. ECO es reimpresion incompleta del piloto, no una asistente. El jugador es el invasor.
- Nodo 10: KRAKEN - LEVIATAN, defensa terminal, NO el corazon del sistema.
- 10 Nodos, fases escalonadas. La Amenaza es independiente del score.
- PROTOCOLO CERO: 1 vida, escudo maximo 1, sin vidas extra, sin rescate, sin Taller, TITAN sin escudo inicial, multiplicador x3.00, record separado (records.cero). KRAKEN RELEE solo en CERO: primera muerte reabre el Nodo con el patron letal; segunda cierra la incursion.
- PROTOCOLO ABISMO: cuarta dificultad, 2 vidas, escudo maximo 2, rescate normal 160, record separado (records.maximo), puerta maxProtocolUnlocked. Nombre interno "maximo", texto visible ABISMO.
- Rescate normal en CONTENCION y CERCO: 160 de chatarra.
- Meta-progresion ligera: naves desbloqueadas, mejoras del Taller, Archivo, Codice, sinergias de poderes.
- Sin backend, sin red, sin dependencias externas y sin frameworks en la version canica.
- Textos en espanol natural y cercano, ASCII puro (sin tildes ni simbolos que causen mojibake).
- SELLO: estado de integridad de la incursion. Toda incursion empieza SELLADA; el primer impacto, aunque lo absorba el escudo, rompe el sello. Los logros de no-hit exigen terminar con el sello intacto.
- Contenido congelado: no agregar dificultades, skins, logros, jefes ni enemigos nuevos.

## 4. Sistemas que NO pueden cambiar de comportamiento

- RNG determinista con semilla (incluye ?seed=<semilla> y semilla diaria T5). Mismo seed debe dar misma secuencia.
- Guardado version 14 con migracion, records separados, countermeasures, genomeArchive, witnessLog (12 entradas, 60 frames), dailyHistory, sessionLog sin persistencia.
- Genoma: vector de 9 zonas, lectura en vivo y agregada, usada por anticuerpos, zona negada de ABISMO y medidor de lectura.
- KRAKEN RELEE: solo una reapertura por Nodo y solo en CERO.
- ABISMO: zona negada en el carril dominante desde el Nodo 8, SILENCIO del Nodo 10 con latido, anillo en la nave y banda de carril seguro.
- Nodo 9 rearma hasta 3 muertes pasadas, una por fase.
- Contratos de KRAKEN: pacto opcional de una incursion, 6 opciones, premio en chatarra, solo se pierde el premio.
- Archivo Vivo: KRAKEN reimprime los frames del ultimo vuelo grabado; se apaga con RUIDO DE ECO.
- Juice fase 1 y 2: todos los parametros estan en NK.JUICE (config.js). Copiarlos tal cual al inspector de Godot.

## 5. Restricciones de trabajo para el agente

- Trabajar solo dentro de docs/godot-traspaso/ y godot/.
- No tocar index.html, css/, js/, tools/ ni proyecto/.
- No leer ni grepear los HTML de dist/.
- No commitear binarios de exportacion sin permiso.
- Un paso por sesion. Commits pequenos y reversibles.
- Si el codigo real difiere de este handoff, reportar la diferencia y esperar. No inventar.
- Si una decision toca canon o diseno, preguntar antes de implementar.

## 6. Entregables esperados

1. Proyecto Godot 4 en godot/ con estructura de escenas/resources clara.
2. Un documento godot/MAPA_PORT.md que relacione cada sistema JS con su escena/nodo/resource Godot.
3. Un DECISIONES.md con toda divergencia de canon o diseno pendiente de aprobacion.
4. Arneses de QA equivalentes a tools/qa-*.js, o explicacion de por que no aplican.
5. README de ejecucion: como abrir el proyecto, exportar a web/movil y correr pruebas.
6. Comparativa final con el HTML: mismos seeds, mismos estados de Nodo, sin errores de consola.

## 7. Linea base

Commit de referencia: bcc32df (ajustes de fase 2 y build).
HTML generado en ese estado: dist/Eco_Protocolo_Kraken_bcc32df.html (no leer su contenido).
