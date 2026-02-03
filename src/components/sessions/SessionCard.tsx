import Link from "next/link";
import { Session } from "@/types/session";

interface SessionCardProps {
  session: Session;
  campaignId: string;
}

const STATUS_LABELS: Record<Session["status"], string> = {
  active: "Activa",
  paused: "Pausada",
  ended: "Finalizada",
};

const STATUS_COLORS: Record<Session["status"], string> = {
  active: "bg-green-100 text-green-700",
  paused: "bg-yellow-100 text-yellow-700",
  ended: "bg-gray-100 text-gray-700",
};

export function SessionCard({ session, campaignId }: SessionCardProps) {
  const createdAt = session.createdAt?.toDate?.()
    ? session.createdAt.toDate().toLocaleDateString("es-ES", {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "Fecha desconocida";

  const messageCount = session.lastMessages?.length || 0;

  return (
    <Link
      href={`/campaigns/${campaignId}/sessions/${session.id}`}
      className="block rounded-lg border border-gray-200 bg-white p-4 shadow-sm transition-all hover:border-indigo-300 hover:shadow-md"
    >
      <div className="mb-3 flex items-center justify-between">
        <span
          className={`rounded-full px-2 py-1 text-xs font-medium ${
            STATUS_COLORS[session.status]
          }`}
        >
          {STATUS_LABELS[session.status]}
        </span>
        <span className="text-xs text-gray-500">{messageCount} mensajes</span>
      </div>

      {session.summaryShort ? (
        <p className="mb-2 line-clamp-2 text-sm text-gray-700">
          {session.summaryShort}
        </p>
      ) : (
        <p className="mb-2 text-sm italic text-gray-400">Sin resumen</p>
      )}

      <p className="text-xs text-gray-500">{createdAt}</p>
    </Link>
  );
}
