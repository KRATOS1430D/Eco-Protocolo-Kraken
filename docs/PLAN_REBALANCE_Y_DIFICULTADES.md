# Plan de rebalanceo, dificultades y nueva identidad de Protocolo Cero

Documento de trabajo. No sustituye a `docs/PLAN_RUTA.md`; lo reordena a partir de los
defectos observados en la partida y del requisito de un Protocolo Cero nuevo.

Todo cambio propuesto aquí necesita dos cosas: una justificacion en el lore y un
telegrafico que deje siempre una salida legible.

---

## 1. Diagnostico: por que los jefes se sienten debiles y lentos

No es falta de vida. Son tres defectos de raiz, todos reproducibles en el codigo.

### 1.1 El planificador de ataques se queda sin aire (causa principal)

`js/bosses.js`, bucle de ataques:

```js
for (let i = 0; i < boss.attacks.length; i++) {
  boss.timers[i] -= sdt * cadence * 0.90;
  if (boss.timers[i] <= 0) {
    const spec = boss.attacks[i];
    boss.timers[i] = spec.interval || 2;
    ...
    break;            // <-- sale del bucle entero
  }
}
```

El `break` hace que **solo se descuente el temporizador del primer ataque que vence**.
Si el ataque 0 tiene intervalo corto, los temporizadores 1 y 2 apenas avanzan.

Caso real de ESPIRAL: `spiral` con intervalo 0,24 s y aviso de 0,55 s. La espiral esta
encendida casi de forma permanente, asi que el temporizador de `aimed` y el de
`reverse_spiral` se_UPDATEAN en una fraccion del tiempo real. Resultado: el nudo
inverso no aparece hasta el final del combate y `aimed` casi nunca se ve.

Consecuencia directa en VIGIA: el `beam_calibration` ocupa la ranura 3 y con intervalo
de 11 s se convierte en 60-100 s reales. Por eso "dispara un solo laser en todo el
encuentro": en realidad dispara una vez y la pelea ya casi ha terminado.

**Regla general que se deduce:** cualquier ataque con intervalo corto bloquea a los
demas de la misma fase. ESPIRAL, TALADRO y GÉMINIS tienen espirales de 0,18-0,26 s.

**Correccion propuesta:** el bucle descuenta **todos** los temporizadores y dispara el
que masNewsletter haya vencido (el de temporizador mas negativo), con un espacio minimo
entre ataques (`minGap`) para que dos patrones no se solapen nunca. La espiral deja de
ser un ataque mas y pasa a ser una capa continua: se le da su propio canal y deja de
competir por el hueco.

### 1.2 Las lineas de calibracion pueden solaparse con otros ataques

`fireLaneChoreography` (Nodos 4+ en fase 2, y 7-10 mas a menudo) dibuja **dos** haces
de un tercio de pantalla cada uno: dos tercios del campo bloqueados a la vez. Se
dispara desde `boss.lanePatternTimer`, que **no consulta** `boss.lanePatternLock`, asi
que puede coincidir con un haz vertical de `beam` o con la firma. Si el haz vertical
cae en el carril seguro, no queda salida.

Es exactamente el caso reportado en FORJA: un lane beam de un tercio de pantalla
cargando durante 1,35 s, y encima un `beam` de 64 px o los tres trazos de la firma
`MARTILLAZO DE FORJA` cayendo en el unico carril libre.

**Correccion propuesta:** un registro de peligro global (`state.hazard`) que summarize
la cobertura horizontal ocupada. Ningun ataque nuevo puede arrancar si, sumada su
cobertura, no queda un carril libre de al menos 110 px. La coreografia de carriles se
reserva siempre el carril que el jugador ocupa, y las firmas se 田 cancelan si hay un
haz de carril activo.

### 1.3 El guardian CÁMARA VESTIGIAL se dibuja mal y nunca alterna ventanas

Dos defectos, ambos explicados:

