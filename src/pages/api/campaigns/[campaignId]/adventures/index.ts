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

  const isMember = await isUserMember(campaignId, uid);
  if (!isMember) {
    return res.status(403).json({ error: "Not a member of this campaign" });
  }

  const adventuresRef = adminDb
    .collection("campaigns")
    .doc(campaignId)
    .collection("adventures");

  if (req.method === "GET") {
    try {
      const snapshot = await adventuresRef.orderBy("createdAt", "desc").get();

      const adventures = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate()?.toISOString(),
        updatedAt: doc.data().updatedAt?.toDate()?.toISOString(),
      }));

      return res.status(200).json({ adventures });
    } catch (error) {
      console.error("Error fetching adventures:", error);
      return res.status(500).json({ error: "Failed to fetch adventures" });
    }
  }

  if (req.method === "POST") {
    const isDM = await isUserDM(campaignId, uid);
    if (!isDM) {
      return res.status(403).json({ error: "Only DM can create adventures" });
    }

    const { title, description, bibleMarkdown, levelRange, tags } = req.body;

    if (!title || !bibleMarkdown) {
      return res
        .status(400)
        .json({ error: "Title and bibleMarkdown are required" });
    }

    try {
      const adventureRef = await adventuresRef.add({
        campaignId,
        title,
        description: description || "",
        bibleMarkdown,
        levelRange: levelRange || { min: 1, max: 5 },
        tags: tags || [],
        isIngested: false,
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      });

      return res.status(201).json({ id: adventureRef.id });
    } catch (error) {
      console.error("Error creating adventure:", error);
      return res.status(500).json({ error: "Failed to create adventure" });
    }
  }

  res.setHeader("Allow", ["GET", "POST"]);
  return res.status(405).json({ error: "Method not allowed" });
}
