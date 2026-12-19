# Progresión, arquitectura técnica y roadmap - Eco · Protocolo Kraken

Fecha: 2026-12-18. Estado: **propuesta de dirección para revisión del propietario**.
No cambia canon, código, balance, guardado ni assets. Cada afirmación técnica
sobre el estado actual cita el código (HEAD `4016bad`, rama
`feature/colmena-redesign`); lo nuevo se marca como propuesta.

Referencias: `AGENTS.md`, `docs/direccion/REGISTRO_DECISIONES_KRAKEN.md`,
`docs/direccion/EXPERIENCIA_Y_NAVEGACION_KRAKEN.md`,
`docs/direccion/CAMPANA_Y_NARRATIVA_KRAKEN.md`.

---

## 0. Resumen ejecutivo

- **Lo que existe ya cubre más de lo que parece.** Guardado v14 con migración,
  10 Nodos, 8 guardianes, 3 rutas, 10 reliquias, 3 hitos, 4 desenlaces,
  16 logros, 6 naves, 4 improntas, 4 protocolos, 4 modos de incursión,
  Taller completo, Archivo con 6 subpáginas y 9 pliegues, CO-OP con relay.
- **La mayoría de la arquitectura de experiencia propuesta es reutilización o
  extensión**, no código nuevo: reorganizar vistas del router, añadir un
  registro de escenas y eventos de Nodo, ampliar el Archivo y la portada.
- **Pocas piezas son genuinamente nuevas:** `NK.narrative` (registro y
  reproducción de escenas), persistencia opcional de "visto", tarjeta de cierre
  de Nodo, estado de campaña en portada, y el registro de desbloqueos.
- **El guardado v14 se conserva**: todos los campos propuestos son opcionales
  con valor por defecto; no se propone subir versión en la primera iteración.
  Cualquier cambio de esquema requiere QA de guardado y aprobación.
- El roadmap prioriza: investigación y decisión → estructura de experiencia →
  prototipos documentales → implementación acotada (VIGÍA) → arte → integración
  y QA.

---

## 1. Sistema de progresión y desbloqueos

### 1.1 Inventario actual (fuente: `js/core.js`, `js/config.js`)

| Eje | Qué desbloquea | Condición actual | Dónde se ve |
|---|---|---|---|
| Naves | VEGA, TITÁN, AURORA, ESPECTRO, QUÁSAR, NOVA | `SHIP_UNLOCK_NODE` (2, 3, 4, 6, 9); VEGA inicial | Hangar (`ship-pick`) |
| Improntas de piloto | `base`, `vigia`, `carronera`, `fractura` | Sin condición en código (todas elegibles) | Hangar |
| Protocolos | CONTENCIÓN, CERCO, CERO | Disponibles (CERO con reglas propias) | Hangar |
| ABISMO | `maximo` | `maxProtocolUnlocked`: vencer CERCO + 3 de 8 logros de dominio | Hangar, Logros, Ajustes (dev) |
| Modos | campaña, descarga, recitados, calibración | Disponibles en selector | Hangar |
| Nivel de descarga | `contenida`, `purgada` | Disponible | Hangar |
| Planos/módulos | `BOSS_MODULES` (8) | Primer registro del jefe → plano; fabricar en Taller con chatarra | Taller |
| Mejoras de chatarra | cadencia, navegación, salvamento | Comprar con chatarra (no en CERO) | Taller |
| Kits | volley, prism | Comprar; algunos por hito | Taller |
| Pinturas | 6 | Comprar; 2 por score (+ jefe) | Taller/Hangar |
| Memorias ECO | 4 textos | Comprar en Taller; `quiet` requiere Nodo 10 | Taller/Archivo |
| Contra-medidas | purga, cebo, ceguera | Comprar; no en CERO | Taller |
| Reliquias | 10 | Drop del jefe correspondiente | Archivo |
| Hitos | 3 | Vencer Nodos 3, 6, 9 | Archivo |
| Finales | 4 (+ `cero`) | Condiciones de `endRunVictory` | Resultado/Archivo |
| Skins de nave | 5 (una por nave) | Logro o desenlace | Hangar |
| Skins de final | 4 | Desenlace correspondiente | Resultado/Hangar |
| Logros | 16 | Retos de dominio | Logros/Portada |
| Guardianes | 8 | Enfrentarlos antes del Nodo | Ecos |
| Ecos | 3 | Deriva previa guardada | Ecos |
| Memorias del LEVIATÁN | n | Rutas/órganos abiertos en Nodo 10 | Archivo |
| Memoria del jefe (lore) | Por jefe | Primer registro | Toasts/Codex |

