import type { NextApiRequest, NextApiResponse } from "next";
import { adminAuth, adminDb } from "@/lib/firebase/admin";
import { FieldValue } from "firebase-admin/firestore";

type ActionType =
  | "start"
  | "end"
  | "advance"
  | "previous"
  | "attack"
  | "damage"
  | "heal"
  | "condition";

interface CombatActionRequest {
  campaignId: string;
  sessionId: string;
  action: ActionType;
  payload?: Record<string, unknown>;
}

async function isUserMember(campaignId: string, uid: string): Promise<boolean> {
  const memberDoc = await adminDb
    .collection("campaigns")
    .doc(campaignId)
    .collection("members")
    .doc(uid)
    .get();

  return memberDoc.exists;
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "POST") {
    res.setHeader("Allow", ["POST"]);
    return res.status(405).json({ error: "Method not allowed" });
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

  const { campaignId, sessionId, action, payload } =
    req.body as CombatActionRequest;

  if (!campaignId || !sessionId || !action) {
    return res.status(400).json({ error: "Missing required fields" });
  }

  const isMember = await isUserMember(campaignId, uid);
  if (!isMember) {
    return res.status(403).json({ error: "Not a member of this campaign" });
  }

  try {
    const sessionRef = adminDb
      .collection("campaigns")
      .doc(campaignId)
      .collection("sessions")
      .doc(sessionId);

    const sessionDoc = await sessionRef.get();
    if (!sessionDoc.exists) {
      return res.status(404).json({ error: "Session not found" });
    }

    const session = sessionDoc.data();
    const gameState = session?.gameState;

    let updatedGameState = { ...gameState };
    let result: Record<string, unknown> = {};

    switch (action) {
      case "start": {
        const participants = payload?.participants as Array<{
          characterId: string;
          name: string;
          initiative: number;
          isPC: boolean;
        }>;

        if (!participants || participants.length === 0) {
          return res.status(400).json({ error: "No participants provided" });
        }

        const sorted = [...participants].sort(
          (a, b) => b.initiative - a.initiative
        );

        updatedGameState.combat = {
          round: 1,
          turnIndex: 0,
          initiativeOrder: sorted,
          effects: [],
        };
        result = { combat: updatedGameState.combat };
        break;
      }

      case "end": {
        updatedGameState.combat = null;
        result = { combat: null };
        break;
      }

      case "advance": {
        if (!gameState?.combat) {
          return res.status(400).json({ error: "No active combat" });
        }

        const combat = gameState.combat;
        const nextIndex = combat.turnIndex + 1;

        if (nextIndex >= combat.initiativeOrder.length) {
          updatedGameState.combat = {
            ...combat,
            round: combat.round + 1,
            turnIndex: 0,
          };
        } else {
          updatedGameState.combat = {
            ...combat,
            turnIndex: nextIndex,
          };
        }
        result = { combat: updatedGameState.combat };
        break;
      }

      case "previous": {
        if (!gameState?.combat) {
          return res.status(400).json({ error: "No active combat" });
        }

        const combat = gameState.combat;

        if (combat.turnIndex > 0) {
          updatedGameState.combat = {
            ...combat,
            turnIndex: combat.turnIndex - 1,
          };
        } else if (combat.round > 1) {
          updatedGameState.combat = {
            ...combat,
            round: combat.round - 1,
            turnIndex: combat.initiativeOrder.length - 1,
          };
        }
        result = { combat: updatedGameState.combat };
        break;
      }

      default:
        result = { message: `Action ${action} processed` };
    }

    await sessionRef.update({
      gameState: updatedGameState,
      updatedAt: FieldValue.serverTimestamp(),
    });

    return res.status(200).json({
      success: true,
      gameState: updatedGameState,
      result,
    });
  } catch (error) {
    console.error("Error processing combat action:", error);
    return res.status(500).json({ error: "Failed to process combat action" });
  }
}
