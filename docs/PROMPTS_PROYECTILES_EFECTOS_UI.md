# Prompts de proyectiles, efectos e interfaz

Documento de trabajo para generar con ChatGPT las hojas de sprites que faltan.
Se apoya en `docs/DIRECCION_VISUAL_Y_BESTIARIO.md` y en `docs/PROMPTS_SPRITES_PENDIENTES.md`.

Fecha: 2026-10-22.

---

## 0. Cómo usar este documento

1. Abre un chat nuevo con ChatGPT en modo de generación de imágenes.
2. Pega **primero** el bloque de estilo que corresponda (A para combate, B para interfaz).
3. Pega **después** el prompt de la hoja que quieras generar.
4. Pide una sola imagen, sin explicaciones. Si el modelo se pone a escribir, responde: «Genera solo la imagen, sin texto».
5. Guarda el PNG en `assets/sprites/source/` con el nombre ASCII que indica cada hoja.
6. Cuando estén todas, avísame y yo las recorto, las paso a la paleta y las conecto al juego.

> Los prompts están escritos para que el resultado se pueda recortar automáticamente:
> fondo magenta plano, rejilla 4×4 exacta, sin líneas, sin texto y con margen en cada celda.
> No cambies esas cuatro condiciones aunque cambies el contenido.

Guías visuales del orden de cada hoja: `docs/guias_sprites/01_proyectiles.png` a
`06_ui_poderes_2.png`. Ábrelas al lado de ChatGPT para comparar celda por celda.

---

## 1. Contrato técnico del juego (para entender el orden)

El atlas `combat.png` actual es una rejilla **4×4 de celdas de 64×64 px** (256×256).
El código lo lee así:

| Fila | Contenido | Columnas |
| --- | --- | --- |
| 0 | Balas del jugador | 0 normal, 1 ancha, 2 perforante, 3 dirigida |
| 1 | Balas enemigas | 0 tono 1, 1 tono 2, 2 dirigida, 3 tono 3 |
| 2 | Impactos | 0 chispa, 1 escombros, 2 onda, 3 salpicadura |
| 3 | Recogibles | 0 chatarra, 1 vida/reparación, 2 poder, 3 dron/enjambre |

La hoja 1 respeta ese orden exacto, así que sustituye a `combat.png` sin tocar el código.
Las hojas 2 y 3 son animaciones nuevas: llevan 4 fotogramas por fila y necesitan un pequeño
cambio en `js/interface.js` para reproducirlas (lo hago yo cuando llegue el arte).
Las hojas de interfaz son independientes y se usan como iconos o como `border-image` en CSS.

Tamaños finales recomendados:

| Hoja | Rejilla | Celda final | Atlas |
| --- | --- | --- | --- |
| 1 Proyectiles | 4×4 | 64 px | `combat.png` (256×256) |
| 2 Explosiones | 4×4 | 64 px | `effects-explosions.png` (256×256) |
| 3 Energía | 4×4 | 64 px | `effects-energy.png` (256×256) |
| 4 Iconos HUD | 4×4 | 64 px | `ui-icons.png` (256×256) |
| 5 Poderes 1/2 | 4×4 | 64 px | `ui-powers-1.png` (256×256) |
| 6 Poderes 2/2 | 4×4 | 64 px | `ui-powers-2.png` (256×256) |
| 7 Marco | 1 imagen | 512 px (borde 64) | `ui-frame.png` |
| 8 Botones | 4×4 | 256 px | `ui-buttons.png` (1024×1024) |
| 9 Cursores | 4×4 | 64 px | `ui-cursor.png` (256×256) |

---

## 2. Bloque de estilo A — proyectiles y efectos

Pegar al inicio de cada prompt de combate.

