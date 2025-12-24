import { Question } from "./question";

export interface Room {
  id: string;
  name: string;
  players: string[];
  maxPlayers: number;
  isGameRunning: boolean;
  questions: Question[];
  answers: Record<string, string>; // Store the answers of the current question
};