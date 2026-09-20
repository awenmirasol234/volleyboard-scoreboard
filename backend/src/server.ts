import { buildApp } from './app.js';
import { host, port } from './config/env.js';
import { networkAddress } from './infrastructure/network/network.js';

const { app, db } = await buildApp();

await app.listen({ port, host });
app.log.info(`Controller: http://localhost:${port}/control`);
app.log.info(`LAN address: http://${networkAddress()}:${port}`);

process.on('SIGINT', () => { db.close(); process.exit(0); });
process.on('SIGTERM', () => { db.close(); process.exit(0); });
