#!/usr/bin/env node
'use strict';

// Volleyball Scoreboard - Preflight (LAN production) - Node.js equivalent of launch.ps1
// Preserves all PowerShell functionalities: help, args, colored output, preflight checks, build, start.

const fs = require('fs');
const path = require('path');
const os = require('os');
const net = require('net');
const { spawnSync, spawn, execSync } = require('child_process');
const { performance } = require('perf_hooks');

// ANSI colors (manual, no chalk)
const RESET = '\x1b[0m';
const GREEN = '\x1b[32m';
const RED = '\x1b[31m';
const YELLOW = '\x1b[33m';
const CYAN = '\x1b[36m';
const DARK_CYAN = '\x1b[36m';
const DARK_GRAY = '\x1b[90m';

function writePass(msg) { console.log(`${GREEN}[PASS]${RESET} ${msg}`); }
function writeFail(msg) { console.log(`${RED}[FAIL]${RESET} ${msg}`); }
function writeWarn(msg) { console.log(`${YELLOW}[WARN]${RESET} ${msg}`); }
function writeInfo(msg) { console.log(`${CYAN}[INFO]${RESET} ${msg}`); }
function cyan(msg) { console.log(`${CYAN}${msg}${RESET}`); }
function darkCyan(msg) { console.log(`${DARK_CYAN}${msg}${RESET}`); }
function darkGray(msg) { console.log(`${DARK_GRAY}${msg}${RESET}`); }

function showHelp() {
  console.log('Volleyball Scoreboard - Preflight (LAN production)');
  console.log('');
  console.log('SYNOPSIS:');
  console.log('  LAN production preflight - verifies prerequisites, builds workspaces, and starts the single-port server.');
  console.log('');
  console.log('DESCRIPTION:');
  console.log('  Verifies Node.js/npm versions, port availability, database folder, git state,');
  console.log('  workspace package.json presence, and disk writability. Then builds and starts');
  console.log('  the production server (npm start -> node backend/dist/server.js).');
  console.log('');
  console.log('USAGE:');
  console.log('  node launch.js [--no-start] [--skip-build] [--help]');
  console.log('  npm run launch [-- --no-start] [--skip-build]');
  console.log('  npm run preflight [-- --skip-build]');
  console.log('  .\\launch.ps1 [-NoStart] [-SkipBuild] [-Help]              (deprecated wrapper)');
  console.log('  powershell -ExecutionPolicy Bypass -File launch.ps1 [-NoStart] [-SkipBuild] [-Help]');
  console.log('');
  console.log('SWITCHES:');
  console.log('  --no-start, -NoStart    Only run preflight checks + build, do not start server');
  console.log('  --skip-build, -SkipBuild  Skip npm run build (use existing dist)');
  console.log('  --help, -h, -Help       Show this help');
  console.log('');
  console.log('EXAMPLES:');
  console.log('  node launch.js');
  console.log('  node launch.js --no-start');
  console.log('  node launch.js --skip-build');
  console.log('  node launch.js --no-start --skip-build   # dry-run checks only');
  console.log('  PORT=4000 node launch.js                 # custom port LAN (Unix)');
  console.log('  $env:PORT=4000; node launch.js           # custom port LAN (PowerShell)');
  console.log('  npm run launch -- --no-start --skip-build');
  console.log('  .\\launch.ps1');
  console.log('  .\\launch.ps1 -NoStart');
  console.log('  .\\launch.ps1 -SkipBuild');
  console.log('  powershell -File launch.ps1 -NoStart -SkipBuild   # dry-run checks only');
  console.log('  $env:PORT=4000; .\\launch.ps1                       # custom port LAN');
  console.log('  $env:PORT=4000; $env:HOST="0.0.0.0"; .\\launch.ps1');
  console.log('');
  console.log('ENVIRONMENT:');
  console.log('  PORT        production port (default 3000)  - if 3000 in use: PORT=4000 node launch.js or $env:PORT=4000; .\\launch.ps1');
  console.log('  HOST        bind host (default 0.0.0.0 for LAN)');
  console.log('  NODE_ENV    set to production if not already set');
  console.log('');
  console.log('PRODUCTION:');
  console.log('  npm run build  -> shared -> backend -> frontend');
  console.log('  npm start      -> node backend/dist/server.js');
  console.log('  Controller: http://localhost:$PORT/control');
  console.log('  LAN:        http://<LAN_IP>:$PORT/control (also printed by backend via networkAddress())');
}

