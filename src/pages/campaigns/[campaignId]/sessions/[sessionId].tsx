import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import { useAuth } from "@/contexts/AuthContext";
import { Layout } from "@/components/ui/Layout";
import { ChatPanel } from "@/components/sessions/ChatPanel";
import { GameStatePanel } from "@/components/sessions/GameStatePanel";
import { CombatPanel } from "@/components/sessions/CombatPanel";
import { ClocksPanel } from "@/components/sessions/ClocksPanel";
import { RecapPanel } from "@/components/sessions/RecapPanel";
import { StartCombatModal } from "@/components/sessions/StartCombatModal";
import { AddExcerptModal } from "@/components/sessions/AddExcerptModal";
import { Session } from "@/types/session";
import { Character } from "@/types/character";
import { InitiativeEntry } from "@/types/gameState";
import { getSession } from "@/lib/firebase/sessions";
import { getCampaignCharacters } from "@/lib/firebase/characters";
import { useSessionChat } from "@/hooks/useSessionChat";

function SessionContent({
  session,
  campaignId,
  sessionId,
  characters,
}: {
  session: Session;
  campaignId: string;
  sessionId: string;
  characters: Character[];
}) {
  const [showCombatModal, setShowCombatModal] = useState(false);
  const [showExcerptModal, setShowExcerptModal] = useState(false);

  const {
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
  } = useSessionChat({
    campaignId,
    sessionId,
    initialMessages: session.lastMessages,
    initialGameState: session.gameState,
    characters,
  });

  async function handleStartCombat(participants: Omit<InitiativeEntry, "">[]) {
    await startCombat(participants as InitiativeEntry[]);
    setShowCombatModal(false);
  }

  return (
    <>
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
        <div className="flex w-80 flex-col gap-4 overflow-y-auto">
          <CombatPanel
            combat={gameState.combat}
            party={characters}
            onStartCombat={() => setShowCombatModal(true)}
            onEndCombat={endCombat}
            onAdvanceTurn={advanceTurn}
            onPreviousTurn={previousTurn}
          />
          <div className="rounded-lg border bg-white p-4">
            <ClocksPanel clocks={gameState.clocks} onUpdate={updateClocks} />
          </div>
          <div className="rounded-lg border bg-white p-4">
            <RecapPanel
              campaignId={campaignId}
              sessionId={sessionId}
              sessionNumber={session.sessionNumber || 1}
              initialShort={session.summaryShort}
              initialLong={session.summaryLong}
            />
          </div>
          <div className="rounded-lg border bg-white p-4">
            <div className="flex items-center justify-between">
              <h4 className="font-medium text-gray-700">Reglas</h4>
              <button
                onClick={() => setShowExcerptModal(true)}
                className="text-xs text-indigo-600 hover:underline"
              >
                + Agregar Excerpt
              </button>
            </div>
            <p className="mt-1 text-xs text-gray-500">
              Agrega reglas de D&D Beyond para que el DM las use.
            </p>
          </div>
          <GameStatePanel gameState={gameState} />
        </div>
      </div>

      {showCombatModal && (
        <StartCombatModal
          party={characters}
          onStart={handleStartCombat}
          onCancel={() => setShowCombatModal(false)}
        />
      )}

      {showExcerptModal && (
        <AddExcerptModal
          campaignId={campaignId}
          onClose={() => setShowExcerptModal(false)}
        />
      )}
    </>
  );
}

export default function SessionPage() {
  const router = useRouter();
  const { campaignId, sessionId } = router.query;
  const { user } = useAuth();
  const [session, setSession] = useState<Session | null>(null);
  const [characters, setCharacters] = useState<Character[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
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
        const [sessionData, chars] = await Promise.all([
          getSession(campaignId, sessionId),
          getCampaignCharacters(campaignId),
        ]);

        if (!sessionData) {
          router.push(`/campaigns/${campaignId}/sessions`);
          return;
        }

        setSession(sessionData);
        setCharacters(chars);
      } catch (error) {
        console.error("Error loading session:", error);
      } finally {
        setLoading(false);
      }
    }

    loadData();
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
        characters={characters}
      />
    </Layout>
  );
}
