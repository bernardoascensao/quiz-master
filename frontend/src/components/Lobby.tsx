import { FormEvent, useCallback, useEffect, useState } from "react";
import { useAuth } from "../hooks/useAuth";
import MultiplayerQuiz from "./MultiplayerQuiz";
import { useSocket } from "../hooks/useSocket";
import { useRooms } from "../hooks/useRooms";
import LobbyHeader from "./LobbyHeader";
import Banner from "./Banner";
import { RoomSummary } from "../types/room";

const MAX_ROOM_NAME_LENGTH = 30; // keep in sync with the server

export default function Lobby() {
  const { user, logout } = useAuth();
  const socket = useSocket();
  const {
    rooms,
    roomId,
    creating,
    error,
    notice,
    setRooms,
    setRoomId,
    setCreating,
    setError,
    setNotice,
  } = useRooms();

  const [roomName, setRoomName] = useState("");

  useEffect(() => {
    if (!socket) return;

    const handleRoomsList = (rooms: RoomSummary[]) => setRooms(rooms);
    const handleRoomCreated = () => setCreating(false);
    const handleRoomError = (payload: { message: string }) => {
      console.error(payload.message);
      setCreating(false);
      setError(payload.message);
    };
    // We are now inside a room: anything shown before is obsolete
    const handleWaiting = ({ roomId }: { roomId: string }) => {
      setRoomId(roomId);
      setError(null);
      setNotice(null);
    };
    // The server rejects sockets without a valid session: go back to the login page
    const handleConnectError = (err: Error) => {
      console.error("Socket connection failed:", err.message);
      if (err.message === "Unauthorized") {
        logout();
      } else {
        setError("Could not connect to the server.");
      }
    };
    // The server drops a player from their room when the connection is lost, so the UI must go back
    // to the lobby too. "io server disconnect" means the account was opened in another tab.
    const handleDisconnect = (reason: string) => {
      if (reason === "io client disconnect") return; // we closed it ourselves (e.g. unmounting)
      setRoomId(null);
      setCreating(false);
      setError(
        reason === "io server disconnect"
          ? "This account was opened somewhere else. Refresh this page to use it here."
          : "Connection lost. Reconnecting..."
      );
    };
    const handleConnect = () => setError(null);

    socket.on("rooms:list", handleRoomsList);
    socket.on("connect", handleConnect);
    socket.on("disconnect", handleDisconnect);
    socket.on("rooms:created", handleRoomCreated);
    socket.on("rooms:error", handleRoomError);
    socket.on("waiting", handleWaiting);
    socket.on("connect_error", handleConnectError);

    return () => {
      // this functions references must be the same as above to properly unregister
      socket.off("rooms:list", handleRoomsList);
      socket.off("connect", handleConnect);
      socket.off("disconnect", handleDisconnect);
      socket.off("rooms:created", handleRoomCreated);
      socket.off("rooms:error", handleRoomError);
      socket.off("waiting", handleWaiting);
      socket.off("connect_error", handleConnectError);
    };
  }, [socket, logout, setRooms, setRoomId, setCreating, setError, setNotice]);

  const handleCreate = (event: FormEvent) => {
    event.preventDefault(); // Enter in the input also creates the room
    if (!socket || creating) return;
    setError(null);
    setNotice(null);
    setCreating(true);
    socket.emit("rooms:create", roomName);
    setRoomName("");
  };

  const handleJoin = (roomId: string) => {
    if (!socket || !user) return;
    setError(null);
    setNotice(null);
    socket.emit("rooms:join", { roomId });
  };

  // Called when the player leaves a room; `message` explains why (e.g. the game was cancelled)
  const quitRoom = useCallback((message?: string) => {
    setRoomId(null);
    setNotice(message ?? null);
  }, [setRoomId, setNotice]);

  if (!user) {
    return <div className="text-center p-8">Loading user data...</div>;
  }

  if (roomId && socket) {
    return (
      <MultiplayerQuiz
        socket={socket}
        roomId={roomId}
        quitRoom={quitRoom}
      />
    );
  }

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col items-center p-6 pt-28">
      <LobbyHeader user={user} logout={logout} />

      {error && <Banner kind="error" onDismiss={() => setError(null)}>{error}</Banner>}
      {notice && <Banner kind="info" onDismiss={() => setNotice(null)}>{notice}</Banner>}

      <form onSubmit={handleCreate} className="w-full max-w-lg bg-white rounded-xl shadow p-4 mb-6">
        <h2 className="text-xl font-semibold mb-3">Create new room</h2>
        <div className="flex gap-2">
          <input
            aria-label="Room name"
            className="flex-1 border rounded px-3 py-2"
            placeholder="Room name (optional)"
            maxLength={MAX_ROOM_NAME_LENGTH}
            value={roomName}
            onChange={(e) => setRoomName(e.target.value)}
          />
          <button
            type="submit"
            disabled={creating}
            className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition disabled:opacity-50 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
          >
            {creating ? "Creating..." : "Create"}
          </button>
        </div>
      </form>

      <div className="w-full max-w-lg bg-white rounded-xl shadow p-4">

        <h2 className="text-xl font-semibold mb-3">Rooms available</h2>

        {rooms.length === 0 ? (
          <p className="text-gray-600">No rooms available. Create the first one!</p>
        ) : (
          <ul className="space-y-2">
            {rooms.map((room) => (
              <li
                key={room.id}
                className="flex items-center justify-between border rounded px-3 py-2"
              >
                <div>
                  <p className="font-medium">{room.name}</p>
                  <p className="text-sm text-gray-600">
                    {room.playersCount} / {room.maxPlayers} players
                  </p>
                </div>
                <button
                  disabled={room.playersCount >= room.maxPlayers}
                  onClick={() => handleJoin(room.id)}
                  aria-label={`Join ${room.name}`}
                  className="px-3 py-1 bg-green-700 text-white rounded hover:bg-green-800 transition disabled:opacity-50 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-800"
                >
                  Enter
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}