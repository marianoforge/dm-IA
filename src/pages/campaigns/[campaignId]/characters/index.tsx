import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import Link from "next/link";
import { useAuth } from "@/contexts/AuthContext";
import { Layout } from "@/components/ui/Layout";
import { CharacterCard } from "@/components/characters/CharacterCard";
import { Character } from "@/types/character";
import { getCampaignCharacters } from "@/lib/firebase/characters";
import { getCampaign, isUserDM } from "@/lib/firebase/campaigns";

export default function CharactersPage() {
  const router = useRouter();
  const { campaignId } = router.query;
  const { user } = useAuth();
  const [characters, setCharacters] = useState<Character[]>([]);
  const [campaignName, setCampaignName] = useState("");
  const [isDM, setIsDM] = useState(false);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | "pc" | "npc">("all");

  useEffect(() => {
    async function loadData() {
      if (!campaignId || typeof campaignId !== "string" || !user) return;

      try {
        const [campaign, chars, dmStatus] = await Promise.all([
          getCampaign(campaignId),
          getCampaignCharacters(campaignId),
          isUserDM(campaignId, user.uid),
        ]);

        if (campaign) setCampaignName(campaign.name);
        setCharacters(chars);
        setIsDM(dmStatus);
      } catch (error) {
        console.error("Error loading characters:", error);
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, [campaignId, user]);

  const filteredCharacters = characters.filter((char) => {
    if (filter === "pc") return char.isPC;
    if (filter === "npc") return !char.isPC;
    return true;
  });

  const pcs = characters.filter((c) => c.isPC);
  const npcs = characters.filter((c) => !c.isPC);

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
    <Layout title={`Personajes — ${campaignName}`}>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex gap-2">
          <button
            onClick={() => setFilter("all")}
            className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
              filter === "all"
                ? "bg-indigo-600 text-white"
                : "bg-gray-100 text-gray-700 hover:bg-gray-200"
            }`}
          >
            Todos ({characters.length})
          </button>
          <button
            onClick={() => setFilter("pc")}
            className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
              filter === "pc"
                ? "bg-indigo-600 text-white"
                : "bg-gray-100 text-gray-700 hover:bg-gray-200"
            }`}
          >
            PCs ({pcs.length})
          </button>
          <button
            onClick={() => setFilter("npc")}
            className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
              filter === "npc"
                ? "bg-indigo-600 text-white"
                : "bg-gray-100 text-gray-700 hover:bg-gray-200"
            }`}
          >
            NPCs ({npcs.length})
          </button>
        </div>

        {isDM && (
          <Link
            href={`/campaigns/${campaignId}/characters/new`}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-700"
          >
            Nuevo Personaje
          </Link>
        )}
      </div>

      {filteredCharacters.length === 0 ? (
        <div className="rounded-lg border-2 border-dashed border-gray-300 p-12 text-center">
          <h3 className="mb-2 text-lg font-medium text-gray-900">
            No hay personajes
          </h3>
          <p className="mb-4 text-gray-600">
            {filter === "all"
              ? "Crea el primer personaje de la campaña."
              : filter === "pc"
              ? "No hay personajes jugadores."
              : "No hay NPCs."}
          </p>
          {isDM && (
            <Link
              href={`/campaigns/${campaignId}/characters/new`}
              className="inline-flex rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-700"
            >
              Crear Personaje
            </Link>
          )}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredCharacters.map((character) => (
            <CharacterCard
              key={character.id}
              character={character}
              campaignId={campaignId as string}
            />
          ))}
        </div>
      )}
    </Layout>
  );
}
