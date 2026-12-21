import { AppServer, AppSocket } from "./types";
import crypto from "crypto";
import { Room } from "../domain/room";
import { rooms, userSockets } from ".";
import { broadcastRooms, getAvailableRooms, cancelGame, clearGameTimer } from "./utils";

export function getRooms() {
  return rooms;
}

export function handleRoomEvents(io: AppServer, socket: AppSocket) {
  // Send the list of available rooms to the newly connected player
  socket.emit("rooms:list", getAvailableRooms());

  socket.on("rooms:create", (name?: string) => {
    const id = crypto.randomBytes(3).toString("hex");
    const room: Room = {
      id,
      name: name || `Room ${id.toUpperCase()}`,
      players: [],
      maxPlayers: 2,
      isGameRunning: false,
      phase: "waiting",
      currentQuestionIndex: 0,
      questions: [],
      answers: {}
    };

    rooms[id] = room;

    broadcastRooms(io);
    socket.emit("rooms:created", room);
  });

  socket.on("rooms:join", (data: { roomId: string }) => {
    if (!data || typeof data.roomId !== "string") return;

    // Identity comes from the authenticated socket, never from the client payload
    const user = socket.data.user;
    const room = rooms[data.roomId];

    if (!room) {
      socket.emit("rooms:error", { message: "Room does not exist." });
      return;
    }

    if (room.isGameRunning) {
      socket.emit("rooms:error", { message: "Game already started." });
      return;
    }

    if (room.players.length >= room.maxPlayers) {
      socket.emit("rooms:error", { message: "Room is full." });
      return;
    }

    // If the user already has a session, disconnect it
    const oldSocketId = userSockets.get(user.id);
    if (oldSocketId && oldSocketId !== socket.id) {
      console.log(`Disconnecting old socket for user ${user.id}: ${oldSocketId}`);
      io.sockets.sockets.get(oldSocketId)?.disconnect(true);
    }

    // Save the new socket id for the new session
    userSockets.set(user.id, socket.id);

    // Delete the player with the old session and add the new one
    room.players = room.players.filter(p => p.id !== user.id);

    room.players.push({
      id: user.id,
      name: user.name,
      email: user.email,
      picture: user.picture
    });

    socket.join(data.roomId);

    io.to(data.roomId).emit("waiting", {
      message: "Waiting for another player...",
      roomId: data.roomId
    });

    broadcastRooms(io);
  });

  socket.on("rooms:leave", (roomId: string) => {
    if (typeof roomId !== "string") return;

    // A socket can only remove ITSELF from a room (id taken from the verified session)
    const userId = socket.data.user.id;
    const room = rooms[roomId];
    if (!room || !room.players.some(p => p.id === userId)) return;

    socket.leave(roomId);
    room.players = room.players.filter(p => p.id !== userId);

    // A running game cannot continue with a missing player
    if (room.isGameRunning) {
      cancelGame(io, roomId, "A player left, the game was cancelled.");
    }

    if (room.players.length === 0) {
      clearGameTimer(roomId);
      delete rooms[roomId];
    }

    broadcastRooms(io);
  });
}