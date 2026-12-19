# Presentacion ejecutiva - Revision de decisiones de direccion (Etapa 1)

Fecha: 2026-12-18. Estado: **documento revisado por el propietario**. El cuerpo
conserva las propuestas y alternativas tal como se presentaron. La respuesta del
propietario quedo registrada en `REGISTRO_DECISIONES_KRAKEN.md` seccion 4: PD1-PD7
aprobadas con matices y PD8 diferida. Donde el texto dice "pendiente" debe leerse
a la luz de esa respuesta. El paquete de concepto del corte VIGIA
(`CONCEPTO_VISUAL_VIGIA.md`) queda pendiente de revision y aprobacion. No se ha
implementado codigo ni iniciado produccion de arte.

Referencias: `REGISTRO_DECISIONES_KRAKEN.md`, `BIBLIA_VISUAL_KRAKEN.md`,
`ROADMAP_KRAKEN.md`, `PAQUETES_TRABAJO_KRAKEN.md`, `ESTADO_ACTUAL_KRAKEN.md`.
Evidencia tecnica: `node tools/check-all.js` -> 4/4 passed (2026-12-18).

---

## 1. Decisiones PD1-PD8 (propuestas presentadas; respuesta en Registro)

### PD1 - Prioridad inicial: corte vertical VIGIA antes de los 10 Nodos

- **Que significa**: ejecutar primero una porcion completa y pequena de la campana
  (apertura + Nodo 1 VIGIA + presentacion de jefe + atmosfera + transicion al
  Nodo 2) con la identidad hibrida, antes de producir en masa los 10 escenarios.
- **Alternativas**:
  - (A) Pasada global: 10 fondos y 10 presentaciones a la vez.
  - (B) Solo presentacion de jefes, sin tocar fondo ni campana.
  - (C) Seguir con sistemas/combate y dejar la presentacion para despues.
  - (D) Corte vertical VIGIA como puerta de validacion.
- **Recomendacion: (D)**. Es la unica opcion que valida la identidad hibrida
  completa (fondo + escena + jefe + ritmo) con el menor coste de error. Si el
  estilo no convence, se corrige 1 Nodo, no 10. (A) multiplica retrabajo; (B)
  separa jefe y escenario y deja la queja principal ("misma camara oscura") sin
  resolver; (C) mantiene el producto con sistemas buenos y presentacion debil.
- **Condicion**: el corte supera los criterios de la seccion 5 antes de replicar.

### PD2 - Biblia visual

- **Que significa**: aprobar paleta, tono de fondos, grado de ilustracion,
  identidad por Nodo y estilo de presentacion de jefes antes de producir assets
  en masa.
- **Alternativas**:
  - (A) Aprobar `BIBLIA_VISUAL_KRAKEN.md` completa tal cual.
  - (B) Aprobar solo los principios (hibrido, paleta, normas pixel/ilustracion,
    anti-patrones) y validar el estilo con un paquete de concepto de VIGIA.
  - (C) Posponer la aprobacion.
- **Recomendacion: (B)**. Un documento de texto no valida un estilo visual. Lo que
  si se puede aprobar ya es el marco: separacion pixel art (gameplay) vs
  ilustracion (atmosfera/narrativa/jefes), paleta base (`#111728`, `#e8e2d2`,
  `#d19a62`, `#78d8c2`, `#a84e58`), reglas duras de pixel art y anti-patrones.
  El "grado de ilustracion" y la tabla tematica por Nodo se validan con 1-2 piezas
  de concepto de VIGIA y despues con el corte vertical. (C) bloquea produccion sin
  necesidad; (A) aprueba a ciegas una tabla tematica aun no contrastada con el
  lore detallado.
- **Nota**: la asignacion tematica Nodo->atmosfera de la Biblia es propuesta de
  direccion basada en nombres/lore; no es canon.

### PD3 - Direccion de arte de fondos

- **Que significa**: como se construye la atmosfera visual de cada Nodo.
- **Alternativas**:
  - (A) Solo ilustracion fija/por capas (pintura digital, 1-2 imagenes por Nodo).
  - (B) Solo procedural mejorado en canvas (gradientes, particulas, geometria).
  - (C) Mixto: base ilustrada + capas y animacion procedural en canvas + fallback
    al fondo procedural actual.
