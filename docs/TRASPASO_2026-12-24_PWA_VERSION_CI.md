# Traspaso de sesión · 2026-12-24 · PWA, versión 3.2.0, build autónomo y CI

Documento para que otro agente retome el trabajo sin releer el chat. Fuente de verdad del código: el repositorio. Este documento resume lo hecho, lo comprobado y lo pendiente en la sesión del 2026-12-24.

## Estado del repositorio al cerrar la sesión

- Repo de trabajo usado en la sesión: `worktree temporal` (no tocar `repo principal`).
- Remoto: `https://github.com/KRATOS1430D/Eco-Protocolo-Kraken` · rama `main`, sincronizada con `origin/main`.
- Último commit: `4e231a1` (`test(pwa): automatizar el service worker en CI y actualizar el build autonomo`).
- Árbol de trabajo limpio tras el commit `4e231a1` (`## main...origin/main`). Después se añadieron la landing y documentos sin commitear; ver la sección final “Actualización posterior”.
- Sitio publicado: `https://kratos1430d.github.io/Eco-Protocolo-Kraken/` (GitHub Pages, solo runtime; workflow `pages.yml`).
- Versión visible unificada en **3.2.0**: `package.json`, `package-lock.json`, `src-tauri/tauri.conf.json`, `src-tauri/Cargo.toml`, `js/config.js` (`NK.VERSION`), badge y build del `README.md`.
- `CACHE_VERSION` de `sw.js` sigue en **`v2`** (no se subió en esta sesión).
- `dist/Eco_Protocolo_Kraken_v3.2.0.html` existe en local (14,2 MB, ignorado por git); se generó con el árbol sucio (`NK.BUILD.dirty = true`, hash `6a78bc2+dirty`). No está publicado en ninguna Release.

## Commits de esta sesión (en `main` y `origin/main`)

| Commit | Mensaje | Contenido |
|---|---|---|
| `174f58d` | `docs: registrar pruebas del service worker en local y en GitHub Pages` | Entradas de `docs/SESIONES.md` con las pruebas del SW en local y contra Pages. Solo documentación. |
| `6a78bc2` | `chore: unificar la version visible del proyecto en 3.2.0` | `js/config.js` (`NK.VERSION`), `README.md` (badge y nombre de salida del build), `docs/SESIONES.md`. |
| `4e231a1` | `test(pwa): automatizar el service worker en CI y actualizar el build autonomo` | `tools/qa-service-worker.js` (nuevo), `.github/workflows/ci.yml`, `tools/build-standalone.ps1`, `tools/build-standalone.js` (eliminado), `tools/qa-sprite-atlases.js`, `docs/SESIONES.md`. |

## Trabajo realizado, por tema

### 1. Prueba del service worker en local con `?sw=1`

- Método: servidor estático `python -m http.server 8765 --bind 127.0.0.1` sobre el runtime + Playwright Chromium 159 con perfil temporal en `http://127.0.0.1:8765/?sw=1`.
- Resultados comprobados:
  - SW activo en `/sw.js`, scope raíz; tras recargar, página controlada y caché `eco-kraken-v2` con 131 entradas (`index.html`, `js/config.js`, CSS).
  - Recarga sin conexión: el juego carga (`Eco - Protocolo Kraken`, `NK.VERSION` `3.0.0` entonces, canvas, 37 botones, controlado por el SW), sin errores.
  - Subida simulada de `CACHE_VERSION` `v2` → `v3` (cambio temporal en `sw.js` y restaurado): SW nuevo activado, `eco-kraken-v2` borrada, solo `eco-kraken-v3` con 3 recursos del núcleo.
- Documentado en `docs/SESIONES.md` (entrada “Prueba local de la PWA con service worker (`?sw=1`)”).

### 2. Prueba del service worker contra GitHub Pages

