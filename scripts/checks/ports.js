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
  const ports = [3000, 5173];
  if (!ports.includes(targetPort)) ports.unshift(targetPort);
  for (const p of ports) {
    const free = await isPortFree(p);
    if (!free) {
      const isProd = p === targetPort;
      if (isProd) {
        try { killPortSync(p); } catch (_) {}
        const freeAfter = await isPortFree(p);
        if (freeAfter) {
          writePass(`Port ${p} was in use - freed automatically`);
        } else {
          writeWarn(`Port ${p} in use (production port) - auto-kill attempted but port still in use; run npm run kill or use PORT=4000 node scripts/orchestrator.js`);
        }
      } else {
        if (p === 5173) {
          writeWarn(`Port ${p} in use (Vite dev port 5173) - dev server may conflict, prod uses ${targetPort}`);
        } else {
          writeWarn(`Port ${p} in use - dev/extra port may conflict, prod uses ${targetPort}`);
        }
      }
    } else {
      writePass(`Port ${p} free`);
    }
  }
}

module.exports = { isPortFree, checkPorts };




