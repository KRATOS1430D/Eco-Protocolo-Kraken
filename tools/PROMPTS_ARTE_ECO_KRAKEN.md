# Prompts de arte — Eco: Protocolo Kraken

## Carpeta de entrega

Guarda aquí las imágenes fuente generadas, sin sobrescribir archivos del juego:

`C:\dev\Kraken\assets\generated-imagery\`

Subcarpetas ya creadas:

- `final-cards/` — 5 escenas cuadradas, una por PNG.
- `final-badges/` — 5 insignias transparentes.
- `pilot-imprints/` — 4 retratos transparentes.
- `node-relics/` — 10 reliquias transparentes.
- `source/` — referencias opcionales copiadas por el usuario.

No guardes los resultados directamente sobre los atlas actuales. Cuando estén aprobados, se montarán en `assets/sprites/atlases/` con estos tamaños finales: finales `960×192` (5 celdas de 192); insignias `160×32` (5 de 32); pilotos recomendado `192×48` (4 de 48); reliquias `320×32` (10 de 32). Genera una imagen por prompt y luego recorta/ajusta con vecino más cercano para conservar píxeles duros.

## Referencias que puedes adjuntar al generador

Usa primero sprites auténticos del juego. La carpeta `source/` contiene copias para adjuntar sin buscar entre archivos del proyecto:

- Jefes (referencia principal de pixel art, silueta, materiales y paleta): `boss-vigia.webp`, `boss-colmena.webp`, `boss-taladro.webp`, `boss-espiral.webp`, `boss-carronero.webp`, `boss-geminis.webp`, `boss-forja.webp`, `boss-cancerbero.webp`, `boss-oraculo.webp`, `boss-leviatan.webp`.
- Diseño de naves: `04-naves.webp`.
- Objetos y formas de los Nodos: `05-objetos-nodos.webp`.
- Tentáculos del Leviatán: `06-tentaculos-leviatan.webp`.
- Lenguaje visual de insignias e iconos de interfaz: `08-logros-iconos.webp` y `09-iconos-hud.webp`.

Para evaluar una imagen nueva, adjunta de 2 a 4 referencias del mismo tipo: para reliquias, el sprite del jefe correspondiente; para retratos, naves y jefes; para escenas finales, varios jefes junto con objetos de Nodos y tentáculos. Los atlas viejos de finales e insignias se están reemplazando: no los uses como referencia. Tampoco uses portadas ni `nave-defensiva-abisal.png`; esta última fue una prueba aislada y no representa el estilo del juego.

## Guía visual común

Pega este bloque al final de cada prompt:

> Arte de videojuego en pixel art auténtico, no una ilustración suave con filtro de píxeles. Clusters de píxeles definidos, sombreado por planos, bordes duros, textura pintada píxel a píxel y lectura nítida al reducir. Mantener el lenguaje visual de Eco - Protocolo Kraken: cámara de terraformación orgánica y defensiva, biomecánica ósea, metal oscuro y restos de tecnología. Paleta principal #080d1a (abismo), #111728 y #171e30 (metal/paneles), #78d8c2 (bioluminiscencia), #d19a62 (ámbar óseo), #c66c68 y #a84e58 (alarma), #e8e2d2 (hueso). Sin texto, letras, números, logos ni marca de agua. No añadir marco de UI. Bordes de píxel nítidos, sin antialiasing ni blur.

## A. Cinco tarjetas de finales

Genera cada prompt como una ilustración individual de **192×192 px** (si el generador exige más resolución, cuadrada y luego bajar con vecino más cercano). La celda es opaca y llena: no añadir bandas negras, barras, márgenes vacíos ni recortes. Evitar texto porque el juego lo superpone aparte.

### A1 — `repair.png` — La cámara vuelve a respirar

```text
Escena cuadrada de pixel art para una tarjeta de final, 192×192. La nave pequeña del invasor está en reposo dentro de la Quinta Cámara de terraformación del Sector 5. Cámara orgánica defensiva, vacía de combate: arcos de costilla y conductos óseos rodean un pozo profundo; los conductos despiertan con una bioluminiscencia cian suave que se extiende como respiración y sanación. La nave se ve intacta y tranquila en el tercio inferior; no hay enemigo ni ojo gigante. Composición legible, detalle ambiental denso en bordes y centro despejado. Imagen llena hasta sus cuatro bordes, sin bandas ni marco. [Añade Guía visual común.]
```

### A2 — `breach.png` — Una señal atraviesa el manto

```text
Escena cuadrada pixel art de final, 192×192. Vista desde la Quinta Cámara hacia arriba: un haz estrecho de señal cian con núcleo ámbar perfora una compuerta/manto de hueso y blindaje; arriba de la rotura se abre espacio exterior oscuro con estrellas diminutas. Fragmentos de material óseo iluminados alrededor del agujero, sin explosión que oculte la escena. El haz conecta visualmente el abismo interior con el exterior. Cámara biomecánica defensiva, detalles ricos, siluetas claras. Rellenar todo el cuadro, sin bandas negras, viñeta vacía ni marco. [Añade Guía visual común.]
```

### A3 — `echo.png` — Eco elige esperar

```text
Escena cuadrada pixel art de final, 192×192. Tregua silenciosa dentro de la cámara abisal: de un lado, el ojo del LEVIATÁN, enorme pero calmado, con iris cian; enfrente, la silueta reconocible de una nave humana intacta. Entre ambos flotan exactamente tres fragmentos pequeños de memoria, cristales de luz cian/ámbar distintos y separados. Ninguno ataca; el espacio entre ojo y nave transmite duda y espera. Fondo de arquitectura ósea oscura, sin reutilizar una composición de tarjeta de jefe. Ojo y nave frente a frente, ambos visibles completos. Sin texto, bandas o marcos. [Añade Guía visual común.]
```

### A4 — `discharge.png` — La cámara se vacía

```text
Escena cuadrada pixel art de final, 192×192. El pozo vertical del Sector 5 queda completamente abierto y vacío después de la descarga. No hay jefe, ojo, nave ni silueta de guardián. Costillas y conductos óseos se separan hacia los lados, revelando un abismo profundo; cerca del fondo solo queda un último pulso cian muy tenue, casi extinguido, con unos pocos píxeles residuales. La lectura principal debe ser ausencia y silencio, no destrucción explosiva. Composición llena, detalle en paredes y profundidad clara, sin bandas ni marco. [Añade Guía visual común.]
```

### A5 — `cero.png` — Protocolo Cero / Nervio de cierre

```text
Escena cuadrada pixel art de final, 192×192, única y distinta de la tarjeta del ojo/Leviatán. La nave invasora está intacta, centrada y rodeada por un sello circular de protocolo Cero formado por segmentos cian y carmesí, como una señal permanente cerrándose. Debajo o detrás de la nave, el núcleo de reimpresión de ECO se apaga: su luz cian colapsa a un único pulso y una línea de señal queda inmóvil, permanente. No mostrar el ojo del Leviatán ni otro guardián. Sensación de cierre irreversible y sacrificio, no explosión. Imagen completa hasta el borde, sin bandas, marco ni texto. [Añade Guía visual común.]
```

## A.2 Cinco insignias

Genera cada una en **PNG 32×32 con transparencia real**. Símbolo compacto, centrado, con al menos 2 px de transparencia hasta el borde. Debe leerse a 24 px. Sin círculo/marco exterior salvo que forme parte del símbolo.

### A2.1 — `badge-repair.png`

```text
Icono pixel art 32×32 con transparencia: un brote/cámara ósea pequeño que vuelve a latir, núcleo cian y dos costillas color hueso con un acento ámbar. Silueta sencilla, contraste alto, margen transparente interno mínimo 2 px. [Añade Guía visual común.]
```

### A2.2 — `badge-breach.png`

```text
Icono pixel art 32×32 con transparencia: rayo de señal afilado perforando una placa oscura; núcleo cian y borde ámbar oscuro, sin contorno crema/blanco. Que el rayo sea inequívoco y no parezca una letra. Margen transparente mínimo 2 px. [Añade Guía visual común.]
```

### A2.3 — `badge-echo.png`

```text
Icono pixel art 32×32 transparente: ojo/visor cian calmado con tres pequeños puntos o cristales de memoria debajo. Diseño equilibrado, pocos píxeles, legible reducido. Margen de 2 px; no dibujar fondo ni marco. [Añade Guía visual común.]
```

### A2.4 — `badge-discharge.png`

```text
Icono pixel art 32×32 transparente: anillo de cámara abierto con un pulso cian minúsculo apagándose en el centro, sin criatura ni ojo. Silueta oscura, un acento ámbar. Centrado con 2 px de transparencia. [Añade Guía visual común.]
```

### A2.5 — `badge-cero.png`

```text
Icono pixel art 32×32 transparente: símbolo de sello cerrado, una línea de nervio que se apaga dentro de un aro segmentado cian y carmesí. Distinto del ojo y del rayo; muy legible en pequeño. Margen transparente mínimo 2 px. [Añade Guía visual común.]
```

## B. Cuatro Impresiones de Piloto

Genera PNG transparente **48×48 px** por retrato. Se montan en `192×48`, cuatro celdas horizontales. Vista frontal de casco/visor, nunca persona real. Mantén escala y encuadre consistentes, pero cambia silueta y detalles para que cada opción se distinga.

### B1 — `imprint-base.png` — Cero-5

```text
Retrato de sprite pixel art 48×48 transparente: casco frontal de reimpresión de piloto, simétrico y estándar, placas de metal azul-negro, visor cian tranquilo, pequeño núcleo óseo ámbar. Forma equilibrada y sin modificación de combate evidente. Debe parecer tecnología recuperada por ECO en Sector 5. Silueta centrada, 2 px de margen transparente; sin busto largo ni texto. [Añade Guía visual común.]
```

### B2 — `imprint-vigia.png` — Vigía

```text
Retrato de sprite pixel art 48×48 transparente: casco de piloto táctico Vigía, más estrecho y atento que el estándar; visor horizontal cian, sensor ámbar lateral y placas de lectura biomecánicas. Silueta reconociblemente distinta de Cero-5, vista frontal, misma escala y centro. Sin rostro humano, 2 px de margen. [Añade Guía visual común.]
```

### B3 — `imprint-carronera.png` — Carroñera

```text
Retrato de sprite pixel art 48×48 transparente: casco Carroñera ensamblado con dos o tres placas recuperadas, remaches y una asimetría controlada; visor ámbar fragmentado con reflejo cian. Debe sentirse práctico y resistente, no sucio ni chistoso. Vista frontal, misma escala que los otros cascos, 2 px de margen. [Añade Guía visual común.]
```

### B4 — `imprint-fractura.png` — Fractura

```text
Retrato de sprite pixel art 48×48 transparente: casco Fractura intacto y operativo con una grieta carmesí visible en una placa y finas líneas cian de reimpresión estabilizando el visor. No destruir ni deformar el rostro/casco; sin rostro humano. Vista frontal, misma escala que los otros tres, 2 px de margen. [Añade Guía visual común.]
```

## C. Diez Reliquias de Nodo

Genera cada reliquia como PNG transparente **48×48**; se reducirá a celdas 32×32 con vecino más cercano y se montará una tira `320×32` (10 celdas). Cada una debe ser un objeto aislado, casi frontal, con contorno nítido y forma identificable en miniatura. Usa `cover-nodes.webp` como referencia de identidad del objeto y no como arte final; `cover-leviathan.webp` es referencia adicional solo para la décima reliquia.

### C1 — `relic-01-vigia.png` — Ojo de Vigía

```text
Sprite de reliquia pixel art 48×48 transparente: ojo biomecánico ovalado del Nodo Vigía, iris cian brillante en una montura de hueso y metal oscuro, pequeñas placas laterales de sensor. Objeto aislado, centrado; identidad de ojo inequívoca, no casco. [Añade Guía visual común.]
```

### C2 — `relic-02-colmena.png` — Alvéolo de Colmena

```text
Sprite de reliquia pixel art 48×48 transparente: un alvéolo hexagonal orgánico/armado de Colmena, interior ámbar con pequeño núcleo cian y paredes color hueso gastado. Objeto aislado; no dibujar un panal grande ni varios iconos. [Añade Guía visual común.]
```

### C3 — `relic-03-taladro.png` — Broca de Taladro

```text
Sprite de reliquia pixel art 48×48 transparente: broca biomecánica corta del Nodo Taladro, hélice metálica en espiral con punta ósea ámbar y ranuras cian. Orientación vertical, aislada y robusta; debe leerse como herramienta perforadora. [Añade Guía visual común.]
```

### C4 — `relic-04-espiral.png` — Hélice de Espiral

```text
Sprite de reliquia pixel art 48×48 transparente: pequeña hélice de cuatro palas curvas inspirada en el Nodo Espiral, metal azul-negro con eje cian y un borde ámbar. Vista frontal, simétrica y claramente distinta de la broca Taladro. Objeto aislado. [Añade Guía visual común.]
```

### C5 — `relic-05-carronero.png` — Garra de Carroñero

```text
Sprite de reliquia pixel art 48×48 transparente: garra mecánica orgánica de tres dedos curvos, con placas recuperadas, hueso claro y juntas carmesí apagado. Silueta compacta cerrada, aislada; no dibujar una mano humana. [Añade Guía visual común.]
```

### C6 — `relic-06-geminis.png` — Núcleos de Géminis

```text
Sprite de reliquia pixel art 48×48 transparente: dos núcleos gemelos pequeños unidos por un puente fino, uno cian y otro ámbar, contenidos por una estructura oscura simétrica. Deben verse exactamente dos núcleos del mismo tamaño. Objeto aislado. [Añade Guía visual común.]
```

### C7 — `relic-07-forja.png` — Crisol de Forja

```text
Sprite de reliquia pixel art 48×48 transparente: crisol biomecánico pequeño, recipiente de hierro oscuro con borde de hueso y una brasa cian-ámbar dentro. Forma de cuenco compacto con patas/costillas cortas; objeto aislado, no escena de horno. [Añade Guía visual común.]
```

### C8 — `relic-08-cancerbero.png` — Fauces de Cáncerbero

```text
Sprite de reliquia pixel art 48×48 transparente: fauces/cabeza de órgano defensivo compacta, mandíbula abierta con dos hileras cortas de dientes óseos y garganta cian oscura. Sin tres cabezas, sin sangre ni criatura completa; objeto frontal aislado y legible. [Añade Guía visual común.]
```

### C9 — `relic-09-oraculo.png` — Prisma de Oráculo

```text
Sprite de reliquia pixel art 48×48 transparente: prisma cristalino del Nodo Oráculo, forma geométrica facetada, centro cian luminoso y caras ámbar/hueso con sombras azul-negras. Silueta vertical y limpia, no ojo ni gema redonda. Objeto aislado. [Añade Guía visual común.]
```

### C10 — `relic-10-leviatan.png` — Tentáculo de Leviatán

```text
Sprite de reliquia pixel art 48×48 transparente: fragmento único de tentáculo del Leviatán, enrollado en una curva compacta con ventosas pequeñas color hueso y venas cian. No dibujar el monstruo completo ni un ojo. Silueta distinta de la garra: tentáculo flexible, objeto aislado. [Añade Guía visual común.]
```

## Negative prompt común

```text
photorealistic, 3D render, vector art, smooth gradients, anti-aliased edges, blurred pixels, painterly soft brush, text, typography, letters, numbers, watermark, logo, UI frame, black letterbox bars, cropped object, multiple copies, extra eyes, extra relics, human face, gore, bright white outline, neon rainbow palette, unrelated fantasy ornament
```

## Convención para guardar

Guarda el resultado de cada prompt con el nombre indicado en la subcarpeta correspondiente. Ejemplo:

`C:\dev\Kraken\assets\generated-imagery\final-cards\repair.png`

Mantén una imagen por archivo. No montes las tiras manualmente ni reemplaces los WebP actuales hasta que cada imagen se haya inspeccionado en el juego.
