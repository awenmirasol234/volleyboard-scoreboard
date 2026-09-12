# Database

This directory holds the runtime SQLite database file.

- **File:** `scoreboard.db` (plus `-shm`/`-wal` journal files) is created at runtime by `backend/src/db.ts` via `mkdirSync(..., { recursive: true })`.
- **Git ignored:** `**/database/*.db`, `**/database/*.db-shm`, `**/database/*.db-wal` are ignored per `.gitignore`. Do not commit database files.
- **Tracked:** `.gitkeep` keeps the directory in git; `README.md` documents usage.
- **Docker:** `docker-compose.yml` mounts `./database:/app/database` so the DB persists across container restarts. No change to compose volume is required.

Remove `scoreboard.db` to reset local data; it will be recreated on next backend start with seeded teams.
