# Redise├▒o de campa├▒a, naves, reliquias, FORJA, haces y guardianes

Fecha: 2026-12-19
Estado: **propuesta para aprobaci├│n del propietario**. No implementada.
Base revisada: c├│digo en `HEAD` (`8dbf263`) m├ís el ├írbol de trabajo sucio del
2026-12-18 (arte generado, fondos por Nodo, minificaci├│n, `js/narrative.js`).
No se toc├│ c├│digo de juego para escribir este documento.
Skills cargadas en la sesi├│n: `brainstorming` (dise├▒o); no se cargaron skills de
implementaci├│n.

> Regla de esta etapa: nada de este documento se lleva a `js/`, `css/`,
> `index.html` ni `dist/` hasta que el propietario apruebe el dise├▒o. Los textos
> de lore, nombres de naves, nombres de doctrinas y guiones de di├ílogo son
> **propuestas** dentro de ese alcance.

---

## 1. Intenci├│n y diagn├│stico

El propietario jug├│ una campa├▒a completa y detect├│ problemas de fondo, no de
balance fino:

1. Las **6 naves** comparten una silueta de bicho con alas y un lore gen├®rico;
   los nombres actuales (VEGA, TITAN, ESPECTRO, AURORA, QUASAR, NOVA) no
   conectan con la flota Navis ni con su funci├│n.
2. Las **10 reliquias** son casi todas pasivas o de duraci├│n; solo las que
   tocan el bucle de poderes/mejoras se sienten valiosas.
3. Las **4 "Impresiones de Piloto"** son el sistema m├ís flojo del juego:
   iconos pixel diminutos, modificadores de ┬▒15 %, nombres y arte incoherentes.
   Adem├ís, el canon dice que **ECO no tiene pilotos-personaje**: ECO es el
   n├║cleo de impresi├│n de las Navis y lo que reimprime es un patr├│n
   incompleto del piloto ausente; el jugador es el invasor.
4. **FORJA (Nodo 7)** es la peor pelea: mezcla demasiadas fuentes de peligro
   sin una regla clara de qu├® hace da├▒o y cu├índo. Los haces que "siguen ah├¡ sin
   hacer da├▒o" y los que s├¡ hieren se confunden.
5. Los **haces/l├íseres** no tienen un sistema visual: un sprite delgado se
   estira para todos los anchos; los avisos y las franjas grandes son
   rect├íngulos planos de canvas (`#c66c68`, `#a84e58`). No se lee d├│nde est├í el
   peligro real en ataques de 1/3 o media pantalla.
6. Los **8 guardianes** son sacos de HP: no ense├▒an nada, no cambian la
   incursi├│n y solo hacen perder tiempo.
7. La **campa├▒a** no se entiende como viaje: las aperturas de Nodo son toasts
   de una l├¡nea y no hay una llegada al Sector 5, un "c├│mo llegamos aqu├¡" ni
   di├ílogos con los jefes.

### 1.1. La duda de los pilotos, resuelta

**Hallazgo de canon (`AGENTS.md`, `docs/LORE_COMPLETO.txt`):**

- ECO es el **n├║cleo de impresi├│n de las Navis**, no una piloto ni una
  asistente. Conserva el patr├│n del piloto y reconstruye la nave cuando cae.
- Lo que imprime cada vez es una **reimpresi├│n incompleta** de ese patr├│n.
- El piloto no es un personaje presente en la c├ímara; el jugador es el
  invasor. No hay una pandilla de pilotos que elegir.
- Por tanto, "ECO tiene piloto" o "estos son los 4 pilotos" contradice el lore
  y convierte una funci├│n (imprimir un patr├│n incompleto) en un reparto de
  personajes que no existe.

**Qu├® hacer con `PILOT_IMPRINTS`:** convertirlo en **Doctrinas de ECO**.

- No son personas, ni retratos, ni biograf├¡as, ni "pilotos" visibles en la UI.
- Son **modos de reimpresi├│n** del n├║cleo de ECO: c├│mo decide reconstruir el
  patr├│n cuando no tiene todo el original. Cada doctrina es una decisi├│n de
  impresi├│n, no un personaje.
- El arte pasa de caritas pixel a **sigilos abstractos** (matriz de impresi├│n
  rota, anillo, onda, garra), sin caras ni cascos.
- Se conserva la variedad de estilos de juego, pero con reglas grandes y
  legibles, no ┬▒15 %.
- T├®cnicamente: conservar claves/campos persistidos o migrarlos con alias;
  nunca romper una partida guardada. El texto visible "Impresi├│n de piloto"
  desaparece.

Decisi├│n: **eliminar el marco "pilotos" y sustituirlo por Doctrinas de ECO**.
No se mantiene una interpretaci├│n de pilotos-personaje.

---

## 2. Decisiones tomadas y alternativas descartadas

| Tema | Decisi├│n del propietario | Alternativas consideradas | Por qu├® se descartan |
|---|---|---|---|
| Naves | **Renombrar las 6**, nuevo lore y redise├▒o visual completo | Mantener nombres y solo retocar lore; reducir a 4 naves | Los nombres actuales no diferencian; reducir rompe desbloqueos, libreas y guardado |
| Reliquias | **Redise├▒ar las 10** para que todas toquen el bucle de poderes | Recortar a 4ÔÇô6; retocar solo las pasivas | Recortar deja Nodos sin reliquia y rompe Archivo; retocar pasivas no cambia la experiencia |
| Pilotos | **Convertir a Doctrinas de ECO** (sin personajes piloto) | Eliminar el sistema; rehacer retratos de pilotos | Eliminar pierde variedad; hacer pilotos-personaje contradice el canon |
| Subjefes | **Retos cortos con recompensa real**; 8 guardianes con reto, tiempo l├¡mite y retrato | Reducir a 3ÔÇô4; eliminarlos | Reducir exige decidir qu├® Nodos se quedan sin guardi├ín y toca Archivo; eliminarlos deja huecos de dise├▒o y tests |
| FORJA | **Reconstruir la pelea** (no parchear la lista actual) | Ajustar intervalos/patrones; dejar `plate_wall` y `signal` | El problema es de lenguaje y prioridad, no de tuning |
| Haces/avisos | **Sistema de 3 familias visuales + avisos con sprites**, sin franjas rojas planas | Cambiar solo el sprite; quitar haces | Cambiar solo el sprite no arregla anchos/hitboxes; quitarlos cambia jefes que ya funcionan |
| Campa├▒a | **C├│mic de apertura + escenas de llegada con retratos y di├ílogo breve** | Dejar toasts; cinem├ítica animada | Los toasts no explican el viaje; la animaci├│n completa es otro presupuesto y el propietario pidi├│ c├│mic est├ítico |
| Direcci├│n de arte | **Criterio del asistente**: ilustraci├│n de c├│mic oscuro para narrativa; pixel art n├¡tido para gameplay | Esperar imagen de referencia | La referencia de c├│mic no lleg├│; se propone estilo y el propietario podr├í corregir con hojas de concepto |

---

## 3. Hechos del c├│digo que condicionan el dise├▒o

No son objetivos en s├¡; explican por qu├® el dise├▒o propone estas piezas.

| Sistema | D├│nde vive hoy | Qu├® importa para el redise├▒o |
|---|---|---|
| Naves | `js/config.js` (`NK.SHIPS`, `NK.SHIP_ORDER`, ~406ÔÇô553), `js/assets.js` (rutas `assets/ships/*.webp`) | Las 6 se dibujan con claves `vega`, `titan`, `specter`, `aurora`, `quasar`, `nova`; el guardado y las libreas usan esas claves. Renombrar es cambiar `name`, textos y arte, no las claves internas |
| Impresiones | `js/config.js` (`NK.PILOT_IMPRINTS`, ~554ÔÇô559), `js/entities.js` (aplicaci├│n de efectos), `js/interface.js` (selector ~4416ÔÇô4454 y HUD) | Campos persistidos `settings.pilotImprint` y `st.pilotImprint`; sprites en `ui-pilot-imprints.webp`; el Hangar las presenta como personas |
| Reliquias | `js/config.js` (`NK.RELICS`, ~745ÔÇô759), `js/relics.js` | `MAX_ACTIVE = 2`; `NK.relics` expone `collect`, `choose`, hooks (`onGraze`, `onPowerupCollected`, `powerDurationMultiplier`, etc.) y registro en Archivo por clave. Las claves pueden quedarse; cambian nombres, textos y efectos |
| Poderes | `js/config.js` (`NK.POWERUPS`, ~580ÔÇô725), `js/entities.js` (`applyPowerup`, `applyPowerSynergies`, `recordShotVolley`, actualizaci├│n de buffs) | Hay poderes temporales con `buffRanks`, duplicados que evolucionan a rango II, 5 sinergias (`POWER_SYNERGIES`) y 5 fusiones temporales (`TEMPORAL_FUSIONS`); es el terreno donde deben vivir las reliquias nuevas |
| FORJA | `js/config.js` (`NK.BOSSES[6]`, ~1474ÔÇô1499), `js/bosses.js` (`firePlateWall` ~1978, `fireSignal` ~1437), `js/entities.js` (`spawnBossBeam`, `updateBossBeams`, `spawnSignalMarks`, `updateSignalMarks`) | HP 3450, 2 fases, `armor: 0.12`; usa `ring`, `aimed`, `fan`, `plate_wall`, `signal effect:'wall'`, `beam width:64`, `minions` y `missiles` a la vez. El haz de fase 2 dura `charge + active`; el `signal` crea un haz de `radius*2` que s├¡ hace da├▒o, mientras `plate_wall` es un muro de 3,5 s que no da├▒a igual. Demasiadas capas |
| Haces | `js/interface.js` (`drawBossBeams` ~2886ÔÇô2914, `drawCalibrationLines`/`calibrationLines` ~2915+, `drawBossWalls` ~2661ÔÇô2744, `drawWorld` ~2768ÔÇô2774 y ~3401ÔÇô3415), `js/entities.js` (`updateBossBeams`, `updateSilenceLanes`) | `drawBossBeams` estira un solo `fx-laser-hostile` a `max(width*.5, 18)`; `drawBossWalls` pinta rellenos planos `#c66c68`/`#a84e58`; las bandas de 1/3 usan `drawImage`/rellenos de canvas. Hay que separar **aviso**, **haz activo** y **cicatriz enfriada** |
| Guardianes | `js/config.js` (`NK.MINIBOSSES`, ~1275ÔÇô1318), `js/director.js` (`checkThreshold`, `startMiniBoss`, `onMiniBossDefeated`) | 8 guardianes, HP 560ÔÇô1560, secuencias `hatch/spiral/duet/gate/predict/vestigial`; aparecen al 58 % de Amenaza (46 % en ABISMO), dan +55 chatarra, `rapid` temporal y +12 % de Amenaza. Bloquean el jefe hasta morir |
| Campa├▒a | `js/narrative.js`, `NK.NARRATIVE` en `js/config.js`, llamadas en `js/director.js` | Hoy es un toast por Nodo, una vez por incursi├│n; `?narrative=0` lo apaga. No hay persistencia de escenas vistas ni reproductor en Archivo |

