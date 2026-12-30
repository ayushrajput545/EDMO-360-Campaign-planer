import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import type { UserRole } from "../types/auth.js";

interface TokenPayload {
  sub: string;
  role: UserRole;
}

function tokenFromRequest(request: Request): string | undefined {
  const authorization = request.headers.authorization;
  if (authorization?.startsWith("Bearer ")) return authorization.slice(7);
  return request.cookies?.token as string | undefined;
}

export function authenticate(request: Request, response: Response, next: NextFunction): void {
  const token = tokenFromRequest(request);
  if (!token) {
    response.status(401).json({ success: false, error: { code: "UNAUTHENTICATED", message: "Authentication required" } });
    return;
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET as string) as TokenPayload;
    request.user = { id: payload.sub, role: payload.role };
    next();
  } catch {
    response.status(401).json({ success: false, error: { code: "INVALID_TOKEN", message: "Invalid or expired session" } });
  }
}

export function authorize(...roles: UserRole[]) {
  return (request: Request, response: Response, next: NextFunction): void => {
    if (!request.user) {
      response.status(401).json({ success: false, error: { code: "UNAUTHENTICATED", message: "Authentication required" } });
      return;
    }
    if (!roles.includes(request.user.role)) {
      response.status(403).json({ success: false, error: { code: "FORBIDDEN", message: "Insufficient permissions" } });
      return;
    }
    next();
  };
}
