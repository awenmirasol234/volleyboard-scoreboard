'use strict';

const RESET = '\x1b[0m';
const GREEN = '\x1b[32m';
const RED = '\x1b[31m';
const YELLOW = '\x1b[33m';
const CYAN = '\x1b[36m';
const DARK_CYAN = '\x1b[36m';
const DARK_GRAY = '\x1b[90m';

function writePass(msg) { console.log(`${GREEN}[PASS]${RESET} ${msg}`); }
function writeFail(msg) { console.log(`${RED}[FAIL]${RESET} ${msg}`); }
function writeWarn(msg) { console.log(`${YELLOW}[WARN]${RESET} ${msg}`); }
function writeInfo(msg) { console.log(`${CYAN}[INFO]${RESET} ${msg}`); }
function writeSection(msg) { console.log(`\n${DARK_CYAN}${msg}${RESET}`); }
function cyan(msg) { console.log(`${CYAN}${msg}${RESET}`); }
function darkCyan(msg) { console.log(`${DARK_CYAN}${msg}${RESET}`); }
function darkGray(msg) { console.log(`${DARK_GRAY}${msg}${RESET}`); }

module.exports = {
  RESET,
  GREEN,
  RED,
  YELLOW,
  CYAN,
  DARK_CYAN,
  DARK_GRAY,
  writePass,
  writeFail,
  writeWarn,
  writeInfo,
  writeSection,
  cyan,
  darkCyan,
  darkGray,
};
