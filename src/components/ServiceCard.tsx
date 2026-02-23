"use client";

import { useCardHealth, HealthStatus } from "@/hooks/useCardHealth";
import type { CardConfig } from "@/cards/types";
import {
  Brain,
  GitGraph,
  Hexagon,
  Activity,
  Github,
  MessageSquare,
  Zap,
  ExternalLink,
  Box,
} from "lucide-react";
import React, { ComponentType } from "react";

const ICON_MAP: Record<string, ComponentType<{ className?: string; style?: React.CSSProperties }>> = {
  Brain,
  GitGraph,
  Hexagon,
  Activity,
  Github,
  MessageSquare,
  Box,
};

function HealthDot({ status }: { status: HealthStatus }) {
  const colors: Record<HealthStatus, string> = {
    healthy: "bg-green-400",
    unhealthy: "bg-red-400",
    loading: "bg-amber-400 animate-pulse",
    unknown: "bg-zinc-500",
  };

  return (
    <span
      data-testid="health-dot"
      data-status={status}
      className={`inline-block h-2.5 w-2.5 rounded-full ${colors[status]}`}
    />
  );
}

interface ServiceCardProps {
  card: CardConfig;
  isActive?: boolean;
}

export function ServiceCard({ card, isActive }: ServiceCardProps) {
  const { status } = useCardHealth(card.id);
  const Icon = ICON_MAP[card.icon] ?? Box;

  return (
    <a
      href={card.url}
      target="_blank"
      rel="noopener noreferrer"
      data-testid={`card-${card.id}`}
      data-card-id={card.id}
      className={`group relative flex flex-col gap-3 rounded-xl border p-5 transition-all duration-200 hover:scale-[1.02] ${
        isActive
          ? "border-indigo-500 shadow-lg shadow-indigo-500/20"
          : "border-zinc-800 hover:border-zinc-700"
      } bg-zinc-900`}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          {Icon && (
            <div
              className="flex h-9 w-9 items-center justify-center rounded-lg"
              style={{ backgroundColor: `${card.color}20` }}
            >
              <Icon className="h-5 w-5" style={{ color: card.color }} />
            </div>
          )}
          <div>
            <div className="flex items-center gap-2">
              <span className="font-medium text-white">{card.name}</span>
              {card.aiCallable && (
                <Zap
                  data-testid="ai-callable-icon"
                  className="h-3.5 w-3.5 text-amber-400"
                />
              )}
            </div>
            <span className="font-mono text-xs text-zinc-500">{card.id}</span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <HealthDot status={status} />
          <ExternalLink className="h-4 w-4 text-zinc-600 opacity-0 transition-opacity group-hover:opacity-100" />
        </div>
      </div>
    </a>
  );
}
