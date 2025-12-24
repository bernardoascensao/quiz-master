import fs from "fs";

function saveScores(scores: any) {
  fs.writeFileSync("scores.json", JSON.stringify(scores, null, 2));
}

function loadScores() {
  if (fs.existsSync("scores.json")) {
    const data = fs.readFileSync("scores.json", "utf-8");
    return JSON.parse(data);
  }
  return [];
}
