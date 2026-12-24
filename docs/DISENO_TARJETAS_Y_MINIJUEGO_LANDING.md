# Diseño de referencia · Tarjetas compartibles y mini-juego de la landing

Estado: **diseño aprobado como referencia, sin implementar** (2026-12-24).
Ámbito: landing promocional en `landing/` y pantalla de resultado del juego. No cambia el canon, el runtime ni el guardado.

## Objetivo

Dos ganchos de promoción que se apoyan en la landing:

1. **Tarjetas compartibles de incursión**: una imagen atractiva del resultado de una partida, generada en el navegador, lista para redes o mensajería.
2. **Mini-juego de prueba**: una muestra jugable de 15–25 segundos que enseña a esquivar, el hitbox pequeño y la regla del SELLO, y termina en el CTA al juego completo.

Ambos funcionan **sin backend**: no hay cuentas, subida de imágenes, rankings ni datos personales.

## 1. Tarjetas compartibles de incursión

### Cuándo se ofrece

- En la pantalla de resultado o derrota, como botón secundario **“Compartir incursión”**. Nunca se abre sola ni interrumpe “volver a jugar”.
- También puede ofrecerse al salir de una incursión desde pausa, si hay datos suficientes.
- El mini-juego de la landing puede ofrecer una variante compacta: **“Compartir reto”**.

### Datos de la tarjeta

- Nave usada y su color o libreta.
- Modo: normal, CERCO, CONTENCIÓN, CERO o ABISMO.
- Nodo alcanzado o jefe derrotado; si no llegó a ninguno, el Nodo más alto.
- Puntuación y estado del **SELLO** (intacto o roto).
- Duración o tiempo sobrevivido, opcional.
- Marca: logo, “Eco · Protocolo Kraken” y una frase corta.
- URL de la landing y, opcionalmente, QR generado en cliente.
- **Nada personal**: sin nombre de usuario, ID, fecha exacta ni datos del dispositivo. Solo datos de la partida.

### Formatos y composición

- Dos formatos iniciales: **1080×1080** (feed) y **1080×1920** (historias). Una misma composición con dos plantillas.
- Plantilla dibujada en `<canvas>` 2D por capas:
  1. Fondo temático del Nodo o dificultad (arte del juego).
  2. Nave del jugador y silueta/sprite del jefe o Nodo.
  3. Sello intacto o partido.
  4. Placa HUD con puntuación, modo y Nodo.
  5. Pie con logo, frase y URL/QR.
- Estilo coherente con el juego: azul abismo, menta, bronce, coral y monoespaciada para etiquetas. Sin plantilla genérica.
- Variantes de color: **CERO** más minimal y tenso; **ABISMO** en carmesí/obsidiana.

### Generación y entrega (sin servidor)

1. El botón abre una previsualización modal con la tarjeta renderizada y, si hay dos formatos, un selector.
2. Se dibuja en un canvas fuera de pantalla y se exporta a `Blob` (`image/png` o JPEG calidad ~0,9). Peso objetivo: 150–400 KB.
3. Entrega por orden de preferencia:
   - Web Share API de archivos (`navigator.canShare({ files })`) en móvil compatible.
   - Descarga de la imagen si no hay compartir archivos.
   - Texto copiable con frase, resultado y enlace como último recurso.
4. El enlace compartido puede llevar parámetros inocuos, por ejemplo `?r=cero&n=6&s=1`, para que la landing muestre un aviso del tipo “Un piloto alcanzó el Nodo 06 en CERO con el sello intacto. ¿Lo superas?”. La vista previa social seguirá usando una imagen OG genérica; la tarjeta real es la imagen compartida.
5. Todo ocurre en el dispositivo. No se envía ni se guarda la imagen en ningún servidor.

### Reglas para evitar fallos

- Esperar a que las fuentes estén cargadas antes de dibujar.
- Usar recursos propios ya cargados o data URI para que el canvas no quede contaminado y se pueda exportar.
- Limitar longitudes de texto y usar plantillas con textos predefinidos para evitar desbordes.
- En iOS, si falla compartir archivos, caer a descarga o abrir la imagen.
- Modal accesible: foco atrapado, texto alternativo, botones reales y cierre con Escape.
- Respetar `prefers-reduced-motion`.
- En la landing, el aviso por parámetros es solo lectura; valores inválidos se ignoran sin romper la página.

### Fases

- **MVP**: tarjeta 1080×1080 desde el resultado del juego, con descargar/compartir y texto copiable.
- **Después**: formato vertical, QR, variantes CERO/ABISMO y aviso de reto en la landing.

## 2. Mini-juego de prueba en la landing

### Objetivo

