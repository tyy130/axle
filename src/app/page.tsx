"use client";

import { CommandBar } from "@/components/CommandBar";
import { SessionPanel } from "@/components/SessionPanel";
import { CardGrid } from "@/components/CardGrid";
import { RoutingLines } from "@/components/RoutingLines";
import { useAgentStream } from "@/hooks/useAgentStream";

export default function DashboardPage() {
  const { messages, activeTools, isStreaming, send } = useAgentStream();

  return (
    <div className="mx-auto flex min-h-screen max-w-6xl flex-col gap-6 px-4 py-8">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Axle</h1>
          <p className="text-sm text-zinc-500">TacticDev Operations</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="inline-block h-2 w-2 rounded-full bg-green-400" />
          <span className="font-mono text-xs text-zinc-400">connected</span>
        </div>
      </header>

      <CommandBar onSend={send} isStreaming={isStreaming} />
      <SessionPanel messages={messages} />
      <CardGrid activeCards={activeTools} />
      <RoutingLines activeCards={activeTools} />
    </div>
  );
}
