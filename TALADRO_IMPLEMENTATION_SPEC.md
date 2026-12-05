# FASE 11 - ESPECIFICACION TECNICA DEFINITIVA DE TALADRO (NODO 3)

Proyecto: Eco - Protocolo Kraken. Rama: `feature/colmena-redesign`. Fecha: 2026-11-25.
SOLO DISENO. No se modifico codigo, no se implemento M1/M2, no se toco la economia,
no se cambio `SAVE_VERSION`, no se regenero la compilacion, no se hicieron commits.

Mecanicas autorizadas: **M1 Cicatriz Termica (`beam_scar`)** y **M2 Escoria
Fracturable (`slag_core`)**. Quedan fuera M3 y cualquier otra mecanica nueva.

---

## 1. INSPECCION DEL MOTOR REAL (evidencia)

| Funcion / dato | Ubicacion | Comportamiento comprobado |
|---|---|---|
| `fireBeam(spec)` | `js/bosses.js:1038-1055` | Calcula `x`, `width` (default 52), exige `hazardAllowsStrip`, `charge >= 0.85`, `active`, `sweep`; llama a `spawnBossBeam` y `hazardClaimStrip(center, half, charge+active)`. |
| `spawnBossBeam` | `js/entities.js:2314-2328` | Crea `{x,width,charge,active,sweep,time,life,hit:false}`; `life = charge+active+0.05`. |
| `updateBossBeams` | `js/entities.js:2356-2369` | Daño solo entre `charge` y `charge+active`; mueve `x` con `sweep*dt` mientras dispara; comprueba `abs(player.x-beam.x) < width/2 + hitRadius()*0.6`. **No deja rastro tras el haz.** |
| `hazardClaimStrip` | `js/entities.js:2600-2602` | Registra `{center, halfWidth, until: state.time+duration}` en `state.hazard.strips`. |
| `hazardAllowsStrip` | `js/entities.js:2653-2672` | Simula franjas + carriles ocupados y exige corredor libre `>= hazardCorridor()` = **110 px** (`js/entities.js:2582`). No comprueba dónde está el jugador. |
| `hazardPrune` | `js/entities.js:2588-2592` | Filtra por `until > state.time`: el temporizador ya es compartido por registro y render. |
| `fireSlag(spec)` | `js/bosses.js:1398-1417` | Crea 9 rocas con `{x,y,vx,vy,r,splitTimer:1.1,split:false,color}`; cae y se divide en 4 balas `tag:'esquirla'`. |
| `updateBossRocks` | `js/entities.js:2438-2459` | Mueve rocas, a los 1.1 s crea 4 balas de 150 px/s en 4 direcciones, las quita al salir de pantalla. **No hay colision con balas del jugador ni con drones.** |
| `updateBossCysts` | `js/entities.js:2403-2436` | Referencia de patrón destructible: bucle sobre `state.bullets`, distancia `(r+bullet.r)`, consume la bala y hace `burst`. |
| Colisiones de balas del jugador | `js/entities.js:2109-2222` | Jefe en 2157-2166; minijefe con `pierce` en 2168-2173; enemigos y `hitTargets`/`pierce` en 2176-2218. No existe rama `bossRocks`. |
| Drones / rafaga | `js/entities.js:489-539`, `364-388` | Dron dispara balas `damage:10` cada 0.34/0.52 s; QUASAR `pierce=40`, `siege=true`; `hitTargets` evita reimpactos. |
| Orden del tick | `js/director.js:1179-1189`; `js/entities.js:2735-2750`, `2859` | `updateBullets` corre ANTES de `updateEffects` -> `updateBeams` -> `updateBossRocks`. Esto define el orden de colisiones y deterioro por franja. |
| Cadencia de jefe | `js/bosses.js:16`, `2097`, `2106`, `2117` | `BOSS_INTERVAL_SCALE=0.88`; timers avanzan `sdt*1.2*0.90` en nodos <6; el intervalo efectivo de un ataque es `interval*0.88/(1.2*0.90)` = `interval*0.815`. |
| TALADRO | `js/config.js:1262-1282` | `hp=1900`, `phases=2`, `move.pattern='lane'`, 3 ataques por fase (beam/aimed/slag y beam/ring/slag). |
| Limpieza | `js/bosses.js:730-738` (`advancePhase`), `762-779` (`beginDeath`), `js/director.js:496-507` (`clearRecitalHazards`), `175-184` (reset), `1060-1066` (rescate), `js/bosses.js:638-640` (spawn) | Hoy se vacían `bossBeams`, `bossCysts`, `bossRocks`, `hazard`, etc. No existe una lista de cicatrices. |
| Replay | `js/bosses.js:130-157`, `468-484` | `replaySpecFor('haz')` genera un beam; `'esquirla'` genera slag; un origen `'cicatriz'` caería en `default` (ring). |
| Cargador / helper | `js/interface.js:25-105`, `121-128`, `718-...`, `3459-3462` | `SPRITE_FILES` + cache `SPRITE_ATLASES`; `UNIVERSAL_ATLAS_GRIDS` declara 4x4 y 4x2; `drawUniversalAtlasCell(c,key,col,row,x,y,size,alpha,rotation)` valida índices y dibuja 64x64 sin suavizado. |
| Dibujo actual | `js/interface.js:2201-2229` (haces), `2323-2335` (rocas como círculos), `2443+` (balas enemigas) | Puntos de inserción naturales para M1/M2 sin crear segundo renderizador. |

