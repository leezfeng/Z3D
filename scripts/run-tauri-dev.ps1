# Run Auto3D in Tauri dev mode (requires Rust + Tauri CLI).
# Usage: powershell -NoProfile -ExecutionPolicy Bypass -File scripts/run-tauri-dev.ps1

$ErrorActionPreference = 'Stop'
$repoRoot = Split-Path -Parent $PSScriptRoot
Set-Location $repoRoot

$cargoBin = Join-Path $env:USERPROFILE '.cargo\bin'
if (Test-Path $cargoBin) {
  $env:Path = "$cargoBin;$env:Path"
}

if (-not (Get-Command cargo -ErrorAction SilentlyContinue)) {
  throw 'Rust toolchain not found. Install from https://rustup.rs and run: cargo install tauri-cli --locked'
}

& powershell -NoProfile -ExecutionPolicy Bypass -File scripts\stage-tauri-bundle.ps1

Push-Location (Join-Path $repoRoot 'src-tauri')
try {
  if (Get-Command cargo-tauri -ErrorAction SilentlyContinue) {
    cargo tauri dev
  } else {
    cargo tauri dev
  }
} finally {
  Pop-Location
}
