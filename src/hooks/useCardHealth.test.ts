import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, act, waitFor } from "@testing-library/react";
import { useCardHealth } from "./useCardHealth";

describe("useCardHealth", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("starts in loading state", () => {
    vi.spyOn(global, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ status: "healthy" }))
    );

    const { result } = renderHook(() => useCardHealth("anythingllm"));
    expect(result.current.status).toBe("loading");
  });

  it("transitions to healthy on success", async () => {
    vi.spyOn(global, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ status: "healthy", statusCode: 200 }))
    );

    const { result } = renderHook(() => useCardHealth("anythingllm"));

    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });

    expect(result.current.status).toBe("healthy");
  });

  it("transitions to unhealthy on failure", async () => {
    vi.spyOn(global, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ status: "unhealthy", error: "timeout" }))
    );

    const { result } = renderHook(() => useCardHealth("anythingllm"));

    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });

    expect(result.current.status).toBe("unhealthy");
  });

  it("transitions to unhealthy on fetch error", async () => {
    vi.spyOn(global, "fetch").mockRejectedValue(new Error("Network error"));

    const { result } = renderHook(() => useCardHealth("anythingllm"));

    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });

    expect(result.current.status).toBe("unhealthy");
    expect(result.current.error).toBe("Network error");
  });

  it("polls at the given interval", async () => {
    const fetchSpy = vi.spyOn(global, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ status: "healthy" }))
    );

    renderHook(() => useCardHealth("anythingllm", 5000));

    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });
    expect(fetchSpy).toHaveBeenCalledTimes(1);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(5000);
    });
    expect(fetchSpy).toHaveBeenCalledTimes(2);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(5000);
    });
    expect(fetchSpy).toHaveBeenCalledTimes(3);
  });

  it("calls the correct health endpoint", async () => {
    const fetchSpy = vi.spyOn(global, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ status: "healthy" }))
    );

    renderHook(() => useCardHealth("graphcore"));

    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });
    expect(fetchSpy).toHaveBeenCalledWith("/api/health/graphcore");
  });
});
