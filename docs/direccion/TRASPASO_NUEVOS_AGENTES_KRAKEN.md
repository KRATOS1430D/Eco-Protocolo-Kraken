# Traspaso a nuevos agentes - Eco · Protocolo Kraken

Actualizado: 2026-12-18. Lee esto entero antes de tocar nada. No necesitas la
conversacion anterior: aqui esta lo minimo para continuar sin romper el proyecto.

## 1. Orden de lectura obligatorio

1. `AGENTS.md` - canon invariable, reglas de trabajo, formato de reporte.
2. `docs/direccion/DIRECCION_MAESTRA_KRAKEN.md` - mision, roles, principios.
3. `docs/direccion/ESTADO_ACTUAL_KRAKEN.md` - veredicto y brechas reales.
4. `docs/direccion/REGISTRO_DECISIONES_KRAKEN.md` - que esta aprobado y que no.
5. `docs/direccion/ROADMAP_KRAKEN.md` - orden de trabajo.
6. `docs/direccion/BIBLIA_VISUAL_KRAKEN.md` - identidad hibrida y por Nodo.
7. `docs/direccion/PLAN_PRODUCCION_ARTE_KRAKEN.md` + `PIPELINE_ASSETS_KRAKEN.md`
   si vas a tocar arte/assets.
8. `docs/direccion/PAQUETES_TRABAJO_KRAKEN.md` - el paquete asignado.
9. `docs/direccion/PRESENTACION_DIRECCION_ETAPA_1.md` - propuestas PD1-PD8 y respuesta registrada.
10. `docs/direccion/CONCEPTO_VISUAL_VIGIA.md` - paquete de concepto del corte VIGIA (pendiente de aprobacion).
11. `docs/ESTADO_ACTUAL.md`, `docs/RUTA_2.md`, `docs/SESIONES.md` (ultimas
    entradas) para detalle tecnico y evidencia.
12. Codigo real: `index.html`, `js/*.js`, `css/game.css`, `assets/`, `tools/`.

Los handoffs y planes antiguos (`HANDOFF_*.md`, `ROADMAP_V3_1.md`,
`PLAN_ACCION.md`, `VISION_RETOMA.md`, `DECISIONES_*.md`) son **historicos**; no
los trates como estado actual.

## 2. Canon en 8 lineas (no se cambia sin el propietario)

- Eco - Protocolo Kraken: bullet hell vertical.
- Sector 5 = quinta camara de terraformacion de KRAKEN (IA defensiva abandonada).
- KRAKEN = organismo defensivo; ECO = reimpresion incompleta; jugador = invasor.
- 10 Nodos; Nodo 10 = KRAKEN - LEVIATAN = defensa terminal, no el corazon.
- Protocolos: CONTENCION, CERCO, CERO (1 vida, 1 escudo, x3.00, relectura por
  patron, record separado), ABISMO (clave `maximo`; 2 vidas, 2 escudos, zona
  negada, guardianes, record separado).
- Rescate normal (CONTENCION/CERCO) = 160 de chatarra.
- SELLO: toda incursion empieza SELLADA; el primer impacto lo rompe.
- Textos en espanol natural y cercano; sin mojibake.

## 3. Mapa tecnico rapido

- `index.html`: estructura, HUD, portada, Hangar, Archivo, overlays.
- `css/game.css`: estilos y responsive.
- `js/rng.js`: RNG determinista (semillas).
- `js/config.js`: constantes, naves, dificultades, modos, rutas, enemigos,
  guardianes, jefes, reliquias, logros.
- `js/core.js`: utilidades, guardado v14 + migraciones, audio (MUSIC_SCENES, SFX),
  estado global, genoma, Archivo/Codex.
- `js/entities.js`: jugador, enemigos, proyectiles, poderes, escudo, oleadas.
- `js/bosses.js`: 10 jefes, fases, patrones, relectura, anticuerpos.
- `js/director.js`: campana, Amenaza, oleadas, Nodos, rutas, guardianes, muerte,
  rescate, inicio/fin de jefe.
- `js/interface.js`: portada, Hangar, Archivo, HUD, render, fondos, presentacion
  de jefe, pantallas.
- `js/relics.js`, `js/multiplayer.js`: reliquias y CO-OP experimental.
- `js/assets.js`: manifiesto de assets + fallback.
- `server/`: relay CO-OP (WebSocket), pruebas propias.
- `tools/`: build autonomo, QA y herramientas de assets.
- `assets/`: recursos visuales. `dist/`: HTML autonomo generado (ignorado por
  Git; suele estar desactualizado). `_archivo/`: material historico.

