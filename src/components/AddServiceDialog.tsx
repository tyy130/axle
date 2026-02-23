"use client";

import { useState, FormEvent } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import type { CardConfig } from "@/cards/types";
import { addCustomCard } from "@/lib/customCards";
import { X } from "lucide-react";

const PRESET_COLORS = [
  "#6366f1",
  "#10b981",
  "#f59e0b",
  "#ec4899",
  "#94a3b8",
  "#e11d48",
  "#8b5cf6",
  "#06b6d4",
];

interface AddServiceDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAdded: () => void;
}

function slugify(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function AddServiceDialog({
  open,
  onOpenChange,
  onAdded,
}: AddServiceDialogProps) {
  const [name, setName] = useState("");
  const [url, setUrl] = useState("");
  const [healthEndpoint, setHealthEndpoint] = useState("/health");
  const [color, setColor] = useState(PRESET_COLORS[0]);
  const [aiCallable, setAiCallable] = useState(false);
  const [authEnvVar, setAuthEnvVar] = useState("");
  const [error, setError] = useState("");

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");

    const id = slugify(name || "custom");
    if (!name.trim()) {
      setError("Name is required");
      return;
    }
    if (!url.trim()) {
      setError("URL is required");
      return;
    }

    try {
      new URL(url);
    } catch {
      setError("URL must be valid");
      return;
    }

    const card: CardConfig = {
      id: id || "custom",
      name: name.trim(),
      url: url.trim().replace(/\/$/, ""),
      healthEndpoint: healthEndpoint.trim() || "/health",
      aiCallable,
      icon: "Box",
      color,
      ...(authEnvVar.trim() ? { authEnvVar: authEnvVar.trim() } : {}),
    };

    addCustomCard(card);
    onAdded();
    onOpenChange(false);
    setName("");
    setUrl("");
    setHealthEndpoint("/health");
    setColor(PRESET_COLORS[0]);
    setAiCallable(false);
    setAuthEnvVar("");
  }

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/60 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-full max-w-md -translate-x-1/2 -translate-y-1/2 rounded-xl border border-zinc-800 bg-zinc-900 p-6 shadow-xl">
          <div className="flex items-center justify-between mb-4">
            <Dialog.Title className="text-lg font-semibold text-white">
              Add Service
            </Dialog.Title>
            <Dialog.Close asChild>
              <button
                type="button"
                className="rounded p-1 text-zinc-400 hover:bg-zinc-800 hover:text-white"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </Dialog.Close>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <p className="rounded bg-red-500/10 px-3 py-2 text-sm text-red-400">
                {error}
              </p>
            )}

            <div>
              <label className="mb-1 block text-sm font-medium text-zinc-400">
                Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="My API"
                className="w-full rounded-md border border-zinc-700 bg-zinc-800 px-3 py-2 text-white placeholder:text-zinc-500 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
              <p className="mt-1 font-mono text-xs text-zinc-500">
                ID: {slugify(name || "custom") || "custom"}
              </p>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-zinc-400">
                Base URL
              </label>
              <input
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://api.example.com"
                className="w-full rounded-md border border-zinc-700 bg-zinc-800 px-3 py-2 text-white placeholder:text-zinc-500 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-zinc-400">
                Health endpoint
              </label>
              <input
                type="text"
                value={healthEndpoint}
                onChange={(e) => setHealthEndpoint(e.target.value)}
                placeholder="/health"
                className="w-full rounded-md border border-zinc-700 bg-zinc-800 px-3 py-2 text-white placeholder:text-zinc-500 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-zinc-400">
                Color
              </label>
              <div className="flex gap-2 flex-wrap">
                {PRESET_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setColor(c)}
                    className={`h-8 w-8 rounded-full border-2 transition-transform hover:scale-110 ${
                      color === c ? "border-white scale-110" : "border-transparent"
                    }`}
                    style={{ backgroundColor: c }}
                    aria-label={`Color ${c}`}
                  />
                ))}
              </div>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-zinc-400">
                Auth env var (optional)
              </label>
              <input
                type="text"
                value={authEnvVar}
                onChange={(e) => setAuthEnvVar(e.target.value)}
                placeholder="MY_API_KEY"
                className="w-full rounded-md border border-zinc-700 bg-zinc-800 px-3 py-2 font-mono text-sm text-white placeholder:text-zinc-500 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>

            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={aiCallable}
                onChange={(e) => setAiCallable(e.target.checked)}
                className="rounded border-zinc-600 bg-zinc-800 text-indigo-500 focus:ring-indigo-500"
              />
              <span className="text-sm text-zinc-300">AI can call this service</span>
            </label>

            <div className="flex gap-2 pt-2">
              <button
                type="submit"
                className="flex-1 rounded-md bg-indigo-600 px-4 py-2 font-medium text-white hover:bg-indigo-500"
              >
                Add Service
              </button>
              <Dialog.Close asChild>
                <button
                  type="button"
                  className="rounded-md border border-zinc-600 px-4 py-2 text-zinc-300 hover:bg-zinc-800"
                >
                  Cancel
                </button>
              </Dialog.Close>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
