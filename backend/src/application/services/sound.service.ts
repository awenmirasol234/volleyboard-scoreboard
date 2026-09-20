import { existsSync, mkdirSync, unlinkSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { SOUND_EVENT_IDS, type SoundEffectConfig, type SoundId } from '@volley/shared';
import type { DatabaseSync } from 'node:sqlite';

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const MIME_EXTENSIONS: Record<string, string> = {
  'audio/mpeg': '.mp3',
  'audio/mp3': '.mp3',
  'audio/wav': '.wav',
  'audio/x-wav': '.wav',
  'audio/ogg': '.ogg',
};

const defaultUrl = (id: SoundId) => id === 'horn' ? '/sounds/buzzer_sound.mp3' : `/sounds/${id}.mp3`;
const isSoundId = (id: string): id is SoundId => SOUND_EVENT_IDS.includes(id as SoundId);

export class SoundService {
  constructor(private readonly db: DatabaseSync, readonly soundsRoot: string) {
    mkdirSync(soundsRoot, { recursive: true });
  }

  list(): SoundEffectConfig[] {
    const rows = this.db.prepare('SELECT * FROM sound_effects ORDER BY id').all() as Array<{ id: string; filename?: string; original_name?: string; mime_type?: string; size?: number; enabled: number }>;
    const byId = new Map(rows.map((row) => [row.id, row]));
    return SOUND_EVENT_IDS.map((id) => {
      const row = byId.get(id);
      const customFilename = row?.filename && existsSync(path.join(this.soundsRoot, row.filename)) ? row.filename : undefined;
      return {
        id,
        defaultUrl: defaultUrl(id),
        url: customFilename ? `/sounds/custom/${encodeURIComponent(customFilename)}` : defaultUrl(id),
        enabled: row ? Boolean(row.enabled) : true,
        ...(customFilename ? { originalName: row!.original_name, mimeType: row!.mime_type, size: row!.size } : {}),
      };
    });
  }

  upload(id: string, originalName: string, mimeType: string, data: Buffer): SoundEffectConfig[] {
    if (!isSoundId(id)) throw new Error('Unknown sound event');
    const extension = MIME_EXTENSIONS[mimeType.toLowerCase()];
    if (!extension) throw new Error('Only MP3, WAV, and OGG files are supported');
    if (data.length === 0 || data.length > MAX_FILE_SIZE) throw new Error('Sound file must be between 1 byte and 5 MB');
    const previous = this.db.prepare('SELECT filename FROM sound_effects WHERE id = ?').get(id) as { filename?: string } | undefined;
    if (previous?.filename) this.removeFile(previous.filename);
    const filename = `${id}-${randomUUID()}${extension}`;
    writeFileSync(path.join(this.soundsRoot, filename), data, { flag: 'wx' });
    this.db.prepare(`INSERT INTO sound_effects (id, filename, original_name, mime_type, size, enabled, updated_at)
      VALUES (?, ?, ?, ?, ?, 1, ?)
      ON CONFLICT(id) DO UPDATE SET filename = excluded.filename, original_name = excluded.original_name,
      mime_type = excluded.mime_type, size = excluded.size, enabled = 1, updated_at = excluded.updated_at`)
      .run(id, filename, originalName || filename, mimeType, data.length, new Date().toISOString());
    return this.list();
  }

  reset(id: string): SoundEffectConfig[] {
    if (!isSoundId(id)) throw new Error('Unknown sound event');
    const row = this.db.prepare('SELECT filename FROM sound_effects WHERE id = ?').get(id) as { filename?: string } | undefined;
    if (row?.filename) this.removeFile(row.filename);
    this.db.prepare('DELETE FROM sound_effects WHERE id = ?').run(id);
    return this.list();
  }

  setEnabled(id: string, enabled: boolean): SoundEffectConfig[] {
    if (!isSoundId(id)) throw new Error('Unknown sound event');
    const row = this.db.prepare('SELECT filename, original_name, mime_type, size FROM sound_effects WHERE id = ?').get(id) as { filename?: string; original_name?: string; mime_type?: string; size?: number } | undefined;
    this.db.prepare(`INSERT INTO sound_effects (id, filename, original_name, mime_type, size, enabled, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET enabled = excluded.enabled, updated_at = excluded.updated_at`)
      .run(id, row?.filename ?? null, row?.original_name ?? null, row?.mime_type ?? null, row?.size ?? null, enabled ? 1 : 0, new Date().toISOString());
    return this.list();
  }

  private removeFile(filename: string): void {
    const safePath = path.resolve(this.soundsRoot, filename);
    if (path.dirname(safePath) !== path.resolve(this.soundsRoot)) throw new Error('Invalid sound path');
    if (existsSync(safePath)) unlinkSync(safePath);
  }
}
