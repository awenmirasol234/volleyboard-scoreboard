'use strict';

const fs = require('fs');
const path = require('path');
const { writePass, writeFail, writeWarn, writeInfo } = require('../utils/colors');
const { runGit, checkGitAvailable } = require('../utils/git');

function checkDatabase(Root) {
  let failed = false;
  const dbDir = path.join(Root, 'database');
  if (fs.existsSync(dbDir) && fs.statSync(dbDir).isDirectory()) {
    writePass('Saved match data folder is ready.');
  } else {
    writeFail('The saved match data folder is missing.');
    failed = true;
  }

  for (const [f, label] of [['database/.gitkeep', 'Database support files'], ['database/README.md', 'Database instructions']]) {
    const full = path.join(Root, f);
    if (fs.existsSync(full)) {
      writePass(`${label} are present.`);
    } else {
      writeFail(`${label} are missing.`);
      failed = true;
    }
  }

  const gitAvailable = checkGitAvailable();
  let isGitRepo = false;
  if (gitAvailable) {
    const hasGitFolder = fs.existsSync(path.join(Root, '.git'));
    const revParse = runGit(['rev-parse', '--is-inside-work-tree']);
    isGitRepo = hasGitFolder && revParse.status === 0;
    if (!isGitRepo && revParse.status === 0) isGitRepo = true;
  }
  if (gitAvailable && isGitRepo) {
    let gitkeepTracked = false;
    let readmeTracked = false;
    const r1 = runGit(['ls-files', '--error-unmatch', '--', 'database/.gitkeep']);
    if (r1.status === 0) gitkeepTracked = true;
    const r2 = runGit(['ls-files', '--error-unmatch', '--', 'database/README.md']);
    if (r2.status === 0) readmeTracked = true;
    if (gitkeepTracked) writePass('Database support file is safely stored.'); else writeWarn('Database support file is not safely stored.');
    if (readmeTracked) writePass('Database instructions are safely stored.'); else writeWarn('Database instructions are not safely stored.');

    const ignoreOut = runGit(['check-ignore', '-v', '--', 'database/scoreboard.db']);
    const ignoreCode = ignoreOut.status;
    if (ignoreCode === 0) {
      writePass('Saved match data is protected from accidental commits.');
    } else {
      writeWarn('Saved match data is not protected from accidental commits.');
      const notIgnoredKeep = runGit(['check-ignore', '-v', '--', 'database/.gitkeep']);
      if (notIgnoredKeep.status !== 0) {
        writePass('Database support file is available to the project.');
      } else {
        writeWarn('Database support file is hidden from the project.');
      }
    }
  } else if (gitAvailable && !isGitRepo) {
    writeInfo('Project history checks skipped because this folder is not a repository.');
  } else {
    writeWarn('Project history checks skipped because the history tool is unavailable.');
  }

  try {
    if (fs.existsSync(dbDir)) {
      const probe = path.join(dbDir, '_preflight_write_test.tmp');
      try {
        fs.writeFileSync(probe, 'preflight', { encoding: 'utf8' });
        try { fs.unlinkSync(probe); } catch (_) {}
        writePass('Saved match data can be updated.');
      } catch (e) {
        writeFail('Saved match data cannot be updated.');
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
            writeWarn(`Low storage space remains on ${driveLabel}: ${freeMB} MB free.`);
          } else {
            writePass(`Enough storage space is available on ${driveLabel}: ${freeMB} MB free.`);
          }
        } else {
          writeInfo('Storage space could not be checked on this computer.');
        }
      } catch (e) {
        writeInfo('Storage space could not be checked on this computer.');
      }
    }
  } catch (e) {
    writeWarn('The saved match data folder could not be checked completely.');
  }

  return failed;
}

module.exports = { checkDatabase };
