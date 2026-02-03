import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import { useAuth } from "@/contexts/AuthContext";
import { Layout } from "@/components/ui/Layout";
import { ChatPanel } from "@/components/sessions/ChatPanel";
import { GameStatePanel } from "@/components/sessions/GameStatePanel";
import { Session } from "@/types/session";
import { getSession } from "@/lib/firebase/sessions";
import { useSessionChat } from "@/hooks/useSessionChat";

function SessionContent({
  session,
  campaignId,
  sessionId,
}: {
  session: Session;
  campaignId: string;
  sessionId: string;
}) {
  const { messages, gameState, isLoading, error, sendMessage, clearError } =
    useSessionChat({
      campaignId,
      sessionId,
      initialMessages: session.lastMessages,
      initialGameState: session.gameState,
    });

  return (
    <div className="flex h-[calc(100vh-12rem)] gap-4">
      <div className="flex-1">
        <ChatPanel
          messages={messages}
          isLoading={isLoading}
          error={error}
          onSendMessage={sendMessage}
          onClearError={clearError}
        />
      </div>
      <GameStatePanel gameState={gameState} />
    </div>
  );
}

export default function SessionPage() {
  const router = useRouter();
  const { campaignId, sessionId } = router.query;
  const { user } = useAuth();
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadSession() {
      if (
        !campaignId ||
        typeof campaignId !== "string" ||
        !sessionId ||
        typeof sessionId !== "string" ||
        !user
      ) {
        return;
      }

      try {
        const sessionData = await getSession(campaignId, sessionId);

        if (!sessionData) {
          router.push(`/campaigns/${campaignId}/sessions`);
          return;
        }

        setSession(sessionData);
      } catch (error) {
        console.error("Error loading session:", error);
      } finally {
        setLoading(false);
      }
    }

    loadSession();
  }, [campaignId, sessionId, user, router]);

  if (loading) {
    return (
      <Layout>
        <div className="flex justify-center py-12">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" />
        </div>
      </Layout>
    );
  }

  if (!session) {
    return (
      <Layout>
        <p>Sesión no encontrada</p>
      </Layout>
    );
  }

  return (
    <Layout>
      <SessionContent
        session={session}
        campaignId={campaignId as string}
        sessionId={sessionId as string}
      />
    </Layout>
  );
}
