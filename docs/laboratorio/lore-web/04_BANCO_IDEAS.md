# Banco de ideas (semillas, NO canon)

Todo lo de este archivo es **propuesta**. Ninguna idea está aprobada ni debe
citarse como lore. El propietario decide qué se convierte en canon; hasta
entonces, cada idea sirve como punto de partida para que una IA web la expanda
o la critique.

| ID | Idea | Para qué | Canon que respeta | Riesgo / duda |
|---|---|---|---|---|
| I01 | Apertura de campaña: ECO se reconoce incompleto antes de la primera mirada de VIGÍA. | Primer contacto narrativo. | ECO = reimpresión incompleta. | No debe sonar a disculpa ni a asistente. |
| I02 | Una línea de ECO al entrar a cada Nodo, distinta de la intro del jefe. | Dar ritmo de "entrada de cámara". | ECO observa y registra. | Repetición si se juega muchas veces; debe ser breve. |
| I03 | Cierre de Nodo: "lo que KRAKEN aprendió de ti" en 1 línea. | Cerrar el Nodo y conectar con la lectura de KRAKEN. | KRAKEN lee y evoluciona. | No revelar datos que el jugador no vio. |
| I04 | Presentar las 4 impresiones de piloto como facetas de ECO, no como personajes: Cero-5 (sin modificadores), Vigía (FOCO ralentiza balas cercanas; DASH 15% más lento), Carroñera (GRAZE da chatarra; DASH 15% más rápido; -1 escudo máximo) y Fractura (al romper SELLO o perder escudo, limpia balas y sube la cadencia 3 s). | Explicar la selección actual. | ECO es una sola reimpresión. | El código las llama `PILOT_IMPRINTS`; las descripciones exactas están en `js/config.js`. |
| I05 | Tarjeta breve al desbloquear cada nave, con sus textos actuales. | Dar valor a los Nodos 2/3/4/6/9. | Naves = cascos de la flota. | No inventar biografía de la nave. |
| I06 | Página "Campaña" del Archivo con aperturas, memorias y cierres vistos. | Archivar el relato, no solo colecciones. | Archivo = memoria de ECO. | Requiere registrar "visto" en guardado (campos opcionales). |
| I07 | KRAKEN nunca habla: sus "respuestas" son patrones, marcas y registros que ECO interpreta. | Mantener a KRAKEN como organismo, no villano. | KRAKEN = IA orgánica defensiva. | Que la ausencia de voz se sienta vacío. |
| I08 | El contrato de KRAKEN se presenta como un pacto que ECO lee en voz alta antes de descender. | Explicar una opción hoy opaca. | Es una mecánica existente. | No convertirlo en deidad ni en "misión". |
| I09 | Ampliar la sala de escucha como "archivo de audio de la cámara", con una línea de ECO por tema. | Reunir identidad sonora y narrativa. | Ya existe en el Archivo. | No prometer temas nuevos sin audio real. |
| I10 | PRÓLOGO - LA SEMILLA (Nodo 0) como "antes de la primera mirada": ECO no sabe si es prólogo o memoria. | Integrar el prólogo opcional. | Ya existe fuera del índice 1→10. | Que contradiga el orden 1→10. |
| I11 | Pistas de desenlace en el Archivo sin spoiler (condición visible, resultado velado). | Rejugabilidad. | Los 4 desenlaces existen. | Spoilear poco o demasiado. |
| I12 | Una línea de ECO al recoger cada reliquia, ligada a su efecto. | Conectar recompensa y relato. | Las 10 reliquias existen. | Saturación de toasts. |

## Cómo usar el banco

1. Elige 1-3 ideas con una IA web.
2. Pide variantes, no una sola respuesta.
3. Guarda la respuesta en `SALIDAS/` con la plantilla `08_PLANTILLA_SALIDA.md`.
4. Tráela al agente del repositorio para revisión.
