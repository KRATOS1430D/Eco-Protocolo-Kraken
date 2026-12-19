# Informe integral — Eco: Protocolo Kraken

**Corte de auditoría:** 2026-12-18 · **HEAD observado:** `4016bad` · **Rama:** `feature/colmena-redesign` · **Informe:** basado en el código y recursos locales, la documentación canónica y las comprobaciones ejecutadas para esta auditoría.

> **Lectura rápida para otro asistente:** es un bullet hell vertical en HTML Canvas y JavaScript sin framework cliente. El jugador invade la quinta cámara de terraformación de KRAKEN, un organismo defensivo abandonado; ECO reconstruye una impresión incompleta del piloto. El núcleo individual, diez jefes, cuatro protocolos, meta-progresión, reliquias y CO-OP experimental existen en el código. La batería automatizada del cliente y las pruebas del relay pasaron en este corte. Aún faltan campañas manuales completas de CERO/ABISMO, una prueba manual de las reliquias y del CO-OP remoto, revisión móvil, regenerar/verificar el HTML distribuible y decisiones de licencia/publicación. No declarar el juego terminado solo porque el código o un harness existan.

## Cómo leer este informe

- **Código presente:** hay una implementación en los archivos descritos.
- **Automatizado en este corte:** pasó la comprobación indicada más abajo; esto no implica una sesión humana en navegador.
- **Inspección de archivos:** se verificó la existencia o estructura, no cada caso en ejecución.
- **Pendiente manual:** no hay evidencia de la prueba real indicada.
- Los informes antiguos se conservan como historia. Si difieren del código actual, usar código y pruebas actuales; para canon y decisiones, leer [`AGENTS.md`](AGENTS.md).

## 1. Identidad, visión y universo

**Nombre:** *Eco - Protocolo Kraken*. Género: shoot 'em up vertical / bullet hell, con acción arcade, jefes por fases, patrones telegráficos y progresión meta entre incursiones.

El Sector 5 es la quinta cámara de terraformación dentro de KRAKEN, una inteligencia-organismo abandonada que intenta devolver un mundo muerto a la vida. KRAKEN no es malvada: activa defensas que ya no distinguen intrusión de rescate. La nave del jugador, la Navecitas, irrumpe como invasora. ECO es el sistema de impresión que conserva una huella incompleta del piloto y recompone la nave tras una caída; no es una asistente omnisciente ni la entidad que creó las naves.

Los diez Nodos son órganos/procesos defensivos de la misma cámara. El Nodo 10, **KRAKEN - LEVIATÁN**, es la defensa terminal, no el corazón del organismo. **LA SEMILLA** es un prólogo opcional anterior a VIGÍA: está fuera de los diez Nodos, no debe sumar récord/desbloqueos de Nodo, y enseña la presencia del parásito de ECO.

La dirección visual documentada es pixel art de silueta legible: índigo/carbón abisal, hueso cálido, coral apagado para lesión, cobre para tecnología recuperada y menta bioluminiscente reservada para señales. El juego reduce y amplía el campo Canvas con estética pixelada; el arte de los jefes combina placas, membranas y formas orgánicas diferenciadas. La regla narrativa distintiva es que los patrones, la adaptación y el archivo cuentan la historia: KRAKEN aprende del invasor y ECO guarda rastros sin confirmar que las impresiones sean la misma persona.

La primera presentación del juego lo posicionaba como experiencia HTML individual y offline. La visión técnica actual mantiene el modo individual sin conexión, pero permite backend, red y dependencias para funciones opcionales. Esa política fue aprobada el 2026-12-14 y está en `AGENTS.md`.

## 2. Tecnologías y arquitectura

