# Samples process disk write bytes over 60s (AE2 helper).
# Start run-desktop-prod.ps1 in another terminal first, then run this script.
# Usage: powershell -NoProfile -ExecutionPolicy Bypass -File scripts/benchmark-desktop-disk.ps1

param(
  [int]$Seconds = 60,
  [string[]]$ProcessNames = @('node')
)

$ErrorActionPreference = 'Stop'

function Get-WriteBytes {
  param([string[]]$Names)
  $total = 0L
  foreach ($name in $Names) {
    $procs = Get-Process -Name $name -ErrorAction SilentlyContinue
    foreach ($p in $procs) {
      try {
        $total += [long]$p.IOWriteBytes
      } catch {
        # IOWriteBytes may be unavailable on some SKUs
      }
    }
  }
  return $total
}

$before = Get-WriteBytes -Names $ProcessNames
Write-Host "IO write bytes (start): $before"
Write-Host "Sampling for $Seconds seconds... (do not save scenes during window)"
Start-Sleep -Seconds $Seconds
$after = Get-WriteBytes -Names $ProcessNames
$delta = $after - $before
$deltaMb = [math]::Round($delta / 1MB, 2)

Write-Host "IO write bytes (end):   $after"
Write-Host "Delta: $delta bytes (~$deltaMb MB)" -ForegroundColor $(if ($deltaMb -lt 200) { 'Green' } else { 'Yellow' })
if ($deltaMb -ge 200) {
  Write-Host 'AE2 threshold: < 200 MB in 60s — FAILED' -ForegroundColor Red
  exit 1
}
Write-Host 'AE2 threshold: < 200 MB in 60s — PASSED' -ForegroundColor Green
