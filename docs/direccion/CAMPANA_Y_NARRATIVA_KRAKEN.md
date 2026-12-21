# Campaña y narrativa - Eco · Protocolo Kraken

Fecha: 2026-12-18. Estado: **propuesta de dirección para revisión del propietario**.
No cambia canon, código, balance, guardado ni assets. Separa siempre:

- **[CANON]** hecho fijado en `AGENTS.md` (no modificable por dirección).
- **[IMPL]** lo que el código hace hoy (HEAD `4016bad`, rama
  `feature/colmena-redesign`), descripto sin adornos.
- **[PROP]** propuesta nueva de esta dirección, pendiente de aprobación.

Referencias: `AGENTS.md`, `docs/direccion/REGISTRO_DECISIONES_KRAKEN.md`,
`docs/direccion/EXPERIENCIA_Y_NAVEGACION_KRAKEN.md`,
`docs/direccion/PROGRESION_TECNICA_Y_ROADMAP_KRAKEN.md`,
`docs/direccion/CONCEPTO_VISUAL_VIGIA.md` (concepto previo de VIGÍA).

Verificación: auditoría estática de `js/config.js`, `js/director.js`,
`js/bosses.js`, `js/relics.js`, `js/interface.js`, `js/core.js`. Sin pruebas de
runtime ni cambios de código en esta fase.

---

## 0. Resumen ejecutivo

- La campaña ya existe y funciona: diez Nodos con jefe, Oleadas guiadas por
  Amenaza, 8 guardianes intercalados, 3 bifurcaciones de ruta, 10 reliquias,
  3 hitos, 3 ecos, memorias del LEVIATÁN, 4 desenlaces y protocolos CERO/ABISMO
  con reglas propias. **[IMPL]**
- Lo que falta no es contenido de combate sino **estructura narrativa**: cada
  Nodo no tiene apertura, cierre ni transición consistentes; los textos de lore,
  memoria e intro de jefe existen pero se muestran como toasts/banner y no se
  archivan como escenas consultables. **[IMPL] + [PROP]**
- **[PROP]** Se propone una *plantilla de Nodo* reutilizable (entrada, mensajes
  de ECO, combate, ventanas de intensidad, guardián, aparición de jefe, fases,
  recompensa, cierre, transición) donde cada Nodo usa los elementos que le
  correspondan, más un sistema de escenas `NK.narrative` con registro
  "visto/consultable" en el Archivo.
- **[PROP]** Se propone presentar las seis naves de forma progresiva ligada a
  los Nodos de desbloqueo y a las pistas ya existentes (rol, descripción,
  pasiva, foco), **sin inventar biografías** ni pilotos nuevos: los textos
  actuales son la base y cualquier biografía nueva requiere aprobación.
  Las cuatro "impresiones de piloto" (`PILOT_IMPRINTS`) se presentan como
  improntas de ECO, no como personajes.
- La matriz de diez Nodos (sección 3) reúne por Nodo: función, contexto
  canónico, presentación propuesta, estructura de encuentro, guardián, jefe,
  particularidades de combate, fases, recompensa y transición, marcando
  [CANON]/[IMPL]/[PROP] en cada celda narrativa.

---

## 1. La campaña actual: qué es (auditoría)

### 1.1 Datos del código

- `NK.BOSSES` tiene 10 entradas (más `LA SEMILLA` id 0, prólogo opcional fuera
  del índice). Campos por jefe: `id, name, sigil, shape, size, title, lore,
  memory, intro, hp, phases, module, palette, move, attacks[phase][]`.
- `state.nodeIndex` avanza al caer un jefe (`onBossDefeated` fija
  `state.nodeIndex = def.id`). La Amenaza (`state.threat`) acumula por bajas
  (`enemy.threat * diff.threatMult`) y `thresholdFor(nodeIndex)` llama al jefe.