- **Aspecto roto:** el atlas `guardian-vestigial.png` mide 512x128 (4 columnas x **1
  fila**), pero `drawPixelEnemy` pide `drawAtlasCell(c, image, 4, 4, ...)` con **4
  filas**. El marco se calcula como `naturalHeight / 4 = 32 px` de alto, de modo que se
  dibuja solo el cuarto superior de la celda, aplastado. De ahi el "se ve super mal".
- **Ventanas que no alternan:** en `fireMiniBossPattern` la reinicializacion es
  `mini.vestigialWindow === -1 ? 0 : ...`. Como el valor vuelve a `-1` al cerrarse, la
  ventana espiral (0) se reabre siempre y la lente (1) **nunca** dispara.
- Ademas el dibujo en combate nunca usa la pose correcta: `drawMiniBoss` pasa
  `'attack'` o `'move'` (cadenas), y el caso `vestigial` solo entendia `pose` numerico.

---

## 2. Estructura nueva de dificultades

Se collapsan cuatro modos en tres. El jugador deja de elegir entre una version suave y
una estandar casi iguales.

| Antes | Ahora | Label | Vidas | Escudo | Amenaza | Proyectil | Vida jefe | Score | Gotas |
|---|---|---|---:|---:|---:|---:|---:|---:|---:|
| FACIL | **CONTENCION** | CONTENCION | 3 | 2 | 1,12 | 0,92 | 0,95 | x0,90 | 1,15 |
| NORMAL | **CONTENCION** | (fusionado) | | | | | | | | |
| DIFICIL | **CERCO** | CERCO | 2 | 2 | 0,88 | 1,06 | 1,12 | x1,25 | 1,00 |
| CERO | **PROTOCOLO CERO** | CERO (rehecho) | 1 | 1 | 0,95 | 1,05 | 1,10 | x2,50 | 0,95 |

`DIFF_ORDER` pasa a `['contencion', 'cerco', 'cero']`.

**Migracion de guardados:** `facil` y `normal` se funden en `contencion`; `dificil`
pasa a `cerco`; `cero` conserva su llave y sus records. Los records por dificultad se
mantienen separados: `contencion` hereda el mejor de `facil`/`normal`, `cerco` hereda el
de `dificil`.

**Justificacion de lore:** CONTENCION es el protocolo con el que la flota entra por
primera vez: KRAKEN todavia no ha aprendido a leer la senal. CERCO es el protocolo de
un equipo que ya conoce la camara y entra con menos margen. CERO es el protocolo en el
que la camara deja de tratar la intrusion como ruido y empieza a tratarla como
**dato**.

---

## 3. Protocolo Cero nuevo: KRAKEN RELEE

El Protocolo Cero actual solo sube numeros (1 vida, score x2,5). Eso es dificultad
artificial. La propuesta le da una identidad propia y un mecanismo nuevo.

### 3.1 Reimpresion de muerte

> KRAKEN no distingue un piloto de una senal contaminada. En Protocolo Cero deja de
> intentarlo: conserva la telemetria de cada incursion fallida. Al entrar en un Nodo,
> la camara recupera el patron exacto que te mato la ultima vez y lo ejecuta primero.

Mecanica: si existe un registro de muerte guardado para ese Nodo, **el jefe abre la
pelear con ese patron**, telegrafiado como cualquier otro. El jugador reconoce su
propia muerte y puede corregirla.

Se necesita un campo nuevo en el guardado: `data.deaths[nodeKey] = { attack, x, y, cycle, count }`.
Hoy `damagePlayer()` no recibe la fuente del dano; hay que etiquetarla (esto es
tambien el prerrequisito de "Muestra testigo").

### 3.2 Habito leido

> La camara tambien guarda como te mueves. Si siempre esquivas a la izquierda, el
> organo dispara primero a la izquierda. No porque te conozca: porque te ha medido.

