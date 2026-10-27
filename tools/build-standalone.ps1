$ErrorActionPreference = 'Stop'
$projectRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$indexPath = Join-Path $projectRoot 'index.html'
$cssPath = Join-Path $projectRoot 'css\game.css'
$spriteAtlasDirectory = Join-Path $projectRoot 'assets\sprites\atlases'
$outputPath = Join-Path $projectRoot 'Eco_Protocolo_Kraken.html'

if (-not (Test-Path -LiteralPath $spriteAtlasDirectory -PathType Container)) {
  throw 'No se encontró assets/sprites/atlases para incrustar los sprites.'
}
$spriteAtlasData = @{}
Get-ChildItem -LiteralPath $spriteAtlasDirectory -Filter '*.png' -File | ForEach-Object {
  $relative = 'assets/sprites/atlases/' + $_.Name
  $data = [Convert]::ToBase64String([IO.File]::ReadAllBytes($_.FullName))
  $spriteAtlasData[$relative] = 'data:image/png;base64,' + $data
}
if ($spriteAtlasData.Count -lt 10) {
  throw 'Falta uno o más atlas; se esperaban diez hojas locales.'
}

$html = Get-Content -LiteralPath $indexPath -Raw
$css = Get-Content -LiteralPath $cssPath -Raw
# Los iconos del HUD y el marco del panel viven en el CSS: se incrustan
# igual que los atlas de interface.js para que el HTML siga siendo autonomo.
foreach ($relative in $spriteAtlasData.Keys) {
  $css = $css.Replace('../' + $relative, $spriteAtlasData[$relative])
  $css = $css.Replace($relative, $spriteAtlasData[$relative])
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
  if ($module -eq 'interface.js') {
    foreach ($relative in $spriteAtlasData.Keys) {
      $source = $source.Replace($relative, $spriteAtlasData[$relative])
    }
  }
  $inline = "  <script>`r`n$source`r`n  </script>"
  $html = $html.Replace($tag, $inline)
}

if ($html -match '<script\s+src=|<link\s+rel="stylesheet"') {
  throw 'El HTML generado aun contiene recursos locales externos; no es autonomo.'
}

[IO.File]::WriteAllText($outputPath, $html, (New-Object System.Text.UTF8Encoding($false)))
Write-Output "Generado: $outputPath"
