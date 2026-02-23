import type { CardConfig } from "./types";

export const anythingllmConfig: CardConfig = {
  id: "anythingllm",
  name: "AnythingLLM",
  url: "https://ai.tacticdev.com",
  healthEndpoint: "/api/ping",
  aiCallable: true,
  icon: "Brain",
  color: "#6366f1",
  authEnvVar: "ANYTHINGLLM_API_KEY",
};
