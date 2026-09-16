import type { FastifyReply } from 'fastify';

export function sendControllerError(reply: FastifyReply, error: unknown, fallback: string, statusCode = 400) {
  return reply.code(statusCode).send({ error: error instanceof Error ? error.message : fallback });
}
