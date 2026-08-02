# Clean Next / Turbo / TypeScript build caches (Windows)
# Usage: powershell -NoProfile -ExecutionPolicy Bypass -File scripts/clean-cache.ps1

$ErrorActionPreference = 'SilentlyContinue'
$root = Resolve-Path (Join-Path $PSScriptRoot '..')

$targets = @(
  'apps\editor\.next',
  'apps\editor\.turbo',
  '.turbo',
  'node_modules\.cache'
)

$packagesDir = Join-Path $root 'packages'
if (Test-Path -LiteralPath $packagesDir) {
  Get-ChildItem -Path $packagesDir -Directory | ForEach-Object {
    $targets += Join-Path $_.FullName 'dist'
    $targets += Join-Path $_.FullName '.turbo'
  }
}

$removed = 0
foreach ($rel in $targets) {
  $full = Join-Path $root $rel
  if (Test-Path -LiteralPath $full) {
    Remove-Item -LiteralPath $full -Recurse -Force
    Write-Host "Removed: $rel"
    $removed++
  }
}

if ($removed -eq 0) {
  Write-Host 'No cache directories to remove.'
} else {
  Write-Host "Done. Removed $removed director(ies)."
}
