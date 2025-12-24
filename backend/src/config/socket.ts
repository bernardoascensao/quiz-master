import { Server } from "socket.io";
import { Server as HttpServer } from "http";
import { registerSocketHandlers } from "../sockets";

export function initSocket(server: HttpServer) {
  const io = new Server(server, {
    cors: {
      origin: "http://localhost:5173",
      methods: ["GET", "POST"],
      credentials: true
    }
  });

  registerSocketHandlers(io);
}
