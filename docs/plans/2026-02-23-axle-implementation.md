# Axle Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Build Axle — a central TacticDev hub dashboard with a card-based service registry and Claude-powered AI command bar that routes tasks through connected services.

**Architecture:** Next.js 15 App Router with TypeScript. Cards are config files that register both as UI tiles and AI tools. Claude tool-calling proxied through Next.js API routes streams responses via SSE to an animated dashboard.

**Tech Stack:** Next.js 15, TypeScript, Tailwind CSS, Radix UI, Anthropic SDK (`@anthropic-ai/sdk`), Vitest + React Testing Library, Lucide icons, JWT (jose)

---

## Project Structure

```
src/
  app/
    api/
      agent/route.ts        # Claude SSE streaming endpoint
      health/[cardId]/route.ts  # Health proxy
      tools/[cardId]/route.ts   # Tool proxy
      auth/route.ts         # JWT login
    login/page.tsx
    layout.tsx
    page.tsx
  cards/
    types.ts
    registry.ts
    anythingllm.config.ts
    graphcore.config.ts
    hexops.config.ts
    kuma.config.ts
    github.config.ts
    slack.config.ts
  components/
    ServiceCard.tsx
    CardGrid.tsx
    CommandBar.tsx
    SessionPanel.tsx
    RoutingLines.tsx
  hooks/
    useCardHealth.ts
    useAgentStream.ts
  lib/
    auth.ts
  test/
    setup.ts
```

---

### Task 1: Scaffold Next.js Project

**Files:**
- Create: `package.json`, `next.config.ts`, `tailwind.config.ts`, `vitest.config.ts`, `tsconfig.json`, `src/test/setup.ts`

**Step 1: Create the Next.js app**

```bash
cd /home/tyler/Projects/Dev/axle
npx create-next-app@latest . --typescript --tailwind --app --src-dir --no-turbopack --import-alias "@/*" --yes
```

**Step 2: Install additional dependencies**

```bash
npm install @anthropic-ai/sdk jose lucide-react clsx tailwind-merge
npm install @radix-ui/react-tooltip @radix-ui/react-separator
npm install -D vitest @vitejs/plugin-react jsdom @testing-library/react @testing-library/jest-dom @testing-library/user-event
```

**Step 3: Write `vitest.config.ts`**

```ts
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import path from 'path'

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    globals: true,
  },
  resolve: {
    alias: { '@': path.resolve(__dirname, './src') },
  },
})
```

**Step 4: Write `src/test/setup.ts`**

```ts
import '@testing-library/jest-dom'
```

**Step 5: Add test script to package.json**

```json
"test": "vitest run",
"test:watch": "vitest"
```

**Step 6: Run tests to verify setup works**

```bash
npm test
```
Expected: 0 tests run, no errors.

**Step 7: Commit**

```bash
git add -A
git commit -m "chore: scaffold Next.js 15 project with Vitest"
```

---

### Task 2: Card Type System

**Files:**
- Create: `src/cards/types.ts`
- Create: `src/cards/registry.ts`
- Create: `src/cards/__tests__/registry.test.ts`

**Step 1: Write the failing test**

```ts
// src/cards/__tests__/registry.test.ts
import { describe, it, expect } from 'vitest'
import { getCard, getAllCards } from '../registry'

describe('card registry', () => {
  it('returns all cards', () => {
    const cards = getAllCards()
    expect(cards.length).toBeGreaterThan(0)
  })

  it('returns a card by id', () => {
    const card = getCard('anythingllm')
    expect(card).toBeDefined()
    expect(card?.id).toBe('anythingllm')
  })

  it('returns undefined for unknown id', () => {
    expect(getCard('nonexistent')).toBeUndefined()
  })
})
```

**Step 2: Run test to verify it fails**

```bash
npm test -- --reporter=verbose
```
Expected: FAIL — "Cannot find module '../registry'"

**Step 3: Write `src/cards/types.ts`**

```ts
export interface CardMetric {
  label: string
  endpoint: string
  // jsonPath: dot-notation path into the response JSON, e.g. "workspaces.length"
  jsonPath?: string
}

export interface CardConfig {
  id: string
  name: string
  url: string
  healthEndpoint: string   // relative path, e.g. "/api/ping"
  metric?: CardMetric
  aiCallable: boolean      // whether the AI agent can invoke this card
  icon: string             // lucide icon name
  color: string            // hex color for accent
  // authEnvVar: env var name holding Bearer token, e.g. "ANYTHINGLLM_API_KEY"
  authEnvVar?: string
}
```

**Step 4: Write `src/cards/registry.ts`**

```ts
import type { CardConfig } from './types'
import anythingllm from './anythingllm.config'
import graphcore from './graphcore.config'
import hexops from './hexops.config'
import kuma from './kuma.config'
import github from './github.config'
import slack from './slack.config'

const cards: CardConfig[] = [
  anythingllm,
  graphcore,
  hexops,
  kuma,
  github,
  slack,
]

export function getAllCards(): CardConfig[] {
  return cards
}

export function getCard(id: string): CardConfig | undefined {
  return cards.find((c) => c.id === id)
}

export function getAiCallableCards(): CardConfig[] {
  return cards.filter((c) => c.aiCallable)
}
```