```text
Actúa como pixel artist senior de "Eco - Protocolo Kraken", un bullet hell 2D con cámara cenital pura (top-down, 90 grados). Genera directamente UNA imagen cuadrada de 1024×1024 px (o 2048×2048 si tu generador lo permite), sin explicaciones ni texto adicional.

La imagen es una hoja de sprites con rejilla EXACTA de 4 columnas × 4 filas (16 celdas iguales), sin líneas de separación, sin marcos, sin números, sin letras, sin marcas de agua.

Reglas de dibujo:
- Vista cenital pura: nada de perspectiva, vista lateral, 3/4 ni escorzo.
- Pixel art nítido: píxeles duros, sin antialiasing, sin desenfoque, sin degradados, sin glow, sin sombras proyectadas, sin texturas ruidosas.
- Colores planos, máximo 3 tonos por material (base, luz, sombra), siempre en bloques duros. El brillo se consigue con tonos planos más claros, nunca con difuminado.
- Contorno de tinta #111728 de 1–2 px en los sprites sólidos. Los efectos de energía pueden no llevar contorno, pero deben tener un borde definido.
- Fondo magenta puro #FF00FF, perfectamente uniforme, en TODA la hoja. El magenta solo es fondo, nunca parte de un sprite.
- Cada sprite va centrado en su celda, con al menos 24 px de margen de fondo por lado (5 % de la celda). Nada toca los bordes.
- Misma escala, mismo grosor de línea y mismo estilo en las 16 celdas.
- Orientación: las balas del jugador y el dardo dirigido enemigo se dibujan apuntando HACIA LA DERECHA, en horizontal. El juego los rota a la dirección de disparo. Los demás proyectiles enemigos son radialmente simétricos.
- No añadas pedestales, marcos, etiquetas, sombras ni decoración fuera del sprite.

Paleta EXACTA (no inventes colores):
hueso #e8e2d2 · hueso oscuro #c8bda9 · cian #78d8c2 · cian claro #b9e5d3 · azul #78869a · cobre #d19a62 · cobre oscuro #ad7150 · coral #c66c68 · coral oscuro #a84e58 · tinta #111728 · panel #171e30 · gris azulado #9ca9b4 · verde #a7c8ae · verde oliva #a9b887 · violeta #6a606c.

Estilo: tecnología orgánica de KRAKEN. Los proyectiles del jugador son chatarra impresa por ECO: metal frío, cobre, parches y un núcleo o acento cian. Los proyectiles enemigos son órganos: membranas, esporas, caparazones y tejido. Nada de naves dentro de las balas, nada de caras.
```

Negative prompt opcional (pegar al final si el modelo se desvía):

```text
NEGATIVE: perspective, side view, three-quarter view, isometric, gradients, soft shading, glow, bloom, lens flare, blur, anti-aliasing, drop shadow, text, letters, numbers, watermark, signature, logo, grid lines, cell borders, white background, black background, transparent background, cropped sprites, sprites touching cell edges, photorealism, 3D render, vector art, watercolor, cartoon, cute, mixed styles, spaceships inside bullets, faces, eyes with pupils, mouths.
```

---

## 3. Bloque de estilo B — interfaz

Pegar al inicio de cada prompt de UI.

```text
Actúa como pixel artist senior de interfaz para "Eco - Protocolo Kraken", un bullet hell 2D cenital con estética de tecnología orgánica de KRAKEN: placas de hueso, costuras de cobre, membranas cian y tinta índigo. Genera directamente UNA imagen cuadrada de 1024×1024 px (o 2048×2048 si tu generador lo permite), sin explicaciones ni texto adicional.

La imagen es una hoja de sprites con rejilla EXACTA de 4 columnas × 4 filas (16 celdas iguales), sin líneas de separación, sin marcos de celda, sin números, sin letras, sin marcas de agua.

Reglas de dibujo:
- Iconos sólidos, centrados y legibles a 24 px. La silueta debe explicar la función antes que el color.
- Contorno de tinta #111728 de 2 px.
- Colores planos, máximo 3 tonos por material. Sin degradados, sin glow, sin sombras, sin antialiasing.
- Fondo magenta puro #FF00FF, uniforme. El magenta solo es fondo.
- 24 px de margen mínimo por lado dentro de cada celda.
- Misma escala y mismo grosor de línea en las 16 celdas.
- Sin texto, sin letras, sin números, sin logos, sin marcas de agua.

Paleta EXACTA (no inventes colores):
hueso #e8e2d2 · hueso oscuro #c8bda9 · cian #78d8c2 · cian claro #b9e5d3 · azul #78869a · cobre #d19a62 · cobre oscuro #ad7150 · coral #c66c68 · coral oscuro #a84e58 · tinta #111728 · panel #171e30 · gris azulado #9ca9b4 · verde #a7c8ae · verde oliva #a9b887 · violeta #6a606c.

La interfaz debe parecer recuperada del propio Sector 5: placas de hueso, remaches de cobre, membranas cian y nervaduras índigo. Nada de interfaz futurista limpia, nada de cristal, nada de neón, nada de estilo móvil.
```

Negative prompt opcional:

```text
NEGATIVE: text, letters, numbers, labels, watermark, signature, logo, UI mockup, full screen, gradient, glow, bloom, blur, anti-aliasing, drop shadow, 3D, bevel, glass, chrome, neon, rainbow, white background, black background, grid lines, cell borders, photorealism, vector art, cartoon, cute, emoji, rounded mobile icons.
```

---

## 4. Hoja 1 — Proyectiles, impactos y recogibles

