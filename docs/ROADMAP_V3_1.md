# Roadmap v3.1 - Eco · Protocolo Kraken

> **Plan histórico de octubre de 2026; no es la ruta vigente.** Los estados y fallos listados abajo describen una etapa anterior y varios ya fueron corregidos. Consulta [`RUTA_2.md`](RUTA_2.md) para el estado de entregables actual y [`ESTADO_ACTUAL.md`](ESTADO_ACTUAL.md) para lo que falta antes de publicar.

Estado: **propuesta de trabajo, no canon**. Este documento existe para que un agente implementador pueda trabajar durante varias sesiones sin reconstruir el historial completo.

Objetivo: **profundizar los sistemas que ya existen**, no agregar amplitud. Nada de nuevos jefes, naves o armas en esta etapa. Cada fase debe dejar el juego jugable, con QA reproducible y sin dependencias externas.

Modelo sugerido para implementar: `opencode/beam-free` (1M de contexto).
Modelo sugerido para revisar: `opencode/deepseek-v4.1-flash-free` (esta sesión).

Estado de ejecucion (2026-10-23):

- Fase 0: rescate 160 y Cero x3.00 cerrados; campana completa con seeds pendiente.
- Fase 1: implementada y revisada; QA 32 OK - 0 fallos - 0 avisos. Ver `docs/QA_REPORT.md`.
- Fase 2: implementada, revisada y mergeada en la carpeta original; QA 37 OK - 0 fallos - 0 avisos; standalone y `proyecto/` regenerados; sin commit. Ver `docs/QA_REPORT.md`.
- Fase 3: implementada y verificada (2026-10-23). QA 37 OK - 0 fallos - 0 avisos. Build y sync verificados. Ver docs/QA_REPORT.md.
- Fase 4: implementada y verificada (2026-10-23). QA 44 OK - 0 fallos - 0 avisos. Build y sync verificados. Ver docs/QA_REPORT.md.
- Fase 5: casi cerrada (2026-10-23). Harness 49 OK; FOCO teclado, alto contraste, gamepad basico y reduce motion existen. Bugs de runtime: auto-fire lanza ReferenceError (`state` no definido), gamepad pisa el teclado y no inicia/navega menus, FOCO tactil sigue siendo hold; `state.flash` no se renderiza y modo asistido sigue pendiente. No cerrar ni pasar a Fase 6 hasta corregir. Ver docs/QA_REPORT.md.

---

## 0. Contexto que el implementador debe leer antes de tocar código

Leer, en este orden:

1. `docs/TRANSICION_OTRO_AGENTE.txt`
2. `docs/TRASPASO_ESTADO_ACTUAL_2026-10-20.md`
3. `docs/DECISIONES_EXPANSION.md`
4. `README.md`
5. Este archivo

Reglas duras:

- `js/` y `css/` son las fuentes editables.
- `proyecto/` es una copia de entrega; se sincroniza después de cada cambio.
- `Eco_Protocolo_Kraken.html` es el build autónomo; se regenera después de cada cambio.
- No usar `legacy/navecitas_v2_monolito.html` para mecánicas nuevas.
- No agregar dependencias, red, backend ni assets remotos.
- No cambiar el canon sin revisar `docs/LORE_COMPLETO.txt`.
- No cambiar balance sin autorización explícita. Las únicas excepciones son las dos decisiones de la Fase 0.
- No commitear sin autorización del usuario. Si se autoriza, un commit por fase.
- Nombres de archivo en ASCII, sin acentos, sin ñ y sin espacios.
- Mantener el orden de módulos: `rng.js`, `config.js`, `core.js`, `entities.js`, `bosses.js`, `director.js`, `interface.js`.
- La semilla de juego se controla con `?seed=...` y `NK.rng`. No volver a usar `Math.random` para decisiones de gameplay.

Comandos base:

```powershell
# Servir el proyecto
python -m http.server 8731

# QA de reglas
# Abrir http://127.0.0.1:8731/tools/qa-campaign.html

# Partida reproducible
# Abrir http://127.0.0.1:8731/index.html?seed=424242

# Comprobar sintaxis de un módulo
node --check js/interface.js

# Rebuild autónomo
powershell -NoProfile -ExecutionPolicy Bypass -File tools/build-standalone.ps1

# Sincronizar proyecto/
powershell -NoProfile -ExecutionPolicy Bypass -Command "Invoke-Expression (Get-Content -LiteralPath 'sync_proyecto.py' -Raw)"
```

Definición de terminado para **cada fase**:

