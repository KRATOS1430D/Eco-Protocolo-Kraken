# AUDITORIA INTEGRAL DE COMBATE - VIGIA, COLMENA Y TALADRO

Proyecto: Eco - Protocolo Kraken.
Rama de trabajo real: `feature/colmena-redesign` (worktree `C:\dev\Kraken`).
Fecha de esta etapa: 2026-11-27.
Estado: **ETAPA A - AUDITORIA DOCUMENTAL EN PARALELO**. No se modifico codigo,
configuracion, sprites, economia, compilaciones ni `SAVE_VERSION`. No se hicieron
commits ni push. Este documento es el unico archivo nuevo de la etapa.

> Condicion de parada: la ETAPA B (inspeccion del codigo definitivo, correcciones
> objetivas y QA completo) NO ha comenzado. El agente de ESPIRAL sigue trabajando
> en `C:\dev\Kraken` y sus cambios estan sin commitear. No se debe asumir que ha
> terminado por ausencia de actividad.

---

## 1. DOCUMENTACION ENCONTRADA

### 1.1 Ubicacion real del trabajo

El repositorio de sesion (`...\worktree\baa9d5\eager-sailor`) esta limpio en
`acd5440`, pero **no contiene** los redisenos de VIGIA, COLMENA ni TALADRO. La
documentacion y el codigo que el encargo describe viven en el worktree principal
`C:\dev\Kraken`, tambien en `acd5440`, con cambios sin commitear.

Evidencia:

```
C:\dev\Kraken> git status --porcelain=v1
 M docs/SESIONES.md
 M js/bosses.js
 M js/config.js
 M js/director.js
 M js/entities.js
 M js/interface.js
 M tools/check-all.js
?? SPRITE_ATLAS_INTEGRATION_REPORT.md
?? SPRITE_ATLAS_NORMALIZATION_REPORT.md
?? TALADRO_IMPLEMENTATION_REPORT.md
?? TALADRO_IMPLEMENTATION_SPEC.md
?? ... (atlas, docs de ESPIRAL, scratch, qa-vigia/colmena/taladro/espiral/boss-economy/sprite-atlases)

34 entradas: 7 modificadas + 27 sin seguimiento.
```

`git diff --stat` en `C:\dev\Kraken`: 7 archivos, 922 inserciones y 134 borrados.
La mayor parte corresponde a ESPIRAL (`js/bosses.js` +556 lineas). Por eso no se
inspecciono ni se ejecuto QA en esta etapa.

### 1.2 Documentos y arneses relevantes

| Fuente | Tipo | Uso en esta auditoria |
|---|---|---|
| `TALADRO_IMPLEMENTATION_SPEC.md` (raiz) | Especificacion de diseno aprobada | Fuente principal de TALADRO: M1, M2, fases, seguridad, limpieza, criterios de aceptacion. |
| `TALADRO_IMPLEMENTATION_REPORT.md` (raiz) | Informe de implementacion | Contraste de lo implementado, geometria, equilibrio, QA y limites. NO se toma como especificacion de diseno por si solo. |
| `tools/qa-taladro.js` | Arnes de aceptacion (29 pruebas) | Invariantes verificables de M1/M2, altura de fragmentacion, limpieza, seis naves, sprites. |
| `tools/qa-vigia.js` | Arnes de aceptacion (5 pruebas) | Unico registro detallado del comportamiento esperado de VIGIA. |
| `tools/qa-colmena.js` | Arnes de aceptacion (6 pruebas) | Unico registro detallado del comportamiento esperado de COLMENA. |
| `tools/qa-boss-economy.js` | Arnes de economia (28 verificaciones) | Tope de 2 injertos por jefe y seis naves contra COLMENA. |
| `tools/qa-sprite-atlases.js` | Arnes de atlas (11 pruebas) | 5 WebP, 56 celdas, coordenadas, transparencia, cargador, compilacion. |
| `docs/SPRITE_ATLAS_CELL_MANIFEST.md` | Manifiesto de 56 celdas | Nombres y coordenadas de las 12 celdas de TALADRO (cicatrices, rocas, esquirlas). |
| `docs/ESPIRAL_DESIGN_AUDIT.md` | Auditoria de contexto | Confirma que faltan informes de VIGIA/COLMENA y que solo constan en SESIONES y arneses; tabla de diferencias entre jefes. |
| `docs/PLAN_REBALANCE_Y_DIFICULTADES.md` | Plan de diseno anterior | Intenciones de VIGIA (calibracion), COLMENA (panal) y TALADRO (escoria). Es anterior a la implementacion aprobada; contiene deriva. |
| `docs/CALIBRACION_DANMAKU.md` | Medicion de ocupacion | Pico, cobertura, hueco, densidad y ttK por Nodo; criterio de dificultad como espacio, no vida. |
| `docs/DIRECCION_VISUAL_Y_BESTIARIO.md` | Direccion visual | Identidad funcional de cada organo y coherencia sprite/patron. |
| `docs/DECISIONES_EXPANSION.md` | Decisiones de diseno | Avisos de 0,48 s, nucleo vulnerable de VIGIA/COLMENA/TALADRO, transicion de fase visible. |
| `docs/PLAN_SELLO_GUARDIANES_MUSICA.md` | Plan de sello y recitados | Ventanas de VIGIA y no solapamiento de los tres ataques de TALADRO. |
| `docs/SESIONES.md` (C:\dev\Kraken) | Registro de sesiones | Fases 10.2 a 12.4: atlas, TALADRO 11.1/11.2, ESPIRAL. No contiene un diseno detallado de VIGIA/COLMENA. |
| `docs/ESTADO_ACTUAL.md`, `docs/GUIA_SPRITES_FASE6.md`, `docs/HANDOFF_RECOMPENSAS_ABISMO.md` | Contexto | VIGIA con ruta de dibujo propia, atlas ABISMO, gating y recompensas. |
| `docs/QA_REPORT.md` | QA general | Antecedentes de pruebas y limites conocidos. |
| `AGENTS.md` | Canon y reglas | Identidad, protocolos, economia, reglas de trabajo y formato de reporte. |