**Archivo:** `combat_nuevo.png` · **Rejilla:** 4×4 · **Celda final:** 64 px · **Atlas:** `combat.png`

**Uso:** sustituye el atlas actual sin cambios de código. Respeta el orden de filas y columnas.

```text
[BLOQUE A]

HOJA 1 — PROYECTILES, IMPACTOS Y RECOGIBLES.
Orden de lectura: izquierda→derecha, arriba→abajo.

FILA 1 — Disparos del JUGADOR. Todos apuntan HACIA LA DERECHA, en horizontal (el juego los rota a la dirección de disparo), y están centrados.
1. Dardo de pulso (disparo normal): proyectil horizontal compacto, punta a la derecha, cuerpo cian #78d8c2 con núcleo de hueso #e8e2d2, aletas cortas de azul #78869a y contorno #111728. Silueta de bala de plasma, no de nave. Ocupa ~80 % del ancho y ~45 % del alto de la celda.
2. Abanico (disparo ancho): proyectil ancho y corto en forma de media luna o abanico horizontal, punta a la derecha, cobre #d19a62 con interior de hueso #e8e2d2 y remaches #ad7150. ~75 % del ancho y ~50 % del alto.
3. Lanza perforante: aguja horizontal larga y fina, punta a la derecha, cian #78d8c2 y azul #78869a, con punta de hueso #e8e2d2 y dos aletas traseras. ~85 % del ancho y ~25 % del alto.
4. Buscador: pequeño misil orgánico horizontal, punta a la derecha, cuerpo azul #78869a, ojo cian #78d8c2 y aletas de cobre #d19a62. Debe leerse como misil, no como nave. ~70 % del ancho y ~45 % del alto.

FILA 2 — Disparos ENEMIGOS. Deben ser radialmente simétricos salvo el dardo dirigido.
1. Espora (tono 1): orbe redondo de hueso #e8e2d2 y verde oliva #a9b887, con poros oscuros #111728 y una membrana interior. Radialmente simétrico. ~60 % del ancho y ~60 % del alto.
2. Ciste de plasma (tono 2): orbe radial con púas cortas, cian #78d8c2, azul #78869a y núcleo claro #b9e5d3. Radialmente simétrico. ~65 % del ancho y ~65 % del alto.
3. Dardo dirigido: dardo alargado horizontal, punta a la DERECHA (el juego lo rota a la dirección de vuelo), azul #78869a, cobre #d19a62 y punta cian #78d8c2. ~75 % del ancho y ~28 % del alto.
4. Coraza coral (tono 3): orbe blindado radial, coral #c66c68 y cobre #ad7150, con remaches de hueso #e8e2d2 y centro oscuro #111728. Radialmente simétrico. ~65 % del ancho y ~65 % del alto.

FILA 3 — IMPACTOS. Un solo cuadro cada uno, radialmente simétricos.
1. Chispa de impacto pequeña: estrella de 4 puntas, cian #78d8c2 y hueso #e8e2d2, con esquirlas cortas. ~50 % del ancho y ~50 % del alto.
2. Estallido de escombros: trozos de cobre #d19a62 y hueso #e8e2d2 saliendo del centro, con huecos oscuros #111728. ~65 % del ancho y ~65 % del alto.
3. Onda de choque: tres anillos concéntricos cian #78d8c2 sobre azul #78869a, con núcleo de hueso #e8e2d2. ~65 % del ancho y ~65 % del alto.
4. Salpicadura orgánica: coágulos y trozos de coral #c66c68, azul #78869a y hueso #e8e2d2. ~65 % del ancho y ~65 % del alto.

FILA 4 — RECOGIBLES. Un solo cuadro cada uno, objetos sólidos.
1. Chatarra: placa de cobre #d19a62 doblada, con remaches de hueso #e8e2d2 y óxido #ad7150. ~55 % del ancho y ~55 % del alto.
2. Cápsula de reparación: bote vertical de hueso #e8e2d2 con cruz cian #78d8c2 y bandas de cobre #ad7150. ~45 % del ancho y ~65 % del alto.
3. Cristal de poder: cristal cian #78d8c2 y #b9e5d3 engarzado en una garra de cobre #d19a62. ~50 % del ancho y ~65 % del alto.
4. Cápsula de enjambre: contenedor oscuro #171e30 con ventana verde #a7c8ae y detalles cian #78d8c2. ~55 % del ancho y ~65 % del alto.

Recuerda: fondo magenta #FF00FF, sin texto, sin rejilla, 16 celdas iguales, sprites centrados con margen.
```

---

## 5. Hoja 2 — Explosiones animadas

