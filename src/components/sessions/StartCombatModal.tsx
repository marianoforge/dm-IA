import { useState } from "react";
import { Character } from "@/types/character";
import { rollInitiative } from "@/lib/combat";

interface Participant {
  characterId: string;
  name: string;
  initiative: number;
  isPC: boolean;
  included: boolean;
}

interface StartCombatModalProps {
  party: Character[];
  onStart: (participants: Omit<Participant, "included">[]) => void;
  onCancel: () => void;
}

export function StartCombatModal({
  party,
  onStart,
  onCancel,
}: StartCombatModalProps) {
  const [participants, setParticipants] = useState<Participant[]>(() =>
    party.map((char) => ({
      characterId: char.id,
      name: char.name,
      initiative: rollInitiative(char),
      isPC: char.isPC,
      included: true,
    }))
  );

  function toggleParticipant(characterId: string) {
    setParticipants((prev) =>
      prev.map((p) =>
        p.characterId === characterId ? { ...p, included: !p.included } : p
      )
    );
  }

  function updateInitiative(characterId: string, value: number) {
    setParticipants((prev) =>
      prev.map((p) =>
        p.characterId === characterId ? { ...p, initiative: value } : p
      )
    );
  }

  function rerollInitiative(characterId: string) {
    const char = party.find((c) => c.id === characterId);
    if (!char) return;

    setParticipants((prev) =>
      prev.map((p) =>
        p.characterId === characterId
          ? { ...p, initiative: rollInitiative(char) }
          : p
      )
    );
  }

  function rerollAll() {
    setParticipants((prev) =>
      prev.map((p) => {
        const char = party.find((c) => c.id === p.characterId);
        return char ? { ...p, initiative: rollInitiative(char) } : p;
      })
    );
  }

  function handleStart() {
    const included = participants
      .filter((p) => p.included)
      .map(({ characterId, name, initiative, isPC }) => ({
        characterId,
        name,
        initiative,
        isPC,
      }));

    if (included.length > 0) {
      onStart(included);
    }
  }

  const includedCount = participants.filter((p) => p.included).length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="w-full max-w-md rounded-lg bg-white p-6 shadow-xl">
        <h2 className="mb-4 text-lg font-semibold">Iniciar Combate</h2>

        <div className="mb-4 flex items-center justify-between">
          <span className="text-sm text-gray-600">
            {includedCount} combatientes
          </span>
          <button
            onClick={rerollAll}
            className="text-sm text-indigo-600 hover:underline"
          >
            Tirar todas las iniciativas
          </button>
        </div>

        <div className="mb-4 max-h-64 space-y-2 overflow-y-auto">
          {participants.map((p) => (
            <div
              key={p.characterId}
              className={`flex items-center gap-3 rounded-lg border p-2 ${
                p.included ? "border-indigo-200 bg-indigo-50" : "bg-gray-50"
              }`}
            >
              <input
                type="checkbox"
                checked={p.included}
                onChange={() => toggleParticipant(p.characterId)}
                className="h-4 w-4 rounded"
              />

              <span className="flex-1 font-medium">{p.name}</span>

              <span
                className={`rounded px-1.5 py-0.5 text-xs ${
                  p.isPC
                    ? "bg-indigo-100 text-indigo-700"
                    : "bg-gray-200 text-gray-600"
                }`}
              >
                {p.isPC ? "PC" : "NPC"}
              </span>

              <div className="flex items-center gap-1">
                <input
                  type="number"
                  value={p.initiative}
                  onChange={(e) =>
                    updateInitiative(
                      p.characterId,
                      parseInt(e.target.value) || 0
                    )
                  }
                  className="w-14 rounded border px-2 py-1 text-center text-sm"
                />
                <button
                  onClick={() => rerollInitiative(p.characterId)}
                  className="rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
                  title="Tirar iniciativa"
                >
                  🎲
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="flex gap-3">
          <button
            onClick={onCancel}
            className="flex-1 rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            Cancelar
          </button>
          <button
            onClick={handleStart}
            disabled={includedCount === 0}
            className="flex-1 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
          >
            Iniciar Combate
          </button>
        </div>
      </div>
    </div>
  );
}
