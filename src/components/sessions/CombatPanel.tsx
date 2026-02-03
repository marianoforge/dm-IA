import { CombatState } from "@/types/gameState";
import { Character } from "@/types/character";
import { InitiativeTracker } from "./InitiativeTracker";

interface CombatPanelProps {
  combat: CombatState | null;
  party: Character[];
  onStartCombat: () => void;
  onEndCombat: () => void;
  onAdvanceTurn: () => void;
  onPreviousTurn: () => void;
}

export function CombatPanel({
  combat,
  party,
  onStartCombat,
  onEndCombat,
  onAdvanceTurn,
  onPreviousTurn,
}: CombatPanelProps) {
  if (!combat) {
    return (
      <div className="rounded-lg border bg-white p-4">
        <h3 className="mb-4 font-semibold">Combate</h3>
        <p className="mb-4 text-sm text-gray-500">No hay combate activo.</p>
        <button
          onClick={onStartCombat}
          disabled={party.length === 0}
          className="w-full rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-red-700 disabled:opacity-50"
        >
          Iniciar Combate
        </button>
        {party.length === 0 && (
          <p className="mt-2 text-xs text-gray-400">
            Agrega personajes al party primero.
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-red-200 bg-red-50 p-4">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="font-semibold text-red-800">
          Combate — Ronda {combat.round}
        </h3>
        <button
          onClick={onEndCombat}
          className="rounded px-2 py-1 text-xs font-medium text-red-600 hover:bg-red-100"
        >
          Terminar
        </button>
      </div>

      <InitiativeTracker
        initiativeOrder={combat.initiativeOrder}
        currentIndex={combat.turnIndex}
        party={party}
      />

      <div className="mt-4 flex gap-2">
        <button
          onClick={onPreviousTurn}
          disabled={combat.round === 1 && combat.turnIndex === 0}
          className="flex-1 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50 disabled:opacity-50"
        >
          ← Anterior
        </button>
        <button
          onClick={onAdvanceTurn}
          className="flex-1 rounded-lg bg-red-600 px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-red-700"
        >
          Siguiente →
        </button>
      </div>

      {combat.effects.length > 0 && (
        <div className="mt-4">
          <h4 className="mb-2 text-xs font-medium text-red-700">
            Efectos Activos
          </h4>
          <ul className="space-y-1">
            {combat.effects.map((effect) => (
              <li
                key={effect.id}
                className="flex items-center justify-between rounded bg-white px-2 py-1 text-xs"
              >
                <span>{effect.name}</span>
                <span className="text-gray-500">{effect.duration} turnos</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
