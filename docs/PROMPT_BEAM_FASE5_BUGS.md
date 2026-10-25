# Prompt operativo - Beam principal - Corregir bugs de Fase 5

Usar en una sesion nueva, en la carpeta original, con `opencode/beam-free` variante `high` (o la maxima disponible si `high` no aparece). No usar `max` por defecto; reservarlo para un bug concreto que no converja o para la revision final.

```text
Eres el modelo principal de Eco - Protocolo Kraken v3.1. Trabajas en:
C:\Users\ANDRES ESTEBAN\OneDrive\Escritorio\PRUEBAS HERMES\navecita\Navecitas_Protocolo_Kraken - copia

MISION
Cerrar de verdad la Fase 5 (Accesibilidad y mando). El checkpoint anterior dice
"49 OK" y "Fase 5 deuda cerrada", pero la verificacion encontro bugs de runtime
que el harness no cubre. No empieces Fase 6 hasta que estos bugs esten
corregidos, probados y documentados. No rehagas Fase 2/3/4 ni el audio.

LECTURA OBLIGATORIA, EN ESTE ORDEN
1. docs/HANDOFF_PRINCIPAL.md
2. docs/QA_REPORT.md
3. docs/ROADMAP_V3_1.md
4. tools/qa-campaign.html
5. js/core.js, js/interface.js, js/entities.js, js/director.js
6. git status --short

No leas la conversacion anterior. El handoff y este prompt contienen el estado.

BASELINE VERIFICADO (2026-10-23)
- Harness: 49 OK - 0 fallos - 0 avisos; consola limpia.
- node --check: 6/6 OK (config, rng, entities, director, core, interface).
- Standalone Eco_Protocolo_Kraken.html: 12.078.534 bytes, 0 recursos externos.
- proyecto/js: hashes raiz = proyecto (7/7).
- Sin archivos staged; ultimo commit 3b6ea90; sin commit nuevo.
- FOCO por teclado funciona: Shift enciende, segundo Shift apaga; reset en pausa.
- Alto contraste aplica y quita body.high-contrast; el test 49 lo cubre.
- Audio 0/0.5/1 y persistencia/migracion de toggles siguen OK.
- Gamepad existe, pero con un mando conectado pisa el teclado.
- Auto-fire esta roto: con autoFire=true lanza ReferenceError.

BLOQUEADORES REALES (no son opiniones)
A. Auto-fire: ReferenceError critico
   - NK.input.isFiring() usa `state` en core.js:
     `... autoFire && state && state.mode === 'playing'`
   - `state` no existe en el scope de core.js; solo existe NK.state.
   - Verificado en runtime: con autoFire=false devuelve false; con
     autoFire=true lanza `ReferenceError: state is not defined`.
   - El harness 49 no lo detecta porque no ejecuta autoFire=true.
   - Debe usarse NK.state.mode. Probar en partida real, no solo unitario.

B. Gamepad: pisa el teclado y no permite jugar solo con mando
   - updateGamepad() escribe state.keys['ArrowLeft/Right/Up/Down'] y
     state.keys['Space'] en cada frame.
   - Verificado con un gamepad simulado: tras poner ArrowLeft=true y
     Space=true, 10 frames despues ambos quedan false. El teclado deja de
     mover/disparar si hay un mando conectado.
   - Tampoco mapea A/Enter para iniciar partida ni D-pad/stick + A/B para
     navegar menus; Start solo pausa/reanuda. Un jugador solo con mando no
     puede empezar desde el menu.
   - No escribas state.keys desde el gamepad. Usa un estado de gamepad
     separado y combinalo en los puntos de lectura (movement, isFiring,
     isFocus, menus). Teclado, raton y tactil deben seguir funcionando a la vez.
   - Deadzone ~0.22; soportar hot-plug; limpiar flags al desconectar; evitar
     repeticion con edge-trigger; no disparar en menu/pausa.

C. FOCO tactil: sigue siendo hold
   - El teclado y el gamepad alternan con focusToggle, pero focus-button usa
     pointerdown=true / pointerup=false.
   - Con focusToggle=true, un toque debe alternar el latch; el pointerup no
     debe apagarlo. Con focusToggle=false, mantener el comportamiento hold.
   - Actualizar focusMusic y HUD igual que el teclado; no dejar musica colgada.

D. Reduce motion / flash: incompleto
   - reduceMotion solo anula shake; state.flash se asigna pero no se renderiza.
   - Auditar si hay un flash visible. Si no lo hay, documentarlo como estado
     muerto; si se conecta, debe respetar reduceMotion. No inventar un flash
     nuevo solo para reducirlo.

E. Modo asistido: deuda opcional
   - No hay contrato. No lo implementes a medias ni mezcles records.
   - Si no hay diseno claro, documenta la deuda y sigue.

F. Documentacion desactualizada
   - QA_REPORT y HANDOFF tenian contadores viejos (47) y riesgos obsoletos.
   - Deben reflejar el harness real (>49) y los bugs corregidos, no solo el
     deseo de que Fase 5 este cerrada.

FASE 5G - AUTO-FIRE (P0, hacer primero)
1. Cambiar `state` por `NK.state` en NK.input.isFiring().
2. Mantener el disparo manual sin cambios; autoFire no debe duplicar el disparo
   si el jugador tambien mantiene Space/Z/J.
3. No disparar fuera de state.mode === 'playing'; respetar pausa y perdida de
   foco.
4. Confirmar que usa la cadencia real de updatePlayer (state.fireTimer, nave,
   rapid, overdrive, bossSync, breachSync), no un timer fijo.
5. Eliminar o documentar state.autoFireTimer si quedo muerto; no mantener dos
   sistemas de disparo.
6. Test nuevo en tools/qa-campaign.html: con autoFire=true, NK.input.isFiring()
   devuelve true sin lanzar; con autoFire=false y sin teclas, false. Anadir una
   prueba de runtime/partida que ejecute el camino de updatePlayer.

FASE 5H - GAMEPAD (P0, despues del auto-fire)
1. Estado separado, por ejemplo NK.state.gamepad = { connected, index, left,
   right, up, down, fire, focus, startPrev, aPrev, bPrev }.
2. No asignar state.keys[...] desde el sondeo del mando. Combinar en
   movement(), isFiring(), isFocus() y en la navegacion de menus.
3. Stick izquierdo y D-pad (botones 12-15) para mover; deadzone 0.22.
4. A/RB disparar; B/LB FOCO; Start/Options pausa/reanuda; A aceptar/iniciar;
   B volver en menus. Si focusToggle=true, B alterna FOCO; si no, hold.
5. En menu: D-pad/stick navega, A/Enter inicia la partida por el mismo camino
   que el boton/tecla existente. No dupliques la logica de startRun.
6. Hot-plug con gamepadconnected/gamepaddisconnected; al desconectar limpiar
   todos los flags y no dejar inputs pegados.
7. No romper teclado, raton ni tactil. Prueba explicita: mando conectado +
   teclado debe mover y disparar; mando desconectado no debe dejar estados.
8. Para el harness, haz el mapeo testeable (funcion pura o helper expuesto).
   No agregues un test que solo compruebe que la funcion existe. Si el loop del
   iframe no corre, llama al helper de merge directamente.
9. La prueba fisica de un mando real es manual: documenta modelo y resultado.
   No la declares automatizada.

FASE 5I - FOCO TACTIL
1. En focusOn: si focusToggle esta activo, alternar state.focusToggleLatch y
   llamar focusMusic(latch) + updateHUD; si no, state.focusTouch = true.
2. En focusOff/pointercancel/pointerleave: solo limpiar focusTouch cuando el
   modo hold esta activo; no apagar el latch del toggle.
3. Test con PointerEvent: toggle on -> pointerdown enciende, pointerup mantiene,
   segundo pointerdown apaga; toggle off -> down enciende, up apaga.

FASE 5J - REDUCE MOTION / FLASH
1. Auditar state.flash y cualquier flash visual. Mantener reduceMotion para shake.
2. Si no hay flash visible, documentarlo; si lo hay, respetar reduceMotion.
3. No cambiar el feedback de dano ni la legibilidad.

FASE 5K - QA, DOCS Y CIERRE
1. Tests nuevos: auto-fire (incluye caso que antes lanzaba), gamepad (mapeo,
   deadzone, teclado+mando, inicio/menus) y FOCO tactil. Mantener los 49.
2. Harness final >49 OK, 0 fallos, 0 avisos; consola limpia.
3. node --check de todos los JS tocados.
4. Build standalone y sync_proyecto.py; 0 recursos externos; hashes 7/7.
5. Actualizar docs/QA_REPORT.md, docs/HANDOFF_PRINCIPAL.md y
   docs/ROADMAP_V3_1.md con el contador real y el estado real. Marcar este
   prompt como el vigente y el anterior como supersedido.
6. Sin commit. No git add, no git clean, no reset, no checkout.

REGLAS DURAS
- No tocar sprites, guardianes, README, CSS global, bosses ni cambios previos
  ajenos. Solo los archivos estrictamente necesarios:
  js/core.js, js/interface.js, js/entities.js, js/director.js,
  tools/qa-campaign.html y docs.
- No cambiar el balance de Incubacion: 120 HP / 20 s / 80 chatarra.
- Offline, sin dependencias externas, RNG sembrado, nombres de archivo ASCII.
- No copiar artefactos de _v3_1_work; reconstruir en la original.
- No editar a mano Eco_Protocolo_Kraken.html ni proyecto/: usar los scripts.
- No declarar QA en verde si no se ejecuto.
- Usa git diff solo sobre los archivos que toques.

VARIANTES Y COSTE
- Principal: opencode/beam-free#high.
- Revisor/QA: opencode/deepseek-v4.1-flash-free#high.
- Implementacion: opencode/glm-5.3-flash-free#high o opencode/beam-free#high.
- Exploracion read-only: opencode/mimo-v2.6-flash-free default o low.
- Segunda opinion: opencode/flint-40b-free#high.
- #max solo para un bug concreto que se resista o una revision final que no
  converja. No lo uses en todos los agentes.
- Si una variante no existe, usa el default y sigue; no bloquees.

DELEGACION
Usa subagent con model explicito:
- explore + opencode/mimo-v2.6-flash-free:
  mapear isFiring/auto-fire, gamepad y FOCO tactil; solo lectura.
- general + opencode/glm-5.3-flash-free#high:
  corregir auto-fire en core.js y escribir el test; no tocar gamepad.
- general + opencode/beam-free#high:
  refactor de gamepad en interface.js y, si hace falta, proponer el cambio de
  core.js; el principal integra para evitar dos editores en el mismo archivo.
- general + opencode/deepseek-v4.1-flash-free#high:
  revisar diff y ejecutar QA; prohibido editar.
- general + opencode/flint-40b-free#high:
  segunda opinion solo si el diseno de gamepad/menus no converge.
- No lances dos agentes que editen core.js o interface.js a la vez.
- El principal integra y verifica; no delega el cierre.
- Cada subagente devuelve maximo 20 lineas: archivos, cambios, comandos,
  resultado y riesgos. Sin logs completos.
- Para trabajo riesgoso usa worktree; no muevas la sesion sin avisar.
- Los tests se escriben despues de que el contrato este claro, o los escribe
  el principal para evitar conflictos.
- No permitas refactors amplios ni cambios fuera de la lista de archivos.

SECUENCIA
1. Baseline: node --check, harness 49, git status. Reporta en <=15 lineas.
2. Auto-fire: fix, test, prueba de partida real; checkpoint.
3. Gamepad: refactor sin pisar teclado, inicio/menus, test de merge; checkpoint.
4. FOCO tactil + reduce motion/flash; tests.
5. Verificacion final, build, sync, docs y reporte. Sin commit.
6. Solo con Fase 5 realmente verde, preparar Fase 6.

PARADAS
- Si auto-fire sigue lanzando o no coincide con la cadencia manual, no cierres.
- Si el gamepad rompe teclado/tactil o deja inputs pegados, revertir y replantear.
- Si no puedes probar un mando real, dilo; no lo marques como OK.
- Si alto contraste cambia colisiones o dificultad, revertir.
- Si falta una decision de producto (modo asistido), toma la opcion conservadora
  y documentala; no inventes records mezclados.
- No empieces Fase 6 hasta que no queden bloqueadores.

Empieza leyendo los documentos y confirmando el baseline. Corrige auto-fire antes
de tocar gamepad. Luego integra, prueba y documenta. Sin commit.
```