- Tras derrotar un jefe: score (`1000 + id*500`), chatarra (`BOSS_SCRAP`,
  `70 + id*15`), plano del módulo (primer registro), desbloqueo de nave según
  `SHIP_UNLOCK_NODE` (2, 3, 4, 6, 9), reliquia (drop), hito (3, 6, 9),
  récord y muestra testigo en CERO/ABISMO. **[IMPL]**
- Rutas en `routeGate(nodeId)` para 2, 5 y 8 (bifurcación hacia el Nodo
  siguiente). **[IMPL]**
- Guardianes: `NK.MINIBOSSES` con 8 entradas y `targetBoss` 2, 4, 5, 6, 7, 8,
  9, 10; aparecen al 58% de Amenaza aproximada antes del Nodo objetivo
  (`startMiniBoss` cuando `state.threat >= threshold * 0.58` sin enemigos).
  **[IMPL]**
- Ecos: `NK.ECHO_RECORDS` (3) reimprimen una trayectoria guardada tras un Nodo,
  sin cuerpo ni daño, si hay deriva previa. **[IMPL]**
- Memorias del LEVIATÁN (`LEVIATHAN_MEMORIES`) se registran al caer Nodo 10 con
  `state.leviathanMemory`. **[IMPL]**
- Desenlaces en `endRunVictory`: `repair` (por defecto o mayoría de rutas
  protegidas), `breach` (≥2 rutas de riesgo), `echo` (`quiet` en loreLogs y
  todas las memorias del LEVIATÁN), `discharge` (modo `descarga`); CERO además
  registra `cero`. **[IMPL]**

### 1.2 Los diez Nodos (nombres y datos existentes)

| Nodo | Nombre | Título existente | Módulo | HP | Fases | Guardián previo (targetBoss) |
|---|---|---|---|---|---|---|
| 1 | VIGÍA | El ojo que abre el sector | aim | 960 | 2 | — |
| 2 | COLMENA | La nodriza de los zánganos | drone | 1300 | 2 | ALVÉOLO (2) |
| 3 | TALADRO | La perforadora del anillo | laser | 1900 | 2 | — |
| 4 | ESPIRAL | La geometría que no termina | chain | 2240 | 2 | REVERSO (4) |
| 5 | CARRONERO | El que recoge lo que dejas | magnet | 2580 | 2 | VESTIGIAL (5) |
| 6 | GEMINIS | Dos núcleos, una sola voluntad | mirror | 3000 | 2 | SINCRO (6) |
| 7 | FORJA | El yunque de los anillos | overdrive | 3450 | 2 | CRISOL (7) |
| 8 | CÁNCERBÉRO | El perro que caza señales | homing | 3800 | 2 | BASTIÓN (8) |
| 9 | ORÁCULO | El que ya sabe donde estarás | slow | 4260 | 2 | ANTÍFONA (9) |
| 10 | KRAKEN - LEVIATÁN | La forma que guarda la cámara | singularity | 5660 | 3 | PRESAGIO (10) |

Nota: los HP no incluyen escalado por dificultad/ciclo ni variantes ABISMO.
La nomenclatura del código usa VIGIA/GEMINIS/ORACULO/LEVIATAN sin tildes;
la UI y los documentos mezclan ambas formas. **[IMPL]**

### 1.3 Contenido meta de la campaña

- 10 reliquias (una por Nodo), 3 hitos (Nodos 3, 6, 9: kit + memoria ECO +
  pintura), 4 textos de ECO (`ECO_LOGS`), 3 ecos, 4 desenlaces, 16 logros,
  8 guardianes, memorias del LEVIATÁN, 5 sinergias y 5 fusiones temporales,
  8 planos/módulos de jefe en Taller. **[IMPL]**

---

## 2. Sistema narrativo y de presentación (propuesta)

### 2.1 Principios

1. **Breve y no bloqueante.** Cada escena ≤ 8 s de lectura, saltable, sin
   pausar el combate salvo en pausa natural (muerte de jefe, fin de Nodo).
