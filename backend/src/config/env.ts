// Loads backend/.env and exposes the validated configuration.
// Import this module (not process.env) so that a missing variable fails fast at startup
// and nothing reads the environment before dotenv has run.
import "dotenv/config";

function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name} (see backend/.env.example)`);
  }
  return value;
}

export const env = {
  PORT: Number(process.env.PORT) || 5000,
  CLIENT_URL: process.env.CLIENT_URL || "http://localhost:5173", // origin allowed by CORS (HTTP and WebSocket)
  GOOGLE_CLIENT_ID: required("GOOGLE_CLIENT_ID"),
  JWT_SECRET: required("JWT_SECRET"),
  IS_PRODUCTION: process.env.MODE === "production",
};
