# ECO: PROTOCOLO KRAKEN — tratamiento del tráiler

**Estado:** tratamiento para revisión; no se ha producido ni renderizado vídeo.  
**Duración propuesta:** 36 s · **Formato:** 1920×1080, 16:9, 24 fps  
**Idioma:** español · **Voz:** ninguna · **Música/SFX:** síntesis procedural propia  
**Estilo:** 2.5D Pixel Art, con capturas del juego integradas como pantallas/ventanas del diorama. Los acentos de HUD holográfico serán mínimos y subordinados al pixel art.

## Brief y límites de verdad

Un piloto invasor desciende por la quinta cámara de terraformación, mientras ECO —una reimpresión incompleta representada por una esfera cian con halo fino— lo guía hacia KRAKEN - LEVIATÁN, la defensa terminal. KRAKEN lee y recuerda al invasor. El anuncio termina invitando a jugar en Web y Windows.

Datos autorizados para el tráiler: bullet hell/danmaku vertical 2D arcade; 10 Nodos/jefes; 8 guardianes; Hangar 3D con 6 naves; Atlas v4 interactivo; PROTOCOLO ABISMO con retratos rojos y narrativa propia; memoria entre incursiones; destino en LEVIATÁN. No incluir cooperativo, Sector 5 poblado, abejas/miel para COLMENA ni cabezas de bestia en CANCERBERO. No inventar URL, disponibilidad pública, mecánicas o promesas de lanzamiento. El campo de URL del cierre queda como `[URL POR CONFIRMAR]` y no se renderiza hasta recibir el dato.

La rama local actual es `feature/danmaku-s1-colmena`, commit `00f9c51`; no es el commit `main db244b0` citado en el brief. README y código locales confirman las features anteriores, y el estado de rama incluye desarrollos de danmaku recientes. La pieza mostrará solo contenido confirmado aquí y material real aportado; no se presentará esta rama como una build pública.

## Tres estructuras candidatas

1. **Descenso y lectura (elegida):** una señal despierta a ECO; el descenso atraviesa dos Nodos, la acción escala y ABISMO revela la memoria hostil de KRAKEN. El cierre deja el duelo en suspenso y presenta título/plataformas.
2. **Catálogo de amenazas:** presentación consecutiva de Nodos, guardianes, Hangar y Atlas. Enseña amplitud, pero se arriesga a sentirse como lista de funciones y diluye la tensión.
3. **Una incursión en cuenta atrás:** comienza con el LEVIATÁN y retrocede por fragmentos hasta revelar ABISMO. Tiene gancho, pero depende de que el material capture bien el jefe final desde el primer segundo.

Se elige **Descenso y lectura** porque enlaza premisa, gameplay y memoria en un único arco, sin depender de explicar sistemas mediante texto largo.

## Logline y arco

**Logline:** En una cámara abandonada que ya aprendió sus movimientos, un invasor sigue la luz incompleta de ECO hacia la defensa terminal de KRAKEN.

**Inicio → giro → cierre:** señal fría y guía cian → el patrón de balas y jefes convierte el descenso en una prueba de lectura → ABISMO revela una respuesta carmesí y el sistema recuerda → corte a negro antes de resolver el combate; título y plataformas.

## Referentes de gramática (no de contenido)

- **Octopath Traveler / Octopath Traveler II:** aprender la separación de sprite pixelado, escenario con profundidad, luz y foco selectivo; no usar personajes, lugares, interfaz, logotipos, música ni composiciones reconocibles. El estilo de Lemo-Opuscar los cita como referencia de gramática.
- **Tráilers de shmups arcade:** leer la trayectoria de balas y la silueta del jefe en encuadres limpios, y alternar respiración con ráfagas de acción. No copiar planos, identidad, música o marcas de un título concreto.

## Dirección visual

El juego real es 2D; no se falseará como gameplay 3D. Los sets diorama, luces, niebla, paralaje, profundidad de campo y cámara alta a tres cuartos serán marcos editoriales alrededor de capturas auténticas. El gameplay permanece nítido y reconocible dentro de una placa/pantalla pixelada, con cortes directos al formato real para los ataques. La esfera de ECO y el halo se toman de assets/capturas reales; no se rediseñan.

Paleta inicial: abismo marino `#080d1a`, menta `#78d8c2`; impacto de ABISMO: obsidiana y carmesí `#a84e58`. Se conservarán valores del juego en el material insertado. No se impondrán colores nuevos sobre sprites del juego. Títulos en mayúsculas con serif de inscripción y tracking moderado; textos secundarios breves en serif legible. Contraste y tiempo de lectura antes que ornamentación. Sin grain.

## Plan de escenas / shot list

