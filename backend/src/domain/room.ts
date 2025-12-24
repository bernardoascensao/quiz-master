import { Player } from "./player";
import { Question } from "./question";

export interface Room {
  id: string;
  name: string;
  players: Player[];
  maxPlayers: number;
  isGameRunning: boolean;
  questions: Question[];
  answers: Record<number, Record<string, string>>; // Key: question.id, Value: { playerId: answer }
  questionTimer?: NodeJS.Timeout; // Reference to the question timer
};