import { describe, it, expect } from "vitest";
import { getAllCards, getCard, getAiCallableCards } from "./registry";

describe("Card Registry", () => {
  it("returns all 6 cards", () => {
    const cards = getAllCards();
    expect(cards).toHaveLength(6);
  });

  it("finds a card by id", () => {
    const card = getCard("anythingllm");
    expect(card).toBeDefined();
    expect(card!.name).toBe("AnythingLLM");
    expect(card!.url).toBe("https://ai.tacticdev.com");
  });

  it("returns undefined for unknown card", () => {
    expect(getCard("nonexistent")).toBeUndefined();
  });

  it("returns only AI-callable cards", () => {
    const callable = getAiCallableCards();
    expect(callable.length).toBeGreaterThan(0);
    callable.forEach((c) => expect(c.aiCallable).toBe(true));
  });

  it("includes expected AI-callable services", () => {
    const ids = getAiCallableCards().map((c) => c.id);
    expect(ids).toContain("anythingllm");
    expect(ids).toContain("graphcore");
    expect(ids).toContain("github");
    expect(ids).toContain("slack");
    expect(ids).not.toContain("hexops");
    expect(ids).not.toContain("kuma");
  });

  it("each card has required fields", () => {
    getAllCards().forEach((card) => {
      expect(card.id).toBeTruthy();
      expect(card.name).toBeTruthy();
      expect(card.url).toBeTruthy();
      expect(card.healthEndpoint).toBeTruthy();
      expect(card.icon).toBeTruthy();
      expect(card.color).toMatch(/^#[0-9a-f]{6}$/i);
      expect(typeof card.aiCallable).toBe("boolean");
    });
  });
});
