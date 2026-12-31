param([switch]$NoMinify, [switch]$EmbedScenes)
$ErrorActionPreference = 'Stop'
# Lectura UTF-8 estricta: en Windows PowerShell 5.1, Get-Content -Raw decodifica
# como ANSI los archivos sin BOM y al reescribirlos en UTF-8 produce mojibake
# (seÃ±al). Read-Utf8 falla en voz alta si un archivo no es UTF-8 válido.
$utf8Strict = New-Object System.Text.UTF8Encoding($false, $true)
function Read-Utf8([string]$filePath) { return [IO.File]::ReadAllText($filePath, $utf8Strict) }
$projectRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$indexPath = Join-Path $projectRoot 'index.html'
$cssPath = Join-Path $projectRoot 'css\game.css'
$spriteDirectory = Join-Path $projectRoot 'assets\sprites'
$runtimeSpriteDirectories = @('atlases', 'buttons', 'cover', 'effects', 'hud', 'ui', 'projectiles')

# --- T5: NK.BUILD con hash, fecha y dirty ---
function Get-BuildInfo {
    $repoRoot = $projectRoot
    $gitExe = 'git'
    $hash = & $gitExe -C $repoRoot rev-parse --short HEAD 2>$null
    if (-not $hash) { $hash = 'nogit' }
    $date = Get-Date -Format 'yyyy-MM-ddTHH:mm:ss'
    # Solo archivos con seguimiento: carpetas locales sin seguimiento (como .agents) no ensucian el build.
    $status = & $gitExe -C $repoRoot status --porcelain --untracked-files=no 2>$null
    $dirty = $false
    if ($status -and $status.Trim() -ne '') { $dirty = $true }
    $buildId = $hash
    if ($dirty) { $buildId = $hash + '+dirty' }
    return @{ Hash = $hash; Date = $date; Dirty = $dirty; BuildId = $buildId }
}
$buildInfo = Get-BuildInfo
$buildId = $buildInfo.BuildId
# Nombre legible y estable: la version del juego. El hash/fecha/dirty siguen
# disponibles dentro del HTML en NK.BUILD para diagnostico.
$configPath = Join-Path $projectRoot 'js\config.js'
$configText = Read-Utf8 $configPath
$versionMatch = [regex]::Match($configText, "NK\.VERSION\s*=\s*'([^']+)'")
$version = if ($versionMatch.Success) { $versionMatch.Groups[1].Value } else { 'sin-version' }
$fileName = if ($EmbedScenes) { "Eco_Protocolo_Kraken_v$version`_full.html" } elseif ($NoMinify) { "Eco_Protocolo_Kraken_v$version.debug.html" } else { "Eco_Protocolo_Kraken_v$version.html" }
$outputPath = Join-Path $projectRoot "dist\$fileName"

# Ejecutar check-all antes de generar
Write-Output "Ejecutando check-all.js..."
$checkAllPath = Join-Path $PSScriptRoot 'check-all.js'
$checkResult = & node $checkAllPath 2>&1
if ($LASTEXITCODE -ne 0) {
    Write-Error "check-all FALLÓ - no se generará el HTML"
    Write-Error $checkResult
    exit 1
}
Write-Output "check-all: PASS"

