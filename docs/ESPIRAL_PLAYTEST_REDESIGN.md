# FASE 12.2 - REEVALUACION DE ESPIRAL TRAS LA PRUEBA MANUAL

Fecha: 2026-11-26. Rama: `feature/colmena-redesign`.
Fase exclusivamente de investigacion y diseno: **no se modifico codigo**, no se
cambiaron configuraciones, no se generaron sprites ni compilaciones, sin commits.

El criterio principal es la retroalimentacion del jugador: no entendio la
mecanica, vio la espiral de siempre algo mas rapida, percibio un elemento con
flechas pero no interactivo, y no sintio decisiones nuevas. **No se intenta
defender la implementacion porque los QA pasen.** Las pruebas automaticas solo
demuestran que el codigo hace lo que se escribio, no que la experiencia sea buena.

No se realizo una prueba manual nueva en esta fase; solo se analiza el codigo y
la feedback recibida. Las conclusiones que requieren jugar se marcan como
**pendiente de validacion manual**.

---

## 1. DIAGNOSTICO DEL FRACASO DE M11

### 1.1 Que ve realmente el jugador

| Elemento | Codigo | Lo que aparece en pantalla |
|---|---|---|
| Franja del corredor | `js/interface.js:743-751` | Rectangulo vertical con `alpha` 0,14 (0,26+-0,08 si hay aviso) y color `#78d8c2`. |
| Flechas | `js/interface.js:752-756` | Flechas de 48 px cada 128 px de altura, con la fila segun `g.direction > 0`. |
| Aviso | `js/interface.js:757-761` | Un reticle de 64 px en el centro de la pantalla cuando `warnTimer > 0`. |
| Proyectiles | `js/bosses.js:117-130`, `2190-2206` | La espiral sigue emitiendose; faltan las balas que caerian dentro de la franja. |

No hay ningun marcador de recompensa, ningun mensaje especifico del corredor y
ningun cambio en el punto debil cuando el jugador esta dentro. El unico texto
es el banner heredado de `NUDO INVERSO` y `CURVA CERRADA`
(`js/bosses.js:184-188`, `1595-1605`).

### 1.2 Que cambia en el campo de juego

Solo dos cosas comprobables en codigo:

1. La franja se desplaza lateralmente: `center = clamp(boss.x + sin(angle)*radio, ...)`
   (`js/bosses.js:67-84`).
2. Se omiten las balas cuyo punto de impacto previsto cae dentro de la franja
   (`corridorWouldContain`, `js/bosses.js:117-124`; aplicado en
   `addSpiralBullet` 126-130 y en `aimed` 1055).

No hay nuevos objetos, no hay danho distinto, no hay recompensa y no hay
interaccion con el `EJE CENTRAL` (`js/bosses.js:136`, `979-1000`).

### 1.3 Que debe hacer el jugador para aprovecharlo

**Nada activo.** Basta con permanecer dentro de la franja: las balas que caerian
alli no se emiten. No hay que disparar, no hay que cronometrar, no hay que
elegir entre dos opciones y no hay penalizacion por ignorarlo distinta de la
espiral normal. Esto explica directamente la sensacion de "elemento interesante
pero sin interaccion significativa".

### 1.4 Consecuencias de no seguirlo

Fuera de la franja, el jugador recibe la espiral habitual. Pero como se elimino
el `ring` de fase 2 (`js/config.js:1298-1302`) y solo queda `aimed` filtrado, la
densidad no aumenta: esquivar con el movimiento normal sigue siendo valido.
**Pendiente de validacion manual** confirmar que el jugador puede ignorar la
franja y sobrevivir igual.

### 1.5 Presion real para desplazarse

La franja oscila con `angle += speed*dt` (0,50 rad/s en fase 1, 0,78 en fase 2;
`js/bosses.js:41-46`, `95-113`), con `radio = max(120, H*0,42)` = 302 px a
H=720. El centro barre de lado a lado, pero no hay un temporizador que obligue
a estar en un sitio, ni una ventana que se cierre, ni una razon para perseguirla
mas que evitar balas que ya se pueden esquivar por otros medios.

### 1.6 Gira alrededor del eje o solo oscila

