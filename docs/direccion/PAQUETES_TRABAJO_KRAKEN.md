# Paquetes de trabajo - Eco · Protocolo Kraken

Actualizado: 2026-12-18. Cada paquete es autocontenido y se puede entregar a un
equipo ejecutor sin esta conversacion. No se nombran agentes ni proveedores.
Todos parten de: leer `AGENTS.md`, `docs/README.md`,
`docs/direccion/DIRECCION_MAESTRA_KRAKEN.md`, `docs/direccion/ESTADO_ACTUAL_KRAKEN.md`
y las secciones citadas. Reporte siempre: **Cambios / Verificacion / Pendiente /
Riesgos** + entrada en `docs/SESIONES.md`. No cambiar canon ni contenido sin
aprobacion del propietario.

## Plantilla

```
WP-XX - <titulo>
Objetivo:
Contexto minimo:
Archivos / zonas:
Entregables:
Restricciones:
Criterios de aceptacion:
Riesgos / dependencias:
```

---

## F0 - Diagnostico y acuerdos

### WP-01 - Partida diagnostico del propietario (manual, no delegable)
- **Objetivo**: registrar que se siente debil por Nodo en una campana CONTENCION.
- **Entregables**: notas o grabacion por Nodo (fondo, jefe, oleadas, historia,
  caos) + lista de los 5 momentos mas flojos y los 5 mejores.
- **Restricciones**: no modificar codigo; no usar esto como unica evidencia de QA.
- **Aceptacion**: notas suficientes para priorizar F1/F2/F3.

### WP-02 - Estudio de flujo de campana y compatibilidad de guardado
- **Objetivo**: mapa fiel de la campana actual (modos, Nodos, rutas, oleadas,
  desbloqueos, condiciones de victoria/derrota, guardado v14) y puntos de
  insercion para escenas/atmosfera sin romper desbloqueos.
- **Contexto**: `js/director.js` (startRun, oleadas, rutas, startBoss,
  onBossDefeated), `js/core.js` (version 14, migraciones, recordRun),
  `js/config.js` (BOSSES, ROUTES, RUN_MODES), `js/interface.js` (renderScreen,
  showBossIntro).
- **Entregables**: informe corto (<= 2 paginas) con diagrama de flujo, puntos de
  insercion, riesgos de compatibilidad; sin cambios de comportamiento.
- **Aceptacion**: otro implementador puede implementar WP-04..WP-10 solo con ese
  informe + codigo.

### WP-03 - Validacion de la Biblia visual (propietario + direccion)
- **Objetivo**: aprobar paleta, tono de fondos, grado de ilustracion, identidad
  por Nodo y presentacion de jefes.
- **Entregables**: `BIBLIA_VISUAL_KRAKEN.md` revisada con marcas aprobado/ajustar.
- **Aceptacion**: version aprobada antes de cualquier lote masivo de arte.

---

## F1 - Corte vertical VIGIA

### WP-04 - Arquitectura de atmosfera por Nodo (codigo)
- **Objetivo**: permitir que cada Nodo tenga fondo/atmosfera propia (imagen +
  capas/particulas/tinte) sobre el render actual, con fallback al fondo procedural.
- **Contexto**: `js/interface.js` `buildBackground()`, `drawWorld()`,
  `nebulaCanvas`, `chamberWear`, `drawBossWalls`; `js/director.js` cambio de
  `nodeIndex`; `js/config.js` metadatos por Nodo (nueva tabla de atmosfera si se
  necesita, sin tocar canon).
- **Entregables**: carga de fondo por Nodo con fallback; capa de particulas/tinte
  configurable por Nodo; sin cambios de gameplay; funciona en modo `centered`,
  movil y sin asset.
- **Restricciones**: no reescribir el motor de combate; no introducir dependencias
  externas; textos y comentarios en ASCII; no romper `qa-refs`.
