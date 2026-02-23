"use client";

import { useState, useEffect } from "react";
import { getAllCards } from "@/cards/registry";
import { getCustomCards } from "@/lib/customCards";
import { ServiceCard } from "./ServiceCard";
import { AddServiceDialog } from "./AddServiceDialog";
import { Plus } from "lucide-react";
import type { CardConfig } from "@/cards/types";

interface CardGridProps {
  activeCards?: Set<string>;
}

export function CardGrid({ activeCards = new Set() }: CardGridProps) {
  const [customCards, setCustomCards] = useState<CardConfig[]>([]);
  const [addOpen, setAddOpen] = useState(false);

  useEffect(() => {
    setCustomCards(getCustomCards());
  }, []);

  const cards = [...getAllCards(), ...customCards];

  function handleAdded() {
    setCustomCards(getCustomCards());
  }

  return (
    <>
      <div
        data-testid="card-grid"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
      >
        {cards.map((card) => (
          <ServiceCard
            key={card.id}
            card={card}
            isActive={activeCards.has(card.id)}
          />
        ))}
        <button
          type="button"
          onClick={() => setAddOpen(true)}
          className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-zinc-700 p-5 text-zinc-500 transition-colors hover:border-zinc-500 hover:text-zinc-400"
          data-testid="add-service"
        >
          <Plus className="h-6 w-6" />
          <span className="text-sm">Add Service</span>
        </button>
      </div>
      <AddServiceDialog
        open={addOpen}
        onOpenChange={setAddOpen}
        onAdded={handleAdded}
      />
    </>
  );
}
