import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useAgentStream } from "./useAgentStream";

function createSSEStream(events: Array<{ event: string; data: unknown }>) {
  const text = events
    .map((e) => `event: ${e.event}\ndata: ${JSON.stringify(e.data)}\n\n`)
    .join("");

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    start(controller) {
      controller.enqueue(encoder.encode(text));
      controller.close();
    },
  });

  return new Response(stream, {
    status: 200,
    headers: { "Content-Type": "text/event-stream" },
  });
}

describe("useAgentStream", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("starts with empty state", () => {
    const { result } = renderHook(() => useAgentStream());
    expect(result.current.messages).toHaveLength(0);
    expect(result.current.isStreaming).toBe(false);
    expect(result.current.activeTools.size).toBe(0);
  });

  it("adds user message when sending", async () => {
    vi.spyOn(global, "fetch").mockResolvedValue(
      createSSEStream([{ event: "done", data: {} }])
    );

    const { result } = renderHook(() => useAgentStream());

    await act(async () => {
      result.current.send("hello");
    });

    const userMsg = result.current.messages.find((m) => m.type === "user");
    expect(userMsg).toBeDefined();
    expect(userMsg!.text).toBe("hello");
  });

  it("parses text events from stream", async () => {
    vi.spyOn(global, "fetch").mockResolvedValue(
      createSSEStream([
        { event: "text", data: { text: "Hello there!" } },
        { event: "done", data: {} },
      ])
    );

    const { result } = renderHook(() => useAgentStream());

    await act(async () => {
      result.current.send("hi");
    });

    const assistantMsg = result.current.messages.find(
      (m) => m.type === "assistant"
    );
    expect(assistantMsg).toBeDefined();
    expect(assistantMsg!.text).toBe("Hello there!");
  });

  it("handles error responses", async () => {
    vi.spyOn(global, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ error: "Server error" }), {
        status: 500,
        headers: { "Content-Type": "application/json" },
      })
    );

    const { result } = renderHook(() => useAgentStream());

    await act(async () => {
      result.current.send("fail");
    });

    const errorMsg = result.current.messages.find((m) => m.type === "error");
    expect(errorMsg).toBeDefined();
  });

  it("sets isStreaming to false after completion", async () => {
    vi.spyOn(global, "fetch").mockResolvedValue(
      createSSEStream([{ event: "done", data: {} }])
    );

    const { result } = renderHook(() => useAgentStream());

    await act(async () => {
      result.current.send("test");
    });

    expect(result.current.isStreaming).toBe(false);
  });
});
