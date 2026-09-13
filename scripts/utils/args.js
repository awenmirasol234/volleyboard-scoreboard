'use strict';

const { writeWarn } = require('./colors');

function parseArgs(rawArgs) {
  let noStart = false;
  let skipBuild = false;
  let showHelpFlag = false;

  for (const a of rawArgs) {
    const norm = a.replace(/^--?/, '').toLowerCase();
    if (norm === 'help' || norm === 'h') {
      showHelpFlag = true;
    } else if (norm === 'no-start' || norm === 'nostart') {
      noStart = true;
    } else if (norm === 'skip-build' || norm === 'skipbuild' || norm === 'skip_build') {
      skipBuild = true;
    } else {
      writeWarn(`Unknown argument ignored: ${a}`);
    }
  }

  return { noStart, skipBuild, showHelpFlag };
}

module.exports = { parseArgs };
