import { Question } from "./question";
import { Room } from "./room";
import { User } from "./user";

export type ServerToClientEvents = {
  "rooms:list": (rooms: Room[]) => void;
  "rooms:created": (room: Room) => void;
  "rooms:error": (payload: { message: string }) => void;
  "waiting": (payload: { message: string; roomId: string }) => void;
  "answerUpdate": (data: { player: string; answer: string }) => void;
  "allAnswered": () => void;
  "game:countdown": (payload: { timeLeft: number }) => void;
  "game:start": (payload: { questions: Question[]; roomId: string }) => void;
  "game:scores": (payload: { scores: { name: string; score: number; picture: string }[] }) => void;
  "game:cancelled": (payload: { message: string }) => void;
};

export type ClientToServerEvents = {
  "rooms:create": (name: string) => void;
  "rooms:join": (data: { roomId: string, user: User }) => void;
  "rooms:leave": (roomId: string, userId: string) => void;
  "answer": (data: { player: { id: string, name: string }; answer: string; questionId: number }) => void;
  "player:ready": (player: User, roomId: string) => void;
  "game:finished": (roomId: string) => void;
};