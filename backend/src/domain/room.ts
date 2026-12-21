import { Player } from "./player";
import { Question } from "./question";

// Server-side game state machine. A running game cycles question <-> results.
export type RoomPhase = "waiting" | "countdown" | "question" | "results";

export interface Room {
  id: string;
  name: string;
  players: Player[];
  maxPlayers: number;
  isGameRunning: boolean;
  phase: RoomPhase;
  currentQuestionIndex: number;
  questions: Question[];
  answers: Record<number, Record<string, string>>; // Key: question.id, Value: { playerId: answer }
};