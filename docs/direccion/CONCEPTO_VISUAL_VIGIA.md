# Paquete de concepto visual - VIGÍA (Nodo 1)

Fecha: 2026-12-18.
Estado: **documento para revisión y aprobación del propietario**. No aprueba canon,
no inicia producción de arte final y no autoriza implementación del corte.
Cualquier pieza marcada como propuesta requiere decisión explícita antes de
producirse o integrarse.

Actualización 2026-12-18: el propietario respondió C1-C3 y C5-C7 (aprobadas con
matices); C4 (textos exactos) sigue pendiente. La producción definitiva y la
implementación del corte quedan en pausa hasta revisar la arquitectura de
experiencia (`EXPERIENCIA_Y_NAVEGACION_KRAKEN.md`,
`CAMPANA_Y_NARRATIVA_KRAKEN.md`, `PROGRESION_TECNICA_Y_ROADMAP_KRAKEN.md`).

Referencias: `AGENTS.md`, `docs/direccion/REGISTRO_DECISIONES_KRAKEN.md`,
`BIBLIA_VISUAL_KRAKEN.md`, `PIPELINE_ASSETS_KRAKEN.md`,
`PLAN_PRODUCCION_ARTE_KRAKEN.md`, `PAQUETES_TRABAJO_KRAKEN.md`.

Verificación de este documento: inspección de código y assets en el árbol local
(`HEAD 4016bad`, rama `feature/colmena-redesign`), sin modificar código, canon,
balance ni assets. No se ejecutaron pruebas de juego en esta fase documental.

---

## 0. Resumen ejecutivo y puerta de decisión

**Tesis visual de VIGÍA.** El Nodo 1 no es una mazmorra genérica ni un jefe con
decorado: es la **cámara de enfoque** de KRAKEN, el anillo que decide si una señal
entra o se borra. VIGÍA es su ojo; el escenario es su órbita, su párpado y su
mecanismo de enfoque. El jugador entra por abajo como una señal pequeña y ruidosa
en una arquitectura húmeda, oscura y expectante que parece estar mirándolo antes
de que el jefe aparezca.

**Decisión de dirección recomendada:**

1. Fondo mixto para VIGÍA: **1 ilustración maestra** (propuesta de trabajo 4:5,
   sin fijar resolución definitiva) + **capas procedurales de canvas** + scrim de
   legibilidad + fallback al fondo procedural actual.
2. **3 assets gráficos nuevos** para el corte: fondo VIGÍA, ilustración de apertura
   e ilustración de cierre/transición. **0 assets nuevos de gameplay**, **0 audio
   nuevo** y **0 ilustración nueva para la ficha de VIGÍA**: se reutiliza el atlas
   `boss-vigia` (y `boss-vigia-max` en ABISMO), ya verificado y de buena calidad.
3. Apertura: 1 tarjeta ilustrada, 3 líneas, 5–8 s de lectura, saltable, solo
   primera vez en campaña, consultable desde Archivo.
4. Ficha de jefe: tarjeta breve ligada a `entering`, con ojo animado del atlas
   existente; primera vez completa, reintentos/relectura compactos, saltable.
5. Cierre: 1 tarjeta breve no bloqueante en la pausa natural tras caer VIGÍA;
   primera vez, saltable, rejugable desde Archivo; luego banner/toasts actuales.
6. No se toca canon, balance, reglas, guardado v14 (solo campos opcionales) ni
   producción masiva antes de validar piezas de concepto y licencias/herramientas.

**Lo que se pide al propietario al final de este documento:** aprobar o ajustar el
concepto, los textos propuestos, la lista de assets y el alcance de validación
(sección 10). Hasta entonces este paquete queda como propuesta.

---

## 1. Base de decisiones y límites

### 1.1 Decisiones ya aprobadas por el propietario (2026-12-18)

| Clave | Decisión aprobada | Implicación para este paquete |
|-------|-------------------|-------------------------------|
| PD1 | Empezar por el corte vertical **VIGÍA (Nodo 1)** antes de los 10 Nodos. | Todo el concepto se limita al Nodo 1, su apertura, su presentación y su cierre/transición. |
| PD2 | Identidad híbrida y principios visuales aprobados; el estilo definitivo se valida con piezas de concepto reales. | Este documento fija marco y dirección; no sustituye la validación visual con 1–2 piezas de concepto. |
| PD3 | Fondo mixto aprobado conceptualmente (ilustración + capas procedurales + fallback); dimensiones y presupuestos pendientes de validación técnica. | La propuesta 4:5 y los pesos son objetivos de trabajo, no límites cerrados. |
| PD4 | Narrativa integrada, breve, saltable y consultable desde Archivo; frecuencia y operación a probar en VIGÍA. | Apertura y cierre se diseñan como piezas únicas y breves; se prueba su ritmo solo aquí. |
| PD5 | Tarjeta de presentación de jefe ligada a su entrada, con trato especial en reintentos. | Se conserva el estado `entering`; no hay cinemática larga; reintentos y CERO RELEE se acortan. |
| PD6 | Dirección de caos legible aceptada; probar solo en VIGÍA antes de extender. | Las reglas de contraste y zonas seguras se aplican a VIGÍA; no se cambian oleadas ni patrones en este concepto. |
| PD7 | Preservar guardado y compatibilidad; mantener v14 si es viable y migrar solo si es necesario. | Los flags nuevos son campos opcionales con valor por defecto; no hay rediseño de guardado. |
| PD8 | Preparación de publicación diferida; investigar licencias y condiciones de las herramientas de arte antes de producir en masa. | La producción de los 3 assets nuevos queda condicionada a esa investigación; no se publica nada en este paso. |

Decisiones P1–P5 (identidad híbrida, narrativa combinada, combate caótico, campaña
como eje y mejorar antes que ampliar) siguen vigentes. El canon de `AGENTS.md` no
cambia: Sector 5, KRAKEN, ECO, intruso, 10 Nodos, LEVIATÁN como defensa terminal,
SELLO, protocolos y textos en español natural siguen intactos.

### 1.2 Restricciones del encargo que este paquete respeta

- No se fija `1080x1920` como dimensión definitiva de fondo: se contrasta con el
  render real y se propone un formato de trabajo sujeto a capturas.
- Los presupuestos de peso y rendimiento son **objetivos iniciales de medición**,
  no límites aprobados.
- Se auditó calidad, dimensiones y uso real de los recursos existentes antes de
  proponer assets nuevos; solo se recomienda crear lo que no puede reutilizarse.
- La narrativa apoya al combate: no hay secuencias largas por Nodo ni diálogos que
  tapen la acción.
- Las propuestas se distinguen de lo aprobado; lo que toca texto nuevo o canon se
  marca como pendiente de aprobación.

---

## 2. Concepto ambiental de VIGÍA

### 2.1 Lo que ya es canon o configuración existente

- VIGÍA es el Nodo 1: `name: 'VIGIA'`, `title: 'El ojo que abre el sector'`,
  `shape: 'eye'`, módulo `aim`.
- Su texto de lore existente en `js/config.js`:
  > "El primer anillo no tiene ejercito: tiene un ojo. VIGIA decide si una senal
  > merece ser contenida o borrada. Su veredicto siempre es el mismo."
- Su memoria de jefe existente:
  > "La senal insiste en llamarse rescate. KRAKEN la clasifica como contaminacion."
- Su intro existente:
  > "VIGIA ha fijado su mirada en ti."
- Paleta de VIGÍA en `NK.BOSSES[0]`: casco hueso `#e8e2d2`, segundo casco granate
  `#a84e58`, tercer casco ciruela oscura `#382a3a`, fondo `#111728`, acento/core
  ámbar `#d19a62`, core2 granate `#a84e58`.

Estos datos no se modifican. La propuesta siguiente es lectura ambiental de ese
material, no canon nuevo.

### 2.2 Propuesta de lugar: "La cámara de enfoque"

**Idea rectora:** VIGÍA no vive en una sala cualquiera; la sala es el **socket**
del ojo. Es un anillo de observación biomecánico abandonado a medio cerrar, donde
la arquitectura de KRAKEN se pliega alrededor de un órgano que decide.

**Geografía visual (de abajo arriba):**

- **Umbral inferior:** el jugador entra por una membrana/compuerta blanda, oscura,
  con pliegues y residuo ámbar. Es el borde del invasor, no un escenario bonito
  para mirar.