**Archivo:** `effects_explosions.png` · **Rejilla:** 4×4 · **Celda final:** 64 px · **Atlas:** `effects-explosions.png`

**Uso:** cada fila es una animación de 4 fotogramas. Requiere un reproductor de animación nuevo.

```text
[BLOQUE A]

HOJA 2 — EXPLOSIONES ANIMADAS.
Cada FILA es una animación de 4 fotogramas (columna 1 → columna 4). Los 4 fotogramas de una misma fila deben estar centrados en el mismo punto y ocupar la misma caja: la animación no debe saltar ni desplazarse. Solo cambia la forma y el tamaño del efecto, nunca el centro.

FILA 1 — Explosión pequeña (enemigo común), 4 fotogramas:
1. Núcleo blanco-hueso #e8e2d2 con destello cian #b9e5d3 y 6 púas cortas.
2. Bola de fuego coral #c66c68 y cobre #d19a62, aún compacta.
3. Anillo cian #78d8c2 en expansión y escombros de cobre #ad7150 y hueso #e8e2d2.
4. Chispas dispersas y humo oscuro #171e30 con brasas coral #a84e58. Casi vacío.
Tamaño máximo del efecto: ~72 % de la celda.

FILA 2 — Explosión grande (jefe o guardián), 4 fotogramas:
1. Núcleo enorme de hueso #e8e2d2 con cruz de púas cian #78d8c2 y borde coral #c66c68.
2. Bola de fuego estratificada: coral #c66c68, cobre #d19a62 y oscuro #111728.
3. Doble onda de choque cian #78d8c2 y azul #78869a, con lluvia de escombros.
4. Humo oscuro #171e30 en colapso con brasas #a84e58 y una última chispa de hueso.
Tamaño máximo: ~88 % de la celda.

FILA 3 — Impacto en armadura enemiga, 4 fotogramas:
1. Punto de contacto: destello de hueso #e8e2d2 sobre cobre #d19a62.
2. Chispas radiales de cobre #ad7150 y cian #78d8c2.
3. Grieta en la placa: líneas oscuras #111728 y borde de hueso #e8e2d2.
4. Esquirlas que se separan y se apagan.
Tamaño: ~64 % de la celda.

FILA 4 — Fogonazo de cañón / carga, 4 fotogramas:
1. Chispa pequeña en el centro, hueso #e8e2d2.
2. Flor de 4 pétalos cian #78d8c2.
3. Estrella de 4 puntas grande, cian claro #b9e5d3 y hueso #e8e2d2, con borde #78d8c2.
4. Brasas cortas de cobre #d19a62 y cian que se apagan.
Tamaño: ~56 % de la celda.
```

---

## 6. Hoja 3 — Energía, escudos y evasión

**Archivo:** `effects_energy.png` · **Rejilla:** 4×4 · **Celda final:** 64 px · **Atlas:** `effects-energy.png`

**Uso:** animaciones de 4 fotogramas. Igual que la hoja 2.

```text
[BLOQUE A]

HOJA 3 — ENERGÍA, ESCUDOS Y EVASIÓN.
Cada fila es una animación de 4 fotogramas, con el mismo centro y la misma caja en los cuatro.

FILA 1 — Escudo del jugador impactado:
1. Destello de contacto en el borde superior del escudo, hueso #e8e2d2.
2. Arco de energía cian #78d8c2 sobre un anillo azul #78869a.
3. Anillo completo con grietas cian claro #b9e5d3 y una muesca.
4. El anillo se disuelve en partículas cian.
El escudo debe leerse como una cúpula o aro protector, no como un planeta.

FILA 2 — Pulso EMP / contención:
1. Punto blanco hueso #e8e2d2.
2. Anillo cian #78d8c2 fino con 4 arcos eléctricos.
3. Anillo grueso cian #b9e5d3 y azul #78869a con descargas radiales.
4. Anillo tenue que se abre y se apaga.
Debe ser radialmente simétrico.

FILA 3 — Estela de evasión (dash):
1. Silueta de la nave solo con contorno de hueso #e8e2d2, muy simple.
2. Silueta rellena de cian #78d8c2 con líneas de velocidad.
3. Estela alargada cian #b9e5d3 y azul #78869a, con 3 líneas horizontales.
4. Restos de la estela en cian apagado.
No dibujes una nave detallada: es una estela o afterimage.

FILA 4 — Singularidad / pozo gravitatorio:
1. Punto oscuro #111728 con un aro coral #c66c68.
2. Espiral de 2 brazos coral #a84e58 y cobre #ad7150.
3. Espiral completa con aro cian #78d8c2 y centro negro #080d1a.
4. Aro exterior que se deshace en partículas.
Debe ser radialmente simétrico.
```

