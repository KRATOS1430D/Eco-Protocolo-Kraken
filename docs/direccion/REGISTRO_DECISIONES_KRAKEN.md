# Registro de decisiones - Eco · Protocolo Kraken

Solo hechos y decisiones. Cada entrada indica fecha, quien decide, estado y como
revertir o revisar. "Canon" = `AGENTS.md` (no cambia sin el propietario).

## 1. Canon vigente (heredado, no modificable por direccion)

- Nombre: Eco - Protocolo Kraken. Genero: bullet hell vertical.
- Sector 5 = quinta camara de terraformacion de KRAKEN (IA defensiva abandonada).
- KRAKEN = organismo defensivo; ECO = reimpresion incompleta; jugador = invasor.
- Nodo 10 = KRAKEN - LEVIATAN: defensa terminal, no el corazon del sistema.
- 10 Nodos, fases escalonadas, Amenaza separada del score.
- PROTOCOLO CERO: 1 vida, escudo max 1 (TITAN empieza 0/1), x3.00, sin rescate,
  sin Taller, record separado; relectura de KRAKEN por patron en el mismo Nodo;
  segunda muerte en el mismo Nodo cierra la incursion.
- PROTOCOLO ABISMO (clave interna `maximo`): 2 vidas, escudo max 2, rescate 160,
  record separado (`records.maximo`), zona negada, guardianes antes de jefe.
- Rescate normal (CONTENCION y CERCO): 160 de chatarra.
- SELLO: estado de integridad; toda incursion empieza SELLADA; el primer impacto
  (aunque lo absorba el escudo) rompe el sello.
- Textos en espanol natural y cercano; sin mojibake.
- Politica tecnica (2026-12-14): se permiten backend, red, dependencias y
  frameworks; toda dependencia/servicio externo debe declarar coste, hosting,
  licencia y plan de caida.

## 2. Decisiones del propietario (2026-12-18) - identidad y producto

| # | Decision | Estado | Nota |
|---|----------|--------|------|
| P1 | Identidad visual **HIBRIDA**: pixel art para gameplay (nave, enemigos, proyectiles, combate, animaciones, HUD, objetos/mejoras); ilustracion detallada para portadas, retratos de piloto, escenas clave, revelaciones, finales y presentaciones de jefes; fondos atmosfericos biomecanicos con profundidad e iluminacion por Nodo. | Aprobada | Reemplaza la lectura estrictamente pixel-art como unica estetica. |
| P2 | Narrativa **COMBINADA**: dialogos, intervenciones de ECO, narrativa ambiental, ilustraciones, eventos de campana, registros/descubrimientos y datos progresivos de nave/piloto. | Aprobada | El lore ya existe; falta integrarlo en la campana. |
| P3 | Combate **CAOTICO**: mas amenazas simultaneas, patrones y movimientos variados, combinaciones de enemigos, momentos espectaculares; caos intencional y legible. | Aprobada | No es "mas velocidad" ni "mas balas" por si solo. |
| P4 | **La campana es el eje principal**: estudiar la campana actual y convertirla en la experiencia primaria; desbloquear de forma progresiva modos secundarios, naves, pilotos y registros. No reconstruir la campana innecesariamente. | Aprobada | Requiere primero estudio de compatibilidad de guardado y desbloqueos. |
| P5 | Priorizar **mejorar sistemas existentes** antes que anadir contenido nuevo indiscriminadamente. | Aprobada | Base del roadmap. |

## 3. Decisiones de direccion (2026-12-18) - operativas, revisables

- **D1**: Centralizar la continuidad en `docs/direccion/` con los documentos
  solicitados, para que otro agente pueda continuar sin esta conversacion.
  - Alternativa: repartir en `docs/` raiz (mas ruido, duplica `ESTADO_ACTUAL.md`).
  - Revertir: mover los archivos y actualizar `docs/README.md`.
