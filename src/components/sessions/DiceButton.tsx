import { useState } from "react";

interface DiceButtonProps {
  formula: string;
  onRoll: (formula: string, result: { total: number; rolls: number[] }) => void;
}

function rollDice(formula: string): { total: number; rolls: number[] } {
  const match = formula.match(/^(\d+)?d(\d+)([+-]\d+)?$/i);
  if (!match) {
    return { total: 0, rolls: [] };
  }

  const count = parseInt(match[1] || "1", 10);
  const sides = parseInt(match[2], 10);
  const modifier = parseInt(match[3] || "0", 10);

  const rolls: number[] = [];
  for (let i = 0; i < count; i++) {
    rolls.push(Math.floor(Math.random() * sides) + 1);
  }

  const total = rolls.reduce((a, b) => a + b, 0) + modifier;
  return { total, rolls };
}

const DICE_ICONS: Record<string, string> = {
  "4": "🎲",
  "6": "🎲",
  "8": "🎲",
  "10": "🎲",
  "12": "🎲",
  "20": "🎲",
  "100": "🎲",
};

export function DiceButton({ formula, onRoll }: DiceButtonProps) {
  const [isRolling, setIsRolling] = useState(false);
  const [lastResult, setLastResult] = useState<{
    total: number;
    rolls: number[];
  } | null>(null);

  const handleClick = () => {
    setIsRolling(true);
    setLastResult(null);

    setTimeout(() => {
      const result = rollDice(formula);
      setLastResult(result);
      setIsRolling(false);
      onRoll(formula, result);
    }, 500);
  };

  const match = formula.match(/d(\d+)/i);
  const sides = match ? match[1] : "20";

  return (
    <button
      onClick={handleClick}
      disabled={isRolling || lastResult !== null}
      className={`
        inline-flex items-center gap-2 px-4 py-2 rounded-lg
        font-medium text-sm transition-all duration-200
        ${
          lastResult
            ? "bg-green-100 text-green-800 cursor-default"
            : isRolling
            ? "bg-amber-100 text-amber-800 animate-pulse cursor-wait"
            : "bg-indigo-100 text-indigo-800 hover:bg-indigo-200 hover:scale-105 cursor-pointer shadow-sm hover:shadow"
        }
      `}
    >
      <span className={`text-xl ${isRolling ? "animate-bounce" : ""}`}>
        {DICE_ICONS[sides] || "🎲"}
      </span>
      <span className="font-mono">{formula}</span>
      {lastResult && (
        <span className="ml-1 font-bold">
          = {lastResult.total}
          <span className="text-xs ml-1 opacity-70">
            [{lastResult.rolls.join(", ")}]
          </span>
        </span>
      )}
    </button>
  );
}

interface DiceRequestProps {
  formula: string;
  context?: string;
  onRoll: (message: string) => void;
}

export function DiceRequest({ formula, context, onRoll }: DiceRequestProps) {
  const handleRoll = (
    f: string,
    result: { total: number; rolls: number[] }
  ) => {
    const message = `🎲 Tiro ${f}: [${result.rolls.join(", ")}] = ${
      result.total
    }`;
    onRoll(message);
  };

  return (
    <div className="my-2 p-3 bg-gradient-to-r from-indigo-50 to-purple-50 rounded-lg border border-indigo-100">
      {context && <p className="text-sm text-gray-600 mb-2">{context}</p>}
      <DiceButton formula={formula} onRoll={handleRoll} />
    </div>
  );
}

export function parseDiceRequests(
  content: string
): { text: string; formula: string | null; context: string }[] {
  const parts: { text: string; formula: string | null; context: string }[] = [];

  const dicePattern =
    /\*\*\/roll\s+(\d*d\d+[+-]?\d*)\*\*|\*\/roll\s+(\d*d\d+[+-]?\d*)\*|\/roll\s+(\d*d\d+[+-]?\d*)/gi;

  let lastIndex = 0;
  let match;

  while ((match = dicePattern.exec(content)) !== null) {
    if (match.index > lastIndex) {
      parts.push({
        text: content.slice(lastIndex, match.index),
        formula: null,
        context: "",
      });
    }

    const formula = match[1] || match[2] || match[3];
    const contextStart = Math.max(0, match.index - 50);
    const contextText =
      content.slice(contextStart, match.index).split(/[.!?]/).pop() || "";

    parts.push({
      text: "",
      formula,
      context: contextText.trim(),
    });

    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < content.length) {
    parts.push({
      text: content.slice(lastIndex),
      formula: null,
      context: "",
    });
  }

  return parts.length > 0
    ? parts
    : [{ text: content, formula: null, context: "" }];
}