### 1.3 Documentos solicitados que NO existen

Busqueda por nombre exacto en `C:\dev\Kraken`, en el worktree de sesion y en
`Desktop`, `Documents`, `Downloads` y `.local/share/opencode`: **sin resultados**.

- `docs/COLMENA_IMPLEMENTATION_SPEC.md` - **NO EXISTE**.
- `docs/PATTERN_DESIGN_AUDIT.md` - **NO EXISTE**.
- `docs/PILOT_ENCOUNTER_DESIGN.md` - **NO EXISTE**.
- Informes de implementacion de VIGIA - **NO EXISTEN**.
- Informes de implementacion de COLMENA - **NO EXISTEN**.

Ademas, `docs/ESPIRAL_DESIGN_AUDIT.md:53-65` ya habia registrado como ausentes:

- `COMBAT_MECHANICS_CATALOG.md`
- `COMBAT_MECHANICS_ROSTER_MAP.md`
- `COMBAT_MECHANICS_ROADMAP.md`
- `SPRITE_ASSET_INVENTORY.md`
- `SPRITE_LIBRARY_ARCHITECTURE.md`
- `SPRITE_ROSTER_MAPPING.md`
- `SPRITE_GENERATION_ROADMAP.md`

Evidencia de busqueda:

```
git log --all --oneline --name-only -- '*COLMENA*' '*PATTERN*' '*PILOT*' '*VIGIA*' '*TALADRO*'
461f1aa feat: sprites definitivos de resistant, ecos y jefes 3, 6 y 7
assets/sprites/source/NUEVO SPRIT DE TALADRO.png
```

No hay stash (`git stash list` vacio). No hay esos nombres en ninguna rama local
(`git ls-tree -r --name-only feature/colmena-redesign` solo devuelve assets y
documentos generales, ningun spec de VIGIA/COLMENA).

### 1.4 Contradiccion documental detectada

`docs/ESPIRAL_DESIGN_AUDIT.md:42` afirma que `docs/SESIONES.md` es el "historial
de diseno e implementacion de VIGIA, COLMENA y TALADRO". La busqueda real en
`docs/SESIONES.md` (108.220 bytes en `C:\dev\Kraken`) solo encuentra:

- menciones sueltas de VIGIA/COLMENA/TALADRO en contexto de sprites, audio,
  recitados y rebalanceo;
- los registros de TALADRO en las lineas 1240-1251;
- los registros de ESPIRAL en las lineas 1254-1287;
- los conteos de QA (`qa-colmena 6/6`, `qa-vigia 5/5`) en las lineas 1236,
  1243, 1250, 1264, 1278 y 1286.

**No hay una seccion de diseno de VIGIA ni de COLMENA**. La afirmacion de
`ESPIRAL_DESIGN_AUDIT.md:42` es imprecisa. Para estos dos jefes, el unico
registro detallado es el arnes de aceptacion, que es una prueba, no una
especificacion de diseno.

---

## 2. ESPECIFICACIONES DISPONIBLES

### 2.1 TALADRO - especificacion completa y aprobada

`TALADRO_IMPLEMENTATION_SPEC.md` autoriza solo **M1 Cicatriz Termica
(`beam_scar`)** y **M2 Escoria Fracturable (`slag_core`)**. M3 y cualquier otra
mecanica quedan fuera.

**Configuracion base** (`TALADRO_IMPLEMENTATION_SPEC.md:29`):

- `hp = 1900`, `phases = 2`.
- `move.pattern = 'lane'`.
- Fase 1: `beam` / `aimed` / `slag`.
- Fase 2: `beam` / `ring` / `slag`.

**M1 - Cicatriz Termica** (`TALADRO_IMPLEMENTATION_SPEC.md:42-104`):

- Objeto efimero `{ x, halfWidth, born, until = born + 2.4, hit, beamX, laneHint }`.
- Un solo temporizador para render, dano y limpieza (`until`), y reserva en
  `hazard.strips` con la misma duracion.
- Render en mosaico de celdas 64x64 sin estirar: `thermal_scar_hot`,
  `thermal_scar_peak`, `thermal_scar_cooling`, `thermal_scar_fading`.
- `maxScars = 2`; el tercero se cancela.
- Antes de disparar: `hazardAllowsStrip` y comprobacion localizada de que el
  jugador tiene un hueco libre >= 110 px. Si no hay ruta, **no aparece cicatriz**.
- Ancho limitado en pantallas estrechas:
  `halfWidth = min(width/2, |sweep|*active/2, (W - 110 - 48)/4)`.
- Dano: 1 contacto por cicatriz, solo entre 0,05 y 2,4 s, con
  `abs(player.x - scar.x) < halfWidth + r*0.6`; escudo y sello se comportan igual
  que cualquier impacto.
- Secuencia: aviso (charge) -> descarga 0,55 s -> cicatriz 2,4 s (hot, peak,
  cooling, fading) -> desaparece y libera la franja.
- Limpieza en `setupPhase`, `advancePhase`, `beginDeath`, `spawnBoss`,
  `resetRun`, `clearRecitalHazards`, `rescueRun` y `hazardReset`.

