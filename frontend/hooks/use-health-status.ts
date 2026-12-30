"use client";

import { useEffect, useState } from "react";
import { fetchHealthStatus } from "@/services/health-service";
import type { HealthStatus } from "@/types/health";

type HealthState =
  | { status: "loading"; data: null; error: null }
  | { status: "ready"; data: HealthStatus; error: null }
  | { status: "error"; data: null; error: string };

export function useHealthStatus(): HealthState {
  const [state, setState] = useState<HealthState>({
    status: "loading",
    data: null,
    error: null,
  });

  useEffect(() => {
    let active = true;

    fetchHealthStatus()
      .then((data) => {
        if (active) setState({ status: "ready", data, error: null });
      })
      .catch((error: unknown) => {
        if (active) {
          setState({
            status: "error",
            data: null,
            error: error instanceof Error ? error.message : "Unable to reach the API",
          });
        }
      });

    return () => {
      active = false;
    };
  }, []);

  return state;
}
