# AUDITORIA DANMAKU - JEFES PENDIENTES

Proyecto: Eco - Protocolo Kraken.
Rama auditada: `feature/danmaku-core` (worktree `C:\dev\Kraken`).
Fecha: 2026-12-23.
Alcance: auditoria documental de solo lectura. No se modifico ningun `.js`, `.html`
ni `.css`. El unico entregable es este documento y una entrada en
`docs/SESIONES.md`.

Metodo: lectura del codigo real (`js/danmaku-core.js`, `js/bosses.js`,
`js/entities.js`, `js/interface.js`, `js/director.js`, `js/config.js`,
`js/core.js`) y de los arneses de `tools/`. Los documentos historicos
(`docs/CALIBRACION_DANMAKU.md`, `docs/AUDITORIA_JEFES_LIBRE.md`,
`docs/CORE_BOSSES_PATTERN_AUDIT.md`) se usan como antecedente, no como verdad:
la verdad es el codigo. Las cifras de calibracion de
`docs/CALIBRACION_DANMAKU.md` son de una version anterior del motor y no se
verificaron en esta auditoria.

---

## 1. Resumen ejecutivo

`js/danmaku-core.js` (`NK.DanmakuCore`, `VERSION '1.0.0'`, lineas 488-505) ya
alimenta a **cuatro jefes principales** (VIGIA, ESPIRAL, GEMINIS, FORJA) y a
**ocho guardianes** (via `GUARDIAN_DM`). Los hooks viven en
`js/bosses.js:4502-4508` y el rush de desarrollo en
`js/director.js:45` (`queue: [1, 4, 6, 7]`).

Quedan **seis Nodos sin migrar**: COLMENA (2), TALADRO (3), CARRONERO (5),
CANCERBERO (8), ORACULO (9) y LEVIATAN (10). Siguen usando los patrones
heredados (`fireAimed`, `fireRing`, `fireSpiral`, `fireFan`, `fireBeam`,
`fireSlag`, `fireCysts`, `fireScentMark`, `firePlateWall`, `fireRoots`,
`fireTentacleClose`, `fireEdgeSweep`, `fireSignature`, etc. definidos a partir
de `js/bosses.js:2975`).

Hallazgos que mas pesan:

1. **El punto blanco de la nave miente sobre el hitbox.** El dibujo marca
   `hr * .28` (`js/interface.js:3953-3959`), pero la colision usa
   `b.r + hitRadiusFor(player) - 2` (`js/entities.js:2830`), es decir, el radio
   completo de la nave (13-19 px, reducido en FOCO a 0.55-0.85 segun la nave;
   `js/config.js:441-586`). El piloto lee un punto de ~3-5 px y muere con una
   caja ~3.6x mayor.
2. **Los anillos de COLMENA no tienen hueco.** Sus dos `ring` llevan
   `noGap: true` (`js/config.js:1408` y `:1415`), asi que el anillo es un muro
   circular completo, y el canal secundario dispara en paralelo al programador
   de avisos (`js/bosses.js:3051-3070`).
3. **El presupuesto de hazards cancela ataques en silencio.** Con dos franjas
   ya reclamadas, `fireBeam` sale sin disparar (`js/bosses.js:3216-3218`),
   `planBossBeam` devuelve `null` (`:3194-3204`), `fireRoots` abandona
   (`:3820-3822`) y la coreografia de carriles se reintenta (`:3291-3299`).
   Ningun arnes comprueba que el jefe siga atacando bajo hazard maximo.

---

## 2. Los seis jefes pendientes

Tabla de estado real. "Ancla" es la linea exacta del codigo que lo define hoy.
Prioridad: **P1** = siguiente sesion, **P2** = pronto, **P3** = puede esperar.

