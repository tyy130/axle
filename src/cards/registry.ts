import type { CardConfig } from "./types";
import { anythingllmConfig } from "./anythingllm.config";
import { graphcoreConfig } from "./graphcore.config";
import { hexopsConfig } from "./hexops.config";
import { kumaConfig } from "./kuma.config";
import { githubConfig } from "./github.config";
import { slackConfig } from "./slack.config";

const cards: CardConfig[] = [
  anythingllmConfig,
  graphcoreConfig,
  hexopsConfig,
  kumaConfig,
  githubConfig,
  slackConfig,
];

export function getAllCards(): CardConfig[] {
  return cards;
}

export function getCard(id: string): CardConfig | undefined {
  return cards.find((c) => c.id === id);
}

export function getAiCallableCards(): CardConfig[] {
  return cards.filter((c) => c.aiCallable);
}