- Código implementado y sin errores de consola.
- `node --check` en los módulos tocados.
- QA actualizado y ejecutado; resultados anotados en `docs/QA_REPORT.md`.
- `Eco_Protocolo_Kraken.html` regenerado.
- `proyecto/` sincronizado.
- Documentación afectada actualizada.
- Ningún cambio de balance no autorizado.

---

## 1. Decisiones de calibración (resueltas)

### 1.1 Coste de rescate

- **Decisión: 160.**
- Código: `NK.RESCUE_COST = 160` en `js/config.js`.
- Documentación: 160 en `docs/DECISIONES_EXPANSION.md`, `docs/TRANSICION_OTRO_AGENTE.txt` y `docs/PLAN_RUTA.md`.
- Razón: `docs/PLAN_HUD_MUSICA_MAPA.md` describe el rescate de 1000 como parte del diagnóstico de dificultad demasiado blanda; 160 es la corrección documentada. El código queda alineado con esa decisión.
- Acción: test del harness actualizado para exigir 160.

### 1.2 Multiplicador de Protocolo Cero

- **Decisión: 3.00.**
- Código: `score: 3.00` en `js/config.js`.
- Documentación: `x3.0` en `README.md`, `docs/DECISIONES_EXPANSION.md` y `docs/TRANSICION_OTRO_AGENTE.txt`.
- Razón: `docs/PLAN_REBALANCE_Y_DIFICULTADES.md` y `docs/PLAN_SELLO_GUARDIANES_MUSICA.md` fijan Cero en `x3.0` como parte de la compensación del modo. Los documentos que decían `x2.5` quedaron desactualizados.
- Acción: test del harness actualizado para exigir `x3.00`.

**Estas dos decisiones quedan cerradas. La Fase 0 debe verificar que el harness no muestre avisos de calibración.**

---

## 2. Fases

### Fase 0 - Calibración base

Objetivo: dejar una línea base medible antes de agregar sistemas.

Tareas:

1. Ejecutar el harness actual y guardar el resultado en `docs/QA_REPORT.md`.
2. Jugar o simular una campaña completa con seeds `424242`, `1` y `999999`.
3. Registrar por Nodo: tiempo, muertes, causa de muerte, chatarra acumulada, ruta elegida y vida/escudo al terminar.
4. Revisar Nodos 7-9: densidad de proyectiles, tiempo de telegrafía y rutas de salida.
5. Verificar que las decisiones 1.1 (rescate 160) y 1.2 (Cero x3.00) estén reflejadas en código, documentos y harness.
6. Confirmar que el harness no muestra el aviso de calibración.

Criterios de aceptación:

- `tools/qa-campaign.html` termina con 0 fallos y 0 avisos de documentación.
- `docs/QA_REPORT.md` tiene una línea base con seeds y resultados.
- No hay cambios de balance fuera de 1.1 y 1.2.

Archivos probables: `js/config.js`, `tools/qa-campaign.html`, `README.md`, `docs/DECISIONES_EXPANSION.md`, `docs/QA_REPORT.md`.

---

### Fase 1 - Lectura cruzada (prioridad máxima)

Objetivo: convertir `KRAKEN RELEE`, la muestra testigo y el registro forense en una capa jugable. KRAKEN ya te lee; ahora el jugador también puede leerlo y responder.

#### 1.1 Perfil de lectura

- Agregar una sección **Lectura** en el Archivo (`js/interface.js`, `archiveMarkup()`).
- Mostrar por Nodo:
  - causa de muerte registrada;
  - sesgo de esquiva (izquierda/derecha);
  - uso de FOCO;
  - ataque que KRAKEN repetirá;
  - estado de la muestra testigo.
- Reutilizar `NK.save.data.witnesses`, `witnessLog` y `deathRecord`. No crear un sistema de datos paralelo si alcanza con agregar un campo.
- Si hace falta un campo nuevo, subir el esquema de guardado y agregar migración en `js/core.js`.

#### 1.2 Contramedidas de ECO

Agregar al Taller (`js/interface.js`, `workshopMarkup()`) y a `js/config.js`:

- **Purga de muestra**: borra el registro de muerte de un Nodo. Coste sugerido: 80-120 de chatarra.
- **Señuelo de lectura**: la próxima relectura se invierte hacia el lado contrario. Coste sugerido: 120-180. Consumible por incursión.
- **Ruido de ECO**: ciega a la cámara en un Nodo concreto. Coste sugerido: 60-100. Un uso por incursión.

Reglas:

