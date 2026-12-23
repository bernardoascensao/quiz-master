import { AppServer } from "./types";
import { rooms, gameTimers } from ".";
import { getQuestions } from "../controllers/questionsController";
import { Question, PublicQuestion } from "../domain/question";
import { Room } from "../domain/room";
import { broadcastRooms, calculateScores, cancelGame, clearGameTimer, dissolveRoom } from "./utils";

// The server owns the game clock: clients only render what they are told.
export const COUNTDOWN_MS = 5000;
export const QUESTION_MS = 15000;
export const RESULTS_MS = 2000;
export const QUESTIONS_PER_GAME = 10;

// Replaces any pending timer of the room with a new one
function schedule(roomId: string, ms: number, fn: () => void) {
  clearGameTimer(roomId);
  gameTimers.set(roomId, setTimeout(() => {
    gameTimers.delete(roomId);
    fn();
  }, ms));
}

// Unbiased Fisher-Yates shuffle on a COPY (the shared questions cache is never mutated)
function shuffled<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function toPublicQuestion({ id, question, options }: Question): PublicQuestion {
  return { id, question, options };
}

export function startCountdown(io: AppServer, room: Room) {
  room.isGameRunning = true;
  room.phase = "countdown";

  io.to(room.id).emit("game:countdown", {
    timeLeft: COUNTDOWN_MS / 1000,
    endsAt: Date.now() + COUNTDOWN_MS,
    serverTime: Date.now()
  });
  broadcastRooms(io); // the room is no longer joinable

  schedule(room.id, COUNTDOWN_MS, () => { void startGame(io, room.id); });
}

async function startGame(io: AppServer, roomId: string) {
  const room = rooms[roomId];
  if (!room || !room.isGameRunning) return;

  if (room.players.length < room.maxPlayers) {
    cancelGame(io, roomId, "Not enough players to start the game.");
    return;
  }

  try {
    const allQuestions = await getQuestions();
    if (!allQuestions || allQuestions.length === 0) {
      cancelGame(io, roomId, "No questions available.");
      return;
    }

    // The room may have been cancelled or deleted while we were loading
    if (rooms[roomId] !== room || !room.isGameRunning) return;

    // Random questions, and random option order too, so the correct answer has no fixed position
    room.questions = shuffled(allQuestions)
      .slice(0, QUESTIONS_PER_GAME)
      .map(q => ({ ...q, options: shuffled(q.options) }));
    room.answers = {};

    io.to(roomId).emit("game:start", { roomId, total: room.questions.length });
    startQuestion(io, room, 0);
  } catch (err) {
    console.error("Failed to start game:", err);
    cancelGame(io, roomId, "Failed to start game.");
  }
}

function startQuestion(io: AppServer, room: Room, index: number) {
  room.phase = "question";
  room.currentQuestionIndex = index;

  io.to(room.id).emit("question:start", {
    index,
    total: room.questions.length,
    question: toPublicQuestion(room.questions[index]),
    durationMs: QUESTION_MS,
    endsAt: Date.now() + QUESTION_MS,
    serverTime: Date.now()
  });

  // Unanswered questions end by timeout, no matter what the clients do
  schedule(room.id, QUESTION_MS, () => endQuestion(io, room.id));
}

// Ends the current question (timeout or everybody answered), reveals the correct
// answer and schedules the next question or the end of the game.
export function endQuestion(io: AppServer, roomId: string) {
  const room = rooms[roomId];
  if (!room || room.phase !== "question") return;

  const question = room.questions[room.currentQuestionIndex];
  const answers = room.answers[question.id] ?? {};
  const scores = calculateScores(room); // only answered questions count, so this is the running score
  room.phase = "results";

  // Each player also gets their own answer (null = did not answer in time)
  for (const socketId of io.sockets.adapter.rooms.get(roomId) ?? []) {
    const playerSocket = io.sockets.sockets.get(socketId);
    if (!playerSocket) continue;
    playerSocket.emit("question:results", {
      questionId: question.id,
      correctAnswer: question.answer,
      yourAnswer: answers[playerSocket.data.user.id] ?? null,
      scores
    });
  }

  schedule(roomId, RESULTS_MS, () => {
    if (room.currentQuestionIndex < room.questions.length - 1) {
      startQuestion(io, room, room.currentQuestionIndex + 1);
    } else {
      finishGame(io, room);
    }
  });
}

function finishGame(io: AppServer, room: Room) {
  io.to(room.id).emit("game:scores", { scores: calculateScores(room) });
  dissolveRoom(io, room.id); // rooms are single-use
}