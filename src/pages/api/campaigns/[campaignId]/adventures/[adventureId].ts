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

  const adventureRef = adminDb
    .collection("campaigns")
    .doc(campaignId)
    .collection("adventures")
    .doc(adventureId);

  if (req.method === "GET") {
    try {
      const doc = await adventureRef.get();

      if (!doc.exists) {
        return res.status(404).json({ error: "Adventure not found" });
      }

      const data = doc.data();
      return res.status(200).json({
        adventure: {
          id: doc.id,
          ...data,
          createdAt: data?.createdAt?.toDate()?.toISOString(),
          updatedAt: data?.updatedAt?.toDate()?.toISOString(),
        },
      });
    } catch (error) {
      console.error("Error fetching adventure:", error);
      return res.status(500).json({ error: "Failed to fetch adventure" });
    }
  }

  if (req.method === "PATCH") {
    const isDM = await isUserDM(campaignId, uid);
    if (!isDM) {
      return res.status(403).json({ error: "Only DM can update adventures" });
    }

    const { title, description, bibleMarkdown, levelRange, tags, isIngested } =
      req.body;

    try {
      const updateData: Record<string, unknown> = {
        updatedAt: FieldValue.serverTimestamp(),
      };

      if (title !== undefined) updateData.title = title;
      if (description !== undefined) updateData.description = description;
      if (bibleMarkdown !== undefined) updateData.bibleMarkdown = bibleMarkdown;
      if (levelRange !== undefined) updateData.levelRange = levelRange;
      if (tags !== undefined) updateData.tags = tags;
      if (isIngested !== undefined) updateData.isIngested = isIngested;

      await adventureRef.update(updateData);

      return res.status(200).json({ success: true });
    } catch (error) {
      console.error("Error updating adventure:", error);
      return res.status(500).json({ error: "Failed to update adventure" });
    }
  }

  if (req.method === "DELETE") {
    const isDM = await isUserDM(campaignId, uid);
    if (!isDM) {
      return res.status(403).json({ error: "Only DM can delete adventures" });
    }

    try {
      await adventureRef.delete();
      return res.status(200).json({ success: true });
    } catch (error) {
      console.error("Error deleting adventure:", error);
      return res.status(500).json({ error: "Failed to delete adventure" });
    }
  }

  res.setHeader("Allow", ["GET", "PATCH", "DELETE"]);
  return res.status(405).json({ error: "Method not allowed" });
}