- **Nave central:** un pasillo vertical despejado, húmedo y profundo, de poco
  contraste y formas amplias. Es la zona donde vivirán los proyectiles; debe
  sentirse como un fondo oscuro con niebla, no como un fondo con dibujos que
  compitan con las balas.
- **Paredes laterales:** anillos de enfoque concéntricos tallados en la carne-metal,
  nervios ópticos bajando como raíces, compuertas de calibración entreabiertas y
  restos de lentes. Aportan la escala de "cámara de sensor" y encuadran en
  horizontal.
- **Párpado superior:** una masa de membrana y placas parcialmente cerrada sobre
  el tercio superior, con luz fría filtrando por rendijas laterales, nunca por un
  foco central deslumbrante. Alberga la presencia de VIGÍA sin duplicar su ojo.
- **Fondo lejano:** niebla azul-carbón con estructuras apenas insinuadas, para dar
  profundidad y evitar que la cámara parezca un decorado plano.

**Regla de distinción:** VIGÍA es el ojo; la cámara es su órbita. No se dibuja un
segundo ojo gigante idéntico en el fondo. Los motivos son aberturas, anillos,
membranas, nervios y mecánica de enfoque. Tampoco es COLMENA (panales/sacos), ni
ESPIRAL (anillos hipnóticos), ni una sala de servidores genérica.

**Atmósfera:** silencio expectante, clínico y húmedo; grandeza orgánica fría, no
gore ni terror explícito. La cámara "parece mirar" mediante luz lenta y apertura
de diafragmas, sin añadir mecánicas, daño, seguimiento ni patrones nuevos.

### 2.3 Paleta y materiales para el fondo de juego

| Rol | Propuesta | Uso |
|-----|-----------|-----|
| Fondo profundo | `#0b1220`, `#111728`, `#171b2a` | Cámara, nave central, huecos |
| Medios orgánicos | ciruela apagada `#241f2e`, `#302733`, pizarra `#2b3645` | Párpado, membranas, placas |
| Acento frío | turquesa desaturado `#3a6668` / `#78d8c2` a baja opacidad | Filtraciones de lente, niebla, reflejos |
| Acento de memoria | ámbar apagado `#8f6a4d` / `#d19a62` a baja opacidad | Residuo de ECO, marcas de enfoque |
| Herida/tejido | granate oscuro `#5a3038` / `#a84e58` a baja opacidad | Párpado, nervios, bordes de membrana |
| Luz de referencia | hueso `#e8e2d2` solo como destello fino y escaso | Aristas muy localizadas, nunca masas |

**Reglas para el plano de juego:** el fondo es de **valor bajo y saturación
controlada**; el turquesa, el hueso y el coral brillantes quedan reservados a la
capa de gameplay (naves, balas, escudos, impactos). No se usan puntos o líneas
pequeñas y brillantes en la nave central (pueden confundirse con proyectiles). Los
detalles ricos viven en los bordes y en las zonas que el HUD tapa o que quedan
fuera del núcleo de acción, siempre por debajo de la luminancia de las entidades.

### 2.4 Composición pensada para el recorte real

El fondo no se diseña como una lámina 9:16 fija. Se propone un **maestro de trabajo
4:5** (sujeto a validación, ver sección 3) con tres zonas:

1. **Núcleo de composición (siempre visible en todos los modos):** rectángulo
   central de aproximadamente **54% del ancho × 45% del alto** del maestro. Es la
   "nave oscura": formas amplias, poco detalle, sin focos ni siluetas reconocibles
   que compitan con el combate.
2. **Bandas verticales (visibles en teléfono/tableta vertical, recortadas en
   16:9):** párpado superior y umbral inferior. Aportan la lectura de "cámara de
   VIGÍA" en retrato; aun así se mantienen oscuras y suaves porque en teléfono
   también son campo de balas.
3. **Bandas horizontales (visibles en PC/portátil/16:9, recortadas en teléfono):**
   paredes laterales con anillos de enfoque y nervios. Aportan escala y encuadre en
   horizontal; también se mantienen por debajo del brillo de las balas.

Esta división convierte el recorte en recurso compositivo: el retrato muestra
"párpado y umbral"; el paisaje muestra "paredes y anillos"; todos comparten una
nave central limpia.

---

## 3. Diseño de fondo, capas y arquitectura técnica

### 3.1 Hallazgo verificado del render actual

Inspección de `js/core.js` y `js/interface.js` (sin ejecutar navegador en esta
sesión):

- `NK.WORLD_SCALE = 1`: el mundo mide lo mismo que la vista; `camX = 0` y el jefe
  siempre queda en cuadro. No hay scroll horizontal real.
- `NK.layout.PRESETS`: `auto: null`, `phone: 390x900`, `pc: 1024x768`,
  `wide: 1920x1080`.
- `NK.canvas.resize()`: en `auto` usa `window.innerWidth/innerHeight`; en modo
  `centered` limita el ancho a `NK.MAX_GAME_WIDTH = 1920`. `DPR` se limita a 2.
- `buildBackground()` (`js/interface.js` ~492) crea un único fondo global
  procedural en `bgCanvas` de tamaño lógico `st.W × st.H`; no hay fondo por Nodo.
- `drawWorld()` (~2356) pinta primero `bgCanvas`, luego nebulosa, estrellas, zonas
  negadas, cometa, desgaste de cámara, haces, muros de jefe y espiral; las
  entidades y balas se dibujan después.
- `drawFrame()` (~3004) dibuja la escena a resolución lógica `viewW × viewH` y la
  escala con `imageSmoothingEnabled = false` al lienzo de salida de tamaño
  `viewW*DPR × viewH*DPR`.

**Consecuencia técnica importante:** en un móvil con DPR 2, el fondo se pinta en un
lienzo lógico de ~390 px de ancho y luego se amplía por vecino más cercano. Un
maestro de alta resolución no se verá nativo a DPR 2 en el pipeline actual; se verá
como ilustración de resolución lógica duplicada. Esto puede armonizar con el pixel
art, pero debe **validarse visualmente en móvil** antes de decidir si se acepta o
si se necesita una capa de fondo separada a DPR real (fuera del alcance inicial).

### 3.2 Matriz real de recorte (coverage central, sin recorte inteligente)

Porcentaje del maestro visible al cubrir la ventana manteniendo proporción y
recortando por el centro:

| Vista / preset | Relación V | Maestro 4:5 ancho × alto | Maestro 3:4 ancho × alto | Maestro 1:1 ancho × alto | Maestro 9:16 ancho × alto |
|---|---:|---:|---:|---:|---:|
| Teléfono 390×844 | 0.462 | 57.8% × 100% | 61.6% × 100% | 46.2% × 100% | 82.1% × 100% |
| Teléfono 390×900 (preset `phone`) | 0.433 | 54.2% × 100% | 57.8% × 100% | 43.3% × 100% | 77.0% × 100% |
| Teléfono 430×932 | 0.461 | 57.7% × 100% | 61.5% × 100% | 46.1% × 100% | 82.0% × 100% |
| Tableta 768×1024 | 0.750 | 93.8% × 100% | 100% × 100% | 75.0% × 100% | 100% × 75.0% |
| PC 1024×768 (preset `pc`) | 1.333 | 100% × 60.0% | 100% × 56.2% | 100% × 75.0% | 100% × 42.2% |
| Portátil 1366×768 | 1.779 | 100% × 45.0% | 100% × 42.2% | 100% × 56.2% | 100% × 31.6% |
| Portátil 1536×864 | 1.778 | 100% × 45.0% | 100% × 42.2% | 100% × 56.2% | 100% × 31.6% |
| `wide` 1920×1080 | 1.778 | 100% × 45.0% | 100% × 42.2% | 100% × 56.2% | 100% × 31.6% |
| Ultrawide 2560×1440 en `centered` | 1.778 | 100% × 45.0% | 100% × 42.2% | 100% × 56.2% | 100% × 31.6% |
| Ultrawide 3440×1440 en `centered` | 1.333 (1920×1440 tras tope de ancho) | 100% × 60.0% | 100% × 56.2% | 100% × 75.0% | 100% × 42.2% |

**Lectura:**

- `9:16` (incluido `1080x1920`) es mal maestro: en 16:9 solo muestra **31.6%**
  de su altura; se pierde el motivo principal y se desperdicia resolución.
- `1:1` recorta demasiado en teléfono (**43–46%** del ancho).
- `4:5` mantiene **54–58%** del ancho en teléfonos, **93.8%** en tableta y **45%**
  de alto en 16:9; es el mejor equilibrio entre retrato y paisaje.