// --- Arg parsing (support --no-start, --skip-build, --help and -NoStart variants) ---
const rawArgs = process.argv.slice(2);
let noStart = false;
let skipBuild = false;
let showHelpFlag = false;

for (const a of rawArgs) {
  const norm = a.replace(/^--?/, '').toLowerCase();
  if (norm === 'help' || norm === 'h') {
    showHelpFlag = true;
  } else if (norm === 'no-start' || norm === 'nostart') {
    noStart = true;
  } else if (norm === 'skip-build' || norm === 'skipbuild' || norm === 'skip_build') {
    skipBuild = true;
  } else {
    writeWarn(`Unknown argument ignored: ${a}`);
  }
}

if (showHelpFlag) {
  showHelp();
  process.exit(0);
}

const Root = path.resolve(__dirname);
try { process.chdir(Root); } catch (_) {}

console.log('');
cyan('== Volleyball Scoreboard - Preflight ==');
darkGray(`Root: ${Root}`);
console.log('');

let failed = false;

// Helper to run git commands safely
function runGit(args, opts = {}) {
  try {
    const r = spawnSync('git', args, { encoding: 'utf8', stdio: 'pipe', ...opts });
    return r;
  } catch (e) {
    return { status: 127, stdout: '', stderr: String(e) };
  }
}

function checkGitAvailable() {
  const r = runGit(['--version']);
  return r.status === 0;
}

// Port probe via net.createServer
function isPortFree(port) {
  return new Promise((resolve) => {
    const srv = net.createServer();
    srv.once('error', (err) => {
      if (err && err.code === 'EADDRINUSE') resolve(false);
      else resolve(false);
    });
    srv.once('listening', () => {
      srv.close(() => resolve(true));
    });
    try {
      srv.listen(port, '0.0.0.0');
    } catch (_) {
      resolve(false);
    }
  });
}

function networkAddress() {
  const interfaces = os.networkInterfaces();
  for (const entries of Object.values(interfaces)) {
    for (const entry of entries || []) {
      if (entry.family === 'IPv4' && !entry.internal) return entry.address;
    }
  }
  return null;
}

