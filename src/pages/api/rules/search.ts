import type { NextApiRequest, NextApiResponse } from "next";
import { adminAuth } from "@/lib/firebase/admin";
import { rulesLookup, RulesLookupResult } from "@/lib/dm/tools/rulesLookup";
import { Namespace } from "@/lib/pinecone";

interface SearchRequest {
  query: string;
  namespace?: Namespace | "all";
  topK?: number;
  tags?: string[];
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<RulesLookupResult | { error: string }>
) {
  if (req.method !== "POST") {
    res.setHeader("Allow", ["POST"]);
    return res.status(405).json({ error: "Method not allowed" });
  }

  const token = req.cookies.session || req.headers.authorization?.slice(7);

  if (!token) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  try {
    await adminAuth.verifyIdToken(token);
  } catch {
    return res.status(401).json({ error: "Invalid token" });
  }

  const { query, namespace, topK, tags } = req.body as SearchRequest;

  if (!query || typeof query !== "string") {
    return res.status(400).json({ error: "Query is required" });
  }

  try {
    const results = await rulesLookup({
      query,
      namespace,
      topK: topK || 5,
      tags,
    });

    return res.status(200).json(results);
  } catch (error) {
    console.error("Error searching rules:", error);
    return res.status(500).json({ error: "Failed to search rules" });
  }
}