- `3:4` es alternativa cercana: muestra más ancho en teléfono (58–62%) pero menos
  alto en 16:9 (42.2%) y pierde el encuadre de tableta al 100% exacto.
- **Propuesta de dirección:** usar **4:5 como formato maestro de trabajo** para
  `bg-node-01-vigia`, con zona segura central 54% × 45% y dimensiones de trabajo
  de 1600×2000 px (o 1440×1800 px). **No se fija como definitivo** hasta capturas
  reales en `full` y `centered`, presets `phone`/`pc`/`wide`, 9:16 y 16:9. El
  maestro 9:16 queda descartado como formato principal.

### 3.3 Arquitectura de capas propuesta (PD3, sujeta a validación)

Orden de dibujo de atrás hacia adelante, conservando el pipeline actual:

1. **L0. Fondo ilustrado:** `bg-node-01-vigia.webp` dibujado con cover y anclaje
   central en `bgCanvas` (o en el canvas que corresponda tras validar DPR). Si el
   asset no existe, falla o tarda, se usa el `buildBackground()` procedural actual
   sin bloquear el arranque.
2. **L1. Ambiente procedural VIGÍA (canvas, 0 assets):** nebulosa/bruma lenta,
   motas de polvo en luz, respiración de lentes laterales (periodo ~10 s, cambio
   de opacidad muy bajo), viñeta de borde y, si aplica, scrim de legibilidad en la
   nave central. Todo se apaga o reduce con `reduceMotion`; nada parpadea ni imita
   un proyectil.
3. **L2. Feedback de estado existente:** conservar desgaste de cámara, zonas
   negadas de ABISMO, cometa, haces, muros de jefe, espiral y cicatrices de hitos.
   Las cicatrices de hitos se mantienen como trazo procedural tenue sobre la base
   ilustrada para no perder el estado de la partida.
4. **L3. Gameplay:** jugador, enemigos, jefes, proyectiles, FX y partículas, ya
   existentes, por encima del fondo.
5. **L4. HUD y overlays DOM:** HUD, barra de jefe, banners, toasts, tarjetas
   narrativas y ficha de jefe, con los estilos actuales.

**Movimiento:** el fondo base es fijo (sin video ni animación pesada). El
movimiento viene de la capa procedural (niebla, polvo, pulso lento). No hay
paralaje horizontal porque el mundo no tiene scroll; no se fuerza uno artificial.

**Precarga y peso:** carga asíncrona con `Image`/decode; se puede precargar el
Nodo actual/siguiente sin bloquear controles; si falla, fallback procedural. La
tabla de configuración por Nodo (`NK.ATMOSPHERE` o equivalente en `js/config.js`,
o módulo corto si crece) guarda: clave de fondo, fallback, ancla, paleta/tinte,
tipo y densidad de partículas, pulso y scrim. No es canon.

**Configuración de VIGÍA propuesta:** partículas lentas de polvo/vapor en
turquesa y ámbar, densidad baja; pulso de lente en paredes laterales; scrim oscuro
suave en la nave central; sin destellos. Se validará que ningún patrón de VIGÍA
(`aimed`, `beam_calibration`, `fan`, `blink`, `predict`) pierda lectura.

---

## 4. Composición y zonas seguras para proyectiles

### 4.1 Geometría real de juego que condiciona el fondo

Verificado en código:

- Jugador: inicia en `x = W/2`, `y = H - clamp(H*0.18, 120, 180)`; límites de
  movimiento `x ∈ [22, W-22]`, `y ∈ [68, H-26]`.
- Jefe: `entering` inicia en `y = -150*scale`; `baseY = clamp(H*0.26, 150, 220)`
  (+40 en LEVIATÁN). VIGÍA ocupa la franja superior central.
- `st.W/H` equivalen al viewport lógico; no hay desplazamiento de cámara con
  `WORLD_SCALE = 1`.
- Proyectiles enemigos: en los emisores inspeccionados (`js/entities.js`, `js/bosses.js`) los radios rondan 4–6 px y los colores varían (`#e8e2d2`, `#78d8c2`, `#c66c68`, `#a84e58`, `#d1745a`, entre otros); el render les añade halo y aro en alto contraste.
- Barras/avisos: el HUD ocupa la parte superior fija (DOM); la barra de jefe se
  sitúa arriba (`top:108px`); los toasts van abajo a la derecha y los buffs abajo
  a la izquierda. Son zonas que el fondo no debe recargar.

### 4.2 Zonas de composición propuestas

**En coordenadas del maestro 4:5 (orientativas hasta validación de capturas):**

| Zona | Rango aproximado | Función | Regla de contraste |
|------|------------------|---------|---------------------|
| Núcleo de legibilidad | x 23–77%, y 27.5–72.5% | Visible en todos los modos; campo principal de balas | Valor bajo, formas amplias, sin puntos/líneas brillantes ni siluetas que parezcan proyectiles |
| Banda superior | y 0–27.5% | Párpado/arquitectura; en retrato coincide con zona de jefe/HUD | Detalle suave, sin foco brillante tras el jefe; el sprite de VIGÍA debe recortarse limpio |
| Banda inferior | y 72.5–100% | Umbral/membrana; en retrato coincide con zona de jugador | Muy oscura y uniforme bajo el jugador; sin texturas ruidosas en el centro |
| Bandas laterales | x 0–23% y 77–100% | Anillos/nervios; visibles sobre todo en horizontal | Detalle moderado, bajo valor; sin motivos pequeños de alto contraste |

**En coordenadas de viewport (para validar en capturas):**

- `0–16%`: techo de cámara/HUD; detalle permitido solo si queda detrás del HUD o
  en esquinas laterales.
- `16–30%`: zona de entrada y cuerpo de VIGÍA; fondo calmado, sin halo brillante
  inmediatamente detrás del casco hueso/granate.
- `30–70%`: campo principal de proyectiles; máxima limpieza y contraste potencial
  para balas y jugador.
- `70–100%`: zona de juego del jugador; sin adornos brillantes ni líneas que
  crucen la nave; el umbral inferior solo se insinúa en esquinas.

### 4.3 Reglas duras de legibilidad (propuestas para QA visual)

1. **Jerarquía de luminancia:** el fondo nunca compite con entidades. Los pixeles
   más claros del fondo en la nave de juego deben quedar por debajo del brillo
   típico de balas enemigas, jugador, impactos y HUD.
2. **Sin señuelos:** prohibido en la nave de juego cualquier punto o trazo fino y
   brillante que pueda leerse como bala (motas, brillos de lente, cables, reflejos
   especulares pequeños). Las luces son grandes, suaves y de bajo contraste.
3. **Colores de peligro reservados:** no usar grandes zonas saturadas de hueso,
   turquesa o coral en el campo de juego; los acentos vivos se reservan a
   gameplay. El granate de fondo es oscuro y sucio, no el coral brillante de las
   balas.
4. **Contraste medible:** objetivo inicial propuesto (no canon): en capturas de
   los momentos de mayor densidad, cada proyectil enemigo, proyectil del jugador,
   nave y tell debe conservar al menos **3:1** de contraste local frente al fondo
   que atraviesa. Si un patrón concreto falla, se ajusta el fondo/scrim o el
   entorno, nunca el patrón de combate sin aprobación.
5. **Alto contraste y movimiento reducido:** el fondo debe seguir siendo legible
   con `highContrast` y `reduceMotion`; el pulso lento se congela con movimiento
   reducido.
6. **Sin cambios de gameplay:** las zonas seguras son de arte y composición; no
   modifican hitboxes, patrones, oleadas, velocidades ni reglas en este paso.

---

## 5. Iluminación y atmósfera

**Dirección de luz propuesta:**

- **Luz clave fría:** difusa, desde una abertura lejana arriba-izquierda y desde
  rendijas laterales del párpado; ilumina membranas y aristas sin crear un foco
  central detrás del jefe.
- **Luz de memoria ámbar:** muy tenue, desde residuos de ECO en el umbral y
  laterales bajas; da calidez orgánica sin competir con el ámbar de recompensas.
- **Rebote granate:** en pliegues del párpado y nervios; sugiere tejido/herida,
  nunca sangre brillante.
- **Contraluz de escala:** niebla azul-carbón en el fondo lejano para separar
  planos; el centro de la nave queda más oscuro y limpio que los bordes.
- **Viñeta:** oscurecimiento progresivo hacia esquinas; ayuda a concentrar la
  lectura en la acción y tapa parte del detalle periférico.

**Movimiento ambiental (solo procedural):**

