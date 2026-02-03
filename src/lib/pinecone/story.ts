import { generateEmbedding } from "./embeddings";
import { upsertVectors, deleteVectors } from "./operations";
import { NAMESPACES, UpsertRecord } from "./types";

export interface StoryChunk {
  content: string;
  type: "recap" | "event" | "npc" | "location" | "lore";
  sessionNumber?: number;
}

export async function ingestStoryChunks(
  campaignId: string,
  sessionId: string,
  chunks: StoryChunk[]
): Promise<number> {
  if (chunks.length === 0) return 0;

  const idPrefix = `story_${campaignId}_${sessionId}`;

  const records: UpsertRecord[] = await Promise.all(
    chunks.map(async (chunk, index) => {
      const embedding = await generateEmbedding(chunk.content);
      return {
        id: `${idPrefix}_${index}`,
        values: embedding,
        metadata: {
          content: chunk.content,
          section: chunk.type,
          title: `Session ${chunk.sessionNumber || "unknown"}`,
          tags: [chunk.type, "story", campaignId],
          source: `session:${campaignId}/${sessionId}`,
          chunkIndex: index,
        },
      };
    })
  );

  await upsertVectors(records, NAMESPACES.STORY_CAMPAIGN);
  return records.length;
}

export async function ingestRecap(
  campaignId: string,
  sessionId: string,
  sessionNumber: number,
  shortSummary: string,
  longSummary: string
): Promise<number> {
  const chunks: StoryChunk[] = [];

  if (shortSummary.trim()) {
    chunks.push({
      content: `[Resumen breve - Sesión ${sessionNumber}] ${shortSummary}`,
      type: "recap",
      sessionNumber,
    });
  }

  if (longSummary.trim()) {
    const paragraphs = longSummary.split("\n\n").filter((p) => p.trim());
    paragraphs.forEach((p) => {
      chunks.push({
        content: `[Sesión ${sessionNumber}] ${p.trim()}`,
        type: "recap",
        sessionNumber,
      });
    });
  }

  return ingestStoryChunks(campaignId, sessionId, chunks);
}

export async function deleteSessionStory(
  campaignId: string,
  sessionId: string
): Promise<void> {
  const idPrefix = `story_${campaignId}_${sessionId}`;
  const ids = Array.from({ length: 100 }, (_, i) => `${idPrefix}_${i}`);
  await deleteVectors(ids, NAMESPACES.STORY_CAMPAIGN);
}

export async function searchStory(
  campaignId: string,
  query: string,
  topK: number = 5
): Promise<{ content: string; score: number; type: string }[]> {
  const { searchRules } = await import("./operations");

  const results = await searchRules(query, {
    namespace: NAMESPACES.STORY_CAMPAIGN,
    topK,
    filter: { tags: { $in: [campaignId] } },
  });

  return results.map((r) => ({
    content: r.content,
    score: r.score,
    type: r.section,
  }));
}