Una muestra jugable de 15–25 segundos que explique la mecánica principal (esquivar patrones, hitbox pequeña, el SELLO se rompe al primer choque) y termine en “juega la incursión completa”.

### Ubicación y arranque

- Sección propia de la landing, después de “Qué es” o cerca del clip, con un título del tipo “Pruébalo: 20 segundos contra KRAKEN”.
- No arranca solo: botón grande **“Iniciar prueba”**. El canvas no secuestra el scroll hasta que el usuario entra.
- Módulo ligero e independiente. No carga el motor completo ni todos los módulos del juego.

### Mecánica

- Nave: **FARO** (o la nave más reconocible) con movimiento por puntero/arrastre en táctil y flechas/WASD en escritorio. Hitbox pequeña visible al moverse.
- Sin disparo o con disparo automático visual; el foco es esquivar.
- El **SELLO** empieza intacto. El primer impacto lo rompe (no mata); el segundo termina la prueba.
- Objetivo: sobrevivir unos 20 segundos en 3 oleadas de 6–7 s con patrones legibles y crecientes:
  1. Anillo con huecos claros.
  2. Abanico dirigido desde el jefe o el centro.
  3. Espiral o anillo doble más rápido.
- Sin progreso persistente ni puntuación compleja. Resultados posibles: “Sobreviviste”, “Sello roto” o “KRAKEN leyó tu patrón”, con el tiempo sobrevivido.

### Final y conversión

- Al terminar se muestran:
  - Principal: **Jugar la incursión completa** (abre `../index.html`; decidir pestaña nueva o misma según móvil/escritorio).
  - Secundario: **Reintentar** y, opcionalmente, **Compartir reto** con tarjeta compacta (sello y tiempo).
- Si se agotan varios intentos seguidos, se prioriza el CTA grande al juego completo.

### Implementación prevista

- Módulo aislado en `landing/`: canvas 2D y lógica mínima de oleadas, colisiones y dibujo.
- Reutilizar solo sprites ligeros exportados (nave, bala, fondo, jefe) en WebP. No importar `js/entities.js` ni el director.
- Bucle con `requestAnimationFrame` y delta-time acotado; pausa automática al ocultar la pestaña o salir del viewport; limpieza de listeners.
- DPR limitado a 2; sin audio por defecto, con opción de activarlo.
- `prefers-reduced-motion`: menos sacudida y partículas, o alternativa de velocidad reducida.
- Teclado accesible: canvas enfocable con `tabindex`, Enter/inicio y Escape para salir. En táctil, `touch-action: none` dentro del canvas para no desplazar la página al arrastrar.

### Decisiones de producto

- Dificultad fija calibrada para perder rápido la primera vez y ganar en 2–3 intentos; nunca más de ~20 s de espera.
- Semilla fija o RNG controlada para que los patrones sean reproducibles y se puedan probar.
- Si se añade medición, solo eventos agregados (inicio, fin, clic al juego) y sin cookies; o ninguna en la primera versión.

## Lo que no se hace

- No esconder el CTA principal detrás del mini-juego.
- No usar un motor de juego pesado ni cargar todo el runtime en la landing.
- No pedir login, descargas ni datos para “desbloquear” la prueba.
- No inventar rankings, contadores de jugadores ni prueba social falsa.
- No subir imágenes a un servidor ni guardar datos personales.

## Relación con la landing actual

La landing (`landing/index.html`, `landing.css`, `landing.js`) ya tiene hero, clip, Hangar, Nodos, dificultades y Offline/PWA. Las piezas nuevas se integrarían así:

- **Mini-juego**: sección nueva entre “Qué es” y “Clip”, o justo después del clip, con su propio canvas y estilos dentro de `landing/`.
- **Tarjetas**: botón en la pantalla de resultado del juego y variante “Compartir reto” al final del mini-juego; la previsualización y el canvas pueden vivir en la landing o en un módulo compartido sin dependencias.

## Criterios de aceptación para la implementación

### Tarjetas
- Se genera una imagen 1080×1080 correcta desde un resultado real, con nave, modo, Nodo, puntuación y sello.
- La imagen se puede compartir o descargar en Chromium y Safari móvil; si no hay Web Share, aparece la descarga.
- No hay peticiones de red con datos de la partida.
- El texto no se desborda con puntuaciones largas ni nombres de Nodo.

### Mini-juego
- Se inicia solo con el botón, dura ~20 s y termina en el CTA al juego completo.
- El primer impacto rompe el sello sin terminar; el segundo termina la prueba.
- Funciona con teclado, puntero y táctil, sin bloquear el scroll de la página.
- Se pausa al ocultar la pestaña y respeta `prefers-reduced-motion`.
- Sin errores de consola ni peticiones externas.
