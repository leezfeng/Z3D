# Stage standalone Next app, node.exe, and assets into src-tauri/resources for bundling.
# Usage: powershell -NoProfile -ExecutionPolicy Bypass -File scripts/stage-tauri-bundle.ps1

param(
  [switch]$SkipBuild,
  [switch]$SkipMirror
)

$ErrorActionPreference = 'Stop'
$repoRoot = Split-Path -Parent $PSScriptRoot
Set-Location $repoRoot

$standaloneRoot = Join-Path $repoRoot 'apps\editor\.next\standalone'
$standaloneServer = Join-Path $standaloneRoot 'apps\editor\server.js'
$assetsItems = Join-Path $repoRoot 'resources\assets\items'
$stageRoot = Join-Path $repoRoot 'src-tauri\resources'
$stageApp = Join-Path $stageRoot 'z3d-app'
$stageBin = Join-Path $stageRoot 'bin'
$iconsDir = Join-Path $repoRoot 'src-tauri\icons'

function Ensure-TauriIcons {
  if ((Test-Path (Join-Path $iconsDir 'icon.ico')) -and (Test-Path (Join-Path $iconsDir '32x32.png'))) {
    return
  }

  Write-Host '==> Generating placeholder Tauri icons...' -ForegroundColor Cyan
  New-Item -ItemType Directory -Force -Path $iconsDir | Out-Null
  Add-Type -AssemblyName System.Drawing

  foreach ($size in @(32, 128, 256)) {
    $bmp = New-Object System.Drawing.Bitmap $size, $size
    $graphics = [System.Drawing.Graphics]::FromImage($bmp)
    $graphics.Clear([System.Drawing.Color]::FromArgb(255, 37, 99, 235))
    $graphics.Dispose()
    $pngPath = Join-Path $iconsDir ("{0}x{0}.png" -f $size)
    if ($size -eq 256) {
      $pngPath = Join-Path $iconsDir '128x128@2x.png'
    }
    $bmp.Save($pngPath, [System.Drawing.Imaging.ImageFormat]::Png)
    $bmp.Dispose()
  }

  $iconBmp = New-Object System.Drawing.Bitmap 256, 256
  $iconGraphics = [System.Drawing.Graphics]::FromImage($iconBmp)
  $iconGraphics.Clear([System.Drawing.Color]::FromArgb(255, 37, 99, 235))
  $iconGraphics.Dispose()
  $icon = [System.Drawing.Icon]::FromHandle($iconBmp.GetHicon())
  $icoPath = Join-Path $iconsDir 'icon.ico'
  $stream = [System.IO.File]::Create($icoPath)
  $icon.Save($stream)
  $stream.Close()
  $icon.Dispose()
  $iconBmp.Dispose()

  Copy-Item (Join-Path $iconsDir '128x128@2x.png') (Join-Path $iconsDir 'icon.icns') -Force
}

if (-not $SkipMirror -and -not (Test-Path $assetsItems)) {
  Write-Host '==> Mirroring desktop assets...' -ForegroundColor Cyan
  & powershell -NoProfile -ExecutionPolicy Bypass -File scripts\mirror-assets.ps1
}

if (-not $SkipBuild -and -not (Test-Path $standaloneServer)) {
  Write-Host '==> Building standalone desktop app...' -ForegroundColor Cyan
  if (Get-Command bun -ErrorAction SilentlyContinue) {
    bun run build:desktop:app
  } else {
    npm run build:desktop:app
  }
}

if (-not (Test-Path $standaloneServer)) {
  throw "Standalone build missing: $standaloneServer"
}

$nodeExe = (Get-Command node -ErrorAction Stop).Source
$standaloneAppDir = Split-Path -Parent $standaloneServer

Write-Host '==> Staging Tauri resources...' -ForegroundColor Cyan
New-Item -ItemType Directory -Force -Path $stageBin | Out-Null

if (Test-Path $stageApp) {
  Remove-Item -Recurse -Force $stageApp
}
New-Item -ItemType Directory -Force -Path $stageApp | Out-Null

# App files (server.js, .next, public)
Copy-Item -Path (Join-Path $standaloneAppDir '*') -Destination $stageApp -Recurse -Force

# Monorepo standalone keeps runtime deps at the standalone ROOT — not under apps/editor.
# Without these, Node crashes with: Cannot find module 'next'
$standaloneNodeModules = Join-Path $standaloneRoot 'node_modules'
$standalonePackages = Join-Path $standaloneRoot 'packages'
if (-not (Test-Path $standaloneNodeModules)) {
  throw "Standalone node_modules missing at $standaloneNodeModules"
}
Write-Host '==> Copying standalone node_modules (required for next)...' -ForegroundColor Cyan
Copy-Item -Path $standaloneNodeModules -Destination (Join-Path $stageApp 'node_modules') -Recurse -Force
if (Test-Path $standalonePackages) {
  Write-Host '==> Copying standalone packages...' -ForegroundColor Cyan
  Copy-Item -Path $standalonePackages -Destination (Join-Path $stageApp 'packages') -Recurse -Force
}

# Merge mirrored assets into Next public/ so a single node process can serve UI + /items + /basis.
$publicDir = Join-Path $stageApp 'public'
New-Item -ItemType Directory -Force -Path $publicDir | Out-Null
$sourceAssets = Join-Path $repoRoot 'resources\assets'
if (Test-Path $sourceAssets) {
  Copy-Item -Path (Join-Path $sourceAssets '*') -Destination $publicDir -Recurse -Force
}

Copy-Item -Path $nodeExe -Destination (Join-Path $stageBin 'node.exe') -Force

if (-not (Test-Path (Join-Path $stageApp 'node_modules\next'))) {
  throw "Staging incomplete: missing z3d-app/node_modules/next"
}

Ensure-TauriIcons

Write-Host "==> Staged bundle at $stageRoot" -ForegroundColor Green
Write-Host "    node.exe + z3d-app (next + public assets) ready for cargo tauri build" -ForegroundColor Green