- **Recomendacion: (C) mixto**. La ilustracion da materia, luz, profundidad y
  huella organica (lo que el canvas puro no logra sin arte y suele quedar oscuro
  y repetitivo: el problema actual). Las capas procedurales dan vida (particulas,
  niebla, pulso, paralaje) y control de legibilidad sin multiplicar assets
  pesados. El fallback mantiene el juego jugable si un asset falta.
  - (A) es mas caro, estatico y arriesga fondos "muertos" tras la accion; ademas
    obliga a 10+ ilustraciones para tener todo.
  - (B) no resuelve por si solo la falta de identidad organica.
- **Consecuencias tecnicas**: ver seccion 3.

### PD4 - Escenas narrativas: formato y frecuencia

- **Que significa**: como entra la historia en la campana (ahora llega en toasts,
  banners y lineas de intro).
- **Alternativas**:
  - (A) Escenas frecuentes tipo cutscene de pantalla completa.
  - (B) Dialogo continuo durante el combate.
  - (C) 1 escena breve al entrar a un Nodo (primera visita) + 1 cierre breve tras
    el jefe, saltables y rejugables desde Archivo.
  - (D) Solo narrativa ambiental (sin escenas).
- **Recomendacion: (C)**. En bullet hell el ritmo es la vida: nada de escenas que
  interrumpan oleadas ni dialogos que tapen balas. Una imagen + 2-4 lineas (lectura
  de 5-8 s) antes del Nodo y un cierre breve tras el jefe dan sensacion de aventura
  con coste controlado. Se muestran solo la primera vez (flag en guardado), se
  saltan con un toque/tecla y se revisitcan en Archivo/Recitados.
  (A) es caro y repetitivo al reintentar; (B) perjudica la legibilidad; (D)
  desperdicia el lore ya escrito.
- **Pendiente del propietario**: aprobar textos (no se inventa canon) y decidir si
  el cierre de jefe incluye reliquia/desbloqueo o solo narracion.

### PD5 - Presentacion de jefes

- **Que significa**: sustituir el rotulo de texto de ~2,5 s por una presentacion
  con caracter, sin romper el flujo de combate.
- **Alternativas**:
  - (A) Cinematica de pantalla completa (2-4 s) antes de cada jefe.
  - (B) Tarjeta de encuentro breve (ilustracion/silueta + nombre + funcion + frase
    + stinger musical) integrada con la entrada del jefe, saltable.
  - (C) Solo mejorar el banner/UI actual.
- **Recomendacion: (B)**. La tarjeta usa el estado `entering` de jefe ya existente:
  no congela el juego de forma artificial, dura lo que la entrada (objetivo <=2,5 s),
  se salta con ataque/confirmar y en reintentos del mismo Nodo (CERO RELEE o
  reintento normal) se acorta o auto-salta para no castigar la repeticion.
  (A) interrumpe demasiado y envejece mal en 10 jefes; (C) mantiene la debilidad
  percibida ("presentacion simple").
- **Pendiente**: confirmar formato de arte (ilustracion dedicada vs silueta
  animada + composicion) tras concepto de VIGIA.

### PD6 - Caos legible e intensidad

- **Que significa**: definir el nivel de intensidad objetivo por Nodo y aceptar
  reducir oleadas triviales para concentrar "momentos".
- **Alternativas**:
  - (A) Mantener oleadas actuales y solo mejorar presentacion.
  - (B) Subir densidad global (mas enemigos/balas en todos los Nodos).
  - (C) Curva de intensidad por Nodo con "oleada firma" y presupuesto de caos
    legible; recortar relleno donde no aporte.
- **Recomendacion: (C)**, aplicada primero en VIGIA como prueba. (B) produce ruido
  y castiga CERO/ABISMO; (A) puede dejar los combates planos. Reglas de legibilidad
  propuestas: maximo de tipos de enemigo con tell simultaneo, sin disparos fuera de
  pantalla sin aviso, proyectiles enemigos con contraste garantizado sobre el fondo,
  un momento espectacular por Nodo, descanso breve antes del jefe.
- **Pendiente**: aprobar el nivel concreto de VIGIA (bajo-medio) y que cualquier
  cambio de dificultad se mide con `qa-waves`, `qa-pressure`, `qa-campaign` y
  partida manual.

### PD7 - Guardado y desbloqueos

- **Que significa**: garantizar que la campana nueva no rompe el progreso v14
  existente (naves, mejoras, Archivo, logros, reliquias, records).
- **Alternativas**:
  - (A) Reiniciar guardado/borrar progreso.
  - (B) Mantener v14 y anadir campos opcionales con valores por defecto.
  - (C) Subir a v15 solo si cambia la estructura, con migracion y pruebas.
