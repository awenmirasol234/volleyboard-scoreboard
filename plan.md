## Volleyball Scoreboard — Updated Project Plan

### 1. Goal

Build a **LAN-only volleyball scoreboard web app**:

* **Laptop:** server + controller
* **TV:** scoreboard display
* Laptop provides the Wi-Fi hotspot
* TV connects directly to the laptop hotspot
* No internet required
* Real-time score updates through WebSocket

```text
Laptop
├── Wi-Fi Hotspot
├── Web Server
├── Controller
├── WebSocket
└── SQLite
       │
       └── Wi-Fi
             │
             ▼
            TV
        Scoreboard View
```

### 2. Predefined Teams

The system will have **4 seeded teams**.

Each team contains:

```text
Team
├── ID
├── Name
└── Logo
```

The four teams will be provided by you and included in the initial database/seed data.

Team selection when creating a match:

```text
Team A
[ Select Team ]

Team B
[ Select Team ]
```

Only the four seeded teams are initially available.

### 3. Controller — Laptop

The scorer controls the entire match from the laptop.

Features:

* Select two teams
* Start match
* Add point
* Remove point
* Undo last action
* Track current set
* Track sets won
* Serving indicator
* Timeout controls
* Swap team sides
* Automatically detect set winner
* Automatically detect match winner
* New match
* Rematch
* Reset match

The controller should prioritize **large, fast controls with minimal clicks**.

### 4. TV Display

The TV is **view-only**.

Displays:

* Team names
* Team logos
* Current score
* Sets won
* Current set
* Serving indicator
* Timeout indicator
* Match status
* Full-screen scoreboard

The TV does not need an account or controller interface.

### 5. Volleyball Rules

Default configuration:

```text
Sets 1–4: 25 points, win by 2
Set 5:     15 points, win by 2
Match:     Best of 5
```

The scoring engine automatically handles:

```text
Point
  ↓
Set completion
  ↓
Set winner
  ↓
Next set
  ↓
Match winner
```

### 6. Real-Time Updates

WebSocket keeps the TV synchronized with the controller.

```text
Controller
    │
    │ +1 point
    ▼
Backend
    │
    ├── SQLite
    │
    └── WebSocket
           │
           ▼
          TV
```

No page refresh is required.

### 7. Technology

| Component  | Technology           |
| ---------- | -------------------- |
| Frontend   | React + TypeScript   |
| Backend    | Node.js + Fastify    |
| Real-time  | WebSocket            |
| Database   | SQLite               |
| Styling    | Tailwind CSS         |
| Deployment | Native + Docker      |
| Network    | Laptop Wi-Fi Hotspot |

### 8. Project Structure

```text
volleyball_scoreboard/
├── frontend/
├── backend/
├── database/
│   ├── migrations/
│   └── seed/
│       ├── teams.ts
│       └── logos/
├── assets/
├── docs/
├── docker/
├── README.md
├── plan.md
└── docker-compose.yml
```

### 9. URLs

Laptop controller:

```text
http://localhost:3000/control
```

TV display:

```text
http://<laptop-ip>:3000/view
```

The application can display the correct TV URL/IP when started.

### 10. Development Phases

**Phase 1 — Foundation**

* Project setup
* Backend
* Frontend
* SQLite
* LAN server

**Phase 2 — Team Data**

* Team database
* Seed 4 teams
* Team logos
* Team selection

**Phase 3 — Match System**

* Match creation
* Match state
* Team assignment

**Phase 4 — Scoring Engine**

* Points
* Sets
* Volleyball rules
* Serving
* Timeouts
* Undo
* Match completion

**Phase 5 — Controller UI**

* Fast scoring controls
* Match controls
* Reset/rematch

**Phase 6 — TV Display**

* Large scoreboard
* Team logos
* Full-screen layout
* Real-time updates

**Phase 7 — Testing**

* Volleyball scoring tests
* WebSocket tests
* LAN testing
* TV browser testing
* Reconnection testing

**Phase 8 — Deployment**

* One-command startup
* Automatic LAN IP detection
* Simple operator instructions

### 11. Initial Data

The project will ship with:

```text
4 Teams
4 Team Logos
```
