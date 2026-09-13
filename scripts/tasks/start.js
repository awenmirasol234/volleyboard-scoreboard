'use strict';

const { spawn } = require('child_process');
const { writePass, writeFail, writeWarn, writeInfo, cyan, GREEN, YELLOW, DARK_GRAY, RESET } = require('../utils/colors');
const { networkAddress } = require('../utils/network');

function runStart(noStart) {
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

  const child = spawn('npm start', { stdio: 'inherit', shell: true, env: process.env });

  let startFailed = false;

  const shutdown = (signal) => {
    try {
      if (child && !child.killed) {
        try { child.kill(signal); } catch (_) {}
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

module.exports = { runStart };
