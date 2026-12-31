<p align="center">
  <img src="assets/ui/logo_eco_protocolo_kraken.png" alt="ECO · Protocolo Kraken" width="560">
</p>

<p align="center">
  <b>Bullet hell vertical de KRAKEN en la Quinta Cámara del Sector 5.</b><br>
  ECO es una reimpresión incompleta. Tú eres el invasor.
</p>

<p align="center">
  <img alt="Versión v3.3.0" src="https://img.shields.io/badge/version-v3.3.0-78d8c2">
  <img alt="HTML5 y Web Audio" src="https://img.shields.io/badge/HTML5-Web%20Audio-d19a62">
  <img alt="Standalone offline" src="https://img.shields.io/badge/Offline-Standalone-a84e58">
  <img alt="Co-op 2 a 4 jugadores" src="https://img.shields.io/badge/Co--op-2--4P-8e8492">
</p>

## Jugar

Elige una de las tres opciones:

| Opción | Qué descargas | Para |
|---|---|---|
| **Windows (instalador)** | `ECO - Protocolo Kraken_3.3.0_x64-setup.exe` desde [Releases](https://github.com/KRATOS1430D/Eco-Protocolo-Kraken/releases) | PC con Windows. Instala el juego como aplicación de escritorio. |
| **Celular (web app)** | Abre <https://kratos1430d.github.io/Eco-Protocolo-Kraken/> en el navegador del móvil y añádelo a la pantalla de inicio | Android y iPhone. Funciona como PWA sin instalar nada. |
| **HTML offline (PC)** | `Eco_Protocolo_Kraken_v3.3.0.html` desde [Releases](https://github.com/KRATOS1430D/Eco-Protocolo-Kraken/releases) | PC sin conexión. Único archivo HTML autónomo: ábrelo con doble clic, no necesita servidor. |

> **Nota:** el instalador de Windows (`.exe`/`.msi`) **no está firmado** digitalmente. Si aparece el aviso de Windows SmartScreen la primera vez, pulsa **"Más información" → "Ejecutar de todas formas"** (siempre que lo hayas descargado desde este repositorio oficial).

**Pasos para instalar como app en el móvil:**

- **Android (Chrome):** abre la URL de GitHub Pages → menú de Chrome (⋮) → "Añadir a pantalla de inicio" → confirma el nombre y el icono.
- **iPhone (Safari):** abre la URL de GitHub Pages → botón Compartir (□↑) → "En la pantalla de inicio" → confirma el nombre.

Ambas opciones crean un icono en tu pantalla de inicio que abre el juego directamente.

También existe una [página promocional (landing)](https://kratos1430d.github.io/Eco-Protocolo-Kraken/landing/) con el teaser de 20 s, el comparador semanal y la galería.

## Galería

| Menú principal | Hangar 3D · FARO (aurora) |
|---|---|
| ![Menú principal](docs/showcase/menu-principal.jpg) | ![Hangar 3D aurora](docs/showcase/hangar-3d-aurora.jpg) |
| **Hangar 3D · ARIETE (quasar)** | **Atlas · L2 vista orbital** |
| ![Hangar 3D quasar](docs/showcase/hangar-3d-quasar.jpg) | ![Atlas L2](docs/showcase/atlas-v3-l2-planeta.jpg) |
| **Atlas · L3 dossier Nodo 01 (VIGÍA)** | **Combate · FARO con FX de nave** |
| ![Atlas L3](docs/showcase/atlas-v3-l3-nodo01.jpg) | ![Gameplay FX](docs/showcase/gameplay-ship-fx.jpg) |

<p align="center">
  <img src="docs/showcase/save-checkpoint-aviso.jpg" width="640" alt="Checkpoint: Continuar partida / Iniciar nueva">
</p>

<p align="center">
  <img src="docs/showcase/vista-movil-390.jpg" width="280" alt="Portada móvil 390×844 (PWA)">
</p>

## Novedades en v3.3.0

- **Economía y ritmo de Nodos 01–04:** cooldown global y tope de drops de potencia en enemigos comunes, eliminación del triple drop de jefes y curvas de HP con amortiguación de DPS para ver los ciclos de firma completos.
- **Proyectiles y FX 100 % procedurales:** las 16 familias canon de proyectiles pre-renderizadas en caché offscreen (base y `ABISMO`) y FX de nave procedurales a 60 FPS sin alocaciones por frame.
- **Retención y techo de habilidad:** **Reintento instantáneo** (`R` / `< 1 s`, saltando intros ya vistas), barra **So Close** con mejor marca histórica por jefe/dificultad, **Evasión Perfecta** (`100 ms`, devolución del 40 % de dash) y **Sobrecarga de Casco Crítico** (sin bono de DPS).
- **Pulso ECO, Combo Meter y Protocolo de Purga:** recurso único `ecoCharge` acelerado por *graze* (3.75×) y Evasión Perfecta con botón contextual (`E` / móvil) para **Escudo de Contención** (50 %) o **Protocolo de Purga** (100 %, manipulación pura de balas sin daño extra).
- **Co-op Purga Sincronizada:** señal `ENLACE LISTO` y ventana de `1.2 s` para ascender de Media Purga individual a **Purga Sincronizada** con haz menta entre pilotos.
- **Adaptaciones de ECO:** 15 módulos (máx. 5 ranuras), 6 sinergias, afinidad por las 6 naves + MK-II, continuidad al siguiente ciclo y **Módulos Corruptos** de doble filo exclusivos de `PROTOCOLO ABISMO`.
- **Rejugabilidad de alto riesgo:** **Press Your Luck** exclusivo de Boss Rush / Modo Arquitecto diario, **Eco Fantasma** de tu mejor intento, **Anomalías de Registro** en el Códice y colisiones emergentes (`CARROÑERO`, `COLMENA`, `CANCERBERO`/`ORÁCULO`).

## Qué incluye

- **Hangar 3D:** las 6 naves (`vega`, `titan`, `specter`, `aurora`, `quasar`, `nova`) con modelos GLB, `+Y Up`, morro `-Z` y brillos de tobera calibrados.
- **Atlas v3 interactivo (3 niveles):** mapa planetario L2 con 10 hotspots, 10 láminas L3 originales y dossier con sprites reales (jefe base/MAX, guardián, debutantes y proyectiles).
- **Atlas v4:** portada orbital dedicada y láminas L3 limpias (01-VIGÍA, 02-COLMENA, 09-ORÁCULO sin siluetas humanas).
- **PROTOCOLO ABISMO v2:** 10 atlas `-max` de 512×512 (fila 2 de ataque/sobrecarga), 18 retratos de furia rojos, 60 escenas abisales (1344×756 y `@half`) y narrativa propia (`abyss-lore.js`, `abyss-narrative-abismo.js`) sin herencia del juego base.
- **Efectos de nave (`js/ship-fx.js`):** propulsores, dash direccional, chispas/humo/micro-fuego por daño y luces de ala con paletas mint/bronce/coral (`assets/effects/ship_fx_sheet.png`).
- **Sistema de guardado y checkpoint (`js/save.js`):** perfil versionado con backup/checksum, **Exportar / Importar JSON** y reanudación automática en el inicio seguro de cada Nodo (*Continuar partida / Iniciar nueva*).
- **Soporte móvil:** HUD y Atlas adaptados a pantallas angostas (`390×844`, `360×800`, `844×390`).
- **10 Nodos/jefes** con fases escalonadas, puntos débiles y despedidas propias.
- **8 guardianes de cámara** con patrones distintos y furia al 40 % de vida.
- **6 naves** jugables, sus cascos **MK-II** y **6 pinturas** de casco.
- **106 viñetas** narrativas y **34 retratos de diálogo** (incluye variantes de furia e `IMPRESIÓN`).
- **10 vistas HD** del Sector 5, atlas de **16 familias de proyectiles** y **audio híbrido** (8 pistas MP3 en `assets/audio/music/` con crossfade suave y fallback automático a Web Audio sintetizado offline).
- **Presentación y combate mejorados:** entradas cinemáticas de 2 s para los 10 Nodos, paletas/arquitectura de fondo propias por Nodo, beats de oleadas coreografiados, HUD compacto adaptativo (PC y móvil), balance de drops de poder (con suministros tácticos en jefes) y **tarjeta compartible 1080×1080 con Diagnóstico de KRAKEN**.
- **Co-op 2-4P** por WebSocket con relay propio (anfitrión autoritativo).
- **Lectura de KRAKEN en resultados:** al terminar una incursión, el informe resume la sesión (hits, ataque más usado, nodo con más ataques y zona de vuelo) y muestra el bloque «Lectura de KRAKEN».
- **Ajustes de accesibilidad:** modo colorblind (balas enemigas en ámbar con núcleo claro) y opacidad de balas enemigas (100/75/50 %), anulando la sacudida con `reduceMotion` o `flashIntensity: 'reduced'`.
- Dificultades CONTENCIÓN, CERCO, PROTOCOLO CERO y PROTOCOLO ABISMO.

## Controles

| Acción | Teclado / Ratón | Mando | Táctil |
|---|---|---|---|
| Mover | WASD o flechas | Stick / D-pad | Arrastrar |
| Disparar | ESPACIO / Z (mantener) | A | Arrastrar |
| Foco | MAYÚS | FOCO / gatillo | Botón FOCO |
| Evadir | ESPACIO ×2 | B | Botón EVADIR |
| Pulso ECO / Purga | E | — | Botón PULSO |
| Reintentar (derrota) | R | — | Botón REINTENTAR |
| Pausa | P / ESC | START | Botón PAUSA |
| Silencio | M | — | Botón AUDIO |

## Verificación local

```bash
node tools/qa-save.js
node tools/qa-miniboss-stall.js
node tools/qa-purge-iteration.js
node tools/qa-ship-fx.js
node tools/qa-atlas.js
node tools/qa-hangar-models.js
node tools/check-all.js   # sintaxis + todas las suites de QA
```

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
powershell -File tools/build-standalone.ps1 # genera dist/Eco_Protocolo_Kraken_v3.3.0.html
```

El juego no depende de frameworks ni de fuentes externas: HTML, CSS y JavaScript cargados en este orden desde `index.html`. Todas las rutas son relativas, así que funciona igual servido desde la raíz o desde un subdirectorio (GitHub Pages).

Las pistas musicales crudas van en `assets/audio/raw/` (ignoradas en Git) y se procesan a `assets/audio/music/` con `python tools/process-music.py` (normalización `-16 LUFS`, limpieza de metadatos y loop suave).

## Estructura

```
index.html          portada, HUD y paneles
atlas.html          Atlas interactivo de 3 niveles
css/game.css        sistema visual completo del juego
css/atlas.css       sistema visual del Atlas
js/                 motor, entidades, jefes, director, interfaz, guardado y multijugador
assets/             sprites, retratos, vistas, naves, modelos GLB y efectos
server/             relay WebSocket del co-op
tools/              build del standalone y suites de QA
docs/               lore, baseline v3, showcase y documentación de sesiones
```

## Licencia

- **Código fuente, HTML, CSS, JavaScript y herramientas:** MIT; ver [LICENSE](LICENSE).
- **Arte, textos narrativos, modelos 3D y recursos sonoros originales:** CC BY-NC 4.0; ver [LICENSE-ART.md](LICENSE-ART.md).
- **Dependencias y recursos de terceros:** conservan sus licencias propias.

---

ECO · Protocolo Kraken · Sector 5 · Una señal no debería volver. Tú sí.
