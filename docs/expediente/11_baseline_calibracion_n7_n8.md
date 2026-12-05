# Baseline de calibracion: FORJA (Nodo 7) y CANCERBERO (Nodo 8)

**Proyecto:** Eco - Protocolo Kraken
**Repo:** `C:\dev\Kraken`
**Rama:** `feature/colmena-redesign`
**HEAD:** `acd54404838df47bfbc5b302b3a928c7ca6eebfe`
**Arbol de trabajo:** HEAD + cambios sin commitear (FORJA redisenado + CRISOL)
**Fecha:** 2026-12-03
**Uso:** linea base medida antes de tocar CANCERBERO. Es a la vez la primera calibracion de FORJA ya redisenado.

> Medicion hecha con el harness del proyecto (`tools/calibracion.js`), no a ojo.
> No se modifico ningun archivo de `js/` para producir este documento.

---

## 1. Como se midio

Servidor local y navegador integrado, sin tocar `dist/`:

```powershell
python -m http.server 8123 --bind 127.0.0.1
```

En la pagina (`http://127.0.0.1:8123/index.html`), `tools/calibracion.js` **no viene cargado por `index.html`**. Se inyecto a mano:

```js
const s = document.createElement('script');
s.src = '/tools/calibracion.js';
document.head.appendChild(s);
```

Y se ejecuto la llamada correcta (la del documento anterior, `solo: 'forja'`, no filtra por jefe: compara contra `spec.type` en `tools/calibracion.js:116`):

```js
NK.calibrar({ segundos: 5, jefes: [7, 8] })
```

Contexto real del navegador durante la corrida:

```text
W=1296 H=813 viewW=1296 viewH=813 camX=0
dpsPiloto=164
```

`medirPatron` (`tools/calibracion.js:18-92`) hace `startRun`, fija `nodeIndex`, hace `spawn()` del jefe, desactiva `entering`, deja **un solo ataque** activo y simula 5 s a 60 fps. Por eso cada fila mide un ataque aislado, no la fase completa.

---

## 2. Tabla cruda

`pico` = maximo de balas por celda de 32 px. `cobertura` = % de pantalla con balas en el peor marco. `denso` = segundos con 2 o mas balas por celda. `balas` = suma de balas visibles por frame (no proyectiles emitidos). `hueco` se comenta en la seccion 4.

### 2.1 FORJA (id 7) - vida 4589, ttK 27,9 s

| fase | ataque | pico | cobertura % | denso s | balas |
|---|---|---:|---:|---:|---:|
| 1 | ring | 2 | 3 | 0,9 | 6658 |
| 2 | aimed | 3 | 1 | 3,0 | 1682 |
| 3 | fan | 1 | 3 | 0,0 | 4580 |
| 4 | plate_wall | 0 | 0 | 0,0 | 0 |
| 5 | signal | 0 | 0 | 0,0 | 0 |
| 6 | beam | 0 | 0 | 0,0 | 0 |
| 7 | missiles | **4** | 1 | 2,1 | 2420 |
| 8 | minions | 3 | 2 | 2,6 | 2072 |
| 9 | plate_wall | 0 | 0 | 0,0 | 0 |
| 10 | signal | 0 | 0 | 0,0 | 0 |

### 2.2 CANCERBERO (id 8) - vida 5054, ttK 30,8 s

| fase | ataque | pico | cobertura % | denso s | balas |
|---|---|---:|---:|---:|---:|
| 1 | homing | 3 | 1 | **4,2** | 2085 |
| 2 | missiles | 3 | 1 | 2,9 | 1231 |
| 3 | aimed | 3 | 1 | 2,7 | 1221 |
| 4 | scent_mark | 0 | 0 | 0,0 | 0 |
| 5 | signal | 0 | 0 | 0,0 | 0 |
| 6 | minions | 1 | 0 | 0,0 | 427 |
| 7 | missiles | 3 | 1 | 2,8 | 1193 |
| 8 | ring | 3 | 5 | 1,3 | 9832 |
| 9 | scent_mark | 0 | 0 | 0,0 | 0 |
| 10 | signal | 0 | 0 | 0,0 | 0 |

