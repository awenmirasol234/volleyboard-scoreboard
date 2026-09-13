#!/usr/bin/env node
'use strict';

const { killPortSync } = require('../utils/kill');
const { writeInfo } = require('../utils/colors');

function printHelp() {
  console.log('Kill port utility');
  console.log('');
  console.log('USAGE:');
  console.log('  node scripts/tasks/kill.js [port]');
  console.log('  node scripts/utils/kill.js [port]');
  console.log('  npm run kill [-- 3000]');
  console.log('  npm run kill:3000');
  console.log('');
  console.log('ARGUMENTS:');
  console.log('  port   TCP port to free (default 3000, range 1-65535)');
  console.log('');
  console.log('EXAMPLES:');
  console.log('  node scripts/tasks/kill.js');
  console.log('  node scripts/tasks/kill.js 3000');
  console.log('  node scripts/tasks/kill.js 4000');
  console.log('  npm run kill');
  console.log('  npm run kill:3000');
  console.log('');
  console.log('BEHAVIOR:');
  console.log('  Windows: netstat -ano + taskkill /PID /F (fallback PowerShell Get-NetTCPConnection)');
  console.log('  Unix/macOS: lsof -ti tcp:<port> + kill -9 or fuser -k <port>/tcp');
}

function parsePortArg(raw) {
  if (raw === undefined || raw === null || raw === '') return 3000;
  const s = String(raw).trim();
  if (s === '--help' || s === '-h' || s.toLowerCase() === '--help' || s.toLowerCase() === '-help') return 'help';
  const n = Number(s);
  if (!Number.isFinite(n) || n <= 0 || n > 65535) return null;
  return Math.trunc(n);
}

const cliPort = parsePortArg(process.argv[2]);

if (require.main === module) {
  if (cliPort === 'help') {
    printHelp();
    process.exit(0);
  }
  if (cliPort === null) {
    writeInfo(`Invalid port argument: ${process.argv[2]} - expected 1-65535`);
    printHelp();
    process.exit(1);
  }
  killPortSync(cliPort);
}

module.exports = require('../utils/kill');