---

## 7. Hoja 4 — Iconos de HUD

**Archivo:** `ui_icons.png` · **Rejilla:** 4×4 · **Celda final:** 64 px · **Atlas:** `ui-icons.png`

**Uso:** iconos de estado, controles e información. Se pueden usar en el HUD DOM o dibujar en canvas.

```text
[BLOQUE B]

HOJA 4 — ICONOS DE HUD.
Cada icono es un símbolo sólido y centrado, legible a 24 px, con contorno #111728. Sin texto, sin letras, sin números.

FILA 1 — Estado del piloto:
1. Vida / reimpresión: corazón orgánico o cápsula de rescate, coral #c66c68 y hueso #e8e2d2.
2. Escudo: escudo hexagonal o placa de hueso #e8e2d2 con núcleo cian #78d8c2.
3. Chatarra: tuerca o placa de cobre #d19a62 con remaches.
4. Graze: tres esquirlas finas cian #78d8c2 rozando un arco de hueso #e8e2d2.

FILA 2 — Controles:
1. Foco: retícula de 4 esquinas cian #78d8c2 con punto central de hueso.
2. Evasión: doble chevrón cian #78d8c2 con estela azul #78869a.
3. Audio activo: altavoz de hueso #e8e2d2 con ondas cian #78d8c2.
4. Audio silenciado: el mismo altavoz con una barra coral #c66c68 en diagonal.

FILA 3 — Información:
1. Pausa: dos barras verticales de hueso #e8e2d2 en un marco de cobre #ad7150.
2. Puntuación: estrella o insignia de cobre #d19a62 con centro cian #78d8c2.
3. Amenaza: ojo de KRAKEN, hueso #e8e2d2 con iris coral #c66c68.
4. Nodo / sector: hexágono azul #78869a con núcleo cian y 3 puntos.

FILA 4 — Rutas de salida:
1. Reparación: cruz cian #78d8c2 dentro de un círculo de hueso #e8e2d2.
2. Ruptura: rayo o brecha coral #c66c68 partiendo una placa azul #78869a.
3. Memoria: tres arcos concéntricos cian #78d8c2 (eco).
4. Descarga: espiral descendente cobre #d19a62 y coral #a84e58.
```

---

## 8. Hoja 5 — Iconos de poderes (1/2)

**Archivo:** `ui_powers_1.png` · **Rejilla:** 4×4 · **Celda final:** 64 px · **Atlas:** `ui-powers-1.png`

**Uso:** los 16 primeros poderes, en el orden exacto de `NK.POWERUP_ORDER`.

```text
[BLOQUE B]

HOJA 5 — ICONOS DE PODERES, PARTE 1.
16 iconos, en este orden exacto de lectura:

1. RÁFAGA (rapid): tres chevrones o rayos apilados, cian #78d8c2.
2. TRIPLE (triple): tres proyectiles divergiendo de un mismo punto, cobre #d19a62 y cian #78d8c2.
3. ESCUDO (shield): placa hexagonal de hueso #e8e2d2 con núcleo cian #78d8c2.
4. VIDA (life): corazón orgánico o cápsula, coral #c66c68 y hueso #e8e2d2.
5. EMP (emp): anillo con cuatro arcos eléctricos, cian #78d8c2.
6. REPARACIÓN (repair): cruz cian #78d8c2 dentro de un círculo de hueso #e8e2d2.
7. PRISMA (prism): triángulo que divide un haz en tres, cian #78d8c2 y coral #c66c68.
8. PERFORANTE (pierce): flecha que atraviesa una placa, cobre #d19a62 y hueso #e8e2d2.
9. PUNTERÍA (aim): retícula con punto central, cian #78d8c2.
10. DRON (drone): pequeña cápsula compañera con un ojo, azul #78869a y cian #78d8c2.
11. LÁSER (laser): barra de haz enfocado con emisor, coral #c66c68 y cian #78d8c2.
12. CADENA (chain): dos o tres anillos enlazados con un arco, cian #78d8c2 y cobre #d19a62.
13. IMÁN (magnet): imán en U con polos de cobre #d19a62 y coral #c66c68.
14. ESPEJO (mirror): dos esquirlas simétricas enfrentadas, azul #78869a y cian #78d8c2.
15. SOBRECARGA (overdrive): turbina o engranaje con un rayo, cobre #d19a62 y coral #c66c68.
16. DIRIGIDO (homing): flecha curva con un ojo, cian #78d8c2 y coral #c66c68.

Todos los iconos comparten escala, grosor de línea y contorno #111728. Sin texto.
```

---

## 9. Hoja 6 — Iconos de poderes (2/2)

