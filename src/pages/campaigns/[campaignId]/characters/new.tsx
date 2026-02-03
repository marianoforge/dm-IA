import { useState } from "react";
import { useRouter } from "next/router";
import Link from "next/link";
import { Layout } from "@/components/ui/Layout";
import { CharacterForm } from "@/components/characters/CharacterForm";
import {
  createCharacter,
  createDefaultCharacter,
} from "@/lib/firebase/characters";
import { Character } from "@/types/character";
import { useAuth } from "@/contexts/AuthContext";
import { parseCharacterSheet } from "@/lib/parser/characterSheet";

type Mode = "form" | "markdown";

export default function NewCharacterPage() {
  const router = useRouter();
  const { campaignId } = router.query;
  const { getToken } = useAuth();
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState<Mode>("markdown");

  const [name, setName] = useState("");
  const [sheetMarkdown, setSheetMarkdown] = useState("");

  async function handleSubmit(character: Omit<Character, "id">) {
    if (!campaignId || typeof campaignId !== "string") return;

    setLoading(true);
    try {
      const id = await createCharacter(campaignId, character);
      router.push(`/campaigns/${campaignId}/characters/${id}`);
    } finally {
      setLoading(false);
    }
  }

  async function handleMarkdownSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!campaignId || typeof campaignId !== "string" || !name) return;

    setLoading(true);
    try {
      const token = await getToken();

      const parsed = parseCharacterSheet(sheetMarkdown);

      const res = await fetch(`/api/campaigns/${campaignId}/characters`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name,
          isPC: true,
          sheetMarkdown,
          class: parsed.class,
          race: parsed.race,
          level: parsed.level || 1,
          stats: parsed.stats,
          hp: parsed.hp,
          ac: parsed.ac,
          speed: parsed.speed,
          skills: {},
          savingThrows: {},
          spellSlots: [],
          resources: [],
          conditions: [],
          source: "manual",
        }),
      });

      if (!res.ok) throw new Error("Failed to create character");

      const { id } = await res.json();

      if (sheetMarkdown.trim()) {
        await fetch(`/api/campaigns/${campaignId}/characters/${id}/ingest`, {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` },
        });
      }

      router.push(`/campaigns/${campaignId}/characters/${id}`);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    const text = await file.text();
    setSheetMarkdown(text);

    if (!name && file.name) {
      setName(file.name.replace(/\.md$/, "").replace(/[-_]/g, " "));
    }
  }

  function handleCancel() {
    router.back();
  }

  return (
    <Layout title="Nuevo Personaje">
      <div className="mx-auto max-w-2xl">
        <div className="mb-6">
          <Link
            href={`/campaigns/${campaignId}/characters`}
            className="text-sm text-indigo-600 hover:underline"
          >
            ← Volver a personajes
          </Link>
          <h1 className="mt-2 text-2xl font-bold">Nuevo Personaje</h1>
        </div>

        <div className="mb-6 flex gap-2">
          <button
            onClick={() => setMode("markdown")}
            className={`rounded-lg px-4 py-2 text-sm font-medium ${
              mode === "markdown"
                ? "bg-indigo-600 text-white"
                : "bg-gray-100 text-gray-700 hover:bg-gray-200"
            }`}
          >
            Subir Markdown
          </button>
          <button
            onClick={() => setMode("form")}
            className={`rounded-lg px-4 py-2 text-sm font-medium ${
              mode === "form"
                ? "bg-indigo-600 text-white"
                : "bg-gray-100 text-gray-700 hover:bg-gray-200"
            }`}
          >
            Formulario Manual
          </button>
        </div>

        {mode === "markdown" ? (
          <form onSubmit={handleMarkdownSubmit} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700">
                Nombre del personaje *
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="mt-1 w-full rounded-lg border px-4 py-2"
                placeholder="Thorin Escudo de Roble"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700">
                Character Sheet (Markdown)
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
                  value={sheetMarkdown}
                  onChange={(e) => setSheetMarkdown(e.target.value)}
                  rows={12}
                  className="w-full rounded-lg border px-4 py-2 font-mono text-sm"
                  placeholder={`# Thorin Escudo de Roble
## Enano Guerrero Nivel 5

**Clase:** Guerrero (Champion)
**Raza:** Enano de las Montañas
**Background:** Soldado

## Stats
- **STR:** 18 (+4)
- **DEX:** 12 (+1)
- **CON:** 16 (+3)
- **INT:** 10 (+0)
- **WIS:** 14 (+2)
- **CHA:** 8 (-1)

## Combat
- **AC:** 18 (chain mail + shield)
- **HP:** 52/52
- **Speed:** 25 ft

## Features
- Second Wind (1/short rest)
- Action Surge (1/short rest)
- Extra Attack

## Equipment
- Battleaxe +1
- Shield
- Chain mail
- Handaxes (2)
...`}
                />
              </div>
              <p className="mt-1 text-xs text-gray-500">
                {sheetMarkdown.length} caracteres. Este contenido se indexará
                para que la IA lo use durante el juego.
              </p>
            </div>

            <div className="flex gap-4">
              <button
                type="submit"
                disabled={loading || !name}
                className="rounded-lg bg-indigo-600 px-6 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                {loading ? "Creando..." : "Crear Personaje"}
              </button>
              <button
                type="button"
                onClick={handleCancel}
                className="rounded-lg border px-6 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                Cancelar
              </button>
            </div>
          </form>
        ) : (
          <CharacterForm
            character={createDefaultCharacter(true)}
            onSubmit={handleSubmit}
            onCancel={handleCancel}
            isLoading={loading}
          />
        )}
      </div>
    </Layout>
  );
}