**Conclusión de la auditoría:** los atlas están registrados pero **no tienen consumidores
mecánicos**. M1 debe engancharse al final del haz y al registro de franjas; M2 debe
engancharse a `bossRocks` y a la rama de colisión de `updateBullets`. No hace falta
crear otro cargador ni otra imagen.

---

## 2. M1 - CICATRIZ TERMICA (`beam_scar`)

### 2.1 Representación

Una cicatriz es un objeto efímero en memoria de la incursión (NO en el guardado):

```
{ x, halfWidth, born, until = born + 2.4, hit = false, beamX, laneHint }
```

- `born` = instante en que termina la fase activa del haz (`beam.time >= charge+active`).
- **Un solo temporizador**: `age = state.time - born`, `progress = age/2.4`. Render,
  daño y limpieza leen el mismo `until`. `hazard.strips` se reclama con
  `until = tiempoDisparo + charge + active + 2.4`, de modo que `hazardPrune` y
  `hazardAllowsStrip` vean exactamente la misma franja que el sprite y el daño.
- Render: **mosaico de celdas de 64x64 sin estirar**. Se calcula
  `x0 = round(x-halfWidth)`; se colocan `ceil(2*halfWidth/64)` columnas de 64 px
  y `ceil(H/64)` filas de 64 px, con la última fila solapada en `H-64`. Se puede
  superponer un rectángulo translúcido de Canvas como base de contraste, pero el
  sprite nunca se escala para cubrir la pantalla.
- Etapas por `progress` (un sprite por etapa, sin mezclar diseños):

| rango | celda | atlas | col,row | alpha |
|---|---|---|---|---|
| 0.00-0.25 | `thermal_scar_hot` | `terrain-hazards` | 0,0 | 0.30 + pulso 0.05 |
| 0.25-0.50 | `thermal_scar_peak` | `terrain-hazards` | 1,0 | 0.42 |
| 0.50-0.79 | `thermal_scar_cooling` | `terrain-hazards` | 2,0 | 0.30 |
| 0.79-1.00 | `thermal_scar_fading` | `terrain-hazards` | 3,0 | 0.12 -> 0 |

- Origen: esquina superior izquierda de cada tesela; rotación 0; `size=64`.

### 2.2 Reglas de seguridad

1. `maxScars = 2`. Si ya hay dos, el nuevo `beam_scar` se cancela (o se convierte en
   beam sin cicatriz solo si quedan >2.4 s de margen; propuesta: cancelar para no
   introducir un cuarto estado).
2. Antes de disparar: `hazardAllowsStrip(center, half, charge+active+2.4)` debe
   devolver `true`. Además se propone `hazardAllowsStripAt(center, half, duration,
   playerX, minCorridor)`: el jugador debe estar dentro de un intervalo libre de
   `>= 110 px`; si no, **no aparece la cicatriz** ("no hay ruta de escape razonable").
