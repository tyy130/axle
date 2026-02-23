import type { CardConfig } from "./types";

export const githubConfig: CardConfig = {
  id: "github",
  name: "GitHub",
  url: "https://github.com",
  healthEndpoint: "/",
  aiCallable: true,
  icon: "Github",
  color: "#94a3b8",
  authEnvVar: "GITHUB_TOKEN",
};
