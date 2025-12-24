import { Router } from "express";
import { getQuestions } from "../controllers/questionsController";
import { OAuth2Client } from "google-auth-library";
import jwt from "jsonwebtoken";
import { verifyToken } from "../middlewares/verifyToken";

const router = Router();
const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID!);

// router.get("/questions", verifyToken, getQuestions);
router.post("/auth/google", async (req, res) => {
  try {
    const { idToken } = req.body;
    if (!idToken) return res.status(400).json({ error: "Missing idToken" });

    const ticket = await client.verifyIdToken({
      idToken,
      audience: process.env.GOOGLE_CLIENT_ID
    });

    const payload = ticket.getPayload();
    if (!payload) return res.status(401).json({ error: "Invalid token" });

    const user = {
      sub: payload.sub!,          // google user id
      name: payload.name,
      email: payload.email,
      picture: payload.picture
    };

    // Create a JWT for the user in your app
    const appToken = jwt.sign(user, process.env.JWT_SECRET!, { expiresIn: "7d" });

    // Suggested: httpOnly cookie
    res
      .cookie("token", appToken, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.MODE === "production", // true in production (https)
        maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
      })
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
    const decoded = jwt.verify(token, process.env.JWT_SECRET!);
    res.json({ loggedIn: true, user: decoded });
  } catch (err) {
    res.status(401).json({ loggedIn: false });
  }
});
router.post("/auth/logout", (req, res) => {
  res.clearCookie("token").json({ message: "Logged out successfully" });
});

export default router;
