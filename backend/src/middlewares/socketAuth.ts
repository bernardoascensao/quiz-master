import jwt from "jsonwebtoken";
import { parse } from "cookie";
import { AppSocket } from "../sockets/types";
import { env } from "../config/env";

// Socket.io middleware: only sockets that carry a valid JWT cookie are allowed to connect.
// The authenticated user is stored in socket.data.user and is the ONLY source of
// player identity on the server (client-sent ids/names are ignored).
export function socketAuth(socket: AppSocket, next: (err?: Error) => void) {
  try {
    const cookies = parse(socket.handshake.headers.cookie ?? "");
    const token = cookies.token;
    if (!token) return next(new Error("Unauthorized"));

    const decoded = jwt.verify(token, env.JWT_SECRET, { algorithms: ["HS256"] });
    if (typeof decoded === "string" || typeof decoded.sub !== "string") {
      return next(new Error("Unauthorized"));
    }

    socket.data.user = {
      id: decoded.sub,
      name: decoded.name ?? decoded.email ?? "Player",
      email: decoded.email ?? "",
      picture: decoded.picture ?? "",
    };
    next();
  } catch {
    // Invalid signature, expired token, malformed cookie, etc.
    next(new Error("Unauthorized"));
  }
}