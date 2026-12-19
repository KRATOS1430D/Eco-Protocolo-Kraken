# Experiencia y navegación - Eco · Protocolo Kraken

Fecha: 2026-12-18. Estado: **propuesta de dirección para revisión del propietario**.
No cambia canon, código, balance, guardado ni assets. Las propuestas se marcan como
tales; lo implementado se describe con evidencia del código.

Referencias: `AGENTS.md`, `docs/direccion/REGISTRO_DECISIONES_KRAKEN.md`,
`docs/direccion/CAMPANA_Y_NARRATIVA_KRAKEN.md`,
`docs/direccion/PROGRESION_TECNICA_Y_ROADMAP_KRAKEN.md`.

Verificación de este documento: auditoría estática de `index.html`, `js/interface.js`,
`js/core.js`, `js/director.js`, `js/config.js`, `js/bosses.js`, `js/relics.js`,
`js/multiplayer.js`, `css/game.css` (HEAD `4016bad`, rama
`feature/colmena-redesign`). No se ejecutaron pruebas de runtime ni se modificó
código en esta fase.

Clasificación usada en el inventario:
**1** implementado y funcional · **2** parcialmente implementado ·
**3** existe pero mal integrado · **4** histórico/no confirmado ·
**5** propuesto para la experiencia futura.

---

## 0. Resumen ejecutivo

- El juego ya tiene **más pantallas de las que su navegación sugiere**: portada,
  Hangar con personalización, Ajustes, Tutorial, Taller, Jefes (Codex), Enemigos
  (Bestiario), Ecos (Encuentros), Logros, Archivo con 6 páginas, pausa, ruta,
  reliquia, resultado, y un lobby/overlay CO-OP. La mayoría son funcionales (1),
  pero están **planas en una sola barra de pestañas** (`tabsMarkup`) y el jugador
  no ve un modelo mental de "preparar incursión → descender → archivar → volver".
- La portada (`#landing-screen`) ofrece DESCENDER YA, Hangar y ajustes, Tutorial y
  Multijugador, más logros e audio. Es una buena puerta de entrada, pero **no
  comunica progreso de campaña** (Nodo actual, récord, siguiente desbloqueo).
- El **Hangar** (`menuMarkup`) mezcla en una sola vista: selección de nave,
  impresión de piloto, skins, récord, modo de incursión, nivel de descarga,
  protocolo, contrato de KRAKEN, pintura, Archivo de vuelo, y 9 botones de
  navegación. Funciona, pero la decisión "cómo entro" queda diluida entre
  cosmética y configuración.
- El **Archivo** ya contiene la memoria del juego (récords, reliquias, hitos,
  memorias del LEVIATÁN, lectura de KRAKEN, registro forense, muestras, finales,
  memorias recuperadas, sala de escucha) repartida entre pestañas y subpáginas.
  Es el activo más valioso para la experiencia narrativa; conviene **unificarlo
  como destino principal** en lugar de esconder Jefes/Enemigos/Ecos/Logros como
  pestañas hermanas del Hangar.
- **Propuesta rectora:** organizar la experiencia en cuatro destinos claros
  desde portada/Hangar — **Incursión** (preparar y descender), **Archivo**
  (memoria y colección), **Taller** (economía y equipo) y **Ajustes** — con el
  Tutorial/CO-OP como accesos contextuales. Sin retirar pantallas existentes:
  reagruparlas y añadir señales de progreso.
- La campaña necesita una capa de **estructura de Nodo** y **eventos narrativos**
  (ver `CAMPANA_Y_NARRATIVA_KRAKEN.md`) reutilizando `state.mode`, overlays y
  guardado v14 con campos opcionales.

---

## 1. Inventario de pantallas, menús y estados

### 1.1 Pantallas y supervistas

