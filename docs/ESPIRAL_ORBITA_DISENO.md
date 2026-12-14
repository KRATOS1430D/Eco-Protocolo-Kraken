# ESPIRAL - REDISENO "ORBITA PERSEGUIDA" (opcion C)

Fecha: 2026-12-14. Estado: propuesta de diseno, pendiente de aprobacion.
Alcance: solo ESPIRAL (Nodo 4) y su costura. No toca otros jefes, naves,
economia, guardado ni canon.

## 1. Problema

La costura viva actual (M4) esta implementada y pasa su arnes (26/26), pero la
prueba manual no llena: el canal es pasivo. La decision real se reduce a
"meterse en el pasillo y quedarse", y la fase 2 cambia numeros mas que la forma
de jugar. El feedback del usuario (2026-12-14):

- Falta identidad de espiral, ritmo, presion, decisiones reales y castigo.
- El momento mas flojo es "estar en el canal".
- Fantasia deseada: "yo rodeo la espiral".

## 2. Fantasia y bucle

ESPIRAL no deja un pasillo: gira un brazo de espiral con un hueco, y ese hueco
te persigue. Tu orbitas alrededor del nucleo para mantenerte dentro del hueco,
cruzas el eje para abrir la ventana de dano y cortas antes de que el hueco se
cierre sobre ti.

Bucle de 3 a 6 segundos:

1. El hueco gira y te busca: te mueves en arco para seguir dentro.
2. Cuando el hueco cruza el eje del organo, el EJE CENTRAL se expone.
3. Disparas (riesgo: quedarte quieto alimenta el cerco).
4. El borde se cierra: sales del centro para romper el cerco.
5. Vuelve a empezar con el giro invertido o mas rapido.

## 3. Modelo geometrico

Todo se calcula en angulo respecto al jefe, no en una franja vertical.

- Origen: centro del jefe `(bx, by)`.
- Angulo del jugador: `phi = atan2(px - bx, py - by)`.
  - `0` = justo debajo del jefe; positivo = derecha; negativo = izquierda.
  - Rango jugable real: aproximadamente `[-1.35, 1.35]` rad (+-77 grados) segun
    arena y posicion del jefe.
- Angulo de la costura: `theta`, con direccion `dir` (+1/-1).
- Semi-anchura angular: `delta` (radianes). Dentro: `|wrap(phi - theta)| <= delta`.
- El hueco es un sector: estas a salvo a cualquier distancia mientras el angulo
  caiga dentro. La distancia no exime; el angulo decide.

`wrap(a)` normaliza a `[-PI, PI]`. Sin historial: la costura es matematica pura,
lo que la hace determinista y testeable.

## 4. Persecucion

La costura gira y ademas te busca:

- Giro base: `omega0 * dir`.
- Direccion hacia ti: `steer = clamp(k * wrap(phi - theta), -maxSteer, maxSteer)`.
- Velocidad angular total: `omega = clamp(omega0 * dir + steer, -maxOmega, maxOmega)`.
- `theta += omega * dt`.

Consecuencia buscada: si acampas, la costura se centra en ti (te "atrapa"), y
entonces empieza el cerco.

## 5. Cerco (la presion)

- Si `|wrap(phi - theta)| < delta * 0.35` durante `T_LOCK` (0.9 s), suena aviso y
  el borde empieza a cerrarse: `delta` baja hasta `deltaMin` en `T_CLOSE` (1.2 s).
- Al cerrarse del todo emite una descarga corta dirigida y el cerco se reinicia.
- Salir del centro (ir al borde del sector o fuera de el) resetea el cerco y
  devuelve `delta` a su valor base en `T_REOPEN` (0.8 s).
- Aviso obligatorio: el borde late y las flechas apuntan hacia dentro antes de
  cerrar. `BOSS_MIN_TELL` se respeta.

Es la regla que castiga "estar en el canal": el centro ya no es refugio.

