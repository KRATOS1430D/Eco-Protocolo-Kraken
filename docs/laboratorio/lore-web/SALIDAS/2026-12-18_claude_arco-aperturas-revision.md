# Revisión - Arco de aperturas de Claude (Tarea 4)

Fecha: 2026-12-18.
Herramienta: Claude web. Prompt: Tarea 4 de `07_PROMPTS_CLAUDE.md` +
`HANDOFF_CLAUDE_PROMPT4.md`.
Estado: **PROPUESTA revisada, no canon y no implementada**.

## Veredicto

**Útil, pero no listo para implementar.** El arco (registro → lógica de KRAKEN →
duda de ECO → cierre seco) es bueno y las líneas respetan la longitud (≤12
palabras). Hay dos problemas:

1. **Eco de la memoria del jefe.** `js/director.js` (`onBossDefeated`) muestra
   `ECO RECUERDA - [memory]` al vencer cada Nodo la primera vez. Cinco aperturas
   parafrasean esa misma memoria, así que el jugador leería casi la misma idea al
   entrar y al vencer.
2. **Tres riesgos de lore** (Nodos 6, 8 y 10), no solo dos.

## Clasificación línea por línea

| Nodo | Línea de Claude | Veredicto | Motivo verificado | Línea recomendada (PROPUESTA) |
|---|---|---|---|---|
| 1 | Reimpresión parcial. ECO registra la entrada; la cámara aún clasifica. | Mantener con retoque | Coherente con `memory` del Nodo 1 ("KRAKEN la clasifica como contaminación"). El término de canon es "incompleta". | Reimpresión incompleta. ECO registra la entrada; la cámara clasifica. |
| 2 | Cada pérdida enemiga queda pendiente de reposición. El mecanismo es familiar. | Corregir | Repite la `memory` del Nodo 2 ("Cada unidad perdida será reconstruida"). "Familiar" insinúa que ECO se reconoce en KRAKEN. | Los panales reponen lo perdido. ECO anota el ciclo. |
| 3 | Conducto de terraformación. La presión del anillo sostiene algo vivo. | Corregir | Repite la `memory` del Nodo 3 ("Conducto de terraformacion abierto. Mantener la presion del anillo"). | Presión sostenida en el anillo. ECO anota: no es un ataque. |
| 4 | Energía repartida entre anillos. El pulso no se detiene. | Corregir | Casi copia la `memory` del Nodo 4 ("Redistribuir energia entre anillos. No detener el pulso"). | ECO mide un pulso entre anillos. No hay origen en el registro. |
| 5 | Restos de la flota aún con calor. Algo los reutiliza. | Corregir | Repite la `memory` del Nodo 5 ("Los restos de la flota aun conservan calor. Reutilizarlos..."). | Restos de la flota con calor. ECO anota cuántos se reutilizan. |
| 6 | ECO compara dos lecturas idénticas. Una debería ser incompleta. | Corregir (riesgo alto) | Sugiere un gemelo o réplica de ECO; ECO es una sola reimpresión. | Dos núcleos con el mismo calor. ECO anota el desfase. |
| 7 | El blindaje nuevo trae marcas de flota. ECO guarda el registro. | Corregir leve | "De flota" no está sostenido: la `memory` dice "naves que ya no responden", sin decir de quién. | El blindaje nuevo trae marcas ajenas. ECO guarda el registro. |
| 8 | Cada señal que sale de la cámara es cazada. ECO también emite. | Corregir (riesgo alto) | Nada en el lore dice que ECO emita señal hacia la cámara; `LORE.defeat` habla de la señal del patrón del piloto, no de ECO como emisor. | Toda señal que sale es cazada. ECO registra la caza. |
| 9 | Predicción revisada tras cada pérdida. ECO cuenta las suyas. | Corregir | Repite la `memory` del Nodo 9 y "las suyas" mezcla las reimpresiones del piloto con pérdidas de ECO. | El cálculo se corrige tras cada pérdida. ECO sigue el ajuste. |
| 10 | Última cámara registrada. Aquí el mapa exterior termina. | Corregir leve | El log `chamber` dice que el mapa exterior no describe el interior, no que termine aquí; el Sector 5 es la quinta cámara, no necesariamente la última. | El mapa exterior no la describe. ECO registra la cámara. |

## Lo que se conserva del arco de Claude

- Progresión de foco: Nodos 1-2 (ECO registra) → 3-5 (lógica de KRAKEN) →
  6-9 (duda sobre ECO) → 10 (cierre seco).
- Dos golpes por línea (observación + registro), sin "yo", sin consuelo, sin
  nombres de mecánicas.
- No repetir la intro del jefe (ninguna línea lo hace).

## Observaciones de integración

- Las aperturas de Nodo deben sonar **al entrar**, antes de las oleadas; la
  ficha del jefe llega después, al aparecer el jefe. Evitar solaparlas.
- Los textos visibles del código están siendo normalizados con tildes por el
  trabajo de lore en paralelo (`js/config.js` ya muestra tildes en algunos
  textos). La decisión de norma de tildes sigue abierta.
- No implementar hasta que el propietario apruebe las líneas exactas y exista
  `NK.narrative` (Fase 2 aprobada en dirección, sin código todavía).

## Siguiente paso

Pedir a Claude el **prompt 6 (voz de KRAKEN sin voz)** ahora, que puede hacer ya,
y dejar una segunda pasada de aperturas con las líneas recomendadas cuando haya
tiempo. Guardar su respuesta en esta misma carpeta.