**M2 - Escoria Fracturable** (`TALADRO_IMPLEMENTATION_SPEC.md:107-173`):

| Parametro | Fase 1 | Fase 2 |
|---|---:|---:|
| Rocas por salva | 6 | 8 |
| HP por roca | 3 | 4 |
| Expiracion | 6,0 s | 5,0 s |
| Esquirlas al destruir | 4 | 6 |
| Esquirlas al expirar | 4 | 4 |
| Velocidad de esquirla (destruir/expirar) | 170 / 140 px/s | 190 / 150 px/s |
| Dano de esquirla | 1 | 1 |
| Vida de esquirla | 2,6 s | 2,6 s |
| Radio de esquirla | 4 px | 4 px |
| Gracia antes de danar | 0,18 s | 0,18 s |
| Maximo de rocas | 6 | 8 |
| Maximo de esquirlas | 24 | 24 |

- Colision en `updateBullets` antes del bloque de minijefe, con
  `(r + bullet.r)^2`.
- **Normalizacion**: cualquier proyectil del jugador hace 1 punto, sin importar
  su dano de jefe. Perforantes descuentan 1 de `pierce`; `siege` no descuenta;
  drones hacen 1 y se consumen; `blast` de NOVA hace 1 por roca y una sola vez.
- Al destruir: `burst`, esquirlas en abanico ascendente/lateral, nunca hacia el
  hueco recien abierto. Al expirar: esquirlas lentas, sin botin.
- Rocas en grupos de 2-3 con hueco >= 110 px (>= 132 px si `W < 500`), nunca a
  menos de 80 px del jugador ni dentro del corredor libre.
- Sin recursion: las esquirlas no generan rocas ni fragmentos.

**Fases y ritmo** (`TALADRO_IMPLEMENTATION_SPEC.md:176-199`):

- Fase 1: `beam_scar` delay 2,0 / interval 4,0 / charge 0,9 / active 0,55 /
  width 46 / sweep +210 / cicatriz 2,4 s; `aimed` delay 1,2 / interval 1,8 /
  3 balas / spread 0,12 / speed 258; `slag_core` delay 3,5 / interval 10,0 /
  6 rocas / HP 3 / 6 s.
- Fase 2: `beam_scar` delay 1,4 / interval 3,2 / charge 0,85 / active 0,6 /
  width 58 / sweep -240 / cicatriz 2,4 s; `ring` delay 2,0 / interval 3,0 /
  10 balas / speed 218; `slag_core` delay 3,0 / interval 9,0 / 8 rocas / HP 4 /
  5 s, disparada 0,8 s despues del aviso del haz.
- Nunca dos cicatrices sobre el mismo corredor libre; la segunda se rechaza.

**Criterios de aceptacion de TALADRO** (`TALADRO_IMPLEMENTATION_SPEC.md:321-353`):
colision unica, expiracion, corredor 1280/390, roca destruida, roca expirada,
esquirlas, limpieza, seis naves, render de 12 sprites y regresion de
`qa-colmena`, `qa-vigia`, `qa-boss-economy`, `qa-sprite-atlases` y `check-all`.

**Altura de fragmentacion** (aprobada despues del playtest, `docs/SESIONES.md:1247-1250`):
referencia `0.60H +- 0.015H`, aviso critico de 0,4 s, caida mas rapida, rebote
lateral y limpieza de `bossRocks`. La media medida fue 60,4 % (fase 1) y 59,8 %
(fase 2) de `H`.

### 2.2 VIGIA - especificacion parcial

No hay spec ni informe. Lo unico detallado es `tools/qa-vigia.js` y las
intenciones de `docs/PLAN_REBALANCE_Y_DIFICULTADES.md:227` y `343-355`.

Criterios de aceptacion registrados en `tools/qa-vigia.js`:

1. **Configuracion** (lineas 99-116):
   - `hp = 960`, `phases = 2`, `size = 0.95`.
   - En CONTENCION: `maxHp = 1277` (`960 * 1.4 * 0.95`).
   - `move.pattern = 'sweep'`, `reach = 0.52`, `speed = 0.42`.
   - Sin `ring` y sin `minions` en ninguna fase.
   - Fase 1: `['aimed', 'beam_calibration', 'fan', 'blink']`.
   - Fase 2: `['predict', 'beam_calibration', 'fan', 'blink']`.
2. **Movimiento y follow-up** (lineas 119-137):
   - El sweep debe quedar acotado entre 340 y 940 px en `W = 1280`.
   - `aimed` dispara 3 balas y programa `pendingAimed`; a +0,32 s suma 2 balas
     (total 5).
3. **Transicion y prediccion** (lineas 140-167):
   - Al 55 % de dano acumulado pasa a fase 2 y limpia proyectiles.
   - `predict` activa `lectura_windup` y dispara 3 balas tras ~0,5 s.
   - `beam_calibration` de fase 2 crea 4 lineas y gira durante la carga
     (`rotate = 0.32`, incremento > 0,1 rad en 0,4 s).
4. **Despedidas** (lineas 169-194):
   - `EL JUICIO` y `LA SENTENCIA` se ejecutan una sola vez y no se reinician al
     cambiar de fase.
5. **Recitados y regresion** (lineas 196-211):
   - Existe `VOZ DEL VIGIA`; en recital no hay farewells.
   - COLMENA conserva `hive_windows` y `size = 1.08`.

Intenciones de diseno en `PLAN_REBALANCE_Y_DIFICULTADES.md`:

- La calibracion es la **firma**: 5 lineas, 2 disparan, aviso 0,95 s, cada 7,5 s,
  tambien en la apertura (linea 227).
- Tabla de calibracion (linea 343): VIGIA fase 1, 5 lineas, 2 disparos,
  spread 0,75, charge 0,95 s, active 0,40 s, width 24 px, interval 7,5 s,
  sin rotacion.
- La calibracion debe ocurrir 5-6 veces en una pelea de 40 s (lineas 351-355).
- **PARPADEO**: el ojo cierra la pupila 0,8 s sin proyectiles y la abre con un
  abanico mas denso (linea 227).

**Deriva documental**: el arnes de fase 2 exige 4 lineas y rotacion 0,32; el plan
habla de 5 lineas y "rotate: no" para fase 1. No se puede concluir que el plan
describa la fase 2; hay que verificarlo en el codigo real en la Etapa B y no
"corregir" a ciegas.

### 2.3 COLMENA - especificacion parcial

No hay spec ni informe. Lo unico detallado es `tools/qa-colmena.js`, que se
autodenomina "Modelo Hibrido C+, 3 capas, punto vulnerable, limpieza de fases y
Recitados".

Criterios de aceptacion registrados:

1. **Movimiento `hive_windows`** (lineas 110-129):
   - `size = 1.08`.
   - Anclas `[0.50, 0.35, 0.50, 0.65]`.
   - `depthAmount = 0.12`, `depthAmount2 = 0.14`.
   - Fase 1: permanece 2,6 s en 0,50W (640 px); viaja a 0,35W (448 px) a
     155 px/s (~1,24 s); nunca sale de [448..832].
2. **Capa A - anillos** (lineas 131-154):
   - Fase 1: `boss.secondary` emite un anillo completo de 13 balas sin hueco
     (`noGap`) tras 1,4 s.
   - Fase 2: `doublePulse`; pulso A de 13 balas y pulso B a +0,35 s con otras
     13 (total 26).
3. **Capa B - dirigidos y abanico** (lineas 156-172):
   - `aimed` de fase 1: 3 balas y `pendingAimed`; a +0,30 s suma 2 (total 5).
   - `fan` de fase 2: `count 13`, `gap 2` -> 9 balas, deja franja segura.
4. **Capa C - quistes y minions** (lineas 174-205):
   - `cysts` de fase 1: 4 quistes, `hatch = 1.8 s`.
   - `maxAlive = 4`: una segunda invocacion no acumula.
   - Al eclosionar: 4 quistes x 5 balas = 20 proyectiles.
   - `spawnMinions` respeta `maxAlive = 3`.
   - En fase 2, `kamikaze` aparece en flanco (`x = 70` o `W - 70`).
5. **Punto vulnerable** (lineas 207-240):
   - El nucleo central marca `weakHit = true` y aplica x1,75.
   - El cuerpo lateral aplica dano normal (10 de 10).
   - VIGIA no tiene canal secundario y conserva colision estandar.
6. **Limpieza y recital** (lineas 242-264):
   - Al morir se limpian `secondary`, `pendingAimed` y `bossCysts`.
   - Existe `VOZ DE LA COLMENA`; en recital se silencian `secondary` y
     `pendingAimed`.

Intenciones de diseno en `PLAN_REBALANCE_Y_DIFICULTADES.md:228`:

- Se conserva el **Panal de espera**.
- Se anaden 2 quistes mas por oleada y la eclosion pasa a **3,0 s** con aviso de
  contraccion.

**Deriva documental**: el arnes aprobado exige 4 quistes y `hatch = 1.8 s`; el
plan anterior habla de "2 quistes mas" y 3,0 s. El plan es anterior a la version
aprobada. No se debe cambiar 1,8 s a 3,0 s sin decision explicita del usuario:
seria reabrir un combate ya aprobado.

### 2.4 Reglas transversales documentadas

- **Economia**: maximo 2 injertos por jefe en el encuentro completo, con o sin
  buff ofensivo inicial, y para las seis naves contra COLMENA
  (`tools/qa-boss-economy.js:117-147`).
- **Dificultad como espacio, no vida** (`docs/CALIBRACION_DANMAKU.md:3-5`).
  Medicion aprobada: VIGIA pico 7 / cobertura 2 % / hueco 1056 px / denso 2,5 s /
  ttK 7,3 s; COLMENA 3 / 3 % / 1056 px / 1,7 s / 12,9 s; TALADRO 5 / 11 % /
  1056 px / 3,0 s / 15,5 s.
- **Avisos**: 0,48 s minimo para anunciar la forma; nucleo vulnerable visible en
  VIGIA, COLMENA y TALADRO (`docs/DECISIONES_EXPANSION.md:30`).
- **No solapamiento**: VIGIA usa `state.hazard` para que una calibracion de 5
  lineas con 2 disparos no coexista con un haz de carril
  (`PLAN_REBALANCE_Y_DIFICULTADES.md:334-337`). Los tres ataques de TALADRO no
  se solapan (`PLAN_SELLO_GUARDIANES_MUSICA.md:295`).
- **Sprites**: 56 celdas 64x64, cinco atlas WebP, un solo cargador y
  `drawUniversalAtlasCell`; no se crean imagenes por celda
  (`docs/SPRITE_ATLAS_CELL_MANIFEST.md:112-116`).
- **Canon**: VIGIA, COLMENA y TALADRO son Nodos 1-3; no se agregan jefes,
  dificultades, skins ni logros (`AGENTS.md`).

---

## 3. IDENTIDAD ESPERADA DE CADA JEFE

### 3.1 VIGIA - anticipacion y prediccion