Hallazgo importante sobre los haces que "duran sin da├▒ar": en
`updateBossBeams` el da├▒o solo existe entre `charge` y `charge + active`; lo
que queda despu├®s es una **cicatriz** (`spawnScar`, `updateBossScars`), y las
bandas de `plate_wall` viven en `state.bossWalls` con otra l├│gica. El jugador
ve una franja roja parecida en ambos casos y no sabe si hiere. El redise├▒o debe
hacer que **cada estado visual tenga un ├║nico estado de da├▒o**.

---

## 4. Naves: nuevos nombres, lore y siluetas

### 4.1. Criterio general

- Se conservan las **claves internas** (`vega`, `titan`, `specter`, `aurora`,
  `quasar`, `nova`), el orden de desbloqueo, las estad├¡sticas, las pasivas y
  las sinergias actuales. Este encargo es de **identidad, lore y arte**, no de
  rebalanceo.
- Los nombres nuevos son **propuesta de direcci├│n** a aprobar por el
  propietario. Son nombres de casco, en espa├▒ol, de la flota Navis; no son
  personas ni pilotos.
- Cada nave tiene una **silueta dominante distinta**: una proa, un ala, un
  anillo, un ca├▒├│n, un bloque o una c├ípsula. No seis variantes del mismo bicho.
- En combate se mantiene pixel art n├¡tido (64├ù64, escala entera); las libreas
  aprobadas se redibujan sobre la nueva silueta conservando su nombre.
- Los textos de lore de naves y libreas que hoy hablan de VEGA/TITAN/etc. se
  actualizan con el mapeo de la tabla.

### 4.2. Mapeo propuesto

| Clave | Nombre actual | Nombre propuesto | Rol | Silueta dominante | Paleta | Piloto de foco (nueva etiqueta) |
|---|---|---|---|---|---|---|
| `vega` | VEGA | **BR├ÜJULA** | Equilibrada / cart├│grafa | Aletas sensoriales abiertas en forma de calibrador; proa asim├®trica; sin alas de bicho | Hueso + turquesa | LECTURA |
| `titan` | TITAN | **ROMPEOLAS** | Fortaleza | Bloque romo/ancla con placas de blindaje recicladas superpuestas; una sola pieza frontal | ├ümbar + ├│xido | YUNQUE |
| `specter` | ESPECTRO | **AGUJA** | Cazadora | Interceptor estrecho con ala barrida y cola partida; apunta como una aguja | Hueso fr├¡o + pizarra | DERIVA |
| `aurora` | AURORA | **FARO** | Soporte / nodriza | Casco vertical asim├®trico con anillo-portador y c├ípsula-dron colgada a un costado | Cian + hueso | ENLACE |
| `quasar` | QUASAR | **ARIETE** | Artiller├¡a | Plataforma alargada con un solo ca├▒├│n espinal y bobinas de cobre a lo largo | Hierro + cobre | ASEDIO |
| `nova` | NOVA | **YESCA** | Asalto | C├ípsula compacta con dos lanzarrayos y un ala rota; lee como algo a punto de estallar | Hueso + rojo | DETONACI├ôN |

### 4.3. Lore propuesto (para Hangar y Archivo)

- **BR├ÜJULA** ÔÇö *"La que mide la c├ímara antes de cruzarla."*
  Casco de exploraci├│n de la flota Navis. Sus aletas sensoriales se abren
  para leer membranas, huecos y distancias; convierte cada roce en una lectura.
  No es la m├ís fuerte ni la m├ís r├ípida: es la que encuentra el hueco por donde
  la flota puede pasar. Pasiva: conserva su ventana de GRAZE amplia y su
  lectura en FOCO.
- **ROMPEOLAS** ÔÇö *"La que abre el paso y se queda a sostenerlo."*
  Casco-trabajo construido con placas recuperadas de naves que no volvieron.
  Su proa roma encaja el primer golpe y devuelve una onda que despeja la sala.
  Avanza despacio porque su funci├│n es que las dem├ís crucen detr├ís. Pasiva:
  conserva +1 vida, ca├▒ones de 2 da├▒os y la onda al recibir un impacto.
- **AGUJA** ÔÇö *"La que no persigue: se adelanta."*
  Interceptor de una sola pieza. No tiene torreta ni escolta; sus disparos
  curvan hacia el enemigo porque la nave ya corrigi├│ antes de disparar. Fr├ígil
  y silenciosa, nunca est├í donde el patr├│n enemigo la busca. Pasiva: velocidad
  y cadencia extremas; la curva de sus disparos se vuelve certera en FOCO.
- **FARO** ÔÇö *"La que sostiene a las dem├ís en la oscuridad."*
  Nodriza lenta con un anillo asim├®trico y una c├ípsula-dron prendida al
  costado. El dron roza los proyectiles que se acercan y vuelve a la nave
  cuando la c├ímara se calma. Todo lo que ECO imprime dura m├ís cerca de su luz.
  Pasiva: dron permanente y pulso que roza proyectiles; mejoras +40 % de
  duraci├│n; en FOCO el pulso se acelera.
- **ARIETE** ÔÇö *"La que abre la puerta desde el otro lado de la sala."*
  Plataforma de asedio con un solo ca├▒├│n espinal y bobinas de cobre. Cada
  disparo atraviesa lo que encuentra y sigue de largo. Se mueve poco porque no
  necesita acercarse: su trabajo es romper blindaje desde lejos. Pasiva: ca├▒├│n
  perforante; en FOCO suma da├▒o contra jefes.
- **YESCA** ÔÇö *"La que entra la ├║ltima y enciende primero."*
  C├ípsula de brecha con dos lanzarrayos y un ala rota que nunca termin├│ de
  imprimirse. Fr├ígil y explosiva: sus misiles buscan el objetivo y estallan al
  tocarlo. ECO la imprime con bordes incompletos; por eso siempre parece a
  punto de deshacerse. Pasiva: misil teledirigido con explosi├│n; en FOCO
  duplica la cadencia y el radio.

### 4.4. Cambios derivados en textos

- Sustituir VEGA/TITAN/ESPECTRO/AURORA/QUASAR/NOVA por los nombres nuevos en
  Hangar, descripciones, textos de desbloqueo, `NK.LORE`, `NK.ENDINGS`, avisos
  de `js/director.js`/`js/interface.js` y materiales de Archivo.
- Libreas existentes (`SHIP_SKIN_REWARDS`):
  - MANTO DE CONTENCI├ôN ÔåÆ ROMPEOLAS
  - CASCO SIN FISURAS ÔåÆ BR├ÜJULA
  - TRAZA DE ECO ÔåÆ ARIETE
  - SILENCIO DE ECO ÔåÆ AGUJA
  - NERVIO DE CIERRE ÔåÆ FARO
- `docs/LORE_COMPLETO.txt` y documentos de canon: actualizar solo cuando el
  propietario apruebe nombres y textos; no cambiar las claves internas.

### 4.5. Arte de naves

- Redibujar los 6 sprites base (64├ù64, pixel art, fondo transparente real,
  paleta de 8ÔÇô12 colores por nave, lectura en silueta a 32 px).
- Redibujar las 5 libreas sobre la nueva silueta, conservando su idea (manto,
  costura, traza, silencio, nervio).
- Hoja de revisi├│n: una l├¡nea con las 6 siluetas en negro/blanco y a color a
  tama├▒o real (64 px y 32 px). No aprobar una nave que se confunda con otra a
  32 px.

---

## 5. Doctrinas de ECO (sustituyen a las Impresiones de Piloto)

### 5.1. Reglas del sistema