- Fase 1 directa contra `https://kratos1430d.github.io/Eco-Protocolo-Kraken/?sw=1`:
  - Registro con scope y script de Pages; tras dos recargas, página controlada y `eco-kraken-v2` con 131 entradas (`index.html`, `js/config.js`, `js/interface.js`, CSS).
  - Offline: recarga carga el juego (`NK.VERSION` `3.0.0` entonces), sin errores.
- Fase 2 (subida de versión sin tocar el sitio): mismo perfil con un proxy HTTPS local que reenvía el sitio publicado y solo sirve `sw.js` con `CACHE_VERSION` `v3` (certificado local aceptado solo en ese navegador de prueba mediante `--ignore-certificate-errors` + `--ignore-certificate-errors-spki-list` y `--host-resolver-rules=MAP kratos1430d.github.io 127.0.0.1`).
  - Resultado: SW v3 activado, `eco-kraken-v2` borrada, solo `eco-kraken-v3` (3 recursos); tras recargar, 126 entradas y juego cargado; `sw.js` real de Pages siguió en `v2` antes y después.
- Detalle aprendido: Playwright `context.route('**/sw.js', …)` **no** intercepta la petición de actualización del service worker (0 impactos); por eso se usó el proxy local. Un intento inicial con proxy y certificado no confiado falló con “An unknown error occurred when fetching the script” hasta añadir la huella SPKI.
- Documentado en `docs/SESIONES.md` (entrada “Prueba del service worker contra GitHub Pages (`?sw=1`)”).

### 3. Unificación de versión a 3.2.0

- Se eligió `3.2.0` porque ya lo usaban `package.json`, `package-lock.json`, `src-tauri/tauri.conf.json` y `src-tauri/Cargo.toml`.
- Cambios:
  - `js/config.js`: `NK.VERSION = '3.0.0'` → `'3.2.0'`.
  - `README.md`: badge `version-v3.0.0` → `version-v3.2.0` (alt y src); línea de desarrollo `# genera dist/Eco_Protocolo_Kraken_v3.0.0.html` → `v3.2.0.html`.
  - **No se tocó** el enlace de descarga del README a `Eco_Protocolo_Kraken_v3.0.0.html`: es el asset real de la Release existente `v3.0.0-baseline` (única Release publicada).
- Comprobación con Node: `package.json=3.2.0 NK.VERSION=3.2.0 badge=3.2.0 match=true`.
- Documentado en `docs/SESIONES.md` (entrada “Unificar version visible en 3.2.0”).

### 4. Regeneración del HTML autónomo v3.2.0

- Primer intento falló en `tools/build-standalone.ps1`: el HTML generado aún tenía `<script src=…>` porque la lista de módulos estaba desactualizada.
- Correcciones en `tools/build-standalone.ps1`:
  - Lista de módulos actualizada y en orden de `index.html` (22): añadidos `save.js`, `abyss-lore.js`, `abyss-narrative-abismo.js`, `memory-lines.js`, `ship-fx.js`, `danmaku-core.js`, `bg-reactive.js`.
  - Emparejado de etiquetas `<script src="js/…"></script>` con regex (`[regex]::Match`) para no depender de la sangría (la de `ship-fx.js` no tiene espacios).
  - Incrustación de `assets/effects/ship_fx_sheet.png` (el runtime lo pide al iniciar y faltaba) y validación que falla si queda la ruta local `assets/effects/ship_fx_sheet.png`.
- Resultado del build: `check-all: PASS`, `dist/Eco_Protocolo_Kraken_v3.2.0.html`, 14,2 MB, 271 sprites incrustados, `Version: 3.2.0 | hash: 6a78bc2 | … | PRUEBA (arbol con cambios)`.
- Prueba de carga offline (Playwright, `file://`, contexto offline): título `Eco - Protocolo Kraken`, `NK.VERSION` `3.2.0`, canvas 1280x720 pintado, 37 botones, 0 `<script src>`, 0 `<link rel="stylesheet">`, 0 peticiones externas, 0 errores de consola/página.
- Limitaciones conocidas del autónomo: Three.js y los GLB del Hangar no se incrustan (cae al sprite 2D por diseño); las ilustraciones de escena/retratos completos solo se incrustan con `-EmbedScenes`.
- Documentado en `docs/SESIONES.md` (entrada “Regenerar el HTML autónomo v3.2.0 y probar su carga sin conexión”). Sin cambios en `index.html`, `js/`, `css/` ni el sitio publicado.