- En Protocolo Cero no se pueden comprar ni usar contramedidas. El perfil de lectura sí está disponible.
- Las contramedidas no deben dar vidas, escudos ni puntos.
- El efecto debe ser legible: banner o toast que diga qué leyó KRAKEN y qué hizo ECO.
- No deben romper el rescate, los récords ni la migración.

#### 1.3 Lógica de juego

- `js/director.js`: registrar la compra/consumo y pasarla al inicio del Nodo.
- `js/bosses.js`: al abrir la relectura, consultar el flag correspondiente:
  - `purge`: no repetir el ataque registrado;
  - `bait`: invertir el lado del ataque;
  - `blind`: no aplicar la adaptación del Nodo.
- La lectura debe seguir siendo justa: si se ciega la cámara, el ataque base debe seguir telegrafiado.

#### 1.4 QA

Añadir checks a `tools/qa-campaign.html`:

- El perfil de lectura aparece con datos después de una muerte simulada.
- Comprar una contramedida descuenta chatarra y persiste.
- `purge` evita la relectura.
- `bait` invierte el lado.
- `blind` desactiva la adaptación.
- En Cero, las contramedidas están deshabilitadas.
- El guardado hace round-trip y la migración no se rompe.

Criterios de aceptación:

- El jugador puede entender qué aprendió KRAKEN sin leer código.
- Puede gastar chatarra para responder a esa lectura.
- El efecto se ve en la siguiente incursión.
- Cero conserva su pureza.

Archivos probables: `js/config.js`, `js/core.js`, `js/director.js`, `js/bosses.js`, `js/interface.js`, `tools/qa-campaign.html`.

Contrato detallado para el implementador: `docs/PHASE1_LECTURA_CRUZADA.md`. Incluye la decision de hacer `readsPlayer` universal para que las contramedidas tengan efecto fuera de Cero.

---

### Fase 2 - Rutas con anatomía

Estado: **implementada y revisada (2026-10-23)**. Contrato: `docs/PHASE2_RUTAS_ANATOMIA.md`. QA: **37 OK - 0 fallos - 0 avisos**.

Objetivo: que la ruta no sea solo un modificador de oleadas, sino una consecuencia visible en el cuerpo del siguiente Nodo.

Empezar por **una sola familia** para no explotar el alcance. Recomendación: Incubación.

#### 2.1 Incubación

- Al elegir una ruta de presión/incubación, el siguiente Nodo aparece con un **saco de huevos** en la arena.
- Si el jugador lo ignora 20 segundos, eclosiona un add (miniboss o enemigo especial) que presiona.
- Si lo destruye, suelta un módulo raro o un paquete de chatarra.
- El saco debe ser visible, tener vida propia y no tapar proyectiles.
- La recompensa debe ser legible antes de elegir la ruta.

#### 2.2 Otras familias (solo si la primera funciona)

- **Mantenimiento**: válvula de reparación. El jugador puede curarse o dejar que el jefe la use al 50%.
- **Túnel óptico**: arena más oscura, telegrafías más brillantes, botín más raro.

#### 2.3 QA

- La ruta elegida genera el objeto correcto en el Nodo siguiente.
- El temporizador del saco funciona y no se rompe al pausar.
- El add aparece y se puede matar.
- La recompensa se entrega una sola vez.
- No hay softlock si el jugador no interactúa.
- No se tapan balas ni el área segura.

Criterios de aceptación:

- La elección de ruta se siente como atravesar un órgano, no como elegir un buff.
- El objeto nuevo tiene una decisión clara: ignorar, destruir o usar.
- Cero sigue siendo jugable y justo.

Archivos probables: `js/config.js`, `js/director.js`, `js/entities.js`, `js/interface.js`, `tools/qa-campaign.html`.

---

### Fase 3 - Música que responde al órgano

Objetivo: que la música sea estado del combate y que cada final tenga una voz propia.

#### 3.1 Cues de final

Agregar a `MUSIC_SCENES` en `js/core.js`:

- `final-repair`: resolución mayor, pad lento.
- `final-breach`: modulación hacia afuera, sin resolver.
- `final-echo`: el motivo se repite y se apaga.
- `final-discharge`: corte a ruido/respiración.

Llamar al cue correspondiente en `endRunVictory` / pantalla de final (`js/director.js`), y volver a `portada` al menú.

#### 3.2 Capas ligadas a partes y fases

- Asociar una capa musical a cada parte destructible (bajo, motivo, campana o percusión).
- Al romper la parte, apagar o desafinar esa capa.
- Al 50% de vida, sumar un contrapulso.
- Con la nave baja, bajar el filtro y sumar un latido.
- La transición debe ser gradual, no un corte brusco.