Mecanica: durante el combate se registra la direccion media de evasion del jugador.
Cada 7-9 s, un sector del jefe **reproduce** ese habito: el primer disparo del proximo
abanico se desvía hacia el lado que sueles esquivar. Se marca con un simbolo tenue en
el suelo para que sea leible, y solo afecta a un disparo por ciclo, nunca a una
salva completa.

### 3.3 Compensacion

Cero sigue sin rescate, sin vidas extra y sin mejoras permanentes, y sube a x3,0 de
score. A cambio:

- Cada Nodo derrotado en Cero desbloquea su **muestra testigo** en el Codice: el
  registro forense de como murio y de que patron lo hizo. Eso conecta el modo mas
  duro con la futura funcion de forense de la muerte.
- La primera muerte de cada Nodo en Cero **no** consume la unica vida si el patron que
  te mato ya fue registrado antes: se reabre con 2,2 s de invulnerabilidad y el
  patron repetido, para que la primera repeticion sea aprendible y no un castigo.

### 3.4 Por que esto no es "mas enemigos"

Los enemigos, su cantidad, su velocidad y su vida son **identicos** en CONTENCION y en
CERO. Lo que cambia es cuanta informacion tiene KRAKEN sobre ti. El reto viene de la
adaptacion, no de la densidad. Es exactamente lo contrario de subir la generacion de
enemigos.

---

## 4. Mejoras comunes a todas las dificultades

Se aplican igual en las tres. Son la base sobre la que se construyen las diferencias.

### 4.1 Correccion del planificador (1.1)

- Descontar todos los temporizadores cada frame.
- Disparar el ataque mas vencido, no el primero de la lista.
- `minGap` de 0,35 s entre ataques consecutivos.
- La espiral pasa a **capa continua**: un canal propio que emite mientras dure su
  ventana, sin competir por el hueco del resto de ataques.

### 4.2 Velocidad de proyectiles

El feedback del jugador es claro: los proyectiles son lentos y la esquiva trivial.
La mejora debe ser velocidad, no cantidad.

- `nodePressure` de 1,08 / 1,05 pasa a **1,20** para todos los Nodos.
- Velocidades base de `aimed` 205-235 -> **235-270**.
- Velocidades base de `ring` 175-195 -> **200-228**.
- Velocidades base de `spiral` 170-190 -> **195-220**.
- `homing` 150-160 -> **180-195**, con `homing` de seguimiento 2,4-2,8 s -> **3,2 s**.
- `beam` `active` de 0,5 s -> **0,42 s** (mas punzante, menos soup) y `charge` se
  mantiene o sube (mas aviso, no mas castigo).

### 4.3 Cadencia de ataque

- Multiplicador global de intervalo **x0,88**.
- La firma (ataque caracteristico) pasa de 8,5-13,5 s a **7,2-11 s**.
- La firma de fase 2 sigue siendo mas rapida que la de fase 1.

### 4.4 Telegrafia minima

Regla dura que se implementa como comprobacion, no como intencion:

| Peligro | Aviso minimo | Salida garantizada |
|---|---:|---|
| Haz de carril | 1,20 s | 1 carril libre de 110 px |
| Laser de calibracion | 0,90 s | linea de 110 px libre |
| Haz vertical | 0,85 s | 110 px fuera del haz |
| Misil teledirigido | 0,60 s | ninguna: se puede esquivar en linea |
| Marca de olor | 1,20 s | la marca es el aviso |
| Mural de placas | 1,50 s | escotilla de 1/4 del carril |

### 4.5 Techo de cobertura

Nuevo `state.hazard`, alimentado por cada ataque que ocupa espacio:

- `lanes[]`: carriles bloqueados por el ancho de pantalla (cuarto, tercio, etc).
- `strips[]`: franjas verticales (coordenada x, semiancho).
- Regla: antes de ejecutar un ataque con cobertura, se comprueba que la union con lo
  ya activo deja un corridor libre de **110 px** en vertical. Si no, el ataque se
  retrasa 0,4 s y vuelve a intentarse. Si sigue sin hueco, se cancela.
