import type { FastifyInstance } from 'fastify';
import { networkAddress } from '../utils/network.js';
import { port } from '../config/env.js';

export function registerNetworkRoutes(app: FastifyInstance) {
  app.get('/api/network-info', async () => ({ host: networkAddress(), port, controlUrl: `http://localhost:${port}/control` }));
}