Nota: la columna `fase` la rellena el harness contando filas por jefe (`tools/calibracion.js:119`), asi que numera 1-10 seguidas. En FORJA, 1-5 es la fase 1 y 6-10 la fase 2. Igual en CANCERBERO.

---

## 3. Comparacion de presion entre las dos fases

Ordenado por `denso` (segundos con 2+ balas por celda), que es la metrica de presion sostenida:

**FORJA**
- Fase 1: 3,0 (aimed) + 0,9 (ring) + 0,0 (fan) = **3,9 s** de los tres ataques de bala
- Fase 2: 2,6 (minions) + 2,1 (missiles) + 0,0 (beam) = **4,7 s**

**CANCERBERO (actual)**
- Fase 1: 4,2 (homing) + 2,9 (missiles) + 2,7 (aimed) = **9,8 s**
- Fase 2: 2,8 (missiles) + 1,3 (ring) + 0,0 (minions) = **4,1 s**

Dos lecturas utiles para la spec:

1. **El desequilibrio de CANCERBERO ya existe y es grande**: la fase 1 sostiene mas del doble de presion que la fase 2. La intuicion de la spec ("quitar `ring` puede dejar la fase 2 mas ligera") apunta bien, pero la causa real es `homing` en fase 1.
2. **`ring` es el ataque mas ligero de la fase 2** (`denso` 1,3) aunque tenga la mayor cobertura (5 %) y el mayor volumen de balas (9832). Es un patron ancho y poco denso: ocupa mucho, presiona poco. `homing` es lo contrario: poca cobertura (1 %) y la mayor presion sostenida del juego (4,2 s).

Consecuencia para el cambio propuesto (`ring` -> `homing` en fase 2): la fase 2 **sube** de 4,1 a 6,9 s de presion si se mantiene `missiles`, y la fase 2 pasa a tener dos ataques de persecucion. No la adelgaza. Si el objetivo es que la fase 2 recupere el modulo sin superar a la fase 1, hay margen: 6,9 < 9,8.

---

## 4. Advertencias sobre la medicion

1. **`hueco` no discrimina en estas 20 filas.** Devolvio `1312` en las 20, que es el ancho completo de la vista (`cols = ceil(1296/32) = 41`, `41*32 = 1312`). El calculo (`tools/calibracion.js:61-73`) busca la mayor serie libre de la franja baja y se queda con el minimo entre marcos; con coberturas del 0-5 % casi siempre existe una fila baja totalmente libre, asi que el minimo es el ancho completo. **No usar `hueco` como criterio con estos patrones.**
2. **Los ceros no significan "ataque roto".** `plate_wall`, `signal`, `beam` y `scent_mark` no emiten balas normales (placas, hazard marcado, haz, hook). El harness solo cuenta `state.enemyBullets`, asi que los mide como 0. `minions` tampoco dispara en el primer instante: sus 427 balas en CANCERBERO vienen de los propios esbirros.
3. **El harness ensucia el estado**: `startRun` + `spawn` por cada spec, 20 veces. Al terminar, la pagina quedaba en `runMode: 'campana'`, `mode: 'playing'`, jefe CANCERBERO. Se cerro la pestana despues; no se guardo nada.
4. **Cada fila mide un ataque aislado.** No mide la mezcla real de la fase (los cinco ataques a la vez con sus `delay`/`interval`), que sera mas dura que cualquier fila suelta. Sirve para comparar ataques entre si, no para predecir la dificultad final de la fase.
5. **`balas` cuenta balas-frame**, no proyectiles: un proyectil que vive 2 s a 60 fps suma unas 120. No leerlo como "cantidad de disparos".

---

## 5. Datos de contexto que la spec necesita

- `homingCount: 0.8` (`js/config.js:502`) hace que el `homing` con `count: 4` de CANCERBERO emita 3. Con MANDIBULA rota, la rama actual (`js/bosses.js:1014-1016`) calcula `max(1, rawCount - 1) = 3`: identica. El arreglo sobre la salva real daria 2.
- La firma (`js/bosses.js:1800`, `count: 3`) emite `round(3*0.8) = 2`; rota, 1 tras el arreglo.
- `missiles` de CANCERBERO usa `count: 3` en ambas fases (`js/config.js:1396,1403`). Un `-1` con piso 2 lo dejaria en 2.
- Peso de `lens` en `nodeIndex 7`: `4 + floor((7-7)*0.45) = 4` (`js/entities.js:969`). El x3 propuesto lo deja en 12; sobre una suma de pesos de 154 pasa de 2,6 % a 7,4 % de las apariciones.