async function main() {
  // --- Node.js >=24 ---
  darkCyan('-- Node / npm --');
  try {
    const ver = process.version; // v24.15.0
    const clean = ver.trim().replace(/^v/, '');
    const major = parseInt(clean.split('.')[0], 10);
    if (Number.isNaN(major)) throw new Error('parse fail');
    if (major >= 24) {
      writePass(`Node.js ${ver} (>=24 required)`);
    } else {
      writeFail(`Node.js ${ver} too old - need >=24`);
      failed = true;
    }
  } catch (e) {
    writeFail(`Node.js not found - install Node.js 24+ (node -v) ${e.message || e}`);
    failed = true;
  }

  try {
    const npmRaw = execSync('npm -v', { encoding: 'utf8', stdio: 'pipe' }).toString().trim();
    if (!npmRaw) throw new Error('npm -v empty');
    const npmMajor = parseInt(npmRaw.split('.')[0], 10);
    if (npmMajor >= 10) {
      writePass(`npm ${npmRaw} (>=10 required)`);
    } else {
      writeFail(`npm ${npmRaw} too old - need >=10`);
      failed = true;
    }
  } catch (e) {
    writeFail(`npm not found - install npm 10+ (npm -v) ${e.message || e}`);
    failed = true;
  }

  if (failed) {
    writeFail('Prerequisite check failed - aborting');
    process.exit(1);
  }

  // --- Ports 3000 / 5173 ---
  console.log('');
  darkCyan('-- Ports --');
  for (const p of [3000, 5173]) {
    const free = await isPortFree(p);
    if (!free) {
      if (p === 3000) {
        writeWarn(`Port ${p} in use (production port) - suggestion: PORT=4000 node launch.js or $env:PORT=4000; .\\launch.ps1 or free the port`);
      } else {
        writeWarn(`Port ${p} in use (Vite dev port 5173) - dev server may conflict, prod uses 3000`);
      }
    } else {
      writePass(`Port ${p} free`);
    }
  }

  // --- Database folder ---
  console.log('');
  darkCyan('-- Database --');
  const dbDir = path.join(Root, 'database');
  if (fs.existsSync(dbDir) && fs.statSync(dbDir).isDirectory()) {
    writePass(`database folder exists: ${dbDir}`);
  } else {
    writeFail(`database folder missing: ${dbDir}`);
    failed = true;
  }

  for (const f of ['database/.gitkeep', 'database/README.md']) {
    const full = path.join(Root, f);
    if (fs.existsSync(full)) {
      writePass(`${f} exists`);
    } else {
      writeFail(`${f} missing`);
      failed = true;
    }
  }

  // tracked check
  const gitAvailable = checkGitAvailable();
  if (gitAvailable) {
    let gitkeepTracked = false;
    let readmeTracked = false;
    const r1 = runGit(['ls-files', '--error-unmatch', '--', 'database/.gitkeep']);
    if (r1.status === 0) gitkeepTracked = true;
    const r2 = runGit(['ls-files', '--error-unmatch', '--', 'database/README.md']);
    if (r2.status === 0) readmeTracked = true;
    if (gitkeepTracked) writePass('database/.gitkeep is tracked'); else writeWarn('database/.gitkeep not tracked (expected tracked)');
    if (readmeTracked) writePass('database/README.md is tracked'); else writeWarn('database/README.md not tracked (expected tracked)');

    const ignoreOut = runGit(['check-ignore', '-v', '--', 'database/scoreboard.db']);
    const ignoreCode = ignoreOut.status;
    if (ignoreCode === 0) {
      writePass('database/scoreboard.db is ignored via git check-ignore (.gitignore)');
      const out = (ignoreOut.stdout || ignoreOut.stderr || '').toString().trim();
      if (out) writeInfo(`  ${out}`);
    } else {
      writeInfo('database/scoreboard.db is NOT ignored (if file exists it would be committed) - expected ignored via **/database/*.db');
      const notIgnoredKeep = runGit(['check-ignore', '-v', '--', 'database/.gitkeep']);
      if (notIgnoredKeep.status !== 0) {
        writePass('database/.gitkeep correctly NOT ignored');
      } else {
        writeWarn('database/.gitkeep is ignored - should be tracked (!database/.gitkeep in .gitignore)');
      }
    }
  } else {
    writeWarn('git not available - skipping git tracked/ignored checks');
  }

  // write permission + disk space
  try {
    if (fs.existsSync(dbDir)) {
      const probe = path.join(dbDir, '_preflight_write_test.tmp');
      try {
        fs.writeFileSync(probe, 'preflight', { encoding: 'utf8' });
        try { fs.unlinkSync(probe); } catch (_) {}
        writePass('database folder writable');
      } catch (e) {
        writeFail(`database folder not writable: ${e.message || e}`);
        failed = true;
      }
      try {
        let freeBytes = null;
        let freeMB = null;
        if (typeof fs.statfsSync === 'function') {
          try {
            const st = fs.statfsSync(dbDir);
            // Node statfs returns bfree * bsize
            freeBytes = Number(st.bfree) * Number(st.bsize);
            freeMB = Math.round((freeBytes / (1024 * 1024)) * 10) / 10;
          } catch (_) {
            // try root as fallback
            const st2 = fs.statfsSync(Root);
            freeBytes = Number(st2.bfree) * Number(st2.bsize);
            freeMB = Math.round((freeBytes / (1024 * 1024)) * 10) / 10;
          }
        }
        if (freeBytes !== null) {
          const driveLabel = path.parse(dbDir).root || Root;
          if (freeBytes < 100 * 1024 * 1024) {
            writeWarn(`Low disk space on ${driveLabel}: ${freeMB} MB free`);
          } else {
            writePass(`Disk space OK on ${driveLabel}: ${freeMB} MB free`);
          }
        } else {
          writeInfo('Disk space check skipped: statfs not available');
        }
      } catch (e) {
        writeInfo(`Disk space check skipped: ${e.message || e}`);
      }
    }
  } catch (e) {
    writeWarn(`Disk/write check error: ${e.message || e}`);
  }

  // --- Workspace package.json ---
  console.log('');
  darkCyan('-- Workspaces --');
  for (const ws of ['shared', 'backend', 'frontend']) {
    const pkg = path.join(Root, ws, 'package.json');
    if (fs.existsSync(pkg)) {
      writePass(`${ws}/package.json exists`);
    } else {
      writeFail(`${ws}/package.json missing: ${pkg}`);
      failed = true;
    }
  }
  const rootPkg = path.join(Root, 'package.json');
  if (fs.existsSync(rootPkg)) writePass('root package.json exists'); else { writeFail('root package.json missing'); failed = true; }

  if (failed) {
    console.log('');
    writeFail('Preflight checks failed - fix errors above and retry');
    process.exit(1);
  }

  console.log('');
  writePass('Preflight checks passed');
  console.log('');

  // --- Build phase ---
  if (skipBuild) {
    writeWarn('Skipping build (-SkipBuild)');
  } else {
    cyan('Building shared/backend/frontend...');
    const start = performance.now();
    let buildCode = 0;
    try {
      execSync('npm run build', { stdio: 'inherit' });
    } catch (e) {
      buildCode = e.status || 1;
    }
    const elapsed = ((performance.now() - start) / 1000).toFixed(1);
    if (buildCode !== 0) {
      writeFail(`Build failed (exit ${buildCode}) after ${elapsed}s`);
      process.exit(buildCode || 1);
    }
    writePass(`Build completed in ${elapsed}s`);
    console.log('');
  }

  // --- Start phase ---
  if (noStart) {
    writeInfo('Skipping start (-NoStart)');
    console.log(`${GREEN}Preflight complete${RESET}`);
    process.exit(0);
  }

  if (!process.env.NODE_ENV) {
    process.env.NODE_ENV = 'production';
    writeInfo('Set NODE_ENV=production');
  } else {
    writeInfo(`NODE_ENV=${process.env.NODE_ENV}`);
  }

  if (!process.env.PORT) {
    process.env.PORT = '3000';
    writeInfo('Set PORT=3000');
  } else {
    writeInfo(`PORT=${process.env.PORT}`);
  }

  if (!process.env.HOST) {
    process.env.HOST = '0.0.0.0';
    writeInfo('Set HOST=0.0.0.0');
  } else {
    writeInfo(`HOST=${process.env.HOST}`);
  }

  const port = process.env.PORT;

  console.log('');
  console.log(`${GREEN}Controller URL: http://localhost:${port}/control${RESET}`);
  const lanIp = networkAddress();
  if (lanIp) {
    console.log(`${GREEN}LAN URL:      http://${lanIp}:${port}/control${RESET}`);
    console.log(`${DARK_GRAY}              (also check backend log for LAN address via networkAddress())${RESET}`);
  } else {
    console.log(`${YELLOW}LAN URL hint: http://<LAN_IP>:${port}/control  (check backend log for actual LAN address via networkAddress())${RESET}`);
    console.log(`${DARK_GRAY}              (backend will print LAN address on start)${RESET}`);
  }
  console.log(`${GREEN}TV Display:   http://localhost:${port}/view${RESET}`);
  console.log('');

  cyan('Starting production server (npm start) - press Ctrl+C to stop...');
  console.log('');

  // Use string command with shell to avoid DEP0190 (args array + shell warning) and to support npm.cmd on Windows
  const child = spawn('npm start', { stdio: 'inherit', shell: true, env: process.env });

  let startFailed = false;

  const shutdown = (signal) => {
    try {
      if (child && !child.killed) {
        // forward signal; on Windows kill may be needed
        try { child.kill(signal); } catch (_) {}
        // fallback kill
        setTimeout(() => { try { child.kill('SIGTERM'); } catch (_) {} }, 500);
      }
    } catch (_) {}
  };

  process.on('SIGINT', () => {
    writeWarn('Interrupted (Ctrl+C)');
    shutdown('SIGINT');
  });
  process.on('SIGTERM', () => shutdown('SIGTERM'));

  child.on('exit', (code, sig) => {
    if (sig) {
      writeWarn(`Server stopped via ${sig}`);
      // graceful exit
      console.log('');
      console.log(`${GREEN}Preflight complete${RESET}`);
      process.exit(0);
    }
    if (code !== 0 && code !== null) {
      startFailed = true;
      writeFail(`Server exited with code ${code}`);
      process.exit(code);
    } else {
      if (!startFailed) {
        console.log('');
        console.log(`${GREEN}Preflight complete${RESET}`);
      }
      process.exit(0);
    }
  });

  child.on('error', (err) => {
    writeFail(`Server error: ${err.message || err}`);
    process.exit(1);
  });
}

main().catch((e) => {
  writeFail(`Unexpected error: ${e.stack || e.message || e}`);
  process.exit(1);
});
