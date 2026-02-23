import type { CardConfig } from "@/cards/types";

const STORAGE_KEY = "axle-custom-cards";

export function getCustomCards(): CardConfig[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as CardConfig[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function setCustomCards(cards: CardConfig[]): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cards));
  } catch {
    // ignore
  }
}

export function addCustomCard(card: CardConfig): void {
  const cards = getCustomCards();
  if (cards.some((c) => c.id === card.id)) return;
  setCustomCards([...cards, card]);
}

export function removeCustomCard(id: string): void {
  setCustomCards(getCustomCards().filter((c) => c.id !== id));
}
