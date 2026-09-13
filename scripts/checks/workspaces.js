'use strict';

const fs = require('fs');
const path = require('path');
const { writePass, writeFail } = require('../utils/colors');

function checkWorkspaces(Root) {
  let failed = false;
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
  return failed;
}

module.exports = { checkWorkspaces };