- **D2**: No duplicar `docs/ESTADO_ACTUAL.md`; `ESTADO_ACTUAL_KRAKEN.md` es la
  lectura de direccion y enlaza al detalle tecnico.
  - Alternativa: fusionar ambos; se pierde la separacion tecnica/direccion.
- **D3**: Los paquetes de trabajo no nombran agentes ni proveedores; describen
  objetivo, contexto, archivos, entregables, restricciones y aceptacion.
  - Motivo: portabilidad entre herramientas y cumplimiento del encargo.
- **D4**: No tocar canon, balance ni contenido nuevo en esta sesion. Solo
  documentacion.
  - Revertir: eliminar `docs/direccion/` y esta seccion de `SESIONES.md`.

## 4. Decisiones del propietario sobre PD1-PD8 (2026-12-18)

El propietario respondio a la presentacion de direccion. Las propuestas PD1-PD8
quedan resueltas asi y sustituyen su estado pendiente anterior.

| # | Decision del propietario | Estado | Matiz / limite |
|---|--------------------------|--------|----------------|
| PD1 | Empezar por el corte vertical VIGIA (Nodo 1). | Aprobada | Antes de extender a los 10 Nodos. No autoriza por si sola implementar ni producir arte final hasta revisar el paquete de concepto. |
| PD2 | Identidad hibrida y principios visuales aprobados; el estilo definitivo se valida con piezas de concepto reales. | Aprobada con validacion | No producir en masa antes de validar 1-2 piezas de concepto. |
| PD3 | Fondo mixto: ilustracion + capas procedurales + fallback. | Aprobada conceptualmente | Dimensiones y presupuestos de peso/rendimiento pendientes de validacion tecnica; no se fija `1080x1920`. |
| PD4 | Narrativa integrada, breve, saltable y consultable desde Archivo. | Aprobada | Frecuencia y operacion se prueban solo en VIGIA; no extender a otros Nodos sin revisar. |
| PD5 | Tarjeta de presentacion de jefe ligada a su entrada, con trato especial en reintentos. | Aprobada | Conservar `entering`, sin bloquear el combate; primera vez completa y reintentos/relectura compactos. |
| PD6 | Direccion de caos legible/intenso aceptada. | Aprobada como direccion | Probar solo en VIGIA antes de extender; este paquete documental no cambia patrones ni balance. |
| PD7 | Preservar guardado y compatibilidad; mantener v14 si es viable; migrar solo si es necesario. | Aprobada | Campos nuevos opcionales con valor por defecto; si no basta, evaluar migracion con QA. |
| PD8 | Posponer la preparacion de publicacion; investigar licencias y condiciones de uso de las herramientas de arte antes de producir en masa. | Diferida / en investigacion | No publicar; declarar coste, hosting, licencia y plan de caida si se usa herramienta o servicio. |

Criterios operativos fijados por el propietario para dirigir la etapa:

- El propietario conserva la aprobacion final sobre canon, identidad, contenido y direccion.
- No se implementa el corte VIGIA ni se produce arte final hasta revisar y autorizar el paquete de concepto.
- Separar decisiones aprobadas de propuestas; defender recomendaciones, no solo listar alternativas.
- No fijar `1080x1920` como dimension definitiva de fondo sin medir el area real de render, proporciones y recortes en los modos de pantalla.
- Los presupuestos de peso y rendimiento son objetivos iniciales de medicion, no limites aprobados.
- Verificar referencias y calidad del arte existente antes de generar recursos reutilizables.
- La narrativa debe apoyar al combate, no convertirse en secuencias largas por Nodo.
- Los paquetes de trabajo y prompts no nombran agentes ni proveedores; declaran objetivo, contexto, archivos, entregables, restricciones y aceptacion.
- Reutilizar sistemas existentes y mejorar antes que anadir; distinguir la verificacion ejecutada de la no ejecutada.
- Mantener la continuidad documentada sin tocar canon; cada sesion deja reporte `Cambios / Verificacion / Pendiente / Riesgos` y entrada en `docs/SESIONES.md`.

