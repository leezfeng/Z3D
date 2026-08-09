# Builds the editor app for desktop (production standalone).
# Usage: powershell -NoProfile -ExecutionPolicy Bypass -File scripts/build-desktop-app.ps1

$ErrorActionPreference = 'Stop'
$repoRoot = Split-Path -Parent $PSScriptRoot
Set-Location $repoRoot

$envFiles = @('.env')
if (Test-Path '.env.desktop') {
  $envFiles += '.env.desktop'
}

Write-Host '==> Desktop app production build (standalone)' -ForegroundColor Cyan

Write-Host '==> Mirroring desktop assets (icons, items, basis)...' -ForegroundColor Cyan
& powershell -NoProfile -ExecutionPolicy Bypass -File scripts\mirror-assets.ps1

if (Get-Command bun -ErrorAction SilentlyContinue) {
  if ($envFiles.Count -gt 1) {
    bun run build:desktop:app
  } else {
    bun run build:desktop:app
  }
} elseif (Get-Command npm -ErrorAction SilentlyContinue) {
  npm run build:desktop:app
} else {
  throw 'Need bun or npm on PATH'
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