| Área | Estado actual |
|---|---|
| Cliente | HTML5, CSS y JavaScript vanilla; no hay motor, bundler ni dependencia de cliente. Render 2D en Canvas y UI DOM. |
| Organización JS | Módulos clásicos cargados en orden desde `index.html`; cada archivo usa una IIFE y extiende el namespace global `NK`. No usa módulos ES. |
| Estado y juego | `NK.state` concentra estado de la incursión; `NK.input`, `NK.players`, `NK.genome`, `NK.save`, etc. exponen subsistemas. `NK.state.mode` y el render gobiernan portada, paneles, juego, pausa y resultados; no existe un gestor de escenas externo. |
| Persistencia | `localStorage`; esquema de guardado v14 en `js/core.js`, migraciones desde claves/versiones anteriores, validación, exportación/importación del guardado y huella ECO. La huella es un resumen de hasta 12 incursiones, no telemetría de red. |
| Aleatoriedad | RNG propio determinista (`js/rng.js`); admite semilla por URL (`?seed=...`) para reproducibilidad. |
| Audio | Web Audio generado por código; no necesita una banda sonora o banco de SFX descargado. Maneja escenas, capas, foco, mute y prioridad de voces. |
| CO-OP | Cliente en `js/multiplayer.js`; relay Node.js + WebSocket en `server/`. Dependencia de servidor: `ws` 8.x (`package.json` declara `^8.18.0`). Contenedor Docker usa `node:22-alpine`; `render.yaml` es configuración de despliegue, no evidencia de servicio alojado. |
| Build | `tools/build-standalone.ps1` llama al constructor JavaScript, ejecuta `tools/check-all.js` y genera un HTML con recursos WebP integrados. `dist/` se ignora en Git. |

Árbol funcional resumido:

```text
index.html                 Entrada, canvas, HUD, overlays y orden de módulos
css/game.css               Estilo y reglas responsive
js/rng.js                  RNG determinista
js/config.js               Dificultad, naves, enemigos, jefes, balance y catálogos
js/core.js                 Guardado, audio, estado, input, genoma y layout
js/entities.js             Jugador, enemigos, disparos, poderes, drops y colisiones
js/bosses.js               10 Nodos, fases, patrones, anatomía y adaptación
js/director.js             Oleadas, Amenaza, rutas, rescate y fin de incursión
js/relics.js               Inventario y efectos de reliquias
js/assets.js               Manifiesto/carga tolerante de sprites
js/interface.js            Canvas, portada, Hangar, Archivo, HUD y pantallas
js/multiplayer.js          Cliente CO-OP y aplicación de snapshots
assets/                    Sprites, atlas, portada y arte fuente
server/                    Relay, protocolo, endpoint HTTP/WS y pruebas Node
tools/                     Build, QA, procesamiento de atlas y calibración
docs/                      Canon, planes, auditorías y sesiones; parte histórica
_archivo/                  Archivo heredado conservado; no es runtime activo
```

Los archivos principales son grandes y coordinados a través de `NK`: al corte, `interface.js` ~5.8k líneas, `entities.js` ~3.35k, `core.js` ~2.84k y `bosses.js` ~2.75k. La arquitectura está separada por responsabilidad, pero no por clases/componentes pequeños; `interface.js` y `entities.js` son puntos de riesgo de regresión. `css/game.css` contiene revisiones de paleta acumuladas en cascada, por lo que hay que mirar el estilo final al tocar colores.

## 3. Jugabilidad y mecánicas

### Control y combate

- Teclado: mover con WASD/flechas; disparar con Espacio/Z; foco con Mayús/Shift; evasión con doble pulsación de Espacio. El mapa no tiene scroll horizontal. El jugador tiene foco lento/preciso, colisión de nave pequeña, escudo, vidas y dash con recarga.
- Móvil: arrastre táctil para movimiento, botones táctiles de foco y evasión; opción de inclinación. Hay detección de viewport, DPR, presets de layout y reducción de movimiento.
- Mando: Gamepad API con deadzone, movimiento/fuego/foco, navegación de menús y pausa al desconectarse durante partida.
- Arma base: salvas de proyectiles; existen disparos dirigidos, ráfagas, misiles, láser, cadenas, ondas EMP, proyectiles de jefes, anillos, espirales, haces, marcas y peligros de carril. Las funciones de actualización y colisión viven en `js/entities.js`; los patrones y composición de ataques, en `js/bosses.js`.

### Progresión y reglas

