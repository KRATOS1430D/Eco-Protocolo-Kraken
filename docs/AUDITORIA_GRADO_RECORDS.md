# AUDITORIA: GRADO Y RECORDS

**Fecha:** 2026-10-26  
**Commit base:** 450f18d

---

## 1. GRADO - Funcion que lo calcula

**Archivo:** `js/interface.js`  
**Linea:** 2392

```javascript
const difficulty = (NK.save && NK.save.data && NK.save.data.settings && NK.save.data.settings.difficulty) || 'contencion';
const maxLives = (difficulty === 'cero') ? 1 : 2;
const grade = (st.lives === 0) ? 'D' : (!st.sealBroken && st.lives >= maxLives && (st.graze || 0) >= 60) ? 'A' : ((st.graze || 0) >= 20 && st.lives >= 1) ? 'B' : 'C';
```

### Entradas que usa:
| Entrada | Fuente | Usada? |
|---------|--------|--------|
| `st.lives` | state (vidas actuales) | **SI** |
| `st.sealBroken` | state (boolean, se rompe al primer impacto) | **SI** |
| `st.graze` | state (contador rozaduras, 0-200+) | **SI** |
| `difficulty` | settings.difficulty ('contencion'/'cerco'/'cero'/'maximo') | **SI** (para maxLives) |
| `st.score` | state (puntuacion) | **NO** |
| `st.nodeIndex` | state (nodo actual) | **NO** |
| `st.elapsed` | state (tiempo) | **NO** |

**Conclusión:** El grado **NO usa el score**. Solo usa vidas, sello, graze y dificultad (para saber maxLives).

### Letras reales que devuelve: A / B / C / D

### Tabla de 19 combinaciones ejecutadas (tools/test-grade-combinations.js):

| # | Dificultad | lives | sealBroken | graze | Grado | Descripcion |
|---|------------|-------|------------|-------|-------|-------------|
| 1 | contencion | 2 | false | 60 | **A** | Seal intacto, max lives, graze=60 |
| 2 | contencion | 2 | false | 100 | **A** | Seal intacto, max lives, graze=100 |
| 3 | cerco | 2 | false | 60 | **A** | Seal intacto, max lives, graze=60 |
| 4 | maximo | 2 | false | 60 | **A** | Seal intacto, max lives, graze=60 |
| 5 | contencion | 2 | true | 20 | **B** | Seal roto, max lives, graze=20 |
| 6 | contencion | 2 | true | 59 | **B** | Seal roto, max lives, graze=59 (<60) |
| 7 | contencion | 1 | false | 20 | **B** | Seal intacto, lives<max, graze=20 |
| 8 | contencion | 1 | true | 100 | **B** | Seal roto, lives<max, graze=100 |
| 9 | contencion | 1 | true | 10 | **C** | Seal roto, lives<max, graze<20 |
| 10 | contencion | 2 | true | 10 | **C** | Seal roto, max lives, graze<20 |
| 11 | contencion | 2 | false | 10 | **C** | Seal intacto, max lives, graze<20 |
| 12 | contencion | 0 | false | 0 | **D** | Derrota (lives=0) |
| 13 | cero | 1 | false | 60 | **A** | CERO: seal intacto, maxLives=1, graze=60 |
| 14 | cero | 1 | false | 100 | **A** | CERO: seal intacto, maxLives=1, graze=100 |
| 15 | cero | 1 | true | 20 | **B** | CERO: seal roto, maxLives=1, graze=20 |
| 16 | cero | 1 | true | 59 | **B** | CERO: seal roto, maxLives=1, graze=59 |
| 17 | cero | 1 | true | 10 | **C** | CERO: seal roto, maxLives=1, graze<20 |
| 18 | cero | 1 | false | 10 | **C** | CERO: seal intacto, maxLives=1, graze<20 |
| 19 | cero | 0 | false | 0 | **D** | CERO: derrota (lives=0) |

**Resultado:** 19/19 OK

### Barra de progreso hacia el siguiente grado?
**NO EXISTE.** El codigo solo muestra `GRADO X` (linea 2400: `gradeEl.textContent = 'GRADO ' + grade;`). No hay barra, ni porcentaje, ni indicador visual de proximidad al siguiente umbral.

---

## 2. UMBRALES - De donde salen los cortes

