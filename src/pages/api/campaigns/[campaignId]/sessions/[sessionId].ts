import type { NextApiRequest, NextApiResponse } from "next";
import { adminAuth, adminDb } from "@/lib/firebase/admin";
import { FieldValue } from "firebase-admin/firestore";

async function isUserMember(campaignId: string, uid: string): Promise<boolean> {
  const memberDoc = await adminDb
    .collection("campaigns")
    .doc(campaignId)
    .collection("members")
    .doc(uid)
    .get();

  return memberDoc.exists;
}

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
  const { campaignId, sessionId } = req.query;

  if (
    !campaignId ||
    typeof campaignId !== "string" ||
    !sessionId ||
    typeof sessionId !== "string"
  ) {
    return res.status(400).json({ error: "Campaign and Session IDs required" });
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

  const sessionRef = adminDb
    .collection("campaigns")
    .doc(campaignId)
    .collection("sessions")
    .doc(sessionId);

  if (req.method === "GET") {
    try {
      const doc = await sessionRef.get();

      if (!doc.exists) {
        return res.status(404).json({ error: "Session not found" });
      }

      return res.status(200).json({ id: doc.id, ...doc.data() });
    } catch (error) {
      console.error("Error fetching session:", error);
      return res.status(500).json({ error: "Failed to fetch session" });
    }
  }

  if (req.method === "PATCH") {
    const isDM = await isUserDM(campaignId, uid);
    if (!isDM) {
      return res.status(403).json({ error: "Only DM can update sessions" });
    }

    const { status, gameState, summaryShort, summaryLong } = req.body;
    const updates: Record<string, unknown> = {
      updatedAt: FieldValue.serverTimestamp(),
    };

    if (status !== undefined) updates.status = status;
    if (gameState !== undefined) updates.gameState = gameState;
    if (summaryShort !== undefined) updates.summaryShort = summaryShort;
    if (summaryLong !== undefined) updates.summaryLong = summaryLong;

    try {
      await sessionRef.update(updates);
      return res.status(200).json({ success: true });
    } catch (error) {
      console.error("Error updating session:", error);
      return res.status(500).json({ error: "Failed to update session" });
    }
  }

  if (req.method === "DELETE") {
    const isDM = await isUserDM(campaignId, uid);
    if (!isDM) {
      return res.status(403).json({ error: "Only DM can delete sessions" });
    }

    try {
      await sessionRef.delete();
      return res.status(200).json({ success: true });
    } catch (error) {
      console.error("Error deleting session:", error);
      return res.status(500).json({ error: "Failed to delete session" });
    }
  }

  res.setHeader("Allow", ["GET", "PATCH", "DELETE"]);
  return res.status(405).json({ error: "Method not allowed" });
}