---

## 6. Entorno de la corrida

```text
python --version -> Python 3.13.17
node --version   -> v24.19.0
```

Servidor detenido y pestana cerrada al terminar. Sin `git add`, sin `git commit`, sin tocar `dist/`.

---

## 7. Corrida posterior a la implementacion de CANCERBERO

Fecha: 2026-12-03 (misma sesion). Cambios aplicados: MANDIBULA sobre `baseCount` y extendida a `missiles`, texto de MANDIBULA, banner de `scent_mark`, Fase 2 con `homing` en lugar de `ring`, `tell` de CRISOL, `lens` x3 en `node === 7`.

### 7.1 Tabla de CANCERBERO tras el cambio

`NK.calibrar({ segundos: 5, jefes: [8] })`, `dpsPiloto` 164:

| fase | ataque | pico | cobertura % | denso s | balas |
|---|---|---:|---:|---:|---:|
| 1 | homing | 3 | 1 | 4,2 | 2033 |
| 2 | missiles | 3 | 1 | 2,9 | 1231 |
| 3 | aimed | 3 | 1 | 2,7 | 1221 |
| 4 | scent_mark | 0 | 0 | 0,0 | 0 |
| 5 | signal | 0 | 0 | 0,0 | 0 |
| 6 | minions | 1 | 0 | 0,0 | 433 |
| 7 | missiles | 3 | 1 | 2,8 | 980 |
| 8 | homing | 3 | 1 | 4,2 | 2142 |
| 9 | scent_mark | 0 | 0 | 0,0 | 0 |
| 10 | signal | 0 | 0 | 0,0 | 0 |

### 7.2 Comparacion con el baseline

| Metrica | Antes | Despues | Objetivo de la spec | Estado |
|---|---|---|---|---|
| ttK | 30,8 s | **30,8 s** | 27,7 a 33,9 s y >= FORJA (27,9) | cumple |
| denso Fase 1 | 9,8 s | **9,8 s** | sin cambio | cumple |
| denso Fase 2 | 4,1 s | **7,0 s** | entre 6 y 8 s y menor que Fase 1 | cumple |
| pico homing Fase 2 | (no existia) | **3** | >= 3 | cumple |
| cobertura Fase 2 | 5 % (ring) | 1 % | baja, esperada | aceptado |

`ttK` no cambia porque `hp` no cambia. La presion de la Fase 2 sube por el `homing` nuevo: 4,2 s de `denso` con `interval` 3,4 s, mas los 2,8 s de `missiles`.

### 7.3 Prueba de MANDIBULA en runtime

La calibracion mide con la pieza intacta, asi que se probo aparte en el navegador: `spawn()` de CANCERBERO, `executeAttack()` con `partBroken` false/true y conteo de `state.enemyBullets`.

```text
homingSano=3   homingRoto=2
missilesSano=3 missilesRoto=2
banners=["CANCERBERO - OLOR DE MOTOR","CARRONERO - MARCA DE OLOR"]
```

- La reduccion de `homing` ahora es real (antes 3 y 3).
- `missiles` tambien pierde un proyectil con la pieza rota.
- El banner propio se respeta y el de CARRONERO sigue por defecto cuando no hay `spec.banner`.

### 7.4 `signal` con `effect: 'missiles'`

**No** llama a `fireMissiles`. `fireSignal` delega en `NK.entities.spawnSignalMarks` (`js/bosses.js:1077`) y la resolucion vive en `js/entities.js:2715-2722`, que emite 3 balas fijas (`for (let k = 0; k < 3; k++)`). Probado con `partBroken = true`: siguen saliendo **3**. La reduccion de MANDIBULA no le aplica, y es aceptable porque no es la primitiva `missiles`.