| # / TC | Plano y cámara | Acción / material | Texto | Motivo |
|---|---|---|---|---|
| 1 · 00–03 | Macro a tres cuartos; push lento | Negro azul marino, un destello de señal; ECO aparece como esfera cian real y su halo parpadea una vez | `SEÑAL INCOMPLETA` | Gancho inmediato: algo pequeño está vivo/activo en un mundo enorme. |
| 2 · 03–06 | Cenital alto; pullback | El foco abre una ventana de diorama que contiene la captura auténtica de la nave entrando al campo; partículas discretas | `ECO: REIMPRESIÓN INCOMPLETA` | Sitúa guía y piloto sin narración ni lore añadido. |
| 3 · 06–09 | Ventana de juego frontal; micro push | VIGÍA y patrón real de danmaku, legible con un hueco seguro visible | `NODO 01 · VIGÍA` | Primer golpe de acción y lectura clara del género. |
| 4 · 09–12 | Tracking descendente sobre placas/pantallas | COLMENA: fortaleza hexagonal de acero frío y gameplay auténtico; entrada del pulso a 158 BPM | `10 NODOS` | Presenta escala y acelera con un cambio visual inequívoco. |
| 5 · 12–15 | Insert de ataques, dos cortes en downbeat | ESPIRAL y GÉMINIS en dos fragmentos de gameplay; mantener centros y balas en pantalla | `8 GUARDIANES` | Densidad arcade sin ocultar patrones ni vender cada jefe como feature separada. |
| 6 · 15–18 | Orbit corto de mesa / foco a nave | Captura del Hangar 3D y selección de naves; no reconstruir modelos de forma que parezcan capturas del juego | `6 NAVES · HANGAR 3D` | Una respiración visual y variedad de escala. |
| 7 · 18–21 | Cenital tipo mapa, rack focus | Captura real del Atlas v4; láminas pasan como placas impresas con un solo acento HUD | `ATLAS V4 INTERACTIVO` | Da contexto y legibilidad tras acción rápida. |
| 8 · 21–24 | Close de HUD/patrón; push preciso | Señal de memoria/lectura procedente del juego; si no hay una captura verificable, usar texto tipográfico sobre gameplay, no una interfaz inventada | `KRAKEN TE LEE` | Giro dramático: la amenaza responde a lo aprendido. |
| 9 · 24–28 | Match cut a rojo, cámara alta estable | Gameplay auténtico de PROTOCOLO ABISMO, retrato de furia real y patrón claramente esquivable; carmesí emerge al golpe | `PROTOCOLO ABISMO` | Pico de tensión, con el modo visible y sus materiales propios. |
| 10 · 28–32 | Push hacia LEVIATÁN; hold breve | Captura real del Nodo 10/LEVIATÁN; dejar un corredor visual para leer silueta y proyectiles | `LA DEFENSA TERMINAL` | Escala final sin afirmar que sea el corazón del sistema. |
| 11 · 32–36 | Corte a negro y placa de título | Logo/título autorizado y cierre limpio; dejar margen para URL que el usuario añada luego | `ECO: PROTOCOLO KRAKEN` / `Juega en Web y Windows` / `[URL POR CONFIRMAR]` | Recuerdo de marca; último golpe en el downbeat y cola sonora corta. |

## Beat sheet (segundo a segundo)

