"use client";

import { useState, useEffect, useCallback } from "react";

export type HealthStatus = "healthy" | "unhealthy" | "loading" | "unknown";

interface HealthState {
  status: HealthStatus;
  statusCode?: number;
  error?: string;
}

export function useCardHealth(cardId: string, intervalMs = 30000): HealthState {
  const [state, setState] = useState<HealthState>({ status: "loading" });

  const check = useCallback(async () => {
    try {
      const res = await fetch(`/api/health/${cardId}`);
      const data = await res.json();
      setState({
        status: data.status as HealthStatus,
        statusCode: data.statusCode,
        error: data.error,
      });
    } catch (err) {
      setState({
        status: "unhealthy",
        error: err instanceof Error ? err.message : "Fetch failed",
      });
    }
  }, [cardId]);

  useEffect(() => {
    check();
    const id = setInterval(check, intervalMs);
    return () => clearInterval(id);
  }, [check, intervalMs]);

  return state;
}
