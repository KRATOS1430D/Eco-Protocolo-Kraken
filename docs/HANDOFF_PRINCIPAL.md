# Handoff - Principal Beam Free - Eco Protocolo Kraken v3.1

> **Documento histórico, no instrucciones vigentes.** Describe ubicaciones, modelos y tareas de octubre de 2026. Consulta `AGENTS.md`, `docs/README.md` y `docs/ESTADO_ACTUAL.md` antes de continuar; no ejecutes sus comandos de sincronización antiguos.

Este archivo es el relevo operativo para el nuevo modelo principal. No hace falta leer toda la conversacion anterior: aqui esta el estado real, las reglas, la verificacion y las plantillas de delegacion.

## 1. Modelo principal recomendado

- **Principal: `opencode/beam-free` con variante `max`.**
  - Ya implemento la Fase 2.
  - El roadmap lo registra con 1M de contexto.
  - Es gratis y tiene buena relacion contexto/calidad para orquestar.
- **Revisor/QA: `opencode/deepseek-v4.1-flash-free` con variante `max`.**
  - La sesion anterior se quedo corta de contexto (~160k utiles), pero sirve para revisiones acotadas, diffs y QA.
- **Exploracion rapida: `opencode/mimo-v2.6-flash-free`.**
  - Solo lectura y tareas estrechas.
- **Implementacion paralela: `opencode/glm-5.3-flash-free#max` o `opencode/beam-free#high`.**
  - Solo en archivos disjuntos.
- **Segunda opinion/arquitectura: `opencode/flint-40b-free#max` (opcional).**

Regla: el principal **no debe hacer todo solo**. Debe delegar reconocimiento, revision y tareas independientes; luego integrar y verificar el mismo.

## 2. Ubicacion y fuentes de verdad

- **Original / entrega:** `$env:USERPROFILE\OneDrive\Escritorio\PRUEBAS HERMES\navecita\Navecitas_Protocolo_Kraken - copia`
- **Copia de trabajo aislada (referencia):** `$env:USERPROFILE\OneDrive\Escritorio\PRUEBAS HERMES\navecita\Navecitas_Protocolo_Kraken_v3_1_work`
- **Servidor de la original:** `http://127.0.0.1:8733/`
- **Servidor de la copia:** `http://127.0.0.1:8732/`

El original es la fuente de verdad. La copia solo se usa como referencia; no copiar sus artefactos al original. Si hay que reconstruir, hacerlo en el original.

Documentos que hay que leer primero:

1. `docs/HANDOFF_PRINCIPAL.md` (este archivo)
2. `docs/QA_REPORT.md` - seccion Fase 2
3. `docs/ROADMAP_V3_1.md` - estado de ejecucion y Fase 3
4. `docs/PHASE2_RUTAS_ANATOMIA.md` - contrato de Incubacion
5. `git status --short` - para ver el arbol sucio preexistente

## 3. Estado actual (2026-10-23)

- **Fase 1:** cerrada. QA **32 OK - 0 fallos - 0 avisos**.
- **Fase 2 (Incubacion):** implementada, revisada, mergeada en la original y verificada.
  - QA del original: **37 OK - 0 fallos - 0 avisos**.
  - `node --check` OK en `js/config.js`, `js/director.js`, `js/entities.js`, `js/interface.js`.
  - Consola: solo `favicon.ico` 404 y avisos de `AudioContext` sin gesto; sin excepciones de juego.
  - Standalone regenerado: `Eco_Protocolo_Kraken.html`, **12.053.744 bytes**, sin recursos externos.
  - `proyecto/` sincronizado; hashes de los 4 JS coinciden con la raiz; carga por HTTP local con rutas relativas.
  - Captura de QA manual: `fase2-saco-original.png`.
- **Fase 3 (musica/organo):** implementada y verificada.
  - `musicSilence` usa tiempo de juego (`updateSilence(dt)`), la pausa lo detiene, `musicScene`/`stopTheme` lo cancelan y `quiet` se otorga una vez.
  - Harness con checks nuevos de Silencio; QA actual **49 OK - 0 fallos - 0 avisos**.
- **Fase 4 (calibracion diaria):** implementada y verificada.
  - Seed diaria, URL `seed/nave/dificultad/modo`, record diario separado y "Copiar enlace" con fallback textarea/`execCommand` y enlace visible.
  - Checks de seed, URL, record diario y cues de finales en el harness.