2. **Canon primero.** Los textos existentes (`LORE`, `lore`, `memory`, `intro`,
   `ECO_LOGS`, memorias) se reutilizan. Texto nuevo = propuesta separada que
   requiere aprobación (C4).
3. **Una vez por perfil, siempre consultable.** `seenScenes` opcional en v14;
   el Archivo replica toda escena vista.
4. **Fallback total.** Sin asset, texto + marco CSS; sin DOM, el combate sigue.
5. **Separar lo mecánico de lo poético.** Los toasts mecánicos (desbloqueo,
   chatarra, kit) no se mezclan con las escenas narrativas.

### 2.2 Tipos de escena

| Tipo | Cuándo | Ejemplo | Duración | Salvaguardas |
|---|---|---|---|---|
| A. Apertura de campaña | Primera incursión del perfil | ECO + la cámara | 6–8 s | Saltable; no se repite |
| B. Apertura de Nodo | Entrada a un Nodo nuevo | 1 ilustración + 2–3 líneas | 5–8 s | Solo primera vez; Archivo |
| C. Intervención de ECO en combate | Hito, ruta, guardián, reliquia | 1–2 líneas en banner/toast | 2–3 s | No pausa |
| D. Aparición de jefe | `boss.entering` | Ficha con hero + título + frase | ≤2,4 s (1ª vez); ≤1,2 s reintento | PD5; no roba input |
| E. Cambio de fase | `phases` (2 o 3) | 1 línea + tell visual ya existente | 1,5–2 s | No bloquea |
| F. Cierre de Nodo | Jefe derrotado | 1–2 líneas + recompensa | 3–5 s | Primera vez; saltable |
| G. Interludio de ruta | Nodos 2→3, 5→6, 8→9 | Ya existe pantalla `route` | Actual | Se conserva |
| H. Elección de reliquia | 3ª reliquia | Ya existe pantalla | Actual | Se conserva |
| I. Desenlace | Nodo 10 | Tarjeta de final ya existente | Actual | Añadir 1 línea de escena |
| J. Archivo | Al consultar | Ficha de Nodo/escena/tema | Libre | Ya existe parte |

### 2.3 Arquitectura propuesta (técnica, detalle en el doc técnico)

```
NK.narrative (nuevo, propuesto)
  ├── events: nodeEnter, bossAppear, phaseChange, bossDefeated, nodeClear,
  │           routeChosen, relicChosen, guardianDefeated, echoEvent,
  │           runVictory, runDefeat, unlock
  ├── registry: por Nodo { opening, boss, phases[], closing, memory }
  ├── state: seenScenes (v14 opcional), lastScene
  ├── api: play(event, ctx) -> { type, lines, asset, duration, skippable }
  └── fallback: si no hay escena -> comportamiento actual (banner/toast)
```

El DOM (`interface.js`) solo recibe la escena y la pinta en el contenedor de
overlay/inline existente. `director.js` emite eventos; no conoce el DOM.

### 2.4 Registro en el Archivo

- Subpágina "Campaña" del Archivo (propuesta dentro de
  `EXPERIENCIA_Y_NAVEGACION_KRAKEN.md`): por Nodo, muestra apertura, memoria de
  jefe, cierre, guardián, ruta(s) vista(s), reliquia, hito y desenlace(s).
- Estado "visto" por escena; las no vistas aparecen veladas con su condición.
- Reutiliza `NK.BOSSES`, `NK.MINIBOSSES`, `NK.RELICS`, `NK.MILESTONES`,
  `NK.ENDINGS`; no duplica contenido.

---

## 3. Matriz de los diez Nodos

Leyenda: **[CANON]** identidad fijada · **[IMPL]** comportamiento actual ·
**[PROP]** propuesta. Los textos entre comillas son los existentes en
`js/config.js`; los marcados *nuevo* son propuestas.

### Nodo 1 - VIGÍA