- **Recomendacion: (B) y (C) combinados**: conservar compatibilidad total; los
  flags nuevos (`seenScenes`, `seenIntros` u homonimos) son opcionales con default;
  subir version solo si es imprescindible, con migracion de `migrateLegacy` y
  pruebas `qa-record-migration`, `qa-save-transfer`. (A) es inaceptable para
  jugadores y para el propietario.

### PD8 - Publicacion y pendientes de salida

- **Que significa**: resolver `opencode.json` en el historial, licencias, HTML
  autonomo, capturas reales y, si aplica, despliegue CO-OP.
- **Alternativas**:
  - (A) Abordarlo todo ahora.
  - (B) Posponer el paquete de publicacion hasta validar la Etapa 1; decidir ya
    solo lo que bloquea produccion (licencia de arte/codigo y politica de
    herramientas).
- **Recomendacion: (B)**. La publicacion no bloquea el corte vertical; pero la
  licencia y la politica de herramientas si condicionan que arte se puede
  producir. Decidir esas dos cosas antes de generar assets definitivos; el resto
  (HTML autonomo, capturas, portada, CO-OP) al final de la etapa. `opencode.json`
  debe retirarse del indice y revisarse el historial antes de cualquier push
  publico; no ahora como distraccion.

---

## 2. Clasificacion de P1-P5 y D1-D4

### P1-P5 - Decisiones explicitas del propietario (2026-12-18)

No son canon nuevo (no cambian reglas del universo); son decisiones de producto y
direccion creativa dadas por el propietario en el encargo:

| Clave | Decision | Origen | Estado |
|-------|----------|--------|--------|
| P1 | Identidad visual hibrida (pixel art gameplay + ilustracion narrativa/jefes/fondos) | Propietario (explicito) | Aprobada por el propietario |
| P2 | Narrativa combinada | Propietario (explicito) | Aprobada |
| P3 | Combate caotico legible | Propietario (explicito) | Aprobada |
| P4 | Campana como eje principal; desbloqueo progresivo de lo secundario | Propietario (explicito) | Aprobada |
| P5 | Priorizar mejora de sistemas existentes sobre contenido nuevo | Propietario (explicito) | Aprobada |

### Canon heredado (no cambia sin el propietario)

Todo `AGENTS.md`: Sector 5, KRAKEN/ECO/jugador, Nodo 10 = LEVIATAN (defensa
terminal), 10 Nodos, Amenaza separada del score, CONTENCION/CERCO/CERO/ABISMO,
rescate 160, SELLO, texto en espanol natural, politica tecnica y regla de
declarar dependencias. P1-P5 no modifican este canon.

### D1-D4 - Decisiones de direccion (propuestas operativas, mias)

No son canon, no son contenido ni identidad; son decisiones de organizacion
reversibles tomadas bajo el mandato de coordinacion:

| Clave | Decision | Origen | Estado |
|-------|----------|--------|--------|
| D1 | Centralizar continuidad en `docs/direccion/` | Direccion | Tomada (operativa); revisable |
| D2 | No duplicar `ESTADO_ACTUAL.md`; `ESTADO_ACTUAL_KRAKEN.md` lo interpreta y enlaza | Direccion | Tomada (operativa); revisable |
| D3 | Paquetes autocontenidos sin nombrar agentes ni proveedores | Direccion (derivada del encargo) | Tomada (operativa) |
| D4 | No tocar canon, balance ni contenido en la sesion de onboarding | Direccion | Tomada (operativa), coherente con la regla 7 de `AGENTS.md` |

Si el propietario quiere otra organizacion documental (D1/D2) o autoriza cambios
de contenido en la siguiente sesion, se ajusta en `REGISTRO_DECISIONES_KRAKEN.md`.

---

## 3. Formato recomendado de escenarios y fondos

### 3.1 Formato

- **Base ilustrada por Nodo**: 1 ilustracion vertical maestra, referencia
  **1080x1920 (9:16)**, con zona central-inferior (donde juega el piloto) de bajo
  contraste y detalle en bordes, tercio superior y fondo. Sin texto, sin UI.
- **Derivados**: maestro PNG sin perdida (archivo) -> WebP runtime con compresion
  con perdida controlada (calidad ~82-88). La norma lossless aplica al pixel art de
  gameplay, no a ilustracion/fondos; aqui prima el peso.