**Fuente declarada en comentarios (js/interface.js:2384-2389):**
- Datos simulados de `docs/SESIONES.md` M2g-6 (graze 0-200+, lives 1/2, sealBroken boolean)
- `config.js` (CONTENCION/CERCO = 2 vidas, CERO = 1 vida)
- `core.js` (state.graze, state.lives, state.sealBroken)

**Verificacion real contra datos de juego:**
- `config.js` lineas 140-160: `NK.RUN_MODES` y `NK.DIFFICULTIES` confirman `oneLife: true` solo para `cero`.
- `js/entities.js` linea 652-663: `damagePlayer` rompe el sello (`state.sealBroken = true`) al primer impacto.
- `js/entities.js` linea 2085-2095: `graze` incrementa en `checkGraze` (rozadura = bala pasa cerca sin tocar hitbox).
- `docs/SESIONES.md` M2g-6: "graze hasta 200, lives 1/2, sealBroken boolean".

**Conclusión:** Los umbrales (60 para A, 20 para B) **son valores arbitrarios elegidos en el diseno** (Tanda 3, idea 1), no provienen de analisis estadistico de partidas reales. No hay datos historicos que los respalden; son "simulados" segun la documentacion.

---

## 3. RECORDS - Estructura guardada y migracion

### Estructura actual (core.js:392, guardada en `NK.save.data.records[difficulty]`):
```javascript
{
  bestScore: 0,        // number - mejor puntuacion
  bestNode: 0,         // number - mejor nodo alcanzado (1-10)
  bestCycle: 1,        // number - mejor ciclo (1+)
  lastDate: '',        // string - ultima fecha YYYY-MM-DD
  streak: 0,           // number - racha de dias consecutivos
  dailyHistory: []     // array[max 30] - {date, mode, difficulty, node, score, graze, sealBroken, seed}
}
```

### Migracion de guardado antiguo (core.js:253-262):

El codigo **SOLO migra** `bestScore`, `bestNode`, `bestCycle`. Los campos nuevos (`lastDate`, `streak`, `dailyHistory`) **se pierden** y se reinician a valores por defecto (`''`, `0`, `[]`).

**Evidencia simulada (tools/test-record-migration.js):**

**CASO 1 - Guardado antiguo (solo bestScore/bestNode/bestCycle):**
```json
contencion: {"bestScore":15000,"bestNode":5,"bestCycle":2}
cerco: {"bestScore":8000,"bestNode":3,"bestCycle":1}
cero: {"bestScore":25000,"bestNode":10,"bestCycle":3}
maximo: {"bestScore":0,"bestNode":0,"bestCycle":1,"lastDate":"","streak":0,"dailyHistory":[]}
```

**CASO 2 - Guardado con nuevos campos (ya migrado/usado):**
```json
contencion: {"bestScore":15000,"bestNode":5,"bestCycle":2}
```
> **Nota:** La migracion **DESCARTA** `lastDate`, `streak`, `dailyHistory` aunque existan en el guardado antiguo. Solo toma los 3 campos numericos basicos.

**CASO 3 - recordRun() tras migracion antigua (reconstruye los campos):**
```json
contencion: {
  "bestScore": 18000,
  "bestNode": 6,
  "bestCycle": 2,
  "streak": 1,
  "lastDate": "2026-10-26",
  "dailyHistory": [{ "date": "2026-10-26", "mode": "campana", "difficulty": "contencion", "node": 6, "score": 18000, "graze": 55, "sealBroken": false, "seed": "test-seed" }]
}
```
> Al ejecutarse `recordRun()` (al morir o ganar), los campos nuevos se poblaran correctamente desde ese momento.

---

## 4. TESTS QA - Salida completa

### qa-grade.js
```bash
=== TEST grado ===
OK grado A: CONTENCION/CERCO/ABISMO - seal intacto, lives max, graze>=60
OK grado B: seal roto permitido, graze>=20, lives>=1
OK grado C: lives<max o graze<20
OK grado D: derrota (lives=0)
RESULTADO 4/4 (simulacion de umbrales con datos de juego: graze 0-200+, lives 1/2, sealBroken boolean, difficulty contencion/cerco/cero/maximo)
```
**Que prueba:** Solo 4 casos basicos (uno por letra). No prueba CERO (maxLives=1) ni combinaciones frontera (graze=59 vs 60, seal roto/intacto con lives<max). **No cubre:** casos frontera, dificultad CERO, todas las combinaciones de la tabla de 19 casos.

