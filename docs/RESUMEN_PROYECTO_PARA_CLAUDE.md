# Resumen del proyecto para analisis por Claude

Fecha: 2026-10-24
Proyecto: Eco - Protocolo Kraken
Ruta: C:/Users/ANDRES ESTEBAN/OneDrive/Escritorio/PRUEBAS HERMES/navecita/Navecitas_Protocolo_Kraken - copia

## 1. Identidad y canon

- Nombre: Eco - Protocolo Kraken.
- Sector 5 es la quinta camara de terraformacion de KRAKEN, una IA defensiva abandonada.
- KRAKEN es un organismo defensivo. ECO es una reimpresion incompleta del piloto. El jugador es el invasor.
- Nodo 10 es KRAKEN - LEVIATAN: defensa terminal, no el corazon del sistema.
- Hay 10 Nodos, fases escalonadas y Amenaza separada del score.
- Protocolo Cero: 1 vida, escudo maximo 1, sin vidas extra, TITAN sin escudo inicial, multiplicador x3.00, record separado, sin rescate. Rescate normal cuesta 160.
- Meta-progresion ligera: naves desbloqueadas, mejoras del Taller, Archivo, Codice y sinergias de poderes.
- Sin backend, red, dependencias externas ni frameworks. El HTML autonomo funciona sin conexion.
- Textos del juego en espanol natural, ASCII puro, sin tildes ni simbolos que puedan producir mojibake.

## 2. Arquitectura

Archivos principales:

- `index.html`: estructura, HUD, Hangar, Archivo, portada.
- `css/game.css`: estilos, responsive, HUD, paneles.
- `js/rng.js`: RNG determinista.
- `js/config.js`: constantes, naves, mejoras, jefes, minibosses, logros, dificultades, rutas.
- `js/core.js`: utilidades, guardado, meta-progresion, audio, estado, genoma.
- `js/entities.js`: jugador, enemigos, proyectiles, poderes, escudo, oleadas.
- `js/bosses.js`: 10 Nodos, fases, patrones, relectura, anticuerpos.
- `js/director.js`: Amenaza, oleadas, Nodos, ciclos, guardines, muerte, rescate.
- `js/interface.js`: portada, Hangar, LOGROS, Archivo, variantes, HUD.
- `Eco_Protocolo_Kraken.html`: distribucion autonoma generada por `tools/build-standalone.ps1`.
- `docs/`: handoffs, propuesta, guia, registro de sesiones.

El juego es un shooter vertical con camara mas ancha que la pantalla solo en horizontal. El jugador es ECO; los jefes son organos de KRAKEN.

## 3. Sistemas implementados

- Dificultades: CONTENCION, CERCO, PROTOCOLO CERO, PROTOCOLO ABISMO.
- 10 Nodos con fases, puntos debiles, patrones y variantes terminales.
- 6 minibosses/guardianes.
- Amenaza separada del score.
- Ciclos con multiplicador de umbrales.
- Rutas de presion y anatomia procedural.
- Poderes temporales, mejoras del Taller, chatarra.
- FOCO, esquive, escudo, vidas.
- Genoma del invasor: vector de 12 valores 0-255.
- Anticuerpos basados en genoma.
- KRAKEN RELEE: repite el patron que mato al piloto.
- Muestra testigo y registro de muertes.
- Records por dificultad.
- Guardado local version 14 con migracion.
- 16 logros persistentes.
- 5 skins por nave.
- 10 variantes terminales de jefe.
- Paginas del Archivo: Mapa de Presion, Atlas de Cicatrices, Registro de Protocolos.
- Portada con 16 insignias.
- Exportar/importar huella sin red con validacion estricta.
- Protocolo Cero con reglas separadas.
- Protocolo Abismo con puerta `maxProtocolUnlocked`.

## 4. Progreso por fases

### Fase 5 cerrada

- Auto-fire consulta `NK.state`.
- Gamepad combina estado aislado, botones de menu y limpieza al desconectar.
- FOCO tactil respeta toggle/hold.
- `state.flash` se dibuja respetando reducir movimiento.

### Fase 1

- Captura del genoma en `js/core.js`.
- Vector de 12 valores validado.

### Fase 2

- Anticuerpos y anatomia procedural en jefes.
- `drawEcosystemState()` en `js/interface.js`.

### Fase 3

- Portada, Codice, HUD y exportar/importar huella.

### Fase 6

- Protocolo Cero con identidad, genoma y record separados.
- Sello persistente.
- Protocolo Abismo implementado como cuarta dificultad.

### Fase 7

- QA final sin conexion en escritorio y movil: en progreso.

## 5. Protocolo Cero

- 1 vida.
- Escudo maximo 1.
- Sin vidas extra.
- TITAN sin escudo inicial.
- Multiplicador x3.00.
- Record separado en `records.cero`.
- Sin rescate.
- KRAKEN RELEE activo: la primera muerte en cada organo no cierra la incursion.
- Muestra testigo.
- Taller deshabilitado.

## 6. Protocolo Abismo

### Paso 1: esqueleto jugable

- Cuarta dificultad en `NK.DIFF_ORDER`.
- 2 vidas.
- Escudo maximo 2.
- Rescate normal de 160.
- Taller habilitado.
- Score x2.00.
- Record separado en `records.maximo`.
- Puerta `maxProtocolUnlocked`: se desbloquea al ganar CERCO y reunir tres logros de dominio.
- CERO no es requisito.
- Valores base: spawn 0.80, speed 1.18, hp 1.20, bullet 1.14, bossHp 1.26, drop 0.92, threatMult 1.12.
- Opcion bloqueada en Hangar como `PROTOCOLO ABISMO - BLOQUEADO`.
- Fallback a `cerco` sin acceso en `saveSetting`, `startRun` y parametro de URL.