**Archivo:** `ui_powers_2.png` · **Rejilla:** 4×4 · **Celda final:** 64 px · **Atlas:** `ui-powers-2.png`

**Uso:** los 14 poderes restantes. Las dos últimas celdas deben quedar vacías (magenta).

```text
[BLOQUE B]

HOJA 6 — ICONOS DE PODERES, PARTE 2.
14 iconos, en este orden exacto de lectura. Las celdas 15 y 16 (fila 4, columnas 3 y 4) deben quedar completamente vacías de magenta, sin ningún dibujo.

1. CÁMARA LENTA (slow): reloj de arena con una gota viscosa, azul #78869a y cian #78d8c2.
2. SINGULARIDAD (singularity): espiral negra #111728 con aro coral #c66c68.
3. ECO (echo): tres arcos concéntricos cian #78d8c2.
4. MICELIO (mycelium): filamentos ramificados con esporas, verde #a7c8ae y cian #78d8c2.
5. NUDO (knot): nudo de tejido, hueso #e8e2d2 y cobre #ad7150.
6. VELO MUCOSO (mucus): membrana que gotea, verde #a7c8ae y cian #78d8c2.
7. SEÑUELO (decoy): silueta duplicada translúcida, azul #78869a y hueso #e8e2d2.
8. BRANQUIA (branchia): aletas branquiales, cian #78d8c2 y verde #a7c8ae.
9. HILO (thread): aguja con hilo, cobre #d19a62 y hueso #e8e2d2.
10. NÁCAR (nacre): placas de concha superpuestas, hueso #e8e2d2 y cian #78d8c2.
11. SONDA (sentry): ojo sobre un trípode, cobre #d19a62 y cian #78d8c2.
12. ECLOSIÓN (brood): racimo de huevos con larvas, verde oliva #a9b887 y cian #78d8c2.
13. PASO DE ORÁCULO (oracleStep): huella con un ojo, azul #78869a y cian #78d8c2.
14. SINAPSIS (synapse): nodo nervioso con chispas, cobre #c49b72 y coral #c66c68.

Todos los iconos comparten escala, grosor de línea y contorno #111728. Sin texto.
```

---

## 10. Hoja 7 — Marco de panel (nine-slice)

**Archivo:** `ui_frame.png` · **Formato:** una sola imagen 1024×1024 · **Uso:** `border-image` en CSS

**Uso:** marco para tarjetas, paneles y ventanas. Se corta en 3×3 y se estira sin deformarse.

```text
[BLOQUE B]

HOJA 7 — MARCO DE PANEL PARA INTERFAZ (NINE-SLICE).
IGNORA la regla de rejilla 4×4 y la regla de iconos del bloque anterior: esta hoja es UNA sola imagen, no una rejilla de sprites. Diseña un marco cuadrado para paneles de interfaz, estilo tecnología orgánica de KRAKEN:
- Borde uniforme de 128 px de grosor en los cuatro lados, para poder cortarlo en 3×3 y estirarlo sin deformarse.
- Esquinas con remaches y brackets de cobre #ad7150 y cian #78d8c2.
- Borde exterior de tinta #111728; borde interior de hueso #e8e2d2 y azul #78869a.
- Centro COMPLETAMENTE vacío de magenta #FF00FF, sin relleno, sin textura, sin texto.
- Los cuatro bordes deben ser simétricos y repetibles: el tramo central de cada lado debe poder alargarse sin cortes.
- Sin sombras, sin degradados, sin glow.
- No dibujes botones, texto, iconos ni nada dentro del marco.
```

---

## 11. Hoja 8 — Botones y pestañas

**Archivo:** `ui_buttons.png` · **Rejilla:** 4×4 · **Celda final:** 256 px · **Atlas:** `ui-buttons.png`

**Uso:** estados de botones y pestañas. Cada celda contiene una placa horizontal centrada.

