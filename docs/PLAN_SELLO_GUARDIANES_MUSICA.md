> OBSOLETO 2026-11-05: ver docs/AUDITORIA_E0_2026-11-05.md (A10)

# Plan de accion completo: SELLO, patrones deterministas, guardianes y musica

Sucesor de `docs/PLAN_REBALANCE_Y_DIFICULTADES.md` y `docs/PLAN_HUD_MUSICA_MAPA.md`.

Orden general: primero se quita el azar (T0), luego se construye el modo que lo
exploita (T1), despues el contenido que mas se nota (T2 y T3), y al final el pulido
fino (T4) y la camara (T5).

---

## T0 - Quitar el factor suerte (base de todo lo demas)

El modo no-hit solo es justo si los patrones son **fijos y aprendibles**. Hoy hay tres
fuentes de azar que rompen el aprendizaje.

### T0.1 La calibracion deja de sortear

`fireCalibration` elige con `Math.random()` que lineas disparan. Cambio:

- Cada jefe tiene un **ciclo fijo** de lineas que disparan, guardado en
  `NK.CALIBRATION_CYCLES[defId]` como lista de indices de linea.
- VIGIA: `[0, 2]`, `[1, 3]`, `[0, 3]`, `[1, 2]` en ciclo.
- GEMINIS: `[0, 2, 4]`, `[1, 3, 5]`, `[0, 3, 5]`, `[1, 2, 4]`.
- ORACULO: `[0, 3, 6]`, `[1, 4]`, `[2, 5]`, `[0, 4, 6]`.
- El ciclo avanza una vez por descarga, no por azar. El jugador ve siempre la misma
  secuencia y puede contarla.

### T0.2 El desvio por habito es fijo

El disparo desviado por el lado habitual ya no se sortea: el lado lo decide el
organo al entrar en combate y no cambia durante la pelea.

### T0.3 La espiral no cambia de densidad a mitad de combate

`arms` ya no crece con `nodeIndex` dentro de la pelea: es fijo por fase y por jefe.
La densidad no puede cambiar bajo los pies del jugador.

### T0.4 El carril seguro avanza, no cicla

La coreografia de carriles deja de alternar 0-1-2-0-1-2: el carril seguro **avanza
siempre** y no vuelve atras. Asi no se puede campare en un hueco.

**Criterio de salida:** tres partidas seguidas con el mismo jefe producen exactamente
los mismos patrones en el mismo orden.

---

## T1 - El SELLO

Modificador explicito, disponible en **Protocolo Cero** y en **DESCARGA PURGADA**.

### T1.1 Que es

- Un **impacto rompe el sello**: la incursion termina en el acto.
- En Cero, el sello **anula la reapertura** de KRAKEN RELEE: la relectura deja de ser
  red de seguridad y pasa a ser aviso ("esto te mata").
- Puntuacion **x2** sobre la del modo: Cero x3 pasa a x6, Purgada x3 a x6.
- El HUD dibuja el sello: entero mientras no has recibido un golpe, **agrietado** en
  cuanto lo recibes. Se ve antes de que sea tarde.
- Al romperse, la **Muestra testigo** ensena el patron exacto que te mato. El bucle
  del modo es: *morres, ves el forense, aprendes, vuelves*.

### T1.2 Reglas de justicia del sello

| Regla | Normal | Con SELLO |
|---|---|---|
| Corredor minimo libre | 110 px | **135 px** |
| Aviso de los ataques | el de cada patron | **+0,15 s** |
| Hueco entre jefes en la cadena | 2,5 s | **1,6 s** |
| Recuperacion de escudo entre jefes | si | **no** |
| Numero de patrones por jefe | 4-5 | **3** (los mas legibles), mas densos |

El principio: **el sello sube la dificultad por precision, no por velocidad**. Mas
telegrafia y menos patrones significa que cada golpe es un fallo tuyo y no una
sorpresa.

### T1.3 Como se implementa

