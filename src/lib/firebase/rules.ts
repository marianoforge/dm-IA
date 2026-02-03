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
  RuleExcerpt,
  RuleCard,
  RuleCardCreateInput,
  HouseRule,
  HouseRuleCreateInput,
  BookType,
} from "@/types/rules";

function getExcerptsCollection(campaignId: string) {
  return collection(db, "campaigns", campaignId, "rule_excerpts");
}

function getCardsCollection(campaignId: string) {
  return collection(db, "campaigns", campaignId, "rule_cards");
}

function getHouseRulesCollection(campaignId: string) {
  return collection(db, "campaigns", campaignId, "house_rules");
}

export async function createRuleExcerpt(
  campaignId: string,
  data: {
    title: string;
    book: BookType;
    ddbUrl?: string;
    rawExcerpt: string;
    tags?: string[];
  }
): Promise<string> {
  const ref = getExcerptsCollection(campaignId);

  const docRef = await addDoc(ref, {
    campaignId,
    title: data.title,
    book: data.book,
    ddbUrl: data.ddbUrl || "",
    rawExcerpt: data.rawExcerpt,
    tags: data.tags || [],
    createdAt: serverTimestamp(),
  });

  return docRef.id;
}

export async function getRuleExcerpt(
  campaignId: string,
  excerptId: string
): Promise<RuleExcerpt | null> {
  const docRef = doc(db, "campaigns", campaignId, "rule_excerpts", excerptId);
  const docSnap = await getDoc(docRef);

  if (!docSnap.exists()) return null;

  const data = docSnap.data();
  return {
    id: docSnap.id,
    campaignId: data.campaignId,
    title: data.title,
    book: data.book,
    ddbUrl: data.ddbUrl,
    rawExcerpt: data.rawExcerpt,
    tags: data.tags,
    createdAt: data.createdAt?.toDate() || new Date(),
  };
}

export async function getCampaignExcerpts(
  campaignId: string
): Promise<RuleExcerpt[]> {
  const ref = getExcerptsCollection(campaignId);
  const q = query(ref, orderBy("createdAt", "desc"));
  const snapshot = await getDocs(q);

  return snapshot.docs.map((doc) => {
    const data = doc.data();
    return {
      id: doc.id,
      campaignId: data.campaignId,
      title: data.title,
      book: data.book,
      ddbUrl: data.ddbUrl,
      rawExcerpt: data.rawExcerpt,
      tags: data.tags,
      createdAt: data.createdAt?.toDate() || new Date(),
    };
  });
}

export async function deleteRuleExcerpt(
  campaignId: string,
  excerptId: string
): Promise<void> {
  const docRef = doc(db, "campaigns", campaignId, "rule_excerpts", excerptId);
  await deleteDoc(docRef);
}

export async function createRuleCard(
  campaignId: string,
  excerptId: string,
  input: RuleCardCreateInput
): Promise<string> {
  const ref = getCardsCollection(campaignId);

  const docRef = await addDoc(ref, {
    campaignId,
    excerptId,
    ...input,
    isIngested: false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  return docRef.id;
}

export async function getRuleCard(
  campaignId: string,
  cardId: string
): Promise<RuleCard | null> {
  const docRef = doc(db, "campaigns", campaignId, "rule_cards", cardId);
  const docSnap = await getDoc(docRef);

  if (!docSnap.exists()) return null;

  const data = docSnap.data();
  return {
    id: docSnap.id,
    campaignId: data.campaignId,
    excerptId: data.excerptId,
    title: data.title,
    summary: data.summary,
    steps: data.steps,
    edgeCases: data.edgeCases,
    examples: data.examples,
    tags: data.tags,
    sourceRef: data.sourceRef,
    isIngested: data.isIngested,
    createdAt: data.createdAt?.toDate() || new Date(),
    updatedAt: data.updatedAt?.toDate() || new Date(),
  };
}

export async function getCampaignRuleCards(
  campaignId: string
): Promise<RuleCard[]> {
  const ref = getCardsCollection(campaignId);
  const q = query(ref, orderBy("createdAt", "desc"));
  const snapshot = await getDocs(q);

  return snapshot.docs.map((doc) => {
    const data = doc.data();
    return {
      id: doc.id,
      campaignId: data.campaignId,
      excerptId: data.excerptId,
      title: data.title,
      summary: data.summary,
      steps: data.steps,
      edgeCases: data.edgeCases,
      examples: data.examples,
      tags: data.tags,
      sourceRef: data.sourceRef,
      isIngested: data.isIngested,
      createdAt: data.createdAt?.toDate() || new Date(),
      updatedAt: data.updatedAt?.toDate() || new Date(),
    };
  });
}

export async function updateRuleCard(
  campaignId: string,
  cardId: string,
  data: Partial<RuleCard>
): Promise<void> {
  const docRef = doc(db, "campaigns", campaignId, "rule_cards", cardId);
  await updateDoc(docRef, {
    ...data,
    updatedAt: serverTimestamp(),
  });
}

export async function deleteRuleCard(
  campaignId: string,
  cardId: string
): Promise<void> {
  const docRef = doc(db, "campaigns", campaignId, "rule_cards", cardId);
  await deleteDoc(docRef);
}

export async function createHouseRule(
  campaignId: string,
  input: HouseRuleCreateInput
): Promise<string> {
  const ref = getHouseRulesCollection(campaignId);

  const docRef = await addDoc(ref, {
    campaignId,
    title: input.title,
    ruling: input.ruling,
    reason: input.reason || "",
    tags: input.tags || [],
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  return docRef.id;
}

export async function getCampaignHouseRules(
  campaignId: string
): Promise<HouseRule[]> {
  const ref = getHouseRulesCollection(campaignId);
  const q = query(ref, orderBy("createdAt", "desc"));
  const snapshot = await getDocs(q);

  return snapshot.docs.map((doc) => {
    const data = doc.data();
    return {
      id: doc.id,
      campaignId: data.campaignId,
      title: data.title,
      ruling: data.ruling,
      reason: data.reason,
      tags: data.tags,
      createdAt: data.createdAt?.toDate() || new Date(),
      updatedAt: data.updatedAt?.toDate() || new Date(),
    };
  });
}

export async function updateHouseRule(
  campaignId: string,
  ruleId: string,
  data: Partial<HouseRuleCreateInput>
): Promise<void> {
  const docRef = doc(db, "campaigns", campaignId, "house_rules", ruleId);
  await updateDoc(docRef, {
    ...data,
    updatedAt: serverTimestamp(),
  });
}

export async function deleteHouseRule(
  campaignId: string,
  ruleId: string
): Promise<void> {
  const docRef = doc(db, "campaigns", campaignId, "house_rules", ruleId);
  await deleteDoc(docRef);
}