### 5. Retiro de `tools/build-standalone.js`

- Revisión: el constructor Node no lo llamaba ningún script, workflow ni documentación vigente; solo el test 11 de `tools/qa-sprite-atlases.js` lo leía como texto. Estaba desfasado: 15 módulos (faltaban 7), 3 capas de portada (sin `portada-fondo-abismo.webp`), sin `ship_fx_sheet.png`, sin naves/fondos/retratos/vistas/escenas, sin dedupe/minificación ni validaciones.
- Acciones: `tools/build-standalone.js` eliminado; `tools/qa-sprite-atlases.js` test 11 ahora solo revisa `tools/build-standalone.ps1`.
- Verificación: `node tools/qa-sprite-atlases.js` → `RESULTADO: 11/11`; `node tools/check-all.js` → `Total: 4/4 passed`.
- Las menciones al `.js` que quedan en `docs/` son históricas.
- Documentado en `docs/SESIONES.md` (entrada “Retiro de tools/build-standalone.js”).

### 6. Automatización de la prueba del service worker en CI

- Nuevo `tools/qa-service-worker.js`:
  - Levanta un servidor estático local sobre la raíz del repo (MIME correctos, puerto aleatorio en `127.0.0.1`, `favicon.ico` → 204) y prueba con Playwright Chromium.
  - Lee `CACHE_VERSION` de `sw.js` y calcula la versión siguiente (p. ej. `v2` → `v3`). La subida se simula solo en memoria: el servidor responde `sw.js` con la versión siguiente; el archivo del repo no se modifica.
  - 9 comprobaciones: `version-detectada`, `registro-sw1`, `cache-caliente`, `offline-recarga`, `bump-sw-activo`, `bump-borra-anterior` (incluye que una caché ajena `otro-origen-prueba` sobrevive), `bump-recarga`, `sin-errores-pagina`, `sin-errores-consola`.
  - Local: requiere `NODE_PATH` apuntando a `node_modules` con `playwright` o `playwright-core`; con `playwright-core` hay que pasar `CHROMIUM_PATH` (el script ya no autodetecta Chromium por `LOCALAPPDATA`).
  - En CI: Playwright resuelve el Chromium instalado por el workflow; no hace falta `CHROMIUM_PATH`.
  - Los errores de red esperados durante y justo después de la recarga offline se ignoran (ventana de gracia) para evitar intermitencias; los errores de página nunca se ignoran.
- `.github/workflows/ci.yml`: pasos nuevos antes de los tests del servidor co-op:
  - `Instalar Playwright Chromium`: crea `$RUNNER_TEMP/pw`, ejecuta `npm install --prefix "$RUNNER_TEMP/pw" --no-save --no-package-lock --no-audit --no-fund playwright@1.66.1` y `"$RUNNER_TEMP/pw/node_modules/.bin/playwright" install --with-deps chromium`. No modifica `package.json` ni las dependencias de escritorio.
  - `Prueba del service worker (PWA)`: `NODE_PATH: ${{ runner.temp }}/pw/node_modules`, `run: node tools/qa-service-worker.js`.
- Verificación local: dos ejecuciones con `NODE_PATH` + `CHROMIUM_PATH` (Chromium 1255, `playwright-core` 1.66.1) → `RESULTADO SW-E2E 9/9`, exit 0.
- Documentado en `docs/SESIONES.md` (entradas “Automatizar la prueba del service worker en CI” y “Simplificar tools/qa-service-worker.js y revisar el paso de CI”).

### 7. Resultado de GitHub Actions

Comprobado con la API de GitHub Actions:

