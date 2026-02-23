import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { ServiceCard } from "./ServiceCard";
import type { CardConfig } from "@/cards/types";

vi.mock("@/hooks/useCardHealth", () => ({
  useCardHealth: () => ({ status: "healthy" as const }),
}));

const mockCard: CardConfig = {
  id: "test-service",
  name: "Test Service",
  url: "https://test.example.com",
  healthEndpoint: "/health",
  aiCallable: true,
  icon: "Brain",
  color: "#6366f1",
};

describe("ServiceCard", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders the card name", () => {
    render(<ServiceCard card={mockCard} />);
    expect(screen.getByText("Test Service")).toBeInTheDocument();
  });

  it("renders the card id", () => {
    render(<ServiceCard card={mockCard} />);
    expect(screen.getByText("test-service")).toBeInTheDocument();
  });

  it("links to the card url", () => {
    render(<ServiceCard card={mockCard} />);
    const link = screen.getByTestId("card-test-service");
    expect(link).toHaveAttribute("href", "https://test.example.com");
    expect(link).toHaveAttribute("target", "_blank");
  });

  it("shows AI-callable icon when aiCallable is true", () => {
    render(<ServiceCard card={mockCard} />);
    expect(screen.getByTestId("ai-callable-icon")).toBeInTheDocument();
  });

  it("hides AI-callable icon when aiCallable is false", () => {
    render(<ServiceCard card={{ ...mockCard, aiCallable: false }} />);
    expect(screen.queryByTestId("ai-callable-icon")).not.toBeInTheDocument();
  });

  it("shows health status dot", () => {
    render(<ServiceCard card={mockCard} />);
    const dot = screen.getByTestId("health-dot");
    expect(dot).toBeInTheDocument();
    expect(dot).toHaveAttribute("data-status", "healthy");
  });

  it("applies active styling when isActive", () => {
    render(<ServiceCard card={mockCard} isActive />);
    const card = screen.getByTestId("card-test-service");
    expect(card.className).toContain("border-indigo-500");
  });
});
