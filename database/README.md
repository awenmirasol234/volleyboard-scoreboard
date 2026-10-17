# Database

This directory holds the runtime SQLite database and server-managed custom sound files.

- **File:** `scoreboard.db` (plus `-shm`/`-wal` journal files) is created at runtime by `backend/src/infrastructure/database/connection.ts` via `mkdirSync(..., { recursive: true })`.
- **Git ignored:** `**/database/*.db`, `**/database/*.db-shm`, `**/database/*.db-wal` are ignored per `.gitignore`. Do not commit database files.
- **Tracked:** `.gitkeep` keeps the directory in git; `README.md` documents usage.
- **Docker:** `docker-compose.yml` mounts `./database:/app/database` so the DB persists across container restarts. No change to compose volume is required.
- **Custom sounds:** `sounds/` is created automatically beside the database. Uploaded files use server-generated names and are referenced by the `sound_effects` SQLite table. Keep this directory with the database when moving or backing up an event.
- **Sound reset:** resetting a sound from the controller removes its custom file and returns that event to the built-in `/sounds/<sound-id>.mp3` default.

Remove `scoreboard.db` to reset local data; it will be recreated on next backend start with seeded teams.
