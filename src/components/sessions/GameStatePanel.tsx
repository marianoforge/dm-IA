import { GameState } from "@/types/gameState";

interface GameStatePanelProps {
  gameState: GameState;
}

const THREAT_COLORS = {
  safe: "text-green-600",
  moderate: "text-yellow-600",
  dangerous: "text-orange-600",
  deadly: "text-red-600",
};

const TIME_LABELS = {
  dawn: "Amanecer",
  morning: "Mañana",
  noon: "Mediodía",
  afternoon: "Tarde",
  dusk: "Atardecer",
  night: "Noche",
};

export function GameStatePanel({ gameState }: GameStatePanelProps) {
  return (
    <div className="w-80 overflow-y-auto rounded-lg border bg-white p-4">
      <h3 className="mb-4 font-semibold">Estado del Juego</h3>

      <div className="space-y-4 text-sm">
        <section>
          <h4 className="mb-2 font-medium text-gray-700">Escena</h4>
          <div className="space-y-1 text-gray-600">
            <p>{gameState.scene.locationName || "Ubicación desconocida"}</p>
            <p>Hora: {TIME_LABELS[gameState.scene.timeOfDay]}</p>
            <p className={THREAT_COLORS[gameState.scene.threatLevel]}>
              Peligro: {gameState.scene.threatLevel}
            </p>
          </div>
        </section>

        <section>
          <h4 className="mb-2 font-medium text-gray-700">
            Party ({gameState.party.length})
          </h4>
          {gameState.party.length === 0 ? (
            <p className="text-gray-500">Sin personajes</p>
          ) : (
            <ul className="space-y-2">
              {gameState.party.map((char) => (
                <li key={char.id} className="rounded bg-gray-50 p-2">
                  <div className="flex items-center justify-between">
                    <span className="font-medium">{char.name}</span>
                    <span className="text-xs">AC {char.ac}</span>
                  </div>
                  <div className="mt-1 flex items-center gap-2">
                    <div className="flex-1">
                      <div className="h-2 rounded-full bg-gray-200">
                        <div
                          className="h-2 rounded-full bg-red-500"
                          style={{
                            width: `${(char.hp.current / char.hp.max) * 100}%`,
                          }}
                        />
                      </div>
                    </div>
                    <span className="text-xs">
                      {char.hp.current}/{char.hp.max}
                    </span>
                  </div>
                  {char.conditions.length > 0 && (
                    <div className="mt-1 flex flex-wrap gap-1">
                      {char.conditions.map((cond, i) => (
                        <span
                          key={i}
                          className="rounded bg-orange-100 px-1 py-0.5 text-xs text-orange-700"
                        >
                          {cond.type}
                        </span>
                      ))}
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>

        {gameState.combat && (
          <section>
            <h4 className="mb-2 font-medium text-gray-700">Combate</h4>
            <div className="rounded border border-red-200 bg-red-50 p-2">
              <p className="font-medium text-red-700">
                Ronda {gameState.combat.round}
              </p>
              <ul className="mt-2 space-y-1">
                {gameState.combat.initiativeOrder.map((entry, idx) => (
                  <li
                    key={entry.characterId}
                    className={`flex items-center justify-between rounded px-2 py-1 ${
                      idx === gameState.combat!.turnIndex
                        ? "bg-red-200 font-medium"
                        : ""
                    }`}
                  >
                    <span>{entry.name}</span>
                    <span className="text-xs">{entry.initiative}</span>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        )}

        {gameState.clocks.length > 0 && (
          <section>
            <h4 className="mb-2 font-medium text-gray-700">Relojes</h4>
            <ul className="space-y-2">
              {gameState.clocks.map((clock) => (
                <li key={clock.id} className="rounded bg-gray-50 p-2">
                  <p className="text-xs font-medium">{clock.name}</p>
                  <div className="mt-1 flex gap-0.5">
                    {Array.from({ length: clock.segments }).map((_, i) => (
                      <div
                        key={i}
                        className={`h-3 flex-1 rounded ${
                          i < clock.filled ? "bg-indigo-500" : "bg-gray-300"
                        }`}
                      />
                    ))}
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}

        {gameState.quests.length > 0 && (
          <section>
            <h4 className="mb-2 font-medium text-gray-700">Misiones</h4>
            <ul className="space-y-1">
              {gameState.quests
                .filter((q) => q.status === "active")
                .map((quest) => (
                  <li key={quest.id} className="text-gray-600">
                    • {quest.title}
                  </li>
                ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}