| Elemento | Dónde | Qué hace hoy | Clas. | Evidencia / nota |
|---|---|---|---|---|
| Portada | `#landing-screen` | Acceso: DESCENDER YA, Hangar y ajustes, Tutorial, Multijugador; insignias 00/16; audio; señal | 1 | `index.html`; listeners `landing-*` en `interface.js` |
| Portada - logros | `#achievement-grid` | Cuenta y muestra insignias de logros | 1 | `refreshAchievementCover` |
| Overlay de panel | `#overlay` > `#panel-shell` | Marco de todos los menús y resultados | 1 | `renderScreen(view, run)` |
| Hangar | `view='jugar'` (`menuMarkup`) | Preparación de incursión + personalización + accesos | 3 | Mezcla decisiones de combate y cosmética; 9 botones |
| Selección de nave | `.ship-pick[data-ship]` | 6 naves; bloqueadas hasta Nodo (`SHIP_UNLOCK_NODE`) | 1 | `hasShip`, `SHIP_ORDER` |
| Impresión de piloto | `.imprint-pick[data-pilot-imprint]` | 4 improntas (`base`, `vigia`, `carronera`, `fractura`) | 3 | Existe y guarda; sin explicación de desbloqueo/identidad |
| Librea de nave | `shipSkinMarkup`, `finalSkinBadgesMarkup` | Skin exclusiva por nave/logro o final; equipar/original | 2 | Depende de logro/final; botón en Hangar |
| Pinturas | `.paint-swatch[data-equip-paint]` | 6 pinturas; 2 por score/requisito | 1 | `SCRAP_PAINTS`; se compran en Taller |
| Récord de dificultad | `.record-card` | Mejor score/Nodo/Ciclo por protocolo elegido | 3 | Solo muestra el protocolo seleccionado |
| Modo de incursión | `#run-mode` | `campana`, `descarga`, `recitados`, `calibration` | 3 | Sin describir desbloqueo ni relación con campaña |
| Nivel de descarga | `#chain-tier` | `contenida` / `purgada` | 2 | Solo aplica a `descarga`; visible siempre |
| Protocolo de dificultad | `#difficulty` | CONTENCIÓN, CERCO, CERO, ABISMO | 1 | ABISMO deshabilitado hasta `maxProtocolUnlocked` |
| Contrato de KRAKEN | `#kraken-contract` | 6 contratos de una incursión; se lee al iniciar y se limpia | 3 | Selección no persiste; feedback solo por toast al cumplir/romper |
| Archivo de vuelo (score) | `.score-unlock-progress` | Progreso a siguiente pintura por score | 2 | Se muestra en Hangar; podría vivir en Archivo |
| Previsualización de nave | `canvas.ship-preview` | Nave animada con pintura/skin | 1 | Decorativo |
| Ajustes | `view='ajustes'` (`settingsMarkup`) | UI (auto/touch/pc), ancho, resolución fija, desbloqueo dev ABISMO, volúmenes, reduce motion, alto contraste, foco toggle, auto-fire, sistemas nuevos (espejo, Nodo 0), export/import guardado | 1 | “Desbloqueos de desarrollo” convive con ajustes de jugador (clas. 3 para publicación) |
| Tutorial | `view='tutorial'` | 5 tarjetas SVG animadas; se abre desde portada/Hangar | 1 | No sustituye onboarding en combate, lo complementa |
| Taller | `view='taller'` (`workshopMarkup`) | Planos/módulos, mejoras de chatarra, kits, pinturas, memorias ECO, contra-medidas, sellos; sellado en ABISMO | 1 | `abismoSelected()` y `canUseCountermeasures()` aplican reglas |
| Jefes (Codex) | `view='codice'` (`codexMarkup`) | Fichas de los 10 jefes con atlas animado, lore, memoria, ataques | 1 | `animateBossCodex` |
| Enemigos (Bestiario) | `view='bestiario'` (`bestiaryMarkup`) | Fichas de enemigos | 1 | `animateBestiarySprites` |
| Ecos (Encuentros) | `view='ecos'` (`encountersMarkup`) | 8 guardianes (`MINIBOSSES`) + 3 ecos (`ECHO_RECORDS`) | 1 | El subtítulo dice "Ocho guardianes... Tres ecos"; coherente con código, aunque documentos previos dijeran "6 guardianes" |
| Logros | `view='logros'` (`achievementMarkup`) | 16 logros + tarjeta de progreso ABISMO (CERCO + 3 logros de dominio) | 1 | Recompensas: desbloqueo, skin, archivo |
| Archivo | `view='archivo'` (`archiveMarkup`) | Resumen + subpáginas (ver 1.2) | 2 | Contenido amplio, descubrible por pestaña |
| Pausa | `view='pause'` | Continuar, Ajustes, Volver a portada, Abandonar al menú; memoria ECO y foco | 1 | Confirmación de salida vía `confirmLandingMarkup` |
| Elección de ruta | `view='route'` | 2 tarjetas (protegida / riesgo) tras Nodos 2, 5 y 8 | 1 | `state.mode='route'`; `chooseRoute` |
| Elección de reliquia | `view='relic-choice'` | Sustituir una de 2 reliquias activas o descartar la nueva | 1 | `state.mode='relic-choice'`; en CO-OP aplica al equipo |
| Resultado victoria | `view='win'` (`resultMarkup`) | Score, Nodo, Ciclo, chatarra, nave, desenlace, tarjeta de final, skin, modo espejo/Nodo 0, acciones | 1 | `endings`; `finalSkinBadgesMarkup` |
| Resultado derrota | `view='over'` | Score, muestra testigo, lectura KRAKEN, rescate (160), acciones | 1 | Rescate deshabilitado en CERO y `descarga`; una sola vez |
| Resultado CO-OP | `coopResultMarkup` | Resultado compartido; rescate solo anfitrión | 1 | Invitado no toca guardado local |
| Lobby CO-OP | `view='coop'` | Crear sala, unirse con código, servidor, dificultad, nave, máximo de pilotos, iniciar | 2 | Experimental, relay local `ws://127.0.0.1:8787` no desplegado |
| Overlay CO-OP en partida | `client.overlay` | Panel de sala, grupo, rutas, estado | 2 | Se inyecta desde `multiplayer.js`; no es pantalla de menú |
| Onboarding en combate | `#onboarding-hint` | 5 pistas contextuales primera vez (mover, disparar, evadir, foco, ruta) | 1 | `beginOnboarding`; flag `onboardingSeen` |
| Nodo 0 - La Semilla | `state.seedPrologue` | Prólogo fuera del índice; jefe `LA SEMILLA` (id 0) | 1 | Se activa en Ajustes; `onBossDefeated(0)` no toca índice |
| Modo Espejo | `settings.mirrorMode` | Patrones extra del jefe con la última huella/muerte | 1 | Requiere al menos un desenlace |
| Sala de escucha | Archivo (plegable) | Reproduce 17 temas por escena si está desbloqueada | 3 | Escondida dentro de un `<details>`; gran valor de identidad |