- La firma de FORJA y la coreografia de carriles quedan bloqueadas entre si.

---

## 5. Rework por jefe

Las mejoras de 4.1-4.5 se aplican a los diez. Ahi van solo los cambios propios.

| Nodo | Cambio | Justificacion de lore |
|---|---|---|
| **1 VIGIA** | El laser de calibracion pasa a ser la **firma**: 5 lineas, 2 disparan, aviso 0,95 s, cada 7,5 s, y tambien en la apertura de la pelea. Ademas gana un patron propio en fase unica: **PARPADEO**, el ojo cierra la pupila 0,8 s (sin proyectiles) y la abre con un abanico mas denso. | El ojo no dispara por reflejo: **juzga**. Ya no le basta una linea: traza cinco posibles veredictos y ejecuta dos. El parpadeo es la pausa con la que el organo mira antes de decidir. |
| **2 COLMENA** | Se conserva el **Panal de espera** (ya funciona). Se le anaden 2 quistes mas por oleada y la eclosion pasa a 3,0 s con aviso de contraccion. | La colmena no fabrica ejecito: **guarda** cria. El panel espera, y cuando la camara respira, abre. |
| **3 TALADRO** | La **Escoria** se adelanta a fase 1 y se hace mas densa: 9 rocas que se parten en 4 esquirlas. El haz de perforacion sube a velocidad de activacion 0,42 s. | Lo que el taladro abre no se pierde: vuelve como esquirla. La camara se astilla. |
| **4 ESPIRAL** | El **Nudo inverso** pasa a ser la firma de fase 2, no un ataque mas: dura 3,5 s, con 3 brazos, y el brazo invertido pliega el corredor en el momento exacto del cierre. Ademas gana **CURVA CERRADA**: la espiral normal de 2 brazos durante 2 s y luego invierte de golpe. | La geometria no termina: se pliega sobre si misma. El nudo aparece cuando el patron ya esta establecido, no al principio. |
| **5 CARRONERO** | Los **misiles** pasan a ser su arma principal: 4 por salva, velocidad 190, seguimiento 3,2 s, y una ** segunda salva telegrafiada 1,1 s despues** desde el mismo sector. Se anade una variante de misil rapido (240, sin seguimiento, en abanico de 3) que el Nodo 8 tambien hereda. | Recicla restos de Engines: no las mata, las **arrastra** de vuelta. El快速增长 engrupo es un acantil de chatarra, y el campo tractor lo sostiene. |
| **6 GEMINIS** | Se conserva el laser de calibracion (funciona). Mejora: las 4 lineas pasan a 5, 3 disparan, y el intervalo baja a 8 s. Gana un gemelo **apagado** en fase 2: el nucleo muerto deja de emitir su mitad del patron. | Dos nucleos, una voluntad. Cuando uno calla, el otro tiene que hacer mas trabajo: la cruz se vuelve mas densa. |
| **7 FORJA** | Se **elimina el solapamiento** mediante `state.hazard`. El **Vertido de placas** pasa a ser la firma: 2 carriles de placaDuration 3,5 s con 2 escotillas, en vez de 1 muro. La firma `MARTILLAZO` se bloquea si hay un muro activo. | La forja no persigue: **repara**. Levanta un dique, y las placas se recomponen. Si el dique sube, la forja se calla. |
| **8 CANCERBERO** | Se conserva (ya es solido). Gana la **variante de misil rapido** heredada de CARRONERO y sube a 4 por salva. | La perros no caza: rastrea. Dos不仅要, el olor queda y la prisa viene. |
| **9 ORACULO** | Se conserva el laser de calibracion. Mejora: **RAMAS DEL FUTURO** pasa de 5 lineas a 7, dispara 3, y una de ellas **no** es una linea sino el lugar donde el jugador estara dentro de 1,2 s, calculado con su velocidad real. Se le anade **LECTURA**: el iris se cierra 0,5 s antes de cada salva predictiva. | El oraculo no apunta a donde estas: apunta a donde **vas a estar**. Cuanto mas lees, mas te lee. |
| **10 LEVIATAN** | Se conserva la coreografia de carriles y la memoria de rutas. Gana **CIERRE** en fase 3: los tentaculos se cierran 0,6 s antes de la firma de memoria, comprimiendo el corredor. La `Escoria` de TALADRO tambien la usa el manto. | El leviatan no llena la pantalla: **comprime la camara**. Su ultima defensa es la geometria del espacio, no la potencia de fuego. |

