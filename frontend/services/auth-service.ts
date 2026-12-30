import { getApi, postApi } from "@/lib/api-client";
import type { AuthUser } from "@/types/health";

export interface LoginInput {
  email: string;
  password: string;
}

export interface AuthResult {
  user: AuthUser;
}

export function fetchCurrentUser(): Promise<AuthUser> {
  return getApi<AuthUser>("/api/auth/me");
}

export function login(input: LoginInput): Promise<AuthResult> {
  return postApi<AuthResult>("/api/auth/login", input);
}

export function logout(): Promise<{ message: string }> {
  return postApi<{ message: string }>("/api/auth/logout", {});
}
