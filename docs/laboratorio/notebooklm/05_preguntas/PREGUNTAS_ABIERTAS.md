# Preguntas abiertas - Eco · Protocolo Kraken

Actualizado: 2026-12-18. Reúne lo que falta decidir o resolver para que el
cuaderno no invente respuestas. Cada bloque indica su documento de origen.

## A. Decisiones del propietario pendientes de respuesta

Actualización 2026-12-18: aprobadas A1.1, A1.2, A2.1, A3.1 y A3.2 (ver
`REGISTRO_DECISIONES_KRAKEN.md` §4.d). Las de lore se trabajan en paralelo con
otro agente. Siguen abiertas A1.3-A1.5, A2.2-A2.5 y A3.3-A3.5.

### A1. Navegación y experiencia (origen: `EXPERIENCIA_Y_NAVEGACION_KRAKEN.md` §7)
1. ¿Se aprueba reorganizar la navegación en 4 destinos (Incursión, Archivo,
   Taller, Ajustes) conservando las vistas y enlaces existentes?
2. ¿Se aprueba que la portada muestre estado de campaña (Nodo, récord,
   siguiente desbloqueo) además de logros?
3. ¿Se aprueba la tarjeta de cierre de Nodo (primera vez, saltable) como
   formato estándar de recompensa/transición?
4. ¿Se acepta mantener "incursión = expedición desde Nodo 1" sin ranuras de
   guardado in-run en esta fase?
5. ¿Se aprueba un "Registro de desbloqueos" en resultado/Archivo, con
   condiciones visibles para naves, skins, logros y modos?

### A2. Campaña y narrativa (origen: `CAMPANA_Y_NARRATIVA_KRAKEN.md` §7)
1. ¿Se aprueba el sistema de escenas A-J con registro "visto/consultable" en
   Archivo y fallback textual?
2. ¿Se aprueba la plantilla de Nodo y priorizar bloques 2/4/8/13 en VIGÍA?
3. ¿Se aprueba presentar las naves por Nodo de desbloqueo con los textos
   existentes, sin biografías nuevas?
4. ¿Se mantiene VIGÍA como primer corte de implementación, subordinado a esta
   arquitectura?
5. ¿Se acepta que los textos nuevos se propongan aparte (C4) y no se implementen
   hasta su aprobación?

### A3. Progresión y técnica (origen: `PROGRESION_TECNICA_Y_ROADMAP_KRAKEN.md` §5)
1. ¿Se aprueba conservar v14 con campos opcionales (sin migración)?
2. ¿Se aprueba `NK.narrative` con eventos desde `director.js` y DOM solo en
   `interface.js`?
3. ¿Se aprueba el roadmap Fase 0–7 con puertas de aprobación?
4. ¿Se aprueba que la matriz de necesidades visuales no inicie producción de
   arte hasta validar el concepto VIGÍA?
5. ¿Se mantiene CO-OP como experimental con aviso, sin inversión de red nueva?

## B. Textos pendientes (C4)

- Apertura y cierre de VIGÍA: el propietario debe aprobar los textos exactos o
  pedir la alternativa con textos existentes. Hasta entonces no se implementan
  textos nuevos. Origen: `CONCEPTO_VISUAL_VIGIA.md` §6.2, §8.3, C4.

## C. Discrepancias detectadas (resolver antes de escribir lore nuevo)

| # | Discrepancia | Evidencia | Estado |
|---|---|---|---|
| D1 | Guardianes: 6 en el lore vs 8 en el código | `LORE_COMPLETO.txt` lista ALVÉOLO, REVERSO, SINCRO, BASTIÓN, PRESAGIO y CÁMARA VESTIGIAL; `NK.MINIBOSSES` tiene además CRISOL y ANTÍFONA y el Bestiario muestra 8 | Sin resolver |
| D2 | Nombres con o sin tilde | Código: VIGIA, GEMINIS, ORACULO, LEVIATAN, CARRONERO; UI/docs: VIGÍA, GÉMINIS, ORÁCULO, LEVIATÁN, CARROÑERO | Sin norma formal |
| D3 | Nodo 0 - LA SEMILLA | `NK.BOSSES` tiene id 0 "LA SEMILLA" fuera del índice; el lore completo no lo menciona | ¿Canon o mecánica opcional? |
| D4 | Estado de C1-C7 | El registro decía "pendientes" aunque el propietario ya respondió C1,C2,C3,C5,C6,C7; C4 sigue pendiente | Corregido el 2026-12-18; C4 abierto |
| D5 | Concepto VIGÍA §7.1 | Decía que el doble `showBossIntro` producía duplicación visible; en realidad la segunda llamada reemplaza y reinicia temporizadores | Corregido el 2026-12-18 |
| D6 | Documentos históricos desactualizados | `docs/` conserva informes y planes de fechas anteriores | La fuente vigente es el código |

## D. Pendientes de producción y QA (no son preguntas de lore)

- Licencias y condiciones de herramientas de arte (PD8) antes de producir en masa.
- 1-2 piezas de concepto de VIGÍA: las intentadas fallaron por credencial
  inválida; no reintentar en bucle.
- Campañas manuales completas CERO y ABISMO con el código actual.
- Revisión en móvil y de accesibilidad real.
- Regenerar el HTML autónomo (`dist/` está desactualizado).
- Licencia del código y del arte; `opencode.json` sigue rastreado; publicar
  requeriría resolver también el historial de Git.
- CO-OP: relay local sin despliegue público confirmado.
