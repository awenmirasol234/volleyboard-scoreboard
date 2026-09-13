<#
.SYNOPSIS
  DEPRECATED wrapper - delegates to node launch.js

.DESCRIPTION
  This PowerShell script is now a deprecated wrapper for backward compatibility.
  It forwards all flags to node launch.js (the canonical implementation).
  Prefer: node launch.js  or  npm run launch

.USAGE
  .\launch.ps1 [-NoStart] [-SkipBuild] [-Help]
  node launch.js [--no-start] [--skip-build] [--help]
#>
param(
    [switch]$NoStart,
    [switch]$SkipBuild,
    [switch]$Help
)

$ErrorActionPreference = "Stop"
Set-StrictMode -Version Latest

$Root = $PSScriptRoot
if (-not $Root) { $Root = (Get-Location).Path }

# Deprecation notice (yellow) - matching required colored output style
Write-Host "[WARN] launch.ps1 is deprecated - use node launch.js (or npm run launch). Delegating to node launch.js..." -ForegroundColor Yellow
Write-Host "[INFO] Root: $Root" -ForegroundColor Cyan

# Build argument list for node launch.js, preserving backward-compat switches
$nodeArgs = @()
if ($NoStart)   { $nodeArgs += "--no-start" }
if ($SkipBuild) { $nodeArgs += "--skip-build" }
if ($Help)      { $nodeArgs += "--help" }

# Verify node exists before delegating
try {
    $null = Get-Command node -ErrorAction Stop
} catch {
    Write-Host "[FAIL] Node.js not found - install Node.js 24+ (node -v)" -ForegroundColor Red
    exit 1
}

$launchJs = Join-Path $Root "launch.js"
if (-not (Test-Path -LiteralPath $launchJs)) {
    Write-Host "[FAIL] launch.js not found at $launchJs" -ForegroundColor Red
    exit 1
}

# Delegate - inherit stdio, propagate exit code
& node $launchJs @nodeArgs
$code = $LASTEXITCODE
exit $code
