import type { CardConfig } from "./types";

export const slackConfig: CardConfig = {
  id: "slack",
  name: "Slack",
  url: "https://slack.com",
  healthEndpoint: "/",
  aiCallable: true,
  icon: "MessageSquare",
  color: "#e11d48",
  authEnvVar: "SLACK_BOT_TOKEN",
};
