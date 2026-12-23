import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import router from "../routes/router";
import { env } from "./env";

const app = express();

app.use(helmet()); // standard security headers
app.use(cors({
  origin: env.CLIENT_URL,
  credentials: true
}));
app.use(express.json());
app.use(cookieParser());
app.use("/", router);

export default app;