## 4.b Respuestas del propietario a C1-C7 (concepto VIGIA)

| # | Decision | Estado | Matiz / limite |
|---|----------|--------|----------------|
| C1 | Concepto ambiental de VIGIA ("camara de enfoque / socket del ojo") y paleta | Aprobada | Valida la direccion; el estilo definitivo se confirma con piezas de concepto. |
| C2 | Maestro de trabajo 4:5 y zona segura central 54% x 45% | Aprobada | No fija resolucion definitiva; `1080x1920` sigue descartado como candado. |
| C3 | Reutilizar `boss-vigia`/`boss-vigia-max` como hero de la ficha, sin ilustracion nueva | Aprobada | Se puede anadir una pieza dedicada despues si el propietario la pide. |
| C4 | Textos exactos de apertura y cierre | Pendiente | Usar primero el lore existente; los textos nuevos se aprueban por separado. No implementar sin confirmacion. |
| C5 | Lista exacta de 3 assets nuevos (fondo + apertura + cierre) y fallbacks | Aprobada | Produccion diferida hasta validar concepto y licencias. |
| C6 | 1-2 piezas de concepto no definitivas e investigacion de condiciones de herramientas de arte | Aprobada | Las 1-2 generaciones intentadas fallaron por credencial invalida; no reintentar en bucle. Investigacion de licencias en curso (PD8). |
| C7 | Reintentos/relectura compactos y frecuencia "primera vez por perfil" con Archivo | Aprobada | Se probara la frecuencia en VIGIA antes de extenderla a otros Nodos. |

## 4.c Nueva fase: arquitectura de experiencia (2026-12-18)

El propietario cambio la prioridad: **primero la estructura de la experiencia**
(menus, navegacion, progresion, campana, eventos), y **el arte se deriva** de esa
arquitectura. La produccion grafica definitiva y la implementacion del corte
VIGIA quedan en pausa hasta que la arquitectura se revise.

- Alcance: auditoria de `index.html`, `js/interface.js`, `js/core.js`,
  `js/director.js`, `js/config.js`, `js/entities.js`, `js/relics.js`,
  `js/assets.js`, `js/multiplayer.js`, `css/game.css`.
- Entregables: mapa de experiencia, arquitectura de navegacion, diseno de
  campana, matriz narrativa de los diez Nodos, plantilla de Nodo, sistema de
  progresion/desbloqueos, arquitectura tecnica, wireframes de baja fidelidad,
  matriz de necesidades visuales y roadmap.
- Documentos: `EXPERIENCIA_Y_NAVEGACION_KRAKEN.md`,
  `CAMPANA_Y_NARRATIVA_KRAKEN.md`, `PROGRESION_TECNICA_Y_ROADMAP_KRAKEN.md`.
- Restricciones: sin cambios de codigo de runtime, guardado, balance, canon ni
  assets; sin commits; sin produccion masiva de imagenes.
- Revertir: eliminar la seccion 4.b/4.c y los tres documentos (el resto de la
  continuidad no depende de ellos).

## 4.d Decisiones de experiencia aprobadas (2026-12-18)

Respuestas del propietario a las preguntas de los documentos de arquitectura de
experiencia.

| # | Decisión | Estado |
|---|----------|--------|
| A1.1 | Reorganizar la navegación en 4 destinos (Incursión, Archivo, Taller, Ajustes) conservando las vistas y enlaces actuales como alias | Aprobada |
| A1.2 | Portada con estado de campaña (Nodo, récord, siguiente desbloqueo) además de logros | Aprobada |
| A3.1 | Conservar el guardado v14 con campos opcionales, sin migración | Aprobada |
| A3.2 | Módulo `NK.narrative` con eventos desde `director.js` y DOM solo en `interface.js` | Aprobada |
| A2.1 | Sistema de escenas A-J con fallback textual y registro "visto/consultable" en Archivo | Aprobada |

Notas:

