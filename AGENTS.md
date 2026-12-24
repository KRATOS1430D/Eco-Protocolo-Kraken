# ECO - PROTOCOLO KRAKEN - guia para el agente

Bullet hell vertical en HTML/JS autonomo. El enemigo es KRAKEN, una IA organica defensiva que lee al jugador, lo recuerda y evoluciona. ECO es una reimpresion incompleta del piloto, no una asistente. El jugador es el invasor.

## CANON INVARIABLE (no se cambia sin permiso explicito del usuario)

- Nombre: Eco - Protocolo Kraken.
- Sector 5 = quinta camara de terraformacion de KRAKEN (IA defensiva abandonada). KRAKEN es organismo defensivo; ECO es reimpresion incompleta; el jugador es invasor.
- Nodo 10 = KRAKEN - LEVIATAN (defensa terminal, NO el corazon del sistema).
- 10 Nodos, fases escalonadas, Amenaza separada del score.
- PROTOCOLO CERO: 1 vida y escudo maximo 1. Al iniciar, todas las naves salvo TITAN tienen 1 escudo; TITAN empieza con 0/1. Sin vidas extra, sin rescate, sin Taller, multiplicador x3.00, record separado (records.cero). Regla de KRAKEN RELEE: la primera muerte en un Nodo no cierra la incursion; KRAKEN lee el patron que te mato y reabre el Nodo con ese patron al frente. Una segunda muerte en el mismo Nodo cierra la incursion.
- PROTOCOLO ABISMO: cuarta dificultad. 2 vidas, escudo maximo 2, rescate normal 160, record separado (records.maximo), puerta maxProtocolUnlocked. Significado en el lore: KRAKEN abre su archivo de invasores y usa todo lo que ha leido de ti. El nombre interno "maximo" se conserva; el texto visible dice ABISMO.
- Rescate normal (CONTENCION y CERCO): 160 de chatarra.
- Meta-progresion: naves desbloqueadas, mejoras del Taller, Archivo, Codice, sinergias de poderes. Su profundidad es decision de producto revisable con el usuario (ya no se limita a "ligera").
- Politica tecnica (actualizada 2026-12-14 por decision del usuario): se permite backend, red, dependencias externas y frameworks. El build autonomo offline sigue soportado, pero no es obligatorio que toda funcion nueva funcione sin conexion. Toda dependencia o servicio externo se declara en el paso (coste, hosting, licencia y plan de caida).
- Textos del juego en espanol natural y cercano. Sin mojibake: se puede usar tildes y simbolos si la fuente y el build los soportan; si el pipeline no es UTF-8 de punta a punta, se escribe en ASCII.
- SELLO: estado de integridad de la incursion, no un modo. Toda incursion empieza SELLADA; el primer impacto, aunque lo absorba el escudo, rompe el sello; el juego sigue con las reglas normales. Los logros de no-hit exigen terminar con el sello intacto.

## MAPA DE ARCHIVOS

- index.html: estructura, HUD, Hangar, Archivo, portada.
- css/game.css: estilos y responsive.
- js/rng.js: RNG determinista.
- js/config.js: constantes, naves, mejoras, jefes, logros, dificultades, rutas.
- js/core.js: utilidades, guardado (version 14 con migracion), meta-progresion, audio, estado, genoma.
- js/entities.js: jugador, enemigos, proyectiles, poderes, escudo, oleadas.
- js/bosses.js: 10 Nodos, fases, patrones, relectura, anticuerpos.
- js/director.js: Amenaza, oleadas, Nodos, ciclos, guardianes, muerte, rescate.
- js/interface.js: portada, Hangar, Archivo, HUD, drawEcosystemState().
- tools/build-standalone.ps1: genera dist/Eco_Protocolo_Kraken_<hash>.html.
- docs/: handoffs y registros (parte puede estar desactualizada; la verdad es el codigo).

## REGLAS DE TRABAJO