| Segundo | Imagen / edición | Música, sonido y texto |
|---:|---|---|
| 00 | Negro azul, un pixel de luz | Corte de silencio; subgrave filtrado entra al final. |
| 01 | La señal crece | Pulso sintético tenue a 96 BPM. |
| 02 | Halo fino alrededor de ECO | Click cristalino; `SEÑAL INCOMPLETA`. |
| 03 | Primer indicio del campo | Entra ambiente de cámara, sin voz. |
| 04 | Pullback revela ventana de juego | ECO aparece sobre la placa auténtica. |
| 05 | Nave/piloto entra en cuadro | Pulso grave y foley digital breve. |
| 06 | Placa de capítulo | `ECO: REIMPRESIÓN INCOMPLETA`; se prepara VIGÍA. |
| 07 | VIGÍA y primer patrón | Golpe metálico pequeño en beat. |
| 08 | Hueco seguro y esquiva real | Mantener medio segundo de lectura; sin texto nuevo. |
| 09 | Corte a COLMENA | El tempo sube a 158 BPM; percusión granular entra. |
| 10 | Fortaleza hexagonal / balas | `NODO 02 · COLMENA`; whoosh sincronizado. |
| 11 | Acción y fragmento del jefe | Dos golpes de percusión, no cortes por cada beat. |
| 12 | ESPIRAL | Giro armónico ascendente. |
| 13 | Patrón abre hueco | Foley de barrido sintetizado. |
| 14 | GÉMINIS / doble amenaza | Segundo golpe, paneo estéreo corto. |
| 15 | Corte a Hangar | La percusión cae casi a cero; respiración. |
| 16 | Seis naves / modelo real | Un tono brillante enciende el cuadro. |
| 17 | Hangar queda atrás | J-cut de pulsos del Atlas. |
| 18 | Atlas v4 aparece | `ATLAS V4 INTERACTIVO`. |
| 19 | Desplazamiento corto por lámina | Clics suaves al ritmo. |
| 20 | Foco se cierra en señal | Música se filtra y baja. |
| 21 | Gameplay vuelve al frente | Primera casi-silencio; un latido aislado. |
| 22 | Patrón de balas anticipa movimiento | `KRAKEN TE LEE`. |
| 23 | La señal se tiñe apenas | Subgrave asciende, sin explosión. |
| 24 | Corte carmesí a ABISMO | Segundo silencio de 0,3 s antes del golpe. |
| 25 | Retrato rojo auténtico | Golpe completo de batería/sintetizador. |
| 26 | Salva real y esquiva | 158 BPM en doble subdivisión; foley por cada impacto clave. |
| 27 | Campo más denso, silueta legible | Capas de bajo y ruido controlado. |
| 28 | Match cut al LEVIATÁN | Ataque musical sostenido; `LA DEFENSA TERMINAL`. |
| 29 | Mostrar corredor seguro | No tapar nave ni proyectiles con títulos. |
| 30 | Encuadre se aproxima | Se corta la percusión, permanece un tono. |
| 31 | Un último disparo / flash real | Golpe seco con cola larga. |
| 32 | Negro | Silencio corto; la cola sonora queda sola. |
| 33 | Título/logotipo | Downbeat final y destello menta. |
| 34 | Plataformas | `Juega en Web y Windows`. |
| 35 | URL opcional y hold | `[URL POR CONFIRMAR]` solo si se proporciona; cola de 1 s. |

## Mapa musical y de cues

Tempo inicial 96 BPM en compás 4/4. La intro ocupa 9 s (14,4 negras); desde COLMENA entra 158 BPM. Rejilla común: eventos anotados con tiempo absoluto y cuantizados al pulso más cercano; si el golpe editorial requiere precisión, se ajusta la sección musical, no se adelanta el ataque visual fuera de su captura real. Música original generada por síntesis, sin samples externos ni melodías reconocibles.

| Tiempo | Pulso / sección | Arreglo | Cue visual |
|---|---|---|---|
| 0–9 s | 96 BPM, apertura suspendida | Drone subgrave filtrado, pulsos aislados, armónicos de cristal | Señal 0; ECO 2; revelar nave 4; VIGÍA 7 |
| 9–15 s | 158 BPM, aceleración | Secuencia de pulsos, percusión sintetizada amortiguada, bajo corto | COLMENA 9; ESPIRAL 12; GÉMINIS 14 |
| 15–21 s | 158 BPM, falsa calma | Quitar kick; sostener pad y chimes; aire de Hangar/Atlas | Hangar 15; Atlas 18; casi-silencio 21 |
| 21–28 s | 158 BPM, subida | Reintroducir bajo, hats granulares y una capa disonante progresiva | `KRAKEN TE LEE` 22; ABISMO 24; golpes 25–27 |
| 28–32 s | 158 BPM, clímax contenido | Bajo y pulso ancho, sin tapar SFX de gameplay | LEVIATÁN 28; último ataque 31 |
| 32–36 s | cola | Corte musical; tono menta y tail sintetizada | Negro 32; título 33; plataforma 34; fin 36 |

## Diseño sonoro

| Sección | Ambiente | Foley principal | Música |
|---|---|---|---|
| Señal/ECO | Zumbido de cámara en banda estrecha | Pulso eléctrico y campana digital de halo | Drone + cristal, 96 BPM |
| VIGÍA/COLMENA | Ruido de ventilación apenas audible | Láseres y esquivas de capturas reales o síntesis corta sincronizada | Percusión entra en 158 BPM |
| ESPIRAL/GÉMINIS | Aire filtrado | Whoosh, impactos y marcadores discretos | Bajo y subdivisiones |
| Hangar/Atlas | Casi vacío | Encendido suave, clics de lámina | Pad y chime; reduce percusión |
| Lectura/ABISMO | Drone de baja frecuencia | Latido, flash grave y chasquido rojo | Silencio breve y retorno de capas |
| LEVIATÁN/título | Silencio + tail | Disparo final, golpe de título | Cola medida; objetivo final −14 LUFS |

## Títulos y subtítulos