**Solo oscila lateralmente.** La implementacion usa `sin(angle)` para desplazar
una franja vertical (`js/bosses.js:70-74`). No hay una region polar, ni un
angulo de sector, ni una rotacion de la franja alrededor del cuerpo del jefe.
El nombre `moving_corridor` y las flechas sugieren un "giro", pero la geometria
es una traslacion horizontal. Esta es la causa visual de la confusion.

### 1.7 Las flechas no indican la direccion real

Defecto comprobado en codigo:

- La flecha elige su fila con `g.direction` (`js/interface.js:752`).
- El movimiento real del centro es `d/dt = cos(angle) * speed * radio`
  (`js/bosses.js:73-74`, `112`).

Cuando `cos(angle) < 0`, el centro se mueve hacia la izquierda aunque
`direction > 0`: la flecha senala hacia la derecha mientras la franja va a la
izquierda. Ademas, al terminar una inversion, `direction` cambia de golpe
(`js/bosses.js:102`) pero `speed` se acerca a su objetivo con una rampa
(`js/bosses.js:111`), por lo que durante unas decenas de frames la flecha
tampoco coincide con el movimiento. La flecha es decoracion desconectada, no
informacion util.

### 1.8 Comprension sin instrucciones

El jugador no pudo explicar la mecanica tras jugar, y el codigo no ofrece
senales que lo ayuden: no hay tooltip, no hay feedback al entrar/salir, no hay
recompensa, no hay cambio en el nucleus y el unico aviso es un reticle generico.
La feedback del jugador se considera prueba suficiente.

### 1.9 Diferencia real entre fases

Solo parametros numericos (`js/bosses.js:41-46`, `js/config.js:1292-1303`):

| | Fase 1 | Fase 2 |
|---|---:|---:|
| Velocidad del corredor | 0,50 rad/s | 0,78 rad/s |
| Ancho | 210 px | 168 px |
| Estrechamiento | 168 px | 122 px |
| `reverse_spiral` | cada ~11 s | cada ~10 s |
| `curva_cerrada` | no existe | cada ~14 s |
| Ataques | spiral + aimed + reverse | spiral + reverse + curva |

No aparece una nueva decision, una nueva relacion con el punto debil ni una
transformacion del espacio. Es la misma idea con numeros distintos.

### 1.10 Por que se siente como la espiral tradicional mas rapida

El canal continuo sigue emitiendo exactamente igual (`js/bosses.js:2190-2206`),
solo con `speed` incorporado en el angulo. La frecuencia apenas cambia:
`rate` de 0,50 a 0,42 (2,00 a 2,38 emisiones/s por brazo) y `speed` de 195 a 210
antes del multiplicador de nodo 1,55 (`js/bosses.js:1090-1096`). Al quitar el
`ring` se elimino la unica variacion que tenia la fase 2. El resultado es una
espiral continua, un aimed filtrado y dos modificadores invisibles: exactamente
lo que el jugador describio.

---

## 2. TRES PROBLEMAS SEPARADOS

### A. Problema visual

- Franja muy tenue (`alpha` 0,14, `js/interface.js:748`).
- Limites laterales no marcados con sprites; solo un rectangulo.
- Flechas con direccion incorrecta durante parte del ciclo (1.7).
- Reticle de aviso generico, sin indicar si viene inversion o estrechamiento
  de forma inequivoca (misma celda para ambos segun `warnType`, 757-760).
- Sin senal de "estas dentro / estos fuera".

### B. Problema mecanico

- Refugio pasivo: quedarse dentro basta (`corridorWouldContain`).
- Sin recompensa ofensiva: el punto debil no depende del corredor
  (`js/bosses.js:136`, `979-1000`).
- Sin castigo especifico por ignorarlo mas alla de la espiral normal.
- Sin eleccion entre dos opciones, sin timing y sin interaccion con las armas.

### C. Problema de ritmo

- Canal continuo identico al anterior (`2190-2206`).
- Phase 2 = mismos ataques con numeros mayores.
- Ring retirado sin sustituto experimental visible.
- Avisos de 0,8 s que no cambian la estructura del combate.

**Categoria dominante: B (mecanica), con A y C reforzandola.** Arreglar solo
las flechas o aumentar el contraste no resolveria la queja.

---

## 3. ESTADO ACTUAL DEL CODIGO (resumen para no repetir trabajo)

