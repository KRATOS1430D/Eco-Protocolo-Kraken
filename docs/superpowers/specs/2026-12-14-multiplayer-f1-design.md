# F1 - corte vertical multijugador local

## Intent

Probar un co-op local real de dos pilotos en CONTENCION, Nodo 1 (VIGIA), con invitacion por codigo y servidor autoritativo, sin contaminar el modo individual ni sus datos persistentes.

## Alcance

- Maximo dos pilotos; sala local con codigo de seis caracteres.
- Solo CONTENCION, Nodo 1, sin records, guardado, Taller, economia, CERO o ABISMO.
- El piloto local sigue siendo `state.player[0]`; `state.player` pasa a ser una lista.
- El input se representa por piloto; el input actual de teclado/tactil conserva el indice 0.
- Jefe y enemigos pueden escoger entre pilotos vivos para ataques dirigidos.
- El servidor Node + `ws` conserva sala, inputs, tick, snapshots y reconexion.
- El modo individual mantiene la misma interfaz y comportamiento cuando no hay sala.

## No objetivos

No hay matchmaking, cuentas, versus, records co-op, replay, CERO/ABISMO, persistencia de sala, economia compartida ni cambios al build standalone o a `dist/`.

## Enfoque elegido

1. Servidor local independiente en `server/`, con `ws` y simulacion de sala minima; no se duplica el motor completo del bullet hell en F1.
2. En el cliente, una capa de compatibilidad mantiene accesos legacy (`state.player.x`) apuntando al piloto local mientras la lista contiene ambos pilotos. Esto reduce el riesgo del modo individual.
3. Los snapshots del servidor actualizan jugadores remotos; la simulacion local sigue siendo la autoridad visual del modo offline. El targeting usa una funcion comun que filtra pilotos vivos.
4. La interfaz de sala se crea desde JS con codigo y estado; no requiere modificar el build ni persistir datos.

## Pruebas de salida

- Test Node de protocolo: crear, unirse, input con secuencia/tick, snapshot y reconexion.
- Harness headless: dos clientes, dos pilotos vivos en snapshot, targeting alterno y reconexion dentro de 30 s.
- Prueba manual: dos navegadores unidos al mismo codigo local; ambos avatares visibles, input independiente y desconexion/reconexion.
- `node --check` en cada JS tocado y `node tools/check-all.js` verde.
