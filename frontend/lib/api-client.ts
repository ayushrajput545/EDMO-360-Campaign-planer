import { apiUrl } from "./api-config";

export interface ApiResponse<T> {
  success: boolean;
  data: T;
}

interface ApiErrorBody {
  error?: {
    message?: string;
    details?: unknown;
  };
}

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly details?: unknown,
  ) {
    super(message);
  }
}

async function request<T>(path: string, init: RequestInit): Promise<T> {
  const response = await fetch(apiUrl(path), {
    ...init,
    credentials: "include",
    headers: {
      Accept: "application/json",
      ...(init.body ? { "Content-Type": "application/json" } : {}),
      ...init.headers,
    },
  });

  const body = (await response.json().catch(() => null)) as (ApiResponse<T> & ApiErrorBody) | null;
  if (!response.ok) {
    throw new ApiError(
      body?.error?.message || `Request failed with status ${response.status}`,
      response.status,
      (body as ApiErrorBody & { error?: { details?: unknown } })?.error?.details,
    );
  }
  if (!body) throw new ApiError("The API returned an invalid response", response.status);
  return body.data;
}

export async function getApi<T>(path: string): Promise<T> {
  return request<T>(path, { method: "GET" });
}

export async function postApi<T>(path: string, payload: unknown): Promise<T> {
  return request<T>(path, { method: "POST", body: JSON.stringify(payload) });
}

export async function putApi<T>(path: string, payload: unknown): Promise<T> {
  return request<T>(path, { method: "PUT", body: JSON.stringify(payload) });
}