- **Rol [CANON/IMPL]:** primer anillo, el ojo que decide si una señal se
  contiene o se borra. Módulo `aim`. HP 960, 2 fases.
- **Contexto [CANON]:** no tiene ejército; su veredicto es la primera prueba.
- **Presentación [PROP]:** apertura de campaña (A) + ficha de jefe (D) completa
  la primera vez. Concepto ambiental previo en `CONCEPTO_VISUAL_VIGIA.md`.
- **Encuentro [IMPL]:** oleadas normales hasta Amenaza; jefe. Sin guardián.
- **Particularidades [IMPL]:** ataques dirigidos y de lectura del jugador;
  es la puerta de entrada del sistema de lectura de KRAKEN.
- **Fases [IMPL]:** 2 (cambio por HP; ver `js/bosses.js`).
- **Recompensa [IMPL]:** reliquia OJO DE VIGÍA (graze en foco +12%),
  plano del módulo `aim`, chatarra, récord.
- **Cierre [PROP]:** primera vez, 2 líneas (VIGÍA cae, ECO registra la mirada),
  saltable, Archivo.
- **Transición [PROP]:** hacia Nodo 2; sin ruta tras Nodo 1.

### Nodo 2 - COLMENA

- **Rol [CANON/IMPL]:** nodriza de zánganos; pare crías. Módulo `drone`.
- **Guardián [IMPL]:** ALVÉOLO, "la cuna que no cierra", antes del Nodo.
- **Ruta [IMPL]:** tras vencerla, `routeGate(2)` → 3: "Bifurcación de
  cultivo" (Conducto de mantenimiento vs Nervio incubador).
- **Particularidades [IMPL]:** enjambres; el saco de huevos de la ruta de
  riesgo se puede destruir (80 chatarra) o eclosiona.
- **Fases [IMPL]:** 2.
- **Recompensa [IMPL]:** ALVEOLO DE COLMENA (poderes +15%), módulo `drone`.
- **Cierre [PROP]:** mencionar la elección de ruta como parte del cierre.

### Nodo 3 - TALADRO

- **Rol [CANON/IMPL]:** perforadora del anillo; láseres que anuncian el lugar
  de la muerte. Módulo `laser`.
- **Hito [IMPL]:** `first-seam` (Nodo 3): kit `volley`, log `chamber`, pintura
  `spore`.
- **Particularidades [IMPL]:** haz de perforación, líneas de calibración,
  esquirla.
- **Recompensa [IMPL]:** BROCA DE TALADRO (perforante +1), módulo `laser`.
- **Cierre [PROP]:** hito como momento de Archivo, no solo toast.

### Nodo 4 - ESPIRAL

- **Rol [CANON/IMPL]:** geometría que no termina; ataca en curvas. Módulo `chain`.
- **Guardián [IMPL]:** REVERSO, "la curva que recuerda".
- **Particularidades [IMPL]:** espirales, costura (`spiralSeam`), órbita.
- **Recompensa [IMPL]:** HÉLICE DE ESPIRAL (velocidad en foco +10%), `chain`.
- **Cierre [PROP]:** preparar la identidad "curva" del Nodo 6 GEMINIS.

### Nodo 5 - CARRONERO

- **Rol [CANON/IMPL]:** recicla naves, pilotos y esperanzas; campo tractor.
  Módulo `magnet`.
- **Guardián [IMPL]:** CÁMARA VESTIGIAL, "el archivo que respira" (targetBoss 5).
- **Ruta [IMPL]:** tras vencerlo, `routeGate(5)` → 6: "Cruce del anillo
  magnético" (Drenaje frío vs Campo magnético).
- **Particularidades [IMPL]:** roba mejoras, capacitor de chatarra, descarga.
- **Recompensa [IMPL]:** GARRA DE CARRONERO (8 graze = 1 chatarra), `magnet`.
- **Cierre [PROP]:** ECO comenta lo recolectado; enlace con Taller.

