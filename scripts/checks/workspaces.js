'use strict';

const fs = require('fs');
const path = require('path');
const { writePass, writeFail } = require('../utils/colors');

function checkWorkspaces(Root) {
  let failed = false;
  for (const [ws, label] of [['shared', 'Shared scoring component'], ['backend', 'Scoreboard server'], ['frontend', 'Scoreboard display']]) {
    const pkg = path.join(Root, ws, 'package.json');
    if (fs.existsSync(pkg)) {
      writePass(`${label} is ready.`);
    } else {
      writeFail(`${label} is missing.`);
      failed = true;
    }
  }
  const rootPkg = path.join(Root, 'package.json');
  if (fs.existsSync(rootPkg)) writePass('Main scoreboard settings are present.'); else { writeFail('Main scoreboard settings are missing.'); failed = true; }
  return failed;
}

module.exports = { checkWorkspaces };