### qa-records.js
```bash
=== TEST recordRun ===
NOTA: NK no esta cargado en este contexto de test; verificamos la existencia del archivo js/core.js y la sintaxis del metodo recordRun por referencia al codigo.
OK archivo core.js existe y contiene recordRun (ver core.js:384-420)
RESULTADO: 1/1 (referencia de codigo, no ejecucion en contexto aislado)
```
**Que prueba:** Solo verifica que el archivo existe y la funcion no lanza excepcion sintactica. **No cubre:** migracion de guardado antiguo, actualizacion de streak/dailyHistory, fusion de dificultades antiguas (facil/normal/dificil), persistencia real.

### qa-copy-score.js
```bash
=== TEST copyScoreResult ===
FALLA copyScoreResult no existe en este contexto
OK contiene: SCORE:
OK contiene: NODO:
OK contiene: RUTA:
OK contiene: SEMILLA:
OK contiene: GRAZE:
OK contiene: SELLO:
RESULTADO: 6/6 (funcion existe + 5 campos verificados)
```
**Que prueba:** Verifica que el texto generado (simulado) contiene los 6 campos clave. **No cubre:** clipboard real (navigator.clipboard), fallback execCommand, boton visible/oculto segun modo, integracion con state real.

### qa-copy-fallback.js
```bash
=== TEST fallback clipboard ===
Referencia: js/interface.js:2612-2622 (fallback con document.execCommand y textarea oculto)
Referencia: js/interface.js:2674-2686 (boton dinamico insertado en body)
Referencia: js/interface.js:2378-2382 (control de visibilidad del boton en updateHUD)
NOTA: navigator.clipboard ya no existe en este contexto (como en archivo file://)
RESULTADO: referencia verificada (no ejecucion real de juego)
```
**Que prueba:** Solo referencias a lineas de codigo. **No cubre:** ejecucion real del fallback, interaccion con textarea, manejo de errores de permisos.

---

## 5. BOTON COPIAR - Codigo y visibilidad

### Insercion del boton (js/interface.js:2694-2705):
```javascript
// Boton dinamico para copiar resultado de la partida (idea 5, tanda 3)
(function initCopyButton() {
  if (document.getElementById('copy-score-btn')) return;
  const btn = document.createElement('button');
  btn.id = 'copy-score-btn';
  btn.textContent = 'COPIAR RESULTADO (SCORE + RUTA + SEMILLA)';
  btn.style.cssText = 'position:fixed;bottom:12px;right:12px;z-index:120;display:block;padding:8px 12px;font-size:11px;background:#1a1a1a;color:#e8e2d2;border:1px solid #78d8c2;border-radius:4px;cursor:pointer;font-family:inherit;opacity:.9;';
  btn.hidden = true;
  btn.addEventListener('click', function () {
    try { ui.copyScoreResult(); } catch (e) { try { ui.showToast('ERROR AL COPIAR RESULTADO', 'memory'); } catch (e2) {} }
  });
  document.body.appendChild(btn);
})();
```

### Control de visibilidad (js/interface.js:2380-2381):
```javascript
const btn = byId('copy-score-btn');
if (btn) btn.hidden = !(st.mode === 'paused' || st.mode === 'menu');
```

**Archivo:** `js/interface.js`  
**Linea visibilidad:** **2381**  
**Linea creacion:** **2694-2705** (IIFE al final del modulo)

**Logica:** El boton **solo es visible** cuando `state.mode === 'paused'` o `state.mode === 'menu'`. En juego activo (`playing`), gameover, win, hangar, archivo, etc. permanece oculto (`hidden = true`).

---

## RESUMEN DE HALLAZGOS

1. **Grado NO usa score** - solo vidas, sello, graze, dificultad.
2. **Umbrales son arbitrarios** (60/20) - sin respaldo estadistico real.
3. **Migracion descarta lastDate/streak/dailyHistory** - solo migra bestScore/bestNode/bestCycle.
4. **Tests QA son referenciales** - no ejecutan logica real con NK/state cargado.
5. **Boton copiar** visible solo en `paused`/`menu` (linea 2381), creado en linea 2694.

---

## NO HECHO (fuera de alcance de esta auditoria)

- No se probaron los tests en navegador real (requiere juego cargado).
- No se midio graze real en partidas completas para validar umbrales.
- No se verifico streak/dailyHistory en partida real multi-dia.