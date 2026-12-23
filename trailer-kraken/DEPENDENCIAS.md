# Dependencias y aislamiento

Instalación local ejecutada tras la autorización del usuario. Todo quedó bajo `trailer-kraken/`; el Python global y la biblioteca Lemo no se modificaron.

## Python

Python 3.13.17 ya estaba instalado. El comando `py -3.13` falló porque el launcher de Windows no tiene esa versión registrada; `python` sí apuntó a 3.13.17 y permitió crear `.venv`.

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install numpy scipy soundfile soxr pillow fonttools
```

Versiones instaladas: NumPy 2.5.5, SciPy 1.18.1, SoundFile 0.14.0, soxr 1.2.0, Pillow 13.0.0 y fontTools 4.69.1. No se instaló voz ni `numba`: este tráiler usa síntesis original y no tiene locución.

## Node y Chromium

Se creó este `package.json` y se instaló dentro de `trailer-kraken/node_modules`:

```powershell
npm install --no-audit --no-fund
$env:PLAYWRIGHT_BROWSERS_PATH='0'
node .\node_modules\playwright-core\cli.js install chromium-headless-shell
```

Versiones observadas: Playwright Core 1.66.1, Three.js 0.170.0 y Chromium Headless Shell 161.0.8219.4. La caché de navegador queda en `node_modules/playwright-core/.local-browsers`. Playwright es Apache-2.0; Three.js es MIT. `node-loader.mjs` hace que el renderizador de Lemo resuelva Playwright desde esta carpeta, sin instalar dependencias en la biblioteca.

El primer intento npm, anterior a crear el `package.json` local, resolvió desde la raíz del juego. Retiré inmediatamente ambos módulos extraneous; `npm ls --depth=0` en `C:\dev\Kraken` volvió a listar solo `@tauri-apps/cli@2.13.1`.

## FFmpeg portable

Se usó el ZIP Windows essentials 9.1 de gyan.dev, versión release del 20 de noviembre de 2026. El proveedor indica 113 MB comprimidos y licencia GPLv3 para sus builds estáticos. El ZIP fue verificado antes de extraer: SHA-256 `b9bbbb3acece000cbeec994f856649354e52c773807841e78908374b24d658fd`. `ffmpeg.exe -version` y `ffprobe.exe -version` identifican 9.1. Los ejecutables viven en `tools/ffmpeg/release/bin`; el build solo antepone esa carpeta a PATH en el proceso, sin cambiar el PATH del sistema.

## Espacio y exclusiones

`.gitignore` excluye `trailer-kraken/.venv/`, `node_modules/`, `tools/` y `output/`. Se conserva `package.json`, su lockfile y el código editable; se excluyen navegador, binarios, entornos y renders grandes.

Medición tras completar instalación y previs: `.venv` 242,539,881 bytes; `node_modules` 385,089,880 bytes; `tools` 345,175,907 bytes. Total entorno: 972,805,668 bytes (≈927.5 MiB / 972.8 MB). `output/` ocupa 11,012,233 bytes (score provisional y siete stills); con salida, total local medido: 983,817,901 bytes (≈938 MiB / 983.8 MB). La carpeta Node incluye Chromium y utilidades descargadas por Playwright.

El sandbox bloqueó DNS al principio. Los permisos de red aprobados permitieron descargar desde PyPI, npm/CDN de Playwright y gyan.dev. La biblioteca Lemo no recibió instalaciones ni cambios. El binario GPLv3 queda ignorado por Git; conserva el `LICENSE` incluido si se copia junto con el proyecto.