### 1.2 Principio propuesto: recompensas con significado, no solo números

- Cada desbloqueo debe mostrar **qué es, de dónde viene y qué abre** (tarjeta
  con icono existente, nombre, condición y destino: Hangar/Taller/Archivo).
- Se reutilizan los catálogos ya existentes (`ACHIEVEMENT_CATALOG`,
  `SHIP_SKIN_REWARDS`, `FINAL_SKINS`, `RELICS`, `MILESTONES`, `ENDINGS`).
- No se añaden monedas nuevas ni se cambia la economía en esta fase.

### 1.3 Vínculos propuestos entre ejes

```
Campaña (10 Nodos)
 ├── Naves ───────────────► Hangar (por Nodo: 2,3,4,6,9)
 ├── Planos/módulos ──────► Taller (fabricar) ──► combatir
 ├── Reliquias ───────────► incursión (efecto) + Archivo (registro)
 ├── Hitos ───────────────► kits + memorias ECO + pinturas
 ├── Guardianes/Ecos ─────► Bestiario + memoria de campo
 ├── Memorias LEVIATÁN ───► desenlaces (echo)
 ├── Desenlaces ──────────► skins de final + modo espejo
 └── Logros ──────────────► skins, ABISMO, Archivo, portada

Taller (chatarra)
 ├── mejoras, kits, pinturas, memorias, contra-medidas
 └── se alimenta de campaña y modos

Protocolos (CONTENCIÓN/CERCO/CERO/ABISMO)
 ├── récords separados
 ├── reglas propias (vidas, escudo, rescate, relectura, sellado)
 └── desbloqueo de ABISMO por CERCO + logros
```

### 1.4 Guardado v14 y compatibilidad

Estado actual: `version: 14` con `load()` que sanea y repara, y migraciones
desde claves antiguas. Campos relevantes para esta arquitectura:

- `endings`, `achievements`, `bosses`, `relics`, `milestones`,
  `leviathanMemories`, `codex`, `minibosses`, `echoes`, `coverRoutes`,
  `loreLogs`, `maxProtocolUnlocked`, `records`, `dailyHistory`,
  `genomeArchive`, `deaths`, `witnesses`, `witnessLog`, `countermeasures`,
  `upgrades`, `kits`, `paints`, `settings`, `stats`.

**Propuesta de campos opcionales (requiere aprobación):**

| Campo | Tipo | Default | Para qué |
|---|---|---|---|
| `settings.seenScenes` | objeto `{clave:true}` | `{}` | No repetir aperturas/cierres; Archivo |
| `settings.seenIntros` | objeto | `{}` | Ficha de jefe completa vs compacta (PD5) |
| `settings.preferredOrigin` | string | `'portada'` | Volver al origen correcto |
| `campaign.lastNodeCleared` | number | `0` | Estado de campaña en portada |
| `campaign.seenNodes` | número[] | `[]` | Archivo de campaña |
| `campaign.endingHints` | objeto | `{}` | Mostrar pistas de finales sin spoiler |

Reglas:

1. `load()` debe aceptar guardados sin estos campos (defaults) y conservarlos
   al guardar.
2. No cambiar `version: 14` mientras sean opcionales. Si se necesita
   migración, hacerla con copia de seguridad exportada y pruebas de
   import/export.
3. `exportSave`/`importSave` deben seguir siendo compatibles.
4. Probar con guardados viejos (pre-14), v14 actual y v14 con campos nuevos.

---

## 2. Arquitectura funcional y técnica

### 2.1 Clasificación del trabajo

**A. Ya existe y se reutiliza**
- Router de vistas: `renderScreen(view, run)` + `state.mode`.
- Overlay/panel y HUD (`index.html`, `interface.js`).
- Pantallas de ruta, reliquia, pausa, resultado, victoria/derrota.
- Portada, Hangar, Taller, Codex, Bestiario, Ecos, Logros, Archivo.
- Guardado v14, migraciones, export/import.
- Sistema de jefes (`js/bosses.js`), guardianes (`spawnMiniBoss`), ecos,
  reliquias (`js/relics.js`), desenlaces, récords.
