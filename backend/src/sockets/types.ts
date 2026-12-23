import { Server, Socket } from "socket.io";
import { DefaultEventsMap } from "socket.io/dist/typed-events";
import { Player } from "../domain/player";
import { ClientToServerEvents, ServerToClientEvents } from "./events";

// Data attached to every authenticated socket by the auth middleware.
// The user comes from the verified JWT cookie, never from client payloads.
export interface SocketData {
  user: Player;
}

export type AppServer = Server<ClientToServerEvents, ServerToClientEvents, DefaultEventsMap, SocketData>;
export type AppSocket = Socket<ClientToServerEvents, ServerToClientEvents, DefaultEventsMap, SocketData>;