### 1.2 Páginas y pliegues del Archivo

| Subpágina | Clave de desbloqueo | Contenido | Clas. |
|---|---|---|---|
| Resumen | Siempre | Récords por protocolo, stats, 9 pliegues | 1 |
| Diario | Siempre | Últimas 20 incursiones diarias (`dailyHistory`) | 2 |
| Mapa de presión | Logro `tres_rutas_presion` | 3 rutas de presión registradas (`coverRoutes`) | 2 |
| Atlas de cicatrices | Logro `anatomia_completa` / `cero_anatomia` / `maximo_anatomia` | 10 Nodos vencidos | 1 |
| Anatomía terminal | Logro `maximo_anatomia` | 10 puntos débiles (`BOSS_WEAKPOINTS`) | 1 |
| Registro de protocolos | Logro `protocolo_maximo` | Variantes `-max` de los 10 jefes + mejor descenso ABISMO | 1 |
| Pliegues (Resumen) | Según contenido | Reliquias (10), Hitos (3), Memorias del LEVIATÁN, Lectura de KRAKEN, Registro forense, Muestras testigo, Desenlaces (4), Memorias recuperadas (`ECO_LOGS` 4), Sala de escucha (17 temas) | 2 |

### 1.3 Estados de juego y transiciones actuales

Estados observados en `state.mode`: `menu`, `playing`, `paused`, `route`,
`relic-choice`, `over`, `win`. Además existen subestados de combate
(`bossActive`, `miniboss`, `bossCooldown`, `echoEvent`, `recital`, `seedPending`,
`mirrorMode`) y estados de red CO-OP fuera del guardado local.

```
portada ──(DESCENDER YA)──────────────────────────────► playing (campaña/modo activo)
   │                                                        ▲
   ├─(Hangar y ajustes)──► jugar (Hangar) ──(Iniciar)──────┤
   ├─(Tutorial)──────────► tutorial                        │
   ├─(Multijugador)──────► coop (lobby/overlay)             │
   └─(Ajustes vía Hangar/pausa)──► ajustes                  │
                                                            │
playing ──(P / botón)──► paused ──(Continuar)──────────────┤
   │                        └─(Ajustes / Volver portada)──► ajustes / confirmación
   ├─(derrota)──► over ──(rescate)──► playing
   │                └─(Nueva incursión / Taller / Menú)──► menu
   ├─(jefe cae en Nodos 2,5,8)──► route ──(elegir)──► playing
   ├─(reliquia con 2 activas)──► relic-choice ──(elegir/descartar)──► playing
   └─(victoria Nodo 10)──► win ──(Descender)──► playing (ciclo+1)
                                   └─(Nueva / Taller / Menú)──► menu
```

### 1.4 Flujos de navegación actuales

- **Portada → combate directo:** `landing-play` → `startRun()` sin confirmación.
  El modo, nave y protocolo son los guardados en `settings` (o URL `?ship=&difficulty=&mode=`).
- **Portada → Hangar:** `landing-options` → `openMenu('jugar')`.
- **Hangar → secciones:** una fila de botones `data-tab` (Hangar, Tutorial, Taller,
  Jefes, Enemigos, Ecos, Logros, Archivo) más Ajustes y Calibración diaria.
  Las pestañas se repiten en las vistas con `tabsMarkup()`.
- **Pausa:** Continuar, Ajustes, Volver a la portada (con confirmación),
  Abandonar al menú (directo al Hangar).
- **Resultado:** Nueva incursión, Descender (solo victoria), Copiar enlace,
  Revisar Taller, Menú principal. La derrota no incluye "Reintentar mismo Nodo"
  como acción explícita: "Nueva incursión" reinicia desde Nodo 1.
- **CO-OP:** portada → Multijugador → `renderScreen('coop')` con overlay de red;
  `coop-host/join/start/copy/back`.

---

## 2. Hallazgos de experiencia

1. **Navegación plana y repetida.** Las mismas pestañas aparecen en casi todas
   las vistas; la jerarquía no distingue "preparar", "consultar" y "gestionar".
   El jugador recurrente debe recorrer una barra larga (9 botones en Hangar).