- Diez Nodos escalonados por **Amenaza**, que es distinta del score. Hay ciclos, oleadas, guardianes, rutas y puntos débiles/anatomía de jefes.
- Cuatro protocolos: **CONTENCIÓN**, **CERCO**, **CERO** e **ABISMO** (clave interna `maximo`). CERO: una vida, escudo máximo 1; excepto TITAN, las naves comienzan con 1 escudo, TITAN con 0/1; sin vidas extra, rescate ni Taller; score x3 y récord independiente; la primera muerte por Nodo provoca RELEE y permite una relectura, una segunda muerte en ese Nodo termina la incursión. ABISMO: dos vidas, máximo de escudo 2, rescate normal de 160, récord propio, sin Taller, genoma acumulado y zona negada/adaptación ampliada. No confundir CERO con ABISMO ni el score con Amenaza.
- CONTENCIÓN y CERCO tienen rescate normal de 160 de chatarra. Las mejoras permanentes se compran en Taller con chatarra; hay récords por protocolo, contratos y desbloqueo de contenido.
- Score incluye GRAZE/rozadura, cadenas, clasificación y bonificaciones. La economía de chatarra, mejoras y score se define en `config.js` y se aplica desde `director.js`/`entities.js`.
- Cuatro modos de incursión: campaña normal; Cámara de Recitados (ensayo de patrones); SOLO ÓRGANOS/Descarga (cadena de jefes); Calibración diaria con semilla. También hay prólogo opcional LA SEMILLA y modo espejo sujeto a desbloqueo.
- Guardado conserva desbloqueos, Taller, Archivo, récords, logros, ajustes y memoria. Se puede transferir; archivos `file://` pueden imponer restricciones del navegador, por eso se recomienda servir localmente.

### Naves, poderes y recompensas

- Seis cascos: VEGA (equilibrada), TITAN (defensiva), ESPECTRO (puntería), AURORA (dron), QUASAR (artillería) y NOVA (misiles). Están en `NK.SHIPS` y `SHIP_ORDER` de `js/config.js`; diferencias funcionales en `js/entities.js`.
- Poderes base: ráfaga, triple, escudo, vida, EMP, reparación, prisma y perforante; hay además ECO retardado y MICELIO. Planos de los Nodos habilitan puntería, dron, láser orbital, cadena voltaica, imán, espejo, sobrecarga, misiles, cámara lenta y singularidad. Otros injertos caen de defensas menores. La sobrecarga inestable aprobada es temporal: +25% cadencia, -15% velocidad normal/evasión, 8 s, una oportunidad por jefe al generar su primer injerto (25%); no acumula fuerza al re-recogerse. El presupuesto global acordado es máximo cuatro injertos por jefe.
- Hay sinergias de poderes, cinco fusiones temporales, reciclaje y combos; se resuelven en `config.js` y `entities.js`.
- Diez reliquias garantizadas, una por jefe. Dos espacios activos por incursión; al recoger otra se pausa para sustituir o descartar. El Archivo registra al recoger; efecto de incursión. En CO-OP los espacios y la elección son compartidos. Si no se recoge la reliquia de LEVIATÁN, la victoria espera tres segundos.
- 16 logros registrados, libreas de desenlace, registros ECO, Codex/Bestiario, mapa de presión, cicatrices anatómicas y registros de protocolos.

## 4. Entidades y narrativa implementadas

KRAKEN es el organismo defensivo/terraformador; ECO es un sistema de reimpresión y memoria incompleta. La Navecitas y sus seis cascos pertenecen a la flota invasora. El código no presenta a KRAKEN como villano consciente ni a LEVIATÁN como el corazón. Ése es canon, no una propuesta.

| Entidad/defensa | Función observada |
|---|---|
| LA SEMILLA | Prólogo opcional de una fase antes de VIGÍA; reutiliza patrones y enseña el parásito. No aumenta los diez Nodos. |
| PARÁSITO DE ECO | Enemigo que puede robar un poder y devolverlo como cápsula al morir; aparece desde Nodo 7 y en el prólogo. |
| Enemigos comunes | Zángano, pólipo/torreta, tejedor, linfocito, blindado, quiste, aguja y familias posteriores como manto nacarado, mímica, válvula, lente, ooteca, reciclador, parásito. Catálogo y balance en `NK.ENEMIES` de `js/config.js`. |
| Guardianes | ALVÉOLO, REVERSO, SINCRO, BASTIÓN, PRESAGIO, CÁMARA VESTIGIAL, CRISOL y ANTÍFONA; encuentros secundarios ligados a Nodos, no nuevos Nodos. |
| Nodos | VIGÍA, COLMENA, TALADRO, ESPIRAL, CARROÑERO, GÉMINIS, FORJA, CANCERBERO, ORÁCULO y KRAKEN - LEVIATÁN. Ocho tienen dos fases; LEVIATÁN tiene tres. Sus definiciones/patrones están en `NK.BOSSES`, `js/config.js` y el motor `js/bosses.js`. |

