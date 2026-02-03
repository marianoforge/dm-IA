import { useState } from "react";
import { BookType } from "@/types/rules";

interface AddExcerptModalProps {
  campaignId: string;
  onClose: () => void;
  onSuccess?: () => void;
}

const BOOKS: { value: BookType; label: string }[] = [
  { value: "PHB", label: "Player's Handbook" },
  { value: "DMG", label: "Dungeon Master's Guide" },
  { value: "MM", label: "Monster Manual" },
  { value: "XGE", label: "Xanathar's Guide" },
  { value: "TCE", label: "Tasha's Cauldron" },
  { value: "other", label: "Otro" },
];

export function AddExcerptModal({
  campaignId,
  onClose,
  onSuccess,
}: AddExcerptModalProps) {
  const [title, setTitle] = useState("");
  const [book, setBook] = useState<BookType>("PHB");
  const [ddbUrl, setDdbUrl] = useState("");
  const [rawExcerpt, setRawExcerpt] = useState("");
  const [tags, setTags] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<{
    summary: string;
    steps: string[];
  } | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSaving(true);

    try {
      const res = await fetch("/api/rules/excerpt", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          campaignId,
          title,
          book,
          ddbUrl: ddbUrl || undefined,
          rawExcerpt,
          tags: tags
            .split(",")
            .map((t) => t.trim())
            .filter(Boolean),
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Error al crear excerpt");
      }

      setResult({
        summary: data.ruleCard.summary,
        steps: data.ruleCard.steps,
      });

      onSuccess?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error desconocido");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-lg bg-white p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl font-bold">Agregar Rule Excerpt</h2>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700"
          >
            ✕
          </button>
        </div>

        {result ? (
          <div className="space-y-4">
            <div className="rounded-lg bg-green-50 p-4">
              <p className="font-medium text-green-700">
                Rule Card creada e indexada
              </p>
            </div>
            <div className="space-y-2">
              <h3 className="font-medium">Resumen generado:</h3>
              <p className="text-sm text-gray-600">{result.summary}</p>
              {result.steps.length > 0 && (
                <>
                  <h3 className="font-medium">Pasos:</h3>
                  <ul className="list-inside list-decimal text-sm text-gray-600">
                    {result.steps.map((step, i) => (
                      <li key={i}>{step}</li>
                    ))}
                  </ul>
                </>
              )}
            </div>
            <button
              onClick={onClose}
              className="w-full rounded-lg bg-indigo-600 py-2 text-sm font-medium text-white hover:bg-indigo-700"
            >
              Cerrar
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
                {error}
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-gray-700">
                Título de la regla *
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                className="mt-1 w-full rounded-lg border px-3 py-2"
                placeholder="ej: Opportunity Attack"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Libro *
                </label>
                <select
                  value={book}
                  onChange={(e) => setBook(e.target.value as BookType)}
                  className="mt-1 w-full rounded-lg border px-3 py-2"
                >
                  {BOOKS.map((b) => (
                    <option key={b.value} value={b.value}>
                      {b.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  URL de D&D Beyond
                </label>
                <input
                  type="url"
                  value={ddbUrl}
                  onChange={(e) => setDdbUrl(e.target.value)}
                  className="mt-1 w-full rounded-lg border px-3 py-2"
                  placeholder="https://www.dndbeyond.com/..."
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700">
                Excerpt del libro *
              </label>
              <textarea
                value={rawExcerpt}
                onChange={(e) => setRawExcerpt(e.target.value)}
                required
                rows={8}
                className="mt-1 w-full rounded-lg border px-3 py-2 font-mono text-sm"
                placeholder="Copia aquí el texto de la regla desde D&D Beyond..."
              />
              <p className="mt-1 text-xs text-gray-500">
                {rawExcerpt.length} caracteres. El texto se resumirá
                automáticamente y NO se almacena literalmente.
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700">
                Tags (separados por coma)
              </label>
              <input
                type="text"
                value={tags}
                onChange={(e) => setTags(e.target.value)}
                className="mt-1 w-full rounded-lg border px-3 py-2"
                placeholder="combat, reaction, movement"
              />
            </div>

            <div className="flex gap-3">
              <button
                type="submit"
                disabled={saving || !title || !rawExcerpt}
                className="flex-1 rounded-lg bg-indigo-600 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                {saving ? "Procesando..." : "Crear Rule Card"}
              </button>
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                Cancelar
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
