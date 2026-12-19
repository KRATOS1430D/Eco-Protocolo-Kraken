# Eco - Protocolo Kraken

Un bullet hell vertical sobre una incursión en el Sector 5. KRAKEN es la defensa orgánica de una cámara de terraformación abandonada; ECO, una reimpresión incompleta del piloto. El jugador invade, y KRAKEN aprende de sus decisiones.

## El juego

- Diez Nodos con jefes, fases y patrones legibles.
- Cuatro protocolos: CONTENCIÓN, CERCO, CERO y ABISMO.
- Seis naves, mejoras, rutas, reliquias de jefes y Archivo de la incursión.
- Campaña individual que puede jugarse sin conexión.
- CO-OP PvE experimental para 2 a 4 pilotos mediante un relay WebSocket. El repositorio incluye el servidor; no hay un servicio público alojado por el proyecto.

## Ejecutar

Requiere un navegador moderno. Desde la raíz del repositorio, inicia un servidor estático:

```powershell
python -m http.server 8731
```

Abre `http://127.0.0.1:8731`. Para generar el HTML autónomo, ejecuta:

```powershell
powershell -ExecutionPolicy Bypass -File tools/build-standalone.ps1
```

El archivo se genera en `dist/`, que está excluido de Git. Para CO-OP, consulta [`server/index.js`](server/index.js), [`server/protocol.js`](server/protocol.js) y [`docs/DESPLIEGUE_F3.md`](docs/DESPLIEGUE_F3.md); hace falta iniciar o alojar el relay por separado.

## Desarrollo y estado

La fuente del juego está en `index.html`, `css/`, `js/` y `assets/`. `server/` contiene el relay opcional. [`docs/README.md`](docs/README.md) orienta la documentación activa e histórica; [`docs/ESTADO_ACTUAL.md`](docs/ESTADO_ACTUAL.md) resume qué se ha implementado, qué pruebas están registradas y qué falta para una publicación.

La base jugable y los sistemas principales están implementados. La publicación todavía necesita una campaña manual completa en CERO y ABISMO, una revisión en móvil, una nueva compilación autónoma y una decisión de licencia. CO-OP sigue siendo experimental y no tiene relay público confirmado.

## Comprobaciones

```powershell
node tools/check-all.js
npm --prefix server ci
npm --prefix server test
```

Estos comandos comprueban la sintaxis, los arneses del cliente y las pruebas automatizadas del servidor. No reemplazan una pasada manual de la campaña ni la prueba en dispositivos reales.

## Licencia

La licencia del proyecto y de sus recursos artísticos aún no está definida. No se debe asumir que el `MIT` declarado para el paquete privado del servidor cubre el juego o el arte.
