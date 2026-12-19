# Roadmap - Eco · Protocolo Kraken

Actualizado: 2026-12-18. Plan de direccion, no canon. Ordena el trabajo para que la
campana se sienta como una aventura sin reconstruir lo que ya funciona. Los
nombres de "fase" son internos de planificacion.

## Principio rector

El juego ya tiene sistemas. Este roadmap invierte el esfuerzo en **presentacion,
identidad y ritmo** de la campana existente, con corte vertical primero (Nodo 1) y
extension posterior a los 10 Nodos. Nada de esto cambia canon sin aprobacion.

## Fases y dependencias

```
F0 Diagnostico jugado + Biblia visual
   |
F1 Corte vertical "Primera Impresion" (VIGIA): escenario + apertura + jefe
   |
F2 Los diez escenarios (fondos/atmosfera por Nodo)
   |
F3 Personalidad de enemigos y jefes (visual + sonora + presentacion)
   |
F4 Evolucion de campana (escenas, progresion, ritmo, caos legible)
   |
F5 Ilustraciones y assets graficos restantes
   |
F6 Efectos, animacion y audio
   |
F7 Integracion, QA y validacion manual/publicacion
```

F2-F4 pueden solaparse por Nodo una vez validado F1. F5/F6 alimentan a F2-F4.

---

## F0 - Diagnostico y Biblia visual

- **Auditoria/diagnostico**: el propietario juega una campana CONTENCION y registra
  por Nodo que se siente debil (fondo, jefe, caos, historia). Direccion contrasta
  con el codigo y prioriza. Evidencia: grabacion o notas + checklist.
- **Biblia visual**: validar `BIBLIA_VISUAL_KRAKEN.md` (hibrido, paletas, pixel
  art vs ilustracion, anti-patrones, identidad por Nodo). Salida: version aprobada.
- **Estudio de campana y guardado**: mapa de flujo actual (Nodos, rutas, oleadas,
  desbloqueos, escenas posibles) y compatibilidad con guardado v14. Documento corto
  de hallazgos antes de tocar codigo.
- **Plan de produccion de arte**: `PLAN_PRODUCCION_ARTE_KRAKEN.md` con prioridades
  y presupuesto de assets por Nodo.

## F1 - Corte vertical "Primera Impresion" (Nodo 1: VIGIA)

Objetivo: que los primeros 90 segundos del juego demuestren la vision hibrida.
- Portada/apertura: narrativa breve + presencia de ECO/KRAKEN.
- Nodo 1: fondo/atmosfera propia, oleadas con un "momento" legible.
- VIGIA: presentacion de jefe con caracter (ilustracion/silueta + frase + stinger),
  tell claro, derrota con cierre narrativo.
- Cierre: transicion hacia Nodo 2 con sensacion de avance.
- Criterio de exito: el propietario lo juega y dice "esto ya se siente como el
  juego que quiero". Solo entonces se replica en el resto.

## F2 - Los diez escenarios

Un paquete por Nodo con: fondo/atmosfera, paleta, capas/particulas, iluminacion,
ambientacion sonora y variables de integracion. Reutilizar la capa de render
actual (`buildBackground`, `drawWorld`, `nebulaCanvas`, `chamberWear`) sin
reescribir el motor. Ver `BIBLIA_VISUAL_KRAKEN.md` seccion "Identidad por Nodo".

## F3 - Personalidad de enemigos y jefes

- **Enemigos**: reforzar silueta, color, tell de ataque, sonido y animacion por
  tipo; que se lean en grupo y que el caos sea intencional.
- **Jefes**: presentacion hibrida por Nodo, frases, stinger musical, fases con
  transiciones legibles, relectura de KRAKEN visible ("te leyo"), reliquia y
  despedida. Reutilizar `showBossIntro`, `startFarewell`, MUSIC_SCENES y reliquias.
- **Guardianes**: asegurar que se distingan de enemigos comunes y de jefes.

## F4 - Evolucion de la campana

