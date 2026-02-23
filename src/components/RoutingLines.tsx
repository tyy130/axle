"use client";

import { useEffect, useRef, useState } from "react";

interface Line {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  cardId: string;
}

interface RoutingLinesProps {
  activeCards: Set<string>;
  commandBarSelector?: string;
}

export function RoutingLines({
  activeCards,
  commandBarSelector = '[data-testid="command-bar"]',
}: RoutingLinesProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [lines, setLines] = useState<Line[]>([]);

  useEffect(() => {
    if (activeCards.size === 0) {
      setLines([]);
      return;
    }

    function computeLines() {
      const bar = document.querySelector(commandBarSelector);
      if (!bar) return;

      const barRect = bar.getBoundingClientRect();
      const barCenter = {
        x: barRect.left + barRect.width / 2,
        y: barRect.bottom,
      };

      const newLines: Line[] = [];

      activeCards.forEach((cardId) => {
        const cardEl = document.querySelector(`[data-card-id="${cardId}"]`);
        if (!cardEl) return;

        const cardRect = cardEl.getBoundingClientRect();
        newLines.push({
          x1: barCenter.x,
          y1: barCenter.y,
          x2: cardRect.left + cardRect.width / 2,
          y2: cardRect.top,
          cardId,
        });
      });

      setLines(newLines);
    }

    computeLines();
    const id = setInterval(computeLines, 100);
    window.addEventListener("resize", computeLines);

    return () => {
      clearInterval(id);
      window.removeEventListener("resize", computeLines);
    };
  }, [activeCards, commandBarSelector]);

  if (lines.length === 0) return null;

  return (
    <svg
      ref={svgRef}
      data-testid="routing-lines"
      className="pointer-events-none fixed inset-0 z-50 h-full w-full"
    >
      <defs>
        <filter id="glow">
          <feGaussianBlur stdDeviation="3" result="coloredBlur" />
          <feMerge>
            <feMergeNode in="coloredBlur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      {lines.map((line) => (
        <line
          key={line.cardId}
          x1={line.x1}
          y1={line.y1}
          x2={line.x2}
          y2={line.y2}
          stroke="#6366f1"
          strokeWidth="2"
          strokeDasharray="6 3"
          filter="url(#glow)"
          className="animate-pulse"
        />
      ))}
    </svg>
  );
}