- Respiración de lentes/diafragmas con periodo largo (~10 s) y amplitud mínima.
- Deriva lenta de polvo/vapor; sin partículas rápidas ni estelas descendentes.
- La luz no sigue al jugador ni reacciona a sus disparos; no debe sugerir una
  mecánica inexistente. Puede atenuarse brevemente en la derrota del jefe como
  parte del beat de cierre, sin cambiar reglas.

**Iluminación en piezas narrativas (fuera de combate):** aquí sí se permite mayor
contraste y riqueza: la apertura juega con la escala (nave pequeña, luz fría de la
cámara, rastro ámbar de ECO); el cierre muestra el ojo apagándose y una luz ámbar
de reliquia que continúa hacia abajo.

---

## 6. Narrativa de apertura

### 6.1 Decisión y formato

Aprobado por PD4: narrativa integrada, breve, saltable y consultable desde Archivo;
frecuencia y operación se prueban en VIGÍA. Propuesta concreta:

- **Una sola tarjeta** al iniciar una incursión de campaña por primera vez en el
  perfil (`runMode === 'campana'`). No es una secuencia de varias pantallas.
- Se muestra **antes de habilitar la primera oleada**; el reloj de combate no
  corre mientras está abierta. Un botón primario `DESCENDER` y una acción
  secundaria `SALTAR` (misma acción de cierre) la quitan con un solo input.
- **No se repite** en reintentos ni en nuevas incursiones una vez vista; se marca
  como vista también al saltarla. Se puede rever desde Archivo.
- **Modos fuera de alcance:** `descarga`, `recitados`, `calibration` y CO-OP no
  reciben esta tarjeta en el corte; conservan su flujo actual. Si LA SEMILLA
  (Nodo 0 opcional) está activa, la apertura de campaña se muestra primero como
  marco y después el encuentro de LA SEMILLA sigue su curso existente, sin añadir
  otra escena obligatoria.
- **Duración de lectura:** 5–8 s; máximo 3 frases breves (~45–55 palabras). Sin
  auto-cierre mientras el jugador lee.

### 6.2 Texto propuesto (requiere aprobación del propietario)

Basado en `NK.LORE.intro`, `NK.BOSSES[0].lore` y `NK.BOSSES[0].intro` existentes.
No inventa canon nuevo; condensa y ordena el material ya presente. Se implementará
en ASCII si el build no es UTF-8 de punta a punta (verificar antes de integrar).

> **SECTOR 5 // PRIMER ANILLO**
>
> **SECTOR 5**
>
> La quinta cámara de terraformación de KRAKEN sigue activa. Tu flota entra en
> ella como una infección.
>
> ECO es una reimpresión incompleta: reconstruye tu nave con lo que recuerda de ti.
>
> El primer anillo no tiene ejército: tiene un ojo. VIGIA decide si tu señal se
> contiene o se borra.
>
> `[ DESCENDER ]`  `SALTAR`

**Nota de contenido:** cualquier cambio de estas frases es contenido visible y
requiere aprobación del propietario. Alternativa cero-riesgo: usar literalmente
`NK.LORE.intro` y `NK.BOSSES[0].lore` sin condensar, aunque la tarjeta sería más
larga (~70 palabras).

### 6.3 Composición de la ilustración de apertura (`scene-open-vigia`)

- **Registro:** ilustración atmosférica detallada (registro 2), no pixel art.
- **Escena:** vista desde la penumbra de la cámara; en primer plano/centro
  inferior, una nave pequeña y frágil (silueta pintada, escala mínima) frente a la
  inmensidad del párpado/anillo de enfoque entreabierto; luz fría de lente
  filtrando desde arriba/izquierda; rastro ámbar tenue de reimpresión de ECO
  alrededor de la nave. Sin disparos, sin jefes completos, sin texto ni UI
  incrustada, sin marcas de agua.
- **Encuadre:** maestro 3:2 (propuesta de trabajo 1800×1200 px); motivo principal
  en el centro y zona segura compatible con recorte horizontal/vertical de la
  tarjeta responsive. No fijar dimensión final hasta probar la tarjeta en móvil
  vertical y horizontal.
- **Emoción:** umbral, escala, curiosidad y una pizca de amenaza; no caos de
  combate. La ilustración debe apoyar la lectura de las 3 frases.
- **Fallback:** `assets/portada.webp` (1672×941, ya existente) recortada como
  fondo de tarjeta con scrim, o tarjeta solo texto sobre `#111728`.

### 6.4 Integración y Archivo

- Punto de entrada propuesto: `startRun()` en `js/director.js`, condicionado a
  campaña y a que la escena no esté vista; el resto de modos no cambia. Debe
  convivir con `seedPending` de LA SEMILLA sin bloquearlo ni duplicarlo.
- Guardado: `seenScenes` (array opcional en v14; claves `open-vigia`,
  `close-vigia`). Sin migración de versión si la validación de guardado acepta
  campos opcionales; si no, evaluar v15 con migración y QA (PD7).
- Archivo: añadir un plegable `Escenas de campaña` en el patrón existente
  `archiveFold` de `archiveMarkup()` (sección `overview`), con miniaturas de las
  ilustraciones runtime, título, texto y botón `REVER`. Las escenas no vistas
  aparecen veladas. Rever una escena desde Archivo no modifica `seenScenes` ni
  inicia una incursión; al cerrar vuelve al Archivo.
- Fallback de UI: si falta la ilustración, la tarjeta funciona solo con texto y
  fondo oscuro; si falla el DOM/overlay, la incursión debe poder iniciar igual
  (sin quedar atrapada).

---

## 7. Presentación de VIGÍA

### 7.1 Decisión y formato propuesto

PD5 aprobó tarjeta de presentación ligada a la entrada del jefe con trato especial
en reintentos. El estado real actual es un `div.boss-intro` centrado al 45%,
`width:min(440px,86vw)`, visible ~2.55 s y retirado a los 3.0 s, sin bloqueo de
entrada ni pausa; se invoca dos veces al aparecer el jefe (`startBoss()` y
`spawnBoss()`). Verificado en código: la segunda llamada **reemplaza** la
primera y reinicia sus temporizadores; el efecto real es una renovación del
aviso, no una duplicación visible simultánea. Aun así es un defecto de
implementación: debe quedar un solo disparo por aparición (corrección propuesta:
retirar la llamada de `startBoss()` conservando `hideThreat(true)`, y
centralizar la presentación en `spawnBoss()`).

**Propuesta de dirección:** conservar y refinar ese patrón DOM, no hacer
cinemática de pantalla completa. La ficha de VIGÍA será una **tarjeta de encuentro
híbrida** con:

- **Hero visual reutilizado:** el ojo de VIGÍA animado desde el atlas existente
  `boss-vigia.webp` (640×640, 4×4, 16 poses). Se usa solo la fila `idle` (loop de
  4 frames a ~2.1 fps) para no reutilizar poses de `warning`/`attack` que en
  combate significan tell de peligro. En ABISMO se usa `boss-vigia-max.webp`
  (256×256) con fallback a `boss-vigia.webp`.
- **Sin ilustración nueva para el corte:** el atlas ya tiene calidad alta,
  coherencia con el sprite de combate y cero coste de licencia/producción nuevo.
  Si el propietario prefiere una ilustración dedicada tras ver la ficha, se puede
  añadir después como pieza opcional `intro-boss-01-vigia` sin rehacer el sistema.
- **Contenido (reutilizando campos existentes de `NK.BOSSES[0]`):**
  - Kicker: `NODO 01 // PRIMER ANILLO` o `NODO 01 - CONTACTO HOSTIL` (a decidir;
    recomendación: `NODO 01 - CONTACTO HOSTIL` para conservar el lenguaje actual).
  - Nombre: `VIGÍA` (`def.name`).
  - Título/función: `El ojo que abre el sector` (`def.title`, ya existente).
  - Frase: `VIGIA ha fijado su mirada en ti.` (`def.intro`, ya existente).
  - Sin texto de lore nuevo obligatorio.
- **Composición:** tarjeta horizontal compacta en escritorio (visor cuadrado del
  ojo a la izquierda, bloque de texto a la derecha), apilada en móvil; fondo
  `#111728` con borde granate y acento turquesa/hueso de los tokens actuales;
  tipografía mono/sans existente; sin fuentes externas. Ancho máximo ~460–520 px,
  ancho móvil ~88vw, altura acotada para no tapar la zona del jugador.
