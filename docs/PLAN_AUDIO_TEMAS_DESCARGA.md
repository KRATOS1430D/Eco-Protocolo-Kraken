# Plan: audio al abrir, transiciones musicales, tema por jefe y modo DESCARGA

Documento de trabajo. Complementa `docs/PLAN_HUD_MUSICA_MAPA.md`.

---

## 1. Por que el audio no suena al abrir el HTML

Diagnostico verificado en navegador:

| Momento | Contexto de audio | Temporizador de musica | Sonido |
|---|---|---|---|
| Al abrir | no existe | 0 | **nada** |
| Primer clic | `running` | activo | musica a volumen 0,015 |
| Al entrar en partida | `running` | activo | efectos de sonido |

Tres causas sumadas:

1. **El navegador bloquea el audio hasta el primer gesto.** El motor ya lo resuelve
   con `unlockAudio()` en `pointerdown`/`keydown`, pero **el primer sonido del
   tema llega 4,4 s tarde**: el titulo `portada` tiene su primera nota en el
   paso 8 y el bajo en el 16. Un clic y luego silencio.
2. **La musica esta 3 veces mas baja de lo que deberia.** El pad de portada suena
   a 0,015 con el master a 0,7: es casi inaudible frente a los efectos, que son
   transitorios cortos a 0,01-0,06.
3. **Los botones de la portada no hacen sonido.** `landing-play`,
   `landing-options` y `landing-tutorial` no llaman a `sfxClick()`. Solo los
   botones del panel lo hacen. Para el usuario, "el sonido no funciona" y
   "funciona" son exactamente el mismo sintoma.

Ademas, **el boton AUDIO vive dentro del HUD, que esta oculto durante la
portada y el menu**: no hay forma de ver ni de cambiar el estado del audio antes
de empezar.

### Correccion propuesta (T3)

1. **El tema entra en el primer paso.** El planificador arranca en el paso 0 y
   la primera nota suena en los primeros 150 ms. Ningun silencio de arranque.
2. **Volumenes de musica al triple**: pad 0,015 -> **0,045**, bajo 0,05 -> 0,075,
   lead 0,026 -> 0,042, pulso 0,07 -> 0,095, percusion 0,045 -> 0,06. Los
   efectos de sonido no se tocan: la musica va por debajo, nunca encima.
3. **Boton AUDIO en la portada**, con el mismo estado que el del HUD, para poder
   silenciar antes de empezar. Y una linea de estado: `SENAL ACTIVA` / `SILENCIO`.
4. **Los tres botones de la portada hacen clic.** `sfxClick()` en cada uno.
5. Al abrir el HTML sin gesto, la portada muestra `HAZ UN CLIC PARA ACTIVAR LA SENAL`
   en lugar de fingir que suena.

---

## 2. Transiciones suaves entre temas

Hoy el cambio de tema es un corte seco: la escena anterior sigue sonando
mientras la nueva arranca.

### 2.1 Barrido de ganancia

Cada escena tiene **su propio bus de ganancia** (`music.bus`), no el master
directo. Al cambiar de escena:

- el bus viejo baja a 0 en **0,9 s** con una curva exponencial;
- el bus nuevo sube desde 0 en **1,4 s**;
- el bus viejo se elimina cuando llega a 0.

Las dos escenas se oyen solapadas, como una rfonada que cambia de color.

### 2.2 Barrido de filtro

Durante el cambio, un filtro paso bajo compartido baja a 240 Hz y vuelve a
520 Hz en 1,2 s. El cambio se oye como si el agua se abriera un momento.

### 2.3 Aceleracion continua

El tempo **no salta**: se interpola desde el BPM actual al nuevo durante 1,5 s.
Del hangar (76) al combate (134) se oye un accelerando, no un corte. Del jefe
(150) al combate, una desaceleracion.

### 2.4 Barrido de entrada

Al entrar en el tema de un jefe, un barrido de ruido filtrado sube 0,8 s
mientras entra el pad. Es el "esto va a empezar".

---

## 3. Un tema por jefe

Hacer diez temas a mano seria mucho trabajo y once temas distintos no
sonarían a un solo proyecto. La solucion es un **motor de score generativo**: un
solo lenguaje musical con diez parameterizaciones, una por Nodo.

### 3.1 El motor

Cada tema se define con parametros, no con notas escritas:

| Parametro | Que hace |
|---|---|
| `root` | tonica |
| `mode` | menor, dorio, lidio, frigio, mayor |
| `bpm` | tempo |
| `density` | notas por compás (0,25 = espacioso, 1 = denso) |
| `timbre` | sierra, cuadrado, triangulo |
| `pattern` | arpegio, ostinato, canon,Lookup, acusatorio, cadencia |
| `drone` | nota grave sostenida |
| `motif` | la frase que se repite (4-6 notas) |
| `shift` | quanto el motivo se desplaza cada compas |

### 3.2 Los diez temas

