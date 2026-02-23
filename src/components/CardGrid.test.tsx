import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { CardGrid } from "./CardGrid";

vi.mock("@/hooks/useCardHealth", () => ({
  useCardHealth: () => ({ status: "healthy" as const }),
}));

describe("CardGrid", () => {
  it("renders all service cards", () => {
    render(<CardGrid />);
    const grid = screen.getByTestId("card-grid");
    expect(grid).toBeInTheDocument();
    expect(screen.getByText("AnythingLLM")).toBeInTheDocument();
    expect(screen.getByText("GraphCore")).toBeInTheDocument();
    expect(screen.getByText("HexOps")).toBeInTheDocument();
    expect(screen.getByText("Kuma")).toBeInTheDocument();
    expect(screen.getByText("GitHub")).toBeInTheDocument();
    expect(screen.getByText("Slack")).toBeInTheDocument();
  });

  it("renders the Add Service button", () => {
    render(<CardGrid />);
    expect(screen.getByTestId("add-service")).toBeInTheDocument();
    expect(screen.getByText("Add Service")).toBeInTheDocument();
  });

  it("passes activeCards to service cards", () => {
    const active = new Set(["anythingllm"]);
    render(<CardGrid activeCards={active} />);
    const card = screen.getByTestId("card-anythingllm");
    expect(card.className).toContain("border-indigo-500");
  });
});
