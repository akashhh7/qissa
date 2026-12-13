# Qissa

**Casual games, better together.** Qissa is a browser-based multiplayer games platform for playing quick games with friends—no account required.

## Play Qissa

### [Open Qissa](https://qissa-lbs5.onrender.com)

Choose a game, create a room, and invite a friend to join. Tic-Tac-Toe is the first playable game.

## Website preview

### Game library

Browse the available games and open a game's details before starting a match.

![Qissa game library homepage](docs/screenshots/qissa-home.png)

### Tic-Tac-Toe

Read the objective and rules, then create a room or join a friend's room.

![Qissa Tic-Tac-Toe details page](docs/screenshots/qissa-tic-tac-toe.png)

## How to play with a friend

1. Open [qissa-lbs5.onrender.com](https://qissa-lbs5.onrender.com) on both devices.
2. Select **Tic-Tac-Toe** to read the instructions.
3. One player selects **Create room**, enters a nickname, and shares the room code or invitation link.
4. The other player selects **Join room** (or opens the invitation link), enters the code and a nickname.
5. Both players select **I'm ready**. The room creator selects **Start game** when both players are connected and ready.
6. Take turns marking an empty square. The first player to make a row of three wins; a full board without a winning row is a draw.
7. During the match, send quick emoji reactions. After a match, either player can request a rematch.

## Current features

- Game library and game-specific instructions.
- Two-player rooms with room codes and shareable invitation links.
- Live lobby connection and ready states.
- Server-validated Tic-Tac-Toe turns, wins and draws.
- Live emoji reactions and rematch requests.
- No mandatory registration.

## Run locally

### Requirements

- Node.js 22 or newer
- npm

### Start development servers

```bash
npm install
cp .env.example .env
npm run dev
```

Open:

- Frontend: <http://localhost:5173>
- Backend health check: <http://localhost:3011/api/health>

The Vite development server proxies API and Socket.IO traffic to the backend.

### Build and test

```bash
npm test
npm run build
```

## Project structure

```text
apps/
  client/       React, TypeScript, Vite UI and routes
  server/       Express API, Socket.IO, rooms and game rules
packages/
  shared/       Shared TypeScript types
docs/
  screenshots/  README preview images
```

## Production deployment

Qissa is configured to run as one Render Web Service. The Express server serves the built frontend, REST API and Socket.IO from the same origin.

- Live site: <https://qissa-lbs5.onrender.com>
- Build command: `npm ci && npm run build`
- Start command: `npm start`
- Health check path: `/api/health`

Render provides the production `PORT` environment variable. The included `render.yaml` can be used to configure the service as a Blueprint.

## Architecture notes

- **Frontend:** React, TypeScript, Vite, Tailwind CSS and React Router.
- **Backend:** Node.js, Express and Socket.IO.
- **Game authority:** the server validates player actions and determines the Tic-Tac-Toe state.
- **Rooms:** held in memory for the MVP. Rooms are lost when the service restarts and are not shared across multiple server instances.
- **Database:** PostgreSQL is not required for the current version. Persistent room storage would be needed before relying on rooms across restarts or running multiple server instances.

## Changelog

- Added the live Qissa link and a quick-start guide for creating and joining a match.
- Added homepage and Tic-Tac-Toe details screenshots.
- Documented local development, tests, production deployment and the in-memory room limitation.
