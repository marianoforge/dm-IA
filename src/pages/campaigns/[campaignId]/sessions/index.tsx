import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import { useAuth } from "@/contexts/AuthContext";
import { Layout } from "@/components/ui/Layout";
import { SessionCard } from "@/components/sessions/SessionCard";
import { Session } from "@/types/session";
import { getCampaignSessions, createSession } from "@/lib/firebase/sessions";
import { getCampaign, isUserDM } from "@/lib/firebase/campaigns";

export default function SessionsPage() {
  const router = useRouter();
  const { campaignId } = router.query;
  const { user } = useAuth();
  const [sessions, setSessions] = useState<Session[]>([]);
  const [campaignName, setCampaignName] = useState("");
  const [isDM, setIsDM] = useState(false);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    async function loadData() {
      if (!campaignId || typeof campaignId !== "string" || !user) return;

      try {
        const [campaign, sessionsData, dmStatus] = await Promise.all([
          getCampaign(campaignId),
          getCampaignSessions(campaignId),
          isUserDM(campaignId, user.uid),
        ]);

        if (campaign) {
          setCampaignName(campaign.name);
        }
        setSessions(sessionsData);
        setIsDM(dmStatus);
      } catch (error) {
        console.error("Error loading sessions:", error);
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, [campaignId, user]);

  async function handleCreateSession() {
    if (!campaignId || typeof campaignId !== "string") return;

    setCreating(true);
    try {
      const sessionId = await createSession(campaignId);
      router.push(`/campaigns/${campaignId}/sessions/${sessionId}`);
    } catch (error) {
      console.error("Error creating session:", error);
      setCreating(false);
    }
  }

  if (loading) {
    return (
      <Layout>
        <div className="flex justify-center py-12">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" />
        </div>
      </Layout>
    );
  }

  return (
    <Layout title={`Sesiones — ${campaignName}`}>
      <div className="mb-6 flex items-center justify-between">
        <p className="text-gray-600">Historial de sesiones de juego.</p>
        {isDM && (
          <button
            onClick={handleCreateSession}
            disabled={creating}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-700 disabled:opacity-50"
          >
            {creating ? "Creando..." : "Nueva Sesión"}
          </button>
        )}
      </div>

      {sessions.length === 0 ? (
        <div className="rounded-lg border-2 border-dashed border-gray-300 p-12 text-center">
          <h3 className="mb-2 text-lg font-medium text-gray-900">
            No hay sesiones
          </h3>
          <p className="mb-4 text-gray-600">
            Crea tu primera sesión para comenzar a jugar.
          </p>
          {isDM && (
            <button
              onClick={handleCreateSession}
              disabled={creating}
              className="inline-flex rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-700 disabled:opacity-50"
            >
              Crear Sesión
            </button>
          )}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {sessions.map((session) => (
            <SessionCard
              key={session.id}
              session={session}
              campaignId={campaignId as string}
            />
          ))}
        </div>
      )}
    </Layout>
  );
}
