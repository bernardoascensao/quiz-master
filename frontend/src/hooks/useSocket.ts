import { useEffect, useState } from "react";
import { io, Socket } from "socket.io-client";
import { API_URL } from "../config";
import { ServerToClientEvents, ClientToServerEvents } from "../types/socketEvents";

export function useSocket() {
  const [socket, setSocket] = useState<Socket<ServerToClientEvents, ClientToServerEvents> | null>(null);

  useEffect(() => {
    const s = io(API_URL, { withCredentials: true });
    setSocket(s);

    return () => {
      s.disconnect();
    };
  }, []);

  return socket;
}