- **Capas runtime en canvas (sin assets extra)**: particulas ambientales por Nodo
  (esporas, polvo, ascuas, motas de luz), niebla/vineta procedural, pulso de luz
  lento y paralaje sutil de 1-2 capas. El fondo base puede ir fijo o con deriva muy
  leve; la accion y las balas siempre por encima y con contraste garantizado.
- **Sin fondos en video ni WebP animado**: en Canvas movil pesan y gastan bateria;
  el movimiento se resuelve con particulas/canvas procedual.
- **Configuracion por Nodo** (tabla en `js/config.js` o modulo dedicado): ruta del
  fondo, fallback, tinte, tipo/densidad/color de particulas, velocidad de pulso,
  scrim de legibilidad. Sin asset => fallback al fondo procedural actual.
- **ABISMO** no necesita 10 fondos extra: se aplica un grading global (mas frio/
  oscuro + zona negada ya existente). Ahorra 10 assets.
- **Carga**: precarga asincrona del Nodo actual y el siguiente; liberar el anterior
  en movil; nunca bloquear el arranque ni los controles.
- **Opcional fase 2**: una capa frontal (marco arquitectonico en bordes) si la
  profundidad lo pide; no es necesaria para el corte vertical.

### 3.2 Ventajas, limitaciones y consecuencias tecnicas

**Ventajas**
- Identidad fuerte e inmediata por Nodo (materia, luz, color) sin tocar el motor de
  combate.
- Coste contenido: 1 asset base por Nodo + codigo de capas reutilizable.
- Mantiene legibilidad y rendimiento mediante canvas procedural y fallback.
- Escalable: si el propietario rechaza un Nodo, se reemplaza su imagen, no el
  sistema.

**Limitaciones**
- La calidad depende de la ilustracion base: el canvas no arregla un fondo pobre.
- 10 ilustraciones coherentes entre si exigen guia de estilo y revision; riesgo de
  deriva estetica.
- Un fondo fijo con movimiento procedural exige disenar bien la zona de juego para
  no competir con proyectiles.
- Peso de imagen: mas que el procedural puro; hay que presupuestar.

**Consecuencias tecnicas concretas**
- `js/interface.js`: `buildBackground()` deja de ser un unico degradado global y
  pasa a consultar config por Nodo; `drawWorld()` dibuja base + capas procedurales
  + scrim antes de entidades; fallback al procedural actual.
- Nueva tabla de atmosfera por Nodo en `js/config.js` (o `js/atmosphere.js` si
  crece; preferir extender `config` antes que nuevo modulo si es pequeno).
- `js/assets.js`: registrar fondos o ruta directa con manejo de error/fallback;
  precarga actual/siguiente.
- Rendimiento: objetivo sin regresion medible; presupuesto inicial sugerido: fondo
  WebP <= 350 KB, peso total de assets nuevos del corte <= ~1,2 MB, decodificacion
  asincrona.
- Pruebas: `qa-refs`, `qa-sprite-atlases` (si toca manifiesto), `qa-layout`,
  `qa-visible-width`, `qa-centered-mode` y capturas en `full`/`centered` y movil.
- Riesgo de compatibilidad con modos existentes (descarga, recitados, calibracion,
  CO-OP): todos usan el mismo render; la atmosfera debe funcionar (o degradar a
  fallback) en todos sin romperlos.

---

## 4. Corte vertical VIGIA - estructura exacta

Recorrido: portada -> inicio de campana -> apertura breve -> Nodo 1 (oleadas,
rutas si aplica) -> presentacion de VIGIA -> combate -> victoria/reliquia ->
cierre y transicion a Nodo 2. El corte termina al llegar al Nodo 2.

### 4.1 Se conserva sin cambios

- Motor de combate, controles, balance base de VIGIA (patrones, fases, tells,
  musica `jefe-1`), protocolos y reglas (CONTENCION, CERCO, CERO, ABISMO).
- Estructura de 10 Nodos, rutas, guardianes, reliquias, Archivo/Codex/Logros,
  Taller, naves y guardado v14 (solo campos opcionales nuevos).
- Resto de modos (descarga, recitados, calibracion, LA SEMILLA) y CO-OP.
- Sprites existentes de VIGIA y fondo procedural como fallback.
- Pantallas que no son del corte (Hangar, Archivo, Ajustes, Pausa) mas alla de
  enlaces necesarios.

### 4.2 Se mejora (acotado al corte)

1. **Apertura de campana**: 1 escena breve con ilustracion + texto aprobado +
   continuar/saltar; presenta a ECO y la mision sin tutorial largo.
