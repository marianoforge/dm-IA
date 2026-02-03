import type { NextApiRequest, NextApiResponse } from "next";
import { adminAuth, adminDb } from "@/lib/firebase/admin";
import { FieldValue } from "firebase-admin/firestore";
import { TurnRequest, TurnResponse } from "@/lib/dm/types";
import { GameState } from "@/types/gameState";

async function isUserMember(campaignId: string, uid: string): Promise<boolean> {
  const memberDoc = await adminDb
    .collection("campaigns")
    .doc(campaignId)
    .collection("members")
    .doc(uid)
    .get();

  return memberDoc.exists;
}

function generateStubResponse(message: string, gameState: GameState): string {
  const responses = [
    `Entendido. Describes: "${message.slice(0, 50)}${
      message.length > 50 ? "..." : ""
    }"\n\nEl DM considera tus opciones...\n\n¿Qué deseas hacer?\n1. Investigar más a fondo\n2. Proceder con cautela\n3. Buscar otra alternativa\n4. Consultar con el grupo`,

    `La escena se desarrolla en ${
      gameState.scene.locationName || "un lugar misterioso"
    }. Es ${
      gameState.scene.timeOfDay === "night"
        ? "de noche y las sombras se alargan"
        : "de día y la luz revela cada detalle"
    }.\n\nTu acción ha sido registrada. El DM procesará la respuesta completa cuando la integración con OpenAI esté activa.\n\n¿Siguiente acción?`,

    `*El DM asiente*\n\nTu mensaje ha sido recibido. En la versión completa, aquí recibirías una narración detallada basada en las reglas del SRD 5.2 y el contexto de tu campaña.\n\nPor ahora, ¿qué más deseas intentar?`,
  ];

  return responses[Math.floor(Math.random() * responses.length)];
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<TurnResponse | { error: string }>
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

  const { campaignId, sessionId, message, gameState } = req.body as TurnRequest;

  if (!campaignId || !sessionId || !message) {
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

    const dmResponse = generateStubResponse(message, gameState);

    const userMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content: message,
      timestamp: FieldValue.serverTimestamp(),
    };

    const assistantMessage = {
      id: crypto.randomUUID(),
      role: "assistant",
      content: dmResponse,
      timestamp: FieldValue.serverTimestamp(),
    };

    const currentMessages = sessionDoc.data()?.lastMessages || [];
    const MAX_MESSAGES = 50;
    const updatedMessages = [
      ...currentMessages,
      userMessage,
      assistantMessage,
    ].slice(-MAX_MESSAGES);

    await sessionRef.update({
      lastMessages: updatedMessages,
      gameState: gameState,
      updatedAt: FieldValue.serverTimestamp(),
    });

    return res.status(200).json({
      message: dmResponse,
      gameState: gameState,
      toolCalls: [],
    });
  } catch (error) {
    console.error("Error processing turn:", error);
    return res.status(500).json({ error: "Failed to process turn" });
  }
}
