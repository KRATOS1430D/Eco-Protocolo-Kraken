# Verificación - cierres de Nodo (forma 6 de Claude)

Fecha: 2026-12-18. Solo hechos del código (HEAD `4016bad`), sin implementar nada.
La shell del entorno no está disponible; verificación por lectura y búsqueda.

## 1. Daño anatómico dibujado al debilitarse el jefe

- El jefe debilitado usa la fila `damaged` del atlas cuando `hp <= 50%`,
  `partBroken` o la pose es `damaged` (`js/interface.js:1068-1098`,
  `drawBossAtlasFrame`). VIGÍA tiene función propia (`drawVigiaAtlasFrame`,
  `js/interface.js:1101-1130`) con marcos por tramos de vida (≤37,5%, 25%,
  12,5%).
- Al morir usa la fila `collapse`.
- Los puntos débiles por Nodo están en `js/bosses.js:81-92` (PUPILA, NÚCLEO
  OOTECARIO, CÁMARA DE PRESIÓN, EJE CENTRAL, ANILLO MAGNÉTICO, GEMELO
  IZQUIERDO, VÉNTILA DE FORJA, MANDÍBULA, PUPILA PREDICTIVA, NÚCLEO DEL MANTO)
  con su efecto al romperse. Los Nodos 1-3 tienen `breakHits: 0`: no hay
  ruptura registrada para ellos.
- **No hay código que componga un daño anatómico distinto por Nodo** más allá de
  la fila del atlas y el efecto del punto débil. Las frases de
  `LORE_COMPLETO.txt` (pico partido, vasos, brazo roto) son texto: si se ven, es
  porque el arte del atlas las representa, no porque el código las dibuje.

## 2. Campos de `readingProfile` (`js/core.js:601-631`)

| Campo | Tipo / valores | Visible en el Archivo |
|---|---|---|
| `nodeKey` | `'nodo-N'` | Sí (título de fila) |
| `bossId` | número 1-10 | Sí (Nodo) |
| `death` | registro: `attack`, `x`, `y`, `cycle`, `habit`, `habitRun`, `focusTime` | Parcial: causa, relectura, ciclo |
| `witness` | objeto de la muestra | Sí como ABIERTA/CERRADA |
| `forensic` | última entrada del registro forense del Nodo | Sí en el registro forense |
| `attack` | causa de muerte (texto, p. ej. `contacto`, `haz`) | Sí |
| `habit` | número: negativo = izquierda, positivo = derecha, 0 = neutro | Sí (IZQUIERDA / DERECHA / NEUTRO) |
| `habitRun` | magnitud redondeada | Indirecto (tendencia) |
| `focusTime` | segundos en foco | Sí (Foco: N s) |
| `witnessUnlocked` | booleano | Sí (Muestra) |

No hay dato de "carril" por incursión. Las rutas se guardan globalmente
(`coverRoutes`), no por incursión.

## 3. Duración del banner de cierre

- `showBanner` muestra **una sola línea** y la retira a los **1800 ms**
  (`js/interface.js:3610-3615`).
- La ficha de intro del jefe dura ~2,55 s y se elimina a los 3 s
  (`js/interface.js:3605-3607`).
- No cabe una segunda línea en el banner: usa `textContent`. Para dos líneas
  haría falta una tarjeta nueva o un toast aparte (3900 ms por defecto). Sin
  prueba visual no se puede garantizar que no tape el HUD.

## 4. Prefijo `ECO ANOTA -`

- No existe: sin coincidencias en `js/`. Prefijos usados: `ECO REGISTRA`,
  `ECO RECUERDA`, `ECO IMPRIME`, `ECO ARCHIVA`, `ECO REIMPRIME`,
  `ECO PREPARO`.

## Implicación

Una línea fija segura debe citar el **punto débil roto** y su efecto exacto
(solo si se rompió: `state.runBrokenParts` guarda el id del Nodo), no el daño
anatómico del lore. Los Nodos 1-3 no tienen punto débil rompible. La línea
variable puede usar causa y hábito (reales y visibles en el Archivo), pero no un
carril inexistente.