```text
[BLOQUE B]

HOJA 8 — BOTONES Y PESTAÑAS.
IGNORA la regla de «iconos sólidos» del bloque anterior: esta hoja contiene placas de interfaz, no iconos. Rejilla 4×4. Cada celda contiene una placa horizontal centrada de ~420×140 px, con margen de fondo arriba y abajo. Sin texto, sin letras, sin iconos dentro de las placas.

FILA 1 — Botón principal (acción), 4 estados:
1. Normal: placa de cobre #d19a62 con borde de hueso #e8e2d2, remaches #ad7150 y una línea cian #78d8c2.
2. Hover: la misma placa, más clara, con el borde cian #b9e5d3.
3. Pulsado: placa hundida, sombra plana #ad7150 y borde interior oscuro #111728.
4. Deshabilitado: placa gris azulado #9ca9b4, sin cian y sin remaches brillantes.

FILA 2 — Botón secundario, 4 estados:
1. Normal: placa de panel #171e30 con borde azul #78869a y detalles cian #78d8c2.
2. Hover: borde cian #78d8c2 y remaches de hueso #e8e2d2.
3. Pulsado: placa más oscura #111728 con borde interior cobre #ad7150.
4. Deshabilitado: borde gris azulado #9ca9b4, sin cian.

FILA 3 — Pestaña, 4 estados:
1. Normal: forma de pestaña con muesca inferior, hueso #e8e2d2 y cobre #ad7150.
2. Hover: borde cian #78d8c2.
3. Activa: relleno cobre #d19a62 y línea cian #78d8c2.
4. Deshabilitada: gris azulado #9ca9b4.

FILA 4 — Botón de icono cuadrado, 4 estados:
1. Normal: placa cuadrada de 160×160 px centrada, panel #171e30 con borde hueso #e8e2d2.
2. Hover: borde cian #78d8c2.
3. Pulsado: relleno cobre #ad7150 y borde interior oscuro.
4. Deshabilitado: gris azulado #9ca9b4.
```

---

## 12. Hoja 9 — Cursores y retículas

**Archivo:** `ui_cursor.png` · **Rejilla:** 4×4 · **Celda final:** 64 px · **Atlas:** `ui-cursor.png`

**Uso:** retícula de foco, puntero, indicadores de jefe fuera de pantalla y marcadores de peligro.

```text
[BLOQUE B]

HOJA 9 — CURSORES Y RETÍCULAS.
16 iconos radiales o simétricos, legibles a 16–24 px, contorno #111728.

FILA 1 — Retícula de foco:
1. Fina: cuatro esquinas cian #78d8c2.
2. Gruesa: cuatro esquinas de hueso #e8e2d2.
3. Con punto central: esquinas cian y punto de hueso.
4. Con anillo: esquinas cian y anillo fino azul #78869a.

FILA 2 — Punteros:
1. Flecha clásica de hueso #e8e2d2 con borde #111728.
2. Mano o guante de cobre #d19a62.
3. Cruz de precisión cian #78d8c2.
4. Corchete de selección de hueso #e8e2d2.

FILA 3 — Indicadores de jefe fuera de pantalla:
1. Flecha a la izquierda, cobre #d19a62.
2. Flecha a la derecha, cobre #d19a62.
3. Flecha arriba, cobre #d19a62.
4. Flecha abajo, cobre #d19a62.

FILA 4 — Marcadores:
1. Círculo de aviso, hueso #e8e2d2.
2. Rombo de peligro, coral #c66c68.
3. Anillo de objetivo, cian #78d8c2.
4. Equis de bloqueo, coral #a84e58.
```

---

## 13. Tabla de integración

| # | Guardar como | Rejilla | Celda | Atlas generado | Conectar en |
| --- | --- | --- | --- | --- | --- |
| 1 | `combat_nuevo.png` | 4×4 | 64 | `combat.png` | `js/interface.js` (balas, impactos y pickups) |
| 2 | `effects_explosions.png` | 4×4 | 64 | `effects-explosions.png` | `js/entities.js` (`spawnSpriteEffect`) + `js/interface.js` (`drawSpriteEffect`) |
| 3 | `effects_energy.png` | 4×4 | 64 | `effects-energy.png` | `js/entities.js` (`spawnSpriteEffect`) + `js/interface.js` (`drawSpriteEffect`) |
| 4 | `ui_icons.png` | 4×4 | 64 | `ui-icons.png` | HUD (`index.html` + `css/game.css`) |
| 5 | `ui_powers_1.png` | 4×4 | 64 | `ui-powers-1.png` | `js/interface.js` `drawWorld` (powerups 0-15) |
| 6 | `ui_powers_2.png` | 4×4 | 64 | `ui-powers-2.png` | `js/interface.js` `drawWorld` (powerups 16-29) |
| 7 | `ui_frame.png` | 1 | 512 | `ui-frame.png` + `ui-frame-9.png` | `tools/process-combat-effects-ui.py` deriva el nine-slice 96×96; `border-image` en `css/game.css` |
| 8 | `ui_buttons.png` | 4×4 | 256 | `ui-buttons.png` | generado y disponible; no se aplicó a botones con texto porque las placas ornamentadas reducen la legibilidad |
| 9 | `ui_cursor.png` | 4×4 | 64 | `ui-cursor.png` | retícula de FOCO en `js/interface.js` (fila 0, columna 1) |