### Nodo 6 - GEMINIS

- **Rol [CANON/IMPL]:** dos núcleos, una voluntad; sin punto débil central.
  Módulo `mirror`.
- **Guardián [IMPL]:** SINCRO, "el pulso doble".
- **Hito [IMPL]:** `pressure-memory` (Nodo 6): kit `prism`, log `directive`,
  pintura `copper`.
- **Particularidades [IMPL]:** espejo, duplicado, dos campos de tiro.
- **Recompensa [IMPL]:** NÚCLEOS DE GEMINIS (cada 5ª salva se repite al 40%),
  `mirror`.

### Nodo 7 - FORJA

- **Rol [CANON/IMPL]:** yunque de los anillos; templa blindaje y repara.
  Módulo `overdrive`.
- **Guardián [IMPL]:** CRISOL, "el molde que se cierra".
- **Particularidades [IMPL]:** blindaje (`armor .12`), sobrecarga, placas.
- **Recompensa [IMPL]:** CRISOL DE FORJA (poder recogido +1,5 s al más corto),
  `overdrive`.

### Nodo 8 - CÁNCERBÉRO

- **Rol [CANON/IMPL]:** caza lo que intenta escapar; misiles con olfato.
  Módulo `homing`.
- **Guardián [IMPL]:** BASTIÓN, "la compuerta móvil".
- **Ruta [IMPL]:** tras vencerlo, `routeGate(8)` → 9: "Sifón de observación"
  (Descompresión vs Túnel óptico).
- **Particularidades [IMPL]:** rastreo, marcas de olor, misiles.
- **Recompensa [IMPL]:** FAUCES DE CÁNCERBÉRO (dash limpia corredor 36 px),
  `homing`.

### Nodo 9 - ORÁCULO

- **Rol [CANON/IMPL]:** calcula tu siguiente movimiento; dispara a la persona
  en la que te convertirás. Módulo `slow`.
- **Guardián [IMPL]:** ANTÍFONA, "la respuesta que llega antes".
- **Hito [IMPL]:** `blind-sight` (Nodo 9): kit `volley`, log `echo`,
  pintura `bone`.
- **Particularidades [IMPL]:** predicción (`lead`), anillos, haces de
  calibración con predicción.
- **Recompensa [IMPL]:** PRISMA DE ORÁCULO (avisos de jefe 0,15 s antes),
  `slow`.

### Nodo 10 - KRAKEN - LEVIATÁN

- **Rol [CANON]:** defensa terminal de KRAKEN, **no** el corazón del sistema.
- **Guardián [IMPL]:** PRESAGIO, "la pupila anterior".
- **Fases [IMPL]:** 3 (el único con 3).
- **Particularidades [IMPL]:** espiral, tentáculos, escoria, haz dirigido,
  minions; memoria del LEVIATÁN al caer; ventana terminal de reliquia
  (`beginTerminalWindow`).
- **Recompensa [IMPL]:** TENTÁCULO DE LEVIATÁN (+8% a la otra reliquia),
  desenlace, skin de final, posible skin de final por desenlace.
- **Cierre [PROP]:** tarjeta de desenlace + 1 línea de escena; luego resultado.

---

## 4. Plantilla de estructura de Nodo (propuesta)

No todos los Nodos usan todos los bloques. La columna "usado hoy" indica si el
código actual ya tiene algo equivalente.

