import {
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "./config";
import { Character } from "@/types/character";

function getCharactersCollection(campaignId: string) {
  return collection(db, "campaigns", campaignId, "characters");
}

function getCharacterDoc(campaignId: string, characterId: string) {
  return doc(db, "campaigns", campaignId, "characters", characterId);
}

export async function createCharacter(
  campaignId: string,
  character: Omit<Character, "id">
): Promise<string> {
  const charactersRef = getCharactersCollection(campaignId);

  const charRef = await addDoc(charactersRef, {
    ...character,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  return charRef.id;
}

export async function getCharacter(
  campaignId: string,
  characterId: string
): Promise<Character | null> {
  const docRef = getCharacterDoc(campaignId, characterId);
  const docSnap = await getDoc(docRef);

  if (!docSnap.exists()) {
    return null;
  }

  return {
    id: docSnap.id,
    ...docSnap.data(),
  } as Character;
}

export async function getCampaignCharacters(
  campaignId: string
): Promise<Character[]> {
  const charactersRef = getCharactersCollection(campaignId);
  const q = query(charactersRef, orderBy("name"));
  const snapshot = await getDocs(q);

  return snapshot.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
  })) as Character[];
}

export async function getPCs(campaignId: string): Promise<Character[]> {
  const charactersRef = getCharactersCollection(campaignId);
  const q = query(charactersRef, where("isPC", "==", true), orderBy("name"));
  const snapshot = await getDocs(q);

  return snapshot.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
  })) as Character[];
}

export async function getNPCs(campaignId: string): Promise<Character[]> {
  const charactersRef = getCharactersCollection(campaignId);
  const q = query(charactersRef, where("isPC", "==", false), orderBy("name"));
  const snapshot = await getDocs(q);

  return snapshot.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
  })) as Character[];
}

export async function updateCharacter(
  campaignId: string,
  characterId: string,
  data: Partial<Character>
): Promise<void> {
  const docRef = getCharacterDoc(campaignId, characterId);
  const { id, ...updateData } = data;
  await updateDoc(docRef, {
    ...updateData,
    updatedAt: serverTimestamp(),
  });
}

export async function updateHP(
  campaignId: string,
  characterId: string,
  hp: Character["hp"]
): Promise<void> {
  const docRef = getCharacterDoc(campaignId, characterId);
  await updateDoc(docRef, {
    hp,
    updatedAt: serverTimestamp(),
  });
}

export async function addCondition(
  campaignId: string,
  characterId: string,
  condition: Character["conditions"][0]
): Promise<void> {
  const character = await getCharacter(campaignId, characterId);
  if (!character) return;

  const conditions = [...character.conditions, condition];
  await updateDoc(getCharacterDoc(campaignId, characterId), {
    conditions,
    updatedAt: serverTimestamp(),
  });
}

export async function removeCondition(
  campaignId: string,
  characterId: string,
  conditionType: string
): Promise<void> {
  const character = await getCharacter(campaignId, characterId);
  if (!character) return;

  const conditions = character.conditions.filter(
    (c) => c.type !== conditionType
  );
  await updateDoc(getCharacterDoc(campaignId, characterId), {
    conditions,
    updatedAt: serverTimestamp(),
  });
}

export async function deleteCharacter(
  campaignId: string,
  characterId: string
): Promise<void> {
  const docRef = getCharacterDoc(campaignId, characterId);
  await deleteDoc(docRef);
}

export async function awardXP(
  campaignId: string,
  characterName: string,
  amount: number
): Promise<{ success: boolean; newTotal: number; characterId?: string }> {
  const charactersRef = getCharactersCollection(campaignId);
  const q = query(charactersRef, where("isPC", "==", true));
  const snapshot = await getDocs(q);

  const matchingDoc = snapshot.docs.find(
    (d) =>
      (d.data().name as string).toLowerCase() === characterName.toLowerCase()
  );

  if (!matchingDoc) {
    return { success: false, newTotal: 0 };
  }

  const currentXP = (matchingDoc.data().xp as number) || 0;
  const newTotal = currentXP + amount;

  await updateDoc(matchingDoc.ref, {
    xp: newTotal,
    updatedAt: serverTimestamp(),
  });

  return { success: true, newTotal, characterId: matchingDoc.id };
}

export function createDefaultCharacter(isPC: boolean): Omit<Character, "id"> {
  return {
    name: "",
    isPC,
    level: 1,
    class: "",
    race: "",
    stats: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
    hp: { current: 10, max: 10, temp: 0 },
    ac: 10,
    speed: 30,
    skills: {},
    savingThrows: {},
    spellSlots: [],
    resources: [],
    conditions: [],
    source: "manual",
  };
}
