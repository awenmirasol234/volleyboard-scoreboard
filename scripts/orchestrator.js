#!/usr/bin/env node
'use strict';

const path = require('path');
const { writePass, writeFail, cyan, darkGray, writeSection } = require('./utils/colors');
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

cyan('Volleyball Scoreboard');
darkGray('Starting the scoreboard and checking that everything is ready.');

let failed = false;

async function main() {
  writeSection('Checking requirements');
  const nodeFailed = checkNode();
  const npmFailed = checkNpm();
  failed = nodeFailed || npmFailed;

  if (failed) {
    writeFail('Prerequisite check failed - aborting');
    process.exit(1);
  }

  writeSection('Checking network ports');
  await checkPorts();

  writeSection('Preparing saved match data');
  const dbFailed = checkDatabase(Root);
  if (dbFailed) failed = true;

  writeSection('Checking scoreboard files');
  const wsFailed = checkWorkspaces(Root);
  if (wsFailed) failed = true;

  if (failed) {
    console.log('');
    writeFail('The scoreboard could not be prepared. Fix the items marked FAIL and try again.');
    process.exit(1);
  }

  console.log('');
  writePass('Everything is ready');

  runBuild(skipBuild);

  runStart(noStart);
}

main().catch((e) => {
  writeFail(`Unexpected error: ${e.stack || e.message || e}`);
  process.exit(1);
});
