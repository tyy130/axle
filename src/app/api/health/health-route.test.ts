import { describe, it, expect, vi, beforeEach } from "vitest";
import { GET } from "./[cardId]/route";
import { NextRequest } from "next/server";

vi.mock("@/cards/registry", () => ({
  getCard: (id: string) => {
    if (id === "test-card") {
      return {
        id: "test-card",
        name: "Test Card",
        url: "https://test.example.com",
        healthEndpoint: "/health",
        aiCallable: false,
        icon: "Brain",
        color: "#6366f1",
      };
    }
    return undefined;
  },
}));

describe("Health API Route", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("returns 404 for unknown card", async () => {
    const req = new NextRequest("http://localhost/api/health/unknown");
    const res = await GET(req, { params: Promise.resolve({ cardId: "unknown" }) });
    expect(res.status).toBe(404);
    const body = await res.json();
    expect(body.error).toBe("Card not found");
  });

  it("returns healthy when upstream responds OK", async () => {
    vi.spyOn(global, "fetch").mockResolvedValue(
      new Response("OK", { status: 200 })
    );

    const req = new NextRequest("http://localhost/api/health/test-card");
    const res = await GET(req, { params: Promise.resolve({ cardId: "test-card" }) });
    const body = await res.json();
    expect(body.status).toBe("healthy");
    expect(body.statusCode).toBe(200);
  });

  it("returns unhealthy when upstream responds with error", async () => {
    vi.spyOn(global, "fetch").mockResolvedValue(
      new Response("Error", { status: 503 })
    );

    const req = new NextRequest("http://localhost/api/health/test-card");
    const res = await GET(req, { params: Promise.resolve({ cardId: "test-card" }) });
    const body = await res.json();
    expect(body.status).toBe("unhealthy");
  });

  it("returns unhealthy when fetch throws", async () => {
    vi.spyOn(global, "fetch").mockRejectedValue(new Error("Connection refused"));

    const req = new NextRequest("http://localhost/api/health/test-card");
    const res = await GET(req, { params: Promise.resolve({ cardId: "test-card" }) });
    const body = await res.json();
    expect(body.status).toBe("unhealthy");
    expect(body.error).toBe("Connection refused");
  });
});