| Nodo / jefe | Estado actual (patrones reales) | Punto debil | Primitiva / idea en danmaku-core | Prioridad |
|---|---|---|---|---|
| **02 COLMENA** (hp 1300, 2 fases, modulo `drone`) | F1: ring `noGap` + aimed con followUp + cysts + signal erupcion + minions. F2: ring `noGap` de doble pulso + aimed 3+4 + fan 13 + cysts 5 + signal + minions en flanco + capsule 7 + roots (`js/config.js:1406-1423`). Canal secundario propio (`js/bosses.js:3051-3070`). Nucleo ootecario con geometria especial (`:1233-1239`). | Dos anillos sin hueco que se suman al ataque principal; eclipse de quiste a 1.8 s sin aviso visual dedicado; la capsula se abre en 7 fragmentos (`js/entities.js:2748-2771`). | `ring` con `gaps:[{angle,width}]` para panal; `telegraph` tipo `ring` en el eclipse del quiste y `pulse` en la senal; `curtain` para el enjambre. | **P1** |
| **03 TALADRO** (hp 1900, 2 fases, modulo `laser`) | F1: beam con sweep 210, cicatriz 2.4 s + aimed 3 + slag 6. F2: beam sweep -240 mas ancho + ring 10 + slag 8 + edge alterno (`js/config.js:1435-1446`). Tope de 2 cicatrices (`js/bosses.js:3216-3218`); fractura de rocas al 58-62 % de H, nunca alcanza la nave (`:3726`). | Haz + barrido de borde + esquirlas pueden solaparse; no tiene familia de atlas de proyectil (`BOSS_PROJECTILES`, `js/bosses.js:1256-1265`). | `telegraph` tipo `line` para el carril de perforacion; `fan`/`curtain` de baja densidad durante el haz; conservar cicatrices. | P2 |
| **05 CARRONERO** (hp 2580, 2 fases, modulo `magnet`) | F1: drain 500 + fan 13 + ring 14 + scent_mark. F2: homing 6 con eco a 1.1 s + fan 13 + missiles 3 + aimed 4 + scent (`js/config.js:1486-1500`). Ciclo del capacitor exclusivo (`js/bosses.js:4512+`). Marca de olor con 1.2 s de aviso (`:3759-3775`). | Homing + olor + abanico a la vez; el ciclo del capacitor es un guion largo que puede dominar el combate. | `aimedBurst` con `maxSpread` para la descarga del capacitor; `ring` con hueco; `telegraph` `line` para la succion. | P3 |
| **08 CANCERBERO** (hp 3800, 2 fases, modulo `homing`) | F1: homing 4 + missiles 3 + aimed 3 + scent + signal de misiles. F2: minions + missiles + homing 4 escalonado 2 oleadas + scent + signal + edge (`js/config.js:1560-1576`). | Perseguidores que dejan estela de particulas (`js/entities.js:2709`) y ocupan el aire junto a misiles y senal; borde al 18 % del ancho (`js/bosses.js:3960`). | `aimedBurst` acotado para misiles; `ring` de dos huecos; `telegraph` `line` para el rastro. | P2 |
| **09 ORACULO** (hp 4260, 2 fases, modulo `slow`) | F1: predict con lectura 0.5 s + ring 12 + calibracion predictiva 5 lineas x 2. F2: espiral + predict 6 + minions + calibracion 6 lineas x 2 + capsule predictiva 8 (`js/config.js:1587-1600`). Aviso de lectura (`js/bosses.js:393-399`); pieza rota alarga la lectura y quita 2 proyectiles (`:396`, `:413`). | Muchos disparos dirigidos con `lead` 0.55-0.75 mas calibracion; la prediccion no se dibuja en pantalla, solo el aviso de lectura. | `aimedBurst` con `tilt` derivado del `lead`; `ring` con hueco alineado a la prediccion; `telegraph` `pulse` que muestre el punto futuro. | P2 |
| **10 LEVIATAN** (hp 5660, **3 fases**, modulo `singularity`) | F1: aimed 4 + ring 12. F2: espiral + homing 4. F3: beam atPlayer + ring 18 + minions + tentacle_close + slag 9 (`js/config.js:1611-1627`). Firma con coreografia de carriles y secuencia segura (`js/bosses.js:3279-3313`). SILENCIO solo en ABISMO (`:3318-3341`). Memoria de muertes previas en fase 3 (`:3281`). | F1 y F2 son genericos y casi sin identidad; la identidad esta concentrada en F3. `tentacle_close` dura 2.5 s sin aviso propio (`:3923-3932`). | `spiral` con `speedScale` + `ring` con `gapCount` 3 en F3; `telegraph` `lane` para la coreografia (hoy solo hay banner); `curtain` en la fase de cierre abisal. | P2 (mayor alcance) |

Nota: TALADRO y ESPIRAL no tienen familia de atlas en `BOSS_PROJECTILES`
(`js/bosses.js:1256-1265`), asi que sus balas caen al atlas de combate generico
en `js/interface.js:3729-3748`.

---

## 3. Hallazgos transversales

