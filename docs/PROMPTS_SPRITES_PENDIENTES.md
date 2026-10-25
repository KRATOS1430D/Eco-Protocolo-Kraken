# Prompts de sprites pendientes

Documento de trabajo para regenerar los sprites que no cumplen el canon o que faltan.
No sustituye a `docs/DIRECCION_VISUAL_Y_BESTIARIO.md`; lo aplica.

## Estado (2026-10-21)

- Resuelto e integrado: hoja `resistant`, ecos, GÉMINIS, FORJA y TALADRO.
- Descartado por decisión: ESPECTRO conserva su arte actual con verde neón.
- Pendiente de arte: proyectiles, efectos e interfaz. Ver `docs/PROMPTS_PROYECTILES_EFECTOS_UI.md`.

Los prompts quedan como referencia para futuras regeneraciones.

---

## 1. Hallazgo importante sobre los ecos

Los cuatro rotulos que aparecen en la ficha (`DERIVA`, `SALVA`, `RUIDO`, `DISOLUCION`) **no son cuatro enemigos**. Son las cuatro poses del retrato de un eco en el Codice. En el juego hay **tres ecos**:

| Eco | Nombre | Nodo | Pose de color |
| --- | --- | --- | --- |
| `drift` | Deriva de la primera senal | 03 | menta `#78d8c2` |
| `volley` | Salva que llego tarde | 06 | menta `#78d8c2` |
| `last-signal` | Ultima senal | 09 | cobre `#d19a62` |

Los ecos **no tienen cuerpo ni hacen dano**; son reimpresiones de una trayectoria. Hoy el Codice los dibuja con un punado de rectangulos en `js/interface.js` (`encounterPortraits`, rama `echo`). Si se les da sprite, el formato natural es **una hoja de 4 columnas x 3 filas**: cada columna es una pose y cada fila un eco. Eso exige cambiar el Codice para dibujar desde atlas; no es un reemplazo directo como el de `resistant`.

Prioridad real:

1. `resistant.png`: es el unico sprite **en partida** con texto incrustado.
2. Ecos: solo Codice, pero hoy son rectangulos.
3. GEMINIS y FORJA: jefes con hojas defectuosas ya integradas.
4. ESPECTRO: nave con verde neon fuera de paleta.
5. TALADRO v2: perspectiva incoherente entre filas.

---

## 2. Bloque de canon reutilizable

Pegar al inicio de cada prompt:

> KRAKEN no es un monstruo ni un ejercito: es un sistema de terraformacion herido que defiende su ultimo mundo. Sus cuerpos son organos biomecanicos, no animales terrestres. La estetica es body horror sobrio y melancolico, leido siempre desde arriba (90 grados, cenital), con siluetas claras y una funcion anatomica evidente. Paleta estricta: indigo abisal #111728, hueso calido #e8e2d2, coral apagado #c66c68, cobre #ad7150 y menta bioluminiscente #78d8c2. La menta se reserva para senales de ECO, nucleos debiles y disparos criticos; nunca es decoracion. Sin neones, sin arcoiris, sin amarillos, sin azules electricos, sin verdes fluorescentes. Luz superior suave, un borde frio, sombras indigo, sin brillos de lente. Pixel art limpio con resolucion logica de 96 a 128 px por celda, escalado con nearest neighbor, contornos de 1 a 2 px en indigo (no negro puro), sin antialiasing. Fondo magenta plano #FF00FF, sin rejilla, sin rotulos, sin numeros, sin marcas de agua. Cada celda debe leerse a 50 px de alto.

---

## 3. Prompt 1: hoja `resistant` (4 x 4)

**Uso:** reemplaza `assets/sprites/atlases/resistant.png`. Cuatro enemigos, una fila por enemigo y cuatro columnas de estado. El juego dibuja la columna 1 en reposo, la 2 al moverse, la 3 al atacar y la 4 como destello de impacto. No requiere cambios de codigo si se respeta el orden.

**Formato:** 1024 x 1024 px (o 1254 x 1254), cuadricula 4 x 4, celdas de 256 px (o 313 px), magenta #FF00FF uniforme, sin lineas de separacion.

**Prompt:**

