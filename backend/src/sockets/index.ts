import { Server } from "socket.io";
import { handleRoomEvents } from "./roomSocketHandlers";
import { handleGameEvents } from "./gameSocketHandlers";
import { Room } from "../domain/room";
import { handleSocketDisconnect } from "./utils";

export const rooms: Record<string, Room> = {};
export const userSockets = new Map<string, string>();

export function registerSocketHandlers(io: Server) {
  io.on("connection", (socket) => {
    console.log("Player connected:", socket.id);
    handleRoomEvents(io, socket);
    handleGameEvents(io, socket);
    handleSocketDisconnect(io, socket); 
  });
}