- UI: **"DOCTRINAS DE ECO"**; subt├¡tulo: *"C├│mo reimprime ECO tu patr├│n"*.
- 4 opciones: una **Reimpresi├│n pura** sin modificadores y 3 doctrinas activas.
- Sin retratos, sin caras, sin nombres de persona. Cada una tiene un **sigilo
  de impresi├│n** abstracto y una carta con efecto grande y una frase de lore.
- Las doctrinas no son personajes ni se desbloquean como pilotos: ECO elige
  c├│mo reimprimir. La "pura" conserva la experiencia y los r├®cords sin desv├¡o.
- Se conserva el selector del Hangar, pero con otro texto, otra presentaci├│n y
  sin sprites de caritas. El icono de HUD (24 px) sale del mismo sigilo.
- Compatibilidad: no romper guardados. Opci├│n recomendada: aceptar los valores
  antiguos (`base`, `vigia`, `carronera`, `fractura`) como alias y migrarlos a
  las claves nuevas (`pure`, `lectura`, `despojo`, `cicatriz`); el campo
  persistido puede seguir llam├índose `pilotImprint` por compatibilidad o
  migrarse en una versi├│n de guardado. Los textos visibles nunca dicen
  "piloto".

### 5.2. Las cuatro doctrinas (valores provisionales)

| Clave nueva | Nombre visible | Regla | Contrapeso / lectura |
|---|---|---|---|
| `pure` | **REIMPRESI├ôN PURA** | Sin modificadores. ECO imprime el patr├│n tal como lo conserva. | Experiencia y r├®cords sin desv├¡o; opci├│n para quien quiere el juego base |
| `lectura` | **DOCTRINA DE LA LECTURA** | En FOCO, las balas enemigas a menos de 180 px se frenan un **35 %** y dejan una estela visible de trayectoria. | El DASH recarga un **25 %** m├ís lento. Es una doctrina para aprender patrones, no para DPS |
| `despojo` | **DOCTRINA DEL DESPOJO** | Atraes chatarra, poderes y c├ípsulas a **260 px**; cada **4 GRAZE** concede **1 chatarra** extra. | Empiezas con **1 escudo menos** (m├¡nimo 1). La doctrina codiciosa: m├ís recursos, menos margen |
| `cicatriz` | **DOCTRINA DE LA CICATRIZ** | Cuando se rompe el SELLO o pierdes un escudo, una onda limpia los proyectiles a menos de **220 px** y tu cadencia sube un **35 %** durante **4 s**. | Una vez cada **12 s**. La doctrina de emergencia; el aviso de "ECO reimprime" debe ser visible |

### 5.3. Sigilos y arte

- 4 sigilos abstractos en pixel art (64├ù64 maestro, uso HUD 24├ù24 y cartas en
  Hangar): anillo completo con muesca (pura), arcos conc├®ntricos con estela
  (lectura), garra de tres trazos con fragmento cuadrado (despojo), anillo
  roto con onda expansiva (cicatriz).
- Sin ojos, ojos de VIG├ìA, cascos, siluetas humanas ni caritas. El jugador debe
  poder nombrar la doctrina por su forma antes de leer el texto.
- Nueva carta en Hangar: borde sobrio, nombre, regla en una frase, contra en
  una l├¡nea; seleccionable con teclado y t├íctil.
- Reemplazar el nombre del asset `ui-pilot-imprints.webp` por
  `ui-eco-doctrines.webp`; conservar el archivo viejo hasta terminar la
  migraci├│n.

---

## 6. Reliquias: las 10 como reglas de poderes

### 6.1. Criterios

- Las 10 se redise├▒an. Ninguna es "solo +% durante X" ni "solo duraci├│n".
- Todas deben **modificar c├│mo se recogen, duplican, evolucionan, combinan o
  caducan los poderes**, o c├│mo los poderes activos cambian tu forma de jugar.
- Se conservan las claves (`vigia`, `colmena`, `taladro`, `espiral`,
  `carronero`, `geminis`, `forja`, `cancerbero`, `oraculo`, `leviatan`), el
  orden de Nodos, el registro del Archivo, `MAX_ACTIVE = 2` y la elecci├│n de
  reemplazo al recoger una tercera.
- Cada reliquia debe tener feedback claro (toast al activarse el efecto, icono
  o VFX en pantalla). El jugador no debe necesitar la descripci├│n para notar
  que funciona.
- Los valores son provisionales; el agente de c├│digo puede ajustarlos ┬▒30 %
  con simulaci├│n, pero no cambiar la regla sin consultar.

### 6.2. Las diez reglas

| Clave / Nodo | Nombre propuesto | Regla | Feedback visible |
|---|---|---|---|
| `vigia` / Nodo 1 | **OJO DE VIG├ìA** | Con **2 o m├ís poderes temporales activos** a la vez, tus disparos normales buscan al enemigo m├ís cercano. | Una l├¡nea turquesa de fijaci├│n al objetivo; los disparos normales curvan hacia ├®l. No afecta a los proyectiles de poderes |
| `colmena` / Nodo 2 | **PANAL DE COLMENA** | Cada **tercer poder** que recoges se aplica como **duplicado** de s├¡ mismo: duplica la ganancia de tiempo, cuenta para sinergias/fusiones y sube a rango II si el poder lo tiene. | Tres celdas de panal en el indicador de la reliquia; al tercer poder, pulso dorado y aviso "DUPLICADO DE COLMENA" |
| `taladro` / Nodo 3 | **BROCA DE TALADRO** | Todo lo que ya perfora gana **+2 penetraciones**. Mientras **PERFORANTE** est├® activo, los disparos normales tambi├®n atraviesan 2 enemigos. | Taladro giratorio alrededor de la nave mientras PERFORANTE est├® activo; chispas en cada enemigo atravesado |
| `espiral` / Nodo 4 | **H├ëLICE DE ESPIRAL** | Cuando un poder **sube a rango II, activa una sinergia o activa una fusi├│n temporal**, liberas una h├®lice de **12 proyectiles aliados** (una vez cada 2 s). | H├®lice de proyectiles en espiral; destello y sonido al dispararse |
| `carronero` / Nodo 5 | **GARRA DE CARRO├æERO** | Cuando un poder temporal **caduca**, deja una **c├ípsula dorada** que lo reimprime **4 s**. Solo puede existir una c├ípsula; la m├ís reciente sustituye a la anterior. | C├ípsula dorada con el glifo del poder; al recogerla vuelve el icono y el tiempo del poder |
| `geminis` / Nodo 6 | **N├ÜCLEOS DE G├ëMINIS** | Con **2 o m├ís poderes temporales activos**, cada **5.┬¬ salva** se repite al **50 %** de da├▒o. Si hay una **sinergia o fusi├│n activa**, la repetici├│n es cada **3.┬¬ salva**. | Salva fantasma gemela; contador de salvas visible junto a la reliquia |
| `forja` / Nodo 7 | **CRISOL DE FORJA** | Cada poder que recoges forja una **placa orbital** (m├íx. 3) que intercepta un proyectil; la placa desaparece al bloquear. | Placas de metal al rojo orbitando la nave; al bloquear, chispa y sonido de yunque |
| `cancerbero` / Nodo 8 | **FAUCES DE CANCERBERO** | Mientras tengas **al menos un poder temporal activo**, tu **DASH** deja una estela de fauces durante **2,5 s** que limpia proyectiles y hiere a los enemigos que la cruzan. El DASH recarga un **20 %** m├ís r├ípido. | Estela de mand├¡bulas fantasma en el recorrido del DASH; el contorno del DASH cambia mientras hay poder activo |
| `oraculo` / Nodo 9 | **PRISMA DE OR├üCULO** | El siguiente poder que **suelte un enemigo** ser├í la pareja que complete una sinergia o fusi├│n con uno de tus poderes activos, si existe. Se permite una vez por pareja. | L├¡nea de prisma entre tu poder activo y la c├ípsula que cae; el jugador ve qu├® pareja va a formar |
| `leviatan` / Nodo 10 | **TENT├üCULO DE LEVIAT├üN** | Cada vez que se activa una **sinergia o fusi├│n temporal**, emite una onda de tent├ículos que limpia los proyectiles cercanos. Las fusiones temporales duran **9 s** en lugar de 6 s. | Onda de tent├ículos desde la nave; las fusiones muestran su temporizador ampliado |

### 6.3. Notas de implementaci├│n para el agente de c├│digo

- Enganches existentes: `js/relics.js` (`onGraze`, `onPowerupCollected`,
  `recordShotVolley`, `clearDashLane`, `pierceBonus`, `warningBonus`,
  `powerDurationMultiplier`, `focusSpeedMultiplier`, `grazeMultiplier`) y
  `js/entities.js` (`applyPowerup`, `applyPowerSynergies`, `recordShotVolley`,
  `updateBuffs`, `updatePowerups`, `choosePowerupType`, `spawnPowerup`).
- Los efectos de vig├¡a, colmena, taladro, espiral, forja y c├íncerbero tocan
  timers/estado de disparo; los de carro├▒ero, or├ículo y leviat├ín necesitan
  ganchos en la expiraci├│n de buffs, en la elecci├│n de drop y en la activaci├│n
  de sinergias/fusiones. Evitar duplicar efectos en la misma salva o crear
  bucles de "duplicar el duplicado".
- Retirar los antiguos multiplicadores `vision`, `colmena`, `espiral`,
  `oraculo`, `leviatan` y sus textos de duraci├│n/porcentaje.
