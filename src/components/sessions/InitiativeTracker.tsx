import { InitiativeEntry } from "@/types/gameState";
import { Character } from "@/types/character";
import { CombatantRow } from "./CombatantRow";

interface InitiativeTrackerProps {
  initiativeOrder: InitiativeEntry[];
  currentIndex: number;
  party: Character[];
}

export function InitiativeTracker({
  initiativeOrder,
  currentIndex,
  party,
}: InitiativeTrackerProps) {
  function getCharacterData(characterId: string): Character | undefined {
    return party.find((c) => c.id === characterId);
  }

  if (initiativeOrder.length === 0) {
    return <p className="text-sm text-gray-500">No hay combatientes.</p>;
  }

  return (
    <div className="space-y-1">
      {initiativeOrder.map((entry, index) => {
        const character = getCharacterData(entry.characterId);
        const isCurrent = index === currentIndex;

        return (
          <CombatantRow
            key={entry.characterId}
            entry={entry}
            character={character}
            isCurrent={isCurrent}
          />
        );
      })}
    </div>
  );
}