- `NK.SEAL_MODES` con la regla de rotura, el multiplicador y las bonificaciones.
- `state.sealed` y un interruptor en el hangar y en el selector de Cero.
- `damagePlayer` consulta el sello antes de la reapertura: si esta activo y no se habia
  roto, rompe, registra la muerte y cierra la incursion.
- `BOSS_MIN_TELL` y el techo de cobertura (`state.hazard`) leen `state.sealed`.
- La poda de patrones se hace por jefe: un `sealAttacks` por definicion, con los tres
  ataques mas legibles de su conjunto actual.

**Criterio de salida:** en sello, un jefe no te mata nunca por sorpresa. Si te toca,
fue porque leíste mal.

---

## T2 - Los guardianes dejan de ser un trámite

Ahora mismo un guardian es unmaximo de dos segundos y una bolsa de chatarra. propuesta:
**mas vida, tres patrones y lectura clara**, en todos los modos.

### T2.1 Vida al doble

| Guardian | Vida | Vida nueva |
|---|---:|---:|
| ALVEOLO | 28 | **56** |
| REVERSO | 32 | **64** |
| SINCRO | 40 | **80** |
| BASTION | 40 | **80** |
| PRESAGIO | 46 | **92** |
| CAMARA VESTIGIAL | 78 | **156** |

### T2.2 Dos patrones nuevos por guardian (cuatro tipos nuevos)

Se anaden cuatro patrones al motor de minijefes, y cada guardian toma su patron
actual mas dos de estos:

| Patron nuevo | Que es | Justificacion de lore |
|---|---|---|
| `net` | Anillo con hueco que se cierra en espiral, dos vueltas | La camara te envuelve: el tejido se cierra |
| `swarm` | Espiral rapida de proyectiles con hueco rotante | Enjambre: lo que sale de la cuna no sale solo |
| `lance` | Tres tiros dirigidos telegrafiados en secuencia | Una organo que apunta y vuelve a apuntar |
| `pulse` | Onda expansiva con hueco que te empuja hacia atras | Una descarga de presion: el campo te devuelve |

Reparto:

| Guardian | Patrones | Historia |
|---|---|---|
| ALVEOLO | `hatch` + `net` + `swarm` | La cuna que no cierra: la corona se cierra y lo que hay dentro sale |
| REVERSO | `spiral` + `lance` + `net` | La curva que recuerda: dos trazos que se cruzan y se cierran |
| SINCRO | `duet` + `lance` + `pulse` | El pulso doble: el segundo latido empuja y te lanza una lanza |
| BASTION | `gate` + `net` + `lance` | La compuerta movil: levanta el dique y dispara por la abertura |
| PRESAGIO | `predict` + `lance` + `swarm` | La pupila anterior: te lee, te lanza y te persigue |
| CAMARA VESTIGIAL | `vestigial` + `pulse` + `net` | El archivo que respira: reproduce, empuja y te envuelve |

### T2.3 Ajustes de la aparicion

- El guardian sigue apareciendo al 58 % de la amenaza, pero ahora **avisa 1,2 s antes**
  de entrar (una marca en el suelo) para que no aparezca a bocajarro.
- En la cadena, el guardian del hueco **no devuelve el RAFAGA** que daba antes: en ese
  hueco no hay premio, hay gasto.
- Los guardianes hacen su propio tema de musica (ver T3.4).

**Criterio de salida:** un guardian ocupa el hueco de un jefe: se puede perder una vida
contra el.

---

## T3 - Musica: pase profundo

Ahora hay cuatro escenas base y diez temas de jefe. Lo que falta es **profundidad**:
capas, variacion por estado y reacciones al juego.

### T3.1 Motor de capas

Cada tema pasa a tener **cuatro capas** que se activan por intensidad:

| Capa | Contenido |
|---|---|
| Fondo | Pad sostenido y drone |
| Cuerpo | Bajo y pulso |
| Melodia | Motivo con canon o eco |
| Percusion | Golpes de ruido |

La intensidad la marca el estado del juego: `0` calma, `1` normal, `2` jefe, `3` fase
final o una vida. Subir de intensidad **entra y sale con fundido** (reutilizando el
mismo motor de buses de la tanda T4).

