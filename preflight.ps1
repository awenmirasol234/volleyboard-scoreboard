<#
.SYNOPSIS
  LAN production preflight - verifies prerequisites, builds workspaces, and starts the single-port server.

.DESCRIPTION
  Verifies Node.js/npm versions, port availability, database folder, git state,
  workspace package.json presence, and disk writability. Then builds and starts
  the production server (npm start -> node backend/dist/server.js).

.USAGE
  .\preflight.ps1 [-NoStart] [-SkipBuild] [-Help]

.PARAMETERS
  -NoStart    Run checks + build but do not start the server.
  -SkipBuild  Skip the build phase (checks only or checks + start with existing build).
  -Help       Show this help and exit.

.EXAMPLES
  powershell -ExecutionPolicy Bypass -File preflight.ps1
  powershell -ExecutionPolicy Bypass -File preflight.ps1 -Help
  powershell -File preflight.ps1 -NoStart -SkipBuild    # dry-run checks only
  .\preflight.ps1 -NoStart                               # checks + build, no start
  .\preflight.ps1 -SkipBuild                             # checks, skip build, start server
  $env:PORT=4000; .\preflight.ps1                        # LAN on custom port
  $env:PORT=4000; $env:HOST="0.0.0.0"; .\preflight.ps1
#>
param(
    [switch]$NoStart,
    [switch]$SkipBuild,
    [switch]$Help
)

$ErrorActionPreference = "Stop"
Set-StrictMode -Version Latest

function Write-Pass { param([string]$Message) Write-Host "[PASS] $Message" -ForegroundColor Green }
function Write-Fail { param([string]$Message) Write-Host "[FAIL] $Message" -ForegroundColor Red }
function Write-Warn { param([string]$Message) Write-Host "[WARN] $Message" -ForegroundColor Yellow }
function Write-Info { param([string]$Message) Write-Host "[INFO] $Message" -ForegroundColor Cyan }

function Show-Help {
    Write-Host "Volleyball Scoreboard - Preflight (LAN production)"
    Write-Host ""
    Write-Host "USAGE:"
    Write-Host "  .\preflight.ps1 [-NoStart] [-SkipBuild] [-Help]"
    Write-Host "  powershell -ExecutionPolicy Bypass -File preflight.ps1 [-NoStart] [-SkipBuild] [-Help]"
    Write-Host ""
    Write-Host "SWITCHES:"
    Write-Host "  -NoStart    Only run preflight checks + build, do not start server"
    Write-Host "  -SkipBuild  Skip npm run build (use existing dist)"
    Write-Host "  -Help       Show this help"
    Write-Host ""
    Write-Host "EXAMPLES:"
    Write-Host "  .\preflight.ps1"
    Write-Host "  .\preflight.ps1 -NoStart"
    Write-Host "  .\preflight.ps1 -SkipBuild"
    Write-Host "  powershell -File preflight.ps1 -NoStart -SkipBuild   # dry-run checks only"
    Write-Host "  `$env:PORT=4000; .\preflight.ps1                       # custom port LAN"
    Write-Host '  $env:PORT=4000; $env:HOST="0.0.0.0"; .\preflight.ps1'
    Write-Host ""
    Write-Host "ENVIRONMENT:"
    Write-Host "  PORT        production port (default 3000)  - if 3000 in use: `$env:PORT=4000; .\preflight.ps1"
    Write-Host "  HOST        bind host (default 0.0.0.0 for LAN)"
    Write-Host "  NODE_ENV    set to production if not already set"
    Write-Host ""
    Write-Host "PRODUCTION:"
    Write-Host "  npm run build  -> shared -> backend -> frontend"
    Write-Host "  npm start      -> node backend/dist/server.js"
    Write-Host "  Controller: http://localhost:`$PORT/control"
    Write-Host "  LAN:        http://<LAN_IP>:`$PORT/control (also printed by backend via networkAddress())"
}

if ($Help) {
    Show-Help
    exit 0
}

$Root = $PSScriptRoot
if (-not $Root) { $Root = (Get-Location).Path }
Set-Location -LiteralPath $Root

