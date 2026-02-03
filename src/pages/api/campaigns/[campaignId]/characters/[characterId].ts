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
  const { campaignId, characterId } = req.query;

  if (
    !campaignId ||
    typeof campaignId !== "string" ||
    !characterId ||
    typeof characterId !== "string"
  ) {
    return res
      .status(400)
      .json({ error: "Campaign and Character IDs required" });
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

  if (req.method === "GET") {
    try {
      const doc = await characterRef.get();

      if (!doc.exists) {
        return res.status(404).json({ error: "Character not found" });
      }

      return res.status(200).json({ id: doc.id, ...doc.data() });
    } catch (error) {
      console.error("Error fetching character:", error);
      return res.status(500).json({ error: "Failed to fetch character" });
    }
  }

  if (req.method === "PATCH") {
    const isDM = await isUserDM(campaignId, uid);
    if (!isDM) {
      return res.status(403).json({ error: "Only DM can update characters" });
    }

    const updates = req.body;
    delete updates.id;

    try {
      await characterRef.update({
        ...updates,
        updatedAt: FieldValue.serverTimestamp(),
      });
      return res.status(200).json({ success: true });
    } catch (error) {
      console.error("Error updating character:", error);
      return res.status(500).json({ error: "Failed to update character" });
    }
  }

  if (req.method === "DELETE") {
    const isDM = await isUserDM(campaignId, uid);
    if (!isDM) {
      return res.status(403).json({ error: "Only DM can delete characters" });
    }

    try {
      await characterRef.delete();
      return res.status(200).json({ success: true });
    } catch (error) {
      console.error("Error deleting character:", error);
      return res.status(500).json({ error: "Failed to delete character" });
    }
  }

  res.setHeader("Allow", ["GET", "PATCH", "DELETE"]);
  return res.status(405).json({ error: "Method not allowed" });
}