**Step 5: Run tests — expect import errors (configs don't exist yet)**

```bash
npm test
```
Expected: FAIL — missing config files. This is expected.

**Step 6: Commit types and registry (configs come next)**

```bash
git add src/cards/types.ts src/cards/registry.ts src/cards/__tests__/registry.test.ts
git commit -m "feat(cards): add CardConfig type system and registry"
```

---

### Task 3: Card Configs

**Files:**
- Create: `src/cards/anythingllm.config.ts`
- Create: `src/cards/graphcore.config.ts`
- Create: `src/cards/hexops.config.ts`
- Create: `src/cards/kuma.config.ts`
- Create: `src/cards/github.config.ts`
- Create: `src/cards/slack.config.ts`

**Step 1: Write all six configs**

```ts
// src/cards/anythingllm.config.ts
import type { CardConfig } from './types'
const config: CardConfig = {
  id: 'anythingllm',
  name: 'AnythingLLM',
  url: 'https://ai.tacticdev.com',
  healthEndpoint: '/api/ping',
  metric: { label: 'workspaces', endpoint: '/api/v1/workspaces', jsonPath: 'workspaces.length' },
  aiCallable: true,
  icon: 'Brain',
  color: '#6366f1',
  authEnvVar: 'ANYTHINGLLM_API_KEY',
}
export default config
```

```ts
// src/cards/graphcore.config.ts
import type { CardConfig } from './types'
const config: CardConfig = {
  id: 'graphcore',
  name: 'GraphCore',
  url: 'https://api.forgeops.io',
  healthEndpoint: '/health',
  metric: { label: 'docs', endpoint: '/stats', jsonPath: 'total_documents' },
  aiCallable: true,
  icon: 'Network',
  color: '#10b981',
}
export default config
```

```ts
// src/cards/hexops.config.ts
import type { CardConfig } from './types'
const config: CardConfig = {
  id: 'hexops',
  name: 'HexOps',
  url: 'https://hexops.tacticdev.com',
  healthEndpoint: '/health',
  aiCallable: false,
  icon: 'Hexagon',
  color: '#f59e0b',
}
export default config
```

```ts
// src/cards/kuma.config.ts
import type { CardConfig } from './types'
const config: CardConfig = {
  id: 'kuma',
  name: 'Kuma',
  url: 'https://hexops.tacticdev.com/kuma',
  healthEndpoint: '/kuma/api/status-page/default',
  aiCallable: false,
  icon: 'Activity',
  color: '#ec4899',
}
export default config
```

```ts
// src/cards/github.config.ts
import type { CardConfig } from './types'
const config: CardConfig = {
  id: 'github',
  name: 'GitHub',
  url: 'https://github.com',
  healthEndpoint: '/api/health',
  aiCallable: true,
  icon: 'Github',
  color: '#94a3b8',
  authEnvVar: 'GITHUB_TOKEN',
}
export default config
```

```ts
// src/cards/slack.config.ts
import type { CardConfig } from './types'
const config: CardConfig = {
  id: 'slack',
  name: 'Slack',
  url: 'https://slack.com',
  healthEndpoint: '/api/health',
  aiCallable: true,
  icon: 'MessageSquare',
  color: '#e11d48',
  authEnvVar: 'SLACK_BOT_TOKEN',
}
export default config
```

**Step 2: Run tests**

```bash
npm test
```
Expected: PASS — all 3 registry tests green.

**Step 3: Commit**

```bash
git add src/cards/
git commit -m "feat(cards): add six initial card configs"
```

---

### Task 4: ServiceCard Component

**Files:**
- Create: `src/components/ServiceCard.tsx`
- Create: `src/components/__tests__/ServiceCard.test.tsx`

**Step 1: Write the failing test**

```tsx
// src/components/__tests__/ServiceCard.test.tsx
import { render, screen } from '@testing-library/react'
import { describe, it, expect } from 'vitest'
import ServiceCard from '../ServiceCard'
import type { CardConfig } from '@/cards/types'

const mockCard: CardConfig = {
  id: 'test',
  name: 'Test Service',
  url: 'https://example.com',
  healthEndpoint: '/health',
  aiCallable: true,
  icon: 'Activity',
  color: '#6366f1',
}

describe('ServiceCard', () => {
  it('renders service name', () => {
    render(<ServiceCard card={mockCard} health="healthy" metric={null} />)
    expect(screen.getByText('Test Service')).toBeInTheDocument()
  })

  it('renders green dot when healthy', () => {
    render(<ServiceCard card={mockCard} health="healthy" metric={null} />)
    expect(screen.getByTestId('health-dot')).toHaveClass('bg-green-400')
  })

  it('renders red dot when unhealthy', () => {
    render(<ServiceCard card={mockCard} health="unhealthy" metric={null} />)
    expect(screen.getByTestId('health-dot')).toHaveClass('bg-red-400')
  })

  it('shows spark icon for aiCallable cards', () => {
    render(<ServiceCard card={mockCard} health="healthy" metric={null} />)
    expect(screen.getByTestId('ai-callable')).toBeInTheDocument()
  })

  it('renders metric label when provided', () => {
    render(<ServiceCard card={mockCard} health="healthy" metric={{ label: 'workspaces', value: '3' }} />)
    expect(screen.getByText('3 workspaces')).toBeInTheDocument()
  })
})
```

**Step 2: Run test to verify it fails**

```bash
npm test
```
Expected: FAIL — "Cannot find module '../ServiceCard'"

**Step 3: Write `src/components/ServiceCard.tsx`**

```tsx
import { ExternalLink, Zap } from 'lucide-react'
import * as LucideIcons from 'lucide-react'
import type { CardConfig } from '@/cards/types'
import { clsx } from 'clsx'

type Health = 'healthy' | 'unhealthy' | 'loading'
interface Metric { label: string; value: string }

interface Props {
  card: CardConfig
  health: Health
  metric: Metric | null
  id?: string
}

const healthColor: Record<Health, string> = {
  healthy: 'bg-green-400',
  unhealthy: 'bg-red-400',
  loading: 'bg-amber-400 animate-pulse',
}

export default function ServiceCard({ card, health, metric, id }: Props) {
  // Dynamically resolve lucide icon by name
  const Icon = (LucideIcons as Record<string, React.ComponentType<{ size?: number; className?: string }>>)[card.icon]

  return (
    <div
      id={id}
      className="relative rounded-lg border border-white/10 bg-white/5 p-4 flex flex-col gap-3 hover:bg-white/10 transition-colors"
      style={{ '--card-color': card.color } as React.CSSProperties}
    >
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          {Icon && <Icon size={16} style={{ color: card.color }} />}
          <span className="text-sm font-medium text-white">{card.name}</span>
        </div>
        <div className="flex items-center gap-2">
          {card.aiCallable && (
            <Zap size={12} className="text-amber-400" data-testid="ai-callable" />
          )}
          <span
            data-testid="health-dot"
            className={clsx('w-2 h-2 rounded-full', healthColor[health])}
          />
        </div>
      </div>

      {/* Metric */}
      {metric && (
        <p className="text-xs text-white/50 font-mono">
          {metric.value} {metric.label}
        </p>
      )}

      {/* Action */}
      <a
        href={card.url}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-auto flex items-center gap-1 text-xs text-white/40 hover:text-white/80 transition-colors"
      >
        Launch <ExternalLink size={10} />
      </a>
    </div>
  )
}
```

**Step 4: Run tests**

```bash
npm test
```
Expected: PASS — all 5 ServiceCard tests green.

**Step 5: Commit**

```bash
git add src/components/ServiceCard.tsx src/components/__tests__/ServiceCard.test.tsx
git commit -m "feat(ui): add ServiceCard component with health and metric display"
```

---

### Task 5: CardGrid Component

**Files:**
- Create: `src/components/CardGrid.tsx`
- Create: `src/components/__tests__/CardGrid.test.tsx`

**Step 1: Write the failing test**

```tsx
// src/components/__tests__/CardGrid.test.tsx
import { render, screen } from '@testing-library/react'
import { describe, it, expect } from 'vitest'
import CardGrid from '../CardGrid'
import type { CardConfig } from '@/cards/types'

const mockCards: CardConfig[] = [
  { id: 'a', name: 'Service A', url: 'https://a.com', healthEndpoint: '/h', aiCallable: true, icon: 'Activity', color: '#fff' },
  { id: 'b', name: 'Service B', url: 'https://b.com', healthEndpoint: '/h', aiCallable: false, icon: 'Activity', color: '#fff' },
]

describe('CardGrid', () => {
  it('renders all service cards', () => {
    render(<CardGrid cards={mockCards} healthMap={{}} metricMap={{}} />)
    expect(screen.getByText('Service A')).toBeInTheDocument()
    expect(screen.getByText('Service B')).toBeInTheDocument()
  })

  it('renders empty slot at the end', () => {
    render(<CardGrid cards={mockCards} healthMap={{}} metricMap={{}} />)
    expect(screen.getByTestId('empty-slot')).toBeInTheDocument()
  })
})
```

**Step 2: Run test — expect FAIL**

```bash
npm test
```

**Step 3: Write `src/components/CardGrid.tsx`**

```tsx
import type { CardConfig } from '@/cards/types'
import ServiceCard from './ServiceCard'
import { Plus } from 'lucide-react'

interface Props {
  cards: CardConfig[]
  healthMap: Record<string, 'healthy' | 'unhealthy' | 'loading'>
  metricMap: Record<string, { label: string; value: string } | null>
}

export default function CardGrid({ cards, healthMap, metricMap }: Props) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
      {cards.map((card) => (
        <ServiceCard
          key={card.id}
          id={`card-${card.id}`}
          card={card}
          health={healthMap[card.id] ?? 'loading'}
          metric={metricMap[card.id] ?? null}
        />
      ))}
      {/* Empty slot */}
      <button
        data-testid="empty-slot"
        className="rounded-lg border border-dashed border-white/20 p-4 flex flex-col items-center justify-center gap-2 text-white/30 hover:text-white/60 hover:border-white/40 transition-colors min-h-[120px]"
      >
        <Plus size={20} />
        <span className="text-xs">Add Service</span>
      </button>
    </div>
  )
}
```

**Step 4: Run tests**

```bash
npm test
```
Expected: PASS.

**Step 5: Commit**

```bash
git add src/components/CardGrid.tsx src/components/__tests__/CardGrid.test.tsx
git commit -m "feat(ui): add CardGrid with empty slot"
```

---

### Task 6: Health Polling API Route

**Files:**
- Create: `src/app/api/health/[cardId]/route.ts`
- Create: `src/app/api/health/__tests__/route.test.ts`

**Step 1: Write failing test**

```ts
// src/app/api/health/__tests__/route.test.ts
import { describe, it, expect, vi, beforeEach } from 'vitest'

// Mock getCard
vi.mock('@/cards/registry', () => ({
  getCard: vi.fn((id: string) => {
    if (id === 'anythingllm') return { id: 'anythingllm', url: 'https://ai.tacticdev.com', healthEndpoint: '/api/ping', authEnvVar: 'ANYTHINGLLM_API_KEY' }
    return undefined
  }),
}))

// Mock fetch
const mockFetch = vi.fn()
vi.stubGlobal('fetch', mockFetch)

describe('GET /api/health/[cardId]', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('returns healthy when upstream responds 200', async () => {
    mockFetch.mockResolvedValueOnce({ ok: true, status: 200 })
    const { GET } = await import('../[cardId]/route')
    const req = new Request('http://localhost/api/health/anythingllm')
    const res = await GET(req, { params: Promise.resolve({ cardId: 'anythingllm' }) })
    const body = await res.json()
    expect(body.status).toBe('healthy')
  })

  it('returns unhealthy when upstream fails', async () => {
    mockFetch.mockResolvedValueOnce({ ok: false, status: 503 })
    const { GET } = await import('../[cardId]/route')
    const req = new Request('http://localhost/api/health/anythingllm')
    const res = await GET(req, { params: Promise.resolve({ cardId: 'anythingllm' }) })
    const body = await res.json()
    expect(body.status).toBe('unhealthy')
  })

  it('returns 404 for unknown cardId', async () => {
    const { GET } = await import('../[cardId]/route')
    const req = new Request('http://localhost/api/health/unknown')
    const res = await GET(req, { params: Promise.resolve({ cardId: 'unknown' }) })
    expect(res.status).toBe(404)
  })
})
```

**Step 2: Run test — expect FAIL**

```bash
npm test
```

**Step 3: Write `src/app/api/health/[cardId]/route.ts`**

```ts
import { NextResponse } from 'next/server'
import { getCard } from '@/cards/registry'

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ cardId: string }> }
) {
  const { cardId } = await params
  const card = getCard(cardId)
  if (!card) return NextResponse.json({ error: 'Card not found' }, { status: 404 })

  try {
    const headers: Record<string, string> = {}
    if (card.authEnvVar) {
      const token = process.env[card.authEnvVar]
      if (token) headers['Authorization'] = `Bearer ${token}`
    }
    const res = await fetch(`${card.url}${card.healthEndpoint}`, { headers, signal: AbortSignal.timeout(5000) })
    return NextResponse.json({ status: res.ok ? 'healthy' : 'unhealthy', code: res.status })
  } catch {
    return NextResponse.json({ status: 'unhealthy', code: 0 })
  }
}
```

**Step 4: Run tests**

```bash
npm test
```
Expected: PASS.

**Step 5: Commit**

```bash
git add src/app/api/health/
git commit -m "feat(api): add health proxy route"
```

---

### Task 7: useCardHealth Hook

**Files:**
- Create: `src/hooks/useCardHealth.ts`
- Create: `src/hooks/__tests__/useCardHealth.test.ts`

**Step 1: Write failing test**

```ts
// src/hooks/__tests__/useCardHealth.test.ts
import { renderHook, waitFor } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { useCardHealth } from '../useCardHealth'

const mockFetch = vi.fn()
vi.stubGlobal('fetch', mockFetch)

describe('useCardHealth', () => {
  beforeEach(() => vi.clearAllMocks())

  it('starts as loading', () => {
    mockFetch.mockResolvedValueOnce({ ok: true, json: async () => ({ status: 'healthy' }) })
    const { result } = renderHook(() => useCardHealth('anythingllm'))
    expect(result.current).toBe('loading')
  })

  it('resolves to healthy', async () => {
    mockFetch.mockResolvedValue({ ok: true, json: async () => ({ status: 'healthy' }) })
    const { result } = renderHook(() => useCardHealth('anythingllm'))
    await waitFor(() => expect(result.current).toBe('healthy'))
  })

  it('resolves to unhealthy on failure', async () => {
    mockFetch.mockRejectedValue(new Error('Network error'))
    const { result } = renderHook(() => useCardHealth('anythingllm'))
    await waitFor(() => expect(result.current).toBe('unhealthy'))
  })
})
```

**Step 2: Run test — expect FAIL**

**Step 3: Write `src/hooks/useCardHealth.ts`**

```ts
import { useState, useEffect } from 'react'

type Health = 'healthy' | 'unhealthy' | 'loading'

export function useCardHealth(cardId: string, intervalMs = 30_000): Health {
  const [health, setHealth] = useState<Health>('loading')

  useEffect(() => {
    let cancelled = false
    async function check() {
      try {
        const res = await fetch(`/api/health/${cardId}`)
        const data = await res.json()
        if (!cancelled) setHealth(data.status === 'healthy' ? 'healthy' : 'unhealthy')
      } catch {
        if (!cancelled) setHealth('unhealthy')
      }
    }
    check()
    const interval = setInterval(check, intervalMs)
    return () => { cancelled = true; clearInterval(interval) }
  }, [cardId, intervalMs])

  return health
}
```

**Step 4: Run tests**

```bash
npm test
```
Expected: PASS.

**Step 5: Commit**

```bash
git add src/hooks/
git commit -m "feat(hooks): add useCardHealth with polling"
```

---

### Task 8: Tool Proxy API Route

**Files:**
- Create: `src/app/api/tools/[cardId]/route.ts`

**Step 1: Write `src/app/api/tools/[cardId]/route.ts`**

This route proxies arbitrary requests from the AI agent to a card's service. No tests needed — it's a thin proxy and the integration is covered by the agent tests.

```ts
import { NextResponse } from 'next/server'
import { getCard } from '@/cards/registry'

export async function POST(
  req: Request,
  { params }: { params: Promise<{ cardId: string }> }
) {
  const { cardId } = await params
  const card = getCard(cardId)
  if (!card) return NextResponse.json({ error: 'Card not found' }, { status: 404 })
  if (!card.aiCallable) return NextResponse.json({ error: 'Card is not AI callable' }, { status: 403 })

  const { path, method = 'GET', body } = await req.json() as { path: string; method?: string; body?: unknown }

  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  if (card.authEnvVar) {
    const token = process.env[card.authEnvVar]
    if (token) headers['Authorization'] = `Bearer ${token}`
  }

  try {
    const upstream = await fetch(`${card.url}${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(15_000),
    })
    const data = await upstream.json()
    return NextResponse.json({ ok: upstream.ok, status: upstream.status, data })
  } catch (err) {
    return NextResponse.json({ ok: false, error: String(err) }, { status: 502 })
  }
}
```

**Step 2: Commit**

```bash
git add src/app/api/tools/
git commit -m "feat(api): add tool proxy route for AI agent"
```

---

### Task 9: Claude Agent SSE Endpoint

**Files:**
- Create: `src/app/api/agent/route.ts`
- Create: `src/app/api/agent/__tests__/route.test.ts`

**Step 1: Write failing test**

```ts
// src/app/api/agent/__tests__/route.test.ts
import { describe, it, expect, vi } from 'vitest'

