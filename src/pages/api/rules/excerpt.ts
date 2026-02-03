import type { NextApiRequest, NextApiResponse } from "next";
import { adminAuth, adminDb } from "@/lib/firebase/admin";
import { FieldValue } from "firebase-admin/firestore";
import { generateRuleCard } from "@/lib/openai/ruleCards";
import { generateEmbedding } from "@/lib/pinecone/embeddings";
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

  const { campaignId, title, book, ddbUrl, rawExcerpt, tags } = req.body;

  if (!campaignId || !title || !book || !rawExcerpt) {
    return res.status(400).json({
      error: "campaignId, title, book, and rawExcerpt are required",
    });
  }

  const isDM = await isUserDM(campaignId, uid);
  if (!isDM) {
    return res.status(403).json({ error: "Only DM can add rule excerpts" });
  }

  try {
    const excerptsRef = adminDb
      .collection("campaigns")
      .doc(campaignId)
      .collection("rule_excerpts");

    const excerptDoc = await excerptsRef.add({
      campaignId,
      title,
      book,
      ddbUrl: ddbUrl || "",
      rawExcerpt,
      tags: tags || [],
      createdAt: FieldValue.serverTimestamp(),
    });

    const ruleCardData = await generateRuleCard(title, rawExcerpt, book);

    const cardsRef = adminDb
      .collection("campaigns")
      .doc(campaignId)
      .collection("rule_cards");

    const cardDoc = await cardsRef.add({
      campaignId,
      excerptId: excerptDoc.id,
      ...ruleCardData,
      isIngested: false,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });

    const cardContent = `${ruleCardData.title}\n\n${
      ruleCardData.summary
    }\n\nPasos:\n${ruleCardData.steps.join(
      "\n"
    )}\n\nCasos especiales:\n${ruleCardData.edgeCases.join("\n")}`;
    const embedding = await generateEmbedding(cardContent);

    const record: UpsertRecord = {
      id: `rulecard_${campaignId}_${cardDoc.id}`,
      values: embedding,
      metadata: {
        content: cardContent,
        section: ruleCardData.title,
        title: ruleCardData.title,
        tags: [...ruleCardData.tags, "rule_card", book, campaignId],
        source: `rulecard:${campaignId}/${cardDoc.id}`,
        chunkIndex: 0,
      },
    };

    await upsertVectors([record], NAMESPACES.RULE_CARDS);

    await cardDoc.update({
      isIngested: true,
      updatedAt: FieldValue.serverTimestamp(),
    });

    return res.status(201).json({
      success: true,
      excerptId: excerptDoc.id,
      cardId: cardDoc.id,
      ruleCard: ruleCardData,
    });
  } catch (error) {
    console.error("Error creating rule excerpt:", error);
    return res.status(500).json({ error: "Failed to create rule excerpt" });
  }
}
