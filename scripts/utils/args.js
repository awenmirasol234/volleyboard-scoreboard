'use strict';

const { writeWarn } = require('./colors');

function parseArgs(rawArgs) {
  let noStart = false;
  let skipBuild = false;
  let showHelpFlag = false;
  let killFlag = false;
  let killPort = 3000;

  for (let i = 0; i < rawArgs.length; i++) {
    const a = rawArgs[i];
    const norm = a.replace(/^--?/, '').toLowerCase();
    if (norm === 'help' || norm === 'h') {
      showHelpFlag = true;
    } else if (norm === 'no-start' || norm === 'nostart') {
      noStart = true;
    } else if (norm === 'skip-build' || norm === 'skipbuild' || norm === 'skip_build') {
      skipBuild = true;
    } else if (norm === 'kill' || norm === 'kill-port' || norm === 'killport') {
      killFlag = true;
      const nxt = rawArgs[i + 1];
      if (nxt !== undefined && /^\d+$/.test(String(nxt).trim())) {
        const n = parseInt(String(nxt).trim(), 10);
        if (n > 0 && n <= 65535) killPort = n;
        i += 1;
      }
    } else if (norm.startsWith('kill-port=') || norm.startsWith('kill=')) {
      killFlag = true;
      const val = norm.split('=')[1];
      if (val && /^\d+$/.test(val.trim())) {
        const n = parseInt(val.trim(), 10);
        if (n > 0 && n <= 65535) killPort = n;
      }
    } else {
      writeWarn(`Unknown argument ignored: ${a}`);
    }
  }

  return { noStart, skipBuild, showHelpFlag, killFlag, killPort };
}

module.exports = { parseArgs };
