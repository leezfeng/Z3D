# Full desktop installer build: standalone app + staged resources + Tauri NSIS bundle.
# Usage: powershell -NoProfile -ExecutionPolicy Bypass -File scripts/build-desktop.ps1

$ErrorActionPreference = 'Stop'
$repoRoot = Split-Path -Parent $PSScriptRoot
Set-Location $repoRoot

$cargoBin = Join-Path $env:USERPROFILE '.cargo\bin'
if (Test-Path $cargoBin) {
  $env:Path = "$cargoBin;$env:Path"
}

Write-Host '==> Auto3D desktop installer build' -ForegroundColor Cyan

Write-Host '==> Generating Auto3D icons...' -ForegroundColor Cyan
if (Get-Command npm -ErrorAction SilentlyContinue) {
  npm run icons:z3d
  if ($LASTEXITCODE -ne 0) { throw 'icons:z3d failed' }
} else {
  throw 'npm is required for icons:z3d'
}

& powershell -NoProfile -ExecutionPolicy Bypass -File scripts\build-desktop-app.ps1
if ($LASTEXITCODE -ne 0) { throw "build-desktop-app.ps1 failed (exit $LASTEXITCODE)" }

& powershell -NoProfile -ExecutionPolicy Bypass -File scripts\stage-tauri-bundle.ps1 -SkipBuild
if ($LASTEXITCODE -ne 0) { throw "stage-tauri-bundle.ps1 failed (exit $LASTEXITCODE)" }

if (-not (Get-Command cargo -ErrorAction SilentlyContinue)) {
  Write-Host ''
  Write-Host 'Rust toolchain not found on PATH.' -ForegroundColor Yellow
  Write-Host 'Install Rust from https://rustup.rs, then run:' -ForegroundColor Yellow
  Write-Host '  cargo install tauri-cli --locked' -ForegroundColor Yellow
  Write-Host '  cargo tauri build' -ForegroundColor Yellow
  Write-Host ''
  Write-Host 'Staged resources are ready under src-tauri/resources.' -ForegroundColor Green
  exit 0
}

Push-Location (Join-Path $repoRoot 'src-tauri')
try {
  if (Get-Command cargo-tauri -ErrorAction SilentlyContinue) {
    cargo tauri build
  } elseif (cargo tauri --version 2>$null) {
    cargo tauri build
  } else {
    Write-Host 'Tauri CLI not found. Install with: cargo install tauri-cli --locked' -ForegroundColor Yellow
    exit 1
  }
} finally {
  Pop-Location
}

if ($LASTEXITCODE -ne 0) {
  throw "cargo tauri build failed (exit $LASTEXITCODE)"
}

$nsisDir = Join-Path $repoRoot 'src-tauri\target\release\bundle\nsis'
if (Test-Path $nsisDir) {
  $installer = Get-ChildItem $nsisDir -Filter '*.exe' | Select-Object -First 1
  if ($installer) {
    Write-Host "==> Installer ready: $($installer.FullName)" -ForegroundColor Green
  }
}
