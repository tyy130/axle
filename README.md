# Axle

Central TacticDev dashboard: service cards, health status, and a Claude-powered command bar. Deploy at `axle.tacticdev.com` or run locally.

## Quick start (development)

```bash
npm install
npm run setup    # prompts for login password, generates JWT_SECRET
npm run dev
```

Open http://localhost:3000, sign in with the password you set, and you’re in.

## Quick start (from tarball)

```bash
tar -xzf axle-0.1.0.tar.gz
cp .env.example .env
# Edit .env: set AXLE_PASSWORD and JWT_SECRET (see below)
./start.sh
```

## Environment variables

Copy `.env.example` to `.env`. Only two are required to run:

| Variable | Required | Description |
|----------|----------|-------------|
| `AXLE_PASSWORD` | **Yes** | Password for the login page. |
| `JWT_SECRET` | **Yes** | Secret for signing cookies. Use a long random string, e.g. `openssl rand -hex 32`. |

Optional (for full AI assistant and service health):

| Variable | Description |
|----------|-------------|
| `ANTHROPIC_API_KEY` | Enables Claude in the command bar. Without it, users see a message to add it. |
| `ANYTHINGLLM_API_KEY` | Auth for AnythingLLM health/API. |
| `GITHUB_TOKEN` | Auth for GitHub. |
| `SLACK_BOT_TOKEN` | Auth for Slack. |
| `NEXTAUTH_URL` | Full URL of the app (e.g. `https://axle.tacticdev.com`) for production. |

## Scripts

- `npm run dev` — development server
- `npm run setup` — interactive setup: create `.env`, set password, generate `JWT_SECRET`
- `npm run build` — production build
- `npm run start` — run production build (after `npm run build`)
- `npm run package` — build and create `dist/` + `axle-<version>.tar.gz`
- `npm test` — run tests

## Stack

Next.js 15 (App Router), TypeScript, Tailwind, Radix UI, Lucide, Anthropic SDK, jose (JWT). Tests: Vitest, Testing Library.
