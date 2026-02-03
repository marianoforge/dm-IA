import type { NextApiRequest, NextApiResponse } from "next";
import { adminAuth, adminDb } from "@/lib/firebase/admin";
import { FieldValue } from "firebase-admin/firestore";
import { chunkMarkdown } from "@/lib/ingestion/chunker";
import { generateEmbeddings } from "@/lib/pinecone/embeddings";
import { upsertVectors } from "@/lib/pinecone/operations";
import { NAMESPACES, UpsertRecord } from "@/lib/pinecone/types";

async function isUserMember(campaignId: string, uid: string): Promise<boolean> {
  const memberDoc = await adminDb
    .collection("campaigns")
    .doc(campaignId)
    .collection("members")
    .doc(uid)
    .get();

  return memberDoc.exists;
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "POST") {
    res.setHeader("Allow", ["POST"]);
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { campaignId, characterId } = req.query;

  if (
    !campaignId ||
    typeof campaignId !== "string" ||
    !characterId ||
    typeof characterId !== "string"
  ) {
    return res
      .status(400)
      .json({ error: "Campaign ID and Character ID are required" });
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

  const isMember = await isUserMember(campaignId, uid);
  if (!isMember) {
    return res.status(403).json({ error: "Not a member of this campaign" });
  }

  const characterRef = adminDb
    .collection("campaigns")
    .doc(campaignId)
    .collection("characters")
    .doc(characterId);

  try {
    const doc = await characterRef.get();

    if (!doc.exists) {
      return res.status(404).json({ error: "Character not found" });
    }

    const character = doc.data();
    const sheetMarkdown = character?.sheetMarkdown || "";
    const name = character?.name || "Unknown Character";

    if (!sheetMarkdown.trim()) {
      return res.status(400).json({ error: "Character has no sheet markdown" });
    }

    const idPrefix = `character_${campaignId}_${characterId}`;

    const chunks = chunkMarkdown(sheetMarkdown);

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
        section: chunk.section || name,
        title: name,
        tags: ["character", "pc", campaignId],
        source: `character:${campaignId}/${characterId}`,
        chunkIndex: index,
      },
    }));

    await upsertVectors(records, NAMESPACES.STORY_CAMPAIGN);

    await characterRef.update({
      isIngested: true,
      updatedAt: FieldValue.serverTimestamp(),
    });

    return res.status(200).json({
      success: true,
      chunksIngested: chunks.length,
    });
  } catch (error) {
    console.error("Error ingesting character:", error);
    return res.status(500).json({ error: "Failed to ingest character" });
  }
}