- `boss.corridor`: `js/bosses.js:48-65`.
- Geometria compartida: `js/bosses.js:67-84`, exportada en `2380`.
- Aviso y rampas: `js/bosses.js:86-113`.
- Filtro de balas: `js/bosses.js:117-130` y `1055`.
- Dibujo: `js/interface.js:743-761`, llamado desde el render en `~2240`.
- Configuracion: `js/config.js:1289-1304`.
- Limpieza: `bosses.js:827/879`, `director.js` (3 puntos), `entities.js:hazardReset`.
- Replay: `replaySpecFor('corredor')`, `js/bosses.js:~240`.
- QA: `tools/qa-espiral.js` (15/15) verifica que el codigo hace lo escrito, **no**
  que sea divertido.

No existe el mapa `COMBAT_MECHANICS_ROSTER_MAP.md`; la asignacion prevista de
M1-M14 a otros jefes no puede consultarse. Por eso las propuestas evitan
explicitamente las mecanicas ya identificadas con VIGIA, COLMENA y TALADRO en
`docs/ESPIRAL_DESIGN_AUDIT.md`, y senalan la suposicion cuando hace falta.

---

## 4. COMPARACION DE LAS 14 MECANICAS TRAS EL PLAYTEST

| ID | Mecanica | Veredicto tras la prueba | Razon |
|---|---|---|---|
| M1 | `beam_scar` | Descartada | Identidad de TALADRO; duplicaria zonas persistentes. |
| M2 | `slag_core` | Descartada | Identidad de TALADRO. |
| M3 | `core_interrupt` | Pospuesta por decision del usuario; util solo como apoyo | El punto debil actual ya existe (`bosses.js:136`); conviene probar primero la nueva mecanica principal. |
| M4 | `spiral_shear` | **Alta** | Puede convertir la espiral en una costura con valor ofensivo y defensivo; hoy no existe esa decision. |
| M5 | `magnet_overcharge` | Baja | CARRONERO (`startDrain`). |
| M6 | `twin_link` | Baja | GEMINIS (`twinOffsets`). |
| M7 | `forge_plates` | Baja | FORJA. |
| M8 | `mirror_echo_shot` | Media-baja | Riesgo de parecerse a VIGIA/ABISMO (lectura del jugador). |
| M9 | `pack_flank` | Baja | COLMENA. |
| M10 | `split_orb` | **Media-alta** | Puede hacer que el jugador *cree* el hueco disparando; hoy no existe esa accion. |
| M11 | `moving_corridor` | **Baja en su forma actual**; recuperable solo si se transforma | Fallo comprobado por el jugador; como refugio pasivo no genera decisiones. |
| M12 | `shield_relay` | Baja | Celdas H, identidad de placas/escudos ajena. |
| M13 | `habit_counter` | Media-baja apoyo | El sistema global ya existe; no debe ser la identidad principal. |
| M14 | `overheat_vent` | Baja | Termica de TALADRO/FORJA. |

No se selecciona una mecanica por su nombre: M4 se propone porque crea una
experiencia que no existe hoy; M10 se propone porque introduce una accion del
jugador, no un cambio de trayectoria.

---

## 5. TRES PROPUESTAS DE REDISENO

### Propuesta 1 - "La costura viva" (M4 `spiral_shear`)

**Identidad:** ESPIRAL no lanza una pared de balas: deja una **costura**
abierta que gira con la espiral. Esa costura es el unico lugar donde el jugador
esta a salvo *y* donde su disparo llega al nucleo.

- **Que hace el jefe:** emite dos brazos de espiral con una separacion angular
  visible; la costura se desplaza siguiendo el angulo real de emision.
- **Que ve el jugador:** un pasillo luminoso entre dos cortinas de balas, con
  marcas en los bordes y el nucleo brillando solo cuando la costura lo cruza.
- **Que aprende:** "no esquivo la espiral, me coloco en la costura y disparo".
- **Decision:** elegir la costura correcta y quedarse el tiempo justo para
  disparar antes de que se cierre.
- **Si se equivoca:** la costura se cierra sobre el; recibe el golpe de la
  espiral y pierde la ventana ofensiva.
- **Fase 1:** una costura ancha, giro lento, nucleo expuesto al cruzar.
- **Fase 2:** la costura se parte en dos que convergen; solo una lleva al nucleo;
  la otra es un senuelo. El jugador debe cambiar de costura.
