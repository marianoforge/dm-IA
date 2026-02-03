import { getPineconeIndex } from "./client";
import { generateEmbedding } from "./embeddings";
import { SearchResult, UpsertRecord, Namespace, NAMESPACES } from "./types";

export async function searchRules(
  query: string,
  options: {
    namespace?: Namespace;
    topK?: number;
    filter?: Record<string, unknown>;
  } = {}
): Promise<SearchResult[]> {
  const { namespace = NAMESPACES.RULES_PUBLIC, topK = 5, filter } = options;

  const index = getPineconeIndex();
  const queryEmbedding = await generateEmbedding(query);

  const results = await index.namespace(namespace).query({
    vector: queryEmbedding,
    topK,
    includeMetadata: true,
    filter,
  });

  return (results.matches || []).map((match) => ({
    id: match.id,
    score: match.score || 0,
    content: (match.metadata?.content as string) || "",
    section: (match.metadata?.section as string) || "",
    title: (match.metadata?.title as string) || "",
    tags: (match.metadata?.tags as string[]) || [],
    source: (match.metadata?.source as string) || "",
  }));
}

export async function upsertVectors(
  records: UpsertRecord[],
  namespace: Namespace = NAMESPACES.RULES_PUBLIC
): Promise<void> {
  if (records.length === 0) return;

  const index = getPineconeIndex();

  const BATCH_SIZE = 100;
  for (let i = 0; i < records.length; i += BATCH_SIZE) {
    const batch = records.slice(i, i + BATCH_SIZE);
    await index.namespace(namespace).upsert({
      records: batch.map((r) => ({
        id: r.id,
        values: r.values,
        metadata: r.metadata as unknown as Record<
          string,
          string | number | boolean | string[]
        >,
      })),
    });
  }
}

export async function deleteVectors(
  ids: string[],
  namespace: Namespace = NAMESPACES.RULES_PUBLIC
): Promise<void> {
  if (ids.length === 0) return;

  const index = getPineconeIndex();

  try {
    await index.namespace(namespace).deleteMany(ids);
  } catch (error) {
    console.warn("deleteMany failed:", error);
  }
}

export async function deleteNamespace(namespace: Namespace): Promise<void> {
  const index = getPineconeIndex();
  await index.namespace(namespace).deleteAll();
}
