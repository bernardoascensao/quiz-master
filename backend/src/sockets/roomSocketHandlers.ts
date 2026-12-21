import { AppServer, AppSocket } from "./types";
import crypto from "crypto";
import { Room } from "../domain/room";
import { rooms } from ".";
import { broadcastRooms, getAvailableRooms, findRoomOfUser, removePlayerFromRoom, toRoomSummary } from "./utils";

const MAX_ROOMS = 200;
const MAX_ROOM_NAME_LENGTH = 30;

export function getRooms() {
  return rooms;
}

// Adds the socket's (authenticated) user to the room and tells everybody in it
function joinRoom(io: AppServer, socket: AppSocket, room: Room) {
  const user = socket.data.user;

  room.players.push({
    id: user.id,
    name: user.name,
    email: user.email,
    picture: user.picture
  });

  socket.join(room.id);

  io.to(room.id).emit("waiting", {
    message: "Waiting for another player...",
    roomId: room.id
  });

  broadcastRooms(io);
}

export function handleRoomEvents(io: AppServer, socket: AppSocket) {
  // Send the list of available rooms to the newly connected player
  socket.emit("rooms:list", getAvailableRooms());

  socket.on("rooms:create", (name?: unknown) => {
    const user = socket.data.user;

    if (findRoomOfUser(user.id)) {
      socket.emit("rooms:error", { message: "Leave your current room first." });
      return;
    }

    if (Object.keys(rooms).length >= MAX_ROOMS) {
      socket.emit("rooms:error", { message: "Too many rooms right now. Try again later." });
      return;
    }

    let id = crypto.randomBytes(3).toString("hex");
    while (rooms[id]) id = crypto.randomBytes(3).toString("hex");

    // Names are user input: collapse whitespace and cap the length
    const cleanName = typeof name === "string"
      ? name.replace(/\s+/g, " ").trim().slice(0, MAX_ROOM_NAME_LENGTH)
      : "";

    const room: Room = {
      id,
      name: cleanName || `Room ${id.toUpperCase()}`,
      players: [],
      maxPlayers: 2,
      isGameRunning: false,
      phase: "waiting",
      currentQuestionIndex: 0,
      questions: [],
      answers: {}
    };

    rooms[id] = room;
    socket.emit("rooms:created", toRoomSummary(room));

    // The creator joins right away, so a room is never left empty
    joinRoom(io, socket, room);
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

    const currentRoom = findRoomOfUser(user.id);
    if (currentRoom) {
      if (currentRoom.id === room.id) {
        // Already inside this room: joining again is harmless and never duplicates the player
        socket.join(room.id);
        socket.emit("waiting", { message: "Waiting for another player...", roomId: room.id });
      } else {
        socket.emit("rooms:error", { message: "Leave your current room first." });
      }
      return;
    }

    if (room.players.length >= room.maxPlayers) {
      socket.emit("rooms:error", { message: "Room is full." });
      return;
    }

    joinRoom(io, socket, room);
  });

  socket.on("rooms:leave", (roomId: string) => {
    if (typeof roomId !== "string") return;

    // A socket can only remove ITSELF from a room (id taken from the verified session)
    const userId = socket.data.user.id;
    const room = rooms[roomId];
    if (!room || !room.players.some(p => p.id === userId)) return;

    removePlayerFromRoom(io, room, userId, "A player left, the game was cancelled.", socket);
  });
}