Nombres de archivo sin tildes, sin ñ, sin espacios. Todo en minúsculas.

### 13.1 Estado real de la integración

- **Balas y pickups**: `combat.png` ya estaba conectado. Las balas del jugador y el dardo enemigo homing se dibujan apuntando a la derecha y rotan con `atan2(vy, vx)`.
- **Explosiones**: filas 0 (pequeña), 1 (grande), 2 (impacto de armadura) y 3 (fogonazo). Se disparan al matar enemigos, al morir el jugador, al morir un jefe y al disparar.
- **Energía**: filas 0 (escudo), 1 (EMP), 2 (estela de evasiva) y 3 (singularidad). Se disparan en `damagePlayer`, `detonateEMP`, la evasiva y `spawnSingularity`.
- **Iconos HUD**: escudo, chatarra, graze y foco en el HUD; altavoz y pausa en los botones de esquina.
- **Powerups**: los 30 tipos usan `ui-powers-1.png` (índices 0-15) y `ui-powers-2.png` (16-29) según `NK.POWERUP_ORDER`, con base circular oscura para contraste.
- **Marco**: `ui-frame-9.png` es un nine-slice 3×3 de 32 px derivado del marco de 512. El CSS lo usa con `border-image` a 40 px en escritorio y 24 px en móvil.
- **Cursor**: la retícula de FOCO usa los corchetes de hueso de `ui-cursor.png` (fila 0, columna 1), con el anillo procedural como respaldo si el atlas no carga.
- **Botones**: el atlas `ui-buttons.png` se generó y se probó, pero las placas ornamentadas tapaban el texto de los botones del menú. Se dejó el estilo plano legible y el atlas queda listo para una pasada futura de botones solo-icono.

---

## 14. Cómo pedir correcciones sin perder la hoja

Cuando una hoja salga mal, no empieces de cero. Responde en el mismo chat:

- «Mantén exactamente la misma rejilla, el mismo orden y la misma paleta. Corrige solo X.»
- «El fondo debe ser #FF00FF puro, no rosa ni fucsia.»
- «Elimina el degradado: usa solo dos tonos planos por material.»
- «No añadas texto, letras, números ni líneas de rejilla.»
- «Haz los sprites un 15 % más grandes dentro de su celda, sin tocar los bordes.»
- «Los cuatro fotogramas de la fila 2 deben compartir el mismo centro y la misma caja.»
- «Cambia solo la fila 3; deja las otras tres filas intactas.»

Si el modelo insiste en añadir texto o rejilla, pídele la misma hoja «sin ninguna marca de agua,
sin números de celda y sin líneas de separación, solo los sprites sobre magenta».

---

## 15. Checklist de aceptación

Antes de guardar una hoja, comprueba:

- [ ] La imagen es cuadrada y la rejilla es 4×4 exacta.
- [ ] No hay líneas, marcos, números, letras ni marcas de agua.
- [ ] El fondo es magenta `#FF00FF` uniforme, sin degradado.
- [ ] Cada sprite está centrado y deja margen en su celda.
- [ ] Ningún sprite toca el borde de su celda.
- [ ] La paleta es la del juego (no hay amarillos, azules eléctricos ni verdes neón).
- [ ] La vista es cenital pura (sin perspectiva ni vista lateral).
- [ ] Los proyectiles del jugador y el dardo dirigido enemigo apuntan hacia la derecha (el juego los rota).
- [ ] Los proyectiles enemigos no dirigidos son radialmente simétricos.
- [ ] Los cuatro fotogramas de una animación comparten centro y caja.
- [ ] El estilo y el grosor de línea son coherentes en las 16 celdas.

---

## 16. Postproceso (lo hago yo)

Cuando tengas las hojas:

1. Las guardo en `assets/sprites/source/`.
2. Recorto el magenta con la misma tolerancia que usa el pipeline actual.
3. Normalizo cada celda al tamaño final con `NEAREST`.
4. Empaqueto los atlas en `assets/sprites/atlases/`.
5. Conecto `combat.png` sin tocar el código; las animaciones y la UI requieren el cambio de dibujo.
6. Verifico en partida y en el códice, y regenero `Eco_Protocolo_Kraken.html`.

El recorte y el empaquetado ya están preparados en `tools/process-combat-effects-ui.py`:

```bash
py tools/process-combat-effects-ui.py
```

Lee las hojas de `assets/sprites/source/`, recorta el magenta, normaliza las celdas,
alinea los fotogramas de animación por fila y escribe los atlas en
`assets/sprites/atlases/`. Si una hoja no existe, la omite y sigue con las demás.
También acepta `--source` y `--out` para probar en una carpeta aparte.
