import OpenAI from "openai";
import { ChatCompletionMessageParam } from "openai/resources/chat/completions";
import { GameState } from "@/types/gameState";
import { Message } from "@/types/session";
import { DM_TOOLS, ToolName } from "./tools";
import { executeToolCall, ToolResult } from "./toolExecutor";
import { buildSystemPrompt, buildContextPrompt } from "./prompts";
import { searchRules } from "@/lib/pinecone/operations";
import { NAMESPACES } from "@/lib/pinecone/types";
import { ToolCallResult } from "./types";

const MODEL = "gpt-4o";
const MAX_TOOL_ITERATIONS = 5;

interface DMBrainInput {
  campaignId: string;
  campaignName: string;
  sessionId: string;
  adventureTitle: string | null;
  summaryShort: string;
  gameState: GameState;
  lastMessages: Message[];
  userMessage: string;
}

interface DMBrainOutput {
  response: string;
  updatedGameState: GameState;
  toolCalls: ToolCallResult[];
}

export async function processDMTurn(
  input: DMBrainInput
): Promise<DMBrainOutput> {
  const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

  let currentGameState = { ...input.gameState };
  const allToolCalls: ToolCallResult[] = [];

  const rulesContext = await fetchRelevantRules(input.userMessage);
  const adventureContext = await fetchAdventureContext(
    input.userMessage,
    input.campaignId
  );

  const systemPrompt = buildSystemPrompt(
    input.campaignName,
    input.adventureTitle,
    input.summaryShort
  );

  const contextPrompt = buildContextPrompt(
    currentGameState,
    rulesContext,
    adventureContext
  );

  const messages: ChatCompletionMessageParam[] = [
    { role: "system", content: systemPrompt },
    { role: "system", content: contextPrompt },
  ];

  for (const msg of input.lastMessages.slice(-10)) {
    messages.push({
      role: msg.role as "user" | "assistant",
      content: msg.content,
    });
  }

  messages.push({ role: "user", content: input.userMessage });

  let iteration = 0;
  let finalResponse = "";

  while (iteration < MAX_TOOL_ITERATIONS) {
    iteration++;

    const completion = await openai.chat.completions.create({
      model: MODEL,
      messages,
      tools: DM_TOOLS,
      tool_choice: "auto",
    });

    const choice = completion.choices[0];
    const message = choice.message;

    if (message.tool_calls && message.tool_calls.length > 0) {
      messages.push({
        role: "assistant",
        content: message.content || null,
        tool_calls: message.tool_calls,
      });

      for (const toolCall of message.tool_calls) {
        if (toolCall.type !== "function") continue;
        const toolName = toolCall.function.name as ToolName;
        const args = JSON.parse(toolCall.function.arguments);

        const result = await executeToolCall(
          toolName,
          args,
          currentGameState,
          input.campaignId
        );

        if (result.gameStateUpdate) {
          currentGameState = {
            ...currentGameState,
            ...result.gameStateUpdate,
          };
        }

        allToolCalls.push({
          tool: toolName,
          input: args,
          output: result.output,
        });

        messages.push({
          role: "tool",
          tool_call_id: toolCall.id,
          content: result.output,
        });
      }
    } else {
      finalResponse = message.content || "";
      break;
    }
  }

  if (!finalResponse) {
    const lastCompletion = await openai.chat.completions.create({
      model: MODEL,
      messages,
    });
    finalResponse = lastCompletion.choices[0]?.message?.content || "...";
  }

  return {
    response: finalResponse,
    updatedGameState: currentGameState,
    toolCalls: allToolCalls,
  };
}

async function fetchRelevantRules(query: string): Promise<string[]> {
  try {
    const results = await searchRules(query, {
      namespace: NAMESPACES.RULES_PUBLIC,
      topK: 3,
    });
    return results.map((r) => `**${r.title}**\n${r.content}`);
  } catch {
    return [];
  }
}

async function fetchAdventureContext(
  query: string,
  campaignId: string
): Promise<string[]> {
  try {
    const results = await searchRules(query, {
      namespace: NAMESPACES.STORY_CAMPAIGN,
      topK: 3,
      filter: { tags: { $in: [campaignId] } },
    });
    return results.map((r) => `**${r.title}**\n${r.content}`);
  } catch {
    return [];
  }
}