3. Ancho effective limitado en pantallas estrechas:
   `halfWidth = min(width/2, |sweep|*active/2, (W - 110 - 48)/4)`.
   El `48` equivale a 2.5 anchos de la nave más ancha (TITAN, r=19). Con dos
   franjas queda un corredor `>= 110+48 = 158 px`.
4. La franja ganada por el haz con `sweep` sigue usando el cálculo actual
   (`fireBeam` 1049-1054): `center=(x+end)/2`, `half=max(width/2,|end-x|/2)`.
5. Daño: 1 contacto por cicatriz (`scar.hit` impide repeticiones), solo mientras
   `age` esté en `[0.05, 2.4]` y `abs(player.x-scar.x) < scar.halfWidth + r*0.6`.
   Se llama a `damagePlayer('cicatriz', {x,y})`. El escudo absorbe y rompe el sello
   igual que cualquier impacto (`js/entities.js:738-805`).

### 2.3 Secuencia

`t=0` aviso del haz (charge) -> `t=0.9` descarga 0.55 s con `fx-laser-hostile`
(existente) -> `t=1.45` nace la cicatriz (`thermal_scar_hot`) -> 0.6 s `peak` ->
0.79 s `cooling` -> 0.5 s `fading` -> `t=3.85` desaparece y se libera la franja.

### 2.4 Limpieza

Añadir `state.bossScars = []` (o el nombre que se acuerde) a los seis puntos de
limpieza listados en la sección 1, además de `hazardReset()`. Ningún campo nuevo
en `NK.save.data`; `SAVE_VERSION` queda intacto.

---

## 3. M2 - ESCORIA FRACTURABLE (`slag_core`)

### 3.1 Configuración propuesta

| Parámetro | Fase 1 | Fase 2 |
|---|---:|---:|
| Rocas por salva (`count`) | 6 | 8 |
| HP por roca | 3 | 4 |
| Temporizador de expiración | 6.0 s | 5.0 s |
| Daño por impacto (normalizado) | 1 | 1 |
| Esquirlas al destruir | 4 | 6 |
| Esquirlas al expirar | 4 | 4 |
| Velocidad de esquirla (destruir / expirar) | 170 / 140 px/s | 190 / 150 px/s |
| Daño de esquirla | 1 | 1 |
| Duración de esquirla | 2.6 s | 2.6 s |
| Radio de esquirla | 4 px | 4 px |
| Gracia antes de poder dañar | 0.18 s | 0.18 s |
| Máximo de rocas simultáneas | 6 | 8 |
| Máximo de esquirlas simultáneas | 24 | 24 |

### 3.2 Colisiones y armas

- Se añade una rama en `updateBullets` (antes del bloque de minijefe) que comprueba
  `bossRocks` con `(r + bullet.r)^2`, igual que `updateBossCysts:2410-2418`.
- **Normalización**: cualquier proyectil del jugador (VEGA, TITAN, ESPECTRO,
  AURORA, QUASAR, NOVA, dron, misil de NOVA, cadena) hace **1 punto** a la roca,
  independientemente de su `damage` de jefe. Así ninguna nave la rompe de un
  disparo y se conserva el equilibrio entre las seis.
- Perforantes: si `b.pierce > 0` se descuenta 1 y la bala continúa (salvo `siege`,
  que no descuenta, como ocurre con el minijefe en 2171). Se usa `hitTargets` para
  que una misma bala no golpee dos veces la misma roca.
- Drones: `ally:true` hace 1 punto y se consume; AURORA con dron permanente rompe
  una roca en 3-4 ráfagas, no al instante.
- Explosión de NOVA (`blast`): aplica 1 punto a cada roca dentro del radio, una
  sola vez por explosión. Sin divisiones recursivas: las esquirlas son balas
  enemigas normales y **nunca** generan nuevas rocas ni fragmentos.
- Al destruir: se elimina la roca, se hace `burst` y se lanzan las esquirlas en
  abanico hacia arriba y hacia los lados (nunca hacia el hueco recién abierto).
