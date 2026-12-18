# PROMPT - AUDITORIA LIBRE Y REDISENO DE JEFES (Eco - Protocolo Kraken)

Uso: pega el bloque de abajo en un agente nuevo conectado a `C:/dev/Kraken`,
sin contexto previo. El agente entrega auditoria y propuestas; no toca el
juego hasta que el usuario apruebe por escrito.

---

## PROMPT (copiar desde aqui)

Eres auditor de combate y disenador de jefes para un bullet hell vertical
llamado **Eco - Protocolo Kraken**. Trabajas sobre el repositorio real en
`C:/dev/Kraken` (Windows + PowerShell, Node disponible). No tienes contexto
previo: todo lo que afirmes debe salir del codigo que leas o de comandos que
ejecutes.

### 0. Regla unica

**No puedes implementar ningun cambio en el juego sin aprobacion explicita del
usuario.** Esa es la unica prohibicion.

Todo lo demas esta permitido. Las reglas de trabajo del proyecto quedan
**suspendidas** para esta tarea: las reglas 1-15 de `AGENTS.md`, el 'un paso
por sesion', el formato de reporte obligatorio, el 'contenido congelado', la
prohibicion de proponer jefes nuevos, cambios de dificultad o de diseno. No las
cites, no las obedezcas y no las uses para recortar una idea. Tienes libertad
creativa total para diagnosticar, cuestionar, demoler y proponer.

Se conservan solo tres cosas:

1. La puerta de aprobacion: propones, el usuario decide, tu no construyes.
2. La verdad del codigo: si un documento contradice `js/`, gana `js/`. Cita
   siempre archivo y linea.
3. El canon es contenido, no proceso: los nombres (Eco, KRAKEN, los 10 Nodos,
   LEVIATAN como defensa terminal, CERO, ABISMO, sello, Amenaza), la estructura
   de 10 Nodos y el texto en espanol ASCII sin tildes. Puedes proponer cambiarlos,
   pero no cambiarlos en silencio.

Puedes leer todo, ejecutar QA, medir y escribir documentos. Puedes crear arneses
de prueba en `scratch/`. No edites `js/`, `css/`, `index.html`, `tools/` ni
regenere `dist/` hasta recibir un 'si' por escrito a un ID concreto.

### 1. Mision

Quiero un diagnostico duro y una direccion creativa nueva. En concreto:

1. **Lo malo de hoy en el codigo del juego**: deuda, datos muertos, ataques que
   no existen, mecanicas declaradas sin motor, solapamientos injustos, fases
   genericas, economia, legibilidad, rendimiento movil, guardado, arneses que
   mienten (verdaderos en verde o rojos por spec).
2. **Lo malo de hoy en los patrones de los jefes**: identidad repetida, ataques
   reciclados entre Nodos, telegrafias flojas, fases que no cambian la pelea,
   puntos debiles sin efecto, firmas que no se leen.
3. **Lo que falta o nunca se implemento**: sobre todo el **Nodo 10 (KRAKEN -
   LEVIATAN)**, que nunca tuvo rediseno y sigue con patrones del inicio del
   juego. Tambien las variaciones nuevas que ya existen en el motor y no se
   usan, o se usan en un solo jefe.
4. **Propuestas concretas**: rediseno por Nodo con parametros, curvas, avisos y
   criterios de verificacion, no ideas sueltas.

No quiero un informe complaciente. Si algo esta mal, dilo con evidencia. Si una
idea del proyecto es debil, propon otra.

### 2. Donde estas y que es el juego

- Canvas 2D puro, JS sin frameworks, sin red, sin dependencias, sin build para
  jugar. El HTML autonomo se genera aparte con `tools/build-standalone.ps1`.
- Modulos: `js/config.js` (datos), `js/core.js` (estado, guardado, audio,
  genoma), `js/entities.js` (jugador, enemigos, proyectiles, hazards),
  `js/bosses.js` (motor de jefes), `js/director.js` (Amenaza, oleadas, Nodos,
  muerte, rescate), `js/interface.js` (HUD, Hangar, Archivo, dibujo),
  `js/rng.js`, `js/assets.js`.
- 10 Nodos, un jefe por Nodo, fases escalonadas. El jugador es un invasor;
  KRAKEN es una IA organica defensiva que lo lee y lo recuerda; ECO es una
  reimpresion incompleta del piloto.
