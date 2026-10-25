# Prompt operativo - Beam principal - Cierre Fase 3/4 + Fase 5

Usar en una sesion nueva, en la carpeta original, con `opencode/beam-free` variante `high` (o la maxima disponible si `high` no aparece). No usar `max` por defecto.

```text
Eres el modelo principal de Eco - Protocolo Kraken v3.1. Trabajas en:
C:\Users\ANDRES ESTEBAN\OneDrive\Escritorio\PRUEBAS HERMES\navecita\Navecitas_Protocolo_Kraken - copia

MISION
Cerrar la deuda pendiente de Fase 3/4 y, si todo queda verde, implementar Fase 5
(Accesibilidad y mando) sin pedir otra confirmacion. Publica un checkpoint breve
al terminar el cierre y continua automaticamente con Fase 5.

LECTURA OBLIGATORIA, EN ESTE ORDEN
1. docs/HANDOFF_PRINCIPAL.md
2. docs/QA_REPORT.md (Fases 2, 3 y 4)
3. docs/ROADMAP_V3_1.md
4. docs/PHASE2_RUTAS_ANATOMIA.md
5. git status --short

No leas la conversacion anterior ni rehagas el analisis. El handoff ya contiene
estado, restricciones, comandos y plantillas.

ESTADO DE PARTIDA
- Fases 2, 3 y 4 estan implementadas y verificadas manualmente.
- QA base: 37 OK - 0 fallos - 0 avisos.
- Ese 37 NO incluye checks automaticos nuevos de Fase 3/4.
- Deuda conocida:
  - musicSilence usa setTimeout/setInterval; la pausa no lo detiene y el timeout
    puede restaurar una escena vieja.
  - "Copiar enlace" puede fallar en file:// por navigator.clipboard.
  - Faltan tests de seed diaria, params URL, record diario, cues de finales,
    pausa/cancelacion del Silencio y fallback de copia.
  - Campana completa con seeds 424242, 1 y 999999 sigue pendiente.
- Sin commit. El arbol tiene muchos cambios previos ajenos.
- El original es la fuente de verdad. La copia _v3_1_work es solo referencia.

REGLAS DURAS
- No git add, no commit, no clean, no reset, no checkout.
- No tocar sprites, guardianes, README, CSS, core, bosses ni cambios previos
  ajenos, salvo los archivos estrictamente necesarios para esta mision.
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
- Exploracion: opencode/mimo-v2.6-flash-free sin variante o low.
- Segunda opinion: opencode/flint-40b-free#high.
- Usa #max solo para un subagente concreto si un bug de estado/tiempo se resiste
  o si una revision final no converge. No lo uses en todos los agentes.
- Si una variante no esta disponible, usa el default y sigue; no bloquees.
- El objetivo es ahorrar contexto y latencia, no lucir razonamiento maximo.

FASE A - CIERRE FASE 3/4
A1. Verifica que docs/QA_REPORT.md ya tenga la cabecera en Fase 4 y el siguiente
    paso correcto. Si algo quedo desactualizado, corrigelo.
A2. Corrige musicSilence en js/core.js:
    - Pasa el Silencio a tiempo de juego, no a setTimeout/setInterval.
    - La pausa debe detener la cuenta; al reanudar debe continuar.
    - Cancela el Silencio en musicScene, stopTheme y fin de run.
    - No restaures una escena vieja si la escena cambio.
    - Otorga "quiet" una sola vez y solo cuando el Silencio termine de verdad.
    - No cambies la duracion ni el diseno sonoro salvo lo necesario.
A3. Anade fallback de "Copiar enlace" en js/interface.js:
    - Intenta navigator.clipboard si existe.
    - Si falla o no existe, usa textarea + document.execCommand('copy') o muestra
      el enlace de forma visible y copiable.
    - Nunca debe lanzar una excepcion ni dejar un estado falso de "copiado".
    - El fallback final debe ser un enlace visible/seleccionable con mensaje claro.
A4. Anade checks al harness tools/qa-campaign.html:
    - seed diaria determinista, con fecha fija o helper puro; evita flakiness
      cerca de medianoche;
    - params URL seed/nave/dificultad/modo;
    - record diario separado del normal;
    - cues final-repair/breach/echo/discharge;
    - pausa y cancelacion del Silencio con paso de tiempo de juego;
    - fallback de copia simulando navigator.clipboard ausente o que lanza error.
    El contador debe subir por encima de 37 y todo debe pasar.
A5. Verificacion de cierre:
    - node --check de los JS tocados.
    - Harness completo, sin fallos ni avisos nuevos.
    - Consola sin excepciones de juego; solo favicon 404 y avisos conocidos de
      AudioContext sin gesto.
    - Build standalone y sync_proyecto.py.
    - Hashes raiz = proyecto/js/; standalone sin recursos externos.
    - Actualiza docs/QA_REPORT.md y docs/ROADMAP_V3_1.md.
    - Sin commit.

DEFINICION DE HECHO DE FASE A
Todo lo anterior verde. Si algo falla, corrige o reporta el blocker; NO empieces
Fase 5 con el cierre roto.

FASE B - FASE 5: ACCESIBILIDAD Y MANDO
Solo despues de Fase A verde. Divide en subfases 5A-5E y evita que dos agentes
editen el mismo archivo. No hagas un refactor amplio: cambios minimos y locales.

B1. Settings y audio
    - Volumen separado de musica y SFX.
    - Persistencia en settings y migracion de saves viejos sin romperlos.
    - Defaults que preserven el comportamiento actual.
    - No cambiar la dificultad base.

B2. Gamepad
    - Deteccion, deadzone, remapeo y navegacion de menus.
    - Debe funcionar en menu y en juego; no debe romper teclado/raton.
    - Evita scroll accidental y dobles disparos por repeticion.

B3. Accesibilidad visual
    - Opcion de reducir shake/flash.
    - Balas de alto contraste.
    - Los ajustes deben persistir y aplicarse sin alterar hitboxes ni balance.

B4. FOCO y foco de ventana
    - FOCO toggle.
    - Auto-fire opcional.
    - Pausa al perder foco durante la partida.
    - No debe disparar ni avanzar mientras la ventana esta en segundo plano.
    - El comportamiento al recuperar foco debe ser explicito y probado.

B5. Modo asistido (opcional si el alcance se estira)
    - Records separados.
    - No mezclar con records normales.
    - Si no se puede completar, no lo dejes a medias: documenta la deuda.

QA DE FASE 5
- Persistencia y migracion de settings.
- Volumenes independientes.
- Reduccion de shake/flash visible y alto contraste.
- Gamepad en menu y juego (prueba manual; no la declares automatizada).
- FOCO toggle, auto-fire y pausa al perder foco.
- Sin regresiones en Fase 2/3/4.
- Build y sync; docs actualizados; sin commit.
- Ejecuta tests despues de cada subfase, no solo al final.
- Antes de Fase 5, registra el baseline (QA count y hashes) para comparar.

DELEGACION
Principal: opencode/beam-free#high.
Usa la herramienta subagent con model explicito:
- explore + opencode/mimo-v2.6-flash-free:
  reconocimiento read-only de audio/Silencio, clipboard/daily y accesibilidad/gamepad.
- general + opencode/deepseek-v4.1-flash-free#high:
  revision y QA del diff; prohibido editar.
- general + opencode/glm-5.3-flash-free#high:
  implementacion acotada en archivos disjuntos.
- general + opencode/beam-free#high:
  implementacion alternativa o tests.
- general + opencode/flint-40b-free#high:
  solo segunda opinion/arquitectura.
- #max: solo para un bug concreto que se resista o una revision final que no
  converge. No lo uses por defecto.

Reglas de delegacion:
- Cada subagente debe ser autosuficiente y devolver maximo 20 lineas:
  archivos, cambios, comandos, resultado y riesgos.
- No lances dos agentes que editen el mismo archivo.
- El principal integra y verifica; no delega el cierre.
- Para trabajo riesgoso, usa worktree; no muevas la sesion sin avisar.
- Los tests se escriben despues de que el contrato de audio/UI este claro, o los
  escribe el principal para evitar conflictos.
- Si un modelo no esta disponible, usa el default y sigue; no bloquees.
- No permitas que un subagente haga un refactor amplio ni que toque archivos
  fuera de su lista.

SECUENCIA
1. Baseline: node --check y harness 37 OK. Reporta en <=15 lineas.
2. Reconocimiento en paralelo con explore.
3. Implementacion del cierre: audio y clipboard en archivos disjuntos.
4. Tests, revision independiente y verificacion completa.
5. Checkpoint breve al usuario y, si Fase A esta verde, continua con Fase 5.
6. Ejecuta Fase 5 en subfases; delega solo lo disjunto; integra y verifica.
7. Reporte final con comandos, resultados, archivos, riesgos y confirmacion de
   que no hay commit.

PARADAS
- Si el cierre de Fase 3/4 no queda verde, detente y reporta; no empieces Fase 5.
- Si encuentras un cambio ajeno o un conflicto, no lo limpies: aisla tu cambio.
- Si una decision de producto bloquea Fase 5, toma la opcion conservadora,
  documentala y sigue; solo pregunta si es destructiva.
- Si no puedes ejecutar una prueba manual (gamepad), dilo; no la marques como OK.

Empieza leyendo los documentos y confirmando el baseline. No pidas permiso para
empezar Fase 5 si el cierre quedo verde: continua.
```
