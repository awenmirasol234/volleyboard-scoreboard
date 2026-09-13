import type { ScoreboardDb } from '../db.js';

export function registerSoundRoutes(app: any, db: ScoreboardDb) {
  app.get('/api/sounds', async () => db.listSounds());

  app.post('/api/sounds/:soundId', async (request: any, reply: any) => {
    try {
      const file = await request.file({ limits: { fileSize: 5 * 1024 * 1024 } });
      if (!file) return reply.code(400).send({ error: 'Sound file is required' });
      const data = await file.toBuffer();
      return db.uploadSound(request.params.soundId, file.filename, file.mimetype, data);
    } catch (error) {
      return reply.code(400).send({ error: error instanceof Error ? error.message : 'Unable to upload sound' });
    }
  });

  app.delete('/api/sounds/:soundId', async (request: any, reply: any) => {
    try {
      return db.resetSound(request.params.soundId);
    } catch (error) {
      return reply.code(400).send({ error: error instanceof Error ? error.message : 'Unable to reset sound' });
    }
  });

  app.patch('/api/sounds/:soundId', async (request: any, reply: any) => {
    try {
      const body = request.body as { enabled?: unknown };
      if (typeof body?.enabled !== 'boolean') return reply.code(400).send({ error: 'enabled must be a boolean' });
      return db.setSoundEnabled(request.params.soundId, body.enabled);
    } catch (error) {
      return reply.code(400).send({ error: error instanceof Error ? error.message : 'Unable to update sound' });
    }
  });
}