- `cancerbero` conserva su clave pero no el efecto viejo de limpiar corredor
  sin condici├│n; `forja` ya no a├▒ade 1,5 s al poder m├ís corto.
- Iconos nuevos para las 10 reliquias en `ui-node-relics.webp` (10 frames,
  48├ù48); la carta de reliquia en Archivo debe explicar la regla nueva.
- VFX de placa orbital, c├ípsula dorada, estela de fauces y h├®lice: si no hay
  sprites dedicados en la primera pasada, usar primitivas de canvas con el
  mismo c├│digo de color y dejar los sprites como mejora posterior.

---

## 7. Haces, bandas y avisos: sistema visual y de da├▒o

### 7.1. Tres familias

| Familia | Uso | Forma | Aviso | Activo | Fin |
|---|---|---|---|---|---|
| **Aguja** | L├¡nea fina dirigida, cualquier ├íngulo (`calibrationLines`, `beam_calibration` de ancho 8ÔÇô16) | 1 l├¡nea con n├║cleo brillante y halo corto | L├¡nea de hueso tenue con nodo que viaja; en los ├║ltimos 0,45 s pasa a ├ímbar pulsante y se marca el tramo exacto | N├║cleo blanco-hueso de 2 px + borde granate de 8ÔÇô14 px totales, con sprite rotado; sin rect├íngulo de fondo | Desaparece en 0,12 s; sin cicatriz |
| **Columna** | Haz vertical de arriba abajo, est├ítico o barrido, ancho variable (S Ôëñ 32 px, M Ôëñ 52 px, L Ôëñ 72 px) | Tira vertical con borde izquierdo, cuerpo repetible y borde derecho; cuerpo de energ├¡a con costuras y part├¡culas | Marco de aviso con esquinas y franja transl├║cida (nunca relleno plano); borde ├ímbar, interior limpio; 1,0ÔÇô1,35 s de aviso | Sprite modular a 1:1, sin estirar: los bordes son fijos y el cuerpo se repite en p├¡xeles enteros para cubrir el ancho exacto; el n├║cleo opaco coincide con el ancho de da├▒o | Tras `charge + active` queda como m├íximo una **cicatriz enfriada** de 0,6 s: gris oscuro con grietas ├ímbar, sin rojo y sin da├▒o |
| **Compuerta / cortina** | Bandas grandes: 1/3 de pantalla (`fireLaneChoreography`, `updateSilenceLanes`, `plate_wall` de FORJA), media pantalla, bordes de pantalla (`drawBossWalls` edge/root/gate), `signal effect:'wall'` mientras exista | Panel org├ínico de membrana met├ílica o tejido con costuras; no es un "l├íser gordo" | Rect├íngulo de aviso con marco de galones animados en los bordes, interior casi transparente; se ilumina el borde de peligro, no el centro | Textura de compuerta/membrana con cuerpo oscuro semitransparente (no relleno rojo opaco), vetas y borde incandescente; el corredor seguro queda limpio con ra├¡les de hueso punteados | Se cierra/funde en 0,25 s; no deja una banda roja viva |

### 7.2. Regla de oro: un solo estado, un solo da├▒o

- El dibujo y el da├▒o se derivan de los **mismos datos**: `phase`
  (`telegraph`, `active`, `scar`), `x`, `width`, `charge`, `active`.
- Si un rect├íngulo est├í en estado `active`, **siempre** hace da├▒o y se dibuja
  con sprite activo. Si no hace da├▒o, **nunca** se dibuja con sprite activo.
- Las cicatrices se dibujan con sprite propio y no se registran en
  `state.bossBeams`/`hazard` como peligro activo. `updateBossBeams` sigue siendo
  la ├║nica fuente de da├▒o del haz vertical.
- No debe quedar ning├║n relleno plano `fillStyle = '#c66c68' | '#a84e58'` como
  ├║nica representaci├│n de una banda o haz; si se usa como capa base, va debajo
  del sprite y con opacidad baja. El estado final debe verse como arte, no como
  rect├íngulo de canvas.
- El ancho visual opaco debe coincidir con el ancho de da├▒o. Los m├írgenes
  decorativos del sprite (brillo, part├¡culas) pueden sobresalir, pero el jugador
  debe poder distinguir qu├® p├¡xel hiere.

### 7.3. Assets nuevos propuestos

Rutas a confirmar por el agente de c├│digo al registrarlas en `js/assets.js`:

- `assets/sprites/atlases/fx-laser-needle.webp` ÔÇö tira vertical 16├ù256, 4
  frames, repetible en Y, para aguja; se rota alrededor del centro.
- `assets/sprites/atlases/fx-laser-column.webp` ÔÇö atlas modular con 4 frames y
  tres cortes por frame (borde izquierdo, cuerpo repetible, borde derecho) para
  las tres clases S/M/L; o tres atlas `-s`, `-m`, `-l` con el mismo contrato.
  El c├│digo elige la clase y repite el cuerpo; **nunca** estira un sprite ├║nico.
- `assets/sprites/atlases/fx-curtain-lane.webp` ÔÇö 4 frames, textura de
  compuerta/membrana tileable 256├ù256 (o tira vertical equivalente) para bandas
  de 1/3 y medias pantallas.
- `assets/sprites/atlases/fx-telegraph-line.webp` ÔÇö 2 frames, 16├ù256, aviso de
  aguja con nodo y borde ├ímbar.
- `assets/sprites/atlases/fx-telegraph-band.webp` ÔÇö 2 frames, 64├ù256
  repetible en X/Y, borde con galones y centro transparente para bandas y
  columnas.
- `assets/sprites/atlases/fx-scar-cooled.webp` ÔÇö 4 frames, 64├ù256, cicatriz
  gris oscuro con grietas ├ímbar; no usa rojo.
- Opcional fase 2: un overlay de part├¡culas para la columna L; no es
  imprescindible para aprobar el sistema.

### 7.4. Integraci├│n

- Rehacer `drawBossBeams` para elegir sprite por familia/ancho y dibujar
  `telegraph ÔåÆ active ÔåÆ scar` desde el mismo objeto.
- Rehacer `drawCalibrationLines` para usar la aguja con sprite y rotaci├│n; el
  aviso de los ├║ltimos 0,45 s debe ser visible sin `stroke` plano.
- Rehacer `drawBossWalls` (edge/root/gate) y las bandas de `drawWorld`
  (`deniedZone`, `silenceSafeLane`, `mpHazards`) con la familia cortina y
  ra├¡les de corredor seguro; eliminar los rellenos `#c66c68` planos como capa
  principal.
- `spawnBossBeam`, `fireLaneChoreography`, `updateSilenceLanes`,
  `firePlateWall` y `signal effect:'wall'` deben usar las mismas funciones de
  render; si un ataque deja de existir, se borra tambi├®n su fuente de datos.
- Auditor├¡a obligatoria de `BOSS_MIN_TELL`: ning├║n aviso puede ser menor que
  el m├¡nimo legible; la fase de `telegraph` debe ser siempre visible y el
  `active` no puede empezar antes.

---

## 8. FORJA (Nodo 7): reconstrucci├│n de la pelea

### 8.1. Fantas├¡a y tesis

FORJA es la fundici├│n de KRAKEN: recicla cascos de naves ca├¡das para fabricar
armas y blindaje. La pelea debe leerse como **"el molde se cierra ÔåÆ golpea el
yunque ÔåÆ queda metal enfri├índose"**, no como una lluvia de patrones sin
jerarqu├¡a.

- Se mantiene Nodo 7, nombre FORJA, HP base 3450 y dos fases (valores
  provisionales).
- Se eliminan de su lista: `minions`, `missiles` y `signal effect:'wall'`.
  La pelea es un duelo con cuatro verbos claros, no una suma de sistemas.
- Se elimina `armor: 0.12` oculto y se sustituye por un sistema visible de
  **placas de blindaje**.
- Ning├║n patr├│n puede iniciarse si ya hay otro peligro de carril activo; el
  scheduler valida `hazardAllowsLane` / `hazardAllowsStrip` antes de encolar.
  Si no hay hueco seguro, espera 0,4 s y reintenta. Nunca se cierran los tres
  carriles a la vez.

### 8.2. Los cuatro verbos

1. **MOLDE ÔÇö cierre de carriles (compuerta).**
   - Cierra 2 de los 3 carriles y deja uno seguro; aviso de **1,15ÔÇô1,35 s**,
     activo **0,42 s**.
   - Usa la familia visual **compuerta** (no un haz gordo): aviso con marco y
     galones; activo como membrana met├ílica al rojo; al terminar se enfr├¡a y
     desaparece en 0,25 s.
   - El carril seguro se marca con ra├¡les de hueso y el banner dice la salida
     (`FORJA - MOLDE CERRADO - SALIDA IZQUIERDA/CENTRO/DERECHA`).
   - Secuencia determinista de carriles seguros (propuesta):
     `[1, 0, 2, 1, 2, 0, 1, 0]` (se reinicia por incursi├│n; el agente puede
     cambiarla si la simulaci├│n muestra abuso, pero nunca dos veces seguidas el
     mismo cierre de dos carriles).
   - Mientras el molde est├í activo, no se lanza otro molde.
