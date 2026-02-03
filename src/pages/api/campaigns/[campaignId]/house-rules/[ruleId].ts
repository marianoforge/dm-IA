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
  const { campaignId, ruleId } = req.query;

  if (
    !campaignId ||
    typeof campaignId !== "string" ||
    !ruleId ||
    typeof ruleId !== "string"
  ) {
    return res
      .status(400)
      .json({ error: "Campaign ID and Rule ID are required" });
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

  const ruleRef = adminDb
    .collection("campaigns")
    .doc(campaignId)
    .collection("house_rules")
    .doc(ruleId);

  if (req.method === "GET") {
    try {
      const doc = await ruleRef.get();

      if (!doc.exists) {
        return res.status(404).json({ error: "House rule not found" });
      }

      const data = doc.data();
      return res.status(200).json({
        rule: {
          id: doc.id,
          ...data,
          createdAt: data?.createdAt?.toDate()?.toISOString(),
          updatedAt: data?.updatedAt?.toDate()?.toISOString(),
        },
      });
    } catch (error) {
      console.error("Error fetching house rule:", error);
      return res.status(500).json({ error: "Failed to fetch house rule" });
    }
  }

  if (req.method === "PATCH") {
    const isDM = await isUserDM(campaignId, uid);
    if (!isDM) {
      return res.status(403).json({ error: "Only DM can update house rules" });
    }

    const { title, ruling, reason, tags } = req.body;

    try {
      const updateData: Record<string, unknown> = {
        updatedAt: FieldValue.serverTimestamp(),
      };

      if (title !== undefined) updateData.title = title;
      if (ruling !== undefined) updateData.ruling = ruling;
      if (reason !== undefined) updateData.reason = reason;
      if (tags !== undefined) updateData.tags = tags;

      await ruleRef.update(updateData);

      return res.status(200).json({ success: true });
    } catch (error) {
      console.error("Error updating house rule:", error);
      return res.status(500).json({ error: "Failed to update house rule" });
    }
  }

  if (req.method === "DELETE") {
    const isDM = await isUserDM(campaignId, uid);
    if (!isDM) {
      return res.status(403).json({ error: "Only DM can delete house rules" });
    }

    try {
      await ruleRef.delete();
      return res.status(200).json({ success: true });
    } catch (error) {
      console.error("Error deleting house rule:", error);
      return res.status(500).json({ error: "Failed to delete house rule" });
    }
  }

  res.setHeader("Allow", ["GET", "PATCH", "DELETE"]);
  return res.status(405).json({ error: "Method not allowed" });
}
