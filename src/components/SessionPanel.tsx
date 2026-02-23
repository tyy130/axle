"use client";

import type { AgentMessage } from "@/hooks/useAgentStream";
import { useEffect, useRef } from "react";
import { User, Bot, Wrench, AlertCircle } from "lucide-react";

interface SessionPanelProps {
  messages: AgentMessage[];
}

export function SessionPanel({ messages }: SessionPanelProps) {
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  if (messages.length === 0) return null;

  return (
    <div
      data-testid="session-panel"
      className="max-h-96 overflow-y-auto rounded-xl border border-zinc-800 bg-zinc-900 p-4"
    >
      <div className="space-y-3">
        {messages.map((msg, i) => (
          <MessageBubble key={i} message={msg} />
        ))}
        <div ref={endRef} />
      </div>
    </div>
  );
}

function MessageBubble({ message }: { message: AgentMessage }) {
  switch (message.type) {
    case "user":
      return (
        <div className="flex gap-3">
          <User className="mt-0.5 h-4 w-4 shrink-0 text-zinc-400" />
          <p className="text-sm text-zinc-300">{message.text}</p>
        </div>
      );
    case "assistant":
      return (
        <div className="flex gap-3">
          <Bot className="mt-0.5 h-4 w-4 shrink-0 text-indigo-400" />
          <p className="text-sm text-zinc-200">{message.text}</p>
        </div>
      );
    case "tool_start":
      return (
        <div className="flex gap-3 font-mono text-xs text-amber-400">
          <Wrench className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>
            Calling {message.cardId}
            {message.input ? `: ${JSON.stringify(message.input)}` : ""}
          </span>
        </div>
      );
    case "tool_result":
      return (
        <div className="flex gap-3 font-mono text-xs text-green-400">
          <Wrench className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>
            {message.cardId} responded:{" "}
            {typeof message.result === "object"
              ? JSON.stringify(message.result).slice(0, 200)
              : String(message.result)}
          </span>
        </div>
      );
    case "error":
      return (
        <div className="flex gap-3 text-red-400">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <p className="text-sm">{message.text}</p>
        </div>
      );
    default:
      return null;
  }
}
