# Sincronizar el juego completo a proyecto/
# (se ejecuta con PowerShell: powershell -ExecutionPolicy Bypass -File sync_proyecto.py)
$ErrorActionPreference = 'Stop'

$dirs = @(
  'proyecto/assets/sprites/source',
  'proyecto/assets/sprites/atlases',
  'proyecto/js',
  'proyecto/css'
)
foreach ($dir in $dirs) {
  New-Item -ItemType Directory -Force -Path $dir | Out-Null
}

# Naves y todos los atlas (proyectiles, efectos, UI, jefes, guardianes...).
Copy-Item 'assets/sprites/source/nave-*.png' 'proyecto/assets/sprites/source/' -Force
Copy-Item 'assets/sprites/atlases/*.png' 'proyecto/assets/sprites/atlases/' -Force

# Codigo y estilos.
Copy-Item 'js/*.js' 'proyecto/js/' -Force
Copy-Item 'css/game.css' 'proyecto/css/game.css' -Force

# Portada y HTML.
if (Test-Path 'assets/portada.jpg') {
  Copy-Item 'assets/portada.jpg' 'proyecto/assets/portada.jpg' -Force
}
Copy-Item 'index.html' 'proyecto/index.html' -Force

Write-Output 'Copiado a proyecto/'