KRAKEN lee el genoma de hasta 12 incursiones y muestras de la incursión actual. Según protocolo aplica lectura/anticuerpos espaciales con avisos. CERO incluye RELEE. ABISMO comienza con la lectura acumulada, la zona negada progresa y se intensifica desde Nodo 8, Nodo 9 reintroduce hasta tres muertes pasadas y el silencio visual/audio de LEVIATÁN dura 12 s con carril seguro rotatorio. Las reglas se ubican en `NK.DIFFICULTIES`, `NK.genome`, `NK.bosses` y el director.

## 5. Inventario de sistemas y estado

| Sistema | Estado/evidencia | Implementación principal |
|---|---|---|
| Campo de juego, movimiento, fuego, colisión, vidas/escudo/dash | Implementado; QA de sintaxis, touch, layout y campaña aprobados en este corte | `index.html`, `js/entities.js`, `js/core.js`, `js/interface.js` |
| Oleadas, Amenaza, ciclos, guardianes, rutas y rescate | Implementado; cubierto por QA de campaña y servidor simulado | `js/director.js`, `js/config.js` |
| 10 jefes, fases, puntos débiles, anticuerpos y relectura | Implementado; varios QA específicos aprobados | `js/bosses.js`, `tools/qa-vigia.js`, `qa-colmena.js`, `qa-antibodies.js`, `qa-abyss.js` |
| Taller, meta-progresión, Archivo, Codex, Bestiario y Logros | Implementado; UI/copy de Archivo, Taller y Logros recortada recientemente. No todas las acciones se han recorrido en una campaña completa | `js/interface.js`, `js/core.js`, `js/config.js` |
| Reliquias y sobrecarga inestable | Implementado y con QA automatizado; falta recorrido humano de extremo a extremo | `js/relics.js`, `js/entities.js`, `js/director.js`, `tools/qa-relics.js`, `qa-unstable-graft.js` |
| Guardado v14, migración, export/import y huella | Implementado; harness de transferencia pasa | `js/core.js`, `tools/qa-save-transfer.js` |
| Arte y sprites | Runtime servido por WebP; atlas de relics y atlas máximos presentes en disco. Algunas rutas tienen fallback CSS o atlas base si una imagen falla | `js/assets.js`, `assets/sprites/`, `assets/ships/` |
| Audio/música | Generación WebAudio implementada; QA audio existe. Revisión global de audio del paso 8 de Ruta 2 no se ha cerrado como auditoría manual reciente | `js/core.js`, `tools/qa-audio-review.js` |
| CO-OP | Relay WebSocket con autoridad del host, salas 2–4, snapshots completos/delta, reconexión, rutas/reliquias compartidas; suite servidor pasa. Sin despliegue/partida pública confirmados | `js/multiplayer.js`, `server/index.js`, `server/relay.js` |

## 6. Arte, formatos y recursos

