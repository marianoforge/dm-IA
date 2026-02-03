import { Timestamp } from "firebase/firestore";
import { GameState } from "./gameState";

export type SessionStatus = "active" | "paused" | "ended";
export type MessageRole = "user" | "assistant" | "system";

export interface Message {
  id: string;
  role: MessageRole;
  content: string;
  timestamp: Timestamp;
  metadata?: Record<string, unknown>;
}

export interface Session {
  id: string;
  campaignId: string;
  sessionNumber: number;
  status: SessionStatus;
  gameState: GameState;
  summaryShort: string;
  summaryLong: string;
  lastMessages: Message[];
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export type { GameState };
