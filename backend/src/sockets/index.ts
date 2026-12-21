import { AppServer } from "./types";
import { handleRoomEvents } from "./roomSocketHandlers";
import { handleGameEvents } from "./gameSocketHandlers";
import { Room } from "../domain/room";
import { handleSocketDisconnect } from "./utils";

export const rooms: Record<string, Room> = {};
export const userSockets = new Map<string, string>();
// One pending timer per room (countdown, question or results delay).
// Kept outside Room so timers are never serialized when rooms are sent to clients.
export const gameTimers = new Map<string, NodeJS.Timeout>();

export function registerSocketHandlers(io: AppServer) {
  io.on("connection", (socket) => {
    console.log("Player connected:", socket.id);

    // One live session per account: a new connection replaces the previous one.
    // The old socket's disconnect handler removes its player from any room, and that
    // happens right here, before the new socket can emit anything.
    const userId = socket.data.user.id;
    const previousSocketId = userSockets.get(userId);
    userSockets.set(userId, socket.id);
    if (previousSocketId && previousSocketId !== socket.id) {
      io.sockets.sockets.get(previousSocketId)?.disconnect(true);
    }

    handleRoomEvents(io, socket);
    handleGameEvents(io, socket);
    handleSocketDisconnect(io, socket); 
  });
}