# Vision de retoma - Eco - Protocolo Kraken

Fecha: 2026-11-13. No cambia el canon. No autoriza codigo nuevo por si sola.
La fuente de verdad del juego sigue siendo `index.html`, `css/game.css` y `js/`.

Andres pidio este documento para salir del bloqueo. Sus respuestas:

- No sabe aun que significa "terminado". El plan tiene que elegir por el.
- Le pesan cuatro cosas a la vez: no ha jugado una campana completa con este codigo; hay demasiados documentos; al jugar no siente que KRAKEN lo lea; el arte, el HUD o el sonido se sienten a medias.
- Lo que le engancha es el bullet hell, el arte o la historia. La lectura del genoma no es el motor.
- No tiene amigos para pruebas. El Paso 6 de la Ruta 2 queda cerrado, no pendiente.
- Portatil y telefono importan por igual.
- Quiere un empujon concentrado hasta dejar algo jugable de principio a fin.
- En esta sesion solo el plan. El juego no se toca.

## Donde esta el proyecto

La Ruta 2 ya esta construida: lectura, anticuerpos, memoria de ECO, guardado exportable, WebP, ABISMO y los Nodos 8 a 10. El Paso 8 (audio) es opcional y no esta hecho.

Eso no es un juego sin hacer. Es un juego que su unico jugador no ha terminado. Nadie ha cerrado CONTENCION, CERCO, CERO ni ABISMO con este codigo. Los arneses de `tools/` prueban reglas. No prueban si dan ganas de seguir.

Los documentos (`docs/`, handoffs, prompts, planes viejos) describen capas distintas y varias ya estan superadas. Si un doc contradice el codigo, manda el codigo. Para retomar, este archivo es el mapa. El resto se consulta solo si un paso lo nombra.

## Decision de este capitulo

**Este capitulo termina cuando Andres completa una campana de CONTENCION en el portatil, y los primeros diez minutos de esa misma version se pueden jugar en el telefono sin perder el control ni la lectura de las balas.**

Publicar, CERO y ABISMO quedan detras de esa puerta. No son el trabajo de ahora.

Cuando esa partida exista, el destino se elige con evidencia:

- Si quiere volver a entrar, el proyecto sigue como juego propio.
- Si quiere ensenarlo, el siguiente capitulo es una version publica (HTML autonomo, una pagina, sin explicar el genoma).
- Si CONTENCION se siente larga o opaca, se recorta y se aclara antes de abrir modos mas duros.

Hasta entonces no se abre un capitulo nuevo de diseno.

## Que se protege

La sensacion a cuidar es un bullet hell legible dentro de una camara viva.

- El bullet hell es el cuerpo: patrones con aviso, un hueco que se puede aprender, una nave que responde en teclado y en el dedo.
- El arte es la camara: carbon, hueso y cobre; organos que se distinguen; balas que se leen antes de tocar.
- La historia es la voz: ECO reimprime, KRAKEN contiene, el jugador es el invasor, el Nodo 10 es la defensa terminal.

La lectura (genoma, anticuerpos, fantasma, zona negada) ya esta en el juego. Se deja quieta. No se le anaden frases, anticuerpos ni pantallas hasta que una campana real diga que estorba o que no se ve. Si durante CONTENCION no se siente, no se construye mas lectura: se decide si esa capa se apaga, se simplifica o se queda como textura.

Canon que no se mueve en este capitulo: diez Nodos, cuatro dificultades con sus reglas actuales, rescate a 160, sello, claves de guardado (`maximo`, `records.*`), sin jefes, dificultades, logros ni skins nuevos.

## Que no es el trabajo

- Conseguir testers. No hay. Andres es el unico jugador de prueba. Los arneses cubren las reglas.
- Releer la carpeta `docs/` para "ponerse al dia".
- Equilibrar CERO o ABISMO antes de terminar CONTENCION.
- Convertir el empujon en otra ruta de sistemas.
- Pulir atlas que no salen en la portada, el Hangar o los primeros Nodos de CONTENCION.

## El empujon

Una sesion, un resultado visible. Si la energia se corta, se para. No se abre el paso siguiente dentro de la misma sesion.

### Ajuste de combate autorizado - 2026-11-13

Andres autorizo retomar el juego con el combate como prioridad. Esta subsecuencia
reemplaza el punto 1 solo hasta que el primer fallo visible de FORJA este cerrado;
despues vuelve al orden de este documento. No cambia el canon ni autoriza contenido
nuevo.

1. **FORJA primero.** Cerrar el problema de los haces y placas: el aviso debe ser
   un contorno, el haz activo rojo debe indicar dano, y ningun muro puede borrar
   disparos del jugador. Confirmar en una ventana visible contra TALADRO/FORJA y
   dejar prueba de sintaxis y QA antes de hacer commit.
2. **Oleadas con intencion.** Sustituir el sorteo plano de enemigos por encuentros
   breves hechos con los tipos existentes. Cada encuentro debe tener un verbo
   legible (cerrar, perseguir, desplazar o emboscar), un hueco y una salida; no se
   agregan enemigos, Nodos ni sistemas.
3. **Guardianes que escalan.** Convertir cada guardian existente en tres momentos:
   aviso, cruce y variacion/remate. Debe seguir siendo justo y telegráfico, pero
   no repetir una sola descarga hasta morir.
4. **Seis naves viables.** Medir por Nodo supervivencia, dano real al jefe,
   limpieza y movilidad. ESPECTRO conserva su identidad agil, pero deja de reunir
   simultaneamente la mejor movilidad, hitbox, cadencia y guiado. Los cambios se
   prueban primero en CONTENCION; CERO y ABISMO quedan congelados.