- Commit `174f58d70e15929a3d74ab7d7c1cd31fe606f747`:
  - CI run `51579315464` → `completed` / `success` (2026-12-24T11:53:24Z).
  - Deploy Pages run `51579315376` → `completed` / `success` (2026-12-24T11:53:32Z).
- Commit `4e231a1d6de8d5ea33778270fc76cb41aab9a10a`:
  - CI run `51583341098` → `completed` / `success` (2026-12-24T12:18:51Z). Job `verify` en `success`; pasos nuevos `Instalar Playwright Chromium` y `Prueba del service worker (PWA)` en `success`.
  - Deploy Pages run `51583340839` → `completed` / `success` (2026-12-24T12:18:35Z).

## Cómo reproducir las pruebas

```bash
# Suite completa (hook de pre-commit)
node tools/check-all.js

# Atlas (test 11 revisa solo tools/build-standalone.ps1)
node tools/qa-sprite-atlases.js

# Prueba E2E del service worker en local (Windows con playwright-core)
NP=$(cygpath -m /tmp/pw-eco/node_modules)
CHROMIUM_PATH="$LOCALAPPDATA/ms-playwright/chromium-1255/chrome-win64/chrome.exe" \
  NODE_PATH="$NP" node tools/qa-service-worker.js

# Build autónomo (PowerShell)
powershell.exe -NoProfile -ExecutionPolicy Bypass -File tools/build-standalone.ps1
# Salida: dist/Eco_Protocolo_Kraken_v<NK.VERSION>.html
```

- `/tmp/pw-eco` y `$LOCALAPPDATA/ms-playwright/chromium-1255` son instalaciones temporales fuera del repo usadas solo en esta máquina; no forman parte del proyecto.
- La prueba del SW contra Pages con subida de versión necesitó un proxy HTTPS local con certificado propio y sustitución en memoria de `sw.js`; no se añadió al repo.

## Pendientes priorizados

1. **Validar la PWA en móvil real por HTTPS** (Android/iOS): instalación, safe-area/notch, offline y rendimiento en combate. Requiere dispositivo físico. *(Pendiente desde el plan de publicación.)*
2. **Jugar campañas manuales completas de CERO y ABISMO** con el código actual, en escritorio y móvil. Requiere el usuario; las simulaciones no sustituyen esta validación.
3. **Publicar Release `v3.2.0` con el standalone limpio** y actualizar el enlace del README.
   - Regenerar desde árbol limpio (ahora `tools/build-standalone.ps1` está commiteado, pero hay que confirmar que `git status --porcelain` esté vacío para `dirty: false`), subir `Eco_Protocolo_Kraken_v3.2.0.html` como asset y cambiar en `README.md` el enlace `Eco_Protocolo_Kraken_v3.0.0.html` por el nuevo (la Release actual es `v3.0.0-baseline`).
4. **Automatizar el build/estado del autónomo en CI**: job `windows-latest` que ejecute `tools/build-standalone.ps1` y un smoke de carga offline; o al menos un `qa-standalone.js` antes de publicar. Evita repetir la rotura silenciosa de la lista de módulos.
5. **Desplegar y probar el relay CO-OP real** con 2–4 pilotos por internet. La función existe en `server/`; no hay despliegue público confirmado y la política técnica exige declarar coste, hosting, licencia y plan de caída. Solo si se va a anunciar el CO-OP.
6. **Reconstruir los instaladores de escritorio Tauri** con versión 3.2.0 (`package.json`, `src-tauri/tauri.conf.json`, `Cargo.toml` ya están en 3.2.0).
7. **Revisar rendimiento y peso inicial en móvil** (carga en red lenta, memoria, FPS en Nodos con más balas). Complementa el punto 1.

## Riesgos y notas para el próximo agente

