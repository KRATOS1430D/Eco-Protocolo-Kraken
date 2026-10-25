# Relevo: recompensas visuales y variantes de Abismo

Fecha: 2026-10-24

## Estado actual

Las recompensas visuales de los 16 logros ya estan conectadas al juego:

- Cinco libreas exclusivas: se desbloquean con su logro, se equipan solo en su nave, persisten por nave y se pueden devolver al acabado original.
- Diez variantes terminales de jefe: se usan en combate solo cuando la dificultad activa es `maximo` y el guardado tiene `maximo_anatomia`.
- El colapso especial del LEVIATAN exige ademas `leviatan_sin_margen`.
- El Archivo muestra las mismas diez hojas y el mismo mapeo que el combate.

### Paso 1 de Abismo jugable: completado

PROTOCOLO ABISMO ya se ofrece como cuarta dificultad del Hangar. La opcion se muestra siempre, pero queda deshabilitada como `PROTOCOLO ABISMO - BLOQUEADO` mientras falta `maxProtocolUnlocked`; el Hangar explica que se habilita al vencer CERCO y reunir tres logros de dominio. CERO no es requisito.

- `NK.DIFFICULTIES.maximo` usa dos vidas, escudo maximo 2, rescate normal de 160 y taller habilitado. No comparte la austeridad de CERO.
- Score x2.00 y record propio en `records.maximo`; el Archivo oculta esa fila mientras el protocolo esta bloqueado.
- `saveSetting('difficulty', 'maximo')` se rechaza sin acceso. `startRun` y el parametro de URL degradan un `maximo` bloqueado a `cerco`, y el guardado se corrige al cargar.
- Los valores base de presion (`spawn`, `speed`, `hp`, `bullet`, `bossHp`, `drop`, `threatMult`) siguen en configuracion; la capa extra vive en `NK.DIFFICULTIES.maximo.abyss`.
- PROTOCOLO CERO conserva una vida, escudo maximo 1, sin rescate, score x3.00 y record separado.

### Paso 2 de Abismo: presion y adaptacion: completado

La segunda capa no anade jefes, armas ni biomas. Cambia el ritmo de los Nodos existentes y solo se activa cuando `state.diff` es `maximo`:

- Guardianes antes: el centinela aparece al 46 % de la Amenaza del Nodo, no al 58 %. CERO mantiene el 58 %.
- Oleada extra: desde el Nodo 2, cada ciclo puede soltar una defensa adicional con 18 % de probabilidad. El limite de enemigos de la arena sigue vigente.
- Menos recuperacion: el escudo tarda 38 s en reforjarse (antes 25) y el organo ya no regala un escudo al empezar el combate. CERO sigue sin regeneracion.
- Sin reapertura de CERO: si el piloto pierde las dos vidas, la incursion termina. KRAKEN RELEE sigue intacto en CERO.
- Organos mas rapidos: la cadencia de ataque se multiplica por 1.14 solo en Abismo. Los avisos minimos (`BOSS_MIN_TELL`) y las ventanas de lectura no cambian.
- Adaptacion mas densa: la huella del genoma puede desplegar tres familias de anticuerpos (`ring`, `aimed`, `homing`), con demora x0.78, intervalo x0.84 y velocidad x1.06.
- Relectura de apertura mas corta: el patron que mato al piloto llega antes y vuelve antes.
- Segunda lectura: al 18 % de vida del jefe final, si ya se activo KRAKEN RELEE, el mismo patron vuelve con 0.9 s de demora y 3.6 s de intervalo. Se anuncia con `KRAKEN CIERRA EL MARGEN`.

Los avisos siguen siendo visibles: la presion acorta el aire entre ataques, no oculta el ataque.

## Mapa de libreas

Hoja: `assets/sprites/atlases/ship-skins.png`, 800x160, cinco celdas de 160 px.

| Frame | Nave | ID | Logro | Nombre |
|---|---|---|---|---|
| 0 | TITAN | `mantle-containment` | `cerco_sin_rescate` | MANTO DE CONTENCION |
| 1 | VEGA | `seamless-hull` | `manto_intacto` | CASCO SIN FISURAS |
| 2 | QUASAR | `echo-trace` | `descarga_limpia` | TRAZA DE ECO |
| 3 | SPECTER | `echo-silence` | `sin_injertos` | SILENCIO DE ECO |
| 4 | AURORA | `closing-nerve` | `maximo_presion_total` | NERVIO DE CIERRE |

No cambiar el orden de los frames: la hoja y el Hangar comparten ese contrato. AURORA sigue legitimamente bloqueada hasta obtener `maximo_presion_total`.

## Mapa de jefes

Cada hoja mide 640x640 y contiene una reticula 4x4: latido (fila 0), aviso/descarga (fila 1, columnas 0-1 y 2-3), dano (fila 2) y colapso (fila 3).