Un centinela que estudia, apunta y predice el movimiento del jugador. Su
dificultad debe nacer de la lectura y la decision de movimiento, no de la
cantidad de proyectiles.

Comportamientos que la documentacion respalda:

- Ataques dirigidos con follow-up (`aimed` 3+2).
- Calibracion de rayos como firma, con lineas y aviso largo.
- Ventana de anticipacion (`lectura_windup` en `predict`).
- Prediccion en fase 2 (`predict`).
- Fan y blink como variacion, no como muro.
- Sin `ring` ni `minions` (el arnes lo prohibe explicitamente).

No esta documentado en una spec propia: la afirmacion "no depende de
invocaciones o anillos genericos" solo se puede verificar contra el arnes y el
codigo, no contra un documento de diseno.

### 3.2 COLMENA - capas, vulnerabilidades y presion

Organismo biomecanico compuesto por capas, puntos vulnerables y presion de
criaturas auxiliares.

Comportamientos que la documentacion respalda:

- Movimiento entre anclas (`hive_windows`) con permanencias y velocidades.
- Capa A: anillos completos en fase 1 y doble pulso en fase 2.
- Capa B: follow-up dirigido y abanico con franja segura.
- Capa C: quistes que eclosionan en minions y presion de flanco.
- Punto vulnerable central con multiplicador x1,75.
- Ventanas de vulnerabilidad y limpieza de fase.

La relacion exacta entre "capas" y "ventanas `hive_windows`" no esta escrita en
una spec; el arnes prueba el movimiento, los anillos, los quistes y el nucleo,
pero no define una ventana de vulnerabilidad separada. Eso queda para la
inspeccion de codigo de la Etapa B.

### 3.3 TALADRO - control de espacio y destruccion

Jefe que controla carriles mediante rayos, cicatrices termicas y escoria
destructible.

Comportamientos que la documentacion respalda:

- M1 `beam_scar`: haz que deja una cicatriz persistente y danina.
- M2 `slag_core`: rocas destructibles que se fragmentan en esquirlas.
- Cicatrices con un solo temporizador y una sola colision.
- Rocas como objetivos relevantes: 3/4 impactos normalizados, no una bala.
- Destruir una roca libera el carril; ignorarla lo llena de esquirlas.
- Fragmentacion a ~60 % de la altura, no en la zona inferior irrelevante.
- Rayos y cicatrices con la misma anchura para aviso, dibujo y dano.
- Control de carriles con corredor minimo de 110 px (158 px con dos cicatrices
  en 390 px).

---

## 4. MATRIZ DE REQUISITOS POR JEFE

Estado de todas las filas: **PENDIENTE DE VERIFICACION EN ETAPA B**. Esta etapa
solo acredita que el requisito esta documentado y cual es su fuente. No se
declara cumplimiento sin haber leido el codigo definitivo y ejecutado QA.

### 4.1 VIGIA

| ID | Requisito | Fuente | Verificacion prevista | Estado |
|---|---|---|---|---|
| V1 | `hp 960`, 2 fases, `size 0.95`, `maxHp 1277` en CONTENCION | `qa-vigia.js:99-108` | Leer `js/config.js` y ejecutar `qa-vigia` | PENDIENTE |
| V2 | Movimiento `sweep` con `reach 0.52` y `speed 0.42`, acotado a [340,940] en 1280 | `qa-vigia.js:106-129` | Simular 18 s y medir extremos | PENDIENTE |
| V3 | Sin `ring` ni `minions`; fase 1 `aimed/beam_calibration/fan/blink`; fase 2 `predict/beam_calibration/fan/blink` | `qa-vigia.js:110-116` | Leer `attacks` y ejecutar cada tipo | PENDIENTE |
| V4 | `aimed` 3 balas + follow-up 2 a 0,32 s | `qa-vigia.js:131-137` | Ejecutar y contar balas | PENDIENTE |
| V5 | Transicion al 50 % de vida, limpia proyectiles y cambia a fase 2 | `qa-vigia.js:140-149` | Danar y observar `phase`, `enemyBullets` | PENDIENTE |
| V6 | `predict` usa `lectura_windup` y dispara 3 balas tras ~0,5 s | `qa-vigia.js:152-159` | Ejecutar y leer `tellSpec` | PENDIENTE |
| V7 | `beam_calibration` de fase 2: 4 lineas y rotacion 0,32 | `qa-vigia.js:160-167` | Ejecutar y medir angulo | PENDIENTE |
| V8 | `EL JUICIO` y `LA SENTENCIA` una sola vez, sin reinicio al cambiar fase | `qa-vigia.js:169-194` | Instrumentar `showFarewell` | PENDIENTE |
| V9 | `VOZ DEL VIGIA` en recital y sin farewells | `qa-vigia.js:196-205` | `beginRecitalMovement` | PENDIENTE |
| V10 | Calibracion como firma: 5 lineas, 2 disparos, aviso 0,95 s, cada 7,5 s, tambien en apertura | `PLAN_REBALANCE...:227,343` | Leer config y medir 40 s | PENDIENTE |
| V11 | Avisos legibles y respuesta posible por movimiento; no es un jefe de "mas balas" | Brief del usuario; `PLAN_REBALANCE...:349-355` | Simulacion de trayectorias + prueba visual | PENDIENTE |
| V12 | `PARPADEO`: pupila cerrada 0,8 s sin proyectiles y abanico denso al abrir | `PLAN_REBALANCE...:227` | Buscar implementacion y medir | PENDIENTE |

### 4.2 COLMENA

