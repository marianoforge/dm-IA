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

  const charactersRef = adminDb
    .collection("campaigns")
    .doc(campaignId)
    .collection("characters");

  if (req.method === "GET") {
    try {
      const snapshot = await charactersRef.orderBy("name").get();

      const characters = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));

      return res.status(200).json({ characters });
    } catch (error) {
      console.error("Error fetching characters:", error);
      return res.status(500).json({ error: "Failed to fetch characters" });
    }
  }

  if (req.method === "POST") {
    const isDM = await isUserDM(campaignId, uid);
    if (!isDM) {
      return res.status(403).json({ error: "Only DM can create characters" });
    }

    const characterData = req.body;

    if (!characterData.name) {
      return res.status(400).json({ error: "Name is required" });
    }

    try {
      const charRef = await charactersRef.add({
        ...characterData,
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      });

      return res.status(201).json({ id: charRef.id });
    } catch (error) {
      console.error("Error creating character:", error);
      return res.status(500).json({ error: "Failed to create character" });
    }
  }

  res.setHeader("Allow", ["GET", "POST"]);
  return res.status(405).json({ error: "Method not allowed" });
}
