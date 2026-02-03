import Link from "next/link";
import { Campaign } from "@/types/campaign";

interface CampaignCardProps {
  campaign: Campaign;
}

export function CampaignCard({ campaign }: CampaignCardProps) {
  const createdAt = campaign.createdAt?.toDate?.()
    ? campaign.createdAt.toDate().toLocaleDateString("es-ES", {
        year: "numeric",
        month: "short",
        day: "numeric",
      })
    : "Fecha desconocida";

  return (
    <Link
      href={`/campaigns/${campaign.id}`}
      className="block rounded-lg border border-gray-200 bg-white p-6 shadow-sm transition-all hover:border-indigo-300 hover:shadow-md"
    >
      <h3 className="mb-2 text-lg font-semibold text-gray-900">
        {campaign.name}
      </h3>
      {campaign.description && (
        <p className="mb-4 line-clamp-2 text-sm text-gray-600">
          {campaign.description}
        </p>
      )}
      <div className="flex items-center justify-between text-xs text-gray-500">
        <span>Creada: {createdAt}</span>
        <span className="rounded-full bg-indigo-100 px-2 py-1 text-indigo-700">
          DM
        </span>
      </div>
    </Link>
  );
}