- **Conserva:** espiral continua, nudo inverso (ahora invierte la costura),
  `curva_cerrada` (estrecha la costura), punto debil actual.
- **Sustituye:** la franja pasiva M11 y el aimed (o lo reduce a una bala).
- **Mecanicas:** M4 principal; M3 no hace falta (se usa el weakpoint actual).
- **Sprites:** `fx-telegraphs` (reticles, flechas, bloqueo), atlas del jefe. Sin
  sprites nuevos.
- **Dificultad tecnica:** media. Requiere derivar la costura del angulo de
  emision real, no de un rectangulo postizo.
- **Riesgos:** si la costura es demasiado ancha vuelve a ser pasiva; si es
  demasiado estrecha puede ser injusta en TITAN.

### Propuesta 2 - "El nudo que se desata" (M10 `split_orb`)

**Identidad:** ESPIRAL lanza orbes que viajan por curvas y **se dividen en
cruces** al llegar al centro de la pantalla. El jugador puede dispararlos antes
de que se dividan: al romperlos se abre un hueco real en la cortina.

- **Que hace el jefe:** emite orbes grandes en dos brazos; cada orbe se parte en
  cuatro fragmentos en un punto anunciado.
- **Que ve el jugador:** orbes cyan con estados `split_orb_base/charge/plus/cross`;
  una marca de destino antes de la division.
- **Que aprende:** "si disparo el orbe correcto, creo mi propio paso".
- **Decision:** priorizar que orbe romper y donde situarse tras la explosion.
- **Si se equivoca:** el orbe se divide y la zona se llena de fragmentos.
- **Fase 1:** un orbe por brazo, division lenta y hueco amplio.
- **Fase 2:** dos orbes desfasados y division escalonada; el jugador debe elegir
  cual romper primero.
- **Conserva:** espiral como fondo de baja densidad, nudo inverso.
- **Sustituye:** M11 pasivo y el aimed.
- **Mecanicas:** M10 principal; M4 opcional como forma de la curva, no separada.
- **Sprites:** `bullets-fx` fila 0 (`split_orb_*`) y fila 1 (`shard_*`), todos
  existentes y verificados en `docs/SPRITE_ATLAS_CELL_MANIFEST.md:65-72`.
- **Dificultad tecnica:** media-alta: requiere colision bala-jugador con orbes y
  estado de division sin recursion.
- **Riesgos:** puede parecerse a TALADRO si los orbes se vuelven "objetos
  destructibles"; debe ser una decision de proyectiles, no de terreno. Ademas
  M10 podria estar asignada a otro jefe en un mapa que no existe; requiere
  aprobacion.

### Propuesta 3 - "La apertura y el castigo" (M11 rehecha + M13 como apoyo)

**Identidad:** la franja deja de ser refugio: es una **apertura ofensiva** que
se cierra si el jugador no la usa. Estar dentro permite disparar al nucleo;
salir de ella hace que la espiral se cierre sobre la ultima posicion del jugador.

- **Que hace el jefe:** abre una compuerta angular; si el jugador no dispara
  durante la ventana, la compuerta se cierra y dispara un habito dirigido.
- **Que ve el jugador:** la compuerta se marca con `target_reticle_warn/lock`,
  el nucleo se ilumina, y el borde parpadea antes de cerrarse.
- **Que aprende:** "la apertura premia atacar, no esconderse".
- **Decision:** entrar, disparar, salir antes del cierre.
- **Si se equivoca:** recibe el disparo de habito en la direccion en la que
  suele esquivar.
- **Fase 1:** ventana larga, cierre lento, sin habito.
- **Fase 2:** ventana corta, cierre rapido y habito activo.
- **Conserva:** espiral, nudo inverso y curva cerrada como cierres de compuerta.
- **Sustituye:** el refugio pasivo actual.
- **Mecanicas:** M11 redefinida + M13 de apoyo; no M3.
- **Sprites:** `fx-telegraphs` y `boss-organs-fx` solo si se aprueba M3 mas
  adelante; sin sprites nuevos.
- **Dificultad tecnica:** media-alta por acoplar habitos globales y cierre.
- **Riesgos:** se parece a VIGIA (lectura/prediccion) y podria repetir la
  sensacion de "otro jefe que te lee".

---

## 6. COMPARACION DE PROPUESTAS

