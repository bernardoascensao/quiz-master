# Real-Time Multiplayer Quiz Engine

A full-stack, two-player quiz game built with **TypeScript**, focused on real-time state synchronization over WebSockets, server-side game logic and a reactive user interface.

## Technical Overview

The project uses a **client-server architecture** with WebSockets for bidirectional communication. The server is the **single source of truth**: it manages rooms, timers, the correct answers and scoring, while the client renders what the server announces.

### Tech Stack

-   **Frontend:** React 19, TypeScript, Tailwind CSS 4, Vite 7.
-   **Backend:** Node.js, Express 5, Socket.io 4.
-   **Authentication:** Google Sign-In, with an application session stored in an `httpOnly` JWT cookie.
-   **Language:** TypeScript in strict mode on both sides. Socket events are typed on the server (`backend/src/sockets/events.ts`) and on the client (`frontend/src/types/socketEvents.ts`).
-   **State management:** React hooks (`useState`, `useEffect`, `useContext`) and small custom hooks for the socket, the auth context and the room state.

---

## System Architecture

### 1. Real-Time Synchronization
The server owns the clock. Each room is always in one of these phases (`Room.phase`):

`waiting` -> `countdown` -> `question` <-> `results` -> (final scores, then the room is dissolved)

-   A question ends when **every player answered** or when its **15 second deadline** expires (server timer), whichever comes first. Clients never decide when a question or the game ends.
-   All deadlines are sent as server timestamps (`endsAt`) together with `serverTime`, so each client can compensate its clock offset and the countdowns stay in sync.
-   The correct answer is **never sent** with a question. It is revealed only in `question:results`, once the question is over.
-   The options of every question are shuffled on the server at the start of each game, so the correct answer has no fixed position.

### 2. Session and Room Management
-   **One live session per account:** when the same account connects from another tab or device, the server disconnects the old socket (the old client receives `io server disconnect`) and removes its player from any room.
-   **One room per user:** `rooms:create` and `rooms:join` are rejected while the user is in another room. Joining the room you are already in is idempotent.
-   **Single-use rooms:** the creator joins their room automatically, so rooms are never empty. When a game finishes or is cancelled, the room is dissolved and nobody stays in a dead room.
-   **Public room list:** the lobby only receives `RoomSummary` objects (`id`, `name`, `playersCount`, `maxPlayers`). Names, emails and ids of players are never broadcast.
-   **Limits:** room names are trimmed and capped at 30 characters, and at most 200 rooms can exist at once.

### 3. Resilience and Cleanup
-   If a player leaves or disconnects during a game, the game is cancelled for the other player (`game:cancelled`) and all pending timers of the room are cleared.
-   A dropped connection is **not resumed**: the player leaves the room and the game is cancelled.
-   Answers are validated on the server: the game must be running, the question must be the one currently open, the option must belong to it, and only the first answer of each player counts.

### 4. Security
-   **Socket authentication:** a WebSocket connection is accepted only with a valid JWT cookie (issued by `POST /auth/google`). The player identity comes from it (`socket.data.user`). Client payloads never carry user data, so a player cannot act on behalf of someone else.
-   **HTTP:** `helmet` security headers, CORS restricted to `CLIENT_URL`, rate limiting on `POST /auth/google`, and the Google ID token is verified (audience and verified email).
-   **Secrets:** the server refuses to start if `JWT_SECRET` or `GOOGLE_CLIENT_ID` is missing. `.env` files are git-ignored (only `.env.example` is tracked).

---

## WebSocket API

### Client to Server (`ClientToServerEvents`)
| Event | Payload | Description |
| :--- | :--- | :--- |
| `rooms:create` | `name?: string` | Creates a room and joins the creator to it. |
| `rooms:join` | `{ roomId }` | Joins a room that is not full and not playing. |
| `rooms:leave` | `roomId` | Leaves the room. Leaving during a game cancels it. |
| `player:ready` | `roomId` | Starts the countdown when the room is full. |
| `answer` | `{ answer, questionId }` | Submits an answer for server-side validation. |

