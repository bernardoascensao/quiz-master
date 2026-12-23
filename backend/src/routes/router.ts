import { CookieOptions, Router } from "express";
import { OAuth2Client } from "google-auth-library";
import jwt from "jsonwebtoken";
import { rateLimit } from "express-rate-limit";
import { env } from "../config/env";

const router = Router();
const client = new OAuth2Client(env.GOOGLE_CLIENT_ID);

const SESSION_DAYS = 7;

// The same options must be used to set and to clear the cookie
const cookieOptions: CookieOptions = {
  httpOnly: true,
  sameSite: "lax",
  secure: env.IS_PRODUCTION // true in production (https)
};

// Verifying Google tokens is the expensive part of a login: limit attempts per IP
// (behind a reverse proxy, enable Express "trust proxy" so the real client IP is used)
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many login attempts. Please try again later." }
});

router.post("/auth/google", loginLimiter, async (req, res) => {
  try {
    const { idToken } = req.body ?? {};
    if (typeof idToken !== "string" || !idToken) {
      return res.status(400).json({ error: "Missing idToken" });
    }

    const ticket = await client.verifyIdToken({
      idToken,
      audience: env.GOOGLE_CLIENT_ID
    });

    const payload = ticket.getPayload();
    if (!payload || !payload.sub) return res.status(401).json({ error: "Invalid token" });
    if (payload.email_verified === false) return res.status(401).json({ error: "Email not verified" });

    const user = {
      sub: payload.sub, // google user id
      name: payload.name ?? payload.email ?? "Player",
      email: payload.email ?? "",
      picture: payload.picture ?? ""
    };

    // Create a JWT for the user in your app
    const appToken = jwt.sign(user, env.JWT_SECRET, { expiresIn: `${SESSION_DAYS}d`, algorithm: "HS256" });

    res
      .cookie("token", appToken, { ...cookieOptions, maxAge: SESSION_DAYS * 24 * 60 * 60 * 1000 })
      .json({ user });
  } catch (e) {
    console.error(e);
    res.status(401).json({ error: "Auth failed" });
  }
});

router.get("/auth/check", (req, res) => {
  const token = req.cookies.token;
  if (!token) return res.status(401).json({ loggedIn: false });

  try {
    const decoded = jwt.verify(token, env.JWT_SECRET, { algorithms: ["HS256"] });
    if (typeof decoded === "string") throw new Error("Unexpected token payload");

    // Only the profile fields (not the token internals such as iat/exp)
    const { sub, name, email, picture } = decoded;
    res.json({ loggedIn: true, user: { sub, name, email, picture } });
  } catch {
    res.status(401).json({ loggedIn: false });
  }
});

router.post("/auth/logout", (req, res) => {
  res.clearCookie("token", cookieOptions).json({ message: "Logged out successfully" });
});

export default router;