- **Audio:** reutilizar `MUSIC_SCENES['jefe-1']` (tema de VIGÍA ya existente) y
  `sfxBossAlert`/SFX de entrada actuales; 0 assets de audio nuevos. Si más
  adelante se añade un stinger sintetizado, será sutil y sin archivo pesado.

### 7.2 Tempo, estados y reintentos (propuesta)

| Caso | Presentación | Duración / cierre | Input |
|------|--------------|-------------------|-------|
| Primera vez en el perfil (flag `seenIntros` sin Nodo 1) | Tarjeta completa con ojo animado, nombre, título, frase y stinger | Visible hasta que termine `boss.entering` o ~2.4 s (lo que ocurra primero), fade 0.2 s | Botón `SALTAR` visible; tecla de confirmar; **no** se descarta por mantener disparo pulsado |
| Reintento del mismo Nodo en la misma incursión (incluye CERO RELEE) | Tarjeta compacta: ojo estático pequeño + `NODO 01 - VIGÍA` + frase corta/título | ≤1.0–1.2 s, auto-cierre; nunca más que `entering` | Botón `SALTAR`; sin bloqueo de controles |
| Nuevas incursiones tras la primera (flag ya visto) | Igual que reintento: compacta por defecto | ≤1.0–1.2 s | `SALTAR`; ficha completa disponible en Archivo/Codex si se consulta |
| Modos `descarga`/`recitados`/`calibration`/CO-OP | Sin cambio en el corte; conservar comportamiento actual | Actual | Actual |
| ABISMO en campaña | Usa `boss-vigia-max` como hero; mismo texto/estructura | Igual que campaña | Igual |

**Reglas de integración:**

- Un solo disparo de la ficha por aparición de jefe: al implementar, eliminar la
  llamada duplicada entre `startBoss()` y `spawnBoss()` (hoy ambas llaman a
  `showBossIntro`), o centralizarla en el punto que corresponda.
- La ficha **no pausa la simulación ni roba input de combate**; el jefe sigue su
  `entering`. Si el jugador dispara, se mueve o evade durante la entrada, esas
  acciones deben funcionar con normalidad. El botón `SALTAR` es explícito y tiene
  área táctil cómoda; no se activa por mantener pulsado disparo.
- Si el atlas falla, la tarjeta muestra solo texto + marco CSS; si el DOM falla,
  la barra de jefe y el combate siguen sin depender de la ficha.
- La ficha no sustituye la barra de jefe ni los avisos de fase; se retira antes
  de que el combate pida lectura de patrones.

---

## 8. Cierre de VIGÍA y transición al Nodo 2

### 8.1 Flujo real actual tras derrotar a VIGÍA

Verificado en `js/director.js` y `js/interface.js`:

- `onBossDefeated(def)` con `def.id === 1`: reproduce explosión/colapso del jefe,
  genera la reliquia `OJO DE VIGIA` (`relics.spawnDrop`), avanza
  `state.nodeIndex = def.id` (queda apuntando al Nodo 2), actualiza récords,
  hito, memoria y toasts, limpia jefe/HUD de jefe y fija `bossCooldown = 2.6` y
  `spawnTimer = 1.6` (pausa natural antes de la siguiente oleada).
- No hay elección de ruta tras VIGÍA: las bifurcaciones actuales están en los
  Nodos 2, 5 y 8 (`routeGate`). El siguiente jefe es COLMENA (Nodo 2).
- Al final del cierre de Nodo, `onBossDefeated` llama a `beginEchoEvent(def.id)`;
  conserva ese flujo existente sin convertirlo en escena obligatoria.
- La reliquia se recoge en la arena y se registra en Archivo; su efecto es
  `OJO DE VIGIA` (graze en FOCO +12%).

### 8.2 Propuesta de cierre y transición

**Un solo beat narrativo breve**, solo la primera vez por perfil en campaña:

- **Disparo:** al caer VIGÍA, tras la explosión/colapso y aprovechando la pausa
  natural (`bossCooldown`/`spawnTimer`), sin retrasar la aparición de la reliquia
  ni bloquear su recogida.
- **Formato:** tarjeta compacta no bloqueante, misma familia visual que la ficha
  de jefe y la apertura; ilustración `scene-close-vigia` + 3 líneas breves +
  botón `SALTAR`/`CONTINUAR`. Se coloca en la franja superior-media (por debajo
  del HUD y por encima de la zona del jugador), nunca sobre la nave ni sobre la
  reliquia; en pantallas bajas se compacta.
- **Duración:** ~2.8–3.2 s, auto-cierre; un toque/clic en `SALTAR` o confirmar
  la cierra antes. No pausa la simulación ni bloquea controles; el jugador puede
  moverse y recoger la reliquia mientras tanto. Si la siguiente oleada empieza
  antes, la tarjeta se desvanece sin tapar la acción.
- **Mensajes existentes:** en la primera victoria, la tarjeta de cierre integra
  el golpe de victoria y sustituye visualmente al banner redundante
  `NODO 01 DESTRUIDO` para no duplicar mensajes; los toasts funcionales
  (hito, `ECO RECUERDA`, reliquia) siguen apareciendo en su pila actual. En
  victorias posteriores no se muestra la tarjeta y se conserva el banner actual.
- **Transición:** al cerrarse la tarjeta, el flujo continúa sin pantalla de carga
  ni pausa adicional; el Nodo 2 (COLMENA) sigue su curso normal. La tarjeta
  termina con un guiño visual a los panales de COLMENA, no con una cinemática.
- **Derrota y CERO RELEE:** si el jugador cae ante VIGÍA, no se muestra cierre;
  se conserva la pantalla de derrota, la muestra testigo y la lectura de KRAKEN
  actuales. Al reintentar en CERO, la ficha de jefe es compacta (sección 7.2).
- **Modos fuera de alcance:** sin tarjeta de cierre en `descarga`, `recitados`,
  `calibration` ni CO-OP en el corte; su flujo actual queda intacto.

### 8.3 Texto propuesto (requiere aprobación del propietario)

> **NODO 01 // CERRADO**
>
> **EL OJO SE CIERRA**
>
> VIGÍA ha caído. El primer anillo deja de mirar.
>
> La reliquia OJO DE VIGÍA queda registrada en tu incursión.
>
> Más abajo, los panales de COLMENA empiezan a abrirse.
>
> `[ CONTINUAR ]`

- Las dos primeras frases son nueva redacción de cierre (requieren aprobación).
- La tercera conecta con el Nodo 2 usando el motivo ya existente de COLMENA
  (`Los panales de COLMENA se estan abriendo.`).
- Alternativa cero-riesgo si no se aprueba texto nuevo: usar solo nombre de
  reliquia + `NODO 02 - COLMENA` y el banner actual, sin frases nuevas.

### 8.4 Ilustración de cierre (`scene-close-vigia`)

- **Registro:** ilustración atmosférica (registro 2), mismo lenguaje que la
  apertura.
- **Escena:** el párpado de VIGÍA cerrado/cediendo en la parte superior, luz fría
  apagándose; abajo, la nave pequeña se aleja hacia una profundidad más oscura
  con un punto ámbar de reliquia; al fondo, una insinuación muy tenue de panales
  ámbar/panal de COLMENA como gancho al Nodo 2. Sin texto, UI, marcas de agua ni
  criaturas completas de COLMENA.
- **Encuadre:** maestro 3:2 (propuesta 1800×1200), centro seguro; fallback a
  `portada-fondo.webp` recortada o tarjeta solo texto.
- **Emoción:** alivio contenido y curiosidad por lo que viene; no celebración
  ruidosa ni cierre definitivo de la campaña.

---

## 9. Recursos reutilizables (auditoría verificada)

Se inspeccionaron dimensiones, modo de color y peso de los archivos reales, y se
revisó visualmente la calidad de los candidatos principales. Conclusión: VIGÍA ya
tiene un atlas de jefe excelente que conviene conservar y reutilizar; las
ilustraciones de portada son buenas pero no sirven como fondo de Nodo por formato
y uso; la ilustración de LA SEMILLA es demasiado pequeña para escenas nuevas.

### 9.1 Assets existentes

