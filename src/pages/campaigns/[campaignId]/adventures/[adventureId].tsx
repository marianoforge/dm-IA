import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import Link from "next/link";
import { useAuth } from "@/contexts/AuthContext";
import { Layout } from "@/components/ui/Layout";
import { Adventure } from "@/types/adventure";
import { isUserDM } from "@/lib/firebase/campaigns";

export default function AdventureDetailPage() {
  const router = useRouter();
  const { campaignId, adventureId } = router.query;
  const { user, getToken } = useAuth();
  const [adventure, setAdventure] = useState<Adventure | null>(null);
  const [isDM, setIsDM] = useState(false);
  const [loading, setLoading] = useState(true);
  const [ingesting, setIngesting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    async function load() {
      if (
        !campaignId ||
        typeof campaignId !== "string" ||
        !adventureId ||
        typeof adventureId !== "string" ||
        !user
      )
        return;

      try {
        const [dmStatus, token] = await Promise.all([
          isUserDM(campaignId, user.uid),
          getToken(),
        ]);
        setIsDM(dmStatus);

        const res = await fetch(
          `/api/campaigns/${campaignId}/adventures/${adventureId}`,
          { headers: { Authorization: `Bearer ${token}` } }
        );

        if (res.ok) {
          const data = await res.json();
          setAdventure(data.adventure);
        } else {
          router.push(`/campaigns/${campaignId}/adventures`);
        }
      } catch (error) {
        console.error("Error loading adventure:", error);
      } finally {
        setLoading(false);
      }
    }

    load();
  }, [campaignId, adventureId, user, getToken, router]);

  async function handleIngest() {
    if (!campaignId || !adventureId) return;

    setIngesting(true);
    setMessage("");

    try {
      const token = await getToken();
      const res = await fetch(
        `/api/campaigns/${campaignId}/adventures/${adventureId}/ingest`,
        {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      const data = await res.json();

      if (res.ok) {
        setMessage(`Indexada con ${data.chunksIngested} chunks`);
        setAdventure((prev) => (prev ? { ...prev, isIngested: true } : null));
      } else {
        setMessage(`Error: ${data.error}`);
      }
    } catch (error) {
      setMessage("Error al indexar");
      console.error(error);
    } finally {
      setIngesting(false);
    }
  }

  async function handleDelete() {
    if (!campaignId || !adventureId) return;
    if (!confirm("¿Eliminar esta aventura?")) return;

    setDeleting(true);

    try {
      const token = await getToken();
      await fetch(`/api/campaigns/${campaignId}/adventures/${adventureId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      router.push(`/campaigns/${campaignId}/adventures`);
    } catch (error) {
      console.error(error);
      setDeleting(false);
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

  if (!adventure) {
    return (
      <Layout>
        <p>Aventura no encontrada</p>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="mb-6">
        <Link
          href={`/campaigns/${campaignId}/adventures`}
          className="text-sm text-indigo-600 hover:underline"
        >
          ← Volver a aventuras
        </Link>
        <div className="mt-2 flex items-start justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              {adventure.title}
            </h1>
            <div className="mt-1 flex items-center gap-3 text-sm text-gray-500">
              <span>
                Nivel {adventure.levelRange.min}-{adventure.levelRange.max}
              </span>
              {adventure.isIngested && (
                <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-700">
                  Indexada en Pinecone
                </span>
              )}
            </div>
          </div>
          {isDM && (
            <div className="flex gap-2">
              <button
                onClick={handleIngest}
                disabled={ingesting}
                className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-700 disabled:opacity-50"
              >
                {ingesting
                  ? "Indexando..."
                  : adventure.isIngested
                  ? "Re-indexar"
                  : "Indexar para RAG"}
              </button>
              <button
                onClick={handleDelete}
                disabled={deleting}
                className="rounded-lg border border-red-300 px-4 py-2 text-sm font-medium text-red-700 transition-colors hover:bg-red-50 disabled:opacity-50"
              >
                Eliminar
              </button>
            </div>
          )}
        </div>
      </div>

      {message && (
        <div
          className={`mb-4 rounded-lg p-3 text-sm ${
            message.startsWith("Error")
              ? "bg-red-50 text-red-700"
              : "bg-green-50 text-green-700"
          }`}
        >
          {message}
        </div>
      )}

      {adventure.description && (
        <p className="mb-4 text-gray-600">{adventure.description}</p>
      )}

      {adventure.tags.length > 0 && (
        <div className="mb-4 flex flex-wrap gap-2">
          {adventure.tags.map((tag) => (
            <span
              key={tag}
              className="rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-700"
            >
              {tag}
            </span>
          ))}
        </div>
      )}

      <div className="rounded-lg border bg-white p-6">
        <h2 className="mb-4 text-lg font-semibold">Adventure Bible</h2>
        <div className="prose prose-sm max-w-none">
          <pre className="whitespace-pre-wrap rounded-lg bg-gray-50 p-4 text-sm">
            {adventure.bibleMarkdown}
          </pre>
        </div>
      </div>
    </Layout>
  );
}