- Al expirar el temporizador: se elimina la roca y salen las esquirlas lentas, sin
  puntuación ni botín. Es una penalización por ignorarla, no una recompensa.

### 3.3 Oportunidad real de paso

- Las rocas se colocan en franjas de 2-3 con hueco `>= 110 px` entre grupos
  (`>= 132 px` si `W < 500`). Nunca dentro de 80 px del jugador ni solapando el
  corredor libre calculado por `hazardFreeCorridor()`.
- Al destruir una roca **desaparece por completo**; las esquirlas salen con 0.18 s
  de gracia y divergen del hueco, así que el carril queda practicable.
- Si el sistema está en el límite de esquirlas, se retiran las más antiguas.

### 3.4 Sprite y render

| Estado | celda | atlas | col,row |
|---|---|---|---|
| HP = max | `slag_block_intact` | `hazards-destructible` | 0,0 |
| HP = max-1 | `slag_block_cracked` | `hazards-destructible` | 1,0 |
| HP = 1 | `slag_block_critical` | `hazards-destructible` | 2,0 |
| Destrucción (0.2 s) | `slag_block_shattered` | `hazards-destructible` | 3,0 |

- Sustituye el círculo de `js/interface.js:2323-2335` por
  `drawUniversalAtlasCell(c, 'hazards-destructible', col, 0, r.x-32, r.y-32, 64, alpha, rot)`.
  Rotación lenta `rot = clamp(r.vx/900, -0.3, 0.3)`; escala fija 64 (sin estirar).
- Esquirlas (`tag:'esquirla'`) se dibujan en el bucle de `enemyBullets:2443+` con
  `bullets-fx` y `col = 0..3` según `shardStage` (`dark`, `ember`, `lance`, `magma`),
  `size = 28`, `rotation = atan2(vy,vx) + PI/2` para que `shard_lance` apunte al
  movimiento, `alpha = 1` hasta 0.6 s de vida y luego fade.

---

## 4. IDENTIDAD DE LAS FASES Y SECUENCIAS

Se conserva `move.pattern = 'lane'` (TALADRO llega a un borde, para y cruza;
`js/bosses.js:1875-1888`). No se copia `hive_windows` de COLMENA ni el doble
estado de VIGÍA.

**Fase 1 - PERFORACION Y APRENDIZAJE**
- `beam_scar`: delay 2.0, interval 4.0, charge 0.9, active 0.55, width 46, sweep +210,
  `scarDuration 2.4`. Intervalo real medido: **3.26 s**.
- `aimed`: delay 1.2, interval 1.8, count 3, spread 0.12, speed 258, tone 2 (se conserva).
- `slag_core`: delay 3.5, interval 10.0, count 6, hp 3, timer 6.0. Una sola tanda;
  la roca enseña que se puede romper.
- Ventana de ataque: el haz ocupa el 17 % del ciclo; la cicatriz persiste pero es
  estática y se lee. El jefe en modo `lane` se detiene 3.2 s en cada borde.

**Fase 2 - CAMARA DE PRESION COORDINADA**
- `beam_scar`: delay 1.4, interval 3.2, charge 0.85, active 0.6, width 58, sweep -240,
  `scarDuration 2.4`. Intervalo real: **2.61 s**, cobertura de haz 23 %.
- `ring`: delay 2.0, interval 3.0, count 10, speed 218, tone 2 (se conserva).
- `slag_core`: delay 3.0, interval 9.0, count 8, hp 4, timer 5.0. Se dispara 0.8 s
  después del aviso del haz: la cicatriz empuja al jugador hacia la escoria y la
  escoria debe romperse para conservar el corredor.
- Nunca dos cicatrices sobre el mismo corredor libre; la segunda se rechaza.

---

## 5. INTEGRACION GRAFICA (coordenadas verificadas)

Fuente: `docs/SPRITE_ATLAS_CELL_MANIFEST.md`. Todas las celdas son 64x64.