2. **Atmosfera del Nodo 1**: fondo ilustrado + capas procedurales + scrim de
   legibilidad (integra WP-04).
3. **Ritmo del Nodo 1** (sujeto a PD6): una oleada firma legible y recorte de
   relleno si existe; sin tocar reglas.
4. **Presentacion de VIGIA**: tarjeta de encuentro (arte + nombre + funcion +
   frase + stinger), integrada con `entering`, saltable; primera vez completa,
   reintentos rapidos.
5. **Cierre de VIGIA y transicion**: momento de victoria con peso narrativo
   (reliquia/avance + 1 escena breve) que deje ganas de ver el Nodo 2.
6. **Audio del corte**: stinger de VIGIA y capa ambiental del Nodo 1 (sintetizado;
   sin assets pesados salvo que se apruebe).

### 4.3 Recursos nuevos necesarios (minimos)

| # | Recurso | Tipo | Uso | Fallback |
|---|---------|------|-----|----------|
| 1 | Ilustracion de apertura | Ilustracion 16:9 o 4:5 | Escena inicial | Texto sobre fondo actual |
| 2 | Fondo `node-01-vigia` | Ilustracion vertical 1080x1920 + WebP | `buildBackground`/`drawWorld` | Fondo procedural actual |
| 3 | Presentacion `intro-boss-01-vigia` | Ilustracion/silueta | Tarjeta de jefe | Sprite `boss-vigia` + banner actual |
| 4 | Ilustracion de cierre/transicion | Ilustracion | Cierre de VIGIA | Texto sobre escena/fondo |
| 5 | Particulas/overlay | Procedural (codigo, 0 assets) | Ambiente | Nada (opcional) |
| 6 | Stinger + ambiente | Audio sintetizado | Audio | Silencio/escena actual |

- 4 piezas graficas nuevas (3 ilustraciones + 1 fondo) y 0 assets de gameplay
  nuevos. Los masters se guardan; los derivados runtime en WebP.
- Requiere guia de estilo aprobada (PD2) y criterio de licencia (PD8) antes de
  producirlas.

### 4.4 Fuera de alcance del corte

- Nodos 2-10, sus fondos, jefes y presentaciones; retratos de pilotos; finales.
- Enemigos, jefes, naves, protocolos, reliquias, modos o recompensas nuevas.
- Rediseno de Hangar, Archivo, Codex, Taller, Ajustes, portada completa o HUD
  (salvo ajuste minimo de contraste/legibilidad).
- Reescritura de guardado, motor, pipeline de audio o build autonomo.
- CO-OP, publicacion, capturas oficiales, licencias finales (salvo decision de
  politica para poder producir arte).
- Textos de lore nuevos no aprobados: todo texto del corte se aprueba antes.

---

## 5. Criterios de aceptacion del prototipo

El corte se considera satisfactorio solo si cumple **todo** lo tecnico y el rubro
del propietario.

### 5.1 Tecnicos / funcionales (verificables por direccion)

1. `node tools/check-all.js` -> `Total: 4/4 passed`, incluyendo `qa-refs`,
   `qa-waves`, `qa-pressure`, `qa-campaign` y pruebas de guardado vigentes.
2. Flujo completo en CONTENCION: portada -> apertura -> Nodo 1 -> VIGIA -> victoria
   -> transicion a Nodo 2 sin errores de consola; saltable en todo momento.
3. Compatibilidad: un guardado v14 existente carga sin perder desbloqueos ni
   records; campos nuevos opcionales; CERO y ABISMO siguen siendo jugables (smoke
   test y QA existente en verde).
4. Fallback: sin los assets nuevos, el juego usa fondo procedural y sprite de jefe
   actuales y sigue jugable; sin errores.
5. Rendimiento: sin regresion medible de FPS en escritorio; en movil objetivo
   jugable (sin caida sostenida respecto a la linea base); precarga sin bloquear
   controles; assets nuevos dentro del presupuesto (~1,2 MB total runtime).
6. Legibilidad: en todo el combate de VIGIA los proyectiles enemigos, el jugador y
   los tells se distinguen sobre el fondo nuevo (revision de capturas en momentos
   de mayor densidad; checklist de la Biblia).
7. Responsive: `full` y `centered`, 9:16 movil y escritorio; sin recortes de
   elementos clave; controles tactiles y teclado intactos.
