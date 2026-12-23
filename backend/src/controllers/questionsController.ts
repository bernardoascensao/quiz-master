import { readFile } from "node:fs/promises";
import { watch } from "fs";
import path from "path";
import { Question } from "../domain/question";

const QUESTIONS_DIR = path.join(__dirname, "../data");
const QUESTIONS_FILE = "questions.json";
const QUESTIONS_PATH = path.join(QUESTIONS_DIR, QUESTIONS_FILE);

let cachedQuestions: Question[] | null = null;

const normalizeText = (text: string) => text.trim().toLowerCase();

// Returns what is wrong with a raw question, or null if it is valid.
// A question is only usable when the correct answer is one of its options,
// otherwise nobody could ever score on it.
function findProblem(item: unknown, ids: Set<number>, texts: Set<string>): string | null {
  if (typeof item !== "object" || item === null) return "not an object";
  const q = item as Record<string, unknown>;

  if (!Number.isInteger(q.id)) return "id must be an integer";
  if (ids.has(q.id as number)) return `duplicated id ${q.id}`;

  if (typeof q.question !== "string" || !q.question.trim()) return `question ${q.id}: empty text`;
  if (texts.has(normalizeText(q.question))) return `question ${q.id}: duplicated text`;

  if (!Array.isArray(q.options) || q.options.length < 2 || q.options.length > 6) {
    return `question ${q.id}: needs between 2 and 6 options`;
  }
  if (!q.options.every(o => typeof o === "string" && o.trim())) return `question ${q.id}: empty option`;
  if (new Set(q.options).size !== q.options.length) return `question ${q.id}: repeated options`;

  if (typeof q.answer !== "string" || !q.options.includes(q.answer)) {
    return `question ${q.id}: the answer is not one of the options`;
  }
  return null;
}

// Keeps only the well-formed questions; every rejected one is reported in the log
export function validateQuestions(raw: unknown): Question[] {
  if (!Array.isArray(raw)) throw new Error("The questions file must contain a JSON array");

  const ids = new Set<number>();
  const texts = new Set<string>();
  const valid: Question[] = [];

  raw.forEach((item, index) => {
    const problem = findProblem(item, ids, texts);
    if (problem) {
      console.warn(`Skipping question at position ${index + 1}: ${problem}`);
      return;
    }
    const question = item as Question;
    ids.add(question.id);
    texts.add(normalizeText(question.question));
    valid.push(question);
  });

  return valid;
}

// Reads and validates the file. On any problem the previous questions stay in use.
async function loadQuestions(): Promise<boolean> {
  try {
    const raw = await readFile(QUESTIONS_PATH, "utf-8");
    const questions = validateQuestions(JSON.parse(raw));
    if (questions.length === 0) throw new Error("No valid questions found");

    cachedQuestions = questions;
    console.log(`Loaded ${questions.length} questions.`);
    return true;
  } catch (err) {
    console.error("Could not load questions:", err);
    return false;
  }
}

export function initQuestions() {
  void loadQuestions();

  // Watch the folder instead of the file: editors that save by replacing the file
  // would silently break a file watcher. Saves usually fire several events: debounce.
  let timer: NodeJS.Timeout | undefined;
  const watcher = watch(QUESTIONS_DIR, (_event, filename) => {
    if (filename && filename !== QUESTIONS_FILE) return;
    clearTimeout(timer);
    timer = setTimeout(() => { void loadQuestions(); }, 200);
  });
  watcher.unref(); // the watcher alone must not keep the process alive
}

export async function getQuestions(): Promise<Question[] | null> {
  if (!cachedQuestions) {
    await loadQuestions();
  }
  return cachedQuestions;
}