- **Aceptacion**: `node tools/check-all.js` 4/4; captura de Nodo 1 con fondo nuevo
  y de Nodo 1 sin asset mostrando fallback; FPS sin regresion evidente.

### WP-05 - Apertura y presentacion de VIGIA (arte + integracion)
- **Objetivo**: primera impresion hibrida: apertura breve al iniciar campana y
  presentacion con caracter de VIGIA.
- **Contexto**: `showBossIntro()` (`js/interface.js`), intro de VIGIA en
  `js/config.js`, portada/landing actual, `assets/portada*`.
- **Entregables**: ilustracion de apertura y de presentacion de VIGIA (ficha:
  dimensiones, uso, fallback), integracion en UI con texto y stinger; saltable;
  no tapa el combate mas de lo necesario.
- **Restricciones**: no cambiar frases de lore sin aprobacion; pixel art solo en
  gameplay; ilustracion en registro 2; fallback al sprite `boss-vigia` si falta.
- **Aceptacion**: partida nueva de campana muestra apertura y presentacion;
  `check-all` 4/4; captura real; revision del propietario.

---

## F2 - Escenarios

### WP-06 - Fondos y atmosfera de los 10 Nodos (arte)
- **Objetivo**: un fondo/atmosfera por Nodo segun Biblia visual, empezando por
  2-4 y 10 (ABISMO/LEVIATAN) por impacto.
- **Entregables**: por Nodo: maestro, WebP runtime, ficha (Nodo, paleta, capas,
  zona despejada, fallback), variante si aplica.
- **Restricciones**: no texto ni UI incrustada; no tapar zona de accion; cumplir
  la seccion pixel/ilustracion de la Biblia.
- **Aceptacion**: integrado con WP-04, legible en combate, aprobado en captura por
  direccion/propietario.

### WP-07 - Integracion y QA visual de escenarios (codigo)
- **Objetivo**: integrar fondos 2-10 en el manifiesto/render y validar
  legibilidad de proyectiles sobre cada fondo.
- **Entregables**: registro, fallbacks, ajustes de contraste/particulas; capturas
  de los 10 Nodos.
- **Aceptacion**: `check-all` 4/4; ninguna oleada/proyectil enemigo pierde
  legibilidad; movil revisado.

---

## F3 - Personalidad de enemigos y jefes

### WP-08 - Tells y personalidad de enemigos (codigo + arte)
- **Objetivo**: que cada tipo de enemigo se lea y se anticipe por silueta, color,
  animacion de ataque y sonido.
- **Contexto**: `js/config.js` `ENEMY_TYPES` (14 tipos), `js/entities.js`
  (spawn/shoot/patrones), `js/interface.js` `drawPixelEnemy`, `drawEnemy`,
  atlas `common`/`combat`/`resistant`/`special`/`bullets-fx`.
- **Entregables**: checklist por tipo (silueta/tell/color/sonido) y cambios
  acotados; sin alterar balance sin aprobacion.
- **Restricciones**: cambios de stats/velocidad requieren justificacion y
  medicion; pixel art sin AA/blur; no tocar canon.
- **Aceptacion**: `check-all` 4/4; QA de patrones existente en verde; captura de
  grupo mostrando lectura clara.

### WP-09 - Presentaciones de jefe 2-10 (arte + integracion)
- **Objetivo**: 9 presentaciones hibridas (mas LA SEMILLA) con formato comun.
- **Contexto**: `showBossIntro` y CSS `.boss-intro`; intros en `js/config.js`;
  temas `jefe-N` en `js/core.js`; sprites `boss-*` y `boss-*-max`.
- **Entregables**: piezas de presentacion + integracion con nombre, frase y
  stinger; saltable; respeta acceso/ABISMO; fallback sprite.
- **Aceptacion**: cada Nodo muestra su presentacion; `check-all` 4/4; capturas;
  rendimiento aceptable.