if (-not (Test-Path -LiteralPath $spriteDirectory -PathType Container)) {
  throw 'No se encontró assets/sprites para incrustar los sprites.'
}
$spriteData = @{}
$atlasCount = 0
foreach ($directory in $runtimeSpriteDirectories) {
  $assetDirectory = Join-Path $spriteDirectory $directory
  if (-not (Test-Path -LiteralPath $assetDirectory -PathType Container)) { continue }
  Get-ChildItem -LiteralPath $assetDirectory -File -Recurse | Where-Object { $_.Extension -in '.png', '.webp' } | ForEach-Object {
    $relative = $_.FullName.Substring($projectRoot.Length + 1).Replace('\', '/')
    $extension = [System.IO.Path]::GetExtension($_.FullName).ToLower()
    # Si existe el WebP, se incrusta ese y se ignora el PNG original de respaldo.
    if ($extension -eq '.png') {
      $webpRelative = [System.IO.Path]::ChangeExtension($relative, '.webp')
      if (Test-Path -LiteralPath (Join-Path $projectRoot $webpRelative)) { return }
    }
    $mimeType = if ($extension -eq '.webp') { 'image/webp' } else { 'image/png' }
    $data = [Convert]::ToBase64String([IO.File]::ReadAllBytes($_.FullName))
    $spriteData[$relative] = "data:$mimeType;base64," + $data
    if ($directory -eq 'atlases') { $script:atlasCount++ }
  }
}
$shipsDirectory = Join-Path $projectRoot 'assets\ships'
if (Test-Path -LiteralPath $shipsDirectory -PathType Container) {
  Get-ChildItem -LiteralPath $shipsDirectory -File -Recurse | Where-Object { $_.Extension -in '.png', '.webp' } | ForEach-Object {
    $relative = $_.FullName.Substring($projectRoot.Length + 1).Replace('\', '/')
    $extension = [System.IO.Path]::GetExtension($_.FullName).ToLower()
    if ($extension -eq '.png') {
      $webpRelative = [System.IO.Path]::ChangeExtension($relative, '.webp')
      if (Test-Path -LiteralPath (Join-Path $projectRoot $webpRelative)) { return }
    }
    $mimeType = if ($extension -eq '.webp') { 'image/webp' } else { 'image/png' }
    $data = [Convert]::ToBase64String([IO.File]::ReadAllBytes($_.FullName))
    $spriteData[$relative] = "data:$mimeType;base64," + $data
  }
}
$backgroundsDirectory = Join-Path $projectRoot 'assets\backgrounds'
if (Test-Path -LiteralPath $backgroundsDirectory -PathType Container) {
  Get-ChildItem -LiteralPath $backgroundsDirectory -File | Where-Object { $_.Extension -in '.png', '.webp' } | ForEach-Object {
    $relative = $_.FullName.Substring($projectRoot.Length + 1).Replace('\', '/')
    $extension = [System.IO.Path]::GetExtension($_.FullName).ToLower()
    $mimeType = if ($extension -eq '.webp') { 'image/webp' } else { 'image/png' }
    $data = [Convert]::ToBase64String([IO.File]::ReadAllBytes($_.FullName))
    $spriteData[$relative] = "data:$mimeType;base64," + $data
  }
}
# Emblema de la pantalla de titulo (PNG unico).
$uiDirectory = Join-Path $projectRoot 'assets\ui'
if (Test-Path -LiteralPath $uiDirectory -PathType Container) {
  Get-ChildItem -LiteralPath $uiDirectory -File -Filter '*.png' | ForEach-Object {
    $relative = $_.FullName.Substring($projectRoot.Length + 1).Replace('\', '/')
    $data = 'data:image/png;base64,' + [Convert]::ToBase64String([IO.File]::ReadAllBytes($_.FullName))
    $spriteData[$relative] = $data
  }
}
# Hoja de FX de nave: unico PNG fuera de assets/sprites que el runtime carga al iniciar.
$shipFxPath = Join-Path $projectRoot 'assets\effects\ship_fx_sheet.png'
if (Test-Path -LiteralPath $shipFxPath) {
  $relative = 'assets/effects/ship_fx_sheet.png'
  $spriteData[$relative] = 'data:image/png;base64,' + [Convert]::ToBase64String([IO.File]::ReadAllBytes($shipFxPath))
}
# Retratos de hablante del dialogo (19 WebP 256x256): siempre incrustados para
# que la caja de dialogo funcione en el standalone sin servidor.
$speakerPortraitDirectory = Join-Path $projectRoot 'assets\portraits\speakers'
$speakerPortraitCount = 0
if (Test-Path -LiteralPath $speakerPortraitDirectory -PathType Container) {
  Get-ChildItem -LiteralPath $speakerPortraitDirectory -File -Filter '*.webp' | ForEach-Object {
    $relative = $_.FullName.Substring($projectRoot.Length + 1).Replace('\', '/')
    $data = 'data:image/webp;base64,' + [Convert]::ToBase64String([IO.File]::ReadAllBytes($_.FullName))
    $spriteData[$relative] = $data
    $speakerPortraitCount++
  }
}
if ($speakerPortraitCount -lt 34) {
  throw "Faltan retratos de hablante: se esperaban 34 en assets/portraits/speakers y hay $speakerPortraitCount."
}
if ($atlasCount -lt 10) {
  throw 'Falta uno o más atlas; se esperaban diez hojas locales.'
}

# Vistas panoramicas de menu: se incrustan las completas (1344x756) y las @half
# (672x378). El runtime elige completa en escritorio y @half en movil pequeno.
$vistasDirectory = Join-Path $projectRoot 'assets\vistas'
$vistaCount = 0
if (Test-Path -LiteralPath $vistasDirectory -PathType Container) {
  Get-ChildItem -LiteralPath $vistasDirectory -File -Recurse -Filter '*.webp' | ForEach-Object {
    $relative = $_.FullName.Substring($projectRoot.Length + 1).Replace('\', '/')
    $data = 'data:image/webp;base64,' + [Convert]::ToBase64String([IO.File]::ReadAllBytes($_.FullName))
    $spriteData[$relative] = $data
    $vistaCount++
  }
}
if ($vistaCount -lt 40) {
  throw "Faltan vistas panoramicas; se esperaban 40 (10 Nodos x bg/fg x completa/@half) y hay $vistaCount."
}

$html = Read-Utf8 $indexPath
$css = Read-Utf8 $cssPath
foreach ($relative in $spriteData.Keys) {
  $css = $css.Replace('../' + $relative, $spriteData[$relative])
  $css = $css.Replace($relative, $spriteData[$relative])
  $html = $html.Replace($relative, $spriteData[$relative])
}
# Capas del parallax de la portada: se incrustan igual que los sprites.
$coverLayers = @('portada-fondo.webp', 'portada-fondo-abismo.webp', 'portada-polvo.webp', 'portada-nave.webp')
$coverDataMap = @{}
foreach ($layer in $coverLayers) {
  $relative = 'assets/' + $layer
  $layerPath = Join-Path $projectRoot ('assets\' + $layer)
  if (-not (Test-Path -LiteralPath $layerPath)) { throw "Falta la capa de portada $relative" }
  $layerData = 'data:image/webp;base64,' + [Convert]::ToBase64String([IO.File]::ReadAllBytes($layerPath))
  $coverDataMap[$relative] = $layerData
  $css = $css.Replace('../' + $relative, $layerData).Replace($relative, $layerData)
  $html = $html.Replace($relative, $layerData)
}

$styleLink = '<link rel="stylesheet" href="css/game.css">'
if (-not $html.Contains($styleLink)) { throw 'No se encontró el enlace local a css/game.css en index.html.' }
$html = $html.Replace($styleLink, "<style>`r`n$css`r`n</style>")

$portadaPath = Join-Path $projectRoot 'assets\portada.webp'
$portadaRef = 'src="assets/portada.webp"'
if (-not (Test-Path -LiteralPath $portadaPath)) {
  $portadaPath = Join-Path $projectRoot 'assets\portada.jpg'
  $portadaRef = 'src="assets/portada.jpg"'
}
if (Test-Path -LiteralPath $portadaPath) {
  $portadaMime = if ([System.IO.Path]::GetExtension($portadaPath).ToLower() -eq '.webp') { 'image/webp' } else { 'image/jpeg' }
  $portadaData = "data:$portadaMime;base64," + [Convert]::ToBase64String([IO.File]::ReadAllBytes($portadaPath))
  $html = $html.Replace($portadaRef, 'src="' + $portadaData + '"')
}

$modules = @('rng.js', 'weekly.js', 'config.js', 'narrative-data.js', 'scenes-data.js', 'core.js', 'save.js', 'abyss-lore.js', 'abyss-narrative-abismo.js', 'memory-lines.js', 'narrative.js', 'scenes.js', 'relics.js', 'run-mods.js', 'abyss-mods.js', 'assets.js', 'ship-fx.js', 'danmaku-core.js', 'entities.js', 'bosses.js', 'director.js', 'bg-reactive.js', 'interface.js', 'hangar3d.js', 'multiplayer.js')
foreach ($module in $modules) {
  $tagMatch = [regex]::Match($html, '<script src="js/' + [regex]::Escape($module) + '"></script>')
  if (-not $tagMatch.Success) { throw "No se encontró el enlace local a $module en index.html." }
  $tag = $tagMatch.Value
  $modulePath = Join-Path $projectRoot ('js\' + $module)
  $source = Read-Utf8 $modulePath
  foreach ($relative in $spriteData.Keys) {
    $source = $source.Replace($relative, $spriteData[$relative])
  }
  foreach ($relative in $coverDataMap.Keys) {
    $source = $source.Replace($relative, $coverDataMap[$relative])
  }
  $scriptOpen = [char]60 + "script" + [char]62
  $scriptClose = [char]60 + "/script" + [char]62
  $inline = "$scriptOpen`r`n$source`r`n  $scriptClose"
  $html = $html.Replace($tag, $inline)
}

# --- Opcional (-EmbedScenes): incrustar las ilustraciones de escena y los
# retratos como data URI. Se usan las versiones @half (672x378) y la misma
# imagen cubre la referencia a tamano completo: el visor elige @half en movil
# y el archivo completo en escritorio, pero en el build completo ambas apuntan
# a la mitad para no duplicar peso.
if ($EmbedScenes) {
  $sceneRoot = Join-Path $projectRoot 'assets\scenes'
  $portraitRoot = Join-Path $projectRoot 'assets\portraits'
  $illustrationFiles = @()
  if (Test-Path -LiteralPath $sceneRoot) { $illustrationFiles += Get-ChildItem -LiteralPath $sceneRoot -File -Recurse -Filter '*@half.webp' }
  if (Test-Path -LiteralPath $portraitRoot) { $illustrationFiles += Get-ChildItem -LiteralPath $portraitRoot -File -Filter '*@half.webp' }
  $embeddedCount = 0
  foreach ($file in $illustrationFiles) {
    $relative = $file.FullName.Substring($projectRoot.Length + 1).Replace('\', '/')
    $data = 'data:image/webp;base64,' + [Convert]::ToBase64String([IO.File]::ReadAllBytes($file.FullName))
    # En el runtime las rutas son relativas a su base ('opening/x.webp',
    # 'p01-x.webp'); se sustituyen esas y tambien la ruta con prefijo.
    $runtimeRelative = $relative -replace '^assets/(scenes|portraits)/', ''
    $fullRuntimeRelative = $runtimeRelative -replace '@half\.webp$', '.webp'
    $html = $html.Replace($relative, $data).Replace($runtimeRelative, $data).Replace($fullRuntimeRelative, $data)
    $embeddedCount++
  }
  Write-Output "Ilustraciones incrustadas: $embeddedCount (cada @half cubre su referencia completa)"
}

if ($html -match '<script\s+src=|<link\s+rel="stylesheet"') {
  throw 'El HTML generado aun contiene recursos locales externos; no es autonomo.'
}
if ($html -match 'assets/sprites/(atlases|buttons|cover|effects|hud|ui)/') {
  throw 'El HTML generado aun contiene rutas locales de sprites.'
}
if ($html -match 'assets/backgrounds/') {
  throw 'El HTML generado aun contiene rutas locales de fondos.'
}
if ($html -match 'assets/vistas/') {
  throw 'El HTML generado aun contiene rutas locales de vistas panoramicas.'
}
if ($html -match 'assets/effects/ship_fx_sheet\.png') {
  throw 'El HTML generado aun contiene la ruta local de la hoja de FX de nave.'
}
if (-not $html.Contains('Jefes de ABISMO') -or -not $html.Contains('data-boss-atlas-tab')) {
  throw 'El HTML generado no contiene la segunda pestaña del Codice de jefes ABISMO.'
}

# Inyectar NK.BUILD antes de cerrar </body>
$scriptOpen = [char]60 + "script" + [char]62
$scriptClose = [char]60 + "/script" + [char]62
$buildScript = "  $scriptOpen`r`n" +
  '    NK.BUILD = {' + "`r`n" +
  '      hash: "' + $buildInfo.Hash + '",' + "`r`n" +
  '      date: "' + $buildInfo.Date + '",' + "`r`n" +
  '      dirty: ' + ($buildInfo.Dirty.ToString().ToLowerInvariant()) + ',' + "`r`n" +
  '      id: "' + $buildId + '"' + "`r`n" +
  '    };' + "`r`n" +
  "  $scriptClose"
$html = $html.Replace('</body>', $buildScript + "`r`n</body>")

$distDirectory = Join-Path $projectRoot 'dist'
if (-not (Test-Path -LiteralPath $distDirectory -PathType Container)) {
  New-Item -ItemType Directory -Path $distDirectory | Out-Null
}
[IO.File]::WriteAllText($outputPath, $html, (New-Object System.Text.UTF8Encoding($false)))
# Deduplica data URIs repetidos dentro del mismo contexto (script/style).
node (Join-Path $PSScriptRoot 'dedupe-standalone.js') $outputPath
if ($LASTEXITCODE -ne 0) { throw 'La deduplicacion del HTML autonomo falló.' }
if (-not $NoMinify) {
  node (Join-Path $PSScriptRoot 'minify-standalone.js') $outputPath
  if ($LASTEXITCODE -ne 0) { throw 'La minificacion del HTML autonomo falló.' }
}
$estado = if ($buildInfo.Dirty) { 'PRUEBA (arbol con cambios)' } else { 'LIMPIO' }
Write-Output "Generado: $outputPath"
Write-Output "Version: $version | hash: $($buildInfo.Hash) | fecha: $($buildInfo.Date) | $estado"
$count = $spriteData.Count
Write-Output "Sprites incrustados: $count (WebP/PNG)"
Write-Output 'Galeria de jefes ABISMO: incluida'