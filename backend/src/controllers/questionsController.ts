import { readFile } from "node:fs/promises";
import { watch } from "fs";
import path from "path";
import { Question } from "../domain/question";

const QUESTIONS_PATH = path.join(__dirname, "../data/questions.json");

let cachedQuestions: Question[] | null = null;

async function loadQuestions() {
  try {
    const raw = await readFile(QUESTIONS_PATH, "utf-8");
    cachedQuestions = JSON.parse(raw);
  } catch (err) {
    console.error(err);
  }
}

function initQuestions() {
  loadQuestions();
  watch(QUESTIONS_PATH, async (eventType) => {
    if (eventType === "change") {
      await loadQuestions();
      console.log("Questions file updated, reloading questions.");
    }
  });
}
console.log("Initializing questions...");
initQuestions();

export async function getQuestions(): Promise<Question[] | null> {
  try {
    if (!cachedQuestions) {
      await loadQuestions();
    }
    return cachedQuestions;
  } catch (error) {
    console.error("Error fetching questions:", error);
    return null;
  }
}
