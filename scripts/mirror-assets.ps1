# Mirrors local public assets + Basis WASM into resources/assets for desktop CDN.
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

$basisDir = Join-Path $outRoot 'basis'
New-Item -ItemType Directory -Force -Path $basisDir | Out-Null
$baseUrl = $manifest.basisSource.TrimEnd('/')
foreach ($file in $manifest.basisFiles) {
  $url = "$baseUrl/$file"
  $dest = Join-Path $basisDir $file
  Write-Host "Download $url"
  Invoke-WebRequest -Uri $url -OutFile $dest -UseBasicParsing
}

Write-Host "Mirror complete: $outRoot" -ForegroundColor Green
