'use strict';

const { spawnSync } = require('child_process');
const { writePass, writeWarn, writeInfo, writeFail } = require('./colors');

function toPort(value) {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0 || n > 65535) return null;
  return Math.trunc(n);
}

function unique(list) {
  const seen = new Set();
  const out = [];
  for (const v of list) {
    const s = String(v).trim();
    if (!s) continue;
    if (!seen.has(s)) {
      seen.add(s);
      out.push(s);
    }
  }
  return out;
}

function pidsFromNetstat(port) {
  try {
    const r = spawnSync('netstat', ['-ano'], { encoding: 'utf8', windowsHide: true });
    if (r.status !== 0 || !r.stdout) return [];
    const lines = r.stdout.split(/\r?\n/);
    const needle = `:${port}`;
    const pids = [];
    for (const line of lines) {
      if (!line.includes(needle)) continue;
      const upper = line.toUpperCase();
      if (!upper.includes('LISTENING')) continue;
      const parts = line.trim().split(/\s+/);
      const pid = parts[parts.length - 1];
      if (/^\d+$/.test(pid) && pid !== '0') pids.push(pid);
    }
    return unique(pids);
  } catch (_) {
    return [];
  }
}

function pidsFromPowerShell(port) {
  try {
    const psCmd = `Get-NetTCPConnection -LocalPort ${port} -ErrorAction SilentlyContinue | Select-Object -ExpandProperty OwningProcess`;
    const r = spawnSync('powershell.exe', ['-NoProfile', '-Command', psCmd], { encoding: 'utf8', windowsHide: true });
    if (r.stdout) {
      const pids = r.stdout.split(/\r?\n/).map((s) => s.trim()).filter((s) => /^\d+$/.test(s) && s !== '0');
      if (pids.length) return unique(pids);
    }
  } catch (_) {}
  try {
    const psCmd2 = `Get-NetTCPConnection -LocalPort ${port} -State Listen -ErrorAction SilentlyContinue | Select-Object -ExpandProperty OwningProcess`;
    const r2 = spawnSync('powershell.exe', ['-NoProfile', '-Command', psCmd2], { encoding: 'utf8', windowsHide: true });
    if (r2.stdout) {
      const pids = r2.stdout.split(/\r?\n/).map((s) => s.trim()).filter((s) => /^\d+$/.test(s) && s !== '0');
      if (pids.length) return unique(pids);
    }
  } catch (_) {}
  try {
    const pwshCmd = `Get-NetTCPConnection -LocalPort ${port} -ErrorAction SilentlyContinue | ForEach-Object { $_.OwningProcess }`;
    const r3 = spawnSync('powershell', ['-NoProfile', '-Command', pwshCmd], { encoding: 'utf8', windowsHide: true });
    if (r3.stdout) {
      const pids = r3.stdout.split(/\r?\n/).map((s) => s.trim()).filter((s) => /^\d+$/.test(s) && s !== '0');
      if (pids.length) return unique(pids);
    }
  } catch (_) {}
  return [];
}

function pidsFromLsof(port) {
  try {
    const r = spawnSync('lsof', ['-ti', `tcp:${port}`], { encoding: 'utf8' });
    if (r.stdout) {
      const pids = r.stdout.split(/\r?\n/).map((s) => s.trim()).filter((s) => /^\d+$/.test(s) && s !== '0');
      if (pids.length) return unique(pids);
    }
  } catch (_) {}
  return [];
}

function killPidsWindows(pids, port) {
  let killed = 0;
  for (const pid of pids) {
    try {
      const r = spawnSync('taskkill', ['/PID', String(pid), '/F'], { encoding: 'utf8', windowsHide: true });
      if (r.status === 0) {
        killed += 1;
        writePass(`Freed port ${port} - killed PID ${pid}`);
      } else {
        const out = `${r.stdout || ''} ${r.stderr || ''}`.trim();
        if (out.toLowerCase().includes('not found') || out.toLowerCase().includes('no such')) {
          writeInfo(out);
        } else {
          writeWarn(`taskkill PID ${pid} on port ${port} failed: ${out || `exit ${r.status}`}`);
        }
      }
    } catch (e) {
      writeWarn(`taskkill PID ${pid} on port ${port} error: ${e.message || e}`);
    }
  }
  return killed;
}

function killPidsUnix(pids, port) {
  let killed = 0;
  for (const pid of pids) {
    try {
      const r = spawnSync('kill', ['-9', String(pid)], { encoding: 'utf8' });
      if (r.status === 0) {
        killed += 1;
        writePass(`Freed port ${port} - killed PID ${pid}`);
      } else {
        const out = `${r.stdout || ''} ${r.stderr || ''}`.trim();
        writeWarn(`kill -9 PID ${pid} on port ${port} failed: ${out || `exit ${r.status}`}`);
      }
    } catch (e) {
      writeWarn(`kill PID ${pid} on port ${port} error: ${e.message || e}`);
    }
  }
  return killed;
}

function killPortSync(portInput) {
  const port = toPort(portInput);
  if (port === null) {
    writeFail(`Invalid port: ${portInput}`);
    return false;
  }
  if (process.platform === 'win32') {
    let pids = pidsFromNetstat(port);
    if (!pids.length) pids = pidsFromPowerShell(port);
    if (!pids.length) {
      writeInfo(`Port ${port} free - nothing to kill`);
      return false;
    }
    const killed = killPidsWindows(pids, port);
    if (killed > 0) return true;
    writeWarn(`Port ${port} - no process killed (found PID(s): ${pids.join(', ')})`);
    return false;
  }
  let pids = pidsFromLsof(port);
  if (pids.length) {
    const killed = killPidsUnix(pids, port);
    if (killed > 0) return true;
  }
  try {
    const r = spawnSync('fuser', ['-k', `${port}/tcp`], { encoding: 'utf8' });
    if (r.status === 0) {
      writePass(`Freed port ${port} via fuser -k`);
      return true;
    }
    const out = `${r.stdout || ''} ${r.stderr || ''}`.trim();
    if (out) writeInfo(out);
  } catch (_) {}
  writeInfo(`Port ${port} free - nothing to kill`);
  return false;
}

async function killPort(portInput) {
  return killPortSync(portInput);
}

if (require.main === module) {
  const raw = process.argv[2];
  let target = 3000;
  if (raw !== undefined) {
    const n = Number(String(raw).trim());
    if (String(raw).trim().toLowerCase() === '--help' || String(raw).trim().toLowerCase() === '-h') {
      console.log('Kill port utility - usage: node scripts/utils/kill.js [port]');
      process.exit(0);
    }
    if (Number.isFinite(n) && n > 0 && n <= 65535) target = Math.trunc(n);
    else if (raw !== undefined) {
      writeInfo(`Invalid port argument: ${raw} - expected 1-65535`);
      process.exit(1);
    }
  }
  killPortSync(target);
}

module.exports = { killPort, killPortSync };