| # | Bloque | Contenido | Duración | Usado hoy |
|---|---|---|---|---|
| 1 | Entrada ambiental | Cambio de paleta/fondo, 1 línea de ECO | 2–4 s | Parcial (banner de inicio) |
| 2 | Apertura narrativa | Ilustración + 2–3 líneas, saltable | ≤8 s | No (solo prólogo Nodo 0) |
| 3 | Entrada de combate | HUD, oleadas, Amenaza | — | Sí |
| 4 | Mensajes de ECO | Contexto de mecánica (1–2 líneas) | 2–3 s | Parcial (toasts) |
| 5 | Composición enemiga | Tipos de enemigos del Nodo | — | Sí (`ENEMY_TYPES`, oleadas) |
| 6 | Encuentro especial | Guardián / eco / ruta | variable | Sí (guardianes, ecos, rutas) |
| 7 | Ventanas de intensidad | Subidas y bajadas de Amenaza | — | Sí (Amenaza) |
| 8 | Cambios de escenario | Iluminación/ambiente al avanzar | 1–2 s | No (fondo global único) |
| 9 | Aparición de jefe | Ficha + presentación | ≤2,4 s | Sí (texto ~2,5 s) |
| 10 | Fases | 2 (3 en Nodo 10) | — | Sí |
| 11 | Recompensa | Chatarra, plano, reliquia, hito, nave | 2–4 s | Sí (toasts) |
| 12 | Récord / Archivo | Actualización y muestra testigo | — | Sí |
| 13 | Cierre | 1–2 líneas + resumen | 3–5 s | No |
| 14 | Continuación | Ruta / reliquia / siguiente Nodo | — | Sí |

**Recomendación [PROP]:** implementar primero los bloques 2, 8, 13 (apertura,
cambio de escenario, cierre) en VIGÍA, y los mensajes de ECO unificados (4),
porque son los que más cambian la percepción de campaña con menos riesgo.

---

## 5. Presentación progresiva de las seis naves

Hoy: `NK.SHIPS` con `name, role, desc, passive, focusSkill, stats, color...` y
`ships:` desbloqueo por Nodo. **[IMPL]**

### 5.1 Regla de presentación [PROP]

- Las naves se presentan por **Nodo de desbloqueo**: 1 VEGA (inicial), 2 TITÁN,
  3 AURORA, 4 ESPECTRO, 6 QUÁSAR, 9 NOVA (*verificar mapeo en código*:
  `SHIP_UNLOCK_NODE` es la fuente).
- Cada nave muestra en Hangar: nombre, rol, descripción existente, pasiva,
  habilidad de foco y stats. Nada de biografía nueva.
- Al desbloquear una nave (hito de Nodo), se muestra una tarjeta breve con los
  textos existentes y se registra en Archivo ("Flota").
- Las cuatro `PILOT_IMPRINTS` se agrupan como "Improntas de ECO" (no pilotos
  personajes): nombre, descripción y efecto existentes. **[PROP]**

### 5.2 Lo que no se propone

- No inventar pilotos con nombre, historia o retrato narrativo sin aprobación.
- No cambiar stats ni desbloqueos de naves en esta fase.
- No convertir las skins de final en naves distintas (son libreas).

---

## 6. VIGÍA dentro de la nueva estructura (re-evaluación)

El concepto previo sigue siendo válido en lo ambiental (cámara de enfoque,
socket del ojo, paleta). En la nueva estructura:

| Aspecto | Antes | Ahora (con esta arquitectura) |
|---|---|---|
| Formato | Corte vertical aislado del Nodo 1 | Primer Nodo del viaje, con apertura de campaña (A) + apertura de Nodo (B) + ficha (D) + cierre (F) |
| Aliados narrativos | No especificados | ECO (voz), la cámara (ambiente), VIGÍA (jefe); sin pilotos nuevos |
| Decisiones | C1–C7 | Se mantienen; además se pregunta por el sistema de escenas |
| Llegada | Sin especificar | Tras la portada y la incursión guiada; Nodo 0 opcional puede preceder |
| Post-derrota | No tratado | Resultado actual + propuesta de "volver a intentar" sin ranura in-run |
| Conexión con COLMENA | Cierre/transición propuesto | Cierre de Nodo 1 → Nodo 2; la elección de ruta aparece tras COLMENA |
| Prerrequisitos | Ninguno | Ninguno (Nodo 1 siempre disponible); assets pendientes de validación |

