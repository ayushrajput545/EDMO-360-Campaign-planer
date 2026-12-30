import { getApi } from "@/lib/api-client";
import type { HealthStatus } from "@/types/health";

export function fetchHealthStatus(): Promise<HealthStatus> {
  return getApi<HealthStatus>("/api/health");
}
