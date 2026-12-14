# F1 Autoridad del servidor - plan corto

> **For agentic workers:** REQUIRED SUB-SKILL: Native execution in this session, task-by-task.

**Goal:** Hacer autoritativo el corte vertical de Nodo 1 para dos pilotos sin alterar el modo individual.

**Architecture:** `server/protocol.js` separa el estado de simulacion (reloj 60 Hz, jugadores, jefe VIGIA, balas, hazards e items) de `server/index.js` (WebSocket y transporte). El cliente conserva `js/core.js` y `js/entities.js` para el modo offline; cuando `state.multiplayerActive` es verdadero, `js/multiplayer.js` recibe snapshots, interpola naves y `js/interface.js` dibuja el estado autoritativo.

**Snapshot autoritativo:** `serverTick`, seed, Nodo/fase, `boss:{hp,maxHp,phase,x,y}`, `players:{id,x,y,vx,vy,shield,lives,alive}`, `enemyBullets`, `hazards`, `items`, score compartido fijo en cero para F1.

**Prediccion cliente:** solo movimiento visual de la nave local entre snapshots y envio de input. El cliente no decide vida del jefe, fase, posiciones de balas, hazards, items, dano, score ni colisiones.

## Modulos

- `server/protocol.js`: simulacion pura, sin DOM ni canvas.
- `server/index.js`: WebSocket, salas, validacion y difusion de snapshots.
- `js/multiplayer.js`: conexion, inputs, buffer/interpolacion y aplicacion del snapshot.
- `js/interface.js`: render de jefe, balas, hazards, items y pilotos remotos desde snapshot.
- `js/director.js`: corta el update local solo en multiplayer; el camino offline no cambia.
- `server/test/alias.test.js`: vigila que alias legacy y campos nuevos sobrevivan al pasar a lista.

## Secuencia

- [x] Añadir estado de simulacion VIGIA y snapshot completo en Node.
- [x] Cortar simulacion local en multiplayer y conectar la interpolacion del cliente.
- [x] Añadir prueba de alias y ampliar harness headless con boss/bullets/hazards/items.
- [x] Ejecutar tests, `node --check` y `check-all`; el commit unico queda al cerrar el reporte.
