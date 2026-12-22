import { ScoreData } from "../types/socketEvents";

// The server identifies players by name and picture in score lists (no ids are broadcast),
// so this is how the client recognizes its own entry.
export function isCurrentPlayer(entry: ScoreData, user: { name: string; picture: string } | null): boolean {
  return !!user && entry.name === user.name && entry.picture === user.picture;
}
