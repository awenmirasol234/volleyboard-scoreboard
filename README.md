# Sideline Volleyball Scoreboard

LAN-only volleyball scoreboard for a laptop controller and a view-only TV display.

## Run locally

```powershell
npm install
npm run dev
```

Open the controller at `http://localhost:5173/control`.

For the production-style single-port server:

```powershell
npm run build
npm start
```

The backend prints the controller and LAN display addresses when it starts. The controller also generates a dedicated read-only TV URL after a match is created.

## Docker

```powershell
docker compose up --build
```

The SQLite database is stored in `database/scoreboard.db` on the host.

## Controls

- `A`: add a point to the left team
- `L`: add a point to the right team
- `Shift+A` / `Shift+L`: remove the last point
- `Z`: undo
- `S`: swap displayed court sides

Rules are fixed to best-of-five volleyball: 25 points for sets 1–4, 15 points for set 5, win by two, and two timeouts per team per set.