### 3.1 Hitbox: lo dibujado no es lo que colisiona

- El radio de colision es `player.r` (13-19 px segun nave) multiplicado por
  `focusShrink` en FOCO (0.55-0.85; `js/config.js:441-586`,
  `js/entities.js:886-891`).
- La colision con bala resta 2 px: `rr = b.r + hitRadiusFor(player) - 2`
  (`js/entities.js:2830`).
- El punto blanco que se dibuja mide `hr * .28` (`js/interface.js:3953-3959`)
  y el aro de FOCO mide `hr` (`:3965`).
- El graze arranca en `player.r + b.r + ventana` con ventana 22 px (x1.5 en
  FOCO; `js/entities.js:2777-2782`). En FOCO la colision se encoge pero el
  graze se mide desde el radio grande: el margen entre "me rozas" y "me das"
  crece, lo cual es coherente, pero no se explica en pantalla.
- Recomendacion: decidir una unica fuente de hitbox y usarla en colision,
  graze y dibujo. Si se quiere conservar el punto pequeno como lectura, la
  colision debe usar ese radio; si se conserva la caja grande, el punto debe
  ser mas grande y explicarse en el tutorial.

### 3.2 Legibilidad

- Colores de bala por `tone` (`js/interface.js:3667`):
  tono 1 claro, 2 menta, 3 coral. El fondo cambia por Nodo
  (`js/config.js:189-218`), y en Nodos calidos (2, 3, 5, 7) el coral del peligro
  se acerca al ambar del fondo.
- El nucleo claro `b.core` solo lo ponen las balas del danmaku core
  (`js/bosses.js:1361-1383`, dibujo `js/interface.js:3709-3715`). Las balas de
  los seis jefes pendientes no lo tienen: son manchas sin punto de referencia.
- La niebla de glow se limita a 512 entradas fijas
  (`js/interface.js:239-251`); por encima de esa cifra las balas sobrantes
  pierden el halo sin aviso. Con `particleCap` reducido, `glowQuality` baja a
  0.5 (`:271-274`).
- Alto contraste existe como ajuste (`:399-400`, `:3675-3681`) pero es opcional.
- El tint ABISMO de la telegrafia se pasa al guardian
  (`js/interface.js:3773`) pero **no** al jefe (`:3776`). Si los seis jefes
  migran con pool de telegrafia, en ABISMO seguiran mostrando menta/coral
  normales salvo que se corrija esta llamada.

### 3.3 Movilidad y encajonamientos

- La zona jugable va de y=68 a H-26, con margen lateral 22
  (`js/entities.js:361-367`).
- El corredor minimo reservado es 110 px (`js/entities.js:3239`) y el ancho
  maximo de franja se calcula con `state.W` (`:3268-3269`). En una pantalla de
  390 px el corredor de 110 px es el 28 % del ancho.
- `plate_wall` reclama 2 de 3 carriles durante 3.5 s + 1.5 s de aviso
  (`js/bosses.js:3788-3798`). Simultaneamente, `roots` cierra uno
  (`:3805-3838`) y `edge` reclama el 18 % del ancho visible (`:3937-3981`). La
  suma puede dejar un solo corredor estrecho, y es justo cuando los ataques se
  descartan en silencio (ver hallazgo 3 del resumen).
- El dash limpia 116 px de radio y da 0.52 s de invulnerabilidad con 1.9 s de
  recarga (`js/entities.js:288-319`). Es la valvula de escape, pero su
  cooldown se descuenta con multiplicadores de reliquias y nave
  (`:285-286`): en manual conviene medir si el hueco entre dashes es suficiente
  para los ataques continuos (espiral de ORACULO, homing de CANCERBERO).

### 3.4 Juice y audio por BPM

- Cada jefe tiene su tema con BPM propio (`js/core.js:1026-1120`): VIGIA 96,
  COLMENA 158, TALADRO 142, ESPIRAL 144, CARRONERO 130, GEMINIS 148, FORJA 134,
  CANCERBERO 154, ORACULO 122, LEVIATAN 158.
- El SILENCIO de LEVIATAN cierra carriles cada `beat` de 0.9 s por defecto
  (`js/bosses.js:3318-3325`) y el latido de audio tambien va a 0.9 s
  (`js/core.js:1910-1912`). A 158 BPM un pulso son 0.38 s: los carriles no
  siguen el compas del tema. Si se quiere "leer el ritmo", el beat del silencio
  deberia derivarse del BPM del Nodo 10.
