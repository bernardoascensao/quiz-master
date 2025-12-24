import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";

export function verifyToken(req: Request, res: Response, next: NextFunction) {
  try {
    const token = req.cookies?.token || req.headers.authorization?.split(" ")[1];

    if (!token) {
      return res.status(401).json({ error: "Token not found" });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET!);
    console.log("Token verified:", decoded);
    (req as any).user = decoded; // Attach user info to request object
    next();
  } catch (err) {
    console.error("Invalid token:", err);
    return res.status(401).json({ error: "Unauthorized" });
  }
}
