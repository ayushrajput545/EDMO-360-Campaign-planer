import bcrypt from "bcryptjs";
import jwt, { type SignOptions } from "jsonwebtoken";
import { User } from "../models/user.model.js";
import type { UserRole } from "../types/auth.js";

const TOKEN_TTL = process.env.JWT_EXPIRES_IN || "7d";

function jwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error("JWT_SECRET is required");
  return secret;
}

export function createToken(userId: string, role: UserRole): string {
  return jwt.sign({ sub: userId, role }, jwtSecret(), {
    expiresIn: TOKEN_TTL,
  } as SignOptions);
}

export async function registerUser(input: {
  name: string;
  email: string;
  password: string;
  role: UserRole;
}) {
  const password = await bcrypt.hash(input.password, 12);
  return User.create({ ...input, email: input.email.toLowerCase(), password });
}

export async function authenticateUser(email: string, password: string) {
  const user = await User.findOne({ email: email.toLowerCase() }).select("+password");
  if (!user || !(await bcrypt.compare(password, user.password))) return null;
  return user;
}

export function publicUser(user: {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt: Date;
  updatedAt: Date;
}) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}
