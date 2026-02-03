import { InitiativeEntry } from "@/types/gameState";
import { Character } from "@/types/character";
import { ConditionBadge } from "./ConditionBadge";

interface CombatantRowProps {
  entry: InitiativeEntry;
  character?: Character;
  isCurrent: boolean;
}

export function CombatantRow({
  entry,
  character,
  isCurrent,
}: CombatantRowProps) {
  const hp = character?.hp;
  const hpPercent = hp ? (hp.current / hp.max) * 100 : 100;
  const hpColor =
    hpPercent > 50
      ? "bg-green-500"
      : hpPercent > 25
      ? "bg-yellow-500"
      : hpPercent > 0
      ? "bg-red-500"
      : "bg-gray-400";

  return (
    <div
      className={`flex items-center gap-2 rounded-lg px-3 py-2 transition-all ${
        isCurrent
          ? "bg-red-200 ring-2 ring-red-400"
          : "bg-white hover:bg-gray-50"
      }`}
    >
      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-200 text-xs font-bold">
        {entry.initiative}
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span
            className={`font-medium ${
              isCurrent ? "text-red-900" : "text-gray-900"
            }`}
          >
            {entry.name}
          </span>
          <span
            className={`rounded px-1.5 py-0.5 text-xs ${
              entry.isPC
                ? "bg-indigo-100 text-indigo-700"
                : "bg-gray-100 text-gray-600"
            }`}
          >
            {entry.isPC ? "PC" : "NPC"}
          </span>
        </div>

        {character && (
          <div className="mt-1 flex items-center gap-2">
            <div className="flex items-center gap-1 text-xs text-gray-500">
              <span>AC {character.ac}</span>
              <span>•</span>
              <span>
                HP {hp?.current}/{hp?.max}
              </span>
            </div>
          </div>
        )}
      </div>

      {character && (
        <div className="flex flex-col items-end gap-1">
          <div className="h-2 w-16 overflow-hidden rounded-full bg-gray-200">
            <div
              className={`h-full ${hpColor} transition-all`}
              style={{ width: `${Math.max(0, hpPercent)}%` }}
            />
          </div>

          {character.conditions.length > 0 && (
            <div className="flex flex-wrap justify-end gap-0.5">
              {character.conditions.slice(0, 3).map((cond, i) => (
                <ConditionBadge key={i} condition={cond.type} size="sm" />
              ))}
              {character.conditions.length > 3 && (
                <span className="text-xs text-gray-400">
                  +{character.conditions.length - 3}
                </span>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
