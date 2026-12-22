# ECO · Protocolo Kraken - escritorio con Tauri 2

Envoltura de escritorio opcional. **No cambia GitHub Pages ni el `index.html` clásico**: el juego sigue siendo HTML/CSS/JS servido desde la raíz.

## Requisitos en Windows

| Requisito | Estado esperado | Instalación |
|---|---|---|
| Node.js + npm | Necesario | Ya presente (`node 24`, `npm 11`) |
| WebView2 Runtime | Necesario | Normalmente preinstalado en Windows 10/11 |
| Rust (rustup, toolchain MSVC) | Necesario para compilar | `winget install Rustlang.Rustup` y luego `rustup default stable-msvc` |
| Visual Studio C++ Build Tools | Necesario para compilar | `winget install Microsoft.VisualStudio.2022.BuildTools` y añadir el workload **Desktop development with C++** |

Instalación de MSVC sin abrir el instalador interactivo:

```powershell
winget install Microsoft.VisualStudio.2022.BuildTools --override "--quiet --wait --add Microsoft.VisualStudio.Workload.VCTools --includeRecommended"
```

Si falta WebView2:

```powershell
winget install Microsoft.EdgeWebView2Runtime
```

Comprueba el entorno:

```powershell
node --version
npm --version
rustc --version
cargo --version
where.exe cl
```

## Estructura

```
package.json              scripts de escritorio y @tauri-apps/cli
tools/stage-desktop.js    copia lo necesario a dist-desktop/
src-tauri/                proyecto Rust + configuracion Tauri
  tauri.conf.json         ventana 1280x720, identificador, iconos
  Cargo.toml / build.rs
  src/main.rs             comandos save_read_all / save_write / save_remove
  capabilities/           permisos de la ventana principal
  icons/                  iconos generados desde el logo
dist-desktop/             salida del staging (ignorada por Git)
src-tauri/target/         binarios compilados (ignorada por Git)
```

## Comandos

```powershell
npm install                 # instala @tauri-apps/cli
npm run desktop:stage       # genera dist-desktop/
npm run desktop:dev         # staging + tauri dev (usa dist-desktop)
npm run desktop:build       # staging + tauri build (.exe, NSIS y MSI)
```

Salidas del build:

- Ejecutable: `src-tauri/target/release/eco-protocolo-kraken.exe`
- Instalador NSIS: `src-tauri/target/release/bundle/nsis/*.exe`
- Instalador MSI: `src-tauri/target/release/bundle/msi/*.msi`

## Guardado en disco

`js/save.js` detecta Tauri en runtime (`window.__TAURI_INTERNALS__` o `window.__TAURI__`). En el `.exe`:

- Las claves `navecitas.protocolo_kraken.save.v1`, `…profile.v1`, `…profile.backup.v1` y `…run.v1` se espejan en `save.json` dentro de `app_data_dir()` (`%APPDATA%\com.kratos1430d.ecoprotocolokraken\save.json`).
- Al arrancar se hidrata desde disco hacia `localStorage` antes de habilitar el espejo; así borrar la caché del WebView no pierde progreso ni el checkpoint del Nodo.
- En navegador/GitHub Pages no se ejecuta ningún import de Tauri: el comportamiento es idéntico al actual.
- Exportar/Importar progreso sigue funcionando en ambos modos.

## Verificación

```powershell
node tools/qa-save.js
node tools/qa-miniboss-stall.js
node tools/qa-purge-iteration.js
node tools/qa-ship-fx.js
node tools/qa-atlas.js
node tools/qa-hangar-models.js
node tools/check-all.js
```