| Nodo | Caracter | Como suena | Justificacion de lore |
|---|---|---|---|
| 1 · VIGIA | sensor | Minimo, una nota alta que pulsa cada 2 compases, mucho silencio | El ojo mide antes de actuar: su tema casi no se mueve |
| 2 · COLMENA | enjambre | Dieciseisavas densas, motivo en canon, zumbido | La colmena multiplica: el tema se reproduce en capas |
| 3 · TALADRO | excavacion | Ostinato descendente, percusion de golpe seco, filtro que se cierra | El taladro baja y abre: el tema cae en tono |
| 4 · ESPIRAL | geometria | Secuencia que rota un grado cada compas | La geometria no termina: el motivo se desplaza |
| 5 · CARRONERO | reciclaje | Motivo entrecortado, timbre metalico, eco de cola corta | Recicla su propia musica: repite y devuelve |
| 6 · GEMINIS | doble | La misma frase dos veces, la segunda 3/8 mas tarde | Dos nucleos, una voluntad: canon: la misma melodia |
| 7 · FORJA | yunque | Golpes en el tiempo fuerte, pedal grave, voz metalica | La forja marca el compas como un yunque |
| 8 · CANCERBERO | caza | Bajo ascendente, pulso rapido, frase que persigue | El sabueso persigue: la frase persigue al oyente |
| 9 · ORACULO | prediccion | El motivo se toca **un paso antes** de lo esperado | El oraculo va un paso por delante: tambien la musica |
| 10 · LEVIATAN | terminal | Todo a la vez: drone grave, coro de sierras, percusion continua | La ultima defensa usa todo el cuerpo |

Ademas, los temas de jefe **comparten un motivo con la seccion de la campana**:
cuando el LEVIATAN entra, el tema de combate aparece deformado detras. El jugador
reconoce que es la misma musica de fondo, pero ya no es la misma musica.

---

## 4. Modo nuevo: **DESCARGA CONTINUA**

No es una dificultad nueva: es otra forma de jugar la misma campana.

### 4.1 Que es

Los diez Nodos, uno detras de otro, **sin pausa entre ellos**. Entre un jefe y
el siguiente hay 2,5 s de respiracion, y en ese hueco aparece el **guardian de
ese sector** (ALVEOLO, REVERSO, SINCRO, BASTION, PRESAGIO, CAMARA VESTIGIAL).

- La **Amenaza no cuenta**: la cadena avanza por orden de Nodos, no por puntos.
- Las **vidas son de toda la cadena**: 3 vidas para los diez jefes. Cada jefe
  vencido devuelve 1 escudo, nunca una vida. Ahi esta el reto.
- La puntuacion acumula con multiplicador x3 y un extra por jefe encadenado.
- La pantalla de eleccion de ruta se salta: no hay rutas, hay cadena.
- Al vencer al LEVIATAN en cadena hay un **desenlace propio**: `LA CAMARA SE VACIA`.
- Al morir, el resumen dice cuantos Nodos encadenaste: `CADENA 06 / 10`.
- Se juega en cualquiera de las tres dificultades.

### 4.2 Por que es una dificultad de verdad y no solo "mas vida"

- No hay recuperacion entre jefes: si entras al Nodo 5 con 1 vida, es la que
  tienes para el Nodo 10.
- El guardian del hueco te quita vida **en el momento de mas presion**: la pausa
  es un coste, no un descanso.
- El final de la cadena es un unico Nodo tras otro: 10 peleas con 1 vida cada
  una en la practice, no 10 peleas separadas.

### 4.3 Lore

> *ECO no puede mantener una impresion estable tanto tiempo. Descarga el casco
> completo y lo lanza al interior de la quinta camara sin pausa: la camara no
> tiene tiempo de recalibrar entre organos. No es una invasion. Es una ejecucion.*

El nombre viene de la palabra tecnica de KRAKEN para la purga de un sector:
cuando una camara esta enferma, se **descarga** de golpe. El jugador es el
material que se purga.

Los finales de la campana siguen siendo tres. La descarga tiene el cuarto
(`LA CAMARA SE VACIA`), que solo se desbloquea en cadena.

### 4.4 Donde tocar

- `NK.CHAINS`: la lista de Nodos y el guardian de cada hueco.
- `state.chain`: progreso, vidas de la cadena, indice de jefe.
- `director.checkThreshold()`: en modo cadena, el siguiente jefe arranca al morir
  el anterior.
- HUD: la barra de amenaza se sustituye por `CADENA 03 / 10`.
- `NK.ENDINGS`: nueva clave `discharge`.

---

## 5. Orden de trabajo

| Tranche | Contenido | Riesgo |
|---|---|---|
| **T3** | Audio al abrir: primer paso inmediato, volumen x3, clic en los botones de portada, boton AUDIO en la portada, aviso de "haz un clic" | Bajo. Se nota de inmediato |
| **T4** | Transiciones suaves: bus de ganancia por escena, barrido de filtro, interpolacion de tempo, barrido de entrada | Medio. Hay que rehacer el planificador de musica |
| **T5** | Motor generativo + los diez temas de jefe | Medio. Mucho parametro, pero es codigo puro |
| **T6** | Modo DESCARGA CONTINUA | Alto. Toca el director, el HUD, los finales y el balance de vidas |
| **T7** | Camara horizontal y mapa +50 % de ancho (de `PLAN_HUD_MUSICA_MAPA.md`) | Alto. Render y generacion |

T3 y T4 se pueden hacer seguidas: el audio al abrir es la queja visible y las
transiciones son lo que hace que la musica no se sienta como cuatro_ASSERTes
pegados.

T5 y T6 son independientes entre si.

---

## 6. Lo que no cambia

- La paleta, el estilo y el balance de los Nodos siguen como estan.
- La **DESCARGA CONTINUA** no se cuela en la campana normal: es un modo aparte,
  con su propia entrada en el menu y su propio record.
- La **Muestra testigo** sigue siendo el forense de la muerte: en cadena, el
  registro forense es mas util todavia, porque cada muerte importa mas.
- Los tres finales de la campana no se tocan.
