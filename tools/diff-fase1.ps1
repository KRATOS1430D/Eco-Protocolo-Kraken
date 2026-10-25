param(
  [string]$Original = 'C:\Users\ANDRES ESTEBAN\OneDrive\Escritorio\PRUEBAS HERMES\navecita\Navecitas_Protocolo_Kraken - copia',
  [string]$Copy = 'C:\Users\ANDRES ESTEBAN\OneDrive\Escritorio\PRUEBAS HERMES\navecita\Navecitas_Protocolo_Kraken_v3_1_work'
)

$ErrorActionPreference = 'Continue'

function Compare-TextFile {
  param([string]$Relative)
  $a = Join-Path $Original $Relative
  $b = Join-Path $Copy $Relative
  if (!(Test-Path -LiteralPath $a) -or !(Test-Path -LiteralPath $b)) {
    Write-Output "MISSING $Relative"
    return $false
  }
  $diff = git diff --no-index -- "$a" "$b" 2>$null
  if ($LASTEXITCODE -ne 0) {
    Write-Output "===== $Relative ====="
    $diff
    return $true
  }
  return $false
}

function Compare-HashFile {
  param([string]$Relative)
  $a = Join-Path $Original $Relative
  $b = Join-Path $Copy $Relative
  if (!(Test-Path -LiteralPath $a) -or !(Test-Path -LiteralPath $b)) {
    Write-Output "MISSING $Relative"
    return $false
  }
  $ha = (Get-FileHash -LiteralPath $a -Algorithm SHA256).Hash
  $hb = (Get-FileHash -LiteralPath $b -Algorithm SHA256).Hash
  if ($ha -ne $hb) {
    Write-Output "CHANGED $Relative"
    return $true
  }
  return $false
}

$changed = New-Object System.Collections.Generic.List[string]

# Todos los modulos JS: asi se detectan cambios fuera del alcance.
Get-ChildItem -LiteralPath (Join-Path $Original 'js') -Filter '*.js' -File | Sort-Object Name | ForEach-Object {
  if (Compare-TextFile ("js/" + $_.Name)) { $changed.Add("js/" + $_.Name) }
}

foreach ($relative in @('css/game.css', 'index.html', 'tools/qa-campaign.html', 'docs/QA_REPORT.md', 'docs/PHASE1_LECTURA_CRUZADA.md')) {
  if (Compare-TextFile $relative) { $changed.Add($relative) }
}

foreach ($relative in @('Eco_Protocolo_Kraken.html')) {
  if (Compare-HashFile $relative) { $changed.Add($relative) }
}

# Verificacion de sincronizacion: proyecto/ debe coincidir con la raiz.
Get-ChildItem -LiteralPath (Join-Path $Copy 'js') -Filter '*.js' -File | Sort-Object Name | ForEach-Object {
  $rel = "js/" + $_.Name
  $projRel = "proyecto/" + $rel
  $root = Join-Path $Copy $rel
  $proj = Join-Path $Copy $projRel
  if (!(Test-Path -LiteralPath $proj)) {
    Write-Output "SYNC MISSING $projRel"
    $changed.Add($projRel)
  } else {
    $h1 = (Get-FileHash -LiteralPath $root -Algorithm SHA256).Hash
    $h2 = (Get-FileHash -LiteralPath $proj -Algorithm SHA256).Hash
    if ($h1 -ne $h2) {
      Write-Output "SYNC DIFF $projRel"
      $changed.Add($projRel)
    }
  }
}

Write-Output ""
Write-Output ("CAMBIOS DETECTADOS: " + $changed.Count)
$changed | Sort-Object -Unique | ForEach-Object { Write-Output (" - " + $_) }