- Audio sintetizado (`NK.audio`, `MUSIC_SCENES` 17 temas: portada, hangar, combate, 10 jefes y 4 finales).
- Onboarding en combate y tutorial.
- Atlas de sprites y manifest (`js/assets.js`).

**B. Existe pero necesita modificación**
- `menuMarkup()`: reorganizar en Preparar / Personalizar / Resumen.
- `tabsMarkup()`: redirigir pestañas heredadas a Archivo unificado.
- `archiveMarkup()` y subpáginas: añadir campaña, flota, desbloqueos.
- `resultMarkup()`: acciones "Archivo", "Volver a intentar", registro de
  desbloqueos.
- `settingsMarkup()`: separar "opciones de desarrollo".
- `landing` (`index.html`): estado de campaña y accesos.
- `showBossIntro()`: un solo disparo (corrección ya documentada).
- `startBoss()`/`spawnBoss()`: centralizar la presentación.

**C. Existe mal integrado (necesita diseño, no reescritura)**
- Sala de escucha dentro de un pliegue.
- Contrato de KRAKEN sin explicación contextual.
- Nivel de descarga visible siempre aunque solo aplique a `descarga`.
- Impresiones de piloto sin explicación de obtención.
- CO-OP sin aviso de estado experimental/relay local.
- Récord visible solo del protocolo seleccionado.

**D. Genuinamente nuevo (propuesto)**
- `NK.narrative`: registro de escenas, eventos, reproducción y fallback.
- Tarjeta de cierre de Nodo.
- Estado de campaña en portada.
- Registro de desbloqueos.
- Persistencia de "visto" (campos opcionales).
- Subpágina de campaña/flota en Archivo.
- Página informativa de CO-OP (requisitos, estado, no guarda progreso invitado).
- Escenas de apertura/cierre por Nodo (contenido, no sistema).

### 2.2 Módulos y responsabilidades

| Módulo | Responsabilidad | Cambio propuesto |
|---|---|---|
| `js/config.js` | Datos: Nodos, textos, reliquias, hitos | Añadir metadatos de escena por Nodo (texto/assets/prioridad) sin tocar balance |
| `js/director.js` | Ciclo de incursión, Amenaza, jefes, rutas, relectura, resultados | Emitir eventos de narrativa (`nodeEnter`, `bossDefeated`, ...) |
| `js/bosses.js` | Spawn, fases, ataques, presentación | Un solo `showBossIntro`; exponer fase para escena E |
| `js/relics.js` | Reliquias, drops, ventana terminal | Sin cambio para la experiencia base |
| `js/interface.js` | DOM, router, menús, HUD, resultados | Reorganizar vistas; pintar escenas; Archivo unificado |
| `js/core.js` | Guardado, desbloqueos, audio, genoma | Campos opcionales; sin cambiar reglas de desbloqueo |
| `js/multiplayer.js` | Lobby, snapshot, overlay | Copy de estado; sin cambiar autoridad |
| `js/assets.js` | Manifest y fallback | Entradas nuevas de assets de escena con fallback |
| `js/narrative.js` (nuevo, propuesto) | Registro y reproducción de escenas | Nuevo módulo pequeño, sin dependencias |

### 2.3 Estados y transiciones (propuesta)

- Se mantiene `state.mode` y se añade un subestado **no persistente**
  `state.scene = { key, type, startedAt, skippable }` cuando hay escena.
- Las escenas no bloqueantes corren junto a `playing`; las bloqueantes
  (apertura de Nodo, cierre) usan un modo transitorio explícito o el overlay
  existente, siempre con `SALTAR`.
- `pause` conserva la incursión; `returnToLanding` limpia overlays
  (`clearRunOverlays`).
- CO-OP: el invitado no simula escenas de guardado; el anfitrión es autoridad.
  Las escenas compartidas deben decidirse (propuesta: solo el anfitrión las
  dispara y el invitado las ve vía snapshot o no las ve).

### 2.4 Eventos (propuesta de contrato)

