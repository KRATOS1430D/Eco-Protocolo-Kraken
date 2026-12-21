<p align="center">
  <img src="assets/ui/logo_eco_protocolo_kraken.png" alt="ECO · Protocolo Kraken" width="560">
</p>

<p align="center">
  <b>Bullet hell vertical de KRAKEN en la Quinta Cámara del Sector 5.</b><br>
  ECO es una reimpresión incompleta. Tú eres el invasor.
</p>

<p align="center">
  <img alt="Versión v3.0.0" src="https://img.shields.io/badge/version-v3.0.0-78d8c2">
  <img alt="HTML5 y Web Audio" src="https://img.shields.io/badge/HTML5-Web%20Audio-d19a62">
  <img alt="Standalone offline" src="https://img.shields.io/badge/Offline-Standalone-a84e58">
  <img alt="Co-op 2 a 4 jugadores" src="https://img.shields.io/badge/Co--op-2--4P-8e8492">
</p>

## Jugar

- **En el navegador:** <https://kratos1430d.github.io/Eco-Protocolo-Kraken/>
- **Offline:** descarga `Eco_Protocolo_Kraken_v3.0.0.html` desde la pestaña [Releases](https://github.com/KRATOS1430D/Eco-Protocolo-Kraken/releases) y ábrelo con doble clic. Es un único archivo HTML autónomo: no necesita servidor ni conexión.

## Galería

| Menú | Hangar |
|---|---|
| ![Menú](docs/screenshots/menu.png) | ![Hangar](docs/screenshots/hangar.png) |
| **Fondos** | **Combate** |
| ![Fondos](docs/screenshots/fondos.png) | ![Combate](docs/screenshots/combate.png) |

## Qué incluye

- **10 Nodos/jefes** con fases escalonadas, puntos débiles y despedidas propias.
- **8 guardianes de cámara** con patrones distintos y furia al 40 % de vida.
- **6 naves** jugables, sus cascos **MK-II** y **6 pinturas** de casco.
- **106 viñetas** narrativas y **34 retratos de diálogo** (incluye variantes de furia e `IMPRESIÓN`).
- **10 vistas HD** del Sector 5, atlas de **16 familias de proyectiles** y audio 100 % sintetizado con Web Audio.
- **Co-op 2-4P** por WebSocket con relay propio (anfitrión autoritativo).
- Dificultades CONTENCIÓN, CERCO, PROTOCOLO CERO y PROTOCOLO ABISMO.

## Controles

| Acción | Teclado / Ratón | Mando | Táctil |
|---|---|---|---|
| Mover | WASD o flechas | Stick / D-pad | Arrastrar |
| Disparar | ESPACIO / Z (mantener) | A | Arrastrar |
| Foco | MAYÚS | FOCO / gatillo | Botón FOCO |
| Evadir | ESPACIO ×2 | B | Botón EVADIR |
| Pausa | P / ESC | START | Botón PAUSA |
| Silencio | M | — | Botón AUDIO |

## Co-op en red

El multijugador usa el relay incluido en `server/`:

```bash
cd server
npm install
npm start
# relay escuchando en ws://127.0.0.1:8787
```

Después, en el juego: **Multijugador** → elige dificultad, nave y número de pilotos → **Crear sala (Anfitrión)** o **Unirse con código**. Para jugar entre máquinas distintas, expón el relay con tu propio hosting o túnel y cambia la dirección del servidor en el panel.

Para apuntar a un relay desplegado: abre el juego con `?relay=wss://tu-servicio.onrender.com` o pega la URL en el panel Multijugador. El plan gratuito de Render duerme tras inactividad: el primer arranque puede tardar 30-50 s.

## Desarrollo

```bash
node tools/check-all.js                     # sintaxis + suites de QA
powershell -File tools/build-standalone.ps1 # genera dist/Eco_Protocolo_Kraken_v3.0.0.html
```

El juego no depende de frameworks ni de fuentes externas: HTML, CSS y JavaScript cargados en este orden desde `index.html`.

## Estructura

```
index.html          portada, HUD y paneles
css/game.css        sistema visual completo
js/                 motor, entidades, jefes, director, interfaz y multijugador
assets/             sprites, retratos, vistas, naves y fondos
server/             relay WebSocket del co-op
tools/              build del standalone y suites de QA
docs/               lore, baseline v3 y documentación de sesiones
```

---

ECO · Protocolo Kraken · Sector 5 · Una señal no debería volver. Tú sí.
