import { Router, type Request, type Response } from "express";
import { authenticate } from "../middleware/auth.middleware.js";
import { User } from "../models/user.model.js";
import { authenticateUser, createToken, publicUser, registerUser } from "../services/auth.service.js";
import type { UserRole } from "../types/auth.js";

export const authRoutes = Router();

function setAuthCookie(response: Response, token: string): void {
  response.cookie("token", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: "/",
  });
}

authRoutes.post("/register", async (request: Request, response: Response) => {
  const { name, email, password, role } = request.body as {
    name?: string;
    email?: string;
    password?: string;
    role?: UserRole;
  };
  if (
    typeof name !== "string" ||
    typeof email !== "string" ||
    typeof password !== "string" ||
    password.length < 8 ||
    !["MARKETING", "ADMISSIONS"].includes(role || "")
  ) {
    response.status(400).json({ success: false, error: { code: "VALIDATION_ERROR", message: "Invalid registration details" } });
    return;
  }

  try {
    const user = await registerUser({ name, email, password, role: role as UserRole });
    const token = createToken(user.id, user.role as UserRole);
    setAuthCookie(response, token);
    response.status(201).json({ success: true, data: { user: publicUser(user) } });
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === 11000) {
      response.status(409).json({ success: false, error: { code: "EMAIL_EXISTS", message: "Email is already registered" } });
      return;
    }
    throw error;
  }
});

authRoutes.post("/login", async (request: Request, response: Response) => {
  const { email, password } = request.body as { email?: string; password?: string };
  if (typeof email !== "string" || typeof password !== "string") {
    response.status(400).json({ success: false, error: { code: "VALIDATION_ERROR", message: "Email and password are required" } });
    return;
  }

  const user = await authenticateUser(email, password);
  if (!user) {
    response.status(401).json({ success: false, error: { code: "INVALID_CREDENTIALS", message: "Invalid email or password" } });
    return;
  }

  const token = createToken(user.id, user.role as UserRole);
  setAuthCookie(response, token);
  response.json({ success: true, data: { user: publicUser(user) } });
});

authRoutes.post("/logout", (_request: Request, response: Response) => {
  response.clearCookie("token", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
    path: "/",
  });
  response.json({ success: true, data: { message: "Logged out" } });
});

authRoutes.get("/me", authenticate, async (request: Request, response: Response) => {
  const user = await User.findById(request.user?.id);
  if (!user) {
    response.status(401).json({ success: false, error: { code: "USER_NOT_FOUND", message: "Session user no longer exists" } });
    return;
  }
  response.json({ success: true, data: publicUser(user) });
});
