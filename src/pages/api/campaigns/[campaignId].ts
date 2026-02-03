import type { NextApiRequest, NextApiResponse } from "next";
import { adminAuth, adminDb } from "@/lib/firebase/admin";
import { FieldValue } from "firebase-admin/firestore";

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
  const { campaignId } = req.query;

  if (!campaignId || typeof campaignId !== "string") {
    return res.status(400).json({ error: "Campaign ID is required" });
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

  const campaignRef = adminDb.collection("campaigns").doc(campaignId);

  if (req.method === "GET") {
    try {
      const doc = await campaignRef.get();

      if (!doc.exists) {
        return res.status(404).json({ error: "Campaign not found" });
      }

      return res.status(200).json({ id: doc.id, ...doc.data() });
    } catch (error) {
      console.error("Error fetching campaign:", error);
      return res.status(500).json({ error: "Failed to fetch campaign" });
    }
  }

  if (req.method === "PATCH") {
    const isDM = await isUserDM(campaignId, uid);
    if (!isDM) {
      return res.status(403).json({ error: "Only DM can update campaign" });
    }

    const { name, description } = req.body;
    const updates: Record<string, unknown> = {
      updatedAt: FieldValue.serverTimestamp(),
    };

    if (name !== undefined) updates.name = name.trim();
    if (description !== undefined) updates.description = description.trim();

    try {
      await campaignRef.update(updates);
      return res.status(200).json({ success: true });
    } catch (error) {
      console.error("Error updating campaign:", error);
      return res.status(500).json({ error: "Failed to update campaign" });
    }
  }

  if (req.method === "DELETE") {
    const isDM = await isUserDM(campaignId, uid);
    if (!isDM) {
      return res.status(403).json({ error: "Only DM can delete campaign" });
    }

    try {
      await campaignRef.delete();
      return res.status(200).json({ success: true });
    } catch (error) {
      console.error("Error deleting campaign:", error);
      return res.status(500).json({ error: "Failed to delete campaign" });
    }
  }

  res.setHeader("Allow", ["GET", "PATCH", "DELETE"]);
  return res.status(405).json({ error: "Method not allowed" });
}