### T3.2 Reactividad al estado del juego

- **Una vida**: entra una capa de corazon y el tempo sube un 4 %.
- **Fase 2 del jefe**: el tema anade la capa de percusion y el tempo sube un 4 %.
- **Sello roto**: el tema se desafina medio tono. Se oye que lo has roto.
- **Cadena**: cada eslabon encadenado sube la intensidad un punto (el ultimo es
 maximo).

### T3.3 Stingers

Figuras musicales de un golpe para los momentos clave:

- Cambio de fase del jefe.
- Muerte de un jefe (el tema se corta en un acorde).
- Eslabon de la cadena encadenado.
- Sello roto.
- Victoria y derrota (temas cortos, propios).
- Apertura de un guardian.

### T3.4 Escenas que faltan

- **Pausa**: un tema lento y suspendido (el juego en silencio con una sola nota).
- **Eleccion de ruta**: un tema breve de decision.
- **Cada guardian**: tema propio, no el de combate. Los seis son cortos y
  caracteristicos: ALVEOLO (celular), REVERSO (curva invertida), SINCRO (pulso doble),
  BASTION (metalico), PRESAGIO (cristal), CAMARA VESTIGIAL (archivo: motivo que se
  repite con retraso).

### T3.5 Mezcla

Hoy la musica y los efectos comparten el master. Se separan: la musica baja un 25 % en
los momentos de mucha densidad de proyectiles, para que el jugador siga oyendo el
aviso de los ataques por encima.

**Criterio de salida:** el cambio de fase de un jefe se nota en la musica; el tema de
un guardian es reconocible en el hueco de la cadena.

---

## T4 - Pulido por jefe

La mayoria de los jefes estan bien. El pulido es de **consistencia**, no de cantidad.

- Cada jefe tiene **un ataque de firma** reconocible, que es el que la memoria del
  jugador debe guardar.
- La **fase 2** de cada jefe cambia algo visible, no solo el conjunto de balas.
- Todos los avisos respetan la misma regla minima (T1.2).
- La muerte de cada jefe tiene su propio sonido y su propio golpe de musica.
- El tiempo entre patrones es parejo: ningun jefe tiene un patron que solo se ve una
  vez cada treinta segundos.

**Criterio de salida:** un jugador que pierde contra un jefe sabe cual fue el ataque
que le mato (el forense lo dice) y puede corregirlo.

---

## T5 - Camara y mapa +50 % de ancho

Pendiente desde `PLAN_HUD_MUSICA_MAPA.md`. Ancho de mundo x1,5, alto igual, camara
horizontal que encuadra jugador y jefe.

Depende de T0: con patrones ya fijos, el espacio extra se puede usar sin volver la
pelea ilegible.

---

## T6 - Calibracion final

Tres incursiones por modo (CONTENCION, CERCO, CERO) y tres con SELLO. Solo numeros:
vida, cadencia, anchura de corredor. Ningun cambio de patron.

---

## Resumen de las tandas

| Tanda | Contenido | Depende de | Riesgo |
|---|---|---|---|
| **T0** | Patrones deterministas | - | Bajo |
| **T1** | Modo SELLO y reglas de justicia | T0 | Medio |
| **T2** | Guardianes: doble vida y tres patrones | T0 | Medio |
| **T3** | Musica: capas, reactividad, stingers, escenas | - | Medio |
| **T4** | Pulido de los diez jefes | T0-T2 | Alto |
| **T5** | Camara y mapa +50 % | T0 | Alto |
| **T6** | Calibracion | todos | Bajo |

---

## T0bis - Correccion de fondo: la vida no es la palanca, el ataque si

Revision pendiente tras jugar. Lo que se vio: **con todos los cambios de vida, los
jefes seguirian bien de vida y los ataques seguirian siendo debiles.** Multiplicar
la vida solo alarga elancedo: no crea dificultad, crea espera. La dificultad real
de un bullet hell no es la vida ni la velocidad: es **cuanto espacio queda libre**.