| ID | Requisito | Fuente | Verificacion prevista | Estado |
|---|---|---|---|---|
| C1 | `size 1.08`; `hive_windows` con anclas [0.50,0.35,0.50,0.65]; `depth 0.12/0.14` | `qa-colmena.js:110-118` | Leer config y simular | PENDIENTE |
| C2 | Permanencia 2,6 s en centro; viaje a 0,35W a 155 px/s; rango [448,832] | `qa-colmena.js:119-129` | Simular 12 s y medir `x` | PENDIENTE |
| C3 | Capa A: anillo de 13 balas sin hueco en F1; doble pulso 13+13 a +0,35 s en F2 | `qa-colmena.js:131-154` | Ejecutar `secondary` y contar | PENDIENTE |
| C4 | Capa B: `aimed` 3+2 a +0,30 s en F1; `fan` 13 con gap 2 -> 9 en F2 | `qa-colmena.js:156-172` | Ejecutar y contar | PENDIENTE |
| C5 | Capa C: 4 quistes, `hatch 1.8 s`, 5 balas cada uno, `maxAlive 4`; minions `maxAlive`; kamikaze en flanco | `qa-colmena.js:174-205` | Ejecutar `cysts` y `minions` | PENDIENTE |
| C6 | Nucleo central x1,75; cuerpo normal; VIGIA sin `secondary` | `qa-colmena.js:207-240` | `hitTest` y `damage` | PENDIENTE |
| C7 | Limpieza al morir de `secondary`, `pendingAimed`, `bossCysts`; recital silencia canales | `qa-colmena.js:242-264` | Matar y ejecutar recital | PENDIENTE |
| C8 | Capas con funciones claras, minions con presion real y ventanas aprovechables | Brief del usuario; `PLAN_REBALANCE...:228` | Simulacion + lectura de codigo | PENDIENTE |
| C9 | Economia: maximo 2 injertos; seis naves viables | `qa-boss-economy.js:117-147` | Ejecutar arnes | PENDIENTE |
| C10 | Eclosion a 3,0 s y +2 quistes por oleada | `PLAN_REBALANCE...:228` | **Conflicto con C5 (1,8 s / 4 quistes)**; decidir con el usuario | BLOQUEADO |

### 4.3 TALADRO

| ID | Requisito | Fuente | Verificacion prevista | Estado |
|---|---|---|---|---|
| T1 | `hp 1900`, 2 fases, `move lane` con anclas 0,28/0,72 y hold 2,6 | `TALADRO_SPEC:29,178-180`; `REPORT:14` | Leer config y simular | PENDIENTE |
| T2 | M1: cicatriz 2,4 s, maximo 2, un temporizador, un impacto, reserva de franja | `TALADRO_SPEC:42-104` | `qa-taladro` 1-7 | PENDIENTE |
| T3 | Geometria unica aviso/franja/cicatriz/render; corredor >=110 px (>=158 en 390) | `TALADRO_SPEC:73-91`; `REPORT:33-73` | `qa-taladro` 5 | PENDIENTE |
| T4 | M2: 6/8 rocas, HP 3/4, 6/5 s, 4/6 esquirlas, cap 24, gracia 0,18 s | `TALADRO_SPEC:107-126` | `qa-taladro` 8-13 | PENDIENTE |
| T5 | Dano normalizado 1; perforante descuenta; siege no; dron 1; NOVA 1 por roca | `TALADRO_SPEC:127-146` | `qa-taladro` 9-10 | PENDIENTE |
| T6 | Rocas en grupos con hueco >=110 px, fuera del corredor y a >=80 px del jugador | `TALADRO_SPEC:148-155` | `qa-taladro` 20-28 | PENDIENTE |
| T7 | 12 sprites exactos, 64 px, sin estirar; esquirlas 28 px alineadas | `TALADRO_SPEC:157-224`; manifiesto | `qa-taladro` 17; `qa-sprite-atlases` | PENDIENTE |
| T8 | Fragmentacion a 0,60H +-0,015H; aviso critico 0,4 s; sin zona inferior irrelevante | `SESIONES:1247-1250` | `qa-taladro` 22-25 | PENDIENTE |
| T9 | Limpieza en spawn, fase, muerte, reset, rescate, recital y hazardReset | `TALADRO_SPEC:289-305` | `qa-taladro` 15 | PENDIENTE |
| T10 | Replay `cicatriz` -> `beam_scar` con `scarDuration 2.4` | `TALADRO_SPEC:307-311` | `qa-taladro` 16 | PENDIENTE |
| T11 | Economia intacta: maximo 2 injertos; seis naves viables | `qa-boss-economy.js`; `TALADRO_SPEC:228-285` | Ejecutar arnes | PENDIENTE |
| T12 | Identidad: control de carriles, rayos/cicatrices coherentes, escoria relevante | Brief del usuario; `DIRECCION_VISUAL...:79` | Simulacion + prueba visual | PENDIENTE |

### 4.4 Requisitos transversales