```
nodeEnter(nodeId)
  → narrative.play('node-open', {nodeId})
bossAppear(bossDef)
  → narrative.play('boss-intro', {bossDef, firstTime})
phaseChange(bossDef, phase)
  → narrative.play('phase', {bossDef, phase})
bossDefeated(bossDef)
  → narrative.play('node-close', {bossDef})
guardianDefeated(miniDef) / echoEvent(echoDef)
routeChosen(gate, pick) / relicChosen(incoming, replaced)
runVictory(ending) / runDefeat(run)
unlock(kind, key)  → registro de desbloqueo
```

### 2.5 Persistencia y recursos

- **Persistencia:** campos opcionales (sección 1.4); ninguna escritura durante
  la escena salvo la marca de "visto" al mostrarse.
- **Recursos:** cada escena declara `asset` opcional. Si no está en el manifest
  o falla la carga, se usa texto + marco CSS (misma filosofía que
  `fallback: 'css'`/`'particle'` de `js/assets.js`). No se duplican assets por
  idioma ni por pantalla.
- **Rendimiento:** las ilustraciones de escena se cargan bajo demanda y se
  liberan al cerrar; el combate no espera a la escena (no bloqueante) salvo la
  apertura, que ocurre antes de la oleada.

### 2.6 Riesgos técnicos y mitigaciones

| Riesgo | Mitigación |
|---|---|
| Romper navegación con pestañas heredadas | Alias de vistas, probar todas las rutas |
| Corromper guardado | Campos opcionales, pruebas de load/export/import con v14 y pre-14 |
| Escenas que interrumpen combate | No bloqueantes, ≤8 s, saltable, sin robar input |
| Duplicar presentación de jefe | Centralizar en un punto |
| CO-OP divergente | Anfitrión autoridad; escenas de invitado sin guardado |
| Peso de assets | Bajo demanda, WebP, presupuesto medido no fijado |
| Mojibake | Decisión de codificación vigente; ASCII si el pipeline no es UTF-8 |

---

## 3. Matriz de necesidades visuales

Derivada de la arquitectura de experiencia: **pantalla/evento → función →
recurso necesario → tipo de arte → dimensiones (por definir) → integración**.
No es una lista de producción; las dimensiones quedan TBD hasta validar el
pipeline (ver `CONCEPTO_VISUAL_VIGIA.md` §3 y la matriz de recorte).

| Pantalla / evento | Función | Recurso necesario | Tipo de arte | Dimensiones | Integración |
|---|---|---|---|---|---|
| Portada | Identidad + estado | Fondo actual + estado de campaña | UI/texto + módulo | TBD | `#landing-screen` |
| Hangar | Elegir nave/piloto/protocolo | Preview existente + iconos de naves/skins | Pixel art existente | TBD | `menuMarkup` |
| Nave (cada una) | Identidad de flota | `ships/*.webp` | Pixel art | 64 px | `js/assets.js` |
| Impronta de piloto | Identidad de ECO | `imprint-portrait` existente | Sprite/UI | TBD | `menuMarkup` |
| Nodo - apertura | Contexto narrativo | Ilustración de apertura por Nodo | Ilustración híbrida | TBD (maestro 4:5 propuesto para VIGÍA) | Escena B |
| Nodo - entrada | Ambiente | Fondo de Nodo | Ilustración + capas procedurales | TBD | Escena A |
| Nodo - cierre | Recompensa/cierre | Ilustración de cierre por Nodo | Ilustración híbrida | TBD | Escena F |
| Jefe - ficha | Presentación | Atlas `boss-*` (hero) | Pixel art existente | 256/640 | `showBossIntro` |
| Jefe - fase | Señal de cambio | Tell visual existente | Efecto procedural | — | Escena E |
| Guardián | Identidad | Atlas de guardián existente | Pixel art | TBD | Ecos |
| Eco | Reimpresión | Atlas de ecos existente | Pixel art | TBD | Ecos |
| Reliquia | Recompensa | `ui-node-relics.webp` | Pixel art | 48 px | `relic-choice` |
| Ruta | Decisión | Fondo/iconos de ruta | UI + procedural | TBD | `route` |
| Resultado | Cierre | Tarjeta de final existente | Ilustración/atlas | 192 px | `resultMarkup` |
| Archivo | Memoria | Retratos/atlas existentes | Mixto | TBD | `archiveMarkup` |
| Sala de escucha | Identidad sonora | Sin arte nuevo (nombres + líneas) | UI | — | Archivo |
| Taller | Economía | Iconos de poderes existentes | Pixel art | TBD | `workshopMarkup` |
| CO-OP lobby | Estado de red | Iconos `coop-*` existentes | UI | TBD | `renderScreen('coop')` |
| Logros | Progreso | Insignias existentes | UI | TBD | `achievementMarkup` |
| Pinturas/skins | Personalización | Swatches existentes | Color/atlas | TBD | Hangar |
| Desenlace | Emoción | Tarjetas de final existentes | Ilustración/atlas | 192 px | Resultado |

