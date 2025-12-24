import expressApp from "./src/config/express";
import { createServer } from "http";
import dotenv from "dotenv";
import { initSocket } from "./src/config/socket";

dotenv.config();
const PORT = process.env.PORT || 5000;

export function startServer() {
  const server = createServer(expressApp);
  initSocket(server);
  server.listen(PORT, () => console.log(`Server running on port ${PORT}`));
}

startServer();