| Elemento | Atlas (`SPRITE_FILES`) | Celda | col,row | celda destino en el atlas |
|---|---|---|---|---|
| Cicatriz caliente | `terrain-hazards` | `thermal_scar_hot` | 0,0 | [0,0,64,64] |
| Cicatriz pico | `terrain-hazards` | `thermal_scar_peak` | 1,0 | [64,0,128,64] |
| Cicatriz enfría | `terrain-hazards` | `thermal_scar_cooling` | 2,0 | [128,0,192,64] |
| Cicatriz desvanece | `terrain-hazards` | `thermal_scar_fading` | 3,0 | [192,0,256,64] |
| Roca intacta | `hazards-destructible` | `slag_block_intact` | 0,0 | [0,0,64,64] |
| Roca agrietada | `hazards-destructible` | `slag_block_cracked` | 1,0 | [64,0,128,64] |
| Roca crítica | `hazards-destructible` | `slag_block_critical` | 2,0 | [128,0,192,64] |
| Roca rota | `hazards-destructible` | `slag_block_shattered` | 3,0 | [192,0,256,64] |
| Esquirla oscura | `bullets-fx` | `shard_dark` | 0,1 | [0,64,64,128] |
| Esquirla brasa | `bullets-fx` | `shard_ember` | 1,1 | [64,64,128,128] |
| Esquirla lanza | `bullets-fx` | `shard_lance` | 2,1 | [128,64,192,128] |
| Esquirla magma | `bullets-fx` | `shard_magma` | 3,1 | [192,64,256,128] |

Escalas: 64 para teselas y rocas, 28 para esquirlas. Rotación: 0 en cicatrices,
pequeña inclinación en rocas, alineada con la velocidad en esquirlas. Origen:
esquina superior izquierda en teselas; centro en rocas y esquirlas. No se crean
sprites individuales ni se registran imágenes duplicadas.

---

## 6. EQUILIBRIO Y SIMULACION

Comando ejecutado (sin escribir archivos): lectura de `js/config.js` en `vm` y cálculo
analítico con las stats reales y la cadencia real del motor.

Salida real:

```
TALADRO hp=1900 fases=2 move={"pattern":"lane","reach":1,"hold":3.2,"run":430,"vertical":5,"depth":"fondo"}
nave      dmg  cad   DPS  TTKbase TTKweak TTKfocus+weak  roca3/4
vega       10  0.15   66.7     28.5     16.3     16.3    1/1
titan      20  0.23   87.0     21.8     12.5     12.5    1/1
specter    10  0.12   83.3     22.8     13.0     13.0    1/1
aurora     11  0.15   73.3     25.9     14.8     14.8    1/1
quasar     30  0.27  111.1     17.1      9.8      6.5    1/1
nova       10  0.14   71.4     26.6     15.2     15.2    1/1
fase1 beam intervalo real=3.26s activo=0.55s cobertura=0.17 strip=115.5px cicatriz=2.4s ocupacion=0.74
  W=1280 corredor con 2 franjas=1049.0px (min 110) OK
  W=390 corredor con 2 franjas=159.0px (min 110) OK
fase2 beam intervalo real=2.61s activo=0.6s cobertura=0.23 strip=144.0px cicatriz=2.4s ocupacion=0.92
  W=1280 corredor con 2 franjas=992.0px (min 110) OK
  W=390 corredor con 2 franjas=102.0px (min 110) FALLA
```

Interpretación y decisiones derivadas:

- **TTK** (sin mejoras, sin `lastLife`, 100 % de aciertos): 17.1-28.5 s base;
  6.5-16.3 s con punto débil (y FOCO en QUASAR). Con dos fases y ventanas de
  movimiento, el encuentro queda en el rango 35-70 s, comparable a los otros jefes.
- El punto débil de TALADRO es pequeño: `radius .17 * 70 px = 11.9 px`
  (`js/bosses.js:36`, `557`, `859-879`). El TTK débil es un techo optimista, no un
  promedio; la simulación no modela precisión humana.
- **Roca 3/4 HP**: la columna `1/1` del cálculo refleja el `damage` bruto de las
  naves; por eso M2 normaliza el impacto a 1. Con la normalización, los tiempos
  para romper una roca son 0.45-0.60 s (VEGA/AURORA/NOVA), 0.36-0.48 s (ESPECTRO),
  0.69-0.92 s (TITAN) y 0.81-1.08 s (QUASAR).