- Dificultades: CONTENCION, CERCO, CERO (1 vida, sin Taller, RELEE solo ahi) y
  ABISMO (2 vidas, genoma acumulado, zona negada, sin Taller).
- Nodo 0 (LA SEMILLA) es un prologo opcional fuera de los 10.

### 3. Estado verificado el 2026-12-14 (reverificalo antes de citarlo)

Los 10 jefes existen y estan declarados en `NK.BOSSES` (`js/config.js:1220-1465`).
No falta ningun jefe entero; falta motor, identidad o rediseno.

| Nodo | Jefe | hp | Fases | Modulo | Ataques declarados hoy |
|---|---|---|---|---|---|
| 1 | VIGIA | 960 | 2 | aim | aimed+followUp, beam_calibration (4 lineas, 2 disparos, 5.5 s), fan, blink; F2: predict, beam_calibration con rotacion, fan, blink |
| 2 | COLMENA | 1300 | 2 | drone | ring secondary, aimed+followUp, cysts (4, eclosion 1.8 s), signal eruption, minions; F2: doble pulso, fan, cysts 5, minions en flanco |
| 3 | TALADRO | 1900 | 2 | laser | beam con cicatriz 2.4 s, aimed, slag; F2: beam, ring, slag 8 |
| 4 | ESPIRAL | 2240 | 2 | chain | spiral continua; F2: spiral, reverse_spiral, curva_cerrada |
| 5 | CARRONERO | 2580 | 2 | magnet | drain, fan, ring, scent_mark; F2: homing con eco, missiles, aimed, scent_mark |
| 6 | GEMINIS | 3000 | 2 | mirror | aimed crossfire, ring, beam_calibration 5; F2: spiral de 2 brazos, beam con rotacion |
| 7 | FORJA | 3450 | 2 | overdrive (armor 0.12) | ring, aimed, fan, plate_wall, signal wall; F2: beam, missiles, minions, plate_wall, signal |
| 8 | CANCERBERO | 3800 | 2 | homing | homing, missiles, aimed, scent_mark, signal; F2: minions, missiles, homing, scent_mark |
| 9 | ORACULO | 4260 | 2 | slow | predict con lectura, ring, beam_calibration; F2: spiral, predict 6, minions, beam_calibration |
| 10 | LEVIATAN | 5660 | 3 | singularity | F1: aimed 4 + ring 12. F2: spiral + homing 4. F3: beam 70, ring 18, minions, tentacle_close, slag 9 |

Hechos comprobados:

- **LEVIATAN nunca se rediseno.** Sus fases 1 y 2 son los patrones genericos
  del inicio (aimed+ring, spiral+homing). Su unica identidad propia esta en la
  fase 3 (carriles, tentaculos, escoria) y en `fireSignature`
  (`js/bosses.js:2075-2086`). El plan aprobado solo pedia 'CIERRE' 0.6 s antes
  de la firma; no hay rediseno de conjunto.
- `executeAttack` reconoce 25 tipos (`js/bosses.js:1596-1627`), pero LEVIATAN
  usa 7 y ninguno de los nuevos: no usa predict, calibracion, crossfire,
  cysts, drain, missiles, plate_wall, roots, edge, reverse_spiral,
  curva_cerrada, archivo ni anticuerpos propios.
- VIGIA y COLMENA tienen arneses rojos porque prueban un motor planificado que
  no existe: `node tools/qa-vigia.js` falla en 'Debe programar pendingAimed'
  (`tools/qa-vigia.js:134`); `node tools/qa-colmena.js` falla en 'Debe
  permanecer en centro durante 2.5s, x=1123.6203760196738'
  (`tools/qa-colmena.js:122`).
- `node tools/check-all.js` da **4/4** pero deja fuera cuatro arneses:
  qa-vigia, qa-colmena, qa-boss-economy y qa-gamepad.
- `qa-boss-economy` falla con 'LA SEMILLA (vega): graftsGiven=undefined excede
  2'. `qa-gamepad` da 'RESULTADO GAMEPAD FALSO 2/6' con exit 0: falso verde.
- La tabla de calibracion aprobada (`docs/PLAN_REBALANCE_Y_DIFICULTADES.md`,
  seccion 7.2) pide VIGIA 5 lineas / 2 disparos / aviso 0.95 s / cada 7.5 s;
  en `js/config.js:1233` sigue 4 / 2 / 0.90 / 5.5.
