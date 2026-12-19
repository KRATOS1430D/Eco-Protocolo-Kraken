# Reglas de trabajo con IA web

## Antes de pedir

- Pega `01_CANON_CORTO.md`, `02_ESTADO_Y_PROBLEMA_CAMPANA.md` y, si el tema lo
  requiere, `03_LORE_EXISTENTE.md`.
- Di qué herramienta es (Gemini web, Claude free...) y qué quieres: explorar,
  criticar, mejorar o redactar.
- Si tienes un límite de mensajes (Claude free se recarga cada 5 horas), agrupa
  el trabajo en un solo mensaje largo en vez de muchos cortos.

## Cómo pedir

1. **Pide varias variantes** (3-10) con criterio distinto, no una sola.
2. **Pide el porqué**: qué lore existente sostiene cada idea.
3. **Pide contraejemplos**: qué haría que la idea contradiga el canon.
4. **Pide formato**: usa `08_PLANTILLA_SALIDA.md`.
5. **Itera en el mismo hilo** para que la IA conserve el contexto.

## Cómo revisar

- ¿Respeta KRAKEN defensivo, ECO incompleto y el LEVIATÁN como defensa terminal?
- ¿Inventa pilotos, planetas, familias o pasado de la Navecitas?
- ¿Le da voz humana a KRAKEN o emociones de asistente a ECO?
- ¿Añade Nodos, cambia números de protocolos o mueve el orden de la campaña?
- ¿Es demasiado largo para combate? (regla práctica: 1-2 líneas, ≤12 palabras
  por línea en HUD).
- ¿Se puede implementar con sistemas existentes sin arte nuevo?
- ¿Hay tildes correctas o mojibake?

## Cómo guardar

- Un archivo por sesión: `SALIDAS/AAAA-MM-DD_herramienta_tema.md`
  (ej. `2026-12-18_gemini_cierre-nodo1.md`).
- Al inicio: herramienta, prompt usado y fecha.
- Al final: tu veredicto (útil / descartar / dudoso) y qué quieres que revise el
  agente del repositorio.
- No borres respuestas: aunque sean malas, documentan lo que no funciona.

## Qué decide quién

| Tarea | La hace |
|---|---|
| Explorar, imaginar, redactar variantes | IA web |
| Criticar coherencia, encontrar errores, pulir diálogo | IA web (Claude suele ir bien) |
| Organizar fuentes y responder con citas | NotebookLM |
| Contraste con el código, clasificación y registro | Agente del repositorio |
| Aprobar canon y decisiones | Propietario |

## Tono de referencia

ECO observa, registra y a veces duda; no consuela ni bromea. KRAKEN no habla:
se manifiesta en patrones, marcas y respuestas. El lore usa un registro técnico-poético, corto y concreto.
