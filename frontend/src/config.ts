// Base URL of the backend (HTTP API and WebSocket). Set VITE_API_URL in frontend/.env to change it.
export const API_URL: string = import.meta.env.VITE_API_URL ?? "http://localhost:5000";