Write-Host ""
Write-Host "== Volleyball Scoreboard - Preflight ==" -ForegroundColor Cyan
Write-Host "Root: $Root" -ForegroundColor DarkGray
Write-Host ""

$failed = $false

try { $gitRoot = & git rev-parse --show-toplevel 2>$null } catch { $gitRoot = $null }
if (-not $gitRoot) { $gitRoot = $Root }

# --- Node.js >=24 ---
Write-Host "-- Node / npm --" -ForegroundColor DarkCyan
try {
    $null = Get-Command node -ErrorAction Stop
    $nodeRaw = (& node -v 2>&1).ToString().Trim()
    $nodeVer = $nodeRaw.TrimStart('v')
    $nodeMajor = [int]($nodeVer.Split('.')[0])
    if ($nodeMajor -ge 24) {
        Write-Pass "Node.js $nodeRaw (>=24 required)"
    } else {
        Write-Fail "Node.js $nodeRaw too old - need >=24"
        $failed = $true
    }
} catch {
    Write-Fail "Node.js not found - install Node.js 24+ (node -v)"
    $failed = $true
}

try {
    $null = Get-Command npm -ErrorAction Stop
    $npmRaw = (& npm -v 2>&1).ToString().Trim()
    $npmMajor = [int]($npmRaw.Split('.')[0])
    if ($npmMajor -ge 10) {
        Write-Pass "npm $npmRaw (>=10 required)"
    } else {
        Write-Fail "npm $npmRaw too old - need >=10"
        $failed = $true
    }
} catch {
    Write-Fail "npm not found - install npm 10+ (npm -v)"
    $failed = $true
}

if ($failed) {
    Write-Fail "Prerequisite check failed - aborting"
    exit 1
}

# --- Ports 3000 / 5173 ---
Write-Host ""
Write-Host "-- Ports --" -ForegroundColor DarkCyan
foreach ($p in @(3000, 5173)) {
    $inUse = $null
    try {
        $inUse = Get-NetTCPConnection -LocalPort $p -ErrorAction SilentlyContinue
    } catch {
        $inUse = $null
    }
    if ($inUse) {
        if ($p -eq 3000) {
            Write-Warn "Port $p in use (production port) - suggestion: `$env:PORT=4000; .\preflight.ps1 or free the port"
            $inUse | Select-Object LocalAddress, LocalPort, State, OwningProcess -First 3 | Format-Table -AutoSize | Out-String | ForEach-Object { Write-Host $_ -ForegroundColor Yellow }
        } else {
            Write-Warn "Port $p in use (Vite dev port 5173) - dev server may conflict, prod uses 3000"
        }
    } else {
        Write-Pass "Port $p free"
    }
}

# --- Database folder ---
Write-Host ""
Write-Host "-- Database --" -ForegroundColor DarkCyan
$dbDir = Join-Path $Root "database"
if (Test-Path -LiteralPath $dbDir) {
    Write-Pass "database folder exists: $dbDir"
} else {
    Write-Fail "database folder missing: $dbDir"
    $failed = $true
}

foreach ($f in @("database/.gitkeep", "database/README.md")) {
    $full = Join-Path $Root $f
    if (Test-Path -LiteralPath $full) {
        Write-Pass "$f exists"
    } else {
        Write-Fail "$f missing"
        $failed = $true
    }
}

