import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { TEAM_SEED } from '@volley/shared';

export function createDatabase(filePath: string): DatabaseSync {
  if (filePath !== ':memory:') mkdirSync(path.dirname(filePath), { recursive: true });
  const db = new DatabaseSync(filePath);
  db.exec('PRAGMA journal_mode = WAL');
  db.exec(`
      CREATE TABLE IF NOT EXISTS teams (id TEXT PRIMARY KEY, name TEXT NOT NULL, logo TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS matches (
        id TEXT PRIMARY KEY,
        team_a_id TEXT NOT NULL,
        team_b_id TEXT NOT NULL,
        state_json TEXT NOT NULL,
        undo_json TEXT NOT NULL,
        created_at TEXT NOT NULL,
        completed_at TEXT
      );
      CREATE TABLE IF NOT EXISTS match_events (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        match_id TEXT NOT NULL,
        action_type TEXT NOT NULL,
        payload_json TEXT NOT NULL,
        created_at TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS sound_effects (
        id TEXT PRIMARY KEY,
        filename TEXT,
        original_name TEXT,
        mime_type TEXT,
        size INTEGER,
        enabled INTEGER NOT NULL DEFAULT 1,
        updated_at TEXT NOT NULL
      );
    `);
  const upsert = db.prepare('INSERT INTO teams (id, name, logo) VALUES (@id, @name, @logo) ON CONFLICT(id) DO UPDATE SET name = excluded.name, logo = excluded.logo');
  TEAM_SEED.forEach((team) => upsert.run({ id: team.id, name: team.name, logo: team.logo }));
  db.exec(`UPDATE teams SET logo = '/logos/teams/' || substr(logo, 8) WHERE logo LIKE '/logos/%.png' AND logo NOT LIKE '/logos/%/%'`);
  return db;
}