Nota: no se propone producir arte nuevo en esta fase. El único paquete de
concepto previo es VIGÍA (3 assets propuestos), pendiente de validación.

---

## 4. Roadmap de implementación (propuesto)

Prioricé: investigación → experiencia → decisiones → estructura → prototipos →
arte → integración → QA. Cada fase tiene puerta de aprobación.

### Fase 0 - Investigación y decisión (actual)
- [x] Auditoría de código y experiencia.
- [x] Inventario de pantallas, estados y desbloqueos.
- [x] Documentos de arquitectura (este paquete).
- [ ] Respuesta del propietario a las preguntas P (navegación, campaña,
      progresión) y C1–C7 (VIGÍA).
- **Puerta:** decisiones registradas en `REGISTRO_DECISIONES_KRAKEN.md`.

### Fase 1 - Estructura de experiencia (sin arte, documental/prototipo)
- [ ] Aprobar mapa de 4 destinos y redirección de pestañas.
- [ ] Aprobar estado de campaña en portada y subpágina de Archivo.
- [ ] Prototipo HTML aislado (opcional) para validar jerarquía visual.
- **Puerta:** wireframes aprobados.

### Fase 2 - Sistema narrativo mínimo
- [ ] Diseñar `NK.narrative` (API y registro) y campos opcionales v14.
- [ ] Implementar fallback textual.
- [ ] Escenas de VIGÍA (apertura, ficha, cierre).
- **Puerta:** revisión funcional con VIGÍA; sin arte final.

### Fase 3 - Integración de campaña
- [ ] Eventos en `director.js`.
- [ ] Tarjeta de cierre de Nodo.
- [ ] Registro de desbloqueos y Archivo de campaña.
- **Puerta:** campaña completa jugable con escenas y sin regresiones.

### Fase 4 - Arte de concepto y validación
- [ ] 1–2 piezas de concepto no definitivas (VIGÍA).
- [ ] Validar legibilidad, pipeline y licencias (PD8).
- **Puerta:** aprobación de estilo; solo entonces producción.

### Fase 5 - Producción de arte (acotada)
- [ ] Assets aprobados de VIGÍA (3 propuestos).
- [ ] Nodos siguientes solo tras validación.

### Fase 6 - Integración final y QA
- [ ] Pruebas: guardado v14/pre-14, export/import, CERO/ABISMO, CO-OP,
      móvil, accesibilidad, rendimiento.
- [ ] Regenerar standalone si se autoriza.
- **Puerta:** campañas manuales y revisión móvil antes de publicar.

### Fase 7 - Publicación (postergada, PD8)
- Licencias de código/arte, hosting CO-OP, `opencode.json`, historial Git.

---

## 5. Preguntas para el propietario (máximo 5)

1. ¿Se aprueba conservar v14 con campos opcionales (sin migración) como
   estrategia de guardado de esta etapa?
2. ¿Se aprueba el módulo `NK.narrative` con eventos desde `director.js` y DOM
   solo en `interface.js`?
3. ¿Se aprueba el roadmap Fase 0–7 con puertas de aprobación?
4. ¿Se aprueba que la matriz de necesidades visuales no inicie producción de
   arte hasta validar el concepto VIGÍA?
5. ¿Se mantiene CO-OP como experimental con aviso, sin inversión de red nueva
   en esta etapa?

---

## 6. Verificación

- Datos de progresión y guardado cotejados con `js/core.js` (`SAVE_KEY`,
  `load`, `ACHIEVEMENT_CATALOG`, `MAXIMUM_UNLOCK_ACHIEVEMENTS`, métodos
  `registerBoss`, `registerRelic`, `registerMilestone`, `registerEnding`,
  `buyCountermeasure`, `saveSetting`) y `js/config.js` (naves, protocolos,
  reliquias, hitos, finales).
- Sin pruebas de runtime ni cambios de código en esta fase.