- **Corredor**: el caso `W=390` en fase 2 falla con dos franjas de 144 px. Por eso
  la regla 3 de M1 limita `halfWidth` a `(W-110-48)/4` = 58 px en móvil
  (franja 116 px), dejando `>= 158 px` con dos cicatrices. `hazardAllowsStrip`
  sigue siendo el último filtro.
- Ocupación de carril: el haz activo ocupa 17 %/23 % del ciclo; la cicatriz está
  presente el 74 %/92 % del tiempo, pero es estática y se esquiva moviéndose en X.
  No bloquea el carril vertical completo.
- Esquirlas: 6 rocas x 4 = 24 como máximo en fase 1; 8 x 6 = 48 teóricos en fase 2,
  limitados a 24 simultáneas por el cap. Con 2.6 s de vida y 140-190 px/s recorren
  364-494 px: cruzan la pantalla sin quedarse quietas sobre el hueco.
- Impactos teóricos si el jugador no esquiva: hasta 1 por cicatriz (2.4 s) y 1 por
  haz, con invuln de 0.85 s / 1.2 s con escudo / 2.2 s al perder vida
  (`js/entities.js:738-812`). En 10 s: ~3 impactos de haz en fase 1 y ~4 en fase 2.
  Con la ruta de escape exigida, el objetivo de diseño es 0-1 impactos por fase.
- Supervivencia: NORMAL (3 vidas + 2 escudos) tolera varios errores; CERO (1 vida,
  1 escudo) y ABISMO (2 vidas, 2 escudos) convierten cada contacto en un evento
  crítico. La simulación no puede validar reacción humana ni `graze`.

**Limitaciones de la simulación:** es analítica, no ejecuta `update()`, no incluye
mejoras del Taller, sinergias, buffers, `lastLife`, multiplicadores de dificultad ni
`runMode`; asume 100 % de aciertos y corredores ideales. Sirve para dimensionar
parámetros, no para declarar equilibrio final. Requiere QA y prueba humana.

---

## 7. SEGURIDAD, LIMPIEZA Y COMPATIBILIDAD

Puntos donde añadir `state.bossScars = []` y `state.shardBursts` si se usara una
lista separada de esquirlas:

- `js/bosses.js:669-710` `setupPhase` (estado base de la fase).
- `js/bosses.js:712-754` `advancePhase` (lista de limpieza existente 730-738).
- `js/bosses.js:762-779` `beginDeath` (770-772).
- `js/bosses.js:638-640` `spawnBoss` (inicio de encuentro).
- `js/director.js:175-184` reinicio de incursión.
- `js/director.js:496-507` `clearRecitalHazards` (fin de movimiento de recital).
- `js/director.js:1060-1066` rescate.
- `js/entities.js:2584-2586` `hazardReset`.

Recitados: `beginRecitalMovement` (`js/bosses.js:1268-1290`) vacía `boss.attacks`
pero no los arreglos de peligro; por eso la limpieza debe estar en
`clearRecitalHazards`, no solo en el faseo.

Replay/guardado: `replaySpecFor('haz')` ya existe (`js/bosses.js:133-134`); si un
contacto con cicatriz se registra como `'cicatriz'`, conviene añadir un caso que
devuelva un `beam_scar` con `atX` y `scarDuration:2.4` para conservar la lectura,
o confirmar deliberadamente el `default` (ring). No se guarda ningún campo nuevo:
las cicatrices y rocas son estado efímero de la incursión; `SAVE_VERSION` no cambia.

Rendimiento: con 2 cicatrices se dibujan como máximo ~2 * 2 * ceil(H/64) ≈ 48
teselas de 64x64 por frame; 8 rocas + 24 esquirlas = 32 `drawImage` adicionales.
No se crean `Image` por celda, no hay `shadowBlur`, no se usa escalado suavizado.
En equipos modestos se puede reducir el mosaico a una columna de 64 px por
cicatriz con la franja de Canvas debajo, sin cambiar el daño.

