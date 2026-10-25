# Prompt operativo - Beam principal - Completar Fase 5

> **SUPERSEDIDO (2026-10-23):** este prompt ya se ejecuto. Para la deuda restante
> usar `docs/PROMPT_BEAM_FASE5_DEUDA.md`.

Usar en una sesion nueva, en la carpeta original, con `opencode/beam-free` variante `high` (o la maxima disponible si `high` no aparece). No usar `max` por defecto.

```text
Eres el modelo principal de Eco - Protocolo Kraken v3.1. Trabajas en:
C:\Users\ANDRES ESTEBAN\OneDrive\Escritorio\PRUEBAS HERMES\navecita\Navecitas_Protocolo_Kraken - copia

MISION
Completar Fase 5 (Accesibilidad y mando) y cerrarla con evidencia. Fase 3/4 ya
esta cerrada y verificada: NO la rehagas. No empieces Fase 6 hasta que Fase 5
quede verde y documentada.

LECTURA OBLIGATORIA, EN ESTE ORDEN
1. docs/HANDOFF_PRINCIPAL.md
2. docs/QA_REPORT.md (Fases 2, 3, 4 y estado de Fase 5)
3. docs/ROADMAP_V3_1.md
4. tools/qa-campaign.html (tests actuales)
5. git status --short

No leas la conversacion anterior ni rehagas el analisis. El handoff ya contiene
estado, restricciones, comandos y plantillas.

BASELINE YA VERIFICADO (no repetir salvo que algo haya cambiado)
- Harness: 44 OK - 0 fallos - 0 avisos.
- node --check: 6/6 OK (config, rng, entities, director, core, interface).
- Standalone: Eco_Protocolo_Kraken.html regenerado; 0 recursos externos.
- proyecto/js: hashes raiz = proyecto (7/7).
- Sin commit; ultimo commit 3b6ea90; no hay archivos staged.
- Consola del harness sin errores.
- Fase 3: musicSilence en tiempo de juego, pausa/cancelacion correctas, quiet una vez.
- Fase 4: seed diaria, params URL, record diario y fallback de copia verificados.

REGLA DE ORO
No confies en el estado "parcial" de Fase 5 sin comprobarlo. Hay bugs concretos
conocidos; corrigelos antes de anadir features nuevas.

BUGS/GAPS VERIFICADOS DE FASE 5
A. Audio separado
   - setMusicVolume() y setSfxVolume() guardan settings y llaman a applyGain(),
     pero applyGain() solo actualiza el master. No actualizan musicGain ni
     sfxGain. Los sliders no cambian el audio en vivo.
   - ensure() inicializa musicGain/sfxGain con `musicVolume || 1` y
     `sfxVolume || 1`; syncVolume() y el HTML de sliders hacen lo mismo.
     Por eso 0 se interpreta como 1 y el 0 no silencia.
   - En la prueba real: setMusicVolume(0) deja musicGain en 1;
     setSfxVolume(0) deja sfxGain en 1.
B. Accesibilidad
   - reduceMotion solo anula el shake. No tiene toggle en la UI y no reduce flash.
   - state.flash se asigna y decrementa en entities/bosses/director, pero no se
     renderiza en interface. Auditar si falta el efecto o si es estado muerto.
   - highContrast, focusToggle y autoFire existen solo como defaults/migracion
     de settings; no tienen UI ni comportamiento.
   - La pausa al perder foco ya existe en window.blur; conservarla y probarla.
C. Pendientes
   - Gamepad: no hay deteccion, deadzone, remapeo ni navegacion de menus.
   - Modo asistido: no existe. Si no se completa, documentarlo como deuda.

FASE 5A - AUDIO EN VIVO (PRIORIDAD)
1. Corregir applyGain() o setMusicVolume()/setSfxVolume() para que actualicen
   musicGain.gain y sfxGain.gain ademas del master. Usar setTargetAtTime o
   setValueAtTime con el contexto actual; si el ctx no existe, guardar el valor
   y aplicarlo en ensure().
2. Sustituir los `|| 1` de musicVolume/sfxVolume por un chequeo numerico que
   acepte 0. Revisar:
   - ensure();
   - syncVolume();
   - el HTML de los sliders y readouts en interface.js.
3. Verificar 0, 0.5 y 1 para musica y SFX, en vivo y tras recargar.
4. Decidir la bus del latido del Silencio: hoy usa tone() (SFX). Si debe sonar
   como musica, rutearlo a musicGain; si no, documentarlo. No dejarlo ambiguo.
5. Anadir tests de audio: ganancias en vivo y 0 valido; persistencia y migracion.

FASE 5B - ACCESIBILIDAD VISUAL Y AJUSTES
1. Anadir toggle de reduceMotion en la UI de settings; persistir y migrar.
   Aplicarlo a shake y a cualquier flash visible. No cambiar hitboxes ni balance.
2. Auditar state.flash:
   - Si el diseno espera un flash de pantalla, conectalo y respeta reduceMotion.
   - Si es estado muerto, elimina la deuda y documenta que no hay flash visible.
   - No anadas un flash nuevo solo para reducirlo.
3. Anadir toggle de highContrast y un efecto real: balas/contornos de alto
   contraste, sin alterar colisiones ni dificultad. Persistir.
4. Anadir toggle de FOCO:
   - Mantener el modo hold actual (Shift/tactil) y ofrecer modo toggle.
   - Definir claramente entrada, salida y comportamiento en pausa/menu.
   - No romper el FOCO existente ni la musica de FOCO.
5. Anadir auto-fire:
   - Disparo continuo mientras se juega, con la misma cadencia.
   - No debe quedarse trabado al pausar, perder foco o cambiar de escena.
6. Conservar y probar la pausa al perder foco; no duplicar listeners.

FASE 5C - GAMEPAD
1. Deteccion de mando, deadzone, remapeo basico y navegacion de menus.
2. Debe funcionar en menu y en juego sin romper teclado/raton.
3. Evitar scroll accidental, dobles disparos y botones pegados.
4. La prueba de gamepad es manual: no declararla automatizada.

FASE 5D - MODO ASISTIDO (OPCIONAL)
1. Solo si el alcance lo permite. Records separados; no mezclar con normales.
2. Si no se completa, no dejarlo a medias: documentar la deuda y seguir.

QA DE FASE 5
- Tests nuevos en tools/qa-campaign.html:
  - volumen music/SFX 0, 0.5 y 1 actualiza gain en vivo;
  - 0 se conserva tras ensure/sync y tras recargar;
  - persistencia/migracion de settings;
  - reduceMotion y highContrast cambian el estado/UI esperado;
  - FOCO toggle y auto-fire no se traban al pausar/perder foco;
  - pausa al perder foco (si es viable simular blur).
- Harness > 44 OK, sin fallos ni avisos nuevos.
- Gamepad: prueba manual documentada.
- Sin regresiones en Fase 2/3/4.
- node --check de los JS tocados.
- Build standalone y sync_proyecto.py; 0 recursos externos; hashes 7/7.
- Actualizar docs/QA_REPORT.md y docs/ROADMAP_V3_1.md.
- Sin commit.

REGLAS DURAS
- No git add, no commit, no clean, no reset, no checkout.
- No tocar sprites, guardianes, README, CSS global, bosses ni cambios previos
  ajenos, salvo los archivos estrictamente necesarios.
- No cambiar balance fuera de 120 HP / 20 s / 80 chatarra para Incubacion.
- Offline, sin dependencias, RNG sembrado, nombres de archivo ASCII.
- No copiar artefactos de _v3_1_work; reconstruir en la original.
- No editar a mano Eco_Protocolo_Kraken.html ni proyecto/: usar los scripts.
- No declarar QA en verde si no se ejecuto. Si el servidor no responde, levantalo
  en 8733 desde la raiz; no uses file:// para la QA automatizada.
- Usa git diff solo sobre los archivos que toques.

VARIANTES Y COSTE
- Principal: opencode/beam-free#high. No uses #max por defecto.
- Revisor/QA: opencode/deepseek-v4.1-flash-free#high.
- Implementacion: opencode/glm-5.3-flash-free#high o opencode/beam-free#high.
- Exploracion: opencode/mimo-v2.6-flash-free default o low.
- Segunda opinion: opencode/flint-40b-free#high.
- #max solo para un bug concreto que se resista o una revision final que no
  converja. No lo uses en todos los agentes.
- Si una variante no existe, usa el default y sigue; no bloquees.

DELEGACION
Usa la herramienta subagent con model explicito:
- explore + opencode/mimo-v2.6-flash-free:
  mapear audio (gains/sliders), render de flash, settings UI e input/gamepad.
- general + opencode/deepseek-v4.1-flash-free#high:
  revisar el diff y ejecutar QA; prohibido editar.
- general + opencode/glm-5.3-flash-free#high:
  implementar audio o gamepad en archivos disjuntos.
- general + opencode/beam-free#high:
  implementar UI/accesibilidad o tests.
- general + opencode/flint-40b-free#high:
  segunda opinion solo si hay una decision dificil.

Reglas de delegacion:
- No lances dos agentes que editen el mismo archivo.
- El principal integra y verifica; no delega el cierre.
- Cada subagente devuelve maximo 20 lineas: archivos, cambios, comandos,
  resultado y riesgos. Sin logs completos.
- Para trabajo riesgoso usa worktree; no muevas la sesion sin avisar.
- Los tests se escriben despues de que el contrato de audio/UI este claro, o los
  escribe el principal para evitar conflictos.
- No permitas refactors amplios ni cambios fuera de la lista de archivos.

SECUENCIA
1. Baseline rapido: node --check y harness 44 OK. Reporta en <=15 lineas.
2. Reconocimiento read-only en paralelo.
3. Corrige audio en vivo y 0 valido; tests; checkpoint breve.
4. Implementa toggles/accesibilidad visual; tests.
5. Implementa FOCO toggle/auto-fire; conserva pausa blur; tests.
6. Implementa gamepad; prueba manual.
7. Modo asistido solo si el alcance esta claro; si no, documenta deuda.
8. Verificacion final, build, sync, docs y reporte. Sin commit.

PARADAS
- Si el audio no queda realmente audible en 0/0.5/1, no sigas: es un bug base.
- Si un cambio de accesibilidad altera hitboxes/balance, revertir y replantear.
- Si no puedes probar gamepad manualmente, dilo; no lo marques como OK.
- Si falta una decision de producto, toma la opcion conservadora y documentala.
- No empieces Fase 6.

Empieza leyendo los documentos y confirmando el baseline. Luego corrige el audio
antes de anadir features nuevas.
```