### La metrica: ocupacion

Un ataque es bueno cuando **niega un area**, no una linea. Tres reglas:

1. **Toda amenaza ocupa espacio 2D.** Una linea horizontal de proyectiles deja
   libre todo el ancho de la arena por encima y por debajo. Un anillo deja libre
   el interior. Un patron que solo barre una dimension se esquiva quedandose
   quieto.
2. **Los ataques encadenados se solapan en el tiempo.** Si el siguiente ataque
   empieza 1,8 s despues, el jugador vuelve a su esquina y espera. Si empieza
   0,3 s despues y en otra region, no haydonde estar.
3. **El area segura no supera el 25 % de la arena** mas de 1,2 s seguidos.

### La garantia tecnica: mapa de negacion

`state.hazard` ya registra carriles y franjas. Se amplia a un **mapa de negacion**
por region (banda superior, inferior, izquierda, derecha, centro) y cada ataque
declara la region que niega:

- Al terminar un ataque, el planificador **inicia otro en 0,3 s** en una region
  distinta.
- Si la region libre supera el 25 %, el ataque se **amplia** o se encadena otro.
- El corredor minimo sube de 110 px a 135 px en modo SELLO (ya previsto).

### Casos concretos

**SINCRO (Pulso partido).** Correcciones:
- Hueco de **1 posicion** (170 px), no 2.
- El hueco avanza **1 posicion** por pulso (170 px), no 3: se puede seguir.
- El indice del hueco se acota a `count - 2` (nunca 9).
- La linea deja de ir sola: **el segundo pulso se combina con una onda** (`pulse`)
  cuyo hueco esta en el mismo sitio, de modo que hay que sostener la posicion y no
  basta con=colarse en el hueco.
- Entre pulso y pulso no hay descanso: el intervalo baja de 1,8 s a 0,9 s.

**TALADRO.** Sus tres ataques (haz al jugador, dirigido, escoria) no se solapan y
cada uno se esquiva solo. Propuesta: el haz deja de ser una columna fija y **barre la
arena en diagonal**; la escoria se queda **en el suelo** formando un campo de
escombros que la dirijida tiene que esquivar; el haz y la escoria coinciden en el
tiempo.

**CARRONERO.** Los misiles son lentos y pocos. Propuesta: **6 misiles rapidos en
abanico desde dos sectores**, y el campo tractor los arrastra hacia ti, de modo que
el organo te trae a la linea de fuego. El tiempo de evasion pasa a ser una decision.

### Revision de los guardianes

La vida al doble sigue en el plan, pero como consecuencia, no como herramienta de
dificultad. Lo que cambia de verdad:

- Cada guardian **dispara sus tres patrones a la vez**, no en rotacion. La
  ocupacion es la union de los tres, no el ultimo que ha sonado.
- Entre combinaciones hay **0,6 s**, no 1,8 s.
- La **zona segura nunca supera el 25 %** de la arena.

**Criterio de salida:** quieto en una esquina, ningun guardian ni jefe te puede
alcanzar en dos minutos de observacion.

---

## T7 - El sonido se apaga cuando no miras la partida

Tarea anadida por el jugador. El juego seguia sonando al cambiar de pestana o al
salir de la ventana, lo que hacia que la musica se acumulara en segundo plano.

- `visibilitychange`: si la pestana se oculta, el `AudioContext` se suspende.
- `blur` / `focus`: idem con la ventana, por si el jugador sale a otra aplicacion sin
  cambiar de pestana.
- `pagehide`: la musica se detiene del todo.
- Al volver, el sonido se reanuda **solo si el jugador no lo habia silenciado**.

Implementado con `NK.audio.suspendForBackground()`, `resumeFromBackground()` y
`stopEverything()`.

## T8 - La musica no puede ser un bip constante

Feedback: los temas que se repiten nota a nota en un bucle se vuelven ruido de fondo
a los dos minutos. El motor de musica gana tres parametros:

