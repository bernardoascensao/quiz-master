import { useState } from "react";
import { RoomSummary } from "../types/room";

export function useRooms() {
  const [rooms, setRooms] = useState<RoomSummary[]>([]);
  const [roomId, setRoomId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);   // something went wrong (dismissible)
  const [notice, setNotice] = useState<string | null>(null); // information, e.g. why a game ended
  const [creating, setCreating] = useState(false);

  return {
    rooms,
    roomId,
    error,
    notice,
    creating,
    setRooms,
    setRoomId,
    setError,
    setNotice,
    setCreating,
  };
}