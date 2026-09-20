import { existsSync } from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';

const _repoRoot = existsSync(path.resolve(process.cwd(), 'frontend')) ? process.cwd() : path.resolve(process.cwd(), '..');

dotenv.config({ path: path.resolve(_repoRoot, '.env') });

export const port = Number(process.env.PORT ?? 3000);
export const host = process.env.HOST ?? '0.0.0.0';
export const repoRoot = _repoRoot;
export const frontendRoot = path.resolve(repoRoot, 'frontend', 'dist');
export const logosRoot = existsSync(path.resolve(repoRoot, 'frontend', 'public', 'logos'))
  ? path.resolve(repoRoot, 'frontend', 'public', 'logos')
  : path.resolve(repoRoot, 'frontend', 'dist', 'logos');
export const databasePath = process.env.DATABASE_PATH ?? path.resolve(repoRoot, 'database', 'scoreboard.db');
export const soundsRoot = path.resolve(path.dirname(databasePath), 'sounds');