> Hoja de sprites 4 x 4 sobre magenta plano #FF00FF para un bullet hell cenital de horror organico. Cuatro enemigos de KRAKEN, una fila por enemigo, cuatro columnas de estado en este orden: 1 reposo, 2 desplazamiento, 3 descarga, 4 impacto en silueta hueso sobreexpuesta. Todos vistos desde arriba a 90 grados, orientados hacia abajo (hacia el jugador), centrados en su celda, misma escala y misma distancia de camara en las 16 celdas. Pixel art de 96 a 128 px logicos, contorno indigo de 1 a 2 px, sin antialiasing.
>
> Fila 1, BLINDADO: placa de blindaje organico de KRAKEN, no un cangrejo. Bloque bajo y ancho de placas de hueso y indigo superpuestas, bisagras de cobre, remaches hundidos y una rendija coral estrecha en el frente. Sin patas, sin pinzas, sin ojos, sin boca. Reposo: placas cerradas. Desplazamiento: las placas se deslizan medio paso y dejan ver una juntura. Descarga: las placas se abren en abanico y muestran un nucleo menta pequeno y debil. Impacto: misma silueta en hueso casi blanco con grietas indigo.
>
> Fila 2, QUISTE: saco de membrana coral apagada, lleno de liquido indigo oscuro, con cuatro cilios cortos y rigidos, no tentaculos de medusa. Una costura palida recorre la membrana. Sin ojos, sin boca, sin transparencias de caricatura. Reposo: saco cerrado y pesado. Desplazamiento: se comprime y arrastra los cilios. Descarga: la membrana se distiende y se abre en una fisura vertical con luz menta enfermiza dentro. Impacto: silueta hueso con la fisura marcada en indigo.
>
> Fila 3, AGUJA: arpón organico de hueso y cobre, alargado y afilado, con dos membranas laterales pequenas y rigidas, no aletas de pez ni escamas. Punta de cristal menta palido, cuerpo con segmentos y un anillo de cobre. Sin ojos, sin branquias, sin forma de tiburon. Reposo: aguja horizontal en su celda, punta al frente. Desplazamiento: se inclina y comprime como un resorte. Descarga: la punta se extiende y el anillo de cobre se calienta al coral. Impacto: silueta hueso con la punta menta apagada.
>
> Fila 4, MANTO NACARADO: concha de nacar hueso con irisaciones menta muy desaturadas y bisagra de cobre, no una vieira de caricatura. Labio de manto blando y palido asomando por la abertura. Sin cara, sin ojos, sin sonrisa. Reposo: concha cerrada, placas encajadas. Desplazamiento: el labio se retrae y la concha gira unos grados. Descarga: la concha se abre como una valvula y deja ver un nucleo menta en el centro. Impacto: silueta hueso con las placas separadas en indigo.
>
> Las cuatro filas comparten la misma paleta y el mismo grosor de linea. Ninguna celda contiene proyectiles, chispas, explosiones ni texto. Los estados se diferencian por la pose, no por el color. Fondo magenta uniforme, sin sombras proyectadas.

**Negative prompt:**

> text, letters, labels, captions, names, numbers, watermark, signature, logo, UI, HUD, grid lines, cell borders, frame numbers, white background, checkerboard, drop shadow, glow, bloom, lens flare, neon, saturated cyan, electric blue, yellow, lime green, magenta highlights, rainbow, gradient background, cartoon, cute, mascot, eyeballs, pupils, teeth, mouth, human face, smile, crab, shark, fish, jellyfish, insect, terrestrial animal, scales, fins, gills, claws, legs, mech, robot, humanoid, front view, three-quarter view, isometric, perspective, anti-aliasing, blur, vector art, 3D render, photorealistic, text on sprites, borders around cells.

---

## 4. Prompt 2: ecos (4 x 3)

**Uso:** Codice, pestana Ecos. Tres filas (drift, volley, last-signal) y cuatro columnas: DERIVA, SALVA, RUIDO, DISOLUCION. Requiere conectar `encounterPortraits` a un atlas; el arte no entra solo.

**Formato:** 1024 x 768 px, cuadricula 4 columnas x 3 filas, celdas de 256 px, magenta #FF00FF, sin rejilla.

**Prompt:**

