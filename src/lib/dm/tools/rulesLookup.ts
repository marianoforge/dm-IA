import {
  searchRules,
  SearchResult,
  NAMESPACES,
  Namespace,
} from "@/lib/pinecone";

export interface RulesLookupParams {
  query: string;
  namespace?: Namespace | "all";
  topK?: number;
  tags?: string[];
}

export interface RulesLookupResult {
  results: SearchResult[];
  query: string;
  namespace: string;
}

export async function rulesLookup(
  params: RulesLookupParams
): Promise<RulesLookupResult> {
  const { query, namespace = "all", topK = 5, tags } = params;

  let results: SearchResult[] = [];

  const filter = tags && tags.length > 0 ? { tags: { $in: tags } } : undefined;

  if (namespace === "all") {
    const [publicRules, ruleCards] = await Promise.all([
      searchRules(query, {
        namespace: NAMESPACES.RULES_PUBLIC,
        topK,
        filter,
      }),
      searchRules(query, {
        namespace: NAMESPACES.RULE_CARDS,
        topK: Math.ceil(topK / 2),
        filter,
      }),
    ]);

    results = [...publicRules, ...ruleCards]
      .sort((a, b) => b.score - a.score)
      .slice(0, topK);
  } else {
    results = await searchRules(query, {
      namespace: namespace as Namespace,
      topK,
      filter,
    });
  }

  return {
    results,
    query,
    namespace: namespace,
  };
}

export function formatRulesForPrompt(results: SearchResult[]): string {
  if (results.length === 0) {
    return "No se encontraron reglas relevantes.";
  }

  return results
    .map((r, i) => {
      const source = r.source === "srd-5.2" ? "SRD 5.2" : "Rule Card";
      return `[${i + 1}] ${r.title} (${source}, score: ${r.score.toFixed(
        2
      )})\n${r.content}`;
    })
    .join("\n\n---\n\n");
}
