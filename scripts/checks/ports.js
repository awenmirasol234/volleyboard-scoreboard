'use strict';

const net = require('net');
const { writePass, writeWarn } = require('../utils/colors');
const { killPortSync } = require('../utils/kill');

function isPortFree(port) {
  return new Promise((resolve) => {
    const srv = net.createServer();
    srv.once('error', (err) => {
      if (err && err.code === 'EADDRINUSE') resolve(false);
      else resolve(false);
    });
    srv.once('listening', () => {
      srv.close(() => resolve(true));
    });
    try {
      srv.listen(port, '0.0.0.0');
    } catch (_) {
      resolve(false);
    }
  });
}

async function checkPorts() {
  const targetPort = Number(process.env.PORT) || 3000;
  const free = await isPortFree(targetPort);
  if (!free) {
    try { killPortSync(targetPort); } catch (_) {}
    const freeAfter = await isPortFree(targetPort);
    if (freeAfter) {
      writePass(`Port ${targetPort} was in use - freed automatically`);
    } else {
      writeWarn(`Port ${targetPort} in use (production port) - auto-kill attempted but port still in use; run npm run kill or use PORT=4000 node scripts/orchestrator.js`);
    }
  } else {
    writePass(`Port ${targetPort} free`);
  }
}

module.exports = { isPortFree, checkPorts };




