import { useState } from "react";
import { useRouter } from "next/router";
import Link from "next/link";
import { useAuth } from "@/contexts/AuthContext";
import { Layout } from "@/components/ui/Layout";

export default function NewAdventurePage() {
  const router = useRouter();
  const { campaignId } = router.query;
  const { getToken } = useAuth();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [bibleMarkdown, setBibleMarkdown] = useState("");
  const [levelMin, setLevelMin] = useState(1);
  const [levelMax, setLevelMax] = useState(5);
  const [tags, setTags] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    const text = await file.text();
    setBibleMarkdown(text);

    if (!title && file.name) {
      setTitle(file.name.replace(/\.md$/, "").replace(/[-_]/g, " "));
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!campaignId || typeof campaignId !== "string") return;

    setError("");
    setSaving(true);

    try {
      const token = await getToken();
      const res = await fetch(`/api/campaigns/${campaignId}/adventures`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title,
          description,
          bibleMarkdown,
          levelRange: { min: levelMin, max: levelMax },
          tags: tags
            .split(",")
            .map((t) => t.trim())
            .filter(Boolean),
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Error al crear la aventura");
      }

      const { id } = await res.json();
      router.push(`/campaigns/${campaignId}/adventures/${id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error desconocido");
      setSaving(false);
    }
  }

  return (
    <Layout>
      <div className="mb-6">
        <Link
          href={`/campaigns/${campaignId}/adventures`}
          className="text-sm text-indigo-600 hover:underline"
        >
          ← Volver a aventuras
        </Link>
        <h1 className="mt-2 text-2xl font-bold text-gray-900">
          Nueva Aventura
        </h1>
      </div>

      <form onSubmit={handleSubmit} className="max-w-2xl space-y-6">
        {error && (
          <div className="rounded-lg bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        <div>
          <label className="block text-sm font-medium text-gray-700">
            Título *
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            className="mt-1 block w-full rounded-lg border border-gray-300 px-4 py-2 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            placeholder="Lost Mine of Phandelver"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700">
            Descripción
          </label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={2}
            className="mt-1 block w-full rounded-lg border border-gray-300 px-4 py-2 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            placeholder="Una aventura de introducción para personajes de nivel 1-5..."
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">
              Nivel mínimo
            </label>
            <input
              type="number"
              min={1}
              max={20}
              value={levelMin}
              onChange={(e) => setLevelMin(Number(e.target.value))}
              className="mt-1 block w-full rounded-lg border border-gray-300 px-4 py-2 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">
              Nivel máximo
            </label>
            <input
              type="number"
              min={1}
              max={20}
              value={levelMax}
              onChange={(e) => setLevelMax(Number(e.target.value))}
              className="mt-1 block w-full rounded-lg border border-gray-300 px-4 py-2 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700">
            Tags (separados por coma)
          </label>
          <input
            type="text"
            value={tags}
            onChange={(e) => setTags(e.target.value)}
            className="mt-1 block w-full rounded-lg border border-gray-300 px-4 py-2 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            placeholder="starter, phandalin, dwarves"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700">
            Adventure Bible (Markdown) *
          </label>
          <div className="mt-1 space-y-2">
            <input
              type="file"
              accept=".md,.txt"
              onChange={handleFileUpload}
              className="block w-full text-sm text-gray-500 file:mr-4 file:rounded-lg file:border-0 file:bg-indigo-50 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-indigo-700 hover:file:bg-indigo-100"
            />
            <span className="text-xs text-gray-500">
              o pega el contenido abajo:
            </span>
            <textarea
              value={bibleMarkdown}
              onChange={(e) => setBibleMarkdown(e.target.value)}
              rows={12}
              required
              className="mt-1 block w-full rounded-lg border border-gray-300 px-4 py-2 font-mono text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              placeholder="# Adventure Title&#10;&#10;## Chapter 1: Introduction&#10;..."
            />
          </div>
          <p className="mt-1 text-xs text-gray-500">
            {bibleMarkdown.length} caracteres
          </p>
        </div>

        <div className="flex gap-4">
          <button
            type="submit"
            disabled={saving || !title || !bibleMarkdown}
            className="rounded-lg bg-indigo-600 px-6 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-700 disabled:opacity-50"
          >
            {saving ? "Guardando..." : "Crear Aventura"}
          </button>
          <Link
            href={`/campaigns/${campaignId}/adventures`}
            className="rounded-lg border border-gray-300 px-6 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50"
          >
            Cancelar
          </Link>
        </div>
      </form>
    </Layout>
  );
}