> Hoja de sprites 4 x 3 sobre magenta plano #FF00FF para el Codice de un bullet hell cenital. Tres ecos de ECO, una fila por eco, cuatro columnas de estado: DERIVA, SALVA, RUIDO, DISOLUCION. Un eco no es un enemigo: es la reimpresion fantasmal de la trayectoria de una nave, sin cuerpo solido ni dano. Vista cenital, nave orientada hacia arriba, centrada, misma escala en las 12 celdas. Pixel art de 96 a 128 px logicos, sin antialiasing, contorno indigo de 1 px, masa translucida hecha de bandas de senal y tramado, no de relleno opaco.
>
> Fila 1, DERIVA (Nodo 03): eco de una nave de rescate estilizada, silueta de flecha roma con dos alas cortas, dibujada solo con bandas horizontales menta #78d8c2 al 55 % de opacidad, huecos indigo, borde superior hueso muy tenue. Se lee como una impresion, no como un casco. DERIVA: la nave se inclina y deja una estela de 3 fantasmas desfasados. SALVA: la misma silueta con un fogonazo coral palido en la proa, sin proyectiles saliendo. RUIDO: la imagen se corta en bandas de 2 a 4 px, con pixeles menta dispersos y una linea de sync rota. DISOLUCION: solo quedan la mitad inferior y una nube de pixeles, opacidad 20 %.
>
> Fila 2, SALVA (Nodo 06): mismo lenguaje, pero el eco conserva el ritmo de una salva: tres marcas de descarga coral a un lado del casco, no balas. DERIVA: casco completo con tres pulsos coral en el flanco. SALVA: los tres pulsos se encienden en secuencia y el casco se abre en dos mitades de senal. RUIDO: interferencia coral y menta, bordes comidos. DISOLUCION: queda solo el rastro de los tres pulsos y un fragmento de proa.
>
> Fila 3, ULTIMA SENAL (Nodo 09): mismo lenguaje en cobre #ad7150 en lugar de menta, porque es el eco mas antiguo y el mas danado. DERIVA: casco completo pero con una grieta central. SALVA: la grieta se abre y el eco pierde un ala. RUIDO: bandas de cobre y indigo, una parte del casco repetida como error de impresion. DISOLUCION: pixeles de cobre dispersos, casi sin silueta, un ultimo nucleo hueso.
>
> Sin ojos, sin caras, sin motores encendidos, sin llamas, sin explosiones, sin texto. El fondo magenta queda limpio y uniforme; no hay halos ni resplandores.

**Negative prompt:**

> text, letters, labels, captions, numbers, watermark, signature, UI, grid, cell borders, white background, solid ship, opaque hull, detailed cockpit, pilot, human, face, eyes, mouth, engine flame, exhaust, explosion, sparks, bullets, projectiles, laser, neon, glow, bloom, lens flare, saturated cyan, blue, yellow, green, rainbow, cartoon, cute, vector art, 3D render, perspective, isometric, anti-aliasing, blur, gradient background.

---

## 5. Prompt 3: GEMINIS (Nodo 06), regeneracion 4 x 4

**Uso:** reemplaza `boss-geminis`. Contrato del renderizador generico (igual que LEVIATAN): fila 1 latido, fila 2 aviso (columnas 1-2) y descarga (columnas 3-4), fila 3 herida por tramos de 50 / 37,5 / 25 / 12,5 %, fila 4 colapso. Cada fila debe funcionar por separado; no es una animacion continua de 16 pasos.

**Formato:** 1254 x 1254 px, 4 x 4, celdas de 313 px, magenta #FF00FF, sin rejilla ni rotulos.

**Prompt:**

> Hoja de sprites 4 x 4 sobre magenta plano #FF00FF para el jefe GEMINIS de un bullet hell cenital. Un solo organismo de KRAKEN visto desde arriba a 90 grados, simetrico respecto a un eje vertical, centrado en cada celda, misma escala en las 16 celdas. GEMINIS es un organo doble: dos lobulos de caparazon de hueso y indigo, unidos por una membrana central coral, con costillas de cobre y un nucleo menta compartido en el centro. La membrana central es el corredor seguro que el jugador debe leer. No es un alienigena antropomorfo, no tiene cara, no tiene brazos, no tiene ojos con pupila. La silueta recuerda a dos pulmones o dos valvas enfrentadas, no a dos naves.
>
> Fila 1, latido: cuatro cuadros de respiracion lenta. Los dos lobulos se hinchan en oposicion, la membrana central se pliega y el nucleo menta late muy tenue. Sin proyectiles.
>
> Fila 2, aviso y descarga: columnas 1 y 2, aviso. Los lobulos se retraen hacia los lados y dejan ver dos anillos de carga coral en las juntas; la membrana se tensa. Columnas 3 y 4, descarga. Los lobulos se abren en abanico, la membrana central se separa y deja un corredor vertical limpio; salen dos chorros de presion coral y menta por los flancos, pegados al cuerpo, sin bolas de energia sueltas ni balas. El corredor central debe quedar libre y legible.
>
> Fila 3, herida: cuatro tramos. 50 %: una grieta recorre el lobulo izquierdo. 37,5 %: la membrana central esta desgarrada y el nucleo se ve. 25 %: el lobulo derecho cuelga y pierde una placa. 12,5 %: ambos lobulos fracturados, el nucleo menta expuesto y palido. Sin sangre, sin fuego.
>
> Fila 4, colapso: cuatro pasos de desprendimiento. Las placas se separan, la membrana se vacia y el nucleo pasa de menta a indigo. El ultimo cuadro es una carcasa hueca y simetrica, sin explosion.
>
> Paleta estricta: indigo #111728, hueso #e8e2d2, coral #c66c68, cobre #ad7150, menta #78d8c2 solo en nucleo y senales. Sin amarillo, sin azul electrico, sin violeta, sin verde neon. Luz superior suave, sombras indigo. Pixel art limpio, contorno indigo de 2 px, sin antialiasing. Fondo magenta uniforme.