- `motifRest`: silencios dentro de la frase (sincopa y respiracion).
- `stepShift`: la frase avanza nota a nota, en vez de repetir la misma.
- `phraseShift`: cada frase se desplaza un grado, asi que la melodia se mueve.

Los tres se aplicaron a los cuatro temas base y a los diez temas de jefe.

---

## T9 - Seccion de danmaku: LOS RECITADOS

Propuesta del jugador: una seccion de bullet hell muy dificil, inspirada en Touhou.
Se combina con el SELLO, porque en Touhou una spell card ya es exactamente eso:
un patron fijo, con nombre, con reloj, y superado sin recibir un impacto.

### Traduccion al lore

Touhou llama *spell card* a un patron con nombre y limite de tiempo. En KRAKEN un
organo puede **recitar**: ejecutar su patron hasta el final. El jugador no ataca:
escucha el recitado y tiene que sobrevivirlo.

- Cada recitado tiene **nombre** (el del organo y el de su patron), **duracion** y
  **recompensa**.
- Terminar el recitado sin que te toque un solo proyectil da la **recompensa
  completa**: `RECITADO LIMPIO`. Con impactos, la recompensa es menor.
- Entre recitados hay un **descanso corto** (6 s) con una reparacion (1 escudo).
  Reparar cuesta el limpio del siguiente recitado: esa es la tension.
- El ultimo recitado es el **CIERRE** del LEVIATAN.

### El graze: la firma de Touhou

Volar cerca de un proyectil sin que te toque es la habilidad que mas puntos da.
Se anade un contador de **graze**:

- Un proyectil que pasa a menos de 16 px sin golpearte suma 1 de graze.
- El graze sube el **multiplicador de puntos** (x1,1 por cada 20, tope x2,5).
- Cada 60 de graze carga una **PURGA**: limpiar la pantalla de proyectiles. Se
  dispara sola al llegar a 200, o el jugador la activa antes con la tecla de
  evasion (la descarga de presion ya existente, con un uso extra).
- El graze tambien alimenta la **relectura**: si pasas muy cerca del proyectil que
  va a matarte, KRAKEN lo apunta a ti con mas precision en el siguiente patron.

Es la mecanica que convierte "esquivar" en "jugar": en un recitado, el graze es la
forma de ganar puntos sin exponerse.

### Los recitados (contenido inicial)

| # | Nombre | Patron | Duracion |
|---|---|---|---|
| 1 | LECTURA DEL OJO | 7 lineas de calibracion, 3 disparan | 30 s |
| 2 | VOZ DE LA COLMENA | panal de quistes + senal de celdas | 35 s |
| 3 | EL NUDO | espiral de fondo + nudo inverso | 40 s |
| 4 | CORONA DE FORJA | placas + haz que barre | 40 s |
| 5 | RASTRO | abanico + 6 misiles | 40 s |
| 6 | OJO QUE CALCULA | 7 lineas predictivas + lectura | 45 s |
| 7 | RED Y LENTE | red + enjambre + ventana de camara | 45 s |
| 8 | CIERRE | tentaculos + carriles + escoria | 60 s |

Los ocho usan el motor que ya existe (calibracion, espiral, senal, abanico, haz que
barre, placas, tentaculos). No hace falta arte nuevo: son los organos reciting.

### Como encaja con el SELLO

- **El SELLO** es la regla: un impacto rompe el sello y la incursion acaba.
- **La seccion de recitados** es donde esa regla brilla: cada recitado tiene su
  recompensa maxima y el "limpio" es el objetivo.
- En la campana normal, el SELLO sigue siendo un modificador opcional.
- En los recitados, el SEALED es el modo recomendado: sin impactos, la recompensa
  es la de los diez recitados limpios.

### Donde se accede

Opcion nueva en el menu: **CAMARA DE RECITADOS**. No toca la campana ni sus
records. Su propio marcador.

**Criterio de salida:** un recitado se puede aprender y superar sin recibir un
impacto en el segundo intento, y el graze marca la diferencia entre sobrevivir y
jugar bien.