5. **Campana real antes de pulir.** Tres semillas fijas en portatil y los primeros
   diez minutos de la version final en telefono. Registrar muertes, legibilidad y
   deseo de continuar. De ahi salen como maximo cinco arreglos, de uno por sesion.
6. **Cierre.** Terminar una CONTENCION completa en portatil. Solo entonces elegir
   si el siguiente capitulo es publicacion, rejugabilidad o recorte.

**Regla de relevo:** otro agente debe empezar por el primer punto no marcado como
cerrado, localizar solo las funciones nombradas, no leer HTML de `dist/`, ejecutar
`node --check` sobre cada JS tocado y el QA puntual del sistema afectado; reservar
`node tools/check-all.js` para antes de un build, y anotar la salida real en
`docs/SESIONES.md`. No avanzar dos puntos en la misma sesion.

**Estado de ejecucion:** Punto 1 implementado en `2549cf8`; falta su comprobacion
visual contra FORJA. Punto 1b implementado el 2026-11-13: la senal `wall` ya no
crea un muro largo, se resuelve como haz corto con dano, y los muros se dibujan
debajo de los avisos. Punto 2 implementado; falta una partida visible de CONTENCION
para medir ritmo y legibilidad. Andres reporto en esa misma fecha que las oleadas
siguen lentas y que ESPECTRO domina: esa es la evidencia que reabre la medicion del
Punto 2 y adelanta el Punto 4. Punto 2b implementado el 2026-11-13: los enemigos
flotantes ya no se estancan al oscilar bajo su altura de guardia, la AGUJA vuelve a
picar, el ZANGANO dispara desde el Nodo 2 y cada tipo acorta su ciclo. Punto 3
implementado en la misma sesion: los guardianes disparan entre avisos, recuperan un
15% mas rapido y se aceleran al 40% de vida. Verificado con `tools/qa-pressure.js`
(53/53) y `tools/check-all.js` (4/4). Punto 2c implementado el 2026-11-13: CONTINUA
(runMode `descarga`) ya no cuela enemigos normales al abrir y las formaciones fijas
de `48c0f63` vuelven a ser un sorteo por enemigo (`spawnRandomEnemy`). Verificado con
`tools/qa-waves.js` (7/7) y `tools/check-all.js` (4/4). El texto visible del modo se
renombro a `SOLO ORGANOS` (solo el `label` de `js/config.js`; la clave `descarga` y las
claves de guardado no cambian). Los logros que dicen `CONTINUA` quedan pendientes de
permiso por contenido congelado. Punto 4 empezado el 2026-11-13 con la linea de base
de las seis naves (`tools/qa-ships.js`, 4/4): ESPECTRO no es el de mayor DPS (QUASAR
236 vs 195), pero si reune el hitbox mas pequeno (12 / 8.4), la mayor movilidad
(537 / 242), la segunda cadencia y el unico guiado permanente; AURORA queda ultima en
DPS (129). Primer ajuste aplicado el 2026-11-13: ESPECTRO fire 0.105->0.12 y radio
12->13 (DPS 195->167, hitbox 12->13); AURORA fire 0.17->0.15 y dano 10->11
(DPS 129->160). Falta la confirmacion en partida real y una posible segunda
iteracion. No se avanzan dos puntos en la misma sesion.

1. **Jugar sin arreglar.** CONTENCION, portatil, una sentada, tan lejos como llegue. Anotar solo tres cosas: que lo mato, si las balas se leian, si queria seguir. Sin commits de codigo en esa sesion.
2. **Los mismos diez minutos en el telefono.** Mover, disparar, evadir, leer el HUD con el pulgar. Anotar que se sale de la pantalla o que no responde.
3. **Una lista corta.** De las dos partidas salen como mucho cinco fallos, ordenados por "me saco de la partida" y no por "el codigo podria ser mas elegante".
4. **Arreglar de uno en uno.** Cada arreglo cabe en una sesion, conserva el canon y trae la prueba que ya existe (`node --check` y el arnes del sistema tocado). Si el fallo es de sensacion (HUD, balas, audio que no arranca en el movil), se mira en el navegador antes de darlo por cerrado.
5. **Arte y sonido solo de lo que salio en esas partidas.** Portada, Hangar, HUD, nave, enemigos de los primeros Nodos, avisos del jefe. El Paso 8 de audio entra aqui si el silencio o el arranque en el telefono fue uno de los cinco fallos. Si no salio, espera.
6. **Cerrar CONTENCION.** Una campana completa en el portatil. Si se cae por un fallo concreto, se vuelve al punto 4. Si se cae porque el tramo es demasiado largo, se recorta el ritmo de CONTENCION y se vuelve a intentar. CERO y ABISMO no se usan para medir este cierre.
7. **Elegir el destino.** Con esa partida hecha, Andres dice si el siguiente capitulo es rejugabilidad, version publica, o un recorte. Esa conversacion si puede abrir canon. Esta no.

## Como se ve una sesion sana

- Empieza nombrando el punto de la lista (1 a 7), no un archivo.
- Toca solo lo que ese punto nombra.
- Termina con una frase: que se puede hacer ahora que antes no se podia.
- Si aparece una idea de jefe, modo o sistema nuevo, se anota al final de este documento bajo "Despues" y se sigue el punto en curso.

## Despues

Vacio a proposito. Aqui se anotan ideas que aparezcan durante el empujon. No se implementan hasta cerrar el punto 7.