### Server to Client (`ServerToClientEvents`)
| Event | Payload | Description |
| :--- | :--- | :--- |
| `rooms:list` | `RoomSummary[]` | Joinable rooms, without player data. |
| `rooms:created` | `RoomSummary` | Confirms the creation of the room to its creator. |
| `waiting` | `{ message, roomId }` | The player is now in the room, waiting for the game to start. |
| `rooms:error` | `{ message }` | A room action was rejected (full, already in a room, etc.). |
| `game:countdown` | `{ timeLeft, endsAt, serverTime }` | The game will start; `endsAt` is a server timestamp. |
| `game:start` | `{ roomId, total }` | The game started (questions are sent one by one). |
| `question:start` | `{ index, total, question, durationMs, endsAt, serverTime }` | Opens a question. `question` has no `answer` field. |
| `answerUpdate` | `{ player }` | A player answered (tells who, never what). |
| `question:results` | `{ questionId, correctAnswer, yourAnswer, scores }` | Question closed: reveals the correct answer and the running scores. `yourAnswer` is `null` if the player did not answer in time. |
| `game:scores` | `{ scores }` | Final scores after the last question. |
| `game:cancelled` | `{ message }` | The game was cancelled (a player left or disconnected). |

### HTTP endpoints
| Endpoint | Description |
| :--- | :--- |
| `POST /auth/google` | Verifies a Google ID token and sets the session cookie. |
| `GET /auth/check` | Returns the current session user, or `401`. |
| `POST /auth/logout` | Clears the session cookie. |

---

## Scoring
The server calculates scores by iterating through the room's questions and comparing each recorded answer with the correct one. Clients never take part in this calculation.

```typescript
room.questions.forEach(question => {
  const qAnswers = room.answers[question.id] || {};
  for (const playerId in qAnswers) {
    if (qAnswers[playerId] === question.answer) scores[playerId]++;
  }
});
```

---

## Questions
Questions live in `backend/src/data/questions.json`:

```json
{ "id": 1, "question": "Qual é a capital de Portugal?", "options": ["Lisboa", "Porto", "Faro", "Braga"], "answer": "Lisboa" }
```

-   The file is validated when it is loaded: ids and question texts must be unique, there must be 2 to 6 distinct options, and `answer` must be one of them. Invalid questions are skipped and reported in the server log.
-   The file is reloaded automatically when it changes. If the new content is invalid, the previous questions stay in use.
-   The order of the options in the file does not matter, since they are shuffled in every game.
-   Each game uses 10 random questions.

---

## Installation and Setup

Requirements: Node.js 20 or later.

1. **Create a Google OAuth client** (Google Cloud Console, "APIs and Services", "Credentials", "OAuth client ID", type "Web application") and add `http://localhost:5173` to the authorized JavaScript origins.
2. **Backend** (`backend/`):
   ```bash
   cd backend
   npm install
   cp .env.example .env   # then fill in GOOGLE_CLIENT_ID and JWT_SECRET
   npm run dev            # or: npm start
   ```
   | Variable | Description |
   | :--- | :--- |
   | `GOOGLE_CLIENT_ID` | OAuth client ID (required). |
   | `JWT_SECRET` | Secret used to sign sessions (required). Generate one with `node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"`. |
   | `CLIENT_URL` | Origin of the frontend allowed by CORS. Default `http://localhost:5173`. |
   | `PORT` | Server port. Default `5000`. |
   | `MODE` | Set to `production` to send the session cookie over HTTPS only. |
3. **Frontend** (`frontend/`):
   ```bash
   cd frontend
   npm install
   cp .env.example .env   # then fill in VITE_GOOGLE_CLIENT_ID
   npm run dev
   ```
   | Variable | Description |
   | :--- | :--- |
   | `VITE_GOOGLE_CLIENT_ID` | The same OAuth client ID (required). |
   | `VITE_API_URL` | Backend URL. Default `http://localhost:5000`. |
4. Open `http://localhost:5173` in two different browsers (or one normal and one private window, since a second tab of the same account replaces the first one) and sign in with two different Google accounts to play.

Useful scripts: `npm run typecheck` (backend), `npm run build` and `npm run lint` (frontend).

---

## Project Structure

```
backend/src
  config/        environment, Express and Socket.io setup
  controllers/   question loading and validation
  data/          questions.json
  domain/        Room, Player and Question types
  middlewares/   socket authentication
  routes/        HTTP auth routes
  sockets/       typed events, room handlers, game flow and helpers
frontend/src
  components/    Lobby, MultiplayerQuiz, ResultsChart, LoginPage, ...
  context/       authentication provider
  hooks/         useAuth, useSocket, useRooms
  types/         shared UI and socket event types
```

---

## Known Limitations
-   Game state is kept in memory, so the server runs as a single instance and a restart ends all games.
-   There is no reconnection to a running game.
-   Sessions are not revocable before they expire (7 days). Logging out only clears the cookie.
-   Rooms are limited to two players.
-   The repository has no automated tests yet.