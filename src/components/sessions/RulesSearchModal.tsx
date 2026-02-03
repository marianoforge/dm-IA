import { useState } from "react";
import { SearchResult } from "@/lib/pinecone";

interface RulesSearchModalProps {
  onClose: () => void;
}

export function RulesSearchModal({ onClose }: RulesSearchModalProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [searched, setSearched] = useState(false);

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    if (!query.trim()) return;

    setLoading(true);
    setError("");
    setSearched(true);

    try {
      const response = await fetch("/api/rules/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: query.trim(), topK: 5 }),
      });

      if (!response.ok) throw new Error("Error en la búsqueda");

      const data = await response.json();
      setResults(data.results);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error desconocido");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="w-full max-w-2xl rounded-lg bg-white shadow-xl">
        <div className="flex items-center justify-between border-b p-4">
          <h2 className="text-lg font-semibold">Buscar Reglas (SRD 5.2)</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSearch} className="border-b p-4">
          <div className="flex gap-2">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Ej: ¿Cómo funciona el ataque de oportunidad?"
              className="flex-1 rounded-lg border border-gray-300 px-4 py-2 focus:border-indigo-500 focus:outline-none"
              autoFocus
            />
            <button
              type="submit"
              disabled={loading || !query.trim()}
              className="rounded-lg bg-indigo-600 px-4 py-2 font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              {loading ? "..." : "Buscar"}
            </button>
          </div>
        </form>

        <div className="max-h-96 overflow-y-auto p-4">
          {error && (
            <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
              {error}
            </div>
          )}

          {!searched && !loading && (
            <p className="text-center text-gray-500">
              Busca reglas del SRD 5.2 usando lenguaje natural.
            </p>
          )}

          {searched && results.length === 0 && !loading && (
            <p className="text-center text-gray-500">
              No se encontraron resultados para "{query}"
            </p>
          )}

          {results.length > 0 && (
            <div className="space-y-4">
              {results.map((result, i) => (
                <div
                  key={result.id}
                  className="rounded-lg border bg-gray-50 p-4"
                >
                  <div className="mb-2 flex items-center justify-between">
                    <h3 className="font-medium text-gray-900">
                      {result.title}
                    </h3>
                    <span className="rounded bg-indigo-100 px-2 py-0.5 text-xs text-indigo-700">
                      {(result.score * 100).toFixed(0)}% match
                    </span>
                  </div>
                  <p className="mb-2 text-xs text-gray-500">
                    {result.section} • {result.source}
                  </p>
                  <p className="whitespace-pre-wrap text-sm text-gray-700">
                    {result.content.length > 500
                      ? result.content.slice(0, 500) + "..."
                      : result.content}
                  </p>
                  {result.tags.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1">
                      {result.tags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded bg-gray-200 px-1.5 py-0.5 text-xs text-gray-600"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="border-t p-4">
          <button
            onClick={onClose}
            className="w-full rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
}
