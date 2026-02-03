import { Message } from "@/types/session";

interface MessageBubbleProps {
  message: Message;
}

export function MessageBubble({ message }: MessageBubbleProps) {
  const isUser = message.role === "user";
  const isSystem = message.role === "system";

  if (isSystem) {
    return (
      <div className="mx-auto max-w-[90%] rounded-lg bg-amber-50 p-3 text-center">
        <p className="text-sm text-amber-800">{message.content}</p>
      </div>
    );
  }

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
      <div className="whitespace-pre-wrap text-sm">{message.content}</div>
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
