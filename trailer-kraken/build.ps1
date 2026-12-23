param([switch]$Video)
$ErrorActionPreference = 'Stop'
$Project = $PSScriptRoot
$Library = 'C:\Users\ANDRES ESTEBAN\OneDrive\Escritorio\PROGRAMACION\lemo-opuscar'
$FfmpegBin = Join-Path $Project 'tools\ffmpeg\release\bin'
$env:PATH = "$FfmpegBin;$env:PATH"
$env:PLAYWRIGHT_BROWSERS_PATH = '0'
$LoaderUrl = ([uri](Join-Path $Project 'node-loader.mjs')).AbsoluteUri
$env:NODE_OPTIONS = "--experimental-loader=$LoaderUrl"
$Node = (Get-Command node).Source
$Python = Join-Path $Project '.venv\Scripts\python.exe'
$Still = Join-Path $Library 'core\render\still.mjs'
$Render = Join-Path $Library 'core\render\video.mjs'
$Mixer = Join-Path $Library 'core\render\mux.sh'
$Out = Join-Path $Project 'output'
New-Item -ItemType Directory -Force $Out | Out-Null

if (-not (Test-Path $Python)) { throw 'Missing local Python venv; see DEPENDENCIAS.md.' }
if (-not (Test-Path (Join-Path $Project 'node_modules\playwright-core'))) { throw 'Missing project-local Playwright; run npm install from trailer-kraken.' }
if (-not (Test-Path (Join-Path $FfmpegBin 'ffmpeg.exe'))) { throw 'Missing portable FFmpeg in trailer-kraken/tools/ffmpeg/release/bin.' }

& $Python (Join-Path $Project 'mix.py')
if ($LASTEXITCODE -ne 0) { throw "Score generation failed ($LASTEXITCODE)." }

if ($Video) {
  # Enable only after replacing the labelled storyboard slots with approved footage.
  & $Node $Render $Project --fps 24 --workers 3 --out (Join-Path $Out 'picture-provisional.mp4')
  if ($LASTEXITCODE -ne 0) { throw "Picture render failed ($LASTEXITCODE)." }
  & bash $Mixer (Join-Path $Out 'picture-provisional.mp4') (Join-Path $Out 'score-provisional.wav') (Join-Path $Out 'eco-protocolo-kraken-provisional.mp4') 24 0
  if ($LASTEXITCODE -ne 0) { throw "Mux failed ($LASTEXITCODE)." }
} else {
  & $Node $Still $Project 2 8 16 22 25 30 34 --out (Join-Path $Out 'stills')
  if ($LASTEXITCODE -ne 0) { throw "Style still render failed ($LASTEXITCODE)." }
}
