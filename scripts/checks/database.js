'use strict';

const fs = require('fs');
const path = require('path');
const { writePass, writeFail, writeWarn, writeInfo } = require('../utils/colors');
const { runGit, checkGitAvailable } = require('../utils/git');

function checkDatabase(Root) {
  let failed = false;
  const dbDir = path.join(Root, 'database');
  if (fs.existsSync(dbDir) && fs.statSync(dbDir).isDirectory()) {
    writePass(`database folder exists: ${dbDir}`);
  } else {
    writeFail(`database folder missing: ${dbDir}`);
    failed = true;
  }

  for (const f of ['database/.gitkeep', 'database/README.md']) {
    const full = path.join(Root, f);
    if (fs.existsSync(full)) {
      writePass(`${f} exists`);
    } else {
      writeFail(`${f} missing`);
      failed = true;
    }
  }

  const gitAvailable = checkGitAvailable();
  let isGitRepo = false;
  if (gitAvailable) {
    const hasGitFolder = fs.existsSync(path.join(Root, '.git'));
    const revParse = runGit(['rev-parse', '--is-inside-work-tree']);
    isGitRepo = hasGitFolder && revParse.status === 0;
    // also consider rev-parse success alone (covers worktree cases)
    if (!isGitRepo && revParse.status === 0) isGitRepo = true;
  }
  if (gitAvailable && isGitRepo) {
    let gitkeepTracked = false;
    let readmeTracked = false;
    const r1 = runGit(['ls-files', '--error-unmatch', '--', 'database/.gitkeep']);
    if (r1.status === 0) gitkeepTracked = true;
    const r2 = runGit(['ls-files', '--error-unmatch', '--', 'database/README.md']);
    if (r2.status === 0) readmeTracked = true;
    if (gitkeepTracked) writePass('database/.gitkeep is tracked'); else writeWarn('database/.gitkeep not tracked (expected tracked)');
    if (readmeTracked) writePass('database/README.md is tracked'); else writeWarn('database/README.md not tracked (expected tracked)');

    const ignoreOut = runGit(['check-ignore', '-v', '--', 'database/scoreboard.db']);
    const ignoreCode = ignoreOut.status;
    if (ignoreCode === 0) {
      writePass('database/scoreboard.db is ignored via git check-ignore (.gitignore)');
      const out = (ignoreOut.stdout || ignoreOut.stderr || '').toString().trim();
      if (out) writeInfo(`  ${out}`);
    } else {
      writeInfo('database/scoreboard.db is NOT ignored (if file exists it would be committed) - expected ignored via **/database/*.db');
      const notIgnoredKeep = runGit(['check-ignore', '-v', '--', 'database/.gitkeep']);
      if (notIgnoredKeep.status !== 0) {
        writePass('database/.gitkeep correctly NOT ignored');
      } else {
        writeWarn('database/.gitkeep is ignored - should be tracked (!database/.gitkeep in .gitignore)');
      }
    }
  } else if (gitAvailable && !isGitRepo) {
    writeInfo('Skipping git checks (not a git repo - zip extraction)');
  } else {
    writeWarn('git not available - skipping git tracked/ignored checks');
  }

  try {
    if (fs.existsSync(dbDir)) {
      const probe = path.join(dbDir, '_preflight_write_test.tmp');
      try {
        fs.writeFileSync(probe, 'preflight', { encoding: 'utf8' });
        try { fs.unlinkSync(probe); } catch (_) {}
        writePass('database folder writable');
      } catch (e) {
        writeFail(`database folder not writable: ${e.message || e}`);
        failed = true;
      }
      try {
        let freeBytes = null;
        let freeMB = null;
        if (typeof fs.statfsSync === 'function') {
          try {
            const st = fs.statfsSync(dbDir);
            freeBytes = Number(st.bfree) * Number(st.bsize);
            freeMB = Math.round((freeBytes / (1024 * 1024)) * 10) / 10;
          } catch (_) {
            const st2 = fs.statfsSync(Root);
            freeBytes = Number(st2.bfree) * Number(st2.bsize);
            freeMB = Math.round((freeBytes / (1024 * 1024)) * 10) / 10;
          }
        }
        if (freeBytes !== null) {
          const driveLabel = path.parse(dbDir).root || Root;
          if (freeBytes < 100 * 1024 * 1024) {
            writeWarn(`Low disk space on ${driveLabel}: ${freeMB} MB free`);
          } else {
            writePass(`Disk space OK on ${driveLabel}: ${freeMB} MB free`);
          }
        } else {
          writeInfo('Disk space check skipped: statfs not available');
        }
      } catch (e) {
        writeInfo(`Disk space check skipped: ${e.message || e}`);
      }
    }
  } catch (e) {
    writeWarn(`Disk/write check error: ${e.message || e}`);
  }

  return failed;
}

module.exports = { checkDatabase };
