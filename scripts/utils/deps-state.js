'use strict';

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const STATE_FILE_NAME = '.deps-state';
const HASH_FILES = ['package.json', 'package-lock.json', 'shared/package.json', 'backend/package.json', 'frontend/package.json'];
const WORKSPACE_LINKS = ['shared', 'backend', 'frontend'];

function stateFilePath(Root) {
  return path.join(Root, 'node_modules', STATE_FILE_NAME);
}

function computeDepsHash(Root) {
  const hash = crypto.createHash('sha256');
  for (const rel of HASH_FILES) {
    hash.update(rel);
    hash.update('\0');
    const full = path.join(Root, rel);
    if (fs.existsSync(full)) {
      hash.update(fs.readFileSync(full));
    } else {
      hash.update('<missing>');
    }
    hash.update('\0');
  }
  return hash.digest('hex');
}

function readDepsState(Root) {
  try {
    const raw = fs.readFileSync(stateFilePath(Root), 'utf8').trim();
    return raw || null;
  } catch (_) {
    return null;
  }
}

function writeDepsState(Root, hash) {
  try {
    fs.writeFileSync(stateFilePath(Root), `${hash}\n`);
    return true;
  } catch (_) {
    return false;
  }
}

function installIntactReason(Root) {
  if (!fs.existsSync(path.join(Root, 'node_modules'))) return 'missing node_modules';
  const tscWin = path.join(Root, 'node_modules', '.bin', 'tsc.cmd');
  const tscUnix = path.join(Root, 'node_modules', '.bin', 'tsc');
  if (!fs.existsSync(tscWin) && !fs.existsSync(tscUnix)) return 'missing tsc binary';
  for (const ws of WORKSPACE_LINKS) {
    if (!fs.existsSync(path.join(Root, 'node_modules', '@volley', ws))) return `missing workspace module ${ws}`;
  }
  if (!fs.existsSync(path.join(Root, 'node_modules', '.package-lock.json'))) return 'missing install marker';
  return null;
}

function depsStatus(Root) {
  const intactReason = installIntactReason(Root);
  if (intactReason) return { needsInstall: true, reason: intactReason };
  const stored = readDepsState(Root);
  if (!stored) return { needsInstall: true, reason: 'missing dependency state' };
  if (stored !== computeDepsHash(Root)) return { needsInstall: true, reason: 'dependency manifest changed' };
  return { needsInstall: false, reason: null };
}

module.exports = { computeDepsHash, readDepsState, writeDepsState, installIntactReason, depsStatus };