| Recurso | Dimensiones / formato / peso | Calidad y uso actual | Veredicto para VIGÍA |
|---------|------------------------------|----------------------|----------------------|
| `assets/sprites/atlases/boss-vigia.webp` (y `.png` maestro) | 640×640 RGBA; WebP 200,074 B; PNG 604,414 B; rejilla 4×4 de 160 px; 16 poses | Ojo/membrana pixel art detallado, buena silueta y estados idle/warning/attack/damaged/collapse. Es el sprite de combate de VIGÍA. | **Reutilizar sin regenerar** en gameplay y como hero de la ficha de presentación (fila idle). Conservar maestro PNG y WebP sin pérdida. |
| `assets/sprites/atlases/boss-vigia-max.webp` (y `.png`) | 256×256 RGBA; WebP 54,100 B; PNG 138,094 B; rejilla 4×4 de 64 px | Variante terminal roja/carmesí de VIGÍA para ABISMO, buena calidad. | **Reutilizar** en ficha de presentación cuando `maxBossVariantActive()`; fallback a `boss-vigia`. |
| `assets/sprites/source/vigia_atlas.png` | 512×512 RGBA, 322,038 B | Fuente de referencia en `assets/sprites/source/`; el runtime usa los atlas de `atlases/`. | **No requerido en runtime**; referencia de paleta/motivos. No duplicar en atlas. |
| `assets/portada.webp` | 1672×941 RGB, 299,746 B; horizontal | Portada/landing de alta calidad, lado izquierdo oscuro para texto. | **Reutilizar como fallback** de la tarjeta de apertura/cierre; no sirve como fondo vertical del Nodo (paisaje y composición de portada). |
| `assets/portada-fondo.webp` / `portada-fondo-abismo.webp` | 1672×941 RGB, 262,814 B / 363,588 B; horizontales | Capas de portada (cueva/Kraken sin nave; variante ABISMO). | **Reutilizar como fallback** de escenas o fondo de tarjeta; no como fondo de juego. |
| `assets/portada-nave.webp` / `portada-polvo.webp` | 157×73 RGBA 5,108 B / 1672×941 RGBA 11,306 B | Capas de la landing; polvo para animación de portada. | **No usar** en VIGÍA (son piezas específicas de portada). |
| `assets/nave-defensiva-abisal.png` | 1152×864 RGB, 1,091,917 B | Ilustración de nave/defensa abisal para portada o promoción. | **No usar** en VIGÍA; referencia de escala/tono, no fondo. |
| `assets/sprites/atlases/ui-node0-intro.webp` | 256×128 RGBA, 29,670 B | Escena pequeña de LA SEMILLA en tarjeta de victoria. | **No usar** para apertura/cierre de VIGÍA por resolución; conservar para LA SEMILLA. |
| `assets/sprites/atlases/fx-semilla-open.webp` | 256×64 RGBA, 7,814 B (4×64) | Efecto de apertura de LA SEMILLA. | **No aplica** a VIGÍA; conservar sin cambios. |
| `assets/sprites/atlases/guardian-presagio.png` | 512×512 RGBA, 364,722 B | Atlas de guardián PRESAGIO (4×1). | **No usar** como jefe de VIGÍA; es guardián y tiene otro rol. |
| `assets/sprites/atlases/echoes.webp` | 640×480 RGBA, 36,370 B | Atlas de ecos de ECO (deriva/salva/última señal). | **Reutilizar sin cambios** si el flujo existente de eco se activa; no es escena narrativa. |
| `assets/sprites/atlases/ui-node-relics.webp` | 480×48 RGBA, 11,004 B; 10 celdas de 48×48 | Reliquias de los 10 Nodos, incluida `OJO DE VIGIA` (frame 0). | **Reutilizar** para el icono de reliquia en cierre/toast; no crear icono nuevo. |
| `assets/generated-imagery/node-relics/relic-01-vigia.png` | 48×48 RGBA, 1,326 B | Fuente individual de la reliquia de VIGÍA. | **Reutilizar como referencia**; el runtime sigue usando el atlas. |
| `assets/sprites/atlases/ui-ending-cards.webp` | 960×192 RGB, 307,986 B; 5 celdas de 192 | Tarjetas de finales de campaña. | **Fuera de alcance** de VIGÍA; no tocar. |
| `assets/generated-imagery/final-cards/breach.png`, `repair.png` | 192×192 RGB | Ilustraciones de finales del paquete generado. | **Fuera de alcance**; no usar como cierre de VIGÍA. |

### 9.2 Sistemas y código reutilizables

| Sistema | Ubicación real | Uso propuesto en VIGÍA |
|---------|----------------|------------------------|
| Fondo procedural + `bgCanvas` + `nebulaCanvas` | `js/interface.js` `buildBackground()`, `drawWorld()`, `drawFrame()` | Fallback íntegro y capas procedurales; no reescribir el render. |
| Cámara/layout | `js/core.js` `NK.layout.PRESETS`, `NK.canvas.resize()` | Base de la matriz de recortes; no cambiar presets en el corte. |
| Overlay/HUD/banners/toasts | `index.html`, `css/game.css`, `js/interface.js` | Reutilizar `overlay`, `panel-shell`, `boss-intro`, `showBanner`, `showToast` como base de tarjetas; nuevas clases solo donde haga falta. |
| Archivo | `js/interface.js` `archiveMarkup()`, `archiveFold()`; CSS de Archivo | Añadir plegable `Escenas de campaña` con miniaturas y botón `REVER`. |
| Ficha de jefe | `js/interface.js` `showBossIntro()` / `hideBossIntro()`; `js/bosses.js` `spawnBoss()` | Evolucionar la tarjeta; corregir doble llamada; usar `def.name`, `def.title`, `def.intro` existentes. |
| Audio | `js/core.js` `MUSIC_SCENES['jefe-1']`, `sfxBossAlert()`, SFX existentes | Reutilizar tema de VIGÍA y alertas; 0 assets externos. |
| Guardado v14 | `js/core.js` (validación/migración), `js/interface.js` `archiveMarkup()` | Campos opcionales `seenScenes`/`seenIntros`; sin romper desbloqueos. |
| Manifiesto/assets | `js/assets.js`, `tools/process-assets.js`, `tools/process-sprite-atlases.py`, `tools/generate-*.py` | Registrar fondos/escenas con fallback; convertir masters a WebP con Pillow; mantener atlas actuales intactos. |
| Build autónomo | `tools/build-standalone.ps1`, `tools/build-standalone.js` | Verificar que los WebP nuevos entren en el HTML offline y que los masters no se incrusten. |
| QA | `tools/check-all.js`, `qa-refs`, `qa-layout`, `qa-visible-width`, `qa-centered-mode`, `qa-save-transfer`/`qa-record-migration` | Mantener 4/4 y añadir comprobaciones específicas de assets/escenas en la implementación. |

---

## 10. Lista exacta de assets nuevos y especificaciones técnicas

### 10.1 Lista exacta (3 assets gráficos nuevos, 0 audio, 0 gameplay)

| # | ID / nombre | Ruta runtime propuesta | Maestro propuesto | Uso | Formato runtime y objetivo inicial de peso (a medir, no límite aprobado) | Fallback | Prioridad |
|---|-------------|------------------------|-------------------|-----|------------------------------------------------------------------------|----------|-----------|
| 1 | `bg-node-01-vigia` | `assets/backgrounds/bg-node-01-vigia.webp` | `assets/source-art/backgrounds/bg-node-01-vigia.png` | Fondo ilustrado del Nodo 1 en `buildBackground`/`drawWorld` | WebP con pérdida controlada (calidad ~82–86, método 6); 4:5 de trabajo, referencia 1600×2000 / 1440×1800; objetivo inicial 250–350 KB | Fondo procedural actual (`buildBackground`) | P0 |
| 2 | `scene-open-vigia` | `assets/scenes/scene-open-vigia.webp` | `assets/source-art/scenes/scene-open-vigia.png` | Ilustración de la tarjeta de apertura de campaña | WebP con pérdida controlada (calidad ~82–86); 3:2 de trabajo, referencia 1800×1200; objetivo inicial 180–280 KB | `assets/portada.webp` recortada o tarjeta solo texto | P0 |
| 3 | `scene-close-vigia` | `assets/scenes/scene-close-vigia.webp` | `assets/source-art/scenes/scene-close-vigia.png` | Ilustración de la tarjeta de cierre/transición | WebP con pérdida controlada (calidad ~82–86); 3:2 de trabajo, referencia 1800×1200; objetivo inicial 180–280 KB | `assets/portada-fondo.webp` recortada o tarjeta solo texto | P1 (necesario para el corte; puede entrar después que fondo y apertura) |

**Total runtime nuevo objetivo inicial:** ~0.6–0.9 MB; techo de trabajo inicial
~1.2 MB, **siempre como objetivo de medición, no como límite aprobado**. Los
masters PNG no se cargan en runtime ni deben incrustarse en el HTML autónomo.

