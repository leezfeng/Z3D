# Builds the editor app for desktop (production standalone).
# Usage: powershell -NoProfile -ExecutionPolicy Bypass -File scripts/build-desktop-app.ps1

$ErrorActionPreference = 'Stop'
$repoRoot = Split-Path -Parent $PSScriptRoot
Set-Location $repoRoot

Write-Host '==> Desktop app production build (standalone)' -ForegroundColor Cyan

Write-Host '==> Mirroring desktop assets (icons, items, basis)...' -ForegroundColor Cyan
& powershell -NoProfile -ExecutionPolicy Bypass -File scripts\mirror-assets.ps1
if ($LASTEXITCODE -ne 0) { throw "mirror-assets.ps1 failed (exit $LASTEXITCODE)" }

if (Get-Command bun -ErrorAction SilentlyContinue) {
  Write-Host '==> bun turbo build (build:desktop:app)' -ForegroundColor Cyan
  bun run build:desktop:app
  if ($LASTEXITCODE -ne 0) { throw "build:desktop:app failed (exit $LASTEXITCODE)" }
} else {
  Write-Host '==> npm workspace build (no Turbo/bun)' -ForegroundColor Cyan
  & powershell -NoProfile -ExecutionPolicy Bypass -File scripts\build-editor-standalone.ps1
  if ($LASTEXITCODE -ne 0) { throw "build-editor-standalone.ps1 failed (exit $LASTEXITCODE)" }
}

$standaloneServer = Join-Path $repoRoot 'apps\editor\.next\standalone\apps\editor\server.js'
if (-not (Test-Path $standaloneServer)) {
  $alt = Join-Path $repoRoot 'apps\editor\.next\standalone\server.js'
  if (Test-Path $alt) {
    $standaloneServer = $alt
  } else {
    throw "Standalone server.js not found after build"
  }
}

Write-Host "==> Standalone ready: $standaloneServer" -ForegroundColor Green
