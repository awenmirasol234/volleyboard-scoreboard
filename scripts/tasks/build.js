'use strict';

const { execSync } = require('child_process');
const { performance } = require('perf_hooks');
const { writePass, writeFail, writeWarn, cyan } = require('../utils/colors');

function runBuild(skipBuild) {
  if (skipBuild) {
    writeWarn('Skipping build (-SkipBuild)');
    return;
  }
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

module.exports = { runBuild };