Carga: `index.html` incluye los modulos en orden; todos cuelgan del global `NK`
(IIFE). No hay bundler ni framework.

## 4. Reglas de trabajo que no se negocian

- No cambies canon, balance, nombres visibles ni contenido nuevo sin aprobacion.
- Edita codigo en `js/`, `css/`, `index.html`; `tools/`, `docs/`, `tests/`,
  `server/`, `dist/` segun necesidad. No toques `proyecto/` (espejo manual).
- Los HTML de `dist/` son generados: no editar a mano sin recordar que se
  sobreescriben.
- No ejecutes pruebas por rutina; cuando se pidan o el paso las exija, reporta
  comandos y salida literal. Distingue lo ejecutado de lo no ejecutado.
- No inventes resultados. Si el codigo no coincide con la guia, dilo y usa el
  codigo como referencia.
- Si algo del canon contradice al codigo, informa y pregunta antes de cambiar.
- Entorno Windows + PowerShell: comillas en rutas con espacios.
- `sync_proyecto.py` es PowerShell pese a la extension.
- `opencode.json` contiene rutas locales y sigue rastreado en Git: no publicar
  antes de resolverlo.

## 5. Formato de reporte (siempre)

```
Cambios (archivo y funcion) / Verificacion (comandos y salida) / Pendiente / Riesgos
```

Ademas, anadir entrada al final de `docs/SESIONES.md` con: fecha, paso, archivos
tocados, verificacion y pendiente.

## 6. Trampas conocidas

- Creer que hay una sola estetica pixel art: la direccion aprobada es **hibrida**
  (pixel art para gameplay; ilustracion para narrativa/fondos/jefes).
- Creer que los jefes ya tienen buena presentacion: hoy es solo un `div` de texto
  ~2,5 s (`showBossIntro`, invocado dos veces al aparecer el jefe). El paquete
  `CONCEPTO_VISUAL_VIGIA.md` propone una ficha hibrida ligada a `entering`, aun no
  implementada ni aprobada.
- Creer que cada Nodo tiene fondo propio: `buildBackground()` es global y casi
  identico; solo cambia un matiz por `nodeIndex`/cicatrices.
- Confundir el CO-OP experimental con una funcion publicada: no hay despliegue
  publico confirmado.
- Fiarse de `docs/HANDOFF_*.md` o de `dist/` como estado actual.
- Re-ejecutar batallas de servidor: `server/protocol.js` es legado; lo vigente es
  `server/relay.js` + host autoritativo.
- Presentar QA automatizado como campana jugada por una persona: no lo es.

## 7. Que esta aprobado y que no

Aprobado por el propietario (2026-12-18): identidad visual hibrida, narrativa
combinada, combate caotico legible, campana como eje, priorizar mejora sobre
contenido nuevo (P1-P5); y las respuestas PD1-PD7 con sus matices (empezar por el
corte VIGIA; estilo a validar con piezas de concepto; fondo mixto sin dimension
definitiva; narrativa breve/saltable/Archivo probada en VIGIA; ficha de jefe ligada
a `entering` con reintentos compactos; caos legible probado en VIGIA; preservar
guardado v14 si es viable). PD8 (publicacion) queda diferida: investigar licencias
y condiciones de herramientas de arte antes de producir en masa.

Pendiente de aprobacion: el paquete de concepto `CONCEPTO_VISUAL_VIGIA.md`
(decisiones C1-C7), los textos nuevos propuestos y cualquier implementacion o
produccion de arte final. Si tu tarea depende de una decision pendiente o de un
texto no aprobado, pregunta antes de implementar. Detalle en
`REGISTRO_DECISIONES_KRAKEN.md` secciones 4 y 6.

## 8. Primer encargo tipico

1. Confirma tu paquete en `PAQUETES_TRABAJO_KRAKEN.md`.
2. Lee el contexto minimo del paquete y los archivos que tocaras.
3. Si vas a tocar `js/bosses.js` o `js/entities.js`, el paso puede exigir cargar
   la skill de depuracion del proyecto; igualmente ejecuta el arnes de QA al
   final.
4. Implementa acotado al paquete; no refactors amplios no pedidos.
5. Ejecuta `node tools/check-all.js` (y `qa-*` especificos si aplica).
6. Reporta en el formato y anade entrada a `docs/SESIONES.md`.

## 9. Evidencia de referencia (2026-12-18)

- `node tools/check-all.js` -> `Total: 4/4 passed`.
- `npm --prefix server test` -> salida 0 en la ultima pasada registrada
  (2026-12-18, `docs/SESIONES.md`); no re-ejecutada en la sesion de direccion.
- HEAD `4016bad` en rama `feature/colmena-redesign`.