- Paleta artística y lectura visual: `docs/DIRECCION_VISUAL_Y_BESTIARIO.md`; canon y descripción narrativa: `docs/LORE_COMPLETO.txt`; inventario anterior: `docs/INVENTARIO_RECURSOS.md` (trátalo como orientación y contrasta cambios recientes).
- `assets/sprites/atlases/` tiene 139 archivos observados en el corte: 87 WebP, 51 PNG y un JSON. La búsqueda confirmó que los 10 `boss-*-max.webp` y `ui-node-relics.webp` existen. El comentario “placeholders” de `js/assets.js` es obsoleto: `js/interface.js` carga mapas `MAX_BOSS_ATLAS_KEYS` y el atlas de reliquias.
- En `assets/` hay 170 WebP (~7.6 MB), 195 PNG (~111.9 MB), 3 JPG (~2.0 MB) y un ZIP de arte generado (~0.4 MB), total aproximado 121.8 MB. `assets/sprites/source/` contiene fuentes/trabajo, ~92.6 MB; no lo confundas con los WebP runtime.
- `assets/generated-imagery/` contiene imágenes de referencia/generadas y los lotes aportados; no todas son assets cargados por el juego. `assets/ships/` conserva PNG/WebP. El cargador de `assets.js` refiere claves heredadas `.png` a rutas runtime `.webp`.
- Comparación SHA-256 exacta: 31 grupos de duplicados entre imágenes. Ejemplos: atlas runtime WebP idénticos a las fuentes WebP en `generated-imagery/source`, copias HUD/UI como `boss-bar`/`threat-bar`, y PNG de `sprites/source` idénticos al atlas o a una versión con nombre alternativo. Muchos pares son origen y copia de integración intencionales; no se borró nada ni se declaró ninguno eliminable sin revisar referencias.
- `_archivo/` conserva 382 archivos rastreados (~166 MB) heredados. Es histórico, no runtime. Sumado al arte fuente, hace al repositorio pesado; retirar/compactar arte requiere decisión y revisión de historial, no limpieza automática.
- La carpeta `dist/` local tiene `Eco_Protocolo_Kraken_v3.0.0.html`, ~11.1 MB, fecha 2026-12-16. El código siguió cambiando después: esta salida está obsoleta para distribución y no se incluye en Git ni en el ZIP de contexto.
- Los activos de `assets/generated-imagery/` señalan fuentes visuales generadas, pero no hay metadatos completos de autoría/licencia en todos los recursos. No asumir derechos de redistribución sin verificarlos.

## 7. Interfaz, UX y accesibilidad

`index.html` contiene HUD, portada, Canvas, overlay/panel, controles táctiles y carga ordenada de módulos. `js/interface.js` genera portada dinámica, Hangar/ajustes, Taller, Archivo, Logros, Codex/Bestiario, tutorial, sala CO-OP, selección/reemplazo de reliquia, pausa y resultados. El HUD muestra score/cadena, Nodo/dificultad/Amenaza, vidas/escudo/chatarra/GRAZE/FOCO, reliquias, memoria/cicatrices y estado del jefe.

Hay CSS responsive, pointer/touch, Gamepad API, foco alternable, pause, ajuste de inclinación, estado de audio y respeto de `prefers-reduced-motion`. Los arneses verifican layout, alcance táctil, gamepad y layout de anchos, pero no sustituyen una prueba reciente en teléfono ni lectura de todos los textos en el dispositivo objetivo. La UI sigue centralizada en un archivo largo de casi 5.8k líneas.

## 8. Estado real, pruebas y límites de evidencia

### Ejecutado durante esta auditoría

1. `node tools/check-all.js` -> **exit 0, `Total: 4/4 passed`**: sintaxis de 9 módulos, todos los QA declarados por el runner, `git diff --check` y auditoría de referencias (`qa-refs`). El runner informó cada QA como OK; algunas herramientas no imprimen contador numérico, por lo que no se inventa un total de assertions.
2. `npm --prefix server test` -> **exit 0**. Pasaron pruebas de protocolo, partida headless, campaña, relay WS de 2/4, capacidad de 2/3/4, ancho de banda, reconexión, registros, daño/ciclo y hardening; campañas simuladas CERO/ABISMO de 2 y 4 pilotos ganaron. Soak ejecutado ~3.22 s, con 0 falsos récords en ese ensayo breve.
3. Inspección de recursos: están los WebP de jefes máximos y el atlas de reliquias; búsqueda de duplicados exactos en `assets/`; no hubo borrado.

### Consta como pendiente manual

- No se ha jugado una campaña completa de CERO ni ABISMO por una persona con el código actual.
- La campaña recogiendo reliquias, la tercera reliquia/reemplazo, ventana terminal del Nodo 10 y elección compartida en CO-OP no tienen recorrido manual completo documentado; actualmente la evidencia es de harnesses.
- No se ha probado con dos casas/ubicaciones reales ni con servidor público; simulaciones de 50/100/200 ms no prueban Internet real, NAT, calidad de Wi-Fi ni hospedaje.
- No hay revisión reciente completa en móvil ni nueva verificación del HTML standalone.
- Revisiones visuales anteriores cubrieron portada/Hangar/Archivo y partes del HUD; no afirmar que todos los estados de partida se vieron manualmente.

Las suites recientes no demostraron un fallo bloqueante en este corte. Esto no es una auditoría formal de seguridad, de rendimiento móvil de larga duración, ni de accesibilidad con lectores de pantalla.

## 9. Problemas, deuda y riesgos