---

## 6. Rework de guardianes y minijefes

### 6.1 Correcciones tecnicas (CÁMARA VESTIGIAL)

- `drawPixelEnemy` debe recibir el numero de filas real del atlas. Se anade
  `ENEMY_ATLAS_ROWS` con la forma `[atlas, fila, filas]` y `guardian-vestigial` declara
  `['guardian-vestigial', 0, 1]`.
- La pose en combate se pasa como numero (`0` latido, `1` aviso, `2` descarga) para
  que el guardian muestre su ciclo real, no siempre la de reposo.
- Corregir la alternancia de ventanas con un estado explicito:
  `vestigialPhase` alterna 0/1 y `vestigialWindow` guarda la ventana abierta.
- Los quistes, rocas, ganchos, muros y tentaculos se limpian tambien al empezar una
  incursion nueva y al morir el jefe (ya esta hecho en `bosses.js` y `director.js`).

### 6.2 CÁMARA VESTIGIAL: mas rapida y menos predecible

- Velocidad de disparo: de 145-170 a **195-215** (`(195 + nodeIndex * 6) * diff.bullet`).
- Ventana de aviso: 0,82 s -> **0,70 s**, con **dos** ventanas encendidas y una apagada,
  de forma que el jugador no sepa cual dispara hasta el ultimo momento.
- La ventana espiral deja de ser un abanico fijo: gira con velocidad propia y se
  cierra en cono (menos dispersion, mas presion).
- La ventana lente alterna entre **apuntar a la posicion actual** y **a la
  predicha** (usa `state.player.vx/vy`), de modo que quedarse quieto tampoco es
  seguro.
- Dano: sube de 60 a **78** de vida base, para compensar la mayor densidad.
- Lore: *"No tiene ojos ni boca; percibe la presion del casco. Confunde al piloto con
  un patron que ya murio, porque ECO lo reimprime. Por eso no ataca para matar:
  ataca para archivar."* El patron de dos ventanas es su justificacion mecanica: solo
  puede sostener **una** memoria a la vez, y la que enciende primero es la que
  reproduce.

### 6.3 SINCRO (lento y predecible hoy)

Hoy dispara 3 proyectiles en abanico cerrado, muy lentos, cada 2,05 s. Se rehace:

- **Pulso partido**: en vez de un abanico, lanza una **linea horizontal** de 11
  proyectiles a velocidad 205, con un hueco de 2 posiciones en el centro. El hueco no
  esta en el centro sino **desplazado**, y cambia de lado en cada ciclo. Se telegrafia
  con una linea discontinua.
- Segundo golpe: 0,9 s despues, la misma linea pero **invertida** (el hueco se
  mantiene en el mismo sitio, la velocidad del proyectil se invierte). Asi el jugador
  tiene que pasar por el hueco, no esquivar.
- Intervalo 2,05 s -> **1,45 s**.
- Lore: *"Es una valvula partida en dos lobulos que descargan alternados. Su ritmo
  anticipa la respuesta de GEMINIS: seguir el primer pulso te deja frente al
  segundo."* El segundo golpe invertido **es** la anticipacion: si sigues el primer
  pulso estas exactamente donde va el segundo.

### 6.4 CARROÑERO (lanza pocos misiles)

