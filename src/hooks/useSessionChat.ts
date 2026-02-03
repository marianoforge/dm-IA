import { useState, useCallback } from "react";
import { Message, MessageRole } from "@/types/session";
import { GameState } from "@/types/gameState";
import { TurnResponse } from "@/lib/dm/types";

interface UseSessionChatOptions {
  campaignId: string;
  sessionId: string;
  initialMessages: Message[];
  initialGameState: GameState;
}

interface UseSessionChatReturn {
  messages: Message[];
  gameState: GameState;
  isLoading: boolean;
  error: string | null;
  sendMessage: (content: string) => Promise<void>;
  clearError: () => void;
}

export function useSessionChat({
  campaignId,
  sessionId,
  initialMessages,
  initialGameState,
}: UseSessionChatOptions): UseSessionChatReturn {
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [gameState, setGameState] = useState<GameState>(initialGameState);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const sendMessage = useCallback(
    async (content: string) => {
      if (!content.trim() || isLoading) return;

      const userMessage: Message = {
        id: crypto.randomUUID(),
        role: "user" as MessageRole,
        content: content.trim(),
        timestamp: { toDate: () => new Date() } as Message["timestamp"],
      };

      setMessages((prev) => [...prev, userMessage]);
      setIsLoading(true);
      setError(null);

      try {
        const response = await fetch("/api/dm/turn", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            campaignId,
            sessionId,
            message: content.trim(),
            gameState,
          }),
        });

        if (!response.ok) {
          throw new Error("Error al comunicarse con el DM");
        }

        const data: TurnResponse = await response.json();

        const assistantMessage: Message = {
          id: crypto.randomUUID(),
          role: "assistant" as MessageRole,
          content: data.message,
          timestamp: { toDate: () => new Date() } as Message["timestamp"],
        };

        setMessages((prev) => [...prev, assistantMessage]);
        setGameState(data.gameState);
      } catch (err) {
        const errorMessage =
          err instanceof Error ? err.message : "Error desconocido";
        setError(errorMessage);
      } finally {
        setIsLoading(false);
      }
    },
    [campaignId, sessionId, gameState, isLoading]
  );

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  return {
    messages,
    gameState,
    isLoading,
    error,
    sendMessage,
    clearError,
  };
}