- **VIGIA / experiencia inicial**: onboarding diegetico (controles, ECO, sello,
  amenaza) sin tutoriales largos.
- **Estructura de combate**: ritmo de oleadas, "oleada firma" por Nodo, mini-climax,
  descanso antes de jefe, rutas con riesgo/recompensa mas legibles.
- **Caos legible**: mas amenazas simultaneas con codigo de color/tell/sonido
  coherente; evitar saturacion que oculte al jugador.
- **Narrativa**: escenas breves entre Nodos (1-2 por Nodo), intervenciones de ECO,
  descubrimientos en Archivo/Codex, informacion progresiva de nave/piloto.
- **Progresion como aventura**: celebracion de avance, desbloqueos con contexto,
  no solo listas de numeros. Respetar guardado y desbloqueos existentes.

## F5 - Ilustraciones y assets graficos

- Retratos de pilotos, escenas clave, revelaciones, finales, presentaciones de
  jefes y portadas. Revisar los recursos existentes antes de generar: reciclar lo
  valido y retirar lo incoherente (sin borrar sin aprobacion).
- Pixel art de gameplay restante (mejoras, objetos, HUD, proyectiles) con norma
  estricta de pixel art. Ver `PLAN_PRODUCCION_ARTE_KRAKEN.md` y
  `PIPELINE_ASSETS_KRAKEN.md`.

## F6 - Efectos, animacion y audio

- **Efectos/animacion**: impacts, muertes, escudo, sello, dash, adaptacion,
  transiciones de Nodo y jefe; priorizar claridad sobre espectaculo vacio.
- **Audio**: SFX diferenciados por tipo/impacto; stingers de jefe; ambientacion
  por Nodo; revisar escenas de musica (`MUSIC_SCENES`) y el paso 8 opcional de
  audio. Todo sintetizado o asset documentado; nada de dependencias sin declarar.

## F7 - Integracion, QA y validacion

- Integracion de assets en `assets/` y `js/assets.js` (manifiesto), con pipeline
  reproducible (`tools/process-sprite-atlases.py`, `exportar_atlas`).
- QA automatizada: `node tools/check-all.js`, `npm --prefix server test` cuando
  aplique, `qa-sprite-atlases`, `qa-refs`.
- QA manual: campana CONTENCION, CERO y ABISMO; movil real; mando; degradacion
  con/sin audio; accesibilidad minima (contraste, tamanos tactiles).
- Antes de publicar: resolver `opencode.json`, regenerar HTML autonomo, decidir
  licencias, capturas reales, portada y (si se anuncia) relay CO-OP.

---

## Orden recomendado de ejecucion (siguiente trimestre de trabajo)

| Semana | Trabajo | Depende de |
|--------|---------|-----------|
| 1 | F0: partida diagnostico del propietario + validar Biblia visual + estudio de campana/guardado | nada |
| 1-2 | F1: corte vertical VIGIA (escenario + apertura + presentacion de jefe) | F0 |
| 2-4 | F2/F3 por Nodo, empezando por 2-4; paralelo: F5 ilustraciones clave | F1 |
| 4-6 | F4 campana (escenas, ritmo, caos legible) | F1 |
| continuo | F6 efectos/audio mientras se integra cada Nodo | F2/F3 |
| final | F7 QA completo + publicacion | todo |

## Reglas de prioridad dentro de cada fase

1. Lo que el propietario note primero al jugar.
2. Lo que afecte a los primeros 5 minutos (apertura, VIGIA).
3. Lo que reutilice sistemas ya probados sobre lo que cree sistemas nuevos.
4. Lo que se pueda validar con QA automatizado y manual en la misma iteracion.

## Que NO hacer ahora

- No anadir jefes, naves, protocolos, modos ni reliquias nuevas.
- No reescribir el motor de combate ni el guardado.
- No generar arte en masa antes de aprobar la Biblia visual.
- No publicar el repositorio antes de resolver licencias y `opencode.json`.
- No presentar QA automatizado como sustituto de campana manual.
