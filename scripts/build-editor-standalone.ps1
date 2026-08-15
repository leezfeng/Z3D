# Builds workspace packages + Next standalone without Turbo (npm-only Windows path).
# Usage: powershell -NoProfile -ExecutionPolicy Bypass -File scripts/build-editor-standalone.ps1

$ErrorActionPreference = 'Stop'
$repoRoot = Split-Path -Parent $PSScriptRoot
Set-Location $repoRoot

Write-Host '==> npm install (workspace)' -ForegroundColor Cyan
npm install --legacy-peer-deps
if ($LASTEXITCODE -ne 0) {
  throw "npm install failed (exit $LASTEXITCODE)"
}

function Invoke-TscBuild([string]$packageDir, [switch]$Optional) {
  Write-Host "==> tsc --build $packageDir" -ForegroundColor Cyan
  Push-Location (Join-Path $repoRoot $packageDir)
  npx tsc --build
  $code = $LASTEXITCODE
  Pop-Location
  if ($code -ne 0) {
    if ($Optional) {
      Write-Warning "tsc --build skipped for $packageDir (exit $code)"
      return
    }
    throw "tsc --build failed for $packageDir (exit $code)"
  }
}

Invoke-TscBuild 'packages\core'
Invoke-TscBuild 'packages\viewer'
# Skip nodes tsc on the npm path: R3F JSX types flood the log, and Next compiles it.
Write-Host '==> skip tsc --build packages\nodes (Next compiles it)' -ForegroundColor DarkGray
Invoke-TscBuild 'packages\mcp'

Write-Host '==> next build (apps/editor, desktop env)' -ForegroundColor Cyan
npm run build:desktop -w editor
if ($LASTEXITCODE -ne 0) {
  throw "next build failed (exit $LASTEXITCODE)"
}

Write-Host '==> prepare-standalone.mjs' -ForegroundColor Cyan
node scripts/prepare-standalone.mjs
if ($LASTEXITCODE -ne 0) {
  throw "prepare-standalone.mjs failed (exit $LASTEXITCODE)"
}

$standaloneServer = Join-Path $repoRoot 'apps\editor\.next\standalone\apps\editor\server.js'
if (-not (Test-Path $standaloneServer)) {
  throw "Standalone server.js missing after build: $standaloneServer"
}

$standaloneCss = Join-Path $repoRoot 'apps\editor\.next\standalone\apps\editor\.next\static\css'
if (-not (Test-Path $standaloneCss)) {
  throw "Standalone CSS missing after build: $standaloneCss"
}

Write-Host "==> Standalone ready: $standaloneServer" -ForegroundColor Green