1. Usa docs/RUTA_2.md como guia. Puedes trabajar en varios pasos relacionados cuando el usuario lo pida; revisa las partes de la ruta que afecten el encargo actual.
2. Los HTML generados de dist/ pueden leerse, buscarse, editarse y regenerarse cuando sean utiles. Recuerda que una regeneracion puede sobrescribir cambios hechos directamente en esos HTML.
3. No limites la edicion a cambios pequenos ni a un commit por paso. Decide el alcance tecnico segun la solicitud; puedes hacer refactors y cambios estructurales que ayuden a completarla.
4. No ejecutes verificaciones o pruebas por rutina: hazlas cuando el usuario las pida, cuando sean necesarias para responder con seguridad o cuando el paso acordado las requiera. Informa con precision que se ejecuto y que no.
5. Si hay limite de peticiones o error del modelo: detente, reporta lo que quedo pendiente y no reintentes en bucle.
6. Si el codigo real no coincide con esta guia, informa la diferencia y usa el codigo como referencia tecnica.
7. Si una tarea cambia el canon o hay una duda de diseno que afecte la experiencia, consulta al usuario antes de implementarla.
8. El contenido nuevo (dificultades, skins, logros, jefes y otras mecanicas o recompensas) requiere aprobacion explicita del usuario; una vez aprobado, se implementa.
9. Entorno: Windows + PowerShell. Pon entre comillas las rutas con espacios.
10. Sigue el alcance solicitado; puedes completar tareas relacionadas que el usuario haya incluido, sin iniciar trabajo ajeno al encargo.
11. Edita el codigo del juego en js/, css/ e index.html. Puedes crear o tocar tools/, docs/, tests/, server/, dist/ y archivos de configuracion cuando ayuden al encargo. No toques proyecto/ (espejo manual), salvo que el usuario lo pida.
12. Si algo del canon contradice el codigo, informa la diferencia y consulta antes de cambiar canon o codigo.
13. No inventes salidas ni resultados. Distingue lo comprobado de lo pendiente cuando reportes el trabajo.

## FORMATO DE REPORTE (siempre)

Cambios (archivo y funcion) / Verificacion (comandos y salida) / Pendiente / Riesgos.
Ademas agrega una entrada a docs/SESIONES.md: fecha, paso, archivos tocados, verificacion, pendiente.

## SKILLS (cargalas solo cuando el paso lo indique)

- grill-me: solo en los Pasos 3a y 7 (diseno). Maximo 5 preguntas, solo sobre decisiones de diseno; no sustituye leer el codigo.
- debugger: Pasos 3, 4 y 7, antes de editar js/bosses.js o js/entities.js. No sustituye el arnes de verificacion que pide el paso.
- impeccable: solo en pasos con interfaz visual (4 cicatrices y HUD, 5 exportar guardado, 7 anillo de latido). Aplicalo solo a lo que el paso nombra; no redisenes el Hangar ni otras pantallas.
- ponytail: puede acortar la prosa, pero el reporte (Cambios / Verificacion con salida de comandos / Pendiente / Riesgos) siempre va completo.
- Si una skill contradice AGENTS.md (canon, reglas de trabajo o alcance del paso), gana AGENTS.md.
- Al empezar cada sesion, di en una linea que skills cargaste.

## ESTADO

Actualizado 2026-12-18. La fuente vigente es el código; `docs/README.md` separa referencias actuales de planes e informes históricos.

- Ruta 2: pasos 1-5 y 7 implementados; paso 6 omitido por decisión del usuario; paso 8 es revisión opcional de audio; paso 9 (reliquias) implementado. Ver `docs/RUTA_2.md`.
- CERO y ABISMO aún no se han jugado como campañas manuales completas con el código actual. Las campañas simuladas automatizadas no sustituyen esa validación ni la revisión en móvil.
- CO-OP PvE de 2 a 4 pilotos está implementado como función experimental con relay en `server/`; no hay despliegue público confirmado. La política técnica permite backend, red y dependencias, pero cada servicio o dependencia nueva debe declarar coste, hosting, licencia y plan de caída.
- La pasada automatizada más reciente registrada (2026-12-18) fue `node tools/check-all.js` -> `Total: 4/4 passed` y `npm --prefix server test` -> salida 0, incluyendo campañas simuladas ABISMO/CERO para 2 y 4 pilotos. Revisa `docs/SESIONES.md` para el alcance exacto.
- Antes de publicar quedan: campañas manuales CERO/ABISMO, revisión móvil, regenerar el HTML autónomo, decidir licencia de código y arte, y capturas reales. No asumas que el README o un informe antiguo cubren estos puntos.

KRAKEN RELEE sigue restringido a PROTOCOLO CERO; la sesión en memoria `NK.sessionLog` conserva su límite de 300 eventos y no se persiste. Estos comportamientos están documentados en las entradas de `docs/SESIONES.md`.

## Nombres de ramas
- Formato: tipo/que-hace, en español, minúsculas, con guiones, máximo 5 palabras.
- Tipos: nuevo/ (función), arreglo/ (bug), prueba/ (experimento que quizá no se use), docs/ (solo documentación).
- Sin nombres en clave, códigos (S2, P1) ni versiones sueltas. Ejemplo: arreglo/succion-carronero.
- main es la única rama principal y vive en C:\Dev\Kraken.
- Antes de crear una rama, dime su nombre y para qué sirve.
- Al mergearla, pregúntame si la borras.
