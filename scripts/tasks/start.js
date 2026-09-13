'use strict';

const path = require('path');
const readline = require('readline');
const net = require('net');
const { spawn, spawnSync } = require('child_process');
const { writePass, writeFail, writeWarn, writeInfo, cyan, writeSection, GREEN, RESET } = require('../utils/colors');
const { networkAddress } = require('../utils/network');
const { killPortSync } = require('../utils/kill');

function waitForPort(port, isStopping, timeoutMs = 10000) {
  return new Promise((resolve) => {
    const startedAt = Date.now();
    const check = () => {
      if (isStopping() || Date.now() - startedAt >= timeoutMs) {
        resolve(false);
        return;
      }
      const socket = net.createConnection({ host: '127.0.0.1', port });
      socket.once('connect', () => {
        socket.destroy();
        resolve(true);
      });
      socket.once('error', () => {
        socket.destroy();
        setTimeout(check, 100);
      });
    };
    check();
  });
}

function openDefaultBrowser(url) {
  let command;
  let args;
  if (process.platform === 'win32') {
    command = 'cmd.exe';
    args = ['/d', '/c', 'start', '', url];
  } else if (process.platform === 'darwin') {
    command = 'open';
    args = [url];
  } else {
    command = 'xdg-open';
    args = [url];
  }

  try {
    const browser = spawn(command, args, { detached: true, stdio: 'ignore', windowsHide: true });
    browser.once('error', () => writeWarn('The controller could not be opened automatically.'));
    browser.unref();
  } catch (_) {
    writeWarn('The controller could not be opened automatically.');
  }
}

function runStart(noStart) {
  if (noStart) {
    writeInfo('Start was skipped by request.');
    writePass('Scoreboard checks completed');
    process.exit(0);
  }

  if (!process.env.NODE_ENV) {
    process.env.NODE_ENV = 'production';
    writeInfo('Using production mode.');
  } else {
    writeInfo('Using the configured application mode.');
  }

  if (!process.env.PORT) {
    process.env.PORT = '3000';
    writeInfo('Using port 3000.');
  } else {
    writeInfo(`Using port ${process.env.PORT}.`);
  }

  if (!process.env.HOST) {
    process.env.HOST = '0.0.0.0';
    writeInfo('Allowing connections from this computer and the local network.');
  } else {
    writeInfo('Using the configured network address.');
  }

  const port = process.env.PORT;

  writeSection('Opening the scoreboard');
  console.log(`${GREEN}Controller: http://localhost:${port}/control${RESET}`);
  const lanIp = networkAddress();
  console.log(`${GREEN}TV display: http://${lanIp || 'localhost'}:${port}/view${RESET}`);
  console.log('');

  try {
    const n = Number(port) || 3000;
    killPortSync(n);
  } catch (_) {}

  cyan('Scoreboard is starting. Type stop or press Ctrl+C to stop it.');

  const serverEntry = path.resolve(process.cwd(), 'backend', 'dist', 'server.js');
  const child = spawn(process.execPath, [serverEntry], {
    stdio: ['ignore', 'inherit', 'inherit'],
    shell: false,
    detached: process.platform !== 'win32',
    windowsHide: true,
    env: process.env,
  });

  let shutdownStarted = false;
  let portFreed = false;
  let finalizing = false;
  let forceTimer = null;
  let input = null;
  let keypressHandler = null;
  let typedCommand = '';

  function closeInput() {
    if (input) {
      input.close();
      input = null;
    }
    if (keypressHandler) {
      process.stdin.removeListener('keypress', keypressHandler);
      keypressHandler = null;
    }
    if (process.stdin.isTTY && process.stdin.isRaw) process.stdin.setRawMode(false);
    process.stdin.pause();
  }

  function freePort() {
    if (portFreed) return false;
    portFreed = true;
    try {
      const n = Number(port) || 3000;
      return killPortSync(n);
    } catch (_) {
      return false;
    }
  }

  const terminateChild = (signal, force = false) => {
    if (!child || !child.pid || child.exitCode !== null || child.signalCode) return;
    try {
      if (process.platform === 'win32') {
        if (force) {
          spawnSync('taskkill', ['/PID', String(child.pid), '/T', '/F'], { stdio: 'ignore', windowsHide: true });
        } else {
          child.kill(signal);
        }
      } else {
        process.kill(-child.pid, signal);
      }
    } catch (_) {
      try { child.kill(signal); } catch (_) {}
    }
  };

  const shutdown = (reason) => {
    if (shutdownStarted) return;
    shutdownStarted = true;
    writeSection('Stopping scoreboard');
    writeInfo(reason === 'stop' ? 'Stop requested.' : 'Stop requested from the keyboard.');
    closeInput();
    terminateChild('SIGTERM');
    forceTimer = setTimeout(() => terminateChild('SIGKILL', true), 1500);
    if (!child.pid || child.exitCode !== null || child.signalCode) {
      try { freePort(); } catch (_) {}
    }
  };

  if (process.stdin.isTTY && process.stdin.setRawMode) {
    readline.emitKeypressEvents(process.stdin);
    process.stdin.setRawMode(true);
    process.stdin.resume();
    keypressHandler = (sequence, key = {}) => {
      if (key.ctrl && key.name === 'c') {
        process.stdout.write('\n');
        shutdown('ctrl+c');
        return;
      }
      if (key.name === 'return' || key.name === 'enter') {
        process.stdout.write('\n');
        if (typedCommand.trim().toLowerCase() === 'stop') shutdown('stop');
        typedCommand = '';
        return;
      }
      if (key.name === 'backspace') {
        if (typedCommand) {
          typedCommand = typedCommand.slice(0, -1);
          process.stdout.write('\b \b');
        }
        return;
      }
      if (sequence && !key.ctrl && !key.meta) {
        typedCommand += sequence;
        process.stdout.write(sequence);
      }
    };
    process.stdin.on('keypress', keypressHandler);
  } else {
    input = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: false });
    input.on('line', (line) => {
      if (line.trim().toLowerCase() === 'stop') shutdown('stop');
    });
  }

  const localPort = Number(port) || 3000;
  void waitForPort(localPort, () => shutdownStarted).then((ready) => {
    if (!ready || shutdownStarted) return;
    writeInfo('Opening the controller in your default browser.');
    openDefaultBrowser(`http://localhost:${port}/control`);
  });

  process.on('SIGINT', () => shutdown('ctrl+c'));
  process.on('SIGTERM', () => shutdown('sigterm'));

  child.on('exit', (code, sig) => {
    if (forceTimer) clearTimeout(forceTimer);
    closeInput();
    try { freePort(); } catch (_) {}
    if (shutdownStarted) {
      if (!finalizing) {
        finalizing = true;
        writePass('Scoreboard stopped safely.');
      }
      process.exit(0);
    }
    if (sig) {
      writeFail(`The scoreboard stopped unexpectedly (${sig}).`);
      process.exit(1);
    }
    if (code !== 0 && code !== null) {
      writeFail(`The scoreboard stopped unexpectedly (code ${code}).`);
      process.exit(code);
    } else {
      writePass('Scoreboard stopped.');
      process.exit(0);
    }
  });

  child.on('error', (err) => {
    if (forceTimer) clearTimeout(forceTimer);
    closeInput();
    try { freePort(); } catch (_) {}
    writeFail(`The scoreboard could not start: ${err.message || err}`);
    process.exit(1);
  });
}

module.exports = { runStart };
