import { useState } from "react";
import { Clock, ClockType } from "@/types/clock";

interface ClocksPanelProps {
  clocks: Clock[];
  onUpdate: (clocks: Clock[]) => void;
  readOnly?: boolean;
}

const CLOCK_TYPE_COLORS: Record<ClockType, { bg: string; filled: string }> = {
  progress: { bg: "bg-gray-300", filled: "bg-indigo-500" },
  countdown: { bg: "bg-gray-300", filled: "bg-amber-500" },
  danger: { bg: "bg-gray-300", filled: "bg-red-500" },
};

const CLOCK_TYPE_LABELS: Record<ClockType, string> = {
  progress: "Progreso",
  countdown: "Cuenta atrás",
  danger: "Peligro",
};

export function ClocksPanel({ clocks, onUpdate, readOnly }: ClocksPanelProps) {
  const [showForm, setShowForm] = useState(false);
  const [newClock, setNewClock] = useState({
    name: "",
    type: "progress" as ClockType,
    segments: 4,
    description: "",
  });

  function handleAddClock() {
    if (!newClock.name.trim()) return;

    const clock: Clock = {
      id: `clock_${Date.now()}`,
      name: newClock.name,
      type: newClock.type,
      segments: newClock.segments,
      filled: 0,
      description: newClock.description || undefined,
    };

    onUpdate([...clocks, clock]);
    setNewClock({ name: "", type: "progress", segments: 4, description: "" });
    setShowForm(false);
  }

  function handleFill(clockId: string, delta: number) {
    onUpdate(
      clocks.map((c) => {
        if (c.id !== clockId) return c;
        const newFilled = Math.max(0, Math.min(c.segments, c.filled + delta));
        return { ...c, filled: newFilled };
      })
    );
  }

  function handleDelete(clockId: string) {
    if (!confirm("¿Eliminar este reloj?")) return;
    onUpdate(clocks.filter((c) => c.id !== clockId));
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h4 className="font-medium text-gray-700">Relojes</h4>
        {!readOnly && (
          <button
            onClick={() => setShowForm(!showForm)}
            className="text-xs text-indigo-600 hover:underline"
          >
            {showForm ? "Cancelar" : "+ Nuevo"}
          </button>
        )}
      </div>

      {showForm && (
        <div className="space-y-2 rounded border bg-gray-50 p-3">
          <input
            type="text"
            value={newClock.name}
            onChange={(e) => setNewClock({ ...newClock, name: e.target.value })}
            placeholder="Nombre del reloj"
            className="w-full rounded border px-2 py-1 text-sm"
          />
          <div className="flex gap-2">
            <select
              value={newClock.type}
              onChange={(e) =>
                setNewClock({ ...newClock, type: e.target.value as ClockType })
              }
              className="flex-1 rounded border px-2 py-1 text-sm"
            >
              <option value="progress">Progreso</option>
              <option value="countdown">Cuenta atrás</option>
              <option value="danger">Peligro</option>
            </select>
            <select
              value={newClock.segments}
              onChange={(e) =>
                setNewClock({ ...newClock, segments: Number(e.target.value) })
              }
              className="w-20 rounded border px-2 py-1 text-sm"
            >
              {[4, 6, 8, 10, 12].map((n) => (
                <option key={n} value={n}>
                  {n} seg
                </option>
              ))}
            </select>
          </div>
          <input
            type="text"
            value={newClock.description}
            onChange={(e) =>
              setNewClock({ ...newClock, description: e.target.value })
            }
            placeholder="Descripción (opcional)"
            className="w-full rounded border px-2 py-1 text-sm"
          />
          <button
            onClick={handleAddClock}
            disabled={!newClock.name.trim()}
            className="w-full rounded bg-indigo-600 py-1 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            Crear Reloj
          </button>
        </div>
      )}

      {clocks.length === 0 ? (
        <p className="text-xs text-gray-500">Sin relojes activos</p>
      ) : (
        <ul className="space-y-2">
          {clocks.map((clock) => {
            const colors = CLOCK_TYPE_COLORS[clock.type];
            return (
              <li key={clock.id} className="rounded bg-gray-50 p-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium">{clock.name}</span>
                  <span className="text-xs text-gray-500">
                    {CLOCK_TYPE_LABELS[clock.type]}
                  </span>
                </div>
                {clock.description && (
                  <p className="mt-0.5 text-xs text-gray-500">
                    {clock.description}
                  </p>
                )}
                <div className="mt-2 flex items-center gap-2">
                  {!readOnly && (
                    <button
                      onClick={() => handleFill(clock.id, -1)}
                      disabled={clock.filled === 0}
                      className="h-6 w-6 rounded bg-gray-200 text-xs font-bold hover:bg-gray-300 disabled:opacity-30"
                    >
                      -
                    </button>
                  )}
                  <div className="flex flex-1 gap-0.5">
                    {Array.from({ length: clock.segments }).map((_, i) => (
                      <div
                        key={i}
                        className={`h-4 flex-1 rounded ${
                          i < clock.filled ? colors.filled : colors.bg
                        }`}
                      />
                    ))}
                  </div>
                  {!readOnly && (
                    <button
                      onClick={() => handleFill(clock.id, 1)}
                      disabled={clock.filled === clock.segments}
                      className="h-6 w-6 rounded bg-gray-200 text-xs font-bold hover:bg-gray-300 disabled:opacity-30"
                    >
                      +
                    </button>
                  )}
                </div>
                <div className="mt-1 flex items-center justify-between text-xs text-gray-500">
                  <span>
                    {clock.filled}/{clock.segments}
                  </span>
                  {!readOnly && (
                    <button
                      onClick={() => handleDelete(clock.id)}
                      className="text-red-500 hover:underline"
                    >
                      Eliminar
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
