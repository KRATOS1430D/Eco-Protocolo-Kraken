$ErrorActionPreference = 'Stop'
$projectRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$indexPath = Join-Path $projectRoot 'index.html'
$cssPath = Join-Path $projectRoot 'css\game.css'
$spriteDirectory = Join-Path $projectRoot 'assets\sprites'
$runtimeSpriteDirectories = @('atlases', 'buttons', 'cover', 'effects', 'hud', 'ui')
$outputPath = Join-Path $projectRoot 'Eco_Protocolo_Kraken.html'

if (-not (Test-Path -LiteralPath $spriteDirectory -PathType Container)) {
  throw 'No se encontró assets/sprites para incrustar los sprites.'
}
$spriteData = @{}
$atlasCount = 0
foreach ($directory in $runtimeSpriteDirectories) {
  $assetDirectory = Join-Path $spriteDirectory $directory
  if (-not (Test-Path -LiteralPath $assetDirectory -PathType Container)) { continue }
  Get-ChildItem -LiteralPath $assetDirectory -Filter '*.png' -File -Recurse | ForEach-Object {
    $relative = $_.FullName.Substring($projectRoot.Length + 1).Replace('\', '/')
    $data = [Convert]::ToBase64String([IO.File]::ReadAllBytes($_.FullName))
    $spriteData[$relative] = 'data:image/png;base64,' + $data
    if ($directory -eq 'atlases') { $script:atlasCount++ }
  }
}
if ($atlasCount -lt 10) {
  throw 'Falta uno o más atlas; se esperaban diez hojas locales.'
}

$html = Get-Content -LiteralPath $indexPath -Raw
$css = Get-Content -LiteralPath $cssPath -Raw
# Los iconos del HUD y el marco del panel viven en el CSS: se incrustan
# igual que los atlas de interface.js para que el HTML siga siendo autonomo.
foreach ($relative in $spriteData.Keys) {
  $css = $css.Replace('../' + $relative, $spriteData[$relative])
  $css = $css.Replace($relative, $spriteData[$relative])
  $html = $html.Replace($relative, $spriteData[$relative])
}
$styleLink = '<link rel="stylesheet" href="css/game.css">'
if (-not $html.Contains($styleLink)) { throw 'No se encontró el enlace local a css/game.css en index.html.' }
$html = $html.Replace($styleLink, "<style>`r`n$css`r`n</style>")

$portadaPath = Join-Path $projectRoot 'assets\portada.jpg'
if (Test-Path -LiteralPath $portadaPath) {
  $portadaData = 'data:image/jpeg;base64,' + [Convert]::ToBase64String([IO.File]::ReadAllBytes($portadaPath))
  $html = $html.Replace('src="assets/portada.jpg"', "src=`"$portadaData`"")
}

foreach ($module in @('rng.js', 'config.js', 'core.js', 'assets.js', 'entities.js', 'bosses.js', 'director.js', 'interface.js')) {
  $tag = '  <script src="js/' + $module + '"></script>'
  $modulePath = Join-Path $projectRoot ('js\' + $module)
  if (-not $html.Contains($tag)) { throw "No se encontró el enlace local a $module en index.html." }
  $source = Get-Content -LiteralPath $modulePath -Raw
  foreach ($relative in $spriteData.Keys) {
    $source = $source.Replace($relative, $spriteData[$relative])
  }
  $inline = "  <script>`r`n$source`r`n  </script>"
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

[IO.File]::WriteAllText($outputPath, $html, (New-Object System.Text.UTF8Encoding($false)))
Write-Output "Generado: $outputPath"
Write-Output "Sprites incrustados: $($spriteData.Count) PNG"
Write-Output 'Galeria de jefes ABISMO: incluida'