## 6. Ventana del EJE CENTRAL

- El nucleo se expone cuando `|theta| <= deltaCore` (la costura cruza el eje
  vertical del jefe) y el jugador esta dentro del sector.
- Fuera de esa ventana los disparos no danan el punto debil (el nucleo esta
  protegido por las placas).
- La ventana dura mientras el cruce se mantiene; con la persecucion en marcha el
  cruce ocurre de forma natural cuando te acercas al eje, y se corta cuando el
  cerco te obliga a salir.

Resultado: no es "aguantar dentro", es "llegar al eje, pegar, cortar".

## 7. Fases

- Fase 1 (100-50 %): un sector, giro lento, persecucion suave, cerco lento,
  ventana del nucleo generosa.
- Fase 2 (50-0 %) - CAZA INVERTIDA: el hueco vuelve a perseguirte con fuerza
  (persecucion 0.55, ganancia 1.8), el cerco llega en 0.45 s y `delta` base baja a
  0.24. El nudo inverso invierte `dir` con aviso. El borde cambia a rojo. El
  senuelo queda descartado (no se implemento).

### Patrones propios (2026-12-14)

- **BARRIDO** (`seam_sweep`): el hueco corre el arco al maximo sin escuchar al piloto; hay que seguirlo. En fase 1 y 2.
- **ANILLO PARTIDO** (`split_ring`): anillo de balas con un hueco alineado a la costura; fuera del hueco no hay salida, asi que la costura pasa de refugio a obligatoria. En fase 2.

## 8. Dificultades

Los parametros escalan con la dificultad existente (`state.diff`), sin reglas
nuevas por modo:

- CONTENCION: persecucion al 80 %, cerco lento.
- CERCO: base.
- CERO: base + lo que ya aplica CERO (RELEE, etc.); sin cambios de regla.
- ABISMO: la presion extra que ya aplica ABISMO (cadencia x1.14, segunda lectura).

No se anade chatarra ni recompensa por usar la orbita: la recompensa es dano y
supervivencia.

## 9. Justicia y legibilidad

- Invariante de justicia (testeable): la velocidad tangencial exigida en el radio
  tipico debe ser menor que la velocidad de la nave mas lenta. Con `r ~ 400 px` y
  naves de 405-500 px/s, `maxOmega` no debe pasar de ~0.55 rad/s (sin FOCO).
- Nunca el sector puede estar fuera del arco jugable.
- El hueco se dibuja con dos brazos de espiral y borde solido; el nucleo brilla
  solo cuando esta expuesto.
- Flechas en los bordes muestran la direccion real de giro (no un flag aparte).
- El cerco tiene latido y aviso previo; el cierre nunca es instantaneo.

## 10. Naves y poderes

- TITAN (radio grande): la colision usa el centro de la nave, como hoy.
- QUASAR (perforante): el punto debil ya tiene sus reglas; no se cambian stats.
- No se tocan velocidades, radios ni poderes de las seis naves.

## 11. Limpieza, replay y guardado

- Limpieza en fase, muerte, reset, recital y rescate como hoy (`spiralSeam`).
- Causa de muerte `'costura'` con caso explicito en `replaySpecFor`.
- No se toca `SAVE_VERSION` ni ninguna clave de guardado.

## 12. Impacto en codigo (estimado)

- `js/bosses.js`: bloque de costura (geometria, persecucion, cerco, ventana,
  emision de cortinas en brazos, reverse y narrow subordinados al nuevo estado,
  hitTest, limpieza, exports).
- `js/interface.js`: `drawSpiralSeam` nuevo (brazos, borde, flechas, latido).
- `js/entities.js`: `hazardReset` ya limpia `spiralSeam`; revisar sin cambios.
- `tools/qa-espiral.js`: reescritura del arnes.
- `js/config.js`: solo si hace falta un dato de dificultad; preferible no tocarlo.