- **Fase 5 (accesibilidad y mando):** casi cerrada; **49 OK**, con bugs de runtime.
  - Funciona: audio 0/0.5/1 en vivo; toggles persistidos; FOCO toggle por teclado; alto contraste con clase `high-contrast`; gamepad detecta mando y mueve/dispara/pausa; reduceMotion anula shake; pausa al perder foco.
  - **Bugs:** `NK.input.isFiring()` usa `state` no definido; con `autoFire=true` lanza ReferenceError y rompe el update. El gamepad pisa `state.keys` cada frame (con mando conectado el teclado deja de mover/disparar) y no inicia partida ni navega menus. El FOCO tactil sigue siendo hold. `state.flash` no se renderiza y `reduceMotion` no reduce flash. Modo asistido sigue sin contrato.
- **QA actual:** **49 OK - 0 fallos - 0 avisos**; incluye audio 0, persistencia, alto contraste y FOCO latch; no cubre auto-fire ni gamepad en runtime.
- **Fase 0:** rescate 160 y Cero x3.00 cerrados; campana completa con seeds pendiente.
- **Git:** **sin commit**. Ultimo commit: `3b6ea90 chore: quita el sprite de prueba`.
  - El arbol tiene muchos cambios y archivos sin seguimiento previos (sprites, guardianes, README, CSS, core, bosses, docs, etc.).
  - **No limpiar, no resetear, no hacer `git add` ni `git commit`.**

## 4. Contrato de la Fase 2 (no cambiar sin pedido)

`NK.ROUTE_ANATOMY.incubator`:

| Campo | Valor |
|---|---|
| HP | 120 |
| Temporizador | 20 s |
| Recompensa al destruir | 80 chatarra |
| Add al eclosionar | `tank`, no elite |
| `xFactor` | 0.18 de la vista actual |
| `yFactor` | 0.32 de la altura |

Comportamiento:

- Al elegir la ruta de riesgo `incubator` en el Nodo 2, aparece un saco `ootheca` en el Nodo 3.
- Posicion: `x = state.camX + state.viewW * cfg.xFactor`, con clamp `60 .. state.W - 60`; `y = state.H * 0.32`.
  - No volver a `state.W * cfg.xFactor`: recorta el saco contra el borde izquierdo cuando la camara esta desplazada.
- El temporizador usa `sdt`; la pausa lo detiene; ralentizar al jugador/enemigos prolonga la cuenta.
- Si se destruye: paga 80 en `runScrap` y `save.scrap`, una sola vez, sin drop normal.
- Si se ignora 20 s: desaparece el saco y nace un `tank` normal en la posicion del saco, con `vy = 20`, `elite = false`.
- El saco tiene `noContact = true`; no bloquea el movimiento.
- `state.anatomy` guarda `enemyUid`, `timer`, `maxTimer`, `resolved`, `x`, `y`.
- Limpieza en `onBossDefeated`, `playerDied` y `startRun`.
- `activeRoute` se cierra al terminar el Nodo 3; el Nodo 4 no repite el saco.
- En Cero el saco existe igual, sin contramedidas ni mejoras.
- UI: anillo `#c66c68`, barra de tiempo sobre el saco, banners/toasts. Texto de la ruta actualizado.

## 5. Archivos y puntos de entrada

- `js/config.js`: `NK.ROUTE_ANATOMY` (linea ~21).
- `js/director.js`:
  - `spawnRouteAnatomy` (~593): spawn, posicion relativa a camara, `state.anatomy`.
  - `chooseRoute`: aplica EMP antes y llama a `spawnRouteAnatomy`.
  - `onBossDefeated`, `playerDied`, `startRun`: limpieza.
  - Texto de la ruta `incubator`.
- `js/entities.js`:
  - `updateEnemies` (~1125): rama `routeSac`, timer con `sdt`, eclosion y add.
  - `damageEnemy` / `killEnemy` (~1360): recompensa unica, `noContact`, resolucion.
- `js/interface.js` (~492): anillo y barra de tiempo.
- `tools/qa-campaign.html` (~799): 5 checks de Fase 2, ademas de los 32 de Fase 1.
- `docs/QA_REPORT.md`, `docs/ROADMAP_V3_1.md`, `docs/PHASE2_RUTAS_ANATOMIA.md`.

## 6. Verificacion reproducible

### 6.1 Sintaxis