# tracked check
try {
    $null = Get-Command git -ErrorAction Stop
    $gitkeepTracked = $false
    $readmeTracked = $false
    & git ls-files --error-unmatch -- database/.gitkeep 2>$null | Out-Null
    if ($LASTEXITCODE -eq 0) { $gitkeepTracked = $true }
    & git ls-files --error-unmatch -- database/README.md 2>$null | Out-Null
    if ($LASTEXITCODE -eq 0) { $readmeTracked = $true }
    if ($gitkeepTracked) { Write-Pass "database/.gitkeep is tracked" } else { Write-Warn "database/.gitkeep not tracked (expected tracked)" }
    if ($readmeTracked) { Write-Pass "database/README.md is tracked" } else { Write-Warn "database/README.md not tracked (expected tracked)" }

    # git check-ignore for scoreboard.db
    $ignoreOut = & git check-ignore -v -- database/scoreboard.db 2>&1
    $ignoreCode = $LASTEXITCODE
    if ($ignoreCode -eq 0) {
        Write-Pass "database/scoreboard.db is ignored via git check-ignore (.gitignore)"
        Write-Info "  $ignoreOut"
    } else {
        Write-Info "database/scoreboard.db is NOT ignored (if file exists it would be committed) - expected ignored via **/database/*.db"
        $notIgnoredKeep = & git check-ignore -v -- database/.gitkeep 2>&1
        if ($LASTEXITCODE -ne 0) {
            Write-Pass "database/.gitkeep correctly NOT ignored"
        } else {
            Write-Warn "database/.gitkeep is ignored - should be tracked (!database/.gitkeep in .gitignore)"
        }
    }
} catch {
    Write-Warn "git not available - skipping git tracked/ignored checks"
}

# write permission + disk space
try {
    if (Test-Path -LiteralPath $dbDir) {
        $probe = Join-Path $dbDir "_preflight_write_test.tmp"
        try {
            Set-Content -LiteralPath $probe -Value "preflight" -ErrorAction Stop
            Remove-Item -LiteralPath $probe -Force -ErrorAction SilentlyContinue
            Write-Pass "database folder writable"
        } catch {
            Write-Fail "database folder not writable: $_"
            $failed = $true
        }
        try {
            $driveLetter = (Split-Path -Qualifier $dbDir).TrimEnd(':')
            if ($driveLetter) {
                $drive = Get-PSDrive -Name $driveLetter -ErrorAction SilentlyContinue
                if ($drive -and $null -ne $drive.Free) {
                    $freeMB = [math]::Round($drive.Free / 1MB, 1)
                    if ($drive.Free -lt 100MB) {
                        Write-Warn ("Low disk space on {0}: {1} MB free" -f $driveLetter, $freeMB)
                    } else {
                        Write-Pass ("Disk space OK on {0}: {1} MB free" -f $driveLetter, $freeMB)
                    }
                }
            }
        } catch {
            Write-Info ("Disk space check skipped: {0}" -f $_)
        }
    }
} catch {
    Write-Warn "Disk/write check error: $_"
}

# --- Workspace package.json ---
Write-Host ""
Write-Host "-- Workspaces --" -ForegroundColor DarkCyan
foreach ($ws in @("shared", "backend", "frontend")) {
    $pkg = Join-Path $Root "$ws/package.json"
    if (Test-Path -LiteralPath $pkg) {
        Write-Pass "$ws/package.json exists"
    } else {
        Write-Fail "$ws/package.json missing: $pkg"
        $failed = $true
    }
}
$rootPkg = Join-Path $Root "package.json"
if (Test-Path -LiteralPath $rootPkg) { Write-Pass "root package.json exists" } else { Write-Fail "root package.json missing"; $failed = $true }

# --- Git clean check ---
Write-Host ""
Write-Host "-- Git status --" -ForegroundColor DarkCyan
try {
    $null = Get-Command git -ErrorAction Stop
    $porcelain = & git status --porcelain 2>&1
    $porcelainStr = ($porcelain | Out-String).Trim()
    if (-not $porcelainStr) {
        Write-Pass "Git working tree clean"
    } else {
        Write-Warn "Git working tree has uncommitted changes (optional warning):"
        $porcelain | ForEach-Object { Write-Host "  $_" -ForegroundColor Yellow }
    }
} catch {
    Write-Info "git status check skipped (git not found)"
}

if ($failed) {
    Write-Host ""
    Write-Fail "Preflight checks failed - fix errors above and retry"
    exit 1
}

Write-Host ""
Write-Pass "Preflight checks passed"
Write-Host ""