| Criterio | 1. Costura viva | 2. Orbes que se desatan | 3. Apertura y castigo |
|---|---|---|---|
| Identidad perceptible en segundos | Alta: pasillo entre balas | Alta: orbes que se parten | Media:仍需 entender la ventana |
| Decision real | Alta: elegir costura y disparar | Alta: elegir que orbe romper | Alta: entrar/disparar/salir |
| Riesgo y recompensa | Alta: supervivencia + dano | Alta: crear paso disparando | Media-alta |
| Evolucion de fase | Alta: costura simple -> dos costuras | Alta: division escalonada | Media |
| Diferenciacion de otros jefes | Alta | Media-alta (riesgo parecido a TALADRO) | Baja-media (riesgo parecido a VIGIA) |
| Recursos nuevos | No | No | No |
| Dificultad tecnica | Media | Media-alta | Media-alta |
| Riesgo principal | Costura demasiado pasiva/estrecha | Confusion con escoria | Repite lectura habit |

---

## 7. DISENO RECOMENDADO

**Recomendacion: Propuesta 1, "La costura viva" (M4 `spiral_shear`).**

Es superior a la M11 actual porque corrige exactamente las tres causas del
fracaso:

1. **Visual:** la costura es un hueco entre dos cortinas de balas, no una franja
   semitransparente; se ve por contraste, no por una capa decorativa.
2. **Mecanica:** estar en la costura permite *atacar* el nucleo; salir de ella
   no solo duele, sino que cierra la ventana de dano. El jugador tiene que
   decidir donde estar y cuando disparar.
3. **Ritmo:** la fase 2 no acelera la espiral: cambia la estructura al partir la
   costura en dos y exigir un cambio de lado.

M11 no se conserva como mecanica independiente: se disuelve dentro de M4. Si mas
adelante se quiere recuperar algo de M11, solo tendria sentido como la forma
geometrica de la costura, nunca como refugio pasivo.

M3 sigue pospuesta; el punto debil existente (`EJE CENTRAL`, `breakHits:4`) ya
proporciona la recompensa ofensiva sin crear una mecanica nueva.

---

## 8. SECUENCIA DE COMBATE DE 30-45 SEGUNDOS (desde el jugador)

**0-5 s.** ESPIRAL entra girando. No hay una franja tenue: ves dos cortinas de
balas cyan separadas por un pasillo claro que se desliza de izquierda a
derecha. El pasillo se acerca a ti. Entiendes, sin leer nada, que ahi hay sitio.

**5-12 s.** Te metes en el pasillo. Las balas no pasan por dentro. El nucleo del
jefe brilla cuando el pasillo cruza su eje; disparas y ves numeros de dano. Si
sales, el brillo se apaga. Aprendes: "el hueco sirve para pegar".

**12-18 s.** El borde del pasillo parpadea con una retícula; las flechas ahora
senalan hacia donde se movera de verdad. Cuentas hasta que el giro cambia y te
colocas en el lado nuevo. Si te quedas en el viejo, la cortina se cierra sobre
ti y recibes un impacto.

**18-25 s.** El jefe baja a media vida. No hay un simple "mas rapido": el
pasillo se parte en dos. Una costura es real y la otra es un senuelo: la real
tiene el borde solido y el nucleo responde a tus disparos; la falsa se deshace
en fragmentos. Tienes que elegir en menos de un segundo.

**25-34 s.** Las dos costuras convergen y vuelven a separarse. Cambias de lado
justo cuando se cruzan y consigues una rafaga larga de dano sobre el eje. El
nudo inverso invierte el giro de las costuras, y las flechas cambian con el
movimiento real, no con un flag desconectado.

**34-45 s.** Repite: lees el borde, eliges costura, disparas en la ventana,
sales antes del cierre. Al final de la secuencia podrias explicar la mecanica
con una frase: "ESPIRAL te deja un hueco entre sus brazos, pero solo puedes
herirlo mientras estas ahi".

---

## 9. NECESIDADES DE SPRITES

No se generan sprites. Recursos existentes y celdas exactas
(`docs/SPRITE_ATLAS_CELL_MANIFEST.md`):