- Los disparos de jefe usan `sfxEnemyShoot` con prioridad 0
  (`js/config.js:113`) y un tope global de 10 voces
  (`js/config.js:91`, `js/core.js:1379-1405`). Con varias fuentes a la vez
  (anillo secundario + aimed + quistes + minions en COLMENA), las explosiones
  de prioridad 2 pueden robar las voces y dejar los disparos mudos.
- `microJuice` esta limitado a shake y hitstop <= 0.025
  (`js/danmaku-core.js:473-482`): no puede tapar una bala con un flash largo.
  Es una decision correcta que conviene mantener en los seis jefes.

---

## 4. Riesgos de rendimiento (PC modesto y movil)

1. **Sin pool de proyectiles enemigos.** `addBullet` hace `push` directo
   (`js/bosses.js:1271-1278`) y el bucle de `updateEnemyBullets` usa `splice`
   por bala al salir de pantalla, al impactar o al dividirse
   (`js/entities.js:2689-2848`). Cada `splice` mueve el resto del array; con
   cientos de balas y divisiones de capsulas se genera presion de GC.
2. **Sin tope duro de balas enemigas.** Solo existen purgas puntuales: dash
   (116 px), 200 de graze (`js/entities.js:2810-2822`) y reinicios de arena
   (`js/director.js:230`, `:556`, `:653`, `:706`, `:1259`). Un patron continuo
   (espiral + anillo + homing) puede crecer sin limite superior.
3. **Division multiplicativa.** Cada capsula puede abrir hasta 16 hijos
   (`js/entities.js:2748-2766`). COLMENA emite 2 capsulas x 7 y ORACULO 2 x 8
   (`js/config.js:1421`, `:1598`).
4. **Estela de perseguidores con particulas por frame.** `if (Math.random() <
   0.5) addParticle(...)` por bala homing y frame (`js/entities.js:2709`):
   CANCERBERO y CARRONERO pueden generar cientos de particulas por segundo
   contra un `particleCap` de 520 (`js/config.js:44`).
5. **Dibujo por bala.** Cada bala hace `save/restore`, calcula velocidad,
   encola glow, dibuja aro/atlas y a veces una estela extra
   (`js/interface.js:3665-3750`). En movil importa aunque el DPR este topado
   a 2 (`:2342`).
6. **La densidad no baja en pantallas estrechas.** `arenaDensity` se acota a
   `[1, 1.8]` (`js/core.js:15-20`): en 390 px la cuenta de anillo y abanico es
   la misma que a 960 px, comprimida en menos ancho
   (`js/bosses.js:3025`, `:3260-3263`).
7. **Mitigaciones existentes:** `particleCap` adaptativo que se reduce a la
   mitad si el frame medio supera 20 ms durante 60 frames
   (`js/interface.js:7574-7589`), cola de glow fija, y culling a ±40 px
   (`js/entities.js:2740`). Son buenas bases, pero no cubren el array de balas.

Sugerencia de menor riesgo: tope configurable de `enemyBullets` con reciclado
(swap-and-pop en vez de `splice`) y una estela de homing cada N frames, no
probabilistica por frame.

---

## 5. Roadmap de sesiones cortas (<= 200K de contexto)

Regla por sesion: un jefe, una rama, `node tools/qa-danmaku.js` +
`node tools/qa-combat-damage.js` + `node tools/check-all.js`, entrada en
`docs/SESIONES.md` y revision visual pendiente anotada. Sin Playwright salvo
que el usuario lo pida en esa sesion.