**Estado:** el corte VIGÍA sigue siendo el primer candidato de implementación,
pero **subordinado** a la aprobación de la experiencia base (este documento,
el de navegación y el técnico). No se produce arte definitivo.

---

## 7. Preguntas para el propietario (máximo 5)

1. ¿Se aprueba el sistema de escenas A–J con registro "visto/consultable" en
   Archivo y fallback textual?
2. ¿Se aprueba la plantilla de Nodo y priorizar bloques 2/4/8/13 en VIGÍA?
3. ¿Se aprueba presentar las naves por Nodo de desbloqueo con los textos
   existentes, sin biografías nuevas?
4. ¿Se mantiene VIGÍA como primer corte de implementación, subordinado a esta
   arquitectura?
5. ¿Se acepta que los textos nuevos se propongan aparte (C4) y no se implementen
   hasta su aprobación?

---

## 8. Estado de verificación

- Datos de Nodos, guardianes, rutas, módulos, HP, fases, hitos y desenlaces
  verificados contra `js/config.js` y `js/director.js` (HEAD `4016bad`).
- No se ejecutaron pruebas de runtime. No se modificó código ni assets.

---

## 9. Decisiones narrativas del 2026-12-19 (sincronización parcial)

Estas decisiones se tomaron fuera del repo (conversación con Claude) y se
registran aquí para que la estructura y el canon no queden desactualizados.
El detalle corto vive también en `docs/LORE_COMPLETO.txt` (sección
"DECISIONES NARRATIVAS - 2026-12-19"). No cambian mecánicas ni código de
combate. **[DECIDIDO]** = decisión del propietario; **[CONFLICTO]** = choque con
el código o un documento vigente, pendiente de decisión.

### 9.1 Patrón Madre

- **[DECIDIDO]** La exploradora original era el único patrón completo de los
  Navis. KRAKEN la desmontó y el patrón se rompió en las 10 reliquias. Toda la
  flota desciende de copias degradadas de ese patrón. El registro fue borrado a
  propósito. Sustituye al motivo "la flota busca un mundo que habitar" como
  motor profundo de la trama.
- **[IMPL]** El código no contiene ese motivo. `NK.RELICS` (`js/config.js:748`)
  describe las diez reliquias como tecnología única de cada Nodo, con efecto de
  incursión y registro permanente. Las seis naves son cascos de la flota
  invasora.
- **Reencuadre, no conflicto mecánico:** las reliquias pasan a ser fragmentos
  del patrón y la flota copias degradadas. Revisar los textos de reliquia y de
  nave, y la frase "ECO conserva el patrón del piloto" (`LORE_COMPLETO:4`):
  con el Patrón Madre, el patrón completo sería el de la exploradora.

### 9.2 La impresión

- **[DECIDIDO]** Protagonista visible nueva, llamada "la impresión". No es ECO y
  no tiene nombre propio. Reglas de voz fijas para cualquier línea suya:
  compara lo nuevo con lo poco que conoce; le da intención a lo inerte; insiste
  una vez de más ante las evasiones de ECO; su cuerpo se describe desde fuera,
  nunca en primera persona; le pone apodos fijos a lo que ECO evade.
- Nunca afirma en voz alta que es el origen del linaje: solo pregunta. ECO se
  resiste al menos una vez antes de ceder información.
- **[CONFLICTO de nombre]** "la impresión" choca con "IMPRESIÓN DE ECO" (texto
  de personalización del casco en `js/interface.js:4590` y `4618`) y con
  `PILOT_IMPRINTS` ("impresiones de piloto"). El brief
  `docs/superpowers/specs/2026-12-19-rediseno-campana-naves-reliquias-forja-lasers-guardianes-design.md`
  (§5) ya propone convertir `PILOT_IMPRINTS` en Doctrinas de ECO; eso resuelve
  parte del choque, no el rótulo del Hangar.

### 9.3 Primeras Impresiones