### Paso 2: presion y adaptacion

Implementado en `js/config.js`, `js/director.js`, `js/bosses.js` y `js/entities.js`. Solo se activa cuando `state.diff` es `maximo`.

- Guardianes al 46 % de la Amenaza del Nodo. CERO mantiene 58 %.
- Oleada extra del 18 % desde el Nodo 2. El limite de enemigos sigue vigente.
- Escudo tarda 38 s en reforjarse. Antes 25 s.
- Sin escudo gratis al entrar al jefe.
- Sin reapertura tipo CERO: al perder las dos vidas termina la incursion.
- Cadencia de jefe x1.14. Los avisos minimos `BOSS_MIN_TELL` no cambian.
- Hasta tres anticuerpos del genoma: `ring`, `aimed`, `homing`.
- Demora x0.78, intervalo x0.84, velocidad x1.06.
- Relectura de apertura mas corta.
- Segunda lectura al 18 % de vida del jefe: el mismo patron vuelve con 0.9 s de demora y 3.6 s de intervalo.
- Se anuncia con `KRAKEN CIERRA EL MARGEN`.

### Balance posterior

- Los jefes se desplazan un 20 % mas lento en todos los modos para mejorar legibilidad y punteria.
- No se cambio la cadencia de ataque ni los avisos.

## 7. Logros

16 logros persistentes. Los retos de Abismo ya tienen codigo de evaluacion. El balance fino sigue pendiente.

Logros clave para Abismo:

- `protocolo_maximo`: ganar una campana en Abismo.
- `maximo_sin_dano`: ganar Abismo sin recibir impactos.
- `maximo_presion_total`: ganar Abismo tras elegir las tres rutas de presion.
- `maximo_anatomia`: romper el punto debil de los diez jefes en Abismo.
- `leviatan_sin_margen`: derrotar al LEVIATAN en Abismo sin recibir impactos durante ese combate.

## 8. Recompensas

- 5 skins exclusivas por nave: TITAN, VEGA, QUASAR, ESPECTRO, AURORA.
- 10 variantes terminales de jefe, usadas solo en `maximo` con `maximo_anatomia`.
- Colapso terminal del LEVIATAN exige `leviatan_sin_margen`.
- 3 paginas del Archivo: Mapa de Presion, Atlas de Cicatrices, Registro de Protocolos.
- Portada con 16 insignias.

## 9. Genoma y adaptacion

- Vector de 12 valores entre 0 y 255.
- Zona 3x3, distancia al borde, disciplina de disparo, poderes, rutas, Nodo y causa de muerte.
- Se guarda localmente junto a un resumen acumulado.
- KRAKEN usa el mismo dato para anticuerpos con senal previa.
- Anatomia procedural determinista.
- Exportar/importar sin red con validacion estricta.
- Sin romper el juego ante datos invalidos.

## 10. Verificacion realizada

- `node --check`: 7/7 modulos.
- Harness Paso 1 Abismo: 23/23.
- Harness Paso 2 Abismo: 18/18.
- Harness guardado y libreas: 19/19.
- Harness atlas y gating: 17/17.
- Navegador: Hangar bloqueado y desbloqueado, arranque de `maximo` con score 2.00, record separado, fallback a `cerco`.
- Navegador: VIGIA con `pressure: 1.14`, segunda lectura forzada al 17 % que anade `beam`.
- Navegador: CERO con una vida, un escudo y sin `abyss`.
- Navegador: 10/10 Nodos en Abismo con variantes activas y segunda lectura.
- Standalone: 7 scripts inline, 52 PNG en data URI, sin rutas locales.
- Standalone: 17/17 comprobaciones.
- Movil: sin desbordamiento horizontal a 390 px y 320 px.
- Commits: `664ed89` y `5f43972`.

## 11. Pendiente

- Partida completa de Abismo para calibrar balance.
- QA de combate de las diez variantes terminales.
- Colapso normal y terminal del LEVIATAN.
- Rendimiento de hojas terminales en movil.
- QA final sin conexion en escritorio y movil.
- Confirmar CERO en campana completa.

## 12. Problemas conocidos

- El espacio del Hangar se distribuye mal a 90 % de zoom; la nave no se ve bien y hay espacio vacio aprovechable.
- El balance de Abismo aun no se ha medido con partidas reales.
- Las variantes terminales se activan por logro, pero no se han probado en combate real.
- `docs/` contiene muchos handoffs; puede haber informacion redundante o desactualizada.
- El arbol de trabajo tiene cambios ajenos de etapas anteriores.

## 13. Instruccion para Claude

Se ejecutaron las sugerencias de implementacion de Claude para Abismo: presion, adaptacion, KRAKEN RELEE, segunda lectura, menos recuperacion y variantes. El usuario sigue sintiendo que el juego aun no tiene ese toque diferenciador.

Por favor analiza:

1. Si la arquitectura y el canon son coherentes.
2. Si hay errores en la logica del juego.
3. Si hay errores o contradicciones en este resumen.
4. Que falta para que el juego tenga una identidad diferenciadora.
5. Que cambios de balance o UX son mas urgentes.
6. Si la distribucion del Hangar y la presentacion pueden mejorar.
7. Si el sistema de genoma/anticuerpos realmente crea adaptacion o solo mas ataques.
8. Si Abismo es distinto de CERO en sensacion, no solo en numeros.
9. Si los textos y nombres comunican bien el canon.
10. Si hay riesgos de guardado, migracion o offline.

No cambiar codigo sin confirmacion explicita. Primero reportar hallazgos y propuesta.