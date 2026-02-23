import { NextRequest } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { getAiCallableCards, getCard } from "@/cards/registry";

function buildTools(): Anthropic.Messages.Tool[] {
  return getAiCallableCards().map((card) => ({
    name: `call_${card.id}`,
    description: `Make an API call to the ${card.name} service at ${card.url}. Use this to interact with ${card.name}.`,
    input_schema: {
      type: "object" as const,
      properties: {
        path: {
          type: "string",
          description: "The API path to call (e.g. /api/v1/workspaces)",
        },
        method: {
          type: "string",
          enum: ["GET", "POST", "PUT", "DELETE", "PATCH"],
          description: "HTTP method (defaults to GET)",
        },
        body: {
          type: "object",
          description: "Request body for POST/PUT/PATCH requests",
        },
      },
      required: ["path"],
    },
  }));
}

async function callTool(
  toolName: string,
  input: { path: string; method?: string; body?: object }
): Promise<string> {
  const cardId = toolName.replace("call_", "");
  const card = getCard(cardId);

  if (!card) {
    return JSON.stringify({ error: `Unknown card: ${cardId}` });
  }

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };

  if (card.authEnvVar) {
    const token = process.env[card.authEnvVar];
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }
  }

  try {
    const url = `${card.url}${input.path}`;
    const res = await fetch(url, {
      method: input.method || "GET",
      headers,
      body: input.body ? JSON.stringify(input.body) : undefined,
      signal: AbortSignal.timeout(30000),
    });

    const contentType = res.headers.get("content-type") || "";
    const data = contentType.includes("application/json")
      ? await res.json()
      : await res.text();

    return JSON.stringify({ status: res.status, data });
  } catch (err) {
    return JSON.stringify({
      error: err instanceof Error ? err.message : "Unknown error",
    });
  }
}

function sseEvent(event: string, data: unknown): string {
  return `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
}

export async function POST(request: NextRequest) {
  const { message } = await request.json();

  if (!message || typeof message !== "string") {
    return new Response(JSON.stringify({ error: "Message required" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  const encoder = new TextEncoder();

  // Free mode: no API key — stream a single message telling user to upgrade
  if (!apiKey) {
    const freeMessage =
      "You're using the free preview of Axle. I can't call services or use tools yet. To enable the full AI assistant (Claude) with tool-calling to your connected services, add ANTHROPIC_API_KEY to your environment (see .env.example) and restart. Until then, you can still view service cards and add custom services from the dashboard.";
    const stream = new ReadableStream({
      start(controller) {
        controller.enqueue(encoder.encode(sseEvent("text", { text: freeMessage })));
        controller.enqueue(encoder.encode(sseEvent("done", {})));
        controller.close();
      },
    });
    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      },
    });
  }

  const client = new Anthropic({ apiKey });
  const tools = buildTools();

  const stream = new ReadableStream({
    async start(controller) {
      try {
        let messages: Anthropic.Messages.MessageParam[] = [
          { role: "user", content: message },
        ];

        let continueLoop = true;

        while (continueLoop) {
          const response = await client.messages.create({
            model: "claude-sonnet-4-6-20250514",
            max_tokens: 4096,
            system:
              "You are Axle, the TacticDev operations assistant. You help manage and interact with connected services. Be concise and helpful. When calling tools, explain what you're doing.",
            tools,
            messages,
          });

          const assistantContent: Anthropic.Messages.ContentBlock[] = [];

          for (const block of response.content) {
            if (block.type === "text") {
              controller.enqueue(
                encoder.encode(sseEvent("text", { text: block.text }))
              );
              assistantContent.push(block);
            } else if (block.type === "tool_use") {
              const cardId = block.name.replace("call_", "");
              controller.enqueue(
                encoder.encode(
                  sseEvent("tool_start", {
                    toolId: block.id,
                    cardId,
                    input: block.input,
                  })
                )
              );
              assistantContent.push(block);

              const result = await callTool(
                block.name,
                block.input as { path: string; method?: string; body?: object }
              );

              controller.enqueue(
                encoder.encode(
                  sseEvent("tool_result", {
                    toolId: block.id,
                    cardId,
                    result: JSON.parse(result),
                  })
                )
              );

              messages = [
                ...messages,
                { role: "assistant", content: assistantContent },
                {
                  role: "user",
                  content: [
                    {
                      type: "tool_result",
                      tool_use_id: block.id,
                      content: result,
                    },
                  ],
                },
              ];
            }
          }

          if (response.stop_reason === "end_turn") {
            continueLoop = false;
          }
        }

        controller.enqueue(encoder.encode(sseEvent("done", {})));
        controller.close();
      } catch (err) {
        controller.enqueue(
          encoder.encode(
            sseEvent("error", {
              error: err instanceof Error ? err.message : "Unknown error",
            })
          )
        );
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
}