- `CACHE_VERSION` de `sw.js` sigue en `v2`; no subirla sin subir el valor por la razón habitual, y si se cambia, actualizar `tools/qa-pwa-touch.js` (test `D8/sw-version-v2` espera `v2`) y `docs/README.md` si aplica. `qa-service-worker.js` lee la versión dinámicamente.
- El autónomo se construye con PowerShell; en Linux CI no se genera. `tools/build-standalone.js` ya no existe: cualquier flujo externo debe usar `tools/build-standalone.ps1`.
- El build autónomo actual en `dist/` está marcado `+dirty`; no publicarlo tal cual en una Release.
- El enlace de descarga del README apunta a la Release antigua `v3.0.0-baseline` mientras no se publique la `v3.2.0`.
- La prueba de CI del service worker descarga Playwright y Chromium en cada ejecución (suma tiempo al job) y solo cubre Chromium de escritorio.
- `opencode.json` sigue retirado del índice e ignorado en `.gitignore`; no hay `gh` CLI; las consultas a la API de GitHub se hacen con el token de `git credential fill` sin imprimirlo.
- No se tocó `repo principal` en esta sesión.

## Actualización posterior: landing promocional y diseño de tarjetas/mini-juego

Añadido después del commit `4e231a1` (sin commitear todavía):

- **Landing primera versión en `landing/`** (carpeta ignorada por `.gitignore`, no entra en git tal como está):
  - `landing/index.html`, `landing/landing.css`, `landing/landing.js` y `landing/assets/` (capturas de `docs/showcase`, capas de portada, 6 naves, 10 jefes recortados a 160×160, logo e iconos).
  - Secciones: hero vivo, “Qué es”, clip en bucle con 5 capturas, Hangar (6 naves), Nodos (10 jefes), Dificultades (CONTENCIÓN, CERCO, CERO, ABISMO), Sello, Offline/PWA, CTA final y footer. Sin librerías externas y con `prefers-reduced-motion`.
  - Sin cambios en el runtime (`index.html`, `js/`, `css/`, `assets/`, `sw.js`).
  - Cómo verla: desde la raíz del repo, `python -m http.server 8766 --bind 127.0.0.1` y abrir `http://127.0.0.1:8766/landing/`. También se puede abrir `landing/index.html` directamente; los enlaces `../index.html` y `../atlas.html` funcionan si está en `landing/` dentro del repo.
  - Verificación registrada en `docs/SESIONES.md`: Playwright en 1440×900 y 390×844, sin errores, 29 imágenes cargadas, sin desbordamiento horizontal, menú móvil y pausa del clip funcionando, enlaces internos 200.
- **Documento de diseño** `docs/DISENO_TARJETAS_Y_MINIJUEGO_LANDING.md`: referencia para las tarjetas compartibles de incursión y el mini-juego de la landing (mecánica, datos, formatos, privacidad, fases y criterios de aceptación). No implementado.
- **Estado del árbol**: `docs/SESIONES.md` modificado; `docs/TRASPASO_2026-12-24_PWA_VERSION_CI.md` y `docs/DISENO_TARJETAS_Y_MINIJUEGO_LANDING.md` sin rastrear; `landing/` ignorada por git. Todo pendiente de decisión/commit.

### Pendientes nuevos derivados de la landing

1. **Decidir publicación de la landing**: `landing/` está en `.gitignore` y `.github/workflows/pages.yml` publica solo el runtime. Opciones: quitar la regla y añadir la landing al workflow de Pages, o publicarla en otro sitio/repositorio.
2. **Ajustar enlaces y `og:image`** si la landing no se sirve en `/landing/` del mismo dominio: `../index.html`, `../atlas.html` y el `og:image` relativo actual.
3. **Implementar el MVP del diseño**: tarjeta compartible 1080×1080 y mini-juego con un patrón; después formato vertical, QR y aviso de reto en la landing.
4. El resto de pendientes previos (móvil real, campañas CERO/ABISMO, Release v3.2.0 con standalone limpio, build autónomo en CI, relay CO-OP, instaladores Tauri, rendimiento móvil) siguen vigentes.
