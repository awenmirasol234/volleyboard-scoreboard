import fastifyStatic from '@fastify/static';
import { existsSync } from 'node:fs';
import type { FastifyInstance } from 'fastify';
import { frontendRoot, logosRoot, soundsRoot } from '../../config/env.js';

export async function registerStatic(app: FastifyInstance) {
  if (existsSync(logosRoot)) await app.register(fastifyStatic, { root: logosRoot, prefix: '/logos/', decorateReply: false });
  if (existsSync(soundsRoot)) await app.register(fastifyStatic, { root: soundsRoot, prefix: '/sounds/custom/', decorateReply: false });
  if (existsSync(frontendRoot)) {
    await app.register(fastifyStatic, { root: frontendRoot, prefix: '/' });
    app.setNotFoundHandler((request, reply) => {
      if (request.method === 'GET' && !request.url.startsWith('/api') && !request.url.startsWith('/ws')) return reply.sendFile('index.html');
      return reply.code(404).send({ error: 'Not found' });
    });
  }
}
