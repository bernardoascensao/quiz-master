import { AppServer, AppSocket } from "./types";
import { userSockets, rooms, gameTimers } from ".";
import { Room, RoomSummary } from "../domain/room";

export function handleSocketDisconnect(io: AppServer, socket: AppSocket) {
  socket.on("disconnect", () => {
    const userId = socket.data.user.id;

    // Forget the session only if this socket is still the registered one
    // (a newer connection of the same account may have replaced it already)
    if (userSockets.get(userId) === socket.id) {
      userSockets.delete(userId);
    }

    // A player is in at most one room, and only through their live socket
    const room = findRoomOfUser(userId);
    if (room) {
      removePlayerFromRoom(io, room, userId, "A player disconnected, the game was cancelled.");
    }
  });
}

// The room (if any) this user is currently a player of
export function findRoomOfUser(userId: string): Room | null {
  return Object.values(rooms).find(r => r.players.some(p => p.id === userId)) ?? null;
}

// Removes a player from a room keeping the room consistent:
// - a running game is cancelled for the others and the room is dissolved;
// - a lobby room is deleted when it becomes empty.
// Pass the player's socket when it is still connected so it also leaves the socket.io room.
export function removePlayerFromRoom(io: AppServer, room: Room, userId: string, cancelMessage: string, socket?: AppSocket) {
  // Leave first, so the leaving player does not receive the room's notifications
  socket?.leave(room.id);

  if (room.isGameRunning) {
    cancelGame(io, room.id, cancelMessage);
    return;
  }

  room.players = room.players.filter(p => p.id !== userId);
  if (room.players.length === 0) {
    delete rooms[room.id];
  }
  broadcastRooms(io);
}

export function clearGameTimer(roomId: string) {
  const timer = gameTimers.get(roomId);
  if (timer) {
    clearTimeout(timer);
    gameTimers.delete(roomId);
  }
}

// Removes a room and takes every remaining socket out of it.
// Rooms are single-use: once a game is cancelled or finished nobody stays behind in a dead room.
export function dissolveRoom(io: AppServer, roomId: string) {
  clearGameTimer(roomId);

  // Copy first: leaving modifies the adapter's set while we iterate
  for (const socketId of [...(io.sockets.adapter.rooms.get(roomId) ?? [])]) {
    io.sockets.sockets.get(socketId)?.leave(roomId);
  }

  delete rooms[roomId];
  broadcastRooms(io);
}

// Tells the room's players the game is over and dissolves the room
export function cancelGame(io: AppServer, roomId: string, message: string) {
  if (!rooms[roomId]) return;

  io.to(roomId).emit("game:cancelled", { message });
  dissolveRoom(io, roomId);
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

export function toRoomSummary(room: Room): RoomSummary {
  return {
    id: room.id,
    name: room.name,
    playersCount: room.players.length,
    maxPlayers: room.maxPlayers
  };
}

// Rooms shown in the lobby: only joinable ones, and only public data about them
export function getAvailableRooms(): RoomSummary[] {
  return Object.values(rooms).filter(r => !r.isGameRunning).map(toRoomSummary);
}