> OBSOLETO 2026-11-05: RELEE es solo de CERO (ver AGENTS.md)

# Fase 1 - Lectura cruzada: contrato de implementacion

Estado: aprobado para implementacion.
Fecha: 2026-10-23.
Decisiones cerradas: rescate 160, Cero x3.00.

## 0. Hallazgos de la demo y correcciones

La demo con Beam Free sirvio para detectar varios errores que no deben llegar al codigo:

- `state.dodgeHabit` **si existe** en `js/core.js` y `js/director.js`. No hay que crearlo.
- El guardado actual es **version 8**, no 9. La version 9 es la propuesta de esta fase.
- El typo `SENUelo` se corrige a **SENUELO**.
- `state.purgeReady` ya existe y es otra mecanica. No reutilizar ese nombre.
- `archiveMarkup()` usa `entry.attack` para el registro forense, pero `registerWitnessLog()` guarda `cause`. Hay que corregirlo a `entry.cause`.
- `purgeDeathRecord`, `buyCountermeasure`, `canUseCountermeasures`, `readingProfile`, `setCountermeasureBlindNode` y `consumeCountermeasures` no existen: son propuestas nuevas.

## 1. Decision de diseno clave

**KRAKEN RELEE deja de ser exclusivo de Protocolo Cero.**

Motivo: las contramedidas no se pueden comprar ni usar en Cero. Si la relectura solo ocurre en Cero, `purge` y `bait` no tendrian ningun efecto. Para que la fase tenga sentido:

- `readsPlayer` pasa a `true` en `contencion`, `cerco` y `cero`.
- Cero conserva su pureza: no permite contramedidas, pero KRAKEN lo lee con toda su memoria.
- En Contencion y Cerco el jugador puede gastar chatarra para responder a esa lectura.
- Sin registro de muerte no hay relectura. Si el registro se purga, el jefe no repite ese patron.
- El perfil de lectura esta disponible en todos los modos.

Si esta decision se rechaza, la fase se detiene y se consulta antes de implementar. No volver a Cero-only en silencio.

## 2. Configuracion (`js/config.js`)

Agregar:

```js
NK.COUNTERMEASURES = {
  purge: { cost: 100, label: 'PURGA DE MUESTRA', desc: 'Borra el registro de muerte de un Nodo.' },
  bait:  { cost: 150, label: 'SENUELO DE LECTURA', desc: 'Invierte la proxima relectura hacia el lado contrario.' },
  blind: { cost: 80,  label: 'RUIDO DE ECO', desc: 'Ciega la adaptacion de la camara en un Nodo concreto.' },
};
```

Ademas:

- Agregar `readsPlayer: true` a `contencion` y `cerco`. `cero` ya lo tiene.
- No tocar `NK.RESCUE_COST` (160) ni `NK.DIFFICULTIES.cero.score` (3.00).
- No reutilizar `state.purgeReady`.

## 3. Guardado (`js/core.js`)

### 3.1 Esquema

- `defaultSave().version = 9`.
- Agregar `countermeasures: { bait: false, blindNode: null }`.
- En `load()`, validar y fusionar:
  - `countermeasures.bait` booleano.
  - `countermeasures.blindNode` string o null.
- La migracion desde v8 debe conservar `deaths`, `witnesses`, `witnessLog`, records, stats y settings.

### 3.2 Registro de muerte

`registerDeath(nodeKey, data)` debe guardar ademas:

- `habit`: `Number(data.habit) || 0`.
- `habitRun`: `Math.round((Number(data.habitRun) || 0) * 10) / 10`.
- `focusTime`: `Math.max(0, Number(data.focusTime) || 0)`.

Mantener `attack`, `x`, `y`, `cycle`, `count`.

### 3.3 Registro forense

`registerWitnessLog(entry)` debe guardar `habitRun` ademas de `cause`, `node`, `cycle`, `habit` y `frames`.

### 3.4 Perfil de lectura

Agregar `readingProfile(nodeKey)` a `NK.save`:

```js
readingProfile(nodeKey) {
  // Solo claves 'nodo-N'. Devolver null para otras.
  // Devuelve:
  // {
  //   nodeKey, bossId,
  //   death, witness, forensic,
  //   attack, habit, habitRun, focusTime,
  //   witnessUnlocked
  // }
}
```

Reglas:

- `death = this.deathRecord(nodeKey)`.
- `witness = this.witnessRecord(nodeKey)`.
- `forensic` = ultima entrada de `witnessLog` cuyo `node` sea `bossId - 1`.
- `habit` y `habitRun`: prioridad al registro forense; si no hay, al registro de muerte; si no, 0.
- `focusTime`: del registro de muerte.
- `attack`: del registro de muerte.
- `witnessUnlocked`: `!!witness`.

### 3.5 Contramedidas

Agregar:

- `canUseCountermeasures()`:
  - `false` si la dificultad seleccionada es `cero`.
  - `false` si hay una incursion activa en `cero`.
  - `true` en el resto.
