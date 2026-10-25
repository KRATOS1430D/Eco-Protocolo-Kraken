> **SUPERSEDIDO (2026-10-23).** Este prompt ya se ejecuto, pero la verificacion
> encontro bugs de runtime que el harness 49 no cubre. No reutilizar este archivo.
> Usar `docs/PROMPT_BEAM_FASE5_BUGS.md`.

# Prompt operativo - Beam principal - Cerrar deuda de Fase 5

Usar en una sesion nueva, en la carpeta original, con `opencode/beam-free` variante `high` (o la maxima disponible si `high` no aparece). No usar `max` por defecto.

```text
Eres el modelo principal de Eco - Protocolo Kraken v3.1. Trabajas en:
C:\Users\ANDRES ESTEBAN\OneDrive\Escritorio\PRUEBAS HERMES\navecita\Navecitas_Protocolo_Kraken - copia

MISION
Cerrar la deuda restante de Fase 5 (Accesibilidad y mando) con evidencia.
Fase 3/4 ya esta cerrada. No empieces Fase 6 hasta que Fase 5 quede verde y
documentada. No rehagas el audio ni los toggles que ya funcionan.

LECTURA OBLIGATORIA, EN ESTE ORDEN
1. docs/HANDOFF_PRINCIPAL.md
2. docs/QA_REPORT.md
3. docs/ROADMAP_V3_1.md
4. tools/qa-campaign.html
5. git status --short

No leas la conversacion anterior. El handoff ya contiene el estado y las reglas.

BASELINE YA VERIFICADO (no repetir salvo que algo haya cambiado)
- Harness: 47 OK - 0 fallos - 0 avisos; consola sin errores.
- node --check: 6/6 OK (config, rng, entities, director, core, interface).
- Standalone: Eco_Protocolo_Kraken.html, 12.074.956 bytes, 0 recursos externos.
- proyecto/js: hashes raiz = proyecto (7/7).
- Sin commit; ultimo commit 3b6ea90; no hay archivos staged.
- Audio: setMusicVolume/setSfxVolume actualizan musicGain/sfxGain en vivo;
  0/0.5/1 dan 0/0.5/1; ensure/syncVolume aceptan 0.
- Toggles reduceMotion/highContrast/focusToggle/autoFire persisten y migran.
- Pausa al perder foco ya existe en window.blur; conservarla.
- Fase 3/4 verificadas: no tocarlas.

DEUDA REAL VERIFICADA (esto es lo que hay que cerrar)
A. FOCO toggle no es efectivo
   - El checkbox existe y persiste, pero NK.input.isFocus() solo lee
     ShiftLeft/ShiftRight/KeyX/focusTouch.
   - Con focusToggle=true, mantener Shift activa FOCO y soltarlo lo apaga:
     el toggle no hace nada.
   - El boton tactil tambien es hold (pointerdown/up), no toggle.

B. Alto contraste no tiene efecto visual
   - El checkbox existe y persiste, pero no hay clase, CSS ni cambio de render.
   - Es un control que promete algo que no ocurre.

C. Gamepad no existe
   - No hay navigator.getGamepads, deadzone, mapeo, hot-plug ni navegacion de menus.

D. Modo asistido no existe
   - No hay contrato claro en docs. No lo inventes a medias.

E. Reduce motion/flash incompleto
   - reduceMotion solo anula el shake.
   - state.flash se asigna y decrementa, pero no se renderiza: es estado muerto
     o falta el efecto. Decidir y documentar.

F. Auto-fire no respeta la cadencia
   - director.js llama NK.entities.fire() cada 0.16 s fijo.
   - Eso ignora state.fireTimer, rapid, overdrive, bossSync y breachSync.
   - Las naves tienen cadencias distintas: specter .105, nova .14, vega .15,
     aurora .17, titan .23, quasar .27. El auto-fire puede dar ventaja o
     desventaja frente al disparo manual.
   - Ademas no tiene test de runtime ni de no-trabarse al pausar/perder foco.

FASE 5A - FOCO TOGGLE EFECTIVO (PRIORIDAD)
1. Leer NK.input.isFocus(), el keydown/keyup de interface.js y el boton tactil
   focus-button.
2. Con focusToggle=false: mantener el comportamiento actual (hold Shift/X o
   mantener el boton tactil).
3. Con focusToggle=true: una pulsacion de Shift/X o del boton tactil enciende
   FOCO; la siguiente lo apaga. Ignorar event.repeat para no alternar en bucle.
4. No metas FOCO en el mismo estado que las teclas de movimiento. Usa un latch
   separado y resetalo en pausa, muerte, fin de run, cambio de menu y blur.
5. Si el FOCO se apaga por pausa/muerte/menu, llamar a focusMusic(false) y
   actualizar HUD. No dejar musica de FOCO colgada.
6. Probar: hold/release con toggle off; tap/tap con toggle on; reset en pausa;
   sin auto-repeat; tactil con toggle on; cambio de setting en caliente.
7. No cambiar hitboxes, velocidad de FOCO, graze ni multiplicadores.

FASE 5B - ALTO CONTRASTE VISUAL
1. Aplicar una clase estable (por ejemplo high-contrast) al contenedor raiz del
   juego o a body cuando highContrast este activo. Aplicarla al cargar y al
   cambiar el toggle, sin recargar.
2. Anadir CSS de alto contraste para lo importante: balas del jugador, balas
   enemigas, hitbox/FOCO, HUD y texto critico. No cambiar colisiones, tamanos
   de hitbox ni dificultad.
3. Quitar la clase al desactivar. Asegurar que el standalone incluye el CSS.
4. Test: el checkbox cambia la clase en el DOM y la quita; el estado de juego
   no cambia.

FASE 5C - AUTO-FIRE CON CADENCIA REAL
1. Reutilizar el camino de disparo existente de updatePlayer (state.fireTimer,
   ship.fire, rapid, overdrive, bossSync, breachSync). La forma preferida es
   que isFiring() o el bloque de disparo considere settings.autoFire.
2. Eliminar el timer fijo de 0.16 s de director.js o dejarlo solo como fallback
   documentado; no mantener dos sistemas de disparo.
3. Evitar doble disparo si el jugador tambien mantiene Espacio/Z.
4. Probar con nave rapida (specter) y lenta (quasar), con rapid/overdrive, en
   pausa y al perder foco. No debe disparar fuera de state.mode === 'playing'.
5. No cambiar el balance de disparo manual.

FASE 5D - GAMEPAD
1. Implementar deteccion y polling de navigator.getGamepads() sin romper
   teclado, raton ni tactil. Soportar hot-plug (gamepadconnected/disconnected).
2. Deadzone ~0.22; stick izquierdo y D-pad para mover.
3. Mapeo minimo: A/RB disparar, B/LB FOCO, Start/Options pausa, D-pad/stick en
   menus, A aceptar, B volver. Si focusToggle esta activo, B debe alternar FOCO;
   si no, mantener.
4. Evitar scroll accidental, dobles disparos, botones pegados y inputs durante
   pausa/menu. Al desconectar, limpiar el estado del mando.
5. Mostrar un aviso breve cuando se conecta un mando; no bloquear el juego.
6. La prueba de gamepad es manual. Documentar modelo/mando y resultado; no
   declararla automatizada.

FASE 5E - MODO ASISTIDO (SOLO CON CONTRATO)
1. No inventes un modo asistido si no hay diseno claro. Si no lo hay, documenta
   la deuda y no dejes UI a medias.
2. Si se implementa: records separados, sin mezclar con normales, y sin alterar
   el balance de la campana normal. Definir que asiste y que no.
3. No lo uses para tapar los bugs de FOCO/auto-fire.

FASE 5F - REDUCE MOTION / FLASH
1. reduceMotion ya reduce shake; mantenerlo.
2. Auditar state.flash: si el diseno espera flash de pantalla, conectalo y
   respeta reduceMotion; si no, documenta que no hay flash visible. No anadas
   un flash nuevo solo para reducirlo.
3. No cambiar el feedback de dano ni la legibilidad.

QA DE ESTA FASE
- Tests nuevos en tools/qa-campaign.html:
  - FOCO toggle: con setting on, tap enciende y segundo tap apaga; con setting
    off, release apaga; reset en pausa/muerte.
  - Alto contraste: clase presente/ausente segun setting.
  - Auto-fire: dispara con cadencia de nave; no dispara en pausa; no duplica
    si se mantiene Espacio; respeta rapid/overdrive.
  - Reduce motion: el shake no se aplica; documentar/flash si aplica.
  - Pausa al perder foco si es viable simular blur.
- Harness > 47 OK, 0 fallos, 0 avisos.
- Gamepad: prueba manual documentada.
- Sin regresiones en Fase 2/3/4.
- node --check de los JS tocados.
- Build standalone y sync_proyecto.py; 0 recursos externos; hashes 7/7.
- Actualizar docs/QA_REPORT.md y docs/ROADMAP_V3_1.md; el contador debe ser el
  real, no el viejo 44/47.
- Sin commit.

REGLAS DURAS
- No git add, no commit, no clean, no reset, no checkout.
- No tocar sprites, guardianes, README, CSS global, bosses ni cambios previos
  ajenos, salvo los archivos estrictamente necesarios.
- No cambiar balance fuera de 120 HP / 20 s / 80 chatarra para Incubacion.
- Offline, sin dependencias, RNG sembrado, nombres de archivo ASCII.
- No copiar artefactos de _v3_1_work; reconstruir en la original.
- No editar a mano Eco_Protocolo_Kraken.html ni proyecto/: usar los scripts.
- No declarar QA en verde si no se ejecuto.
- Usa git diff solo sobre los archivos que toques.

VARIANTES Y COSTE
- Principal: opencode/beam-free#high.
- Revisor/QA: opencode/deepseek-v4.1-flash-free#high.
- Implementacion: opencode/glm-5.3-flash-free#high o opencode/beam-free#high.
- Exploracion: opencode/mimo-v2.6-flash-free default o low.
- Segunda opinion: opencode/flint-40b-free#high.
- #max solo para un bug concreto que se resista o una revision final que no
  converja. No lo uses en todos los agentes.
- Si una variante no existe, usa el default y sigue; no bloquees.

DELEGACION
Usa subagent con model explicito:
- explore + opencode/mimo-v2.6-flash-free:
  mapear input/FOCO, render/CSS de alto contraste y gamepad.
- general + opencode/deepseek-v4.1-flash-free#high:
  revisar el diff y ejecutar QA; prohibido editar.
- general + opencode/glm-5.3-flash-free#high:
  implementar FOCO toggle + auto-fire en core/entities/director.
- general + opencode/beam-free#high:
  implementar alto contraste + reduce motion en interface/css.
- general + opencode/beam-free#high:
  implementar gamepad; puede ir despues o en worktree.
- general + opencode/flint-40b-free#high:
  segunda opinion solo si hay una decision dificil.

Reglas de delegacion:
- No lances dos agentes que editen el mismo archivo.
- El principal integra y verifica; no delega el cierre.
- Cada subagente devuelve maximo 20 lineas: archivos, cambios, comandos,
  resultado y riesgos. Sin logs completos.
- Para trabajo riesgoso usa worktree; no muevas la sesion sin avisar.
- Los tests se escriben despues de que el contrato de FOCO/auto-fire este claro,
  o los escribe el principal para evitar conflictos.
- No permitas refactors amplios ni cambios fuera de la lista de archivos.

SECUENCIA
1. Baseline rapido: node --check y harness 47 OK. Reporta en <=15 lineas.
2. Reconocimiento read-only en paralelo.
3. FOCO toggle + auto-fire con cadencia; tests; checkpoint breve.
4. Alto contraste visual + reduce motion/flash; tests.
5. Gamepad; prueba manual.
6. Modo asistido solo si el contrato esta claro; si no, documenta deuda.
7. Verificacion final, build, sync, docs y reporte. Sin commit.

PARADAS
- Si FOCO toggle cambia hitboxes/balance, revertir y replantear.
- Si auto-fire no coincide con la cadencia manual, no lo des por bueno.
- Si el gamepad rompe teclado/tactil o deja inputs pegados, no lo integres.
- Si alto contraste cambia colisiones o dificultad, revertir.
- Si no puedes probar gamepad manualmente, dilo; no lo marques como OK.
- Si falta una decision de producto, toma la opcion conservadora y documentala.
- No empieces Fase 6.

Empieza leyendo los documentos y confirmando el baseline. Luego corrige FOCO
toggle y auto-fire antes de anadir features nuevas.
```
