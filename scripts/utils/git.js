'use strict';

const { spawnSync } = require('child_process');

function runGit(args, opts = {}) {
  try {
    const r = spawnSync('git', args, { encoding: 'utf8', stdio: 'pipe', ...opts });
    return r;
  } catch (e) {
    return { status: 127, stdout: '', stderr: String(e) };
  }
}

function checkGitAvailable() {
  const r = runGit(['--version']);
  return r.status === 0;
}

module.exports = { runGit, checkGitAvailable };
