import { useState } from "react";

interface RecapPanelProps {
  campaignId: string;
  sessionId: string;
  sessionNumber: number;
  initialShort: string;
  initialLong: string;
  onRecapGenerated?: (short: string, long: string) => void;
}

export function RecapPanel({
  campaignId,
  sessionId,
  sessionNumber,
  initialShort,
  initialLong,
  onRecapGenerated,
}: RecapPanelProps) {
  const [summaryShort, setSummaryShort] = useState(initialShort);
  const [summaryLong, setSummaryLong] = useState(initialLong);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState("");
  const [expanded, setExpanded] = useState(false);

  async function handleGenerate() {
    setGenerating(true);
    setError("");

    try {
      const res = await fetch(
        `/api/campaigns/${campaignId}/sessions/${sessionId}/recap`,
        { method: "POST" }
      );

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Error generando recap");
      }

      setSummaryShort(data.summaryShort);
      setSummaryLong(data.summaryLong);
      onRecapGenerated?.(data.summaryShort, data.summaryLong);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error desconocido");
    } finally {
      setGenerating(false);
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h4 className="font-medium text-gray-700">
          Recap - Sesión {sessionNumber}
        </h4>
        <button
          onClick={handleGenerate}
          disabled={generating}
          className="text-xs text-indigo-600 hover:underline disabled:opacity-50"
        >
          {generating ? "Generando..." : summaryShort ? "Regenerar" : "Generar"}
        </button>
      </div>

      {error && <p className="text-xs text-red-600">{error}</p>}

      {summaryShort ? (
        <div className="space-y-2">
          <div className="rounded bg-indigo-50 p-2">
            <p className="text-xs font-medium text-indigo-700">Resumen breve</p>
            <p className="mt-1 text-sm text-gray-700">{summaryShort}</p>
          </div>

          <button
            onClick={() => setExpanded(!expanded)}
            className="text-xs text-gray-500 hover:underline"
          >
            {expanded ? "Ocultar detalle" : "Ver resumen completo"}
          </button>

          {expanded && summaryLong && (
            <div className="rounded bg-gray-50 p-2">
              <p className="text-xs font-medium text-gray-700">
                Resumen detallado
              </p>
              <p className="mt-1 whitespace-pre-wrap text-sm text-gray-600">
                {summaryLong}
              </p>
            </div>
          )}
        </div>
      ) : (
        <p className="text-xs text-gray-500">
          Sin recap todavía. Genera uno para guardar el progreso de la sesión.
        </p>
      )}
    </div>
  );
}
