'use strict';

const { execSync } = require('child_process');
const { writePass, writeFail } = require('../utils/colors');

function checkNode() {
  let failed = false;
  try {
    const ver = process.version;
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
  return failed;
}

function checkNpm() {
  let failed = false;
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
  return failed;
}

module.exports = { checkNode, checkNpm };