vi.mock('@anthropic-ai/sdk', () => ({
  default: class MockAnthropic {
    messages = {
      stream: vi.fn().mockReturnValue({
        async *[Symbol.asyncIterator]() {
          yield { type: 'content_block_delta', delta: { type: 'text_delta', text: 'Hello' } }
          yield { type: 'message_stop' }
        },
        finalMessage: vi.fn().mockResolvedValue({ stop_reason: 'end_turn', content: [{ type: 'text', text: 'Hello' }] }),
      }),
    }
  },
}))

describe('POST /api/agent', () => {
  it('returns a streaming response', async () => {
    const { POST } = await import('../route')
    const req = new Request('http://localhost/api/agent', {
      method: 'POST',
      body: JSON.stringify({ messages: [{ role: 'user', content: 'hello' }] }),
    })
    const res = await POST(req)
    expect(res.headers.get('content-type')).toContain('text/event-stream')
  })
})
```

**Step 2: Run test — expect FAIL**

**Step 3: Write `src/app/api/agent/route.ts`**

```ts
import Anthropic from '@anthropic-ai/sdk'
import { getAiCallableCards } from '@/cards/registry'

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

function buildTools(): Anthropic.Tool[] {
  return getAiCallableCards().map((card) => ({
    name: `call_${card.id}`,
    description: `Call ${card.name} service. Use this to interact with ${card.name}.`,
    input_schema: {
      type: 'object' as const,
      properties: {
        path: { type: 'string', description: 'API path to call, e.g. /api/v1/workspaces' },
        method: { type: 'string', enum: ['GET', 'POST', 'PUT', 'DELETE'], default: 'GET' },
        body: { type: 'object', description: 'Request body for POST/PUT requests' },
      },
      required: ['path'],
    },
  }))
}