**No son assets nuevos:** la ficha de VIGÍA (usa `boss-vigia`/`boss-vigia-max` y
CSS), la reliquia (usa `ui-node-relics.webp`), partículas/niebla/pulso (código
canvas), stinger/ambiente (WebAudio existente) y las tarjetas de UI (CSS).

### 10.2 Especificaciones por tipo

**Fondo de juego (`bg-node-01-vigia`):**

- Registro 2: pintura/ilustración atmosférica; sin pixel art mezclado dentro de
  la ilustración; sin texto, UI, logos, marcas de agua ni firmas.
- Maestro PNG sin pérdida (RGB; usar RGBA solo si se necesita una capa alfa real
  para composición, no para simular fondo). Guardar en `assets/source-art/` con
  ficha de dimensiones, paleta, ancla y fecha; excluir de runtime/build.
- Composición: maestro 4:5 de trabajo con zona central limpia 54%×45%, bandas
  verticales/horizontales según sección 2.4; sin elementos de alto contraste en
  el campo de juego; sin puntos o líneas brillantes que parezcan proyectiles.
- Runtime: WebP con pérdida controlada (calidad ~82–86, método 6, sin alfa
  innecesario); validar peso real y decodificación en móvil. El formato AVIF
  puede evaluarse como derivado futuro, pero no es requisito del corte.
- Integración: `buildBackground()`/`drawWorld()` con cover y anclaje; si el
  asset no carga o falla, fallback procedural actual; conservar capas de estado
  existentes (zonas negadas, haces, muros, desgaste, cicatrices de hitos).
- Medición pendiente: capturas en `auto/full` y `centered`, presets `phone`
  (390×900), `pc` (1024×768), `wide` (1920×1080), teléfonos 390×844/430×932,
  tableta 768×1024, portátil 1366×768; comprobar recorte real y DPR 2.

**Ilustraciones narrativas (`scene-open-vigia`, `scene-close-vigia`):**

- Registro 2: ilustración atmosférica; sin texto/UI/marcas de agua; sin mezclar
  sprites pixel art como elementos principales (la nave puede ser una silueta
  pintada coherente, no un sprite pixelado pegado).
- Maestro PNG sin pérdida RGB; propuesta de trabajo 3:2 (1800×1200 px), centro
  seguro para recorte de tarjeta responsive; dimensión final sujeta a prueba de
  la tarjeta en móvil vertical/horizontal y escritorio.
- Runtime WebP con pérdida controlada (calidad ~82–86); sin alfa salvo necesidad
  real; peso objetivo inicial 180–280 KB cada una. Fallback descrito arriba.
- Contenido aprobado antes de producir: guion visual de cada pieza + textos de
  la tarjeta (sección 6.2 y 8.3). Cualquier cambio de lore/texto requiere
  aprobación del propietario.

**Ficha de presentación de VIGÍA (sin asset nuevo):**

- Reutiliza `boss-vigia.webp` (640×640, 4×4) o `boss-vigia-max.webp` (256×256,
  4×4 en ABISMO); render pixel art con `imageSmoothingEnabled = false`, escala
  entera/limpia, sin blur. Solo fila idle para el hero; no usar filas de tell.
- Contenedor DOM/CSS con tokens existentes (`--bg`, `--panel`, `--text`,
  `--muted`, `--cyan`, `--gold`, `--pink`, `--mono`, `--sans`), sin fuentes
  externas. Responsive: horizontal en escritorio, apilada en móvil; no tapar la
  zona del jugador ni bloquear controles; `SALTAR` explícito y accesible.
- Texto desde `NK.BOSSES[0]` (`name`, `title`, `intro`); sin textos nuevos
  obligatorios. `seenIntros`/`seenScenes` opcionales en v14 para primera vez vs
  reintento; CERO RELEE y reintentos usan versión compacta.

**Integración de UI y guardado (contrato para implementación futura):**

- `js/interface.js`: rama de fondo por Nodo en `buildBackground`/`drawWorld`;
  capas ambientales y scrim antes de entidades; nuevas funciones de tarjeta de
  escena y ficha de jefe; plegable de Archivo; respetar `reduceMotion` y
  `highContrast`.
- `js/director.js`: abrir la tarjeta de apertura solo en campaña y primera vez;
  disparar el cierre tras VIGÍA sin pausar ni bloquear; no tocar reglas de
  oleadas, rutas, reliquias ni derrota.
- `js/bosses.js`: eliminar la doble llamada a `showBossIntro` al implementar;
  pasar variante de atlas/estado de reintento sin alterar IA, fases ni patrones.
- `js/core.js`: valores por defecto de campos opcionales y compatibilidad v14;
  no migrar versión salvo que la validación lo exija, con pruebas.
- `js/config.js`: datos de atmósfera/escenas y textos aprobados; no modificar
  canon, `NK.BOSSES[0]` salvo campos visuales no canónicos si se acuerdan.
- `js/assets.js`: registrar rutas runtime con `required: false` y fallback.
- `css/game.css`: estilos de tarjetas/Archivo; reutilizar tokens; estados
  responsive, alto contraste y movimiento reducido.
- `tools/`: conversión de masters a WebP con Pillow (ya disponible en el
  entorno de trabajo); si se añade script de proceso, documentarlo en
  `PIPELINE_ASSETS_KRAKEN.md`; verificar inlining en `build-standalone`.

**Convención de nombres:** minúsculas, guiones, sin espacios/acentos; fondos
`bg-node-XX-slug`; escenas `scene-<ambito>-<slug>`; presentaciones
`intro-boss-XX-slug` (solo si se aprueba ilustración dedicada futura); no añadir
sufijos redundantes tipo `-webp`; no duplicar assets por idioma/UI.

---

## 11. Dependencias, riesgos y decisiones pendientes

### 11.1 Dependencias antes de producir o implementar

1. **Aprobación del propietario de este paquete** (concepto, textos, lista de
   assets y alcance). Sin ella no se produce arte final ni se toca código.
2. **Validación visual con piezas de concepto reales (PD2):** antes de producir
   en masa, crear 1–2 piezas de concepto no definitivas (por ejemplo, una
   composición de fondo VIGÍA y una prueba de tarjeta) para validar grado de
   ilustración, paleta y legibilidad con el propietario. Este documento no
   sustituye esa validación.
3. **Condiciones de herramientas de arte y licencias (PD8):** investigar uso,
   licencia y coste de cualquier herramienta de generación/edición que se use
   para los masters antes de producir assets finales; declarar dependencia con
   coste, hosting, licencia y plan de caída si aplica. Los assets existentes se
   reutilizan tal cual; su licencia/procedencia queda pendiente para publicación.
4. **Infraestructura existente:** Canvas 2D, WebP, Pillow/OpenCV disponibles en
   el flujo de assets, sin backend ni red para VIGÍA; el HTML autónomo debe
   seguir funcionando offline. No se requieren frameworks ni servicios nuevos.
5. **Textos aprobados:** apertura, cierre y uso de `title`/`intro` existentes;
   validar codificación ASCII/UTF-8 según el build real.

### 11.2 Riesgos y mitigaciones

| Riesgo | Impacto | Mitigación propuesta |
|--------|---------|----------------------|
| El fondo compite con balas o esconde al jugador | Rompe la legibilidad del bullet hell | Zona central limpia, valor bajo, sin puntos/líneas brillantes, scrim procedural, prueba de contraste 3:1 y revisión de los patrones de VIGÍA. |
| El recorte en 16:9 o teléfono pierde el motivo principal | Identidad débil en algún dispositivo | Maestro 4:5 con núcleo 54%×45%; bandas específicas para retrato y paisaje; validación con capturas en todos los presets antes de fijar resolución. |
| DPR 2 del pipeline actual suaviza/pixeliza la ilustración | La ilustración se ve menos fina en móvil de lo esperado | Validar primero con el pipeline actual; si no convence, evaluar capa de fondo DPR separada como cambio acotado y medido, fuera del corte inicial. |
| Peso/rendimiento en móvil | Caídas de FPS o carga lenta | Objetivo inicial de peso (~1.2 MB total runtime), WebP optimizado, precarga asíncrona, liberar anterior si hace falta, partículas ligeras, medir FPS real; presupuesto no es límite aprobado hasta medir. |
| Ficha de jefe duplicada o demasiado larga | Interrumpe ritmo o tapa acción | Un solo disparo por aparición; duración atada a `entering`/≤2.4 s; sin pausa ni bloqueo; reintentos compactos; corregir doble llamada actual. |
| La tarjeta narrativa interrumpe/o se repite | Cansa en reintentos y CERO RELEE | Apertura solo primera vez en campaña, antes de oleada, saltable; cierre primera vez, no bloqueante, auto-cierre ~3 s; todo consultable en Archivo. |
| Incompatibilidad de guardado | Pérdida de progreso/desbloqueos | Campos opcionales con default; mantener v14 si la validación lo permite; migración solo si es imprescindible con QA de guardado. |
| Deriva estética o licencia de arte | Retrabajo o problema legal de publicación | Validar 1–2 piezas de concepto antes de lote; ficha visual cerrada; investigar condiciones de herramientas antes de producir; conservar masters y procedencia. |
| Dependencia de LA SEMILLA opcional | Apertura duplicada o bloqueada | Apertura de campaña es marco previo; el flujo de `seedPending`/LA SEMILLA se conserva y prueba en ambos caminos. |
| Build autónomo no incluye rutas nuevas o incluye masters | Falla offline o HTML inflado | Actualizar/verificar inlining en `build-standalone`; excluir `assets/source-art/`; probar HTML generado sin red. |
| Textos con mojibake | Visible en UI | Implementar en ASCII si el pipeline no es UTF-8; validar en build autónomo y capturas. |

