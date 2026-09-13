'use strict';

const net = require('net');
const { writePass, writeWarn } = require('../utils/colors');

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
  for (const p of [3000, 5173]) {
    const free = await isPortFree(p);
    if (!free) {
      if (p === 3000) {
        writeWarn(`Port ${p} in use (production port) - run npm run kill or npm run kill:3000 to free it, or use PORT=4000 node scripts/orchestrator.js`);
      } else {
        writeWarn(`Port ${p} in use (Vite dev port 5173) - dev server may conflict, prod uses 3000`);
      }
    } else {
      writePass(`Port ${p} free`);
    }
  }
}

module.exports = { isPortFree, checkPorts };