2. **Portada sin estado de campaña.** No muestra Nodo alcanzado, siguiente
   desbloqueo ni récord; el único progreso visible son insignias 00/16.
3. **Preparación de incursión poco jerarquizada.** Nave, piloto, protocolo,
   contrato, modo y nivel de descarga comparten peso visual con cosmética y
   récords. Obligaciones de modo (`chainTier` solo en `descarga`, contrato de
   una sola incursión) no se explican en contexto.
4. **Ruta de fracaso pobre.** Tras morir, "Nueva incursión" vuelve a Nodo 1;
   el jugador que quiere reintentar el Nodo donde cayó no tiene un botón claro
   (aunque técnicamente el Nodo 1 es el inicio de la campaña; en CERO ABISMO
   aplican reglas propias de relectura).
5. **Archivo valioso pero enterrado.** Reliquias, hitos, memorias, finales,
   forense y sala de escucha viven en pliegues dentro de la pestaña Archivo;
   Codex, Bestiario, Encuentros y Logros están separados como pestañas.
6. **Recompensas poco conectadas con su origen.** Logros y skins existen y se
   equipan en Hangar, pero el jugador no ve "qué desbloquea esto" en el momento
   de obtenerlo salvo toasts y la tarjeta de Logros.
7. **Señales de desbloqueo incompletas.** `SHIP_UNLOCK_NODE` (2, 3, 4, 6, 9)
   no se muestra en la selección (solo `---` en naves bloqueadas). Impresiones
   de piloto no indican si son cosméticas o mecánicas ni cómo se obtienen.
8. **Ajustes con opciones de desarrollo.** "Desbloquear ABISMO" convive con
   ajustes de accesibilidad; para publicación debe separarse o marcarse.
9. **CO-OP aparte y experimental.** Su lobby no explica que es relay local
   (`ws://127.0.0.1:8787`), requisitos ni que el invitado no guarda progreso.
10. **Doble puerta narrativa sin sistema común.** Aperturas/cierres de Nodo,
    presentación de jefes, toasts de ECO y Archivo no comparten un mismo
    registro de "visto/consultable". (Ver `CAMPANA_Y_NARRATIVA_KRAKEN.md`.)

---

## 3. Mapa de experiencia propuesto

### 3.1 Los cuatro destinos (propuesta)

```
PORTADA (estado de campaña visible)
 ├── INCURSIÓN ───────────────► Preparar y descender
 │     ├── Hangar / preparación: nave, impresión, protocolo, contrato, modo,
 │     │   nivel de descarga, ruta recomendada, último récord del protocolo
 │     ├── Personalización (pestaña dentro de Hangar): pinturas, skins, preview
 │     └── Incursión: combate, ruta, reliquia, pausa, resultado
 ├── ARCHIVO ─────────────────► Memoria y colección (destino principal)
 │     ├── Campaña: Nodos vistos, hitos, ruta/cierre narrativo
 │     ├── Bestiario: Jefes, Enemigos, Ecos/Guardianes
 │     ├── Colección: Reliquias, Finales, Pinturas/Librear, Logros
 │     └── Forense/KRAKEN: lectura de KRAKEN, registro forense, muestras,
 │         memorias recuperadas, sala de escucha, diario
 ├── TALLER ──────────────────► Economía: planos/módulos, mejoras, kits,
 │                              pinturas, memorias, contra-medidas, sellos
 └── AJUSTES ─────────────────► Audio, accesibilidad, interfaz, guardado
                                (opciones de desarrollo separadas)
```

- **INCURSIÓN** concentra lo que hoy está en Hangar + selección de nave/piloto +
  protocolo + contrato + modo. La personalización (pintura/skin/preview) se
  vuelve una subpestaña o bloque secundario para que la decisión de combate
  quede primero.
- **ARCHIVO** absorbe Codex (Jefes), Bestiario (Enemigos), Ecos (Encuentros),
  Logros y las subpáginas/pliegues actuales. Las pestañas históricas se
  conservan como subsecciones (no se rompen enlaces ni hábitos).
- **TALLER** mantiene su lógica y reglas actuales (sellado en ABISMO, CERO sin
  contra-medidas).
- **AJUSTES** se mantiene, con "Opciones de desarrollo" visualmente aparte.
- **Tutorial** y **CO-OP** quedan como accesos contextuales desde portada,
  Hangar e (CO-OP) desde pausa/ajustes; no compiten como destinos.

### 3.2 Viaje del jugador

#### Primer descenso (primera sesión)

```
Portada (insignias 00/16, DESCENDER YA)
  → incursión directa con valores por defecto (VEGA, CONTENCIÓN, campaña)
  → onboarding en combate (mover, disparar, evadir, foco, ruta)
  → Nodo 1 VIGÍA: apertura breve (primera vez, saltable), combate, jefe, cierre
  → si cae: resultado con lectura KRAKEN + muestra testigo; puede gastar 160
     de chatarra (si tiene) para rescate; si no, Nueva incursión
  → si vence: reliquia de VIGÍA (drop; elección si ya tiene 2), hito de Nodo,
     toasts de desbloqueo, siguiente Nodo
```