- Las discrepancias de lore (guardianes 6/8, Nodo 0, norma de tildes, Taller en
  ABISMO) las trabaja el propietario en paralelo con otro agente. Esta dirección
  no modifica el lore para evitar conflictos; se coordina cuando ese frente
  cierre.
- Siguen pendientes: A1.3-A1.5, A2.2-A2.5 y A3.3-A3.5.
- Implementación: no iniciada. La shell del entorno dejó de funcionar tras el
  reinicio del servidor (2026-12-18), así que no se pueden ejecutar pruebas de
  runtime hasta que vuelva.

## 5. Como se registra una decision nueva

Anadir fila o seccion con: fecha, quien aprueba (propietario/direccion),
decision, alternativas, motivo y como revertir. Si cambia canon, actualizar
`AGENTS.md` solo con aprobacion explicita y reflejarlo aqui.

## 6. Presentaciones y paquetes de revision

- 2026-12-18: `PRESENTACION_DIRECCION_ETAPA_1.md`. Detalla PD1-PD8 con
  alternativas y recomendacion, clasificacion P1-P5/D1-D4/canon, formato de
  fondos, alcance y criterios del corte VIGIA, y metodo de validacion sin video.
  Estado: revisada por el propietario; PD1-PD7 aprobadas con matices y PD8
  diferida segun la seccion 4. El cuerpo conserva las propuestas originales.
- 2026-12-18: `CONCEPTO_VISUAL_VIGIA.md`. Paquete de concepto del corte VIGIA
  (Nodo 1): concepto ambiental, fondo y capas, composicion y zonas seguras,
  iluminacion, apertura narrativa, presentacion de VIGIA, cierre/transicion,
  auditoria de recursos reutilizables, lista exacta de 3 assets nuevos,
  especificaciones tecnicas, dependencias, riesgos y criterios de aceptacion.
  Distingue aprobado de propuesto y no fija `1080x1920` ni presupuestos como
  limites. Estado: entregado para revision y aprobacion del propietario;
  decisiones C1-C7 pendientes. No implementa codigo ni produce arte final.

## 7. Decisiones narrativas (2026-12-19)

Tomadas fuera del repo (conversacion con Claude) y sincronizadas por un agente.
El detalle esta en `docs/direccion/CAMPANA_Y_NARRATIVA_KRAKEN.md` (seccion 9)
y `docs/LORE_COMPLETO.txt`.

| # | Decision | Estado | Nota |
|---|----------|--------|------|
| N1 | Patron Madre: la exploradora original era el unico patron completo de los Navis; KRAKEN la desmonto, el patron se rompio en las 10 reliquias y la flota desciende de copias degradadas. El registro se borro a proposito. | Aprobada | Reencuadra el origen de reliquias, naves y piloto; no cambia mecanica. |
| N2 | "La impresion" como protagonista visible, sin nombre propio y distinta de ECO, con reglas de voz fijas. | Aprobada | Riesgo de nombre contra "IMPRESION DE ECO" y `PILOT_IMPRINTS`; el brief propone Doctrinas de ECO. |
| N3 | Primeras Impresiones: dialogo de 4-6 lineas al primer contacto con nave, objeto de tienda, tipo de enemigo y jefe; guardado en Archivo. | Aprobada | Requiere un flag persistente nuevo: no existe uno generico por objeto. |
| N4 | ABISMO se desbloquea al completar una campana con cualquiera de los 4 finales; sin conversaciones propias; usa el historico de copias perdidas. | Aprobada con conflicto | Hoy exige CERCO vencido + 3 logros (`js/core.js:547`). No implementado. |
| N5 | Dos contadores de copias perdidas: por incursion (Cancerbero) e historico total (Oraculo, KRAKEN, Abismo). | Aprobada | Ninguno existe con ese nombre; se pueden anadir en `state` y en el guardado. |

Revertir: eliminar esta seccion y la seccion 9 del documento de campana. Los
cambios de progresion (N4) y de guardado (N3, N5) requieren su propia
aprobacion tecnica antes de tocar `js/core.js`.
