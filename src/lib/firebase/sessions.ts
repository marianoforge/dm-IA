import {
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  orderBy,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "./config";
import { Session, SessionStatus, Message } from "@/types/session";
import { GameState, createEmptyGameState } from "@/types/gameState";

function getSessionsCollection(campaignId: string) {
  return collection(db, "campaigns", campaignId, "sessions");
}

function getSessionDoc(campaignId: string, sessionId: string) {
  return doc(db, "campaigns", campaignId, "sessions", sessionId);
}

export async function createSession(campaignId: string): Promise<string> {
  const sessionsRef = getSessionsCollection(campaignId);

  const existingSessions = await getDocs(sessionsRef);
  const sessionNumber = existingSessions.size + 1;

  const sessionRef = await addDoc(sessionsRef, {
    campaignId,
    sessionNumber,
    status: "active" as SessionStatus,
    gameState: createEmptyGameState(),
    summaryShort: "",
    summaryLong: "",
    lastMessages: [],
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  return sessionRef.id;
}

export async function getSession(
  campaignId: string,
  sessionId: string
): Promise<Session | null> {
  const docRef = getSessionDoc(campaignId, sessionId);
  const docSnap = await getDoc(docRef);

  if (!docSnap.exists()) {
    return null;
  }

  return {
    id: docSnap.id,
    ...docSnap.data(),
  } as Session;
}

export async function getCampaignSessions(
  campaignId: string
): Promise<Session[]> {
  const sessionsRef = getSessionsCollection(campaignId);
  const q = query(sessionsRef, orderBy("createdAt", "desc"));
  const snapshot = await getDocs(q);

  return snapshot.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
  })) as Session[];
}

export async function updateSession(
  campaignId: string,
  sessionId: string,
  data: Partial<Pick<Session, "status" | "summaryShort" | "summaryLong">>
): Promise<void> {
  const docRef = getSessionDoc(campaignId, sessionId);
  await updateDoc(docRef, {
    ...data,
    updatedAt: serverTimestamp(),
  });
}

export async function updateGameState(
  campaignId: string,
  sessionId: string,
  gameState: GameState
): Promise<void> {
  const docRef = getSessionDoc(campaignId, sessionId);
  await updateDoc(docRef, {
    gameState,
    updatedAt: serverTimestamp(),
  });
}

export async function addMessage(
  campaignId: string,
  sessionId: string,
  message: Omit<Message, "id" | "timestamp">
): Promise<void> {
  const docRef = getSessionDoc(campaignId, sessionId);
  const docSnap = await getDoc(docRef);

  if (!docSnap.exists()) {
    throw new Error("Session not found");
  }

  const session = docSnap.data() as Session;
  const messages = session.lastMessages || [];

  const newMessage: Message = {
    ...message,
    id: crypto.randomUUID(),
    timestamp: serverTimestamp() as unknown as Message["timestamp"],
  };

  const MAX_MESSAGES = 50;
  const updatedMessages = [...messages, newMessage].slice(-MAX_MESSAGES);

  await updateDoc(docRef, {
    lastMessages: updatedMessages,
    updatedAt: serverTimestamp(),
  });
}

export async function deleteSession(
  campaignId: string,
  sessionId: string
): Promise<void> {
  const docRef = getSessionDoc(campaignId, sessionId);
  await deleteDoc(docRef);
}
