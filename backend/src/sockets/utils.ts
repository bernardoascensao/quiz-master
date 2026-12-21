import { AppServer, AppSocket } from "./types";
import { userSockets, rooms, gameTimers } from ".";
import { Room } from "../domain/room";

export function handleSocketDisconnect(io: AppServer, socket: AppSocket) {
  socket.on("disconnect", () => {
    // Search for the userId associated with this socket
    let userIdToRemove: string | undefined;
    for (const [userId, sockId] of userSockets.entries()) {
      if (sockId === socket.id) {
        userIdToRemove = userId;
        break;
      }
    }

    if (!userIdToRemove) return;

    // Remove the socket from the userSockets sessions map
    userSockets.delete(userIdToRemove);

    // Search for the room this user was in
    for (const roomId in rooms) {
      const room = rooms[roomId];
      const playerIndex = room.players.findIndex(p => p.id === userIdToRemove);

      if (playerIndex > -1) {
        // If the game is running, cancel it for the others
        if (room.isGameRunning) {
          cancelGame(io, roomId, "A player disconnected, the game was cancelled.");
        }

        // Remove the player from the list
        room.players.splice(playerIndex, 1);

        // If the room is empty, delete it
        if (room.players.length === 0) {
          clearGameTimer(roomId);
          delete rooms[roomId];
        }

        // Since a player can only be in one room, we stop the loop here
        break; 
      }
    }

    // Notify the Lobby about the change (vacancy in the room or room deleted)
    broadcastRooms(io);
  });
}

export function clearGameTimer(roomId: string) {
  const timer = gameTimers.get(roomId);
  if (timer) {
    clearTimeout(timer);
    gameTimers.delete(roomId);
  }
}

// Puts the room back in its initial (not playing) state
export function resetGame(room: Room) {
  room.isGameRunning = false;
  room.phase = "waiting";
  room.currentQuestionIndex = 0;
  room.questions = [];
  room.answers = {};
}

export function cancelGame(io: AppServer, roomId: string, message: string) {
  const room = rooms[roomId];
  if (!room) return;

  clearGameTimer(roomId);
  resetGame(room);
  io.to(roomId).emit("game:cancelled", { message });
}

// The room where this socket's user is currently playing (null if none).
// Requires both the player list and the socket.io room membership to match.
export function findRunningRoomOfPlayer(socket: AppSocket, userId: string): Room | null {
  return Object.values(rooms).find(
    r => r.isGameRunning && r.players.some(p => p.id === userId) && socket.rooms.has(r.id)
  ) ?? null;
}

export function calculateScores(room: Room): { name: string, score: number, picture: string }[] {
  const scores: Record<string, number> = {};
  room.players.forEach(p => scores[p.id] = 0);

  room.questions.forEach(question => {
    const correct = question.answer;
    const qAnswers = room.answers[question.id] || {};

    for (const playerId in qAnswers) {
      if (qAnswers[playerId] === correct) {
        scores[playerId]++;
      }
    }
  });

  return room.players.map(player => ({
    name: player.name,
    score: scores[player.id],
    picture: player.picture
  }));
}

export function broadcastRooms(io: AppServer) {
  io.emit("rooms:list", getAvailableRooms());
}

export function getAvailableRooms(): Room[] {
  return Object.values(rooms).filter(r => !r.isGameRunning);
}