**Negative prompt:**

> text, letters, labels, captions, grid, cell borders, white background, watermark, UI, yellow, gold, electric blue, cyan, purple, magenta glow, green neon, rainbow, projectiles, bullets, energy balls, lasers, explosions, fire, smoke, sparks, two separate creatures, twins with faces, humanoid, robot, mech, arms, hands, eyes, pupils, teeth, mouth, front view, three-quarter view, isometric, perspective, asymmetry, anti-aliasing, blur, bloom, lens flare, 3D render, vector art, cartoon.

---

## 6. Prompt 4: FORJA (Nodo 07), regeneracion 4 x 4

**Uso:** reemplaza `boss-forja`. Mismo contrato que GEMINIS. La hoja actual es una vista frontal de un torso mecanico con rotulos; el canon pide un organo cenital.

**Formato:** 1254 x 1254 px, 4 x 4, celdas de 313 px, magenta #FF00FF, sin rejilla ni rotulos.

**Prompt:**

> Hoja de sprites 4 x 4 sobre magenta plano #FF00FF para el jefe FORJA de un bullet hell cenital. Un solo organo de KRAKEN visto desde arriba a 90 grados, centrado, misma escala en las 16 celdas. FORJA es una prensa de placas: un anillo de seis placas de blindaje hueso e indigo, articuladas con bisagras de cobre, alrededor de un nucleo central de calor coral, no amarillo. Las placas se separan y se recomponen dejando zonas seguras. No es un torso humano, no tiene hombros, brazos, cabeza ni cara; es una corona mecanica organica, como una flor de metal y carne.
>
> Fila 1, latido: cuatro cuadros. Las seis placas encajan en una roseta cerrada; las juntas de cobre brillan al ritmo del nucleo coral. Sin llamas.
>
> Fila 2, aviso y descarga: columnas 1 y 2, aviso. Las placas se desbloquean, giran unos grados y muestran el calor coral en las juntas; el nucleo se comprime. Columnas 3 y 4, descarga. Las seis placas se abren radialmente y dejan un canal seguro en cruz; el nucleo ventila cobre y coral por el centro, sin bolas de fuego ni proyectiles sueltos. Las placas abiertas no deben tocar el borde de la celda.
>
> Fila 3, herida: 50 %: una placa agrietada. 37,5 %: dos placas fundidas y el nucleo visible. 25 %: tres placas desprendidas y el anillo deformado. 12,5 %: solo quedan dos placas y el nucleo coral palido. Sin sangre, sin humo.
>
> Fila 4, colapso: cuatro pasos. Las placas caen hacia fuera, el anillo se abre y el nucleo pasa de coral a indigo. El ultimo cuadro es un aro vacio con bisagras rotas.
>
> Paleta estricta: indigo #111728, hueso #e8e2d2, coral #c66c68, cobre #ad7150, menta #78d8c2 solo en un indicador de nucleo debil. Sin amarillo, sin naranja saturado, sin azul, sin verde neon. Luz superior suave, sombras indigo. Pixel art limpio, contorno indigo de 2 px, sin antialiasing. Fondo magenta uniforme.

**Negative prompt:**

> text, letters, labels, captions, grid, cell borders, white background, watermark, UI, humanoid, torso, shoulders, arms, hands, head, face, helmet, mech pilot, robot, yellow, orange, gold, electric blue, cyan, green neon, rainbow, fire, flames, explosion, smoke, sparks, bullets, projectiles, lasers, front view, three-quarter view, isometric, perspective, anti-aliasing, blur, bloom, lens flare, 3D render, vector art, cartoon.

---

## 7. Prompt 5: ESPECTRO (nave), correccion de paleta

**Uso:** reemplaza la celda de ESPECTRO en `ships.png`. La hoja actual trae verde neon; la nave debe entrar en la paleta y en el lenguaje de chatarra impresa por ECO.

**Formato:** 1024 x 1024 px, una sola nave centrada, vertical, punta arriba, magenta #FF00FF, sin rejilla.

**Prompt:**

