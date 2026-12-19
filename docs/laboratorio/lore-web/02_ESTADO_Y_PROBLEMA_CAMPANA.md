# Estado y problema de la campaña

Actualizado: 2026-12-18. Fuente: código en HEAD `4016bad` y documentos de
dirección del 2026-12-18.

## Qué existe ya (implementado)

- **10 Nodos** con jefe, HP, 2 fases (3 en el LEVIATÁN), módulo propio, lore,
  memoria, intro y patrones de ataque.
- **Amenaza** que llama a los jefes, separada del score.
- **8 guardianes** intercalados antes de Nodos concretos (ALVÉOLO, REVERSO,
  SINCRO, BASTIÓN, PRESAGIO, CÁMARA VESTIGIAL, CRISOL, ANTÍFONA).
- **3 bifurcaciones de ruta** tras los Nodos 2, 5 y 8 (protegida vs presión).
- **10 reliquias** (una por Nodo), **3 hitos** (Nodos 3, 6, 9), **3 ecos**,
  **memorias del LEVIATÁN** y **4 desenlaces** (`repair`, `breach`, `echo`,
  `discharge`, más la marca `cero`).
- **Protocolos** CONTENCIÓN, CERCO, CERO y ABISMO con reglas y récords propios.
- **Archivo** con récords, diario, mapa de presión, atlas de cicatrices,
  anatomía terminal, registro de protocolos, reliquias, hitos, memorias,
  lectura de KRAKEN, registro forense, muestras testigo, desenlaces, memorias
  recuperadas y sala de escucha.
- **Modos** campaña, descarga, recitados y calibración diaria; **CO-OP**
  experimental con relay local.

## Qué falta (el problema)

La campaña funciona **mecánicamente** pero no se siente como un **viaje**:

1. **Sin apertura ni cierre por Nodo.** Los textos de lore, memoria e intro de
   jefe existen, pero se muestran como toasts o un banner de ~2,5 s. No hay un
   momento de entrada y otro de salida que den identidad a cada Nodo.
2. **Sin archivo de escenas.** Lo narrativo que ocurre en combate no queda
   consultable después. El Archivo guarda colecciones, no el relato vivido.
3. **Sin transición entre Nodos.** Al caer un jefe, la incursión sigue; no hay
   cierre que resuma lo ocurrido ni prepare el siguiente.
4. **Sin presentación progresiva de la flota.** Las naves se desbloquean por
   Nodo, pero no se presentan al desbloquearse; las naves bloqueadas solo
   muestran `---`.
5. **Incoherencias de lore (parcialmente resueltas).** Guardianes: el lore ya
   lista los 8 del código. Nodo 0: documentado como PRÓLOGO - LA SEMILLA,
   opcional y fuera del orden 1→10. ECO: definido en dos niveles (núcleo de
   impresión; lo impreso es una reimpresión incompleta del piloto). Queda un
   barrido de tildes en textos visibles secundarios (lore/memory de Nodos,
   reliquias, naves, mejoras, `focusSkill`, nombres de guardianes) y la cadena
   `ANFITRION - CAMPANA EN CURSO`, que un test compara exactamente.
6. **Validación incompleta.** CERO y ABISMO no se han jugado como campañas
   manuales completas con el código actual, y falta revisión móvil.

## Qué le pedimos a la IA web

- **Ideas y variantes**, no decisiones de canon.
- **Diálogos de ECO** y, con cuidado, respuestas/lecturas de KRAKEN (KRAKEN no
  habla con voz humana: se expresa por patrones y registros).
- **Aperturas y cierres** de Nodo: 2-3 líneas, saltable, con gancho.
- **Conexiones** entre Nodos, reliquias, hitos, guardianes y desenlaces.
- **Detección de errores** en los textos existentes y en las propuestas.
- **Detalles futuros** que no añadan Nodos ni cambien balance.

## Lo que NO debe hacer

- Inventar pilotos, familias, planetas o una historia de la Navecitas que no
  esté en el lore.
- Dar personalidad humana a ECO o malicia a KRAKEN.
- Cambiar los números de los protocolos o el orden de los Nodos.
- Proponer arte definitivo: esta fase es texto y estructura.