- **[DECIDIDO]** Diálogo corto (4-6 líneas) con ECO la primera vez que se toca
  cada nave del Hangar, cada objeto de tienda, cada tipo de enemigo (primer
  encuentro) y cada jefe (primer vistazo, antes del combate). Se guarda en el
  Archivo.
- **[IMPL]** Flags "visto" existentes, todos por categoría: `codex` (jefes),
  `minibosses`, `echoes`, `milestones`, `relics`, `ships`, `endings`,
  `leviathanMemories` y `loreLogs` (guardado v14, `js/core.js:152`). El
  bestiario muestra todos los `ENEMY_TYPES` sin marca de encontrado
  (`js/interface.js:4921`); la tienda no tiene marca de visto.
  `NK.NARRATIVE` (`js/config.js:1623`) se registra solo en memoria por incursión
  (`js/narrative.js`), no se persiste.
- **Evaluación:** no hay un flag genérico por objeto/enemigo/nave. Opciones:
  añadir una entrada nueva al guardado (`firstImpressions: []`) en la próxima
  versión compatible de v14, o reutilizar `loreLogs` (no recomendado: mezcla
  registros de ECO con impresiones). Es un cambio de datos y de UI, no de
  combate. La escena puede emitirse por el mismo `NK.narrative` con un evento
  nuevo y un registro persistente.

### 9.4 Abismo

- **[DECIDIDO]** Se desbloquea al completar la campaña una vez, con cualquiera
  de los 4 finales; no depende de cuál. No tiene conversaciones propias. Usa el
  contador histórico de copias perdidas (no el de la incursión) para que KRAKEN
  relea con más frecuencia y dureza.
- **[CONFLICTO]** Hoy se desbloquea con una campaña de CERCO vencida
  (`bestNode 10`) y tres logros de dominio: `evaluateMaxProtocolUnlock`
  (`js/core.js:547`); la UI lo repite en `js/interface.js:4567` y
  `LORE_COMPLETO:44`. La regla nueva es más amplia y cambia la progresión. No se
  aplicó en esta pasada de documentación.
- **[IMPL]** No hay conversaciones propias de ABISMO; reutiliza la campaña y
  sube presión, adaptación y lectura (`fullGenome` parte del genoma histórico,
  `js/bosses.js:683`). El "contador de copias perdidas" no existe con ese nombre.

### 9.5 Contadores de copias perdidas

- **[DECIDIDO]** Distinguir dos: uno por incursión (lo usa Cancerbero) y uno
  histórico total (lo usan Oráculo, KRAKEN y Abismo).
- **[IMPL]** No existen hoy como contadores con nombre. Por incursión: vidas
  restantes (`state.lives`) y, en CO-OP, `state.coopNodeDeaths` por Nodo; en
  CERCO, `state.reopenedNodes`. Histórico parcial: `save.deaths[nodo]` acumula
  muertes por Nodo con ataque y posición (`js/core.js:582`), y `stats` guarda
  `runs`, `victories`, `bossesKilled`, `scrapEarned` y `scoreArchive`
  (`js/core.js:207`), pero no un total de copias perdidas.
- **Se puede añadir:** contador de incursión en `state` y total histórico en el
  guardado; ambos son datos nuevos, sin tocar patrones de combate.

### 9.6 Estado del envío

Ya existe texto final (no plantilla) para: espina argumental, cómic de
apertura, 4 cómics de final, 10 escenas de llegada, 10 intro/derrota de jefe, 8
guardianes (reto/victoria/retirada), 3 de las 18 conversaciones largas (Vigía,
Colmena, Taladro), Primeras Impresiones de las 6 naves y textos de ECO
explicador (tutorial, nacimiento de copia, 10 reliquias). Están en `.md`
generados fuera del repo, listos para pegar.

Falta para un lote posterior: 15 conversaciones, Primeras Impresiones de
enemigos/jefes/tienda y los nombres reales de las Doctrinas. El silencio sobre
una pieza no significa que no exista en el canon.