- `purgeDeathRecord(nodeKey)`:
  - Elimina `data.deaths[nodeKey]` si existe.
  - Persiste.
  - Devuelve boolean.
- `buyCountermeasure(key, nodeKey)`:
  - Bloquea en Cero.
  - `purge`: requiere registro de muerte y chatarra >= 100; descuenta, purga y persiste.
  - `bait`: requiere que no haya un senuelo preparado y chatarra >= 150; marca `countermeasures.bait = true`, descuenta y persiste.
  - `blind`: requiere `nodeKey` valido, que no haya un ruido preparado y chatarra >= 80; marca `countermeasures.blindNode = nodeKey`, descuenta y persiste.
  - Devuelve boolean.
- `consumeCountermeasures(diffKey)`:
  - Si `diffKey === 'cero'`: devuelve `{ bait: false, blindNode: null }` **sin borrar** lo guardado.
  - Si no: devuelve una copia de `{ bait, blindNode }`, limpia los flags guardados y persiste.

## 4. Director (`js/director.js`)

- En `resetRun()`:
  - `state.countermeasures = { bait: false, blindNode: null };`
  - `state.focusTime = 0;`
- En `startRun()`, despues de fijar `state.diff`:
  - `state.countermeasures = NK.save.consumeCountermeasures(diffKey);`
  - Si hay senuelo o ruido, mostrar un toast breve: `ECO PREPARO SENUELO / RUIDO`.
- En `update(dt)`:
  - `if (state.focus) state.focusTime += dt;`
- En el bloque de muerte (`onPlayerDeath` o equivalente):
  - Agregar al payload de `registerDeath`:
    - `habit: state.dodgeHabit`
    - `habitRun: state.dodgeHabitRun`
    - `focusTime: state.focusTime`
- `tryReopenAfterDeath` no cambia: Cero no tiene contramedidas.

## 5. Jefes (`js/bosses.js`)

### 5.1 Relectura al abrir el jefe

`armDeathReplay(boss)`:

- Mantener el gate `state.diff.readsPlayer` (ahora verdadero en los tres modos).
- Si no hay registro, devolver `null`.
- Si `state.countermeasures.blindNode === key`:
  - `boss.blind = true`.
  - Mostrar toast `RUIDO DE ECO - LA CAMARA NO ADAPTA ESTE NODO`.
  - Limpiar `state.countermeasures.blindNode`.
- Si hay registro y `state.countermeasures.bait`:
  - Llamar a `applyBait(spec)`.
  - Si devuelve `true`, limpiar `state.countermeasures.bait` y mostrar toast `SENUELO DE LECTURA - LADO INVERTIDO`.
  - Si devuelve `false`, no consumir el senuelo.

### 5.2 `applyBait(spec)`

- `beam` con `atX` finito: `spec.atX = state.W - spec.atX`; devolver `true`.
- `aimed`: `spec.mirror = true`; devolver `true`.
- `homing`: `spec.mirror = true`; devolver `true`.
- Otros tipos: devolver `false` (no consumir).

### 5.3 Disparos

- `fireAimed(spec)`: si `spec.mirror`, calcular el objetivo con `x = state.W - target.x`.
- `fireHoming(spec)`: si `spec.mirror`, marcar cada proyectil con `b.mirror = true`.
- `entities.updateEnemyBullets`: si `b.mirror`, usar `state.W - state.player.x` como objetivo del homing.
- `fireBeam(spec)`: si el spec ya trae `atX` espejado, no hace falta cambiar nada; si se usa `spec.mirror`, espejar `atX` aqui tambien.

### 5.4 Adaptacion de habito

- En `fireAimed`, la condicion del habito debe ser `boss.habitShot && !boss.blind`.
- En la linea que arma `boss.habitShot` (alrededor de 1307), agregar `&& !boss.blind`.

### 5.5 Relectura del ultimo tramo

En el bloque de `boss.relecturaDone` (alrededor de 1085):

- Obtener `record = NK.save.deathRecord(key)`.
- Si **no hay record**, no agregar un patron por defecto:
  - `boss.relecturaDone = true;`
  - Mostrar banner/toast `KRAKEN RELEE - SIN REGISTRO` o no mostrar nada.
  - No hacer `push` de un `proyectil` generico.
- Si hay record:
  - Crear el spec letal.
  - Aplicar `applyBait` si corresponde y consumir el senuelo.
  - Agregar el spec.
- `blind` no suprime la relectura de muerte; solo la adaptacion de habito.

## 6. Interfaz (`js/interface.js`)

### 6.1 Taller

En `workshopMarkup()`, agregar una seccion **CONTRAMEDIDAS DE ECO** antes de las pinturas o despues de los preparativos:

- Si `!NK.save.canUseCountermeasures()`:
  - Mostrar una nota bloqueada: `PROTOCOLO CERO - LA CAMARA NO SE PUEDE ENGANAR`.
  - No mostrar botones de compra.
- **Purga de muestra**:
  - Listar los Nodos con `save.deaths`.
  - Cada fila: `NODO XX - CAUSA - [PURGAR - 100]`.
  - Deshabilitar si falta chatarra.
  - Si no hay registros: `No hay muestras que purgar.`