| Sesion | Alcance | Archivos previstos | Criterio de cierre |
|---|---|---|---|
| **S0 Transversal** | Unificar hitbox visual/colision, pasar tint ABISMO a la telegrafia de jefe (`js/interface.js:3776`) y poner tope/reciclado de balas enemigas. | `js/entities.js`, `js/interface.js`, `tools/qa-danmaku.js` | Punto dibujado == colision; `qa-danmaku` cubre el tope; `check-all` verde. |
| **S1 COLMENA (2)** | Migrar anillos con huecos de panal, telegrafia de eclipse de quiste y de senal, y capsula con abanico legible. | `js/bosses.js`, `tools/qa-colmena.js`, `tools/qa-danmaku.js` | `qa-colmena` y `qa-danmaku` verdes; sin `noGap` en fase 1. |
| **S2 TALADRO (3)** | Telegrafia `line` del carril de perforacion, cortina de baja densidad durante el haz, familia de atlas para sus balas. | `js/bosses.js`, `js/config.js`, `tools/qa-taladro.js` | 29 pruebas de `qa-taladro` verdes; haz y borde sin solaparse. |
| **S3 CARRONERO (5)** | `aimedBurst` acotado para la descarga del capacitor y hueco en el anillo; aviso de succion. | `js/bosses.js`, `tools/qa-carronero.js` | Ciclo del capacitor intacto; 20 pruebas verdes. |
| **S4 CANCERBERO (8)** | Perseguidores legibles (estela reducida), misiles con `aimedBurst`, dos huecos en anillo, telegrafia del rastro. | `js/bosses.js`, `tools/qa-pattern-identity.js`, `tools/qa-danmaku.js` | Nuevo bloque en `qa-danmaku`; sin bajar la presion de homing a cero. |
| **S5 ORACULO (9)** | Mostrar la prediccion (telegraph `pulse` en el punto futuro), anillo con hueco alineado, calibracion predictiva acotada. | `js/bosses.js`, `tools/qa-danmaku.js` | Prediccion dibujada == punto de disparo; pieza rota reduce 2 y alarga lectura. |
| **S6 LEVIATAN F1-F2** | Dar identidad a las fases 1-2 (espiral con `speedScale`, anillo con hueco movil, cortina) sin tocar F3. | `js/bosses.js`, `tools/qa-danmaku.js` | F1/F2 distintas entre si y de la fase 3. |
| **S7 LEVIATAN F3 + SILENCIO** | Anillo de 3 huecos, telegrafia `lane` de la coreografia, beat del SILENCIO derivado del BPM, tentaculo con aviso. | `js/bosses.js`, `js/core.js`, `tools/qa-abyss.js`, `tools/qa-danmaku.js` | SILENCIO sigue cerrando 2 carriles y rotando el seguro; `qa-abyss` verde. |
| **S8 Cierre** | Regresion completa, campanas simuladas, docs y build autonomo. | `tools/check-all.js`, `docs/`, `dist/` | `check-all` verde + `npm --prefix server test` si aplica. |

Dependencia: S1-S7 se benefician de S0; S6 y S7 deben ir juntas o en la misma rama
porque comparten estado de fase.

---

## 6. Lo que queda pendiente de validacion manual

- Los seis jefes en normal y en ABISMO en navegador real (no hay prueba manual
  registrada; `docs/AUDITORIA_JEFES_LIBRE.md` ya marcaba "NO HECHA" para todos).
- Diferencia percibida entre el punto blanco y el hitbox real.
- Legibilidad de las balas sin `core` sobre los fondos calidos de los Nodos
  2, 3, 5, 7 y 8.
- Comportamiento del SILENCIO con el audio apagado (el anillo del HUD es la
  unica senal de ritmo).
- Rendimiento en movil bajo el peor caso de COLMENA y ORACULO.

## 7. Cobertura de QA actual (referencia)

- `tools/qa-danmaku.js`: 20 pruebas (primitivas, telegrafia, paletas,
  VIGIA/GEMINIS/FORJA/ESPIRAL).
- `tools/qa-colmena.js`: 6 pruebas. `tools/qa-taladro.js`: 29.
  `tools/qa-carronero.js`: 20. `tools/qa-vigia.js` y `tools/qa-espiral.js`
  existen; no hay arnes dedicado propio para GEMINIS, FORJA, CANCERBERO,
  ORACULO ni LEVIATAN (GEMINIS y FORJA se cubren en `qa-danmaku`).
- `tools/qa-pattern-identity.js`: cubre integracion de COLMENA, TALADRO,
  CANCERBERO y ORACULO a nivel de configuracion (bloque I-L) y la ejecucion de
  edge/roots/haz que se estrecha/parpadeo.
- `tools/qa-pressure.js`: presion de enemigos normales y guardianes, no de jefes.
- `tools/qa-campaign.js`: campanas de 10 Nodos a nivel de director; derrota a
  los jefes con `onBossDefeated`, no juega sus patrones.
- `tools/calibracion.js`: mide ocupacion por celda, pero se ejecuta dentro del
  juego; no corre en `check-all`.
- `tools/check-all.js` encadena la bateria y `qa-refs`; `qa-danmaku.js` figura
  en su lista.
