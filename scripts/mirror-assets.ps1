# Mirrors local public assets + UI icons + Basis WASM into resources/assets for desktop.
# Also syncs mirrored assets into apps/editor/public for standalone prepare-standalone.
# Usage: powershell -NoProfile -ExecutionPolicy Bypass -File scripts/mirror-assets.ps1

$ErrorActionPreference = 'Stop'
$repoRoot = Split-Path -Parent $PSScriptRoot
$manifestPath = Join-Path $PSScriptRoot 'asset-manifest-min.json'
$publicRoot = Join-Path $repoRoot 'apps\editor\public'
$outRoot = Join-Path $repoRoot 'resources\assets'

if (-not (Test-Path $manifestPath)) {
  throw "Missing manifest: $manifestPath"
}

$manifest = Get-Content $manifestPath -Raw | ConvertFrom-Json
New-Item -ItemType Directory -Force -Path $outRoot | Out-Null

foreach ($dir in $manifest.publicDirs) {
  $src = Join-Path $publicRoot $dir
  $dst = Join-Path $outRoot $dir
  if (-not (Test-Path $src)) {
    Write-Warning "Skip missing public dir: $src"
    continue
  }
  Write-Host "Copy $dir -> resources/assets/$dir"
  if (Test-Path $dst) { Remove-Item -Recurse -Force $dst }
  Copy-Item -Recurse -Force $src $dst
}

if ($manifest.iconSource -and $manifest.iconFiles) {
  $iconSource = $manifest.iconSource.TrimEnd('/')
  $iconsOut = Join-Path $outRoot 'icons'
  $iconsPublic = Join-Path $publicRoot 'icons'
  New-Item -ItemType Directory -Force -Path $iconsOut | Out-Null
  New-Item -ItemType Directory -Force -Path $iconsPublic | Out-Null

  foreach ($file in $manifest.iconFiles) {
    $url = "$iconSource/$file"
    $destOut = Join-Path $iconsOut $file
    $destPublic = Join-Path $iconsPublic $file
    if ((Test-Path $destOut) -and (Test-Path $destPublic)) {
      continue
    }
    Write-Host "Download $url"
    try {
      Invoke-WebRequest -Uri $url -OutFile $destOut -UseBasicParsing
      Copy-Item -Force $destOut $destPublic
    } catch {
      Write-Warning "Failed to download $url — $($_.Exception.Message)"
    }
  }
  Write-Host "UI icons ready under resources/assets/icons and apps/editor/public/icons" -ForegroundColor Green
}

$basisDir = Join-Path $outRoot 'basis'
New-Item -ItemType Directory -Force -Path $basisDir | Out-Null
$baseUrl = $manifest.basisSource.TrimEnd('/')
foreach ($file in $manifest.basisFiles) {
  $url = "$baseUrl/$file"
  $dest = Join-Path $basisDir $file
  if (Test-Path $dest) {
    continue
  }
  Write-Host "Download $url"
  Invoke-WebRequest -Uri $url -OutFile $dest -UseBasicParsing
}

Write-Host "Mirror complete: $outRoot" -ForegroundColor Green
