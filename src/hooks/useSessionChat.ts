import { useState, useCallback, useEffect } from "react";
import { Message, MessageRole } from "@/types/session";
import { GameState, InitiativeEntry } from "@/types/gameState";
import { Clock } from "@/types/clock";
import { Character } from "@/types/character";
import { TurnResponse } from "@/lib/dm/types";

interface UseSessionChatOptions {
  campaignId: string;
  sessionId: string;
  initialMessages: Message[];
  initialGameState: GameState;
  characters: Character[];
}

interface UseSessionChatReturn {
  messages: Message[];
  gameState: GameState;
  isLoading: boolean;
  error: string | null;
  sendMessage: (content: string) => Promise<void>;
  clearError: () => void;
  startCombat: (participants: Omit<InitiativeEntry, "">[]) => Promise<void>;
  endCombat: () => Promise<void>;
  advanceTurn: () => Promise<void>;
  previousTurn: () => Promise<void>;
  updateClocks: (clocks: Clock[]) => void;
}

function rollDiceLocal(formula: string): {
  total: number;
  rolls: number[];
  formula: string;
} {
  const match = formula.match(/^(\d+)?d(\d+)([+-]\d+)?$/i);
  if (!match) {
    return { total: 0, rolls: [], formula };
  }

  const count = parseInt(match[1] || "1", 10);
  const sides = parseInt(match[2], 10);
  const modifier = parseInt(match[3] || "0", 10);

  const rolls: number[] = [];
  for (let i = 0; i < count; i++) {
    rolls.push(Math.floor(Math.random() * sides) + 1);
  }

  const total = rolls.reduce((a, b) => a + b, 0) + modifier;
  return { total, rolls, formula };
}

export function useSessionChat({
  campaignId,
  sessionId,
  initialMessages,
  initialGameState,
  characters,
}: UseSessionChatOptions): UseSessionChatReturn {
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [gameState, setGameState] = useState<GameState>(() => {
    if (initialGameState.party.length === 0 && characters.length > 0) {
      return { ...initialGameState, party: characters.filter((c) => c.isPC) };
    }
    return initialGameState;
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (gameState.party.length === 0 && characters.length > 0) {
      setGameState((prev) => ({
        ...prev,
        party: characters.filter((c) => c.isPC),
      }));
    }
  }, [characters, gameState.party.length]);

  const sendMessage = useCallback(
    async (content: string) => {
      if (!content.trim() || isLoading) return;

      const trimmedContent = content.trim();

      if (
        trimmedContent.startsWith("/roll ") ||
        trimmedContent.startsWith("/r ")
      ) {
        const formula = trimmedContent.replace(/^\/(roll|r)\s+/i, "").trim();
        const result = rollDiceLocal(formula);

        const rollResultText = `🎲 Tiro ${formula}: [${result.rolls.join(
          ", "
        )}] = ${result.total}`;

        const rollMessage: Message = {
          id: crypto.randomUUID(),
          role: "user" as MessageRole,
          content: rollResultText,
          timestamp: { toDate: () => new Date() } as Message["timestamp"],
        };

        setMessages((prev) => [...prev, rollMessage]);
        setIsLoading(true);
        setError(null);

        try {
          const response = await fetch("/api/dm/turn", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              campaignId,
              sessionId,
              message: rollResultText,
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
        return;
      }

      const userMessage: Message = {
        id: crypto.randomUUID(),
        role: "user" as MessageRole,
        content: trimmedContent,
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
            message: trimmedContent,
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

  const startCombat = useCallback(
    async (participants: InitiativeEntry[]) => {
      setIsLoading(true);
      try {
        const response = await fetch("/api/combat/action", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            campaignId,
            sessionId,
            action: "start",
            payload: { participants },
          }),
        });

        if (!response.ok) throw new Error("Failed to start combat");

        const data = await response.json();
        setGameState(data.gameState);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Error starting combat");
      } finally {
        setIsLoading(false);
      }
    },
    [campaignId, sessionId]
  );

  const endCombat = useCallback(async () => {
    setIsLoading(true);
    try {
      const response = await fetch("/api/combat/action", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          campaignId,
          sessionId,
          action: "end",
        }),
      });

      if (!response.ok) throw new Error("Failed to end combat");

      const data = await response.json();
      setGameState(data.gameState);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error ending combat");
    } finally {
      setIsLoading(false);
    }
  }, [campaignId, sessionId]);

  const advanceTurn = useCallback(async () => {
    try {
      const response = await fetch("/api/combat/action", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          campaignId,
          sessionId,
          action: "advance",
        }),
      });

      if (!response.ok) throw new Error("Failed to advance turn");

      const data = await response.json();
      setGameState(data.gameState);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error advancing turn");
    }
  }, [campaignId, sessionId]);

  const previousTurn = useCallback(async () => {
    try {
      const response = await fetch("/api/combat/action", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          campaignId,
          sessionId,
          action: "previous",
        }),
      });

      if (!response.ok) throw new Error("Failed to go to previous turn");

      const data = await response.json();
      setGameState(data.gameState);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Error going to previous turn"
      );
    }
  }, [campaignId, sessionId]);

  const updateClocks = useCallback((clocks: Clock[]) => {
    setGameState((prev) => ({ ...prev, clocks }));
  }, []);

  return {
    messages,
    gameState,
    isLoading,
    error,
    sendMessage,
    clearError,
    startCombat,
    endCombat,
    advanceTurn,
    previousTurn,
    updateClocks,
  };
}
