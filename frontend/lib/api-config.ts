// const configuredBaseUrl = "http://localhost:5000"
const configuredBaseUrl = "http://localhost:5000"

export const apiBaseUrl = (configuredBaseUrl || "http://localhost:5000").replace(/\/$/, "");

export function apiUrl(path: string): string {
  return `${apiBaseUrl}${path.startsWith("/") ? path : `/${path}`}`;
}