Decisiones del primer descenso: usar el valor por defecto o abrir "Hangar y
ajustes". Recomendación: el primer botón inicia una **incursión guiada** (ya
existe `start-guided` y onboarding) y la portada muestra una línea de estado
("Campaña · Nodo 01") para que el jugador entienda dónde está.

#### Jugador recurrente (vuelve con progreso)

```
Portada con estado: Nodo actual, récord, siguiente desbloqueo
  → Hangar:
      - ve nave recomendada y naves bloqueadas con "se abre en Nodo XX"
      - ve impronta de piloto y su efecto (mecánica o cosmética)
      - elige protocolo (ABISMO con candado explicado) y contrato
      - revisa récord del protocolo y último desenlace
  → Iniciar incursión
  → Al caer un Nodo: pantalla de cierre/interludio (primera vez) + recompensas
  → Al final: pantalla de resultado con desenlace, skin de final, logros nuevos,
     "Descender al siguiente ciclo" si venció, "Revisar Taller", "Nueva incursión"
```

#### Continuar / nueva campaña

- **No existe ranura de partida a medias** en el sentido de guardar posición de
  una incursión: el guardado es meta-progresión (v14); cada incursión empieza en
  Nodo 1 (salvo Nodo 0 opcional) y termina en derrota/victoria/abandono. Por
  tanto "continuar" hoy significa **mantener el progreso meta** (naves, logros,
  recuerdos, finales, récords), no reanudar un Nodo.
- **Propuesta:** no añadir ranuras de partida en esta fase. Aclarar en portada y
  resultado que la incursión es una "expedición" y el Archivo conserva lo
  aprendido. Si en el futuro se quiere "reanudar expedición", requiere diseño
  aparte y cambio de guardado (no está en este alcance).
- **Nueva campaña** = iniciar nueva incursión (no borra meta). Si el usuario
  quiere reiniciar todo, existe import/export y (a evaluar) un "borrar progreso"
  explícito con confirmación.

#### Elección de nave, piloto, protocolo y preparación

- Nave: 6 naves, desbloqueo por Nodo (`vega` inicial; `titan` N2; `aurora` N3;
  `specter` N4; `quasar` N6; `nova` N9). Cada una tiene rol, descripción,
  pasiva, habilidad de foco y stats VEL/CAD/AGU.
- Piloto: 4 improntas (`base`, `vigia`, `carronera`, `fractura`); hoy se eligen
  en Hangar y se guardan en `settings.pilotImprint`. Propuesta: mostrar
  mecánica exacta y si es inicial o desbloqueable (sin inventar biografías;
  usar nombre y efecto ya existentes).
- Protocolo: CONTENCIÓN, CERCO, CERO (invitado por lore/condición) y ABISMO
  (requiere `maxProtocolUnlocked`). Los cuatro tienen récord separado.
- Contrato de KRAKEN: uno por incursión, recompensa en chatarra; hoy no se
  explica que es opcional y de una sola vez.
- **Recomendación:** separar en Hangar dos columnas/bloques: "Preparar
  incursión" (nave, piloto, protocolo, contrato, modo, nivel de descarga,
  récord) y "Tu nave" (preview, pinturas, skins, Archivo de vuelo). Añadir un
  resumen de "Esta incursión" antes de Iniciar: nave + protocolo + contrato +
  modo + objetivo (Nodo 1 → 10).

#### Progresión entre Nodos y recompensas

- Al caer un jefe (1–10): score (1000 + id×500), chatarra (`BOSS_SCRAP`), plano
  del módulo en el primer registro, nave si toca, reliquia (drop), hito si
  aplica, actualización de récord, muestra testigo en CERO/ABISMO.
- Tras Nodos 2, 5 y 8: elección de ruta (`route`).
- Con 2 reliquias activas: `relic-choice`.
- Entre Nodos no hay tienda ni taller in-run (excepto resultado). No se propone
  añadir una economía in-run nueva sin aprobación.
- **Propuesta de presentación:** convertir los toasts actuales en una **tarjeta
  de cierre de Nodo** (primera vez, saltable, no bloqueante, ~2–3 s) que reúna:
  Nodo destruido, recompensa(s), 1 línea de ECO y siguiente paso/bifurcación.
  Reutiliza los textos existentes + textos nuevos aprobados (C4).

#### Derrota, reintento y rescate

- Derrota → `over` con muestra testigo (si hay frames), lectura KRAKEN,
  rescate (160 chatarra, 1 vida/1 escudo/3,2 s invuln, limpia proyectiles, una
  vez; no en CERO ni en `descarga`).
- En CERO, KRAKEN RELEE: primera muerte por Nodo no cierra; repite patrón y
  devuelve; segunda muerte en el mismo Nodo cierra.
