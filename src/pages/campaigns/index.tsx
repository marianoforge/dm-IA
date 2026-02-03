import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/contexts/AuthContext";
import { Layout } from "@/components/ui/Layout";
import { CampaignCard } from "@/components/campaigns/CampaignCard";
import { Campaign } from "@/types/campaign";
import { getUserCampaigns } from "@/lib/firebase/campaigns";

export default function CampaignsPage() {
  const { user } = useAuth();
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadCampaigns() {
      if (!user) return;

      try {
        const userCampaigns = await getUserCampaigns(user.uid);
        setCampaigns(userCampaigns);
      } catch (error) {
        console.error("Error loading campaigns:", error);
      } finally {
        setLoading(false);
      }
    }

    loadCampaigns();
  }, [user]);

  return (
    <Layout title="Mis Campañas">
      <div className="mb-6 flex items-center justify-between">
        <p className="text-gray-600">
          Gestiona tus campañas de D&D con un DM potenciado por IA.
        </p>
        <Link
          href="/campaigns/new"
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-700"
        >
          Nueva Campaña
        </Link>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" />
        </div>
      ) : campaigns.length === 0 ? (
        <div className="rounded-lg border-2 border-dashed border-gray-300 p-12 text-center">
          <h3 className="mb-2 text-lg font-medium text-gray-900">
            No tienes campañas
          </h3>
          <p className="mb-4 text-gray-600">
            Crea tu primera campaña para comenzar a jugar.
          </p>
          <Link
            href="/campaigns/new"
            className="inline-flex rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-700"
          >
            Crear Campaña
          </Link>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {campaigns.map((campaign) => (
            <CampaignCard key={campaign.id} campaign={campaign} />
          ))}
        </div>
      )}
    </Layout>
  );
}
