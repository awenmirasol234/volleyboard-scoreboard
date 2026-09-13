import type { FastifyInstance } from 'fastify';
import type { ScoreboardDb } from '../db/scoreboard-db.js';

type SoundParams = { soundId: string };
type SoundEnabledBody = { enabled?: unknown };

export function registerSoundRoutes(app: FastifyInstance, db: ScoreboardDb) {
  app.get('/api/sounds', async () => db.listSounds());

  app.post<{ Params: SoundParams }>('/api/sounds/:soundId', async (request, reply) => {
    try {
      const file = await request.file({ limits: { fileSize: 5 * 1024 * 1024 } });
      if (!file) return reply.code(400).send({ error: 'Sound file is required' });
      const data = await file.toBuffer();
      return db.uploadSound(request.params.soundId, file.filename, file.mimetype, data);
    } catch (error) {
      return reply.code(400).send({ error: error instanceof Error ? error.message : 'Unable to upload sound' });
    }
  });

  app.delete<{ Params: SoundParams }>('/api/sounds/:soundId', async (request, reply) => {
    try {
      return db.resetSound(request.params.soundId);
    } catch (error) {
      return reply.code(400).send({ error: error instanceof Error ? error.message : 'Unable to reset sound' });
    }
  });

  app.patch<{ Params: SoundParams; Body: SoundEnabledBody }>('/api/sounds/:soundId', async (request, reply) => {
    try {
      const body = request.body;
      if (typeof body?.enabled !== 'boolean') return reply.code(400).send({ error: 'enabled must be a boolean' });
      return db.setSoundEnabled(request.params.soundId, body.enabled);
    } catch (error) {
      return reply.code(400).send({ error: error instanceof Error ? error.message : 'Unable to update sound' });
    }
  });
}