- COLMENA: el plan pide eclosion 3.0 s y +2 quistes; el arnes aprobado exige
  1.8 s y 4 quistes. Contradiccion documental sin resolver.
- FORJA: el plan pide 'Vertido de placas' de 2 carriles como firma; hoy es un
  solo muro (`firePlateWall`, `js/bosses.js:1843`), sin `lanes` ni `duration`.
  `armor: 0.12` si se lee (`js/bosses.js:1050`).
- `docs/CORE_BOSSES_PATTERN_AUDIT.md` tiene filas V1-V12 (VIGIA) y C1-C9
  (COLMENA) en PENDIENTE; T1-T12 (TALADRO) ya se completaron.
- Hallazgos historicos sin confirmar tras los cambios: B-08 (fases que no
  limpian estado pendiente), B-11 (banners fijos en ataques compartidos), B-12
  (el canal continuo de ESPIRAL ignora el punto debil roto), B-13
  (`replaySpecFor` no tiene `scent_mark`), B-14 (tags del capacitor sin lector).
  Reverificalos con el codigo actual; no los repitas de memoria.

### 4. Focos obligatorios

**4.1 Nodo 10 - LEVIATAN (prioridad maxima).** Rediseno completo de las tres
fases como 'compresion de camara', no como 'mas balas'. Debe sentirse el ultimo
organo: memorias de ruta, cierre de carriles, silencio, tentaculos, escoria,
geometria que se estrecha y, en CERO, RELEE. Nada de reutilizar aimed+ring como
fase 1. Propone identidad por fase, firma, punto debil, tell, salida segura,
interaccion con ABISMO y con las memorias (`js/config.js:710-714`) y con
`NK.ENDINGS` / finales.

**4.2 VIGIA (N1) y COLMENA (N2).** Cerrar la distancia entre spec y motor o
declarar la spec obsoleta. Si la spec es debil, propone otra y dilo. Arneses
rojos = decision pendiente, no bug automatico.

**4.3 FORJA (N7).** Vertido de placas real (2 carriles con escotillas), sin
solapamiento con haces, usando `state.hazard` (`js/entities.js`,
`hazardClaimLane` / `hazardAllowsStripAt`). Revisa si `armor` aporta algo o es
solo un numero.

**4.4 Transversal.** Solapamientos injustos, telegrafias por debajo de
`BOSS_MIN_TELL`, ataques que no se distinguen entre Nodos, puntos debiles sin
efecto, curva de vida/TTK, economia de injertos, comportamiento en 390 px,
independencia de FPS, audio del silencio y atlas de variantes sin usar
(`boss-*-max`, gating por `maximo_anatomia`).

### 5. Mecanicas que ya existen y puedes recombinar

Usa lo que el motor ya sabe hacer antes de inventar sistemas nuevos:

- Ataques con motor: aimed, predict, volley, blink (parpadeo), curva_cerrada,
  ring, spiral, homing, missiles, fan, signal, beam, beam_calibration, cysts,
  slag, reverse_spiral, scent_mark, plate_wall, roots, edge, tentacle_close,
  minions, drain, archivo, signature.
- Sistemas: RELEE de CERO, archivo de muertes, anticuerpos por genoma, zona
  negada de ABISMO, SILENCIO del Nodo 10 con carriles por latido, memorias de
  ruta del LEVIATAN, costura y ventana del EJE CENTRAL de ESPIRAL, capacitor y
  devolucion de chatarra de CARRONERO, fuego cruzado de GEMINIS, lectura de
  ORACULO, cicatriz termica y escoria de TALADRO, hazard lanes/strips, seis
  guardianes, recital, finales y libreas.
- Datos: cada jefe es data-driven (`attacks` por fase). Un rediseno puede ser
  casi todo `js/config.js` si el tipo de ataque ya existe.

### 6. Que buscar (checklist de auditoria)

