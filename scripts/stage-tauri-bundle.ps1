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
$assetsIcons = Join-Path $repoRoot 'resources\assets\icons\wall.webp'
$publicIcons = Join-Path $repoRoot 'apps\editor\public\icons\wall.webp'
$stageRoot = Join-Path $repoRoot 'src-tauri\resources'
$stageApp = Join-Path $stageRoot 'z3d-app'
$stageBin = Join-Path $stageRoot 'bin'
$iconsDir = Join-Path $repoRoot 'src-tauri\icons'

function Ensure-TauriIcons {
  if ((Test-Path (Join-Path $iconsDir 'icon.ico')) -and (Test-Path (Join-Path $iconsDir '32x32.png'))) {
    return
  }

  Write-Host '==> Generating Auto3D Tauri icons (npm run icons:z3d)...' -ForegroundColor Cyan
  if (Get-Command npm -ErrorAction SilentlyContinue) {
    npm run icons:z3d
    if ((Test-Path (Join-Path $iconsDir 'icon.ico')) -and (Test-Path (Join-Path $iconsDir '32x32.png'))) {
      return
    }
  }

  throw "Missing Tauri icons under $iconsDir — run: npm install --legacy-peer-deps && npm run icons:z3d"
}

if (-not $SkipMirror -and ((-not (Test-Path $assetsItems)) -or (-not (Test-Path $assetsIcons)) -or (-not (Test-Path $publicIcons)))) {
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

$standaloneStaticCss = Join-Path $standaloneRoot 'apps\editor\.next\static\css'
if (-not (Test-Path $standaloneStaticCss)) {
  throw "Standalone CSS missing: $standaloneStaticCss — run npm run build:desktop:app (includes prepare-standalone.mjs)"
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

if (-not (Test-Path (Join-Path $stageApp 'public\icons\wall.webp'))) {
  throw "Staging incomplete: missing z3d-app/public/icons — run npm run mirror:assets before desktop:build"
}

$stagedStaticCss = Join-Path $stageApp '.next\static\css'
if (-not (Test-Path $stagedStaticCss)) {
  throw "Staging incomplete: missing z3d-app/.next/static/css — rebuild with npm run build:desktop:app"
}

Ensure-TauriIcons

Write-Host "==> Staged bundle at $stageRoot" -ForegroundColor Green
Write-Host "    node.exe + z3d-app (next + public assets) ready for cargo tauri build" -ForegroundColor Green
