import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import { useAuth } from "@/contexts/AuthContext";
import { Layout } from "@/components/ui/Layout";
import { CharacterForm } from "@/components/characters/CharacterForm";
import { StatBlock } from "@/components/characters/StatBlock";
import { Character } from "@/types/character";
import {
  getCharacter,
  updateCharacter,
  deleteCharacter,
} from "@/lib/firebase/characters";
import { isUserDM } from "@/lib/firebase/campaigns";

export default function CharacterDetailPage() {
  const router = useRouter();
  const { campaignId, characterId } = router.query;
  const { user, getToken } = useAuth();
  const [character, setCharacter] = useState<Character | null>(null);
  const [isDM, setIsDM] = useState(false);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [ingesting, setIngesting] = useState(false);
  const [ingestMessage, setIngestMessage] = useState("");

  useEffect(() => {
    async function loadData() {
      if (
        !campaignId ||
        typeof campaignId !== "string" ||
        !characterId ||
        typeof characterId !== "string" ||
        !user
      ) {
        return;
      }

      try {
        const [char, dmStatus] = await Promise.all([
          getCharacter(campaignId, characterId),
          isUserDM(campaignId, user.uid),
        ]);

        if (!char) {
          router.push(`/campaigns/${campaignId}/characters`);
          return;
        }

        setCharacter(char);
        setIsDM(dmStatus);
      } catch (error) {
        console.error("Error loading character:", error);
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, [campaignId, characterId, user, router]);

  async function handleUpdate(data: Omit<Character, "id">) {
    if (
      !campaignId ||
      typeof campaignId !== "string" ||
      !characterId ||
      typeof characterId !== "string"
    )
      return;

    setSaving(true);
    try {
      await updateCharacter(campaignId, characterId, data);
      setCharacter({ id: characterId, ...data });
      setEditing(false);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (
      !campaignId ||
      typeof campaignId !== "string" ||
      !characterId ||
      typeof characterId !== "string"
    )
      return;
    if (!confirm("¿Eliminar este personaje?")) return;

    setDeleting(true);
    try {
      await deleteCharacter(campaignId, characterId);
      router.push(`/campaigns/${campaignId}/characters`);
    } finally {
      setDeleting(false);
    }
  }

  async function handleIngest() {
    if (!campaignId || !characterId) return;

    setIngesting(true);
    setIngestMessage("");

    try {
      const token = await getToken();
      const res = await fetch(
        `/api/campaigns/${campaignId}/characters/${characterId}/ingest`,
        {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      const data = await res.json();

      if (res.ok) {
        setIngestMessage(`Indexado con ${data.chunksIngested} chunks`);
        setCharacter((prev) => (prev ? { ...prev, isIngested: true } : null));
      } else {
        setIngestMessage(`Error: ${data.error}`);
      }
    } catch (error) {
      setIngestMessage("Error al indexar");
      console.error(error);
    } finally {
      setIngesting(false);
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

  if (!character) {
    return (
      <Layout>
        <p>Personaje no encontrado</p>
      </Layout>
    );
  }

  if (editing) {
    return (
      <Layout title={`Editar: ${character.name}`}>
        <div className="mx-auto max-w-2xl">
          <CharacterForm
            character={character}
            onSubmit={handleUpdate}
            onCancel={() => setEditing(false)}
            isLoading={saving}
          />
        </div>
      </Layout>
    );
  }

  const hpPercent = (character.hp.current / character.hp.max) * 100;
  const hpColor =
    hpPercent > 50
      ? "bg-green-500"
      : hpPercent > 25
      ? "bg-yellow-500"
      : "bg-red-500";

  return (
    <Layout>
      <div className="mx-auto max-w-2xl">
        <div className="mb-6 flex items-start justify-between">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold">{character.name}</h1>
              <span
                className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                  character.isPC
                    ? "bg-indigo-100 text-indigo-700"
                    : "bg-gray-100 text-gray-700"
                }`}
              >
                {character.isPC ? "PC" : "NPC"}
              </span>
            </div>
            {character.race && character.class && (
              <p className="text-gray-600">
                {character.race} {character.class} Nv.{character.level || 1}
              </p>
            )}
          </div>

          {isDM && (
            <div className="flex gap-2">
              <button
                onClick={() => setEditing(true)}
                className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                Editar
              </button>
              <button
                onClick={handleDelete}
                disabled={deleting}
                className="rounded-lg border border-red-300 px-3 py-1.5 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-50"
              >
                {deleting ? "..." : "Eliminar"}
              </button>
            </div>
          )}
        </div>

        <div className="space-y-6">
          <section className="rounded-lg border bg-white p-4">
            <h2 className="mb-3 font-semibold">Estadísticas</h2>
            <StatBlock stats={character.stats} readonly />
          </section>

          <section className="rounded-lg border bg-white p-4">
            <h2 className="mb-3 font-semibold">Combate</h2>
            <div className="grid grid-cols-3 gap-4 text-center">
              <div>
                <p className="text-2xl font-bold">{character.ac}</p>
                <p className="text-sm text-gray-500">Clase de Armadura</p>
              </div>
              <div>
                <p className="text-2xl font-bold">
                  {character.hp.current}/{character.hp.max}
                </p>
                <p className="text-sm text-gray-500">Puntos de Golpe</p>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-gray-200">
                  <div
                    className={`h-full ${hpColor}`}
                    style={{ width: `${Math.max(0, hpPercent)}%` }}
                  />
                </div>
              </div>
              <div>
                <p className="text-2xl font-bold">{character.speed}</p>
                <p className="text-sm text-gray-500">Velocidad (pies)</p>
              </div>
            </div>
          </section>

          {character.conditions.length > 0 && (
            <section className="rounded-lg border bg-white p-4">
              <h2 className="mb-3 font-semibold">Condiciones</h2>
              <div className="flex flex-wrap gap-2">
                {character.conditions.map((cond, i) => (
                  <span
                    key={i}
                    className="rounded-full bg-orange-100 px-3 py-1 text-sm text-orange-700"
                  >
                    {cond.type}
                  </span>
                ))}
              </div>
            </section>
          )}

          {character.notes && (
            <section className="rounded-lg border bg-white p-4">
              <h2 className="mb-3 font-semibold">Notas</h2>
              <p className="whitespace-pre-wrap text-gray-600">
                {character.notes}
              </p>
            </section>
          )}

          {character.sheetMarkdown && (
            <section className="rounded-lg border bg-white p-4">
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <h2 className="font-semibold">Character Sheet</h2>
                  {character.isIngested && (
                    <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-700">
                      Indexado
                    </span>
                  )}
                </div>
                <button
                  onClick={handleIngest}
                  disabled={ingesting}
                  className="text-sm text-indigo-600 hover:underline disabled:opacity-50"
                >
                  {ingesting
                    ? "Indexando..."
                    : character.isIngested
                    ? "Re-indexar"
                    : "Indexar para IA"}
                </button>
              </div>
              {ingestMessage && (
                <p
                  className={`mb-2 text-xs ${
                    ingestMessage.startsWith("Error")
                      ? "text-red-600"
                      : "text-green-600"
                  }`}
                >
                  {ingestMessage}
                </p>
              )}
              <pre className="max-h-64 overflow-auto rounded bg-gray-50 p-3 text-sm whitespace-pre-wrap">
                {character.sheetMarkdown}
              </pre>
            </section>
          )}
        </div>
      </div>
    </Layout>
  );
}
