# F2.2 Host autoritativo con simulacion real

## Alcance

CONTENCION, Nodo 1-10, dos pilotos y sala privada. El host mantiene `director`,
`bosses` y `entities` reales; el invitado solo envia input y aplica snapshots.
El relé no calcula vida, fases ni proyectiles.

## Corte de modulos

- `server/relay.js`: sala host-authority, handshake `NK.BUILD`, relay de input y
  snapshots, heartbeat, control de frecuencia y pausa por visibilidad.
- `server/index.js`: enruta salas `authority:host` al relé; conserva `Room`
  compacto para los tests de respaldo existentes.
- `js/multiplayer.js`: roles `host`/`guest`, input remoto para host, snapshots
  serializados, pausa visible y cuenta atras de reanudacion.
- `js/director.js`: el early-return de multiplayer solo aplica al invitado; el
  host sigue ejecutando la simulacion real.
- `js/entities.js`: actualiza el piloto remoto y le permite disparar sin alterar
  el camino offline.
- `js/interface.js`: pausa por `document.hidden` del host y HUD de autoridad.

## Contrato de autoridad

- Host: simula a 60 Hz y envia snapshots a 20 Hz.
- Guest: no ejecuta `director`/`bosses`/`entities`; interpola snapshots y envia
  input.
- El relé rechaza builds distintos, snapshots demasiado frecuentes o grandes,
  y limita inputs por segundo.
- Al ocultar host: `room.paused` para ambos; al volver visible: cuenta atras de
  1.5 s y reanudacion sincronizada.

## Verificacion

- Tests Node: serializacion, handshake mismatch, pausa/reanudacion, rate limit.
- Tests JS: host no corta director; guest si lo corta.
- `node --check` de JS tocados, `npm test` en `server/` y `node tools/check-all.js`.