2. **YUNQUE ÔÇö columna vertical ancha (solo fase 2).**
   - Fija la columna en la X del jugador en el momento de lanzar (no persigue),
     ancho **68ÔÇô72 px** (clase L), aviso **1,1 s**, activo **0,42 s**.
   - La columna se renderiza con la familia **columna L**; al terminar deja una
     cicatriz enfriada de **0,6 s** que **no hace da├▒o** y se ve gris/├ímbar, no
     roja.
   - No puede colocarse si tapa el ├║nico carril seguro del molde activo. Si lo
     tapar├¡a, se retrasa hasta que el molde termine.
   - La columna no barre; el barrido se reserva para otros jefes. Aqu├¡ el
     jugador aprende a soltar la posici├│n y volver.
3. **REMACHES ÔÇö disparo dirigido legible (ambas fases).**
   - 3 remaches lentos hacia el jugador con un segundo pulse de 2 remaches
     0,3 s despu├®s; sin aleatoriedad en el ├íngulo. Es el patr├│n de relleno
     "f├ícil de leer" que da respiro entre moldes.
   - Proyectiles con sprite de remache (o bala granate con brillo puntual); no
     pueden solaparse con el inicio de un molde.
4. **ESCORIA ÔÇö erupciones de suelo (ambas fases).**
   - 3ÔÇô4 marcas de suelo en posiciones deterministas; aviso **1,15 s**, luego
     erupci├│n en abanico durante 0,35 s. No usa "se├▒al de una sola es real":
     **todas** las marcas visibles erupcionan. El jugador no tiene que adivinar
     cu├íl es la real.
   - Las marcas usan el arte de se├▒al de suelo (c├¡rculo/halo) y las part├¡culas
     del Nodo 7; no son haces verticales.

### 8.3. Placas de blindaje (mec├ínica firma)

- Al empezar cada fase, FORJA aparece con **2 placas de blindaje** recicladas
  (una a cada lado del yunque, cerca de la nave). Son **destructibles**,
  con HP moderado (propuesta: 85 cada una; el da├▒o de la nave cuenta).
- Mientras viva al menos una placa, FORJA recibe **25 % menos da├▒o** por cada
  placa viva (m├íximo 50 %); las placas se ven como placas de casco con remaches
  y una marca de nave anterior.
- Al romper una placa: chispas, +10 de chatarra, y el escudo de FORJA se
  agrieta. Al romper las dos: **FORJA EXPUESTA** durante **4 s** (fase 1) o
  **5 s** (fase 2), con da├▒o recibido **+30 %**; el siguiente patr├│n se
  cancela y el banner anuncia "FORJA - BLINDAJE ABIERTO".
- Las placas no disparan por s├¡ solas; su funci├│n es dar un objetivo claro y
  una recompensa de ritmo. Si el jugador las ignora, la pelea sigue siendo
  posible, pero m├ís lenta.
- Al cambiar de fase se destruyen las placas restantes con una animaci├│n de
  escoria y aparecen 2 nuevas tras la pausa de transici├│n.

### 8.4. Fases y guion de patrones

**Fase 1 ÔÇö "El molde" (100 % ÔåÆ 55 % HP):**

- Al entrar: ninguna placa activa todav├¡a; 1,2 s de presentaci├│n y aparecen
  las 2 placas de fase.
- Bucle de 4 tiempos, con 0,9 s de respiro entre peligros:
  1. **MOLDE** (cierre de 2 carriles, 1,25 s aviso).
  2. **REMACHES** (3 + 2).
  3. **ESCORIA** (3 marcas) o **anillo de templado** (10 balas lentas,
     determinista seg├║n fase) alternando ciclos.
  4. **MOLDE** con otra salida segura.
- No hay columnas `YUNQUE` en fase 1. No hay `plate_wall` ni `signal wall`.

**Transici├│n (55 % HP):**

- 1,5 s sin da├▒o entrante ni patrones nuevos; se limpian proyectiles
  enemigos y peligros de carril; las placas vivas estallan en escoria; FORJA
  se abre en dos mitades y el n├║cleo pasa a la fase 2.
- El m├│dulo de FORJA (`overdrive`) se conserva como recompensa de Nodo; no
  cambia.

**Fase 2 ÔÇö "Yunque y contrapeso" (55 % ÔåÆ 0 %):**

- Aparecen 2 placas nuevas.
- Bucle de 4 tiempos, con 0,6 s de respiro:
  1. **MOLDE** con secuencia m├ís r├ípida (1,1ÔÇô1,2 s de aviso).
  2. **YUNQUE** (columna L en la X actual del jugador, 1,1 s de aviso).
  3. **REMACHES** (3 + 2, ├íngulo ligeramente m├ís cerrado).
  4. **ESCORIA** (4 marcas) o anillo de templado r├ípido.
- El molde y el yunque nunca se solapan: si el yunque tapar├¡a el ├║nico carril
  seguro, el scheduler lo retrasa.
- A partir de 20 % de HP, el yunque gana una segunda columna alterna a 0,15 s
  de diferencia (dos columnas L, nunca las tres posiciones), siempre dejando
  al menos un corredor; si la regla de corredor no se cumple, solo se lanza
  una columna.

### 8.5. Lo que se elimina de FORJA

- `minions` y `missiles` de la fase 2: distraen y no aportan al tema.
- `signal` con `effect:'wall'` de ambas fases: era una segunda fuente de
  "haz que cierra" y contribu├¡a a la confusi├│n.
- `plate_wall` gen├®rico: el molde se implementa como compuerta expl├¡cita con
  secuencia determinista y el arte de cortina.
- `armor: 0.12` oculto: se reemplaza por la reducci├│n visible de placas.
- `beam` de fase 2 con `atPlayer: true` y ancho 64: se reemplaza por el yunque
  con aviso y cicatriz expl├¡citos descritos arriba.

### 8.6. Arte y lectura de FORJA

- Redise├▒ar el sprite/atlas del jefe FORJA: debe leerse como yunque/crisol
  con dos placas de blindaje separables, no como un bicho con alas.
- Las placas necesitan sprite propio (`fx-forja-plate` o atlas de jefe) roto
  en dos estados: intacta y agrietada; al romperse, chispas y escoria.
- `fx-curtain-lane` (familia compuerta) es el arte del molde; `fx-laser-column`
  clase L es el yunque; `fx-scar-cooled` es la cicatriz.
- Retrato ilustrado de FORJA para el di├ílogo de llegada (ver ┬º11).
- La hoja de revisi├│n debe incluir una captura de fase 1 y otra de fase 2 con
  los avisos visibles; el propietario debe poder decir qu├® patr├│n es cu├íl.

---

## 9. Subjefes / guardianes: retos cortos con recompensa

### 9.1. Reglas del reto

- Se conservan los 8 guardianes, sus claves, sus nombres y sus Nodos objetivo
  (el guardi├ín que aparece antes de cada Nodo 2, 4, 5, 6, 7, 8, 9 y 10).
- El guardi├ín sigue apareciendo al 58 % de Amenaza (46 % en ABISMO) y se
  convierte en un **RETO DE C├üMARA**, no en un muro de HP.
- **Duraci├│n objetivo: 20ÔÇô25 s**; tiempo l├¡mite duro de **28 s**.
- Estructura fija de **3 ciclos de exposici├│n**: cada ciclo tiene una fase de
  lectura (el ataque firma del guardi├ín) y una ventana de n├║cleo expuesto de
  ~2,5 s. El da├▒o al n├║cleo solo cuenta en esa ventana; el resto del cuerpo es
  invulnerable o reduce da├▒o. Con 3 ciclos resueltos se rompe; si se agota el
  tiempo, el guardi├ín **se repliega** y el Nodo siguiente contin├║a.
- La UI de reto muestra un **temporizador circular** y **3 pips de ciclo**, no
  una barra de HP gigante. Los golpes al n├║cleo llenan el pip del ciclo.
- Al empezar el reto se muestra una **ficha breve** (1,2ÔÇô1,8 s, no bloqueante
  o con salto): retrato ilustrado, nombre, una l├¡nea de reto y el tiempo.
- **Recompensa real** al vencer dentro del l├¡mite:
  - +80 de chatarra de incursi├│n (hoy son 55).
  - Un **injerto de rango II** del guardi├ín que se activa al comenzar el jefe
    siguiente: el poder indicado en la tabla, en rango II y con duraci├│n
    normal, sin consumir tus otros poderes. Si el jugador ya lo tiene activo,
    se suma/evoluciona seg├║n las reglas normales de duplicado.
  - Registro en Archivo y desbloqueo de su retrato/recuerdo (solo la primera
    vez; cada incursi├│n posterior vuelve a dar chatarra e injerto).
  - Puntuaci├│n de guardi├ín existente (700 + Nodo ├ù 90) se conserva.
- Si el tiempo expira: no hay chatarra, no hay injerto, no se archiva. El
  guardi├ín se repliega con una animaci├│n de 0,8 s, no hace da├▒o y el jefe
  siguiente aparece tras la pausa normal. **Nunca bloquea la campa├▒a.**
- En CERO y ABISMO se aplican las mismas reglas; en CERO el reto no da vidas
  extra ni rescate. En CO-OP el reto es compartido y la recompensa se aplica a
  todos los jugadores locales si el protocolo lo permite; si no, se pospone
  CO-OP a una pasada posterior sin romper el modo.

### 9.2. Los 8 retos

