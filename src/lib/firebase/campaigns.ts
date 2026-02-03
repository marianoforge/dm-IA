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
  serverTimestamp,
  Timestamp,
} from "firebase/firestore";
import { db } from "./config";
import { Campaign, CampaignMember, CampaignRole } from "@/types/campaign";

const CAMPAIGNS_COLLECTION = "campaigns";

export async function createCampaign(
  name: string,
  ownerId: string,
  description?: string
): Promise<string> {
  const campaignRef = await addDoc(collection(db, CAMPAIGNS_COLLECTION), {
    name,
    description: description || "",
    ownerId,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  const { setDoc } = await import("firebase/firestore");
  const memberDocRef = doc(
    db,
    CAMPAIGNS_COLLECTION,
    campaignRef.id,
    "members",
    ownerId
  );
  await setDoc(memberDocRef, {
    role: "dm" as CampaignRole,
    joinedAt: serverTimestamp(),
  });

  return campaignRef.id;
}

export async function getCampaign(
  campaignId: string
): Promise<Campaign | null> {
  const docRef = doc(db, CAMPAIGNS_COLLECTION, campaignId);
  const docSnap = await getDoc(docRef);

  if (!docSnap.exists()) {
    return null;
  }

  return {
    id: docSnap.id,
    ...docSnap.data(),
  } as Campaign;
}

export async function getUserCampaigns(userId: string): Promise<Campaign[]> {
  const campaignsRef = collection(db, CAMPAIGNS_COLLECTION);
  const q = query(campaignsRef, where("ownerId", "==", userId));
  const snapshot = await getDocs(q);

  return snapshot.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
  })) as Campaign[];
}

export async function updateCampaign(
  campaignId: string,
  data: Partial<Pick<Campaign, "name" | "description">>
): Promise<void> {
  const docRef = doc(db, CAMPAIGNS_COLLECTION, campaignId);
  await updateDoc(docRef, {
    ...data,
    updatedAt: serverTimestamp(),
  });
}

export async function deleteCampaign(campaignId: string): Promise<void> {
  const docRef = doc(db, CAMPAIGNS_COLLECTION, campaignId);
  await deleteDoc(docRef);
}

export async function getCampaignMember(
  campaignId: string,
  userId: string
): Promise<CampaignMember | null> {
  const memberRef = doc(
    db,
    CAMPAIGNS_COLLECTION,
    campaignId,
    "members",
    userId
  );
  const memberSnap = await getDoc(memberRef);

  if (!memberSnap.exists()) {
    return null;
  }

  return memberSnap.data() as CampaignMember;
}

export async function addCampaignMember(
  campaignId: string,
  userId: string,
  role: CampaignRole
): Promise<void> {
  const { setDoc } = await import("firebase/firestore");
  const memberRef = doc(
    db,
    CAMPAIGNS_COLLECTION,
    campaignId,
    "members",
    userId
  );
  await setDoc(memberRef, {
    role,
    joinedAt: serverTimestamp(),
  });
}

export async function isUserDM(
  campaignId: string,
  userId: string
): Promise<boolean> {
  const member = await getCampaignMember(campaignId, userId);
  return member?.role === "dm";
}
