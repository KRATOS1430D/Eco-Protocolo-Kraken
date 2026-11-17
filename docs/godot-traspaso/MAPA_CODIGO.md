# Mapa de codigo - JS a Godot

Los numeros de linea cambian; buscar por nombre de funcion.

| Sistema | Origen en JS | Equivalente sugerido en Godot |
|---|---|---|
| Bucle principal | interface.js `frame(now)` | `_physics_process` / `_process` en un GameRoot; dt limitado a 0.04 s |
| Escalado y canvas | core.js `NK.canvas.resize()`, interface.js `drawFrame()` | Viewport 2D + CanvasLayer; NO repetir el blit a pantalla completa |
| RNG determinista | rng.js `NK.rng` | `RandomNumberGenerator` con semilla explicita y wrapper propio |
| Constantes y datos | config.js `NK.*` | Resources/GDScript const o `.tres`: naves, jefes, dificultades, NK.JUICE |
| Guardado v14 | core.js `NK.save` | `user://` + JSON con migracion; mantener claves records.maximo, records.cero |
| Audio sintetizado | core.js `NK.audio` (Oscillator/BufferSource) | AudioStreamGenerator o samples generados; buses Musica/SFX; tope de 8 voces con prioridad |
| Entrada teclado/mando/tactil | core.js `NK.input`, interface.js eventos pointer | InputMap + `_input`; arrastre tactil relative al viewport |
| Utilidades | core.js `NK.utils` | Clase statica Utils |
| Genoma / huella | core.js `NK.genome` | Resource GenomeVector, serialize en save |
| Lectura / anticuerpos | core.js `NK.reading`, bosses.js `genomeAntibodiesFor` | Resource de lectura + factories de patrones |
| Sesion y diario | core.js `NK.sessionLog`, interface.js `dailyHistory` | Ring buffer en memoria; sessionLog NO se persiste |
| Jugador y movimiento | entities.js `startPlayer`, `updatePlayer`, `fire` | CharacterBody2D o Node2D con velocity; armas como Resources |
| Enemigos | entities.js `spawnEnemy`, `updateEnemies`, `killEnemy` | PackedScene por tipo + pool de instancias |
| Balas | entities.js/bosses.js `state.bullets`, `state.enemyBullets` | Area2D o Node2D + pool; colisiones por capas |
| Particulas y juice | entities.js pool de 520, `explosionLayers`, `burst` | GPUParticles2D o pool propio; copiar NK.JUICE |
| Jefes y fases | bosses.js `spawnBoss`, `setupPhase`, `updateBoss` | BossRoot con state machine de fases y Resource de ataque |
| Patrones de bala | bosses.js `executeAttack` (type -> fire*) | Resources AttackSpec + strategies por tipo |
| Relectura y Archivo Vivo | bosses.js `replayLethalPattern`, `archivoPoints`, `armArchivo` | Portar literal; depende de witnessLog y de CERO |
| Amenaza, oleadas, Nodos | director.js `update`, `checkThreshold`, `startBoss` | Director Node2D autoload |
| Muerte, rescate, CERO | director.js `playerDied`, `rescueRun`, `tryReopenAfterDeath` | State machine de incursion; cuidado con SELLO y CERO |
| Contratos | config.js `NK.KRAKEN_CONTRACTS`, director.js `onBossDefeated` | Resource Contract + evaluacion por Nodo |
| HUD y menus | interface.js `ui`, index.html | Control nodes + Theme; portar textos ASCII tal cual |
| Parallax y fondos | interface.js `buildBackground`, `makeStars`, `drawWorld` | ParallaxBackground/ParallaxLayer o 3 capas de Node2D |
| Glow por lote | interface.js `queueGlow`, `flushGlow` | CanvasItem con blend mode Add; una sola immersion por frame |
| Debug FPS | interface.js `frame()` con ?debug=1 | Godot debug overlay o panel propio |

## Orden sugerido de port

1. Proyecto vacio + viewport + input + RNG + save.
2. Nave, balas, un enemigo, colisiones.
3. Director de Amenaza y un Nodo con jefe simple.
4. Los 10 jefes y fases (lo mas largo).
5. CERO, ABISMO, relectura y Archivo Vivo.
6. HUD, Archivo, Codice, Hangar, Diario.
7. Juice y audio.
8. QA y exportacion.
