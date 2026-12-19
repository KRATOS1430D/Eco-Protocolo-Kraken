# RUTA 2 - Identidad de Eco - Protocolo Kraken

> **Estado actualizado: 2026-12-18.** Pasos 1 a 5 y 7 implementados; Paso 6 omitido por decisión del usuario; Paso 8 queda como revisión opcional de audio; Paso 9 de reliquias implementado. Esta ruta conserva criterios y decisiones originales, pero sus secciones no son una lista de trabajo pendiente automática. Verifica el estado con [`ESTADO_ACTUAL.md`](ESTADO_ACTUAL.md), el código y la última entrada de [`SESIONES.md`](SESIONES.md).

La ruta es una guia de entregables y puede ampliarse con aprobacion del usuario. Si algo de aqui no coincide con el codigo, reporta la diferencia antes de implementar.

IDEA CENTRAL: KRAKEN lee al invasor y ECO tambien lee a KRAKEN. Cada muerte es una frase que ambos aprenden. La adaptacion debe ser LEGIBLE (el jugador entiende que aprendio KRAKEN) y ESPACIAL (castiga habitos de posicion, no solo sube numeros).

---

## PASO 1 - Higiene y canon (implementado)

Archivos: AGENTS.md, docs/, js/interface.js e index.html (solo textos), repo git.
Cambios:
- Buscar en js/, css/, index.html y docs/ (NO en Eco_Protocolo_Kraken.html) textos que contradigan el canon de CERO de AGENTS.md (palabras clave: "vidas extra", "sin rescate", "reapertura", "RELEE", "1 vida"). Alinearlos.
- Reportar (sin cambiar): al reabrir un Nodo por KRAKEN RELEE, el jefe conserva su vida o se reinicia? Que recupera el jugador?
- Ejecutar `git status`. Agrupar los cambios ajenos de etapas anteriores en commits separados con mensajes descriptivos. Si hay dudas sobre algun cambio, listarlo y preguntar al usuario.
- Crear etiqueta git `pre-ruta2`.
Verificacion: el texto de CERO es identico en AGENTS.md, el Hangar y docs/. `git status` queda limpio. `node --check` pasa en los 7 modulos.

## PASO 2 - La lectura debe verse (implementado)

Archivos: js/core.js, js/director.js, js/interface.js.
Cambios:
- Al morir: una linea de pantalla "KRAKEN ANOTO: ..." con los dos rasgos mas fuertes del genoma de la incursion (por ejemplo "vives en el tercio inferior izquierdo") y el anticuerpo que eso genera. Texto ASCII.
- Pagina del Codice "Lo que KRAKEN sabe de ti" con lo mismo acumulado.
- Lectura en vivo: durante los Nodos 1 a 3 se muestrea el comportamiento de la incursion en curso y se aplica desde el Nodo 4, para que el efecto se note en la primera partida sin esperar varias.
Verificacion: dos incursiones forzadas (acampar abajo / moverse por el centro) producen textos distintos y ciertos segun el vector del genoma. Mostrar ambos textos en el reporte.

## PASO 3 - Anticuerpos espaciales (implementado)

Archivos: js/bosses.js, js/config.js (y un harness en tools/ o docs/).
Reemplazar el vocabulario generico (ring, aimed, homing) por anticuerpos ligados al habito. Siempre con aviso previo; BOSS_MIN_TELL no se modifica.

| Habito detectado | Anticuerpo | Aviso previo |
|---|---|---|
| Vives en una zona | Raices que sellan ese carril | Raiz que crece 1 s antes |
| Pegado a los bordes | Barrido de borde | Contorno en el borde |
| Disparas sin parar | Rafaga que castiga la quietud | Latido previo |
| Siempre el mismo poder | Pulso que lo contrarresta | Destello del poder |

Intensidad por modo: CONTENCION solo muestra la lectura (texto, sin ataque nuevo). CERCO: 1 anticuerpo. CERO: 1 anticuerpo mas la reapertura. ABISMO: hasta 3 mas zona negada (Paso 7).
Reglas de equidad: en todo momento debe existir un camino seguro del ancho de la nave por un margen comodo. Ningun anticuerpo sella mas de un carril a la vez.
Verificacion: harness que, para cada jefe y cada anticuerpo, calcule que existe camino seguro y que el aviso dura al menos BOSS_MIN_TELL. Pegar la tabla de resultados.

## PASO 4 - ECO recuerda (implementado)

Archivos: js/director.js, js/entities.js, js/interface.js.
Cambios:
- Tras una muerte por el patron P, durante el resto de la incursion P muestra un contorno fantasma 0.35 s antes del aviso normal. Solo el patron mas reciente que te mato. KRAKEN lo repite mas fuerte (ya existe en RELEE).
- Cicatrices de nave: hasta 5 marcas visibles en la nave y en el HUD por cada muerte de la incursion (cosmetico, no se guarda).
- En ABISMO esta memoria esta apagada.
- Respetar "reducir movimiento": contorno estatico, sin animacion.
Verificacion: tras morir por P en CERCO, P muestra el contorno; en ABISMO no. Con reducir movimiento activo no hay animacion.