#### 3.3 El Silencio

- En la fase final del LEVIATÁN, detener la música durante 10-15 segundos.
- Dejar solo latido, casco y SFX.
- Restaurar el tema con el motivo de ECO.
- Debe pagar el registro "Cuando calle el Leviatán".
- No debe ser un softlock ni una fase injusta.

#### 3.4 Sala de escucha

- Sección en el Archivo con los temas desbloqueados.
- Reproducir al hacer clic; detener al cambiar de pestaña.
- Cada tema con una línea de ECO.
- Sin descargas ni archivos externos: todo sigue sintetizado.

#### 3.5 QA

- Cada final dispara su cue correcto.
- Romper una parte cambia la música.
- El Silencio dura lo previsto y restaura el tema.
- La sala de escucha no deja audio huérfano.
- No hay errores de AudioContext.

Criterios de aceptación:

- Los cuatro finales se sienten distintos al oído.
- La música del jefe refleja el daño del órgano.
- El Silencio es un momento memorable, no una falla.

Archivos probables: `js/core.js`, `js/director.js`, `js/bosses.js`, `js/interface.js`.

---

### Fase 4 - Calibración diaria y enlace de seed

Objetivo: darle una cara al RNG y una razón para volver sin agregar contenido.

Tareas:

1. Agregar una tarjeta **Calibración de ECO** en el menú.
2. Derivar una semilla diaria de la fecha (`YYYYMMDD` o hash equivalente).
3. Fijar nave/dificultad o una restricción rotativa (sin rescate, Cero, nave fija).
4. Guardar récord diario separado de los récords normales.
5. Agregar **Copiar enlace de esta incursión** en la pantalla de resultados.
6. El enlace debe incluir seed, nave, dificultad y modo.

Criterios de aceptación:

- La misma fecha produce la misma semilla.
- El récord diario no contamina los récords normales.
- El enlace reproduce la incursión.
- Todo funciona offline.

Archivos probables: `js/rng.js`, `js/config.js`, `js/core.js`, `js/interface.js`, `js/director.js`, `tools/qa-campaign.html`.

---

### Fase 5 - Accesibilidad y mando

Objetivo: ampliar el público sin tocar el balance.

Prioridad:

1. **Gamepad** con detección, deadzone, remapeo y navegación de menús.
2. **Volumen separado** de música y SFX.
3. **Reducir shake/flash** y balas de alto contraste.
4. **FOCO toggle**, auto-fire y pausa al perder foco.
5. **Modo asistido** con récords separados (opcional si el alcance se estira).

Reglas:

- Los ajustes se guardan en `settings` y migran sin romper saves viejos.
- El modo asistido no debe mezclar récords.
- No cambiar la dificultad base para todos.

QA:

- Persistencia de ajustes.
- Volúmenes independientes.
- Reducción de shake/flash visible.
- Gamepad en menú y en juego (prueba manual).
- Pausa al perder foco.

Archivos probables: `js/core.js`, `js/interface.js`, `js/entities.js`, `js/config.js`, `css/game.css`.

---

### Fase 6 - Cero con identidad propia

Objetivo: que Cero no sea solo "difícil", sino una ceremonia.

Tareas:

1. Intro/outro propio de Cero, con una línea de ECO.
2. Variante musical desnuda: sin pad, solo motivo y latido.
3. Pantalla de récord de Cero con el ataque exacto que te leyó.
4. Sello en el Archivo por cada jefe vencido en Cero.
5. Revisar que rescate, mejoras y contramedidas sigan desactivados.

Criterios de aceptación:

- Cero se siente distinto desde el primer segundo.
- Las reglas no cambian.
- El récord de Cero sigue separado.

Archivos probables: `js/config.js`, `js/core.js`, `js/director.js`, `js/interface.js`.

---

### Fase 7 - QA final, build y documentación

Tareas:

1. Campaña completa con seeds `424242`, `1`, `999999`.
2. `tools/qa-campaign.html` con 0 fallos y 0 avisos.
3. Revisar consola del navegador: sin errores.
4. Revisar que el HTML autónomo no haga requests externos.
5. Regenerar `Eco_Protocolo_Kraken.html`.
6. Sincronizar `proyecto/`.
7. Actualizar `README.md`, `docs/DECISIONES_EXPANSION.md` y `docs/ROADMAP_V3_1.md` (checkboxes).
8. Escribir el informe final en `docs/QA_REPORT.md`.

