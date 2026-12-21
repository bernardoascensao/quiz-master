// What the server sends for each room in the lobby list.
// It contains no player data (names, emails, ids): only what the lobby needs.
export interface RoomSummary {
  id: string;
  name: string;
  playersCount: number;
  maxPlayers: number;
};