1. **Riesgo de lanzamiento:** salida `dist/` vieja; regenerar solo desde la fuente y revisar el archivo tras build.
2. **Prueba humana incompleta:** la automatización no confirma sensación de dificultad, lectura de balas, balance de una campaña ni usabilidad móvil. Resolver antes de declarar final.
3. **CO-OP no desplegado:** el relay existe y sus pruebas locales pasan. Para invitar a alguien necesita URL WebSocket pública `wss://`, TLS, servicio/hosting, observabilidad y prueba de extremo a extremo. Las salas viven en memoria del proceso y no son un servicio persistente.
4. **Seguridad/autoridad:** el servidor relay gestiona sala, cupo, tokens de reanudación, snapshots y rate limits; la simulación de juego es host-authoritative. No es un servidor dedicado anti-cheat. No se encontró evidencia de despliegue ni de revisión de amenazas contra Internet abierta.
5. **Dos capas de protocolo:** `server/protocol.js` preserva un protocolo/F1 de dos pilotos, mientras `server/relay.js` implementa el relay actual de hasta cuatro. Las pruebas cubren ambos; al extender red, identificar qué camino usa cada mensaje y no documentar la clase antigua como capacidad actual.
6. **Acoplamiento/mantenibilidad:** global `NK`, DOM por strings/HTML en `interface.js`, motor grande en `entities.js` y `bosses.js`, y CSS con capas históricas. Favorece trabajo cuidadoso y QA específico; refactor no es requisito para publicar si no se agregan cambios innecesarios.
7. **Peso y archivo:** assets (~122 MB) y `_archivo/` (~166 MB) son grandes; 31 grupos de bytes idénticos fueron detectados. No se sabe que todos sean redundancia accidental; antes de retirar, mapear referencias, propósito histórico e impacto en Git.
8. **Comentario obsoleto:** `js/assets.js` línea cercana a 87 dice que atlas ABISMO son placeholders; las imágenes existen y la interfaz los selecciona. Corregir el comentario cuando se toque esa zona, no confundirlo con una función faltante.
9. **Script heredado engañoso:** `sync_proyecto.py` está escrito en PowerShell pese a la extensión `.py`, crea una carpeta `proyecto/` que no existe y copia solo fuentes PNG/una portada antigua. No está en el flujo activo y no debe ejecutarse como build; `AGENTS.md` indica no tocar el espejo salvo petición explícita.
10. **Publicación sensible:** `opencode.json` continúa rastreado con rutas de perfil; agregarlo a `.gitignore` no cambia el índice. Hay rutas locales en commits anteriores. No publicar antes de retirar la configuración local del índice y decidir si el historial debe sanearse.
11. **Licencias:** el `MIT` de `server/package.json` corresponde al paquete privado del relay, no concede por sí solo licencia del juego ni del arte. No hay `LICENSE` raíz.

No se verificó un error funcional actual fuera de estos riesgos y pruebas pendientes. No ejecutar refactors, borrados de arte o cambios de mecánica como consecuencia automática de este informe.

## 10. Decisiones confirmadas y temas abiertos

**Canon/decisiones confirmadas:** nombre y premisa; sector/cámara; KRAKEN defensivo, ECO incompleto, jugador invasor; LEVIATÁN defensa terminal; 10 Nodos; Amenaza separada del score; CERO y ABISMO según `AGENTS.md`; rescate 160; SELLO roto por primer impacto; máximo dos reliquias activas; reemplazo/descartar al recoger una tercera; efecto de reliquia por incursión y registro al recoger; injerto inestable y tope global de cuatro por jefe; el usuario omitió el Paso 6 de prueba con amigos; backend/red/dependencias permitidos y build offline individual se conserva.

**No decidir por inferencia:** cambiar canon o balance; añadir nuevos jefes, modos, logros, naves o recompensas; borrar/procesar arte fuente; publicar el juego o el relay; elegir licencia/hosting; reescribir historial Git.

**Ideas o estados que siguen abiertos:** campaña humana completa; mobile QA; desplegar relay y probar en dos ubicaciones si se quiere ofrecer CO-OP online; revisar audio manual (Paso 8 opcional); decidir licencia y alcance público.

## 11. Hoja de ruta recomendada

