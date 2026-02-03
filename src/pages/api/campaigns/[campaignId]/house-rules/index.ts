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

  const rulesRef = adminDb
    .collection("campaigns")
    .doc(campaignId)
    .collection("house_rules");

  if (req.method === "GET") {
    try {
      const snapshot = await rulesRef.orderBy("createdAt", "desc").get();

      const rules = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate()?.toISOString(),
        updatedAt: doc.data().updatedAt?.toDate()?.toISOString(),
      }));

      return res.status(200).json({ rules });
    } catch (error) {
      console.error("Error fetching house rules:", error);
      return res.status(500).json({ error: "Failed to fetch house rules" });
    }
  }

  if (req.method === "POST") {
    const isDM = await isUserDM(campaignId, uid);
    if (!isDM) {
      return res.status(403).json({ error: "Only DM can create house rules" });
    }

    const { title, ruling, reason, tags } = req.body;

    if (!title || !ruling) {
      return res.status(400).json({ error: "Title and ruling are required" });
    }

    try {
      const ruleRef = await rulesRef.add({
        campaignId,
        title,
        ruling,
        reason: reason || "",
        tags: tags || [],
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      });

      return res.status(201).json({ id: ruleRef.id });
    } catch (error) {
      console.error("Error creating house rule:", error);
      return res.status(500).json({ error: "Failed to create house rule" });
    }
  }

  res.setHeader("Allow", ["GET", "POST"]);
  return res.status(405).json({ error: "Method not allowed" });
}