```powershell
$orig = Join-Path $env:USERPROFILE 'OneDrive\Escritorio\PRUEBAS HERMES\navecita\Navecitas_Protocolo_Kraken - copia'
foreach ($f in @('js\config.js','js\director.js','js\entities.js','js\interface.js')) {
  node --check (Join-Path $orig $f)
}
```

### 6.2 QA del harness

Abrir:

```text
http://127.0.0.1:8733/tools/qa-campaign.html
```

Esperar `window.QA_DONE` y exigir:

```text
37 OK - 0 fallos - 0 avisos
```

Revisar consola: solo favicon 404 y avisos de AudioContext sin gesto. Si el puerto no responde, levantar un servidor estatico local desde la raiz de la original (por ejemplo `python -m http.server 8733`). No usar `file://` para la QA automatizada: el navegador de Playwright bloquea ese protocolo.

### 6.3 Build y sync (solo en la original)

```powershell
Set-Location (Join-Path $env:USERPROFILE 'OneDrive\Escritorio\PRUEBAS HERMES\navecita\Navecitas_Protocolo_Kraken - copia')
powershell -NoProfile -ExecutionPolicy Bypass -File .\tools\build-standalone.ps1
powershell -NoProfile -ExecutionPolicy Bypass -Command "Invoke-Expression (Get-Content -LiteralPath 'sync_proyecto.py' -Raw)"
```

`sync_proyecto.py` tiene extension `.py` pero es PowerShell. No copiar el standalone ni el `proyecto/` de la copia de trabajo: reconstruirlos en la original.

### 6.4 Comprobaciones de cierre

- `Eco_Protocolo_Kraken.html` existe, pesa ~12 MB y no tiene `<script src=...>`, `<link href=...>` ni `url(http...)` externos.
- `node --check` limpio.
- Harness 49 OK.
- `Get-FileHash` de los 7 JS: raiz y `proyecto/js/` coinciden.
- Cargar `http://127.0.0.1:8733/Eco_Protocolo_Kraken.html` y `http://127.0.0.1:8733/proyecto/index.html`; en ambos debe iniciar partida.
- Si se toca UI o balance, repetir la QA manual.

## 7. QA manual ya verificada

En la original, con camara al maximo:

- Saco visible; anillo y barra de tiempo legibles (`fase2-saco-original.png`).
- Pausa: 20 s -> 20 s; al reanudar 0.5 s -> 19.5 s.
- Destruccion: +80 en `runScrap` y `save.scrap`; segundo golpe +0.
- Eclosion: saco fuera, `anatomy.resolved = true`, add `tank` en la posicion del saco, `vy = 20`, no elite.
- Limpieza: `onBossDefeated` quita saco y `state.anatomy`; tras Nodos 3 y 4 no reaparece.
- Cero: saco 120 HP, sin `bait`/`blindNode`, mejoras en 0, una sola vida.

## 8. Restricciones no negociables

- **No commit.** Mantener todo sin commitear salvo pedido explicito.
- No tocar los cambios previos del original en sprites, guardianes, README, CSS, core, bosses ni otros archivos ajenos.
- No cambiar balance fuera de lo aprobado: 120 HP / 20 s / 80 chatarra para Incubacion.
- Juego offline, sin dependencias externas.
- Nombres de archivo ASCII, sin acentos, sin enes, sin espacios.
- RNG sembrado; no usar `Math.random()` para decisiones de gameplay nuevas.
- Archivos de la copia `..._v3_1_work`: solo lectura salvo pedido; el original manda.
- Si un subagente toca codigo, que sea en archivos disjuntos y que devuelva resumen, no logs enormes.

## 9. Riesgos conocidos

