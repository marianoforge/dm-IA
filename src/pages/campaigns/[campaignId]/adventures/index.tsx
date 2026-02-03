import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import Link from "next/link";
import { useAuth } from "@/contexts/AuthContext";
import { Layout } from "@/components/ui/Layout";
import { Adventure } from "@/types/adventure";
import { isUserDM } from "@/lib/firebase/campaigns";

export default function AdventuresPage() {
  const router = useRouter();
  const { campaignId } = router.query;
  const { user, getToken } = useAuth();
  const [adventures, setAdventures] = useState<Adventure[]>([]);
  const [isDM, setIsDM] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      if (!campaignId || typeof campaignId !== "string" || !user) return;

      try {
        const [dmStatus, token] = await Promise.all([
          isUserDM(campaignId, user.uid),
          getToken(),
        ]);
        setIsDM(dmStatus);

        const res = await fetch(`/api/campaigns/${campaignId}/adventures`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (res.ok) {
          const data = await res.json();
          setAdventures(data.adventures || []);
        }
      } catch (error) {
        console.error("Error loading adventures:", error);
      } finally {
        setLoading(false);
      }
    }

    load();
  }, [campaignId, user, getToken]);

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
    <Layout>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <Link
            href={`/campaigns/${campaignId}`}
            className="text-sm text-indigo-600 hover:underline"
          >
            ← Volver a la campaña
          </Link>
          <h1 className="mt-2 text-2xl font-bold text-gray-900">Aventuras</h1>
        </div>
        {isDM && (
          <Link
            href={`/campaigns/${campaignId}/adventures/new`}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-700"
          >
            Nueva Aventura
          </Link>
        )}
      </div>

      {adventures.length === 0 ? (
        <div className="rounded-lg border-2 border-dashed border-gray-300 p-12 text-center">
          <p className="text-gray-500">
            No hay aventuras todavía.
            {isDM && " Sube un módulo o bible para comenzar."}
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {adventures.map((adventure) => (
            <Link
              key={adventure.id}
              href={`/campaigns/${campaignId}/adventures/${adventure.id}`}
              className="block rounded-lg border bg-white p-4 transition-shadow hover:shadow-md"
            >
              <div className="flex items-start justify-between">
                <h3 className="font-semibold text-gray-900">
                  {adventure.title}
                </h3>
                {adventure.isIngested && (
                  <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-700">
                    Indexada
                  </span>
                )}
              </div>
              {adventure.description && (
                <p className="mt-1 text-sm text-gray-600 line-clamp-2">
                  {adventure.description}
                </p>
              )}
              <div className="mt-3 flex items-center gap-2 text-xs text-gray-500">
                <span>
                  Nivel {adventure.levelRange.min}-{adventure.levelRange.max}
                </span>
                {adventure.tags.length > 0 && (
                  <>
                    <span>•</span>
                    <span>{adventure.tags.slice(0, 2).join(", ")}</span>
                  </>
                )}
              </div>
            </Link>
          ))}
        </div>
      )}
    </Layout>
  );
}
