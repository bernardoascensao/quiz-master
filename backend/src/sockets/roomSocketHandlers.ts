import { Server, Socket } from "socket.io";
import crypto from "crypto";
import { Room } from "../domain/room";
import { Player } from "../domain/player";
import { rooms, userSockets } from ".";
import { broadcastRooms, getAvailableRooms } from "./utils";

export function getRooms() {
  return rooms;
}

export function handleRoomEvents(io: Server, socket: Socket) {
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
      questions: [],
      answers: {}
    };

    rooms[id] = room;

    broadcastRooms(io);
    socket.emit("rooms:created", room);
  });

  socket.on("rooms:join", (data: { roomId: string; user: Player }) => {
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
    const oldSocketId = userSockets.get(data.user.id);
    if (oldSocketId && oldSocketId !== socket.id) {
      console.log(`Disconnecting old socket for user ${data.user.id}: ${oldSocketId}`);
      io.sockets.sockets.get(oldSocketId)?.disconnect(true);
    }

    // Save the new socket id for the new session
    userSockets.set(data.user.id, socket.id);

    // Delete the player with the old session and add the new one
    room.players = room.players.filter(p => p.id !== data.user.id);

    room.players.push({
      id: data.user.id,
      name: data.user.name,
      email: data.user.email,
      picture: data.user.picture
    });

    socket.join(data.roomId);

    io.to(data.roomId).emit("waiting", {
      message: "Waiting for another player...",
      roomId: data.roomId
    });

    broadcastRooms(io);
  });

  socket.on("rooms:leave", (roomId: string, userId: string) => {
    const room = rooms[roomId];
    if (!room) return;

    socket.leave(roomId);
    room.players = room.players.filter(p => p.id !== userId);

    if (room.players.length === 0) {
      delete rooms[roomId];
    }

    broadcastRooms(io);
  });
}