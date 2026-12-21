import { Server } from "socket.io";
import { socketAuth } from "../middlewares/socketAuth";
import { AppServer } from "../sockets/types";
import { Server as HttpServer } from "http";
import { registerSocketHandlers } from "../sockets";

export function initSocket(server: HttpServer) {
  const io: AppServer = new Server(server, {
    cors: {
      origin: "http://localhost:5173",
      methods: ["GET", "POST"],
      credentials: true
    }
  });

  // Reject unauthenticated connections before any handler is registered
  io.use(socketAuth);

  registerSocketHandlers(io);
}