| Prioridad | Trabajo | Dependencia/resultado |
|---|---|---|
| P0 — publicación segura | Sacar `opencode.json` del índice sin perder la copia local; inspeccionar exposición en historial; decidir licencia de código y arte | Antes de hacer público el repositorio; no requiere cambios al juego |
| P1 — calidad de juego | Campañas humanas completas CERO y ABISMO; recorrer 10 reliquias y reemplazo; Nodo 10; revisión teléfono/mando/teclado; corregir fallos reproducibles | Usar una copia/guardado controlado y registrar seeds, plataforma, resultado |
| P1 — distribución | Regenerar standalone desde el código actual, revisar carga, tamaño y funcionamiento offline | Después de correcciones P1; `tools/build-standalone.ps1` |
| P2 — CO-OP remoto | Elegir proveedor/coste/licencia, desplegar relay TLS, probar invitación entre redes reales, desconexión y reconexión | Requiere hosting y política de operación; CO-OP hoy es experimental/local en evidencia |
| P2 — presentación pública | Capturas reales, portada, descripción breve, instrucciones y licencia visible; llevar cambios de la rama de trabajo a `main` en forma revisada | La rama actual está 36 commits por delante de `main`; el árbol de trabajo tiene cambios documentales sin commit |
| P3 — mantenimiento opcional | Limpiar/archivar duplicados tras cotejar uso; revisar protocolo F1 legado; CI de GitHub para `check-all` y pruebas servidor | No bloquea probar el juego; evitar refactor masivo sin hallazgos concretos |

## 12. Cómo ejecutar, comprobar y construir

Desde `C:\dev\Kraken`:

```powershell
python -m http.server 8731
```

Abrir `http://127.0.0.1:8731`. Es preferible al `file://` para APIs de navegador y persistencia. Para QA:

```powershell
node tools/check-all.js
npm --prefix server ci
npm --prefix server test
```

Para generar el standalone:

```powershell
powershell -ExecutionPolicy Bypass -File tools/build-standalone.ps1
```

El relay local necesita las dependencias (`npm --prefix server ci`) y se inicia con `npm --prefix server start`; el bind predeterminado es local `127.0.0.1:8787`. Para Internet se necesita host accesible y TLS/WSS; instrucciones en `docs/DESPLIEGUE_F3.md`. El relay no está alojado por este repositorio.

Al tocar mecánicas: revisar canon/estado en `AGENTS.md` y `docs/RUTA_2.md`; leer la función afectada y sus dependencias cercanas; conservar la semántica de guardado/migraciones; usar harnesss relevantes; distinguir resultado automatizado de juego manual. `js/config.js`, `js/core.js`, `js/entities.js`, `js/bosses.js`, `js/director.js`, `js/interface.js`, `js/relics.js` y `js/multiplayer.js` tienen límites delicados. No cambiar reglas canónicas sin aprobación explícita.

## 13. ZIP de traspaso y límites

`INFORME_INTEGRAL_KRAKEN_trabajo.zip` contiene este informe, código del cliente, herramientas de QA/build, servidor/tests, documentos de canon/estado seleccionados y archivos WebP del árbol de recursos (runtime y fuentes visuales WebP), con rutas relativas del repositorio. No incluye `.git`, `dist/` obsoleto, `_archivo/`, Node modules, PNG fuente pesado, archivos locales ignorados ni `opencode.json`. Es un snapshot para contexto y lectura; no sustituye un clon Git ni conserva ramas/historial.

## 14. Evaluación general

**Madurez:** beta avanzada/prototipo de producto amplio, con núcleo offline sólido y una suite automatizada significativa; aún no candidato a “terminado y listo para publicar” por falta de recorrido humano completo y artefacto final actualizado. **Fortalezas:** identidad consistente, muchos sistemas ya integrados, determinismo, fallback gráfico, guardado migrable, harnesses variados y relay cubierto en varias topologías. **Debilidades:** superficie muy extensa y concentrada en módulos grandes, mucha historia/arte fuente junto al código activo, pruebas humanas pendientes, CO-OP sin operación pública, licencias y GitHub todavía por preparar.

La recomendación siguiente no es añadir más contenido: cerrar la validación manual y la distribución, resolver el riesgo de configuración/historial y luego decidir si publicar single-player sin anunciar CO-OP, o invertir en hosting y prueba online antes de presentarlo como función pública.
