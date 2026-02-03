import { Message } from "@/types/session";
import { DiceRequest, parseDiceRequests } from "./DiceButton";

interface MessageBubbleProps {
  message: Message;
  onDiceRoll?: (message: string) => void;
  isLatest?: boolean;
}

export function MessageBubble({
  message,
  onDiceRoll,
  isLatest,
}: MessageBubbleProps) {
  const isUser = message.role === "user";
  const isSystem = message.role === "system";
  const isAssistant = message.role === "assistant";

  if (isSystem) {
    return (
      <div className="mx-auto max-w-[90%] rounded-lg bg-amber-50 p-3 text-center">
        <p className="text-sm text-amber-800">{message.content}</p>
      </div>
    );
  }

  const showDiceButtons = isAssistant && isLatest && onDiceRoll;
  const contentParts = showDiceButtons
    ? parseDiceRequests(message.content)
    : [{ text: message.content, formula: null, context: "" }];

  return (
    <div
      className={`max-w-[80%] rounded-lg p-3 ${
        isUser
          ? "ml-auto bg-indigo-100 text-indigo-900"
          : "mr-auto bg-gray-100 text-gray-900"
      }`}
    >
      {!isUser && (
        <p className="mb-1 text-xs font-medium text-indigo-600">DM</p>
      )}
      <div className="whitespace-pre-wrap text-sm">
        {contentParts.map((part, index) => (
          <span key={index}>
            {part.text}
            {part.formula && onDiceRoll && (
              <DiceRequest
                formula={part.formula}
                context={part.context}
                onRoll={onDiceRoll}
              />
            )}
          </span>
        ))}
      </div>
      {message.timestamp?.toDate && (
        <p className="mt-1 text-right text-xs text-gray-500">
          {message.timestamp.toDate().toLocaleTimeString("es-ES", {
            hour: "2-digit",
            minute: "2-digit",
          })}
        </p>
      )}
    </div>
  );
}
