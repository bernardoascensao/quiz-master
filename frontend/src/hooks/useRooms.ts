import { useState } from "react";
import { Room } from "../types/room";

export function useRooms() {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [roomId, setRoomId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  return {
    rooms,
    roomId,
    error,
    creating,
    setRooms,
    setRoomId,
    setError,
    setCreating,
  };
}
