# Plan: HUD, musica, fondo animado y ampliacion del mapa

Documento de trabajo. Complementa `docs/PLAN_REBALANCE_Y_DIFICULTADES.md`.

---

## 1. Lo que ya esta implementado

### T1 - Velocidad, relectura de Cero y HUD

- **Proyectiles de jefe**: `nodePressure` de 1,12 a **1,55**. Un disparo dirigido del
  Nodo 5 pasa de unos 280 a **386 px/s**: cruza la arena en menos de un segundo.
- **Estelas**: todo proyectil que va a mas de 300 px/s deja una linea de color
  detras. Un proyectil rapido se lee como una amenaza, no como un punto.
- **KRAKEN RELEE (cierre)**: en Protocolo Cero, cuando el jefe entra en el ultimo
  tramo de vida, recupera el patron que ya te mato y lo anade a su repertorio.
  No es mas vida: es **mas informacion**. Banner: `KRAKEN RELEE - <CAUSA>`.
- **HUD**:
  - Contador de tiempo de incursion (`mm:ss`) junto al ciclo.
  - Esquina superior derecha unificada: AUDIO y PAUSA ya no se pisan.
  - Chips de potenciador de 9 px a **11 px**, con fondo mas opaco y sombra.
  - Carteles de 11 px a **15 px** con borde y sombra propios.
  - Avisos (toasts) de 12 px a **14 px**.
- **Regla de tamano**: en pantallas de menos de 860 px la esquina baja a la derecha
  y el HUD reorganiza sus tarjetas en dos filas, para que no se pisen.

### T2 - Musica, portada y fondo

- **Musica original sintetizada** con Web Audio. No hay archivos, no hay licencias,
  no hay descargas: cuatro temas compuestos con osciladores y filtros.
  - `portada`: drone grave en La menor, 54 bpm. El abismo antes de entrar.
  - `hangar`: La menor con quinta adicionada, 76 bpm. La flota esperando.
  - `combate`: Mi menor con pulso de corchea, 134 bpm.
  - `jefe`: Do menor con octava sucia y pulso sin parar, 150 bpm.
  - El tema cambia solo: portada -> hangar -> combate -> jefe -> combate -> portada.
  - Los navegadores exigen un gesto previo: el audio se desbloquea con el primer
    clic o tecla, y respeta el silencio del sistema.
- **Portada animada**: la imagen ya no es plana. Zoom lento (26 s), lineas de
  barrido y un barrido de senal que cruza el vinete. Con
  `prefers-reduced-motion` todo se detiene, como debe ser.
- **Fondo de la quinta camara**: un **cometa** cruza el campo cada 24 s. Va por
  detras de la camara y deja una estela de hueso a coral. Es la senal de otro
  sector pasando por el hueco de terraformacion.

---

## 2. Diagnostico de la dificultad (honesto)

> "Me lo pase sin ninguna dificultad en la maxima dificultad"

La velocidad era una parte, pero no era la causa. Las tres causas reales:

1. **Municion**: el jugador tiene 3 vidas, 2 escudos, 2,3 s de evasion y un
   rescate por 1000 de chatarra. Con eso, un jefe de 10 patrones no es un
   examen: es un trámite. Se corrige con la relectura de Cero y con menos
   margen de error, no solo con balas mas rapidas.
2. **Densidad**: los jefes disparaban 2 patrones por fase, muy espaciados. Con
   el planificador corregido (tanda E1) ya no se comen el turno, pero siguen
   siendo pocos por segundo.
3. **Lectura**: a velocidad alta, un proyectil de 5 px es ilegible. Las estelas
   lo arreglan: ahora se ve **hacia donde va**.

Lo que **no** conviene: subir la vida de los jefes. Con la cadencia y la
relectura de Cero ya tiene, un jefe-esponja solo alarga la pelea.

---

## 3. Tranche pendiente: el mapa mas grande

### 3.1 El problema tecnico

Hoy `state.W` y `state.H` son **la ventana del navegador**. El mapa *es* la
pantalla, asi que no hay "mas espacio" posible sin una camara.

### 3.2 La propuesta: camara horizontal, alto intacto

> Anadir **50 % de ancho** de mundo, dejando el alto igual.

| | Hoy | Propuesto |
|---|---|---|
| Ancho de mundo | `ventana` | `ventana x 1,5` |
| Alto de mundo | `ventana` | `ventana` (igual) |
| Encuadre | fijo | la camara sigue al jugador en horizontal |

Por que **solo horizontal**:

- El encuadre vertical de un bullet hell es sagrado: jefe arriba, jugador abajo.
  Tocar el alto es donde se rompen las peleas.
- El ancho es donde el jugador realmente necesita espacio: los carriles, los
  anillos y los abanicos se abren en horizontal.
- Los jefes aprovechan el espacio **solos**: su amplitud de movimiento ya es
  `state.W * move.amp`, asi que con el mundo mas ancho barren mas carril.

### 3.3 Como se implementa

1. `state.W = window.innerWidth * 1,5` y `state.viewW = window.innerWidth`.
   `state.H` y `state.viewH` no cambian.
2. El lienzo de escena se dimensiona a `viewW x viewH` (sigue siendo la ventana).
3. La transformacion de dibujo pasa a
   `setTransform(viewW / state.W, 0, 0, viewH / state.H, -camX, 0)`:
   el motor ya separa mundo y vista, solo hay que sumar el desplazamiento.
4. Camara: `camX = clamp(player.x - viewW / 2, 0, state.W - viewW)`, con suavizado
   para que no se pegue al jugador como una lauda.
5. La generacion de enemigos deja de usar el ancho completo: las criaturas
   aparecen en el borde visible o un poco fuera, nunca en la mitad del mapa.

### 3.4 Lo que hay que vigilar

- Los enemigos que aparecen fuera de la vista deben entrar desde el borde.
- Los avisos de carril (`KRAKEN CIERRA - SALIDA`) miden carriles sobre el ancho
  de mundo: hay que recalcular la rotulacion con la camara aplicada.
- El fondo (estrellas, cometa, paredes de la camara) se dibuja en coordenadas de
  mundo, asi que se desplaza con la camara: eso es exactamente lo que se quiere.
- El HUD es DOM: no se mueve con la camara. Correcto.

### 3.5 Por que no lo aplico sin que lo veas

Es el cambio mas invasivo del proyecto: toca el render, la camara, la generacion y
la colision de los avisos. Si algo se rompe, se rompe en todas las peleas a la
vez. Lo hago en una rama con pruebas en navegador antes de mezclarlo, o en la
tranche siguiente con validacion paso a paso.

---

## 4. Orden de trabajo restante

1. **Validar T1 y T2** en navegador: velocidad, HUD, musica, portada, cometa.
2. **Ajustar numeros** si la musica o el ritmo molestan: `nodePressure`,
   `BOSS_INTERVAL_SCALE`, los BPM de `MUSIC_SCENES` y los volumenes de las voces.
3. **Camara horizontal** (mapa +50 % de ancho) en rama propia.
4. **Recalibrar** los diez Nodos con el espacio nuevo: los anillos y los abanicos
   cubren mas carril, asi que el techo de cobertura (`state.hazard`) tiene que
   revisar su corridor minimo de 110 px.
5. **Calibracion final**: tres incursiones (CONTENCION, CERCO, CERO) y ajuste de
   numeros.
6. **Los finales** con la Muestra testigo ya integrada.