---

## 8. CRITERIOS DE ACEPTACION PARA `tools/qa-taladro.js` (futuro)

El arnés debe cargar `js/rng.js`, `config.js`, `core.js`, `assets.js`, `entities.js`,
`bosses.js`, `director.js` e `interface.js` con el mismo patrón VM que
`tools/qa-colmena.js`, y comprobar:

1. **Colisión con cicatriz**: crear `beam_scar` con `x` sobre el jugador -> 1
   impacto, `scar.hit=true`, un segundo paso no vuelve a dañar; con escudo, se
   consume escudo y se rompe el sello.
2. **Expiración**: a `born+2.4` el objeto y su `hazard.strips` desaparecen; el
   sprite `fading` se dibuja solo antes de ese instante.
3. **Corredor seguro**: con dos cicatrices el mayor hueco es `>= 110 px` en
   `W=1280` y `>= 158 px` en `W=390`; un tercer intento es rechazado; si el jugador
   no tiene ruta de 110 px, no se crea la cicatriz.
4. **Roca destruida por el jugador**: 3 impactos normales (4 en fase 2) la eliminan;
   la bala normal se consume, la perforante decrementa `pierce`, `siege` no;
   el hueco queda libre y aparecen 4/6 esquirlas con 0.18 s de gracia.
5. **Roca fragmentada por temporizador**: a 6.0/5.0 s se elimina sin puntuación y
   salen 4 esquirlas lentas; las esquirlas no crear rocas nuevas (no recursión).
6. **Esquirlas y daño**: `r=4`, 1 punto de daño, 2.6 s de vida, cap 24; una
   esquirla no daña durante los primeros 0.18 s.
7. **Limpieza**: tras `advancePhase`, `beginDeath`, `clearRecitalHazards`,
   `resetRun` y `rescueRun`, `bossScars.length===0` y no hay franjas huérfanas.
8. **Seis naves**: con cada una de VEGA/TITAN/ESPECTRO/AURORA/QUASAR/NOVA, una
   roca se rompe con `ceil(hp)` impactos normalizados; el dron de AURORA y el
   `blast` de NOVA no la rompen de un golpe; QUASAR atraviesa y sigue dañando al
   jefe.
9. **Render**: `drawUniversalAtlasCell` recibe exactamente las doce claves y
   coordenadas de la sección 5; no se usa `fx-*` ni atlas de jefe; `imageSmoothingEnabled`
   queda `false` y `save/restore` balanceados; QA de píxeles comprueba que no hay
   estiramiento (celda 64x64) y que el sprite de roca coincide con su HP.
10. **Regresión**: `qa-colmena`, `qa-vigia`, `qa-boss-economy`, `qa-sprite-atlases`
    y `check-all` siguen en verde.

---

## 9. RIESGOS Y DECISIONES PENDIENTES DE REVISION

1. La cicatriz es estática en X; si el jugador se queda dentro, solo puede recibir
   un impacto por cicatriz. ¿Suficiente para que se lea como peligro?
2. Normalizar todo daño a 1 puede hacer que QUASAR y TITAN sientan que su cañón
   "no sirve" contra la escoria. Alternativa: HP 5/6 y daño `ceil(damage/10)`
   (TITAN 2, QUASAR 3) — cambia el equilibrio entre naves.
3. El tope de dos cicatrices con intervalo real 2.61 s en fase 2 implica que
   casi siempre habrá una cicatriz activa. Es intencional (identidad de TALADRO),
   pero debe comprobarse en juego real.
4. Los sprites de cicatriz son verticales (contenido 45x60 dentro de 64x64 dentro
   de la celda original 384x512). El mosaico deja huecos laterales; la franja de
   Canvas de contraste debe ser más estrecha que el daño para no engañar.
5. `replaySpecFor('cicatriz')` y el nombre exacto del array (`bossScars`) requieren
   confirmación antes de implementar.
6. La simulación no sustituye la prueba con las seis naves en los tres protocolos;
   especialmente CERO y ABISMO.

**DETENCION:** pendiente de revisión y aprobación del usuario. No se implementó
código ni se modificó archivo existente.