Criterios de aceptación:

- El juego modular y el autónomo inician y llegan al Nodo 1.
- No hay errores de consola.
- No hay dependencias externas.
- Los docs reflejan el código.
- El informe final permite que otra sesión retome sin contexto previo.

---

## 3. Protocolo de handoff para el agente implementador

1. Leer los documentos de la sección 0.
2. Crear un worktree o rama de trabajo. No trabajar sobre la copia principal si hay cambios sin commitear.
3. Implementar **una fase por sesión**.
4. Antes de editar, buscar los símbolos con `rg` y leer solo las secciones necesarias.
5. Hacer cambios quirúrgicos; no reescribir archivos completos.
6. Ejecutar `node --check` en cada módulo tocado.
7. Ejecutar el harness y guardar el resultado en `docs/QA_REPORT.md`.
8. Regenerar el standalone y sincronizar `proyecto/`.
9. Actualizar el checklist de este roadmap.
10. Si una decisión es ambigua, **detenerse y preguntar**. No inventar balance.
11. No commitear sin autorización.
12. Al terminar la fase, entregar:
    - resumen de cambios;
    - archivos tocados;
    - resultado del QA;
    - riesgos o dudas;
    - siguiente fase recomendada.

### Presupuesto de contexto

- No pegar archivos completos en el chat; usar rutas y rangos de línea.
- No mezclar implementación y revisión en la misma sesión.
- El builder trabaja con este roadmap + `docs/QA_REPORT.md` + diff.
- El reviewer trabaja con el diff + QA + roadmap, no con todo el historial.
- Guardar decisiones en `docs/`, no solo en la conversación.
- Si una fase se corta, dejar el checklist y el QA actualizados para retomar.

---

## 4. Lo que NO se hace en esta etapa

- No agregar jefes, naves, armas ni biomas nuevos.
- No agregar cooperativo local.
- No agregar modo infinito.
- No agregar modo foto.
- No agregar voz actuada ni archivos de audio externos.
- No cambiar el canon sin revisar `docs/LORE_COMPLETO.txt`.
- No tocar `legacy/`.
- No reemplazar el render pixel art por imágenes generadas.
- No introducir frameworks, bundlers ni dependencias.

---

## 5. Orden recomendado

| Orden | Fase | Impacto | Esfuerzo |
| --- | --- | --- | --- |
| 0 | Calibración base | Alto | Bajo |
| 1 | Lectura cruzada | Muy alto | Medio |
| 2 | Rutas con anatomía | Alto | Medio |
| 3 | Música de órgano y finales | Alto | Bajo-medio |
| 4 | Calibración diaria | Medio-alto | Bajo |
| 5 | Accesibilidad y mando | Medio-alto | Medio |
| 6 | Cero con identidad | Medio | Bajo-medio |
| 7 | QA final | Alto | Bajo |

Si solo se puede hacer una fase después de la calibración: **Fase 1**.
Si se pueden hacer dos: **Fase 1 + Fase 3**.

---

## 6. Prompt listo para pegar al agente implementador

```text
Vas a implementar el roadmap docs/ROADMAP_V3_1.md del proyecto Eco - Protocolo Kraken.

Antes de tocar codigo, lee en orden:
1. docs/TRANSICION_OTRO_AGENTE.txt
2. docs/TRASPASO_ESTADO_ACTUAL_2026-10-20.md
3. docs/DECISIONES_EXPANSION.md
4. README.md
5. docs/ROADMAP_V3_1.md

Trabaja una fase por sesion. Empieza por la Fase 0. Las decisiones de calibracion ya estan cerradas (rescate 160, Cero x3.00); verifica que el harness no muestre avisos antes de avanzar.

Reglas:
- No agregues dependencias, red ni backend.
- No agregues jefes, naves ni armas nuevas.
- No cambies balance sin autorizacion.
- No commitees sin autorizacion.
- Nombres de archivo ASCII, sin acentos ni espacios.
- Manten js/ y css/ como fuentes; sincroniza proyecto/ y regenera Eco_Protocolo_Kraken.html.
- Usa ?seed= y NK.rng para pruebas reproducibles.
- Ejecuta node --check en los modulos tocados.
- Ejecuta tools/qa-campaign.html y anota el resultado en docs/QA_REPORT.md.
- Si una decision es ambigua, detente y pregunta.

Al terminar cada fase, entrega:
- resumen de cambios;
- archivos tocados;
- resultado del QA;
- riesgos o dudas;
- siguiente fase recomendada.
```