- Misiles: 2 -> **4** por salva, velocidad 150 -> 190, seguimiento 2,4 -> 3,2 s.
- Se anade la **variante rapida** (240 px/s, sin seguimiento, abanico de 3) que exige
 reakcion lateral en vez de rodeo.
- La **Marca de olor** pasa de 1 gancho a **2**, con el segundo saliendo 0,6 s
  despues desde el mismo sector, y a velocidad 130 (era 110).
- Lore: *"Su campo tractor arranca las mejoras de tu casco y las devuelve al
  enjambre. Cuanto mas brillas, mas te quiere cerca."* LoszogHooks no matan: **te
  arrastran**. La velocidad viene de que ya no tiene que sujetarte, solo jalarte.

### 6.5 ALVEOLO, REVERSO, BASTION, PRESAGIO

- **ALVEOLO**: la corona pasa de 12 a 16 proyectiles, velocidad 0,78 -> 0,92 de la
  base, y el hueco gira mas rapido.
- **REVERSO**: los dos arcos se cruzan con 0,4 s de diferencia y giran en sentidos
  opuestos, cerrando un corredor que se abre en el otro lado.
- **BASTION**: la compuerta pasa a 3 marcas horizontales en vez de 1, con 0,35 s entre
  ellas, y el hueco lateral se mueve mas rapido. Es el que mas gustaba: se le sube el
  liston.
- **PRESAGIO**: la salva predicha pasa de 4 a 6 y el punto marcado se dibuja con mas
  contraste.

---

## 7. El sistema de laser de calibracion, rehecho