| Nodo | Hoja base | Hoja terminal |
|---|---|---|
| 1 | `boss-vigia.png` | `boss-vigia-max.png` |
| 2 | `boss-colmena.png` | `boss-colmena-max.png` |
| 3 | `boss-taladro.png` | `boss-taladro-max.png` |
| 4 | `boss-espiral.png` | `boss-espiral-max.png` |
| 5 | `boss-carronero.png` | `boss-carronero-max.png` |
| 6 | `boss-geminis.png` | `boss-geminis-max.png` |
| 7 | `boss-forja.png` | `boss-forja-max.png` |
| 8 | `boss-cancerbero.png` | `boss-cancerbero-max.png` |
| 9 | `boss-oraculo.png` | `boss-oraculo-max.png` |
| 10 | `boss-leviatan.png` | `boss-leviatan-max.png` |

VIGIA no usa `drawBossAtlasFrame`: tiene `drawVigiaAtlasFrame` y su propio contrato de filas. Si se toca ese camino, volver a comprobar el PNG antes de cambiar indices.

## Reglas de activacion

En `js/interface.js`:

- `maxBossVariantActive()` exige `state.diff.key === 'maximo'` y `hasAchievement('maximo_anatomia')`.
- Si la hoja terminal no carga o no decodifica, se usa la hoja base del jefe.
- En LEVIATAN, sin `leviatan_sin_margen`, el colapso se limita a las columnas 0-2.
- El Archivo (`archiveProtocolsPage`) usa `MAX_BOSS_ATLAS_KEYS` y `SPRITE_FILES` como fuente unica.

En `js/core.js`:

- El guardado version 14 conserva `shipSkins` por nave y `records.maximo`.
- `hasShipSkin`, `equippedShipSkin`, `unlockShipSkin` y el equipamiento validan nave, logro e IDs.
- La migracion crea estructuras vacias y descarta libreas forjadas sin logro.

## Verificacion realizada

- `node --check` en `js/config.js`, `js/core.js`, `js/director.js`, `js/bosses.js` y `js/entities.js`.
- Harness de guardado y libreas: 19/19 (version 14, migracion, exclusividad, persistencia, restauracion, AURORA bloqueada, frames 0-4).
- Harness estatico de atlas y gating: 17/17 (rutas, 640x640, gating, colapso del LEVIATAN, VIGIA, `maximo` dentro de orden, puerta de acceso, mapeo de recompensas).
- Harness del Paso 1 de Abismo: 23/23 (configuracion, CERO intacto, record separado, rechazo sin acceso, carga saneada, opcion bloqueada, fallback de `startRun`, texto ASCII).
- Harness del Paso 2 de Abismo: 18/18 (valores de presion/adaptacion, tres anticuerpos, guardianes al 46 % frente al 58 % de CERO, reapertura desactivada solo en Abismo, KRAKEN RELEE intacto en CERO y textos ASCII).
- Navegador local: Hangar bloqueado y desbloqueado, seleccion y arranque de `maximo` con score 2.00, record separado en el Archivo, y fallback a `cerco` sin acceso. Revisado a escritorio, 390 px y 320 px; sin desbordamiento horizontal.
- Navegador local, Paso 2: VIGIA arranca con `pressure: 1.14` y la configuracion de adaptacion activa; al 17 % de vida y con un registro de muerte previo, la segunda lectura anade el patron `beam` con 0.9 s de demora. CERO arranca con una vida, un escudo y sin `abyss`.
- En movil, el panel del Hangar ahora permite desplazamiento vertical (`overflow-y:auto` a 700 px o menos); antes el selector de dificultad quedaba recortado detras de la barra de acciones.
- HTML autonomo regenerado con `tools/build-standalone.ps1`.

No se hizo una partida completa de Abismo ni QA de combate de las diez variantes terminales en esta sesion. La capa de presion y la segunda lectura se comprobaron con arranque y estado forzado en navegador; el balance con partidas reales queda para el siguiente paso.

## Siguiente paso recomendado

1. Jugar Abismo completo y ajustar el balance de guardianes, oleada extra, escudo y segunda lectura.
2. Probar en combate las diez variantes, el colapso normal y el colapso terminal del LEVIATAN.
3. Revisar el rendimiento de las hojas terminales en movil y confirmar que CERO no cambia.
4. No cambiar IDs, frames ni orden de naves para no invalidar guardados.

## Trampas conocidas

- `SPRITE_FILES` carga las hojas pesadas de forma diferida (`ship-skins` y `*-max`). No convertirlas en carga inicial.
- En el Archivo, las miniaturas usan `background-image` en linea. Una variable CSS con `url()` relativa se resuelve contra `css/game.css` y produce 404.
- `js/bosses.js` tenia una asignacion temprana de `NK.bosses.readPlayer` antes de crear `NK.bosses`; se corrigio porque impedia cargar el juego. Mantener el orden de inicializacion.
- El arbol de trabajo contiene cambios ajenos de etapas anteriores. No revertir, limpiar ni preparar archivos fuera de este paso.