## PASO 5 - Peso y guardado (implementado)

Nota de vigencia: el peso de 23.5 MB, la meta de 8 MB y las acciones descritas a continuación son el contexto original del paso; no son la medición actual del build. Para distribuir, regenera y mide la salida actual según `docs/ESTADO_ACTUAL.md`.

Archivos: tools/build-standalone.ps1, js/core.js, js/interface.js, index.html.
Contexto: el HTML autonomo pesa 23.5 MB (52 PNG en base64). Objetivo: menos de 8 MB si la conversion lo permite.
Cambios:
- El USUARIO convierte los PNG a WebP a mano antes de este paso (el agente no convierte imagenes). El agente actualiza referencias, tipos MIME y el script de build.
- Decodificar los atlas de cada Nodo al llegar a el, no todos al inicio.
- Exportar e importar el GUARDADO COMPLETO (texto o archivo): logros, records, Taller, genoma, registro de muertes. Validacion estricta de longitud, version y rangos; un dato malformado se rechaza sin romper el juego.
- Comprobar si index.html y Eco_Protocolo_Kraken.html comparten el mismo guardado en Chrome y Firefox (localStorage en file://). Reportar el resultado.
- Probar la migracion con un guardado v1 y uno v13 sinteticos.
Verificacion: tamano del HTML antes y despues; exportar en una pestana e importar en otra reproduce el estado; texto basura se rechaza; migraciones pasan.

## PASO 6 - Prueba con amigos (omitido por decisión del usuario)

Este entregable se omitió. Sus preguntas de prueba y decisiones de balance son contexto histórico, no tareas pendientes ni autorización para modificar el canon.

## PASO 7 - Abismo y Nodos 8 a 10 (implementado)

La lógica y sus arneses están implementados; la campaña completa jugada manualmente sigue pendiente, como indica `docs/ESTADO_ACTUAL.md`.

Archivos: js/config.js, js/director.js, js/bosses.js, js/interface.js.
- ABISMO = ser leido. Cambios: Taller deshabilitado; KRAKEN arranca con el genoma acumulado completo; ECO sin memoria (Paso 4 apagado); "zona negada": el sector donde el genoma dice que vives se vuelve hostil, con aviso previo.
- Nodo 8: la zona negada se intensifica.
- Nodo 9: tus muertes pasadas (registro de muertes) vuelven como patrones, en secuencia.
- Nodo 10 (LEVIATAN), fase final: SILENCIO de 10 a 15 s sin musica, solo latido y casco. OBLIGATORIO: senal visual equivalente (anillo de latido) para quien juega sin sonido. Diseno detallado del lado seguro: definirlo con el usuario antes de implementar.
- Textos visibles: ABISMO. Claves internas sin cambiar.
- Los finales con logro (variantes terminales, colapso terminal del LEVIATAN) se mantienen como reto; el colapso normal debe verlo cualquiera que gane.
Verificacion: una partida completa de ABISMO con registro de donde muere cada intento; las 10 variantes cargan sin errores; el Silencio funciona con sonido apagado.

## PASO 8 (opcional) - Revision de audio (no realizado)

Revisar sin reescribir: que el audio arranque tras un gesto del usuario (movil); que el centro tonal del organo cambie segun el habito dominante del genoma; ducking cuando suenan avisos de jefe; control de volumen y mute que persista; reservar el Silencio del Nodo 10; que el audio no engorde el HTML.

## PASO 9 - Reliquias de los diez Nodos (implementado; aprobado 2026-12-17)

Estado: implementado. Los criterios siguientes documentan el alcance acordado; la evidencia automatizada más reciente está en `docs/SESIONES.md` y `tools/qa-relics.js`.

Archivos: `js/config.js`, `js/core.js`, `js/relics.js`, `js/director.js`, `js/entities.js`, `js/bosses.js`, `js/interface.js`, `js/multiplayer.js`, `server/index.js`, `server/relay.js`, `index.html`, `css/game.css`, atlas de reliquias y arnes de QA.

- Cada uno de los diez jefes deja caer una reliquia garantizada que el jugador recoge.
- Maximo dos reliquias activas por incursion. Al recoger una tercera, se pausa la partida y el jugador elige cual sustituir o descarta la nueva.
- El Archivo registra la reliquia al recogerla; los efectos solo duran esa incursion. En CO-OP los dos espacios son compartidos y la eleccion afecta al equipo.
- Si no se recoge la reliquia del Nodo 10, la partida concede una ventana segura de tres segundos antes de cerrar con victoria.
- Injerto inestable opcional dentro del limite global de cuatro injertos por jefe: probabilidad de 25 % una sola vez por jefe; dura 8 s, mejora 25 % la cadencia y reduce 15 % la velocidad de movimiento y evasion. Recogerlo otra vez reinicia el tiempo, sin acumular fuerza.
- No se modifican vidas, rescates, escudos ni claves de guardado. Los efectos de reliquias viven en `NK.RELICS`; el injerto temporal vive en `NK.POWERUPS`.

Verificacion: `node --check` para cada JavaScript editado; `node tools/qa-relics.js`; regresiones del build/harness general si se ejecutan. Reportar salida literal y riesgos conocidos.
