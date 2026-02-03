import type { NextApiRequest, NextApiResponse } from "next";
import { adminAuth, adminDb } from "@/lib/firebase/admin";
import { FieldValue } from "firebase-admin/firestore";

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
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

  if (req.method === "GET") {
    try {
      const snapshot = await adminDb
        .collection("campaigns")
        .where("ownerId", "==", uid)
        .orderBy("createdAt", "desc")
        .get();

      const campaigns = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));

      return res.status(200).json({ campaigns });
    } catch (error) {
      console.error("Error fetching campaigns:", error);
      return res.status(500).json({ error: "Failed to fetch campaigns" });
    }
  }

  if (req.method === "POST") {
    const { name, description } = req.body;

    if (!name || typeof name !== "string") {
      return res.status(400).json({ error: "Name is required" });
    }

    try {
      const campaignRef = await adminDb.collection("campaigns").add({
        name: name.trim(),
        description: description?.trim() || "",
        ownerId: uid,
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      });

      await adminDb
        .collection("campaigns")
        .doc(campaignRef.id)
        .collection("members")
        .doc(uid)
        .set({
          role: "dm",
          joinedAt: FieldValue.serverTimestamp(),
        });

      return res.status(201).json({ id: campaignRef.id });
    } catch (error) {
      console.error("Error creating campaign:", error);
      return res.status(500).json({ error: "Failed to create campaign" });
    }
  }

  res.setHeader("Allow", ["GET", "POST"]);
  return res.status(405).json({ error: "Method not allowed" });
}