- **Propuesta:** añadir en derrota un botón "Volver a intentarlo" (nueva
  incursión con la misma configuración) claramente etiquetado como

  "Reiniciar desde el Nodo 01", para no confundir con "rescate" ni con relectura
  de CERO. No prometer "reintentar Nodo" si no existe guardado de Nodo.
- Tras CERO RELEE, el banner/toast actual es la señal; no añadir tarjeta
  bloqueante.

#### Finalización y desenlaces

- Victoria en Nodo 10 (`LEVIATÁN`): `resultMarkup` muestra desenlace
  (`repair`, `breach`, `echo`, `discharge`; en CERO se registra además
  `cero`), tarjeta de final, skin desbloqueada si aplica, y acciones.
- `echo` requiere `loreLogs` con `quiet` y todas las `LEVIATHAN_MEMORIES`;
  `breach` si ≥2 rutas de riesgo; `discharge` en modo `descarga`; `repair` por
  defecto; CERO registra además `cero`.
- **Propuesta:** tras la pantalla de resultado (victoria o derrota) de primera
  vez en una sesión, ofrecer "Volver al Archivo" con la nueva entrada
  resaltada; no bloquear.

#### Descubrimiento de desbloqueos

- Hoy: toasts + tarjeta Logros + cambio de botones en Taller/Hangar.
- **Propuesta:** un "Registro de desbloqueo" accesible desde resultado y Archivo
  (lista de logros/naves/skins/reliquias obtenidos y pendientes con condición
  visible), reutilizando `ACHIEVEMENT_CATALOG` y las reglas existentes. Evita
  recompensas solo numéricas y conecta cada desbloqueo con su pantalla.

---

## 4. Arquitectura de navegación propuesta

### 4.1 Mapa de destinos y vistas

| Destino | Vistas existentes | Vista propuesta | Cambio |
|---|---|---|---|
| Portada | `#landing-screen` | Portada con estado de campaña y 4 accesos | Modificar (sin romper IDs) |
| Incursión / Hangar | `jugar` | `jugar` reorganizado en Preparar / Personalizar / Resumen | Modificar `menuMarkup` |
| Incursión / Combate | `playing` | Igual + eventos de Nodo | Reutilizar + eventos |
| Archivo | `archivo`, `codice`, `bestiario`, `ecos`, `logros` | `archivo` con subsecciones (Resumen, Campaña, Bestiario, Colección, Forense, Sala de escucha) | Reagrupar + redirigir pestañas antiguas |
| Taller | `taller` | Igual, con origen contextual (antes de incursión / tras derrota / desde Archivo) | Reutilizar |
| Ajustes | `ajustes` | Igual, con opciones de desarrollo separadas | Reutilizar + retoque |
| Tutorial | `tutorial` | Igual, accesible desde portada y Hangar | Reutilizar |
| CO-OP | `coop` + overlay | Igual, con página informativa de requisitos/estado | Reutilizar + copy |
| Pausa | `pause` | Igual | Reutilizar |
| Ruta | `route` | Igual, integrada en evento de Nodo | Reutilizar |
| Reliquia | `relic-choice` | Igual | Reutilizar |
| Resultado | `win`, `over`, `coopResult` | Igual + acciones "Volver al Archivo" y "Registro de desbloqueo" | Modificar |

### 4.2 Reglas de navegación

1. **Un solo `renderScreen(view, run)`** sigue siendo el router de menús. Las
   vistas nuevas (si las hay) se añaden como casos, no como HTML duplicado.
2. **Pestañas heredadas siguen funcionando:** `data-tab="codice"`,
   `bestiario`, `ecos`, `logros` redirigen a `archivo` con la subsección
   activa. Así no se rompen enlaces internos ni la costumbre.
3. **Contexto de origen:** `openMenu(tab, origin)` guarda `origin`
   (`portada`, `pausa`, `resultado`, `archivo`) para que "Volver" regrese al
   punto correcto. Hoy `settingsReturnView` ya resuelve un caso; extenderlo.
4. **Volver a portada con confirmación** solo si hay una incursión en curso
   (`state.mode` en `playing`/`paused`/`route`/`relic-choice`); desde menús,
   vuelve directo.
5. **Estado de foco/accesibilidad:** cada cambio de vista actualiza
   `aria-current` y devuelve foco al encabezado; ya hay base en `panel`.
6. **Deep links:** conservar soporte de `?ship=&difficulty=&mode=&seed=` y
   extender (propuesta) `?vista=archivo&seccion=...` solo si se aprueba.

### 4.3 Matriz de disponibilidad (actual → propuesta)

