import type { NextApiRequest, NextApiResponse } from "next";
import { adminAuth, adminDb } from "@/lib/firebase/admin";
import { FieldValue } from "firebase-admin/firestore";
import { chunkMarkdown } from "@/lib/ingestion/chunker";
import { generateEmbeddings } from "@/lib/pinecone/embeddings";
import { upsertVectors } from "@/lib/pinecone/operations";
import { NAMESPACES, UpsertRecord } from "@/lib/pinecone/types";

async function isUserDM(campaignId: string, uid: string): Promise<boolean> {
  const memberDoc = await adminDb
    .collection("campaigns")
    .doc(campaignId)
    .collection("members")
    .doc(uid)
    .get();

  return memberDoc.exists && memberDoc.data()?.role === "dm";
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "POST") {
    res.setHeader("Allow", ["POST"]);
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { campaignId, adventureId } = req.query;

  if (
    !campaignId ||
    typeof campaignId !== "string" ||
    !adventureId ||
    typeof adventureId !== "string"
  ) {
    return res
      .status(400)
      .json({ error: "Campaign ID and Adventure ID are required" });
  }

  const token = req.cookies.session || req.headers.authorization?.slice(7);

  if (!token) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  let uid: string;
  try {
    const decoded = await adminAuth.verifyIdToken(token);
    uid = decoded.uid;
  } catch {
    return res.status(401).json({ error: "Invalid token" });
  }

  const isDM = await isUserDM(campaignId, uid);
  if (!isDM) {
    return res.status(403).json({ error: "Only DM can ingest adventures" });
  }

  const adventureRef = adminDb
    .collection("campaigns")
    .doc(campaignId)
    .collection("adventures")
    .doc(adventureId);

  try {
    const doc = await adventureRef.get();

    if (!doc.exists) {
      return res.status(404).json({ error: "Adventure not found" });
    }

    const adventure = doc.data();
    const bibleMarkdown = adventure?.bibleMarkdown || "";
    const title = adventure?.title || "Untitled Adventure";
    const tags = adventure?.tags || [];

    if (!bibleMarkdown.trim()) {
      return res.status(400).json({ error: "Adventure has no content" });
    }

    const idPrefix = `adventure_${campaignId}_${adventureId}`;

    const chunks = chunkMarkdown(bibleMarkdown);

    if (chunks.length === 0) {
      return res.status(400).json({ error: "No content to ingest" });
    }

    const texts = chunks.map((c) => c.content);
    const embeddings = await generateEmbeddings(texts);

    const records: UpsertRecord[] = chunks.map((chunk, index) => ({
      id: `${idPrefix}_${index}`,
      values: embeddings[index],
      metadata: {
        content: chunk.content,
        section: chunk.section || title,
        title: title,
        tags: [...tags, "adventure", "bible"],
        source: `adventure:${campaignId}/${adventureId}`,
        chunkIndex: index,
      },
    }));

    await upsertVectors(records, NAMESPACES.STORY_CAMPAIGN);

    await adventureRef.update({
      isIngested: true,
      updatedAt: FieldValue.serverTimestamp(),
    });

    return res.status(200).json({
      success: true,
      chunksIngested: chunks.length,
    });
  } catch (error) {
    console.error("Error ingesting adventure:", error);
    return res.status(500).json({ error: "Failed to ingest adventure" });
  }
}
