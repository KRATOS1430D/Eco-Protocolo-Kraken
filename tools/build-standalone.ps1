param([switch]$NoMinify)
$ErrorActionPreference = 'Stop'
$projectRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$indexPath = Join-Path $projectRoot 'index.html'
$cssPath = Join-Path $projectRoot 'css\game.css'
$spriteDirectory = Join-Path $projectRoot 'assets\sprites'
$runtimeSpriteDirectories = @('atlases', 'buttons', 'cover', 'effects', 'hud', 'ui')

# --- T5: NK.BUILD con hash, fecha y dirty ---
function Get-BuildInfo {
    $repoRoot = $projectRoot
    $gitExe = 'git'
    $hash = & $gitExe -C $repoRoot rev-parse --short HEAD 2>$null
    if (-not $hash) { $hash = 'nogit' }
    $date = Get-Date -Format 'yyyy-MM-ddTHH:mm:ss'
    $status = & $gitExe -C $repoRoot status --porcelain 2>$null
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
$configText = Get-Content -LiteralPath $configPath -Raw
$versionMatch = [regex]::Match($configText, "NK\.VERSION\s*=\s*'([^']+)'")
$version = if ($versionMatch.Success) { $versionMatch.Groups[1].Value } else { 'sin-version' }
$fileName = if ($NoMinify) { "Eco_Protocolo_Kraken_v$version.debug.html" } else { "Eco_Protocolo_Kraken_v$version.html" }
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
  Get-ChildItem -LiteralPath $shipsDirectory -File | Where-Object { $_.Extension -in '.png', '.webp' } | ForEach-Object {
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
if ($atlasCount -lt 10) {
  throw 'Falta uno o más atlas; se esperaban diez hojas locales.'
}

$html = Get-Content -LiteralPath $indexPath -Raw
$css = Get-Content -LiteralPath $cssPath -Raw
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

$modules = @('rng.js', 'config.js', 'core.js', 'narrative.js', 'relics.js', 'assets.js', 'entities.js', 'bosses.js', 'director.js', 'interface.js', 'multiplayer.js')
foreach ($module in $modules) {
  $tag = '  <script src="js/' + $module + '"></script>'
  $modulePath = Join-Path $projectRoot ('js\' + $module)
  if (-not $html.Contains($tag)) { throw "No se encontró el enlace local a $module en index.html." }
  $source = Get-Content -LiteralPath $modulePath -Raw
  foreach ($relative in $spriteData.Keys) {
    $source = $source.Replace($relative, $spriteData[$relative])
  }
  foreach ($relative in $coverDataMap.Keys) {
    $source = $source.Replace($relative, $coverDataMap[$relative])
  }
  $scriptOpen = [char]60 + "script" + [char]62
  $scriptClose = [char]60 + "/script" + [char]62
  $inline = "  $scriptOpen`r`n$source`r`n  $scriptClose"
  $html = $html.Replace($tag, $inline)
}

if ($html -match '<script\s+src=|<link\s+rel="stylesheet"') {
  throw 'El HTML generado aun contiene recursos locales externos; no es autonomo.'
}
if ($html -match 'assets/sprites/(atlases|buttons|cover|effects|hud|ui)/') {
  throw 'El HTML generado aun contiene rutas locales de sprites.'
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