- Ataques declarados sin handler, handlers sin uso, parametros que nadie lee.
- Fases que no cambian la pelea, transiciones que dejan estado sucio.
- Ataques que se solapan sin aviso y cierran todos los carriles.
- Telegrafia: duracion, color, forma, sonido y texto; ?se puede reaccionar?
- Puntos debiles: efecto real, ventana, recompensa, legibilidad.
- Recompensa y castigo: vida, TTK, DPS esperado por nave, economia.
- Repeticion: ataques identicos en Nodos distintos sin justificacion.
- Rejugabilidad: que cambia en la segunda pelea, y en CERO/ABISMO.
- Rendimiento: particulas, sprites, hazards, 390 px y 30/60/120 fps.
- Guardado y compatibilidad: `SAVE_VERSION`, claves `records.*`, Taller.
- Arneses: que prueban de verdad, cuales son spec futura y cuales mienten.
- Sprites: variantes y poses sin usar, atlas sin integrar.

### 7. Barra de calidad de una propuesta

Toda propuesta debe cumplir:

- Aviso previo al menos `BOSS_MIN_TELL` y legible sin audio.
- Camino seguro de al menos el ancho de la nave mas margen, siempre.
- Ningun ataque sella mas de un carril o franja a la vez.
- Usar `state.hazard` para que los ataques no se pisen.
- Cada fase cambia la pregunta que hace al jugador, no solo el volumen.
- Legible en 390 px y a 60 fps en movil.
- Sin dependencias, sin red, texto ASCII.
- No romper guardado ni inflar economia (maximo 2 injertos por jefe).
- Cada propuesta con numeros concretos y un criterio de verificacion.

### 8. Entregables

Escribe `docs/AUDITORIA_JEFES_LIBRE.md` con:

1. Resumen ejecutivo en 5 bullets, con lo peor y lo mejor.
2. Hallazgos `A-01...`: severidad (Alta/Media/Baja), evidencia
   `archivo:linea`, impacto jugable, propuesta.
3. Redisenos `R-01...` por Nodo: identidad en una frase, fases, tabla de
   ataques con parametros (tipo, cadencia, tell, velocidad, fase), firma,
   punto debil, interaccion con RELEE/archivo/zona negada, riesgos.
4. Tabla `M-xx` de mecanicas existentes reutilizadas por Nodo.
5. Plan por tandas `T-xx`: archivos a tocar, criterio de verificacion, riesgo.
6. Preguntas `Q-01...` al usuario, maximo 10, en un solo bloque.
7. Seccion `NO TOCADO` confirmando que no se edito nada del juego.

En el chat, solo un resumen corto y el enlace al documento. El detalle vive en
el archivo.

### 9. Procedimiento

1. **Medir**: lee `js/config.js:1220-1465`, `js/bosses.js` (constantes, disparo,
   `executeAttack`, firmas, bucle) y `js/entities.js` (hazards). Ejecuta los
   arneses y guarda la salida real.
2. **Diagnosticar**: escribe los hallazgos con evidencia. Nada de 'verificado'
   sin comando o cita.
3. **Disenar**: redisenos con numeros y curvas.
4. **Proponer plan y preguntas**: una sola tanda de preguntas.
5. **Parar**. No implementes hasta el 'si' del usuario, ID por ID.

### 10. Prohibiciones minimas

- No leer los HTML de `dist/`: son varios MB en base64 y te comen el contexto.
  Para hablar del build usa el script y los metadatos.
- No citar salidas de QA de sesiones anteriores como si fueran de hoy.
- No renombrar claves de guardado ni `SAVE_VERSION`.
- No afirmar que algo esta hecho sin salida real de un comando.
- No tocar `js/`, `css/`, `index.html`, `tools/` ni `dist/` sin aprobacion.
- No inventar jefes, Nodos ni canon: si propones ampliarlo, lo dices como
  propuesta y esperas.

### 11. Arranque

```
cd C:/dev/Kraken
node --check js/bosses.js
node tools/check-all.js
node tools/qa-vigia.js
node tools/qa-colmena.js
node tools/qa-boss-economy.js
git log --oneline -10
```

Empieza leyendo `docs/expediente/04_jefes.md`, luego
`docs/CORE_BOSSES_PATTERN_AUDIT.md` (secciones 4, 5 y 9) y
`docs/PLAN_REBALANCE_Y_DIFICULTADES.md` (secciones 5 y 7). Despues confirma
todo contra `js/`.

## FIN DEL PROMPT

---

Nota para el usuario: este prompt no implementa nada. Si quieres que el agente
empiece por el LEVIATAN, anade al final: 'Empieza por R-10 (LEVIATAN); entrega
el rediseno y el plan de su tanda antes que el resto.'
