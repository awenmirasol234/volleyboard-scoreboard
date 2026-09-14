'use strict';

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const { performance } = require('perf_hooks');
const { writePass, writeFail, writeWarn, writeInfo, cyan } = require('../utils/colors');
const { depsStatus, computeDepsHash, writeDepsState } = require('../utils/deps-state');

function runBuild(skipBuild) {
  if (skipBuild) {
    writeWarn('Build skipped by request.');
    return;
  }
  const Root = path.resolve(__dirname, '../..');
  const status = depsStatus(Root);
  if (!status.needsInstall) {
    writePass('Scoreboard components are ready.');
  } else {
    const hasLock = fs.existsSync(path.join(Root, 'package-lock.json'));
    const installCmd = hasLock ? 'npm ci' : 'npm install';
    writeInfo(`Preparing the scoreboard components (${status.reason})...`);
    try {
      execSync(installCmd, { stdio: 'inherit' });
    } catch (e) {
      writeFail('The required scoreboard components could not be installed.');
      process.exit(e.status || 1);
    }
    writeDepsState(Root, computeDepsHash(Root));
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
