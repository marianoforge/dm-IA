import { useState } from "react";
import { Character, CharacterStats } from "@/types/character";
import { StatBlock } from "./StatBlock";

interface CharacterFormProps {
  character: Omit<Character, "id">;
  onSubmit: (character: Omit<Character, "id">) => Promise<void>;
  onCancel: () => void;
  isLoading?: boolean;
}

export function CharacterForm({
  character: initialCharacter,
  onSubmit,
  onCancel,
  isLoading = false,
}: CharacterFormProps) {
  const [character, setCharacter] = useState(initialCharacter);
  const [error, setError] = useState("");

  function updateField<K extends keyof Omit<Character, "id">>(
    field: K,
    value: Omit<Character, "id">[K]
  ) {
    setCharacter((prev) => ({ ...prev, [field]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (!character.name.trim()) {
      setError("El nombre es requerido");
      return;
    }

    try {
      await onSubmit(character);
    } catch (err) {
      setError("Error al guardar el personaje");
      console.error(err);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <label className="block text-sm font-medium text-gray-700">
            Nombre
          </label>
          <input
            type="text"
            value={character.name}
            onChange={(e) => updateField("name", e.target.value)}
            className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2"
            disabled={isLoading}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700">
            Tipo
          </label>
          <select
            value={character.isPC ? "pc" : "npc"}
            onChange={(e) => updateField("isPC", e.target.value === "pc")}
            className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2"
            disabled={isLoading}
          >
            <option value="pc">Personaje Jugador (PC)</option>
            <option value="npc">NPC</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700">
            Raza
          </label>
          <input
            type="text"
            value={character.race || ""}
            onChange={(e) => updateField("race", e.target.value)}
            className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2"
            disabled={isLoading}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700">
            Clase
          </label>
          <input
            type="text"
            value={character.class || ""}
            onChange={(e) => updateField("class", e.target.value)}
            className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2"
            disabled={isLoading}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700">
            Nivel
          </label>
          <input
            type="number"
            value={character.level || 1}
            onChange={(e) =>
              updateField("level", parseInt(e.target.value) || 1)
            }
            min={1}
            max={20}
            className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2"
            disabled={isLoading}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700">
            Velocidad (pies)
          </label>
          <input
            type="number"
            value={character.speed}
            onChange={(e) =>
              updateField("speed", parseInt(e.target.value) || 30)
            }
            className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2"
            disabled={isLoading}
          />
        </div>
      </div>

      <div>
        <label className="mb-2 block text-sm font-medium text-gray-700">
          Estadísticas
        </label>
        <StatBlock
          stats={character.stats}
          onChange={(stats: CharacterStats) => updateField("stats", stats)}
        />
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <div>
          <label className="block text-sm font-medium text-gray-700">
            HP Actual
          </label>
          <input
            type="number"
            value={character.hp.current}
            onChange={(e) =>
              updateField("hp", {
                ...character.hp,
                current: parseInt(e.target.value) || 0,
              })
            }
            className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2"
            disabled={isLoading}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700">
            HP Máximo
          </label>
          <input
            type="number"
            value={character.hp.max}
            onChange={(e) =>
              updateField("hp", {
                ...character.hp,
                max: parseInt(e.target.value) || 1,
              })
            }
            min={1}
            className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2"
            disabled={isLoading}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700">
            Clase de Armadura
          </label>
          <input
            type="number"
            value={character.ac}
            onChange={(e) => updateField("ac", parseInt(e.target.value) || 10)}
            className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2"
            disabled={isLoading}
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700">Notas</label>
        <textarea
          value={character.notes || ""}
          onChange={(e) => updateField("notes", e.target.value)}
          rows={3}
          className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2"
          disabled={isLoading}
        />
      </div>

      <div className="flex gap-4">
        <button
          type="button"
          onClick={onCancel}
          className="flex-1 rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50"
          disabled={isLoading}
        >
          Cancelar
        </button>
        <button
          type="submit"
          className="flex-1 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-700 disabled:opacity-50"
          disabled={isLoading}
        >
          {isLoading ? "Guardando..." : "Guardar"}
        </button>
      </div>
    </form>
  );
}
