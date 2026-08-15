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
  Write-Host 'Rust not found. Cannot build the Auto3D installer (.exe).' -ForegroundColor Red
  Write-Host 'The Next.js production build already succeeded; cargo tauri build is the missing step.' -ForegroundColor Yellow
  Write-Host ''
  Write-Host 'Install Rust from https://rustup.rs, open a NEW PowerShell, then run npm run desktop:build.' -ForegroundColor Yellow
  Write-Host ''
  Write-Host 'Staged resources are ready under src-tauri/resources' -ForegroundColor Green
  exit 1
}

# Regular PowerShell does not have link.exe on PATH. Run the Tauri build
# inside cmd after vcvars64 so MSVC + Windows SDK are visible to rustc.
function Get-Vcvars64 {
  if (Get-Command link.exe -ErrorAction SilentlyContinue) { return $null }

  $vswhere = Join-Path ${env:ProgramFiles(x86)} 'Microsoft Visual Studio\Installer\vswhere.exe'
  if (-not (Test-Path $vswhere)) {
    throw 'Visual Studio C++ tools not found. Install "Desktop development with C++" in Visual Studio 2022, then retry npm run desktop:build.'
  }

  $vsPath = & $vswhere -latest -products * -requires Microsoft.VisualStudio.Component.VC.Tools.x86.x64 -property installationPath
  if (-not $vsPath) {
    throw 'Visual Studio is installed but the C++ workload is missing. In Visual Studio Installer, add "Desktop development with C++", then retry.'
  }

  $vcvars = Join-Path $vsPath 'VC\Auxiliary\Build\vcvars64.bat'
  if (-not (Test-Path $vcvars)) {
    throw "vcvars64.bat missing: $vcvars"
  }

  Write-Host "==> Using MSVC from $vsPath" -ForegroundColor Cyan
  return $vcvars
}

function Invoke-TauriBuild {
  $tauriCmd = if (Get-Command cargo-tauri -ErrorAction SilentlyContinue) {
    'cargo tauri build'
  } else {
    Write-Host '==> Using npx @tauri-apps/cli@2' -ForegroundColor Cyan
    'npx --yes -- @tauri-apps/cli@2 build'
  }

  $vcvars = Get-Vcvars64
  if ($vcvars) {
    cmd.exe /c "call `"$vcvars`" && $tauriCmd"
  } else {
    Invoke-Expression $tauriCmd
  }
}

Push-Location (Join-Path $repoRoot 'src-tauri')
try {
  Invoke-TauriBuild
} finally {
  Pop-Location
}

if ($LASTEXITCODE -ne 0) {
  throw "cargo tauri build failed (exit $LASTEXITCODE)"
}

$nsisDirs = @(
  (Join-Path $repoRoot 'src-tauri\target\release\bundle\nsis')
)
if ($env:CARGO_TARGET_DIR) {
  $nsisDirs += (Join-Path $env:CARGO_TARGET_DIR 'release\bundle\nsis')
}

$installer = $null
foreach ($nsisDir in $nsisDirs) {
  if (Test-Path $nsisDir) {
    $installer = Get-ChildItem $nsisDir -Filter '*setup.exe' | Sort-Object LastWriteTime -Descending | Select-Object -First 1
    if ($installer) { break }
  }
}

if ($installer) {
  $localNsis = Join-Path $repoRoot 'src-tauri\target\release\bundle\nsis'
  if ($installer.DirectoryName -ne $localNsis) {
    New-Item -ItemType Directory -Force -Path $localNsis | Out-Null
    Copy-Item -LiteralPath $installer.FullName -Destination (Join-Path $localNsis $installer.Name) -Force
    $installer = Get-Item (Join-Path $localNsis $installer.Name)
  }
  Write-Host "==> Installer ready: $($installer.FullName)" -ForegroundColor Green
} else {
  Write-Host 'Tauri build finished but no NSIS setup.exe was found.' -ForegroundColor Yellow
}