## 13. Constantes iniciales (calibradas el 2026-12-14 tras la primera prueba)

La primera version se sintio "lenta y pasiva" (10 % de mejora). Se subio el giro,
se bajo la persecucion (ahora el hueco se aleja y lo persigues tu), se estrecho el
sector y se acorto el cerco.

| Constante | Valor | Nota |
|---|---|---|
| `delta` base fase 1 | 0.30 rad (~17 grados) | exigente pero legible |
| `delta` base fase 2 | 0.24 rad | mas estrecho |
| `delta` minimo del cerco | 0.12 rad | nunca impasable |
| `omega0` | 0.55 rad/s | giro base alto |
| `maxSteer` | 0.12 rad/s | persecucion debil |
| `maxSteer` fase 2 | 0.55 rad/s | caza invertida |
| `k` fase 2 | 1.8 1/s | persecucion fuerte |
| `T_LOCK` fase 2 | 0.45 s | cerco acelerado |
| `maxOmega` | 0.70 rad/s | techo de justicia |
| `k` (ganancia) | 1.2 1/s | suavidad |
| `T_LOCK` | 0.7 s | aviso antes del cierre |
| `T_CLOSE` | 0.9 s | cierre |
| `T_REOPEN` | 0.7 s | recuperacion |
| `deltaCore` | 0.14 rad | ventana de dano |
| descarga del cerco | 5 balas en abanico | dirigida al piloto |
| `dir` inverso (fase 2) | cada 6-8 s con aviso | nudo inverso |

## 14. Plan de pruebas (qa-espiral nuevo)

1. Geometria: `phi` y `wrap` correctos en los cuatro cuadrantes; el sector es
   simetrico y no hay saltos en +-PI.
2. Persecucion: desde cualquier angulo, `theta` converge a `phi` y nunca supera
   `maxOmega`.
3. Justicia: para N angulos y radios tipicos, la velocidad tangencial exigida es
   menor que la de TITAN; siempre existe camino seguro.
4. Cerco: quedarse en el centro dispara el cierre tras `T_LOCK`; salir lo resetea;
   `delta` nunca baja de `deltaMin`.
5. Ventana: solo hay dano al nucleo con `|theta| <= deltaCore` y jugador dentro.
6. Fase 2: inversiones de `dir` con aviso y sin teletransporte de la costura.
7. Limpieza: muerte, fase, reset y rescate dejan `spiralSeam` limpio.
8. Determinismo: misma semilla y mismas entradas, mismos angulos.
9. Rendimiento: sin asignaciones por frame en el dibujo de la costura.
10. Regresion: `check-all` 4/4 y el resto de arneses intactos.

## 15. Fuera de alcance

Otros jefes, naves, economia, records, guardado, HTML autonomo, meseta de
dificultades, multijugador.

## 16. Riesgos y preguntas abiertas

1. La persecucion puede volver la pelea impredecible: por eso el techo
   `maxOmega` y el aviso del cerco.
2. La ventana del nucleo puede quedar demasiado corta en ABISMO; se calibra con
   prueba manual.
3. Si el cerco castiga demasiado, la pelea se vuelve frustrante; parametros en la
   tabla 13.
4. Pregunta abierta para la prueba: el cerco cierra con descarga de dano o solo
   cierra la ventana? Propuesta: primero solo cierra la ventana; si no se nota,
   anadir la descarga.
5. El senuelo de fase 2 queda condicionado a que se lea en la prueba.

## 17. Criterios de aceptacion

- Puedes describir la pelea en una frase: "ESPIRAL te persigue con su hueco; te
  mueves en orbita, pegas en el eje y cortas antes de que te cierre".
- El canal ya no es refugio: el cerco obliga a moverse.
- Se prueba con las seis naves sin injusticias.
- `qa-espiral` cubre los 10 grupos de la seccion 14.
- Prueba manual del usuario aprobada antes de cerrar el paso.
