import { networkAddress } from '../utils/network.js';
import { port } from '../config/env.js';

export function createNetworkHandlers() {
  return {
    networkInfo: async () => ({ host: networkAddress(), port, controlUrl: `http://localhost:${port}/control` }),
  };
}

export function registerNetworkRoutes(app: any) {
  app.get('/api/network-info', async () => ({ host: networkAddress(), port, controlUrl: `http://localhost:${port}/control` }));
}