- **Senuelo de lectura**:
  - Fila con nombre, descripcion, coste 150.
  - Si `save.countermeasures.bait`: estado `PREPARADO`.
  - Si no: boton `COMPRAR`.
- **Ruido de ECO**:
  - Fila con nombre, descripcion, coste 80.
  - `<select>` con los 10 jefes (`NODO 01 - VIGIA`, etc.).
  - Si `save.countermeasures.blindNode`: estado `PREPARADO - NODO XX`.
  - Si no: boton `PREPARAR`.

Handlers en `panel.addEventListener('click')`:

- `data-buy-countermeasure="purge"` + `data-node="nodo-3"`.
- `data-buy-countermeasure="bait"`.
- `data-buy-countermeasure="blind"`; leer el nodo del `<select id="blind-node">`.
- Al comprar: `NK.audio.sfxBuy()`, re-renderizar; si falla, `NK.audio.sfxError()`.

### 6.2 Archivo

En `archiveMarkup()`:

- Agregar una seccion **LECTURA DE KRAKEN** antes de `REGISTRO FORENSE`.
- Para cada jefe, usar `NK.save.readingProfile('nodo-' + boss.id)`.
- Mostrar:
  - `NODO XX - NOMBRE`
  - `CAUSA: ...` o `SIN REGISTRO`
  - `SESGO: IZQUIERDA / DERECHA / NEUTRO`
  - `FOCO: X.X s`
  - `RELECTURA: ...` o `SIN RELECTURA`
  - `MUESTRA: ABIERTA / CERRADA`
- Corregir el registro forense: usar `entry.cause`, no `entry.attack`.
- Actualizar el texto de muestras testigo: ya no es exclusivo de Cero; usar `Vence al Nodo para archivar la muestra.`

No agregar CSS nuevo si alcanza con `module-row`, `workshop-section`, `status-label` y `secondary-button small-button`.

## 7. QA (`tools/qa-campaign.html`)

Agregar checks deterministas:

1. `readingProfile('nodo-3')` devuelve datos vacios sin registro.
2. `registerDeath('nodo-3', { attack:'haz', x:100, y:200, cycle:1, habit:-1, habitRun:2.2, focusTime:7.5 })` persiste y `readingProfile` devuelve `habit=-1`, `habitRun=2.2`, `focusTime=7.5`, `attack='haz'`.
3. `buyCountermeasure('purge','nodo-3')` con chatarra suficiente descuenta 100, elimina el registro y persiste; sin registro o sin chatarra falla.
4. `buyCountermeasure('bait')` descuenta 150 y marca el flag; `consumeCountermeasures('contencion')` devuelve `bait=true` y limpia el guardado.
5. `buyCountermeasure('blind','nodo-4')` descuenta 80 y marca `blindNode`; `consumeCountermeasures('contencion')` lo devuelve.
6. `consumeCountermeasures('cero')` devuelve vacio y **no** limpia lo guardado.
7. `canUseCountermeasures()` es `false` con dificultad Cero y `true` con Contencion/Cerco.
8. Migracion v8 -> v9: cargar un objeto sin `countermeasures`; debe aparecer `{ bait:false, blindNode:null }` y conservar `deaths`, `witnesses`, `witnessLog` y records.
9. `resetRun` deja `state.countermeasures` vacio y `state.focusTime = 0`.
10. El guardado hace round-trip de `countermeasures` y de los nuevos campos de muerte.
11. Los 19 checks existentes siguen pasando; rescate 160 y Cero 3.00 sin avisos.

No usar aleatoriedad no sembrada. Restaurar `localStorage` al final.

## 8. Build, sync y documentacion

- `node --check` en cada JS modificado.
- Ejecutar `tools/qa-campaign.html`; exigir `0 fallos - 0 avisos`.
- Regenerar el standalone:
  `powershell -NoProfile -ExecutionPolicy Bypass -File tools/build-standalone.ps1`
- Sincronizar:
  `powershell -NoProfile -ExecutionPolicy Bypass -Command "Invoke-Expression (Get-Content -LiteralPath 'sync_proyecto.py' -Raw)"`
- Actualizar `docs/QA_REPORT.md` con fase, resultado, archivos, riesgos y siguiente paso.
- No commitear.
- No tocar sprites, `legacy/`, `nuevos_sprites/` ni `.git`.

## 9. Criterios de aceptacion

- El Archivo muestra un perfil de lectura legible por Nodo.
- El Taller permite comprar purga, senuelo y ruido fuera de Cero.
- Cero deshabilita las contramedidas y conserva su pureza.
- `purge` elimina la relectura de ese Nodo.
- `bait` invierte la proxima relectura aplicable.
- `blind` desactiva la adaptacion de habito en el Nodo elegido.
- Rescate 160 y Cero x3.00 intactos.
- QA sin fallos ni avisos; build y `proyecto/` sincronizados.
- Sin dependencias nuevas; nombres de archivo ASCII.
