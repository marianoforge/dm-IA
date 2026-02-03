import type { NextApiRequest, NextApiResponse } from "next";
import { adminAuth, adminDb } from "@/lib/firebase/admin";
import { FieldValue } from "firebase-admin/firestore";
import { TurnRequest, TurnResponse } from "@/lib/dm/types";
import { processDMTurn } from "@/lib/dm/brain";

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
  res: NextApiResponse<TurnResponse | { error: string }>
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

  const { campaignId, sessionId, message, gameState } = req.body as TurnRequest;

  if (!campaignId || !sessionId || !message) {
    return res.status(400).json({ error: "Missing required fields" });
  }

  const isMember = await isUserMember(campaignId, uid);
  if (!isMember) {
    return res.status(403).json({ error: "Not a member of this campaign" });
  }

  try {
    const [campaignDoc, sessionDoc] = await Promise.all([
      adminDb.collection("campaigns").doc(campaignId).get(),
      adminDb
        .collection("campaigns")
        .doc(campaignId)
        .collection("sessions")
        .doc(sessionId)
        .get(),
    ]);

    if (!sessionDoc.exists) {
      return res.status(404).json({ error: "Session not found" });
    }

    const campaignData = campaignDoc.data();
    const sessionData = sessionDoc.data();

    const adventuresSnapshot = await adminDb
      .collection("campaigns")
      .doc(campaignId)
      .collection("adventures")
      .where("isIngested", "==", true)
      .limit(1)
      .get();

    const adventureTitle = adventuresSnapshot.empty
      ? null
      : adventuresSnapshot.docs[0].data().title;

    const dmResult = await processDMTurn({
      campaignId,
      campaignName: campaignData?.name || "Campaña",
      sessionId,
      adventureTitle,
      summaryShort: sessionData?.summaryShort || "",
      gameState,
      lastMessages: sessionData?.lastMessages || [],
      userMessage: message,
    });

    const sessionRef = adminDb
      .collection("campaigns")
      .doc(campaignId)
      .collection("sessions")
      .doc(sessionId);

    const now = new Date();

    const userMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content: message,
      timestamp: now,
    };

    const assistantMessage = {
      id: crypto.randomUUID(),
      role: "assistant",
      content: dmResult.response,
      timestamp: now,
      metadata: {
        toolCalls: dmResult.toolCalls,
      },
    };

    const currentMessages = sessionData?.lastMessages || [];
    const MAX_MESSAGES = 50;
    const updatedMessages = [
      ...currentMessages,
      userMessage,
      assistantMessage,
    ].slice(-MAX_MESSAGES);

    await sessionRef.update({
      lastMessages: updatedMessages,
      gameState: dmResult.updatedGameState,
      updatedAt: FieldValue.serverTimestamp(),
    });

    if (dmResult.toolCalls.length > 0) {
      const eventsRef = adminDb
        .collection("campaigns")
        .doc(campaignId)
        .collection("events");

      for (const toolCall of dmResult.toolCalls) {
        await eventsRef.add({
          sessionId,
          type: "tool_call",
          tool: toolCall.tool,
          input: toolCall.input,
          output: toolCall.output,
          timestamp: FieldValue.serverTimestamp(),
        });
      }
    }

    return res.status(200).json({
      message: dmResult.response,
      gameState: dmResult.updatedGameState,
      toolCalls: dmResult.toolCalls,
    });
  } catch (error) {
    console.error("Error processing turn:", error);
    return res.status(500).json({ error: "Failed to process turn" });
  }
}
