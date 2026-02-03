import { GameState } from "@/types/gameState";
import { Message } from "@/types/session";

export interface TurnRequest {
  campaignId: string;
  sessionId: string;
  message: string;
  gameState: GameState;
}

export interface TurnResponse {
  message: string;
  gameState: GameState;
  toolCalls?: ToolCallResult[];
}

export interface ToolCallResult {
  tool: string;
  input: Record<string, unknown>;
  output: unknown;
}

export interface DMContext {
  campaignId: string;
  sessionId: string;
  gameState: GameState;
  lastMessages: Message[];
  summaryShort: string;
}