| Guardi├ín (clave) | Antes de | Reto firma (3 ciclos) | Se├▒a visual / qu├® leer | Recompensa al iniciar el jefe |
|---|---|---|---|---|
| **ALV├ëOLO** (`alveolo`) | Nodo 2 COLMENA | Corona de p├®talos cerrada: invulnerable y anillos lentos. Se abre 2,5 s por ciclo y el n├║cleo late dentro. | Las celdas exteriores se encienden antes de abrirse; el n├║cleo pasa de ├ímbar a hueso | **DRON II** |
| **REVERSO** (`reverso`) | Nodo 4 ESPIRAL | Dos brazos espirales giran y se invierten cada ~2 s; tras cada inversi├│n el n├║cleo queda expuesto 2,5 s. | Los dos anillos se desfasan antes de cambiar de sentido; el centro es la zona segura | **CADENA VOLTAICA II** |
| **C├üMARA VESTIGIAL** (`vestigial`) | Nodo 5 CARRO├æERO | Dos ventanas (espiral y lente) se encienden en secuencia; la que se enciende primero dispara y queda abierta 2,5 s despu├®s. | La ventana encendida primero anuncia el patr├│n; la otra permanece cerrada como se├▒uelo | **IM├üN II** |
| **SINCRO** (`sincro`) | Nodo 6 G├ëMINIS | Dos l├│bulos descargan en pulsos alternos; el que acaba de descargar pierde el blindaje 2,5 s. | El primer pulso abre un hueco; el segundo lo desplaza; cambiar de lado con el pulso | **ESPEJO II** |
| **CRISOL** (`crisol`) | Nodo 7 FORJA | Cierra dos carriles y deja una rendija segura; al cerrar, el molde queda al rojo y recibe da├▒o 2,5 s. La rendija cambia de lado cada ciclo. | La l├¡nea de cierre marca el molde; la rendija es la ├║nica plancha que no ha cuajado | **SOBRECARGA II** |
| **BASTI├ôN** (`bastion`) | Nodo 8 CANCERBERO | Una placa-compuerta cierra el carril donde estabas y abre el hueco vecino; tras cada cierre el n├║cleo queda expuesto 2,5 s. | La marca horizontal se├▒ala el carril que se cierra; seguir el hueco, no la placa | **MISILES II** |
| **ANT├ìFONA** (`antifona`) | Nodo 9 OR├üCULO | Primer pulso obliga a moverte; el segundo busca el lugar al que ibas. Cambiar de direcci├│n lo desv├¡a y expone el n├║cleo 2,5 s. | El primer pulso abre un hueco; el segundo llega desplazado; cambiar de rumbo rompe la lectura | **C├üMARA LENTA II** |
| **PRESAGIO** (`presagio`) | Nodo 10 KRAKEN - LEVIAT├üN | Marca el punto donde estabas hace ~0,5 s y dispara all├¡; la pupila se clava y queda ciega 2,5 s. | La pupila se fija en el punto marcado; moverse despu├®s de la marca rompe la lectura | **PUNTER├ìA II** |

### 9.3. Retratos y textos

- Cada guardi├ín recibe un **retrato ilustrado** (mismo estilo que los jefes,
  ver ┬º11) para la ficha de reto y el Archivo. No es pixel art del jefe.
- Se conservan `name`, `title`, `lore` y `memory` actuales (con revisi├│n de
  tildes); se a├▒ade una l├¡nea corta de reto, por ejemplo:
  - ALV├ëOLO: "La corona se abre. Espera tu turno."
  - REVERSO: "La curva cambia de sentido. Cambia con ella."
  - C├üMARA VESTIGIAL: "Dos ventanas. Una dispara. Lee cu├íl."
  - SINCRO: "Dos pulsos. Cambia de lado con el segundo."
  - CRISOL: "La rendija es la ├║nica salida."
  - BASTI├ôN: "Sigue el hueco, no la placa."
  - ANT├ìFONA: "Cambia de rumbo antes de que responda."
  - PRESAGIO: "Mu├®vete despu├®s de la marca."
- La UI de Archivo debe mostrar el reto superado, el tiempo restante/mejor
  tiempo si se guarda, y el retrato.

### 9.4. Integraci├│n y pruebas

- `NK.MINIBOSSES`: a├▒adir `challenge` (`timeLimit`, `cycles`, `exposeTime`,
  `rewardPower`, `retreatText`, `portrait`) y retirar o vaciar las secuencias
  de Ataque largas que ya no se usen; el agente de c├│digo puede reutilizar los
  patrones existentes (`hatch/spiral/duet/gate/predict/vestigial`) como
  "firma" de cada ciclo.
- `js/entities.js`: estado de miniboss con `challengeTimer`, `cycle`,
  `exposed`, `coreHp`/`hits`; da├▒o solo en ventana de exposici├│n; animaci├│n de
  repliegue. `js/director.js`: no bloquear `checkThreshold`; al vencer o expirar
  continuar; guardar recompensa pendiente para el pr├│ximo jefe; no aplicar
  recompensa dos veces. `js/interface.js`: ficha de reto, temporizador, pips y
  retrato; barra de jefe normal para el jefe, no para el reto.
- Tests nuevos: victoria dentro del tiempo, expiraci├│n sin bloqueo, recompensa
  aplicada al inicio del jefe, no recompensa si expira, 8 claves, y que el
  temporizador no avance en pausa/men├║.

---

## 10. Campa├▒a: c├│mic de apertura y llegada a los jefes

### 10.1. Direcci├│n de arte para narrativa (criterio del asistente)

La biblia visual del proyecto separa dos registros: **pixel art para gameplay**
e **ilustraci├│n atmosf├®rica para narrativa**. El c├│mic y los retratos viven en
el segundo registro y **no son pixel art**.

Propuesta de estilo: **c├│mic editorial oscuro / tinta y gouache digital**.

- Tinta negra de l├¡nea gruesa y variable, formas grandes, sombras profundas,
  color plano en 2ÔÇô3 valores, grano de papel y trama suave; nada de render 3D
  brillante, anime, chibi ni ne├│n cyberpunk.
- Paleta restringida y coherente con el juego: azul-noche `#111728` y hueso
  `#e8e2d2` como base; turquesa `#78d8c2` solo para ECO, se├▒al y lectura;
  ├ímbar `#d19a62` para memoria, calor y chatarra; granate `#a84e58` para
  tejido, herida y peligro. KRAKEN debe sentirse **biomec├ínico y org├ínico**,
  no una nave espacial gen├®rica.
- Encuadre teatral, sombras que recortan, composici├│n pensada para vertical y
  m├│vil: sujeto principal en el centro seguro; detalles en bordes.
- **Sin texto incrustado en las im├ígenes**: todos los textos, bocadillos y
  r├│tulos van en HTML/CSS para accesibilidad y edici├│n.
- Maestros en PNG; exportaci├│n WebP para runtime. Tama├▒o de trabajo de paneles:
  1920├ù1080 (16:9); retratos: 1024├ù1024 con fondo transparente y encuadre de
  busto/presencia; la UI aplica marco y vi├▒eta.

**ECO en narrativa:** no es una asistente, no es humana, no tiene cara. Se
representa como un **n├║cleo de impresi├│n incompleto**: un anillo de luz
turquesa partido, con fragmentos que no terminan de encajar y l├¡neas de
escaneo que se deshacen. En los retratos parece una presencia abstracta y
fr├ígil, no un robot simp├ítico. Sus l├¡neas hablan como registro/archivo, con
frases cortas y alg├║n corte: *"RegistroÔÇª incompleto. La se├▒al sigue aqu├¡."*
Nunca escribe con emojis ni con tono de asistente.

### 10.2. C├│mic de apertura (6 paneles est├íticos)

Duraci├│n: 6 paneles, avance manual o autom├ítico (~5,5 s por panel), con
fundido/zoom suave permitido (no animaci├│n de personajes). `SALTAR` siempre
visible; `Esc`/`Back` salta; clic, `Enter` o `Espacio` avanza; en
`prefers-reduced-motion` no hay zoom y el avance es manual. Se muestra una sola
vez por guardado (primera campa├▒a) y se puede repetir desde el Archivo.

| Panel | Imagen (sin texto) | R├│tulo/leyenda propuesta |
|---|---|---|
| 1. **Sector 5** | Inmensidad de una c├ímara-cuerpo: membranas, anillos de ├│rganos, luz de terraformaci├│n enferma | "SECTOR 5 ÔÇö QUINTA C├üMARA DE TERRAFORMACI├ôN DE KRAKEN." / "Un organismo abandonado intenta devolverle la vida a un mundo muerto." |
| 2. **La Navis** | Silueta de la nave colonia Navis irrumpiendo por una herida de membrana; la flota es una lluvia de puntos diminutos | "LA NAVE COLONIA NAVECITAS IRRUMPE EN LA C├üMARA." / "KRAKEN no distingue una invasi├│n de un rescate. La clasifica como infecci├│n." |
| 3. **Los diez Nodos** | Diez ├│rganos-sello encendi├®ndose en profundidad; el ojo de VIG├ìA abre primero; el d├®cimo es una mole de tent├ículos y placas | "KRAKEN DESPIERTA LOS DIEZ NODOS." / "Cada uno protege una funci├│n. El d├®cimo es su defensa terminal: KRAKEN - LEVIAT├üN." |
| 4. **ECO y el patr├│n** | Un n├║cleo de anillos turquesa reconstruye una silueta de nave a medio imprimir; alrededor, una huella luminosa con forma de patr├│n de vuelo, no una persona | "ECO CONSERVA UN PATR├ôN INCOMPLETO." / "No imprime a una persona: reimprime el patr├│n de vuelo de alguien que ya no est├í entero." |
| 5. **T├║** | Una nave intrusa peque├▒a y n├¡tida contra la pared org├ínica; zarcillos y lentes girando hacia ella | "T├Ü ERES LA SE├æAL QUE NO DEBER├ìA ESTAR AQU├ì." / "La c├ímara no necesita saber si vienes a salvar o a invadir. Solo sabe que no perteneces." |
| 6. **El descenso** | Diez marcas de Nodo cayendo en vertical; la nave cruza el primero; al fondo, el ojo del Leviat├ín | "DIEZ NODOS. UNA SALIDA." / "Atraviesa la defensa. Descubre qu├® queda de KRAKEN cuando el ├║ltimo Nodo deja de responder." |

