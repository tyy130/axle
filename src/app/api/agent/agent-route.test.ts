import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@/cards/registry", () => ({
  getAiCallableCards: () => [
    {
      id: "test-ai",
      name: "Test AI",
      url: "https://test.example.com",
      healthEndpoint: "/health",
      aiCallable: true,
      icon: "Brain",
      color: "#6366f1",
    },
  ],
  getCard: (id: string) => {
    if (id === "test-ai") {
      return {
        id: "test-ai",
        name: "Test AI",
        url: "https://test.example.com",
        healthEndpoint: "/health",
        aiCallable: true,
        icon: "Brain",
        color: "#6366f1",
      };
    }
    return undefined;
  },
}));

const mockCreate = vi.fn();

vi.mock("@anthropic-ai/sdk", () => {
  return {
    default: class MockAnthropic {
      messages = { create: mockCreate };
    },
  };
});

describe("Agent API Route", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    process.env.ANTHROPIC_API_KEY = "test-key";
  });

  it("returns 400 without message", async () => {
    const { POST } = await import("./route");
    const req = new Request("http://localhost/api/agent", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });

    const res = await POST(req as any);
    expect(res.status).toBe(400);
  });

  it("free mode: streams upgrade message without ANTHROPIC_API_KEY", async () => {
    delete process.env.ANTHROPIC_API_KEY;

    const { POST } = await import("./route");
    const req = new Request("http://localhost/api/agent", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: "hello" }),
    });

    const res = await POST(req as any);
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toBe("text/event-stream");
    const text = await res.text();
    expect(text).toContain("event: text");
    expect(text).toContain("free preview");
    expect(text).toContain("ANTHROPIC_API_KEY");
    expect(text).toContain("event: done");
  });

  it("streams SSE text events", async () => {
    process.env.ANTHROPIC_API_KEY = "test-key";

    mockCreate.mockResolvedValue({
      content: [{ type: "text", text: "Hello from Claude!" }],
      stop_reason: "end_turn",
    });

    const { POST } = await import("./route");
    const req = new Request("http://localhost/api/agent", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: "test" }),
    });

    const res = await POST(req as any);
    expect(res.headers.get("Content-Type")).toBe("text/event-stream");

    const text = await res.text();
    expect(text).toContain("event: text");
    expect(text).toContain("Hello from Claude!");
    expect(text).toContain("event: done");
  });
});
