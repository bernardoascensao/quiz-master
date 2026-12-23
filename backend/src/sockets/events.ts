import { RoomSummary } from "../domain/room";
import { PublicQuestion } from "../domain/question";

export interface ScoreData {
  name: string;
  score: number;
  picture: string;
}

// Events the server RECEIVES from clients. Payloads still get validated at runtime
// (a client can send anything), the types document and check our own handlers.
export interface ClientToServerEvents {
  "rooms:create": (name?: unknown) => void;
  "rooms:join": (data: { roomId: string }) => void;
  "rooms:leave": (roomId: string) => void;
  "player:ready": (roomId: string) => void;
  "answer": (data: { answer: string; questionId: number }) => void;
}

// Events the server SENDS to clients (keep in sync with frontend/src/types/socketEvents.ts)
export interface ServerToClientEvents {
  "rooms:list": (rooms: RoomSummary[]) => void;
  "rooms:created": (room: RoomSummary) => void;
  "rooms:error": (data: { message: string }) => void;
  "waiting": (data: { message: string; roomId: string }) => void;
  "game:countdown": (data: { timeLeft: number; endsAt: number; serverTime: number }) => void;
  "game:start": (data: { roomId: string; total: number }) => void;
  "question:start": (data: {
    index: number;
    total: number;
    question: PublicQuestion;
    durationMs: number;
    endsAt: number;
    serverTime: number;
  }) => void;
  "answerUpdate": (data: { player: string }) => void;
  "question:results": (data: {
    questionId: number;
    correctAnswer: string;
    yourAnswer: string | null;
    scores: ScoreData[];
  }) => void;
  "game:scores": (data: { scores: ScoreData[] }) => void;
  "game:cancelled": (data: { message: string }) => void;
}