| Vista / acción | Condición actual | Condición propuesta |
|---|---|---|
| Incursión campaña | Siempre | Igual |
| ABISMO | `maxProtocolUnlocked` (CERCO vencido + 3 de 8 logros de dominio) | Igual; explicar condición en Hangar |
| Naves | `hasShip` / `SHIP_UNLOCK_NODE` | Igual; mostrar "Se abre en Nodo XX" |
| Nodos/pestañas Archivo | Siempre (subpáginas con candado por logro) | Igual; candado con condición visible |
| Taller | Siempre; sellado en ABISMO | Igual |
| Contra-medidas | `canUseCountermeasures` (no CERO) | Igual |
| Modo Espejo | `endings.length > 0` | Igual; explicar en primera victoria |
| Nodo 0 | Ajustes, siempre | Igual; ofrecer tras primera incursión como opcional |
| CO-OP | Relay local; no desplegado | Igual, con aviso de estado experimental |
| Calibración diaria | Siempre desde Hangar | Igual; destacar en portada como "hoy" |

---

## 5. Wireframes de baja fidelidad (ASCII)

Sin arte decorativo. Los bloques representan jerarquía, no píxeles.

### 5.1 Portada

```
┌───────────────────────────────────────────────────────────────┐
│  ECO · PROTOCOLO KRAKEN             [audio]                   │
│  Sector 5 // Contención activa                                │
│                                                               │
│  +---------------------------+   +--------------------------+ │
│  | CAMPAÑA                   |   | LOGROS  03/16            | │
│  | Nodo 01 - VIGÍA           |   | [x][x][x][ ][ ][ ]       | │
│  | Mejor: NODO 03 · 12.400   |   | Siguiente: ...           | │
│  | Siguiente: TITÁN (Nodo 2) |   |                          | │
│  +---------------------------+   +--------------------------+ │
│                                                               │
│  [ DESCENDER YA  > ]   (incursión guiada si es la primera)    │
│  [ Hangar y preparación ]  [ Archivo ]  [ Taller ]            │
│  [ Tutorial ]  [ Multijugador (CO-OP) ]  [ Ajustes ]          │
│                                                               │
│  WASD/Flechas  Espacio/Z  Doble Espacio  Mayús                │
└───────────────────────────────────────────────────────────────┘
```

### 5.2 Hangar / Preparar incursión

```
┌───────────────────────────────────────────────────────────────┐
│  PREPARAR INCURSIÓN                       [Archivo] [Ajustes]  │
│  ┌──────────────────────────┐  ┌────────────────────────────┐ │
│  │ NAVE                     │  │ TU NAVE                    │ │
│  │ [VEGA][TITÁN][AURORA]    │  │  (preview animado)         │ │
│  │ [ESPECTRO][QUÁSAR][NOVA] │  │  Pintura: ■ ■ ■ □ □        │ │
│  │ Rol · stats VEL/CAD/AGU  │  │  Librea:  [EQUIPAR]        │ │
│  │ Impresión: [base][vigía] │  │  Archivo de vuelo ▓▓▓░ 62% │ │
│  │            [carro][frac] │  └────────────────────────────┘ │
│  └──────────────────────────┘                                 │
│  ┌──────────────────────────┐  ┌────────────────────────────┐ │
│  │ INCURSIÓN                │  │ RÉCORD DEL PROTOCOLO       │ │
│  │ Protocolo: [CONTENCIÓN v]│  │  CONTENCIÓN                 │ │
│  │  (ABISMO bloqueado: ...) │  │  Mejor: NODO 03 · 12.400   │ │
│  │ Contrato: [Ninguno v]    │  │  Ciclo 01                  │ │
│  │ Modo:     [Campaña v]    │  └────────────────────────────┘ │
│  │ Descarga: [Contenida v]  │                                 │
│  │ Resumen: VEGA · CONTENCIÓN · campaña · Nodo 1→10           │
│  └──────────────────────────┘                                 │
│  [ INICIAR INCURSIÓN  > ]  [ Calibración diaria ]              │
│  [ Taller ] [ Tutorial ] [ Archivo ] [ Ajustes ]              │
└───────────────────────────────────────────────────────────────┘
```

### 5.3 Archivo unificado

```
┌───────────────────────────────────────────────────────────────┐
│  ARCHIVO                                                       │
│  [Resumen] [Campaña] [Bestiario] [Colección] [Forense] [Audio] │
│  ┌──────────────────────────────────────────────────────────┐ │
│  │ RESUMEN: stats · récords por protocolo · hitos            │ │
│  │ CAMPAÑA: 10 Nodos (cicatriz/anatomía) · finales · diario  │ │
│  │ BESTIARIO: Jefes · Enemigos · Ecos/Guardianes             │ │
│  │ COLECCIÓN: Reliquias · Logros · Pinturas/Librear           │ │
│  │ FORENSE: Lectura KRAKEN · Registro forense · Muestras     │ │
│  │ AUDIO: Sala de escucha (temas desbloqueados)              │ │
│  └──────────────────────────────────────────────────────────┘ │
│  [ Volver ]                                                    │
└───────────────────────────────────────────────────────────────┘
```

### 5.4 Evento de Nodo (plantilla)