- El add `tank` eclosionado no se borra automaticamente al cerrar el Nodo porque el juego no limpia enemigos normales; no bloquea el avance.
- Un EMP puede danar el saco y pagar las 80; es intencional y esta probado.
- No se probo una campana completa con seeds (424242, 1, 999999) ni una pausa manual sostenida en partida real.
- `state.anatomy` no se persiste; no hay guardado a mitad de run.
- La carga `file://` no se pudo automatizar por bloqueo de Playwright; se valido con HTTP local y rutas relativas, y el standalone no tiene recursos externos.
- **Fase 3:** resuelto. `musicSilence` ya usa `updateSilence(dt)`; la pausa lo detiene y `musicScene`/`stopTheme` lo cancelan. El latido del Silencio usa la bus de SFX; decidir si debe seguir la bus de musica al cerrar Fase 5.
- **Fase 4:** resuelto. "Copiar enlace" tiene fallback con textarea/`execCommand` y enlace visible; los tests simulan clipboard ausente y clipboard que lanza.
- **Fase 5 - audio:** resuelto y probado. `setMusicVolume`/`setSfxVolume` actualizan `musicGain`/`sfxGain` en vivo; 0/0.5/1 dan 0/0.5/1; `ensure` y `syncVolume` aceptan 0; los tests de audio 0 y migracion pasan.
- **Fase 5 - auto-fire:** critico. `NK.input.isFiring()` usa `state` (no definido en `core.js`); con `autoFire=true` lanza `ReferenceError: state is not defined` y rompe `updatePlayer`. Debe ser `NK.state.mode`. El harness 49 no lo detecta.
- **Fase 5 - gamepad:** existe deteccion/deadzone/movimiento/disparo/FOCO/pausa, pero `updateGamepad()` escribe `state.keys` cada frame. Con un mando conectado, el teclado deja de mover/disparar. Tampoco mapea A/Enter para iniciar partida ni navega menus; solo Start pausa/reanuda.
- **Fase 5 - FOCO tactil:** el teclado y el gamepad alternan con `focusToggle`; el boton tactil sigue siendo hold (`pointerdown`/`pointerup`). Si el setting promete toggle, falta el tactil.
- **Fase 5 - alto contraste:** aplica `body.high-contrast` con `filter: contrast(1.35) saturate(1.2)` y text-shadow. El test de clase pasa; revisar si el filtro global es suficiente o si conviene marcar balas/HUD.
- **Fase 5 - reduce motion/flash:** `reduceMotion` solo anula el shake. `state.flash` se asigna y decrementa, pero no se renderiza; decidir si se conecta un flash y se reduce, o se documenta como estado muerto.
- **Fase 5 - modo asistido:** sigue sin contrato. No inventarlo a medias.
- **QA:** el harness 49 OK cubre audio 0, persistencia, alto contraste y FOCO latch; no cubre auto-fire, gamepad, FOCO tactil ni pausa al perder foco.

## 10. Siguiente movimiento

1. Confirmar baseline: leer docs, `git status`, `node --check`, harness 49 OK.
2. **Fase 5 no esta cerrada: hay bugs de runtime.** Corregir antes de Fase 6:
   - Auto-fire: cambiar `state` por `NK.state` en `NK.input.isFiring()`; probar con autoFire=true en partida real y anadir test.
   - Gamepad: no escribir `state.keys` directamente cada frame. Combinar mando + teclado sin pisar; mapear A/Enter para iniciar partida y navegar menus con D-pad/stick + A/B; Start pausa/reanuda.
   - FOCO tactil: con focusToggle activo, el boton tactil debe alternar, no mantener.
   - `reduceMotion`/`state.flash`: decidir si se conecta un flash y se reduce o se documenta como estado muerto.
   - Modo asistido: solo con contrato claro y records separados; si no, documentarlo sin dejarlo a medias.
   - Anadir tests de auto-fire, gamepad (mapeo/deadzone) y FOCO tactil; harness >49.
3. Delegar en paralelo solo archivos disjuntos:
   - `explore` read-only: mapear auto-fire, gamepad y FOCO tactil.
   - `general` revision: revisar los cambios y buscar regresiones.
   - `general` implementacion: auto-fire, gamepad y accesibilidad por separado.
4. Integrar en la original, ejecutar QA, build y sync.
5. Solo con Fase 5 verde, preparar Fase 6. Reportar con evidencia corta: comandos, resultados, archivos, riesgos. Sin commit.

## 11. Protocolo de delegacion

Usar la herramienta `subagent` con `model` explicito cuando haga falta. Los subagentes empiezan sin contexto: cada prompt debe ser autosuficiente.

### 11.1 Reparto recomendado

- **Reconocimiento read-only:** `agent: "explore"` + `opencode/mimo-v2.6-flash-free` (default o `low`).
  - Pedir rutas, funciones, contratos y riesgos; prohibido editar.
- **Revision/QA:** `agent: "general"` + `opencode/deepseek-v4.1-flash-free#high`.
  - Pedir blockers con `archivo:linea`, comandos ejecutados y veredicto; no editar.