No hay voz, por tanto no se queman subtítulos narrativos ni se genera `.srt` salvo que finalmente se añada diálogo. Los rótulos son títulos de escena en castellano, integrados a una placa oscura translúcida con borde metálico discreto. No ocuparán la zona inferior de la nave ni cubrirán patrones. Mantener los rótulos principales al menos 1,2 s y el título final 2 s. Texto de cierre: `ECO: PROTOCOLO KRAKEN` y `Juega en Web y Windows`; URL como campo pendiente.

## Material real que conviene grabar

Capturar en navegador/PC a 1920×1080, 60 fps si el equipo lo mantiene estable, sin cursor ni overlays de `?dev=1` en los clips finales; usar `?dev=1` únicamente para preparar encuentros reproducibles. Grabar 6–10 s limpios por toma, dejando 2 s antes/después del evento, sin compresión de streaming. Mejor 8–12 clips selectos que una sesión larga.

1. **VIGÍA:** aparición y un ciclo de patrón con telegrafía completa, hueco seguro visible y una esquiva limpia.
2. **COLMENA:** fortaleza/jefe en cuadro, al menos un patrón del danmaku reconocible y su hueco seguro. Evitar una toma dominada por partículas o daño.
3. **ESPIRAL o GÉMINIS:** patrón activo y cambio de fase; una secuencia por jefe es suficiente.
4. **PROTOCOLO ABISMO:** variante de COLMENA o LEVIATÁN con retrato rojo y contraste obsidiana/carmesí; incluir entrada de diálogo si no tapa el combate, más un patrón que se pueda leer y esquivar.
5. **LEVIATÁN:** aparición/entrada de Nodo 10 y plano sostenido con silueta, nave y balas. Grabar normal y ABISMO por separado si es viable.
6. **Hangar:** paneo/rotación breve de una nave con reflejos/toberas y un plano de selección que sugiera las seis naves; se pueden aportar capturas si mover cámara introduce tirones.
7. **Atlas v4:** scroll lento por portada y una lámina, sin tooltip cubriendo arte; aportar la captura exacta del Atlas v4, ya que el showcase local disponible enumera Atlas v3.
8. **ECO:** toma limpia donde se vean la esfera cian y el halo fino. Si el gameplay actual no los muestra juntos con claridad, aportar el asset/captura y no se fabricará una mecánica de seguimiento.

Para usar el modo de prueba, entrar en `?dev=1`, seleccionar un encuentro, esperar que el jefe y el patrón queden en estado legible y grabar desde unos segundos antes. Ocultar esa barra de desarrollo en edición o utilizar para la pieza final una partida normal; no presentar la barra como interfaz de lanzamiento. Adjuntar metadatos (modo, Nodo y versión/commit) a cada clip. Aún no se inspeccionó la forma exacta de los controles `?dev=1` en un navegador, por lo que no se asume un comando concreto más allá de la URL documentada.

## Dependencias antes de producir

No se ha instalado nada. `ffmpeg`/`ffprobe` y Python 3.11+ son requisito; existe Python 3.13.17. La biblioteca no tiene `node_modules`, `.venv` ni Chromium local. En el Python global comprobado faltan `scipy`, `soundfile` y `soxr`; están `numpy`, Pillow y fontTools. `numba`, Kokoro y edge-tts no hacen falta para este plan (sin voz y score sintetizado); faster-whisper tampoco. La rama del proyecto tiene dependencias Tauri en `node_modules`, pero no se verificó Playwright ahí.

La opción aislada recomendada es instalar, **solo después de aprobación**, dentro de `trailer-kraken/`: venv Python 3.13 local con `numpy scipy soundfile soxr pillow fonttools`; dependencias Node locales (`playwright-core` y `three`) y Chromium headless de Playwright; y una compilación portátil de FFmpeg en `trailer-kraken/tools/ffmpeg/`, con la licencia y procedencia de esa compilación registradas. No ejecutar `setup.sh deps` de Lemo tal cual: instala paquetes en la raíz de la biblioteca y descarga Chromium allí. Para la producción se ajustará un `build.ps1`/configuración local al venv y al ffmpeg portátiles aprobados. No hay fuente externa de música, arte o tipografía prevista; si se incorpora algo se declarará licencia antes.

## Revisión visual y audio prevista

Tras la aprobación del tratamiento y la decisión sobre dependencias/material faltante: generar tres fotogramas de estilo con el código de producción (ECO/señal, gameplay en diorama, ABISMO), revisarlos contra el STYLE.md; construir animación y mezcla; revisar hoja de fotogramas, todos los ataques clave, texto/ortografía, frames negros, loudness, mezcla a velocidad completa; entregar MP4, proyecto/código, timeline/cues, audio mezclado, créditos y archivos editables. El usuario no pidió storyboard previo; por tanto, no habrá una pausa de aprobación separada de storyboard.