```
   [entrada de Nodo]
        │
        ▼
┌──────────────────┐   (solo primera vez / primera vez por perfil)
│ APERTURA BREVE   │──[SALTAR]──┐
│ 1 ilustración    │            │
│ 2–3 líneas ECO   │            │
└──────────────────┘            ▼
        │              ┌──────────────────┐
        └─────────────►│ COMBATE / OLEADAS│
                       │ (Amenaza)        │
                       └──────────────────┘
                                │
                    ┌───────────┴───────────┐
                    ▼                       ▼
             [guardián opcional]      [jefe aparece]
                    │                       │
                    └───────────┬───────────┘
                                ▼
                     ┌─────────────────────┐
                     │ FICHA DE JEFE       │ (primera vez completa;
                     │ (compacta en reint.)│  reintento ≤1,2 s)
                     └─────────────────────┘
                                │
                          [combate jefe]
                                │
                                ▼
                     ┌─────────────────────┐
                     │ CIERRE DE NODO      │ (primera vez; saltable)
                     │ recompensa + ECO    │
                     └─────────────────────┘
                                │
                 ┌──────────────┴──────────────┐
                 ▼                             ▼
         [ruta / reliquia]              [siguiente Nodo]
                                              │
                                     (Nodo 10 → resultado)
```

### 5.5 Resultado (victoria / derrota)

```
┌───────────────────────────────────────────────────────────────┐
│  SEÑAL DE ECO - RECUPERACIÓN COMPLETA / SEÑAL INTERRUMPIDA    │
│  TÍTULO DEL DESENLACE                                         │
│  ┌────────────────────┐   SCORE 012.400                        │
│  │ tarjeta de final   │   NODO 03 · CICLO 01 · CHATARRA 240    │
│  │ (si aplica)        │   NAVE VEGA · PROTOCOLO CONTENCIÓN     │
│  └────────────────────┘                                       │
│  [Muestra testigo / lectura KRAKEN si derrota]                 │
│  [Rescate 160 si aplica]                                       │
│  [ REGISTRO DE DESBLOQUEOS: skins, logros, naves nuevas ]     │
│  [ NUEVA INCURSIÓN ] [ DESCENDER (victoria) ] [ ARCHIVO ]      │
│  [ COPIAR ENLACE ] [ TALLER ] [ MENÚ PRINCIPAL ]               │
└───────────────────────────────────────────────────────────────┘
```

### 5.6 Pausa

```
┌────────────────────────────────────┐
│  LA SEÑAL ESPERA     NODO 03       │
│  MEMORIA ECO 04/12   FOCO: MAYÚS   │
│  [ CONTINUAR INCURSIÓN ]           │
│  [ AJUSTES ]                       │
│  [ VOLVER A LA PORTADA ]           │
│  [ ABANDONAR AL MENÚ ]             │
└────────────────────────────────────┘
```

### 5.7 Ruta y reliquia (ya implementados; se conservan)

```
RUTA (Nodo 02 > 03):  [ RUTA PROTEGIDA ]  [ RUTA DE PRESIÓN ]
                       nombre/sala/detalle  nombre/sala/detalle
                       recompensa           recompensa
                       [Tomar]              [Entrar]
RELIQUIA:  [ Reemplazar 1 ] [ Reemplazar 2 ] [ Descartar nueva ]
```

---

## 6. Transiciones y estados: propuesta técnica de bajo riesgo

1. **No crear un segundo router.** Mantener `renderScreen(view, run)` y
   `state.mode`; añadir alias de vistas heredadas (`codice`, `bestiario`,
   `ecos`, `logros`) que fijen subestado de Archivo.
2. **Capa de eventos de Nodo** independiente del DOM: un módulo/objeto
   `NK.narrative` (propuesto, ver documento de campaña) que reciba eventos
   (`nodeEnter`, `bossAppear`, `bossDefeated`, `nodeClear`, `runVictory`,
   `runDefeat`, `unlock`) y devuelva una "escena" (tipo, textos, duración,
   asset, saltable). El DOM solo pinta la escena.
3. **Persistencia:** los "vistos" van como campos opcionales en v14
   (`settings.onboardingSeen` ya existe; proponer `seenScenes`, `seenIntros`,
   `seenClosures`, `lastNodeCleared` etc. solo si se aprueban y con migración
   tolerante). No cambiar la versión de guardado en la primera iteración.
4. **Recursos:** toda escena declara asset opcional y fallback; si el asset
   falta, se usa el texto y el marco CSS actual. Esto ya ocurre con el fondo
   procedural y los atlas.

---

## 7. Preguntas para el propietario (máximo 5)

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

---

## 8. Estado de verificación de este documento

- Revisión estática de código y markup; sin pruebas de runtime en esta fase.
- Los datos de pantallas, claves de guardado, desbloqueos y textos citados se
  contrastaron con el código (HEAD `4016bad`); los detalles narrativos y la
  evaluación de VIGÍA están en `CAMPANA_Y_NARRATIVA_KRAKEN.md`.
- Pendiente de aprobación del propietario antes de implementar cualquier
  cambio de navegación o guardado.
