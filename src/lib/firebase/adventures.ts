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
import {
  Adventure,
  AdventureCreateInput,
  AdventureUpdateInput,
} from "@/types/adventure";

function getAdventuresCollection(campaignId: string) {
  return collection(db, "campaigns", campaignId, "adventures");
}

function getAdventureDoc(campaignId: string, adventureId: string) {
  return doc(db, "campaigns", campaignId, "adventures", adventureId);
}

export async function createAdventure(
  campaignId: string,
  input: AdventureCreateInput
): Promise<string> {
  const adventuresRef = getAdventuresCollection(campaignId);

  const docRef = await addDoc(adventuresRef, {
    campaignId,
    title: input.title,
    description: input.description || "",
    bibleMarkdown: input.bibleMarkdown,
    levelRange: input.levelRange || { min: 1, max: 5 },
    tags: input.tags || [],
    isIngested: false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  return docRef.id;
}

export async function getAdventure(
  campaignId: string,
  adventureId: string
): Promise<Adventure | null> {
  const docRef = getAdventureDoc(campaignId, adventureId);
  const docSnap = await getDoc(docRef);

  if (!docSnap.exists()) {
    return null;
  }

  const data = docSnap.data();
  return {
    id: docSnap.id,
    campaignId: data.campaignId,
    title: data.title,
    description: data.description,
    bibleMarkdown: data.bibleMarkdown,
    levelRange: data.levelRange,
    tags: data.tags,
    isIngested: data.isIngested,
    createdAt: data.createdAt?.toDate() || new Date(),
    updatedAt: data.updatedAt?.toDate() || new Date(),
  };
}

export async function getCampaignAdventures(
  campaignId: string
): Promise<Adventure[]> {
  const adventuresRef = getAdventuresCollection(campaignId);
  const q = query(adventuresRef, orderBy("createdAt", "desc"));
  const snapshot = await getDocs(q);

  return snapshot.docs.map((doc) => {
    const data = doc.data();
    return {
      id: doc.id,
      campaignId: data.campaignId,
      title: data.title,
      description: data.description,
      bibleMarkdown: data.bibleMarkdown,
      levelRange: data.levelRange,
      tags: data.tags,
      isIngested: data.isIngested,
      createdAt: data.createdAt?.toDate() || new Date(),
      updatedAt: data.updatedAt?.toDate() || new Date(),
    };
  });
}

export async function updateAdventure(
  campaignId: string,
  adventureId: string,
  input: AdventureUpdateInput
): Promise<void> {
  const docRef = getAdventureDoc(campaignId, adventureId);
  await updateDoc(docRef, {
    ...input,
    updatedAt: serverTimestamp(),
  });
}

export async function deleteAdventure(
  campaignId: string,
  adventureId: string
): Promise<void> {
  const docRef = getAdventureDoc(campaignId, adventureId);
  await deleteDoc(docRef);
}

export async function markAdventureIngested(
  campaignId: string,
  adventureId: string,
  isIngested: boolean = true
): Promise<void> {
  await updateAdventure(campaignId, adventureId, { isIngested });
}
