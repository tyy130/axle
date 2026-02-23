# Axle — Design Document
**Date:** 2026-02-23
**Status:** Approved

---

## Overview

Axle is the unified control hub for the TacticDev platform. It is a central dashboard from which every tool and service branches outward — like spokes on a wheel, or loops woven on a god's eye. The AI is the bus protocol that connects those spokes, translating between services and routing intent without requiring native integrations.

**Analogy:** An empty computer tower with a backplane. Each service is a card that slots in. Axle is the chassis.

**URL:** `axle.tacticdev.com`

---

## Approach

Portal-first, AI grows in. Build the visual hub (card grid + health monitoring + launchers) first. Wire in the Claude-powered command bar as the agent runtime. Add card adapters incrementally — each new service is one config file.

---

## Visual Layout

- **Command bar**: Full-width at the top. Always present. The AI agent input — the hub.
- **Card grid**: Responsive grid below (2→3→4 columns). Each occupied slot is a service; empty slots render as `+`.
- **Card anatomy**: Service icon, name, live health dot (green/amber/red), one key metric, primary action button, AI-callable indicator (spark icon).
- **Visual language**: Dark background, monospace accents, subtle circuit-board grid lines. Not a generic SaaS dashboard.
- **Animated routing lines**: When the AI is invoking tools, animated connection lines trace from the command bar through active cards — the god's eye loops made visible.

---

## Card System

Each card is a config file at `src/cards/<id>.config.ts`:

```ts
{
  id: "anythingllm",
  name: "AnythingLLM",
  url: "https://ai.tacticdev.com",
  healthEndpoint: "/api/ping",
  metric: { label: "workspaces", endpoint: "/api/v1/workspaces" },
  aiCallable: true,
  icon: "brain",
  color: "#6366f1"
}
```

Adding a new spoke = dropping one config file. The card registry is read at runtime by both the UI (renders cards) and the AI agent (registers tools).

**Cards at launch:**
- AnythingLLM (`ai.tacticdev.com`)
- GraphCore (`api.forgeops.io`)
- HexOps (`hexops.tacticdev.com`)
- Kuma (uptime monitor)
- GitHub (via MCP)
- Slack (via MCP)

---

## AI Command Layer

**Model:** `claude-sonnet-4-6` with tool-calling.

**Flow:**
1. User submits a command in the bar
2. Claude resolves intent → selects tools from the card registry
3. Each tool call hits `/api/tools/[cardId]` — a Next.js API route that proxies to the real service
4. Responses stream back via Server-Sent Events; animated lines activate in the UI
5. Final response rendered in a persistent session panel below the command bar

**Tool proxy:** All external service calls go through `/api/tools/[cardId]`. One place for auth headers, rate limiting, and logging. The agent never calls services directly.

**Session memory:** Rolling context window (last 10 exchanges) — follow-up commands resolve correctly without re-stating context.

**Auth:** Shared `JWT_SECRET` with AnythingLLM — one login covers the full TacticDev stack.

---

## Stack

| Layer | Choice |
|-------|--------|
| Framework | Next.js 15 (App Router) |
| Language | TypeScript |
| Styling | Tailwind CSS + Radix UI |
| AI | Claude API (`claude-sonnet-4-6`) |
| Streaming | Server-Sent Events |
| Auth | JWT (shared secret) |

---

## Deployment

```
forge: /home/ubuntu/00_INBOX/axle/
  compose.yml   # Next.js container on edge network
  .env          # ANTHROPIC_API_KEY, JWT_SECRET, card API keys
  Dockerfile    # node:20-alpine, next build → next start
```

- Container: `axle`, port 3000 (internal only)
- Caddy: `axle.tacticdev.com → axle:3000`
- DNS: A record on Hostinger pointing to `129.146.7.206`

---

## Non-Goals (v1)

- Card plugin SDK / self-registration protocol
- Embedded iframes / single-window experience
- Orchestration pipelines / visual workflow builder
- Multi-user workspaces

These can be added once the backplane is live.