Feedback del jugador: la version actual es floja en VIGIA, pero en GEMINIS es
sorprendente y (((incluso)), incluso dano 3 veces. Ese es el patron a replicar.

### 7.1 Reglas del sistema

- **Parametros por jefe**, no una configuracion global:
  `lines` (lineas trazadas), `shots` (cuantas disparan), `spread` (apertura en
  radianes), `charge` (aviso), `active` (dureza del disparo), `width` (grosor),
  `interval` (frecuencia), `rotate` (si el abanico gira durante el aviso).
- **Una sola linea puede golpear por descarga.** Hoy cada linea lleva su propio
  `fired`, asi que 2 lineas pueden encadenar 2 impactos. Se cambia a un
  `volleyHit` compartido: la descarga entera puede tocar una vez. Eso quita el
  "dano 3 veces" sin quitar la sorpresa.
- **El aviso dibuja la trayectoria completa**, no un punto: la linea completa en
  hueso discontinuo desde el segundo 0, con un punto de cobre que la recorre. El
  jugador ve **cual** de las lineas se va a tornar coral, porque la que dispara es la
  unica que se dibuja mas gruesa al final del aviso.
- **La linea que dispara se marca 0,18 s antes de disparar**: pasa de hueso a cobre
  con un esterzo, y solo entonces se vuelve coral. Ese es el instante de reaccion.
- **Sin solapamiento:** usa `state.hazard` (4.5). Un laser de calibracion de 5 lineas
  con 2 disparos no puede coexistir con un haz de carril.
- **Las lineas se dibujan en diagonal, no solo vertical.** Se permite cualquier
  angulo; el unico requisito es que el corridor perpendicular siga libre.

### 7.2 Tabla de calibracion

| Jefe | Fase | lines | shots | spread | charge | active | width | interval | rotate |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---|
| VIGIA | 1 | 5 | 2 | 0,75 | 0,95 s | 0,40 s | 24 px | 7,5 s | no |
| GEMINIS | 1 | 5 | 2 | 0,95 | 0,90 s | 0,40 s | 22 px | 8,0 s | no |
| GEMINIS | 2 | 6 | 3 | 1,05 | 0,85 s | 0,40 s | 20 px | 7,0 s | si |
| ORACULO | 1 | 6 | 2 | 1,05 | 0,85 s | 0,40 s | 20 px | 8,0 s | si |
| ORACULO | 2 | 7 | 3 | 1,20 | 0,80 s | 0,38 s | 18 px | 7,0 s | si |

### 7.3 Por que en VIGIA ahora si sera un laser de verdad

Con el planificador corregido (1.1) y el intervalo real de 7,5 s, la calibracion de
VIGIA ocurre **5-6 veces** en una pelea de 40 s, no una. Ademas se convierte en su
firma, con lo que el aviso de nombre de ataque ("CALIBRACION - LEE LAS LINEAS")
aparece junto al resto de su identidad, y el ojo deja de ser un jefe de un solo
disparo.

---

## 8. Generacion de enemigos

El jugador no se quejo de los enemigos, pero el plan de dificultades exige que la
generacion no sea el motor de la dificultad.

- `spawn` de CONTENCION es **mas generoso** que el NORMAL actual (1,12) y el de CERCO
  es 0,88: el nucleo del reto son los jefes, no la oleada.
- `threatMult` sigue en 1 para las tres: la cantidad de enemigos en pantalla no cambia
  con la dificultad.
- La generacion mejora en **variedad**, no en cantidad: se garantiza que cada oleada
  tenga al menos un enemigo con funcion de servidor (Pólipo, Blindado) y nunca mas de
  dos del mismo tipo en la misma franja.
- La **velocidad de los enemigos** si escala (0,95 / 1,10 / 1,08) porque una evasion
  esquiva un enemigo lento no se siente como esquivar uno que te persigue.
- En Cero no hay cambio de generacion. Solo cambia lo que KRAKEN sabe de ti.

---

## 9. Plan de ejecucion

Cada tanda se juega antes de pasar a la siguiente. Nada se acumula sin validar.

### Tanda E1 - Correcciones de raiz (bloqueante)
1. Planificador de ataques: descontar todos, disparar el mas vencido, `minGap` 0,35 s.
2. Espiral como capa continua con canal propio.
3. `state.hazard` y techo de cobertura; bloqueo de firmas frente a haces de carril.
4. Atlas del guardian con filas reales y poses numericas; alternancia de ventanas
   corregida.
5. `volleyHit` compartido en la calibracion (un impacto por descarga).
6. Migracion de dificultades a `contencion` / `cerco` / `cero`.

**Criterio de salida:** VIGIA lanza 5-6 lasers por pelea; ESPIRAL muestra el nudo
inverso a mitad de combate; FORJA nunca deja la pantalla sin carril libre; el guardian
se dibuja correctamente y alterna ventanas.

### Tanda E2 - Velocidad y cadencia (comun a las tres dificultades)
1. `nodePressure` a 1,20 y velocidades base nuevas.
2. Intervalos x0,88, firma 7,2-11 s, `active` de haz a 0,42 s.
3. Rejuste de(minibosses: velocidades, intervals, patron de SINCRO.
4. Misiles de CARRONERO y su variante rapida heredada por CANCERBERO.
5. Telegrafia minima por tipo de peligro (4.4) como comprobacion en codigo.

**Criterio de salida:** la esquiva exige reaccion real; ningun ataque es esquivable
por berhenti; el patron de SINCRO obliga a mirar el hueco.

### Tanda E3 - Reestructuracion de dificultades
1. `NK.DIFFICULTIES` con `contencion`, `cerco`, `cero`.
2. Migracion de guardado y de records.
3. Textos del menu y del Codice.
4. `DIFF_ORDER` y selector.

**Criterio de salida:** no quedan cuatro modos casi iguales; el jugador nuevo entra
en CONTENCION sin penalizacion; quien venia de DIFICIL reconoce el reto en CERCO.

### Tanda E4 - Protocolo Cero: KRAKEN RELEE
1. Etiquetado de la fuente de dano en `damagePlayer()`.
2. `data.deaths` en el guardado: registro por Nodo.
3. Apertura de pelea con el patron que te mato.
4. Habito leido: registro de direccion de evasion y desvio de un disparo por ciclo.
5. Muestra testigo en el Codice, desbloqueada al vencer en Cero.
6. Reapertura de la primera muerte registrada.

**Criterio de salida:** dos partidas seguidas en Cero se sienten distintas; el
registro de muerte es util y visible; el modo sigue siendo mas dificil que CERCO sin
depender de la densidad de enemigos.

### Tanda E5 - Rework individual de jefes
Aplicar la tabla de la seccion 5, uno a uno, jugando cada pelea en las tres
dificultades. Prioridad: VIGIA (firma de calibracion), FORJA (dique de 2 carriles),
ESPIRAL (nudo como firma), CARRONERO (misiles), ORACULO (ramas), GEMINIS (5 lineas),
TALADRO (escoria densa), COLMENA (quistes), CANCERBERO (misiles rapidos), LEVIATAN
(cierre de tentaculos).

---

## 10. Riesgos

- **El techo de cobertura puede volver pasivos a los jefes.** Se mide: si un
  jefe pasa mas de 3 s sin atacar, se reduce su `minGap`.
- **La velocidad global de proyectiles puede romper los minijefes**, que comparten
  `state.diff.bullet`. Se ajustan por separado.
- **El patron de SINCRO con 11 proyectiles en linea** puede ser ilegible en
  pantallas pequenas. Se prueba a 480 px de ancho; si no se lee, baja a 9.
- **Cero con KRAKEN RELEE puede volverse injusto** si el patron registrado resulta
  impredecible. El registro solo se usa si el jugador ya lo vio morir por el; nunca
  se registra un patron desconocido.
- **La migracion de dificultades** puede confundir a quien ya jugaba. Se conserva el
  nombre de la tecla antigua en una marca de guardado (`legacyDiff`) para poder
  mostrar en el Archivo de que modo venia.
- **El cambio de ritmo de los minijefes** altera el balance de chatarra, porque
  mueren antes o despues. Se revisa el tiempo de guardia de cada uno tras E2.

---

## 11. Decisiones que este plan cierra

- Se eliminan FACIL y NORMAL como modos separados. Quedan **CONTENCION**, **CERCO** y
  **PROTOCOLO CERO**.
- La generacion de enemigos **no** es el motor de la dificultad. La velocidad de
  proyectiles y la densidad de ataques de jefe si lo son, y aplican igual en las tres.
- Protocolo Cero se reconstruye sobre **KRAKEN RELEE**: la camara conserva la
  telemetria de tus muertes y las usa contra ti. Misma generacion de enemigos, mas
  informacion para el organo.
- El laser de calibracion se convierte en un **sistema de parametros por jefe**, con
  un unico impacto por descarga, marca previa de 0,18 s y prohibicion de solaparse
  con los haces de carril.
- El techo de cobertura (`state.hazard`) es la garantia tecnica de que **siempre**
  hay una salida. Ningun ataque puede cerrar la pantalla por completo.
- CANCERBERO, ORACULO y LEVIATAN se conservan tal cual: el jugador los considera
  correctos y no se tocan mas alla de las mejoras comunes de velocidad.
- COLMENA se conserva con el Panal de espera, que el jugador aprobo como el mejor
  de los ataques nuevos.
- La relectura de muertes es la base de la futura **Muestra testigo**: el dato que
  Cero necesita ya es el dato que el Codice mostrara.

---

## 12. Lo que este plan NO incluye

- No se anaden Nodos 11 ni 12.
- No se anaden enemigos nuevos al bestiario de siete.
- No se tocan las tres naves nuevas ni los veinte poderes existentes.
- No se implementa todavia la Muestra testigo como funcion de forense posterior a la
  muerte; aqui solo se prepara el dato que necesita.
- No se toca el sistema de rescates, la meta-progresion del Taller ni los finales
  existentes.