| ID | Requisito | Fuente | Verificacion prevista | Estado |
|---|---|---|---|---|
| X1 | Planificador descuenta todos los ataques, dispara el mas vencido, `minGap 0.35` | `PLAN_REBALANCE...:382` | Leer `update` y simular | PENDIENTE |
| X2 | Sin solapamiento injusto; `state.hazard` coordina franjas y carriles | `PLAN_REBALANCE...:334-337`; `TALADRO_SPEC:78-81` | Simulacion de ciclos completos | PENDIENTE |
| X3 | Los arneses devuelven exit != 0 ante fallo real | Encargo; `SESIONES:1264` | Sabotear una asercion y comprobar exit | PENDIENTE |
| X4 | 1280 y 390 px; independencia de FPS | Encargo; `TALADRO_SPEC:244-250` | Simulacion a 30/60/120 fps | PENDIENTE |
| X5 | Seis naves viables sin cambiar economia ni stats | Encargo; `qa-boss-economy` | Ejecutar y comparar | PENDIENTE |
| X6 | Diferenciacion: VIGIA lectura, COLMENA capas, TALADRO espacio | Encargo; `ESPIRAL_DESIGN_AUDIT:209-217` | Matriz de ataques y prueba visual | PENDIENTE |
| X7 | Limpieza de entidades y replay/causas de muerte | Encargo; `TALADRO_SPEC:289-311` | QA + inspeccion | PENDIENTE |
| X8 | No tocar `SAVE_VERSION`, canon ni HTML oficial | `AGENTS.md`; encargo | `git diff` y revision | PENDIENTE |

---

## 5. ESTADO REAL DE LOS PATRONES

**PENDIENTE ETAPA B.** No se declara nada sobre el codigo definitivo porque:

1. El agente de ESPIRAL sigue modificando `js/bosses.js`, `js/config.js`,
   `js/entities.js`, `js/interface.js` y `js/director.js` en `C:\dev\Kraken`.
2. El worktree de esta sesion esta limpio en `acd5440` y no contiene los
   redisenos; auditar ahi daria un falso negativo.
3. El encargo prohibe inspeccionar/corregir modulos compartidos mientras ESPIRAL
   siga en desarrollo.

Lo unico que se puede afirmar en esta etapa es que los arneses de aceptacion
existen y que los ultimos registros de `docs/SESIONES.md` reportan:

- `qa-vigia 5/5`, `qa-colmena 6/6`, `qa-taladro 29/29`, `qa-boss-economy 28/28`,
  `qa-sprite-atlases 11/11`, `check-all 4/4` en las fases 10.2, 11.1, 11.2,
  12.1, 12.3 y 12.4.
- Un fallo controlado de `qa-espiral` con `exit=1` al sabotear una asercion
  (lineas 1264, 1278), lo que sugiere que al menos ese arnes no es un falso
  positivo trivial.

Estos conteos son **historial**, no evidencia del estado definitivo. No se
reutilizan como verificacion de la Etapa B.

---

## 6. INCONGRUENCIAS ENCONTRADAS (DOCUMENTALES)

| ID | Hallazgo | Evidencia | Severidad | Accion |
|---|---|---|---|---|
| D1 | No existen `COLMENA_IMPLEMENTATION_SPEC.md`, `PATTERN_DESIGN_AUDIT.md` ni `PILOT_ENCOUNTER_DESIGN.md` | Busqueda por nombre en repo, worktrees y carpetas de usuario: 0 resultados | Media | Registrar ausencia; no inventar contenido. |
| D2 | No hay informes de implementacion de VIGIA ni COLMENA | `ESPIRAL_DESIGN_AUDIT.md:64-65`; inventario de `docs/` | Media | Usar arneses como aceptacion, no como diseno. |
| D3 | `ESPIRAL_DESIGN_AUDIT.md:42` dice que SESIONES es el historial de diseno de VIGIA/COLMENA, pero SESIONES no contiene ese diseno | Busqueda de `VIGIA/COLMENA` en `docs/SESIONES.md`: solo QA, audio, sprites y TALADRO/ESPIRAL | Media | Corregir la afirmacion en Etapa B o dejar constancia; no reescribir historia. |
| D4 | COLMENA: el plan pide eclosion 3,0 s y +2 quistes; el arnes aprobado exige 1,8 s y 4 quistes | `PLAN_REBALANCE...:228` vs `qa-colmena.js:174-191` | Alta (diseno) | **No cambiar sin aprobacion**. El combate actual esta aprobado; el plan es anterior. |
| D5 | TALADRO: el plan pide 9 rocas; la spec aprobada y el arnes usan 6/8 | `PLAN_REBALANCE...:229` vs `TALADRO_SPEC:113-114` | Media | La spec 11.1 es la fuente vigente; el plan queda como historico. |
| D6 | VIGIA: el plan dice 5 lineas y sin rotacion; el arnes de fase 2 exige 4 lineas y rotacion 0,32 | `PLAN_REBALANCE...:343` vs `qa-vigia.js:160-167` | Media | Verificar por fase en Etapa B; no asumir que el plan describe fase 2. |
| D7 | El worktree de sesion y el repo activo divergen | `eager-sailor` limpio en `acd5440`; `C:\dev\Kraken` con 34 entradas sin commitear | Alta (operativa) | Trabajar en `C:\dev\Kraken` solo tras confirmacion; no mezclar worktrees. |
| D8 | El encargo pide `qa-espiral.js` "cuando la otra intervencion haya terminado"; hoy existe pero su codigo puede cambiar | `C:\dev\Kraken\tools\qa-espiral.js` (23.205 bytes, 26/11 19:30) | Alta (operativa) | Ejecutarlo solo con ESPIRAL cerrado y `git status` estable. |
| D9 | Los conteos de QA de SESIONES son historicos y no cubren el estado con cambios de ESPIRAL | `SESIONES:1236-1287` | Media | Reejecutar todo en Etapa B; no reutilizar salidas. |

---

## 7. SEVERIDAD Y EVIDENCIA

- **Alta**: D4 (posible conflicto de diseno en COLMENA), D7 y D8 (riesgo de
  auditar un estado equivocado o pisar el trabajo de ESPIRAL).
- **Media**: D1, D2, D3, D5, D6, D9 (falta de especificacion o deriva
  documental).