Assets: `assets/story/opening/panel-01.webp` ÔÇª `panel-06.webp` (1920├ù1080).
R├│tulos en HTML; no quemar texto.

### 10.3. Escenas de llegada a cada jefe

- Sustituyen el toast actual de `NK.narrative.open(node)`. Al aparecer un jefe
  en campa├▒a, el combate se pausa (o no empieza) y se muestra una **escena de
  llegada** de 2ÔÇô3 l├¡neas:
  - Cabecera: `NODO 0X / 10 ÔÇö NOMBRE DEL JEFE`.
  - Retrato ilustrado de ECO a la izquierda; retrato del jefe a la derecha;
    fondo de c├│mic oscuro; bocadillo/caja de di├ílogo con pesta├▒a de hablante.
  - Bot├│n `SALTAR` siempre disponible; clic/`Enter` avanza; ├║ltima l├¡nea cierra
    y arranca la batalla.
  - Sin temporizador autom├ítico: el jugador lee al ritmo que quiera.
- Primera vez por Nodo y guardado: se muestra autom├íticamente. Despu├®s, solo si
  el ajuste "Di├ílogos de jefe" est├í en `siempre`. Ajuste propuesto:
  `solo nuevos` (por defecto), `siempre`, `nunca`. `?narrative=0` equivale a
  `nunca` sin cambiar el guardado.
- Las escenas vistas se guardan en el guardado (`seenScenes` o equivalente);
  al completarlas o saltarlas cuentan como vistas (no volver a interrumpir).
  Se pueden repetir desde el Archivo.
- `KRAKEN RELEE` (CERO) y los avisos de ABISMO siguen funcionando; la escena
  de llegada no debe tapar ni sustituir esos avisos.
- CO-OP: no bloquear la sala con un modal asim├®trico. Propuesta: en sesi├│n
  CO-OP se muestran las escenas solo si el anfitri├│n las activa y se sincroniza
  pausa/cierre; si el protocolo no lo soporta en la primera pasada, se
  desactivan las escenas autom├íticas en CO-OP y se conservan en Archivo. No
  debe desincronizar a los invitados.
- Textos: 2ÔÇô3 l├¡neas por Nodo. Guion propuesto (a aprobar):

**Nodo 1 ÔÇö VIG├ìA**
- ECO: "Reimpresi├│n estable. La mirada ya est├í sobre ti."
- VIG├ìA: "Se├▒al clasificada: contaminaci├│n. No necesito saber de d├│nde vienes."
- ECO: "Ella conserva tu posici├│n. Yo conservo tu patr├│n. Mueve unaÔÇª y la otra te sigue."

**Nodo 2 ÔÇö COLMENA**
- ECO: "Los panales est├ín abiertos. Algo est├í a punto de nacer."
- COLMENA: "Toda p├®rdida se repone. La tuya tambi├®n."
- ECO: "No es un ej├®rcito. Son reimpresionesÔÇª como t├║."

**Nodo 3 ÔÇö TALADRO**
- TALADRO: "El conducto ya est├í abierto. Solo falta que quepa tu se├▒al."
- ECO: "L├¡neas de corte. No persiguenÔÇª anuncian."
- TALADRO: "Si dudas del hueco, el hueco se cierra."

**Nodo 4 ÔÇö ESPIRAL**
- ESPIRAL: "No hay l├¡nea recta que no se curve aqu├¡."
- ECO: "Dos vueltas. El centroÔÇª no es seguro."
- ESPIRAL: "Gira conmigo o sal del dibujo."

**Nodo 5 ÔÇö CARRO├æERO**
- CARRO├æERO: "Hueles a motor c├ílido y a piezas ├║tiles."
- ECO: "Guard├│ lo que perdiste. No lo devuelve."
- CARRO├æERO: "Ac├®rcate. Lo que sobra de ti tambi├®n sirve."

**Nodo 6 ÔÇö G├ëMINIS**
- ECO: "Dos lecturas. La misma se├▒alÔÇª ┬┐o no?"
- G├ëMINIS: "Donde falta un n├║cleo, sobra el otro."
- ECO: "No hay centro seguro. Hay que elegir un ladoÔÇª y moverse."

**Nodo 7 ÔÇö FORJA**
- FORJA: "El crisol est├í caliente. Traes casco nuevo."
- ECO: "Vi las placas. Antes eran naves."
- FORJA: "Cada placa que rompas es una tripulaci├│n que no lleg├│ a escapar."

**Nodo 8 ÔÇö CANCERBERO**
- CANCERBERO: "Te huelo desde antes de que entraras."
- ECO: "No busca tus disparos. Busca tu rastro."
- CANCERBERO: "Corre. El hueco tambi├®n tiene due├▒o."

**Nodo 9 ÔÇö OR├üCULO**
- ECO: "Ya sabe d├│nde vas a estar."
- OR├üCULO: "No predigo. Solo leo lo que ya decidiste."
- ECO: "Entonces cambia de decisi├│nÔÇª antes del disparo."

**Nodo 10 ÔÇö KRAKEN - LEVIAT├üN**
- LEVIAT├üN: "No soy el coraz├│n de la c├ímara. Soy lo que te impide tocarlo."
- ECO: "Lo que reimprimo no basta para esto."
- LEVIAT├üN: "Entonces imprime otra vez."

### 10.4. Archivo y persistencia

