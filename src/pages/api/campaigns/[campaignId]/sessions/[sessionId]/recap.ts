import type { NextApiRequest, NextApiResponse } from "next";
import { adminAuth, adminDb } from "@/lib/firebase/admin";
import { FieldValue } from "firebase-admin/firestore";
import { generateRecap } from "@/lib/openai/summarize";
import { ingestRecap } from "@/lib/pinecone/story";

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

  const { campaignId, sessionId } = req.query;

  if (
    !campaignId ||
    typeof campaignId !== "string" ||
    !sessionId ||
    typeof sessionId !== "string"
  ) {
    return res
      .status(400)
      .json({ error: "Campaign ID and Session ID are required" });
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
    return res.status(403).json({ error: "Only DM can generate recaps" });
  }

  try {
    const sessionRef = adminDb
      .collection("campaigns")
      .doc(campaignId)
      .collection("sessions")
      .doc(sessionId);

    const sessionDoc = await sessionRef.get();

    if (!sessionDoc.exists) {
      return res.status(404).json({ error: "Session not found" });
    }

    const sessionData = sessionDoc.data();
    const messages = sessionData?.lastMessages || [];
    const sessionNumber = sessionData?.sessionNumber || 1;

    if (messages.length === 0) {
      return res.status(400).json({ error: "No messages to summarize" });
    }

    const formattedMessages = messages.map(
      (m: { role: string; content: string }) => ({
        role: m.role,
        content: m.content,
      })
    );

    const { short, long } = await generateRecap(
      formattedMessages,
      sessionNumber
    );

    await sessionRef.update({
      summaryShort: short,
      summaryLong: long,
      updatedAt: FieldValue.serverTimestamp(),
    });

    const chunksIngested = await ingestRecap(
      campaignId,
      sessionId,
      sessionNumber,
      short,
      long
    );

    return res.status(200).json({
      success: true,
      summaryShort: short,
      summaryLong: long,
      chunksIngested,
    });
  } catch (error) {
    console.error("Error generating recap:", error);
    return res.status(500).json({ error: "Failed to generate recap" });
  }
}
