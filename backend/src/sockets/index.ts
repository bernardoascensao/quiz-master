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
    handleRoomEvents(io, socket);
    handleGameEvents(io, socket);
    handleSocketDisconnect(io, socket); 
  });
}