- **Baja**: ninguna detectada en esta etapa; no se ha inspeccionado codigo.

Ninguna de estas incongruencias autoriza a cambiar patrones aprobados. Las
decisiones criativas (D4, D6) requieren aprobacion del usuario.

---

## 8. CORRECCIONES REALIZADAS

**Ninguna.** Esta etapa es solo documental. No se modifico codigo, configuracion,
sprites, economia, compilaciones ni `SAVE_VERSION`. El unico archivo nuevo es
este informe.

---

## 9. CORRECCIONES PENDIENTES (ETAPA B)

Solo se abordaran tras la confirmacion explicita de que ESPIRAL termino:

1. Registrar `git status`, `git diff --stat` y hashes de los archivos afectados.
2. Respaldar `js/bosses.js`, `js/config.js`, `js/entities.js`,
   `js/interface.js`, `js/director.js` y los arneses antes de tocar nada.
3. Leer el codigo definitivo y contrastar la matriz de la seccion 4.
4. Corregir solo defectos objetivos: geometria, avisos que no coinciden con el
   dano, temporizadores, colisiones, spawns incorrectos, limpieza incompleta,
   regresiones entre fases, incompatibilidades con naves y pruebas que permitan
   falsos positivos.
5. No reescribir patrones aprobados; no cambiar HP, velocidad ni cantidad de
   proyectiles como solucion automatica.
6. Ejecutar `qa-vigia`, `qa-colmena`, `qa-taladro`, `qa-espiral`,
   `qa-boss-economy`, `qa-sprite-atlases` y `check-all`, con codigos de salida
   reales.
7. Simular ciclos completos con semillas deterministas, perfiles de movimiento,
   1280/390 px y 30/60/120 fps; medir huecos, solapamientos, densidad y tiempos
   de reaccion.
8. Prueba visual con Playwright de ciclos completos y transiciones; no afirmar
   "divertido" ni "aprobado" desde una simulacion.
9. Completar este informe con las secciones 4-12 definitivas.

---

## 10. RESULTADOS DE SIMULACION

**PENDIENTE ETAPA B.** No se ejecuto ninguna simulacion en esta etapa para no
competir con el agente de ESPIRAL ni medir un estado intermedio.

Limitaciones que se declararan en la Etapa B:

- Una simulacion no modela reflejos, precision humana, fatiga ni lectura visual.
- No sustituye una partida real en telefono ni una campana completa.
- Los perfiles de movimiento son aproximaciones; no representan a todos los
  jugadores.
- La aprobacion final de la experiencia sigue siendo del usuario.

---

## 11. RESULTADOS DE QA

**PENDIENTE ETAPA B.** No se ejecutaron los arneses en esta etapa.

Comandos previstos (se pegaran salidas y exit reales):

```
node --check js/bosses.js
node --check js/config.js
node --check js/entities.js
node --check js/interface.js
node --check js/director.js
node tools/qa-vigia.js
node tools/qa-colmena.js
node tools/qa-taladro.js
node tools/qa-espiral.js
node tools/qa-boss-economy.js
node tools/qa-sprite-atlases.js
node tools/check-all.js
```

Criterio: un fallo real debe devolver exit != 0. Se probara saboteando una
asercion en un entorno controlado, sin dejar el sabotaje en el repositorio.

---

## 12. RIESGOS PARA LAS PRUEBAS MANUALES

1. **Estado movil del repositorio**: si se prueba antes de que ESPIRAL cierre,
   se medira una mezcla de dos intervenciones. Esperar confirmacion.
2. **Worktree equivocado**: el worktree de sesion no tiene los redisenos. Hay que
   trabajar en `C:\dev\Kraken` o actualizar el worktree, nunca en ambos a la vez.
3. **Documentacion insuficiente**: sin spec de VIGIA/COLMENA, una "correccion"
   puede romper una identidad que solo estaba en el criterio del usuario. Ante
   duda, preguntar.
4. **Deriva de planes antiguos**: `PLAN_REBALANCE_Y_DIFICULTADES.md` no es la
   verdad vigente. No reabrir COLMENA (1,8 s vs 3,0 s) ni TALADRO (6/8 vs 9
   rocas) sin aprobacion.
5. **Pantalla estrecha**: TALADRO cambia el ancho y el barrido real en 390 px;
   VIGIA y COLMENA no tienen la misma garantia documentada. Probar ambos anchos.
6. **Seis naves**: el equilibrio de TALADRO se midio con TTK analitico y sin
   mejoras del Taller. La prueba humana con TITAN y QUASAR es obligatoria.
7. **CERO y ABISMO**: no se ha jugado una campana completa con el codigo actual.
   Un jefe puede ser viable en CONTENCION y romperse en CERO/ABISMO.
8. **Economia**: el tope de 2 injertos esta probado, pero no se midio la
   sensacion de recompensa ni el ritmo de la incursion completa.
9. **FPS**: no se ha medido el coste de las cicatrices y esquirlas en equipos
   modestos; el presupuesto es teorico (<80 sprites/frame adicionales).
10. **Aprobacion**: el usuario aprobo los tres combates manualmente. Cualquier
    cambio de sensacion debe justificarse con evidencia objetiva y consultarse.

---

## 13. PARADA DE ETAPA A

La Etapa A termina aqui. No se inicia la Etapa B hasta que el usuario confirme
que el agente de ESPIRAL termino y dejo de modificar el repositorio.

Antes de reanudar, se repetira:

```
git status --porcelain=v1
git diff --stat
git log --oneline -5
```

Si el estado no es estable, no se toca nada.