async function executeTool(toolName: string, input: Record<string, unknown>): Promise<string> {
  const cardId = toolName.replace('call_', '')
  const res = await fetch(`${process.env.NEXTAUTH_URL ?? 'http://localhost:3000'}/api/tools/${cardId}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  })
  const data = await res.json()
  return JSON.stringify(data)
}

export async function POST(req: Request) {
  const { messages } = await req.json() as { messages: Anthropic.MessageParam[] }

  const encoder = new TextEncoder()
  const stream = new ReadableStream({
    async start(controller) {
      const send = (event: string, data: string) => {
        controller.enqueue(encoder.encode(`event: ${event}\ndata: ${data}\n\n`))
      }

      try {
        let currentMessages = [...messages]

        // Agentic loop — keep going until end_turn or no more tool calls
        while (true) {
          const response = await anthropic.messages.create({
            model: 'claude-sonnet-4-6',
            max_tokens: 4096,
            system: 'You are the Axle AI agent. You have access to the TacticDev service suite. Use the available tools to fulfill user requests. Be concise.',
            messages: currentMessages,
            tools: buildTools(),
          })

          // Stream text deltas
          for (const block of response.content) {
            if (block.type === 'text') {
              send('text', JSON.stringify({ text: block.text }))
            }
            if (block.type === 'tool_use') {
              send('tool_start', JSON.stringify({ id: block.id, name: block.name, input: block.input }))
            }
          }

          if (response.stop_reason === 'end_turn') break

          if (response.stop_reason === 'tool_use') {
            const toolResults: Anthropic.ToolResultBlockParam[] = []
            for (const block of response.content) {
              if (block.type === 'tool_use') {
                const result = await executeTool(block.name, block.input as Record<string, unknown>)
                send('tool_result', JSON.stringify({ id: block.id, result }))
                toolResults.push({ type: 'tool_result', tool_use_id: block.id, content: result })
              }
            }
            currentMessages = [
              ...currentMessages,
              { role: 'assistant', content: response.content },
              { role: 'user', content: toolResults },
            ]
          } else {
            break
          }
        }

        send('done', '{}')
      } catch (err) {
        send('error', JSON.stringify({ message: String(err) }))
      } finally {
        controller.close()
      }
    },
  })

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
    },
  })
}
```

**Step 4: Run tests**

```bash
npm test
```
Expected: PASS.

**Step 5: Commit**

```bash
git add src/app/api/agent/
git commit -m "feat(api): add Claude agent SSE endpoint with tool-calling loop"
```

---

### Task 10: useAgentStream Hook

**Files:**
- Create: `src/hooks/useAgentStream.ts`
- Create: `src/hooks/__tests__/useAgentStream.test.ts`

**Step 1: Write failing test**

```ts
// src/hooks/__tests__/useAgentStream.test.ts
import { renderHook, act } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import { useAgentStream } from '../useAgentStream'

describe('useAgentStream', () => {
  it('starts idle', () => {
    const { result } = renderHook(() => useAgentStream())
    expect(result.current.status).toBe('idle')
    expect(result.current.messages).toHaveLength(0)
  })

  it('adds user message on send', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      body: new ReadableStream({ start(c) { c.close() } }),
    }))
    const { result } = renderHook(() => useAgentStream())
    await act(async () => { await result.current.send('hello') })
    expect(result.current.messages[0]).toMatchObject({ role: 'user', content: 'hello' })
  })
})
```

**Step 2: Run test — expect FAIL**

**Step 3: Write `src/hooks/useAgentStream.ts`**

```ts
import { useState, useCallback, useRef } from 'react'

type Status = 'idle' | 'streaming' | 'error'

interface Message {
  role: 'user' | 'assistant'
  content: string
}

interface ActiveTool {
  id: string
  name: string
  cardId: string
}

export function useAgentStream() {
  const [messages, setMessages] = useState<Message[]>([])
  const [status, setStatus] = useState<Status>('idle')
  const [activeTools, setActiveTools] = useState<ActiveTool[]>([])
  const historyRef = useRef<{ role: string; content: string }[]>([])

  const send = useCallback(async (input: string) => {
    const userMessage: Message = { role: 'user', content: input }
    setMessages((prev) => [...prev, userMessage])
    historyRef.current = [...historyRef.current, { role: 'user', content: input }]
    setStatus('streaming')
    setActiveTools([])

    let assistantText = ''

    try {
      const res = await fetch('/api/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: historyRef.current }),
      })
      if (!res.body) throw new Error('No response body')

      const reader = res.body.getReader()
      const decoder = new TextDecoder()

      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        const chunk = decoder.decode(value)
        const lines = chunk.split('\n')
        for (const line of lines) {
          if (line.startsWith('event: text')) continue
          if (line.startsWith('data: ')) {
            try {
              const payload = JSON.parse(line.slice(6))
              if (payload.text) {
                assistantText += payload.text
                setMessages((prev) => {
                  const last = prev[prev.length - 1]
                  if (last?.role === 'assistant') {
                    return [...prev.slice(0, -1), { role: 'assistant', content: assistantText }]
                  }
                  return [...prev, { role: 'assistant', content: assistantText }]
                })
              }
              if (payload.name) {
                const cardId = payload.name.replace('call_', '')
                setActiveTools((prev) => [...prev, { id: payload.id, name: payload.name, cardId }])
              }
            } catch { /* ignore parse errors on partial chunks */ }
          }
        }
      }

      historyRef.current = [...historyRef.current, { role: 'assistant', content: assistantText }]
      // Keep last 10 exchanges (20 messages)
      if (historyRef.current.length > 20) historyRef.current = historyRef.current.slice(-20)
      setStatus('idle')
    } catch (err) {
      setStatus('error')
      console.error('Agent stream error:', err)
    } finally {
      setActiveTools([])
    }
  }, [])

  return { messages, status, activeTools, send }
}
```

**Step 4: Run tests**

```bash
npm test
```
Expected: PASS.

**Step 5: Commit**

```bash
git add src/hooks/useAgentStream.ts src/hooks/__tests__/useAgentStream.test.ts
git commit -m "feat(hooks): add useAgentStream with SSE parsing and history"
```

---

### Task 11: CommandBar + SessionPanel Components

**Files:**
- Create: `src/components/CommandBar.tsx`
- Create: `src/components/SessionPanel.tsx`
- Create: `src/components/__tests__/CommandBar.test.tsx`

**Step 1: Write failing test**

```tsx
// src/components/__tests__/CommandBar.test.tsx
import { render, screen, fireEvent } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import CommandBar from '../CommandBar'

describe('CommandBar', () => {
  it('renders the input', () => {
    render(<CommandBar onSend={vi.fn()} status="idle" />)
    expect(screen.getByPlaceholderText(/ask axle/i)).toBeInTheDocument()
  })

  it('calls onSend with input value on submit', () => {
    const onSend = vi.fn()
    render(<CommandBar onSend={onSend} status="idle" />)
    const input = screen.getByPlaceholderText(/ask axle/i)
    fireEvent.change(input, { target: { value: 'hello axle' } })
    fireEvent.submit(input.closest('form')!)
    expect(onSend).toHaveBeenCalledWith('hello axle')
  })

  it('disables input while streaming', () => {
    render(<CommandBar onSend={vi.fn()} status="streaming" />)
    expect(screen.getByPlaceholderText(/ask axle/i)).toBeDisabled()
  })
})
```

**Step 2: Run test — expect FAIL**

**Step 3: Write `src/components/CommandBar.tsx`**

```tsx
'use client'
import { useState, type FormEvent } from 'react'
import { Send, Loader2 } from 'lucide-react'

interface Props {
  onSend: (message: string) => void
  status: 'idle' | 'streaming' | 'error'
}

export default function CommandBar({ onSend, status }: Props) {
  const [value, setValue] = useState('')
  const isStreaming = status === 'streaming'

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!value.trim() || isStreaming) return
    onSend(value.trim())
    setValue('')
  }

  return (
    <form onSubmit={handleSubmit} className="w-full flex items-center gap-2 rounded-xl border border-white/20 bg-white/5 px-4 py-3 focus-within:border-white/40 transition-colors">
      <input
        className="flex-1 bg-transparent text-white placeholder:text-white/30 text-sm outline-none disabled:opacity-50"
        placeholder="Ask Axle anything — it routes to the right service..."
        value={value}
        onChange={(e) => setValue(e.target.value)}
        disabled={isStreaming}
      />
      <button
        type="submit"
        disabled={isStreaming || !value.trim()}
        className="text-white/40 hover:text-white disabled:opacity-30 transition-colors"
      >
        {isStreaming ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
      </button>
    </form>
  )
}
```

**Step 4: Write `src/components/SessionPanel.tsx`**

```tsx
'use client'
import { useEffect, useRef } from 'react'
import { clsx } from 'clsx'

interface Message { role: 'user' | 'assistant'; content: string }

interface Props {
  messages: Message[]
  className?: string
}

export default function SessionPanel({ messages, className }: Props) {
  const bottomRef = useRef<HTMLDivElement>(null)
  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages])

  if (messages.length === 0) return null

  return (
    <div className={clsx('flex flex-col gap-3 max-h-64 overflow-y-auto', className)}>
      {messages.map((msg, i) => (
        <div key={i} className={clsx('text-sm', msg.role === 'user' ? 'text-white/60 text-right' : 'text-white')}>
          <span className={clsx('inline-block px-3 py-2 rounded-lg', msg.role === 'user' ? 'bg-white/10' : 'bg-indigo-500/20')}>
            {msg.content}
          </span>
        </div>
      ))}
      <div ref={bottomRef} />
    </div>
  )
}
```

**Step 5: Run tests**

```bash
npm test
```
Expected: PASS.

**Step 6: Commit**

```bash
git add src/components/CommandBar.tsx src/components/SessionPanel.tsx src/components/__tests__/CommandBar.test.tsx
git commit -m "feat(ui): add CommandBar and SessionPanel components"
```

---

### Task 12: RoutingLines (Animated Connections)

**Files:**
- Create: `src/components/RoutingLines.tsx`

No unit tests — this is pure visual. Manual verification only.

**Write `src/components/RoutingLines.tsx`**

```tsx
'use client'
import { useEffect, useRef, useState } from 'react'

interface Props {
  activeCardIds: string[]       // card IDs currently being called by AI
  commandBarRef: React.RefObject<HTMLElement | null>
}

interface Line { x1: number; y1: number; x2: number; y2: number; key: string }

export default function RoutingLines({ activeCardIds, commandBarRef }: Props) {
  const [lines, setLines] = useState<Line[]>([])
  const svgRef = useRef<SVGSVGElement>(null)

  useEffect(() => {
    if (!commandBarRef.current || activeCardIds.length === 0) {
      setLines([])
      return
    }
    const barRect = commandBarRef.current.getBoundingClientRect()
    const barX = barRect.left + barRect.width / 2
    const barY = barRect.top + barRect.height / 2

    const newLines: Line[] = []
    for (const cardId of activeCardIds) {
      const el = document.getElementById(`card-${cardId}`)
      if (!el) continue
      const rect = el.getBoundingClientRect()
      newLines.push({
        x1: barX, y1: barY,
        x2: rect.left + rect.width / 2,
        y2: rect.top + rect.height / 2,
        key: cardId,
      })
    }
    setLines(newLines)
  }, [activeCardIds, commandBarRef])

  if (lines.length === 0) return null

  return (
    <svg
      ref={svgRef}
      className="pointer-events-none fixed inset-0 z-50 w-full h-full"
      style={{ mixBlendMode: 'screen' }}
    >
      <defs>
        <filter id="glow">
          <feGaussianBlur stdDeviation="3" result="coloredBlur" />
          <feMerge><feMergeNode in="coloredBlur" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
      </defs>
      {lines.map((line) => (
        <line
          key={line.key}
          x1={line.x1} y1={line.y1}
          x2={line.x2} y2={line.y2}
          stroke="#6366f1"
          strokeWidth="1.5"
          strokeDasharray="6 3"
          filter="url(#glow)"
          className="animate-pulse"
          opacity="0.7"
        />
      ))}
    </svg>
  )
}
```

**Commit**

```bash
git add src/components/RoutingLines.tsx
git commit -m "feat(ui): add RoutingLines animated SVG connections"
```

---

### Task 13: JWT Auth

**Files:**
- Create: `src/lib/auth.ts`
- Create: `src/app/api/auth/route.ts`
- Create: `src/app/login/page.tsx`
- Create: `src/middleware.ts`

**Step 1: Write `src/lib/auth.ts`**

```ts
import { SignJWT, jwtVerify } from 'jose'

const secret = new TextEncoder().encode(process.env.JWT_SECRET ?? 'dev-secret-change-me')

export async function signToken(payload: Record<string, unknown>): Promise<string> {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setExpirationTime('30d')
    .sign(secret)
}

export async function verifyToken(token: string): Promise<boolean> {
  try {
    await jwtVerify(token, secret)
    return true
  } catch {
    return false
  }
}
```

**Step 2: Write `src/app/api/auth/route.ts`**

```ts
import { NextResponse } from 'next/server'
import { signToken } from '@/lib/auth'

export async function POST(req: Request) {
  const { password } = await req.json() as { password: string }
  if (password !== process.env.AXLE_PASSWORD) {
    return NextResponse.json({ error: 'Invalid password' }, { status: 401 })
  }
  const token = await signToken({ sub: 'admin' })
  const res = NextResponse.json({ ok: true })
  res.cookies.set('axle_token', token, { httpOnly: true, secure: true, sameSite: 'lax', maxAge: 60 * 60 * 24 * 30 })
  return res
}
```

**Step 3: Write `src/middleware.ts`**

```ts
import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { verifyToken } from '@/lib/auth'

const PUBLIC = ['/login', '/api/auth']

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl
  if (PUBLIC.some((p) => pathname.startsWith(p))) return NextResponse.next()

  const token = req.cookies.get('axle_token')?.value
  if (!token || !(await verifyToken(token))) {
    return NextResponse.redirect(new URL('/login', req.url))
  }
  return NextResponse.next()
}

export const config = { matcher: ['/((?!_next|favicon.ico).*)'] }
```

**Step 4: Write `src/app/login/page.tsx`**

```tsx
'use client'
import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'

export default function LoginPage() {
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const router = useRouter()

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')
    const res = await fetch('/api/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    })
    if (res.ok) {
      router.push('/')
    } else {
      setError('Invalid password')
    }
  }

  return (
    <main className="min-h-screen bg-zinc-950 flex items-center justify-center">
      <form onSubmit={handleSubmit} className="flex flex-col gap-4 w-80">
        <h1 className="text-white text-2xl font-bold tracking-tight text-center">Axle</h1>
        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="bg-white/5 border border-white/20 rounded-lg px-4 py-3 text-white placeholder:text-white/30 outline-none focus:border-white/40"
        />
        {error && <p className="text-red-400 text-sm text-center">{error}</p>}
        <button type="submit" className="bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg py-3 text-sm font-medium transition-colors">
          Enter
        </button>
      </form>
    </main>
  )
}
```

**Step 5: Commit**

```bash
git add src/lib/auth.ts src/app/api/auth/ src/app/login/ src/middleware.ts
git commit -m "feat(auth): add JWT auth with login page and middleware"
```

---

### Task 14: Main Page Assembly

**Files:**
- Modify: `src/app/page.tsx`
- Modify: `src/app/layout.tsx`

**Step 1: Write `src/app/layout.tsx`**

```tsx
import type { Metadata } from 'next'
import { GeistMono } from 'geist/font/mono'
import './globals.css'

export const metadata: Metadata = {
  title: 'Axle',
  description: 'TacticDev control hub',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={GeistMono.variable}>
      <body className="bg-zinc-950 text-white antialiased min-h-screen">
        {children}
      </body>
    </html>
  )
}
```

Install Geist font if not included:
```bash
npm install geist
```

**Step 2: Write `src/app/page.tsx`**

```tsx
'use client'
import { useRef } from 'react'
import { getAllCards } from '@/cards/registry'
import CardGrid from '@/components/CardGrid'
import CommandBar from '@/components/CommandBar'
import SessionPanel from '@/components/SessionPanel'
import RoutingLines from '@/components/RoutingLines'
import { useCardHealth } from '@/hooks/useCardHealth'
import { useAgentStream } from '@/hooks/useAgentStream'

// Per-card health wrapper
function CardHealthProvider({ children }: { children: (healthMap: Record<string, 'healthy'|'unhealthy'|'loading'>) => React.ReactNode }) {
  const cards = getAllCards()
  const h: Record<string, 'healthy'|'unhealthy'|'loading'> = {}
  for (const card of cards) {
    // eslint-disable-next-line react-hooks/rules-of-hooks
    h[card.id] = useCardHealth(card.id)
  }
  return <>{children(h)}</>
}

export default function AxlePage() {
  const cards = getAllCards()
  const commandBarRef = useRef<HTMLElement>(null)
  const { messages, status, activeTools, send } = useAgentStream()
  const activeCardIds = activeTools.map((t) => t.cardId)

  return (
    <main className="min-h-screen p-6 flex flex-col gap-6 max-w-7xl mx-auto">
      {/* Header */}
      <header className="flex items-center justify-between">
        <h1 className="text-2xl font-bold tracking-tighter font-mono">
          <span className="text-indigo-400">AX</span>LE
        </h1>
        <span className="text-xs text-white/30 font-mono">TacticDev Control Hub</span>
      </header>

      {/* Command Bar */}
      <section ref={commandBarRef as React.RefObject<HTMLElement>}>
        <CommandBar onSend={send} status={status} />
        <SessionPanel messages={messages} className="mt-3" />
      </section>

      {/* Card Grid */}
      <CardHealthProvider>
        {(healthMap) => (
          <CardGrid
            cards={cards}
            healthMap={healthMap}
            metricMap={{}}
          />
        )}
      </CardHealthProvider>

      {/* Routing Lines */}
      <RoutingLines activeCardIds={activeCardIds} commandBarRef={commandBarRef} />
    </main>
  )
}
```

**Step 3: Run all tests**

```bash
npm test
```
Expected: All PASS.

**Step 4: Run dev server locally to verify visually**

```bash
cp .env.example .env.local
# Edit .env.local — add ANTHROPIC_API_KEY and AXLE_PASSWORD
npm run dev
```
Open `http://localhost:3000`. Login page → password → dashboard with cards.

**Step 5: Commit**

```bash
git add src/app/
git commit -m "feat(ui): assemble main Axle dashboard page"
```

---

### Task 15: Environment Config

**Files:**
- Create: `.env.example`
- Create: `.gitignore` update

**Step 1: Write `.env.example`**

```bash
# AI
ANTHROPIC_API_KEY=sk-ant-...

# Auth
JWT_SECRET=your-jwt-secret-here
AXLE_PASSWORD=your-dashboard-password

# Card API Keys
ANYTHINGLLM_API_KEY=<your key>
GITHUB_TOKEN=gho_...
SLACK_BOT_TOKEN=xoxb-...

# Internal (Next.js needs to self-call for tool proxy in agent loop)
NEXTAUTH_URL=http://localhost:3000
```

**Step 2: Ensure .env.local is gitignored**

```bash
grep -q ".env.local" .gitignore || echo ".env.local" >> .gitignore
```

**Step 3: Commit**

```bash
git add .env.example .gitignore
git commit -m "chore: add env config example"
```

---

### Task 16: Dockerfile + Compose

**Files:**
- Create: `Dockerfile`
- Create: `compose.yml`

**Step 1: Write `Dockerfile`**

```dockerfile
FROM node:20-alpine AS deps
WORKDIR /app
COPY package*.json ./
RUN npm ci

FROM node:20-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
COPY --from=builder /app/public ./public
EXPOSE 3000
CMD ["node", "server.js"]
```

**Step 2: Enable standalone output in `next.config.ts`**

```ts
import type { NextConfig } from 'next'
const nextConfig: NextConfig = {
  output: 'standalone',
}
export default nextConfig
```

**Step 3: Write `compose.yml`**

```yaml
services:
  axle:
    build: .
    container_name: axle
    restart: unless-stopped
    env_file: .env
    networks:
      - edge
    healthcheck:
      test: ["CMD-SHELL", "wget -qO- http://localhost:3000/ || exit 1"]
      interval: 30s
      timeout: 10s
      retries: 3
      start_period: 30s

networks:
  edge:
    external: true
    name: edge
```

**Step 4: Run build to verify Dockerfile works**

```bash
npm run build
```
Expected: Build succeeds, `.next/standalone` directory created.

**Step 5: Commit**

```bash
git add Dockerfile compose.yml next.config.ts
git commit -m "feat(deploy): add Dockerfile with standalone output and compose.yml"
```

---

### Task 17: Deploy to Forge

**Step 1: Create directory on forge**

```bash
ssh -i ~/.ssh/oracle_rsa ubuntu@129.146.7.206 "mkdir -p /home/ubuntu/00_INBOX/axle"
```

**Step 2: Copy files to forge**

```bash
rsync -avz --exclude node_modules --exclude .next --exclude .git \
  /home/tyler/Projects/Dev/axle/ \
  ubuntu@129.146.7.206:/home/ubuntu/00_INBOX/axle/ \
  -e "ssh -i ~/.ssh/oracle_rsa"
```

**Step 3: Create .env on forge**

```bash
ssh -i ~/.ssh/oracle_rsa ubuntu@129.146.7.206 "cat > /home/ubuntu/00_INBOX/axle/.env" << 'EOF'
ANTHROPIC_API_KEY=<your key>
JWT_SECRET=<generate e.g. openssl rand -hex 32>
AXLE_PASSWORD=<your password>
ANYTHINGLLM_API_KEY=<your key>
GITHUB_TOKEN=<your token>
SLACK_BOT_TOKEN=<your token>
NEXTAUTH_URL=https://axle.tacticdev.com
EOF
```

**Step 4: Build and start on forge**

```bash
ssh -i ~/.ssh/oracle_rsa ubuntu@129.146.7.206 "cd /home/ubuntu/00_INBOX/axle && docker compose build && docker compose up -d"
```

**Step 5: Add Caddy route**

```bash
ssh -i ~/.ssh/oracle_rsa ubuntu@129.146.7.206 "cat >> /home/ubuntu/00_INBOX/hexops/infra/caddy/Caddyfile" << 'EOF'

axle.tacticdev.com {
    reverse_proxy axle:3000
}
EOF
```

```bash
ssh -i ~/.ssh/oracle_rsa ubuntu@129.146.7.206 "docker exec caddy caddy reload --config /etc/caddy/Caddyfile"
```

**Step 6: Add DNS A record in Hostinger**

In Hostinger DNS panel: add `axle` A record → `129.146.7.206`, TTL 300.

**Step 7: Verify**

```bash
ssh -i ~/.ssh/oracle_rsa ubuntu@129.146.7.206 "docker ps | grep axle && docker logs axle --tail 20"
```
Then open `https://axle.tacticdev.com` in browser.

**Step 8: Final commit tag**

```bash
cd /home/tyler/Projects/Dev/axle
git tag v0.1.0
git commit --allow-empty -m "release: v0.1.0 — Axle initial deploy"
```

---

## Summary

| Task | Deliverable |
|------|-------------|
| 1 | Next.js scaffold + Vitest |
| 2 | Card type + registry |
| 3 | 6 card configs |
| 4 | ServiceCard component |
| 5 | CardGrid component |
| 6 | Health proxy API |
| 7 | useCardHealth hook |
| 8 | Tool proxy API |
| 9 | Claude agent SSE endpoint |
| 10 | useAgentStream hook |
| 11 | CommandBar + SessionPanel |
| 12 | RoutingLines animation |
| 13 | JWT auth |
| 14 | Main page assembly |
| 15 | Env config |
| 16 | Dockerfile + compose |
| 17 | Deploy to forge |
