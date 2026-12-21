import { AppServer, AppSocket } from "./types";
import { rooms } from ".";
import { endQuestion, startCountdown } from "./gameFlow";
import { findRunningRoomOfPlayer } from "./utils";

export function handleGameEvents(io: AppServer, socket: AppSocket) {
  socket.on("player:ready", (roomId: string) => {
    if (typeof roomId !== "string") return;

    // Identity comes from the authenticated socket, never from the client payload
    const player = socket.data.user;
    const room = rooms[roomId];
    if (!room) {
      socket.emit("rooms:error", { message: "Room does not exist." });
      return;
    }

    if (!room.players.some(p => p.id === player.id)) {
      socket.emit("rooms:error", { message: "You are not in this room." });
      return;
    }

    // A second "ready" from a member while the game is already starting is harmless: ignore it
    if (room.isGameRunning) return;

    if (room.players.length === room.maxPlayers) {
      startCountdown(io, room);
    }
  });

  socket.on("answer", (data: { answer: string, questionId: number }) => {
    if (!data || typeof data.answer !== "string" || typeof data.questionId !== "number") return;

    // The answering player is always the authenticated user of this socket
    const player = socket.data.user;
    const room = findRunningRoomOfPlayer(socket, player.id);
    if (!room || room.phase !== "question") return;

    // Only the question that is currently open can be answered...
    const question = room.questions[room.currentQuestionIndex];
    if (!question || question.id !== data.questionId) return;

    // ...with one of its options...
    if (!question.options.includes(data.answer)) return;

    // ...and only once per player (the first answer is final)
    const questionAnswers = room.answers[question.id] ?? (room.answers[question.id] = {});
    if (questionAnswers[player.id] !== undefined) return;
    questionAnswers[player.id] = data.answer;

    // Tell the room WHO answered, never WHAT they answered
    io.to(room.id).emit("answerUpdate", { player: player.name });

    if (room.players.every(p => questionAnswers[p.id] !== undefined)) {
      endQuestion(io, room.id);
    }
  });
}