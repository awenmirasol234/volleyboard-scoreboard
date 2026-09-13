'use strict';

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
  console.log('  node scripts/orchestrator.js [--no-start] [--skip-build] [--help]');
  console.log('  npm run launch [-- --no-start] [--skip-build]');
  console.log('  npm run preflight');
  console.log('');
  console.log('SWITCHES:');
  console.log('  --no-start, -NoStart    Only run preflight checks + build, do not start server');
  console.log('  --skip-build, -SkipBuild  Skip npm run build (use existing dist)');
  console.log('  --help, -h, -Help       Show this help');
  console.log('');
  console.log('EXAMPLES:');
  console.log('  node scripts/orchestrator.js');
  console.log('  node scripts/orchestrator.js --no-start');
  console.log('  node scripts/orchestrator.js --skip-build');
  console.log('  node scripts/orchestrator.js --no-start --skip-build   # dry-run checks only');
  console.log('  PORT=4000 node scripts/orchestrator.js                 # custom port LAN (Unix)');
  console.log('  $env:PORT=4000; node scripts/orchestrator.js           # custom port LAN (PowerShell)');
  console.log('  npm run launch -- --no-start --skip-build');
  console.log('  $env:PORT=4000; npm run launch                       # custom port LAN');
  console.log('  $env:PORT=4000; $env:HOST="0.0.0.0"; npm run launch');
  console.log('');
  console.log('ENVIRONMENT:');
  console.log('  PORT        production port (default 3000)  - if 3000 in use: PORT=4000 node scripts/orchestrator.js or $env:PORT=4000; npm run launch');
  console.log('  HOST        bind host (default 0.0.0.0 for LAN)');
  console.log('  NODE_ENV    set to production if not already set');
  console.log('');
  console.log('PRODUCTION:');
  console.log('  npm run build  -> shared -> backend -> frontend');
  console.log('  npm start      -> node backend/dist/server.js');
  console.log('  Controller: http://localhost:$PORT/control');
  console.log('  LAN:        http://<LAN_IP>:$PORT/control (also printed by backend via networkAddress())');
}

module.exports = { showHelp };
