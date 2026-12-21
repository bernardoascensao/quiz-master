import { useEffect, useState } from "react";
import { useAuth } from "../context/authContext";
import MultiplayerQuiz from "./MultiplayerQuiz";
import { useSocket } from "../hooks/useSocket";
import { useRooms } from "../hooks/useRooms";
import LobbyHeader from "./LobbyHeader";
import { Room } from "../types/room";

export default function Lobby() {
  const { user, logout } = useAuth();
  const socket = useSocket();
  const {
    rooms,
    roomId,
    creating,
    error,
    setRooms,
    setRoomId,
    setCreating,
    setError,
  } = useRooms();
  
  const [roomName, setRoomName] = useState("");

  useEffect(() => {
    if (!socket) return;

    const handleRoomsList = (rooms: Room[]) => setRooms(rooms);
    const handleRoomCreated = () => setCreating(false);
    const handleRoomError = (payload: { message: string }) => { console.error(payload.message); setError(payload.message) };
    const handleWaiting = ({ roomId }: { roomId: string }) => setRoomId(roomId);
    // The server rejects sockets without a valid session: go back to the login page
    const handleConnectError = (err: Error) => {
      console.error("Socket connection failed:", err.message);
      if (err.message === "Unauthorized") {
        logout();
      } else {
        setError("Could not connect to the server.");
      }
    };

    socket.on("rooms:list", handleRoomsList);
    socket.on("rooms:created", handleRoomCreated);
    socket.on("rooms:error", handleRoomError);
    socket.on("waiting", handleWaiting);
    socket.on("connect_error", handleConnectError);

    return () => {
      // this functions references must be the same as above to properly unregister
      socket.off("rooms:list", handleRoomsList);
      socket.off("rooms:created", handleRoomCreated);
      socket.off("rooms:error", handleRoomError);
      socket.off("waiting", handleWaiting);
      socket.off("connect_error", handleConnectError);
    };
  }, [socket]);

  const handleCreate = (roomName: string) => {
    if (!socket) return;
    setCreating(true);
    socket.emit("rooms:create", roomName);
    setRoomName("");
  };

  const handleJoin = (roomId: string) => {
    if (!socket || !user) return;
    console.log(`User ${user.id} is joining room ${roomId}`);
    socket.emit("rooms:join", { roomId });
  };

  if (!user) {
    return <div className="text-center p-8">Loading user data...</div>;
  }

  if (roomId && socket) {
    return (
      <MultiplayerQuiz
        socket={socket}
        roomId={roomId}
        quitRoom={() => setRoomId(null)}
      />
    );
  }

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col items-center p-6 pt-62">
      <LobbyHeader user={user} logout={logout} />

      <div className="w-full max-w-lg bg-white rounded-xl shadow p-4 mb-6">
        <h2 className="text-xl font-semibold mb-3">Create new room</h2>
        <div className="flex gap-2">
          <input
            className="flex-1 border rounded px-3 py-2"
            placeholder="Room name (optional)"
            value={roomName}
            onChange={(e) => setRoomName(e.target.value)}
          />
          <button
          disabled={creating}
          onClick={() => handleCreate(roomName)}
          className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition disabled:opacity-50 cursor-pointer">
            {creating ? "Creating..." : "Create"}
          </button>
        </div>
        {error && <p className="text-red-600 mt-2">{error}</p>}
      </div>

      <div className="w-full max-w-lg bg-white rounded-xl shadow p-4">

        <h2 className="text-xl font-semibold mb-3">Rooms available</h2>

        {rooms.length === 0 ? (
          <p className="text-gray-500">No rooms available. Create the first one!</p>
        ) : (
          <ul className="space-y-2">
            {rooms.map((room) => (
              <li
                key={room.id}
                className="flex items-center justify-between border rounded px-3 py-2"
              >
                <div>
                  <p className="font-medium">{room.name}</p>
                  <p className="text-sm text-gray-500">
                    {room.players.length} / {room.maxPlayers} players
                  </p>
                </div>
                <button
                  disabled={room.players.length >= room.maxPlayers}
                  onClick={() => handleJoin(room.id)}
                  className="px-3 py-1 bg-green-600 text-white rounded hover:bg-green-700 transition disabled:opacity-50 cursor-pointer"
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
