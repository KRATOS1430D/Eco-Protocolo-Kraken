# Eco - Protocolo Kraken: estado del proyecto

Actualizado: 2026-12-24. Fuente de verdad: código y pruebas automatizadas vigentes; las notas fechadas de `docs/SESIONES.md` y `docs/REGISTRO_SESIONES.md` conservan su contexto histórico.

## Estado general

El juego individual y sus sistemas principales están implementados. La calidad automatizada es amplia, pero todavía no hay evidencia de una campaña manual completa de CERO o ABISMO ni de una pasada reciente en móvil. Es una versión avanzada en desarrollo, no un lanzamiento público terminado.

## Producto y canon

- Bullet hell vertical en HTML Canvas y JavaScript modular.
- KRAKEN es la defensa orgánica abandonada del Sector 5; ECO es una reimpresión incompleta del piloto; el jugador es el invasor.
- Diez Nodos; Nodo 10, KRAKEN - LEVIATÁN, es la defensa terminal.
- Protocolos visibles: CONTENCIÓN, CERCO, CERO y ABISMO. Sus diferencias y el canon completo están en [`AGENTS.md`](../AGENTS.md).
- Hay seis naves, rutas, guardianes, poderes, meta-progresión, Archivo, Codex, Logros y reliquias de jefe. En una incursión se llevan dos reliquias activas; la elección de reemplazo puede compartirse en CO-OP.
- La campaña individual conserva su funcionamiento sin conexión. El CO-OP PvE experimental admite salas de 2 a 4 pilotos y requiere un relay WebSocket.

## Estructura de trabajo

- `index.html`, `css/`, `js/`, `assets/`: cliente y recursos.
- `server/`: relay opcional y sus pruebas automatizadas.
- `tools/`: compilación, QA y herramientas de recursos.
- `docs/`: decisiones, guías actuales, registros históricos e informes. Ver el [índice documental](README.md).
- `dist/`: compilación autónoma generada, ignorada por Git. Se regeneró al cierre (2026-12-26); puede quedar desactualizada frente al código fuente si cambia el código fuente.
- `_archivo/`: material anterior conservado como archivo; no es fuente activa del juego.

## Verificación registrada

Última pasada automatizada registrada el 2026-12-24:

- `node tools/check-all.js` -> `Total: 4/4 passed`.
- `npm --prefix server test` -> salida 0; incluye campañas simuladas ABISMO/CERO con 2 y 4 pilotos, pruebas de relay y soak breve.
- CI de GitHub Actions en verde en `main`; Deploy Pages publica solo el runtime (`/docs`, `/tools`, `/server` y `/opencode.json` responden 404).
- Los detalles y límites de esa pasada están en [`docs/SESIONES.md`](SESIONES.md). La evidencia automatizada no equivale a una campaña jugada por una persona.

## Pendiente antes de publicar

1. Jugar y revisar una campaña completa de CERO y otra de ABISMO; revisar la PWA y los controles en móvil real por HTTPS, incluida la recarga sin conexión.
2. Regenerar el HTML autónomo desde la fuente y verificar el archivo resultante (hecho 2026-12-26: `dist/Eco_Protocolo_Kraken_v3.2.0.html`); reconstruir los instaladores de escritorio si hace falta.
3. Si se anuncia CO-OP como función disponible por Internet, desplegar y probar el relay con dos ubicaciones reales; aún no hay endpoint público confirmado.

Las capturas de `docs/showcase` usadas por el README se actualizaron el 2026-12-24 desde el sitio publicado, con la PWA y los textos vigentes.

La licencia quedó definida: código MIT (`LICENSE`) y arte/recursos originales CC BY-NC 4.0 (`LICENSE-ART.md`).

No hay cambios de canon ni de mecánicas en este documento.
