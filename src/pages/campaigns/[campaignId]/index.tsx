import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import Link from "next/link";
import { useAuth } from "@/contexts/AuthContext";
import { Layout } from "@/components/ui/Layout";
import { Campaign } from "@/types/campaign";
import {
  getCampaign,
  deleteCampaign,
  isUserDM,
} from "@/lib/firebase/campaigns";

export default function CampaignDetailPage() {
  const router = useRouter();
  const { campaignId } = router.query;
  const { user } = useAuth();
  const [campaign, setCampaign] = useState<Campaign | null>(null);
  const [isDM, setIsDM] = useState(false);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    async function loadCampaign() {
      if (!campaignId || typeof campaignId !== "string" || !user) return;

      try {
        const [campaignData, dmStatus] = await Promise.all([
          getCampaign(campaignId),
          isUserDM(campaignId, user.uid),
        ]);

        if (!campaignData) {
          router.push("/campaigns");
          return;
        }

        setCampaign(campaignData);
        setIsDM(dmStatus);
      } catch (error) {
        console.error("Error loading campaign:", error);
      } finally {
        setLoading(false);
      }
    }

    loadCampaign();
  }, [campaignId, user, router]);

  async function handleDelete() {
    if (!campaignId || typeof campaignId !== "string") return;
    if (!confirm("¿Estás seguro de que quieres eliminar esta campaña?")) return;

    setDeleting(true);
    try {
      await deleteCampaign(campaignId);
      router.push("/campaigns");
    } catch (error) {
      console.error("Error deleting campaign:", error);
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

  if (!campaign) {
    return (
      <Layout>
        <p>Campaña no encontrada</p>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="mb-6 flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{campaign.name}</h1>
          {campaign.description && (
            <p className="mt-2 text-gray-600">{campaign.description}</p>
          )}
        </div>
        {isDM && (
          <div className="flex gap-2">
            <button
              onClick={handleDelete}
              disabled={deleting}
              className="rounded-lg border border-red-300 px-4 py-2 text-sm font-medium text-red-700 transition-colors hover:bg-red-50 disabled:opacity-50"
            >
              {deleting ? "Eliminando..." : "Eliminar"}
            </button>
          </div>
        )}
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        <section className="rounded-lg border bg-white p-6">
          <h2 className="mb-4 text-lg font-semibold">Sesiones</h2>
          <p className="mb-4 text-sm text-gray-600">
            Gestiona las sesiones de juego de esta campaña.
          </p>
          <Link
            href={`/campaigns/${campaignId}/sessions`}
            className="inline-flex rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-700"
          >
            Ver Sesiones
          </Link>
        </section>

        <section className="rounded-lg border bg-white p-6">
          <h2 className="mb-4 text-lg font-semibold">Personajes</h2>
          <p className="mb-4 text-sm text-gray-600">
            PCs y NPCs de la campaña.
          </p>
          <Link
            href={`/campaigns/${campaignId}/characters`}
            className="inline-flex rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-700"
          >
            Ver Personajes
          </Link>
        </section>

        <section className="rounded-lg border bg-white p-6">
          <h2 className="mb-4 text-lg font-semibold">Aventuras</h2>
          <p className="mb-4 text-sm text-gray-600">
            Módulos y bibles de aventura para el DM.
          </p>
          <Link
            href={`/campaigns/${campaignId}/adventures`}
            className="inline-flex rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-700"
          >
            Ver Aventuras
          </Link>
        </section>

        <section className="rounded-lg border bg-white p-6">
          <h2 className="mb-4 text-lg font-semibold">Reglas</h2>
          <p className="mb-4 text-sm text-gray-600">
            House rules y rule cards de D&D Beyond.
          </p>
          <Link
            href={`/campaigns/${campaignId}/rules`}
            className="inline-flex rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-700"
          >
            Ver Reglas
          </Link>
        </section>
      </div>
    </Layout>
  );
}