> Sprite unico sobre magenta plano #FF00FF para una nave jugable de un bullet hell cenital. Nave de reconocimiento ESPECTRO, vista desde arriba a 90 grados, punta arriba, centrada, silueta de daga estrecha con dos aletas cortas y una cola de dos estabilizadores. Casco de indigo #111728 con placas de hueso #e8e2d2 en el borde de ataque, costuras de cobre #ad7150 y una sola rendija de sensor menta #78d8c2 muy pequena en la proa. Motor trasero con dos toberas de cobre y una llama coral apagada, no verde. La nave es sigilosa y funcional, no un caza generico: lineas limpias, asimetria minima, sin calcomanias. Pixel art de 128 px logicos, contorno indigo de 2 px, sin antialiasing, luz superior suave, sombra corta. Fondo magenta uniforme, sin texto, sin estrella, sin marca de agua.

**Negative prompt:**

> green, neon green, lime, emerald, fluorescent, cyan, electric blue, yellow, rainbow, glow, bloom, lens flare, text, letters, numbers, watermark, signature, UI, star, planet, background scenery, exhaust trail, smoke, multiple ships, front view, side view, three-quarter view, isometric, perspective, anti-aliasing, blur, vector art, 3D render, cartoon, toy.

---

## 8. Prompt 6: TALADRO (Nodo 03), opcional

**Uso:** solo si se quiere corregir la incoherencia de perspectiva de la v2. La hoja actual mezcla vista 3/4 en las filas 1-2 con un taladro hacia camara en la fila 3.

**Formato:** 1254 x 1254 px, 4 x 4, celdas de 313 px, magenta #FF00FF, sin rejilla ni rotulos.

**Prompt:**

> Hoja de sprites 4 x 4 sobre magenta plano #FF00FF para el jefe TALADRO de un bullet hell cenital. Un solo organo de KRAKEN visto desde arriba a 90 grados en las 16 celdas, misma escala y misma orientacion: cuerpo compacto de placas hueso e indigo con una broca espiral de cobre en la proa, mirando hacia abajo. No cambia a vista frontal ni a 3/4 en ningun cuadro; el ataque se lee por la compression del cuerpo y el giro de la broca, no por un cambio de camara.
>
> Fila 1, latido: cuatro cuadros de respiracion; la broca gira despacio, las placas se hinchan.
>
> Fila 2, aviso y descarga: columnas 1 y 2, aviso; el cuerpo se comprime, la broca se retrae y los anillos de cobre se encienden en coral. Columnas 3 y 4, descarga; el cuerpo se estira hacia abajo, la broca avanza y deja una estela de polvo indigo y menta, sin misiles ni balas.
>
> Fila 3, herida: 50 %: una placa de la broca salta. 37,5 %: la espiral se dobla. 25 %: el cuerpo pierde un flanco. 12,5 %: solo queda la broca y el nucleo menta expuesto.
>
> Fila 4, colapso: cuatro pasos; la broca se parte, las placas caen y el nucleo se apaga a indigo.
>
> Paleta estricta: indigo #111728, hueso #e8e2d2, coral #c66c68, cobre #ad7150, menta #78d8c2 solo en nucleo y estela. Sin amarillo, sin azul, sin verde neon. Pixel art limpio, contorno indigo de 2 px, sin antialiasing. Fondo magenta uniforme.

**Negative prompt:**

> text, letters, labels, captions, grid, cell borders, white background, watermark, UI, front view, three-quarter view, isometric, perspective, camera change, rotation between frames, drill toward camera, yellow, gold, blue, cyan, green neon, rainbow, bullets, missiles, projectiles, lasers, fire, explosion, smoke, sparks, anti-aliasing, blur, bloom, lens flare, 3D render, vector art, cartoon.

---

## 9. Postproceso

- Guardar las hojas en `assets/sprites/source/` con nombre ASCII, sin tildes ni espacios.
- Para `resistant`, sustituir `resistant_atlas.png` y regenerar con `py tools/process-sprite-atlases.py`; el pipeline ya recorta el fondo magenta y normaliza a 128 px. La hoja no debe traer texto ni rejilla.
- Para GEMINIS, FORJA y TALADRO, usar 1254 x 1254 y el mismo pipeline; el inset de 3 px elimina bordes.
- Para los ecos no hay pipeline: primero decidir si el Codice dibuja desde un atlas; luego ajustar `encounterPortraits` y `animateEncounterCodex`.
- Para ESPECTRO, regenerar la hoja de la nave y reemplazar solo esa celda; el atlas `ships.png` se rehace completo.
- Verificar siempre que no queden pixeles magenta, texto ni lineas de 1 px en los bordes de celda.
