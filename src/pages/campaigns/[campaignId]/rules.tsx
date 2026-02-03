import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import Link from "next/link";
import { useAuth } from "@/contexts/AuthContext";
import { Layout } from "@/components/ui/Layout";
import { HouseRule, RuleCard } from "@/types/rules";
import { isUserDM } from "@/lib/firebase/campaigns";

export default function RulesPage() {
  const router = useRouter();
  const { campaignId } = router.query;
  const { user, getToken } = useAuth();
  const [houseRules, setHouseRules] = useState<HouseRule[]>([]);
  const [ruleCards, setRuleCards] = useState<RuleCard[]>([]);
  const [isDM, setIsDM] = useState(false);
  const [loading, setLoading] = useState(true);
  const [showAddRule, setShowAddRule] = useState(false);
  const [newRule, setNewRule] = useState({ title: "", ruling: "", reason: "" });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    async function load() {
      if (!campaignId || typeof campaignId !== "string" || !user) return;

      try {
        const [dmStatus, token] = await Promise.all([
          isUserDM(campaignId, user.uid),
          getToken(),
        ]);
        setIsDM(dmStatus);

        const [rulesRes, cardsRes] = await Promise.all([
          fetch(`/api/campaigns/${campaignId}/house-rules`, {
            headers: { Authorization: `Bearer ${token}` },
          }),
          fetch(`/api/campaigns/${campaignId}/rule-cards`, {
            headers: { Authorization: `Bearer ${token}` },
          }).catch(() => null),
        ]);

        if (rulesRes.ok) {
          const data = await rulesRes.json();
          setHouseRules(data.rules || []);
        }

        if (cardsRes?.ok) {
          const data = await cardsRes.json();
          setRuleCards(data.cards || []);
        }
      } catch (error) {
        console.error("Error loading rules:", error);
      } finally {
        setLoading(false);
      }
    }

    load();
  }, [campaignId, user, getToken]);

  async function handleAddRule() {
    if (!campaignId || !newRule.title || !newRule.ruling) return;

    setSaving(true);
    try {
      const token = await getToken();
      const res = await fetch(`/api/campaigns/${campaignId}/house-rules`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(newRule),
      });

      if (res.ok) {
        const { id } = await res.json();
        setHouseRules((prev) => [
          {
            id,
            campaignId: campaignId as string,
            ...newRule,
            tags: [],
            createdAt: new Date(),
            updatedAt: new Date(),
          },
          ...prev,
        ]);
        setNewRule({ title: "", ruling: "", reason: "" });
        setShowAddRule(false);
      }
    } catch (error) {
      console.error(error);
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteRule(ruleId: string) {
    if (!confirm("¿Eliminar esta regla?")) return;

    try {
      const token = await getToken();
      await fetch(`/api/campaigns/${campaignId}/house-rules/${ruleId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      setHouseRules((prev) => prev.filter((r) => r.id !== ruleId));
    } catch (error) {
      console.error(error);
    }
  }

  if (loading) {
    return (
      <Layout>
        <div className="flex justify-center py-12">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" />
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="mb-6">
        <Link
          href={`/campaigns/${campaignId}`}
          className="text-sm text-indigo-600 hover:underline"
        >
          ← Volver a la campaña
        </Link>
        <h1 className="mt-2 text-2xl font-bold text-gray-900">Reglas</h1>
      </div>

      <div className="grid gap-8 lg:grid-cols-2">
        <section>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold">House Rules</h2>
            {isDM && (
              <button
                onClick={() => setShowAddRule(!showAddRule)}
                className="text-sm text-indigo-600 hover:underline"
              >
                {showAddRule ? "Cancelar" : "+ Nueva"}
              </button>
            )}
          </div>

          {showAddRule && (
            <div className="mb-4 space-y-3 rounded-lg border bg-gray-50 p-4">
              <input
                type="text"
                value={newRule.title}
                onChange={(e) =>
                  setNewRule({ ...newRule, title: e.target.value })
                }
                placeholder="Nombre de la regla"
                className="w-full rounded border px-3 py-2"
              />
              <textarea
                value={newRule.ruling}
                onChange={(e) =>
                  setNewRule({ ...newRule, ruling: e.target.value })
                }
                placeholder="La regla..."
                rows={3}
                className="w-full rounded border px-3 py-2"
              />
              <input
                type="text"
                value={newRule.reason}
                onChange={(e) =>
                  setNewRule({ ...newRule, reason: e.target.value })
                }
                placeholder="Razón (opcional)"
                className="w-full rounded border px-3 py-2"
              />
              <button
                onClick={handleAddRule}
                disabled={saving || !newRule.title || !newRule.ruling}
                className="rounded bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                {saving ? "Guardando..." : "Crear"}
              </button>
            </div>
          )}

          {houseRules.length === 0 ? (
            <p className="text-sm text-gray-500">
              No hay house rules definidas.
            </p>
          ) : (
            <ul className="space-y-3">
              {houseRules.map((rule) => (
                <li key={rule.id} className="rounded-lg border bg-white p-4">
                  <div className="flex items-start justify-between">
                    <h3 className="font-medium">{rule.title}</h3>
                    {isDM && (
                      <button
                        onClick={() => handleDeleteRule(rule.id)}
                        className="text-xs text-red-500 hover:underline"
                      >
                        Eliminar
                      </button>
                    )}
                  </div>
                  <p className="mt-1 text-sm text-gray-700">{rule.ruling}</p>
                  {rule.reason && (
                    <p className="mt-1 text-xs text-gray-500">
                      Razón: {rule.reason}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>

        <section>
          <h2 className="mb-4 text-lg font-semibold">
            Rule Cards (de D&D Beyond)
          </h2>
          {ruleCards.length === 0 ? (
            <p className="text-sm text-gray-500">
              No hay rule cards. Agrega excerpts desde una sesión.
            </p>
          ) : (
            <ul className="space-y-3">
              {ruleCards.map((card) => (
                <li key={card.id} className="rounded-lg border bg-white p-4">
                  <div className="flex items-start justify-between">
                    <h3 className="font-medium">{card.title}</h3>
                    {card.isIngested && (
                      <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs text-green-700">
                        Indexada
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-sm text-gray-700">{card.summary}</p>
                  <p className="mt-1 text-xs text-gray-500">{card.sourceRef}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </Layout>
  );
}
