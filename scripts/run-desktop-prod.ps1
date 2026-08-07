# Run desktop production stack: local assets CDN + Next standalone server.
# Usage: powershell -NoProfile -ExecutionPolicy Bypass -File scripts/run-desktop-prod.ps1

$ErrorActionPreference = 'Stop'
$repoRoot = Split-Path -Parent $PSScriptRoot
Set-Location $repoRoot

if (-not (Test-Path '.env.desktop')) {
  Copy-Item '.env.desktop.example' '.env.desktop'
  Write-Host 'Created .env.desktop from example' -ForegroundColor Yellow
}

$assetsPort = if ($env:DESKTOP_ASSETS_PORT) { $env:DESKTOP_ASSETS_PORT } else { '3920' }
$appPort = if ($env:PORT) { $env:PORT } else { '8303' }

if (-not (Test-Path 'resources\assets\items')) {
  Write-Host '==> Mirroring assets (first run)...' -ForegroundColor Cyan
  & powershell -NoProfile -ExecutionPolicy Bypass -File scripts\mirror-assets.ps1
}

$standaloneServer = Join-Path $repoRoot 'apps\editor\.next\standalone\apps\editor\server.js'
if (-not (Test-Path $standaloneServer)) {
  Write-Host '==> Building desktop app (standalone)...' -ForegroundColor Cyan
  if (Test-Path '.env.desktop') {
    if (Get-Command bun -ErrorAction SilentlyContinue) { bun run build:desktop:app }
    else { npm run build:desktop:app }
  } else {
    Write-Warning 'Copy .env.desktop.example to .env.desktop for desktop env vars'
    if (Get-Command bun -ErrorAction SilentlyContinue) { bun run build:desktop:app }
    else { npm run build:desktop:app }
  }
}

if (-not (Test-Path $standaloneServer)) {
  throw "Standalone build missing: $standaloneServer"
}

Write-Host '==> Starting assets server...' -ForegroundColor Cyan
$assetsJob = Start-Job -ScriptBlock {
  param($root, $port)
  Set-Location $root
  $env:DESKTOP_ASSETS_PORT = $port
  node scripts/serve-assets.mjs
} -ArgumentList $repoRoot, $assetsPort

Start-Sleep -Seconds 1

$env:NEXT_PUBLIC_ASSETS_CDN_URL = "http://127.0.0.1:$assetsPort"
$env:NEXT_PUBLIC_DESKTOP_CATALOG = '1'
$env:PORT = $appPort
$env:HOSTNAME = '127.0.0.1'

$standaloneDir = Split-Path -Parent $standaloneServer
Write-Host "==> Starting Next standalone on http://127.0.0.1:$appPort" -ForegroundColor Green
Write-Host "    Assets CDN: http://127.0.0.1:$assetsPort" -ForegroundColor Green

try {
  Set-Location $standaloneDir
  node (Split-Path -Leaf $standaloneServer)
} finally {
  Stop-Job $assetsJob -ErrorAction SilentlyContinue
  Remove-Job $assetsJob -Force -ErrorAction SilentlyContinue
}
