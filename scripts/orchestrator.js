#!/usr/bin/env node
'use strict';

const path = require('path');
const { writePass, writeFail, cyan, darkCyan, darkGray } = require('./utils/colors');
const { parseArgs } = require('./utils/args');
const { showHelp } = require('./help');
const { checkNode, checkNpm } = require('./checks/node');
const { checkPorts } = require('./checks/ports');
const { checkDatabase } = require('./checks/database');
const { checkWorkspaces } = require('./checks/workspaces');
const { runBuild } = require('./tasks/build');
const { runStart } = require('./tasks/start');

const rawArgs = process.argv.slice(2);
const { noStart, skipBuild, showHelpFlag, killFlag, killPort } = parseArgs(rawArgs);

if (killFlag) {
  const { killPortSync } = require('./utils/kill');
  const port = Number(killPort) || 3000;
  killPortSync(port);
  process.exit(0);
}

if (showHelpFlag) {
  showHelp();
  process.exit(0);
}

const Root = path.resolve(__dirname, '..');
try { process.chdir(Root); } catch (_) {}

console.log('');
cyan('== Volleyball Scoreboard - Preflight ==');
darkGray(`Root: ${Root}`);
console.log('');

let failed = false;

async function main() {
  darkCyan('-- Node / npm --');
  const nodeFailed = checkNode();
  const npmFailed = checkNpm();
  failed = nodeFailed || npmFailed;

  if (failed) {
    writeFail('Prerequisite check failed - aborting');
    process.exit(1);
  }

  console.log('');
  darkCyan('-- Ports --');
  await checkPorts();

  console.log('');
  darkCyan('-- Database --');
  const dbFailed = checkDatabase(Root);
  if (dbFailed) failed = true;

  console.log('');
  darkCyan('-- Workspaces --');
  const wsFailed = checkWorkspaces(Root);
  if (wsFailed) failed = true;

  if (failed) {
    console.log('');
    writeFail('Preflight checks failed - fix errors above and retry');
    process.exit(1);
  }

  console.log('');
  writePass('Preflight checks passed');
  console.log('');

  runBuild(skipBuild);

  runStart(noStart);
}

main().catch((e) => {
  writeFail(`Unexpected error: ${e.stack || e.message || e}`);
  process.exit(1);
});