### WP-10 - Transiciones de fase, relectura y cierre de jefe (codigo/UI)
- **Objetivo**: hacer visible que el jefe "te leyo" (adaptacion/relectura),
  transiciones de fase legibles y cierre de victoria con peso narrativo.
- **Contexto**: `js/bosses.js` (`setupPhase`, `advancePhase`, `startFarewell`,
  anticuerpos, `armPastDeathPattern`), `js/director.js` `onBossDefeated`,
  `js/interface.js` `showFarewell`, `showBossBar`.
- **Entregables**: avisos/efectos de fase y lectura, cierre y reliquia sin
  romper reglas de CERO/ABISMO; no anadir texto que contradiga canon.
- **Aceptacion**: `check-all` 4/4; QA de jefes existente en verde; prueba manual
  en CONTENCION y CERO.

---

## F4 - Campana

### WP-11 - Ritmo de oleadas y caos legible (codigo)
- **Objetivo**: que los combates tengan momentos (oleada firma, mini-climax,
  descanso antes de jefe) y que el caos sea intencional y legible.
- **Contexto**: `js/director.js` generacion de oleadas, rutas, Amenaza,
  guardianes; `js/config.js` `ROUTES`, enemigos; `js/interface.js` HUD de Amenaza.
- **Entregables**: ajustes acotados y medibles por Nodo; documentar antes/despues;
  no cambiar reglas de protocolos.
- **Restricciones**: cualquier cambio de dificultad percibida debe pasar QA
  automatica y partida manual; no convertir en spam de balas.
- **Aceptacion**: `check-all` 4/4 y `qa-waves`, `qa-pressure`, `qa-campaign`;
  notas de partida manual; aprobacion del propietario.

### WP-12 - Escenas narrativas y progresion como aventura (UI + textos)
- **Objetivo**: 1 escena breve al entrar a Nodo y cierre tras jefe (saltables),
  y celebracion narrativa de desbloqueos, usando lore aprobado.
- **Contexto**: `js/director.js` flujo de Nodos; `js/interface.js`
  `renderScreen`, overlays; `docs/LORE_COMPLETO.txt`, `docs/direccion/`
  `BIBLIA_VISUAL_KRAKEN.md`; Archivo/Codex.
- **Entregables**: sistema ligero de escenas (imagen + 2-4 lineas + continuar),
  textos en espanol natural ASCII (o UTF-8 si el pipeline lo soporta), rejugables
  desde Archivo si aplica; no bloquea juego (saltable).
- **Restricciones**: no inventar canon; textos nuevos requieren aprobacion del
  propietario; no romper guardado/desbloqueos.
- **Aceptacion**: `check-all` 4/4; escenas se muestran una vez y se pueden saltar;
  capturas; validacion de textos por propietario.

---

## F6/F7 - Audio y calidad

### WP-13 - Pasada de audio (SFX, stingers, ambiente)
- **Objetivo**: reforzar identidad sonora de enemigos, jefes y Nodos; revisar el
  paso 8 opcional de audio.
- **Contexto**: `js/core.js` `MUSIC_SCENES`, SFX sintetizados; llamadas en
  `js/entities.js`, `js/bosses.js`, `js/director.js`.
- **Entregables**: lista de SFX/stingers, cambios acotados, sin saturar mezcla;
  documentar cualquier asset externo con licencia.
- **Aceptacion**: `check-all` 4/4; escucha manual (escritorio y movil); sin
  clipping.

### WP-14 - QA y validacion manual (delegable con supervision)
- **Objetivo**: evidencia real antes de publicar.
- **Entregables**: `node tools/check-all.js`; `npm --prefix server test` si aplica;
  campanas manuales CONTENCION/CERO/ABISMO; revision movil; regenerar HTML
  autonomo y verificarlo; capturas reales.
- **Aceptacion**: informe con salida literal y enlaces a capturas; pendientes
  explicitos (licencias, `opencode.json`, CO-OP).
