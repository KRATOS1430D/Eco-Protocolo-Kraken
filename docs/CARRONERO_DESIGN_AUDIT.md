AUDITORIA TECNICA Y DE DISENO DE CARRONERO (NODO 5)
====================================================

Fecha: 2026-11-27. Repositorio: C:\dev\Kraken. Rama: feature/colmena-redesign.
Fase exclusivamente de investigacion y diseno: NO se modifico codigo,
configuracion, sprites, atlas, economia, compilaciones ni otros jefes. Sin
commits ni push. No se generaron sprites.

Las afirmaciones sobre codigo llevan referencia archivo:linea. Lo que solo se
puede saber jugando se marca [HIPOTESIS - requiere prueba manual].

---

## 1. RESUMEN EJECUTIVO

CARRONERO tiene una identidad escrita en el lore ("campo tractor que arranca
mejoras del casco y las devuelve al enjambre", `js/config.js:1306-1311`) que
NO esta implementada. El campo tractor solo mueve mejoras sueltas hacia el jefe
y las borra (`js/entities.js:2049-2064`), sin contador de carga, sin sobrecarga
y sin devolucion. Tampoco quita mejoras al jugador: `startDrain` unicamente
pone un temporizador y un radio (`js/bosses.js:1465-1469`).

El nombre interno de la mecanica M5 `magnet_overcharge` no aparece como estado
en ningun modulo; la busqueda de `drain` solo encuentra timers, radio, dibujo
de dos circulos y la atraccion de powerups (`js/bosses.js:1465-1468`,
`js/bosses.js:2474-2490`, `js/interface.js:1890-1896`). Por tanto hoy es
"magnet sin overcharge".

Ademas hay tres defectos demostrables: el telegrafo dibuja un radio de
0,28-0,36 * min(W,H) mientras el efecto real usa 500 px
(`js/interface.js:1890-1896` contra `js/config.js:1316`); la marca de olor al
impactar concede 0,85 s de invulnerabilidad y 10 de chatarra en vez de dano
(`js/entities.js:2618-2626`); y el efecto del punto debil ("un misil menos",
`js/bosses.js:267`) no reduce la salva real porque la escala de DANMAKU ya
habia bajado 6 a 5 misiles (`js/bosses.js:1271-1274`, `js/config.js:502`).

Recomendacion: rehacer M5 como un **capacitor de chatarra con decision de
codicia**: el jugador decide si recoge una mejora o la deja caer en el campo;
el jefe almacena hasta tres piezas y las devuelve en una lluvia corta y
telegrafiada; romper el ANILLO MAGNETICO expuesto descarga el capacitor en
mejoras recuperables. Es una mecanica activa, visible en segundos, distinta de
VIGIA, COLMENA, TALADRO y ESPIRAL, y no exige mas vida ni mas balas.

---

## 2. DOCUMENTACION ENCONTRADA Y FALTANTE

### Encontrada y consultada

- `docs/ESPIRAL_DESIGN_AUDIT.md`: contiene la unica matriz M1-M14 disponible
  (`docs/ESPIRAL_DESIGN_AUDIT.md:221-241`) y la lista de documentos faltantes
  (`docs/ESPIRAL_DESIGN_AUDIT.md:53-67`).
- `docs/SPRITE_ATLAS_CELL_MANIFEST.md`: 56 celdas, familias A-J y consumidores
  propuestos (`docs/SPRITE_ATLAS_CELL_MANIFEST.md:1-19`).
- `docs/DIRECCION_VISUAL_Y_BESTIARIO.md:59`: el bestiario dice que CARRONERO
  absorbe chatarra y devuelve una lluvia corta. Es la intencion de diseno mas
  cercana a M5.
- `docs/CALIBRACION_DANMAKU.md:38-53`: antes de la calibracion el abanico de
  CARRONERO cerraba el corredor y el perseguidor sostenia presion; despues
  CARRONERO quedo con pico 5, cobertura 4 %, hueco 1056 px y ttK 21,0 s.
- `docs/PLAN_REBALANCE_Y_DIFICULTADES.md:231`: misiles como arma principal,
  segunda salva 1,1 s despues y variante rapida heredada por CANCERBERO.
- `docs/PLAN_AUDIO_TEMAS_DESCARGA.md:114`: Nodo 5, motivo entrecortado que se
  repite y devuelve.
- `docs/PLAN_SELLO_GUARDIANES_MUSICA.md:301`: propuesta de misiles rapidos.
- `docs/PLAN_REBALANCE_Y_DIFICULTADES.md:428`: CARRONERO queda asociado a
  misiles en el resumen de firmas.
- `docs/SESIONES.md`: historial de implementacion y cambios de otros Nodos;
  no contiene un informe de CARRONERO.
- `docs/ROADMAP_V3_1.md`: no menciona CARRONERO (busqueda sin coincidencias).

### Solicitada y NO encontrada (verificado con Test-Path)

MISSING docs/COMBAT_MECHANICS_CATALOG.md
MISSING docs/COMBAT_MECHANICS_ROSTER_MAP.md
MISSING docs/COMBAT_MECHANICS_ROADMAP.md
MISSING docs/CARRONERO_IMPLEMENTATION_REPORT.md
MISSING docs/SPRITE_ASSET_INVENTORY.md
MISSING docs/SPRITE_LIBRARY_ARCHITECTURE.md
MISSING docs/SPRITE_ROSTER_MAPPING.md
MISSING docs/SPRITE_GENERATION_ROADMAP.md

No existe un catalogo M1-M14 original ni un mapa de asignacion prevista. La
matriz de la seccion 7 se construye solo con codigo real y celdas del
manifiesto. No se reconstruyeron esos documentos.

---

## 3. ESTADO TECNICO ACTUAL

- Definicion: id 5, nombre CARRONERO, sigilo V, forma `scavenger`,
  `hp: 2580`, dos fases, modulo `magnet` (`js/config.js:1305-1312`).
- Vida efectiva al invocar: `def.hp * 1.4 * diff.bossHp * (1 + (cycle-1)*0.18)`
  (`js/bosses.js:788-803`); la dificultad tambien escala velocidad de balas
  (`js/bosses.js:1115-1121`).
- Movimiento: `pattern: 'hunt'`, `reach: 1`, `speed: 0.65`, `vertical: 8`,
  `depth: 'avance'`, `depthAmount: 0.2`, `depthSpeed: 0.34`
  (`js/config.js:1313`). El patron `hunt` persigue `player.x + vx*0.2` con
  `follow = 2.6` (`js/bosses.js:2273-2277`) y el avance sube y baja en ciclo
  de ~2,9 s (`js/bosses.js:2289-2296`). Es el unico jefe con este patron
  compartido con CANCERBERO (`intercept`).
- Ataque de firma: `fireSignature` para id 5 lanza `startDrain({radius:500})`
  y un `ring` de 12 balas (`js/bosses.js:1983-1985`).Se dispara 2,6 s tras
  invocation en fase 1 y 2,4 s en fase 2 (`js/bosses.js:948`), y luego cada
  `max(7.2, 11 - nodeIndex*0.30)` = 9,5 s para el Nodo 5
  (`js/bosses.js:2413-2421`).
- Despedidas: 50 % y 25 % de vida con patrones de abanico, homing y aimed
  (`js/config.js:914-925`); no incluyen campo tractor.
- Punto debil: ANILLO MAGNETICO, centro, radio 0,18, 4 impactos, efecto
  "Succion mas corta y un misil menos" (`js/bosses.js:267`). Al romperse,
  `startDrain` pasa de 2,5 s a 1,25 s y de radio 500 a 350
  (`js/bosses.js:1465-1469`).
- Economia: al caer da `1000 + id*500` puntos y `BOSS_SCRAP[5] = 145`
  (`js/director.js:701-702`, `js/config.js:1464`); desbloquea el plano IMAN
  (`js/config.js:581-584`, `js/director.js:733-735`); en recitados,
  `RASTRO DEL CARRONERO` reparte 4400 (`js/config.js:1058`).
- Replay: muerte por misil se repite como `homing` de 3 balas
  (`js/bosses.js:376-377`); muerte por proyectil como `aimed`
  (`js/bosses.js:378-379`); el resto cae en `ring` por defecto
  (`js/bosses.js:394-395`). No hay caso especifico para `scent_mark`.
- Limpieza: `bossHooks` se vacia al invocar, cambiar de fase y morir
  (`js/bosses.js:984`, `js/director.js:180,505,1068`);
  `pendingMissiles` se inicializa y se cancela en transicion
  (`js/bosses.js:843,1562`).
- Seis naves: no hay arnes especifico de CARRONERO; `qa-boss-economy.js:7`
  solo comprueba que tiene dos fases. Las velocidades de las naves van de
  385 (QUASAR) a 580 (ESPECTRO) (`js/config.js:332,357,381,405,429,453`).

---

## 4. INVENTARIO DE ATAQUES

Los intervalos reales son `interval * 0.88` y el repressure deja los demas
patrones listos en 0,9 s (`js/bosses.js:16,18,2446-2450`).

| Fase | Ataque | Config | Intervalo real | Codigo | Lectura |
|---|---|---|---|---|---|
| 1 | `drain` | delay 1,6, radio 500 (`js/config.js:1316`) | 4,40 s | `startDrain` (`js/bosses.js:1465-1469`) | 2,5 s de atraccion; mueve al jugador 72 px/s en X y 34 px/s en Y hacia el jefe (`js/bosses.js:2474-2486`) |
| 1 | `fan` | 13 balas, gap 2, shift 3, vel 240 (`js/config.js:1317`) | 5,72 s | `fireFan` (`js/bosses.js:1365-1383`) | franja que se desplaza 3 huecos por salva |
| 1 | `ring` | 10 balas, vel 200 (`js/config.js:1318`) | 2,82 s | `fireRing` (`js/bosses.js:1209-1226`) | hueco de 0,34 rad apuntando al jugador |
| 1 | `scent_mark` | delay 4,0, intervalo 10 (`js/config.js:1319`) | 8,80 s | `fireScentMark` (`js/bosses.js:1749-1765`) | gancho con 1,2 s de aviso que viaja a la posicion recordada |
| 2 | `homing` | 6 balas, vel 210, homing 3,2, eco 1,1 (`js/config.js:1322`) | 3,70 s | `fireHoming` (`js/bosses.js:1268-1298`) | 5 balas reales por DANMAKU, mas una segunda salva 1,1 s despues (`js/bosses.js:2387-2395`) |
| 2 | `fan` | 13 balas, vel 250 (`js/config.js:1323`) | 6,16 s | `fireFan` | misma franja movil |
| 2 | `missiles` | 3 balas, vel 240, spread 0,24 (`js/config.js:1324`) | 5,28 s | `fireMissiles` (`js/bosses.js:1471-1490`) | abanico rapido sin seguimiento |
| 2 | `aimed` | 4 balas, vel 252, intervalo 1,8 (`js/config.js:1325`) | 1,58 s | `fireAimed` (`js/bosses.js:1171-1190`) | presion constante desde dos bocas |
| 2 | `scent_mark` | delay 3,5, intervalo 9 (`js/config.js:1326`) | 7,92 s | `fireScentMark` | igual que fase 1 |
| condicional | `archivo` | no declarado en el boss | 3,6 s inicial, 11 s | `armArchivo` (`js/bosses.js:453-477`) | se anade si hay `witnessLog`; no se desactivo para id 5 |

Avisos minimos: `homing` y `missiles` 0,60 s, `scent_mark` 1,20 s, resto
0,55 s por defecto (`js/bosses.js:21-32,2457-2458`).

---

## 5. ANALISIS DE FASES

Fase 1 combina campo tractor, abanico movil, anillo con hueco y marca de olor.
Fase 2 sustituye campo tractor y anillo por homing con eco, misiles rapidos y
aimed frecuente (`js/config.js:1315-1327`). El movimiento, la forma, el punto
debil y la paleta no cambian entre fases (`js/config.js:1306-1313`,
`js/bosses.js:267`). El campo tractor regresa como firma cada 9,5 s
(`js/bosses.js:1983-1985,2413-2421`), por lo que no desaparece del todo, pero
su presencia es irregular.

Consecuencia: la evolution se siente como "mas tipos de proyectil", no como
una transformacion de laidea del jefe. La calibracion actual lo deja con
ttK 21,0 s, por encima de los Nodos 1-4 (`docs/CALIBRACION_DANMAKU.md:47-58`).

---

## 6. PROBLEMAS COMPROBADOS

1. **El lore promete robar mejoras y el codigo no lo hace.** El texto dice que
   arranca mejoras del casco (`js/config.js:1308`), pero `startDrain` solo
   escribe `drainTimer` y `drainRadius` (`js/bosses.js:1465-1469`) y
   `pullPowerups` solo mueve y elimina powerups sueltos
   (`js/entities.js:2049-2064`). No hay ninguna referencia a `buffs` cerca de
   `drain` en todo `js/`.
2. **No existe sobrecarga.** No hay variable de carga, limite ni gasto. M5 es
   hoy solo atraccion.
3. **El telegrafo miente sobre el alcance.** El dibujo usa
   `min(W,H) * (0,28 + pulso*0,08)` (`js/interface.js:1890-1896`), unos 201-259
   px a 720 de alto, mientras el efecto real usa 500 px
   (`js/config.js:1316`, `js/bosses.js:2476-2485`). La atraccion empieza fuera
   del circulo visible.
4. **La marca de olor premia el impacto.** Al colisionar concede 0,85 s de
   invulnerabilidad, empuja al jugador, retrasa la evasion 1,5 s y suma 10 de
   chatarra (`js/entities.js:2618-2626`); no llama a `damagePlayer`.
5. **El punto debil no cumple su efecto declarado.** Con 6 balas declaradas y
   `homingCount = 0,8`, la salva normal es `round(6*0,8) = 5`; rota la pieza
   da `max(1, 6-1) = 5` (`js/bosses.js:1271-1274`, `js/config.js:502`). No hay
   "un misil menos" respecto de la salva real.
6. **El campo tractor desaparece de la rotacion de fase 2** y solo vuelve como
   firma (`js/config.js:1321-1327`, `js/bosses.js:1983-1985`).
7. **El punto debil carece de ventana**: es alcanzable en cualquier momento
   hasta que se rompe (`js/bosses.js:267,1119-1125`), sin decision de timing.

### Hipotesis que requieren prueba manual

- [HIPOTESIS] El hueco del `ring` siempre apunta al jugador en el momento de
  emision (`js/bosses.js:1216-1225`): quedarse quieto podria volverlo un
  patron gratuito.
- [HIPOTESIS] La atraccion de 72 px/s es pequena frente a VEGA 500 o
  ESPECTRO 580, pero relevante para QUASAR 385
  (`js/bosses.js:2482`, `js/config.js:332,381,429`).
- [HIPOTESIS] La combinacion de aimed cada 1,58 s con homing con eco puede
  dejar poco espacio para acercarse al punto debil con TITAN
  (`js/config.js:1322,1325`, `js/config.js:360`).

---

## 7. MATRIZ DE COMPATIBILIDAD M1-M14

La matriz usa como referencia los nombres de `docs/ESPIRAL_DESIGN_AUDIT.md:226-241`.

| ID | Mecanica | Compatibilidad con CARRONERO | Evidencia | Riesgo |
|---|---|---|---|---|
| M1 | `beam_scar` | Baja | Es identidad de TALADRO (`js/bosses.js:1048-1090`) | Duplicidad |
| M2 | `slag_core` | Baja | Es identidad de TALADRO (`js/bosses.js:1430-1475`) | Duplicidad |
| M3 | `core_interrupt` | Alta | ANILLO MAGNETICO ya existe con 4 impactos (`js/bosses.js:267`) | Debe tener ventana, no ser generic |
| M4 | `spiral_shear` | Baja | Es identidad de ESPIRAL (FASE 12.5) | Roba identidad |
| M5 | `magnet_overcharge` | Alta, requiere rework | Nombre del modulo y campo tractor (`js/config.js:1311`, `js/bosses.js:1465`) | Hoy es solo atraccion; debe evitar ataque radial generico |
| M6 | `twin_link` | Baja | Es identidad de GEMINIS (`twinOffsets`, `js/bosses.js:1158`) | Duplicidad |
| M7 | `forge_plates` | Baja-media | Celdas B de `forge_plate_*` (`docs/SPRITE_ATLAS_CELL_MANIFEST.md:35-38`) | Se parece a FORJA |
| M8 | `mirror_echo_shot` | Baja | Pertenece al modo espejo (`js/bosses.js:407`) | Confunde lectura |
| M9 | `pack_flank` | Baja | `spawnMinions` es de COLMENA (`js/bosses.js:1455-1460`) | Duplicidad |
| M10 | `split_orb` | Media | Celdas E (`docs/SPRITE_ATLAS_CELL_MANIFEST.md:65-68`) | Puede parecerse a esquirlas de TALADRO |
| M11 | `moving_corridor` | Baja | Es identidad de ESPIRAL (FASE 12.5) | Duplicidad |
| M12 | `shield_relay` | Media-alta | Celdas H `hex_shield_*` sin consumidor (`docs/SPRITE_ATLAS_CELL_MANIFEST.md:92-95`) | Riesgo de parecerse a placas de FORJA |
| M13 | `habit_counter` | Media | Sistema global (`js/bosses.js:2461-2467`) | Duplica presion de ABISMO |
| M14 | `overheat_vent` | Baja | Termica de TALADRO/FORJA (`thermal_scar_*`, `forge_plate_*`) | Duplicidad |

Conclusion: M5 es la unica mecanica que justifica el nombre del Nodo. Debe
combinarse con M3 (punto debil ya presente) y, como mucho, con celdas de M10 o
M12 para el lenguaje visual. No conviene importar M1, M2, M4, M6, M9 ni M11.

---

## 8. TRES PROPUESTAS DE REDESENO

### Propuesta A - CAPACITOR DE CHATARRA (M5 reforzado con M3) [RECOMENDADA]

1. Identidad: el reciclador que decide cuando devolver lo que se le entrega.
2. Que hace: el campo tractor atrae mejoras sueltas; cada una absorbida suma
   una pieza a un capacitor visible de 0 a 3. Al llegar a 3, dispara una
   descarga corta y dirigida hacia la ultima posicion leida del jugador.
3. Que ve el jugador: un anillo de segmentos alrededor del nucleo que se
   enciende pieza a pieza; flecha desde la boca hacia el objetivo antes de la
   descarga; las mejoras dentro del campo brillan con el color del jefe.
4. Que debe aprender: recoger una mejora le quita una pieza al jefe; dejarla
   caer alimenta la descarga pero deja una ventana para romper el nucleo.
5. Decisiones: coger el powerup ahora o dejarlo para provocar una descarga
   telegrafiada que se pueda castigar; alternar entre permitir carga y romper
   el anillo.
6. Si se equivoca: recibe la lluvia de chatarra, o rompe el anillo en el
   momento equivocado y pierde la oportunidad de dano.
7. Fase 1: capacitor de 0 a 2 piezas, descarga de 7 balas en abanico estrecho,
   aviso de 1,2 s, sin privar de mejoras al jugador sin aviso.
8. Fase 2: 3 piezas, descarga con una segunda rafaga 1,1 s despues (ya existe
   el patron `echoSalvo`, `js/bosses.js:1293-1297`) y el anillo tarda mas en
   rearmarse; no se aumenta el numero de balas base.
9. Ataques conservados: `fan` movil, `ring` con hueco, `scent_mark` corregido
   como amenaza real, homing con eco y misiles rapidos.
10. Ataques sustituidos: el `drain` pasivo se convierte en capacitor con
    gasto; el `aimed` de fase 2 baja de frecuencia para dejar la ventana.
11. Mecanicas necesarias: M5 reescrito y M3 con ventana de exposicion ligada
    al numero de piezas. Sin M1, M2, M4, M6, M9 ni M11.
12. Sprites reutilizables: `core_interrupt_closed/opening/exposed/broken`
    (`docs/SPRITE_ATLAS_CELL_MANIFEST.md:88-91`), `needle_bolt_*`,
    `hunter_missile_*`, `scent_ember_shot`
    (`docs/SPRITE_ATLAS_CELL_MANIFEST.md:73-80`), `target_reticle_warn`
    (`docs/SPRITE_ATLAS_CELL_MANIFEST.md:103`), `ui-weakpoint-reticle.webp`.
13. Riesgos: acoplar `pullPowerups` con estado del jefe sin tocar la economia;
    que el jugador con IMAN (`js/config.js:581-584`) pueda vaciar el capacitor
    sin riesgo; que la descarga se parezca a un `ring` generico. Mitigacion:
    descarga direccional con hueco movil y tope de tres piezas.

### Propuesta B - PLACAS DE RECICLAJE (M12 con M3)

1. Identidad: el jefe suelda lo que recoge como armadura temporal.
2. Que hace: 3 placas hexagonales orbitan el nucleo; cada placa bloquea un
   disparo y, al romperse, suelta una cortina corta hacia el lado donde estaba.
3. Que ve el jugador: hexagonos visibles, uno de ellos parpadea antes de
   soltar la cortina; el centro queda descubierto solo mientras una placa se
   recompone.
4. Que debe aprender: no toda placa conviene romper; el lado libre cambia.
5. Decisiones: elegir que placa abrir para crear carril de tiro sin quedar en
   la cortina de la placa rota.
6. Si se equivoca: la cortina entra en la trayectoria y el carril se cierra.
7. Fase 1: dos placas, rotacion lenta, una cortina por placa rota.
8. Fase 2: tres placas, una se recompone automaticamente tras 6 s; el nucleo abre solo
   entre recomposiciones.
9. Ataques conservados: `fan`, `ring`, misiles rapidos.
10. Ataques sustituidos: `drain` se convierte en generador de placas; se
    retira `aimed` frecuente.
11. Mecanicas necesarias: M12 con M3; celdas H ya existen.
12. Sprites: `hex_shield_dormant/active/impact/shattered`
    (`docs/SPRITE_ATLAS_CELL_MANIFEST.md:92-95`).
13. Riesgos: se parece a FORJA por placas y a GEMINIS por nucleos; la
    armadura puede volver al jefe demasiado resistente. Requiere control
    estricto de `damage` y de tiempo de recomposicion.

### Propuesta C - DEVOLUCION DE DISPAROS (M10 con M5)

1. Identidad: el jefe devuelve exactamente lo que le lanzas.
2. Que hace: cada N proyectiles del jugador absorbidos por el campo se
   convierten en un orbe que parte dividido en tres hacia el origen del tiro.
3. Que ve el jugador: orbes con el color del jugador dentro del campo; una
   marca en el suelo senala de donde vinieron.
4. Que debe aprender: disparar sin control alimenta la propia amenaza.
5. Decisiones: dejar de disparar durante la ventana de absorcion o cambiar
   de angulo para que la devolucion no apunte al carril seguro.
6. Si se equivoca: recibe sus propios fragmentos desviados.
7. Fase 1: absorcion de 4 disparos, un orbe dividido en tres.
8. Fase 2: 6 disparos, dos orbes, division segunda; tope para no saturar.
9. Ataques conservados: `fan` movil y `scent_mark`; se retira `drain` pasivo.
10. Ataques sustituidos: `homing` y `aimed` por la devolucion.
11. Mecanicas necesarias: M10 con M5; requiere veto de absorcion mientras
    el punto debil esta expuesto.
12. Sprites: `split_orb_base/charge/plus/cross`
    (`docs/SPRITE_ATLAS_CELL_MANIFEST.md:65-68`), `shard_*`.
13. Riesgos: pedir al jugador que no dispare puede sentirse antinatural;
    conversacion contradictoria con seis naves de cadencias muy distintas
    (`js/config.js:333,358,382,406,430,454`). Necesita prueba manual temprana.

---

## 9. COMPARACION Y RECOMENDACION

| Criterio | A Capacitor | B Placas | C Devolucion |
|---|---|---|---|
| Identidad en los primeros segundos | Alta: anillo de carga visible | Media: hexagonos | Media alta: orbes propios |
| Decision real | Codiciapowerup vs castigo | Elegir placa | Dejar de disparar |
| Riesgo y recompensa | Claros | Claros | Claros pero incomodos |
| Evolucion de fase | Misma mecanica, mas piezas | Recomposicion | Mas orbes, tope |
| Diferenciacion | Alta | Media (FORJA/GEMINIS) | Alta |
| Riesgo tecnico | Medio | Medio alto | Alto |
| Riesgo de balance | Medio | Alto | Alto |

Se recomienda la **Propuesta A**. Es la unica que convierte el texto del
propio jefe (`js/config.js:1308`) en una decision del jugador, usa el punto
debil ya declarado (`js/bosses.js:267`) y mantiene la lectura de "lluvia
corta" de `docs/DIRECCION_VISUAL_Y_BESTIARIO.md:59`. No aumenta vida,
velocidad ni cantidad de proyectiles: cambia *cuando* y *por que* salen.

---

## 10. SECUENCIA DE COMBATE (35 s, propuesta A)

0-3 s: CARRONERO entra avanzando desde el fondo y persiguiendo tu X
(`js/bosses.js:2273-2296`). Ves dos circulos discontinuos alrededor del nucleo
y tres huecos apagados. Dos mejoras quedan en el suelo, una a cada lado.

3-8 s: el primer abanico de 13 balas cruza de izquierda a derecha dejando una
franja movil (`js/bosses.js:1365-1383`). Te mueves para seguir la franja. El
campo tractor empieza a atraer la mejora del lado derecho: ves que el primer
segmento del nucleo se enciende. Decides no recogerla: quieres que cargue para
tener una ventana de nucleo.

8-14 s: el anillo de 10 balas sale con hueco hacia tu posicion
(`js/bosses.js:1209-1226`). Te desplazas hacia el hueco y, al hacerlo, pasas
cerca del nucleo. El ANILLO MAGNETICO parpadea: es el momento de romperlo.
Disparas una rafaga corta; dos impactos, aun faltan dos.

14-20 s: llega la marca de olor con 1,2 s de aviso. Ahora es un gancho real:
si te alcanza, te empuja y te quita la evasion (no te da invulnerabilidad ni
chatarra). Te mueves en angulo; el gancho llega a tu posicion anterior y se
apaga. Mientras tanto el capacitor llega a 2 piezas y ves la flecha de la
boca apuntar a tu ultima posicion.

20-26 s: descarga de 7 balas en abanico estrecho, no un anillo. La franja
segura se movio, asi que corres hacia el lado contrario. Vuelta al centro: el
nucleo sigue expuesto porque el capacitor esta en 2 y la placa no se rearmo.
Completas los cuatro impactos; el anillo se rompe con un destello y las piezas
almacenadas caen como dos mejoras que ahora si puedes recoger.

26-35 s: fase 2 o signature. El mismo anillo vuelve con tres segmentos y la
descarga tendra eco 1,1 s despues (`js/bosses.js:1293-1297`). Ya sabes la
regla: si quieres el powerup, lo coges antes de que entre; si lo dejas, tienes
otra ventana para romper el nucleo. Los misiles rapidos y el aimed obligan a
elegir entre recoger y esquivar, no a disparar mas.

---

## 11. RECURSOS VISUALES

Existentes y reutilizables sin generar nada nuevo:

- `assets/sprites/atlases/boss-carronero.png` y `.webp`, ademas de
  `boss-carronero-max.png/.webp` (verificados en directorio).
- Dibujo procedural del.shape `scavenger` en `js/interface.js:1499-1503` y
  `js/interface.js:1661-1669` (elipses, pinzas y nucleo).
- Familia G: `core_interrupt_closed/opening/exposed/broken`
  (`docs/SPRITE_ATLAS_CELL_MANIFEST.md:88-91`) para el capacitor y el punto
  debil.
- Familia H: `hex_shield_*` (`docs/SPRITE_ATLAS_CELL_MANIFEST.md:92-95`) solo
  si se elige la propuesta B.
- Familia F: `needle_bolt_1/2`, `needle_bolt_trail`, `scent_ember_shot`,
  `scent_orb_cyan`, `hunter_missile_1`, `hunter_missile_trail`
  (`docs/SPRITE_ATLAS_CELL_MANIFEST.md:73-80`).
- Familia E: `split_orb_*` y `shard_*`
  (`docs/SPRITE_ATLAS_CELL_MANIFEST.md:65-72`) solo para la propuesta C.
- Familia I/J: `target_reticle_warn`, `eruption_warning`, `lane_arrow_*`,
  `habit_lock_active` (`docs/SPRITE_ATLAS_CELL_MANIFEST.md:103-110`).
- `ui-weakpoint-reticle.webp` ya existe en el directorio de atlas.

Faltan: un cell dedicado al campo de carga de 0 a 3 piezas, una chispa de
chatarra de reciclaje y un telegrafo de radio real. Se pueden representar con
los estados G y con lineas procedurales; no se generan ni se modifican atlas
en esta fase.

---

## 12. RIESGOS TECNICOS Y DE EQUILIBRIO

- Acoplar `pullPowerups` con estado del jefe sin alterar la economia: hoy el
  powerup se elimina sin recompensa (`js/entities.js:2055-2061`). Cualquier
  conversion a piezas debe ser visual y de combate, no chatarra extra.
- No robar buffs del jugador: seria un cambio de regla y podria romper
  contratos y sinergias (`js/config.js:581-584`).
- Escalar el punto debil con `breakHits: 4` (`js/bosses.js:267`) requiere
  ventana clara; si no, se convierte en "dispara siempre al centro".
- El capacitor debe tener tope y cadencia: sin tope se convierte en lluvia
  interminable, exactamente lo que la calibracion quito
  (`docs/CALIBRACION_DANMAKU.md:45-58`).
- Seis naves: TITAN (radio 19) y QUASAR (velocidad 385) necesitan espacio;
  VEGA y ESPECTRO no deben poder ignorar la decision por su rango de roce
  (`js/config.js:332-461`).
- El hueco del `ring` y la franja del `fan` ya existen; la descarga nueva no
  debe taparlos a la vez. Requiere `hazardAllowsLane` o una reserva equivalente
  (patron usado en `js/bosses.js:1394-1402`).
- La marca de olor debe dejar de conceder invulnerabilidad y chatarra antes
  de considerarla ataque (`js/entities.js:2618-2626`).

---

## 13. PLAN DE IMPLEMENTACION (sin ejecutar en esta fase)

1. Corregir defectos aislados: radio del telegrafo, efecto del punto debil y
   gancho de olor. Cada uno con prueba propia.
2. Reescribir M5 como estado `seam`-like del jefe: `charge`, `chargeMax`,
   `ventTimer`, `exposedTimer`, con una sola fuente de geometria para emision,
   dibujo y dano (patron aprendido en ESPIRAL 12.5).
3. Conectar `pullPowerups` al estado solo para contar piezas; no tocar
   `applyPowerup`, SAVE_VERSION ni economia.
4. Reducir `aimed` de fase 2 y conservar fan/ring/homing/eco/misiles.
5. Crear `tools/qa-carronero.js` con invariantes: carga 0-3, radio dibujado =
   radio real, descarga direccional con hueco, sin invulnerabilidad por
   gancho, six naves, limpieza, replay y no efectos en otros Nodos.
6. `node --check` en cada modulo tocado, QA completo, `tools/check-all.js`,
   compilacion temporal en `scratch/` y prueba manual del usuario antes de
   tocar `dist/`.

---

## 14. CRITERIOS DE ACEPTACION MANUAL

- En los primeros 5 s se ve el anillo de carga y se entiende que una mejora
  puede ser cogida por el jugador o absorbida por el jefe.
- El radio dibujado coincide con el radio que atrae; no hay atraccion invisible.
- La descarga nunca es un anillo cerrado: siempre tiene franja de salida
  visible y aviso previo de al menos 1 s.
- Romper el ANILLO MAGNETICO devuelve mejoras y calla la descarga; no es solo
  un bonus de dano.
- El gancho de olor no concede invulnerabilidad ni chatarra al impactar.
- Fase 2 usa las mismas reglas con una pieza mas y eco; no duplica balas base.
- Las seis naves pueden entrar y salir de la franja sin dano inevitable.
- No se modificaron economia, SAVE_VERSION, otros jefes ni compilaciones.
- El usuario decide si el combate es divertido antes de aprobarlo.
