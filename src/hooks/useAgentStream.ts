"use client";

import { useState, useCallback, useRef } from "react";

export interface AgentMessage {
  type: "user" | "assistant" | "tool_start" | "tool_result" | "error";
  text?: string;
  cardId?: string;
  toolId?: string;
  input?: unknown;
  result?: unknown;
}

interface AgentStreamState {
  messages: AgentMessage[];
  activeTools: Set<string>;
  isStreaming: boolean;
  send: (message: string) => void;
}

export function useAgentStream(): AgentStreamState {
  const [messages, setMessages] = useState<AgentMessage[]>([]);
  const [activeTools, setActiveTools] = useState<Set<string>>(new Set());
  const [isStreaming, setIsStreaming] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const send = useCallback(async (message: string) => {
    if (abortRef.current) {
      abortRef.current.abort();
    }

    const controller = new AbortController();
    abortRef.current = controller;

    setIsStreaming(true);
    setMessages((prev) => [...prev, { type: "user", text: message }]);
    setActiveTools(new Set());

    try {
      const res = await fetch("/api/agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message }),
        signal: controller.signal,
      });

      if (!res.ok) {
        const err = await res.json();
        setMessages((prev) => [
          ...prev,
          { type: "error", text: err.error || "Request failed" },
        ]);
        setIsStreaming(false);
        return;
      }

      const reader = res.body?.getReader();
      if (!reader) {
        setIsStreaming(false);
        return;
      }

      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        let eventType = "";
        for (const line of lines) {
          if (line.startsWith("event: ")) {
            eventType = line.slice(7);
          } else if (line.startsWith("data: ") && eventType) {
            const data = JSON.parse(line.slice(6));

            switch (eventType) {
              case "text":
                setMessages((prev) => [
                  ...prev,
                  { type: "assistant", text: data.text },
                ]);
                break;
              case "tool_start":
                setActiveTools((prev) => new Set(prev).add(data.cardId));
                setMessages((prev) => [
                  ...prev,
                  {
                    type: "tool_start",
                    cardId: data.cardId,
                    toolId: data.toolId,
                    input: data.input,
                  },
                ]);
                break;
              case "tool_result":
                setActiveTools((prev) => {
                  const next = new Set(prev);
                  next.delete(data.cardId);
                  return next;
                });
                setMessages((prev) => [
                  ...prev,
                  {
                    type: "tool_result",
                    cardId: data.cardId,
                    toolId: data.toolId,
                    result: data.result,
                  },
                ]);
                break;
              case "error":
                setMessages((prev) => [
                  ...prev,
                  { type: "error", text: data.error },
                ]);
                break;
              case "done":
                break;
            }
            eventType = "";
          }
        }
      }
    } catch (err) {
      if (err instanceof Error && err.name !== "AbortError") {
        setMessages((prev) => [
          ...prev,
          { type: "error", text: err.message },
        ]);
      }
    } finally {
      setIsStreaming(false);
      setActiveTools(new Set());
      abortRef.current = null;
    }
  }, []);

  return { messages, activeTools, isStreaming, send };
}
