export interface Question {
  id: number;
  question: string;
  options: string[];
  answer: string;
}

// What clients are allowed to see: the correct answer never leaves the server
// until the question is over.
export type PublicQuestion = Omit<Question, "answer">;