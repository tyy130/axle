import { NextRequest, NextResponse } from "next/server";
import { getCard } from "@/cards/registry";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ cardId: string }> }
) {
  const { cardId } = await params;
  const card = getCard(cardId);

  if (!card) {
    return NextResponse.json({ error: "Card not found" }, { status: 404 });
  }

  if (!card.aiCallable) {
    return NextResponse.json({ error: "Card is not AI-callable" }, { status: 403 });
  }

  try {
    const { path, method = "GET", body } = await request.json();

    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };

    if (card.authEnvVar) {
      const token = process.env[card.authEnvVar];
      if (token) {
        headers["Authorization"] = `Bearer ${token}`;
      }
    }

    const url = `${card.url}${path}`;
    const res = await fetch(url, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(30000),
    });

    const contentType = res.headers.get("content-type") || "";
    const data = contentType.includes("application/json")
      ? await res.json()
      : await res.text();

    return NextResponse.json({
      status: res.status,
      data,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Unknown error" },
      { status: 500 }
    );
  }
}
