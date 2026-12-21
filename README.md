# 🏆 Real-Time Multiplayer Quiz Engine

A high-performance, full-stack multiplayer quiz platform built with **TypeScript**, focusing on real-time state synchronization, resilient WebSocket connections, and a reactive user interface.

## 🚀 Technical Overview

This project implements a **client-server architecture** using WebSockets for bidirectional communication. The server acts as the **Single Source of Truth**, managing game states, timers, and scoring, while the client focuses on delivering a smooth, event-driven UI.

### 🛠 Tech Stack

-   **Frontend:** React 18, TypeScript, Tailwind CSS, Vite.
-   **Backend:** Node.js, Express, Socket.io.
-   **Language:** TypeScript (Strict Mode) across the entire stack for type safety.
-   **State Management:** React Hooks (`useContext`, `useRef`, `useState`) and custom Hooks for WebSocket encapsulation.

---

## 🏗 System Architecture & Design Patterns

### 1. Real-Time Synchronization
The game uses a state-machine approach to synchronize all players in a room, and the **server owns the clock**. Each room is always in one of these phases (`Room.phase`):
`waiting` → `countdown` → `question` ⇄ `results` → (final scores, then the room is dissolved).

-   A question ends when **every player answered** or when its **15 s deadline** expires (server timer), whichever comes first. Clients never decide when a question or the game ends.
-   All deadlines are sent as server timestamps (`endsAt`) together with `serverTime`, so each client can compensate its clock offset and the countdowns stay in sync.
-   The correct answer is **never sent** with a question; it is revealed only in `question:results`, once the question is over.

### 2. Session & Socket Management
To prevent "ghost" players and stale sessions (a dropped connection is not resumed: the player leaves the room and the game is cancelled):
-   **User-to-Socket Mapping:** A `Map<string, string>` (`userSockets`) correlates persistent User IDs with volatile Socket IDs.
-   **Session Displacement:** Each account has one live session. When the same account connects from another device/tab, the server forcibly disconnects the old socket (the client receives `io server disconnect`) and removes its player from any room, so no ghost players or zombie rooms are left behind.
-   **One room per user:** A user can be in at most one room. `rooms:create` and `rooms:join` are rejected while the user is in another room, and joining the room you are already in is idempotent.
-   **Single-use rooms:** The creator joins their room automatically (so rooms are never empty). When a game finishes or is cancelled, the room is dissolved and every remaining player is taken out of it, so nobody stays in a dead room.
-   **Public room list:** The lobby only receives `RoomSummary` objects (`id`, `name`, `playersCount`, `maxPlayers`). Player data such as names, emails and ids is never broadcast. Room names are trimmed and capped at 30 characters, and at most 200 rooms can exist at once.

### 3. Resilience & Cleanup Logic
-   **Graceful Degradation:** Automatic game cancellation (`cancelGame`) if a player disconnects during an active session, notifying remaining participants.
-   **Memory Management:** Centralized `disconnect` handler ensures that empty rooms are purged and timers (`setTimeout`/`setInterval`) are cleared to prevent memory leaks.
-   **Single Game Owner:** Because the end of the game is decided by the server (and not reported by clients), there is no race between clients finishing the same game. Answers are validated server-side: the question must be the open one, the option must belong to it, and only the first answer of each player counts.

### 4. React Performance Patterns
-   **Stale Closure Mitigation:** Extensive use of `useRef` within socket listeners and timers to ensure the UI always interacts with the most recent state without triggering unnecessary re-renders.
-   **Handler Encapsulation:** Decoupled socket listeners into named handlers to allow precise cleanup using `socket.off(event, handler)`, preventing listener accumulation.

---

## 📡 WebSocket API (Custom Protocol)

All sockets are authenticated: the server only accepts a connection that carries a valid JWT cookie (issued by `POST /auth/google`) and derives the player identity from it (`socket.data.user`). Client payloads never contain user data, so a player cannot act on behalf of someone else.

### Client to Server (`ClientToServerEvents`)
| Event | Payload | Description |
| :--- | :--- | :--- |
| `rooms:create` | `name?: string` | Initializes a new room and joins the creator to it. |
| `rooms:join` | `{ roomId }` | Validates room capacity and joins the socket to the room. |
| `player:ready` | `roomId` | Flags player as ready; triggers game start if room is full. |
| `answer` | `{ answer, questionId }` | Submits an answer for server-side validation. |

### Server to Client (`ServerToClientEvents`)
| Event | Payload | Description |
| :--- | :--- | :--- |
| `rooms:list` | `RoomSummary[]` | Broadcasts joinable rooms (filtered by active status), without player data. |
| `rooms:created` | `RoomSummary` | Confirms the creation of the room to its creator. |
| `waiting` | `{ message, roomId }` | The player is now in the room, waiting for the game to start. |
| `rooms:error` | `{ message }` | A room action was rejected (full, already in a room, etc.). |
| `game:countdown` | `{ timeLeft, endsAt, serverTime }` | The game will start; `endsAt` is a server timestamp. |
| `game:start` | `{ roomId, total }` | The game started (questions are sent one by one). |
| `question:start` | `{ index, total, question, durationMs, endsAt, serverTime }` | Opens a question. `question` has no `answer` field. |
| `answerUpdate` | `{ player }` | A player answered (tells who, never what). |
| `question:results` | `{ questionId, correctAnswer, yourAnswer, scores }` | Question closed: reveals the correct answer and running scores. `yourAnswer` is `null` if the player did not answer in time. |
| `game:scores` | `ScoreData[]` | Sends final calculated scores after game completion. |
| `game:cancelled` | `{ message }` | The game was cancelled (e.g. a player left or disconnected). |

---

## 📊 Logic: Scoring Algorithm
The server calculates scores by iterating through the `questions` array and cross-referencing the `answers` record. This prevents client-side cheating, as the correct answer is only revealed/validated through server-side logic.

```typescript
// Example of Server-side Validation
room.questions.forEach(question => {
  const qAnswers = room.answers[question.id] || {};
  for (const playerId in qAnswers) {
    if (qAnswers[playerId] === question.answer) scores[playerId]++;
  }
});
```

---

## 🔧 Installation & Setup

1. **Clone the repository**
2. **Install dependencies:**
   ```bash
   npm install # in both /client and /server
   ```
3. **Environment Variables:**
   Create a `.env` in the server root with:
   ```env
   PORT=3000
   CLIENT_URL=http://localhost:5173
   ```
4. **Run Development:**
   ```bash
   npm run dev
   ```