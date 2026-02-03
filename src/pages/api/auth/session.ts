import type { NextApiRequest, NextApiResponse } from "next";
import { adminAuth } from "@/lib/firebase/admin";

interface SessionResponse {
  valid: boolean;
  uid?: string;
  email?: string;
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<SessionResponse | { error: string }>
) {
  if (req.method !== "GET") {
    res.setHeader("Allow", ["GET"]);
    return res.status(405).json({ error: "Method not allowed" });
  }

  const authHeader = req.headers.authorization;
  const token = authHeader?.startsWith("Bearer ")
    ? authHeader.slice(7)
    : req.cookies.session;

  if (!token) {
    return res.status(200).json({ valid: false });
  }

  try {
    const decodedToken = await adminAuth.verifyIdToken(token);

    return res.status(200).json({
      valid: true,
      uid: decodedToken.uid,
      email: decodedToken.email,
    });
  } catch {
    return res.status(200).json({ valid: false });
  }
}
