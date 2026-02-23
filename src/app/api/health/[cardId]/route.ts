import { NextRequest, NextResponse } from "next/server";
import { getCard } from "@/cards/registry";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ cardId: string }> }
) {
  const { cardId } = await params;
  const card = getCard(cardId);

  if (!card) {
    return NextResponse.json({ status: "unknown", error: "Card not found" }, { status: 404 });
  }

  try {
    const headers: Record<string, string> = {};
    if (card.authEnvVar) {
      const token = process.env[card.authEnvVar];
      if (token) {
        headers["Authorization"] = `Bearer ${token}`;
      }
    }

    const url = `${card.url}${card.healthEndpoint}`;
    const res = await fetch(url, {
      headers,
      signal: AbortSignal.timeout(5000),
    });

    return NextResponse.json({
      status: res.ok ? "healthy" : "unhealthy",
      statusCode: res.status,
    });
  } catch (err) {
    return NextResponse.json({
      status: "unhealthy",
      error: err instanceof Error ? err.message : "Unknown error",
    });
  }
}
