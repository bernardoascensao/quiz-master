import { env } from "./config/env";
import expressApp from "./config/express";
import { createServer } from "http";
import { initSocket } from "./config/socket";
import { initQuestions } from "./controllers/questionsController";

export function startServer() {
  initQuestions();
  const server = createServer(expressApp);
  initSocket(server);
  server.listen(env.PORT, () => console.log(`Server running on port ${env.PORT}`));
}

startServer();