import Link from "next/link";
import { Character } from "@/types/character";

interface CharacterCardProps {
  character: Character;
  campaignId: string;
}

export function CharacterCard({ character, campaignId }: CharacterCardProps) {
  const hpPercent = (character.hp.current / character.hp.max) * 100;
  const hpColor =
    hpPercent > 50
      ? "bg-green-500"
      : hpPercent > 25
      ? "bg-yellow-500"
      : "bg-red-500";

  return (
    <Link
      href={`/campaigns/${campaignId}/characters/${character.id}`}
      className="block rounded-lg border border-gray-200 bg-white p-4 shadow-sm transition-all hover:border-indigo-300 hover:shadow-md"
    >
      <div className="mb-2 flex items-center justify-between">
        <h3 className="font-semibold text-gray-900">{character.name}</h3>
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

      {character.class && character.race && (
        <p className="mb-2 text-sm text-gray-600">
          {character.race} {character.class}
          {character.level ? ` Nv.${character.level}` : ""}
        </p>
      )}

      <div className="mb-2 flex items-center gap-4 text-sm">
        <span className="text-gray-600">AC {character.ac}</span>
        <span className="text-gray-600">
          HP {character.hp.current}/{character.hp.max}
        </span>
      </div>

      <div className="h-2 overflow-hidden rounded-full bg-gray-200">
        <div
          className={`h-full ${hpColor} transition-all`}
          style={{ width: `${Math.max(0, Math.min(100, hpPercent))}%` }}
        />
      </div>

      {character.conditions.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1">
          {character.conditions.map((cond, i) => (
            <span
              key={i}
              className="rounded bg-orange-100 px-1.5 py-0.5 text-xs text-orange-700"
            >
              {cond.type}
            </span>
          ))}
        </div>
      )}
    </Link>
  );
}
