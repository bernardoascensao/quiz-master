import { Question } from "./question";
import { RoomSummary } from "./room";

export type ScoreData = { name: string; score: number; picture: string };

export type ServerToClientEvents = {
  "rooms:list": (rooms: RoomSummary[]) => void;
  "rooms:created": (room: RoomSummary) => void;
  "rooms:error": (payload: { message: string }) => void;
  "waiting": (payload: { message: string; roomId: string }) => void;
  // Tells WHO answered, never what they answered
  "answerUpdate": (data: { player: string }) => void;
  // All deadlines (`endsAt`) are server timestamps; `serverTime` lets the client compensate clock differences
  "game:countdown": (payload: { timeLeft: number; endsAt: number; serverTime: number }) => void;
  "game:start": (payload: { roomId: string; total: number }) => void;
  "question:start": (payload: {
    index: number;
    total: number;
    question: Question;
    durationMs: number;
    endsAt: number;
    serverTime: number;
  }) => void;
  "question:results": (payload: {
    questionId: number;
    correctAnswer: string;
    yourAnswer: string | null; // null = no answer before the deadline
    scores: ScoreData[];
  }) => void;
  "game:scores": (payload: { scores: ScoreData[] }) => void;
  "game:cancelled": (payload: { message: string }) => void;
};

export type ClientToServerEvents = {
  "rooms:create": (name: string) => void;
  // The server identifies the player from the authenticated session (JWT cookie),
  // so no user data is sent in these payloads.
  "rooms:join": (data: { roomId: string }) => void;
  "rooms:leave": (roomId: string) => void;
  "answer": (data: { answer: string; questionId: number }) => void;
  "player:ready": (roomId: string) => void;
};