| Uso | Atlas | Celda | col,row |
|---|---|---|---|
| Borde de costura / aviso | `fx-telegraphs` | `target_reticle_warn` / `target_reticle_lock` | 0,0 / 0,1 |
| Senuelo / cierre | `fx-telegraphs` | `habit_lock_warn` / `habit_lock_active` | 3,0 / 3,1 |
| Direccion real de giro | `fx-telegraphs` | `lane_arrow_right` / `lane_arrow_left` | 2,0 / 2,1 |
| Cizalla / fragmentos | `bullets-fx` | `shard_lance`, `shard_magma` | 2,1 / 3,1 |
| Nucleo expuesto | atlas del jefe | filas 1 y 2 de `boss-espiral.webp` | - |

Si se decide que el brillo del nucleo necesita un estado nuevo, se podria usar
`boss-organs-fx:core_interrupt_*` (0-3,0), **pero eso entraria en M3** y debe
aprobarse por separado.

---

## 10. RIESGOS TECNICOS

1. La costura debe derivarse del angulo real de emision (`boss.spiralAngle`)
   y de la posicion de las balas, no de un rectangulo dibujado despues.
2. No reutilizar `corridorWouldContain` como inmunidad: la solucion es no emitir
   dentro de la costura ni desviar las balas hacia ella.
3. `BOSS_MIN_TELL` no contempla los ataques de ESPIRAL
   (`js/bosses.js:21-31`); hay que registrar el nuevo evento de cizalla.
4. Temporizadores: `reverseWindow`, `curveClosed` y el antiguo `boss.corridor`
   deben desaparecer o quedar subordinados al nuevo estado; no puede haber dos
   fuentes de angulo.
5. Limpieza en fase, muerte, reset, recital y rescate; el codigo actual ya
   tiene los puntos (`bosses.js:827/879`, `director.js`, `entities.js`).
6. Replay: nueva causa de muerte, por ejemplo `'costura'`, con caso explicito
   en `replaySpecFor`; nunca `default` -> `ring`.
7. Seis naves: TITAN (radio 19) exige costura suficiente; QUASAR (piercing)
   podria ignorar el nucleo si no se controla; VEGA/ESPECTRO/AURORA/NOVA tienen
   ventanas de graze y disparo distintas. No se cambian sus stats.
8. Economia: no se concede chatarra extra por usar la costura; la recompensa es
   dano y supervivencia.
9. Rendimiento: la costura debe dibujarse con unas pocas celdas de 64 px, sin
   crear imagenes por frame.

---

## 11. PLAN DE IMPLEMENTACION POR ETAPAS (sin ejecutar)

1. **Contrato de costura:** estado unico derivado de `boss.spiralAngle`, con
   angulo, ancho y vida; QA geometrico antes de dibujar.
2. **Emision:** los brazos de espiral nacen a ambos lados de la costura; se
   elimina el filtro pasivo actual y el `aimed` se reduce o retira.
3. **Recompensa ofensiva:** el `EJE CENTRAL` solo es alcanzable cuando la
   costura cruza el eje; conservar `breakHits:4` y la reduction de brazos.
4. **Fase 2:** costura doble con senuelo, avisos con reticle y convergencia;
   mantener `reverse_spiral` y `curva_cerrada` como cierres de la costura.
5. **Limpieza y replay:** casos explicitos y QA; despues prueba manual.

---

## 12. CRITERIOS DE ACEPTACION DE LA PROXIMA PRUEBA MANUAL

La nueva version solo se considerara aceptada si, **sin leer instrucciones**:

1. El jugador puede decir, despues de 10-15 s, que ESPIRAL "deja un hueco
   entre sus brazos y solo puedes herirlo desde ahi".
2. Puede senalar el hueco y su direccion de movimiento sin dudar.
3. Se mueve deliberadamente para entrar en el hueco, no solo para esquivar.
4. Siente que disparar dentro del hueco es mejor que dispersar.
5. Al fase 2, identifica que hay dos costuras y elige una.
6. Puede explicar que cambio la segunda fase sin usar la palabra "mas rapido".
7. No describe la pelea como "la espiral de siempre con mas balas".
8. No aparecen situaciones inevitables ni quejas de falta de espacio/tiempo.
9. Las seis naves se sienten viables; TITAN y QUASAR no penalizados.
10. No se repite la sensacion de VIGIA, COLMENA o TALADRO.

Cualquier conclusion sobre 3, 4, 7, 8 y 9 queda **pendiente de validacion
manual** hasta que el usuario juegue la nueva version.

**DETENCION:** se espera aprobacion del diseno. No se implemento nada.