- Nueva secci├│n/fold en Archivo: **"C├│mic y escenas"** (o "Memoria de la
  campa├▒a") con:
  - Reproducir el c├│mic de apertura (disponible tras verlo una vez; opci├│n
    "ver siempre" si el propietario prefiere).
  - Lista de Nodos con su escena de llegada; solo se pueden reproducir las ya
    vistas; muestra retrato y bot├│n "Repetir".
- Guardado: campos opcionales nuevos (`seenCampaignIntro`, `seenScenes` o
  `seenDialogueByNode`); no romper la carga de partidas v14. No cambiar la
  versi├│n de guardado si no es imprescindible; si se sube, migraci├│n expl├¡cita.
- Tests: primera campa├▒a muestra c├│mic una vez; saltar lo marca visto; recarga
  no lo repite; `?narrative=0` no muestra nada; reproducir desde Archivo no
  modifica el combate; escena de jefe pausa el estado y al cerrar arranca.

---

## 11. Reparto de trabajo: im├ígenes vs. agente de c├│digo

### 11.1. Asistente de arte / direcci├│n creativa (lo que asumo)

1. **Hoja de estilo y prueba de tono**: un panel de muestra del c├│mic (Sector 5)
   + retrato de ECO + un jefe para que el propietario valide tinta, paleta y
   nivel de detalle antes de producir en serie.
2. **Haces y avisos (prioridad 1, desbloquea FORJA y todos los jefes)**:
   `fx-laser-needle`, `fx-laser-column` modular S/M/L, `fx-curtain-lane`,
   `fx-telegraph-line`, `fx-telegraph-band`, `fx-scar-cooled`; hoja de
   revisi├│n con los anchos y estados.
3. **FORJA**: redise├▒o de sprite/atlas del jefe, placas separables,
   integraci├│n visual del molde/yunque/cicatriz.
4. **Naves**: 6 sprites base nuevos + 5 libreas, hoja de siluetas a 64 y 32 px.
5. **Iconos**: 10 reliquias nuevas, 4 sigilos de doctrina, retrato/emblema de
   ECO si aplica al HUD.
6. **Narrativa**: 6 paneles de c├│mic, retrato de ECO, 10 retratos de jefes,
   8 retratos de guardianes (los guardianes pueden ir en un segundo lote si el
   propietario quiere priorizar el c├│mic y los jefes).
7. **Textos de arte**: lore de naves, nombres de reliquias/doctrinas, r├│tulos
   y guiones; el propietario aprueba antes de que el agente de c├│digo los
   integre como definitivos.
8. **Manifiesto de assets**: nombres, tama├▒os, frames, m├írgenes de 9-slice,
   prioridad y notas de uso; sin texto incrustado.

### 11.2. Agente de c├│digo (lo que se le entrega)

1. **Naves**: renombrar textos visibles, conservar claves internas y assets
   nuevos; actualizar referencias en `config`, `interface`, `core`, `director`,
   `docs` y tests; no tocar estad├¡sticas.
2. **Doctrinas de ECO**: sustituir `PILOT_IMPRINTS` visibles, UI del Hangar,
   iconos y selector; implementar las 4 reglas; migrar/alias de guardado;
   actualizar tests y textos de CO-OP que digan "piloto" donde corresponda.
3. **Reliquias**: reescribir `NK.RELICS` y `js/relics.js`, a├▒adir ganchos en
   `entities.js` y UI/Archivo; conservar claves, `MAX_ACTIVE` y registro;
   pruebas deterministas de cada una.
4. **Haces**: nuevo pipeline de render por familia, metadatos de assets,
   eliminar rellenos planos y alinear da├▒o/visual; estados `telegraph/active/
   scar` expl├¡citos; pruebas visuales y de da├▒o.
5. **FORJA**: nueva lista de patrones/fases, sistema de placas, scheduler sin
   solapes, retirar `plate_wall`/`signal wall`/`minions`/`missiles`, barrera de
   corredor seguro; actualizar UI de fase/armadura; simulaci├│n y playtest.
6. **Guardianes**: convertir `NK.MINIBOSSES` a retos con timer 3 ciclos,
   exposici├│n, repliegue, recompensa de injerto II y Archivo; tarjeta con
   retrato; pruebas de no bloqueo.
7. **Campa├▒a**: nuevo reproductor de c├│mic y escenas de llegada, persistencia,
   ajuste de di├ílogos, `?narrative=0`, Archivo y pruebas; cuidar CO-OP.
8. **Cierre**: regenerar build aut├│nomo cuando el propietario apruebe y los
   assets est├®n integrados; no subir `dist/` a medias.

### 11.3. Lo que NO se toca

- Canon de `AGENTS.md`: nombre del juego, Sector 5 como quinta c├ímara,
  KRAKEN como IA org├ínica defensiva, ECO como reimpresi├│n incompleta, Nodo 10
  como defensa terminal, 10 Nodos, Amenaza separada del score, reglas de
  CERO/ABISMO, SELLO, rescate 160, x3.00 de CERO, r├®cords separados.
- `proyecto/` (espejo manual).
- Estad├¡sticas de naves y curvas de jefes salvo lo indicado en FORJA.
- El arte generado/fondos de la sesi├│n del 2026-12-18; solo se a├▒aden capas o
  se reemplazan assets concretos cuando el propietario apruebe.

---

## 12. Criterios de aceptaci├│n

### 12.1. Generales

- [ ] Todo texto visible nuevo est├í en espa├▒ol natural con tildes; sin
      mojibake; los textos que se muestran en UI respetan la fuente y el build.
- [ ] Ninguna pieza de arte lleva texto incrustado.
- [ ] Las partidas guardadas anteriores cargan; las claves internas de naves y
      reliquias no se rompen; las doctrinas viejas migran o tienen alias.
- [ ] `?narrative=0` sigue desactivando escenas sin corromper guardado.
- [ ] No se rompe CO-OP (o se documenta y aisla el modo con prueba).

### 12.2. Naves y doctrinas

- [ ] Las 6 naves se distinguen por silueta a 32 px en blanco y negro.
- [ ] Ning├║n texto visible del Hangar dice "Impresi├│n de piloto" ni presenta
      a ECO como si tuviera pilotos-personaje.
- [ ] Cada doctrina tiene efecto notorio y visible; ninguna es ┬▒15 % invisible.
- [ ] La doctrina pura no altera estad├¡sticas.

### 12.3. Reliquias

- [ ] Las 10 tienen regla nueva visible y descripci├│n en Archivo coherente.
- [ ] Ninguna reliquia depende de multiplicadores de duraci├│n ocultos.
- [ ] Los efectos no se apilan en bucle ni duplican salvos indefinidamente.
- [ ] Recoger una tercera reliquia permite reemplazar/descartar como hoy.

### 12.4. Haces y avisos

- [ ] Ning├║n haz activo o banda activa es un rect├íngulo plano `#c66c68`/
      `#a84e58` sin sprite.
- [ ] Un sprite no se estira horizontalmente para cubrir anchos de otra clase.
- [ ] El ancho visible del n├║cleo coincide con el ancho de da├▒o.
- [ ] Un haz que no hace da├▒o no se dibuja con el sprite activo; la cicatriz
      tiene sprite y color propios y no est├í registrada como peligro.
- [ ] Aviso m├¡nimo ÔëÑ 0,9 s en todos los haces (revisar `BOSS_MIN_TELL`); los
      ataques de 1/3 de pantalla muestran claramente el carril seguro.

### 12.5. FORJA

- [ ] No se lanzan dos peligros de carril solapados; nunca se cierran los tres
      carriles; siempre queda un corredor v├ílido.
- [ ] Los 4 verbos (molde, yunque, remaches, escoria) se distinguen por arte y
      ritmo; no hay `minions`, `missiles` ni `signal wall`.
- [ ] Las placas se ven, se pueden romper y dan la ventana de exposici├│n; la
      reducci├│n de da├▒o es visible y no oculta.
- [ ] Tras `active`, el yunque deja cicatriz sin da├▒o y visiblemente distinta.
- [ ] Un jugador puede explicar qu├® le hizo da├▒o despu├®s de una muerte.

### 12.6. Guardianes

- [ ] Los 8 retos se resuelven en 20ÔÇô25 s si se leen; el l├¡mite duro de 28 s
      devuelve el control y deja pasar al jefe sin recompensa.
- [ ] Nunca bloquean la campa├▒a por tiempo agotado ni por da├▒o insuficiente.
- [ ] El injerto de rango II aparece al iniciar el jefe correcto, una sola vez.
- [ ] La ficha de reto se lee en m├│vil y no tapa el HUD de forma permanente.

### 12.7. Campa├▒a

- [ ] La primera campa├▒a muestra el c├│mic una vez; se puede saltar y repetir
      desde el Archivo.
- [ ] Cada jefe muestra su escena de llegada la primera vez; se puede saltar;
      no impide `KRAKEN RELEE` ni los avisos de ABISMO.
- [ ] El ajuste de di├ílogos (`solo nuevos`/`siempre`/`nunca`) funciona.
- [ ] Los 10 guiones y el c├│mic no contradicen el canon (ECO no es persona ni
      asistente; el jugador es el invasor; el Leviat├ín no es el coraz├│n).

---

## 13. Riesgos y pendientes de aprobaci├│n

1. **Nombres y lore de naves**: son propuesta; el propietario debe aprobar
   BR├ÜJULA, ROMPEOLAS, AGUJA, FARO, ARIETE y YESCA (o cambiarlos antes de que
   el agente los integre como textos definitivos).
2. **Volumen de arte**: 6 naves + 5 libreas + 6 paneles + 19 retratos (ECO, 10
   jefes, 8 guardianes) + haces/FORJA/iconos. Priorizar haces ÔåÆ FORJA ÔåÆ naves ÔåÆ
   iconos ÔåÆ c├│mic/ECO/jefes ÔåÆ guardianes. Sin assets, el c├│digo debe usar
   respaldos, pero no se considera terminado el redise├▒o visual.
3. **Referencia de c├│mic no recibida**: se usa direcci├│n propia (┬º10.1); el
   propietario puede corregir tras la hoja de estilo y el primer panel.
4. **Guardado y textos**: el cambio de nombres de naves y doctrinas toca
   m├║ltiples referencias; hay que buscar en `js/`, tests, `index.html`, `docs/`
   y `dist/` antes de dar por cerrado; no romper v14.
5. **CO-OP**: las escenas modales y las recompensas de guardi├ín pueden
   desincronizar; si no se implementa sincronizaci├│n en la primera pasada, hay
   que aislarlo y dejar constancia.
6. **Balance**: los injertos II al inicio de cada jefe y las reliquias nuevas
   pueden ser fuertes; simular y jugar a mano ANTES de fijar valores. Las
   campa├▒as simuladas no sustituyen una prueba manual de CERO/ABISMO.
7. **├ürbol sucio concurrente**: hay cambios sin commitear del 2026-12-18. No
   sobrescribir `docs/SESIONES.md` ni los assets generados; no tocar `dist/`
   hasta que el propietario lo pida; no usar `git checkout --` global.
8. **Verificaci├│n real**: este documento no ejecut├│ pruebas de runtime.
   Cuando el agente implemente, deber├í ejecutar `node --check`, `check-all`,
   `qa-smoke`, `qa-narrative`, `qa-archive`, `qa-coop-client`, `qa-layout` y
   `qa-touch-screen` seg├║n los m├│dulos tocados, adem├ís de prueba visual en
   navegador y m├│vil.

---

## 14. Aprobaci├│n

Para pasar a plan de implementaci├│n, el propietario debe aprobar o corregir:

- [ ] Los 6 nombres y el lore de naves (┬º4).
- [ ] Las 4 Doctrinas de ECO y sus valores (┬º5).
- [ ] Las 10 reliquias nuevas (┬º6).
- [ ] El sistema de 3 familias de haces/avisos (┬º7).
- [ ] El redise├▒o completo de FORJA (┬º8).
- [ ] Los 8 retos de guardi├ín y sus recompensas (┬º9).
- [ ] El c├│mic de 6 paneles, los 10 di├ílogos y el estilo de retratos (┬º10).
- [ ] El reparto de arte/c├│digo y el orden de assets (┬º11).

Despu├®s de la aprobaci├│n, el siguiente paso es el plan de implementaci├│n por
fases (empezando por haces + FORJA, que desbloquean la lectura de todos los
Nodos) y la producci├│n de la hoja de estilo de arte.