- **Implementacion acotada:** `agent: "general"` + `opencode/beam-free#high` o `opencode/glm-5.3-flash-free#high`.
  - Un conjunto de archivos por agente; sin solapamiento.
- **Arquitectura/segunda opinion:** `agent: "general"` + `opencode/flint-40b-free#high`.
  - Solo si hay una decision dificil; no para tareas mecanicas.
- **`#max`:** solo para un bug concreto que se resista o una revision final que no converja. No usarlo por defecto en todos los agentes.

### 11.2 Reglas de paralelismo

- No lanzar dos agentes que editen el mismo archivo.
- El principal hace la integracion final y la verificacion; no delega la responsabilidad de cerrar.
- Para cambios riesgosos, crear un worktree con `worktree_create`; no mover la sesion sin avisar.
- Cada subagente devuelve maximo ~20 lineas: archivos, cambios, comandos, resultado, riesgos.
- Si un subagente se bloquea, el principal decide; no encadenar reintentos ciegos.
- Guardar salidas largas en archivos y leer solo lo necesario.

### 11.3 Plantilla - exploracion

```text
Read-only. No edites ni commitees.
Repositorio: <ruta>.
Objetivo: localizar <tema>.
Devuelve: archivos y lineas relevantes, funciones, flujo, riesgos y 3 archivos que deberia leer el implementador.
No pegues logs completos. Maximo 20 lineas.
```

### 11.4 Plantilla - implementacion

```text
Implementa <cambio> en <ruta>.
Toca SOLO estos archivos: <lista>. No toques nada mas. No commitees.
Contrato: <enlace a docs/HANDOFF_PRINCIPAL.md o fragmento>.
Antes de editar, confirma que los archivos existen y que no hay cambios ajenos.
Al terminar: node --check de los JS tocados, resumen del diff, comandos ejecutados y riesgos.
No inventes balance ni cambies RNG. Devuelve maximo 20 lineas.
```

### 11.5 Plantilla - revision

```text
Revisa SOLO, no edites ni commitees.
Diff/archivos: <rutas>.
Contrato: docs/PHASE2_RUTAS_ANATOMIA.md y docs/HANDOFF_PRINCIPAL.md.
Busca: regresiones, doble recompensa, fugas de estado, softlocks, problemas de camara/UI, violaciones de balance.
Ejecuta la QA que puedas. Devuelve blockers con archivo:linea y veredicto.
No pegues logs completos. Maximo 20 lineas.
```

## 12. Checklist de cierre para el principal

- [ ] Lei `docs/HANDOFF_PRINCIPAL.md`, `docs/QA_REPORT.md` (Fases 2-4) y `docs/ROADMAP_V3_1.md`.
- [ ] `git status` revisado; no limpie cambios ajenos.
- [ ] `node --check` OK.
- [ ] Harness 49 OK - 0 fallos - 0 avisos en la base; si toque Fase 5, el contador debe ser mayor y cubrir los checks nuevos.
- [ ] Consola sin excepciones de juego.
- [ ] Si toque codigo: build y sync en la original.
- [ ] Standalone sin recursos externos.
- [ ] `proyecto/` con hashes correctos y carga local.
- [ ] QA manual si toque UI/balance.
- [ ] Sin commit.
- [ ] Reporte final corto con evidencia y riesgos.

## 13. Prompt listo para pegar

El prompt operativo completo y actualizado esta en:

`docs/PROMPT_BEAM_FASE5_BUGS.md`

Usar ese archivo tal cual. Resumen:

- Mision: corregir los bugs de runtime de Fase 5 (auto-fire, gamepad, FOCO tactil) y cerrarla; Fase 3/4 ya esta cerrada y no se rehace.
- Principal: `opencode/beam-free#high`.
- Revision/QA: `opencode/deepseek-v4.1-flash-free#high`.
- Exploracion: `opencode/mimo-v2.6-flash-free` default o `low`.
- Implementacion: `opencode/glm-5.3-flash-free#high` o `opencode/beam-free#high`.
- Segunda opinion: `opencode/flint-40b-free#high`.
- `#max`: solo para un bug concreto que se resista o una revision final que no converja. No usarlo por defecto.
- Si una variante no existe, usar el default y seguir.
- Prioridad absoluta: auto-fire sin ReferenceError, gamepad sin pisar teclado y con menus, FOCO tactil toggle; revisar reduce motion/flash y modo asistido sin contrato claro.
