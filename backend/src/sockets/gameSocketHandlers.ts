import { AppServer, AppSocket } from "./types";
import { getQuestions } from "../controllers/questionsController";
import { rooms } from ".";
import { calculateScores } from "./utils";

export function handleGameEvents(io: AppServer, socket: AppSocket) {
  socket.on("player:ready", async (roomId: string) => {
    if (typeof roomId !== "string") return;

    // Identity comes from the authenticated socket, never from the client payload
    const player = socket.data.user;
    const room = rooms[roomId];
    if (!room) {
      socket.emit("rooms:error", { message: "Room does not exist." });
      return;
    }

    if (room.isGameRunning) {
      socket.emit("rooms:error", { message: "Game already started." });
      return;
    }

    if (!room.players.find(p => p.id === player.id)) {
      socket.emit("rooms:error", { message: "You are not in this room." });
      return;
    }

    if (room.players.length === room.maxPlayers) {
      room.isGameRunning = true;

      const countdown = 5;
      io.to(roomId).emit("game:countdown", { timeLeft: countdown });

      room.questionTimer = setTimeout(async () => {
        try {
          const currentRoom = rooms[roomId];
          if (!currentRoom || currentRoom.players.length <= 1) {
            console.log("Game start aborted: Not enough players to start the quiz.");
            return; 
          }

          let questions = await getQuestions();
          if (!questions || questions.length === 0) {
            io.to(roomId).emit("rooms:error", { message: "No questions available." });
            return;
          }

          questions = questions.sort(() => Math.random() - 0.5).slice(0, 10);
          room.questions = questions;

          io.to(roomId).emit("game:start", { questions, roomId });
        } catch (err) {
          io.to(roomId).emit("rooms:error", { message: "Failed to start game." });
        }
      }, countdown * 1000);
    }
  });

  socket.on("answer", (data: { answer: string, questionId: number }) => {
    if (!data) return;

    // The answering player is always the authenticated user of this socket
    const player = socket.data.user;
    const roomId = [...socket.rooms].find(r => r !== socket.id);
    if (!roomId) return;

    const room = rooms[roomId];
    if (!room || !data.questionId) return;

    if (!room.answers[data.questionId]) {
      room.answers[data.questionId] = {};
    }

    room.answers[data.questionId][player.id] = data.answer;

    io.to(roomId).emit("answerUpdate", {
      player: player.name,
      answer: data.answer
    });

    const currentQuestionAnswers = room.answers[data.questionId];
    if (Object.keys(currentQuestionAnswers).length === room.players.length) {
      io.to(roomId).emit("allAnswered");
    }
  });

  socket.on("game:finished", (roomId: string) => {
    const room = rooms[roomId];
    if (!room || !room.isGameRunning) return; // we clean the rrom after the first scores emission, so its important to prevent multiple scores emissions

    const scores = calculateScores(room);
    io.to(roomId).emit("game:scores", { scores });

    // Optionally reset game state or keep room active
    room.isGameRunning = false;
    room.answers = {};
    room.questions = [];
  });
}