# --- Build phase ---
if ($SkipBuild) {
    Write-Warn "Skipping build (-SkipBuild)"
} else {
    Write-Host "Building shared/backend/frontend..." -ForegroundColor Cyan
    $sw = [System.Diagnostics.Stopwatch]::StartNew()
    & npm run build
    $buildCode = $LASTEXITCODE
    $sw.Stop()
    $elapsed = $sw.Elapsed.TotalSeconds.ToString("0.0")
    if ($buildCode -ne 0) {
        Write-Fail ("Build failed (exit {0}) after {1}s" -f $buildCode, $elapsed)
        exit 1
    }
    Write-Pass ("Build completed in {0}s" -f $elapsed)
    Write-Host ""
}

# --- Start phase ---
if ($NoStart) {
    Write-Info "Skipping start (-NoStart)"
    Write-Host "Preflight complete" -ForegroundColor Green
    exit 0
}

if (-not $env:NODE_ENV -or $env:NODE_ENV -eq "") {
    $env:NODE_ENV = "production"
    Write-Info "Set NODE_ENV=production"
} else {
    Write-Info "NODE_ENV=$env:NODE_ENV"
}

if (-not $env:PORT -or $env:PORT -eq "") {
    $env:PORT = "3000"
    Write-Info "Set PORT=3000"
} else {
    Write-Info "PORT=$env:PORT"
}

if (-not $env:HOST -or $env:HOST -eq "") {
    $env:HOST = "0.0.0.0"
    Write-Info "Set HOST=0.0.0.0"
} else {
    Write-Info "HOST=$env:HOST"
}

$port = $env:PORT

Write-Host ""
Write-Host ("Controller URL: http://localhost:{0}/control" -f $port) -ForegroundColor Green
$lanIpDetected = $null
try {
    $nodeLan = & node -e "const os=require('os');let a='';for(const v of Object.values(os.networkInterfaces())){for(const e of (v||[])){if(e.family==='IPv4'&&!e.internal){a=e.address;break;}} if(a)break;} process.stdout.write(a||'');" 2>$null
    if ($nodeLan) {
        $nodeLanStr = $nodeLan.ToString().Trim()
        if ($nodeLanStr) { $lanIpDetected = $nodeLanStr }
    }
} catch { }
if (-not $lanIpDetected) {
    try {
        $addrs = Get-NetIPAddress -AddressFamily IPv4 -ErrorAction SilentlyContinue | Where-Object { $_.IPAddress -notlike "127.*" -and $_.IPAddress -notlike "169.254.*" } | Select-Object -ExpandProperty IPAddress -First 1
        if ($addrs) { $lanIpDetected = $addrs }
    } catch { $lanIpDetected = $null }
}
if ($lanIpDetected) {
    Write-Host ("LAN URL:      http://{0}:{1}/control" -f $lanIpDetected, $port) -ForegroundColor Green
    Write-Host "              (also check backend log for LAN address via networkAddress())" -ForegroundColor DarkGray
} else {
    Write-Host ("LAN URL hint: http://<LAN_IP>:{0}/control  (check backend log for actual LAN address via networkAddress())" -f $port) -ForegroundColor Yellow
    Write-Host "              (backend will print LAN address on start)" -ForegroundColor DarkGray
}
Write-Host ("TV Display:   http://localhost:{0}/view" -f $port) -ForegroundColor Green
Write-Host ""

Write-Host "Starting production server (npm start) - press Ctrl+C to stop..." -ForegroundColor Cyan
Write-Host ""

$startFailed = $false
try {
    & npm start
    $code = $LASTEXITCODE
    if ($code -ne 0 -and $null -ne $code) {
        $startFailed = $true
        Write-Fail ("Server exited with code {0}" -f $code)
        exit $code
    }
} catch [System.Management.Automation.PipelineStoppedException] {
    Write-Warn "Interrupted (Ctrl+C)"
} catch {
    Write-Fail "Server error: $_"
    $startFailed = $true
    exit 1
} finally {
    if (-not $startFailed) {
        Write-Host ""
        Write-Host "Preflight complete" -ForegroundColor Green
    }
}

