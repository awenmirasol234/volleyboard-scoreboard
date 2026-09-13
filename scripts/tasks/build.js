'use strict';

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const { performance } = require('perf_hooks');
const { writePass, writeFail, writeWarn, writeInfo, cyan } = require('../utils/colors');

function runBuild(skipBuild) {
  if (skipBuild) {
    writeWarn('Build skipped by request.');
    return;
  }
  const Root = path.resolve(__dirname, '../..');
  const tscWin = path.join(Root, 'node_modules', '.bin', 'tsc.cmd');
  const tscUnix = path.join(Root, 'node_modules', '.bin', 'tsc');
  const hasTsc = fs.existsSync(tscWin) || fs.existsSync(tscUnix);
  const hasRootModules = fs.existsSync(path.join(Root, 'node_modules'));
  let hasWorkspaceModules = true;
  for (const ws of ['shared', 'backend', 'frontend']) {
    if (!fs.existsSync(path.join(Root, ws, 'node_modules'))) {
      hasWorkspaceModules = false;
      break;
    }
  }
  const needsInstall = !hasTsc || !hasRootModules || !hasWorkspaceModules;
  if (needsInstall) {
    const hasLock = fs.existsSync(path.join(Root, 'package-lock.json'));
    const installCmd = hasLock ? 'npm ci' : 'npm install';
    writeInfo('Preparing the scoreboard components...');
    try {
      execSync(installCmd, { stdio: 'inherit' });
    } catch (e) {
      writeFail('The required scoreboard components could not be installed.');
      process.exit(e.status || 1);
    }
  }
  cyan('Building the scoreboard...');
  const start = performance.now();
  let buildCode = 0;
  try {
    execSync('npm run build', { stdio: 'inherit' });
  } catch (e) {
    buildCode = e.status || 1;
  }
  const elapsed = ((performance.now() - start) / 1000).toFixed(1);
  if (buildCode !== 0) {
    writeFail(`The scoreboard could not be built after ${elapsed}s.`);
    process.exit(buildCode || 1);
  }
  writePass(`Scoreboard build completed in ${elapsed}s`);
  console.log('');
}

module.exports = { runBuild };
