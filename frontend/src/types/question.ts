// What the server sends to clients: the correct answer is NOT included.
// It is only revealed (in `question:results`) once the question is over.
export interface Question {
  id: number;
  question: string;
  options: string[];
}