### 11.3 Decisiones solicitadas al propietario

| # | Decisión | Recomendación de dirección |
|---|----------|----------------------------|
| C1 | ¿Se aprueba el concepto ambiental de VIGÍA como "cámara de enfoque/socket del ojo" y su paleta/atmósfera? | Sí; valida dirección antes de piezas de concepto. |
| C2 | ¿Se aprueba el maestro de trabajo 4:5 para el fondo (sin fijar resolución definitiva) y la zona segura 54%×45%? | Sí; 9:16 queda descartado por recorte extremo en 16:9. |
| C3 | ¿Se aprueba reutilizar `boss-vigia`/`boss-vigia-max` como hero de la ficha de presentación, sin ilustración nueva para VIGÍA? | Sí; mejor calidad/coste y coherencia con el sprite de combate. |
| C4 | ¿Se aprueban los textos propuestos de apertura y cierre, o se prefiere la alternativa cero-riesgo con textos existentes? | Aprobar textos propuestos o indicar cambios; no implementar sin confirmación. |
| C5 | ¿Se aprueba la lista exacta de 3 assets nuevos (fondo + apertura + cierre) y sus fallbacks? | Sí; posponer producción hasta validar concepto/licencias. |
| C6 | ¿Se autoriza crear 1–2 piezas de concepto no definitivas y revisar condiciones de herramientas de arte? | Sí, como siguiente paso previo a producción final. |
| C7 | ¿Se acepta el trato de reintentos/relectura compacto y la frecuencia "primera vez por perfil" con Archivo? | Sí; se probará frecuencia en VIGÍA antes de extender a otros Nodos. |

---

## 12. Criterios de aceptación

### 12.1 De este paquete (revisión documental)

- [ ] Cubre los 10 bloques pedidos: concepto ambiental, diseño de fondo/capas,
  composición/zonas seguras, iluminación, apertura narrativa, presentación de
  VIGÍA, cierre/transición, recursos reutilizables, lista exacta de assets nuevos
  y especificaciones técnicas, dependencias y criterios de aceptación.
- [ ] Separa con claridad lo aprobado (PD1–PD8, P1–P5, canon) de lo propuesto.
- [ ] No fija `1080x1920` como dimensión definitiva ni presupuestos como límites
  aprobados.
- [ ] No modifica canon, código, balance ni produce arte final.
- [ ] El propietario aprueba o ajusta C1–C7 y los textos.

### 12.2 Del corte VIGÍA cuando se autorice implementar (verificación futura)

**Funcional y compatibilidad**

- [ ] `node tools/check-all.js` -> `Total: 4/4 passed` (incluye `qa-refs`,
  `qa-layout`, `qa-visible-width`, `qa-centered-mode`, `qa-save-transfer` /
  `qa-record-migration` si aplica).
- [ ] Campaña CONTENCIÓN: portada -> apertura -> oleada/Nodo 1 -> ficha de VIGÍA
  -> combate -> derrota de VIGÍA -> cierre/transición al Nodo 2, sin errores de
  consola y con todos los pasos saltables.
- [ ] Guardado v14 existente carga sin perder naves, mejoras, Archivo, logros,
  reliquias ni récords; campos nuevos opcionales; CERO y ABISMO siguen jugables
  (smoke test y QA existente en verde).
- [ ] Sin assets nuevos, el juego usa fondo procedural, sprites y fallbacks de
  tarjeta; sigue jugable y sin errores.
- [ ] `descarga`, `recitados`, `calibration` y CO-OP no se rompen ni reciben
  escenas no aprobadas; LA SEMILLA opcional convive con la apertura.

**Visual, legibilidad y composición**

- [ ] Capturas/revisión en `full` y `centered`; teléfono 390×844, preset `phone`
  390×900, 430×932, tableta 768×1024, `pc` 1024×768, portátil 1366×768 y
  `wide` 1920×1080; sin recortes de motivos clave ni elementos fuera de zona
  segura.
- [ ] En los momentos de mayor densidad de VIGÍA (`aimed`, `beam_calibration`,
  `fan`, `blink` y `predict` en fase 2), proyectiles enemigos, jugador, escudos
  y tells conservan contraste local ≥3:1 frente al fondo (objetivo propuesto) y
  no hay elementos de fondo que parezcan proyectiles.
- [ ] El fondo se lee como VIGÍA y no como "la misma cámara oscura"; la ficha de
  jefe se siente un órgano con carácter; apertura y cierre tienen identidad
  propia sin tapar la acción.
- [ ] Modo `highContrast` y `reduceMotion`: texto legible, sin parpadeos nuevos,
  animaciones ambientales reducidas/quietas.

**Narrativa y UI**

- [ ] Apertura: 3 líneas máximo, lectura 5–8 s, un solo botón/acción para
  continuar/saltar, solo primera vez en campaña, se puede rever desde Archivo sin
  iniciar incursión ni alterar flags.
- [ ] Ficha de jefe: se muestra una sola vez por aparición; duración ≤2.4 s o
  hasta el fin de `entering`; no bloquea controles; no se descarta por mantener
  disparo pulsado; primera vez completa, reintentos/CERO RELEE compactos; en
  ABISMO usa `boss-vigia-max` con fallback; no usa poses de tell como decorado.
- [ ] Cierre: se muestra solo la primera vez en campaña; no bloquea controles ni
  recogida de reliquia; auto-cierre ~3 s; se salta con un input; no repite banner
  redundante; no aparece en derrota; el Nodo 2 sigue su flujo normal.
- [ ] Archivo: plegable `Escenas de campaña` con estados visto/velado,
  miniaturas y relectura; sin romper tabs, foco ni navegación existente.

**Técnico, peso y build**

- [ ] Assets nuevos en rutas runtime acordadas, registrados con fallback y
  documentados en ficha; masters fuera de runtime y del HTML autónomo.
- [ ] Objetivos iniciales medidos y reportados (no tratados como límite
  aprobado): peso de cada WebP, peso total nuevo, tiempo de carga/decodificación
  y FPS en escritorio/móvil; sin regresión medible frente a la línea base.
- [ ] `tools/build-standalone` genera HTML offline que incluye los WebP nuevos y
  funciona sin red; los masters no se incrustan.
- [ ] Sin dependencias externas nuevas de runtime no declaradas; si se usa
  herramienta/servicio para arte, queda declarado con coste, hosting, licencia y
  plan de caída.

**Validación del propietario (cuando exista corte jugable)**

- [ ] Responde la rúbrica de 6 preguntas (1–5) del corte VIGÍA: primeros 90 s,
  identidad del Nodo 1, VIGÍA como órgano con carácter, caos legible, ganas de
  ver el Nodo 2, apertura/presentación no estorban al repetir.
- [ ] Confirma textos, tono de ilustración y si la ficha reutilizada es
  suficiente o prefiere ilustración dedicada.

---

## 13. Próximo paso recomendado (sin ejecutar aún)

1. El propietario revisa este paquete y responde C1–C7.
2. Si se aprueba, dirección prepara 1–2 piezas de concepto no definitivas para
   validar estilo/legibilidad y revisa condiciones de herramientas de arte.
3. Solo tras esa validación se abre el paquete de implementación/producción del
   corte VIGÍA (WP-04/05 acotados), con los textos y assets aprobados.