8. Escenas: apertura/cierre legibles (<= 8-10 s de lectura), 1 input para saltar,
   solo primera visita, rejugables desde Archivo si aplica; tarjeta de jefe <= 2,5 s
   o sincronizada con `entering`, saltable, auto-skip en reintento.
9. Accesibilidad minima: texto con contraste suficiente, sin parpadeos agresivos
   nuevos, escenas y tarjeta saltables.

### 5.2 Rubro del propietario (respuesta textual, escala 1-5)

Tras jugar el corte (idealmente 2 veces: primera vez y reintento/segunda):

| Pregunta | Umbral |
|----------|--------|
| Los primeros 90 s me dicen de que va el juego y me enganchan | >= 4 |
| El Nodo 1 tiene identidad propia; no es "la misma camara oscura" | >= 4 |
| VIGIA se siente un organo con caracter, no un rotulo | >= 4 |
| El combate sigue siendo legible y el caos se siente intencional | >= 4 |
| Tras vencer a VIGIA quiero ver el Nodo 2 | >= 4 |
| La apertura/presentacion no estorban al repetir | >= 4 |

- **Gate**: pasar todo 5.1 + al menos 5 de 6 preguntas >= 4 y ninguna <= 2.
- Si una pregunta baja de 4: iterar dentro del alcance del corte (no extender a
  Nodos 2-10). Si dos o mas quedan <= 2: revisar direccion (fondo/presentacion/
  ritmo) antes de continuar.

---

## 6. Informacion que necesito del propietario (sin videos ni capturas)

Como no se pueden enviar videos ni capturas, la validacion se apoya en **texto
estructurado + telemetria local + revision objetiva de direccion**. El propietario
solo tiene que jugar y responder; direccion captura y mide lo objetivo.

### 6.1 Datos de contexto (una vez)

- Dispositivo principal de juego (portatil / telefono) y si alterna.
- Control habitual (teclado, tactil, mando) y si juega con sonido.
- Ultima version/rama jugada y fecha aproximada de la ultima campana completa.
- Dificultad(es) y nave(s) que suele usar.
- Duracion tipica de una sesion de juego.

### 6.2 Para validar la experiencia actual (F0, antes de implementar)

1. Jugar una campana CONTENCION (o la que recuerde si fue reciente) y responder el
   **debrief corto** (solo texto):
   - En que Nodo perdiste o cerraste la partida; cuantos minutos; si pausaste.
   - Para cada Nodo: 3 notas de 1-5 (fondo/identidad, jefe, claridad del caos) y
     una palabra o frase de lo que mas peso.
   - Los 3 mejores momentos y los 3 peores / mas aburridos.
   - Si la historia te llego (que recuerdas de ECO/KRAKEN tras jugar) y donde te
     habria gustado saber mas.
2. **Datos objetivos locales**: el juego ya tiene registro de sesion
   (`NK.sessionLog`, boton de copiar log/semilla en derrota/victoria). Si se
   confirma, direccion anade en F0 un "Informe de incursion" en texto copiable
   (tiempos por Nodo, muertes, pausas, ruta, sellos, logros). El propietario pega
   ese texto, sin capturas.
3. Revision objetiva de direccion: ejecutar el juego local, capturar frames de cada
   Nodo, revisar codigo y QA automatizada. No requiere accion del propietario.

### 6.3 Para validar el corte VIGIA (despues)

- Respuestas a las 6 preguntas del rubro 5.2 (1-5) + 3 observaciones abiertas:
  que sobra, que falta, que cambiarias.
- Confirmacion de textos del corte (apertura, cierre, frase de VIGIA) antes de
  integrarlos.
- Respuesta binaria a: "la tarjeta de jefe, te corto el ritmo? si/no" y "la
  apertura, te parecio larga/corta/bien".

### 6.4 Decisiones que se pidieron al propietario antes de producir

Respuesta registrada el 2026-12-18 en `REGISTRO_DECISIONES_KRAKEN.md` seccion 4:
PD1-PD7 aprobadas con matices y PD8 diferida. Los textos nuevos del corte siguen
pendientes de aprobacion dentro del paquete de concepto `CONCEPTO_VISUAL_VIGIA.md`.

- PD1, PD2 (marco + concepto VIGIA), PD3, PD4, PD5, PD6 y PD7.
- Licencia/politica de arte y codigo, aunque la publicacion se posponga (PD8).
- Nombres visibles y textos: cualquier frase nueva del corte.

Con esto no hace falta video ni captura: la telemetria y la revision objetiva las
aporta direccion; el propietario aporta juicio de experiencia y aprobaciones.
